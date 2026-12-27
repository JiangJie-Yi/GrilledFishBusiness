/**
 * (item 1964, the owner's 「…然後增加一疊menu，總共12份」) Where each of the shop's twelve menus is as it goes (game/service/menus: whose, what for): in the pile on the till (decor there,
 * guestbar/menuPile); in a server's hands, taken off the top, held before them, laid down before a customer; open on the paper at a place, a finger going down it, shut and up over the
 * bar's edge into the drawer under it (item 1966, guestbar/seatTrays), and out of that again. Its hinge, its place and the hand on it are worked out here from the same clock, a frame at a
 * time, nothing made; GuestBar3D walks the servers and says when a customer's at theirs.
 */
import * as THREE from 'three'
import { FETCH_FROM, FETCH_MOST, fetchMenu, hurried, layMenu, MENU_ASK, MENU_WAIT, menuAt, menuBeat, menuHeld, menuKept, menusDue, newMenus, onPile, READ, returnMenu, stowMenu, takeMenu, TAKE_OUT, type Menu } from '@/game/service/menus'
import { MENU_SIZE, MENU_SLOT } from '@/game/service/seatTray'
import { keep } from '@/game/system/hotKeep'
import type { DashHand } from '@/scene/people/FolkFigure'
import { phoneInTray } from './qrScan'
import { facing, holdTray, intoTray, inTray, SEAT_TRAYS, TRAY, type PlaceAt } from './seatTrays'

/** one of them shut (blender/barmenu.py): across, head to foot, thick; as it lies its foot's to the reader (+z), its spine on their right (+x), its hinge half way up that */
export const MENU = MENU_SIZE
/** where one is just now, the world's: its back board's frame (its size in it), how far its cover's over (0 shut .. 1 flat beside it); `seen`, drawn out of the pile */
type Pose = { p: THREE.Vector3; q: THREE.Quaternion; cover: number; seen: boolean; from: THREE.Vector3; fromQ: THREE.Quaternion }
/** `want`, by place: who there wants one, since when, and the server off for it (-1: none); `pile`, its foot on the till; `ver` up as the pile's count changes; `given`, `back`, `without`: how
 * many so far, brought and put back, and gone without; `size`, the bar's own to the world's; `now`, the bar's clock as it was last looked at; `off`, put off by hand
 * to measure a night without them */
export const BAR_MENUS = keep(import.meta.hot, 'BAR_MENUS', {
  list: newMenus(), at: Array.from({ length: 12 }, (): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), cover: 0, seen: false, from: new THREE.Vector3(), fromQ: new THREE.Quaternion() })),
  want: new Map<number, { id: number; since: number; by: number }>(), pile: null as THREE.Object3D | null, ver: 1, given: 0, out: 0, back: 0, without: 0, size: 2, now: 0, off: false,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __menus: BAR_MENUS })

/** how each lies in the pile, a little off square as hands leave them (`up`, its turn from the foot; `n`, which): its place over the pile's foot, its turn */
export function pileSlot(up: number, n: number, p: THREE.Vector3) {
  const a = Math.sin(n * 12.9898) * 43758.5453, b = Math.sin(n * 78.233) * 43758.5453, u = a - Math.floor(a) - 0.5, v = b - Math.floor(b) - 0.5
  p.set(u * 0.005, up * (MENU.T + 0.0003), v * 0.006)
  return (u + v) * 0.075
}

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), QF = new THREE.Quaternion(), E = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k) }
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a))

/** laid shut before a customer at `st`: its middle; `over`, how far its cover's over (it's slid across as it opens, its spine to the place's middle), its foot on the paper */
const BEFORE = 0.052, PAPER_UP = 0.0022
function placeAt(st: PlaceAt, over: number, p: THREE.Vector3, q: THREE.Quaternion) {
  st.frame.localToWorld(p.copy(st.mid).addScaledVector(st.along, (MENU.W / 2) * over).addScaledVector(st.lay, BEFORE).setY(st.top + PAPER_UP))
  st.frame.getWorldQuaternion(QF)
  q.copy(QF.multiply(facing(st, 0, Q)))
}
/** where it lies in the drawer (across it, up off its felt, back from its front) */
const SLOT = MENU_SLOT, FLAT = [0, PAPER_UP, BEFORE, 0] as const
/** in the drawer at `seat`, as that stands now; or `k` (0 .. 1) of the way into it from before the customer */
function trayAt(st: PlaceAt, seat: number, k: number, p: THREE.Vector3, q: THREE.Quaternion) {
  const tip = k >= 1 ? 0 : intoTray(st, seat, MENU.D / 2, SLOT, FLAT, k, p)
  if (k >= 1) inTray(st, seat, SLOT, p)
  st.frame.localToWorld(p)
  st.frame.getWorldQuaternion(QF)
  q.copy(QF.multiply(facing(st, tip, Q)))
}
function pileAt(i: number, n: number, p: THREE.Vector3, q: THREE.Quaternion) {
  const g = BAR_MENUS.pile
  if (!g) return false
  g.updateWorldMatrix(true, false)
  const turn = pileSlot(i, n, p)
  g.localToWorld(p)
  q.copy(g.getWorldQuaternion(QF)).multiply(Q.setFromAxisAngle(Y, turn))
  return true
}

// ---- in a server's hands
/** a server's errand with them: bringing one to a place, or going round the drawers for those done with; those they've got in their hands; `phone`, at a phone left in the drawer they're at */
export type MenuJob = { kind: 'bring' | 'fetch'; seat: number; got: Menu[]; phone?: boolean }
export const MENU_PHASES: ReadonlySet<string> = new Set(['menuGo', 'menuUp', 'menuTo', 'menuLay', 'menuFor', 'menuGet', 'menuBack', 'menuDown'])
/** (their pace's seconds) at the pile: the hand on the top one, it up off it, before them; at a place: it down before the customer, let go of, a little bow; at a drawer: the right hand to its
 * pull, it out, in for the menu, up with it, the drawer pushed home with the left; (item 1966) for a phone somebody's left, that up before their eyes, a look at it, and into their apron's pocket; back on the pile: down, let go of,
 * squared */
export const TAKE = { grab: 0.4, s: 1.25 }, LAY = { from: 0.12, down: 0.8, let: 0.95, s: 1.6 }, GET = { reach: 0.35, out: 0.65, in: 0.85, up: 1.5, shut: 1.8, s: 1.9 }, FIND = { reach: 0.35, out: 0.65, in: 0.9, up: 1.5, shut: 1.8, look: 2.35, pocket: 2.8, s: 3.05 }, DOWN = { from: 0.1, down: 0.85, let: 0.95, s: 1.55 }
/** before them as they walk with it, its cover out, its head up, leant back a little (their own frame; its middle), and how far down its sides their hands are */
const HOLD = new THREE.Vector3(0, 0.485, 0.27), HOLD_Q = new THREE.Quaternion().setFromEuler(E.set(1.22, 0, 0)), SIDE = 0.018, LOW = 0.035
const carryAt = (o: THREE.Object3D, i: number, p: THREE.Vector3, q: THREE.Quaternion) => {
  // (more than one: behind the first, against them)
  p.copy(HOLD).addScaledVector(V2.set(0, 1, 0).applyQuaternion(HOLD_Q), -i * (MENU.T + 0.0008) * 1.2)
  o.localToWorld(p)
  q.copy(o.getWorldQuaternion(QF)).multiply(HOLD_Q)
}
/** where it is now kept, to be moved from */
const from = (a: Pose) => { a.from.copy(a.p); a.fromQ.copy(a.q) }
const between = (a: Pose, p: THREE.Vector3, q: THREE.Quaternion, k: number, arch: number) => {
  a.p.lerpVectors(a.from, p, k); a.p.y += arch * Math.sin(Math.PI * k)
  a.q.slerpQuaternions(a.fromQ, q, k)
}
/** how far over the pile's top they go to and from it: the bell stands between it and the server, and its button came up through them */
const LIFT = 0.1
/** `a` from where it was kept to `p`, `u` (0 .. 1) of the time gone: up to `high` first, across, and down; turned as it goes across */
const overIt = (a: Pose, p: THREE.Vector3, q: THREE.Quaternion, u: number, high: number) => {
  const across = ease((u - 0.18) / 0.6)
  a.p.lerpVectors(a.from, p, across)
  a.p.y = a.from.y + (high - a.from.y) * ease(u / 0.42)
  a.p.y += (p.y - a.p.y) * ease((u - 0.6) / 0.4)
  a.q.slerpQuaternions(a.fromQ, q, across)
}
/** the hand at a side of one (+1 its right, as it's read): by its edge, low down it */
const gripAt = (a: Pose, sd: number, size: number, out: THREE.Vector3) => out.set(sd * (MENU.W / 2 + SIDE) * size, 0, (MENU.D / 2 - LOW) * size).applyQuaternion(a.q).add(a.p)

/** taken off the pile into server `by`'s hands for place `seat` */
export function menuTaken(by: number, seat: number) {
  const m = takeMenu(BAR_MENUS.list, by, seat)
  if (!m) return null
  const a = BAR_MENUS.at[m.n]
  pileAt(onPile(BAR_MENUS.list).length, m.n, a.p, a.q)
  from(a)
  a.cover = 0
  BAR_MENUS.ver++
  return m
}
/** laid before the customer there */
export function menuLaid(m: Menu, now: number) { layMenu(m, now); BAR_MENUS.want.delete(m.seat); BAR_MENUS.given++ }
/** out of the drawer they're at into server `by`'s hands */
export function menuFetched(m: Menu, by: number) { from(BAR_MENUS.at[m.n]); fetchMenu(m, by) }
/** back on the pile */
export function menuReturned(m: Menu) { returnMenu(BAR_MENUS.list, m); BAR_MENUS.at[m.n].seen = false; BAR_MENUS.ver++; BAR_MENUS.back++ }

const RH = new THREE.Vector3(), LH = new THREE.Vector3(), P2 = new THREE.Vector3(), Q2 = new THREE.Quaternion()
/** (their own frame) their hands with nothing in them: at their sides */
const REST_R = new THREE.Vector3(0.29, 0.28, 0.08), REST_L = new THREE.Vector3(-0.29, 0.28, 0.08)
/** a drawer's pull as it stands, the world's: a mitten's middle on it, from before it */
export function pullAt(st: PlaceAt, seat: number, out: THREE.Vector3) {
  inTray(st, seat, null, out).addScaledVector(st.lay, -0.012)
  return st.frame.localToWorld(out)
}
/** (item 1966) a phone out of a drawer in a server's right hand (their own frame): before their eyes, its glass to them, leant back; in at their apron's pocket */
const SHOW = new THREE.Vector3(0.05, 0.56, 0.3), POCKET = new THREE.Vector3(0.09, 0.32, 0.1), SHOW_Q = new THREE.Quaternion().setFromEuler(E.set(0.5, 0, 0)), PM = new THREE.Matrix4(), PS = new THREE.Vector3()
const PP = new THREE.Vector3(), PQ = new THREE.Quaternion(), POCKET_Q = new THREE.Quaternion().setFromEuler(E.set(-0.1, 0, Math.PI))
function phonePose(t: number, seat: number, o: THREE.Object3D, H: { left: THREE.Vector3; right: THREE.Vector3 }, st: PlaceAt) {
  const F = FIND, id = SEAT_TRAYS.phones.get(seat), T = SEAT_TRAYS
  const open = span(t, F.reach, F.out) * (1 - span(t, F.up, F.shut))
  if (t >= F.reach && t < F.shut) holdTray(seat, open * 1.15)
  pullAt(st, seat, V)
  if (id !== undefined && t < F.in) {
    // (in there yet: the hand to the pull, the drawer out, in for it)
    H.right.lerpVectors(RH, V, ease(t / F.reach))
    phoneInTray(st, seat, PM)
    st.frame.localToWorld(P2.setFromMatrixPosition(PM))
    if (t > F.out) H.right.lerp(P2, span(t, F.out, F.in))
    H.left.copy(LH)
    return
  }
  const p = T.inHand
  if (!p) { H.right.copy(RH); H.left.copy(LH); return }
  // (up over the bar's edge before their eyes, looked at, down into the pocket; the left pushing the drawer home)
  const up = span(t, F.in, F.up), away = span(t, F.look, F.pocket)
  phoneInTray(st, seat, PM).decompose(PP, PQ, PS)
  st.frame.localToWorld(PP); PQ.premultiply(st.frame.getWorldQuaternion(QF))
  o.localToWorld(P2.copy(SHOW)); o.getWorldQuaternion(Q2)
  PP.lerp(P2, up); PP.y += 0.05 * size2() * Math.sin(Math.PI * up)
  // (back from under the top first)
  o.localToWorld(P2.copy(POCKET))
  PP.lerp(P2, away)
  PQ.slerp(QG.copy(Q2).multiply(SHOW_Q), up).slerp(QG.copy(Q2).multiply(POCKET_Q), away)
  p.m.compose(PP, PQ, PS.setScalar(BAR_MENUS.size)).premultiply(PM.copy(st.frame.matrixWorld).invert())
  p.shown = away < 0.98
  H.right.copy(PP).addScaledVector(V2.set(0, -1, 0).applyQuaternion(PQ), 0.072 * size2())
  if (t > F.pocket) H.right.lerp(RH, span(t, F.pocket, F.s))
  H.left.lerpVectors(LH, V, span(t, F.up - 0.35, F.up) * (1 - span(t, F.shut, F.shut + 0.25)))
}
const QG = new THREE.Quaternion(), size2 = () => BAR_MENUS.size
/** a server's hands this frame (`H`, the world's) and the menus in them; `st`, the place they're at */
export function menuPose(w: { phase: string; t: number; menu?: MenuJob }, o: THREE.Object3D, H: { left: THREE.Vector3; right: THREE.Vector3 }, st: PlaceAt | null) {
  const j = w.menu, B = BAR_MENUS, size = B.size
  if (!j) return
  o.updateWorldMatrix(true, false)
  o.localToWorld(RH.copy(REST_R)); o.localToWorld(LH.copy(REST_L))
  j.got.forEach((m, i) => {
    const a = B.at[m.n]
    a.seen = true; a.cover = 0
    carryAt(o, j.got.length - 1 - i, a.p, a.q)
  })
  const top = j.got.at(-1), a = top ? B.at[top.n] : null
  if (w.phase === 'menuGet' && j.phone && st) {
    phonePose(w.t, j.seat, o, H, st)
    // (a menu or two in the left the while)
    if (a) gripAt(B.at[j.got[0].n], -1, size, H.left)
    return
  }
  if (w.phase === 'menuUp') {
    // (the right hand to the top of the pile, the menu up off it to before them, the left coming up to its other side)
    if (!a) {
      const last = onPile(B.list).at(-1)
      if (last && pileAt(onPile(B.list).length - 1, last.n, P2, Q2)) { V.set((MENU.W / 2) * size, 0.012 * size, 0.03 * size).applyQuaternion(Q2).add(P2); H.right.lerpVectors(RH, V, ease(w.t / TAKE.grab)) } else H.right.copy(RH)
      H.left.copy(LH)
    } else {
      const u = clamp01((w.t - TAKE.grab) / (TAKE.s - 0.1 - TAKE.grab)), k = ease(u)
      P2.copy(a.p); Q2.copy(a.q)
      overIt(a, P2, Q2, u, a.from.y + LIFT * size)
      gripAt(a, 1, size, H.right)
      H.left.lerpVectors(LH, gripAt(a, -1, size, V), ease(k * 1.3 - 0.2))
    }
  } else if (w.phase === 'menuLay' && a && st) {
    // (down before the customer in both hands, turned round to them, let go of, the hands back)
    const k = span(w.t, LAY.from, LAY.down)
    if (w.t < LAY.from) from(a)
    placeAt(st, 0, P2, Q2)
    between(a, P2, Q2, k, 0.09 * size)
    // (their right hand on the side of it that's nearer them, whichever way up it's turned)
    const sd = gripAt(a, 1, size, V).distanceToSquared(RH) < gripAt(a, -1, size, V2).distanceToSquared(RH) ? 1 : -1
    gripAt(a, sd, size, H.right)
    H.left.lerpVectors(gripAt(a, -sd, size, V2), LH, k * 0.85)
  } else if (w.phase === 'menuLay' && st) {
    // (let go of: the hand back from it)
    placeAt(st, 0, P2, Q2)
    V.set((MENU.W / 2 + SIDE) * size, 0, (MENU.D / 2 - LOW) * size).applyQuaternion(Q2).add(P2)
    H.right.lerpVectors(V, RH, span(w.t, LAY.let, LAY.s - 0.15)); H.left.copy(LH)
  } else if (w.phase === 'menuGet' && st) {
    // (the right hand to the drawer's pull, out with it, in for what's in it, up before them; the left sends the drawer home)
    const open = span(w.t, GET.reach, GET.out) * (1 - span(w.t, GET.up, GET.shut))
    if (w.t >= GET.reach && w.t < GET.shut) holdTray(j.seat, open * 1.15)
    pullAt(st, j.seat, V)
    const mine = menuAt(B.list, j.seat)
    if (mine) {
      // (in the drawer yet)
      const b = B.at[mine.n]
      b.seen = SEAT_TRAYS.at[j.seat] > 0.004; b.cover = 0
      trayAt(st, j.seat, 1, b.p, b.q)
      H.right.lerpVectors(RH, V, ease(w.t / GET.reach))
      if (w.t > GET.out) H.right.lerp(V2.set(0.03, 0.012, MENU.D * 0.36).multiplyScalar(size).applyQuaternion(b.q).add(b.p), span(w.t, GET.out, GET.in))
      H.left.copy(j.got.length && a ? gripAt(B.at[j.got[0].n], -1, size, V2) : LH)
    } else if (a) {
      const k = span(w.t, GET.in, GET.up)
      P2.copy(a.p); Q2.copy(a.q)
      // (out from under the top the way it went in, and from over the edge up into their hands)
      const up = span(k, 0.45, 1)
      trayAt(st, j.seat, 1 - Math.min(1, k * 1.25) * 0.62, a.p, a.q)
      a.p.lerp(P2, up); a.q.slerp(Q2, up)
      V2.set(0.03, 0.012, MENU.D * 0.36).multiplyScalar(size).applyQuaternion(a.q).add(a.p)
      H.right.lerpVectors(V2, gripAt(a, 1, size, P2), up)
      const home = span(w.t, GET.up - 0.35, GET.up) * (1 - span(w.t, GET.shut, GET.s))
      H.left.lerpVectors(gripAt(a, -1, size, P2), V, home)
    } else { H.right.copy(RH); H.left.copy(LH) }
  } else if (w.phase === 'menuDown') {
    // (onto the pile, all of them at once, let go of, the pile patted square)
    const n0 = onPile(B.list).length, u = clamp01((w.t - DOWN.from) / (DOWN.down - DOWN.from)), k = ease(u)
    j.got.forEach((m, i) => { const b = B.at[m.n]; if (w.t < DOWN.from) from(b); pileAt(n0 + i, m.n, P2, Q2); overIt(b, P2, Q2, u, P2.y + LIFT * size) })
    if (a) { gripAt(a, 1, size, H.right); H.left.lerpVectors(gripAt(a, -1, size, V), LH, k) } else {
      const back = span(w.t, DOWN.let + 0.3, DOWN.s), pat = Math.sin(Math.PI * clamp01((w.t - DOWN.let) / 0.3)), last = onPile(B.list).at(-1)
      if (last) pileAt(n0 - 1, last.n, P2, Q2)
      V.set(0.02 * size, (0.03 + 0.03 * pat) * size, 0).applyQuaternion(Q2).add(P2)
      H.right.lerpVectors(V, RH, back); H.left.copy(LH)
    }
  } else if (a) {
    gripAt(a, 1, size, H.right)
    gripAt(a, -1, size, H.left)
  } else { H.right.copy(RH); H.left.copy(LH) }
}

// ---- before a customer
/** one sat down who'd like one (game/service/menus' wantsMenu): asked for, or the one in their own drawer to be taken out */
export function menuAsk(seat: number, id: number, now: number) {
  const m = menuAt(BAR_MENUS.list, seat)
  if (m?.at === 'drawer' && m.by < 0) { layMenu(m, now + TAKE_OUT); BAR_MENUS.want.delete(seat); BAR_MENUS.out++; return }
  BAR_MENUS.want.set(seat, { id, since: now, by: -1 })
}
/** whether one's before the customer at `seat`, or on its way there */
export const menuFor = (seat: number) => BAR_MENUS.want.has(seat) || menuAt(BAR_MENUS.list, seat)?.at === 'open'
/** (item 1961) whether whoever's sat at `seat` has one to pass the time with: in the drawer there (not under their phone in it), or in their hands */
export const menuToHand = (seat: number) => menuKept(BAR_MENUS.list, seat) && !SEAT_TRAYS.phones.has(seat)
/** (item 1961) those had out of the drawers in customers' hands (`has`, by place; drawn there by their figures: scene/people/FolkFigure), and back in them: once a frame */
export function menusInHand(has: (seat: number) => boolean) {
  for (const m of BAR_MENUS.list) if (m.at === 'drawer' || m.at === 'hand') { const h = has(m.seat); if (h !== (m.at === 'hand')) menuHeld(BAR_MENUS.list, m.seat, h) }
}
/** what a customer who asked for one is at, this frame: waiting for it, reading, what they'd like to be called out now ('told', once), done with it ('over'); 'without': none's coming.
 * `food`: theirs is on its way to them, so they're done with it at once */
export function menuTurn(seat: number, now: number, food: boolean): 'waits' | 'reads' | 'told' | 'over' | 'without' {
  const B = BAR_MENUS, m = menuAt(B.list, seat), w = B.want.get(seat)
  if (m?.at === 'open') {
    if (food && now >= m.t0) m.t0 -= hurried(now - m.t0)
    const t = now - m.t0, b = menuBeat(t)
    if (b.out > 0) holdTray(seat, b.out)
    if (!m.told && t >= READ.told) { m.told = true; return 'told' }
    if (t >= READ.over) { stowMenu(m); return 'over' }
    return 'reads'
  }
  if (!w) return m ? 'over' : 'without'
  const since = now - w.since
  if (food || since > (w.by < 0 ? MENU_ASK : MENU_WAIT)) { B.want.delete(seat); B.without++; return 'without' }
  return 'waits'
}
/** once a frame, before the servers choose: those gone who'd asked for one, or whose menu's still open before nobody */
export function menuSweep(sat: (seat: number, id: number) => boolean) {
  for (const [seat, w] of BAR_MENUS.want) if (!sat(seat, w.id)) BAR_MENUS.want.delete(seat)
  for (const m of BAR_MENUS.list) if (m.at === 'open' && !sat(m.seat, -1)) stowMenu(m)
}
/** the place of the one who's waited longest with no one off for it (-1: none) */
export function menuCall(): number {
  let best = -1, since = Infinity
  for (const [seat, w] of BAR_MENUS.want) if (w.by < 0 && w.since < since) { best = seat; since = w.since }
  return best
}
/** those to be fetched on a round from place `near`, where nobody's sat (`free`): as many as are worth it (`all`, getting ready: any) */
export function menuRound(near: number, all: boolean, free: (seat: number) => boolean) {
  const due = menusDue(BAR_MENUS.list, near, FETCH_MOST, free)
  return due.length >= (all ? 1 : FETCH_FROM) ? due : []
}
/** the next of those `by` has gone round for yet to be got (from place `near`); one somebody's sat down at since, or taken out again, left there */
export function menuNext(by: number, near: number, free: (seat: number) => boolean) {
  let best: Menu | null = null
  for (const m of BAR_MENUS.list) {
    if (m.by !== by || m.at !== 'drawer') continue
    if (!free(m.seat)) m.by = -1
    else if (!best || Math.abs(m.seat - near) < Math.abs(best.seat - near)) best = m
  }
  return best
}
/** server `by` off it: what they'd gone for left to the next, or to do without */
export function menuLet(by: number) {
  for (const m of BAR_MENUS.list) if (m.by === by && m.at === 'drawer') m.by = -1
  for (const [, w] of BAR_MENUS.want) if (w.by === by) w.by = -1
}
/** the day's put away: all twelve on the pile again */
export function menusHome() { for (const m of BAR_MENUS.list) if (m.at !== 'pile') { returnMenu(BAR_MENUS.list, m); BAR_MENUS.at[m.n].seen = false } BAR_MENUS.want.clear(); BAR_MENUS.ver++ }

/** where the open one at `st` is, `t` s into it */
function openAt(st: PlaceAt, seat: number, t: number, a: Pose) {
  const b = menuBeat(t)
  a.cover = b.cover
  if (b.stow > 0) trayAt(st, seat, b.stow, a.p, a.q)
  else placeAt(st, b.cover, a.p, a.q)
  // (in the shut drawer: not to be seen)
  a.seen = b.stow < 1 || SEAT_TRAYS.at[seat] > 0.004
  return b
}
/** (the reader's frame at a place: x to their right, z toward them, from the spread's middle on the paper) a point there, the world's */
const pageAt = (st: PlaceAt, x: number, y: number, z: number, out: THREE.Vector3) =>
  st.frame.localToWorld(out.copy(st.mid).addScaledVector(st.along, -x).addScaledVector(st.lay, BEFORE - z).setY(st.top + PAPER_UP + y))
/** each reader's hand as it goes from the one thing to the next (its place, its eyes', how far out it is; when) */
type Going = { at: THREE.Vector3; look: THREE.Vector3; out: number; t: number }
const GOING = new Map<number, Going>(), AT = new THREE.Vector3(), LOOK = new THREE.Vector3()
/** the customer's hand on the one open at `seat` as it is `now` (the bar's clock), for their figure this frame (null: none of it's theirs) */
export function menuHand(seat: number, st: () => PlaceAt | null, now: number, out: DashHand): DashHand | null {
  const m = menuAt(BAR_MENUS.list, seat), s = m?.at === 'open' ? st() : null
  if (!m || !s) { if (GOING.size) GOING.delete(seat); return null }
  const a = BAR_MENUS.at[m.n], b = openAt(s, seat, now - m.t0, a), size = BAR_MENUS.size
  let to = 1, held = false
  if (b.hand === 'cover') {
    // (its free edge up over the spine and down on the other side, a hand's breadth in from the foot)
    const r = Math.PI * b.cover, slid = (MENU.W / 2) * (1 - b.cover)
    pageAt(s, slid - Math.cos(r) * (MENU.W + 0.012), 0.02 + Math.sin(r) * MENU.W, 0.035, AT)
    pageAt(s, 0, 0, 0, LOOK)
  } else if (b.hand === 'page') {
    const f = b.finger ?? [0.62, 0.3], x = (f[0] - 0.5) * 2 * MENU.W + 0.045, z = (f[1] - 0.5) * MENU.D
    pageAt(s, x + 0.03, 0.036, z + 0.035, AT)
    pageAt(s, x, 0, z, LOOK)
  } else if (b.hand === 'pull') {
    pullAt(s, seat, AT)
    LOOK.copy(AT)
    held = b.out > 0.02
  } else if (b.hand === 'menu') {
    AT.set(0.03, 0.012, MENU.D * 0.36).multiplyScalar(size).applyQuaternion(a.q).add(a.p)
    LOOK.copy(a.p)
    held = true
  } else to = 0
  let g = GOING.get(seat)
  if (!g) { if (!to) return null; GOING.set(seat, g = { at: AT.clone(), look: LOOK.clone(), out: 0, t: now }) }
  const dt = now - g.t
  g.t = now
  if (dt > 0.6 || dt < 0) { g.at.copy(AT); g.look.copy(LOOK); g.out = 0 } else {
    const k = 1 - Math.exp(-dt * 13)
    if (to) { g.at.lerp(AT, k); g.look.lerp(LOOK, k) }
    g.out += (to - g.out) * (1 - Math.exp(-dt * 9))
  }
  if (!to && g.out < 0.02) return null
  out.at.copy(g.at); out.look.copy(g.look); out.out = g.out; out.held = held && g.out > 0.9; out.tip = 0; out.back = b.hand === 'pull' || b.hand === 'menu' ? 1 : 0
  return out
}
/** those open before customers this frame, and those in drawers that are out: where each is (GuestBar3D's, once a frame) */
export function menusOpen(now: number, seatAt: (seat: number) => PlaceAt | null) {
  BAR_MENUS.now = now
  for (const m of BAR_MENUS.list) {
    const a = BAR_MENUS.at[m.n]
    if (m.at === 'staff') continue
    if (m.at === 'hand') { a.seen = false; continue }
    const st = m.at === 'pile' ? null : seatAt(m.seat)
    if (!st) { a.seen = false; continue }
    if (m.at === 'open') openAt(st, m.seat, now - m.t0, a)
    else { a.cover = 0; a.seen = SEAT_TRAYS.at[m.seat] > 0.004; if (a.seen) trayAt(st, m.seat, 1, a.p, a.q) }
  }
}
/** (the drawer's own height over the floor, for a server's stoop to it) */
export const TRAY_Y = TRAY.y + TRAY.floor
