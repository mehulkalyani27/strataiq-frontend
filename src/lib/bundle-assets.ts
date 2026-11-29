import { ENV } from '../config/env'

export const cdnUrl = (path: string): string => `${ENV.CDN_BASE_URL}/${path}`

export function bundleAssetUrl(manifestPath: string, file: string): string {
  const directory = manifestPath.slice(0, manifestPath.lastIndexOf('/'))
  return cdnUrl(`${directory}/${encodeURIComponent(file)}`)
}
