import { useGLTF } from '@react-three/drei'
import { Component, useEffect, useMemo, type ReactNode } from 'react'
import { Mesh, MeshStandardMaterial, Texture, type Material, type Object3D } from 'three'
import { ModelLoadError } from '../../lib/viewer-errors'

interface SceneModelProps {
  url: string
  /** The storey's GLB node; the model is placed by its floor, so the node's own elevation is dropped. */
  node: string
  showCeilings: boolean
}

const GLASS_OPACITY = 0.28
const GLASS_ROUGHNESS = 0.05
const SHADOWED_PREFIXES = ['wall_', 'floor_', 'ceiling_', 'furn_'] as const
const modelUsers = new Map<string, number>()
const pendingRelease = new Map<string, ReturnType<typeof setTimeout>>()

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) if (value instanceof Texture) value.dispose()
  material.dispose()
}

function disposeResources(root: Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    node.geometry.dispose()
    const materials: Material[] = Array.isArray(node.material) ? node.material : [node.material]
    materials.forEach(disposeMaterial)
  })
}

/** Instances share one cached glTF; its GPU resources and loader cache entry go only when the last instance unmounts. */
function useModelLifetime(url: string, source: Object3D): void {
  useEffect(() => {
    clearTimeout(pendingRelease.get(url))
    pendingRelease.delete(url)
    modelUsers.set(url, (modelUsers.get(url) ?? 0) + 1)
    return () => {
      const remaining = (modelUsers.get(url) ?? 1) - 1
      modelUsers.set(url, remaining)
      if (remaining > 0) return
      pendingRelease.set(
        url,
        setTimeout(() => {
          modelUsers.delete(url)
          pendingRelease.delete(url)
          disposeResources(source)
          useGLTF.clear(url)
        }, 0),
      )
    }
  }, [url, source])
}

/** The generated `scene.glb`: PBR materials as authored, lit and shadowed by the scene lights like the WebView. */
export function SceneModel({ url, node, showCeilings }: SceneModelProps) {
  const { scene } = useGLTF(url)
  const model = useMemo(() => {
    const storey = scene.getObjectByName(node)
    if (!storey) throw new ModelLoadError(url, `the model has no storey node ${node}`)
    const clone = storey.clone(true)
    clone.position.set(0, 0, 0)
    clone.traverse((node) => {
      if (!(node instanceof Mesh)) return
      if (node.name.startsWith('pick_')) {
        node.visible = false
      } else if (node.name.startsWith('glass_')) {
        const glass = node.material as MeshStandardMaterial
        Object.assign(glass, { transparent: true, opacity: GLASS_OPACITY, depthWrite: false, roughness: GLASS_ROUGHNESS })
        node.castShadow = false
        node.receiveShadow = false
      } else if (SHADOWED_PREFIXES.some((prefix) => node.name.startsWith(prefix))) {
        node.castShadow = true
        node.receiveShadow = true
      }
    })
    return clone
  }, [scene, node, url])

  useModelLifetime(url, scene)
  useEffect(() => {
    model.traverse((node) => {
      if (node.name.startsWith('ceiling_')) node.visible = showCeilings
    })
  }, [model, showCeilings])
  return <primitive object={model} />
}

interface BoundaryProps {
  url: string
  children: ReactNode
}

/** Re-throws the loader failure with the model URL attached so the viewer error panel can name it. */
export class ModelErrorBoundary extends Component<BoundaryProps, { error: unknown }> {
  state = { error: null as unknown }

  static getDerivedStateFromError(error: unknown) {
    return { error: error ?? new Error('unknown loader error') }
  }

  render() {
    const { error } = this.state
    if (error) throw new ModelLoadError(this.props.url, error instanceof Error ? error.message : String(error))
    return this.props.children
  }
}
