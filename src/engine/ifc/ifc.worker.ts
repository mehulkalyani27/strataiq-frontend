import { alignFaceLoops, roundBeamFillets } from './prepare-geometry'
import { IfcAPI, IFCSPACE, IFCRELVOIDSELEMENT, IFCEXTRUDEDAREASOLID, GEOM_TRIANGLES } from 'web-ifc'
import { extractReferences } from './references'
import { readHierarchy } from './hierarchy'
import { createPacker, readFacts } from './packet'
import { describe } from './sequence'
import { createPropertyReader } from './properties'
import type { Batch, InspectRequest, InspectResult, OpenRequest, WorkerEvent } from './messages'

function send(message: WorkerEvent, transfer: Transferable[] = []) {
  self.postMessage(message, { transfer })
}

const capacityError = 'This model exceeds local preview limits. Try a smaller export.'

function extract(api: IfcAPI, model: number) {
  const packer = createPacker()
  const seen = new Set<number>()
  const products = new Set<number>()
  const empty = new Map<string, { element: number; id: number }>()
  const rendered = new Set<number>()
  const spaces = api.GetLineIDsWithType(model, IFCSPACE)
  const excluded = new Set<number>()
  for (let i = 0; i < spaces.size(); i++) excluded.add(spaces.get(i))

  let batch: Batch = { shapes: [], placements: [] }
  let bytes = 0, count = 0, skipped = 0
  function reserve(size: number) {
    bytes += size
    count++
    if (bytes > 256 * 1024 ** 2 || count > 100000) throw Error(capacityError)
  }
  function flush() {
    if (!batch.placements.length) return
    send({ type: 'geometry', batch }, batch.shapes.flatMap(s => [s.vertices.buffer, s.indices.buffer]))
    batch = { shapes: [], placements: [] }
  }

  api.StreamAllMeshes(model, mesh => {
    if (excluded.has(mesh.expressID)) return
    products.add(mesh.expressID)
    for (let i = 0; i < mesh.geometries.size(); i++) {
      const p = mesh.geometries.get(i)
      const id = p.geometryExpressID
      if (!p.flatTransformation.every(Number.isFinite)) {
        skipped++
        continue
      }
      if (p.geomType !== GEOM_TRIANGLES) {
        empty.set(mesh.expressID + '/' + id, { element: mesh.expressID, id })
        continue
      }
      let size = 0
      if (!seen.has(id)) {
        const g = api.GetGeometry(model, id)
        try {
          // These accessors return independent copies, safe to transfer out of WASM.
          const vertices = api.GetVertexArray(g.GetVertexData(), g.GetVertexDataSize())
          const indices = api.GetIndexArray(g.GetIndexData(), g.GetIndexDataSize())
          if (!vertices.length && !indices.length) {
            empty.set(mesh.expressID + '/' + id, { element: mesh.expressID, id })
            continue
          }
          if (!vertices.length || vertices.length % 6 || !indices.length || indices.length % 3 ||
            !vertices.every(Number.isFinite) || !indices.every(index => index < vertices.length / 6)) {
            skipped++
            continue
          }
          size = vertices.byteLength + indices.byteLength
          batch.shapes.push({ id, vertices, indices })
          packer.add(id, vertices, indices)
          seen.add(id)
        } finally {
          g.delete()
        }
      }
      reserve(size)
      rendered.add(mesh.expressID)
      packer.place(mesh.expressID, id, p.flatTransformation)
      const { x, y, z, w } = p.color
      batch.placements.push({
        geometry: id, element: mesh.expressID, matrix: p.flatTransformation,
        rgba: p.hasColor ? [x, y, z, w] : [0.72, 0.8, 0.86, 1],
      })
      if (batch.placements.length >= 128) flush()
    }
  })
  flush()
  send({ type: 'stage', label: 'Reading reference lines…' })
  const references = extractReferences(api, model, products,
    (element, id) => empty.delete(element + '/' + id), reserve)

  // A subtraction can consume an entire extrusion in an otherwise valid multi-part
  // product. Keep the empty result visible in diagnostics and never fill that hole.
  let emptyAfterCuts = 0
  if (empty.size) {
    const hosts = new Set<number>()
    const voids = api.GetLineIDsWithType(model, IFCRELVOIDSELEMENT)
    for (let i = 0; i < voids.size(); i++) {
      const host = api.GetLine(model, voids.get(i))?.RelatingBuildingElement
      if (host) hosts.add(host.value)
    }
    for (const { element, id } of empty.values()) {
      if (hosts.has(element) && rendered.has(element) && api.GetLineType(model, id) === IFCEXTRUDEDAREASOLID) {
        emptyAfterCuts++
      } else skipped++
    }
  }
  const hierarchy = readHierarchy(api, model, rendered)
  let packet: ArrayBuffer | undefined
  send({ type: 'stage', label: 'Preparing build order…' })
  try {
    const facts = readFacts(api, model)
    packet = packer.finish(elements => describe(hierarchy, elements.map(({ id }) => ({ id, ...facts.get(id) }))))
  } catch {
    // Keep the model viewable even when its build order cannot be prepared.
    packet = undefined
  }
  return {
    hierarchy, packet,
    segments: references.segments, ranges: references.ranges,
    report: { curves: references.ranges.length, emptyAfterCuts, skipped: skipped + references.skipped },
  }
}

async function openProperties(file: File) {
  const api = new IfcAPI()
  await api.Init(path => new URL(path, self.location.href).href, true)
  const model = api.OpenModel(new Uint8Array(await file.arrayBuffer()))
  if (model < 0) throw Error('Cannot read properties')
  return createPropertyReader(api, model)
}

// The inspector runs in a separate, lazy worker using the original file.
// Terminating it at model close releases its model, index and entire WASM heap.
let properties: ReturnType<typeof openProperties> | undefined
self.onmessage = async ({ data }: MessageEvent<OpenRequest | InspectRequest>) => {
  if (!('open' in data)) {
    const { file, id } = data
    try {
      if (file) properties ??= openProperties(file)
      if (!properties) throw Error('No model open')
      const inspect = await properties
      self.postMessage({ id, info: inspect(id) } satisfies InspectResult)
    } catch {
      self.postMessage({ id, info: null } satisfies InspectResult)
    }
    return
  }
  const file = data.open
  let failure = 'The IFC reader could not start. Reload the page and try again.'
  try {
    const api = new IfcAPI()
    await api.Init(path => new URL(path, self.location.href).href, true)
    failure = 'Cannot read this file. Choose a local copy and try again.'
    send({ type: 'stage', label: 'Reading file…' })
    const bytes = new Uint8Array(await file.arrayBuffer())
    failure = 'Invalid or unsupported IFC schema. Try a new IFC4 export.'
    send({ type: 'stage', label: 'Parsing IFC…' })
    const model = api.OpenModel(bytes, { COORDINATE_TO_ORIGIN: true, EXPORT_POLYLINES: true, CIRCLE_SEGMENTS: 48 })
    if (model < 0) throw Error(failure)
    failure = 'Could not build the geometry. Try a smaller or repaired IFC export.'
    let result: ReturnType<typeof extract>, schema: string
    try {
      schema = api.GetModelSchema(model)
      send({ type: 'stage', label: 'Building geometry…' })
      alignFaceLoops(api, model)
      roundBeamFillets(api, model)
      result = extract(api, model)
    } finally {
      api.CloseModel(model)
    }
    send({ type: 'done', schema, ...result }, [result.segments.buffer, ...(result.packet ? [result.packet] : [])])
  } catch (error) {
    send({ type: 'failure', message: error instanceof Error && error.message === capacityError ? capacityError : failure })
  }
}
