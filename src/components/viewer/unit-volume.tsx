import { useSceneStore } from '../../store/scene-store'
import type { ResidenceListing } from '../../types/showcase'
import { unitCenter, unitSize } from '../../engine/pavilion-layout'

interface UnitVolumeProps {
  listing: ResidenceListing
  slot: number
}

const STATUS_TINT = { AVAILABLE: '#4d6a5c', RESERVED: '#9c7a3a', SOLD: '#b0533a', UNAVAILABLE: '#6f685d', SUPERSEDED: '#6f685d' } as const

export function UnitVolume({ listing, slot }: UnitVolumeProps) {
  const selected = useSceneStore((state) => state.selectedUnitId === listing.id)
  const hovered = useSceneStore((state) => state.hoveredUnitId === listing.id)
  const onActiveFloor = useSceneStore((state) => state.activeFloor === listing.floor)
  const status = useSceneStore((state) => state.unitStatuses[listing.id] ?? listing.status)
  const selectUnit = useSceneStore((state) => state.selectUnit)
  const hoverUnit = useSceneStore((state) => state.hoverUnit)

  const opacity = selected ? 0.5 : hovered ? 0.32 : onActiveFloor ? 0.06 : 0.01
  const color = selected || hovered ? '#9c7a3a' : STATUS_TINT[status]

  return (
    <mesh
      position={unitCenter(listing.floor, slot)}
      onPointerOver={(event) => {
        event.stopPropagation()
        hoverUnit(listing.id)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        hoverUnit(null)
        document.body.style.cursor = ''
      }}
      onClick={(event) => {
        if (event.delta > 6) return
        event.stopPropagation()
        selectUnit(listing.id)
      }}
    >
      <boxGeometry args={unitSize()} />
      <meshStandardMaterial color={color} transparent opacity={opacity} depthWrite={false} roughness={0.2} />
    </mesh>
  )
}
