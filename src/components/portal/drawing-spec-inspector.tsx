import { Copy, Download, FileText, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '../ui/button'

interface DrawingSpecInspectorProps {
  url: string
  title: string
  onClose: () => void
}

interface Section {
  heading: string
  body: string
}

function splitSections(markdown: string): Section[] {
  const sections: Section[] = []
  let current: Section = { heading: 'Overview', body: '' }
  for (const line of markdown.split('\n')) {
    if (line.startsWith('## ')) {
      sections.push(current)
      current = { heading: line.slice(3), body: '' }
    } else {
      current.body += `${line}\n`
    }
  }
  sections.push(current)
  return sections.filter((section) => section.body.trim().length > 0)
}

/** Read-only view of `drawing_spec.md`: exactly what pure code extracted, before any AI touched it. */
export function DrawingSpecInspector({ url, title, onClose }: DrawingSpecInspectorProps) {
  const [markdown, setMarkdown] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.text()
      })
      .then(setMarkdown)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'unavailable')
      })
    return () => controller.abort()
  }, [url])

  const sections = useMemo(() => (markdown ? splitSections(markdown) : []), [markdown])

  const copy = async () => {
    if (!markdown) return
    await navigator.clipboard.writeText(markdown)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return createPortal(
    <div role="dialog" aria-label="Drawing specification" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-3xl border border-hairline bg-paper shadow-2xl">
        <header className="flex items-center gap-3 border-b border-hairline px-6 py-4">
          <FileText size={18} className="text-brass" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Stage 1 · pure code, no AI</p>
            <h2 className="truncate font-display text-2xl font-light">{title}</h2>
          </div>
          <Button variant="secondary" onClick={() => void copy()} disabled={!markdown}>
            <Copy size={14} /> {copied ? 'Copied' : 'Copy'}
          </Button>
          <a
            href={url}
            download="drawing_spec.md"
            className="inline-flex items-center gap-1 rounded-full border border-hairline px-3 py-1.5 text-xs font-medium hover:bg-ink hover:text-paper"
          >
            <Download size={14} /> Download
          </a>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-ink hover:text-paper">
            <X size={16} />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-4">
          {error && <p className="text-terracotta">The specification could not be loaded ({error}).</p>}
          {!markdown && !error && <p className="text-stone">Loading the specification…</p>}
          {sections.map((section, index) => (
            <details key={section.heading} open={index < 3} className="mb-3 rounded-2xl border border-hairline px-4 py-2">
              <summary className="cursor-pointer text-sm font-medium">{section.heading}</summary>
              <pre className="numeric mt-2 overflow-x-auto whitespace-pre text-[0.72rem] leading-5 text-ink/80">{section.body.trim()}</pre>
            </details>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
