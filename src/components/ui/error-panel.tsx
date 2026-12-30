import { AlertTriangle } from 'lucide-react'
import { ApiError, ContractError, TemplateManifestError } from '../../api/api-error'
import { ModelLoadError, ModelMissingError, WebGLError } from '../../lib/viewer-errors'
import { Button } from './button'

interface Detail {
  summary: string
  rows: [string, string][]
  issues: string[]
}

function describe(error: unknown): Detail {
  if (error instanceof TemplateManifestError) {
    const inner = describe(error.cause)
    return { summary: 'Template manifest fetch failed', rows: [['Manifest URL', error.manifestUrl], ...inner.rows], issues: inner.issues }
  }
  if (error instanceof ApiError) {
    const [summary = error.message, ...lines] = error.message.split('\n')
    return {
      summary,
      rows: [
        ['URL', error.url],
        ['HTTP status', error.status === 0 ? 'none (no response)' : String(error.status)],
        ...(error.code ? ([['Server code', error.code]] as [string, string][]) : []),
      ],
      issues: lines.map((line) => line.replace(/^- /, '')).filter(Boolean),
    }
  }
  if (error instanceof ContractError) {
    return {
      summary: 'Response failed contract validation',
      rows: [['URL', error.url]],
      issues: error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`),
    }
  }
  if (error instanceof ModelLoadError) {
    return { summary: 'scene.glb failed to load', rows: [['Model URL', error.url], ['Loader error', error.reason]], issues: [] }
  }
  if (error instanceof ModelMissingError) {
    return {
      summary: 'Model not generated',
      rows: [
        ['Missing asset', error.asset],
        ['Templates', error.templateIds.join(', ')],
        ['Floors', error.floors.join(', ')],
      ],
      issues: [],
    }
  }
  if (error instanceof WebGLError) {
    return { summary: error.message, rows: [['Detail', error.detail]], issues: [] }
  }
  if (error instanceof Error) return { summary: error.message, rows: [['Type', error.name]], issues: [] }
  return { summary: String(error), rows: [], issues: [] }
}

interface ErrorPanelProps {
  title: string
  error: unknown
  onRetry?: () => void
  className?: string
}

export function ErrorPanel({ title, error, onRetry, className = '' }: ErrorPanelProps) {
  const { summary, rows, issues } = describe(error)
  return (
    <div role="alert" className={`glass rounded-3xl border border-terracotta/50 p-6 ${className}`}>
      <p className="eyebrow flex items-center gap-2 text-terracotta">
        <AlertTriangle size={14} /> {title}
      </p>
      <p className="mt-2 font-display text-2xl font-light">{summary}</p>
      {rows.length > 0 && (
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="eyebrow">{label}</dt>
              <dd className="numeric break-all">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {issues.length > 0 && (
        <ul className="numeric mt-4 max-h-48 list-disc space-y-1 overflow-y-auto ps-5 text-xs">
          {issues.map((issue, index) => (
            <li key={index} className="break-all">{issue}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <Button className="mt-5" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
