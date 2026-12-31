import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { IfcAPI, LogLevel } from 'web-ifc'
import { lengthUnit, measure } from '../src/engine/ifc/measure.ts'

const fixture = await readFile(new URL('../public/sample-building.ifc', import.meta.url), 'utf8')
const api = new IfcAPI()
await api.Init()
api.SetLogLevel(LogLevel.LOG_LEVEL_OFF)

function read(extra = '') {
  const end = fixture.lastIndexOf('ENDSEC;')
  const model = api.OpenModel(new TextEncoder().encode(fixture.slice(0, end) + extra + fixture.slice(end)), { COORDINATE_TO_ORIGIN: true })
  const measured = new Map(measure(api, model).map(item => [api.GetLine(model, item.id).Name.value, item]))
  api.CloseModel(model)
  return measured
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-3 * Math.max(1, expected), `${actual} is not ${expected}`)
}

test('measures shapes in metres', () => {
  const measured = read()
  // 8 m long, 0.2 m thick and 3 m high, drawn in millimetres.
  const wall = measured.get('Exterior east Ground Floor')
  near(wall.volume, 4.8)
  near(wall.side, 49.2)
  near(wall.top, 1.6)
  near(wall.max[1] - wall.min[1], 3)
  // The roof is 10 m by 8 m, as its stored area says.
  near(measured.get('Roof slab').top, 80)
  near(measured.get('Entrance Ground Floor').opening, 1.89)
  assert.deepEqual(wall.layers, [])
})

test('reads material layers from the element, or from its type', () => {
  const layers = `
#9001=IFCMATERIAL('Brick',$,$);
#9002=IFCMATERIAL('Plaster',$,$);
#9003=IFCMATERIALLAYER(#9001,100.,$,$,$,$,$);
#9004=IFCMATERIALLAYER(#9002,12.,$,$,$,$,$);
#9005=IFCMATERIALLAYERSET((#9003,#9004),$,$);
#9006=IFCMATERIALLAYERSETUSAGE(#9005,.AXIS2.,.POSITIVE.,0.,$);
#9007=IFCRELASSOCIATESMATERIAL('1djhzF_61BIevbh5F0gKbX',$,$,$,(#81),#9006);
#9008=IFCWALLTYPE('1djhzF_61BIevbh5F0gKbY',$,'Block',$,$,$,$,$,$,.STANDARD.);
#9009=IFCRELDEFINESBYTYPE('1djhzF_61BIevbh5F0gKbZ',$,$,$,(#81,#112),#9008);
#9010=IFCRELASSOCIATESMATERIAL('1djhzF_61BIevbh5F0gKba',$,$,$,(#9008),#9001);
`
  const measured = read(layers)
  assert.deepEqual(measured.get('Exterior east Ground Floor').layers, [
    { material: 'Brick', thickness: 0.1 }, { material: 'Plaster', thickness: 0.012 },
  ])
  assert.deepEqual(measured.get('Exterior north Ground Floor').layers, [{ material: 'Brick', thickness: 0 }])
})

test('converts units such as feet', () => {
  const lines = {
    1: { UnitsInContext: { value: 2 } },
    2: { Units: [{ value: 3 }] },
    3: { UnitType: { value: 'LENGTHUNIT' }, ConversionFactor: { value: 4 } },
    4: { ValueComponent: { value: 304.8 }, UnitComponent: { value: 5 } },
    5: { UnitType: { value: 'LENGTHUNIT' }, Prefix: { value: 'MILLI' } },
  }
  near(lengthUnit(id => lines[id], 1), 0.3048)
  assert.equal(lengthUnit(() => undefined, 1), 1)
})
