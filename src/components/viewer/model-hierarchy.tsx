import { useLayoutEffect, useMemo, useRef } from 'react'
import { Box, Building2, ChevronRight, EyeOff, FolderTree, Layers, MapPin, PanelLeftClose, Search } from 'lucide-react'
import type { HierarchyItem } from '../../engine/ifc/messages'
import type { Selection } from '../../engine/ifc/viewer-session'

type Props = {
  items: HierarchyItem[]
  open: boolean
  filter: string
  setFilter: (text: string) => void
  selection: Selection
  hidden?: Set<number>
  onClose: () => void
  onSelect: (id: number, toggle: boolean) => void
  onSelectGroup: (ids: number[], name: string, toggle: boolean) => void
}

const icons: Record<string, typeof Box> = {
  IfcProject: FolderTree, IfcSite: MapPin, IfcBuilding: Building2, IfcBuildingStorey: Layers,
}

export function ModelHierarchy({ items, open, filter, setFilter, selection, hidden, onClose, onSelect, onSelectGroup }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const children = useMemo(() => {
    const groups = new Map<number | null, HierarchyItem[]>()
    for (const item of items) {
      const group = groups.get(item.parent) ?? []
      group.push(item)
      groups.set(item.parent, group)
    }
    return groups
  }, [items])
  // Rendered elements under each building and storey, including those in rooms and assemblies.
  const members = useMemo(() => {
    function collect(item: HierarchyItem): number[] {
      const nested = (children.get(item.id) ?? []).flatMap(collect)
      return item.rendered ? [item.id, ...nested] : nested
    }
    return new Map(items.filter(item => item.type === 'IfcBuilding' || item.type === 'IfcBuildingStorey')
      .map(item => [item.id, collect(item)]))
  }, [items, children])
  const selected = new Set(selection?.ids)
  const active = selection?.id
  const query = filter.trim().toLowerCase()

  // Reveal a canvas pick even when the user previously folded its storey.
  useLayoutEffect(() => {
    if (!open || active === undefined) return
    // A floor or building selection leaves the tree where the user clicked it.
    if (query || (selection?.group && active === selection.ids.at(-1))) return
    const row = list.current?.querySelector<HTMLElement>('[data-element="' + active + '"]')
    if (!row) return
    let ancestor = row.closest('details')
    while (ancestor) {
      ancestor.open = true
      ancestor = ancestor.parentElement?.closest('details') ?? null
    }
    row.scrollIntoView({ block: 'nearest' })
  }, [open, active, query, selection?.ids, selection?.group])

  function element(item: HierarchyItem) {
    const { id, name, type } = item
    const invisible = hidden?.has(id)
    return <button key={id} className="tree-element" data-element={id} disabled={invisible}
      aria-pressed={selected.has(id)} aria-current={active === id ? 'true' : undefined}
      title={name + ' · ' + type + ' #' + id + (invisible ? ' · Hidden' : '')}
      onContextMenu={event => {
        // macOS sends a context menu instead of click for Ctrl + primary button.
        if (event.ctrlKey && event.button === 0 && !invisible) {
          event.preventDefault()
          onSelect(id, true)
        }
      }}
      onClick={event => onSelect(id, event.ctrlKey || event.metaKey)}>
      {invisible ? <EyeOff /> : <Box />}
      <span className="truncate">{name}</span><small>#{id}</small>
    </button>
  }

  function selectAll(item: HierarchyItem, ids: number[]) {
    const visible = ids.filter(id => !hidden?.has(id))
    const label = 'Select all elements in ' + item.name
    function select(toggle: boolean) { onSelectGroup(visible, item.name, toggle) }
    const Icon = icons[item.type]
    const count = visible.length === ids.length ? String(ids.length) : visible.length + '/' + ids.length
    return <button className="tree-select" aria-label={label} title={label + ' · ' + count + ' visible'}
      disabled={!visible.length} aria-pressed={visible.length > 0 && visible.every(id => selected.has(id))}
      onContextMenu={event => {
        if (event.ctrlKey && event.button === 0 && visible.length) {
          event.preventDefault()
          select(true)
        }
      }}
      onClick={event => select(event.ctrlKey || event.metaKey)}>
      <Icon /><span className="truncate">{item.name}</span><small>{count}</small>
    </button>
  }

  function branch(item: HierarchyItem): React.ReactNode {
    const group = children.get(item.id)
    if (!group && item.rendered) return element(item)
    const Icon = icons[item.type] ?? Box
    const title = item.name + ' · ' + item.type + ' #' + item.id
    if (!group) return <div key={item.id} className="tree-empty" title={title}><Icon /><span className="truncate">{item.name}</span></div>
    const ids = members.get(item.id)
    const node = <details key={item.id} open={['IfcProject', 'IfcSite', 'IfcBuilding'].includes(item.type)}>
      {ids?.length
        ? <summary className="tree-disclosure" aria-label={'Expand or collapse ' + item.name} title={title}><ChevronRight /></summary>
        : <summary title={title}><ChevronRight /><Icon /><span className="truncate">{item.name}</span><small>{group.length}</small></summary>}
      <div className="tree-branch">
        {item.rendered && element(item)}
        {group.map(branch)}
      </div>
    </details>
    return ids?.length ? <div key={item.id} className="tree-group">{node}{selectAll(item, ids)}</div> : node
  }

  const matches = query ? items.filter(item => (item.rendered || members.get(item.id)?.length) &&
    (item.type + ' ' + item.name + ' #' + item.id).toLowerCase().includes(query)) : []
  return <aside className="hierarchy" aria-label="Model hierarchy" id="model-hierarchy" hidden={!open}>
    <div className="inspector-head">
      <FolderTree /><strong>Model hierarchy</strong>
      <button className="btn icon" aria-label="Collapse hierarchy" onClick={onClose}><PanelLeftClose /></button>
    </div>
    <label className="property-filter">
      <Search /><input type="search" placeholder="Find element or ID" aria-label="Search hierarchy"
        value={filter} onChange={event => setFilter(event.target.value)} />
    </label>
    <div className="tree-list" ref={list}>
      {query ? matches.length ? matches.map(item => {
        const ids = members.get(item.id)
        return ids?.length ? <div key={item.id}>{selectAll(item, ids)}</div> : element(item)
      }) : <p>No matching elements</p> : children.get(null)?.map(branch)}
    </div>
  </aside>
}
