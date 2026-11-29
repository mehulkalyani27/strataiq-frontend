import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ProjectCard as ProjectCardModel } from '../../types/showcase'
import { LifecycleBadge } from '../ui/lifecycle-badge'
import { MassingThumbnail } from './massing-thumbnail'

interface ProjectCardProps {
  project: ProjectCardModel
  index: number
}

export function ProjectCard({ project, index }: ProjectCardProps) {
  return (
    <article className="rise group overflow-hidden rounded-3xl border border-hairline bg-paper/70 transition-all duration-500 hover:-translate-y-1 hover:shadow-float" style={{ '--i': index } as React.CSSProperties}>
      <div className="aspect-[16/10] overflow-hidden">
        <div className="h-full w-full transition-transform duration-700 group-hover:scale-105">
          <MassingThumbnail accent={project.accent} floors={3 + index * 2} />
        </div>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-light leading-tight">{project.name}</h3>
            <p className="eyebrow mt-1">{project.tower}</p>
          </div>
          <LifecycleBadge lifecycle={project.lifecycle} />
        </div>
        <p className="numeric mt-4 text-sm text-stone">{project.unitCount} residences</p>
        <div className="mt-5 flex gap-2 border-t border-hairline pt-4 text-sm">
          <Link to={`/staging/${project.slug}`} className="flex items-center gap-1 rounded-full px-3 py-1.5 transition-colors hover:bg-ink hover:text-paper">
            HITL Staging <ArrowUpRight size={14} />
          </Link>
          <Link to={`/showcase/${project.slug}`} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-stone transition-colors hover:bg-ink hover:text-paper">
            Public Showcase <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  )
}
