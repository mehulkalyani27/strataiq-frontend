import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createSelection, type Part } from './selection'
import type { Batch, CurveRange } from './messages'

export type Visibility = { hiddenIds: Set<number>; hidden: number; isolated: boolean; curves: number }
export type VisibilityAction = 'hide' | 'isolate' | 'restore'

export function createScene(host: HTMLElement, onLoss: () => void, onSelect: (ids: number[], active?: number, group?: string) => void) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) throw Error('WebGL 2 is unavailable. Enable hardware acceleration or try a different browser.')
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  canvas.setAttribute('aria-label', 'Interactive IFC model')
  host.append(canvas)
  const world = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42)
  const controls = new OrbitControls(camera, canvas)
  controls.enabled = false
  const key = new THREE.DirectionalLight(0xfff9ed, 2.1)
  key.position.set(6, 9, 4)
  const fill = new THREE.DirectionalLight(0xb7dfff, 1.2)
  fill.position.set(-4, 2, -5)
  world.add(new THREE.HemisphereLight(0xffffff, 0x829ab5, 1.7), key, fill)

  const shapes = new Map<number, THREE.BufferGeometry>()
  const materials = new Map<string, THREE.MeshStandardMaterial>()
  const bounds = new THREE.Box3()
  const elements = new Map<number, { parts: Part[]; bounds: THREE.Box3 }>()
  const selection = createSelection(canvas, camera, render, id => elements.get(id)!.parts, onSelect)
  const hidden = new Set<number>()
  let isolated: Set<number> | null = null
  // Build order playback is a second filter on top of hide and isolate.
  let built: Set<number> | null = null
  const building = new Map<Part, THREE.MeshStandardMaterial>()
  const buildingMaterial = new THREE.MeshStandardMaterial({
    color: 0xffa53d, emissive: 0x5c3300, side: THREE.DoubleSide, roughness: .65,
  })
  const kept = (id: number) => isolated ? isolated.has(id) : !hidden.has(id)
  const visible = (id: number) => kept(id) && (!built || built.has(id))
  let ranges: CurveRange[] = []
  let references: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial> | undefined

  function addReferences(segments: Float32Array, owners: CurveRange[]) {
    ranges = owners
    if (!segments.length) return
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(segments, 3))
    const material = new THREE.LineBasicMaterial({
      color: 0x5cdad9, depthTest: false, depthWrite: false, transparent: true, opacity: .85,
    })
    references = new THREE.LineSegments(geometry, material)
    references.visible = false
    references.renderOrder = 1
    world.add(references)
  }

  // Keep one line draw call. Only the index changes when an owner is hidden.
  function updateReferences(visible: (id: number) => boolean) {
    if (!references) return 0
    const geometry = references.geometry
    if (!geometry.index) {
      const index = new THREE.BufferAttribute(new Uint32Array(geometry.attributes.position.count), 1)
      geometry.setIndex(index.setUsage(THREE.DynamicDrawUsage))
    }
    const index = geometry.index!
    let count = 0, curves = 0
    for (const range of ranges) {
      if (!visible(range.element)) continue
      for (let i = 0; i < range.count; i++) index.array[count++] = range.start + i
      curves++
    }
    index.needsUpdate = true
    geometry.setDrawRange(0, count)
    return curves
  }

  function applyVisibility() {
    for (const [id, element] of elements) {
      const show = visible(id)
      for (const mesh of element.parts) mesh.visible = show
    }
    return updateReferences(visible)
  }

  function showStep(shown: Set<number> | null, current: number[] = []) {
    // Selection swaps materials too, so release it before swapping ours.
    selection.clear()
    for (const [part, material] of building) part.material = material
    building.clear()
    built = shown
    for (const id of current) {
      for (const part of elements.get(id)?.parts ?? []) {
        building.set(part, part.material)
        part.material = buildingMaterial
      }
    }
    applyVisibility()
    render()
  }

  function boxes() {
    return [...elements].map(([id, { bounds }]) => ({ id, min: bounds.min.toArray(), max: bounds.max.toArray() }))
  }

  function setVisibility(action: VisibilityAction): Visibility | null {
    const ids = selection.ids
    const visibleCount = isolated?.size ?? elements.size - hidden.size
    let clearSelection = false
    if (action === 'restore') {
      hidden.clear()
      isolated = null
    } else if (action === 'isolate' && ids.size) {
      // Picks are always visible. A selection covering the isolated group exits it.
      if (isolated?.size === ids.size) isolated = null
      else if (selection.group || ids.size < visibleCount) isolated = new Set(ids)
    } else if (action === 'hide' && ids.size && (selection.group || ids.size < visibleCount)) {
      // A floor or building may empty the view. Single picks keep one element visible.
      for (const id of ids) {
        hidden.add(id)
        isolated?.delete(id)
      }
      clearSelection = true
    }

    const hiddenIds = new Set<number>()
    for (const id of elements.keys()) {
      if (!kept(id)) hiddenIds.add(id)
    }
    const curves = applyVisibility()
    if (clearSelection) selection.clear()
    else render()
    const count = hiddenIds.size
    return count || isolated ? { hiddenIds, hidden: count, isolated: !!isolated?.size, curves } : null
  }

  function add({ shapes: incoming, placements }: Batch) {
    for (const { id, vertices, indices } of incoming) {
      const geometry = new THREE.BufferGeometry()
      const data = new THREE.InterleavedBuffer(vertices, 6)
      geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0))
      geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(data, 3, 3))
      geometry.setIndex(new THREE.BufferAttribute(indices, 1))
      geometry.computeBoundingBox()
      shapes.set(id, geometry)
    }

    for (const { geometry, rgba, matrix, element } of placements) {
      const shape = shapes.get(geometry)!
      const key = rgba.join(',')
      let material = materials.get(key)
      if (!material) {
        const [r, g, b, opacity] = rgba
        material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(r, g, b), side: THREE.DoubleSide,
          transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
        })
        materials.set(key, material)
      }
      const mesh = new THREE.Mesh(shape, material)
      mesh.matrixAutoUpdate = false
      mesh.matrix.fromArray(matrix)
      mesh.userData.expressID = element
      selection.add(mesh)
      const product = elements.get(element) ?? { parts: [], bounds: new THREE.Box3() }
      product.parts.push(mesh)
      product.bounds.union(shape.boundingBox!.clone().applyMatrix4(mesh.matrix))
      elements.set(element, product)
      bounds.union(product.bounds)
      world.add(mesh)
    }
  }

  function fitScale() {
    const halfFov = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect))
    return 1.08 / Math.sin(halfFov)
  }

  function render() {
    if (controls.enabled) renderer.render(world, camera)
  }

  function frame(box: THREE.Box3, keepOrbit: boolean) {
    const { center, radius } = box.getBoundingSphere(new THREE.Sphere())
    if (!Number.isFinite(radius) || radius <= 0) {
      if (!controls.enabled) throw Error('No visible 3D geometry found in this model.')
      return
    }
    // Tiny fittings need a closer near plane. Keep enough range to zoom back to the building.
    const modelRadius = bounds.getBoundingSphere(new THREE.Sphere()).radius
    const scale = fitScale()
    camera.near = radius / 1000
    camera.far = modelRadius * scale * 100
    camera.updateProjectionMatrix()
    if (keepOrbit) camera.position.sub(controls.target)
    else camera.position.set(1, 0.82, 1.45)
    camera.position.setLength(radius * scale).add(center)
    controls.target.copy(center)
    controls.maxDistance = modelRadius * scale * 40
    controls.minDistance = radius / 100
    controls.update()
    controls.enabled = true
    render()
  }

  function fit() {
    const visible = new THREE.Box3()
    for (const product of elements.values()) {
      if (product.parts[0].visible) visible.union(product.bounds)
    }
    frame(visible, false)
    return elements.size
  }

  function zoomToSelection() {
    const box = new THREE.Box3()
    for (const id of selection.ids) box.union(elements.get(id)!.bounds)
    if (!box.isEmpty()) frame(box, true)
  }

  function resize() {
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    // Keep the same orbit, target and relative zoom when the inspector changes aspect.
    const previous = fitScale()
    camera.aspect = width / height
    const ratio = fitScale() / previous
    if (controls.enabled && ratio !== 1) {
      camera.position.sub(controls.target).multiplyScalar(ratio).add(controls.target)
      camera.far *= ratio
      controls.maxDistance *= ratio
    }
    camera.updateProjectionMatrix()
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  controls.addEventListener('change', render)
  canvas.addEventListener('webglcontextlost', onLoss)

  return {
    add, fit, addReferences, zoomToSelection, setVisibility, showStep, boxes, inspect: selection.inspect, clearSelection: selection.clear,
    selectElement(id: number, toggle: boolean) {
      if (elements.get(id)?.parts[0].visible) selection.select(id, toggle)
    },
    selectGroup(ids: number[], name: string, toggle: boolean) {
      const visible = ids.filter(id => elements.get(id)?.parts[0].visible)
      if (visible.length) selection.selectGroup(visible, name, toggle)
    },
    showReferences(visible: boolean) {
      if (!references) return
      references.visible = visible
      render()
    },
    zoom(factor: number) {
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target)
      controls.update()
    },
    dispose() {
      observer.disconnect()
      controls.removeEventListener('change', render)
      controls.dispose()
      selection.dispose()
      canvas.removeEventListener('webglcontextlost', onLoss)
      world.clear()
      references?.geometry.dispose()
      references?.material.dispose()
      shapes.forEach(g => g.dispose())
      materials.forEach(m => m.dispose())
      buildingMaterial.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
