import {
  IFCCOVERING, IFCMATERIAL, IFCRELAGGREGATES, IFCRELASSOCIATESMATERIAL, IFCRELCONNECTSELEMENTS,
  IFCRELCONNECTSPATHELEMENTS, IFCRELCONNECTSWITHREALIZINGELEMENTS, IFCRELCOVERSBLDGELEMENTS,
  IFCRELDEFINESBYPROPERTIES, IFCRELDEFINESBYTYPE, IFCRELFILLSELEMENT, IFCRELVOIDSELEMENT, type IfcAPI,
} from 'web-ifc'

type Handle = { value: number }
type Evidence = {
  connections?: [number, number][]
  covering?: [number, number]
  material?: { assignment: number; inherited: boolean; role: 'finish' | 'mixed' | 'unknown' }
  conflict?: boolean
}
export type Facts = { host?: number; loadBearing?: boolean; evidence?: Evidence }

const DENSE = 1000
const GRID = 0.005

// The viewer needs a vertex per face for shading. Finding contact needs each point only once.
// Very dense shapes, such as threaded rods, are first snapped to 5 mm, a tenth of the distance that
// counts as touching. Snapping keeps closed surfaces closed.
function slim(vertices: Float32Array, indices: Uint32Array | Uint16Array, stride: number, snap = 0) {
  const count = vertices.length / stride
  const points = new Float64Array(count * 3)
  const renumbered = new Uint32Array(count)
  const size = 2 ** Math.ceil(Math.log2(count * 2 + 1))
  const slots = new Int32Array(size).fill(-1)
  const number = new Float64Array(1)
  const bits = new Uint32Array(number.buffer)
  let kept = 0
  for (let i = 0; i < count; i++) {
    let hash = 0
    for (let axis = 0; axis < 3; axis++) {
      const value = vertices[i * stride + axis]
      // Adding zero turns -0 into 0, so that both hash alike.
      number[0] = points[kept * 3 + axis] = (snap ? Math.round(value / snap) * snap : value) + 0
      hash = Math.imul(hash ^ bits[0], 0x9e3779b1) ^ Math.imul(bits[1] ^ hash >>> 15, 0x85ebca6b)
    }
    let slot = (hash ^ hash >>> 16) & size - 1
    while (slots[slot] >= 0) {
      const same = slots[slot] * 3
      if (points[same] === points[kept * 3] && points[same + 1] === points[kept * 3 + 1] &&
        points[same + 2] === points[kept * 3 + 2]) break
      slot = slot + 1 & size - 1
    }
    if (slots[slot] < 0) slots[slot] = kept++
    renumbered[i] = slots[slot]
  }
  const corners: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = renumbered[indices[i]], b = renumbered[indices[i + 1]], c = renumbered[indices[i + 2]]
    if (a !== b && b !== c && c !== a) corners.push(a, b, c)
  }
  return {
    points: Float32Array.from(points.subarray(0, kept * 3)),
    corners: kept < 65536 ? new Uint16Array(corners) : new Uint32Array(corners),
  }
}

/** Collects shapes as the viewer reads them, for the backend to find what holds each element up. */
export function createPacker() {
  const chunks: { at: number; data: Float32Array | Uint16Array | Uint32Array }[] = []
  type Shape = ReturnType<typeof slim> & { dense: boolean; scale: number }
  const source = new Map<number, Shape>()
  const elementAt = new Map<number, number>()
  const placements: [number, number, ...number[]][] = []
  let size = 0

  function push(data: Float32Array | Uint16Array | Uint32Array) {
    const at = size
    chunks.push({ at, data })
    size += Math.ceil(data.byteLength / 4) * 4
    return at
  }

  function add(id: number, vertices: Float32Array, indices: Uint32Array) {
    // Viewer buffers are transferred immediately. Keep compact, unsnapped positions
    // until all placements have supplied their world scales.
    source.set(id, { ...slim(vertices, indices, 6), dense: indices.length / 3 > DENSE, scale: 0 })
  }

  function place(element: number, shape: number, matrix: number[]) {
    const at = elementAt.get(element) ?? elementAt.size
    elementAt.set(element, at)
    const geometry = source.get(shape)
    if (!geometry) return
    for (const axis of [0, 4, 8]) {
      geometry.scale = Math.max(geometry.scale, Math.hypot(matrix[axis], matrix[axis + 1], matrix[axis + 2]))
    }
    const rows = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]
    placements.push([at, shape, ...rows.map(k => Math.round(matrix[k] * 1e7) / 1e7)])
  }

  /** `describe` says what the backend may know about the elements. Names are not needed, so not sent. */
  function finish(describe: (elements: { id: number }[]) => { id: number }[]) {
    const elements = describe([...elementAt.keys()].map(id => ({ id })))
    const shapes: [number, number, number, number][] = []
    const shapeAt = new Map<number, number>()
    for (const [id, geometry] of source) {
      source.delete(id)
      const { points, corners } = geometry.dense && geometry.scale
        ? slim(geometry.points, geometry.corners, 3, GRID / geometry.scale)
        : geometry
      if (!corners.length) continue
      shapeAt.set(id, shapes.length)
      shapes.push([push(points), points.length / 3, push(corners), corners.length])
    }
    const used = placements.filter(row => {
      const index = shapeAt.get(row[1])
      if (index === undefined) return false
      row[1] = index
      return true
    })
    const table = new TextEncoder().encode(JSON.stringify({ evidenceVersion: 1, elements, shapes, placements: used }))
    const start = 8 + table.length
    const packet = new Uint8Array(start + size)
    packet.set(new TextEncoder().encode('SQG1'))
    new DataView(packet.buffer).setUint32(4, table.length, true)
    packet.set(table, 8)
    for (const { at, data } of chunks) {
      packet.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), start + at)
    }
    return packet.buffer
  }

  return { add, place, finish }
}

/** The wall that a door or window sits in, and whether the model calls an element load-bearing. */
export function readFacts(api: IfcAPI, model: number) {
  const facts = new Map<number, Facts>()
  // One unreadable line must not cost the rest.
  function read(id?: number) {
    try {
      return id ? api.GetLine(model, id) : null
    } catch {
      return null
    }
  }
  function each(type: number, visit: (relation: any) => void) {
    const ids = api.GetLineIDsWithType(model, type)
    for (let i = 0; i < ids.size(); i++) {
      const relation = read(ids.get(i))
      if (relation) visit(relation)
    }
  }
  const note = (elements: Handle[] | null | undefined, fact: Facts) => {
    for (const { value } of elements ?? []) facts.set(value, { ...facts.get(value), ...fact })
  }

  const flags = new Map<number, boolean | null>()
  function loadBearing(id?: number) {
    if (!id) return null
    let flag = flags.get(id)
    if (flag === undefined) {
      const set = read(id)
      const properties: Handle[] = /^Pset_\w+Common$/.test(set?.Name?.value) ? set.HasProperties ?? [] : []
      const property = properties.map(({ value }) => read(value)).find(p => p?.Name?.value === 'LoadBearing')
      const value = property?.NominalValue?.value
      if (value === true || value === 'T' || value === '.T.') flag = true
      else if (value === false || value === 'F' || value === '.F.') flag = false
      else flag = null
      flags.set(id, flag)
    }
    return flag
  }
  const types = new Map<number, number>()
  each(IFCRELDEFINESBYTYPE, ({ RelatingType, RelatedObjects }) => {
    if (RelatingType?.value) for (const ref of RelatedObjects ?? []) types.set(ref.value, RelatingType.value)
    const sets: Handle[] = read(RelatingType?.value)?.HasPropertySets ?? []
    const flag = sets.map(({ value }) => loadBearing(value)).find(f => f !== null)
    if (flag !== undefined) note(RelatedObjects, { loadBearing: flag })
  })
  // What an element says about itself outranks its type, so this comes second.
  each(IFCRELDEFINESBYPROPERTIES, ({ RelatingPropertyDefinition, RelatedObjects }) => {
    const flag = loadBearing(RelatingPropertyDefinition?.value)
    if (flag !== null) note(RelatedObjects, { loadBearing: flag })
  })

  const wallOf = new Map<number, number>()
  each(IFCRELVOIDSELEMENT, ({ RelatedOpeningElement, RelatingBuildingElement }) => {
    if (RelatedOpeningElement && RelatingBuildingElement) wallOf.set(RelatedOpeningElement.value, RelatingBuildingElement.value)
  })
  each(IFCRELFILLSELEMENT, ({ RelatingOpeningElement, RelatedBuildingElement }) => {
    const host = wallOf.get(RelatingOpeningElement?.value)
    if (host && RelatedBuildingElement) note([RelatedBuildingElement], { host })
  })
  const evidence = (id: number): Evidence => {
    const fact = facts.get(id) ?? {}
    facts.set(id, fact)
    return fact.evidence ??= {}
  }
  // Connections have no intrinsic construction direction. Preserve both endpoints
  // and the source relationship without copying names or arbitrary properties.
  for (const type of [IFCRELCONNECTSELEMENTS, IFCRELCONNECTSPATHELEMENTS, IFCRELCONNECTSWITHREALIZINGELEMENTS]) {
    each(type, ({ expressID, RelatingElement, RelatedElement }) => {
      const a = RelatingElement?.value, b = RelatedElement?.value
      if (!a || !b || a === b) return
      for (const [from, to] of [[a, b], [b, a]]) {
        const info = evidence(from)
        const links = info.connections ??= []
        links.push([to, expressID])
      }
    })
  }
  const covers = new Set<number>()
  each(IFCCOVERING, row => covers.add(row.expressID))
  function covering(host: number, children: Handle[], source: number) {
    for (const { value } of children ?? []) {
      if (!host || host === value || !covers.has(value)) continue
      const info = evidence(value)
      if (info.covering && info.covering[0] !== host) {
        delete info.covering
        info.conflict = true
      } else if (!info.conflict) info.covering = [host, source]
    }
  }
  each(IFCRELCOVERSBLDGELEMENTS, r => covering(r.RelatingBuildingElement?.value, r.RelatedCoverings, r.expressID))
  each(IFCRELAGGREGATES, r => covering(r.RelatingObject?.value, r.RelatedObjects, r.expressID))

  const assignments = new Map<number, Map<number, number>>()
  each(IFCRELASSOCIATESMATERIAL, r => {
    for (const { value } of r.RelatedObjects ?? []) {
      const refs = assignments.get(value) ?? new Map<number, number>()
      refs.set(r.RelatingMaterial?.value ?? 0, r.expressID)
      assignments.set(value, refs)
    }
  })
  const roles = new Map<number, NonNullable<Evidence['material']>['role']>()
  for (const id of new Set([...assignments.keys(), ...types.keys()])) {
    const refs = assignments.get(id) ?? assignments.get(types.get(id) ?? 0)
    if (!refs) continue
    const info = evidence(id)
    if (refs.size !== 1) {
      info.conflict = true
      continue
    }
    const [[ref, assignment]] = refs
    if (!roles.has(ref)) roles.set(ref, materialRole(read, ref))
    info.material = { assignment, inherited: !assignments.has(id), role: roles.get(ref)! }
  }
  return facts
}

// A finish preference requires agreement across every constituent. Unknown or
// composite cores never acquire a structural rating from a material name.
function materialRole(read: (id: number) => any, root: number) {
  const pending = [root]
  let count = 0
  let finish = false, other = false
  while (pending.length) {
    const id = pending.pop()!
    // Count visits rather than unique IDs. Two layers can share a material.
    if (++count > 256) return 'unknown'
    const line = read(id)
    if (!line) return 'unknown'
    const group = line.MaterialLayers ?? line.MaterialProfiles ?? line.MaterialConstituents ?? line.Materials
    const next = line.ForLayerSet ?? line.ForProfileSet ?? line.Material
    if (group) {
      if (!Array.isArray(group) || !group.length || group.length + pending.length + count > 256) return 'unknown'
      for (const part of group) pending.push(part?.value)
    } else if (next?.value) pending.push(next.value)
    else {
      if (line.type !== IFCMATERIAL) return 'unknown'
      const category = String(line.Category?.value ?? '').trim().toLowerCase()
      const label = category || String(line.Name?.value ?? '').trim().toLowerCase()
      if (/^(finish(es)?|insulation|thermal insulation|plasterboard|gypsum board|paint|wallpaper|carpet|floor finish)$/.test(label)) finish = true
      else other = true
    }
  }
  return finish ? other ? 'mixed' : 'finish' : 'unknown'
}
