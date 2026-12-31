import { dependencies } from '../../../package.json'
import { validateFile } from './validate-file'
import { requestPlan } from './sequence'
import type { Batch, GeometryReport, HierarchyItem, InspectRequest, InspectResult, OpenRequest, WorkerEvent } from './messages'
import type { createScene, VisibilityAction } from './scene'

export type Status =
  | { state: 'empty' }
  | { state: 'loading'; name: string; label: string }
  | { state: 'ready'; hierarchy: HierarchyItem[]; name: string; schema: string; elements: number; report: GeometryReport }
  | { state: 'error'; message: string }

export type Selection = { ids: number[]; id: number; group?: string; info?: InspectResult['info'] } | null

function createWorker() {
  return new Worker('/wasm/' + dependencies['web-ifc'] + '/ifc.worker.js', { type: 'module' })
}

export function createSession(host: HTMLElement, notify: (status: Status) => void,
  onSelection: (selection: Selection) => void) {
  let job: AbortController | undefined
  let scene: ReturnType<typeof createScene> | undefined
  let worker: Worker | undefined
  let inspector: Worker | undefined
  let frame = 0
  let packet: ArrayBuffer | undefined

  function dispose() {
    job?.abort()
    job = undefined
    cancelAnimationFrame(frame)
    frame = 0
    worker?.terminate()
    worker = undefined
    inspector?.terminate()
    inspector = undefined
    scene?.dispose()
    scene = undefined
    packet = undefined
  }

  async function open(files: File[]) {
    if (job) return
    job = new AbortController()
    // Each job has its own worker. Its signal also guards non-cancellable file reads and imports.
    const { signal } = job
    const name = files[0]?.name ?? ''
    const loading = (label: string) => notify({ state: 'loading', name, label })
    const fail = (message: string) => {
      if (signal.aborted) return
      dispose()
      notify({ state: 'error', message })
    }

    try {
      loading('Checking file…')
      const file = await validateFile(files)
      if (signal.aborted) return
      loading('Preparing viewer…')
      const { createScene } = await import('./scene')
      if (signal.aborted) return
      let selected: Selection = null
      function inspect(ids: number[], id = ids.at(-1), group?: string) {
        selected = id === undefined ? null : { ids, id, group }
        onSelection(selected)
        if (id === undefined) return
        const unavailable = () => {
          if (signal.aborted) return
          inspector?.terminate()
          inspector = undefined
          if (selected !== null) onSelection({ ...selected, info: null })
        }
        try {
          const request: InspectRequest = { id }
          if (!inspector) {
            request.file = file
            inspector = createWorker()
            inspector.onerror = inspector.onmessageerror = unavailable
            inspector.onmessage = ({ data }: MessageEvent<InspectResult>) => {
              if (signal.aborted || !selected || data.id !== selected.id) return
              if (!data.info) return unavailable()
              onSelection({ ...selected, info: data.info })
            }
          }
          inspector.postMessage(request)
        } catch {
          unavailable()
        }
      }

      scene = createScene(host, () => fail('Graphics context lost. Close other tabs and reopen the file.'), inspect)
      worker = createWorker()
      const pending: Batch[] = []
      let placements = 0
      let lastFeedback = performance.now()
      let done: Extract<WorkerEvent, { type: 'done' }> | undefined

      function drain() {
        if (signal.aborted || !scene) return
        frame = 0
        try {
          const deadline = performance.now() + 8
          while (pending.length && performance.now() < deadline) scene.add(pending.shift()!)
          if (pending.length) frame = requestAnimationFrame(drain)
          else if (done) {
            scene.addReferences(done.segments, done.ranges)
            const elements = scene.fit()
            notify({ state: 'ready', hierarchy: done.hierarchy, name, elements, schema: done.schema, report: done.report })
          }
        } catch (error) {
          fail(error instanceof Error ? error.message : 'Could not draw the model.')
        }
      }

      worker.onerror = worker.onmessageerror = () => fail('The IFC reader stopped. Reload or try a smaller model.')
      worker.onmessage = ({ data }: MessageEvent<WorkerEvent>) => {
        if (signal.aborted) return
        switch (data.type) {
          case 'failure': return fail(data.message)
          case 'stage': return loading(data.label)
          case 'geometry':
            pending.push(data.batch)
            placements += data.batch.placements.length
            if (performance.now() - lastFeedback > 250) {
              loading('Building geometry · ' + placements.toLocaleString() + ' parts')
              lastFeedback = performance.now()
            }
            break
          case 'done':
            worker?.terminate()
            worker = undefined
            done = data
            packet = data.packet
            loading('Preparing first view…')
        }
        if (!frame) frame = requestAnimationFrame(drain)
      }
      worker.postMessage({ open: file } satisfies OpenRequest)
    } catch (error) {
      fail(error instanceof Error ? error.message : 'Could not open the model.')
    }
  }
  return {
    open, dispose,
    selectElement: (id: number, toggle: boolean) => scene?.selectElement(id, toggle),
    selectGroup: (ids: number[], name: string, toggle: boolean) => scene?.selectGroup(ids, name, toggle),
    clearSelection: () => scene?.clearSelection(),
    fit: () => scene?.fit(),
    inspect: (id: number) => scene?.inspect(id),
    zoomToSelection: () => scene?.zoomToSelection(),
    setVisibility: (action: VisibilityAction) => scene?.setVisibility(action) ?? null,
    showReferences: (visible: boolean) => scene?.showReferences(visible),
    async sequence() {
      if (!packet) throw Error('The shapes could not be prepared')
      return requestPlan(packet, job?.signal)
    },
    showStep: (shown: Set<number> | null, current?: number[]) => scene?.showStep(shown, current),
    zoom: (factor: number) => scene?.zoom(factor),
    clear() {
      dispose()
      notify({ state: 'empty' })
    },
  }
}
