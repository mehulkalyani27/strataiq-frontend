import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { IfcAPI, LogLevel } from 'web-ifc'
import { createPacker, readFacts } from '../src/engine/ifc/packet.ts'
import { requestPlan } from '../src/engine/ifc/sequence.ts'

const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

function unpack(buffer) {
  const view = new DataView(buffer)
  assert.equal(new TextDecoder().decode(buffer.slice(0, 4)), 'SQG1')
  const start = 8 + view.getUint32(4, true)
  const table = JSON.parse(new TextDecoder().decode(buffer.slice(8, start)))
  const shapes = table.shapes.map(([pointsAt, points, cornersAt, corners]) => ({
    points: new Float32Array(buffer.slice(start + pointsAt, start + pointsAt + points * 12)),
    corners: new (points < 65536 ? Uint16Array : Uint32Array)(buffer.slice(start + cornersAt, start + cornersAt + corners * (points < 65536 ? 2 : 4))),
  }))
  return { ...table, shapes }
}

// A grid of squares with separate vertices for every triangle, as Web-IFC returns them.
function sheet(squares, step, height = 1) {
  const vertices = [], indices = []
  for (let i = 0; i < squares; i++) {
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      indices.push(vertices.length / 6)
      vertices.push((i + x) * step, y * height, 0, 0, 0, 1)
    }
  }
  return [new Float32Array(vertices), new Uint32Array(indices)]
}

test('stores each point once and each shape once', () => {
  const packer = createPacker()
  packer.add(7, ...sheet(2, 1))
  packer.place(50, 7, identity)
  packer.place(51, 7, [...identity.slice(0, 12), 3, 0, 0, 1])
  const { shapes, placements, elements } = unpack(packer.finish(all => all))
  assert.equal(shapes.length, 1)
  assert.equal(shapes[0].points.length / 3, 6)
  assert.equal(shapes[0].corners.length / 3, 4)
  assert.deepEqual(elements, [{ id: 50 }, { id: 51 }])
  assert.deepEqual(placements.map(row => [row[0], row[1], row[11]]), [[0, 0, 0], [1, 0, 3]])
})

test('snaps only very dense shapes, by the same distance in any unit', () => {
  const points = (squares, step, scale) => {
    const packer = createPacker()
    packer.add(1, ...sheet(squares, step / scale, 1 / scale))
    packer.place(1, 1, identity.map(value => value * scale))
    return unpack(packer.finish(all => all)).shapes[0].points.length / 3
  }
  assert.equal(points(400, .001, 1), 802)
  assert.equal(points(600, .001, 1), 242)
  assert.equal(points(600, .001, .001), 242)
})

test('lists an element whose shape is too small to keep', () => {
  const packer = createPacker()
  packer.add(1, new Float32Array(18), new Uint32Array([0, 1, 2]))
  packer.place(9, 1, identity)
  assert.deepEqual(unpack(packer.finish(all => all)), { evidenceVersion: 1, elements: [{ id: 9 }], shapes: [], placements: [] })
})

test('reads what fills which wall, and prefers an element\'s own load-bearing flag to its type\'s', async () => {
  const fixture = await readFile(new URL('../public/sample-building.ifc', import.meta.url), 'utf8')
  const extra = `
#9001=IFCPROPERTYSINGLEVALUE('LoadBearing',$,IFCBOOLEAN(.T.),$);
#9002=IFCPROPERTYSINGLEVALUE('LoadBearing',$,IFCBOOLEAN(.F.),$);
#9003=IFCPROPERTYSET('1djhzF_61BIevbh5F0gKbX',$,'Pset_WallCommon',$,(#9001));
#9004=IFCPROPERTYSET('1djhzF_61BIevbh5F0gKbY',$,'Pset_WallCommon',$,(#9002));
#9005=IFCPROPERTYSET('1djhzF_61BIevbh5F0gKbZ',$,'Made up',$,(#9002));
#9006=IFCWALLTYPE('1djhzF_61BIevbh5F0gKba',$,'Block',$,$,(#9003),$,$,$,.STANDARD.);
#9007=IFCRELDEFINESBYTYPE('1djhzF_61BIevbh5F0gKbb',$,$,$,(#81,#112),#9006);
#9008=IFCRELDEFINESBYPROPERTIES('1djhzF_61BIevbh5F0gKbc',$,$,$,(#81),#9004);
#9009=IFCRELDEFINESBYPROPERTIES('1djhzF_61BIevbh5F0gKbd',$,$,$,(#112),#9005);
`
  const end = fixture.lastIndexOf('ENDSEC;')
  const api = new IfcAPI()
  await api.Init()
  api.SetLogLevel(LogLevel.LOG_LEVEL_OFF)
  const model = api.OpenModel(new TextEncoder().encode(fixture.slice(0, end) + extra + fixture.slice(end)))
  const facts = readFacts(api, model)
  assert.equal(facts.get(81).loadBearing, false)
  assert.equal(facts.get(112).loadBearing, true)
  const name = id => api.GetLine(model, id).Name.value
  const hosts = [...facts].filter(([, fact]) => fact.host).map(([id, fact]) => [name(id), name(fact.host)])
  assert.ok(hosts.some(([part, wall]) => part === 'Entrance Ground Floor' && wall === 'Exterior south Ground Floor'))
  assert.ok(hosts.some(([part, wall]) => part === 'Door Ground Floor' && wall === 'Partition Ground Floor'))
  api.CloseModel(model)
})

test('sends a packet only when the backend does not know it yet', async t => {
  const packet = new Uint8Array([1, 2, 3]).buffer
  const hash = '039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81'
  const calls = []
  let known = false, status = 200
  t.mock.method(globalThis, 'fetch', async (path, { method = 'GET' }) => {
    calls.push(method + ' ' + path)
    return method === 'GET' ? Response.json({ steps: ['kept'] }, { status: known ? 200 : 404 }) : Response.json({ steps: ['new'] }, { status })
  })
  assert.deepEqual(await requestPlan(packet), { steps: ['new'] })
  assert.deepEqual(calls.splice(0), ['GET /api/plan/' + hash, 'POST /api/plan'])
  known = true
  assert.deepEqual(await requestPlan(packet), { steps: ['kept'] })
  assert.deepEqual(calls.splice(0), ['GET /api/plan/' + hash])
  known = false
  status = 422
  await assert.rejects(requestPlan(packet))
})

test('dense shared geometry uses the largest axis across all placements in either order', () => {
  const large = [...identity]
  large[5] = 10
  function pack(matrices) {
    const packer = createPacker()
    packer.add(7, ...sheet(600, .001))
    matrices.forEach((matrix, i) => packer.place(i + 1, 7, matrix))
    return unpack(packer.finish(all => all)).shapes
  }
  const shapes = pack([identity, large])
  assert.equal(shapes.length, 1)
  assert.equal(shapes[0].points.length / 3, 1202)
  assert.deepEqual(shapes, pack([large, identity]))
})

test('IFC evidence preserves source IDs, occurrence overrides, repeated materials and undirected joints', async t => {
  const fixture = await readFile(new URL('../public/sample-building.ifc', import.meta.url), 'utf8')
  const extra = `
#9000=IFCMATERIAL('Private product',$,'Finish');
#9001=IFCMATERIAL('Concrete',$,$);
#9002=IFCMATERIALLAYER(#9000,20.,$,$,$,$,$);
#9003=IFCMATERIALLAYER(#9000,10.,$,$,$,$,$);
#9004=IFCMATERIALLAYERSET((#9002,#9003),$,$);
#9005=IFCWALLTYPE('1djhzF_61BIevbh5F0gKba',$,'Product',$,$,$,$,$,$,.STANDARD.);
#9006=IFCRELDEFINESBYTYPE('1djhzF_61BIevbh5F0gKbb',$,$,$,(#81,#112),#9005);
#9007=IFCRELASSOCIATESMATERIAL('1djhzF_61BIevbh5F0gKbc',$,$,$,(#9005),#9004);
#9008=IFCRELASSOCIATESMATERIAL('1djhzF_61BIevbh5F0gKbd',$,$,$,(#81),#9001);
#9009=IFCRELCONNECTSPATHELEMENTS('1djhzF_61BIevbh5F0gKbe',$,$,$,$,#81,#112,(),(),.ATEND.,.ATPATH.);
#9010=IFCRELASSOCIATESMATERIAL('1djhzF_61BIevbh5F0gKbf',$,$,$,(#49),#9001);
#9011=IFCRELASSOCIATESMATERIAL('1djhzF_61BIevbh5F0gKbg',$,$,$,(#49),#9000);
`
  const end = fixture.lastIndexOf('ENDSEC;')
  const api = new IfcAPI()
  await api.Init()
  api.SetLogLevel(LogLevel.LOG_LEVEL_OFF)
  const model = api.OpenModel(new TextEncoder().encode(fixture.slice(0, end) + extra + fixture.slice(end)))
  t.after(() => api.CloseModel(model))
  const facts = readFacts(api, model)
  const a = facts.get(81).evidence, b = facts.get(112).evidence
  assert.deepEqual(a.material, { assignment: 9008, inherited: false, role: 'unknown' })
  assert.deepEqual(b.material, { assignment: 9007, inherited: true, role: 'finish' })
  assert.deepEqual(a.connections, [[112, 9009]])
  assert.deepEqual(b.connections, [[81, 9009]])
  assert.equal(facts.get(49).evidence.conflict, true)
  assert.equal(facts.get(49).evidence.material, undefined)
  assert.ok(!JSON.stringify([...facts]).includes('Private product'))
})
