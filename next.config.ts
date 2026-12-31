import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

const config = (phase: string): NextConfig => ({
  devIndicators: false,
  // The backend serves the exported site itself, so only development needs to forward requests.
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
      rewrites: async () => [{ source: '/api/:path*', destination: 'http://127.0.0.1:4000/api/:path*' }],
      // The backend's own limit. Next cuts forwarded requests off at 10 MB by default.
      experimental: { proxyClientMaxBodySize: '64mb' },
    }
    : { output: 'export' }),
})
export default config
