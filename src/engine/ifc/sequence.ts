import type { HierarchyItem } from './messages'

export type Box = { id: number; min: number[]; max: number[] }
export type StepKind = 'foundations' | 'reinforcement' | 'walls' | 'beams' | 'slabs' | 'openings' | 'finishes' | 'fitout'
export type Step = { kind: StepKind; storey: number | null; ids: number[] }
export type Sequence = { steps: Step[]; unconnected: number[] }

// The order itself is worked out by the backend. Only boxes and classes are sent, never the file.
export async function requestSequence(hierarchy: HierarchyItem[], boxes: Box[], signal?: AbortSignal): Promise<Sequence> {
  const items = new Map(hierarchy.map(item => [item.id, item]))
  function ancestor(id: number, type: string) {
    let item = items.get(id)
    while (item?.parent) {
      item = items.get(item.parent)
      if (item?.type === type) return item.id
    }
    return null
  }
  const elements = boxes.map(box => ({
    ...box,
    class: items.get(box.id)?.type ?? 'IfcElement',
    storey: ancestor(box.id, 'IfcBuildingStorey'),
    facade: ancestor(box.id, 'IfcCurtainWall') !== null,
  }))
  const response = await fetch('/api/sequence', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ elements }), signal,
  })
  if (!response.ok) throw Error('Sequence request failed')
  return response.json()
}
