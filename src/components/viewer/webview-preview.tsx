import { useEffect, useRef } from 'react'
import { useTowerStore } from '../../store/tower-store'

interface WebViewPreviewProps {
  src: string
  className?: string
}

/** The standalone walkable HTML in a script-only sandbox: no cookies, no storage, no access to this app. */
export function WebViewPreview({ src, className = 'absolute inset-x-0 bottom-0 top-[5.5rem] h-[calc(100%-5.5rem)] w-full border-0' }: WebViewPreviewProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  const activeFloor = useTowerStore((state) => state.activeFloor)

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ source: 'strataiq-host', type: 'set-floor', floor: `floor-${activeFloor}` }, '*')
  }, [activeFloor])

  return (
    <iframe
      ref={frame}
      title="Walkable WebView preview"
      src={src}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      className={className}
      onLoad={() => frame.current?.contentWindow?.postMessage({ source: 'strataiq-host', type: 'set-floor', floor: `floor-${activeFloor}` }, '*')}
    />
  )
}
