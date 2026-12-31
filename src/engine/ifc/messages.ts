export type Placement = {
  element: number
  geometry: number
  matrix: number[]
  rgba: number[]
}

export type Shape = { id: number; vertices: Float32Array; indices: Uint32Array }
export type Batch = { shapes: Shape[]; placements: Placement[] }
export type CurveRange = { element: number; start: number; count: number }
export type HierarchyItem = { id: number; type: string; name: string; parent: number | null; rendered: boolean }
export type GeometryReport = { curves: number; emptyAfterCuts: number; skipped: number }
export type WorkerEvent =
  | { type: 'stage'; label: string }
  | { type: 'geometry'; batch: Batch }
  | {
    type: 'done'; hierarchy: HierarchyItem[]; schema: string; report: GeometryReport
    segments: Float32Array; ranges: CurveRange[]; packet?: ArrayBuffer
  }
  | { type: 'failure'; message: string }

export type PropertyRow = { name: string; value: string; description?: string }
export type PropertyGroup = { title: string; inherited: boolean; rows: PropertyRow[] }
export type ElementInfo = { name: string; ifcClass: string; groups: PropertyGroup[] }
export type OpenRequest = { open: File }
export type InspectRequest = { file?: File; id: number }
export type InspectResult = { id: number; info: ElementInfo | null }
