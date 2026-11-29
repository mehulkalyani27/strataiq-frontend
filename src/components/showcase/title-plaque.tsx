import { BadgeCheck } from 'lucide-react'
import { translate } from '../../i18n/strings'
import { usePreferencesStore } from '../../store/preferences-store'
import { SegmentedControl } from '../ui/segmented-control'

interface TitlePlaqueProps {
  name: string
  tower: string
}

export function TitlePlaque({ name, tower }: TitlePlaqueProps) {
  const locale = usePreferencesStore((state) => state.locale)
  const currency = usePreferencesStore((state) => state.currency)
  const areaUnit = usePreferencesStore((state) => state.areaUnit)
  const { setLocale, setCurrency, setAreaUnit } = usePreferencesStore.getState()

  return (
    <>
      <div className="glass rise absolute start-4 top-24 max-w-sm rounded-3xl p-6">
        <p className="eyebrow">{tower}</p>
        <h1 className="mt-2 font-display text-4xl font-light leading-none">{name}</h1>
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-brass/60 px-3 py-2 text-xs">
          <BadgeCheck size={15} className="text-brass" />
          <span className="font-medium">{translate('permit', locale)}</span>
          <span className="text-stone">· {translate('permitSlot', locale)}</span>
        </div>
      </div>

      <div className="glass absolute end-4 top-24 flex flex-wrap items-center justify-end gap-2 rounded-full px-3 py-2">
        <SegmentedControl label="Language" value={locale} onChange={setLocale} options={[{ value: 'en', label: 'EN' }, { value: 'ar', label: 'AR' }]} />
        <SegmentedControl label="Currency" value={currency} onChange={setCurrency} options={[{ value: 'AED', label: 'AED' }, { value: 'USD', label: 'USD' }]} />
        <SegmentedControl label="Area unit" value={areaUnit} onChange={setAreaUnit} options={[{ value: 'sqm', label: 'm²' }, { value: 'sqft', label: 'ft²' }]} />
      </div>
    </>
  )
}
