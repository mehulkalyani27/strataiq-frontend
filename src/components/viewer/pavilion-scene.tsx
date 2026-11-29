import { ContactShadows, Sky } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  BUILDING,
  FLOOR_COLORS,
  STAGING_DIMENSIONS,
  UNIT_SLOTS,
  WALL_COLORS,
  floorSurfaceY,
  kelvinToColor,
  materialColorFor,
  sunPosition,
} from '../../engine/pavilion-layout'
import { useSceneStore } from '../../store/scene-store'
import { DEFAULT_LIGHTING_RIG } from '../../types/scene'
import { UnitVolume } from './unit-volume'

const MULLION_SPACING_M = 1.5
const SUN_DISTANCE_M = 60

function Lighting() {
  const rig = useSceneStore((state) => state.hitlPatch.lighting_rig) ?? DEFAULT_LIGHTING_RIG
  const gl = useThree((state) => state.gl)
  const sun = useMemo(() => sunPosition(rig.sun_elevation_deg, rig.sun_azimuth_deg, SUN_DISTANCE_M), [rig])
  const sunColor = useMemo(() => kelvinToColor(rig.room_light_kelvin), [rig.room_light_kelvin])

  useEffect(() => {
    gl.toneMappingExposure = rig.exposure
  }, [gl, rig.exposure])

  return (
    <>
      <fog attach="fog" args={['#e4eaea', 110, 330]} />
      <Sky sunPosition={sun} turbidity={4} rayleigh={1.4} mieCoefficient={0.004} />
      <hemisphereLight args={['#e4edf0', '#e6dccb', 1.05]} />
      <directionalLight position={sun} color={sunColor} intensity={3} />
    </>
  )
}

function Facade() {
  const wallColor = useSceneStore((state) => materialColorFor(state.hitlPatch, 'facade', '#cfc8ba', WALL_COLORS))
  const floorColor = useSceneStore((state) => materialColorFor(state.hitlPatch, 'floors', '#b88a58', FLOOR_COLORS))
  const { width, depth, floorHeight, slab, floors } = BUILDING
  const totalHeight = floors * floorHeight
  const mullionCount = Math.floor(width / MULLION_SPACING_M) + 1

  return (
    <group>
      {Array.from({ length: floors }, (_, floor) => {
        const overhang = floor % 2 === 1 ? 1.4 : 0.5
        return (
          <mesh key={`slab-${floor}`} position={[0, floor * floorHeight, overhang / 2]}>
            <boxGeometry args={[width + 0.8, slab, depth + overhang]} />
            <meshStandardMaterial color={floor === 0 ? floorColor : wallColor} roughness={0.7} />
          </mesh>
        )
      })}

      <mesh position={[0, totalHeight + slab / 2, 1]}>
        <boxGeometry args={[width + 3.2, slab * 1.4, depth + 3]} />
        <meshStandardMaterial color={wallColor} roughness={0.6} />
      </mesh>
      {Array.from({ length: 14 }, (_, index) => (
        <mesh key={`louver-${index}`} position={[-width / 2 - 1 + index * 1.7, totalHeight + slab + 0.35, 1]}>
          <boxGeometry args={[0.06, 0.5, depth + 2]} />
          <meshStandardMaterial color="#e9e2d3" roughness={0.6} />
        </mesh>
      ))}

      <mesh position={[0, totalHeight / 2, -depth / 2]}>
        <boxGeometry args={[width, totalHeight, 0.35]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>
      {[-width / 2, width / 2].map((x) => (
        <mesh key={`side-${x}`} position={[x, totalHeight / 2, 0]}>
          <boxGeometry args={[0.35, totalHeight, depth]} />
          <meshStandardMaterial color={wallColor} roughness={0.85} />
        </mesh>
      ))}
      {[-width / 4, 0, width / 4].map((x) =>
        Array.from({ length: floors }, (_, floor) => (
          <mesh key={`party-${x}-${floor}`} position={[x, floor * floorHeight + floorHeight / 2, 0]}>
            <boxGeometry args={[0.2, floorHeight - slab, depth - 0.2]} />
            <meshStandardMaterial color={wallColor} roughness={0.9} />
          </mesh>
        )),
      )}

      <mesh position={[0, totalHeight / 2, depth / 2]}>
        <boxGeometry args={[width, totalHeight, 0.05]} />
        <meshPhysicalMaterial color="#d3e4e9" transparent opacity={0.14} roughness={0.05} metalness={0.1} depthWrite={false} />
      </mesh>
      {Array.from({ length: mullionCount }, (_, index) => (
        <mesh key={`mullion-${index}`} position={[-width / 2 + index * MULLION_SPACING_M, totalHeight / 2, depth / 2 + 0.05]}>
          <boxGeometry args={[0.07, totalHeight, 0.14]} />
          <meshStandardMaterial color="#4a463e" roughness={0.45} metalness={0.5} />
        </mesh>
      ))}
    </group>
  )
}

function Landscape() {
  const { width, depth } = BUILDING
  return (
    <group>
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[400, 48]} />
        <meshStandardMaterial color="#ebe5d8" roughness={1} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[width + 10, 0.4, depth + 14]} />
        <meshStandardMaterial color="#e6dccb" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.005, depth / 2 + 5.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width - 4, 3.6]} />
        <meshStandardMaterial color="#8fb0b8" roughness={0.05} metalness={0.4} />
      </mesh>
      {[-9, -3, 3, 9].map((x) => (
        <group key={`tree-${x}`} position={[x, 0, depth / 2 + 8.5]}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.07, 0.1, 1.8, 8]} />
            <meshStandardMaterial color="#5b4a37" />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <sphereGeometry args={[1.1, 20, 16]} />
            <meshStandardMaterial color="#86a38b" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function StagedAssets() {
  const visible = useSceneStore((state) => state.stagedAssetsVisible)
  const assets = useSceneStore((state) => state.hitlPatch.staging_assets)
  if (!visible) return null
  return (
    <group>
      {assets.map((asset, index) => {
        const [width, height, depth] = STAGING_DIMENSIONS[asset.asset_id] ?? [1, 1, 1]
        return (
          <mesh
            key={`${asset.asset_id}-${index}`}
            position={[asset.position_xz[0], floorSurfaceY(0) + BUILDING.slab / 2 + height / 2, asset.position_xz[1]]}
            rotation={[0, (asset.rotation_deg * Math.PI) / 180, 0]}
          >
            <boxGeometry args={[width, height, depth]} />
            <meshStandardMaterial color="#8a7f6e" roughness={0.8} />
          </mesh>
        )
      })}
    </group>
  )
}

export function PavilionScene() {
  return (
    <>
      <Lighting />
      <Landscape />
      <Facade />
      <StagedAssets />
      {UNIT_SLOTS.map(({ listing, slot }) => (
        <UnitVolume key={listing.id} listing={listing} slot={slot} />
      ))}
      <ContactShadows position={[0, 0.02, 0]} scale={60} blur={2.6} opacity={0.5} far={14} frames={1} />
    </>
  )
}
