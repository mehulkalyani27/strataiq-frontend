import { MeshStandardMaterial, Raycaster, Vector2, DoubleSide, type Mesh, type PerspectiveCamera, type BufferGeometry } from 'three'

export type Part = Mesh<BufferGeometry, MeshStandardMaterial>

export function createSelection(canvas: HTMLCanvasElement, camera: PerspectiveCamera, render: () => void,
  getParts: (id: number) => Part[], onSelect: (ids: number[], active?: number, group?: string) => void) {
  const selected = new Set<number>()
  const parts: Part[] = []
  const originals = new Map<Part, MeshStandardMaterial>()
  const highlight = new MeshStandardMaterial({
    color: 0xa0eb29, emissive: 0x426700, side: DoubleSide, roughness: .65,
  })
  const ray = new Raycaster()
  let group: string | undefined
  let press: { pointer: number; x: number; y: number } | undefined

  function remove(id: number) {
    selected.delete(id)
    for (const part of getParts(id)) {
      part.material = originals.get(part)!
      originals.delete(part)
    }
  }

  function add(id: number) {
    selected.add(id)
    // Swap every placement of this product, leaving shared materials untouched.
    for (const part of getParts(id)) {
      originals.set(part, part.material)
      part.material = highlight
    }
  }

  function publish() {
    render()
    onSelect([...selected], undefined, group)
  }

  function select(id: number | null, toggle = false) {
    if (toggle && id === null) return
    if (!toggle) {
      for (const previous of selected) remove(previous)
    }
    if (id !== null) {
      if (selected.has(id)) remove(id)
      else add(id)
    }
    group = undefined
    publish()
  }

  // Toggling a fully selected group removes it, matching a single element toggle.
  function selectGroup(ids: number[], name: string, toggle: boolean) {
    const deselect = toggle && ids.every(id => selected.has(id))
    const extending = toggle && !deselect && selected.size > 0
    if (!toggle) {
      for (const previous of selected) remove(previous)
    }
    for (const id of ids) {
      if (deselect) remove(id)
      else if (!selected.has(id)) add(id)
    }
    group = deselect || extending ? undefined : name
    publish()
  }

  function down(event: PointerEvent) {
    press = event.isPrimary && event.button === 0
      ? { pointer: event.pointerId, x: event.clientX, y: event.clientY } : undefined
  }
  function cancel() { press = undefined }
  function move(event: PointerEvent) {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) cancel()
  }
  function up(event: PointerEvent) {
    move(event)
    if (press?.pointer !== event.pointerId) return
    cancel()
    const rect = canvas.getBoundingClientRect()
    const pointer = new Vector2(
      2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height,
    )
    ray.setFromCamera(pointer, camera)
    // Ignore completely transparent surfaces and intersections clipped by the camera.
    const hit = ray.intersectObjects<Part>(parts.filter(part => part.visible), false).find(({ object, point }) => {
      const depth = -point.applyMatrix4(camera.matrixWorldInverse).z
      return object.material.opacity > 0 && depth >= camera.near && depth <= camera.far
    })
    select(hit?.object.userData.expressID ?? null, event.ctrlKey || event.metaKey)
  }

  const events = new AbortController()
  const options = { signal: events.signal }
  canvas.addEventListener('pointerdown', down, options)
  canvas.addEventListener('pointermove', move, options)
  canvas.addEventListener('pointercancel', cancel, options)
  canvas.addEventListener('pointerup', up, options)

  return {
    add: (part: Part) => parts.push(part),
    select,
    selectGroup,
    get group() { return group },
    ids: selected as ReadonlySet<number>,
    inspect(id: number) {
      if (selected.has(id)) onSelect([...selected], id, group)
    },
    clear: () => select(null),
    dispose() {
      events.abort()
      highlight.dispose()
    },
  }
}
