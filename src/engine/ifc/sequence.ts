import type { HierarchyItem } from './messages'

export type StepKind = 'foundations' | 'reinforcement' | 'walls' | 'beams' | 'slabs' | 'openings' | 'finishes' | 'other' | 'fitout'
export type Step = { kind: StepKind; storey: number | null; ids: number[]; after: number[] }
export type Support = {
  id: number; basis: string; on: number[]; any: number[]; later: number[]; doubts: string[]
  confidence: 0 | 1 | 2 | 3
  preferred?: number[]
  evidence?: {
    material: { assignment: number; role: 'unknown' | 'mixed' | 'finish'; inherited: boolean } | null
    covering: [number, number] | null
    connections?: [number, number][]
    conflict: boolean
  }
}
export type Sequence = { steps: Step[]; unconnected: number[]; supports: Support[] }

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

// Asks by hash first, so that a model opened before needs no upload. Browsers only hash on secure
// pages and localhost. Elsewhere the packet is always sent.
export async function requestPlan(packet: ArrayBuffer, signal?: AbortSignal): Promise<Sequence> {
  if (crypto.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', packet))
    const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')
    const known = await fetch('/api/plan/' + hash, { signal })
    if (known.ok) return known.json()
  }
  const response = await fetch('/api/plan', {
    method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: packet, signal,
  })
  if (!response.ok) throw Error('Build order request failed')
  return response.json()
}
