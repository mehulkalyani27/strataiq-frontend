import * as THREE from 'three'
import { createArchitecture } from './architecture'

function createGrid() {
  const points: number[] = []
  const colors: number[] = []
  const color = new THREE.Color(0x6db6bd)
  for (let i = -12; i <= 12; i++) {
    for (let j = -12; j < 12; j++) {
      for (const direction of [1, -1]) {
        for (const k of [j, j + 1]) {
          points.push(direction === 1 ? i : k, -.37, direction === 1 ? k : i)
          colors.push(color.r, color.g, color.b, Math.max(0, 1 - Math.hypot(i, k) / 11) * .38)
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
}

export function createPreview(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw Error('WebGL unavailable')
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-9, 9, 5, -5, .1, 60)
  camera.position.z = 25
  const key = new THREE.DirectionalLight(0xfff9eb, 2.1)
  key.position.set(-4, 8, 5)
  const rim = new THREE.DirectionalLight(0x87dfff, 1.8)
  rim.position.set(4, 4, -5)
  const architecture = createArchitecture()
  const { model } = architecture
  const grid = createGrid()
  model.add(grid)
  const tilt = new THREE.Group()
  tilt.add(model)
  scene.add(tilt, key, rim, new THREE.HemisphereLight(0xe6f4ff, 0x8193a5, 1.65))

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0, height = 0, frame = 0, previous = 0, time = 0
  let expanded = false, draggingFile = false, gap = 0
  let yaw = -.63, pitch = .42, interacted = false
  let gesture: { id: number; x: number; y: number; yaw: number; pitch: number } | undefined
  let moved = false

  function schedule() {
    if (!frame && width && height && !document.hidden) frame = requestAnimationFrame(draw)
  }

  function draw(now: number) {
    frame = 0
    const active = gesture || Math.abs(gap - Number(expanded || draggingFile)) > .001
    // Throttle idle motion. With reduced motion only redraw in response to changes.
    if (!active && !interacted && !reduced.matches && now - previous < 1000 / 25) return schedule()
    const dt = Math.min(.05, (now - previous) / 1000)
    previous = now
    if (!reduced.matches) time += dt
    const ease = reduced.matches ? 1 : 1 - Math.exp(-dt * 9)
    gap = THREE.MathUtils.lerp(gap, Number(expanded || draggingFile), ease)
    architecture.separate(gap * 1.28)
    const idle = !interacted && !reduced.matches ? .19 * Math.sin(time * .56) : 0
    model.rotation.y = yaw + idle
    model.position.y = -2.02 - gap * 1.28
    tilt.rotation.x = pitch - .075 * gap

    const span = Math.max(10.15 + gap * 2.6 + (pitch - .42) * 5, 15.2 * height / width)
    camera.top = span / 2
    camera.right = span * width / (height * 2)
    camera.left = -camera.right
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (!reduced.matches && (!interacted || Math.abs(gap - Number(expanded || draggingFile)) > .001)) schedule()
  }

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) {
      cancelAnimationFrame(frame)
      frame = 0
      return
    }
    renderer.setPixelRatio(THREE.MathUtils.clamp(devicePixelRatio, 1.5, 2))
    renderer.setSize(width, height, false)
    schedule()
  }

  function stopIdle() {
    if (!interacted) yaw = model.rotation.y
    interacted = true
  }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    stopIdle()
    canvas.setPointerCapture(event.pointerId)
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch }
    moved = false
  }

  function move(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (Math.hypot(dx, dy) > 4) moved = true
    if (moved) {
      yaw = gesture.yaw + dx * Math.PI * 2 / width
      pitch = THREE.MathUtils.clamp(gesture.pitch + dy / height, .14, .72)
    }
    schedule()
  }

  function release() {
    gesture = undefined
  }
  function click(event: MouseEvent) {
    if (event.detail && moved) event.preventDefault()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('click', click)
  reduced.addEventListener('change', schedule)
  document.addEventListener('visibilitychange', schedule)
  resize()

  return {
    setState(split: boolean, drop: boolean) {
      expanded = split
      draggingFile = drop
      schedule()
    },
    rotate(step: number) {
      stopIdle()
      yaw += step
      schedule()
    },
    dispose() {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', schedule)
      reduced.removeEventListener('change', schedule)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', release)
      canvas.removeEventListener('click', click)
      observer.disconnect()
      architecture.dispose()
      grid.geometry.dispose()
      grid.material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
