import { useEffect, useState } from 'react'
import { Box, ChevronDown, EyeOff, Focus, ScanSearch, PanelRightClose, PanelRightOpen, Search, X } from 'lucide-react'
import type { Selection } from '../../engine/ifc/viewer-session'

type Props = {
  selection: NonNullable<Selection>
  collapsed: boolean
  onToggle: () => void
  onClear: () => void
  isolated: boolean
  allVisibleSelected: boolean
  onInspect: (id: number) => void
  onHide: () => void
  onIsolate: () => void
  onZoom: () => void
}

export function ElementInspector({
  selection: { ids, id, group, info }, collapsed, onToggle, onClear, isolated, allVisibleSelected,
  onInspect, onHide, onIsolate, onZoom,
}: Props) {
  const multiple = ids.length > 1
  const count = ids.length.toLocaleString() + ' selected'
  const [filter, setFilter] = useState('')
  const query = filter.trim().toLowerCase()
  const groups = (info?.groups ?? []).map(group => {
    if (!query || group.title.toLowerCase().includes(query)) return group
    return { ...group, rows: group.rows.filter(row =>
      [row.name, row.value, row.description].some(text => text?.toLowerCase().includes(query))) }
  })

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (filter && !collapsed) setFilter('')
      else onClear()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [collapsed, filter, onClear])

  return (
    <aside className={'inspector panel' + (collapsed ? ' collapsed' : '')} aria-label="Element properties">
      <div className="inspector-head">
        <Box /><strong className="truncate" aria-live="polite" title={group}>
          {group ? group + ' · ' + count : multiple ? count : 'Properties'}
        </strong>
        <button className="btn icon" aria-label={collapsed ? 'Expand properties' : 'Collapse properties'}
          aria-expanded={!collapsed} aria-controls="property-body" title={collapsed ? 'Expand properties' : 'Collapse properties'}
          onClick={onToggle}>
          {collapsed ? <PanelRightOpen /> : <PanelRightClose />}
        </button>
        <button className="btn icon" aria-label="Clear selection" title="Clear selection" onClick={onClear}><X /></button>
      </div>
      <div id="property-body" hidden={collapsed}>
        <div className="identity" aria-live="polite">
          <div className="element-type">
            {info?.ifcClass ?? 'IFC element'}
            {multiple ?
              <label className="selection-picker">
                <select aria-label="Inspect selected element" value={id} onChange={event => onInspect(Number(event.target.value))}>
                  {ids.map(element => <option key={element} value={element}>#{element}</option>)}
                </select>
                <ChevronDown />
              </label> : <span>#{id}</span>}
          </div>
          {info && <h2>{info.name}</h2>}
          {info === undefined && <p role="status">Reading properties…</p>}
          {info === null && <p role="alert">Couldn’t read properties. Select the element again to retry.</p>}
        </div>
        <div className="element-actions" role="group" aria-label="Selection actions">
          <button className="btn" disabled={allVisibleSelected && !group} onClick={onHide}
            title={allVisibleSelected && !group ? 'Keep one element visible' : 'Hide selection'}><EyeOff />Hide</button>
          <button className="btn" aria-pressed={isolated} disabled={allVisibleSelected && !isolated && !group} onClick={onIsolate}
            title={isolated ? 'Exit isolation' : 'Show only the selection'}><Focus />Isolate</button>
          <button className="btn" aria-label="Zoom to selection" title="Zoom to selection" onClick={onZoom}>
            <ScanSearch />Zoom to
          </button>
        </div>
        {info && <>
          <label className="property-filter">
            <Search />
            <input type="search" aria-label="Filter properties" placeholder="Filter properties"
              value={filter} onChange={event => setFilter(event.target.value)} />
          </label>
          <div className="property-list" key={query ? 'filtered' : 'all'}>
            {groups.every(group => !group.rows.length) && <p>No matching properties</p>}
            {groups.map(({ title, rows, inherited }, index) => rows.length > 0 &&
              <details key={index} open>
                <summary><ChevronDown />{title}{inherited && <span>Type</span>}</summary>
                <dl>
                  {rows.map(({ name, value, description }, i) =>
                    <div key={i}>
                      <dt title={description}>{name}</dt>
                      <dd>{value}</dd>
                    </div>)}
                </dl>
              </details>)}
          </div>
        </>}
      </div>
    </aside>
  )
}
