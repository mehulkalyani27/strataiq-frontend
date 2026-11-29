import { useEffect, useRef } from 'react'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/**
 * Pulls an element a few pixels towards the pointer. Positions are written straight to CSS variables once per
 * animation frame, so pointer movement never causes a React render.
 */
export function useMagnetic<T extends HTMLElement>(strength = 0.28, maxPx = 6) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia(REDUCED_MOTION).matches) return
    let frame = 0
    let pending: { x: number; y: number } | null = null
    const write = () => {
      frame = 0
      if (!pending) return
      element.style.setProperty('--mx', `${pending.x}px`)
      element.style.setProperty('--my', `${pending.y}px`)
    }
    const schedule = (x: number, y: number) => {
      pending = { x, y }
      if (!frame) frame = requestAnimationFrame(write)
    }
    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect()
      const dx = (event.clientX - (box.left + box.width / 2)) * strength
      const dy = (event.clientY - (box.top + box.height / 2)) * strength
      schedule(Math.max(-maxPx, Math.min(maxPx, dx)), Math.max(-maxPx, Math.min(maxPx, dy)))
    }
    const onLeave = () => schedule(0, 0)
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerleave', onLeave)
    return () => {
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerleave', onLeave)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [strength, maxPx])
  return ref
}
