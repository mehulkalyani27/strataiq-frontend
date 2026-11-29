import type { ProjectLifecycle } from '../../types/contracts'

const LIFECYCLE_STYLE: Record<ProjectLifecycle, string> = {
  DRAFT: 'border-stone/40 text-stone',
  STAGING: 'border-accent/60 text-accent',
  PUBLISHED: 'border-patina/60 bg-patina/10 text-patina',
  ARCHIVED: 'border-stone/30 text-stone/70',
}

export function LifecycleBadge({ lifecycle }: { lifecycle: ProjectLifecycle }) {
  return <span className={`eyebrow rounded-full border px-2.5 py-1 ${LIFECYCLE_STYLE[lifecycle]}`}>{lifecycle}</span>
}
