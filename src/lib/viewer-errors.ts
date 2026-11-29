export class ModelLoadError extends Error {
  constructor(
    readonly url: string,
    readonly reason: string,
  ) {
    super(`scene.glb failed to load from ${url}: ${reason}`)
    this.name = 'ModelLoadError'
  }
}

export class ModelMissingError extends Error {
  constructor(
    readonly asset: string,
    readonly floors: readonly number[],
    readonly templateIds: readonly string[],
  ) {
    super(`Template manifest has no "${asset}" asset`)
    this.name = 'ModelMissingError'
  }
}

export class WebGLError extends Error {
  constructor(
    readonly phase: 'creation' | 'context-lost',
    readonly detail: string,
  ) {
    super(phase === 'creation' ? 'WebGL context could not be created' : 'WebGL context was lost')
    this.name = 'WebGLError'
  }
}
