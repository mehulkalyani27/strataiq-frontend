import {
  IFCPROJECT, IFCRELASSOCIATESCLASSIFICATION, IFCRELASSOCIATESMATERIAL, IFCRELAGGREGATES,
  IFCRELCONTAINEDINSPATIALSTRUCTURE, IFCRELDEFINESBYPROPERTIES, IFCRELDEFINESBYTYPE,
  REF, type IfcAPI,
} from 'web-ifc'
import type { ElementInfo, PropertyGroup, PropertyRow } from './messages'

type Handle = { value: number }
type Field = { type: number; name?: string; value: number | string | boolean }
type Link = { kind: string; target: number }

const prefixes: Record<string, string> = { MILLI: 'm', CENTI: 'c', DECI: 'd', KILO: 'k', MICRO: 'µ' }
const symbols: Record<string, string> = {
  METRE: 'm', SQUARE_METRE: 'm²', CUBIC_METRE: 'm³', DEGREE: '°', RADIAN: 'rad',
  WATT: 'W', SECOND: 's', GRAM: 'g', KELVIN: 'K',
}

// Index inverse relationships once. Never recursively flatten a product into its geometry.
export function createPropertyReader(api: IfcAPI, model: number) {
  const read = (id: number) => api.GetLine(model, id)
  const classOf = (line: { type: number }) => api.GetNameFromTypeCode(line.type)
  const links = new Map<number, Link[]>()
  function index(type: number, kind: string, source = 'RelatedObjects') {
    const ids = api.GetLineIDsWithType(model, type)
    for (let i = 0; i < ids.size(); i++) {
      const relation = read(ids.get(i))
      const targets = relation?.[kind]
      if (!targets) continue
      for (const ref of relation[source] as Handle[]) {
        const entries = links.get(ref.value) ?? []
        for (const target of Array.isArray(targets) ? targets : [targets]) {
          if (target?.value) entries.push({ kind, target: target.value })
        }
        links.set(ref.value, entries)
      }
    }
  }
  index(IFCRELDEFINESBYPROPERTIES, 'RelatingPropertyDefinition')
  index(IFCRELDEFINESBYTYPE, 'RelatingType')
  index(IFCRELASSOCIATESMATERIAL, 'RelatingMaterial')
  index(IFCRELASSOCIATESCLASSIFICATION, 'RelatingClassification')
  index(IFCRELCONTAINEDINSPATIALSTRUCTURE, 'RelatingStructure', 'RelatedElements')
  index(IFCRELAGGREGATES, 'RelatingObject')

  const units = new Map<string, string>()
  function unitLabel(id: number) {
    const unit = read(id)
    const name = unit?.Name?.value
    const prefix = unit?.Prefix?.value
    if (!name) return unit?.UnitType?.value ?? ''
    return (prefix ? prefixes[prefix] ?? prefix : '') + (symbols[name] ?? name)
  }
  const projects = api.GetLineIDsWithType(model, IFCPROJECT)
  const assignment = projects.size() && read(projects.get(0))?.UnitsInContext
  if (assignment) {
    for (const { value } of read(assignment.value).Units as Handle[]) {
      const unit = read(value)
      const kind = unit?.UnitType?.value
      if (!kind) continue
      let label = unitLabel(value)
      if (unit.Elements) {
        label = unit.Elements.map(({ value }: Handle) => {
          const part = read(value)
          const exponent = part.Exponent.value
          return unitLabel(part.Unit.value) + (exponent === 1 ? '' : '^' + exponent)
        }).join(' · ')
      }
      units.set(kind, label)
    }
  }

  function format(field: Field | Field[], unit?: Handle): string {
    if (Array.isArray(field)) return field.map(value => format(value, unit)).join(', ')
    if (field.type === REF) {
      const ref = read(Number(field.value))
      return ref ? [ref.Name?.value, classOf(ref), '#' + field.value].filter(Boolean).join(' · ') : '#' + field.value
    }
    const value = field.value
    if (value == null) return field.name === 'IFCLOGICAL' ? 'Unknown' : '—'
    if (typeof value === 'boolean') return value ? 'True' : 'False'
    const kind = field.name?.replace(/^IFC(POSITIVE|NONNEGATIVE)?/, '').replace(/MEASURE$/, 'UNIT')
    const suffix = unit ? unitLabel(unit.value) : kind && units.get(kind)
    return (value === '' ? '""' : String(value)) + (suffix ? ' ' + suffix : '')
  }

  function attributes(line: object, omit: string[] = []): PropertyRow[] {
    return Object.entries(line).flatMap(([name, field]) =>
      field == null || name === 'expressID' || name === 'type' || omit.includes(name)
        ? [] : [{ name, value: format(field) }])
  }

  function propertyRows(id: number, path = '', depth = 0): PropertyRow[] {
    const prop = read(id)
    const name = path + (prop.Name?.value || '#' + id)
    const children = prop.HasProperties ?? prop.HasQuantities
    if (children && depth < 12) {
      return children.flatMap(({ value }: Handle) => propertyRows(value, name + ' / ', depth + 1))
    }
    const description = prop.Description?.value
    const key = Object.keys(prop).find(key => key.endsWith('Value'))
    if (key && !('LowerBoundValue' in prop)) {
      return [{ name, description, value: prop[key] == null ? '—' : format(prop[key], prop.Unit) }]
    }
    return attributes(prop, ['Name', 'Description']).map(row => ({ ...row, name: name + ' / ' + row.name, description }))
  }

  return (id: number): ElementInfo => {
    const product = read(id)
    const groups: PropertyGroup[] = []
    function group(title: string, rows: PropertyRow[], inherited: boolean) {
      if (rows.length) groups.push({ title, inherited, rows })
    }

    function propertySet(id: number, inherited: boolean) {
      const set = read(id)
      const entries = set.HasProperties ?? set.Quantities
      if (entries) {
        group(set.Name?.value || classOf(set), entries.flatMap(({ value }: Handle) => propertyRows(value)), inherited)
      } else {
        // Door/window lining and panel definitions have named attributes of their own.
        group(classOf(set), attributes(set), inherited)
      }
    }

    function material(id: number, inherited: boolean) {
      const item = read(id)
      const layers = item.ForLayerSet ? read(item.ForLayerSet.value) : item
      const rows = attributes(item, ['ForLayerSet', 'MaterialLayers'])
      if (layers !== item) rows.push(...attributes(layers, ['MaterialLayers']))
      for (const [i, ref] of (layers.MaterialLayers ?? []).entries()) {
        for (const row of attributes(read(ref.value))) {
          rows.push({ name: 'Layer ' + (i + 1) + ' · ' + row.name, value: row.value })
        }
      }
      group('Materials', rows, inherited)
    }

    function describe(element: number, inherited: boolean) {
      const line = inherited ? read(element) : product
      const entries = links.get(element) ?? []
      const rows = attributes(line, ['HasPropertySets'])
      for (const { kind, target } of entries) {
        if (kind === 'RelatingStructure' || kind === 'RelatingObject') {
          rows.unshift({ name: kind === 'RelatingStructure' ? 'Location' : 'Assembly', value: format({ type: REF, value: target }) })
        }
      }
      group(inherited ? classOf(line) + ' #' + element : 'Attributes', rows, inherited)
      for (const ref of line.HasPropertySets ?? []) propertySet(ref.value, inherited)
      for (const { kind, target } of entries) {
        if (kind === 'RelatingPropertyDefinition') propertySet(target, inherited)
        if (kind === 'RelatingMaterial') material(target, inherited)
        if (kind === 'RelatingClassification') group('Classification', attributes(read(target)), inherited)
      }
      if (!inherited) {
        for (const { kind, target } of entries) if (kind === 'RelatingType') describe(target, true)
      }
    }
    describe(id, false)
    return { name: product.Name?.value || product.ObjectType?.value || classOf(product), ifcClass: classOf(product), groups }
  }
}
