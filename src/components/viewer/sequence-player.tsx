import { useEffect, useMemo, useState } from 'react'
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import type { HierarchyItem } from '../../engine/ifc/messages'
import type { Sequence, StepKind } from '../../engine/ifc/sequence'

const grades = ['Unsupported', 'Weak', 'Provisional', 'Consistent']

const labels: Record<StepKind, string> = {
  foundations: 'Foundations',
  reinforcement: 'Reinforcement',
  walls: 'Columns and walls',
  beams: 'Beams and stairs',
  slabs: 'Slabs and roofs',
  openings: 'Windows, doors and facade',
  finishes: 'Ceilings, finishes and railings',
  other: 'Other parts',
  fitout: 'Furniture and services',
}

type Props = {
  sequence: Sequence
  items: HierarchyItem[]
  onShow: (shown: Set<number> | null, current?: number[]) => void
  onClose: () => void
}

export function SequencePlayer({ sequence: { steps, unconnected, supports }, items, onShow, onClose }: Props) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const names = useMemo(() => new Map(items.map(item => [item.id, item.name])), [items])
  const step = steps[index]
  const last = index === steps.length - 1
  const [review, setReview] = useState(false)
  const warnings = useMemo(() => {
    const byId = new Map(supports.filter(s => s.doubts.length).map(s => [s.id, s]))
    return steps.flatMap((stage, at) => stage.ids.flatMap(id => {
      const support = byId.get(id)
      return support ? [{ at, support }] : []
    }))
  }, [supports, steps])
  const scores = useMemo(() => {
    const values = new Map(supports.map(s => [s.id, s.confidence]))
    return steps.map(stage => stage.ids.reduce<number | undefined>((lowest, id) => {
      const score = values.get(id)
      return score === undefined ? lowest : Math.min(score, lowest ?? 3)
    }, undefined))
  }, [steps, supports])
  const score = scores[index]
  const doubtful = warnings.length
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
    setReview(false)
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
    {score !== undefined && <div className="stage-confidence" title="Lowest element score in this step. Based on inferred support evidence.">
      <span>Lowest confidence in step</span>
      <strong>{grades[score]} · {score}/3</strong>
    </div>}
    {doubtful > 0 && <>
      <button className="btn review-toggle" aria-expanded={review} onClick={() => {
        setPlaying(false)
        setReview(!review)
      }}>Review supports ({doubtful})</button>
      {review && <div className="support-review">
        {warnings.map(({ at, support }) => <button key={support.id} aria-current={at === index ? 'step' : undefined}
          onClick={() => go(at)}>
          <strong>Step {at + 1} · #{support.id} {names.get(support.id)}</strong>
          <span>Confidence {support.confidence}/3 · {grades[support.confidence]}</span>
          <span>{support.doubts.join(' · ')}</span>
          {support.preferred?.length && <span>Prefer after {support.preferred.map(id => '#' + id).join(', ')}</span>}
          {support.evidence?.material && <span>Material assignment #{support.evidence.material.assignment}
            {support.evidence.material.inherited ? ' (from type)' : ''}</span>}
          {support.later.length > 0 && <span>Later supports {support.later.map(id => '#' + id).join(', ')}</span>}
        </button>)}
      </div>}
    </>}
    <p>Suggested order, to be checked.{unconnected.length > 0 &&
      ' ' + unconnected.length.toLocaleString() + ' structural elements touch nothing built before them.'}</p>
  </section>
}
