import { ContactShadows, Grid } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BoxGeometry, Color, DoubleSide, EdgesGeometry, LineBasicMaterial, MeshStandardMaterial, type Group, type Mesh } from 'three'
import { WebGLError } from '../../lib/viewer-errors'
import { probeWebgl } from '../../lib/webgl'
import { ErrorBoundary } from '../layout/error-boundary'
import { ErrorPanel } from '../ui/error-panel'

const FLOORS = 18
const FLOOR_PITCH = 0.64
const GLASS_HEIGHT = 0.5
const BUILD_STAGGER_S = 0.11
const BUILD_SPEED = 1.1
const SCAN_PERIOD_S = 5
const FROZEN_TIME_S = 9

const smooth = (x: number) => x * x * (3 - 2 * x)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

function usePrefersReducedMotion(): boolean {
  return useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
}

/** A parametric glass tower that builds floor by floor, twists gently and is swept by a scanning light band. */
function Tower({ reduced }: { reduced: boolean }) {
  const root = useRef<Group>(null)
  const floors = useRef<(Group | null)[]>([])
  const scan = useRef<Mesh>(null)
  const ripple = useRef<Mesh>(null)

  const resources = useMemo(() => {
    const glassGeometry = new BoxGeometry(3.3, GLASS_HEIGHT, 2.3)
    const slabGeometry = new BoxGeometry(3.5, 0.1, 2.5)
    const edgeGeometry = new EdgesGeometry(glassGeometry)
    const tints = Array.from({ length: FLOORS }, (_, i) => new Color().setHSL((0.6 + (i / FLOORS) * 0.38) % 1, 0.9, 0.56))
    const glass = tints.map(
      (tint) => new MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.12, transparent: true, opacity: 0.3, roughness: 0.1, metalness: 0.2, side: DoubleSide, depthWrite: false }),
    )
    const edges = tints.map((tint) => new LineBasicMaterial({ color: tint.clone().multiplyScalar(0.75), toneMapped: false }))
    const slab = new MeshStandardMaterial({ color: '#f4f6ff', roughness: 0.35, metalness: 0.1 })
    const core = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })
    const scanMaterial = new MeshStandardMaterial({ color: '#7c4dff', emissive: '#7c4dff', emissiveIntensity: 1.4, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false })
    return { glassGeometry, slabGeometry, edgeGeometry, glass, edges, slab, core, scanMaterial }
  }, [])

  useEffect(
    () => () => {
      const { glassGeometry, slabGeometry, edgeGeometry, glass, edges, slab, core, scanMaterial } = resources
      ;[glassGeometry, slabGeometry, edgeGeometry, slab, core, scanMaterial, ...glass, ...edges].forEach((item) => item.dispose())
    },
    [resources],
  )

  useFrame((state) => {
    const t = reduced ? FROZEN_TIME_S : state.clock.elapsedTime
    if (root.current) root.current.rotation.y = -0.55 + t * 0.12 + (reduced ? 0 : state.pointer.x * 0.35)
    const height = FLOORS * FLOOR_PITCH
    const sweep = ((t % SCAN_PERIOD_S) / SCAN_PERIOD_S) * (height + 1.5) - 0.5
    floors.current.forEach((floor, i) => {
      if (!floor) return
      const grow = smooth(clamp01(t * BUILD_SPEED - i * BUILD_STAGGER_S))
      floor.scale.set(1, Math.max(grow, 0.001), 1)
      floor.position.y = i * FLOOR_PITCH
      floor.rotation.y = Math.sin(t * 0.45) * 0.045 * i
      const near = Math.max(0, 1 - Math.abs(i * FLOOR_PITCH - sweep) / 1.1)
      resources.glass[i]!.emissiveIntensity = 0.06 + near * 1.3
      resources.glass[i]!.opacity = 0.3 + near * 0.35
    })
    if (scan.current) {
      scan.current.position.y = sweep
      scan.current.rotation.y = -t * 0.3
    }
    if (ripple.current) {
      const k = (t * 0.5) % 1
      ripple.current.scale.setScalar(1 + k * 3.2)
      ;(ripple.current.material as MeshStandardMaterial).opacity = (1 - k) * 0.5
    }
  })

  return (
    <group ref={root}>
      {Array.from({ length: FLOORS }, (_, i) => (
        <group key={i} ref={(node) => { floors.current[i] = node }}>
          <mesh geometry={resources.glassGeometry} material={resources.glass[i]} position={[0, GLASS_HEIGHT / 2 + 0.06, 0]} />
          <lineSegments geometry={resources.edgeGeometry} material={resources.edges[i]} position={[0, GLASS_HEIGHT / 2 + 0.06, 0]} />
          <mesh geometry={resources.slabGeometry} material={resources.slab} />
        </group>
      ))}
      <mesh position={[0, (FLOORS * FLOOR_PITCH) / 2, 0]} material={resources.core}>
        <boxGeometry args={[0.5, FLOORS * FLOOR_PITCH, 0.5]} />
      </mesh>
      <mesh ref={scan} material={resources.scanMaterial} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.45, 64]} />
      </mesh>
      <mesh ref={ripple} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[2.1, 2.2, 64]} />
        <meshStandardMaterial color="#2f6bff" emissive="#2f6bff" emissiveIntensity={1} transparent opacity={0.5} side={DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  )
}

function CameraRig() {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    camera.lookAt(0, (FLOORS * FLOOR_PITCH) / 2 - 1.5, 0)
  }, [camera])
  return null
}

function Stage({ onContextLost }: { onContextLost: (error: WebGLError) => void }) {
  const reduced = usePrefersReducedMotion()
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [12.5, 9.5, 15.5], fov: 30 }}
      gl={{ alpha: true, antialias: true }}
      onCreated={({ gl }) => {
        gl.setClearColor(0xffffff, 0)
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          onContextLost(new WebGLError('context-lost', 'The browser reclaimed the GPU context for the hero render'))
        })
      }}
    >
      <CameraRig />
      <ambientLight intensity={1.3} />
      <directionalLight position={[6, 12, 6]} intensity={2.2} color="#ffffff" />
      <pointLight position={[-6, 4, -4]} intensity={40} color="#7c4dff" />
      <pointLight position={[6, 2, 6]} intensity={30} color="#12b8d6" />
      <Tower reduced={reduced} />
      <Grid position={[0, -0.01, 0]} args={[30, 30]} cellSize={0.8} cellThickness={0.6} cellColor="#cfd6ff" sectionSize={4} sectionThickness={1} sectionColor="#9aa7ff" fadeDistance={22} fadeStrength={1.6} infiniteGrid />
      <ContactShadows position={[0, 0, 0]} scale={14} blur={2.8} opacity={0.35} far={6} color="#4b3bd0" frames={1} />
    </Canvas>
  )
}

/** The portal's showpiece: a real-time WebGL render, not an image. A GPU failure is shown, never hidden. */
export function HeroRender({ className = '' }: { className?: string }) {
  const [attempt, setAttempt] = useState(0)
  const [lost, setLost] = useState<WebGLError | null>(null)
  const unsupported = useMemo(() => probeWebgl(), [attempt])
  const retry = useCallback(() => {
    setLost(null)
    setAttempt((value) => value + 1)
  }, [])

  const failure = unsupported ?? lost
  if (failure) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <ErrorPanel title="3D render unavailable" error={failure} onRetry={retry} className="w-full max-w-md" />
      </div>
    )
  }
  return (
    <div className={`relative ${className}`}>
      <ErrorBoundary>
        <Stage key={attempt} onContextLost={setLost} />
      </ErrorBoundary>
      <p className="eyebrow pointer-events-none absolute bottom-3 end-3 flex items-center gap-2 rounded-full bg-white/80 px-3 py-1">
        <span className="h-1.5 w-1.5 rounded-full bg-patina live-dot" />
        Real-time WebGL render
      </p>
    </div>
  )
}
