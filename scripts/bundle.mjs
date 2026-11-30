import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const TEST_ENV = {
  VITE_API_BASE_URL: 'http://api.test',
  VITE_CDN_BASE_URL: 'http://api.test/storage',
  VITE_TENANT_ID: '00000000-0000-0000-0000-000000000001',
}

/** Bundles one TypeScript module for Node so tests run against the real source with no extra test runner. */
export async function importSource(entry) {
  const directory = mkdtempSync(join(tmpdir(), 'strataiq-test-'))
  const outfile = join(directory, 'module.mjs')
  await build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'silent',
    define: { 'import.meta.env': JSON.stringify(TEST_ENV) },
  })
  try {
    return await import(pathToFileURL(outfile).href)
  } finally {
    rmSync(directory, { recursive: true })
  }
}
