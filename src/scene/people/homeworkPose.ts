/*
 * (item 1961, the owner's 「有的小學生還會帶功課來寫，會坐比較久一些」) A primary pupil at their homework on the bar (game/guests/homework has what they're at): where the exercise book, their
 * pencil case and the rubber lie at their place, how the book comes up out of the bag at their side, opens, has a page turned and goes back; and what the hands, the pencil and the
 * head do with it. Both the figure (FolkFigure) and the things on the bar (shops/grill/guestbar/homework) go by it, so the hand's where the cover is.
 *
 * A place's own frame, in the shop's metres: x along the bar (+ toward the child's left), y up from the bar's top, z + away from them (bar.ts's `lay`), from the place's middle.
 */
import * as THREE from 'three'
import { PAGE_LINES, type Homework } from '@/game/guests/homework'
import { BOOK_BESIDE } from '@/game/service/placeSetting'
import { keep } from '@/game/system/hotKeep'

/** the exercise book open: a page's width and height, a half's thickness, how far out its middle lies: its foot just past the chopsticks on their rest (game/service/placeSetting's
 * `chop`), where the plate comes later, the child bent in over it */
export const BOOK_ON = { w: 0.128, h: 0.178, t: 0.0045, z: -0.022 } as const
/** the grid on its right-hand page: in from the edges (their right, the spine, the top, the foot), how many boxes down a line */
export const GRID = { side: 0.011, spine: 0.009, top: 0.014, foot: 0.01, boxes: 6 } as const
export const LINE_W = (BOOK_ON.w - GRID.side - GRID.spine) / PAGE_LINES, LINE_H = BOOK_ON.h - GRID.top - GRID.foot
/** the open book's spine is the place's middle; folded over beside the plate they've eaten off (`side`), its one page's middle is out there, the other half of it under it */
const spineX = (side: number) => (side ? side * BOOK_BESIDE.along + BOOK_ON.w / 2 : 0), midZ = (side: number) => (side ? BOOK_BESIDE.lay : BOOK_ON.z), pageY = (side: number) => (side ? 2 : 1) * BOOK_ON.t
/** the pencil case beside it (on their left, lying up the bar), the rubber past the right-hand page */
export const CASE_ON = { x: 0.176, z: -0.02, turn: -0.12, w: 0.046, h: 0.026, l: 0.142 } as const
export const RUBBER_ON = { x: -0.158, z: 0.03, turn: 0.5 } as const
/** where the bag hangs, under the bar's edge at their right */
const BAG = { x: -0.15, y: -0.13, z: -0.31 } as const

/** a child at theirs: the homework itself; their place's middle on the bar's top, which way it runs and which way's away from them (the world's, a metre of the bar's long: `s` of the
 * world's); which side who they came with sits (+1 their left, -1 their right, 0 nobody); whether the pencil's in their hand (the figure's to say: else it lies on the page) */
export type WorkAt = { h: Homework; mid: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3; s: number; mate: number; held: boolean;
  /** off their place just now (the toilet, the fridge): what's out stays on the bar, and it's not what they're at */
  off?: boolean }
export const WORKS = keep(import.meta.hot, 'WORKS', new Map<number, WorkAt>())

const sm = (x: number) => { const k = x <= 0 ? 0 : x >= 1 ? 1 : x; return k * k * (3 - 2 * k) }
const band = (k: number, a: number, b: number) => (k - a) / (b - a)

/** the book as it's seen: where its spine's foot is (its own frame's origin, the middle of the open book's back), how far it's shut (1 the right half over on the left), its tilt as
 * it's carried; the leaf being turned (`leaf` 0 on the left to 1 on the right, `tip` its outer half ahead or behind); the case's way out (0 in the bag, 1 beside it) */
export type BookSeen = { on: boolean; x: number; y: number; z: number; tilt: number; shut: number; leaf: number; tip: number; box: number; pencil: boolean
  /** folded over (only its right-hand page there), and being turned over: 0 to 1, the page they've written up to begin with, the next one down on top at the end */
  one: boolean; over: number }
export const newSeen = (): BookSeen => ({ on: false, x: 0, y: 0, z: 0, tilt: 0, shut: 0, leaf: 0, tip: 0, box: 0, pencil: false, one: false, over: 0 })
/** the beats of its coming out and of its going back (each a share of WORK_OUT_S, WORK_AWAY_S) */
export const OUT = { bag: 0.2, down: 0.52, open: 0.78, pencil: 0.9 } as const
export const AWAY = { pencil: 0.16, shut: 0.44, bag: 0.8 } as const
/** along its way between the bag (0) and the bar (1): up out of the bag first, then over the edge and down */
function carry(o: BookSeen, q: number, side: number) {
  const e = sm(q), half = BOOK_ON.w / 2, from = BAG.x + (side ? half : -half)
  // (shut, its left half is all there is of it (folded over, its right): carried by its middle)
  o.x = from + (spineX(side) - from) * e
  o.z = BAG.z + (midZ(side) - BAG.z) * sm(band(q, 0.3, 1))
  o.y += BAG.y * (1 - sm(q / 0.45)) + 0.075 * Math.sin(Math.PI * sm(band(q, 0.12, 1)))
  o.tilt = 0.9 * (1 - sm(band(q, 0.25, 0.95)))
}
export function bookSeen(h: Homework, o: BookSeen): BookSeen {
  const d = h.side
  o.x = spineX(d); o.y = d ? BOOK_ON.t : 0; o.z = midZ(d); o.tilt = 0; o.shut = 0; o.leaf = 0; o.tip = 0; o.box = 1; o.pencil = h.at === 'on'; o.on = h.at !== 'in'; o.one = d !== 0; o.over = 0
  if (h.at === 'out') {
    o.on = h.k > OUT.bag * 0.7
    o.shut = 1 - sm(band(h.k, OUT.down + 0.02, OUT.open))
    o.box = sm(band(h.k, OUT.down, OUT.open - 0.02))
    o.pencil = h.k > (d ? (OUT.down + OUT.pencil) / 2 : OUT.pencil)
    if (h.k < OUT.down) carry(o, band(h.k, OUT.bag * 0.7, OUT.down), d)
  } else if (h.at === 'away') {
    o.shut = sm(band(h.k, AWAY.pencil, AWAY.shut))
    o.box = 1 - sm(band(h.k, AWAY.pencil, AWAY.shut))
    o.pencil = h.k < AWAY.pencil * 0.8
    if (h.k > AWAY.shut) carry(o, 1 - band(h.k, AWAY.shut, AWAY.bag), d)
    if (h.k > AWAY.bag) o.on = false
  } else if (h.at === 'on' && h.beat === 'turn') {
    const k = h.k
    o.leaf = k < 0.24 ? 0 : k < 0.36 ? 0.06 * sm(band(k, 0.24, 0.36)) : 0.06 + 0.94 * sm(band(k, 0.36, 0.82))
    o.tip = k < 0.24 ? 0 : k < 0.4 ? 0.5 * sm(band(k, 0.24, 0.4)) : k < 0.8 ? 0.5 - 0.95 * sm(band(k, 0.4, 0.8)) : -0.45 * (1 - sm(band(k, 0.8, 1)))
    if (d) { o.leaf = o.tip = 0; o.over = sm(band(k, 0.24, 0.84)) }
  }
  // (folded over: no case beside it, nothing to shut)
  if (d) o.box = o.shut = 0
  return o
}

/** what the figure does with it */
export type WorkPose = {
  /** the hands' turns about x (the right's, the left's); how far each is at it (0 their own rest, 1 at it) */
  rightTurn: number; leftTurn: number; right: number; left: number
  /** the pencil in the right hand: which way it points, from its lead to its end (the body's frame), and whether it's the end that's at the page (rubbing out) */
  pencil: boolean; flip: boolean; axis: THREE.Vector3
  /** the head */
  yaw: number; pitch: number; roll: number
}
export const WORK_POSE: WorkPose = { rightTurn: 0, leftTurn: 0, right: 1, left: 1, pencil: false, flip: false, axis: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0 }
/** the pencil: how long; how far up it from the lead the hand's middle is (the figure's units) */
export const PENCIL = { l: 0.165, r: 0.0075, hold: 0.052 } as const
/** and where it lies on the open book while their hand's at something else: its middle, its turn; how much of the figure's it is (a child's size, in the bar's metres) */
export const PENCIL_ON = { x: -0.03, z: 0.012, turn: 0.95, k: 0.62 } as const
const WRITING = new THREE.Vector3(-0.34, 0.8, -0.44).normalize(), RAISED = new THREE.Vector3(-0.1, 0.95, 0.2).normalize()
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), SEEN = newSeen()
/** a point of the place, in the body's frame */
function at(out: THREE.Vector3, w: WorkAt, body: THREE.Object3D, x: number, y: number, z: number) {
  out.copy(w.mid).addScaledVector(w.along, x).addScaledVector(w.lay, z)
  out.y += y * w.s
  return body.worldToLocal(out)
}
/** where the lead is on the page as line `line` is `k` written (the place's frame) */
function onLine(out: THREE.Vector3, line: number, k: number, side: number) {
  return out.set(spineX(side) - (BOOK_ON.w - GRID.side) + (line + 0.5) * LINE_W, pageY(side), midZ(side) + BOOK_ON.h / 2 - GRID.top - k * LINE_H)
}
const lineAt = (h: Homework) => Math.max(0, Math.min(PAGE_LINES - 1, h.lines - PAGE_LINES * h.page))
const P = new THREE.Vector3()

/**
 * The hands' middles at it (`lp` the right's, `rp` the left's; given at their rest, the body's frame) and the pose besides. `lips` the lips, in the body's frame; `t` the shop's seconds
 */
export function workPose(w: WorkAt, body: THREE.Object3D, t: number, id: number, lips: THREE.Vector3, lp: THREE.Vector3, rp: THREE.Vector3): WorkPose {
  const o = WORK_POSE, h = w.h, k = h.k, d = h.side, s = bookSeen(h, SEEN), X = spineX(d), Y = pageY(d), Z = midZ(d)
  // (looked round to, folded over beside the plate)
  const aside = 0.3 * d
  o.rightTurn = -0.15; o.leftTurn = 0.1; o.right = 1; o.left = 1; o.pencil = s.pencil; o.flip = false; o.axis.copy(WRITING); o.yaw = -0.12; o.pitch = -0.42; o.roll = 0
  if (h.at === 'out' || h.at === 'away') {
    // (both hands on the shut book by its sides on its way; before that down to the bag, after it away from there)
    const carrying = h.at === 'out' ? k > OUT.bag * 0.7 && k < OUT.down : k > AWAY.shut && k < AWAY.bag
    const reachIn = h.at === 'out' ? sm(k / (OUT.bag * 0.7)) : 1 - sm(band(k, AWAY.bag, 1))
    if (carrying || (h.at === 'out' ? k <= OUT.bag * 0.7 : k >= AWAY.bag)) {
      const x = (carrying ? s.x : BAG.x + (d ? 0.5 : -0.5) * BOOK_ON.w) - (d ? BOOK_ON.w : 0), y = carrying ? s.y : BAG.y, z = carrying ? s.z : BAG.z
      lp.lerp(at(V, w, body, x - 0.012, y + 0.018, z - 0.05), carrying ? 1 : reachIn)
      rp.lerp(at(V, w, body, x + BOOK_ON.w + 0.012, y + 0.018, z - 0.05), carrying ? 1 : reachIn)
      o.rightTurn = o.leftTurn = -0.35 * (carrying ? 1 : reachIn)
      o.pitch = -0.36; o.yaw = -0.3 * (1 - (carrying ? sm(band(s.z, BAG.z, Z)) : 0)) + aside * (carrying ? sm(band(s.z, BAG.z, Z)) : 0)
      return o
    }
    if (d) {
      // (folded over: the left hand holding it down, the right back to the bag for the pencil, or to put it there)
      const dip = Math.sin(Math.PI * Math.max(0, Math.min(1, h.at === 'out' ? band(k, OUT.down, OUT.pencil) : band(k, 0, AWAY.shut * 0.8))))
      lp.copy(at(V, w, body, X - BOOK_ON.w * 0.5, Y + 0.05, Z)).lerp(at(V, w, body, BAG.x - 0.04, BAG.y + 0.03, BAG.z), sm(dip))
      rp.copy(at(V, w, body, X - 0.012, Y + 0.022, Z - 0.05))
      o.axis.copy(RAISED).lerp(WRITING, h.at === 'out' ? sm(band(k, OUT.pencil, 1)) : 1).normalize()
      o.yaw = aside * (1 - 0.6 * dip); o.pitch = -0.4
      return o
    }
    // (the right hand on the cover's free edge, over with it; the left out to the case and back: in for it, out with it)
    const a = s.shut * Math.PI, edge = at(V, w, body, -BOOK_ON.w * Math.cos(a), BOOK_ON.t + 0.012 + BOOK_ON.w * Math.sin(a), BOOK_ON.z - 0.03)
    lp.copy(edge)
    rp.copy(at(V, w, body, CASE_ON.x + 0.035 * (1 - s.box), 0.035 - 0.16 * (1 - s.box), CASE_ON.z - 0.05 - 0.3 * (1 - s.box)))
    // (the pencil out of the case, or back into it: the right hand over there for it)
    const over = h.at === 'out' ? sm(band(k, OUT.open, OUT.pencil)) * (1 - 0.4 * sm(band(k, OUT.pencil, 1))) : 1 - sm(band(k, AWAY.pencil * 0.6, AWAY.pencil))
    if (over > 0) lp.lerp(at(V, w, body, CASE_ON.x - 0.03, 0.05, CASE_ON.z - 0.02), over)
    if (h.at === 'out' && k > OUT.pencil) lp.lerp(at(V, w, body, -0.05, 0.07, BOOK_ON.z), sm(band(k, OUT.pencil, 1)))
    o.axis.copy(RAISED).lerp(WRITING, h.at === 'out' ? sm(band(k, OUT.pencil, 1)) : 1).normalize()
    o.yaw = -0.05 + 0.3 * over
    o.pitch = -0.38
    return o
  }
  // ---- at it
  const line = lineAt(h)
  // (the left hand flat on the left-hand page, holding it down)
  // (folded over, by the edge of the one page)
  rp.copy(at(V, w, body, d ? X - 0.012 : 0.062, Y + 0.022, Z - 0.05))
  o.leftTurn = 0.25
  onLine(P, line, 0, d)
  switch (h.beat) {
    case 'write': {
      // (box after box down the line: each character's strokes, a small hop to the next)
      const q = k * GRID.boxes, box = Math.floor(q), f = q - box, hop = f > 0.84 ? Math.sin(Math.PI * band(f, 0.84, 1)) : 0
      onLine(P, line, (box + 0.5 + (hop ? band(f, 0.84, 1) : 0)) / GRID.boxes, d)
      const go = f * 5.2 + id
      if (!hop) { P.x += LINE_W * 0.3 * Math.sin(go * 5.1) * Math.cos(go * 1.7); P.z -= (LINE_H / GRID.boxes) * (0.62 * f - 0.3 + 0.12 * Math.sin(go * 7.3)) }
      P.y += 0.006 * hop
      o.yaw = -0.14 + 0.1 * (line / PAGE_LINES)
      o.pitch = -0.4 - 0.05 * k
      break
    }
    case 'rub': {
      // (the last line back up from its foot, rubbed to and fro with the pencil's other end; then the crumbs brushed off)
      const q = Math.min(1, k * 1.25), last = Math.max(0, line - 1)
      onLine(P, last, 1 - q, d)
      if (q < 1) P.x += LINE_W * 0.34 * Math.sin(t * 31 + id)
      else P.set(P.x - 0.05 * Math.sin(((k - 0.8) / 0.2) * Math.PI * 3), Y + 0.012, Z)
      o.flip = true
      o.yaw = -0.14; o.pitch = -0.42 + 0.012 * Math.sin(t * 31 + id)
      break
    }
    case 'think': {
      // (the pencil's end at their lips, a nibble now and then; up at nothing, over to one side)
      const e = sm(k / 0.2) * (1 - sm(band(k, 0.82, 1))), nib = Math.max(0, Math.sin(t * 6.1 + id)) ** 4
      o.axis.set(0.42, 0.72, 0.1).lerp(WRITING, 1 - e).normalize()
      // (the hand that far below the lips along the pencil)
      V2.copy(lips).addScaledVector(o.axis, -(PENCIL.l - PENCIL.hold) - 0.004 + 0.006 * nib)
      at(V, w, body, P.x, P.y + 0.03, P.z).addScaledVector(o.axis, PENCIL.hold)
      lp.copy(V).lerp(V2, e)
      lp.z += 0.05 * Math.sin(Math.PI * Math.min(1, k / 0.2)) * (k < 0.2 ? 1 : 0)
      o.rightTurn = -0.15 - 0.75 * e
      const side = Math.sin(id * 1.7) > 0 ? 1 : -1
      o.yaw = -0.12 + (0.12 + 0.3 * side) * e; o.pitch = -0.4 + 0.5 * e; o.roll = 0.1 * side * e
      return o
    }
    case 'ask': {
      // (a finger of the left hand on the place, the pencil held up by the cheek; round to who they came with, or up at the staff)
      const e = sm(k / 0.16) * (1 - sm(band(k, 0.84, 1)))
      at(V, w, body, P.x, P.y + 0.03, P.z).addScaledVector(WRITING, PENCIL.hold)
      o.axis.copy(WRITING).lerp(RAISED, e).normalize()
      lp.copy(V).lerp(V2.set(-0.25, 0.47, 0.31), e)
      o.rightTurn = -0.15 - 0.6 * e
      rp.lerp(at(V, w, body, P.x + 0.03, Y + 0.03 + 0.012 * Math.abs(Math.sin(t * 5 + id)), P.z - 0.05), e)
      const see = e * (k < 0.55 ? 1 : 0.35 + 0.65 * sm(band(k, 0.62, 0.75)))
      o.yaw = -0.12 + (0.12 + 0.75 * w.mate) * see; o.pitch = -0.42 + 0.5 * see
      return o
    }
    case 'up': {
      const e = sm(k / 0.25) * (1 - sm(band(k, 0.8, 1)))
      P.y += 0.02 * e; P.z -= 0.02 * e
      const n = h.n + id
      o.yaw = -0.12 + (0.12 + 0.55 * Math.sin(n * 2.3)) * e; o.pitch = -0.42 + 0.46 * e
      break
    }
    case 'turn': {
      // (the page before them full: the left-hand leaf taken by its outer corner, over the spine and down on the right)
      // (folded over: the whole of it over, taken by its right edge)
      const a = (d ? s.over : s.leaf) * Math.PI, out = BOOK_ON.w * (d ? 0.47 : 0.94)
      const on = at(V2, w, body, d ? X - BOOK_ON.w / 2 - out * Math.cos(a) : out * Math.cos(a), Y + 0.014 + (d ? 2 : 1) * out * Math.sin(a), Z + (d ? 0.03 : 0.055))
      at(V, w, body, P.x, P.y + 0.03, P.z).addScaledVector(WRITING, PENCIL.hold)
      if (k < 0.24) { lp.copy(V).lerp(on, sm(k / 0.24)); lp.y += 0.05 * Math.sin((Math.PI * k) / 0.24) }
      else if (k < 0.84) lp.copy(on)
      else lp.copy(on).lerp(V, sm(band(k, 0.84, 1)))
      rp.lerp(at(V, w, body, d ? X + 0.03 : 0.1, Y + (d ? 0.05 : 0.022), Z - 0.11), sm(k / 0.2) * (1 - sm(band(k, 0.8, 1))))
      o.yaw = d ? aside : 0.14 - 0.28 * sm(band(k, 0.2, 0.8)); o.pitch = -0.4
      return o
    }
  }
  at(lp, w, body, P.x, P.y, P.z).addScaledVector(o.axis, PENCIL.hold)
  if (h.beat !== 'up') o.yaw += aside
  return o
}
