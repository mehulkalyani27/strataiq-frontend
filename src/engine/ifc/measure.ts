import {
  GEOM_TRIANGLES, IFCDOOR, IFCPROJECT, IFCRELASSOCIATESMATERIAL, IFCRELDEFINESBYTYPE, IFCSPACE, IFCWINDOW, type IfcAPI,
} from 'web-ifc'

export type Layer = { material: string; thickness: number }
/** Quantities from the element's own shape, in metres. Stored quantities can be wrong, so they are not used. */
export type Measure = {
  id: number
  min: number[]
  max: number[]
  volume: number
  side: number
  top: number
  opening: number | null
  layers: Layer[]
}

type Handle = { value: number }

export function measure(api: IfcAPI, model: number): Measure[] {
  const read = (id: number) => api.GetLine(model, id)
  const idsOf = (type: number) => {
    const ids = api.GetLineIDsWithType(model, type)
    return Array.from({ length: ids.size() }, (_, i) => ids.get(i))
  }
  const spaces = new Set(idsOf(IFCSPACE))
  const measures = new Map<number, Measure>()
  const shapes = new Map<number, { vertices: Float32Array; indices: Uint32Array } | null>()

  function shape(id: number) {
    let found = shapes.get(id)
    if (found === undefined) {
      const geometry = api.GetGeometry(model, id)
      const vertices = api.GetVertexArray(geometry.GetVertexData(), geometry.GetVertexDataSize())
      const indices = api.GetIndexArray(geometry.GetIndexData(), geometry.GetIndexDataSize())
      geometry.delete()
      found = vertices.length && vertices.every(Number.isFinite) ? { vertices, indices } : null
      shapes.set(id, found)
    }
    return found
  }

  api.StreamAllMeshes(model, mesh => {
    if (spaces.has(mesh.expressID)) return
    for (let i = 0; i < mesh.geometries.size(); i++) {
      const placed = mesh.geometries.get(i)
      const matrix = placed.flatTransformation
      const found = placed.geomType === GEOM_TRIANGLES && matrix.every(Number.isFinite) && shape(placed.geometryExpressID)
      if (!found) continue
      const { vertices, indices } = found
      let entry = measures.get(mesh.expressID)
      if (!entry) {
        entry = {
          id: mesh.expressID, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity],
          volume: 0, side: 0, top: 0, opening: null, layers: [],
        }
        measures.set(mesh.expressID, entry)
      }
      const points = new Float64Array(vertices.length / 2)
      for (let v = 0; v < vertices.length; v += 6) {
        for (let axis = 0; axis < 3; axis++) {
          const value = matrix[axis] * vertices[v] + matrix[4 + axis] * vertices[v + 1] + matrix[8 + axis] * vertices[v + 2] + matrix[12 + axis]
          points[v / 2 + axis] = value
          entry.min[axis] = Math.min(entry.min[axis], value)
          entry.max[axis] = Math.max(entry.max[axis], value)
        }
      }
      // Measured from the shape's first corner, because far-off origins lose precision.
      const [ox, oy, oz] = points
      let volume = 0
      for (let t = 0; t < indices.length; t += 3) {
        const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3]
        const [ax, ay, az] = [points[a] - ox, points[a + 1] - oy, points[a + 2] - oz]
        const [bx, by, bz] = [points[b] - ox, points[b + 1] - oy, points[b + 2] - oz]
        const [cx, cy, cz] = [points[c] - ox, points[c + 1] - oy, points[c + 2] - oz]
        volume += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)
        const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay)
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az)
        const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        const length = Math.hypot(nx, ny, nz)
        if (!length) continue
        if (Math.abs(ny) < length / 2) entry.side += length / 2
        else if (ny > 0) entry.top += length / 2
      }
      entry.volume += Math.abs(volume) / 6
    }
  })

  const metres = lengthUnit(read, idsOf(IFCPROJECT)[0])
  for (const type of [IFCDOOR, IFCWINDOW]) {
    for (const id of idsOf(type)) {
      const { OverallWidth, OverallHeight } = read(id)
      const entry = measures.get(id)
      if (entry && OverallWidth?.value && OverallHeight?.value) {
        entry.opening = OverallWidth.value * OverallHeight.value * metres ** 2
      }
    }
  }

  // A material on the element itself overrides the one on its type.
  const typeOf = new Map<number, number>()
  for (const id of idsOf(IFCRELDEFINESBYTYPE)) {
    const relation = read(id)
    for (const { value } of relation.RelatedObjects as Handle[]) typeOf.set(value, relation.RelatingType.value)
  }
  const layers = new Map<number, Layer[]>()
  for (const id of idsOf(IFCRELASSOCIATESMATERIAL)) {
    const relation = read(id)
    const found = relation.RelatingMaterial ? materialLayers(read, relation.RelatingMaterial.value, metres) : []
    for (const { value } of relation.RelatedObjects as Handle[]) layers.set(value, found)
  }
  for (const entry of measures.values()) {
    entry.layers = layers.get(entry.id) ?? layers.get(typeOf.get(entry.id) ?? 0) ?? []
  }
  return [...measures.values()]
}

function materialLayers(read: (id: number) => any, id: number, metres: number, depth = 0): Layer[] {
  const line = read(id)
  if (!line || depth > 8) return []
  const follow = (handle: Handle | null) => handle?.value ? materialLayers(read, handle.value, metres, depth + 1) : []
  if (line.ForLayerSet) return follow(line.ForLayerSet)
  if (line.ForProfileSet) return follow(line.ForProfileSet)
  const layers: Handle[] | undefined = line.MaterialLayers
  if (layers) {
    return layers.map(({ value }) => {
      const layer = read(value)
      return { material: follow(layer.Material)[0]?.material ?? '', thickness: (layer.LayerThickness?.value ?? 0) * metres }
    })
  }
  const parts: Handle[] | undefined = line.Materials ?? line.MaterialProfiles ?? line.MaterialConstituents
  if (parts) return parts.flatMap(follow)
  if ('Material' in line) return follow(line.Material)
  return line.Name?.value ? [{ material: line.Name.value, thickness: 0 }] : []
}

const prefixes: Record<string, number> = { MILLI: 1e-3, CENTI: 1e-2, DECI: 1e-1, KILO: 1e3 }

/** Metres in one of the file's length units. */
export function lengthUnit(read: (id: number) => any, project: number): number {
  const units: Handle[] = read(read(project)?.UnitsInContext?.value)?.Units ?? []
  const unit = units.map(({ value }) => read(value)).find(line => line?.UnitType?.value === 'LENGTHUNIT')
  function scale(line: any): number {
    if (!line?.ConversionFactor) return prefixes[line?.Prefix?.value] ?? 1
    const factor = read(line.ConversionFactor.value)
    return factor.ValueComponent.value * scale(read(factor.UnitComponent.value))
  }
  return scale(unit)
}
