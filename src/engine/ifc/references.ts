import { Matrix4, Vector3 } from 'three'
import { GEOM_LINE_STRIP, IFCPROJECT, IFCSIUNIT, type IfcAPI } from 'web-ifc'
import type { CurveRange } from './messages'

type Owner = { element: number; placement: number }
type Handle = { value: number }

function metresPerUnit(api: IfcAPI, model: number) {
  const projects = api.GetLineIDsWithType(model, IFCPROJECT)
  if (!projects.size()) return
  const units = api.GetLine(model, projects.get(0)).UnitsInContext
  if (!units) return
  const prefixes: Record<string, number> = { MILLI: .001, CENTI: .01, DECI: .1, KILO: 1000 }
  for (const ref of api.GetLine(model, units.value).Units as Handle[]) {
    const unit = api.GetLine(model, ref.value)
    if (unit.UnitType?.value !== 'LENGTHUNIT') continue
    if (unit.type === IFCSIUNIT && unit.Name.value === 'METRE') {
      return unit.Prefix ? prefixes[unit.Prefix.value] : 1
    }
  }
}

// Web-IFC emits a product's Body in preference to its Axis and FootPrint.
// Request those representations independently, including shared mapping sources.
export function extractReferences(api: IfcAPI, model: number, products: Set<number>,
  recovered: (element: number, geometry: number) => void, reserve: (bytes: number) => void) {
  const owners = new Map<number, Owner[]>()
  let skipped = 0
  for (const element of products) {
    const product = api.GetLine(model, element)
    if (!product?.Representation) continue
    const shape = api.GetLine(model, product.Representation.value)
    for (const ref of (shape?.Representations ?? []) as Handle[]) {
      const rep = api.GetLine(model, ref.value)
      const name = rep?.RepresentationIdentifier?.value?.toLowerCase()
      if (name !== 'axis' && name !== 'footprint') continue
      if (!product.ObjectPlacement) { skipped++; continue }
      const items = owners.get(ref.value) ?? []
      items.push({ element, placement: product.ObjectPlacement.value })
      owners.set(ref.value, items)
    }
  }

  const strips: Float32Array[] = []
  let length = 0
  const ranges: CurveRange[] = []
  if (!owners.size) return { segments: new Float32Array(), ranges, skipped }
  const scale = metresPerUnit(api, model)
  if (!scale) return { segments: new Float32Array(), ranges, skipped: skipped + owners.size }

  // Flat reference meshes already carry model units, Y-up and the origin shift.
  // Conjugate the product placement into that frame so none is applied twice.
  const basis = new Matrix4().fromArray(api.GetCoordinationMatrix(model))
    .multiply(new Matrix4().makeRotationX(-Math.PI / 2))
    .scale(new Vector3(scale, scale, scale))
  const inverse = basis.clone().invert()
  const point = new Vector3()
  const pending = new Set(owners.keys())
  api.StreamMeshes(model, [...pending], mesh => {
    if (!mesh.geometries.size()) return
    pending.delete(mesh.expressID)
    for (const { element, placement } of owners.get(mesh.expressID)!) {
      const transform = basis.clone()
        .multiply(new Matrix4().fromArray(api.GetWorldTransformMatrix(model, placement)))
        .multiply(inverse)
      for (let i = 0; i < mesh.geometries.size(); i++) {
        const part = mesh.geometries.get(i)
        if (part.geomType !== GEOM_LINE_STRIP) { skipped++; continue }
        const matrix = transform.clone().multiply(new Matrix4().fromArray(part.flatTransformation))
        const geometry = api.GetGeometry(model, part.geometryExpressID)
        try {
          const vertices = api.GetVertexArray(geometry.GetVertexData(), geometry.GetVertexDataSize())
          const indices = api.GetIndexArray(geometry.GetIndexData(), geometry.GetIndexDataSize())
          if (indices.length < 2 || !matrix.elements.every(Number.isFinite) ||
            !indices.every(index => index * 6 + 2 < vertices.length) || !vertices.every(Number.isFinite)) {
            skipped++
            continue
          }
          // Expand each strip separately. A single LineSegments draw cannot connect unrelated paths.
          const size = (indices.length - 1) * 6
          reserve(size * Float32Array.BYTES_PER_ELEMENT)
          const strip = new Float32Array(size)
          let offset = 0
          for (let j = 0; j < indices.length; j++) {
            point.fromArray(vertices, indices[j] * 6).applyMatrix4(matrix)
            point.toArray(strip, offset)
            offset += 3
            if (j && j < indices.length - 1) {
              point.toArray(strip, offset)
              offset += 3
            }
          }
          strips.push(strip)
          ranges.push({ element, start: length / 3, count: size / 3 })
          length += size
          recovered(element, part.geometryExpressID)
        } finally {
          geometry.delete()
        }
      }
    }
  })
  const segments = new Float32Array(length)
  let offset = 0
  for (const strip of strips) {
    segments.set(strip, offset)
    offset += strip.length
  }
  return { segments, ranges, skipped: skipped + pending.size }
}
