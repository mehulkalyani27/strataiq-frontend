import type { BufferGeometry } from 'three'
import { useSceneStore } from '../../store/scene-store'
import type { UnitStatus } from '../../types/contracts'

interface UnitVolumeProps {
  code: string
  geometry: BufferGeometry
  height: number
  status: UnitStatus | null
  interactive: boolean
}

const STATUS_TINT: Record<UnitStatus | 'NONE', string> = {
  AVAILABLE: '#4d6a5c',
  RESERVED: '#9c7a3a',
  SOLD: '#b0533a',
  UNAVAILABLE: '#6f685d',
  SUPERSEDED: '#6f685d',
  NONE: '#6f685d',
}

export function UnitVolume({ code, geometry, height, status, interactive }: UnitVolumeProps) {
  const selected = useSceneStore((state) => state.selectedUnitId === code)
  const hovered = useSceneStore((state) => state.hoveredUnitId === code)
  const selectUnit = useSceneStore((state) => state.selectUnit)
  const hoverUnit = useSceneStore((state) => state.hoverUnit)

  const opacity = selected ? 0.5 : hovered ? 0.32 : interactive ? 0.06 : 0.01
  return (
    <mesh
      geometry={geometry}
      scale={[1, height, 1]}
      onPointerOver={(event) => {
        event.stopPropagation()
        hoverUnit(code)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        hoverUnit(null)
        document.body.style.cursor = ''
      }}
      onClick={(event) => {
        if (event.delta > 6) return
        event.stopPropagation()
        selectUnit(code)
      }}
    >
      <meshStandardMaterial
        color={selected || hovered ? '#9c7a3a' : STATUS_TINT[status ?? 'NONE']}
        transparent
        opacity={opacity}
        depthWrite={false}
        roughness={0.2}
      />
    </mesh>
  )
}
