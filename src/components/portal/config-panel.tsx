import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { FloorScope } from '../../types/contracts'
import { Button } from '../ui/button'
import { SegmentedControl } from '../ui/segmented-control'

export type UploadScope = Extract<FloorScope, 'SINGLE_FLOOR' | 'TYPICAL_FLOOR_RANGE'>

export interface BuildConfig {
  towerName: string
  totalFloors: string
  floorHeight: string
  buildingCode: string
  buildingLabel: string
  scope: UploadScope
  floorStart: string
  floorEnd: string
  vibe: string
  overallLength: string
}

export const VIBES = ['Warm modern', 'Calm minimal', 'Bold luxury', 'Family friendly'] as const

const SCOPE_OPTIONS: readonly { value: UploadScope; label: string }[] = [
  { value: 'SINGLE_FLOOR', label: 'Single floor' },
  { value: 'TYPICAL_FLOOR_RANGE', label: 'Typical range' },
]

const INPUT = 'numeric mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-cyan focus:shadow-[0_0_0_3px_rgb(18_184_214/0.15)] disabled:bg-travertine/60 disabled:text-stone'

function Section({ index, title, hint, tone, children }: { index: string; title: string; hint: string; tone: string; children: ReactNode }) {
  return (
    <fieldset className="border-0 p-0">
      <legend className="flex items-center gap-2">
        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[0.65rem] font-semibold text-white ${tone}`}>{index}</span>
        <span className="font-display text-base font-semibold">{title}</span>
        <span className="text-xs text-stone">{hint}</span>
      </legend>
      <div className="mt-3">{children}</div>
    </fieldset>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      {children}
    </label>
  )
}

interface ConfigPanelProps {
  config: BuildConfig
  onChange: (patch: Partial<BuildConfig>) => void
  towerLocked: boolean
  hasTower: boolean
  onToggleNewTower: (value: boolean) => void
  problems: readonly string[]
  canSubmit: boolean
  busy: boolean
  onSubmit: () => void
  onClose: () => void
}

export function ConfigPanel({ config, onChange, towerLocked, hasTower, onToggleNewTower, problems, canSubmit, busy, onSubmit, onClose }: ConfigPanelProps) {
  return (
    <form
      id="project-configuration"
      className="glass slide-in flex h-full flex-col rounded-3xl p-6 sm:p-8"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSubmit) onSubmit()
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-cyan">Configuration</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">Describe the project</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Hide configuration" className="rounded-full p-2 text-stone hover:bg-ink hover:text-white">
          <X size={16} />
        </button>
      </div>

      <div className="mt-6 space-y-6">
        <Section index="T" tone="bg-azure" title="Tower" hint={towerLocked ? 'the tower you are building' : 'created with your first upload'}>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Tower name">
                <input className={INPUT} value={config.towerName} disabled={towerLocked} onChange={(event) => onChange({ towerName: event.target.value })} placeholder="Aurelia Residences" />
              </Field>
            </div>
            <Field label="Total floors">
              <input className={INPUT} inputMode="numeric" value={config.totalFloors} disabled={towerLocked} onChange={(event) => onChange({ totalFloors: event.target.value.replace(/\D/g, '') })} />
            </Field>
            <Field label="Floor height (m)">
              <input className={INPUT} inputMode="decimal" value={config.floorHeight} disabled={towerLocked} onChange={(event) => onChange({ floorHeight: event.target.value.replace(/[^\d.]/g, '') })} />
            </Field>
          </div>
          {hasTower && (
            <label className="mt-3 flex items-center gap-2 text-sm text-stone">
              <input type="checkbox" checked={!towerLocked} onChange={(event) => onToggleNewTower(event.target.checked)} className="accent-accent" />
              Start a new tower instead
            </label>
          )}
        </Section>

        <Section index="B" tone="bg-violet" title="Building" hint="code prefixes unit numbers, e.g. A-101">
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <Field label="Code">
              <input className={INPUT} value={config.buildingCode} disabled={towerLocked} maxLength={4} onChange={(event) => onChange({ buildingCode: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} />
            </Field>
            <Field label="Label (optional)">
              <input className={INPUT} value={config.buildingLabel} onChange={(event) => onChange({ buildingLabel: event.target.value })} placeholder={config.scope === 'TYPICAL_FLOOR_RANGE' ? 'Typical floor' : 'Penthouse'} />
            </Field>
          </div>
        </Section>

        <Section index="F" tone="bg-cyan" title="Floor" hint="which floors this drawing represents">
          <SegmentedControl label="Upload scope" options={SCOPE_OPTIONS} value={config.scope} onChange={(scope) => onChange({ scope })} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label={config.scope === 'SINGLE_FLOOR' ? 'Floor' : 'From floor'}>
              <input className={INPUT} inputMode="numeric" value={config.floorStart} onChange={(event) => onChange({ floorStart: event.target.value.replace(/\D/g, '') })} />
            </Field>
            {config.scope === 'TYPICAL_FLOOR_RANGE' && (
              <Field label="To floor">
                <input className={INPUT} inputMode="numeric" value={config.floorEnd} onChange={(event) => onChange({ floorEnd: event.target.value.replace(/\D/g, '') })} />
              </Field>
            )}
          </div>
        </Section>

        <Section index="S" tone="bg-amber" title="Style & scale" hint="optional">
          <div className="flex flex-wrap gap-2">
            {VIBES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onChange({ vibe: option })}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${config.vibe === option ? 'border-transparent bg-ink text-white' : 'border-ink/15 text-stone hover:border-cyan hover:text-cyan'}`}
              >
                {option}
              </button>
            ))}
          </div>
          <div className="mt-3">
            <Field label="Overall building length (m) — only if the drawing has no units">
              <input className={INPUT} inputMode="decimal" value={config.overallLength} onChange={(event) => onChange({ overallLength: event.target.value.replace(/[^\d.]/g, '') })} placeholder="27" />
            </Field>
          </div>
        </Section>
      </div>

      <div className="mt-auto pt-6">
        {problems.length > 0 && (
          <ul className="mb-3 space-y-1 text-sm text-terracotta">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
        <Button type="submit" disabled={!canSubmit || busy} className="w-full py-3 text-base">
          {busy ? 'Building…' : 'Build 3D showcase'}
        </Button>
      </div>
    </form>
  )
}
