// The dish racks (碗盤架): two low wooden stands side by side against the kitchen's wall with the shop's plates on them, the platters and the little ones in
// piles on the upper shelf, the long ones and the round ones stood in a row on the lower, each on a low cupboard of its own (blender/platecabinet.py: two
// drawers, two sliding doors); low enough that the kitchen's seen over them (the one tall cabinet stood in the way of the view). The plates are the very ones
// that go out (item 1890: kitchen/plateWare), as many of each kind as there are (game/service/plateKinds); a rack's are one draw.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { LOW_RACK, PLATE_COUNT, PLATE_RACK, WARE, tipOver } from '@/shops/grill/bar'
import { PER_CABINET } from '@/game/service/tableware'
import { getEdit } from '@/shops/grill/edit'
import { coolerDoorSound } from '@/shops/grill/sounds/restroomSound'
import { LOW_FULL, RACK_FULL } from '@/game/service/plates'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { HOVER } from '@/scene/interact/hoverGlow'
import { inkBoxes, inkTogether } from '@/scene/render/inkHull'
import { PLATE_DIMS, PLATE_FOOT, plateStep } from '@/game/service/plateSize'
import { LOW_SET, noPlates, PLATE_KINDS, rackShows, RACK_SHOWS, stackHeights, stackOf, type Tally } from '@/game/service/plateKinds'
import { platePiles, tellPlates, usePlateWare, type RowSpec } from './plateWare'
import { GRILL_SCALE } from '@/shops/grill/bar'
import { mergeByMaterial, StaticBatch } from '@/scene/render/StaticBatch'

/** how much larger the racks and the low rack are drawn (Decor's Movables: the owner's, item 93); a metre of the bar's in each one's own units, so a plate's
 * the size on them it is before a customer */
export const RACK_SCALE = 1.22, LOW_SCALE = 1.12
const K = GRILL_SCALE / RACK_SCALE, LOW_K = GRILL_SCALE / LOW_SCALE

// (each of the two: a metre across, two shelves, its 25 plates; low)
const W = 0.95, H = 0.86, D = 0.44
/** the cupboard it stands on (blender/platecabinet.py), its height: the rack's shelves start on its top */
const CAB = 0.56
/** how many plates each rack holds: the shop's (game/plates RACK_FULL) are shared between the two; those past what stands on its shelves
 * (plateKinds' RACK_SHOWS) are put away in the cupboard under it */
export const PER_RACK = 100
const CABINET_URL = import.meta.env.BASE_URL + 'models/plateCabinet.glb'
/** the cupboard under the rack, in the room's toon light: its body (merged with the rack's wood), and its two sliding doors and two drawers
 * taken out of it to be slid (the owner's, 2026-11-11: the bowls kept behind the doors, the chopsticks and spoons in the drawers) */
function useCabinet() {
  const gltf = useGLTF(CABINET_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    const root = gltf.scene.clone(true)
    const toon = new Map<THREE.Material, THREE.Material>()
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = toon.get(src)
      // (the bowls' and the renge's cards (item 74): their pictures cut out by their alpha, seen from either side)
      if (!t) {
        const card = /Cards/.test(src.name)
        t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map, ...(card ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}) })
        toon.set(src, t)
      }
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    // (item 1830, the owner's 「只要是可以互動的物件，均有邊線」: each with its ink line: round a door's frame as one board, round a drawer's front and
    // round its tray behind it; shut, the room's own merge draws them, with its other lines)
    const take = (n: string) => {
      const o = root.getObjectByName(n)!
      o.removeFromParent()
      const its = (re: RegExp) => o.children.filter((c) => re.test(c.name))
      const line = inkBoxes(o, [its(/^Cab(Door(Stile|Rail)|Drawer\d)/), its(/^CabDrawer(Side|Back|Floor)/)], 0.0022)
      mergeByMaterial(o)
      o.add(line)
      return o
    }
    return { root, doors: [take('CabDoorSet0'), take('CabDoorSet1')], drawers: [take('CabDrawerSet0'), take('CabDrawerSet1')] }
  }, [gltf])
}
/** how far each door slides to open (over the other one's half) and each drawer pulls out */
const DOOR_SLIDE = 0.43, DRAWER_OUT = 0.22
/** what each door and drawer says pointed at: what's in it, how many, and what a click does */
const CAB_SAYS = [
  { title: '碗櫃（左）', kind: 'rice', what: (n: number) => `飯碗 ${n}/${PER_CABINET.riceBowls} 個（4 個一疊，3 疊）` },
  { title: '碗櫃（右）', kind: 'soup', what: (n: number) => `湯碗 ${n}/${PER_CABINET.soupBowls} 個（4 個一疊，3 疊）` },
  { title: '抽屜（左）', kind: 'chops', what: (n: number) => `筷子 ${n}/${PER_CABINET.chopsticks} 雙（10 雙一束，3 束）` },
  { title: '抽屜（右）', kind: 'renge', what: (n: number) => `湯匙 ${n}/${PER_CABINET.spoons} 支（6 支一疊，2 疊）` },
] as const
/** how many clean ones of a kind are in this cabinet now (item 600: the washed ones put back, those in use and in the wash not): the first
 * of the two filled first, as the plates' racks are */
const inCabinet = (kind: 'rice' | 'soup' | 'chops' | 'renge', part: number) => {
  const half = { rice: PER_CABINET.riceBowls, soup: PER_CABINET.soupBowls, chops: PER_CABINET.chopsticks, renge: PER_CABINET.spoons }[kind]
  const n = WARE.cab[kind]
  return part === 0 ? Math.min(n, half) : Math.max(0, Math.min(half, n - half))
}
/** the cupboard's doors and drawers: clicked, a door slides open over the other's half (the other shut: only one half opens at a time), a
 * drawer pulls out; and again, shut */
function CabinetFront({ cab, part }: { cab: ReturnType<typeof useCabinet>; part: number }) {
  const want = useRef([0, 0, 0, 0])
  const at = useRef([0, 0, 0, 0])
  // (dev: opened from the console: __cabOpen[part][0..3] = 1)
  if (import.meta.env.DEV) { const w = window as unknown as { __cabOpen?: number[][] }; (w.__cabOpen ??= [])[part] = want.current }
  const says = (i: number) => `${CAB_SAYS[i].what(inCabinet(CAB_SAYS[i].kind, part))}｜點一下${want.current[i] ? '關上' : '打開'}`
  useFrame((_, dt) => {
    const k = Math.min(1, Math.min(dt, 0.1) * 6)
    for (let i = 0; i < 4; i++) at.current[i] += (want.current[i] - at.current[i]) * k
    cab.doors[0].position.x = DOOR_SLIDE * at.current[0]
    cab.doors[1].position.x = -DOOR_SLIDE * at.current[1]
    cab.drawers[0].position.z = DRAWER_OUT * at.current[2]
    cab.drawers[1].position.z = DRAWER_OUT * at.current[3]
  })
  const click = (i: number) => (e: Parameters<NonNullable<ReturnType<typeof tipOver>['onPointerOver']>>[0] & { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (getEdit().on) return
    want.current[i] = want.current[i] ? 0 : 1
    if (i < 2 && want.current[i]) want.current[1 - i] = 0
    coolerDoorSound(!!want.current[i], 0.35)
    tipOver(CAB_SAYS[i].title, says(i)).onPointerOver(e)
  }
  return (
    <>
      {[...cab.doors, ...cab.drawers].map((o, i) => (
        <group key={i} onClick={click(i)}
          onPointerOver={(e) => { if (getEdit().on) return; tipOver(CAB_SAYS[i].title, says(i)).onPointerOver(e) }}
          onPointerOut={(e) => { if (getEdit().on) return; tipOver(CAB_SAYS[i].title, '').onPointerOut(e) }}>
          <primitive object={o} />
        </group>
      ))}
    </>
  )
}
useGLTF.preload(CABINET_URL)
const SHELVES = [0.1, 0.5]
const WOOD = '#a9774a'
const WOOD_DARK = '#7d5430'

const shelfTop = (y: number) => y + 0.0175
/** the upper shelf: the platters' pile at its left, the little ones' at its right, between the posts */
const WIDE_AT = [-0.105, shelfTop(SHELVES[1]), 0] as const, MAME_AT = [0.355, shelfTop(SHELVES[1]), 0] as const
/** the lower: the long ones stood on their long edges facing out, one behind another, leaning back on their pegs from a rail under them; the round ones on edge at
 * the right, their faces to the long ones, each leaning on its peg. (Off the plates' own sizes, measured: a peg clear of the plates either side of it) */
const RAIL = 0.016, LEAN = 0.175, LONG_X = -0.12, LONG_STEP = 0.034, LONG_Z = -0.184, ROUND_LEAN = 0.1, ROUND_X = 0.246, ROUND_STEP = 0.0445
const LONG_Y = shelfTop(SHELVES[0]) + RAIL + (PLATE_DIMS.long.w / 2) * K * Math.cos(LEAN) - PLATE_FOOT.up * K * Math.sin(LEAN) + 0.001
const ROUND_Y = shelfTop(SHELVES[0]) + (PLATE_DIMS.round.w / 2) * K * Math.cos(ROUND_LEAN) + 0.002
const stand = (x: number, y: number, z: number, e: THREE.Euler, design: number) => ({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(e), design })
const rowsOf = (part: number): RowSpec[] => [
  // (the front one the first gone: the last of them in the row)
  { kind: 'long', at: Array.from({ length: RACK_SHOWS.long }, (_, j) => stand(LONG_X, LONG_Y, LONG_Z + j * LONG_STEP, new THREE.Euler(Math.PI / 2 - LEAN, 0, 0), j * 3 + part * 2 + 1)) },
  { kind: 'round', at: Array.from({ length: RACK_SHOWS.round }, (_, j) => stand(ROUND_X + j * ROUND_STEP, ROUND_Y, 0, new THREE.Euler(0, j * 1.3 + part, Math.PI / 2 - ROUND_LEAN, 'ZYX'), j + part)) },
]
/** the pegs between them: where each stands, how tall, how it leans */
const PEGS: { at: [number, number, number]; tall: number; lean: [number, number, number] }[] = [
  ...[-0.2, 0.2].flatMap((x) => Array.from({ length: RACK_SHOWS.long + 1 }, (_, j) => {
    const y = shelfTop(SHELVES[0]) + RAIL + 0.04
    return { at: [LONG_X + x, y, LONG_Z - 0.0036 + j * LONG_STEP - (y - LONG_Y) * Math.tan(LEAN)] as [number, number, number], tall: 0.08, lean: [-LEAN, 0, 0] as [number, number, number] }
  })),
  ...[-0.1, 0.1].flatMap((z) => Array.from({ length: RACK_SHOWS.round }, (_, j) => {
    const y = shelfTop(SHELVES[0]) + 0.06
    return { at: [ROUND_X + j * ROUND_STEP + 0.006 + (y - ROUND_Y) * Math.tan(ROUND_LEAN), y, z] as [number, number, number], tall: 0.12, lean: [0, 0, -ROUND_LEAN] as [number, number, number] }
  })),
]
/** a rack's plates and pegs, where each is, and how large a plate's drawn, in its own frame over its cupboard (tests/bdd/rack-plates measures them against one another and the
 * rack's own boards and posts) */
export const rackLays = (part: number) => ({ k: K, rows: rowsOf(part), piles: [{ kind: 'wide', at: WIDE_AT, n: RACK_SHOWS.wide }, { kind: 'mame', at: MAME_AT, n: RACK_SHOWS.mame }] as const, pegs: PEGS, peg: 0.003,
  inside: { x: W / 2 - 0.03, back: -D / 2 + 0.0175, front: D / 2, shelves: SHELVES.map(shelfTop), over: [SHELVES[1] - 0.0225, H - 0.045] } })

/** (item 1829) where the lowest of the `take` plates the third cook takes off rack `part` lies (`kinds`, what's on the two racks), in its own frame, into `out`: off the
 * platters' pile, or down on it; and the shelf it stands on (the rack's metres) */
export function pileOf(part: number, kinds: Readonly<Tally>, take: number, out: THREE.Vector3): number {
  const up = CAB + WIDE_AT[1], n = rackShows(kinds, PLATE_RACK.day)[part].wide
  out.set(WIDE_AT[0], up + Math.max(0, n - take) * plateStep('wide', 'wide') * K, WIDE_AT[2])
  return up
}
/** the low rack's two shelves: the platters with the long ones on them on the top one, the round ones with the little ones on them on the bottom one. (The top one's a
 * little forward of its middle: the platters are deeper than it is, their backs clear of the cook table's end) */
const LOW_PILES = [
  { of: ['round', 'mame'], at: [0, 0.1 + 0.002, 0] },
  { of: ['wide', 'long'], at: [0, 0.34 + 0.002, 0.018] },
] as const
/** ... and of the `take` off the low rack (`kinds`, what's on it) or down on it, in its own frame: its top shelf's pile while there's one, else the bottom one's */
export function lowPileOf(kinds: Readonly<Tally>, take: number, out: THREE.Vector3): number {
  const pile = kinds.wide + kinds.long > 0 || kinds.round + kinds.mame === 0 ? LOW_PILES[1] : LOW_PILES[0]
  const stack = stackOf({ ...noPlates(), ...Object.fromEntries(pile.of.map((k) => [k, kinds[k]])) }), h = stackHeights(stack, HEIGHTS)
  out.set(pile.at[0], pile.at[1], pile.at[2])
  const at = Math.max(0, stack.length - take)
  if (h.length) out.y += (h[at] ?? 0) * LOW_K
  return LOW_SHELVES[pile === LOW_PILES[0] ? 0 : 1]
}
const HEIGHTS: number[] = []

/** a wood's face with its grain running along u (a canvas, once per tone): streaks, the odd knot, a satin sheen */
function grain(base: string, line: string) {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = base; g.fillRect(0, 0, 256, 256)
  let seed = base.length * 97 + line.charCodeAt(1)
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  g.strokeStyle = line
  for (let k = 0; k < 70; k++) {
    const y0 = rnd() * 256, a = 0.08 + rnd() * 0.22
    g.globalAlpha = a; g.lineWidth = 0.6 + rnd() * 1.6
    g.beginPath()
    for (let x = 0; x <= 256; x += 8) { const y = y0 + Math.sin(x / (30 + rnd() * 4) + k) * 2.5; if (x) g.lineTo(x, y); else g.moveTo(x, y) }
    g.stroke()
  }
  for (let k = 0; k < 2; k++) { const x = 40 + rnd() * 180, y = 30 + rnd() * 200; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(x, y, 7, 3.5, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(x, y, 3, 1.5, 0, 0, Math.PI * 2); g.fill() }
  g.globalAlpha = 1
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
let woods: { light: THREE.Texture; dark: THREE.Texture; back: THREE.Texture } | null = null
/**
 * (item 367, the draws: each board was its own copy of its wood's picture with its own repeat, so a material of its own, and the rack, merged
 * by material, still drew seven woods (and their ink) where there are three) each wood's one material, its picture repeating; each box's
 * repeat put in its UVs instead, so every board of a wood merges into one draw
 */
const WOOD_MAT = new Map<THREE.Texture, THREE.MeshToonMaterial>()
const woodMat = (tex: THREE.Texture) => {
  let m = WOOD_MAT.get(tex)
  if (!m) {
    const t = tex.clone()
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.needsUpdate = true
    m = new THREE.MeshToonMaterial({ map: t })
    WOOD_MAT.set(tex, m)
  }
  return m
}
const WOOD_BOX = new Map<string, THREE.BoxGeometry>()
/** a box `w` by `h` by `d` its picture `rx` by `ry` times over (in its UVs), made once and kept */
const woodBox = (w: number, h: number, d: number, rx: number, ry: number) => {
  const key = `${w}|${h}|${d}|${rx}|${ry}`
  let g = WOOD_BOX.get(key)
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d)
    const uv = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry)
    WOOD_BOX.set(key, g)
  }
  return g
}
/** a peg of the lower shelf's (one shape, drawn as tall as each is) */
const PEG_GEO = new THREE.CylinderGeometry(0.0026, 0.003, 1, 6), PEG_MAT = new THREE.MeshToonMaterial({ color: '#5a3a1e' })
const woodsOf = () => (woods ??= { light: grain(WOOD, '#6a4426'), dark: grain(WOOD_DARK, '#4a2e16'), back: grain('#8b5e38', '#5a3a1e') })

/** one of the two racks (`part` 0 or 1) and its plates, origin at the middle of its foot, its front toward +z. The plates on them are all
 * the shop's (game/plates): the first rack shows the first 25 of what's there, the second the rest (so the second empties first; on each
 * the piles on top go before the standing ones). A server comes to the front of it for a plate before each customer's first dish
 * (`rack-front-<part>`, where they stand; `rack-top-<part>`, where the plate's taken from), and the washed ones come back onto it from the sink */
/** what a rack says pointed at (the owner's, 2026-11-10: every plate counted): how many of each kind are on the racks (item 1890), and where all the shop's are */
const KIND_NAMES: Readonly<Record<(typeof PLATE_KINDS)[number], string>> = { wide: '大皿', long: '長角皿', round: '丸皿', mame: '豆皿' }
const kindsSay = (t: Readonly<Tally>) => PLATE_KINDS.map((k) => `${KIND_NAMES[k]} ${t[k]}`).join('・')
const rackSays = () => `${kindsSay(PLATE_RACK.kinds)}｜全店 ${PLATE_COUNT.rack}/${RACK_FULL}・矮架 ${PLATE_COUNT.low}｜使用中 ${PLATE_COUNT.out}・水槽 ${PLATE_COUNT.sink}・洗碗機 ${PLATE_COUNT.washer}・瀝水籃 ${PLATE_COUNT.basket}`
/** (item 1810, the owner's 「只要是可以互動的物件，均有邊線」) a rack's ink line: its cupboard as one box, over it its posts, shelves and crown each their own;
 * one shape, both racks' */
let RACK_INK: THREE.Mesh | null = null
function rackInk(root: THREE.Object3D) {
  if (!RACK_INK) {
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z))
    root.updateMatrixWorld(true)
    const cup = new THREE.Box3().setFromObject(root)
    if (root.parent) cup.applyMatrix4(root.parent.matrixWorld.clone().invert())
    const s = cup.getSize(new THREE.Vector3()), c = cup.getCenter(new THREE.Vector3())
    RACK_INK = inkTogether([box(s.x, s.y, s.z, c.x, c.y, c.z),
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.06, H, 0.06, (x * W) / 2, CAB + H / 2, (z * D) / 2))),
      ...SHELVES.map((y) => box(W, 0.045, D, 0, CAB + y, 0)),
      box(W + 0.12, 0.09, D + 0.1, 0, CAB + H + 0.001, 0.01)], { width: 0.0022, weld: true })
  }
  const m = new THREE.Mesh(RACK_INK!.geometry, RACK_INK!.material)
  m.raycast = RACK_INK!.raycast
  m.userData.inked = true
  return m
}
export function PlateRack({ part = 0 }: { part?: number }) {
  const cab = useCabinet()
  const ink = useMemo(() => rackInk(cab.root), [cab])
  usePlateWare()
  // (its plates, one draw: as many of each kind shown as there are, whenever one's taken or put back)
  const plates = useMemo(() => {
    const root = new THREE.Group()
    root.name = `rack-plates-${part}`
    const batch = platePiles(root, K, [{ at: WIDE_AT, of: [{ kind: 'wide', most: RACK_SHOWS.wide, design: part }] }, { at: MAME_AT, of: [{ kind: 'mame', most: RACK_SHOWS.mame, design: part * 2 }] }], rowsOf(part))
    return { root, ...batch, told: '' }
  }, [part])
  useFrame(() => tellPlates(plates, rackShows(PLATE_RACK.kinds, PLATE_RACK.day)[part]))
  const w = woodsOf()
  // (each board a wood's one material, its repeat in its box's UVs (item 367): merged, a draw a wood)
  const post = (x: number, z: number) => (
    <mesh key={`${x}${z}`} position={[x, H / 2, z]} rotation-z={Math.PI / 2} castShadow geometry={woodBox(H, 0.06, 0.06, 2, 0.3)} material={woodMat(w.dark)} />
  )
  return (
    <group>
      {/* (what the editor's pointer finds: the rack over the cupboard, unseen; its wood is merged, a few draws, and takes no pointing; the
          cupboard's doors and drawers take their own) */}
      <mesh position={[0, CAB + H / 2, 0.02]} visible={false}
        onPointerOver={(e) => { e.stopPropagation(); if (HOVER.paused) return; aimTip(e); setTip({ title: '碗盤架', hint: rackSays() }) }}
        onPointerOut={() => { if (!HOVER.paused) setTip(null) }}>
        <boxGeometry args={[W + 0.06, H, D + 0.08]} />
      </mesh>
      {/* (where a server stands for a plate, and where it's lifted off) */}
      <group name={`rack-front-${part}`} position={[0, 0, D / 2 + 0.5]} />
      <group name={`rack-top-${part}`} position={[0, CAB + SHELVES[1] + 0.12, 0.04]} />
      <CabinetFront cab={cab} part={part} />
      <primitive object={ink} />
      <StaticBatch plain>
      <primitive object={cab.root} />
      {/* (the rack itself, up on the cupboard's top) */}
      <group position-y={CAB}>
      {post(-W / 2, -D / 2)}{post(W / 2, -D / 2)}{post(-W / 2, D / 2)}{post(W / 2, D / 2)}
        {/* (the shelves, their front edges a darker lip) */}
        {SHELVES.map((y) => (
          <group key={y}>
            <mesh position={[0, y, 0]} castShadow receiveShadow geometry={woodBox(W, 0.035, D, 2, 1)} material={woodMat(w.light)} />
            <mesh position={[0, y, D / 2 - 0.005]} geometry={woodBox(W, 0.045, 0.02, 3, 0.2)} material={woodMat(w.dark)} />
          </group>
        ))}
        {/* (the crown: a cornice over the top, stepped, and a kick board at the foot) */}
        <mesh position={[0, H - 0.02, 0]} castShadow geometry={woodBox(W + 0.06, 0.05, D + 0.06, 2, 0.4)} material={woodMat(w.dark)} />
        <mesh position={[0, H + 0.025, 0.01]} castShadow geometry={woodBox(W + 0.12, 0.04, D + 0.1, 2, 0.4)} material={woodMat(w.dark)} />
        <mesh position={[0, 0.05, D / 2 - 0.02]} geometry={woodBox(W - 0.06, 0.1, 0.02, 3, 0.3)} material={woodMat(w.dark)} />
        {/* (a low lip along the front of each shelf, so nothing slides off, kept low so it hides nothing that stands on it; item 1890: under the platters' edges, which
            reach over it) */}
        {SHELVES.map((y) => (
          <mesh key={`r${y}`} position={[0, y + 0.0225, D / 2 - 0.012]} geometry={woodBox(W - 0.06, 0.015, 0.02, 3, 0.2)} material={woodMat(w.dark)} />
        ))}
        {/* (the lower shelf's pegs, one behind each plate; the long ones' two rails, a peg's row on each) */}
        {PEGS.map((g, k) => (
          <mesh key={`d${k}`} position={g.at} rotation={g.lean} scale-y={g.tall} castShadow geometry={PEG_GEO} material={PEG_MAT} />
        ))}
        {[-1, 1].map((xs) => (
          <mesh key={`dr${xs}`} position={[LONG_X + xs * 0.2, SHELVES[0] + 0.0175 + RAIL / 2, 0]} rotation-y={Math.PI / 2} geometry={woodBox(D - 0.05, RAIL, 0.026, 3, 0.2)} material={woodMat(w.dark)} />
        ))}
        {/* (the sides: a frame with three rails across) */}
        {[-1, 1].flatMap((sd) => [0.32, 0.7].map((y) => (
          <mesh key={`s${sd}${y}`} position={[sd * W / 2, y, 0]} geometry={woodBox(0.03, 0.03, D - 0.04, 1, 0.2)} material={woodMat(w.dark)} />
        )))}
        {/* (the back, in tongue-and-groove boards, a dark line between each) */}
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={`b${k}`} position={[-W / 2 + 0.08 + k * ((W - 0.16) / 5), H / 2, -D / 2 + 0.01]} rotation-z={Math.PI / 2} geometry={woodBox(H - 0.1, 0.152, 0.015, 1, 0.4)} material={woodMat(w.back)} />
        ))}
      </group>
      </StaticBatch>
      <group position-y={CAB}>
        <primitive object={plates.root} />
      </group>
    </group>
  )
}

/**
 * The low rack by the cook table (矮碗盤架; blender/lowrack.py; the owner's, 2026-11-11): a knee-high stand of oiled cedar a few steps from the
 * plating place, two shelves: on the top one the platters and the long ones on them, on the bottom one the round ones and the little ones (game/plates' LOW_FULL
 * between them, as many of each as there are: item 1890). The plater takes the plating place's plates from it, and fills it from the dish racks (`lowrack-front`, where they stand;
 * `lowrack-top`, where the plates are lifted off). Origin at the middle of its foot, its front toward +z
 */
const LOWRACK_URL = import.meta.env.BASE_URL + 'models/lowRack.glb'
useGLTF.preload(LOWRACK_URL)
/** its shelves' tops (blender/lowrack.py's SHELF), its depth */
const LOW_SHELVES = [0.1, 0.34], LOW_D = 0.38
/** the most of each kind it's drawn with: as full as it's kept (plateKinds' LOW_SET), and a few put back over it */
const lowMost = (k: (typeof PLATE_KINDS)[number]) => LOW_SET[k] + 2
/** (item 1829) the front edge of its top shelf, over the pile on the bottom one */
export const LOW_EDGE = { y: LOW_SHELVES[1], z: LOW_D / 2 }
export function LowPlateRack() {
  const gltf = useGLTF(LOWRACK_URL) as unknown as { scene: THREE.Group }
  const body = useMemo(() => {
    const r = (gltf.scene.getObjectByName('LowRack') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    const made = new Map<THREE.Material, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) { t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null }); t.name = src.name; made.set(src, t) }
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    return mergeByMaterial(r)
  }, [gltf])
  usePlateWare()
  const plates = useMemo(() => {
    const root = new THREE.Group()
    root.name = 'lowrack-plates'
    return { root, told: '', ...platePiles(root, LOW_K, LOW_PILES.map((l) => ({ at: l.at, of: l.of.map((kind, i) => ({ kind, most: lowMost(kind), design: i + 1 })) }))) }
  }, [])
  useFrame(() => tellPlates(plates, LOW_RACK.kinds))
  return (
    <group>
      <mesh position={[0, 0.31, 0.01]} visible={false}
        onPointerOver={(e) => { e.stopPropagation(); if (HOVER.paused) return; aimTip(e); setTip({ title: '矮碗盤架', hint: `乾淨盤子 ${LOW_RACK.n}/${LOW_FULL}｜${kindsSay(LOW_RACK.kinds)}｜裝盤處的盤子從這裡補，快空了三廚會去碗盤架搬` }) }}
        onPointerOut={() => { if (!HOVER.paused) setTip(null) }}>
        <boxGeometry args={[0.76, 0.64, 0.46]} />
      </mesh>
      {/* (item 1829: far enough off for a stack to come out from under the top shelf and up before him: 20 cm nearer, it went up through his belly) */}
      <group name="lowrack-front" position={[0, 0, LOW_D / 2 + 0.63]} />
      <group name="lowrack-top" position={[0, LOW_SHELVES[1] + 0.08, 0.02]} />
      <primitive object={body} />
      <primitive object={plates.root} />
    </group>
  )
}
