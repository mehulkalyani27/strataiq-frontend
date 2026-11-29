import { useRef, useState, type PointerEvent } from 'react'
import { useActiveFloor } from '../../hooks/use-active-floor'
import { useTowerStore } from '../../store/tower-store'
import type { TemplateManifest } from '../../types/contracts'
import { Button } from '../ui/button'

const NUDGE_STEPS_M = [0.05, 0.5] as const
const VIEW_PAD_M = 4

function wallPath(template: TemplateManifest): string {
  return template.walls.map((w) => `M${w.start[0]} ${w.start[1]}L${w.end[0]} ${w.end[1]}`).join('')
}

/** Non-blocking alignment correction: nudging moves the slot, never the template, so nothing is re-baked. */
export function AlignmentAdjuster() {
  const floor = useActiveFloor()
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const patchFloor = useTowerStore((state) => state.patchFloor)
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<{ startX: number; startY: number; origin: [number, number]; offset: [number, number] } | null>(null)
  if (!floor || !building) return null

  const reference = building.slots.find((slot) => slot.floor_number !== floor.slot.floor_number && slot.status === 'READY' && slot.template_id && slot.template_id !== floor.slot.template_id)
  const referenceTemplate = reference?.template_id ? templates[reference.template_id] : undefined
  const offset = drag?.offset ?? floor.slot.alignment_offset_xy
  const { min, max } = floor.template.bounds
  const width = Math.max(max.x - min.x, 10) + VIEW_PAD_M * 2
  const depth = Math.max(max.z - min.z, 10) + VIEW_PAD_M * 2
  const originX = (min.x + max.x) / 2 - width / 2
  const originZ = (min.z + max.z) / 2 - depth / 2
  const commit = (next: [number, number]) => void patchFloor(floor.slot.floor_number, { alignment_offset_xy: [Number(next[0].toFixed(3)), Number(next[1].toFixed(3))] })

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ startX: event.clientX, startY: event.clientY, origin: floor.slot.alignment_offset_xy, offset: floor.slot.alignment_offset_xy })
  }
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag || !svgRef.current) return
    const scale = width / svgRef.current.getBoundingClientRect().width
    setDrag({ ...drag, offset: [drag.origin[0] + (event.clientX - drag.startX) * scale, drag.origin[1] + (event.clientY - drag.startY) * scale] })
  }
  const onPointerUp = () => {
    if (drag) commit(drag.offset)
    setDrag(null)
  }

  const method = floor.template.alignment
  return (
    <section>
      <p className="eyebrow mb-2">Alignment · {floor.slot.label}</p>
      <svg
        ref={svgRef}
        viewBox={`${originX} ${originZ} ${width} ${depth}`}
        className="w-full cursor-grab touch-none rounded-2xl border border-hairline bg-paper/70 active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        role="img"
        aria-label="Alignment overlay"
      >
        {referenceTemplate && reference && (
          <path d={wallPath(referenceTemplate)} transform={`translate(${reference.alignment_offset_xy[0]} ${reference.alignment_offset_xy[1]})`} stroke="#9c7a3a" strokeOpacity={0.45} strokeWidth={0.25} fill="none" />
        )}
        <path d={wallPath(floor.template)} transform={`translate(${offset[0]} ${offset[1]})`} stroke="#1d1b18" strokeWidth={0.22} fill="none" />
        <circle cx={offset[0]} cy={offset[1]} r={0.4} fill="#4d6a5c" />
      </svg>
      <p className="mt-2 text-xs text-stone">
        {reference ? `Ghost: ${reference.label}. ` : ''}Drag the dark plan to nudge it, or use the arrows.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {(['X', 'Z'] as const).map((axis, index) => (
          <label key={axis} className="block">
            <span className="eyebrow">Offset {axis} (m)</span>
            <input
              type="number"
              step={0.05}
              value={Number((offset[index] ?? 0).toFixed(3))}
              onChange={(event) => {
                const next: [number, number] = index === 0 ? [Number(event.target.value), offset[1]] : [offset[0], Number(event.target.value)]
                commit(next)
              }}
              className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-1 text-sm outline-none focus:border-brass"
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {NUDGE_STEPS_M.flatMap((step) =>
          ([['←', -step, 0], ['→', step, 0], ['↑', 0, -step], ['↓', 0, step]] as const).map(([glyph, dx, dz]) => (
            <button
              key={`${glyph}${step}`}
              type="button"
              aria-label={`Nudge ${glyph} ${step} m`}
              onClick={() => commit([offset[0] + dx, offset[1] + dz])}
              className="numeric rounded-full border border-hairline px-2.5 py-1 text-xs hover:border-ink"
            >
              {glyph} {step}
            </button>
          )),
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-stone">
        <span>
          {floor.slot.alignment_source === 'MANUAL' ? 'Set by you' : `Auto · ${method.method.replace('_', ' ').toLowerCase()} · ${Math.round(method.confidence * 100)}%`}
        </span>
        <Button variant="ghost" onClick={() => void patchFloor(floor.slot.floor_number, { reset_alignment: true })}>Reset to auto</Button>
      </div>
      {floor.template.scale.needs_confirmation && (
        <p className="mt-2 rounded-xl border border-brass/40 bg-brass/10 p-2 text-xs">Scale is a best guess. Re-upload this floor with the overall building length to confirm it.</p>
      )}
      {floor.template.playable_fallbacks.length > 0 && (
        <p className="mt-2 text-xs text-stone">Auto-generated: {floor.template.playable_fallbacks.map((f) => f.toLowerCase().replace(/_/g, ' ')).join(', ')}.</p>
      )}
    </section>
  )
}
