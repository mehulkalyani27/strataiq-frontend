import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { estimate } from './estimate.mjs'

const [folder, ...files] = process.argv.slice(2)
if (!files.length) {
  console.error('Usage: npm run worksheet -- <output folder> <model.ifc>...')
  process.exit(1)
}
const workers = Number(process.env.WORKERS ?? 10)
await mkdir(folder, { recursive: true })
for (const file of files) {
  const { hierarchy, result } = await estimate(file, { workers })
  const target = join(folder, basename(file, '.ifc') + '.csv')
  await writeFile(target, '\uFEFF' + worksheet(basename(file), result, hierarchy))
  console.log(`${result.days[workers - 1]} days with ${workers} workers, ${result.timed} of ${result.elements} elements timed: ${target}`)
}

function worksheet(name, estimate, hierarchy) {
  const names = new Map(hierarchy.map(item => [item.id, item.name]))
  const { settings, activities, steps, days, figures, untimed } = estimate
  const total = activities.reduce((sum, activity) => sum + activity.worker_days, 0)
  const reasons = { no_material: 'No material in the model', not_recognised: 'Material not recognised', no_figure: 'No labour figure' }
  const rows = [
    ['Construction estimate for checking', name],
    ['Total worker-days', round(total)],
    ['Calendar days', days[settings.workers - 1], `with ${settings.workers} workers, ${settings.days_per_week} days a week`],
    ['Elements timed', `${estimate.timed} of ${estimate.elements}`],
    ['Versions', 'rules ' + estimate.rules_version, 'labour file ' + estimate.labour_version],
    [],
    ['ASSUMPTIONS TO CHECK (not published figures)'],
    ['Floor area each worker needs', settings.area_per_worker, 'm2'],
    ['Steel in concrete, where the model has none', settings.steel_kg_per_m3, 'kg/m3'],
    ['Days before building on a new slab', settings.days_before_building_on_slab, 'days'],
    ['Drying before plaster and before paint', settings.drying_days, 'days'],
    [],
    ['ACTIVITIES'],
    ['Step', 'Floor', 'Stage', 'Task', 'Quantity', 'Unit', 'Worker-days per unit', 'Worker-days', 'Most workers that fit',
      'Starts on day', 'Ends on day', 'Days before building on it', 'Days before finishes', 'Held back by too few workers',
      'Source', "Engineer's figure", 'Comment'],
    ...activities.map(activity => {
      const step = steps[activity.step]
      return [activity.step + 1, names.get(step.storey) ?? 'No floor', step.kind, words(activity.task), round(activity.quantity),
        activity.unit, figures[activity.task].worker_days, round(activity.worker_days), activity.crew, activity.start + 1, activity.end,
        activity.wait, activity.finish_wait, activity.short_of_workers ? 'yes' : '', figures[activity.task].source, '', '']
    }),
    [],
    ['LEFT OUT OF THE TIME'],
    ['Reason', 'Element type', 'Material or task', 'Elements'],
    ...untimed.map(gap => [reasons[gap.reason], gap.class, gap.material ?? '', gap.ids.length]),
    [],
    ['DAYS BY NUMBER OF WORKERS'],
    ['Workers', 'Calendar days'],
    ...[1, 2, 5, 10, 15, 20, 30, 40, 60, 100, 200].map(workers => [workers, days[workers - 1]]),
  ]
  return rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

function round(value) {
  return Math.round(value * 100) / 100
}

function words(task) {
  return task.replaceAll('_', ' ')
}

// Names come from the model, so stop a spreadsheet from running one as a formula.
function cell(value) {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? "'" + value : String(value)
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}
