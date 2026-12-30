import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { importSource } from './bundle.mjs'

const { qtoScheduleSchema, qtoSummarySchema } = await importSource('src/types/contracts.ts')
const sample = () => JSON.parse(readFileSync(new URL('./qto-sample.json', import.meta.url), 'utf8'))

const issuePaths = (result) => result.error.issues.map((issue) => issue.path.join('.'))

test('the studio sample schedule satisfies the QTO contract', () => {
  const schedule = qtoScheduleSchema.parse(sample())
  assert.equal(schedule.rule_table.id, 'qto-in-v1')
  assert.ok(schedule.elements.length > 0)
  assert.equal(schedule.class_counts.exterior_load_bearing, 8)
})

test('a negative quantity is rejected with the offending path', () => {
  const data = sample()
  data.aggregated[0].quantity = -1
  data.elements[0].items[0].quantity = -5
  const result = qtoScheduleSchema.safeParse(data)
  assert.equal(result.success, false)
  assert.ok(issuePaths(result).includes('aggregated.0.quantity'))
  assert.ok(issuePaths(result).includes('elements.0.items.0.quantity'))
})

test('a missing field is rejected with the missing path', () => {
  const data = sample()
  delete data.elements[0].classification_rule_id
  delete data.totals.roof_volume_m3
  const result = qtoScheduleSchema.safeParse(data)
  assert.equal(result.success, false)
  assert.ok(issuePaths(result).includes('elements.0.classification_rule_id'))
  assert.ok(issuePaths(result).includes('totals.roof_volume_m3'))
})

test('unknown unit and basis values are rejected', () => {
  const data = sample()
  data.aggregated[0].unit = 'ft'
  data.elements[0].classification_basis = 'GUESS'
  const result = qtoScheduleSchema.safeParse(data)
  assert.equal(result.success, false)
  assert.deepEqual(issuePaths(result).sort(), ['aggregated.0.unit', 'elements.0.classification_basis'])
})

test('the manifest summary shape is accepted', () => {
  const { rule_table, class_counts, totals, elements, aggregated, assumptions, warnings } = sample()
  const summary = {
    rule_table, class_counts, totals, wall_count: 10, slab_count: 2, roof_count: 1,
    item_count: aggregated.length, assumption_count: assumptions.length, warning_count: warnings.length,
  } // prettier-ignore
  assert.ok(elements.length > 0)
  assert.equal(qtoSummarySchema.safeParse(summary).success, true)
  assert.equal(qtoSummarySchema.safeParse({ ...summary, wall_count: -1 }).success, false)
})
