import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

const config = (phase: string): NextConfig => ({
  devIndicators: false,
  // The backend serves the exported site itself, so only development needs to forward requests.
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? { rewrites: async () => [{ source: '/api/:path*', destination: 'http://127.0.0.1:4000/api/:path*' }] }
    : { output: 'export' }),
})
export default config
