import { ENV } from '../config/env'

export function bundleAssetUrl(manifestPath: string, file: string): string {
  const directory = manifestPath.slice(0, manifestPath.lastIndexOf('/'))
  return `${ENV.CDN_BASE_URL}/${directory}/${encodeURIComponent(file)}`
}
