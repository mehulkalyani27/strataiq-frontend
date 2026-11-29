import { Check } from 'lucide-react'
import type { PipelineStage } from '../../types/contracts'

const DISPLAY_STAGES: readonly { stage: PipelineStage; label: string; detail: string }[] = [
  { stage: 'PARSING', label: 'Parsing', detail: 'Drawings & BIM' },
  { stage: 'RECONSTRUCTING', label: 'Reconstructing', detail: 'Walls, rooms, units' },
  { stage: 'BAKING', label: 'Baking', detail: 'Cycles lightmaps' },
  { stage: 'COMPRESSING', label: 'Compressing', detail: 'Meshopt + KTX2' },
  { stage: 'READY', label: 'Ready', detail: 'Showcase bundle' },
]

interface PipelineStatusProps {
  stage: PipelineStage | null
}

export function PipelineStatus({ stage }: PipelineStatusProps) {
  const currentIndex = stage ? DISPLAY_STAGES.findIndex((item) => item.stage === stage) : -1
  const isReady = stage === 'READY'
  const progress = stage === null ? 0 : Math.max(0, currentIndex + (isReady ? 1 : 0.5)) / DISPLAY_STAGES.length

  return (
    <div>
      <div className="h-px w-full bg-hairline">
        <div
          className="h-px bg-brass transition-all duration-1000 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <ol className="mt-5 grid grid-cols-5 gap-2">
        {DISPLAY_STAGES.map((item, index) => {
          const done = index < currentIndex || isReady
          const active = index === currentIndex && !isReady
          return (
            <li key={item.stage} className="min-w-0">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs transition-colors duration-500 ${
                  done
                    ? 'border-patina bg-patina text-paper'
                    : active
                      ? 'live-dot border-brass bg-brass/10 text-brass'
                      : 'border-hairline text-stone/60'
                }`}
              >
                {done ? <Check size={14} /> : <span className="numeric">{index + 1}</span>}
              </span>
              <p className={`mt-2 truncate text-sm ${done || active ? 'text-ink' : 'text-stone/70'}`}>{item.label}</p>
              <p className="eyebrow mt-0.5 hidden truncate sm:block">{item.detail}</p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
