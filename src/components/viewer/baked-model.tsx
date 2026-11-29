import { useGLTF } from '@react-three/drei'
import { Component, useMemo, type ReactNode } from 'react'
import { Mesh, MeshBasicMaterial } from 'three'

interface BakedModelProps {
  url: string
  showCeilings: boolean
}

const GLASS_OPACITY = 0.3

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
  useMemo(() => {
    model.traverse((node) => {
      if (node.name.startsWith('ceiling_')) node.visible = showCeilings
    })
  }, [model, showCeilings])
  return <primitive object={model} />
}

interface BoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

export class ModelBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
