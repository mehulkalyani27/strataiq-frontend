import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { HalfFloatType, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { useSceneStore } from '../../store/scene-store'
import type { LightingSpec } from '../../types/contracts'

const MSAA_SAMPLES = 4
const SLOW_FRAME_SECONDS = 1 / 24
const SAMPLE_FRAMES = 90
const RENDER_PRIORITY = 1

function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
}

/** Why ambient occlusion should not run on this device, or null; `?ao=on` forces it for testing. */
function unsuitableReason(gl: WebGLRenderingContext | WebGL2RenderingContext): string | null {
  if (new URLSearchParams(location.search).get('ao') === 'on') return null
  if (new URLSearchParams(location.search).get('ao') === 'off') return 'turned off in the address'
  if (/swiftshader|llvmpipe|software/i.test(gpuName(gl))) return 'software rendering'
  if (matchMedia('(pointer: coarse)').matches) return 'touch device'
  return null
}

function ComposerPass({ spec, onSlow }: { spec: LightingSpec['ao']; onSlow: () => void }) {
  const { gl, scene, camera, size } = useThree()
  const frames = useRef({ count: 0, total: 0 })
  const forced = new URLSearchParams(location.search).get('ao') === 'on'

  const composer = useMemo(() => {
    const target = new WebGLRenderTarget(size.width, size.height, { type: HalfFloatType, samples: MSAA_SAMPLES })
    const chain = new EffectComposer(gl, target)
    chain.setPixelRatio(gl.getPixelRatio())
    chain.setSize(size.width, size.height)
    chain.addPass(new RenderPass(scene, camera))
    const occlusion = new GTAOPass(scene, camera, size.width, size.height)
    occlusion.output = GTAOPass.OUTPUT.Default
    occlusion.updateGtaoMaterial({ radius: spec.radius, distanceExponent: 1, thickness: 1, scale: spec.intensity, samples: 16, distanceFallOff: 1, screenSpaceRadius: false })
    occlusion.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, radiusExponent: 1, rings: 2, samples: 16 })
    chain.addPass(occlusion)
    chain.addPass(new OutputPass())
    return chain
    // eslint-disable-next-line react-hooks/exhaustive-deps -- size changes are applied below, not by rebuilding
  }, [gl, scene, camera, spec.radius, spec.intensity])

  useEffect(() => composer.setSize(size.width, size.height), [composer, size.width, size.height])
  useEffect(() => () => composer.dispose(), [composer])

  useFrame((_, delta) => {
    composer.render(delta)
    if (forced) return
    frames.current.count += 1
    frames.current.total += delta
    if (frames.current.count >= SAMPLE_FRAMES) {
      if (frames.current.total / frames.current.count > SLOW_FRAME_SECONDS) onSlow()
      frames.current = { count: 0, total: 0 }
    }
  }, RENDER_PRIORITY)
  return null
}

/** Ambient occlusion for walk mode. Turning it off is always announced, never silent. */
export function AmbientOcclusion({ spec }: { spec: LightingSpec['ao'] }) {
  const gl = useThree((state) => state.gl)
  const note = useSceneStore((state) => state.qualityNote)
  const setQualityNote = useSceneStore((state) => state.setQualityNote)
  const reason = useMemo(() => unsuitableReason(gl.getContext()), [gl])

  useEffect(() => {
    setQualityNote(reason ? `Ambient occlusion off (${reason})` : null)
    return () => setQualityNote(null)
  }, [reason, setQualityNote])

  if (reason || note?.includes('low frame rate')) return null
  return <ComposerPass spec={spec} onSlow={() => setQualityNote('Ambient occlusion off (low frame rate)')} />
}
