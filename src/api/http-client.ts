import type { ZodType } from 'zod'
import { ENV } from '../config/env'
import { ApiError } from './api-error'

const API_PREFIX = '/api/v1'

export async function requestJson<T>(
  path: string,
  responseSchema: ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${ENV.API_BASE_URL}${API_PREFIX}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  })
  if (!response.ok) {
    throw new ApiError(response.status, path, `Request failed with status ${response.status}`)
  }
  return responseSchema.parse(await response.json())
}
