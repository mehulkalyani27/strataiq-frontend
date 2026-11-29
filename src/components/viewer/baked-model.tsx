import { useGLTF } from '@react-three/drei'
import { Component, useEffect, useMemo, type ReactNode } from 'react'
import { Mesh, MeshBasicMaterial, Texture, type Material, type Object3D } from 'three'
import { ModelLoadError } from '../../lib/viewer-errors'

interface BakedModelProps {
  url: string
  showCeilings: boolean
}

const GLASS_OPACITY = 0.3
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

/** The generated `scene.glb`: lighting is baked into vertex colours, so it renders unlit and matches the WebView. */
export function BakedModel({ url, showCeilings }: BakedModelProps) {
  const { scene } = useGLTF(url)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const glass = node.name.startsWith('glass_')
      node.material = new MeshBasicMaterial({ vertexColors: true, transparent: glass, opacity: glass ? GLASS_OPACITY : 1, depthWrite: !glass })
      if (node.name.startsWith('pick_')) node.visible = false
    })
    return clone
  }, [scene])

  useEffect(
    () => () =>
      model.traverse((node) => {
        if (node instanceof Mesh) (node.material as Material).dispose()
      }),
    [model],
  )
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
