export type WallSegment = readonly [number, number, number, number]

export const PLAYER_RADIUS_M = 0.35
export const EYE_HEIGHT_M = 1.6
const WALL_HALF_THICKNESS_M = 0.1
const SLIDE_PASSES = 3

/** Push a circle out of every wall it overlaps so the walker slides along walls instead of stopping dead. */
export function slideAgainstWalls(
  x: number,
  z: number,
  segments: readonly WallSegment[],
  radius: number = PLAYER_RADIUS_M,
): [number, number] {
  let px = x
  let pz = z
  const clearance = radius + WALL_HALF_THICKNESS_M
  for (let pass = 0; pass < SLIDE_PASSES; pass += 1) {
    for (const [x1, z1, x2, z2] of segments) {
      const dx = x2 - x1
      const dz = z2 - z1
      const lengthSq = dx * dx + dz * dz
      const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lengthSq))
      const cx = x1 + t * dx
      const cz = z1 + t * dz
      const distance = Math.hypot(px - cx, pz - cz)
      if (distance >= clearance) continue
      const length = Math.sqrt(lengthSq) || 1
      const nx = distance > 1e-6 ? (px - cx) / distance : -dz / length
      const nz = distance > 1e-6 ? (pz - cz) / distance : dx / length
      px = cx + nx * clearance
      pz = cz + nz * clearance
    }
  }
  return [px, pz]
}

export function clampToBounds(
  x: number,
  z: number,
  bounds: { min: { x: number; z: number }; max: { x: number; z: number } },
  margin = 0.4,
): [number, number] {
  return [
    Math.max(bounds.min.x - margin, Math.min(bounds.max.x + margin, x)),
    Math.max(bounds.min.z - margin, Math.min(bounds.max.z + margin, z)),
  ]
}
