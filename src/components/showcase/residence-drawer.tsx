import { ArrowLeft, MessageCircle } from 'lucide-react'
import { DEFAULT_ADVISOR_WHATSAPP } from '../../data/demo-residence'
import { useListings } from '../../hooks/use-listings'
import { useTowerStore } from '../../store/tower-store'
import { formatArea, formatPrice } from '../../lib/format'
import { translate } from '../../i18n/strings'
import { usePreferencesStore } from '../../store/preferences-store'
import { useSceneStore } from '../../store/scene-store'
import type { BrokerProfile } from '../../types/showcase'
import { AvailabilityBadge } from '../ui/availability-badge'
import { Button } from '../ui/button'

interface ResidenceDrawerProps {
  broker: BrokerProfile | null
  projectName: string
}

function ResidencesList() {
  const locale = usePreferencesStore((state) => state.locale)
  const currency = usePreferencesStore((state) => state.currency)
  const statuses = useSceneStore((state) => state.unitStatuses)
  const activeFloor = useTowerStore((state) => state.activeFloor)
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
      <ul className="max-h-[48vh] overflow-y-auto px-3 pb-4">
        {listings.filter((listing) => listing.floor === activeFloor).map((listing) => (
          <li key={listing.id}>
            <button
              type="button"
              onClick={() => selectUnit(listing.id)}
              onMouseEnter={() => hoverUnit(listing.id)}
              onMouseLeave={() => hoverUnit(null)}
              className={`flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-start transition-colors hover:bg-ink/5 ${
                ''
              }`}
            >
              <span>
                <span className="numeric block text-sm">{listing.code}</span>
                <span className="text-xs text-stone">
                  {listing.bedrooms} BR · {formatPrice(listing.price_aed, currency, locale)}
                </span>
              </span>
              <AvailabilityBadge status={statuses[listing.id] ?? listing.status} />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function ResidenceDetail({ unitId, broker, projectName }: { unitId: string; broker: BrokerProfile | null; projectName: string }) {
  const locale = usePreferencesStore((state) => state.locale)
  const currency = usePreferencesStore((state) => state.currency)
  const areaUnit = usePreferencesStore((state) => state.areaUnit)
  const statuses = useSceneStore((state) => state.unitStatuses)
  const selectUnit = useSceneStore((state) => state.selectUnit)
  const setUnitStatus = useSceneStore((state) => state.setUnitStatus)
  const listings = useListings()
  const listing = listings.find((item) => item.id === unitId)
  if (!listing) return null

  const status = statuses[listing.id] ?? listing.status
  const message = `Hello, I'm interested in ${listing.code} at ${projectName}.`
  const whatsappNumber = broker?.whatsapp ?? DEFAULT_ADVISOR_WHATSAPP
  const facts = [
    { label: translate('bedrooms', locale), value: String(listing.bedrooms) },
    { label: translate('area', locale), value: formatArea(listing.area_sqm, areaUnit, locale) },
    { label: translate('floor', locale), value: String(listing.floor + 1) },
    { label: translate('view', locale), value: listing.view },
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
        <AvailabilityBadge status={status} />
      </div>
      <p className="mt-5 font-display text-4xl font-light">{formatPrice(listing.price_aed, currency, locale)}</p>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline">
        {facts.map((fact) => (
          <div key={fact.label} className="bg-paper/80 p-4">
            <dt className="eyebrow">{fact.label}</dt>
            <dd className="numeric mt-1 text-lg">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 space-y-3">
        <Button className="w-full" disabled={status !== 'AVAILABLE'} onClick={() => setUnitStatus(listing.id, 'RESERVED')}>
          {status === 'RESERVED' ? translate('holdPlaced', locale) : translate('requestHold', locale)}
        </Button>
        <a
          href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium transition-colors hover:border-patina hover:text-patina"
        >
          <MessageCircle size={16} /> {translate('whatsapp', locale)}
        </a>
      </div>
    </div>
  )
}

export function ResidenceDrawer({ broker, projectName }: ResidenceDrawerProps) {
  const selectedUnitId = useSceneStore((state) => state.selectedUnitId)
  return (
    <aside className="glass slide-in absolute end-4 top-44 w-[21rem] max-w-[calc(100vw-2rem)] rounded-3xl">
      {selectedUnitId ? <ResidenceDetail unitId={selectedUnitId} broker={broker} projectName={projectName} /> : <ResidencesList />}
    </aside>
  )
}
