import { copyFile, mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import pkg from '../package.json' with { type: 'json' }

// Bundle for the browser explicitly so Next's server build never resolves web-ifc's Node entry.
const directory = 'public/wasm/' + pkg.dependencies['web-ifc']
await mkdir(directory, { recursive: true })
await copyFile(new URL(import.meta.resolve('web-ifc/web-ifc.wasm')), directory + '/web-ifc.wasm')
await build({
  entryPoints: ['src/engine/ifc/ifc.worker.ts'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  minify: true,
  outfile: directory + '/ifc.worker.js',
})
