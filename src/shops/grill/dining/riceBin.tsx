import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { inkModel } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'
import { pageLang } from '@/scene/people/phoneDraw'
import { BIN_HINT, BIN_NAME, binHints } from '@/data/riceText'
import { BIN_MOST } from '@/game/kitchen/riceBin'
import { mainRice, RICE_LEAST, RICE_STOCK, riceSaid } from '@/game/kitchen/riceKinds'
import { askPantry, SUPPLIES, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { binMix, RICE_BIN, riceInBin, riceTick, sacksSewn, type BinParts } from '@/shops/grill/kitchen/riceStore'

/**
 * The rice bin (item 1952, the owner's 「把原本的保溫桶改成白米桶，旁邊除了有米袋也有米桶，米袋都倒進去保存，烹飪時會挖米桶的米」; blender/ricebin.py): cedar staves in two hoops, a lid
 * with two battens, a strip of glass up its front marked in 合 with the rice stood behind it, a steel measure hung on its side and a wooden one. It stands before the sacks, its front to the
 * room; the rice in it as high as the stock has it (kitchen/riceStore), behind the glass and, its lid off, seen from over it. Whoever pours a sack in or measures a pot's rice out moves its
 * lid and its measure themselves (guestbar/ricePour, guestbar/riceBowl): left alone, they're put back. Pointed at, it says how much there is; clicked, the stock's opened at the rice
 */
const BIN_URL = import.meta.env.BASE_URL + 'models/riceBin.glb'
useGLTF.preload(BIN_URL)
/** (blender/ricebin.py) its rim's height and how wide it is inside at its foot and its rim; its floor; the window's foot and how high its marks go; the rice's own width as it's made */
export const BIN = { h: 0.47, r: 0.225, floor: 0.035, in0: 0.185, in1: 0.205, foot: 0.1219, marks: 0.226 }
const RICE_R = 0.209
/** the lid stood against it: how far out its middle is and how high, how far from upright; the edge of the rim it's tilted up on and slid down over (how far out), so steep as it goes over
 * it, that far off it for its plug to clear; its own edge, for a hand; its board's thickness */
export const LID = { out: 0.284, y: 0.23, lean: 12 * THREE.MathUtils.DEG2RAD, edge: 0.232, over: 72 * THREE.MathUtils.DEG2RAD, off: 0.019, r: 0.226, t: 0.012 }
/** less than this many portions, the last of it: down onto the bin's floor */
const LAST = 6

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** where the lid is, `off` of the way (0 on it .. 1 stood against its side) round to `side` (the bin's own frame, from its front): tilted up on the rim's near edge till it's all but
 * upright, and slid down over that edge between the bin and whoever's stood there (lifted straight off and turned over on the way, it went through their chin); how far it's turned up on
 * edge. The same for whoever's hands are on it */
export function lidPose(off: number, side: number, at: THREE.Vector3): number {
  const u = soft(off / 0.55), v = soft((off - 0.35) / 0.65), last = Math.PI / 2 - LID.lean
  const turn = LID.over * u + (last - LID.over) * v, c = Math.cos(turn), s = Math.sin(turn), edge = LID.r + (LID.edge - LID.r) * u
  // (along the lid from the edge to its middle, up from it or down past it; and off it)
  const dx = LID.out - LID.edge, dy = LID.y - BIN.h, cl = Math.cos(last), sl = Math.sin(last)
  const along = LID.r + (-dx * cl + dy * sl - LID.r) * v, away = (dx * sl + dy * cl) * v + LID.off * Math.sin(Math.PI * Math.min(1, off * 1.05))
  const out = edge - along * c + away * s
  at.set(Math.sin(side) * out, BIN.h + along * s + away * c, Math.cos(side) * out)
  return turn
}
/** how high the rice stands with `portions` in it, over the bin's foot */
export const riceHigh = (portions: number) => {
  const at = (n: number) => BIN.foot + BIN.marks * Math.min(1, n / BIN_MOST)
  return portions >= LAST ? at(portions) : BIN.floor + 0.008 + (at(LAST) - BIN.floor - 0.008) * (portions / LAST)
}

const AXIS = new THREE.Vector3(), AT = new THREE.Vector3()
/** a measureful of rice, heaped a little in the measure's mouth (its foot on y 0, that far under its rim): a few faces of the bin's own grain */
const MEASURE = { r: 0.0346, high: 0.013, at: [0, -0.122, 0.0545] as const }
function measureful() {
  const n = 12, rows = [[1, 0], [0.72, 0.62], [0.34, 1]], p: number[] = [], nor: number[] = [], uv: number[] = [], index: number[] = []
  for (const [r, y] of rows) for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2, x = Math.sin(a) * r * MEASURE.r, z = Math.cos(a) * r * MEASURE.r
    p.push(x, y * MEASURE.high, z); uv.push(x / 0.24 + 0.5, z / 0.24 + 0.5)
    AT.set(Math.sin(a) * 0.5 * r, 1, Math.cos(a) * 0.5 * r).normalize(); nor.push(AT.x, AT.y, AT.z)
  }
  for (let i = 0; i < 2; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n; index.push(a, b, c, b, d, c) }
  for (let j = 1; j < n - 1; j++) index.push(2 * n, 2 * n + j, 2 * n + j + 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}
/** pointed at: which rice there is most of in it, and how much there's left; how many sacks there are that aren't opened */
const tells = () => {
  const lang = pageLang(), n = riceInBin()
  return tipOver(BIN_NAME[lang], SUPPLIES.has(RICE_STOCK) < 0 ? '' : `${binHints(mainRice(binMix()), n < RICE_LEAST ? null : riceSaid(n), sacksSewn(), lang).join('・')}｜${BIN_HINT[lang]}`)
}

export function RiceBin() {
  const gltf = useGLTF(BIN_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const root = gltf.scene.getObjectByName('RiceBin')!.clone(true)
    root.position.set(0, 0, 0)
    const looks = new Map<string, THREE.Material>()
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let mat = looks.get(src.name)
      if (!mat) {
        // (the hoops and the measure their own steel and brass, by what they reflect; the wood and the rice flat)
        if (src.name === 'RiceBinMetal') { const t = src.clone(); t.side = THREE.FrontSide; reflectStudio(t); mat = t } else mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map })
        mat.name = src.name
        looks.set(src.name, mat)
      }
      m.material = mat
      m.castShadow = !/RiceBinRice|RiceBinWindow/.test(m.name)
      m.receiveShadow = true
    })
    // (item 1810's 「只要是可以互動的物件，均有邊線」: the line round the bin, its lid and its measure; the rice in it none)
    inkModel(root, (m) => /RiceBinRice|RiceBinWindow/.test(m.name) || /RiceBinRice|RiceBinWindow/.test(m.parent?.name ?? ''), { width: 0.004, weld: true })
    const [cup, lid, rice, window] = ['RiceBinCup', 'RiceBinLid', 'RiceBinRice', 'RiceBinWindow'].map((n) => root.getObjectByName(n)!)
    const home = { at: cup.position.clone(), turn: cup.quaternion.clone() }
    // (what's in the measure: drawn on the bin's own rice, stood in its mouth; only while whoever's at it has some in it)
    const load = new THREE.Group()
    load.position.set(...MEASURE.at)
    load.rotation.x = Math.PI / 2
    const heap = new THREE.Mesh(measureful(), looks.get('RiceBinGrain')!)
    load.add(heap)
    load.visible = false
    cup.add(load)
    const parts: BinParts = { root, cup, load,
      lidAt: (off, side) => {
        const turn = lidPose(off, side, AT)
        lid.position.copy(AT)
        lid.quaternion.setFromAxisAngle(AXIS.set(Math.cos(side), 0, -Math.sin(side)), turn)
      },
      cupHome: () => { cup.position.copy(home.at); cup.quaternion.copy(home.turn) } }
    return { root, rice, window, parts, looks, heap }
  }, [gltf])
  const drawn = useRef(-1)
  useEffect(() => {
    RICE_BIN.bin = made.parts
    return () => { if (RICE_BIN.bin === made.parts) RICE_BIN.bin = null; made.looks.forEach((m) => m.dispose()); made.heap.geometry.dispose() }
  }, [made])
  useFrame((_, dt) => {
    riceTick(Math.min(dt, 0.1))
    const { rice, window: glass, parts } = made
    // (nobody at it: the lid on it, the measure on its hook)
    if (!RICE_BIN.by && RICE_BIN.lid > 0) { RICE_BIN.lid = Math.max(0, RICE_BIN.lid - dt / 0.6); parts.lidAt(RICE_BIN.lid, RICE_BIN.side); parts.cupHome(); parts.load.visible = false }
    const n = RICE_BIN.level, seen = RICE_BIN.lid > 0.01 && n > 0.3
    if (rice.visible !== seen) rice.visible = seen
    if (Math.abs(n - drawn.current) < 0.02) return
    drawn.current = n
    const high = riceHigh(Math.max(0, n)), wide = (BIN.in0 + ((BIN.in1 - BIN.in0) * high) / BIN.h + 0.004) / RICE_R
    rice.position.y = high
    rice.scale.set(wide, 1, wide)
    glass.scale.y = Math.max(0.0001, Math.min(1, n / BIN_MOST))
    const any = n > 0.3
    if (glass.visible !== any) glass.visible = any
  })
  return (
    <group onPointerOver={(e) => { if (getEdit().on) return; tells().onPointerOver(e) }} onPointerOut={(e) => { if (getEdit().on) return; tells().onPointerOut(e) }}
      onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; askPantry('ambient', 'sack', undefined, RICE_STOCK) }}>
      <primitive object={made.root} />
      {/* (where whoever's at it goes to and turns to: GuestBar3D's marks) */}
      <group name="rice-bin" />
    </group>
  )
}
