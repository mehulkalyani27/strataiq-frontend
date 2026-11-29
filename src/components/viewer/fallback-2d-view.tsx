import { useActiveFloor } from '../../hooks/use-active-floor'
import { useListings } from '../../hooks/use-listings'
import { useSceneStore } from '../../store/scene-store'
import type { UnitStatus } from '../../types/contracts'

const STATUS_FILL: Record<UnitStatus, string> = {
  AVAILABLE: '#4d6a5c',
  RESERVED: '#9c7a3a',
  SOLD: '#b0533a',
  UNAVAILABLE: '#6f685d',
  SUPERSEDED: '#6f685d',
}
const PAD_M = 1.5

export function Fallback2dView() {
  const floor = useActiveFloor()
  const listings = useListings()
  const statuses = useSceneStore((state) => state.unitStatuses)
  const selectedUnitId = useSceneStore((state) => state.selectedUnitId)
  const selectUnit = useSceneStore((state) => state.selectUnit)

  if (!floor) {
    return <div className="flex h-full items-center justify-center text-stone">This floor has not been uploaded yet.</div>
  }
  const { min, max } = floor.template.bounds
  const width = max.x - min.x + PAD_M * 2
  const depth = max.z - min.z + PAD_M * 2
  const statusOf = (code: string): UnitStatus => statuses[code] ?? listings.find((l) => l.code === code)?.status ?? 'AVAILABLE'

  return (
    <div className="blueprint-grid flex h-full w-full items-center justify-center bg-bone px-6">
      <div className="w-full max-w-4xl">
        <p className="eyebrow text-center">
          {floor.slot.label} · Floorplate
          {floor.template.playable_fallbacks.includes('SYNTHETIC_UNITS') && ' · estimated unit outlines'}
        </p>
        <svg viewBox={`${min.x - PAD_M} ${min.z - PAD_M} ${width} ${depth}`} className="mt-4 w-full" role="img" aria-label="Floorplate">
          {floor.template.unit_shells.map((shell) => {
            const code = floor.slot.units.find((unit) => unit.local_unit_id === shell.local_id)?.unit_code ?? shell.local_id
            const selected = selectedUnitId === code
            return (
              <g key={shell.local_id} onClick={() => selectUnit(code)} className="cursor-pointer">
                <polygon
                  points={shell.polygon.map((p) => p.join(',')).join(' ')}
                  fill={STATUS_FILL[statusOf(code)]}
                  fillOpacity={selected ? 0.55 : 0.2}
                  stroke={selected ? '#9c7a3a' : 'none'}
                  strokeWidth={0.12}
                />
                <text x={shell.centroid[0]} y={shell.centroid[1]} textAnchor="middle" fontSize={0.7} fontFamily="IBM Plex Mono" fill="#1d1b18">
                  {code}
                </text>
              </g>
            )
          })}
          {floor.template.walls.map((wall, index) => (
            <line key={index} x1={wall.start[0]} y1={wall.start[1]} x2={wall.end[0]} y2={wall.end[1]} stroke="#1d1b18" strokeWidth={wall.thickness} strokeLinecap="square" />
          ))}
        </svg>
      </div>
    </div>
  )
}
