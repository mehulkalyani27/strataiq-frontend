import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

test('Build order plays validated stages and reopens the cached model', async t => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const button = name => page.getByRole('button', { name, exact: true })
  const files = [new URL('../public/sample-building.ifc', import.meta.url).pathname,
    process.env.IFC_ARCHITECTURE, process.env.IFC_OFFICE].filter(Boolean)
  for (const file of files) {
    await page.goto(process.env.VIEWER_URL ?? 'http://127.0.0.1:3000')
    await page.locator('.building:enabled').waitFor()
    await page.locator('input[type=file]').setInputFiles(resolve(file))
    await page.locator('.toolbar').waitFor({timeout: 60000})
    const readPlan = async () => {
      const response = page.waitForResponse(r => r.url().includes('/api/plan') && r.ok())
      await button('Build order').click()
      const result = await response
      await button('Play').waitFor()
      return result
    }
    const { steps, supports } = await (await readPlan()).json()
    const at = new Map()
    for (const [i, step] of steps.entries()) {
      assert.ok(step.after.every(dep => dep >= 0 && dep < i))
      for (const id of step.ids) {
        assert.ok(!at.has(id))
        at.set(id, i)
      }
    }
    assert.equal(at.size, await page.locator('[data-element]').count())
    assert.equal(supports.length, at.size)
    for (const s of supports) {
      assert.ok(at.has(s.id))
      assert.ok([0, 1, 2, 3].includes(s.confidence))
      if (s.confidence < 2) assert.ok(s.doubts.length)
      for (const parent of s.on) {
        if (s.later.includes(parent)) continue
        assert.ok(at.get(parent) < at.get(s.id), parent + ' must precede ' + s.id)
        assert.ok(steps[at.get(s.id)].after.includes(at.get(parent)))
      }
      for (const id of s.later) assert.ok(s.doubts.length && at.get(id) > at.get(s.id))
    }
    const score = page.locator('.stage-confidence strong')
    const checkScore = async i => {
      const lowest = supports.filter(s => at.get(s.id) === i).reduce((v, s) => Math.min(v, s.confidence), 3)
      assert.ok((await score.textContent()).endsWith(lowest + '/3'))
    }
    await checkScore(0)
    const slider = page.getByRole('slider', { name: 'Build step' })
    if (steps.length > 1) {
      await button('Play').click()
      await page.waitForFunction(() => document.querySelector('.player input').valueAsNumber > 0)
      await slider.press('End')
      assert.equal(await slider.inputValue(), String(steps.length - 1))
      await checkScore(steps.length - 1)
    }
    const warnings = supports.filter(s => s.doubts.length)
    if (warnings.length) {
      await button('Review supports (' + warnings.length + ')').click()
      const rows = page.locator('.support-review button')
      assert.equal(await rows.count(), warnings.length)
      assert.match(await rows.first().textContent(), /Confidence [0-3]\/3/)
      await rows.first().click()
      assert.equal(Number(await slider.inputValue()), Math.min(...warnings.map(s => at.get(s.id))))
    }
    console.log(at.size, 'elements', steps.length, 'steps', warnings.length, 'warnings')
    await button('Close build order').click()
    const cached = await readPlan()
    assert.equal(cached.request().method(), 'GET')
    assert.deepEqual((await cached.json()).steps, steps)
  }
  assert.deepEqual(errors, [])
})
