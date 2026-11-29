import { Check, Copy, Fingerprint } from 'lucide-react'
import { useState } from 'react'

const SHORT_HASH_LENGTH = 8
const COPIED_FEEDBACK_MS = 1500

interface LineageBadgeProps {
  lineageId: string | null | undefined
  sha256: string | null | undefined
}

export function LineageBadge({ lineageId, sha256 }: LineageBadgeProps) {
  const [copied, setCopied] = useState(false)
  if (!sha256) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sha256)
      setCopied(true)
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-paper/70 px-3 py-2">
      <div className="min-w-0">
        <p className="eyebrow flex items-center gap-1.5">
          <Fingerprint size={12} /> Data lineage
        </p>
        <p className="numeric mt-0.5 text-xs" title={sha256}>
          {lineageId ?? 'lineage'}
        </p>
        <p className="numeric text-xs text-stone" title={sha256}>
          sha256:{sha256.slice(0, SHORT_HASH_LENGTH)}…{sha256.slice(-4)}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Copy lineage SHA-256"
        className="rounded-full p-1.5 text-stone transition-colors hover:bg-ink/5 hover:text-ink"
      >
        {copied ? <Check size={14} className="text-patina" /> : <Copy size={14} />}
      </button>
    </div>
  )
}
