import { useLayoutEffect, type RefObject } from 'react'

/** Publishes the active link's offset and width as `--x` / `--w` on the nav so CSS can glide the rail with transforms. */
export function useNavIndicator(nav: RefObject<HTMLElement | null>, routeKey: string): void {
  useLayoutEffect(() => {
    const root = nav.current
    if (!root) return
    const place = () => {
      const active = root.querySelector<HTMLElement>('[aria-current="page"]')
      if (!active) {
        root.style.setProperty('--w', '0')
        return
      }
      const rootBox = root.getBoundingClientRect()
      const box = active.getBoundingClientRect()
      root.style.setProperty('--x', String(Math.round(box.left - rootBox.left)))
      root.style.setProperty('--w', String(Math.round(box.width)))
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(root)
    void document.fonts?.ready.then(place)
    return () => observer.disconnect()
  }, [nav, routeKey])
}
