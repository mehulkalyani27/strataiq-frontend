import { useEffect, useMemo, useState } from 'react'
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import type { HierarchyItem } from '../../engine/ifc/messages'
import type { Sequence, StepKind } from '../../engine/ifc/sequence'

const labels: Record<StepKind, string> = {
  foundations: 'Foundations',
  reinforcement: 'Reinforcement',
  walls: 'Columns and walls',
  beams: 'Beams and stairs',
  slabs: 'Slabs and roofs',
  openings: 'Windows, doors and facade',
  finishes: 'Ceilings, finishes and railings',
  fitout: 'Furniture, services and other',
}

type Props = {
  sequence: Sequence
  items: HierarchyItem[]
  onShow: (shown: Set<number> | null, current?: number[]) => void
  onClose: () => void
}

export function SequencePlayer({ sequence: { steps, unconnected }, items, onShow, onClose }: Props) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const names = useMemo(() => new Map(items.map(item => [item.id, item.name])), [items])
  const step = steps[index]
  const last = index === steps.length - 1
  const title = (names.get(step.storey ?? 0) ?? 'No floor') + ' · ' + labels[step.kind]

  useEffect(() => {
    onShow(new Set(steps.slice(0, index + 1).flatMap(s => s.ids)), steps[index].ids)
  }, [index, steps])

  useEffect(() => () => onShow(null), [])

  useEffect(() => {
    if (!playing) return
    if (last) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setIndex(index + 1), 1200)
    return () => clearTimeout(timer)
  }, [playing, index, last])

  function go(next: number) {
    setPlaying(false)
    setIndex(next)
  }

  function play() {
    if (!playing && last) setIndex(0)
    setPlaying(!playing)
  }

  return <section className="player panel" aria-label="Build order">
    <div className="player-head">
      <strong className="truncate" title={title} aria-live="polite">{index + 1} / {steps.length} · {title}</strong>
      <small>{step.ids.length.toLocaleString() + (step.ids.length === 1 ? ' element' : ' elements')}</small>
      <button className="btn icon" aria-label="Close build order" title="Close build order" onClick={onClose}><X /></button>
    </div>
    <div className="player-controls">
      <button className="btn icon" aria-label="Previous step" title="Previous step" disabled={!index} onClick={() => go(index - 1)}><SkipBack /></button>
      <button className="btn icon" aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'} onClick={play}>
        {playing ? <Pause /> : <Play />}
      </button>
      <button className="btn icon" aria-label="Next step" title="Next step" disabled={last} onClick={() => go(index + 1)}><SkipForward /></button>
      <input type="range" aria-label="Build step" min={0} max={steps.length - 1} value={index}
        onChange={event => go(Number(event.target.value))} />
    </div>
    <p>Suggested order, to be checked.{unconnected.length > 0 &&
      ' ' + unconnected.length.toLocaleString() + ' structural elements touch nothing built before them.'}</p>
  </section>
}
