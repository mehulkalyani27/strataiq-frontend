import * as THREE from 'three'

const lime = 0xbfff47
const cyan = 0x58fff8
const frame = 0xbac7cd
const steel = 0x334350
const dark = 0x162832
const white = 0xe1e8e9

// Group repeated details by geometry and material. Each storey moves as a unit.
export function createArchitecture() {
  const cube = new THREE.BoxGeometry()
  const foliage = new THREE.DodecahedronGeometry(0.5)
  const lit = new THREE.MeshLambertMaterial({ flatShading: true })
  const luminous = new THREE.MeshBasicMaterial()
  const batches: THREE.InstancedMesh[] = []
  const model = new THREE.Group()
  const floors: THREE.Group[] = []

  function section() {
    const group = new THREE.Group()
    model.add(group)
    const pieces: { matrix: THREE.Matrix4; color: number; kind: 'solid' | 'light' | 'leaf' }[] = []
    function box(x: number, y: number, z: number, w: number, h: number, d: number,
      color: number, kind: 'solid' | 'light' | 'leaf' = 'solid') {
      pieces.push({ matrix: new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z), color, kind })
    }

    function tree(x: number, y: number, z: number, size: number) {
      box(x, y + size * .34, z, .075, size * .68, .075, 0x718882)
      box(x, y + size * .75, z, size * .64, size, size * .66, 0x4b996c, 'leaf')
      box(x + size * .16, y + size * .83, z, size * .45, size * .7, size * .53, 0x8cc862, 'leaf')
    }

    function finish() {
      for (const kind of ['solid', 'light', 'leaf'] as const) {
        const subset = pieces.filter(piece => piece.kind === kind)
        if (!subset.length) continue
        const mesh = new THREE.InstancedMesh(kind === 'leaf' ? foliage : cube,
          kind === 'light' ? luminous : lit, subset.length)
        subset.forEach(({ matrix, color }, i) => {
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, new THREE.Color(color))
        })
        group.add(mesh)
        batches.push(mesh)
      }
      return group
    }
    return { box, tree, finish }
  }

  const site = section()
  site.box(0, -.23, 0, 8.8, .25, 6.5, steel)
  site.box(0, -.09, 0, 8.84, .06, 6.54, cyan, 'light')
  site.box(0, -.025, 0, 8.9, .1, 6.6, 0x63747e)
  for (let i = 0; i < 4; i++) {
    site.box(-.5, .04 + i * .045, 3.04 - i * .17, 2.1, .06, .18, frame)
  }
  for (const side of [-1, 1]) {
    site.box(3.91 * side, .08, -.2, .77, .16, 5.5, dark)
    site.box(3.91 * side, .16, -.2, .69, .06, 5.35, 0x387b5c)
    for (const [z, size] of [[-2.1, 1.18], [-1.25, .73], [1.48, .94], [2.12, .58]]) {
      site.tree(side * 3.91, .19, z, side === -1 ? size * 1.2 : size)
    }
    for (const end of [-1, 1]) {
      site.box(3.99 * side, .05, 2.94 * end, .43, .05, .07, lime, 'light')
    }
  }
  site.finish()

  const pitch = 1.45
  for (let level = 0; level < 3; level++) {
    const { box, tree, finish } = section()
    const shift = [0, .24, -.32][level]
    const width = level === 2 ? 5.6 : 6.05
    box(shift, .1, 0, 6.76, .18, 4.86, white)
    box(shift, .2, 0, 6.77, .05, 4.87, level === 1 ? cyan : lime, 'light')
    box(shift, .24, 0, 6.55, .045, 4.65, steel)
    box(shift, .82, 0, width - .04, 1.14, 3.85, dark)

    // Alternate glazing, recessed spandrels, and vertical fins on all four elevations.
    for (const side of [-1, 1]) {
      const z = side * 1.96
      for (let i = 0; i < 12; i++) {
        const x = shift + width * ((i + .5) / 12 - .5)
        const color = [0x224e60, 0x397686, 0x1d3c50, 0x2a5d72][(i * 3 + level) % 4]
        box(x, .8, z, width / 12 - .02, 1.05, .07, color)
        box(x, 1.22, z + side * .04, width / 12, .24, .04, dark)
        box(x, 1.12, z + side * .068, width / 12 - .1, .03, .03, cyan, 'light')
        box(x - width / 24, .82, z + side * .07, .045, 1.21, .09, steel)
      }
      for (let i = 0; i < 8; i++) {
        const x = shift + side * width / 2
        const depth = (i - 3.5) * .49
        box(x, .8, depth, .06, 1.06, .46, i % 3 ? 0x2b6173 : 0x194356)
        box(x + side * .045, .82, depth - .245, .08, 1.2, .04, frame)
      }
      for (let i = 0; i < 7; i++) {
        const x = shift + (level === 1 ? 1 : -1) * (width / 2 - .1 - i * .14)
        box(x, .84, side * 2.14, .07, 1.18, .22, frame)
      }
      for (const end of [-1, 1]) {
        box(shift + end * (width / 2 + .08), .83, side * 2.14, .14, 1.23, .16, white)
      }
    }
    box(shift, 1.4, 0, 6.45, .11, 4.6, steel)
    if (level === 0) {
      box(-.5, .81, 2.08, 1.3, 1.12, .12, 0x70c6cf)
      box(-.5, .8, 2.16, .055, 1.14, .06, dark)
      box(-.5, 1.37, 2.45, 2.08, .09, 1, white)
    } else {
      box(shift + .2, .42, 2.23, 2.4, .3, .28, frame)
      for (let i = 0; i < 7; i++) box(shift - .8 + i * .33, .59, 2.23, .48, .33, .35, 0x80c758, 'leaf')
    }
    if (level < 2) {
      // Recessed plans become visible between the floors in the exploded view.
      const plan = (x: number, z: number, width: number, depth: number) =>
        box(shift + x, 1.47, z, width, .024, depth, 0x86cacc, 'light')
      for (const side of [-1, 1]) {
        plan(0, 1.79 * side, 5.75, .045)
        plan(2.86 * side, 0, .045, 3.61)
        plan(1.06 * side, -.91, .045, 1.76)
        plan(2.33 * side, -.05, 1.04, .045)
        plan(1.05 * side, 1.19, .045, 1.19)
      }
      const stair = level === 0 ? -1.86 : 1.86
      for (let i = 0; i < 8; i++) plan(stair, .5 + i * .15, .95, .05)
      plan(-.42, -.05, 1.26, .045)
    }
    if (level === 2) {
      box(shift, 1.53, 0, 6.76, .19, 4.86, white)
      box(shift, 1.64, 0, 6.78, .05, 4.88, lime, 'light')
      box(shift, 1.7, 0, 6.48, .09, 4.57, 0x738997)
      // Rooftop service core, solar array and planted terrace.
      box(-1.78, 2, -.55, 2.1, .55, 1.62, frame)
      box(-1.78, 2.32, -.55, 2.22, .12, 1.75, white)
      for (let i = 0; i < 7; i++) box(-2.43 + i * .22, 2.4, -.56, .11, .06, 1, steel)
      box(.98, 1.84, -.42, 2.92, .15, 2.45, frame)
      for (let x = 0; x < 5; x++) for (let z = 0; z < 3; z++) {
        box(-.12 + x * .55, 1.94, -1.18 + z * .76, .5, .08, .7, 0x15394b)
      }
      box(-1.35, 1.83, 1.5, 3.85, .18, .93, dark)
      for (const [x, h] of [[-2.72, .82], [-2.04, .54], [-.12, .65]]) tree(x, 1.91, 1.5, h)
    }
    floors.push(finish())
  }

  function separate(amount: number) {
    floors.forEach((floor, i) => { floor.position.y = i * (pitch + amount) })
  }

  return {
    model, separate,
    dispose() {
      batches.forEach(mesh => mesh.dispose())
      cube.dispose()
      foliage.dispose()
      lit.dispose()
      luminous.dispose()
    },
  }
}
