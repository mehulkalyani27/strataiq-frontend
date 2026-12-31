import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { estimate } from './estimate.mjs'

const [folder, saved, flag] = process.argv.slice(2)
if (!saved) {
  console.error('Usage: npm run check:models -- <folder of models> <saved results.json> [--update]')
  process.exit(1)
}
const before = await readFile(saved, 'utf8').then(JSON.parse, () => null)
const now = {}
const problems = []
for (const name of (await readdir(folder)).filter(name => /\.ifc$/i.test(name)).sort()) {
  try {
    const { result } = await estimate(join(folder, name), { workers: 10 })
    const placed = new Set(result.steps.flatMap(step => step.ids)).size
    const slower = result.days.findIndex((days, i) => i > 0 && days > result.days[i - 1])
    if (placed !== result.elements) problems.push(`${name}: ${result.elements - placed} elements have no step`)
    if (slower > 0) problems.push(`${name}: slower with ${slower + 1} workers than with ${slower}`)
    const quantities = {}
    for (const { task, quantity } of result.activities) quantities[task] = (quantities[task] ?? 0) + quantity
    for (const task in quantities) quantities[task] = Number(quantities[task].toPrecision(6))
    now[name] = {
      rules: result.rules_version, labour: result.labour_version, steps: result.steps.length, timed: result.timed,
      days: [1, 10, 40, 200].map(workers => result.days[workers - 1]), quantities,
    }
  } catch (error) {
    problems.push(`${name}: ${error.message}`)
  }
}
const changed = Object.keys({ ...before, ...now }).filter(name => before && JSON.stringify(before[name]) !== JSON.stringify(now[name]))
for (const name of changed) console.log(`${name}\n  saved ${JSON.stringify(before[name])}\n  now   ${JSON.stringify(now[name])}`)
for (const problem of problems) console.error(problem)
if (!problems.length && (!before || flag === '--update')) await writeFile(saved, JSON.stringify(now, null, 2) + '\n')
console.log(`${Object.keys(now).length} models, ${changed.length} changed, ${problems.length} problems`)
process.exitCode = problems.length || (changed.length && flag !== '--update') ? 1 : 0
