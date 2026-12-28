// (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) What the owner does with his tongs at a skewer, frame by frame: where on it they take
// it (item 1732), out to it, round him with it to where it goes and down into its place, and off it again. The ways are pure (game/staff/tongsWay);
// here they're given the piece, its place and what stands about, and what he acts out over it, how he leans and where he looks are told Boss
// (OWNER_GRILL). What's in the teeth goes where they are as they're drawn (staff/bossTongs' holdTongs), never ahead of them nor after them; and
// they're aimed all the way: put at the end of it in the first frame of the setting down, the whole skewer went a metre and more with them.
import * as THREE from 'three'
import { CARRY_S, carryAt, carryFree, FLIP_S, flipAt, flipFree, searS, type CarryPhase } from '@/game/staff/fireActs'
import { carryWay, coast, handOver, lineWay, newSweep, overAll, paceOver, RACK, reachS, reachUp, reachWay, rolled, setSweep, shoulderTo, sideways, sweepK, turnTo, type Standing } from '@/game/staff/tongsWay'
import { ALONG, COOK_NOTCH, FIRE_SHIFT, LAY, OWNER_GRILL } from '@/shops/grill/bar'
import { TOWER } from '@/shops/grill/kitchen/coalLayer'
import { TONGS_AIM, TONGS_TIP } from '@/shops/grill/staff/bossTongs'
import { CARRY_LEAN, CARRY_STEP, CHEF_CARRY } from './crew'
import { CHEF_AT, NOTCH_STEP } from './kitchen'
import type { Piece } from './piece'
import { hurry, ownRush } from './rush'
import { FATTY } from './tuning'

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const UP = new THREE.Vector3(0, 1, 0)
/** (s, item 1858) as quick as a reach gets, however much he hurries: any less and his hand's there in a frame or two */
const REACH_LEAST = 0.2

/** (item 1732) a skewer taken just under what's on it along its rod, at the least TONG_UP_MIN (the world's) up the rod from its end in the salt, at the
 * most TONG_UP_MOST of its length. Item 1829: so far under it (TONG_UNDER, the least and the most) that the tongs, coming at it from over it
 * (TONG_SLOPE up for each one back from it), go by under what's on it, whichever way that's turned: 1.5 cm under it, their arms went through the
 * nearer corner of all that's wide (an asparagus raft's 20 cm out from its rod) */
const TONG_UNDER = [0.028, 0.1] as const, TONG_SLOPE = 0.7, TONG_UP_MIN = 0.045, TONG_UP_MOST = 0.6
/** (item 1732) his tongs' teeth on it, as near as this (the world's), he's got it (or it's in its place): the reach and the setting down wait
 * till they are (his step over to it done), as long as TONG_WAIT_S more at the most, or TONG_SET_S over its place; out of their reach still, it's
 * slid the rest of the way to its place as he straightens (the old long chopsticks' reach) */
export const TONG_CATCH = 0.012
const TONG_WAIT_S = 1, TONG_SET_S = 0.25
/** (s) as long as he's waited for with his tongs not in his hand yet (his fan on its way back to its holder or his waist, 1.1 at the most; item 1843: them taken
 * up off their rest, 0.9, he turned to it first); then it's left to go by itself, as with nobody there to take it */
const TONG_COME_S = 2.4

/** where on a piece his tongs take it, all in its own frame, so it turns with it */
export type TongHold = {
  /** on its rod, and how thick that is there (the world's, at its size `s` as this was worked out) */
  at: THREE.Vector3; w: number; s: number
  /** its rod drawn out (on the tray by the fire): what was on it itself, near its lower end, through its thinner way */
  bare: THREE.Vector3; bareW: number
  /** which way its rod goes, from its point to its top; none: it has none (a potato) */
  u: THREE.Vector3 | null
  /** how far it goes on past there, and out to either side of its rod */
  up: number; wide: number
}
const ROD_INV = new THREE.Matrix4(), ROD_M = new THREE.Matrix4(), ROD_V = new THREE.Vector3(), ROD_S = new THREE.Vector3()
/** (item 1732) where on a piece the owner's tongs take it (its own frame, so it turns with it), and how thick it is there (the world's);
 * worked out once, kept on it: a skewer by its rod (its bamboo's points: the line through its two furthest apart, its end in the salt the
 * lower as it stands on the fire), just under what's on it; else (a potato) low on its middle, across its width */
export function holdOf(p: Piece): TongHold {
  const kept = p.node.userData.tongHold as TongHold | undefined
  if (kept) return kept
  const n = p.node
  n.updateWorldMatrix(true, true)
  ROD_INV.copy(n.matrixWorld).invert()
  const sw = n.getWorldScale(ROD_S).x || 1
  const food: THREE.Vector3[] = []
  // (its bamboo, rod by rod: its points joined by its faces (and where they meet, its sides' corners split for their hard edges))
  const keyOf = new Map<string, number>(), up: number[] = [], pts: THREE.Vector3[] = []
  const root = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
  n.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m.name.endsWith('_outline')) return
    const pos = m.geometry.attributes.position, idx = m.geometry.index
    ROD_M.multiplyMatrices(ROD_INV, m.matrixWorld)
    if (!(m.material as THREE.Material)?.name?.startsWith('BambooSkewer')) {
      for (let i = 0; i < pos.count; i++) food.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(ROD_M))
      return
    }
    const ids: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(ROD_M)
      const k = `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`
      let id = keyOf.get(k)
      if (id === undefined) { id = pts.length; keyOf.set(k, id); pts.push(v); up.push(id) }
      ids.push(id)
    }
    const nTri = idx ? idx.count : pos.count
    for (let t = 0; t + 2 < nTri; t += 3) {
      const a0 = root(ids[idx ? idx.getX(t) : t]), a1 = root(ids[idx ? idx.getX(t + 1) : t + 1]), a2 = root(ids[idx ? idx.getX(t + 2) : t + 2])
      up[a1] = a0; up[a2] = a0
    }
  })
  const rods = new Map<number, THREE.Vector3[]>()
  for (let i = 0; i < pts.length; i++) { const r = root(i); const l = rods.get(r); if (l) l.push(pts[i]); else rods.set(r, [pts[i]]) }
  // (each rod's two ends: its two points furthest apart, the one in the salt the lower as it stands on the fire; the rod taken, the one
  // whose end in the salt is the lowest)
  let rod: THREE.Vector3[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), low = Infinity
  for (const l of rods.values()) {
    if (l.length < 4) continue
    const c = l.reduce((s, q) => s.add(q), new THREE.Vector3()).divideScalar(l.length)
    const far = (from: THREE.Vector3) => l.reduce((x, q) => (q.distanceToSquared(from) > x.distanceToSquared(from) ? q : x), l[0])
    let e0 = far(c), e1 = far(e0)
    if (ROD_V.copy(e0).applyQuaternion(p.homeQ).y > ROD_S.copy(e1).applyQuaternion(p.homeQ).y) [e0, e1] = [e1, e0]
    const y = ROD_V.copy(e0).applyQuaternion(p.homeQ).y
    if (y < low) { low = y; rod = l; a = e0; b = e1 }
  }
  let hold: TongHold
  if (rod.length) {
    const u = b.clone().sub(a), len = u.length()
    u.divideScalar(len || 1)
    // (what's on it begins this far up it, and goes this far; and how far out from it at the widest)
    let s0 = len, s1 = 0, wide = 0, clear = len
    for (const f of food) {
      const s = ROD_V.copy(f).sub(a).dot(u), off = ROD_V.addScaledVector(u, -s).length()
      if (s > 0 && off < len) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); wide = Math.max(wide, off); clear = Math.min(clear, s - off * TONG_SLOPE) }
    }
    const under = Math.min(TONG_UNDER[1], Math.max(TONG_UNDER[0], (s0 - clear) * sw + 0.012))
    const s = Math.min(len * TONG_UP_MOST, Math.max(TONG_UP_MIN / sw, s0 - under / sw))
    // (how thick: twice the middling of its points' distances from its line (its point's few, near none))
    const ds = rod.map((q) => { const t = ROD_V.copy(q).sub(a).dot(u); return ROD_V.addScaledVector(u, -t).length() }).sort((x, y) => x - y)
    const bare = bareOf(food, a, u, s0, s1)
    hold = { at: a.clone().addScaledVector(u, s), w: Math.max(0.003, 2 * ds[Math.floor(ds.length * 0.6)] * sw), s: sw,
      bare: bare.at, bareW: Math.min(0.075, Math.max(0.008, bare.w * sw)), u, up: Math.max(len, s1) - s, wide }
  } else {
    const box = new THREE.Box3().setFromPoints(food)
    const at = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3())
    const sz = box.isEmpty() ? ROD_V.set(0.02, 0.02, 0.02) : box.getSize(ROD_V)
    at.y -= sz.y * 0.25
    const w = Math.min(0.08, Math.max(0.004, Math.min(sz.x, sz.z) * sw))
    hold = { at, w, s: sw, bare: at, bareW: w, u: null, up: sz.y * 0.75, wide: Math.max(sz.x, sz.z) / 2 }
  }
  n.userData.tongHold = hold
  return hold
}
/** near the lower end of what's on a rod (its line from `a` along `u`, what's on it from `s0` to `s1`): the middle of it there, and how thick it is the
 * way it's thinnest */
function bareOf(food: readonly THREE.Vector3[], a: THREE.Vector3, u: THREE.Vector3, s0: number, s1: number) {
  const e = new THREE.Vector3(Math.abs(u.x) < 0.8 ? 1 : 0, Math.abs(u.x) < 0.8 ? 0 : 1, 0).cross(u).normalize(), g = new THREE.Vector3().crossVectors(u, e)
  const s = s0 + (s1 - s0) * 0.25, at = [] as [number, number][]
  // (what's a tenth of the way either side of there; with nothing of its shape just there (a cube's corners), a little further)
  for (let near = Math.max(1e-4, (s1 - s0) * 0.1); at.length < 3 && near < s1 * 2; near *= 1.5) {
    at.length = 0
    for (const f of food) { ROD_V.copy(f).sub(a); if (Math.abs(ROD_V.dot(u) - s) < near) at.push([ROD_V.dot(e), ROD_V.dot(g)]) }
  }
  if (at.length < 3) return { at: a.clone().addScaledVector(u, s), w: 0 }
  let w = Infinity, x = 0, y = 0
  for (let i = 0; i < 8; i++) {
    const c = Math.cos((i * Math.PI) / 8), n = Math.sin((i * Math.PI) / 8)
    let lo = Infinity, hi = -Infinity
    for (const [p, q] of at) { const d = p * c + q * n; lo = Math.min(lo, d); hi = Math.max(hi, d) }
    if (hi - lo < w) { w = hi - lo; x = ((lo + hi) / 2) * c; y = ((lo + hi) / 2) * n }
  }
  return { at: a.clone().addScaledVector(u, s).addScaledVector(e, x).addScaledVector(g, y), w }
}

/** whether there's no rod in it (drawn out as it came down on the tray, or none pushed through it) */
const rodless = (p: Piece) => p.pullAt !== undefined || p.skewerAt === undefined
/** from its origin to where they hold it, turned as `q` turns it, at the size it's drawn at */
export const gripTo = (p: Piece, h: TongHold, q: THREE.Quaternion, out: THREE.Vector3) => out.copy(rodless(p) ? h.bare : h.at).multiply(p.node.scale).applyQuaternion(q)
/** which way its rod goes turned so (its point to its top); with none, `none` */
export const lineOf = (p: Piece, h: TongHold, q: THREE.Quaternion, none: THREE.Vector3, out: THREE.Vector3) =>
  (h.u ? out.copy(h.u).multiply(p.node.scale).applyQuaternion(q).normalize() : out.copy(none))
/** the top of it as it's drawn (its parent's frame): the end of its rod, or of what's on it if that goes on past it */
export function topOf(p: Piece, out: THREE.Vector3) {
  const h = holdOf(p)
  lineOf(p, h, p.node.quaternion, UP, out).multiplyScalar(h.up * p.node.scale.x)
  return out.add(p.node.position).add(gripTo(p, h, p.node.quaternion, TOP))
}
const TOP = new THREE.Vector3()
/** `k` (0..1) of the way from where they hold it to the top of it, as it's drawn (its parent's frame) */
export function alongOf(p: Piece, k: number, out: THREE.Vector3) {
  const h = holdOf(p)
  lineOf(p, h, p.node.quaternion, UP, out).multiplyScalar(h.up * p.node.scale.x * k)
  return out.add(p.node.position).add(gripTo(p, h, p.node.quaternion, TOP))
}

/** his place at the fire, on the notch's step, and as far along it either way and forward as he can stand (the seasonings' rack hangs before him) */
export const HOME = new THREE.Vector3(CHEF_AT.x, CHEF_AT.y + NOTCH_STEP.h, CHEF_AT.z)
const SHIFT = FIRE_SHIFT.dot(ALONG), HOME_LAY = HOME.dot(LAY), HOME_ALONG = HOME.dot(ALONG)
/** (item 1829) no nearer than this to what he's to take or set down: his tongs' length and his arm before him (as near as he could get to the tray beside
 * him, the hand he had them in was in his own middle) */
const TONG_OFF = 1.2
/** where he stands to something at `v` in the notch: over toward it as far as he can, TONG_OFF from it, hardly forward */
export function standTo(v: THREE.Vector3, out: THREE.Vector3) {
  const va = v.dot(ALONG), l = THREE.MathUtils.clamp(v.dot(LAY), HOME_LAY - CARRY_STEP, HOME_LAY)
  const a = THREE.MathUtils.clamp(va, COOK_NOTCH.along[0] + 0.32 - SHIFT, COOK_NOTCH.along[1] - 0.32 - SHIFT)
  const off = Math.sqrt(Math.max(0, TONG_OFF ** 2 - (v.dot(LAY) - l) ** 2))
  const to = va > HOME_ALONG ? Math.max(HOME_ALONG, Math.min(a, va - off)) : Math.min(HOME_ALONG, Math.max(a, va + off))
  return out.copy(ALONG).multiplyScalar(to).addScaledVector(LAY, l).setY(HOME.y)
}
const LEAN_AT = new THREE.Vector3()
/** how far he leans to something: hardly to what's right by him, further the further it is from where he stands to it */
export const leanTo = (v: THREE.Vector3) => { standTo(v, LEAN_AT); return CARRY_LEAN * (0.35 + 1.05 * soft((Math.hypot(v.x - LEAN_AT.x, v.z - LEAN_AT.z) - 0.9) / 0.8)) }
/** where their teeth are as he stands by with them in his hand: up before him, just this side of the rack */
export const TEETH_HOME = HOME.clone().addScaledVector(LAY, -0.85).addScaledVector(ALONG, -0.28).setY(0.41)

/** taken up: what he's at from now on. The one place any carrying of his begins */
export function takeUp(p: Piece, kind: 'toFire' | 'toPlate') {
  const C = CHEF_CARRY
  C.key = p.key; C.kind = kind; C.phase = 'reach'; C.t = 0; SEARING.on = 'no'
  C.from.copy(p.node.position); C.fromQ.copy(p.node.quaternion)
  NOW.step = 'none'
}

/** let go of, not set down where it goes: it goes on there by itself, if it's still there to (`p`) */
export function dropIt(p?: Piece) {
  const C = CHEF_CARRY
  if (p) p.node.userData.placeK = 0
  TWO.drop()
  C.key = null; C.phase = 'idle'; C.lean = 0; C.hold = false
  NOW.step = 'none'
}

/** their teeth's middle in the fire's frame, as last drawn, and how fast it's going (a second of the game's) */
export const TEETH = { on: false, at: new THREE.Vector3(), v: new THREE.Vector3() }
const WAS = new THREE.Vector3()
/** each frame first, `dt` s on: `f`, the fire's frame */
export function teethNow(f: THREE.Object3D, dt: number) {
  if (!TONGS_TIP.on) { TEETH.on = false; TEETH.v.set(0, 0, 0); return }
  f.worldToLocal(WAS.copy(TONGS_TIP.at))
  if (!TEETH.on) TEETH.v.set(0, 0, 0)
  else if (dt > 1e-4) TEETH.v.subVectors(WAS, TEETH.at).divideScalar(dt).clampLength(0, 4)
  TEETH.at.copy(WAS)
  TEETH.on = true
}
/** the seasonings' rack before him: its middle, as it hung when he last set about something */
const HUNG = new THREE.Vector3()
/** what stands about the fire that they're not to go through, but `but`: each skewer there from its hold up, and the seasonings' rack before him (`rack`,
 * its middle) as posts along it */
const POOL: Standing[] = [], THERE: Standing[] = []
const S1 = new THREE.Vector3(), S2 = new THREE.Vector3()
export function standing(all: readonly Piece[], but: Piece | undefined, rack: THREE.Vector3): readonly Standing[] {
  let i = 0
  const put = (x: number, z: number, r: number, top: number) => { const o = (POOL[i] ??= { x: 0, z: 0, r: 0, top: 0 }); o.x = x; o.z = z; o.r = r; o.top = top; THERE[i++] = o }
  for (const q of all) {
    if (q === but || q.loose || q.collected || q.staged || q.fetching || q.homeFlight < 1 || q.eaten || q.trash >= 0 || !q.node.visible || !q.wasPresent) continue
    const h = holdOf(q)
    if (!h.u) continue
    gripTo(q, h, q.node.quaternion, S1).add(q.node.position)
    lineOf(q, h, q.node.quaternion, UP, S2).multiplyScalar(h.up * q.node.scale.x)
    put(S1.x + S2.x / 2, S1.z + S2.z / 2, h.wide * q.node.scale.x, S1.y + S2.y)
  }
  HUNG.copy(rack)
  for (let k = -3; k <= 3; k++) put(rack.x + ALONG.x * 0.27 * k, rack.z + ALONG.z * 0.27 * k, RACK.w + 0.04, RACK.top)
  THERE.length = i
  return THERE
}

const AIM_U = new THREE.Vector3()
/** aimed at `at` (the fire's frame `f`), rolled in his hand so what's along `line` lies between their two arms */
export function aimAt(f: THREE.Object3D, at: THREE.Vector3, line: THREE.Vector3) {
  TONGS_AIM.aim = true
  f.localToWorld(AIM_U.copy(at).add(line))
  f.localToWorld(TONGS_AIM.at.copy(at))
  TONGS_AIM.up.subVectors(AIM_U, TONGS_AIM.at)
  TONGS_AIM.over = handOver(at.dot(ALONG) - HUNG.dot(ALONG), at.dot(LAY) - HUNG.dot(LAY), HAND_BACK)
}
/** his hand so far back toward him of their teeth, as he has them out to something (Boss's TONGS_DIP: 0.38 long, 0.6 radians under level) */
const HAND_BACK = 0.31
/** something in them: as thick as it is there now, drawn where they are from here on, whichever's put in its place first this frame (`goes` false: it
 * stays where it stands, they're on it) */
export function inTeeth(p: Piece, h: TongHold, goes = true) {
  TONGS_AIM.holding = TONGS_TIP.on
  TONGS_AIM.rod = (rodless(p) ? h.bareW : h.w) * (p.node.getWorldScale(ROD_S).x / h.s)
  TONGS_AIM.piece = goes ? p.node : null
  TONGS_AIM.tip.copy(TONGS_TIP.at)
}
/** what he acts out over it (`t` 0..1 of the way through that), how free his tongs' hand is, and from how far round they come at it */
export function acts(id: 'lay' | 'lift' | 'turn', t: number, free: number, round: number) {
  const B = OWNER_GRILL.beat
  B.id = id; B.t = t; B.free = free; B.side = NOW.side; B.wind = round
}
/** (putting one on the fire or taking it off: how far on he is, 0..1 of this step) */
export const beat = (phase: CarryPhase, k: number, round: number) =>
  acts(CHEF_CARRY.kind === 'toFire' ? 'lay' : 'lift', carryAt(phase, k * CARRY_S[phase]), carryFree(phase, k), round)
/** his eyes on `v` (the fire's frame) */
export function lookAt(f: THREE.Object3D, v: THREE.Vector3) { f.localToWorld(OWNER_GRILL.look.copy(v)); OWNER_GRILL.looking = true }

/** where he is with the one he has: which way it's been worked out for; from when and how long, how high over; from where (his teeth's, and their speed
 * then), round where he stands; which way round he goes with it; how far round to a side his tongs come at it where it is and where it goes (sideways);
 * over: how much longer or shorter about it, how much of a turn round its own rod is left between the two places, and how far off it the teeth
 * were as they closed on it (a hair, or as far as they were short of it), gone from there to them over TONG_EASE; off: how long since he let go of
 * it, how far he leant then, which way it lay, whether it's one he's turned over where it stands */
export const NOW = {
  step: 'none' as 'none' | 'reach' | 'over' | 'off',
  began: 0, s: 0.3, up: 0, from: new THREE.Vector3(), v: new THREE.Vector3(), him: new THREE.Vector3(),
  side: 1, round0: 0, round1: 0, pace: 1, roll: 0, off: new THREE.Vector3(),
  t: 0, lean: 0, line: new THREE.Vector3(), turn: false,
}
const TONG_EASE = 0.12
/**
 * (Item 2025, the owner's 「整個照影片改」) one with a skin to it held over the flames out of the tower's top on its way from the fire to its plate (fireActs' searS): `on`, on its way
 * there, over them or gone on; how long he holds it there; where its middle's to be, and where it's to be for that. Its `roll` to and fro there (radians), and how
 * far down toward them and up again (metres); how high over the tower's top, no lower and no higher than so
 */
export const SEARING = { on: 'no' as 'no' | 'to' | 'over' | 'done', s: 0, key: null as string | null, since: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __searing: SEARING })
/** whether it's one with a skin to it, off the fire on its rod; and (s) how long it'd be held over them, taken off this moment (nought: straight to its plate). (Item 1965) one that's held so goes by
 * itself, never two in his tongs over the flames; two that go straight there on the one trip count as one of `since` */
const skinOn = (p: Piece) => !p.tonged && p.container !== 'cat' && FATTY.test(p.id) && !!holdOf(p).u
export const searsNow = (p: Piece) => (skinOn(p) ? searS(ownRush(), OWNER_GRILL.lit ? TOWER.top : 0, SEARING.since) : 0)
const SEAR_AT = new THREE.Vector3(), SEAR_TO = new THREE.Vector3(), SEAR = { roll: 0.8, dip: 0.06, over: 0.2, least: 0.66, most: 1.02 }
function searTo(p: Piece, destQ: THREE.Quaternion) {
  const n = p.node
  SEAR_AT.set(0, Math.min(SEAR.most, Math.max(SEAR.least, TOWER.top + SEAR.over)), 0)
  // (its middle over them, turned as it's to lie on its plate)
  alongOf(p, 0.5, SEAR_TO).sub(n.position).applyQuaternion(Q1.copy(n.quaternion).invert()).applyQuaternion(destQ)
  return SEAR_TO.subVectors(SEAR_AT, SEAR_TO)
}
/** home from it with nothing in them so much slower than out to it; and (s) by then after he's let go he can be at the next, from wherever they are */
const TONG_HOME = 1.45, TONG_OFF_S = 0.16
const OVER = newSweep()
const M = new THREE.Vector3(), G = new THREE.Vector3(), L = new THREE.Vector3(), L0 = new THREE.Vector3(), L1 = new THREE.Vector3()
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion()
/** in how many steps its turning over is gone through */
const TURNS = 24
/** how it's been turned over, `k` (0..1) of the way, only by its line going from the one way to the other (nothing of a turn round it) */
function turnedOver(k: number, out: THREE.Quaternion) {
  out.identity()
  lineWay(0, OVER, L0)
  for (let i = 1; i <= Math.ceil(k * TURNS); i++) {
    lineWay(Math.min(k, i / TURNS), OVER, L1)
    out.premultiply(Q1.setFromUnitVectors(L0, L1))
    L0.copy(L1)
  }
  return out
}
/** how it's turned `k` of the way: from as it was to as it's to be; `L`, which way it lies then */
function turnAt(k: number, rodded: boolean, fromQ: THREE.Quaternion, toQ: THREE.Quaternion, out: THREE.Quaternion) {
  lineWay(k, OVER, L)
  if (k >= 1) return out.copy(toQ)
  if (!rodded) return out.slerpQuaternions(fromQ, toQ, soft((k - 0.1) / 0.7))
  turnedOver(k, out)
  return out.premultiply(Q2.setFromAxisAngle(L, NOW.roll * rolled(k))).multiply(fromQ)
}
/** the way over worked out, from where it is to `dest`, as he has it in his tongs */
export function setOver(p: Piece, h: TongHold, dest: THREE.Vector3, destQ: THREE.Quaternion, all: readonly Piece[], at: (key: string) => THREE.Vector3) {
  const C = CHEF_CARRY
  // (round half way between where he stands to the one and to the other)
  standTo(dest, G).add(standTo(C.from, M)).multiplyScalar(0.5)
  const him = NOW.him.copy(G)
  const from = NOW.from.copy(C.from).add(gripTo(p, h, C.fromQ, M)), to = NOW.v.copy(dest).add(gripTo(p, h, destQ, M))
  // (one with no rod to it: up out from among the others round the fire as they are, easily off a board or a tray)
  lineOf(p, h, C.fromQ, C.kind === 'toPlate' && !p.tonged ? UP : LAY, L0)
  lineOf(p, h, destQ, C.kind === 'toFire' ? UP : LAY, L1)
  NOW.off.copy(from).sub(TEETH.at)
  NOW.round1 = h.u ? sideways(shoulderTo(him, to, G), to, L1) : 0
  setSweep(OVER, him, from, to, L0, L1)
  overAll(OVER, standing(all, p, at('box')), h.up * p.node.scale.x, h.wide * p.node.scale.x)
  NOW.pace = paceOver(OVER) * hurry()
  if (h.u) {
    // (what turn round its own rod its line's going over leaves)
    turnedOver(1, Q2).multiply(C.fromQ)
    Q2.invert().premultiply(destQ)
    lineWay(1, OVER, L)
    const a = 2 * Math.atan2(Q2.x * L.x + Q2.y * L.y + Q2.z * L.z, Q2.w)
    NOW.roll = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a
  }
  NOW.step = 'over'
}

/** he sets off out to `p` as it is at `pos`, turned as `q`, stood to it already (CHEF_CARRY.stand), going round to his left with it after or to his right
 * (`side`): how long about it, how high over what's before him, how far round to a side of it they come. Their teeth in his hand (TEETH.on) */
export function setOff(p: Piece, h: TongHold, pos: THREE.Vector3, q: THREE.Quaternion, side: number, all: readonly Piece[], rack: THREE.Vector3) {
  NOW.step = 'reach'; NOW.side = side
  NOW.from.copy(TEETH.at); NOW.v.copy(TEETH.v); NOW.him.copy(CHEF_CARRY.stand)
  gripTo(p, h, q, G).add(pos)
  const quick = hurry()
  NOW.s = Math.max(REACH_LEAST, reachS(NOW.him, NOW.from, G) * quick); NOW.up = reachUp(NOW.him, NOW.from, G, standing(all, p, rack))
  NOW.round0 = h.u ? sideways(shoulderTo(NOW.him, G, M), G, lineOf(p, h, q, UP, L)) : 0
  TONGS_AIM.by = Math.max(0.24 * quick, NOW.s * 0.85)
  return NOW.s
}
/** on out to it, `t` s since he set off, turned to it and leaning in, further the further it is: how far he's come (0..1) */
export function outTo(f: THREE.Object3D, p: Piece, h: TongHold, pos: THREE.Vector3, q: THREE.Quaternion, t: number) {
  const k = Math.min(1, t / NOW.s)
  gripTo(p, h, q, G).add(pos)
  reachWay(k, NOW.him, NOW.from, G, NOW.up, M)
  M.x += coast(NOW.v.x, NOW.s, k); M.y += coast(NOW.v.y, NOW.s, k); M.z += coast(NOW.v.z, NOW.s, k)
  aimAt(f, M, lineOf(p, h, q, UP, L))
  CHEF_CARRY.lean = leanTo(pos) * soft(k / 0.6)
  return k
}
/** their teeth on it (or as near as they'll come, waited for `most` s), `over` s since they were to be */
export const onIt = (over: number, most: number) => over >= 0 && (over > most || TONGS_TIP.at.distanceTo(TONGS_AIM.at) < TONG_CATCH)
/** let go of it where it is, `q` its turn there, `round` how far round it they are: home from it from here on, as he'd have reached for it from there
 * (homeward), whatever he's at next breaking it off */
export function letGo(p: Piece, h: TongHold, q: THREE.Quaternion, round: number, all: readonly Piece[], rack: THREE.Vector3, turn = false) {
  TONGS_AIM.holding = false
  NOW.step = 'off'; NOW.t = 0; NOW.lean = CHEF_CARRY.lean; NOW.round1 = round; NOW.turn = turn
  lineOf(p, h, q, UP, NOW.line)
  if (NOW.line.y < 0) NOW.line.negate()
  if (TEETH.on) NOW.from.copy(TEETH.at)
  NOW.him.copy(CHEF_CARRY.stand)
  NOW.s = reachS(NOW.him, TEETH_HOME, NOW.from) * TONG_HOME; NOW.up = reachUp(NOW.him, TEETH_HOME, NOW.from, standing(all, turn ? p : undefined, rack))
}

/** (dev) how far his tongs' teeth were from where they took it up or set it down, as they did (tests/e2e/_carry1732.mjs) */
function caughtLog(phase: string, waited: number, at: THREE.Vector3) {
  if (!import.meta.env.DEV) return
  const log = ((window as unknown as { __tongsCaught?: object[] }).__tongsCaught ??= [])
  if (log.length < 400) log.push({ phase, kind: CHEF_CARRY.kind, cm: +(TONGS_TIP.at.distanceTo(TONGS_AIM.at) * 100).toFixed(2), waited: +waited.toFixed(2), dA: +at.dot(ALONG).toFixed(3), dL: +at.dot(LAY).toFixed(3) })
}

/**
 * (item 1965) Two of them on the one trip: what there is to do about the other (roasting/handful's, put here as it loads). `next`, the first in his tongs: true, on to another with it before he
 * goes; `between`, each frame: his way from the one to the next, or with the one left to its own place (this frame's answer; null: he carries what he has as ever); `ride`, the other along
 * with the one he has (`eased`, how much is left of how far off it his teeth closed on it); `then`, the one he had set down: on with the other; `drop`, let go of them
 */
export const TWO = {
  next: (_p: Piece, _h: TongHold): boolean => false,
  between: (_p: Piece, _h: TongHold, _dest: THREE.Vector3, _destQ: THREE.Quaternion, _all: readonly Piece[], _at: (key: string) => THREE.Vector3): 'on' | 'set' | null => null,
  ride: (_p: Piece, _h: TongHold, _eased: number) => {},
  then: (_p: Piece) => {},
  drop: () => {},
}

/**
 * The piece he has (CHEF_CARRY's, its `t` this frame's) a frame further on in his tongs, on its way to `dest`, turned as `destQ` there: `all` the
 * pieces, `at` where a thing of the grill's is (the seasonings' rack, 'box'). 'set': let go of in its place this frame; 'none': they never came to his
 * hand, he's not carrying it
 */
export function carryInTongs(p: Piece, dest: THREE.Vector3, destQ: THREE.Quaternion, all: readonly Piece[], at: (key: string) => THREE.Vector3): 'on' | 'set' | 'none' {
  const C = CHEF_CARRY, n = p.node, f = n.parent
  if (!f) return 'none'
  const h = holdOf(p)
  OWNER_GRILL.handY = NaN
  const two = TWO.between(p, h, dest, destQ, all, at)
  if (two) return two
  if (C.phase === 'reach') {
    // (their teeth out to it where it is, on the board, or standing in the fire: he turns to it and leans in, further the further it is)
    n.position.copy(C.from); n.quaternion.copy(C.fromQ)
    standTo(C.from, C.stand); C.face.copy(C.from); C.hold = false
    lookAt(f, C.from)
    if (NOW.step !== 'reach') {
      NOW.side = turnTo(C.stand, C.from, dest) >= 0 ? 1 : -1
      beat('reach', 0, 0)
      C.lean = 0
      if (!TEETH.on) return C.t > TONG_COME_S ? 'none' : 'on'
      setOff(p, h, C.from, C.fromQ, NOW.side, all, at('box'))
      NOW.began = C.t
    }
    const k = outTo(f, p, h, C.from, C.fromQ, C.t - NOW.began), over = C.t - NOW.began - NOW.s
    beat('reach', k, NOW.round0 * soft(k / 0.8))
    if (onIt(over, TONG_WAIT_S)) {
      const sears = C.kind === 'toPlate' ? searsNow(p) : 0
      if (C.kind === 'toPlate' && skinOn(p)) SEARING.since = sears ? 0 : SEARING.since + 1
      if (sears) TWO.drop(); else if (TWO.next(p, h)) return 'on'
      caughtLog('reach', over, C.from)
      SEARING.s = sears
      SEARING.on = SEARING.s ? 'to' : 'no'; SEARING.key = p.key
      setOver(p, h, SEARING.s ? searTo(p, destQ) : dest, destQ, all, at)
      C.phase = 'carry'; C.t = over < 0.1 ? over : 0
    }
    return 'on'
  }
  if (C.phase === 'carry' && (SEARING.on === 'to' || SEARING.on === 'over')) {
    standTo(SEAR_AT, C.stand); C.face.copy(SEAR_AT); C.hold = true
    lookAt(f, SEAR_AT)
    if (SEARING.on === 'to') {
      const t = C.t / NOW.pace, K = t < CARRY_S.carry ? sweepK('carry', t, OVER) : sweepK('place', t - CARRY_S.carry, OVER), eased = 1 - soft(C.t / TONG_EASE)
      carryWay(K, OVER, M)
      turnAt(K, true, C.fromQ, destQ, n.quaternion)
      n.position.copy(TEETH.on ? TEETH.at : M).sub(gripTo(p, h, n.quaternion, G))
      if (eased > 0 && TEETH.on) n.position.addScaledVector(NOW.off, eased)
      C.lean = leanTo(C.from) * (1 - soft(K / 0.35)) + leanTo(SEAR_AT) * soft((K - 0.4) / 0.4)
      beat('carry', 0.5 * K, NOW.round0 * (1 - soft(K / 0.35)) + NOW.round1 * soft((K - 0.55) / 0.3))
      if (t >= CARRY_S.carry + CARRY_S.place) { SEARING.on = 'over'; C.t = 0 }
    } else {
      const k = Math.min(1, C.t / SEARING.s)
      lineOf(p, h, destQ, LAY, L)
      n.quaternion.setFromAxisAngle(L, SEAR.roll * Math.sin(2 * Math.PI * k)).multiply(destQ)
      M.copy(SEAR_TO).add(gripTo(p, h, n.quaternion, G)); M.y -= SEAR.dip * Math.sin(Math.PI * k)
      n.position.copy(TEETH.on ? TEETH.at : M).sub(G)
      C.lean = leanTo(SEAR_AT)
      beat('carry', 0.5, NOW.round1)
      if (k >= 1) { C.from.copy(n.position); C.fromQ.copy(n.quaternion); setOver(p, h, dest, destQ, all, at); SEARING.on = 'done'; C.t = 0 }
    }
    aimAt(f, M, L)
    inTeeth(p, h)
    return 'on'
  }
  if (C.phase === 'carry' || C.phase === 'place') {
    // (one way, from out of the one place to down in the other: it over before him, he turning ahead of it)
    const s = CARRY_S[C.phase] * NOW.pace, k = Math.min(1, C.t / s), K = sweepK(C.phase, C.t / NOW.pace, OVER)
    carryWay(K, OVER, M)
    // (to its place as that is just now: it comes down to its plate's size on the way, and the plate may have been moved)
    M.addScaledVector(gripTo(p, h, destQ, G).add(dest).sub(OVER.to as THREE.Vector3), soft(K))
    turnAt(K, !!h.u, C.fromQ, destQ, n.quaternion)
    n.position.copy(TEETH.on ? TEETH.at : M).sub(gripTo(p, h, n.quaternion, G))
    const eased = C.phase === 'carry' ? 1 - soft(C.t / TONG_EASE) : 0
    if (eased > 0 && TEETH.on) n.position.addScaledVector(NOW.off, eased)
    aimAt(f, M, L)
    inTeeth(p, h)
    TWO.ride(p, h, eased)
    standTo(dest, C.stand); C.face.copy(dest); C.hold = true
    lookAt(f, K < 0.25 ? n.position : dest)
    C.lean = leanTo(C.from) * (1 - soft(K / 0.35)) + leanTo(dest) * soft((K - 0.4) / 0.4)
    // (from over the flames: on from where his body was with it there)
    beat(C.phase, C.phase === 'carry' && SEARING.on === 'done' ? 0.5 + 0.5 * k : k, NOW.round0 * (1 - soft(K / 0.35)) + NOW.round1 * soft((K - 0.55) / 0.3))
    if (C.phase === 'carry') { if (k >= 1) { C.phase = 'place'; C.t -= s } return 'on' }
    // (onto a plate or into a box: coming down to its size there as it's set down)
    if (C.kind === 'toPlate') n.userData.placeK = k
    if (k < 1 || (C.t < s + TONG_SET_S && TONGS_TIP.on && TONGS_TIP.at.distanceTo(TONGS_AIM.at) >= TONG_CATCH)) return 'on'
    caughtLog('place', C.t - s, dest)
    C.phase = 'back'; C.t = 0
    n.userData.placeK = 0
    C.from.copy(n.position); C.fromQ.copy(n.quaternion)
    letGo(p, h, destQ, NOW.round1, all, at('box'))
    TWO.then(p)
    return 'set'
  }
  // (it's in its place, put there by the fire's or the plate's own from here on: slid to it from where it was let go, a hair off, or as far as his
  // tongs were short of it; he straightens, their teeth off it on the level, then up and home)
  const e = soft(C.t / 0.12)
  if (e < 1) { n.position.lerpVectors(C.from, n.position, e); n.quaternion.slerpQuaternions(C.fromQ, n.quaternion, e) }
  NOW.t = C.t
  homeBy(f)
  if (C.t >= TONG_OFF_S) { C.phase = 'idle'; C.key = null }
  return 'on'
}
/** off it and home, NOW.t s since he let go: he straightens, round to his fire again, their teeth off it on the level first, then up and home, rolled
 * back upright in his hand on the way. False once he's there */
function homeBy(f: THREE.Object3D) {
  const C = CHEF_CARRY, k = Math.min(1, NOW.t / CARRY_S.back), u = Math.min(1, NOW.t / NOW.s)
  C.stand.copy(HOME); C.hold = false
  C.lean = NOW.lean * (1 - soft(k / 0.6))
  if (NOW.step !== 'off' || !TEETH.on || (k >= 1 && u >= 1)) { NOW.step = 'none'; C.lean = 0; return false }
  if (NOW.turn) { const b = Math.min(1, NOW.t / FLIP_S.back); acts('turn', flipAt('back', NOW.t), flipFree('back', b), NOW.round1 * (1 - soft(k))) }
  else beat('back', k, NOW.round1 * (1 - soft(k)))
  if (u > 0.4) C.face.copy(TEETH_HOME)
  reachWay(1 - u, NOW.him, TEETH_HOME, NOW.from, NOW.up, M)
  aimAt(f, M, L.copy(NOW.line).lerp(UP, soft(u / 0.7)))
  return true
}
/** with nothing in his tongs nor to be, `dt` s on: still on his way home from the last (false: he isn't). Whatever he's at next breaks it off */
export function homeward(f: THREE.Object3D, dt: number) {
  if (NOW.step !== 'off') return false
  NOW.t += dt
  OWNER_GRILL.handY = NaN
  return homeBy(f)
}
/** broken off: something else for his hands */
export const leaveOff = () => { if (NOW.step === 'off') NOW.step = 'none' }
/** let go of one only just now: their teeth not off it yet */
export const justOff = () => NOW.step === 'off' && NOW.t < TONG_OFF_S
