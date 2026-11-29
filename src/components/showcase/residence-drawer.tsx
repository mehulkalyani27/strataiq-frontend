import { ArrowLeft } from 'lucide-react'
import { useListings } from '../../hooks/use-listings'
import { useTowerStore } from '../../store/tower-store'
import { formatArea } from '../../lib/format'
import { translate } from '../../i18n/strings'
import { usePreferencesStore } from '../../store/preferences-store'
import { useSceneStore } from '../../store/scene-store'
import { AvailabilityBadge } from '../ui/availability-badge'
import { ErrorPanel } from '../ui/error-panel'

const NO_INVENTORY_RECORD = 'No inventory record'

function ResidencesList() {
  const locale = usePreferencesStore((state) => state.locale)
  const areaUnit = usePreferencesStore((state) => state.areaUnit)
  const activeFloor = useTowerStore((state) => state.activeFloor)
  const unitsError = useTowerStore((state) => state.unitsError)
  const listings = useListings()
  const selectUnit = useSceneStore((state) => state.selectUnit)
  const hoverUnit = useSceneStore((state) => state.hoverUnit)

  return (
    <>
      <header className="flex items-center justify-between p-5 pb-3">
        <h2 className="font-display text-3xl font-light">{translate('residences', locale)}</h2>
        <span className="eyebrow flex items-center gap-1.5">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-patina" />
          {translate('liveSync', locale)}
        </span>
      </header>
      {unitsError && <ErrorPanel title="Inventory unavailable" error={unitsError} className="mx-3 mb-3" />}
      <ul className="max-h-[48vh] overflow-y-auto px-3 pb-4">
        {listings.filter((listing) => listing.floor === activeFloor).map((listing) => (
          <li key={listing.code}>
            <button
              type="button"
              onClick={() => selectUnit(listing.code)}
              onMouseEnter={() => hoverUnit(listing.code)}
              onMouseLeave={() => hoverUnit(null)}
              className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-start transition-colors hover:bg-ink/5"
            >
              <span>
                <span className="numeric block text-sm">{listing.code}</span>
                <span className="text-xs text-stone">{formatArea(listing.area_sqm, areaUnit, locale)}</span>
              </span>
              {listing.unit ? <AvailabilityBadge status={listing.unit.status} /> : <span className="eyebrow">{NO_INVENTORY_RECORD}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function ResidenceDetail({ unitCode }: { unitCode: string }) {
  const locale = usePreferencesStore((state) => state.locale)
  const areaUnit = usePreferencesStore((state) => state.areaUnit)
  const selectUnit = useSceneStore((state) => state.selectUnit)
  const listing = useListings().find((item) => item.code === unitCode)
  if (!listing) return null

  const facts = [
    { label: translate('area', locale), value: formatArea(listing.area_sqm, areaUnit, locale) },
    { label: translate('floor', locale), value: String(listing.floor) },
  ]

  return (
    <div className="p-5">
      <button type="button" onClick={() => selectUnit(null)} className="eyebrow flex items-center gap-1.5 hover:text-ink">
        <ArrowLeft size={13} className="rtl:rotate-180" /> {translate('residences', locale)}
      </button>
      <div className="mt-4 flex items-start justify-between">
        <div>
          <p className="eyebrow">Unit</p>
          <h2 className="numeric mt-1 text-4xl font-light">{listing.code}</h2>
        </div>
        {listing.unit ? <AvailabilityBadge status={listing.unit.status} /> : <span className="eyebrow">{NO_INVENTORY_RECORD}</span>}
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline">
        {facts.map((fact) => (
          <div key={fact.label} className="bg-paper/80 p-4">
            <dt className="eyebrow">{fact.label}</dt>
            <dd className="numeric mt-1 text-lg">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function ResidenceDrawer() {
  const selectedUnitId = useSceneStore((state) => state.selectedUnitId)
  return (
    <aside className="glass slide-in absolute end-4 top-44 w-[21rem] max-w-[calc(100vw-2rem)] rounded-3xl">
      {selectedUnitId ? <ResidenceDetail unitCode={selectedUnitId} /> : <ResidencesList />}
    </aside>
  )
}
