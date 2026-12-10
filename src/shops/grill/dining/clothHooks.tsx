import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { NO_RAY } from '@/scene/interact/pickable'
import { CLOTH_MAT } from '@/scene/props/clothShapes'
import { CLOTH_HOOKS, CLOTH_RACK, HOOKS, PEGS } from '@/shops/grill/guestbar/cloths'
import { nameOver } from '@/shops/grill/bar'
import { canvasTex } from './base'

/**
 * The cloths' hooks (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」, a ring round the stock
 * room's far end wall over the sweeping things): a cedar board on the dark panelling with six iron hooks (guestbar/cloths' HOOKS), 「台ふき」
 * written on a strip of tape over the four for the bar's cloths and 「床用」 over the two for the floor's, as the glass can under them is
 * (dining/sweepKit). The cloths on them one draw, each gone while someone has it and darker while it's wet (GuestBar3D). `zw`: the end wall's face
 */
export function ClothHooks({ zw }: { zw: number }) {
  const root = useRef<THREE.Group>(null)
  const seen = useRef<number[]>([])
  useEffect(() => () => { CLOTH_HOOKS.ready = false }, [])
  // (where they are in the world, for the hands that reach for them: worked out again only as the piece is moved)
  useFrame(() => {
    const g = root.current
    if (!g) return
    g.updateWorldMatrix(true, false)
    const e = g.matrixWorld.elements, s = seen.current
    if (CLOTH_HOOKS.ready && s.length && e[0] === s[0] && e[2] === s[1] && e[12] === s[2] && e[13] === s[3] && e[14] === s[4]) return
    seen.current = [e[0], e[2], e[12], e[13], e[14]]
    for (let k = 0; k < PEGS.length; k++) g.localToWorld(CLOTH_HOOKS.at[k].copy(PEGS[k].at))
    g.localToWorld(CLOTH_HOOKS.stand.set(-HOOKS.spot.x, 0, HOOKS.spot.back))
    g.localToWorld(CLOTH_HOOKS.ahead.set(-HOOKS.spot.x, 0, 0))
    CLOTH_HOOKS.ready = true
  })
  return (
    <group ref={root} position={[0, 0, zw]} rotation-y={Math.PI}>
      <mesh geometry={BOARD_GEO} receiveShadow {...SAYS}><meshToonMaterial map={BOARD_ART} /></mesh>
      <mesh geometry={HOOK_GEO} receiveShadow raycast={NO_RAY}><meshToonMaterial color="#35312f" /></mesh>
      {/* (never taken into the room's merge: its points change as a cloth's taken and as one dries) */}
      <mesh name="cloth-rack" geometry={CLOTH_RACK.geo} material={CLOTH_MAT} receiveShadow raycast={NO_RAY} userData={NO_WORLD} />
    </group>
  )
}
const SAYS = nameOver('抹布掛勾', '擦吧檯的、擦地板的分開掛｜用過拿去流理台洗，回來晾乾')
const NO_WORLD = { noWorld: true }

const { board } = HOOKS, MID = -(board.x0 + board.x1) / 2, HALF = (board.x1 - board.x0) / 2, MID_Y = (board.y0 + board.y1) / 2, HALF_Y = (board.y1 - board.y0) / 2
/** the board: its face a little in from its edges, a bevel round it down to its sides (18 triangles; no back, it's on the wall), its picture laid over it
 * from straight before it */
const BOARD_GEO = (() => {
  const bevel = 0.004, rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const at = (i: number, inset: number, z: number) => [MID + rim[i % 4][0] * (HALF - inset), MID_Y + rim[i % 4][1] * (HALF_Y - inset), z]
  const pos: number[] = []
  const quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d)
  quad(at(0, bevel, board.thick), at(1, bevel, board.thick), at(2, bevel, board.thick), at(3, bevel, board.thick))
  for (let i = 0; i < 4; i++) {
    quad(at(i, 0, board.thick - bevel), at(i + 1, 0, board.thick - bevel), at(i + 1, bevel, board.thick), at(i, bevel, board.thick))
    quad(at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, board.thick - bevel), at(i, 0, board.thick - bevel))
  }
  const g = new THREE.BufferGeometry(), uv: number[] = []
  for (let i = 0; i < pos.length; i += 3) uv.push((pos[i] - MID + HALF) / (2 * HALF), (pos[i + 1] - board.y0) / (2 * HALF_Y))
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
})()
/** a hook: a small plate on the board's face, a six-sided iron out of it, dipping to where a cloth's loop lies and up at its end (74 triangles) */
const HOOK_GEO = (() => {
  const R = 0.0035, SIDES = 6
  const way = [[0.018, 0.001], [0.006, 0.016], [0, 0.034], [0, 0.05], [0.008, 0.0605], [0.022, 0.065]]
  const pos: number[] = [], nor: number[] = [], idx: number[] = []
  way.forEach(([y, z], j) => {
    const a = way[Math.max(0, j - 1)], b = way[Math.min(way.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ty = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l
    for (let i = 0; i < SIDES; i++) {
      const t = (i / SIDES) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t)
      // (round its line: across it, and square to the two)
      pos.push(c * R, y + s * R * tz, z - s * R * ty)
      nor.push(c, s * tz, -s * ty)
    }
    if (j) for (let i = 0; i < SIDES; i++) { const p = (j - 1) * SIDES, n = (i + 1) % SIDES; idx.push(p + i, p + n, p + SIDES + n, p + i, p + SIDES + n, p + SIDES + i) }
  })
  // (its end, in strips)
  const e = (way.length - 1) * SIDES
  idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 3, e + 5, e + 3, e + 4, e + 5)
  const iron = new THREE.BufferGeometry()
  iron.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  iron.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  iron.setIndex(idx)
  const plate = new THREE.BoxGeometry(0.016, 0.034, 0.003).translate(0, 0.013, 0.0015)
  plate.deleteAttribute('uv')
  const one = mergeGeometries([iron.toNonIndexed(), plate.toNonIndexed()])!
  const all = mergeGeometries(PEGS.map((p) => one.clone().translate(p.at.x, HOOKS.y, board.thick)))!
  for (const g of [iron, plate, one]) g.dispose()
  return all
})()
/** the board's picture: cedar, its grain along it, a knot, its edges worn; the two strips of tape, their ends torn a little ragged, written on in marker */
const BOARD_ART = canvasTex(1024, 172, (g) => {
  const W = 1024, H = 172
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  g.fillStyle = '#c99c66'
  g.fillRect(0, 0, W, H)
  for (let k = 0; k < 46; k++) {
    const y = rnd() * H, dark = rnd() < 0.6, bow = (rnd() - 0.5) * 14, sag = (rnd() - 0.5) * 10
    g.strokeStyle = dark ? `rgba(122,78,38,${0.1 + rnd() * 0.2})` : `rgba(238,205,152,${0.12 + rnd() * 0.2})`
    g.lineWidth = 0.8 + rnd() * 2.6
    g.beginPath()
    g.moveTo(0, y)
    g.bezierCurveTo(W * 0.3, y + bow, W * 0.65, y + sag, W, y + bow * 0.4)
    g.stroke()
  }
  for (let k = 0; k < 4; k++) {
    g.strokeStyle = `rgba(104,62,28,${0.5 - k * 0.1})`
    g.lineWidth = 2
    g.beginPath()
    g.ellipse(916, 118, 6 + k * 6, 3 + k * 3, 0.1, 0, Math.PI * 2)
    g.stroke()
  }
  g.strokeStyle = 'rgba(84,50,22,0.45)'
  g.lineWidth = 7
  g.strokeRect(0, 0, W, H)
  const px = W / (2 * HALF)
  const tape = (from: number, to: number, long: number, word: string, tip: number) => {
    // (over the middle of its hooks: the board's own left is the stock room's far side)
    const x = ((board.x1 - (HOOKS.x[from] + HOOKS.x[to]) / 2) * px), w = long * px, h = 62
    g.save()
    g.translate(x, 48)
    g.rotate(tip)
    g.fillStyle = 'rgba(60,34,12,0.35)'
    g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h)
    g.fillStyle = '#efe9d8'
    g.beginPath()
    g.moveTo(-w / 2 + 4, -h / 2)
    for (let y = -h / 2, k = 0; y <= h / 2; y += h / 10, k++) g.lineTo(-w / 2 + (k % 2 ? 0 : 5), y)
    for (let y = h / 2, k = 0; y >= -h / 2; y -= h / 10, k++) g.lineTo(w / 2 - (k % 2 ? 0 : 6), y)
    g.closePath()
    g.fill()
    g.fillStyle = '#1d1a17'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '700 46px "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif'
    g.fillText(word, 0, 3)
    g.restore()
  }
  tape(0, 3, 0.125, '台ふき', -0.012)
  tape(4, 5, 0.09, '床用', 0.016)
})
