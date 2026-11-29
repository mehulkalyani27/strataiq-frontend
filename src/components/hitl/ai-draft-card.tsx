import { ShieldCheck, Sparkles } from 'lucide-react'
import { selectNeedsAiApproval, useSceneStore } from '../../store/scene-store'

export function AiDraftCard() {
  const audit = useSceneStore((state) => state.hitlPatch.ai_design_audit)
  const needsApproval = useSceneStore(selectNeedsAiApproval)
  const setAiApproved = useSceneStore((state) => state.setAiApproved)
  if (!audit) return null

  return (
    <section className="rounded-2xl border border-accent/40 bg-accent/[0.07] p-4">
      <div className="flex items-center justify-between">
        <p className="eyebrow flex items-center gap-1.5 text-accent">
          <Sparkles size={13} /> AI Art-Director Draft
        </p>
        <span className="numeric text-xs text-stone">{audit.generated_at_utc.slice(0, 10)}</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="eyebrow">Provider</dt>
          <dd className="numeric mt-0.5">{audit.provider}</dd>
        </div>
        <div>
          <dt className="eyebrow">Model</dt>
          <dd className="numeric mt-0.5">{audit.model_id}</dd>
        </div>
      </dl>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-stone">
        <ShieldCheck size={14} className="text-patina" />
        Guardrails passed · {audit.guardrail_rejections_count} proposals auto-rejected
      </p>
      <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl bg-paper/80 px-3 py-2.5">
        <span className="text-sm">{audit.human_approved ? 'Approved by you' : 'Approve this draft'}</span>
        <input
          type="checkbox"
          role="switch"
          checked={audit.human_approved}
          onChange={(event) => setAiApproved(event.target.checked)}
          className="h-5 w-9 cursor-pointer accent-patina"
        />
      </label>
      <p className="mt-2 text-xs text-stone">
        {needsApproval ? 'Publishing is locked until you approve.' : 'Your edits always override AI suggestions.'}
      </p>
    </section>
  )
}
