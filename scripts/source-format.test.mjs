import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSource } from './bundle.mjs'

const { inspectSource, SourceValidationError } = await importSource('src/lib/source-format.ts')

const step = (schema, { end = true, data = true } = {}) =>
  "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('ViewDefinition'),'2;1');\nFILE_NAME('m.ifc','',(''),(''),'','','');\n" +
  `FILE_SCHEMA(('${schema}'));\nENDSEC;\n` +
  (data ? "DATA;\n#1=IFCPROJECT('0',$,'P',$,$,$,$,$,$);\nENDSEC;\n" : '') +
  (end ? 'END-ISO-10303-21;\n' : '')
const DXF = '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1032\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n'
const file = (name, content) => new File([content], name)

async function rejects(name, content, reason) {
  await assert.rejects(inspectSource(file(name, content)), (error) => {
    assert.ok(error instanceof SourceValidationError, `${name}: ${error}`)
    assert.equal(error.code, 'SOURCE_VALIDATION_FAILED')
    assert.ok(error.message.includes(reason), `${error.message} should mention ${reason}`)
    return true
  })
}

test('ISO 16739-1 IFC schemas are accepted by their STEP header', async () => {
  for (const [declared, family] of [['IFC2X3', 'IFC2X3'], ['IFC4', 'IFC4'], ['IFC4X3_ADD2', 'IFC4X3']]) {
    const signature = await inspectSource(file('tower.IFC', step(declared)))
    assert.deepEqual([signature.format, signature.schemaVersion], ['IFC', family])
  }
})

test('DWG releases AC1015-AC1032 and ASCII/binary DXF are accepted', async () => {
  for (const version of ['AC1015', 'AC1018', 'AC1021', 'AC1024', 'AC1027', 'AC1032']) {
    const signature = await inspectSource(file('plan.dwg', version + '\0'.repeat(64)))
    assert.equal(signature.schemaVersion, version)
  }
  assert.equal((await inspectSource(file('plan.dxf', DXF))).schemaVersion, 'AC1032')
  const binary = 'AutoCAD Binary DXF\r\n\u001a\u0000' + 'ENTITIES\u0000' + 'EOF\u0000'
  assert.equal((await inspectSource(file('plan.dxf', binary))).description, 'DXF binary')
})

test('malformed files fail with the exact standard violation', async () => {
  await rejects('m.ifc', 'HEADER;\n', "must start with 'ISO-10303-21;'")
  await rejects('m.ifc', step('IFC4X1'), "FILE_SCHEMA(('IFC4X1'))")
  await rejects('m.ifc', step('IFC4', { end: false }), 'terminator is missing')
  await rejects('m.ifc', step('IFC4', { data: false }), 'no DATA; section')
  await rejects('old.dwg', 'AC1014' + '\0'.repeat(64), 'AC1014')
  await rejects('f.dxf', '999\nx\n0\nSECTION\n', '0/SECTION')
  await rejects('f.dxf', '0\nSECTION\n2\nENTITIES\n0\nENDSEC\n', '0/EOF')
  await rejects('m.ifc', '', 'is empty')
})

test('unapproved 3D formats and spoofed extensions are rejected before upload', async () => {
  for (const name of ['mesh.obj', 'mesh.fbx', 'part.stl', 'scene.blend', 'noext']) {
    await rejects(name, 'solid x\n', 'only ISO 16739-1 IFC')
  }
  await rejects('model.ifc', DXF, 'content is a DXF file')
  await rejects('plan.dxf', step('IFC4'), 'content is a IFC file')
  await rejects('plan.dxf', 'AC1032' + '\0'.repeat(64), 'content is a DWG file')
})
