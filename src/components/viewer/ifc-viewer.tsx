'use client'

import { useEffect, useRef, useState } from 'react'
import { Box, Eye, ListOrdered, Minus, PanelLeft, Plus, Scan, Waypoints, X } from 'lucide-react'
import { createSession, type Selection, type Status } from '../../engine/ifc/viewer-session'
import type { Visibility, VisibilityAction } from '../../engine/ifc/scene'
import type { Sequence } from '../../engine/ifc/sequence'
import { ElementInspector } from './element-inspector'
import { ModelHierarchy } from './model-hierarchy'
import { FileDropzone } from './file-dropzone'
import { SequencePlayer } from './sequence-player'

export function IfcViewer() {
  const host = useRef<HTMLDivElement>(null)
  const session = useRef<ReturnType<typeof createSession> | null>(null)
  const [status, setStatus] = useState<Status>({ state: 'empty' })
  const [selection, setSelection] = useState<Selection>(null)
  const [visibility, setVisibility] = useState<Visibility | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [treeOpen, setTreeOpen] = useState(false)
  const [treeSearch, setTreeSearch] = useState('')
  const [dragging, setDragging] = useState(false)
  const [references, setReferences] = useState(false)
  const orderRequest = useRef(0)
  const [order, setOrder] = useState<Sequence | 'loading' | 'error' | null>(null)
  const ready = status.state === 'ready'
  const curves = ready ? visibility?.curves ?? status.report.curves : 0
  const allVisibleSelected = ready && selection?.ids.length === status.elements - (visibility?.hidden ?? 0)
  const canOpen = status.state === 'empty' || status.state === 'error'

  function changeVisibility(action: VisibilityAction) {
    setVisibility(session.current?.setVisibility(action) ?? null)
  }

  async function toggleOrder() {
    const request = ++orderRequest.current
    if (order) return setOrder(null)
    if (status.state !== 'ready') return
    setOrder('loading')
    const next = await session.current?.sequence().catch(() => null)
    // The panel may have been closed, or the model replaced, while waiting.
    if (request === orderRequest.current) setOrder(next?.steps.length ? next : 'error')
  }

  useEffect(() => {
    const viewer = createSession(host.current!, next => {
      if (next.state === 'ready') {
        setReferences(false)
        setTreeOpen(window.matchMedia('(min-width: 1100px)').matches)
        setTreeSearch('')
      }
      setVisibility(null)
      setSelection(null)
      orderRequest.current++
      setOrder(null)
      setStatus(next)
    }, next => {
      if (next?.info === undefined) {
        setCollapsed(false)
        if (next) {
          setTreeSearch('')
          if (window.matchMedia('(max-width: 1099px)').matches) setTreeOpen(false)
        }
      }
      setSelection(next)
    })
    session.current = viewer
    return () => {
      session.current = null
      viewer.dispose()
    }
  }, [])

  return (
    <main className={dragging ? 'dragging' : ''} data-view={status.state}
      onDragOver={event => {
        event.preventDefault()
        const allowed = canOpen && event.dataTransfer.types.includes('Files')
        event.dataTransfer.dropEffect = allowed ? 'copy' : 'none'
        setDragging(allowed)
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
      }}
      onDrop={event => {
        event.preventDefault()
        setDragging(false)
        if (canOpen) void session.current?.open(Array.from(event.dataTransfer.files))
      }}>
      <header>
        <div className="brand"><span aria-hidden="true" />StrataIQ</div>
        <span className="slash" aria-hidden="true" />
        {ready ? <div className="filename">
          <button className="btn icon tree-toggle" aria-label="Model hierarchy" title="Model hierarchy"
            aria-controls="model-hierarchy" aria-expanded={treeOpen} onClick={() => setTreeOpen(!treeOpen)}><PanelLeft /></button>
          <span className="truncate" title={status.name}>{status.name}</span>
          <button className="btn icon" aria-label="Close model" title="Close model" onClick={() => session.current?.clear()}><X /></button>
        </div> : <span className="title">IFC Viewer</span>}
      </header>
      <div className="workspace">
        <div className="viewport" ref={host} />
        {canOpen && <FileDropzone dragging={dragging}
          error={status.state === 'error' ? status.message : undefined}
          onOpen={files => void session.current?.open(files)} />}
        {status.state === 'loading' &&
          <section className="loading panel">
            <div role="status">
              <Box className="model-icon" />
              <h2>{status.label}</h2>
              <p className="truncate">{status.name}</p>
            </div>
            <div className="progress" aria-hidden="true" />
            <button className="btn secondary" onClick={() => session.current?.clear()}>Cancel</button>
          </section>}
        {ready && <ModelHierarchy items={status.hierarchy} open={treeOpen} selection={selection}
          filter={treeSearch} setFilter={setTreeSearch} hidden={visibility?.hiddenIds}
          onClose={() => setTreeOpen(false)}
          onSelect={(id, toggle) => session.current?.selectElement(id, toggle)}
          onSelectGroup={(ids, name, toggle) => session.current?.selectGroup(ids, name, toggle)} />}
        {ready && selection && <ElementInspector key={selection.id} selection={selection}
          collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)}
          isolated={allVisibleSelected && !!visibility?.isolated} allVisibleSelected={allVisibleSelected}
          onInspect={id => session.current?.inspect(id)}
          onHide={() => changeVisibility('hide')}
          onIsolate={() => changeVisibility('isolate')}
          onZoom={() => session.current?.zoomToSelection()}
          onClear={() => session.current?.clearSelection()} />}
        {ready && visibility &&
          <div className="visibility panel">
            <span role="status">{visibility.isolated ? 'Isolated' : visibility.hidden.toLocaleString() + ' hidden'}</span>
            <button className="btn" title="Restore all hidden elements" onClick={() => changeVisibility('restore')}>
              <Eye />Restore all
            </button>
          </div>}
        {ready && order && (typeof order === 'string'
          ? <div className="player panel" role="status">{order === 'loading' ? 'Working out the build order…'
            : 'No validated build order available. Close and retry or check the model and service.'}</div>
          : <SequencePlayer sequence={order} items={status.hierarchy} onClose={() => setOrder(null)}
            onShow={(shown, current) => session.current?.showStep(shown, current)} />)}
        {ready &&
          <div className="toolbar panel" role="group" aria-label="Camera">
            <button className="btn build-order" aria-label="Build order" title="Play the suggested build order" aria-pressed={order !== null}
              onClick={() => void toggleOrder()}><ListOrdered /><span>Build order</span></button>
            <span className="separator" />
            {status.report.curves > 0 && <>
              <button className="btn icon" aria-label="Reference lines" aria-pressed={references}
                title={curves + ' reference curves · Toggle axes and footprints'}
                onClick={() => {
                  session.current?.showReferences(!references)
                  setReferences(!references)
                }}><Waypoints /></button>
              <span className="separator" />
            </>}
            <button className="btn icon" aria-label="Zoom out" title="Zoom out" onClick={() => session.current?.zoom(1.25)}><Minus /></button>
            <button className="btn icon" aria-label="Zoom in" title="Zoom in" onClick={() => session.current?.zoom(0.8)}><Plus /></button>
            <span className="separator" />
            <button className="btn" title="Fit visible elements to view" onClick={() => session.current?.fit()}><Scan /> Fit</button>
          </div>}
      </div>
      <footer>
        {ready ? <span role="status"><i />{status.schema} · {visibility && (status.elements - visibility.hidden).toLocaleString() + ' of '}{status.elements.toLocaleString()} elements
          {references && ' · ' + curves + (curves === 1 ? ' curve' : ' curves')}
          {status.report.emptyAfterCuts > 0 && ' · ' + status.report.emptyAfterCuts + ' empty after cuts'}
          {status.report.skipped > 0 && ' · ' + status.report.skipped + ' shapes skipped'}</span>
          : null}
      </footer>
    </main>
  )
}
