import type { NextConfig } from 'next'

const config: NextConfig = {
  devIndicators: false,
  // The build order service in ../strataiq-backend.
  rewrites: async () => [{ source: '/api/:path*', destination: 'http://127.0.0.1:4000/api/:path*' }],
}
export default config
