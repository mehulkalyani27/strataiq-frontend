import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { BUILDING, EYE_HEIGHT_M, WORLD_BOUNDS, pushOutOfBuilding } from '../../engine/pavilion-layout'
import { useSceneStore } from '../../store/scene-store'
import type { CameraWaypoint } from '../../types/contracts'

const ORBIT_HOME = new Vector3(32, 15, 36)
const ORBIT_TARGET = new Vector3(5, 4.5, 0)
const WALK_SPEED_MS = 3
const LOOK_SENSITIVITY = 0.003
const MAX_PITCH = 1.2
const TOUR_DWELL_MS = 4500
const TOUR_EASING = 2.2
const KEY_DIRECTIONS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}

function useWaypoints(): { spawn: CameraWaypoint | undefined; tour: CameraWaypoint[] } {
  const waypoints = useSceneStore((state) => state.hitlPatch.camera_waypoints)
  return useMemo(
    () => ({ spawn: waypoints.find((item) => item.id === 'spawn'), tour: waypoints.filter((item) => item.id !== 'spawn') }),
    [waypoints],
  )
}

function WalkRig({ spawn }: { spawn: CameraWaypoint | undefined }) {
  const { camera, gl } = useThree()
  const walkTarget = useSceneStore((state) => state.walkTarget)
  const setWalkTarget = useSceneStore((state) => state.setWalkTarget)
  const heldKeys = useRef(new Set<string>())
  const view = useRef({ yaw: 0, pitch: 0, dragging: false })

  useEffect(() => {
    const [x, , z] = spawn?.position_xyz ?? [0, EYE_HEIGHT_M, BUILDING.depth / 2 + 11]
    camera.position.set(x, EYE_HEIGHT_M, z)
    view.current.yaw = 0
    view.current.pitch = 0
  }, [camera, spawn])

  useEffect(() => {
    const canvas = gl.domElement
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code in KEY_DIRECTIONS) {
        heldKeys.current.add(event.code)
        setWalkTarget(null)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => heldKeys.current.delete(event.code)
    const onPointerDown = () => {
      view.current.dragging = true
    }
    const onPointerUp = () => {
      view.current.dragging = false
    }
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
    let worldX = camera.position.x
    let worldZ = camera.position.z
    const step = WALK_SPEED_MS * delta
    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.hypot(moveX, moveZ)
      worldX += ((moveX * Math.cos(yaw) - moveZ * Math.sin(yaw)) / length) * step
      worldZ += ((-moveX * Math.sin(yaw) - moveZ * Math.cos(yaw)) / length) * step
    } else if (walkTarget) {
      const dx = walkTarget[0] - worldX
      const dz = walkTarget[1] - worldZ
      const distance = Math.hypot(dx, dz)
      if (distance < 0.1) setWalkTarget(null)
      else {
        worldX += (dx / distance) * Math.min(step, distance)
        worldZ += (dz / distance) * Math.min(step, distance)
      }
    }
    const [slidX, slidZ] = pushOutOfBuilding(
      MathUtils.clamp(worldX, -WORLD_BOUNDS.x, WORLD_BOUNDS.x),
      MathUtils.clamp(worldZ, -WORLD_BOUNDS.z, WORLD_BOUNDS.z),
    )
    camera.position.set(slidX, EYE_HEIGHT_M, slidZ)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  })

  return null
}

function TourRig({ stops }: { stops: CameraWaypoint[] }) {
  const { camera } = useThree()
  const setTourLabel = useSceneStore((state) => state.setTourLabel)
  const index = useRef(0)
  const lookAt = useRef(new Vector3())
  const goalPosition = useMemo(() => new Vector3(), [])
  const goalLook = useMemo(() => new Vector3(), [])

  useEffect(() => {
    if (stops.length === 0) return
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
  }, [stops, setTourLabel])

  useFrame((_, delta) => {
    const stop = stops[(index.current - 1 + stops.length) % Math.max(stops.length, 1)]
    if (!stop) return
    goalPosition.set(...stop.position_xyz)
    goalLook.set(...stop.look_at_xyz)
    const blend = 1 - Math.exp(-TOUR_EASING * delta)
    camera.position.lerp(goalPosition, blend)
    lookAt.current.lerp(goalLook, blend)
    camera.lookAt(lookAt.current)
  })

  return null
}

function GroundClickPlane() {
  const setWalkTarget = useSceneStore((state) => state.setWalkTarget)
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.01, 0]}
      onClick={(event) => {
        if (event.delta > 6) return
        setWalkTarget([event.point.x, event.point.z])
      }}
    >
      <planeGeometry args={[WORLD_BOUNDS.x * 2, WORLD_BOUNDS.z * 2]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  )
}

export function CameraRig() {
  const mode = useSceneStore((state) => state.cameraMode)
  const { camera } = useThree()
  const { spawn, tour } = useWaypoints()

  useEffect(() => {
    if (mode === 'ORBIT') {
      camera.position.copy(ORBIT_HOME)
      camera.lookAt(ORBIT_TARGET)
    }
  }, [mode, camera])

  if (mode === 'WALK') {
    return (
      <>
        <WalkRig spawn={spawn} />
        <GroundClickPlane />
      </>
    )
  }
  if (mode === 'TOUR') return <TourRig stops={tour} />
  return <OrbitControls makeDefault target={ORBIT_TARGET} enableDamping minDistance={12} maxDistance={80} maxPolarAngle={Math.PI / 2.05} />
}
