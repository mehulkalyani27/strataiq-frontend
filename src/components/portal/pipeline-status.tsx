import type { PipelineStage } from '../../types/contracts'

const DISPLAY_STAGES: readonly PipelineStage[] = [
  'PARSING',
  'RECONSTRUCTING',
  'BAKING',
  'COMPRESSING',
  'READY',
]

interface PipelineStatusProps {
  stage: PipelineStage
}

export function PipelineStatus({ stage }: PipelineStatusProps) {
  const currentIndex = DISPLAY_STAGES.indexOf(stage)
  return (
    <ol className="flex gap-2 text-sm">
      {DISPLAY_STAGES.map((displayStage, index) => (
        <li
          key={displayStage}
          className={index <= currentIndex ? 'text-emerald-400' : 'text-slate-500'}
        >
          {displayStage}
        </li>
      ))}
    </ol>
  )
}
