import { usePreferencesStore } from '../../store/preferences-store'
import { SegmentedControl } from '../ui/segmented-control'

export function TitlePlaque({ name }: { name: string }) {
  const locale = usePreferencesStore((state) => state.locale)
  const areaUnit = usePreferencesStore((state) => state.areaUnit)
  const { setLocale, setAreaUnit } = usePreferencesStore.getState()

  return (
    <>
      <div className="glass rise absolute start-4 top-24 max-w-sm rounded-3xl p-6">
        <h1 className="font-display text-4xl font-light leading-none">{name}</h1>
      </div>

      <div className="glass absolute end-4 top-24 flex flex-wrap items-center justify-end gap-2 rounded-full px-3 py-2">
        <SegmentedControl label="Language" value={locale} onChange={setLocale} options={[{ value: 'en', label: 'EN' }, { value: 'ar', label: 'AR' }]} />
        <SegmentedControl label="Area unit" value={areaUnit} onChange={setAreaUnit} options={[{ value: 'sqm', label: 'm²' }, { value: 'sqft', label: 'ft²' }]} />
      </div>
    </>
  )
}
