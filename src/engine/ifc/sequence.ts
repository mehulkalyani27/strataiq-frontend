import type { HierarchyItem } from './messages'

export type Box = { id: number; min: number[]; max: number[] }
export type StepKind = 'foundations' | 'reinforcement' | 'walls' | 'beams' | 'slabs' | 'openings' | 'finishes' | 'fitout'
export type Step = { kind: StepKind; storey: number | null; ids: number[]; after: number[] }
export type Sequence = { steps: Step[]; unconnected: number[] }

// What the backend needs to know about an element besides its shape. The file itself is never sent.
export function describe<T extends { id: number }>(hierarchy: HierarchyItem[], elements: T[]) {
  const items = new Map(hierarchy.map(item => [item.id, item]))
  function ancestor(id: number, type: string) {
    let item = items.get(id)
    while (item?.parent) {
      item = items.get(item.parent)
      if (item?.type === type) return item.id
    }
    return null
  }
  return elements.map(element => ({
    ...element,
    class: items.get(element.id)?.type ?? 'IfcElement',
    storey: ancestor(element.id, 'IfcBuildingStorey'),
    facade: ancestor(element.id, 'IfcCurtainWall') !== null,
  }))
}

export async function requestSequence(hierarchy: HierarchyItem[], boxes: Box[], signal?: AbortSignal): Promise<Sequence> {
  const response = await fetch('/api/sequence', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ elements: describe(hierarchy, boxes) }), signal,
  })
  if (!response.ok) throw Error('Sequence request failed')
  return response.json()
}
