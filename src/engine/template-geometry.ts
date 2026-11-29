import { BufferGeometry, ExtrudeGeometry, Shape } from 'three'
import type { TemplateManifest } from '../types/contracts'

export const SLAB_THICKNESS_M = 0.3

export interface TemplateFootprint {
  width: number
  depth: number
  centerX: number
  centerZ: number
}

export interface TemplateGeometry extends TemplateFootprint {
  unitVolumes: Map<string, BufferGeometry>
}

export function templateFootprint(template: TemplateManifest): TemplateFootprint {
  const { min, max } = template.bounds
  return {
    width: max.x - min.x,
    depth: max.z - min.z,
    centerX: (min.x + max.x) / 2,
    centerZ: (min.z + max.z) / 2,
  }
}

const cache = new WeakMap<TemplateManifest, TemplateGeometry>()

function planShape(polygon: readonly (readonly [number, number])[]): Shape {
  const shape = new Shape()
  polygon.forEach(([x, z], index) => (index === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)))
  shape.closePath()
  return shape
}

/** Built once per template and reused by every slot that instances it; height is applied per slot via scale.y. */
export function getTemplateGeometry(template: TemplateManifest): TemplateGeometry {
  const cached = cache.get(template)
  if (cached) return cached

  const unitVolumes = new Map<string, BufferGeometry>()
  for (const shell of template.unit_shells) {
    const volume = new ExtrudeGeometry(planShape(shell.polygon), { depth: 1, bevelEnabled: false })
    volume.rotateX(-Math.PI / 2)
    unitVolumes.set(shell.local_id, volume)
  }

  const geometry: TemplateGeometry = { unitVolumes, ...templateFootprint(template) }
  cache.set(template, geometry)
  return geometry
}

export function disposeTemplateGeometry(template: TemplateManifest): void {
  const cached = cache.get(template)
  if (!cached) return
  cached.unitVolumes.forEach((volume) => volume.dispose())
  cache.delete(template)
}
