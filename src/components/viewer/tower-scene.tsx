import { ContactShadows, Grid, Sky } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo } from 'react'
import { EdgesGeometry, BoxGeometry } from 'three'
import { useListings } from '../../hooks/use-listings'
import { SLAB_THICKNESS_M, getTemplateGeometry } from '../../engine/template-geometry'
import {
  FLOOR_COLORS,
  STAGING_DIMENSIONS,
  WALL_COLORS,
  kelvinToColor,
  materialColorFor,
  sunPosition,
} from '../../engine/pavilion-layout'
import { useSceneStore } from '../../store/scene-store'
import { useTowerStore } from '../../store/tower-store'
import type { ManifestSlot, TemplateManifest, UnitStatus } from '../../types/contracts'
import { DEFAULT_LIGHTING_RIG } from '../../types/scene'
import { showcaseAssetsFor } from '../../hooks/use-showcase-assets'
import { BakedModel, ModelBoundary } from './baked-model'
import { UnitVolume } from './unit-volume'

const SUN_DISTANCE_M = 60
const DEFAULT_FOOTPRINT = { width: 27, depth: 12 }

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
      <fog attach="fog" args={['#e4eaea', 140, 520]} />
      <Sky sunPosition={sun} turbidity={4} rayleigh={1.4} mieCoefficient={0.004} />
      <hemisphereLight args={['#e4edf0', '#e6dccb', 1.05]} />
      <directionalLight position={sun} color={sunColor} intensity={3} />
    </>
  )
}

function Site() {
  return (
    <group>
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[600, 48]} />
        <meshStandardMaterial color="#ebe5d8" roughness={1} />
      </mesh>
      <Grid
        position={[0, -0.02, 0]}
        args={[10, 10]}
        cellSize={2}
        cellThickness={0.6}
        cellColor="#d6cdbb"
        sectionSize={10}
        sectionThickness={1}
        sectionColor="#bdb29d"
        fadeDistance={260}
        fadeStrength={1.4}
        infiniteGrid
      />
    </group>
  )
}

function GhostFloor({ slot, width, depth, centerX, centerZ }: { slot: ManifestSlot; width: number; depth: number; centerX: number; centerZ: number }) {
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(width, SLAB_THICKNESS_M, depth)), [width, depth])
  return (
    <lineSegments geometry={edges} position={[centerX + slot.alignment_offset_xy[0], slot.z_elevation_m - SLAB_THICKNESS_M / 2, centerZ + slot.alignment_offset_xy[1]]}>
      <lineBasicMaterial color="#b9b0a0" transparent opacity={0.55} />
    </lineSegments>
  )
}

interface FloorInstanceProps {
  slot: ManifestSlot
  template: TemplateManifest
  roofNeeded: boolean
  active: boolean
  statusByCode: Map<string, UnitStatus>
  modelUrl: string | null
}

function FloorInstance({ slot, template, roofNeeded, active, statusByCode, modelUrl }: FloorInstanceProps) {
  const geometry = getTemplateGeometry(template)
  const wallColor = useSceneStore((state) => materialColorFor(state.hitlPatch, 'facade', '#cfc8ba', WALL_COLORS))
  const floorColor = useSceneStore((state) => materialColorFor(state.hitlPatch, 'floors', '#b88a58', FLOOR_COLORS))
  const stagedVisible = useSceneStore((state) => state.stagedAssetsVisible)
  const stagedAssets = useSceneStore((state) => state.hitlPatch.staging_assets)
  const walking = useSceneStore((state) => state.cameraMode === 'WALK')
  const ceiling = slot.ceiling_height_m
  const processing = slot.status === 'PROCESSING'

  const procedural = (
    <>
      {geometry.roomFloors && (
        <mesh geometry={geometry.roomFloors} position={[0, 0.01, 0]}>
          <meshStandardMaterial color={floorColor} roughness={0.7} />
        </mesh>
      )}
      <mesh geometry={geometry.walls} scale={[1, ceiling, 1]}>
        <meshStandardMaterial color={wallColor} roughness={0.85} transparent={processing} opacity={processing ? 0.4 : 1} />
      </mesh>
    </>
  )

  return (
    <group position={[slot.alignment_offset_xy[0], slot.z_elevation_m, slot.alignment_offset_xy[1]]}>
      <mesh position={[geometry.centerX, -SLAB_THICKNESS_M / 2, geometry.centerZ]}>
        <boxGeometry args={[geometry.width + 0.4, SLAB_THICKNESS_M, geometry.depth + 0.4]} />
        <meshStandardMaterial color={wallColor} roughness={0.8} transparent={processing} opacity={processing ? 0.4 : 1} />
      </mesh>
      {roofNeeded && (
        <mesh position={[geometry.centerX, ceiling + SLAB_THICKNESS_M / 2, geometry.centerZ]}>
          <boxGeometry args={[geometry.width + 1.2, SLAB_THICKNESS_M, geometry.depth + 1.2]} />
          <meshStandardMaterial color={wallColor} roughness={0.6} />
        </mesh>
      )}
      {modelUrl ? (
        <ModelBoundary fallback={procedural}>
          <Suspense fallback={procedural}>
            <BakedModel url={modelUrl} showCeilings={walking && active} />
          </Suspense>
        </ModelBoundary>
      ) : (
        procedural
      )}
      {template.unit_shells.map((shell) => {
        const code = slot.units.find((unit) => unit.local_unit_id === shell.local_id)?.unit_code
        const volume = geometry.unitVolumes.get(shell.local_id)
        if (!code || !volume) return null
        return <UnitVolume key={code} code={code} geometry={volume} height={ceiling} status={statusByCode.get(code) ?? 'AVAILABLE'} interactive={active} />
      })}
      {active &&
        stagedVisible &&
        stagedAssets.map((asset, index) => {
          const [width, height, depth] = STAGING_DIMENSIONS[asset.asset_id] ?? [1, 1, 1]
          return (
            <mesh key={`${asset.asset_id}-${index}`} position={[asset.position_xz[0], height / 2, asset.position_xz[1]]} rotation={[0, (asset.rotation_deg * Math.PI) / 180, 0]}>
              <boxGeometry args={[width, height, depth]} />
              <meshStandardMaterial color="#8a7f6e" roughness={0.8} />
            </mesh>
          )
        })}
    </group>
  )
}

export function TowerScene() {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const activeFloor = useTowerStore((state) => state.activeFloor)
  const unitStatuses = useSceneStore((state) => state.unitStatuses)
  const listings = useListings()
  const statusByCode = useMemo(() => {
    const map = new Map<string, UnitStatus>(listings.map((listing) => [listing.code, listing.status]))
    for (const [code, status] of Object.entries(unitStatuses)) map.set(code, status)
    return map
  }, [listings, unitStatuses])

  const footprint = useMemo(() => {
    const first = building?.slots.map((slot) => (slot.template_id ? templates[slot.template_id] : undefined)).find(Boolean)
    if (!first) return { ...DEFAULT_FOOTPRINT, centerX: 0, centerZ: 0 }
    const geometry = getTemplateGeometry(first)
    return { width: geometry.width, depth: geometry.depth, centerX: geometry.centerX, centerZ: geometry.centerZ }
  }, [building, templates])

  const modelUrlFor = (templateId: string | null): string | null => {
    if (!templateId) return null
    const entry = building?.templates.find((template) => template.id === templateId)
    return showcaseAssetsFor(entry?.manifest_path ?? null, templates[templateId]?.assets).modelUrl
  }

  if (!building) return null
  return (
    <>
      <Lighting />
      <Site />
      <mesh position={[footprint.centerX, -0.2, footprint.centerZ]}>
        <boxGeometry args={[footprint.width + 10, 0.4, footprint.depth + 14]} />
        <meshStandardMaterial color="#e6dccb" roughness={0.9} />
      </mesh>
      {building.slots.map((slot, index) => {
        const template = slot.template_id ? templates[slot.template_id] : undefined
        if (!template || slot.status === 'FAILED') {
          return <GhostFloor key={slot.floor_number} slot={slot} {...footprint} />
        }
        const above = building.slots[index + 1]
        return (
          <FloorInstance
            key={slot.floor_number}
            slot={slot}
            template={template}
            roofNeeded={above?.status !== 'READY'}
            active={slot.floor_number === activeFloor}
            statusByCode={statusByCode}
            modelUrl={modelUrlFor(slot.template_id)}
          />
        )
      })}
      <ContactShadows position={[0, 0.02, 0]} scale={80} blur={2.6} opacity={0.5} far={14} frames={1} />
    </>
  )
}
