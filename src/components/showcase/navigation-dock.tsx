import { Footprints, LayoutGrid, Orbit, Route } from 'lucide-react'
import { FLOOR_COUNT } from '../../data/demo-residence'
import { translate, type StringKey } from '../../i18n/strings'
import { usePreferencesStore } from '../../store/preferences-store'
import { useSceneStore } from '../../store/scene-store'
import type { CameraMode } from '../../types/scene'

const MODES: readonly { mode: CameraMode; key: StringKey; Icon: typeof Orbit }[] = [
  { mode: 'ORBIT', key: 'exteriorOrbit', Icon: Orbit },
  { mode: 'WALK', key: 'walk', Icon: Footprints },
  { mode: 'TOUR', key: 'tour', Icon: Route },
  { mode: 'PLAN', key: 'plan', Icon: LayoutGrid },
]

export function NavigationDock() {
  const locale = usePreferencesStore((state) => state.locale)
  const cameraMode = useSceneStore((state) => state.cameraMode)
  const activeFloor = useSceneStore((state) => state.activeFloor)
  const tourLabel = useSceneStore((state) => state.tourLabel)
  const setCameraMode = useSceneStore((state) => state.setCameraMode)
  const setActiveFloor = useSceneStore((state) => state.setActiveFloor)

  return (
    <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-3 px-4">
      {cameraMode === 'WALK' && <p className="glass rounded-full px-4 py-1.5 text-xs text-stone">{translate('walkHint', locale)}</p>}
      {cameraMode === 'TOUR' && tourLabel && (
        <p key={tourLabel} className="glass rise rounded-full px-5 py-1.5 font-display text-lg italic">
          {tourLabel}
        </p>
      )}
      <nav className="glass flex items-center gap-1 rounded-full p-1.5" aria-label="Viewing mode">
        {MODES.map(({ mode, key, Icon }) => (
          <button
            key={mode}
            type="button"
            aria-pressed={cameraMode === mode}
            onClick={() => setCameraMode(mode)}
            className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm transition-all duration-300 sm:px-4 ${
              cameraMode === mode ? 'bg-ink text-paper' : 'text-stone hover:text-ink'
            }`}
          >
            <Icon size={16} strokeWidth={1.5} />
            <span className="hidden md:inline">{translate(key, locale)}</span>
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-hairline" />
        <div className="flex items-center gap-0.5" role="group" aria-label={translate('floor', locale)}>
          {Array.from({ length: FLOOR_COUNT }, (_, floor) => (
            <button
              key={floor}
              type="button"
              aria-pressed={activeFloor === floor}
              onClick={() => setActiveFloor(floor)}
              className={`numeric h-9 w-9 rounded-full text-sm transition-colors duration-300 ${
                activeFloor === floor ? 'bg-brass text-paper' : 'text-stone hover:text-ink'
              }`}
            >
              {floor + 1}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
