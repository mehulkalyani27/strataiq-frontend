import * as THREE from 'three'

export class SceneController {
  private renderer: THREE.WebGLRenderer | null = null
  private readonly scene = new THREE.Scene()

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault()
  }

  private readonly handleContextRestored = (): void => {
    this.bindLightmap(null)
  }

  attach(canvas: HTMLCanvasElement): void {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.shadowMap.enabled = false
    canvas.addEventListener('webglcontextlost', this.handleContextLost)
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored)
  }

  bindLightmap(lightmap: THREE.Texture | null): void {
    void lightmap
  }

  dispose(): void {
    const canvas = this.renderer?.domElement
    canvas?.removeEventListener('webglcontextlost', this.handleContextLost)
    canvas?.removeEventListener('webglcontextrestored', this.handleContextRestored)
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      const materials: THREE.Material[] = Array.isArray(object.material)
        ? object.material
        : [object.material]
      materials.forEach((material) => material.dispose())
    })
    this.renderer?.dispose()
    this.renderer = null
  }
}
