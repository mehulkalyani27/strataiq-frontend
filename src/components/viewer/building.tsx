import { useEffect, useRef, useState } from 'react'
import { Box } from 'lucide-react'
import type { createPreview } from '../../engine/preview/preview'

export function Building({ dragging }: { dragging: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const preview = useRef<ReturnType<typeof createPreview> | null>(null)
  const [ready, setReady] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    let cancelled = false
    void import('../../engine/preview/preview').then(({ createPreview }) => {
      if (!cancelled && canvas.current) {
        preview.current = createPreview(canvas.current)
        setReady(true)
      }
    }).catch(() => {
      // Keep the file actions usable even when the preview is unavailable.
      if (!cancelled) setReady(false)
    })
    return () => {
      cancelled = true
      preview.current?.dispose()
      preview.current = null
    }
  }, [])

  useEffect(() => {
    preview.current?.setState(expanded, dragging)
  }, [ready, expanded, dragging])

  return (
    <button type="button" className="building" disabled={!ready}
      aria-label="Separate preview floors" aria-pressed={expanded}
      aria-description="Drag or use the left and right arrow keys to rotate. Press to toggle the floors."
      onClick={event => {
        if (!event.defaultPrevented) setExpanded(value => !value)
      }}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          preview.current?.rotate((event.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 8)
        }
      }}>
      <canvas ref={canvas} aria-hidden="true" />
      {!ready && <Box className="placeholder" />}
    </button>
  )
}
