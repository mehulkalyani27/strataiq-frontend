import { AlertTriangle, ChevronRight, ClipboardList, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useQtoStore } from '../../store/qto-store'
import { useTowerStore } from '../../store/tower-store'
import type { AggregatedItem, ElementQto, QtoBasis, QtoSchedule, QtoUnit } from '../../types/contracts'
import { Button } from '../ui/button'
import { ErrorPanel } from '../ui/error-panel'

const CLASS_GROUPS: readonly { title: string; classes: readonly [string, string][] }[] = [
  {
    title: 'Walls',
    classes: [
      ['exterior_load_bearing', 'Exterior load-bearing'],
      ['interior_partition', 'Interior partition'],
      ['drywall_stud', 'Drywall / stud'],
      ['wet_zone_wall', 'Wet-zone wall'],
      ['parapet', 'Parapet'],
    ],
  },
  {
    title: 'Slabs',
    classes: [
      ['grade_slab', 'Grade slab'],
      ['suspended_rcc_slab', 'Suspended RCC slab'],
      ['wet_sunken_slab', 'Wet sunken slab'],
      ['balcony_cantilever_slab', 'Balcony cantilever slab'],
    ],
  },
  {
    title: 'Roofs',
    classes: [
      ['flat_rcc_terrace', 'Flat RCC terrace'],
      ['pitched_sloped_roof', 'Pitched sloped roof'],
    ],
  },
]

const CLASS_LABELS = new Map(CLASS_GROUPS.flatMap((group) => group.classes))
const UNIT_LABELS: Record<QtoUnit, string> = { m: 'm', m2: 'm²', m3: 'm³', kg: 'kg', nos: 'nos' }
const BASIS_LABELS: Record<QtoBasis, string> = {
  EXPLICIT_IFC: 'Explicit IFC',
  MEASURED: 'Measured',
  RULE: 'Rule',
  DEFAULT_CONST: 'Default constant',
}
const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const humanize = (key: string) => {
  const spaced = key.replaceAll('_', ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}
const classLabel = (key: string) => CLASS_LABELS.get(key) ?? humanize(key)
const quantity = (value: number, unit: QtoUnit) => `${NUMBER.format(value)} ${UNIT_LABELS[unit]}`
const millimetres = (metres: number) => `${NUMBER.format(metres * 1000)} mm`

function BasisBadge({ basis }: { basis: QtoBasis }) {
  const assumed = basis === 'DEFAULT_CONST'
  return (
    <span className={`eyebrow rounded-full border px-2 py-0.5 ${assumed ? 'border-amber text-amber' : 'border-hairline'}`}>
      {BASIS_LABELS[basis]}
    </span>
  )
}

function SectionTitle({ children }: { children: string }) {
  return <h3 className="eyebrow mb-3">{children}</h3>
}

function ClassCounts({ counts }: { counts: Record<string, number> }) {
  const known = new Set(CLASS_LABELS.keys())
  const extra: [string, string][] = Object.keys(counts)
    .filter((key) => !known.has(key))
    .map((key) => [key, humanize(key)])
  const groups = [...CLASS_GROUPS, { title: 'Other', classes: extra }]
  return (
    <section aria-label="Classified elements">
      <SectionTitle>Classified elements</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-3">
        {groups.map(({ title, classes }) => {
          const present = classes.filter(([key]) => (counts[key] ?? 0) > 0)
          if (present.length === 0) return null
          return (
            <div key={title} className="rounded-2xl border border-hairline p-4">
              <p className="font-display text-lg font-light">{title}</p>
              <dl className="mt-2 space-y-1 text-sm">
                {present.map(([key, label]) => (
                  <div key={key} className="flex justify-between gap-3">
                    <dt className="text-stone">{label}</dt>
                    <dd className="numeric">{counts[key]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Totals({ totals }: { totals: QtoSchedule['totals'] }) {
  const facts: [string, string][] = [
    ['Net wall area', quantity(totals.wall_net_area_sqm, 'm2')],
    ['Wall volume', quantity(totals.wall_volume_m3, 'm3')],
    ['Net slab area', quantity(totals.slab_net_area_sqm, 'm2')],
    ['Slab volume', quantity(totals.slab_volume_m3, 'm3')],
    ['Roof true area', quantity(totals.roof_true_area_sqm, 'm2')],
    ['Roof volume', quantity(totals.roof_volume_m3, 'm3')],
  ]
  return (
    <section aria-label="Totals">
      <SectionTitle>Totals</SectionTitle>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-paper p-4">
            <dt className="eyebrow">{label}</dt>
            <dd className="numeric mt-1 text-lg">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ElementDetail({ element }: { element: ElementQto }) {
  const failed = element.checks.filter((check) => check.status === 'FAIL')
  return (
    <div className="space-y-4 bg-travertine/50 p-4 text-xs">
      {failed.length > 0 && (
        <ul className="space-y-1 text-terracotta">
          {failed.map((check) => (
            <li key={check.check_id} className="flex items-start gap-1.5">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" />
              <span><span className="numeric">{check.check_id}</span>: {check.detail}</span>
            </li>
          ))}
        </ul>
      )}
      <div>
        <p className="eyebrow mb-1">Assembly layers</p>
        {element.layers.length === 0 ? (
          <p className="text-stone">No layers.</p>
        ) : (
          <ul className="space-y-1">
            {element.layers.map((layer, index) => (
              <li key={index} className="flex flex-wrap items-center gap-2">
                <span>{humanize(layer.name)}</span>
                <span className="numeric text-stone">{millimetres(layer.thickness_m)}</span>
                <BasisBadge basis={layer.basis} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="eyebrow mb-1">Material items</p>
        {element.items.length === 0 ? (
          <p className="text-stone">No material items.</p>
        ) : (
          <table className="w-full text-start">
            <thead>
              <tr className="eyebrow text-start">
                <th scope="col" className="py-1 text-start font-normal">Item</th>
                <th scope="col" className="py-1 text-end font-normal">Quantity</th>
                <th scope="col" className="py-1 ps-3 text-start font-normal">Formula</th>
                <th scope="col" className="py-1 ps-3 text-start font-normal">Rule</th>
              </tr>
            </thead>
            <tbody>
              {element.items.map((item, index) => (
                <tr key={index} className="border-t border-hairline">
                  <td className="py-1">{item.description}</td>
                  <td className="numeric py-1 text-end">{quantity(item.quantity, item.unit)}</td>
                  <td className="numeric py-1 ps-3">{item.formula_id}</td>
                  <td className="numeric py-1 ps-3">{item.rule_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function ElementTable({ elements }: { elements: ElementQto[] }) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <section aria-label="Elements">
      <SectionTitle>Elements</SectionTitle>
      <div className="overflow-x-auto rounded-2xl border border-hairline">
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="eyebrow border-b border-hairline">
              {['Element', 'Class', 'Rule', 'Basis'].map((label) => (
                <th key={label} scope="col" className="px-3 py-2 text-start font-normal">{label}</th>
              ))}
              {['Gross m²', 'Deducted m²', 'Net m²', 'Volume m³'].map((label) => (
                <th key={label} scope="col" className="px-3 py-2 text-end font-normal">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {elements.map((element) => {
              const open = expanded.has(element.element_id)
              const detailId = `qto-detail-${element.element_id}`
              const failed = element.checks.some((check) => check.status === 'FAIL')
              return (
                <Fragment key={element.element_id}>
                  <tr className={`border-t border-hairline ${failed ? 'bg-terracotta/5' : ''}`}>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={detailId}
                        onClick={() => toggle(element.element_id)}
                        className="flex items-center gap-1.5 text-start hover:text-accent"
                      >
                        <ChevronRight size={14} className={`shrink-0 transition-transform rtl:rotate-180 ${open ? 'rotate-90 rtl:rotate-90' : ''}`} />
                        <span className="numeric">{element.element_id}</span>
                        {failed && <AlertTriangle size={13} className="text-terracotta" aria-label="Failed check" />}
                      </button>
                    </td>
                    <td className="px-3 py-2">{classLabel(element.classification)}</td>
                    <td className="numeric px-3 py-2">{element.classification_rule_id}</td>
                    <td className="px-3 py-2"><BasisBadge basis={element.classification_basis} /></td>
                    <td className="numeric px-3 py-2 text-end">{NUMBER.format(element.gross_area_sqm)}</td>
                    <td className="numeric px-3 py-2 text-end">{NUMBER.format(element.deducted_area_sqm)}</td>
                    <td className="numeric px-3 py-2 text-end">{NUMBER.format(element.net_area_sqm)}</td>
                    <td className="numeric px-3 py-2 text-end">{NUMBER.format(element.volume_m3)}</td>
                  </tr>
                  {open && (
                    <tr id={detailId}>
                      <td colSpan={8} className="p-0"><ElementDetail element={element} /></td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function BillOfQuantities({ items }: { items: AggregatedItem[] }) {
  return (
    <section aria-label="Bill of quantities">
      <SectionTitle>Bill of quantities</SectionTitle>
      <div className="overflow-x-auto rounded-2xl border border-hairline">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="eyebrow border-b border-hairline">
              <th scope="col" className="px-3 py-2 text-start font-normal">Item</th>
              <th scope="col" className="px-3 py-2 text-end font-normal">Quantity</th>
              <th scope="col" className="px-3 py-2 text-start font-normal">Formulas</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.item_id} className="border-t border-hairline">
                <td className="px-3 py-2">
                  {item.description}
                  <span className="numeric block text-xs text-stone">{item.item_id} · {item.element_count} elements</span>
                </td>
                <td className="numeric px-3 py-2 text-end">{quantity(item.quantity, item.unit)}</td>
                <td className="numeric px-3 py-2 text-xs">{item.formula_ids.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Notices({ schedule }: { schedule: QtoSchedule }) {
  const failures = schedule.elements.flatMap((element) =>
    element.checks.filter((check) => check.status === 'FAIL').map((check) => ({ element, check })),
  )
  if (schedule.assumptions.length + schedule.warnings.length + failures.length === 0) return null
  return (
    <section aria-label="Assumptions and warnings" className="space-y-3">
      {(schedule.warnings.length > 0 || failures.length > 0) && (
        <div role="alert" className="rounded-2xl border border-terracotta/50 bg-terracotta/5 p-4">
          <p className="eyebrow flex items-center gap-2 text-terracotta"><AlertTriangle size={14} /> Warnings and failed checks</p>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
            {schedule.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
            {failures.map(({ element, check }) => (
              <li key={`${element.element_id}-${check.check_id}`}>
                <span className="numeric">{element.element_id}</span> · <span className="numeric">{check.check_id}</span>: {check.detail}
              </li>
            ))}
          </ul>
        </div>
      )}
      {schedule.assumptions.length > 0 && (
        <div className="rounded-2xl border border-amber/60 bg-amber/10 p-4">
          <p className="eyebrow text-ink">Assumptions (default constants)</p>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
            {schedule.assumptions.map((assumption, index) => <li key={index}>{assumption}</li>)}
          </ul>
        </div>
      )}
    </section>
  )
}

function ScheduleBody({ projectId }: { projectId: string }) {
  const { status, schedule, error } = useQtoStore()
  const load = useQtoStore((state) => state.load)

  if (status === 'missing') {
    return (
      <ErrorPanel
        title="Quantity schedule unavailable"
        error={new Error('No quantity schedule for this build — rebuild the project')}
        onRetry={() => void load(projectId)}
      />
    )
  }
  if (status === 'error' && error) {
    return <ErrorPanel title="Quantity schedule could not be loaded" error={error} onRetry={() => void load(projectId)} />
  }
  if (status !== 'ready' || !schedule) return <p className="text-stone">Loading the quantity schedule…</p>

  return (
    <div className="space-y-6">
      <Notices schedule={schedule} />
      <ClassCounts counts={schedule.class_counts} />
      <Totals totals={schedule.totals} />
      <ElementTable elements={schedule.elements} />
      <BillOfQuantities items={schedule.aggregated} />
      <section aria-label="Audit" className="rounded-2xl border border-hairline p-4 text-sm">
        <p className="eyebrow">Rule table</p>
        <p className="numeric mt-1">
          {schedule.rule_table.id} v{schedule.rule_table.version} · sha256 {schedule.rule_table.sha256.slice(0, 12)}
          {schedule.strict ? ' · strict' : ''}
        </p>
      </section>
    </div>
  )
}

function Drawer({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const panelRef = useRef<HTMLElement>(null)
  const load = useQtoStore((state) => state.load)

  useEffect(() => {
    void load(projectId)
    const opener = document.activeElement
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [load, projectId])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 bg-ink/40" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qto-title"
        onKeyDown={onKeyDown}
        className="slide-in absolute inset-y-0 end-0 flex w-full max-w-4xl flex-col border-s border-hairline bg-paper text-ink shadow-2xl"
      >
        <header className="flex items-center gap-3 border-b border-hairline px-5 py-4 sm:px-6">
          <ClipboardList size={18} className="text-accent" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Deterministic quantity take-off</p>
            <h2 id="qto-title" className="truncate font-display text-2xl font-light">Engineering &amp; Material Schedule</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-ink hover:text-paper">
            <X size={16} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <ScheduleBody projectId={projectId} />
        </div>
      </aside>
    </div>,
    document.body,
  )
}

export function QtoScheduleButton() {
  const projectId = useTowerStore((state) => state.building?.tower.id)
  const [open, setOpen] = useState(false)
  if (!projectId) return null
  return (
    <>
      <Button variant="secondary" className="glass" onClick={() => setOpen(true)}>
        <ClipboardList size={15} /> Engineering &amp; Material Schedule
      </Button>
      {open && <Drawer projectId={projectId} onClose={() => setOpen(false)} />}
    </>
  )
}
