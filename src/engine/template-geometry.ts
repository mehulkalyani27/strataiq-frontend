import { BufferGeometry, ExtrudeGeometry, Shape } from 'three'
import type { TemplateLevel, TemplateManifest } from '../types/contracts'

export const SLAB_THICKNESS_M = 0.3

export interface TemplateFootprint {
  width: number
  depth: number
  centerX: number
  centerZ: number
}

export interface LevelGeometry extends TemplateFootprint {
  unitVolumes: Map<string, BufferGeometry>
}

function footprintOf(bounds: readonly TemplateLevel['bounds'][]): TemplateFootprint {
  const minX = Math.min(...bounds.map((b) => b.min.x))
  const maxX = Math.max(...bounds.map((b) => b.max.x))
  const minZ = Math.min(...bounds.map((b) => b.min.z))
  const maxZ = Math.max(...bounds.map((b) => b.max.z))
  return { width: maxX - minX, depth: maxZ - minZ, centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2 }
}

/** Plan extent of the whole building: the union of every storey's bounds. */
export function templateFootprint(template: TemplateManifest): TemplateFootprint {
  return footprintOf(template.levels.map((level) => level.bounds))
}

export function levelFor(template: TemplateManifest, floorNumber: number): TemplateLevel | undefined {
  return template.levels.find((level) => level.floor_number === floorNumber)
}

const cache = new WeakMap<TemplateLevel, LevelGeometry>()

function planShape(polygon: readonly (readonly [number, number])[]): Shape {
  const shape = new Shape()
  polygon.forEach(([x, z], index) => (index === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)))
  shape.closePath()
  return shape
}

/** Built once per storey; unit volume height is applied per floor via scale.y. */
export function getLevelGeometry(level: TemplateLevel): LevelGeometry {
  const cached = cache.get(level)
  if (cached) return cached
  const unitVolumes = new Map<string, BufferGeometry>()
  for (const shell of level.unit_shells) {
    const volume = new ExtrudeGeometry(planShape(shell.polygon), { depth: 1, bevelEnabled: false })
    volume.rotateX(-Math.PI / 2)
    unitVolumes.set(shell.local_id, volume)
  }
  const geometry: LevelGeometry = { unitVolumes, ...footprintOf([level.bounds]) }
  cache.set(level, geometry)
  return geometry
}

export function disposeTemplateGeometry(template: TemplateManifest): void {
  for (const level of template.levels) {
    cache.get(level)?.unitVolumes.forEach((volume) => volume.dispose())
    cache.delete(level)
  }
}
