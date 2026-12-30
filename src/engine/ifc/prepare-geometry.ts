import { Vector3 } from 'three'
import {
  IFCARBITRARYCLOSEDPROFILEDEF, IFCCARTESIANPOINT, IFCEXTRUDEDAREASOLID,
  IFCISHAPEPROFILEDEF, IFCPOLYLINE, IFCPOLYLOOP, IFCLENGTHMEASURE, IFCPOSITIVELENGTHMEASURE, REF, type IfcAPI,
} from 'web-ifc'

type Ref = { type: number; value: number }

// Web-IFC 0.0.81 can fail to establish the face plane when the first vertex
// lies on the line between its neighbours. Rotate the ring, preserving winding,
// point IDs and every boundary edge in the worker's disposable model.
export function alignFaceLoops(api: IfcAPI, model: number) {
  const ids = api.GetLineIDsWithType(model, IFCPOLYLOOP)
  const a = new Vector3(), b = new Vector3()
  const point = (ref: Ref) => {
    const coords = api.GetRawLineData(model, ref.value).arguments[0]
    return new Vector3(+coords[0].value, +coords[1].value, +(coords[2]?.value ?? 0))
  }
  for (let i = 0; i < ids.size(); i++) {
    const loop = api.GetRawLineData(model, ids.get(i))
    const ring = loop.arguments[0] as Ref[]
    if (!Array.isArray(ring) || ring.length < 4) continue
    const corner = (index: number) => {
      const origin = point(ring[index])
      const prev = point(ring[(index + ring.length - 1) % ring.length])
      const next = point(ring[(index + 1) % ring.length])
      return a.subVectors(prev, origin).normalize().cross(b.subVectors(next, origin).normalize()).lengthSq()
    }
    if (corner(0) >= 1e-10) continue
    const start = ring.findIndex((_, j) => j > 0 && corner(j) > 1e-4)
    if (start < 0) continue
    loop.arguments[0] = ring.slice(start).concat(ring.slice(0, start))
    api.WriteRawLineData(model, loop)
  }
}

// In IFC2X3 Web-IFC approximates the four inner fillets of an I-section with
// straight bevels. Build the actual tangent arcs before the standard extrusion
// and opening passes. Other profiles and the original source stay unchanged.
export function roundBeamFillets(api: IfcAPI, model: number) {
  if (api.GetModelSchema(model) !== 'IFC2X3') return
  const ids = api.GetLineIDsWithType(model, IFCISHAPEPROFILEDEF)
  if (!ids.size()) return
  function append(type: number, args: unknown[]) {
    const item = api.CreateIfcEntity(model, type, ...args)
    api.WriteLine(model, item)
    return { type: REF, value: item.expressID }
  }
  const replacements = new Map<number, Ref>()
  for (let i = 0; i < ids.size(); i++) {
    const profile = api.GetLine(model, ids.get(i))
    const r = profile.FilletRadius?.value
    const x = profile.OverallWidth.value / 2, y = profile.OverallDepth.value / 2
    const w = profile.WebThickness.value / 2, h = y - profile.FlangeThickness.value
    if (!(r > 0 && r < h && w + r < x)) continue
    if (!profile.Position) continue
    const placement = api.GetLine(model, profile.Position.value, true)
    const [cx, cy] = placement.Location.Coordinates
    const [dx, dy] = placement.RefDirection?.DirectionRatios ?? [1, 0]
    const length = Math.hypot(dx, dy)
    if (!length) continue
    const outline: Ref[] = []
    function add(u: number, v: number) {
      const point = [cx.value + (u * dx - v * dy) / length, cy.value + (v * dx + u * dy) / length]
      outline.push(append(IFCCARTESIANPOINT, [point.map(value => api.CreateIfcType(model, IFCLENGTHMEASURE, value))]))
    }
    // Walk the right side upwards, then its 180-degree counterpart.
    for (const side of [1, -1]) {
      add(side * x, -side * y)
      add(side * x, -side * h)
      for (const end of [-1, 1]) {
        for (let j = 0; j <= 12; j++) {
          const angle = (end < 0 ? j : 12 - j) * Math.PI / 24
          add(side * (w + r - r * Math.sin(angle)), side * end * (h - r + r * Math.cos(angle)))
        }
      }
      add(side * x, side * h)
      add(side * x, side * y)
    }
    const curve = append(IFCPOLYLINE, [[...outline, outline[0]]])
    replacements.set(ids.get(i), append(IFCARBITRARYCLOSEDPROFILEDEF, [profile.ProfileType, profile.ProfileName, curve]))
  }
  if (!replacements.size) return
  const solids = api.GetLineIDsWithType(model, IFCEXTRUDEDAREASOLID)
  for (let i = 0; i < solids.size(); i++) {
    const solid = api.GetLine(model, solids.get(i))
    const replacement = replacements.get(solid.SweptArea.value)
    if (!replacement) continue
    solid.SweptArea = replacement
    solid.Depth = api.CreateIfcType(model, IFCPOSITIVELENGTHMEASURE, Number(solid.Depth.value))
    api.WriteLine(model, solid)
  }
}
