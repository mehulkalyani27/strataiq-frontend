import { Canvas } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { ACESFilmicToneMapping } from 'three'
import { CameraRig } from './camera-rig'
import { PavilionScene } from './pavilion-scene'

interface WalkableCanvasProps {
  onContextLost?: () => void
}

export function WalkableCanvas({ onContextLost }: WalkableCanvasProps) {
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  return (
    <Canvas
      shadows={false}
      dpr={[1, 2]}
      camera={{ position: [32, 15, 36], fov: 38, near: 0.1, far: 400 }}
      gl={{ toneMapping: ACESFilmicToneMapping, antialias: true }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          if (mounted.current) onContextLost?.()
        })
      }}
    >
      <CameraRig />
      <PavilionScene />
    </Canvas>
  )
}
