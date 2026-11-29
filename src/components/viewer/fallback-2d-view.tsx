import { UNIT_SLOTS } from '../../engine/pavilion-layout'
import { useSceneStore } from '../../store/scene-store'
import type { UnitStatus } from '../../types/contracts'

const STATUS_FILL: Record<UnitStatus, string> = {
  AVAILABLE: '#4d6a5c',
  RESERVED: '#9c7a3a',
  SOLD: '#b0533a',
  UNAVAILABLE: '#6f685d',
  SUPERSEDED: '#6f685d',
}

const UNIT_W = 58
const UNIT_H = 70
const GAP = 4

export function Fallback2dView() {
  const activeFloor = useSceneStore((state) => state.activeFloor)
  const statuses = useSceneStore((state) => state.unitStatuses)
  const selectedUnitId = useSceneStore((state) => state.selectedUnitId)
  const selectUnit = useSceneStore((state) => state.selectUnit)
  const floorUnits = UNIT_SLOTS.filter(({ listing }) => listing.floor === activeFloor)

  return (
    <div className="blueprint-grid flex h-full w-full items-center justify-center bg-bone px-6">
      <div className="w-full max-w-3xl">
        <p className="eyebrow text-center">Level {activeFloor + 1} · Floorplate</p>
        <svg viewBox="0 0 252 90" className="mt-4 w-full" role="img" aria-label="Floorplate">
          <rect x="2" y="8" width="248" height="78" fill="none" stroke="#1d1b18" strokeWidth="1.2" />
          {floorUnits.map(({ listing, slot }) => {
            const x = 6 + slot * (UNIT_W + GAP)
            const status = statuses[listing.id] ?? listing.status
            return (
              <g key={listing.id} onClick={() => selectUnit(listing.id)} className="cursor-pointer">
                <rect
                  x={x}
                  y="12"
                  width={UNIT_W}
                  height={UNIT_H - 4}
                  fill={STATUS_FILL[status]}
                  fillOpacity={selectedUnitId === listing.id ? 0.55 : 0.22}
                  stroke={selectedUnitId === listing.id ? '#9c7a3a' : '#1d1b18'}
                  strokeWidth={selectedUnitId === listing.id ? 1.6 : 0.6}
                />
                <text x={x + UNIT_W / 2} y="44" textAnchor="middle" fontSize="6.5" fontFamily="IBM Plex Mono" fill="#1d1b18">
                  {listing.code}
                </text>
                <text x={x + UNIT_W / 2} y="54" textAnchor="middle" fontSize="4.5" fontFamily="Hanken Grotesk" fill="#6f685d">
                  {listing.bedrooms} BR · {status}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
