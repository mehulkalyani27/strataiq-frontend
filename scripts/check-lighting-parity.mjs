import { build } from 'esbuild'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const directory = mkdtempSync(join(tmpdir(), 'strataiq-lighting-'))
const out = join(directory, 'lighting.mjs')
await build({ entryPoints: ['src/engine/lighting.ts'], bundle: true, format: 'esm', outfile: out, logLevel: 'silent' })
const { resolveRig, kelvinToHex } = await import(pathToFileURL(out).href)
const vectors = JSON.parse(readFileSync(new URL('./lighting-vectors.json', import.meta.url), 'utf8'))
rmSync(directory, { recursive: true })

const channelDelta = (a, b) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))))
const failures = []
const near = (label, got, want, tol = 1e-4) => { if (Math.abs(got - want) > tol) failures.push(`${label}: ${got} != ${want}`) }
const hex = (label, got, want) => { if (channelDelta(got, want) > 1) failures.push(`${label}: ${got} != ${want}`) }

for (const [index, v] of vectors.entries()) {
  const out = resolveRig(v.rig, v.mood)
  const tag = `#${index} ${v.rig.hdri_preset}`
  v.sun.direction.forEach((value, i) => near(`${tag} sun.direction[${i}]`, out.sun.direction[i], value, 1e-5))
  near(`${tag} sun.intensity`, out.sun.intensity, v.sun.intensity)
  hex(`${tag} sun.color`, out.sun.color, v.sun.color)
  for (const key of ['background', 'hemisphere_sky', 'hemisphere_ground']) hex(`${tag} sky.${key}`, out.sky[key], v.sky[key])
  for (const key of ['hemisphere_intensity', 'environment_intensity']) near(`${tag} sky.${key}`, out.sky[key], v.sky[key])
  near(`${tag} exposure`, out.exposure, v.exposure)
  hex(`${tag} room colour`, kelvinToHex(v.rig.room_light_kelvin), v.room_color)
}
if (failures.length) {
  console.error(`Lighting parity FAILED (${failures.length}):\n` + failures.join('\n'))
  process.exit(1)
}
console.log(`Lighting parity OK: ${vectors.length} rigs match the studio resolver.`)
