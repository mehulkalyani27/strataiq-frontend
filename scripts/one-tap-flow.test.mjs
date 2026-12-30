import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSource } from './bundle.mjs'

const TOWER = '00000000-0000-0000-0000-0000000000a1'
const TEMPLATE = '00000000-0000-0000-0000-0000000000b2'
const MANIFEST_PATH = `tenants/t/projects/${TOWER}/bundles/tpl_${TEMPLATE}/template_manifest.json`
const IFC =
  "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((''),'2;1');\nFILE_NAME('a','',(''),(''),'','','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\n" +
  'DATA;\nENDSEC;\nEND-ISO-10303-21;\n'

const vec = (x, y, z) => ({ x, y, z })
const level = (floor, elevation) => ({
  storey_id: `storey_0${floor}`, name: `Level ${floor}`, floor_number: floor, elevation_m: elevation, height_m: 3.2,
  glb_node: `storey_node_storey_0${floor}`, spawn: { position: vec(0, 0, 0), yaw_degrees: 0 },
  bounds: { min: vec(-5, 0, -4), max: vec(5, 3.2, 4) }, rooms: [], walls: [], wall_colliders: [], openings: [],
  unit_shells: [{ local_id: `unit_0${floor}`, name: 'U', polygon: [[0, 0], [1, 0], [1, 1]], centroid: [0.5, 0.5], area_sqm: 1, room_ids: [] }],
  tour: [],
}) // prettier-ignore
const lighting = {
  version: '1', rig: { hdri_preset: 'golden_hour', sun_elevation_deg: 30, sun_azimuth_deg: 200, room_light_kelvin: 3000, exposure: 1 },
  mood: 'NEUTRAL', sun: { direction: [0, 1, 0], color: '#ffffff', intensity: 1 },
  sky: { background: '#ffffff', hemisphere_sky: '#ffffff', hemisphere_ground: '#ffffff', hemisphere_intensity: 1, environment_intensity: 1 },
  exposure: 1, interior_lights: [], shadow: { center: [0, 0, 0], radius: 10, map_size: 2048, bias: 0, normal_bias: 0 },
  ao: { enabled: true, radius: 0.5, intensity: 1 },
} // prettier-ignore
const template = {
  version: '2', template_id: TEMPLATE, source_format: 'IFC', schema_version: 'IFC4', building_name: 'Aurelia',
  datum_source: 'BBOX', source_origin_xy: [0, 0], datum_elevation_m: 0, core_centroid_xy: null,
  scale: { factor_to_m: 0.001, method: 'HEADER', confidence: 1, needs_confirmation: false },
  levels: [level(1, 0), level(2, 3.2)], bake: { status: 'REALTIME', input_sha256: 'x' }, lighting,
  assets: { scene_glb: 'scene.glb', walkable_html: 'walkable_showcase.html', drawing_spec_md: 'drawing_spec.md' },
} // prettier-ignore

function building(status) {
  const ready = status === 'READY'
  const floors = ready ? 2 : 1
  return {
    version: '2', coordinate_system: 'Y_UP_METERS', generated_at_utc: 'now',
    tower: { id: TOWER, name: ready ? 'Aurelia' : 'aurelia', total_floors: floors, default_floor_height_m: 3, unit_prefix: 'A' },
    total_height_m: floors * 3.2,
    templates: [{ id: TEMPLATE, version: `tpl_${TEMPLATE}`, label: 'aurelia.ifc', status, bake_status: 'REALTIME',
      error: status === 'FAILED' ? 'PreflightFailedError: no IfcDoor' : null, manifest_path: ready ? MANIFEST_PATH : null,
      floors: Array.from({ length: floors }, (_, i) => i + 1) }],
    slots: Array.from({ length: floors }, (_, i) => ({
      floor_number: i + 1, label: `Level ${i + 1}`, status: ready ? 'READY' : status === 'FAILED' ? 'FAILED' : 'PROCESSING',
      template_id: TEMPLATE, z_elevation_m: i * 3.2, floor_height_m: 3.2, ceiling_height_m: 2.9,
      units: ready ? [{ unit_code: `A-${i + 1}01`, local_unit_id: `unit_0${i + 1}`, pick_shell_id: `unit_0${i + 1}` }] : [],
    })),
  } // prettier-ignore
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function fakeBackend(states) {
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? 'GET', body: init.body })
    if (String(url).endsWith('/api/v1/showcases')) {
      return json(202, { tower_id: TOWER, template_id: TEMPLATE, status: 'QUEUED', source: { format: 'IFC', schema_version: 'IFC4', description: 'ISO 16739-1 IFC4' } })
    }
    if (String(url).endsWith(`/api/v1/towers/${TOWER}`)) return json(200, building(states.shift() ?? 'READY'))
    if (String(url).endsWith('template_manifest.json')) return json(200, template)
    if (String(url).includes('/inventory/')) return json(501, { code: 'NOT_IMPLEMENTED', message: 'not implemented' })
    return json(404, { code: 'NOT_FOUND', message: String(url) })
  }
  return calls
}

const { useTowerStore } = await importSource('src/store/tower-store.ts')
const { showcaseAssetsFor } = await importSource('src/hooks/use-showcase-assets.ts')

test('one file starts the pipeline and, once ready, one link opens the walkable website', async () => {
  const calls = fakeBackend(['PROCESSING'])
  await useTowerStore.getState().buildShowcase(new File([IFC], 'aurelia.ifc'))
  const upload = calls.find((call) => call.url.endsWith('/showcases'))
  assert.deepEqual([...upload.body.keys()], ['file'], 'the upload carries only the file')
  assert.equal(useTowerStore.getState().building.slots[0].status, 'PROCESSING')
  assert.equal(useTowerStore.getState().busy, false)

  await new Promise((resolve) => setTimeout(resolve, 2700))
  const state = useTowerStore.getState()
  assert.equal(state.building.tower.total_floors, 2)
  assert.equal(state.templates[TEMPLATE].levels.length, 2)
  const assets = showcaseAssetsFor(MANIFEST_PATH, state.templates[TEMPLATE].assets)
  assert.equal(assets.walkableUrl, `http://api.test/storage/tenants/t/projects/${TOWER}/bundles/tpl_${TEMPLATE}/walkable_showcase.html`)
  assert.ok(state.unitsError, 'an unavailable inventory is surfaced, not hidden')
})

test('a non-standard file is rejected in the browser and never uploaded', async () => {
  const calls = fakeBackend([])
  await useTowerStore.getState().buildShowcase(new File(['v 0 0 0'], 'mesh.obj'))
  assert.equal(calls.length, 0)
  assert.equal(useTowerStore.getState().error.code, 'SOURCE_VALIDATION_FAILED')
})

test('backend rejections and pipeline failures propagate with their reasons', async () => {
  globalThis.fetch = async () => json(422, { code: 'SOURCE_VALIDATION_FAILED', message: "'aurelia.ifc' declares FILE_SCHEMA(('IFC4X1'))" })
  await useTowerStore.getState().buildShowcase(new File([IFC], 'aurelia.ifc'))
  const error = useTowerStore.getState().error
  assert.deepEqual([error.status, error.code], [422, 'SOURCE_VALIDATION_FAILED'])
  assert.match(error.message, /IFC4X1/)

  fakeBackend(['FAILED'])
  await useTowerStore.getState().buildShowcase(new File([IFC], 'aurelia.ifc'))
  const failed = useTowerStore.getState().building.templates[0]
  assert.equal(failed.status, 'FAILED')
  assert.match(failed.error, /no IfcDoor/)
})

test('a remembered building that no longer exists is forgotten instead of shown as a failure', async () => {
  const saved = new Map([['strataiq.towerId', TOWER]])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) },
  })
  useTowerStore.setState({ building: null, status: 'idle', error: null, templates: {} })
  globalThis.fetch = async () => json(404, { code: 'NOT_FOUND', message: 'resource not found' })
  await useTowerStore.getState().ensureLoaded()
  const state = useTowerStore.getState()
  assert.deepEqual([state.status, state.error, state.building, state.busy], ['no-tower', null, null, false])
  assert.equal(saved.has('strataiq.towerId'), false)

  saved.set('strataiq.towerId', TOWER)
  useTowerStore.setState({ status: 'idle' })
  globalThis.fetch = async () => json(500, { code: 'INTERNAL', message: 'internal error' })
  await useTowerStore.getState().ensureLoaded()
  assert.equal(useTowerStore.getState().error.status, 500, 'other failures stay loud')
  assert.equal(saved.has('strataiq.towerId'), true)
})
