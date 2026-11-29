import { translate, type StringKey } from '../../i18n/strings'
import { usePreferencesStore } from '../../store/preferences-store'
import type { UnitStatus } from '../../types/contracts'

const STATUS_STYLE: Record<UnitStatus, { dot: string; key: StringKey }> = {
  AVAILABLE: { dot: 'bg-patina', key: 'available' },
  RESERVED: { dot: 'bg-accent', key: 'reserved' },
  SOLD: { dot: 'bg-terracotta', key: 'sold' },
  UNAVAILABLE: { dot: 'bg-stone', key: 'unavailable' },
  SUPERSEDED: { dot: 'bg-stone', key: 'superseded' },
}

export function AvailabilityBadge({ status }: { status: UnitStatus }) {
  const locale = usePreferencesStore((state) => state.locale)
  const { dot, key } = STATUS_STYLE[status]
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-paper/80 px-3 py-1 text-xs font-medium">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {translate(key, locale)}
    </span>
  )
}
