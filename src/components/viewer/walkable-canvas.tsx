import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping } from 'three'
import { CameraRig } from './camera-rig'

interface WalkableCanvasProps {
  onContextLost?: () => void
}

export function WalkableCanvas({ onContextLost }: WalkableCanvasProps) {
  return (
    <Canvas
      shadows={false}
      gl={{ toneMapping: ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', () => onContextLost?.())
      }}
    >
      <CameraRig />
    </Canvas>
  )
}
