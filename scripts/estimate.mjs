import { readFile } from 'node:fs/promises'
import { IfcAPI, LogLevel } from 'web-ifc'
import { readHierarchy } from '../src/engine/ifc/hierarchy.ts'
import { measure } from '../src/engine/ifc/measure.ts'
import { describe } from '../src/engine/ifc/sequence.ts'

const url = (process.env.BACKEND_URL ?? 'http://127.0.0.1:4000') + '/api/estimate'
const api = new IfcAPI()
await api.Init()
api.SetLogLevel(LogLevel.LOG_LEVEL_OFF)

/** Measures a model exactly as the viewer does and asks the backend for its estimate. */
export async function estimate(file, settings) {
  const model = api.OpenModel(new Uint8Array(await readFile(file)), { COORDINATE_TO_ORIGIN: true })
  const measured = measure(api, model)
  const hierarchy = readHierarchy(api, model, new Set(measured.map(({ id }) => id)))
  api.CloseModel(model)
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ elements: describe(hierarchy, measured), settings }),
  })
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return { hierarchy, result }
}
