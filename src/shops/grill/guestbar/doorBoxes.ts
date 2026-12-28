// (item 1999, the owner's 「貨物運送改成送到門口即可，會由掌櫃簽收，如掌櫃不在由老闆，若老闆不在再由倉儲，然後最後是倉儲搬進儲藏室。」) The boxes a van's brought, wherever they are once they're off
// it: in stacks by the front door, in the arms of whoever carries them in, on the stock room's floor till they're put away. They're the shop's by then, not the van's: drawn from the
// orders themselves (stock/onOrder), so they're there with the van long gone, and after the page is loaded again. And what those of the shop's have to do with one another over them:
// who has which stack, who's in past the counter's end. Drawn by guestbar/delivery each frame, carried by guestbar/porter. No React.
import * as THREE from 'three'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { DOOR_COLUMNS, type BoxKind, type Order } from '@/game/stock/deliveries'
import { columnOf, levelOf, stacksOf, type Hand, type Hands, type Porter, type Stack } from '@/game/stock/doorStack'
import { LOTS_MOST, smooth } from '@/game/stock/vanRun'
import { keep } from '@/game/system/hotKeep'
import { OWNER_VIEW } from '@/scene/kit/viewNow'
import { TILL_STATE, type Counter } from '@/shops/grill/bar'
import { ON_ORDER } from '@/shops/grill/stock/onOrder'
import { managerSat } from '@/shops/grill/till/paying'
import { BOX, type Cargo } from './vanModel'
import { VAN_NOW } from './vanNow'

/** the way in from the street to the stock room (the room floor's frame), and the places along it by their numbers: before the shop short of the door's way, on the steps, in the doorway,
 * on the aisle, before the stock room; the stock room's doorway; the back wall's face there, where each stack goes down, and where whoever puts it there stands */
export type Way = { pts: THREE.Vector3[]; front: number; far: number; door: number; cut: number; sign: THREE.Vector3; lane: number; gate: THREE.Vector3; back: number; spots: THREE.Vector3[]; stands: THREE.Vector3[] }

/** the three columns by the front door (the room floor's frame, measured in the shop): on the gravel at the foot of its steps, before the stone lantern: clear of the menu board to the left
 * (5 cm between) and of those going up the steps and those waiting out the rain on them to the right; their boxes end on to the shop, so three stand there; and where one stands to them, out on the
 * earth between the gravel and the road */
const COLS = [0, 0.225, 0.45] as const, COL_Z = 4.57, STAND_Z = 4.925
export const COL_YAW = Math.PI / 2
/** which way whoever's at them faces */
export const TO_SHOP = Math.PI
export const colX = (place: number) => COLS[columnOf(place)], COL = { z: COL_Z, stand: STAND_Z } as const
/** signed for a step out from them, the driver to the left, by his truck's side, whoever signs to the right, by the door's: face to face, an arm's length each (`i`: how far along the way in),
 * with room between them and the stacks for another to take one up meanwhile; and at the till, up on the small step where those paying stand */
export const MEET = { driver: { x: 0.08, z: 5.38 }, signer: { x: 0.78, z: 5.36, i: 2.5 }, till: { x: 0.42, z: 2.85 } } as const
/** the ground right before the stacks (the floor's x and z, from and to): one at a time on it, the driver putting his down or one of the shop's own taking one up (from the counter's end on it's
 * his); and where the driver waits for it, a step off to his own side */
export const BEFORE = { x: [-0.46, 0.88], z: [4.62, 5.2], driver: { x: -0.52, z: 4.98 } } as const
/** ... and the way by that ground, at the road's edge, for the driver out from the till to his truck: past whoever's at the stacks, not through them; in again before the truck's side */
export const ROUND = [[0.7, 5.33], [-0.55, 5.33], [-0.9, 5.02]] as const
/** in the shop, a few steps in from the genkan: where the owner comes to it from his fire, and goes home from */
export const IN_BY = { x: 1.03, z: 2.3, i: 7.5 } as const

/** put down on the stock room's floor: its boxes, at which of the places there; how long ago (s) */
export type Pile = { key: string; kinds: BoxKind[]; slots: number[]; spot: number; t: number }
/** what guestbar/delivery has of the shop's ground, for those who carry them in */
export type DoorScene = {
  frame: THREE.Object3D; counters: Counter[]; way: () => Way | null
  /** room there for a step aside (the world's x, z); how high what's under a place is (the bar's frame) */
  room: (x: number, z: number) => boolean; under: (p: THREE.Vector3) => number
  /** what's in a stack just put down, said over it */
  float: (text: string, slot: number) => void
}
export const DOOR = keep(import.meta.hot, 'DOOR_BOXES', {
  scene: null as DoorScene | null, cargo: null as Cargo | null,
  /** which of the drawn boxes each is, by its order and its place in it */
  slots: new Map<string, number>(),
  /** the stacks somebody's on their way to, or has (doorStack's stackKey): whose, whether they're down to it by now, and whether it's off its pile, in their arms */
  held: new Map<string, { by: string; who: Porter; at?: boolean; up: boolean }>(),
  floor: [] as Pile[],
  /** the stock keeper as his own frame last had him; whether the owner could leave what he's at for it, and whether the player's hands are at his hearth, the doors shut, as guestbar/boxRound last had it */
  stock: { in: false, rest: false, free: false } as Hand, stockAt: -1e9,
  ownerFree: false, ownerKept: false, ownerAt: -1e9,
  /** (item 2029) the part-timers as guestbar/partPort last had them: whether one of them's in, and has a hand free */
  part: { in: false, free: false } as Hand, partAt: -1e9,
  /** (ms) who's in past the counter's end with a stack just now, or on their way out again: one at a time there */
  inside: '', insideAt: -1e9,
  /** (ms) and who's on the ground before the stacks (BEFORE); who of them is about to come out past the bar's gate to them (the owner; item 2029: or a part-timer) */
  stand: '', standAt: -1e9, comingAt: -1e9, comingBy: 'owner' as Porter,
  /** (ms) who's in the front doorway or on its steps, on their way out or in */
  step: '', stepOut: false, stepAt: -1e9,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __door: DOOR })
const FRESH = 500
/** the owner up, and down in the shop: at his place, or out on whichever of his rounds */
const ABOVE = new Set(['up', 'upstairs', 'bathUp', 'bathing', 'visitUp', 'visiting', 'safeUp', 'safing'])
const ownerIn = () => BOSS_BODY.bed === 'off' && !ABOVE.has(OWNER_VIEW.phase)
/** somebody in just now, and not off for their break, whose it is to carry them: the stock keeper, or (item 2029) a part-timer */
export function keeperAbout() {
  const now = performance.now()
  return (now - DOOR.stockAt < FRESH && DOOR.stock.in && !DOOR.stock.rest) || (now - DOOR.partAt < FRESH && DOOR.part.in && !DOOR.part.rest)
}
/** those who may see to it, as things stand */
export function handsNow(): Hands {
  const now = performance.now(), gone: Hand = { in: false, free: false }
  return {
    manager: managerSat() ? { in: true, free: TILL_STATE.k < 0 } : gone,
    owner: { in: ownerIn(), free: now - DOOR.ownerAt < FRESH && DOOR.ownerFree, kept: now - DOOR.ownerAt < FRESH && DOOR.ownerKept },
    stock: now - DOOR.stockAt < FRESH ? DOOR.stock : gone,
    part: now - DOOR.partAt < FRESH ? DOOR.part : gone,
  }
}
/** ... and for putting their name to it: one with a stack in his arms, or down to one, isn't free to till that's put down (the owner in the stock room with
 * one and the stock keeper's hands empty, it's the stock keeper: waited for, and off again once he'd signed, the last of it stood there a quarter of an hour of the shop's, in after the doors
 * opened); on his way out for one, his hands empty, he is: his name first, the driver not kept there till he's been in with it and out again */
export function signersNow(): Hands {
  const h = handsNow(), has = (who: Porter) => [...DOOR.held.values()].some((x) => x.who === who && (x.up || x.at))
  // (nor the stock keeper with the owner, or a part-timer, in there with theirs: he's not to set out against them, and they're by, or the owner's free to, in a moment)
  const against = oneInside() && [...DOOR.held.values()].some((x) => x.by === DOOR.inside && x.who !== 'stock')
  return { ...h, owner: { ...h.owner, free: h.owner.free && !has('owner') }, stock: { ...h.stock, free: h.stock.free && !has('stock') && !against } }
}
/** somebody in past the counter's end with a stack just now, or on their way out of there again */
export const oneInside = () => performance.now() - DOOR.insideAt < 300
/** whether the ground before the stacks is `by`'s just now, or nobody's and so his from now on: asked again each frame he's on his way on to it, and while he's there */
export function standMine(by: string): boolean {
  const now = performance.now()
  if (DOOR.stand !== by && now - DOOR.standAt < 300) return false
  DOOR.stand = by; DOOR.standAt = now
  return true
}
/** ... and the front doorway with its steps, for `by` to go through (`out`: from inside): one way at a time for those with boxes and the driver, the same way behind one another */
export function stepMine(by: string, out: boolean): boolean {
  const now = performance.now()
  if (DOOR.step !== by && DOOR.stepOut !== out && now - DOOR.stepAt < 300) return false
  DOOR.step = by; DOOR.stepOut = out; DOOR.stepAt = now
  return true
}
/** on them (the floor's z): kept his while he's there */
export const onStep = (z: number) => z > 2.5 && z < 4.75
export const onStand = (x: number, z: number) => x > BEFORE.x[0] && x < BEFORE.x[1] && z > BEFORE.z[0] && z < BEFORE.z[1]
/** whether there's a stack in the third column, up against where the owner stands to the stone lantern's window behind them: lit once it's carried in */
export const byLantern = () => stacksNow().some((s) => columnOf(s.place) === COLS.length - 1)
const AT_THEM = new THREE.Vector3()
/** he's out there at something else of his (`at`, the world's: the stone lantern), before the stacks: the ground there his meanwhile, whoever has one to put down or to take up a step off till he's done */
export function atStacks(by: string, at: THREE.Vector3) {
  const f = DOOR.scene?.frame
  if (f && onStand(f.worldToLocal(AT_THEM.copy(at)).x, AT_THEM.z)) standMine(by)
}
/** the keys of the stacks spoken for; of those, the ones off their pile */
export const heldKeys = () => new Set(DOOR.held.keys())
export const upKeys = () => new Set([...DOOR.held].filter(([, h]) => h.up).map(([k]) => k))
/** the stacks by the door as the orders are (worked out again only as those change) */
let of: { list: readonly Order[]; stacks: Stack[] } = { list: [], stacks: [] }
export const stacksNow = () => (of.list === ON_ORDER.orders.list ? of : (of = { list: ON_ORDER.orders.list, stacks: stacksOf(ON_ORDER.orders.list) })).stacks
/** how many there are, signed for, spoken for by nobody */
export function leftOut() {
  let n = 0
  for (const s of stacksNow()) if (s.signed && !DOOR.held.has(s.key)) n++
  return n
}

/** the drawn boxes for those of an order's: the ones they have, or the next that are free */
export function slotsFor(id: number, ks: readonly number[], kinds: readonly BoxKind[]): number[] {
  const c = DOOR.cargo
  if (!c) return ks.map(() => 0)
  const used = new Set(DOOR.slots.values())
  return ks.map((k, i) => {
    const key = `${id}:${k}`, was = DOOR.slots.get(key)
    if (was !== undefined) return was
    let s = 0
    while (s < c.slots.length - 1 && used.has(s)) s++
    used.add(s)
    DOOR.slots.set(key, s)
    c.slots[s].scale.setScalar(1)
    c.show(s, kinds[i])
    return s
  })
}
const letGo = (slot: number) => { DOOR.cargo?.show(slot, null); for (const [k, s] of DOOR.slots) if (s === slot) DOOR.slots.delete(k) }
/** a stack at a place (the floor's frame), its foot at `y` */
export function layStack(slots: readonly number[], kinds: readonly BoxKind[], x: number, y: number, z: number, yaw: number) {
  const c = DOOR.cargo
  if (!c) return
  for (let n = 0; n < slots.length; n++) {
    const b = c.slots[slots[n]]
    b.position.set(x, y, z)
    b.rotation.y = yaw
    y += BOX[kinds[n]].h
  }
}
export const heightOf = (kinds: readonly BoxKind[]) => kinds.reduce((h, k) => h + BOX[k].h, 0)
const kindsOf = (o: Order, ks: readonly number[]) => ks.map((k) => o.boxes[k].kind)

/** where a stack is on its way between somebody's arms and where it stands (`k`: 0 in their arms, 1 there): over whatever it goes on and down onto it, turned as it goes */
export type Pose = { x: number; y: number; z: number; yaw: number }
export function carryPose(arms: Pose, there: Pose, k: number, out: Pose): Pose {
  const up = there.y > arms.y - 0.02, f = up ? smooth((k - 0.28) / 0.62) : smooth(k * 1.2)
  out.x = arms.x + (there.x - arms.x) * f
  out.z = arms.z + (there.z - arms.z) * f
  out.y = up ? arms.y + (there.y + 0.03 - arms.y) * smooth(k / 0.42) - 0.03 * smooth((k - 0.86) / 0.14) : arms.y + (there.y - arms.y) * smooth((k - 0.12) / 0.88)
  // (a box looks the same turned right round: the shorter way of the two)
  const d = there.yaw - arms.yaw + Math.PI / 2, turn = d - Math.floor(d / Math.PI) * Math.PI - Math.PI / 2
  out.yaw = arms.yaw + turn * smooth(k * 1.15)
  return out
}
/** either side of a stack's lower box, a little nearer him than its middle, for hands held out as whoever faces `yaw` has it; the box turned `box` */
export function gripAt(fl: THREE.Object3D, kind: BoxKind, at: Pose, yaw: number, left: THREE.Vector3, right: THREE.Vector3) {
  const b = BOX[kind], a = at.yaw - yaw, half = (Math.abs(Math.cos(a)) * b.w + Math.abs(Math.sin(a)) * b.d) / 2 + 0.014, s = Math.sin(yaw), c = Math.cos(yaw), y = at.y + Math.min(0.11, b.h * 0.6)
  fl.localToWorld(left.set(at.x - s * 0.05 - c * half, y, at.z - c * 0.05 + s * half))
  fl.localToWorld(right.set(at.x - s * 0.05 + c * half, y, at.z - c * 0.05 - s * half))
}

/** one of the places on the stock room's floor for a stack: the far ones first; none free, the one there longest put away for it now */
export function floorFor(): number {
  const taken = new Set(DOOR.floor.map((p) => p.spot))
  for (let i = 0; i < LOTS_MOST; i++) if (!taken.has(i)) return i
  const old = DOOR.floor.reduce((a, b) => (b.t > a.t ? b : a))
  old.slots.forEach(letGo)
  DOOR.floor = DOOR.floor.filter((p) => p !== old)
  return old.spot
}
/** a place there kept for whoever's on their way in to it with a stack; the stack put down on it, or nothing after all */
export function keepFloor(by: string): number { const spot = floorFor(); DOOR.floor.push({ key: `~${by}`, kinds: [], slots: [], spot, t: -1e6 }); return spot }
export const dropFloor = (by: string) => { DOOR.floor = DOOR.floor.filter((p) => p.key !== `~${by}`) }

/** how high the ground is at each of the columns' feet (the floor's frame): it doesn't move */
const HIGH: number[] = [], AT = new THREE.Vector3()
function groundOf(c: number, sc: DoorScene) {
  if (HIGH[c] === undefined) { sc.frame.updateMatrix(); HIGH[c] = sc.under(AT.set(COLS[c], 0, COL_Z).applyMatrix4(sc.frame.matrix)) }
  return HIGH[c]
}
/** how high the foot of a stack at `place` is: on the ground, or on what's under it there still */
export function footOf(place: number): number {
  const sc = DOOR.scene
  if (!sc) return 0
  const s = levelOf(place) ? stacksNow().find((x) => x.place === place - DOOR_COLUMNS && !DOOR.held.get(x.key)?.up) : null, o = s && ON_ORDER.orders.list.find((x) => x.id === s.id)
  return groundOf(columnOf(place), sc) + (s && o ? heightOf(kindsOf(o, s.boxes)) : 0)
}
/** the stacks by the door as they're drawn, and the one each stands on: worked out as the orders change (or the boxes they're drawn with do), not each frame: at every one it made 14 kB of odds
 * and ends anew with five of them there */
type Laid = { key: string; first: string; col: number; kinds: BoxKind[]; slots: number[]; h: number; on: Laid | null }
const LAID = { list: null as readonly Order[] | null, cargo: null as Cargo | null, all: [] as Laid[] }
const stillLaid = (c: Cargo) => { for (const l of LAID.all) if (DOOR.slots.get(l.first) !== l.slots[0]) return false; return LAID.cargo === c }
function laidNow(c: Cargo): readonly Laid[] {
  const list = ON_ORDER.orders.list
  if (LAID.list === list && stillLaid(c)) return LAID.all
  const at = new Map<number, Laid>()
  LAID.list = list; LAID.cargo = c
  LAID.all = stacksNow().map((s) => {
    const kinds = kindsOf(list.find((x) => x.id === s.id)!, s.boxes), l: Laid = { key: s.key, first: `${s.id}:${s.boxes[0]}`, col: columnOf(s.place), kinds, slots: slotsFor(s.id, s.boxes, kinds), h: heightOf(kinds), on: null }
    at.set(s.place, l)
    return l
  })
  for (const [place, l] of at) l.on = at.get(place - DOOR_COLUMNS) ?? null
  return LAID.all
}
/** how high each column stands (0: nothing there), for what's pointed at and what goes round them */
export const PILED = [0, 0, 0]
/** where each of them stands, for those who go round them */
const COLUMN_AT = COLS.map((x): [number, number] => [x, COL_Z])
/** what the boxes drawn were last looked over by, for any gone some other way */
const SWEPT = { list: null as readonly Order[] | null, van: null as number | null, floor: -1, slots: -1 }

/** how long a stack stands on the stock room's floor before it's put away (s), and each of its boxes gone in */
const STANDS = 3.4, PUT = 0.3
/** each of them where it is this frame: by the door, or on the stock room's floor (those in somebody's arms, or on the van, are put where they are by whoever has them; `onVan`: whose van's
 * there, its boxes kept drawn) */
export function drawDoor(dt: number, onVan: number | null) {
  const c = DOOR.cargo, sc = DOOR.scene, list = ON_ORDER.orders.list
  if (!c || !sc) return
  if (!list.length && !DOOR.slots.size && !DOOR.floor.length) { PILED.fill(0); VAN_NOW.boxes = 0; VAN_NOW.stacks.length = 0; c.root.visible = false; return }
  PILED.fill(0)
  for (const l of laidNow(c)) {
    if (DOOR.held.get(l.key)?.up) continue
    const y = groundOf(l.col, sc) + (l.on && !DOOR.held.get(l.on.key)?.up ? l.on.h : 0)
    layStack(l.slots, l.kinds, COLS[l.col], y, COL_Z, COL_YAW)
    PILED[l.col] = Math.max(PILED[l.col], y - HIGH[l.col] + l.h)
  }
  VAN_NOW.stacks.length = 0
  for (let i = 0; i < COLS.length; i++) if (PILED[i]) VAN_NOW.stacks.push(COLUMN_AT[i])
  const w = DOOR.floor.length ? sc.way() : null
  VAN_NOW.boxes = 0
  for (let j = DOOR.floor.length - 1; j >= 0; j--) {
    const p = DOOR.floor[j], g = w?.spots[p.spot], n = p.slots.length
    p.t += dt
    if (g) layStack(p.slots, p.kinds, g.x, 0, g.z, Math.PI)
    // (put away: the upper one first)
    for (let i = 0; i < n; i++) c.slots[p.slots[n - 1 - i]].scale.setScalar(Math.max(1e-3, 1 - smooth((p.t - STANDS - i * PUT) / (PUT * 1.2))))
    if (p.t > STANDS + n * PUT + 0.1) { p.slots.forEach(letGo); DOOR.floor.splice(j, 1) } else VAN_NOW.boxes += n
  }
  // (gone some other way: everything brought in at once, the clock set on over it; or its van with it. Looked over as any of it changes)
  if (SWEPT.list !== list || SWEPT.van !== onVan || SWEPT.floor !== DOOR.floor.length || SWEPT.slots !== DOOR.slots.size) {
    for (const [key, slot] of [...DOOR.slots]) {
      if (DOOR.floor.some((p) => p.slots.includes(slot))) continue
      const [id, k] = key.split(':').map(Number), b = list.find((o) => o.id === id)?.boxes[k]
      if (!b || b.in || (b.door === undefined && id !== onVan)) letGo(slot)
    }
    SWEPT.list = list; SWEPT.van = onVan; SWEPT.floor = DOOR.floor.length; SWEPT.slots = DOOR.slots.size
  }
  c.root.visible = DOOR.slots.size > 0
}
