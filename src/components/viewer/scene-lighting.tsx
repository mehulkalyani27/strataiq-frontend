import { Sky } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, DirectionalLight, Object3D, PMREMGenerator, Vector3 } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { LightingSpec } from '../../types/contracts'

const SKY_DISTANCE_M = 60
const FOG_NEAR_M = 140
const FOG_FAR_M = 520
const SHADOW_NEAR_M = 0.1
const POINT_DECAY = 2

export interface ShadowVolume {
  center: readonly [number, number, number]
  radius: number
  mapSize: number
}

interface SceneLightingProps {
  spec: LightingSpec
  shadow: ShadowVolume
  /** Template-space origin of the visible floor; room lights are only needed while walking inside it. */
  roomLightsAt: readonly [number, number, number] | null
}

/** Applies the resolved lighting spec: tone mapping, environment, hemisphere fill, one shadow-casting sun, room lights. */
export function SceneLighting({ spec, shadow, roomLightsAt }: SceneLightingProps) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const sun = useRef<DirectionalLight>(null)
  const target = useMemo(() => new Object3D(), [])
  const toward = useMemo(() => new Vector3(...spec.sun.direction), [spec.sun.direction])

  useEffect(() => {
    gl.toneMapping = ACESFilmicToneMapping
    gl.toneMappingExposure = spec.exposure
  }, [gl, spec.exposure])

  useEffect(() => {
    const room = new RoomEnvironment()
    const pmrem = new PMREMGenerator(gl)
    const environment = pmrem.fromScene(room, 0.04).texture
    scene.environment = environment
    room.dispose()
    pmrem.dispose()
    return () => {
      scene.environment = null
      environment.dispose()
    }
  }, [gl, scene])
  useEffect(() => {
    scene.environmentIntensity = spec.sky.environment_intensity
  }, [scene, spec.sky.environment_intensity])

  useLayoutEffect(() => {
    const light = sun.current
    if (!light) return
    const [cx, cy, cz] = shadow.center
    target.position.set(cx, cy, cz)
    light.position.set(cx, cy, cz).addScaledVector(toward, shadow.radius * 2)
    const camera = light.shadow.camera
    Object.assign(camera, { left: -shadow.radius, right: shadow.radius, top: shadow.radius, bottom: -shadow.radius, near: SHADOW_NEAR_M, far: shadow.radius * 4 })
    camera.updateProjectionMatrix()
    light.shadow.mapSize.set(shadow.mapSize, shadow.mapSize)
    light.shadow.map?.dispose()
    light.shadow.map = null
  }, [shadow.center, shadow.radius, shadow.mapSize, toward, target])

  const skySun: [number, number, number] = [toward.x * SKY_DISTANCE_M, toward.y * SKY_DISTANCE_M, toward.z * SKY_DISTANCE_M]
  return (
    <>
      <fog attach="fog" args={[spec.sky.background, FOG_NEAR_M, FOG_FAR_M]} />
      <Sky sunPosition={skySun} turbidity={4} rayleigh={1.4} mieCoefficient={0.004} />
      <hemisphereLight args={[spec.sky.hemisphere_sky, spec.sky.hemisphere_ground, spec.sky.hemisphere_intensity]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        target={target}
        color={spec.sun.color}
        intensity={spec.sun.intensity}
        castShadow
        shadow-bias={spec.shadow.bias}
        shadow-normalBias={spec.shadow.normal_bias}
      />
      {roomLightsAt &&
        spec.interior_lights.map((light, index) => (
          <pointLight
            key={index}
            color={light.color}
            intensity={light.intensity}
            distance={light.distance}
            decay={POINT_DECAY}
            position={[roomLightsAt[0] + light.position[0], roomLightsAt[1] + light.position[1], roomLightsAt[2] + light.position[2]]}
          />
        ))}
    </>
  )
}
