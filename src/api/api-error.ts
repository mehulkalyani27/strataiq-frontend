import type { ZodIssue } from 'zod'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    message: string,
    readonly code: string | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export class ContractError extends Error {
  constructor(
    readonly url: string,
    readonly issues: readonly ZodIssue[],
  ) {
    super(`Response from ${url} does not match the expected contract`)
    this.name = 'ContractError'
  }
}

export class TemplateManifestError extends Error {
  constructor(
    readonly manifestUrl: string,
    override readonly cause: unknown,
  ) {
    super(`Template manifest could not be loaded from ${manifestUrl}`)
    this.name = 'TemplateManifestError'
  }
}
