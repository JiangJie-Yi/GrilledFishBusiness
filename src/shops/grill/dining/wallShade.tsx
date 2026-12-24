// What hangs on the wall by the way in stands off it (item 1880, the owner's 「更細緻、自然、真實些」): each piece's soft shade on the wall or the cork
// under it, falling a little below it as the lamps have it, and the glass over the framed photographs, which gives back the room's light as it's
// walked past. The room's lamps cast no shadows of their own here, so everything on it lay flat as if printed on the plaster. All the shades one
// draw, all the glass one: each piece carries an empty frame where its own goes (WallShade, WallGlass), the two meshes made from where those are.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { reflectStudio } from '@/scene/render/studio'
import { getEdit } from '@/shops/grill/edit'

/** a piece's shade: how wide and tall the piece is, how soft its edge (half in under it, half out past it), its faint picture (paper on cork) or its
 * deep one (a frame off the wall); a pane of glass: its size */
type Mark = { kind: 'shade'; w: number; h: number; soft: number; faint: boolean } | { kind: 'glass'; w: number; h: number }
const MARKS = new Map<THREE.Group, Mark>()
const CHANGED = { n: 0 }

function useMark(mark: Mark) {
  const ref = useRef<THREE.Group>(null)
  const { kind, w, h } = mark, soft = mark.kind === 'shade' ? mark.soft : 0, faint = mark.kind === 'shade' && mark.faint
  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    MARKS.set(g, kind === 'shade' ? { kind, w, h, soft, faint } : { kind, w, h })
    CHANGED.n++
    return () => { MARKS.delete(g); CHANGED.n++ }
  }, [kind, w, h, soft, faint])
  return ref
}
/** the shade under a piece `w` by `h`, at its middle (its frame: y up, z along the wall), as far out from the wall as it's put; `drop` how far it falls
 * below it */
export function WallShade({ x = 0, w, h, soft = 0.012, drop = 0.005, side = 0.0015, faint = false }: { x?: number; w: number; h: number; soft?: number; drop?: number; side?: number; faint?: boolean }) {
  return <group ref={useMark({ kind: 'shade', w, h, soft, faint })} position={[x, -drop, side]} />
}
/** the glass over a framed photograph, `x` out from the wall */
export function WallGlass({ x, w, h }: { x: number; w: number; h: number }) {
  return <group ref={useMark({ kind: 'glass', w, h })} position-x={x} />
}

/** the shades' picture: two soft squares side by side, the deep one and the faint one, black, gone to nothing at their edges */
const SOFT = (() => {
  if (typeof document === 'undefined') return null
  const n = 64, c = document.createElement('canvas')
  c.width = n * 2; c.height = n
  const g = c.getContext('2d')!, img = g.createImageData(n * 2, n)
  const edge = (i: number) => { const t = Math.min(1, Math.min(i + 0.5, n - i - 0.5) / (n * 0.44)); return t * t * (3 - 2 * t) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n * 2; x++) {
    // (round at its corners: the two edges' falls together)
    img.data[(y * n * 2 + x) * 4 + 3] = Math.round(255 * (x < n ? 0.6 : 0.4) * edge(x % n) * edge(y))
  }
  g.putImageData(img, 0, 0)
  return new THREE.CanvasTexture(c)
})()
// (no polygon offset: seen aslant it brought a note's shade out over the note itself; each lies clear of what's under it and over it by its place)
const SHADE_MAT = new THREE.MeshBasicMaterial({ map: SOFT, transparent: true, depthWrite: false })
SHADE_MAT.name = 'WallShade'
// (the glass: as the water jug's gloss is made (decor/waterJugLook's JUG_GLOSS), its program with it: what it gives back of the shop's lights added over
// the print; fainter, a sheet of glass seen square on)
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: '#4c5055', metalness: 1, roughness: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 0.14 })
GLASS_MAT.name = 'WallGlass'
reflectStudio(GLASS_MAT)

const TO = new THREE.Matrix4(), AT = new THREE.Matrix4(), V = new THREE.Vector3()
/** the shape of all the marks of a kind, in `into`'s frame: a shade nine faces (its edges' softness its own at any size), a pane one */
function markGeometry(kind: Mark['kind'], into: THREE.Object3D, geo: THREE.BufferGeometry) {
  into.updateWorldMatrix(true, false)
  TO.copy(into.matrixWorld).invert()
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (const [g, m] of MARKS) {
    if (m.kind !== kind) continue
    g.updateWorldMatrix(true, false)
    AT.multiplyMatrices(TO, g.matrixWorld)
    const s = m.kind === 'shade' ? m.soft : 0, u0 = m.kind === 'shade' && m.faint ? 0.5 : 0
    const along = m.kind === 'shade' ? [-m.w / 2 - s, -m.w / 2 + s, m.w / 2 - s, m.w / 2 + s] : [-m.w / 2, m.w / 2]
    const up = m.kind === 'shade' ? [-m.h / 2 - s, -m.h / 2 + s, m.h / 2 - s, m.h / 2 + s] : [-m.h / 2, m.h / 2]
    const n = along.length, b = pos.length / 3, t = n === 4 ? [0.01, 0.46, 0.54, 0.99] : [0, 1]
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      pos.push(...V.set(0, up[j], along[i]).applyMatrix4(AT).toArray())
      uv.push(u0 + t[i] / 2, t[j])
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = b + j * n + i
      idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
}
/** the two draws: made as the pieces are in, and again as one comes or goes, or is moved in the editor */
export function WallMarks() {
  const shade = useRef<THREE.Mesh>(null), glass = useRef<THREE.Mesh>(null)
  const st = useRef({ n: -1, due: -1, more: 0, edit: false })
  useFrame(() => {
    // (made as what's hung changes, and once more a second later, its places in the editor's store being in by then; three times a second while the
    // editor's on, and once as it's left)
    const s = st.current, on = getEdit().on
    if (s.n !== CHANGED.n) { s.n = CHANGED.n; s.due = 0; s.more = 1 } else if ((on || s.edit) && s.due < 0) s.due = 20
    s.edit = on
    if (s.due < 0 || s.due-- > 0) return
    if (shade.current) markGeometry('shade', shade.current, shade.current.geometry)
    if (glass.current) markGeometry('glass', glass.current, glass.current.geometry)
    s.due = s.more-- > 0 ? 60 : -1
  })
  useEffect(() => {
    const own = [shade.current?.geometry, glass.current?.geometry]
    return () => own.forEach((g) => g?.dispose())
  }, [])
  return (
    <>
      <mesh ref={shade} name="wall-shade" material={SHADE_MAT} raycast={NO_HIT} userData-proxy><bufferGeometry /></mesh>
      <mesh ref={glass} name="wall-glass" material={GLASS_MAT} raycast={NO_HIT} renderOrder={1} userData-proxy><bufferGeometry /></mesh>
    </>
  )
}
const NO_HIT = () => null
