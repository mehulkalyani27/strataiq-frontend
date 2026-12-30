import {
  IFCPROJECT, IFCSITE, IFCBUILDING, IFCBUILDINGSTOREY, IFCSPACE,
  IFCRELAGGREGATES, IFCRELNESTS, IFCRELCONTAINEDINSPATIALSTRUCTURE, type IfcAPI,
} from 'web-ifc'
import type { HierarchyItem } from './messages'

// Follow both spatial containment and decomposition. Rooms and assemblies can
// be essential ancestors even when they have no meshes of their own.
export function readHierarchy(api: IfcAPI, model: number, rendered: Set<number>) {
  const parents = new Map<number, number>()
  function each(type: number, visit: (id: number) => void) {
    const ids = api.GetLineIDsWithType(model, type)
    for (let i = 0; i < ids.size(); i++) visit(ids.get(i))
  }
  for (const type of [IFCRELCONTAINEDINSPATIALSTRUCTURE, IFCRELAGGREGATES, IFCRELNESTS]) {
    each(type, id => {
      const rel = api.GetLine(model, id)
      const parent = rel?.RelatingStructure ?? rel?.RelatingObject
      if (!parent?.value) return
      for (const child of rel.RelatedElements ?? rel.RelatedObjects ?? []) {
        if (child?.value) parents.set(child.value, parent.value)
      }
    })
  }

  const nodes = new Map<number, HierarchyItem>()
  function include(id: number) {
    // Stop at an existing ancestor and break malformed parent cycles.
    const path = new Set<number>()
    while (id && !nodes.has(id)) {
      path.add(id)
      const line = api.GetLine(model, id)
      const type = line ? api.GetNameFromTypeCode(line.type) : 'IfcElement'
      const label = line?.Name?.value
      const name = (type === 'IfcProject' && line.LongName?.value) || label || line?.LongName?.value || type.slice(3)
      const parent = parents.get(id)
      nodes.set(id, { id, type, name, parent: parent && !path.has(parent) ? parent : null, rendered: rendered.has(id) })
      if (!parent) break
      id = parent
    }
  }
  for (const type of [IFCPROJECT, IFCSITE, IFCBUILDING, IFCBUILDINGSTOREY, IFCSPACE]) each(type, include)
  rendered.forEach(include)
  return [...nodes.values()]
}
