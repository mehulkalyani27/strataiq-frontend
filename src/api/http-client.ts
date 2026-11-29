import type { ZodType } from 'zod'
import { ENV } from '../config/env'
import { ApiError, ContractError } from './api-error'

const API_PREFIX = '/api/v1'

export const apiUrl = (path: string): string => `${ENV.API_BASE_URL}${API_PREFIX}${path}`

async function send(url: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch (error) {
    if (init.signal?.aborted) throw error
    const reason = error instanceof Error ? error.message : String(error)
    throw new ApiError(0, url, `No response (network error, CORS or server down): ${reason}`)
  }
  if (response.ok) return response
  let code: string | null = null
  let message = `Request failed with status ${response.status}`
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null) {
      const fields = body as { code?: unknown; message?: unknown }
      if (typeof fields.code === 'string') code = fields.code
      if (typeof fields.message === 'string') message = fields.message
    }
  } catch {
    /* body was not the standard {code, message} error envelope */
  }
  throw new ApiError(response.status, url, message, code)
}

async function parseJson<T>(response: Response, url: string, schema: ZodType<T>): Promise<T> {
  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new ApiError(response.status, url, 'Response body is not valid JSON')
  }
  const result = schema.safeParse(body)
  if (!result.success) throw new ContractError(url, result.error.issues)
  return result.data
}

export async function fetchJson<T>(url: string, schema: ZodType<T>, init: RequestInit = {}): Promise<T> {
  return parseJson(await send(url, init), url, schema)
}

export async function fetchText(url: string, signal?: AbortSignal): Promise<string> {
  return (await send(url, { signal })).text()
}

export function requestJson<T>(path: string, schema: ZodType<T>, init: RequestInit = {}): Promise<T> {
  return fetchJson(apiUrl(path), schema, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-tenant-id': ENV.TENANT_ID, ...init.headers },
  })
}

export function requestForm<T>(path: string, body: FormData, schema: ZodType<T>): Promise<T> {
  return fetchJson(apiUrl(path), schema, { method: 'POST', body, headers: { 'x-tenant-id': ENV.TENANT_ID } })
}

export async function checkHealth(signal?: AbortSignal): Promise<void> {
  await send(`${ENV.API_BASE_URL}/health`, { signal })
}
