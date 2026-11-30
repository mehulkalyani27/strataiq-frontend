import type { SourceFormat } from '../types/contracts'

/** Browser-side mirror of the backend/studio upload gate. It reads only the first 64 KiB and last 4 KiB, so the
 * full DXF section scan stays on the server; anything rejected here would be rejected there with the same reason. */

export const ACCEPTED_EXTENSIONS = ['.ifc', '.dwg', '.dxf'] as const
export const ALLOWED_LABEL = 'ISO 16739-1 IFC (.ifc), DWG (.dwg) or DXF (.dxf)'

const HEAD_BYTES = 64 * 1024
const TAIL_BYTES = 4 * 1024
const STEP_MAGIC = 'ISO-10303-21;'
const STEP_END = 'END-ISO-10303-21;'
const BINARY_DXF_SENTINEL = 'AutoCAD Binary DXF\r\n\u001a\u0000'
const STEP_REQUIRED_ENTRIES = ['FILE_DESCRIPTION', 'FILE_NAME', 'FILE_SCHEMA'] as const
const IFC_SCHEMAS: Record<string, string> = { IFC2X3: 'IFC2X3', IFC4: 'IFC4', IFC4X3: 'IFC4X3', IFC4X3_ADD1: 'IFC4X3', IFC4X3_ADD2: 'IFC4X3' }
const DWG_VERSIONS: Record<string, string> = {
  AC1015: 'AutoCAD 2000', AC1018: 'AutoCAD 2004', AC1021: 'AutoCAD 2007', AC1024: 'AutoCAD 2010', AC1027: 'AutoCAD 2013', AC1032: 'AutoCAD 2018',
} // prettier-ignore
const EXTENSION_FORMATS: Record<string, SourceFormat> = { '.ifc': 'IFC', '.dwg': 'DWG', '.dxf': 'DXF' }

export interface SourceSignature {
  format: SourceFormat
  schemaVersion: string
  description: string
}

export class SourceValidationError extends Error {
  readonly code = 'SOURCE_VALIDATION_FAILED'

  constructor(filename: string, reason: string) {
    super(`'${filename}' ${reason}`)
    this.name = 'SourceValidationError'
  }
}

const latin1 = (bytes: Uint8Array): string => Array.from(bytes, (b) => String.fromCharCode(b)).join('')
const stripBom = (text: string): string => (text.startsWith('ï»¿') ? text.slice(3) : text)

export function formatForName(filename: string): SourceFormat | null {
  const dot = filename.lastIndexOf('.')
  return dot < 0 ? null : (EXTENSION_FORMATS[filename.slice(dot).toLowerCase()] ?? null)
}

function sniff(head: string): SourceFormat | null {
  if (stripBom(head).trimStart().startsWith(STEP_MAGIC)) return 'IFC'
  if (/^AC\d{4}/.test(head)) return 'DWG'
  if (head.startsWith(BINARY_DXF_SENTINEL) || /^\s*0\s*\r?\n\s*SECTION\s*\r?\n/.test(stripBom(head))) return 'DXF'
  return null
}

function validateIfc(name: string, head: string, tail: string): SourceSignature {
  const text = stripBom(head).trimStart()
  if (!text.startsWith(STEP_MAGIC)) throw new SourceValidationError(name, `is not an ISO 10303-21 STEP physical file: it must start with '${STEP_MAGIC}'`)
  const header = /HEADER;([\s\S]*?)ENDSEC;/.exec(text)
  if (!header) throw new SourceValidationError(name, 'has no complete ISO 10303-21 HEADER; ... ENDSEC; section in its first 64 KiB')
  const body = (header[1] ?? '').toUpperCase()
  const missing = STEP_REQUIRED_ENTRIES.filter((entry) => !body.includes(entry))
  if (missing.length) throw new SourceValidationError(name, `has an incomplete STEP header: missing ${missing.join(', ')}`)
  const declared = (/FILE_SCHEMA\s*\(\s*\(\s*'([^']*)'/.exec(body)?.[1] ?? '').trim()
  const family = IFC_SCHEMAS[declared]
  if (!family) throw new SourceValidationError(name, `declares FILE_SCHEMA(('${declared}')); only IFC2X3, IFC4 and IFC4X3 (ISO 16739-1) are accepted`)
  if (!text.slice(header.index + header[0].length).includes('DATA;')) throw new SourceValidationError(name, 'has no DATA; section after its STEP header')
  if (!tail.includes(STEP_END)) throw new SourceValidationError(name, `is truncated or corrupted: the '${STEP_END}' terminator is missing`)
  return { format: 'IFC', schemaVersion: family, description: `ISO 16739-1 ${declared} (ISO 10303-21 STEP)` }
}

function validateDwg(name: string, head: string): SourceSignature {
  const version = head.slice(0, 6)
  const release = DWG_VERSIONS[version]
  if (!release) throw new SourceValidationError(name, `has DWG header ${JSON.stringify(version)}; only AC1015-AC1032 (AutoCAD 2000 to 2018 file formats) are supported`)
  return { format: 'DWG', schemaVersion: version, description: `DWG ${release} (${version})` }
}

function validateDxf(name: string, head: string, tail: string): SourceSignature {
  if (head.startsWith(BINARY_DXF_SENTINEL)) {
    if (!tail.replace(/\u0000+$/, '').endsWith('EOF')) throw new SourceValidationError(name, 'is truncated or corrupted: the binary DXF does not end with EOF')
    return { format: 'DXF', schemaVersion: 'DXF', description: 'DXF binary' }
  }
  const lines = stripBom(head).split(/\r?\n/).map((line) => line.trim())
  if (lines[0] !== '0' || lines[1] !== 'SECTION') throw new SourceValidationError(name, 'is not a valid ASCII DXF: it does not start with a 0/SECTION group')
  const ending = tail.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  if (ending.slice(-2).join('/') !== '0/EOF') throw new SourceValidationError(name, 'is truncated or corrupted: it does not end with the 0/EOF group')
  const at = lines.indexOf('$ACADVER')
  const version = at >= 0 && lines[at + 1] === '1' ? (lines[at + 2] ?? '') : ''
  return { format: 'DXF', schemaVersion: version || 'DXF', description: `DXF ASCII (${version || 'no $ACADVER'})` }
}

/** Fails fast on non-standard or corrupted files before anything is uploaded. */
export async function inspectSource(file: File): Promise<SourceSignature> {
  const expected = formatForName(file.name)
  if (!expected) throw new SourceValidationError(file.name, `is not an approved source format: only ${ALLOWED_LABEL} files are accepted`)
  if (file.size === 0) throw new SourceValidationError(file.name, 'is empty')
  const head = latin1(new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer()))
  const tail = latin1(new Uint8Array(await file.slice(Math.max(0, file.size - TAIL_BYTES)).arrayBuffer()))
  const actual = sniff(head)
  if (actual && actual !== expected) {
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
    throw new SourceValidationError(file.name, `has a ${extension} extension but its content is a ${actual} file; rename it or export the intended format`)
  }
  if (expected === 'IFC') return validateIfc(file.name, head, tail)
  if (expected === 'DWG') return validateDwg(file.name, head)
  return validateDxf(file.name, head, tail)
}
