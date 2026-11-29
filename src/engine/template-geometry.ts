import { BoxGeometry, BufferGeometry, ExtrudeGeometry, Matrix4, Shape, ShapeGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TemplateManifest } from '../types/contracts'

export const SLAB_THICKNESS_M = 0.3

export interface TemplateGeometry {
  walls: BufferGeometry
  roomFloors: BufferGeometry | null
  unitVolumes: Map<string, BufferGeometry>
  width: number
  depth: number
  centerX: number
  centerZ: number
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

  const wallPieces = template.walls.map((wall) => {
    const dx = wall.end[0] - wall.start[0]
    const dz = wall.end[1] - wall.start[1]
    const piece = new BoxGeometry(Math.hypot(dx, dz), 1, wall.thickness)
    piece.applyMatrix4(
      new Matrix4()
        .makeTranslation((wall.start[0] + wall.end[0]) / 2, 0.5, (wall.start[1] + wall.end[1]) / 2)
        .multiply(new Matrix4().makeRotationY(-Math.atan2(dz, dx))),
    )
    return piece
  })
  const floorPieces = template.rooms.map((room) => {
    const piece = new ShapeGeometry(planShape(room.polygon))
    piece.rotateX(-Math.PI / 2)
    return piece
  })
  const unitVolumes = new Map<string, BufferGeometry>()
  for (const shell of template.unit_shells) {
    const volume = new ExtrudeGeometry(planShape(shell.polygon), { depth: 1, bevelEnabled: false })
    volume.rotateX(-Math.PI / 2)
    unitVolumes.set(shell.local_id, volume)
  }

  const { min, max } = template.bounds
  const geometry: TemplateGeometry = {
    walls: wallPieces.length ? (mergeGeometries(wallPieces) ?? new BoxGeometry(0, 0, 0)) : new BoxGeometry(0, 0, 0),
    roomFloors: floorPieces.length ? mergeGeometries(floorPieces) : null,
    unitVolumes,
    width: max.x - min.x,
    depth: max.z - min.z,
    centerX: (min.x + max.x) / 2,
    centerZ: (min.z + max.z) / 2,
  }
  wallPieces.forEach((piece) => piece.dispose())
  floorPieces.forEach((piece) => piece.dispose())
  cache.set(template, geometry)
  return geometry
}
