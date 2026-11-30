import { ContactShadows, Grid } from '@react-three/drei'
import { Suspense, useEffect, useMemo } from 'react'
import { EdgesGeometry, BoxGeometry } from 'three'
import { useListings } from '../../hooks/use-listings'
import { SLAB_THICKNESS_M, disposeTemplateGeometry, getLevelGeometry, levelFor, templateFootprint } from '../../engine/template-geometry'
import { STAGING_DIMENSIONS, WALL_COLORS, materialColorFor } from '../../engine/material-palette'
import { useSceneStore } from '../../store/scene-store'
import { useTowerStore } from '../../store/tower-store'
import type { ManifestSlot, TemplateLevel, TemplateManifest, UnitStatus } from '../../types/contracts'
import { showcaseAssetsFor } from '../../hooks/use-showcase-assets'
import { useActiveFloor } from '../../hooks/use-active-floor'
import { useLightingSpec } from '../../hooks/use-lighting-spec'
import { ModelErrorBoundary, SceneModel } from './scene-model'
import { SceneLighting, type ShadowVolume } from './scene-lighting'
import { UnitVolume } from './unit-volume'

const TOWER_SHADOW_MARGIN_M = 6
const TOWER_SHADOW_MAP_SIZE = 4096

function Site() {
  return (
    <group>
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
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
  const edges = useMemo(() => {
    const box = new BoxGeometry(width, SLAB_THICKNESS_M, depth)
    const outline = new EdgesGeometry(box)
    box.dispose()
    return outline
  }, [width, depth])
  useEffect(() => () => edges.dispose(), [edges])
  return (
    <lineSegments geometry={edges} position={[centerX, slot.z_elevation_m - SLAB_THICKNESS_M / 2, centerZ]}>
      <lineBasicMaterial color="#b9b0a0" transparent opacity={0.55} />
    </lineSegments>
  )
}

interface FloorInstanceProps {
  slot: ManifestSlot
  level: TemplateLevel
  roofNeeded: boolean
  active: boolean
  statusByCode: Map<string, UnitStatus | null>
  modelUrl: string | null
}

function FloorInstance({ slot, level, roofNeeded, active, statusByCode, modelUrl }: FloorInstanceProps) {
  const geometry = getLevelGeometry(level)
  const wallColor = useSceneStore((state) => materialColorFor(state.hitlPatch, 'facade', '#cfc8ba', WALL_COLORS))
  const stagedVisible = useSceneStore((state) => state.stagedAssetsVisible)
  const stagedAssets = useSceneStore((state) => state.hitlPatch.staging_assets)
  const walking = useSceneStore((state) => state.cameraMode === 'WALK')
  const ceiling = slot.ceiling_height_m
  const processing = slot.status === 'PROCESSING'

  return (
    <group position={[0, slot.z_elevation_m, 0]}>
      <mesh position={[geometry.centerX, -SLAB_THICKNESS_M / 2, geometry.centerZ]} castShadow receiveShadow>
        <boxGeometry args={[geometry.width + 0.4, SLAB_THICKNESS_M, geometry.depth + 0.4]} />
        <meshStandardMaterial color={wallColor} roughness={0.8} transparent={processing} opacity={processing ? 0.4 : 1} />
      </mesh>
      {roofNeeded && (
        <mesh position={[geometry.centerX, ceiling + SLAB_THICKNESS_M / 2, geometry.centerZ]} castShadow receiveShadow>
          <boxGeometry args={[geometry.width + 1.2, SLAB_THICKNESS_M, geometry.depth + 1.2]} />
          <meshStandardMaterial color={wallColor} roughness={0.6} />
        </mesh>
      )}
      {modelUrl && (
        <ModelErrorBoundary url={modelUrl}>
          <Suspense fallback={null}>
            <SceneModel url={modelUrl} node={level.glb_node} showCeilings={walking && active} />
          </Suspense>
        </ModelErrorBoundary>
      )}
      {level.unit_shells.map((shell) => {
        const code = slot.units.find((unit) => unit.local_unit_id === shell.local_id)?.unit_code
        const volume = geometry.unitVolumes.get(shell.local_id)
        if (!code || !volume) return null
        return <UnitVolume key={code} code={code} geometry={volume} height={ceiling} status={statusByCode.get(code) ?? null} interactive={active} />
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
  const listings = useListings()
  const spec = useLightingSpec()
  const floor = useActiveFloor()
  const walking = useSceneStore((state) => state.cameraMode === 'WALK' || state.cameraMode === 'TOUR')
  const statusByCode = useMemo(() => new Map(listings.map((listing) => [listing.code, listing.unit?.status ?? null])), [listings])

  useEffect(
    () => () => Object.values(useTowerStore.getState().templates).forEach(disposeTemplateGeometry),
    [],
  )

  const footprint = useMemo(() => {
    const first = building?.slots.map((slot) => (slot.template_id ? templates[slot.template_id] : undefined)).find(Boolean)
    return first ? templateFootprint(first) : { width: 0, depth: 0, centerX: 0, centerZ: 0 }
  }, [building, templates])

  const modelUrlFor = (templateId: string | null): string | null => {
    if (!templateId) return null
    const entry = building?.templates.find((template) => template.id === templateId)
    return showcaseAssetsFor(entry?.manifest_path ?? null, templates[templateId]?.assets).modelUrl
  }

  const towerShadow: ShadowVolume | null = useMemo(() => {
    if (!building) return null
    const height = building.total_height_m
    return {
      center: [footprint.centerX, height / 2, footprint.centerZ],
      radius: Math.hypot(footprint.width, footprint.depth, height) / 2 + TOWER_SHADOW_MARGIN_M,
      mapSize: TOWER_SHADOW_MAP_SIZE,
    }
  }, [building, footprint])

  if (!building || !spec || !towerShadow) return null
  const floorShadow: ShadowVolume | null = floor
    ? {
        center: [floor.origin[0] + spec.shadow.center[0], floor.origin[1] + spec.shadow.center[1], floor.origin[2] + spec.shadow.center[2]],
        radius: spec.shadow.radius,
        mapSize: spec.shadow.map_size,
      }
    : null
  return (
    <>
      <SceneLighting spec={spec} shadow={walking && floorShadow ? floorShadow : towerShadow} roomLightsAt={walking && floor ? floor.origin : null} />
      <Site />
      <mesh position={[footprint.centerX, -0.2, footprint.centerZ]} receiveShadow>
        <boxGeometry args={[footprint.width + 10, 0.4, footprint.depth + 14]} />
        <meshStandardMaterial color="#e6dccb" roughness={0.9} />
      </mesh>
      {building.slots.map((slot, index) => {
        const template: TemplateManifest | undefined = slot.template_id ? templates[slot.template_id] : undefined
        const level = template ? levelFor(template, slot.floor_number) : undefined
        if (!level || slot.status === 'FAILED') {
          return <GhostFloor key={slot.floor_number} slot={slot} {...footprint} />
        }
        const above = building.slots[index + 1]
        return (
          <FloorInstance
            key={slot.floor_number}
            slot={slot}
            level={level}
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
