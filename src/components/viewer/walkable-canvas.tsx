import { Canvas, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { ACESFilmicToneMapping } from 'three'
import { WebGLError } from '../../lib/viewer-errors'
import { CameraRig } from './camera-rig'
import { TowerScene } from './tower-scene'

interface WalkableCanvasProps {
  onContextLost: (error: WebGLError) => void
}

function ContextWatcher({ onContextLost }: WalkableCanvasProps) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    const handle = (event: Event) => {
      event.preventDefault()
      const detail = (event as WebGLContextEvent).statusMessage
      onContextLost(new WebGLError('context-lost', `webglcontextlost event${detail ? `: ${detail}` : ' (no status message)'}`))
    }
    canvas.addEventListener('webglcontextlost', handle)
    return () => canvas.removeEventListener('webglcontextlost', handle)
  }, [canvas, onContextLost])
  return null
}

export function WalkableCanvas({ onContextLost }: WalkableCanvasProps) {
  return (
    <Canvas
      shadows={false}
      dpr={[1, 2]}
      camera={{ position: [32, 15, 36], fov: 38, near: 0.1, far: 1200 }}
      gl={{ toneMapping: ACESFilmicToneMapping, antialias: true }}
    >
      <ContextWatcher onContextLost={onContextLost} />
      <CameraRig />
      <TowerScene />
    </Canvas>
  )
}
