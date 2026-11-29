import { ExternalLink, ShieldAlert } from 'lucide-react'
import { ENV } from '../../config/env'
import { useSceneStore } from '../../store/scene-store'
import { LineageBadge } from './lineage-badge'

const PERSONA_LABELS: Record<string, string> = {
  spatial_architect: 'Spatial',
  material_specifier: 'Material',
  lighting_director: 'Lighting',
  staging_specialist: 'Staging',
  design_critic: 'Critic',
}

const GOOD_SCORE = 0.8

function scoreColor(score: number): string {
  return score >= GOOD_SCORE ? 'bg-patina' : 'bg-accent'
}

export function DesignSummaryCard() {
  const audit = useSceneStore((state) => state.hitlPatch.ai_design_audit)
  if (!audit || audit.persona_summaries.length === 0) return null

  const mlflowUrl = audit.mlflow_run_id
    ? `${ENV.MLFLOW_BASE_URL}/#/experiments/${audit.mlflow_experiment_id ?? '0'}/runs/${audit.mlflow_run_id}`
    : null

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="eyebrow">Multi-persona design summary</p>
        {audit.critic_score != null && (
          <p className="numeric text-sm" title="Design critic score">
            {audit.critic_score.toFixed(2)}
          </p>
        )}
      </div>

      <ul className="space-y-3">
        {audit.persona_summaries.map((persona) => {
          const score = persona.score ?? 0
          return (
            <li key={persona.persona_id}>
              <div className="flex items-baseline justify-between text-sm">
                <span>{PERSONA_LABELS[persona.persona_id] ?? persona.persona_id}</span>
                <span className="numeric text-xs text-stone">
                  {persona.score != null ? persona.score.toFixed(2) : '—'}
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink/10">
                <div className={`h-full rounded-full ${scoreColor(score)}`} style={{ width: `${Math.round(score * 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-stone">{persona.summary}</p>
              {persona.guardrail_rejections_count > 0 && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-accent">
                  <ShieldAlert size={11} /> {persona.guardrail_rejections_count} guardrail{' '}
                  {persona.guardrail_rejections_count === 1 ? 'rejection' : 'rejections'} self-corrected
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-4 space-y-2">
        <LineageBadge lineageId={audit.lineage_id} sha256={audit.lineage_sha256} />
        {mlflowUrl ? (
          <a
            href={mlflowUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-hairline bg-paper/70 px-3 py-2 text-sm transition-colors hover:border-accent"
          >
            <span>
              <span className="eyebrow block">MLflow run</span>
              <span className="numeric text-xs">{audit.mlflow_run_id?.slice(0, 12)}…</span>
            </span>
            <ExternalLink size={14} className="text-stone" />
          </a>
        ) : (
          <p className="eyebrow">MLflow run unavailable · logged locally</p>
        )}
      </div>
    </section>
  )
}
