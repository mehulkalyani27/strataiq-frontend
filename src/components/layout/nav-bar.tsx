import { useRef, type CSSProperties } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useMagnetic } from '../../hooks/use-magnetic'
import { useNavIndicator } from '../../hooks/use-nav-indicator'

export interface NavItem {
  to: string
  label: string
  tick: string
}

type Route = 'home' | 'staging' | 'showcase'

const ROUTE_ACCENT: Record<Route, string> = {
  home: 'var(--color-azure)',
  staging: 'var(--color-violet)',
  showcase: 'var(--color-amber)',
}

function routeOf(pathname: string): Route {
  if (pathname.startsWith('/staging')) return 'staging'
  if (pathname.startsWith('/showcase')) return 'showcase'
  return 'home'
}

/** Isometric prism: it draws itself as CAD wireframe, then fills in as a solid volume on hover. */
function BrandPrism() {
  return (
    <svg className="prism h-7 w-7 shrink-0" viewBox="0 0 28 28" aria-hidden="true">
      <g className="prism-solid prism-top"><polygon points="14,3 24,8.5 14,14 4,8.5" fill="var(--color-azure)" /></g>
      <g className="prism-solid prism-left"><polygon points="4,8.5 14,14 14,25.5 4,20" fill="var(--color-ink)" /></g>
      <g className="prism-solid prism-right"><polygon points="24,8.5 14,14 14,25.5 24,20" fill="var(--color-violet)" /></g>
      <g className="prism-wire" fill="none" stroke="var(--color-ink)" strokeWidth="1.1" strokeLinejoin="round">
        <polygon pathLength={1} points="14,3 24,8.5 24,20 14,25.5 4,20 4,8.5" />
        <polyline pathLength={1} points="4,8.5 14,14 24,8.5" />
        <line pathLength={1} x1="14" y1="14" x2="14" y2="25.5" />
      </g>
    </svg>
  )
}

/** Each letter is a stacked pair that rolls up on hover, with a small stagger per letter. */
function RollText({ text }: { text: string }) {
  return (
    <span className="roll" aria-hidden="true">
      {[...text].map((char, index) => (
        <span key={`${char}-${index}`} className="roll-char" style={{ '--d': `${index * 18}ms` } as CSSProperties} aria-hidden="true">
          <span>{char === ' ' ? ' ' : char}</span>
          <span>{char === ' ' ? ' ' : char}</span>
        </span>
      ))}
    </span>
  )
}

function NavTab({ item }: { item: NavItem }) {
  const magnet = useMagnetic<HTMLAnchorElement>()
  return (
    <NavLink ref={magnet} to={item.to} aria-label={item.label} className="nav-tab group relative rounded-full px-3.5 py-2 text-sm text-stone transition-colors duration-300 hover:text-ink aria-[current=page]:text-(--route-accent) sm:px-4">
      <RollText text={item.label} />
      <span className="tick" aria-hidden="true">{item.tick}</span>
    </NavLink>
  )
}

export function NavBar({ items }: { items: readonly NavItem[] }) {
  const { pathname } = useLocation()
  const route = routeOf(pathname)
  const nav = useRef<HTMLElement>(null)
  const homeMagnet = useMagnetic<HTMLAnchorElement>()
  useNavIndicator(nav, pathname)

  return (
    <nav ref={nav} className="nav-island pointer-events-auto relative flex w-full max-w-5xl items-center justify-between rounded-full py-2 pl-8 pr-5" style={{ '--route-accent': ROUTE_ACCENT[route] } as CSSProperties} aria-label="Primary">
      <div className="flex items-center gap-2">
        <NavLink ref={homeMagnet} to="/" end className="nav-tab group relative flex items-center gap-2.5 rounded-full py-1 pe-3" aria-label="StrataIQ home">
          <BrandPrism />
          <span className="font-display text-xl font-semibold tracking-tight">Strata<span className="text-azure">IQ</span></span>
          <span className="tick-inline hidden sm:block" aria-hidden="true">Z +00.0m</span>
        </NavLink>
        {items.map((item) => (
          <NavTab key={item.to} item={item} />
        ))}
      </div>
      <span className="nav-rail" aria-hidden="true" />
      <span key={pathname} className="nav-scan" aria-hidden="true" />
    </nav>
  )
}
