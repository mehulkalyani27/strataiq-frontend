import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { clampToBounds, slideAgainstWalls, type WallSegment } from '../../engine/colliders'
import { getTemplateGeometry } from '../../engine/template-geometry'
import { EYE_HEIGHT_M } from '../../engine/tower-layout'
import { useActiveFloor, type ActiveFloor } from '../../hooks/use-active-floor'
import { useSceneStore } from '../../store/scene-store'
import { useTowerStore } from '../../store/tower-store'

const WALK_SPEED_MS = 3
const LOOK_SENSITIVITY = 0.003
const MAX_PITCH = 1.2
const TOUR_DWELL_MS = 4500
const TOUR_EASING = 2.2
const KEY_DIRECTIONS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
} // prettier-ignore

function useOrbitFraming() {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  return useMemo(() => {
    const built = building?.slots.filter((slot) => slot.status === 'READY' && slot.template_id && templates[slot.template_id]) ?? []
    const first = built[0]
    const template = first?.template_id ? templates[first.template_id] : undefined
    if (!building || !first || !template) {
      return { target: new Vector3(0, 4, 0), home: new Vector3(32, 15, 36) }
    }
    const geometry = getTemplateGeometry(template)
    const low = Math.min(...built.map((slot) => slot.z_elevation_m))
    const high = Math.max(...built.map((slot) => slot.z_elevation_m + slot.floor_height_m))
    const target = new Vector3(geometry.centerX + first.alignment_offset_xy[0], (low + high) / 2, geometry.centerZ + first.alignment_offset_xy[1])
    const distance = Math.max(38, (high - low) * 2.2, geometry.width * 2.1)
    return { target, home: target.clone().add(new Vector3(distance * 0.62, distance * 0.28, distance * 0.72)) }
  }, [building, templates])
}

function useColliders(floor: ActiveFloor): { segments: WallSegment[]; bounds: { min: { x: number; z: number }; max: { x: number; z: number } } } {
  return useMemo(() => {
    const [ox, , oz] = floor.origin
    const { min, max } = floor.template.bounds
    return {
      segments: floor.template.wall_colliders.map((c) => [c.start[0] + ox, c.start[1] + oz, c.end[0] + ox, c.end[1] + oz] as const),
      bounds: { min: { x: min.x + ox, z: min.z + oz }, max: { x: max.x + ox, z: max.z + oz } },
    }
  }, [floor])
}

function WalkRig({ floor }: { floor: ActiveFloor }) {
  const { camera, gl } = useThree()
  const walkTarget = useSceneStore((state) => state.walkTarget)
  const setWalkTarget = useSceneStore((state) => state.setWalkTarget)
  const { segments, bounds } = useColliders(floor)
  const heldKeys = useRef(new Set<string>())
  const view = useRef({ yaw: 0, pitch: 0, dragging: false })
  const eyeY = floor.origin[1] + EYE_HEIGHT_M

  useEffect(() => {
    const { position, yaw_degrees } = floor.template.spawn
    camera.position.set(floor.origin[0] + position.x, eyeY, floor.origin[2] + position.z)
    view.current.yaw = -MathUtils.degToRad(yaw_degrees)
    view.current.pitch = 0
    setWalkTarget(null)
  }, [camera, floor.slot.floor_number, floor.template.template_id, eyeY, floor.origin, floor.template.spawn, setWalkTarget])

  useEffect(() => {
    const canvas = gl.domElement
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code in KEY_DIRECTIONS) {
        heldKeys.current.add(event.code)
        setWalkTarget(null)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => heldKeys.current.delete(event.code)
    const onPointerDown = () => (view.current.dragging = true)
    const onPointerUp = () => (view.current.dragging = false)
    const onPointerMove = (event: PointerEvent) => {
      if (!view.current.dragging) return
      view.current.yaw -= event.movementX * LOOK_SENSITIVITY
      view.current.pitch = MathUtils.clamp(view.current.pitch - event.movementY * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
    }
  }, [gl, setWalkTarget])

  useFrame((_, delta) => {
    const { yaw, pitch } = view.current
    let moveX = 0
    let moveZ = 0
    heldKeys.current.forEach((code) => {
      const direction = KEY_DIRECTIONS[code]
      if (direction) {
        moveX += direction[0]
        moveZ += direction[1]
      }
    })
    let nextX = camera.position.x
    let nextZ = camera.position.z
    const step = WALK_SPEED_MS * delta
    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.hypot(moveX, moveZ)
      nextX += ((moveX * Math.cos(yaw) - moveZ * Math.sin(yaw)) / length) * step
      nextZ += ((-moveX * Math.sin(yaw) - moveZ * Math.cos(yaw)) / length) * step
    } else if (walkTarget) {
      const dx = walkTarget[0] - nextX
      const dz = walkTarget[1] - nextZ
      const distance = Math.hypot(dx, dz)
      if (distance < 0.1) setWalkTarget(null)
      else {
        nextX += (dx / distance) * Math.min(step, distance)
        nextZ += (dz / distance) * Math.min(step, distance)
      }
    }
    const [slideX, slideZ] = slideAgainstWalls(...clampToBounds(nextX, nextZ, bounds), segments)
    camera.position.set(slideX, eyeY, slideZ)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  })

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[(bounds.min.x + bounds.max.x) / 2, floor.origin[1] + 0.02, (bounds.min.z + bounds.max.z) / 2]}
      onClick={(event) => {
        if (event.delta > 6) return
        setWalkTarget([event.point.x, event.point.z])
      }}
    >
      <planeGeometry args={[bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  )
}

function TourRig({ floor }: { floor: ActiveFloor }) {
  const { camera } = useThree()
  const setTourLabel = useSceneStore((state) => state.setTourLabel)
  const index = useRef(0)
  const lookAt = useRef(new Vector3())
  const goalPosition = useMemo(() => new Vector3(), [])
  const goalLook = useMemo(() => new Vector3(), [])
  const stops = floor.template.tour

  useEffect(() => {
    if (stops.length === 0) return
    index.current = 0
    const advance = () => {
      const stop = stops[index.current % stops.length]
      if (stop) setTourLabel(stop.label)
      index.current += 1
    }
    advance()
    const timer = setInterval(advance, TOUR_DWELL_MS)
    return () => {
      clearInterval(timer)
      setTourLabel(null)
    }
  }, [stops, setTourLabel, floor.slot.floor_number])

  useFrame((_, delta) => {
    const stop = stops[(index.current - 1 + stops.length) % Math.max(stops.length, 1)]
    if (!stop) return
    const [ox, oy, oz] = floor.origin
    goalPosition.set(stop.position_xyz[0] + ox, stop.position_xyz[1] + oy, stop.position_xyz[2] + oz)
    goalLook.set(stop.look_at_xyz[0] + ox, stop.look_at_xyz[1] + oy, stop.look_at_xyz[2] + oz)
    const blend = 1 - Math.exp(-TOUR_EASING * delta)
    camera.position.lerp(goalPosition, blend)
    lookAt.current.lerp(goalLook, blend)
    camera.lookAt(lookAt.current)
  })
  return null
}

export function CameraRig() {
  const mode = useSceneStore((state) => state.cameraMode)
  const { camera } = useThree()
  const floor = useActiveFloor()
  const framing = useOrbitFraming()

  useEffect(() => {
    if (mode === 'ORBIT') {
      camera.position.copy(framing.home)
      camera.lookAt(framing.target)
    }
  }, [mode, camera, framing])

  if (mode === 'WALK' && floor) return <WalkRig floor={floor} />
  if (mode === 'TOUR' && floor) return <TourRig floor={floor} />
  return <OrbitControls makeDefault target={framing.target} enableDamping minDistance={10} maxDistance={420} maxPolarAngle={Math.PI / 2.05} />
}
