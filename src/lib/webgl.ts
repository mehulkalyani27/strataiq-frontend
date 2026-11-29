import { WebGLError } from './viewer-errors'

export function probeWebgl(): WebGLError | null {
  const canvas = document.createElement('canvas')
  let context: WebGL2RenderingContext | null = null
  try {
    context = canvas.getContext('webgl2')
  } catch (error) {
    return new WebGLError('creation', error instanceof Error ? error.message : String(error))
  }
  if (!context) return new WebGLError('creation', 'canvas.getContext("webgl2") returned null (GPU blocked, disabled or out of contexts)')
  context.getExtension('WEBGL_lose_context')?.loseContext()
  return null
}
