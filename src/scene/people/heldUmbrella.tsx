// (item 1764, the owner's 「下雨天人在外面應該要撐傘」) The shop's own umbrella over the shoulder of one of its people out before the shop in
// the rain: the stock keeper out to the bins (at the front; since item 1976 in the yard, by the stock room's back door), the owner out to light the stone lantern and to the cats at the door. Taken up furled
// from beside the door as they come out past it, opened as they head out from under the eave (all the way as they pass its edge), furled as they
// come back under it, put back as they step in: by where they are and the rain (game/staff/rainTrip), never by what they're out for, the same for
// every figure it's on (StaffFigure's stock keeper, guestbar/ownerWalker's and staff/Boss's owner).
//
// Their hands are at what they're out for (a bag and a bin's lid, the match and the box, a cat's dish), so it rests on the shoulder: its rod
// up from behind the left one, leant in over the head, its canopy over all of them (SHOULDER). Opened by growing
// about its tip, not by its ribs swinging out from the rod as a customer's does (rainGear3D's canopyScale): its rod's beside the head, and a
// canopy part open hangs its rim down round the rod, through the head; grown about its tip it's the open canopy's own cone at every size, over
// the head. Leant back as they stoop, by most of the stoop (kept off what's before them), and further back, drawn in a little, while a hand's
// held up over the head (the dumpster's lid lifted over it); and back off a tall thing they come up to (the stone lantern: game/staff/rainTrip's
// AWAY), as far as leaves it room to be all the way open. The rain things' own shapes and materials (rainGear3D: useKasa, rainMats, warmed
// as the page loads), plain meshes casting no shadow as a customer's umbrella's are: no program of their own. Faded with the figure as a
// customer's is (item 1764's review), through its own copies of those materials (rainGear3D's gearFader, warmed as the page loads too): the
// stock keeper's walk home at closing fades out along the front, in the rain. On them only while it's in hand (item 1764's second review): put
// back, nothing of it's under them for what measures them (FigureHit's box round them, the owner's stand-in's stride, his figure's chest);
// where they are worked out from the part it's on, afresh each frame, not read off its own group (hidden while it's away, and so its matrices
// kept as they were: scene/render/hiddenMatrices).
import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { GEAR_SHOWN, OPEN_DROP, OPEN_R, ROD_TIP, gearFader, kasaUp, rainMats, useKasa } from './rainGear3D'
import { UMB_COLOURS } from '@/game/guests/rainGear'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { AWAY, OUT_RAIN, awayStep, brollyStep, newBrolly, openAt, outFront, roomAt, type Brolly, type BrollyAt, type PropBox } from '@/game/staff/rainTrip'

/**
 * Where it rests in the figures' own frame (boss.py's base shape, every one of them alike: the head's crown at 1.06, its sides ±0.27, the ears
 * out to 0.303, the shoulders' tops at 0.55): its grip (the rod's root, over its crook) behind the left shoulder's top, how far its rod's leant
 * back (less than 0: forward) and out (less than 0: in over the head), and how big it's drawn against the bar's units (the shop's own big one,
 * 1.6 times a customer's: at their size its canopy reached no higher than the crown from the shoulder). The left: the right hand hoists the bag
 * up at the side into the dumpster (game/staff/binRound's SIDE_AT), and going out of the door the bamboo's on the right. From right above, all
 * of the head's under it (99.5% of the owner's) and 97 to 99% of the body. (Its shots: before the shoulder and leant out from the head, half
 * again as big as a customer's, its middle was 0.4 out to their left, a tenth of the head and a quarter of the body out in the rain.) On the
 * meshes (kasatate.glb's rod and canopy against crewStock.glb's and boss.glb's every triangle, the left arm swung to and fro with their step as
 * well, the figures' units, leant from here back to BACK_MOST and open 0.1 to 1): the rod 0.049 at the nearest, off the headband, the canopy
 * 0.084 off the stock keeper's hair and 0.054 off the owner's tenugui; nothing of it in either.
 */
const SHOULDER = { grip: [-0.38, 0.58, -0.14] as const, back: -0.16, out: -0.12, size: 1.6 } as const
/** its rim's from its tip, open: how far, and how far down from level (radians): leant that far over, its low side reaches furthest out */
const RIM = Math.hypot(OPEN_R, OPEN_DROP), RIM_DOWN = Math.atan2(OPEN_DROP, OPEN_R)
/** how much of their body's lean forward it's leant back by (stooping to a bin, a cat's dish: kept from tipping into what's before them); as
 * far back as it goes; how high (the figure's frame) a hand's held to be up over the head */
const LEVEL = 0.75, BACK_MOST = 0.9, RAISED = 0.9
/** furled: the canopy drawn in to this much of its size about the tip, a little bundle at the rod's top */
const FURLED = 0.1
/** the shop's own umbrella's colour: a plain dark one, the navy of the shop's noren */
const COLOUR = Math.max(0, UMB_COLOURS.findIndex((c) => c.name === 'navy'))
/** the tall things out front a canopy keeps off (the way in's own pieces, entrance.tsx): the stone lantern, the door's bamboo, the menu board, the scooter;
 * measured by bands of their height this deep (the bamboo's branches spread wider up by the eave than at a canopy's height) */
const OUT_PROPS = new Set(['stonelantern', 'doorbamboo', 'menuboard', 'scooter'])
const BAND = 0.1
/** (item 1976, the bins moved to the yard behind the shop) the two ways out into the rain: the front's, and the stock room's back door, the same measures out from
 * the house (guestbar/floors mounts its frame, game/world/yard's backWay); the tall things out there, looked for under the frame itself or what it stands on */
const WAYS: readonly { name: string; props: ReadonlySet<string>; within: (o: THREE.Object3D) => THREE.Object3D }[] = [
  { name: 'look-door', props: OUT_PROPS, within: (o) => o }, { name: 'look-back-door', props: new Set(['streetlamp']), within: (o) => o.parent ?? o },
]
/** (ms) how often the way in is looked for while it isn't found; how often those things' places are measured again while one's out */
const DOOR_LOOK_MS = 2000, PROPS_MS = 20000

/** what it's carried on, for each frame: the part it's on (their waist, his model, his body's group), and a chain of parts below that one whose
 * places it follows (their transforms composed: his figure in his body's group), where that frame's origin is in the figure's own (a waist's
 * up the body), their hands' parts, how much of them shows (0..1) */
export type Carrier = {
  on: () => THREE.Object3D | null | undefined
  chain?: () => readonly (THREE.Object3D | null | undefined)[]
  base?: readonly [number, number, number]
  hands?: () => readonly (THREE.Object3D | null | undefined)[]
  fade?: () => number
}

const INV = new THREE.Matrix4(), FINV = new THREE.Matrix4(), M = new THREE.Matrix4(), F = new THREE.Matrix4(), C = new THREE.Matrix4()
const AT = new THREE.Vector3(), TIP = new THREE.Vector3(), HAND = new THREE.Vector3(), V = new THREE.Vector3(), LEANT = new THREE.Euler()
const NONE: readonly PropBox[] = []
/** (scratch) the room there'd be at each of AWAY's steps back */
const ROOMS = new Float64Array(AWAY.steps + 1)
/** the room round its canopy leant `back` (as roomAt has it): its tip's place as it'll be drawn (the rod's tip, up its lean from the grip: worked
 * out from the frame here, F and INV, not read off its pivot, kept as it was while it's away), how far its rim reaches all the way open and how
 * low it comes */
function roomLeant(anchor: THREE.Object3D, back: number, props: readonly PropBox[]) {
  TIP.set(0, ROD_TIP, 0).applyEuler(LEANT.set(-back, 0, SHOULDER.out)).multiply(anchor.scale).add(anchor.position).applyMatrix4(F).applyMatrix4(INV)
  const reach = RIM * Math.cos(Math.max(0, RIM_DOWN - Math.hypot(back, SHOULDER.out))) * SHOULDER.size
  return roomAt(TIP.x, TIP.z, TIP.y - RIM * SHOULDER.size, TIP.y, reach, props)
}
/** (scratch: one mesh's bands as they're measured, measureProps) */
const BANDS = new Map<number, PropBox>()
/** (in development, for the probes: every one, in hand or not (`__brollies`): its group, in whose userData its state (`brolly`), the part it's on
 * (`part`) and where that is this frame in the way in's frame (`at`)) */
const BROLLIES = new Set<THREE.Group>()
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __brollies: BROLLIES })
/** whether it's drawn, all it's under shown (a figure put away, upstairs, gone home, a stand-in hidden while his own figure's drawn, carries nothing) */
const shown = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true }
/** none in hand: put back, and nothing of it on them */
function putAway(follow: THREE.Object3D, b: Brolly) {
  b.held = false; b.open = 0; b.wet = 0; b.back = 0; b.away = 0
  if (follow.parent) follow.removeFromParent()
  follow.visible = false
}

/** the ways out's frames (WAYS) in each scene, found once (looked for again only now and then while one isn't: the viewer's has none) */
const DOORS = new WeakMap<THREE.Object3D, { o: (THREE.Object3D | null)[]; looked: number }>()
function doorsOf(scene: THREE.Object3D, now: number) {
  let d = DOORS.get(scene)
  if (!d) DOORS.set(scene, (d = { o: WAYS.map(() => null), looked: -Infinity }))
  if (d.o.some((o) => !o?.parent) && now - d.looked > DOOR_LOOK_MS) { d.looked = now; for (let i = 0; i < WAYS.length; i++) if (!d.o[i]?.parent) d.o[i] = scene.getObjectByName(WAYS[i].name) ?? null }
  return d.o
}

/** the tall things' bands in the way in's frame, from their shown meshes' points as they stand (moved in the editor, the bamboo swaying):
 * each mesh's own, BAND deep (not their hit boxes, hidden; their shadows on the ground are under any canopy) */
function measureProps(root: THREE.Object3D, tall: ReadonlySet<string>, inv: THREE.Matrix4, out: PropBox[]) {
  out.length = 0
  root.traverse((o) => {
    if (!tall.has(o.userData.editId as string)) return
    o.traverseVisible((q) => {
      const m = q as THREE.Mesh, pos = m.isMesh ? m.geometry?.attributes?.position : undefined
      if (!pos) return
      M.multiplyMatrices(inv, m.matrixWorld)
      BANDS.clear()
      for (let i = 0; i < pos.count; i++) {
        V.fromBufferAttribute(pos, i).applyMatrix4(M)
        const k = Math.floor(V.y / BAND)
        let b = BANDS.get(k)
        if (!b) BANDS.set(k, (b = { x0: V.x, x1: V.x, z0: V.z, z1: V.z, y0: k * BAND, y1: (k + 1) * BAND }))
        else { b.x0 = Math.min(b.x0, V.x); b.x1 = Math.max(b.x1, V.x); b.z0 = Math.min(b.z0, V.z); b.z1 = Math.max(b.z1, V.z) }
      }
      BANDS.forEach((b) => out.push(b))
    })
  })
}

const norm3 = (e: ArrayLike<number>, i: number) => Math.hypot(e[i], e[i + 1], e[i + 2]) || 1

export const HeldUmbrella = memo(function HeldUmbrella({ carry }: { carry: Carrier }) {
  const kasa = useKasa()
  const scene = useThree((s) => s.scene)
  const u = useMemo(() => {
    const m = rainMats()
    // (follow: on the part it's carried on, at the place of the chain's last; anchor: at the grip, its size the world's, round however the
    // body's squashed; tilt: the rod's lean; the canopy on a pivot at the rod's tip, as a customer's)
    const follow = new THREE.Group(), anchor = new THREE.Group(), tilt = new THREE.Group(), pivot = new THREE.Group()
    const rod = new THREE.Mesh(kasa.rod, m.rod), canopy = new THREE.Mesh(kasa.canopy, m.canopy[COLOUR])
    pivot.position.y = ROD_TIP
    pivot.add(canopy)
    tilt.add(rod, pivot)
    anchor.add(tilt)
    follow.add(anchor)
    follow.name = 'held-umbrella'
    for (const x of [rod, canopy]) { x.castShadow = false; x.userData.rainGear = true; x.raycast = NO_RAY }
    follow.visible = false
    const b = newBrolly()
    // (for the probes: how it is, as it goes (game/staff/rainTrip's Brolly), where they are, and how far open the room round it lets it be)
    // (what each frame's step is told, the one kept and filled in, not a new one a frame)
    const at: BrollyAt = { x: 0, y: 0, z: 0, rain: 0, room: 1, overhead: false, away: 0 }
    if (import.meta.env.DEV) { follow.userData.brolly = b; follow.userData.at = at }
    return { follow, anchor, tilt, pivot, rod, canopy, rodMat: m.rod, canopyMat: m.canopy[COLOUR], fader: gearFader(), b, at, props: [] as PropBox[] }
  }, [kasa])
  /** (ms) when the tall things out front were last measured (measureProps) */
  const measured = useRef(-Infinity)
  useEffect(() => {
    if (import.meta.env.DEV) BROLLIES.add(u.follow)
    return () => { u.follow.removeFromParent(); u.fader.dispose(); if (import.meta.env.DEV) BROLLIES.delete(u.follow) }
  }, [u])
  useFrame((_, dt0) => {
    const dt = tick(dt0), now = performance.now(), { follow, anchor, tilt, pivot, b, at } = u
    const p = carry.on()
    // (nobody it's on, or they're not drawn: none in hand, nothing of it on them)
    const doors = p && shown(p) ? doorsOf(scene, now) : null
    if (!p || !doors?.[0]) { putAway(follow, b); return }
    // (where they are this frame, in the way in's frame, and how far forward they're leant: the part it's on placed afresh (what's over it
    // may have been hidden or kept still a while, its matrices then kept as they were: scene/render/hiddenMatrices), the chain's places (each
    // one's own transform) composed onto it. Not read off its own group, hidden while it's not in hand and so kept as it was as much as
    // SWEEP_MS (item 1764's second review: taken up as much as half a second late, at x2 more often than not out past the eave's edge))
    p.updateWorldMatrix(true, false)
    F.copy(p.matrixWorld)
    const chain = carry.chain?.()
    if (chain) {
      C.identity()
      for (let i = 0; i < chain.length; i++) {
        const c = chain[i]
        if (c) C.multiply(M.compose(c.position, c.quaternion, c.scale))
      }
      F.multiply(C)
    }
    const e = F.elements
    // (out by the front, or by the back door (item 1976); in, the front's)
    let way = 1, door = doors[1]
    if (door) AT.set(e[12], e[13], e[14]).applyMatrix4(INV.copy(door.matrixWorld).invert())
    if (!door || !outFront(AT.x, AT.y, AT.z)) { way = 0; door = doors[0]; AT.set(e[12], e[13], e[14]).applyMatrix4(INV.copy(door.matrixWorld).invert()) }
    const ys = norm3(e, 4), zh = Math.hypot(e[8], e[10]) || 1
    const lean = Math.atan2((e[4] * e[8] + e[6] * e[10]) / (ys * zh), e[5] / ys)
    const base = carry.base, by = base ? base[1] : 0
    // (a hand held up over the head: in the figure's frame)
    let overhead = false
    const hands = b.held ? carry.hands?.() : undefined
    if (hands) {
      FINV.copy(F).invert()
      for (let i = 0; i < hands.length; i++) {
        const h = hands[i]
        if (h && HAND.setFromMatrixPosition(h.matrixWorld).applyMatrix4(FINV).y + by > RAISED) overhead = true
      }
    }
    // (at the grip, its size the world's whatever the frame it's in: the bar's units' umbrella SHOULDER.size big, the body's squash undone)
    const up = SHOULDER.back + Math.max(LEVEL * Math.max(0, lean), b.back * (BACK_MOST - SHOULDER.back)), back = Math.min(BACK_MOST, up + b.away * AWAY.most)
    const g = SHOULDER.grip, k = SHOULDER.size * norm3(door.matrixWorld.elements, 0)
    anchor.position.set(g[0] - (base ? base[0] : 0), g[1] - by, g[2] - (base ? base[2] : 0))
    anchor.scale.set(k / norm3(e, 0), k / ys, k / norm3(e, 8))
    tilt.rotation.set(-back, 0, SHOULDER.out)
    // (the room round its canopy as it's leant; and out in the rain, how far back off a tall thing before them leaves it more: AWAY)
    let room = 1, away = 0
    if (b.held || AT.z > 0) {
      if (b.held && now - measured.current > PROPS_MS) { measured.current = now; measureProps(WAYS[way].within(door), WAYS[way].props, INV, u.props) }
      room = roomLeant(anchor, back, b.held ? u.props : NONE)
      if (b.held && openAt(AT.x, AT.z) >= 1) {
        for (let i = 0; i <= AWAY.steps; i++) ROOMS[i] = roomLeant(anchor, Math.min(BACK_MOST, up + (i / AWAY.steps) * AWAY.most), u.props)
        away = awayStep(ROOMS) / AWAY.steps
      }
    }
    const was = b.held
    at.x = AT.x; at.y = AT.y; at.z = AT.z; at.rain = OUT_RAIN.k; at.room = room; at.overhead = overhead; at.away = away
    brollyStep(b, at, dt)
    if (import.meta.env.DEV) { follow.userData.room = room; follow.userData.part = p }
    // (taken up: the tall things' places measured afresh for this time out)
    if (b.held && !was) measured.current = -Infinity
    // (on them only while it's in hand: it hung on them from the first, hidden, over the head (item 1764's second review), and FigureHit's box
    // round them took it in, a quarter again as tall (the name over them as high over the head), as the owner's stand-in's stride and his
    // figure's chest were measured with it)
    if (!b.held) { if (follow.parent) follow.removeFromParent(); follow.visible = false; return }
    if (follow.parent !== p) p.add(follow)
    if (chain) { follow.matrixAutoUpdate = false; follow.matrix.copy(C); follow.matrixWorldNeedsUpdate = true }
    // (faded with them, through its own copies of the shared materials while they're fading: gearFader)
    const fade = carry.fade?.() ?? 1
    follow.visible = fade > GEAR_SHOWN
    if (follow.visible) {
      const rm = u.fader.mat(u.rodMat, fade), cm = u.fader.mat(u.canopyMat, fade)
      if (u.rod.material !== rm) u.rod.material = rm
      if (u.canopy.material !== cm) u.canopy.material = cm
    }
    pivot.scale.setScalar(FURLED + (1 - FURLED) * b.open)
    if (follow.visible && b.open > 0.5) kasaUp(pivot, fade)
  })
  return null
})
