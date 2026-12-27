// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) How those upstairs hold themselves at the room's own things (dormChores): a hop up to the lamp's cord, the kettle round the table, the
// can over the plant, a hand out to a knob, the washing out of its drum, the mat wiped dry. Written with game/staff/poseKit as the rest of dormPoses are, in a figure's own frame; where the
// room's thing is there comes with it (`hand`: rooms/dorm/homeNow works it out of where they stand). Pure numbers.
import type { HoldId } from './dormActs'
import { carry, hop, supper } from './dormPoses'
import { O, PI, abs, armOut, at, both, bump, clamp, cos, floor, max, min, mix, odd, put, rest, seg, sin, to, type HandLie, type PoseIn } from './poseKit'

type At = { x: number; y: number; z: number }
/** nowhere said: before them, as high as a counter */
const AHEAD: At = { x: 0, y: 0.6, z: 0.42 }
/** the hop to the cord: when they leave the floor and are down on it again, and how high */
const JUMP = [0.5, 1.06] as const, HIGH = 0.27
/** higher than this (their own measure) they hop for it */
const HOPS = 0.98
/** things of both hands' */
const TWO: ReadonlySet<HoldId> = new Set<HoldId>(['noodle', 'mug', 'pudding', 'bag', 'bundle'])

/** how they get to it, by how far off an arm's length it is (their arms are short and stay so: item 2012, the owner's 「要不要拉長身子or跳躍來拿」): leant over to it, the shoulder of the hand that's after
 * it put forward (`sd`: that hand's side; 0 the two of them), drawn up long and on their toes for what's high; still looking at it */
function lean(h: At, k: number, sd: 1 | -1 | 0 = 0) {
  const over = max(0, Math.hypot(h.x - sd * 0.12, h.y - 0.475, h.z) - 0.34), high = clamp((h.y - 0.6) / 0.35), turn = sd ? min(0.55, over * 2.4) : 0
  O.a.bend += k * min(0.5, over * mix(1.7, 1.1, high) + max(0, 0.42 - h.y) * 0.7); O.a.up += k * 0.055 * clamp((h.y - 0.66) / 0.2); O.a.squash -= k * 0.12 * high
  O.a.twist -= sd * turn * k; O.a.ht += sd * turn * 0.6 * k; O.a.hn += k * (h.y > 0.72 ? -0.12 : 0.08)
}
/** a hand that's free, `k` of the way out to it from where it hangs (let go to swing again as it's back) */
function out(o: HandLie, sd: 1 | -1, k: number, x: number, y: number, z: number, rx = -0.9) {
  if (!o.k) { put(o, 0.3 * sd, 0.28, 0.08, -0.3); o.k = clamp(k * 6) }
  to(o, k, x, y, z, rx)
  o.on = max(o.on, k); o.arm = max(o.arm, armOut(o, sd) * k)
}
/** the hand for it: the one on its side, the other if that's got something */
const handFor = (h: At, hold: HoldId | null): [HandLie, 1 | -1] => ((hold === 'noodle' || h.x > 0.12) && hold !== 'mug' ? [O.r, 1] : [O.l, -1])

/** a hand out to a knob, a door, a panel, a push at it, and back */
function press(q: PoseIn, h: At) {
  const { t, s } = q, k = bump(t, 0.06, s * 0.4, s * 0.58, s - 0.06), dab = bump(t, s * 0.34, s * 0.43, s * 0.48, s * 0.62), [o, sd] = handFor(h, q.hold)
  carry(q.hold, 0)
  lean(h, k, sd)
  out(o, sd, k, h.x, h.y, h.z - 0.03 + 0.03 * dab)
  O.a.nod += 0.03 * dab
  O.face = 'focused'
}
/** up to the lamp's cord: a look at it, down on their knees, a hop, a tug at it on the way down */
function pull(q: PoseIn, h: At) {
  const { t } = q, up = bump(t, 0.26, 0.72, 0.86, 1.25)
  hop(t, JUMP)
  O.a.hn = -0.26 * bump(t, 0, 0.3, 1.2, 1.55); O.a.bend = 0.24 * up; O.a.twist = 0.42 * up; O.a.ht = -0.25 * up
  out(O.l, -1, up, h.x, h.y - HIGH, h.z - 0.02); O.l.on = 0
  out(O.r, 1, 0.5 * up, 0.3, 0.42, 0.1); O.r.on = 0
  O.face = t < 0.85 ? 'focused' : 'happy'
}
/** the window slid over: both hands to its frame, their weight going with it */
function slide(q: PoseIn, h: At) {
  const { t, s } = q, k = bump(t, 0.05, 0.5, s - 0.45, s - 0.05), go = seg(t, 0.55, s - 0.5), dx = mix(-0.09, 0.07, go)
  lean(h, k)
  out(O.l, -1, k, h.x + dx - 0.08, h.y, h.z, -1); out(O.r, 1, k, h.x + dx + 0.07, h.y - 0.02, h.z, -1)
  O.a.bend += 0.14 * k; O.a.sway = -0.14 * k * (go - 0.4); O.a.twist = 0.3 * k * (go - 0.4); O.a.squash += 0.03 * bump(t, 0.5, 0.62, 0.7, 0.9)
  O.face = go > 0 && go < 1 ? 'focused' : null
}
/** something taken off where it stands, or put back on it (what's in the hand comes and goes with it) */
function fetch(q: PoseIn, h: At) {
  const { t, s, hold } = q, up = h.y > HOPS, k = up ? bump(t, s * 0.5 - 0.24, s * 0.5 - 0.05, s * 0.5 + 0.04, s * 0.5 + 0.26) : bump(t, 0.06, s * 0.46, s * 0.6, s - 0.05), two = !!hold && TWO.has(hold)
  carry(hold, 0)
  // (up on a shelf over their head: a look up at it, down on their knees, had at the top of a hop)
  if (up) { hop(t, [s * 0.5 - 0.26, s * 0.5 + 0.28]); O.a.hn = -0.2 * bump(t, 0, 0.25, s * 0.5, s * 0.5 + 0.3); O.a.bend = 0.42 * k; if (!two) O.a.twist = 0.42 * k } else lean(h, k, two ? 0 : -1)
  if (hold) { const p = O.p; p.x = mix(p.x, h.x, k); p.y = mix(p.y, h.y, k); p.z = mix(p.z, h.z, k); p.rx *= 1 - k; p.ry *= 1 - k; p.on = k }
  if (two) { to(O.l, k, h.x - 0.055, h.y + 0.02, h.z - 0.03, -0.9); to(O.r, k, h.x + 0.055, h.y + 0.02, h.z - 0.03, -0.9); O.l.on = O.r.on = k; O.l.arm = max(O.l.arm, armOut(O.l, -1) * k); O.r.arm = max(O.r.arm, armOut(O.r, 1) * k) }
  else out(O.l, -1, k, h.x, h.y + 0.01, h.z - 0.015)
  O.a.squash += 0.03 * bump(t, 0, 0.16, 0.2, 0.42)
}
/** the kettle round the mugs, one after another; or a bag of something tipped out into its basket and shaken */
function pourOut(q: PoseIn, h: At) {
  const { t, s } = q
  carry(q.hold, 0)
  if (q.hold === 'kettle') {
    // (a mug at a time: over it, tipped, up again; their other hand on its lid)
    const each = (s - 0.8) / 3, u = clamp((t - 0.4) / (s - 0.8)) * 3, n = min(2, floor(u)), v = (u - n) * each, on = bump(t, 0.05, 0.4, s - 0.4, s - 0.05), tip = bump(v, 0.12, 0.35, each - 0.3, each - 0.06) * on
    const x = h.x + mix(0.12, -0.12, clamp((n + seg(v, each - 0.15, each) * (n < 2 ? 1 : 0)) / 2)), y = h.y + 0.17 - 0.03 * tip, z = h.z - 0.1
    lean(h, 0.8 * on, -1)
    to(O.l, on, x - 0.01, y + 0.015, z, -0.8); O.l.arm = armOut(O.l, -1) * on; O.l.on = on
    put(O.p, mix(O.p.x, x, on), mix(O.p.y, y, on), mix(O.p.z, z, on), 0.62 * tip, on)
    out(O.r, 1, on, x + 0.09, y - 0.07, z + 0.02)
    O.w = tip > 0.8 ? 1 : 0
    O.a.ht = 0.1 * on * (1 - n); O.face = tip > 0.3 ? 'focused' : 'happy'
  } else {
    const on = bump(t, 0.05, 0.6, s - 0.5, s - 0.05), shake = on > 0.9 ? 0.025 * sin(t * 24) : 0
    lean(h, 0.7 * on)
    put(O.p, mix(O.p.x, h.x, on), mix(O.p.y, h.y + 0.26, on) + shake, mix(O.p.z, h.z - 0.06, on), mix(O.p.rx, 2.5, on), on, PI * (1 - on))
    to(O.l, on, h.x - 0.05, h.y + 0.28 + shake, h.z - 0.09, -0.8); out(O.r, 1, on, h.x + 0.05, h.y + 0.28 + shake, h.z - 0.09); O.l.on = on
    O.face = 'happy'
  }
}
/** the can over the leaves, to and fro */
function sprinkle(q: PoseIn, h: At) {
  const { t, s } = q, on = bump(t, 0.05, 0.6, s - 0.55, s - 0.05), tip = bump(t, 0.5, 0.95, s - 0.9, s - 0.5), x = h.x + 0.05 * sin(t * 2.6) * tip
  carry(q.hold, 0)
  lean(h, 0.6 * on, -1)
  put(O.p, mix(O.p.x, x - 0.03, on), mix(O.p.y, h.y + 0.12, on), mix(O.p.z, h.z - 0.17, on), 0.68 * tip, on, 0, 0)
  to(O.l, on, x - 0.03, h.y + 0.125, h.z - 0.18, -0.7); O.l.on = on; O.l.arm = armOut(O.l, -1) * on
  out(O.r, 1, 0.8 * on, x + 0.08, h.y + 0.03, h.z - 0.14)
  O.w = tip > 0.7 ? 1 : 0
  O.a.ht = 0.14 * sin(t * 1.3) * on; O.a.hs = 0.05 * sin(t * 1.7); O.face = 'happy'
}
/** down over the wet mat with a cloth, round and round, a corner at a time; a look at it done */
function scrub(q: PoseIn, h: At) {
  const { t, s } = q, down = bump(t, 0.05, 0.55, s - 0.75, s - 0.2), w = t * 7, x = h.x + 0.1 * sin(t * 0.9) + 0.06 * sin(w), z = h.z + 0.05 * cos(w)
  carry(q.hold, 0)
  O.a.bend = 0.56 * down; O.a.nod = 0.16 * down; O.a.squash = 0.12 * down; O.a.hn = 0.06 * down; O.a.twist = 0.08 * sin(w) * down; O.a.sway = 0.03 * sin(w) * down
  to(O.l, down, x - 0.05, 0.1, z - 0.03, -1.2); out(O.r, 1, down, x + 0.05, 0.1, z - 0.03, -1.2)
  O.l.on = O.r.on = down; O.l.arm = 0.9 * down; O.r.arm = 0.9 * down
  put(O.p, mix(O.p.x, x, down), mix(O.p.y, 0.025, down), mix(O.p.z, z, down), 0.3 * (1 - down), down, 0.3 * sin(w))
  O.face = down > 0.5 ? 'focused' : t > 1 ? 'proud' : null
}
/** a mug under the tap: turned about in it, a shake, onto the side */
function rinse(q: PoseIn, h: At) {
  const { t, s } = q, on = bump(t, 0.05, 0.5, s - 0.45, s - 0.03), w = t * 8, wash = bump(t, 0.6, 0.9, s - 1.8, s - 1.5), shake = bump(t, s - 1.45, s - 1.35, s - 1, s - 0.85), away = seg(t, s - 0.85, s - 0.62)
  carry(q.hold, 0)
  lean(h, on)
  const x = h.x + mix(0, 0.2, away) + 0.012 * sin(w) * wash, y = h.y + 0.02 * sin(w * 0.7) * wash + 0.02 * sin(t * 30) * shake + 0.05 * shake, z = h.z - 0.02
  if (q.hold) put(O.p, mix(O.p.x, x, on), mix(O.p.y, y - 0.03, on), mix(O.p.z, z, on), 0.5 * wash, on, w * 0.35 * wash)
  O.a.twist -= 0.35 * away * on
  out(O.l, -1, on, h.x - 0.05, y - 0.04 * away, z - 0.03); out(O.r, 1, on, x + 0.045 + 0.02 * sin(w) * wash, y + 0.015 + 0.02 * cos(w) * wash, z - 0.02)
  O.a.sway = 0.02 * sin(w * 0.5) * wash; O.a.hs = 0.06 * sin(t * 2.2) * on; O.a.ht = 0.08 * sin(t * 1.1) * on
  O.face = shake > 0.4 || away > 0.5 ? 'happy' : 'focused'
}
/** the wastebasket's bag gathered at its top, twisted, lifted out */
function tie(q: PoseIn, h: At) {
  const { t } = q, down = bump(t, 0.05, 0.5, 1.7, 2.35), twist = bump(t, 0.7, 0.9, 1.4, 1.6), gap = mix(0.13, 0.03, seg(t, 0.5, 0.95))
  carry(q.hold, 0)
  lean(h, down)
  O.a.squash += 0.05 * down
  if (q.hold) { O.p.x = mix(O.p.x, h.x, down); O.p.y = mix(O.p.y, h.y + 0.08, down); O.p.z = mix(O.p.z, h.z, down); O.p.on = down }
  for (const [o, sd] of [[O.l, -1], [O.r, 1]] as const) out(o, sd, down, h.x + sd * gap + 0.02 * sin(t * 18) * twist, h.y + 0.09 + sd * 0.02 * cos(t * 18) * twist, h.z - 0.03)
  O.a.twist = 0.05 * sin(t * 18) * twist
  O.face = t > 1.9 ? 'proud' : 'focused'
}
/** the washing out of the drum into their arms; into it, pushed down; off the rack */
function drum(q: PoseIn, h: At) {
  const { t, s } = q, inn = q.pose === 'stuff', k = bump(t, 0.06, s * 0.36, s * 0.66, s - 0.08), dig = 0.03 * sin(t * 11) * bump(t, s * 0.3, s * 0.38, s * 0.58, s * 0.66)
  carry(q.hold, 0)
  if (q.pose === 'gather') {
    // (along the bar, one after another over their arm)
    const g = bump(t, 0.05, 0.45, s - 0.5, s - 0.05), x = mix(-0.13, 0.13, seg(t, 0.4, s - 0.5))
    lean(h, g)
    to(O.l, g, x - 0.05, h.y + 0.06, h.z - 0.02, -0.8); if (!O.l.k) out(O.l, -1, g, x - 0.05, h.y + 0.06, h.z - 0.02)
    out(O.r, 1, g, x + 0.06, h.y + 0.05, h.z - 0.03)
    O.l.arm = O.r.arm = 0.8 * g; O.a.twist = 1.6 * x * g; O.a.hn = -0.06 * g
    return
  }
  lean(h, k)
  O.a.squash += 0.07 * k; O.a.nod += 0.08 * k
  if (q.hold) { O.p.x = mix(O.p.x, h.x, k); O.p.y = mix(O.p.y, h.y + 0.02, k); O.p.z = mix(O.p.z, h.z + (inn ? 0.04 : 0), k); O.p.on = k }
  for (const [o, sd] of [[O.l, -1], [O.r, 1]] as const) { if (o.k) to(o, k, h.x + sd * 0.08, h.y + 0.03, h.z - 0.02 + dig * sd, -1.1); else out(o, sd, k, h.x + sd * 0.08, h.y + 0.03, h.z - 0.02 + dig * sd, -1.1); o.on = k; o.arm = max(o.arm, 0.8 * k) }
  O.face = 'focused'
}
/** their hands held out to the warmth, turned over; rubbed together, a breath out */
function warm(q: PoseIn, h: At) {
  const { t, s, seed } = q, on = bump(t, 0.05, 0.6, s - 0.6, s - 0.1), C = 5.2, u = (t + seed * 4) % C, rub = bump(u, 3.4, 3.7, 4.6, 4.9), y = min(0.46, max(0.36, h.y))
  const z = min(0.42, h.z - 0.06), turn = 0.9 * sin(clamp((u - 1.4) / 0.5) * PI)
  for (const [o, sd] of [[O.l, -1], [O.r, 1]] as const) out(o, sd, on, sd * mix(0.11, 0.028, rub) + sd * 0.012 * sin(t * 1.4), mix(y, 0.44, rub) + 0.012 * sin(t * 1.1 + sd), mix(z, 0.34, rub) + 0.02 * sin(t * 20) * sd * rub, -0.15 - turn)
  O.l.on = O.r.on = 0
  O.a.bend = 0.09 * on; O.a.squash = 0.02 * on + 0.008 * sin(t * 1.9); O.a.sway = 0.025 * sin(t * 0.7); O.a.hs = 0.07 * sin(t * 0.55 + seed * 5); O.a.hn = 0.05
  O.face = u > 1.2 && u < 3 ? 'blink' : 'happy'
}
/** up at the calendar: which day is it, what's on; a nod to themselves */
function peek(q: PoseIn) {
  const { t, s } = q, on = bump(t, 0.05, 0.5, s - 0.5, s - 0.1), point = bump(t, 0.7, 1.05, 1.7, 2.1), nod = bump(t, 2.3, 2.45, 2.5, 2.7) + bump(t, 2.7, 2.85, 2.9, 3.1)
  O.a.hn = -0.24 * on + 0.16 * nod; O.a.ht = 0.14 * on * sin(t * 1.6); O.a.up = 0.03 * point
  out(O.l, -1, on, mix(-0.05, 0.06 * sin(t * 3), point), mix(0.545, 0.84, point), mix(0.3, 0.32, point), -0.3); O.l.on = 0
  out(O.r, 1, on, 0.02, 0.41, 0.3); O.r.on = 0
  O.face = nod > 0.2 ? 'happy' : point > 0.3 ? 'focused' : 'idle'
}
/** the fridge, and theirs isn't there: a look in, a start, their hands to their cheeks; who was it */
function gasp(q: PoseIn) {
  const { t, s } = q, look = bump(t, 0, 0.3, 0.55, 0.7), k = bump(t, 0.6, 0.74, 1.7, 2.1), cross = seg(t, 1.8, 2.2) * (1 - seg(t, s - 0.3, s))
  O.a.bend = 0.2 * look; O.a.hn = 0.14 * look - 0.1 * k; O.a.nod = -0.1 * k; O.a.up = 0.03 * bump(t, 0.6, 0.72, 0.78, 0.95); O.a.squash = -0.05 * k + 0.03 * cross
  for (const [o, sd] of [[O.l, -1], [O.r, 1]] as const) { out(o, sd, max(k, cross), sd * mix(0.17, 0.3, cross), mix(0.575, 0.36, cross), mix(0.25, 0.1, cross), -0.1); o.on = 0 }
  O.a.ht = 0.4 * cross * sin(t * 2.4)
  O.face = t < 0.6 ? 'happy' : cross > 0.3 ? 'mad' : 'surprised'
  O.mark = t < 1.9 ? 'alarm' : 'anger'; O.level = t < 1.9 ? k : 0.8 * cross
}
/** something out of the basket, a bite at a time */
function munch(q: PoseIn) {
  const C = 2.9, u = q.t % C, n = floor(q.t / C), bite = bump(u, 0.5, 0.9, 1.1, 1.6), chew = u > 1.2 && u < 2.7, off = seg(q.t, q.s - 0.6, q.s - 0.1)
  both(0.05, 0.43 + 0.16 * bite, 0.355, -0.5)
  put(O.p, 0, 0.45 + 0.16 * bite, 0.375 - 0.02 * bite, -0.2 * bite)
  O.v = clamp((n + (u > 1 ? 1 : 0)) / max(1, floor(q.s / C)))
  O.a.hn = 0.05 + 0.05 * bite; O.a.ht = 0.12 * sin(q.t * 0.7 + q.seed * 9) * (1 - bite)
  if (chew) { O.a.squash = 0.014 * max(0, sin(u * 16)); O.a.hs = 0.05 * sin(u * 3); O.face = 'happy' } else if (bite > 0.6) O.face = 'blink'
  if (off > 0) { to(O.l, off, -0.13, 0.368, 0.318); to(O.r, off, 0.13, 0.368, 0.318); O.l.on = O.r.on = off }
}
/** a pudding with its little spoon: the first of it always the best */
function spoon(q: PoseIn) {
  const C = 3.3, u = q.t % C, n = floor(q.t / C), dip = bump(u, 0.05, 0.4, 0.55, 0.85), up = bump(u, 0.75, 1.2, 1.5, 2), yum = bump(u, 1.4, 1.7, 2.6, 3)
  put(O.p, 0.05, 0.425, 0.375, -0.12); at(O.r, 0.1, 0.43, 0.355, -0.7)
  at(O.l, -0.07, 0.53, 0.36, -0.5); to(O.l, dip, 0, 0.505, 0.375); to(O.l, up, -0.085, 0.622, 0.36, -0.4)
  // (the spoon's bowl (blender/dormlife.py: out along its +z) down into the cup, then round to the mouth)
  put(O.q, O.l.x + 0.012, O.l.y + 0.004, O.l.z + 0.004, mix(mix(0.6, 1.1, dip), 0.06, up), 0, mix(mix(1.3, 1.7, dip), 2.3, up))
  O.v = clamp((n + (u > 0.6 ? 1 : 0)) / max(1, floor(q.s / C)))
  O.a.hn = 0.1 - 0.04 * up; O.a.hs = 0.1 * yum * (n % 2 ? 1 : -1); O.a.squash = 0.02 * yum; O.a.sway = 0.02 * sin(u * 4) * yum
  O.face = up > 0.6 ? 'blink' : yum > 0.2 ? (n === 0 ? 'laugh' : 'happy') : 'focused'
  if (n === 0) { O.mark = 'sparkle'; O.level = yum }
}
/** hot water into the cup of noodles: the kettle by its handle in the one hand, the cup in the other */
function fill(q: PoseIn, h: At) {
  const { t, s } = q, take = seg(t, 0.05, 0.42), over = bump(t, 0.5, 0.85, s - 0.75, s - 0.45), tip = bump(t, 0.85, 1.1, s - 1, s - 0.75), back = seg(t, s - 0.4, s)
  carry('noodle', 0)
  lean(h, 0.7 * (take - back) * (1 - over), -1)
  O.p.x = 0.09; O.p.y = 0.4; at(O.r, 0.14, 0.41, 0.35, -0.6)
  const x = mix(h.x, -0.02, over), y = mix(h.y, 0.64, over), z = mix(h.z, 0.36, over)
  O.l.k = 0; out(O.l, -1, take * (1 - back), x, y + 0.01, z)
  put(O.q, x, y, z, 0.62 * tip, 1, 0.5 * PI * over)
  O.v = t > 0.42 && t < s - 0.42 ? 1 : 0; O.w = tip > 0.8 ? 1 : 0
  O.a.hn = 0.14; O.face = 'focused'
}
/** the three minutes: a look at the clock, a peek under the lid, their feet going */
function steep(q: PoseIn) {
  const { t, s, seed } = q, w = t + seed * 9, peek_ = bump(t, s * 0.45, s * 0.45 + 0.4, s * 0.45 + 1.2, s * 0.45 + 1.6)
  carry('noodle', 0)
  O.a.up = q.seat < 0 || q.seat > 2 ? 0.006 * abs(sin(w * 5)) : 0
  O.a.ht = 0.3 * sin(w * 0.9) * (1 - peek_); O.a.hn = -0.05 + 0.25 * peek_; O.a.hs = 0.06 * sin(w * 1.3)
  if (peek_ > 0) { O.p.y += 0.03 * peek_; to(O.l, peek_, -0.03, 0.51, 0.35); O.face = peek_ > 0.6 ? 'happy' : null } else O.face = t > s * 0.75 ? 'happy' : 'idle'
}
/** their own shelf at the bed's head: this taken up, that set straight */
function browse(q: PoseIn, h: At) {
  const { t, s, seed } = q, on = bump(t, 0.05, 0.6, s - 0.6, s - 0.1), T = 2.1, n = floor(t / T), u = t % T, touch = bump(u, 0.1, 0.5, 1.2, 1.7), x = h.x + 0.2 * (odd(seed, n) - 0.5), l = n % 2 === 0
  lean(h, 0.8 * on)
  O.a.twist += (l ? 0.3 : -0.3) * touch * on; O.a.ht -= (l ? 0.18 : -0.18) * touch * on
  out(O.l, -1, on * (l ? mix(0.75, 1, touch) : 0.6), l ? x : -0.12, h.y - 0.02 + (l ? 0.05 * (1 - touch) : -0.06), h.z - (l ? 0.03 : 0.08))
  out(O.r, 1, on * (l ? 0.6 : mix(0.75, 1, touch)), l ? 0.12 : x, h.y - 0.02 + (l ? -0.06 : 0.05 * (1 - touch)), h.z - (l ? 0.08 : 0.03))
  O.a.ht = 0.16 * (x - h.x) * 5 * on; O.a.hs = 0.05 * sin(t * 1.2)
  O.face = u > 1.1 ? 'happy' : 'focused'
}
/** along with the radio: swaying, a finger tapping, their eyes shut for the best of it */
function hum(q: PoseIn) {
  const w = q.t * 3.1 + q.seed * 9, best = bump(q.t % 9, 5, 5.6, 7.6, 8.2)
  rest(q.seat)
  O.a.sway = 0.055 * sin(w / 2); O.a.hs = 0.1 * sin(w / 2 + 0.3); O.a.hn = 0.03 * abs(sin(w)) - 0.05 * best; O.a.squash = 0.012 * abs(sin(w))
  O.l.y += 0.018 * max(0, sin(w * 2)); if (best > 0.2) { to(O.r, best, 0.16, 0.45 + 0.02 * sin(w), 0.3) ; O.r.on = 1 - best }
  O.face = best > 0.3 ? 'blink' : 'happy'
  O.mark = 'note'; O.level = 0.55 + 0.45 * best
}

/** (item 2031) what they carry of the room's, as they walk (dormPoses' carry): `b` the bob of it */
export function carryRoom(hold: HoldId, b: number): boolean {
  switch (hold) {
    // (by its handle, hanging from the hand)
    case 'kettle': at(O.l, -0.17, 0.44 + b, 0.31, -0.5, 0.3); put(O.p, -0.17, 0.425 + b, 0.325); return true
    case 'can': at(O.l, -0.18, 0.4 + b, 0.3, -0.5, 0.2); put(O.p, -0.18, 0.385 + b, 0.315); return true
    case 'pudding': both(0.055, 0.4 + b, 0.35, -0.6); put(O.p, 0, 0.395 + b, 0.38); return true
    case 'snack': at(O.l, -0.1, 0.42 + b, 0.33, -0.7); put(O.p, -0.09, 0.44 + b, 0.35); return true
    // (the rubbish, by its tied top, before them)
    case 'bag': both(0.045, 0.45 + b, 0.33, -0.9, 0.15); put(O.p, 0, 0.44 + b, 0.36, 0.06 + b * 3); return true
    default: return false
  }
}
/** as they are at that moment of it (written into poseKit's `O`); whether it's one of these */
export function roomPose(q: PoseIn): boolean {
  const h = q.hand ?? AHEAD
  switch (q.pose) {
    case 'pull': pull(q, h); return true
    case 'press': press(q, h); return true
    case 'slide': slide(q, h); return true
    case 'fetch': case 'set': fetch(q, h); return true
    case 'pourOut': pourOut(q, h); return true
    case 'sprinkle': sprinkle(q, h); return true
    case 'scrub': scrub(q, h); return true
    case 'rinse': rinse(q, h); return true
    case 'tie': tie(q, h); return true
    case 'unload': case 'stuff': case 'gather': drum(q, h); return true
    case 'warm': warm(q, h); return true
    case 'peek': peek(q); return true
    case 'gasp': gasp(q); return true
    case 'munch': munch(q); return true
    case 'spoon': spoon(q); return true
    case 'fill': fill(q, h); return true
    case 'steep': steep(q); return true
    // (as a late bite's eaten between two of them, by themselves)
    case 'slurp': supper({ ...q, pt: q.t }); return true
    case 'browse': browse(q, h); return true
    case 'hum': hum(q); return true
    case 'descend': carry(q.hold, q.t); O.a.hn = 0.14; return true
    default: return false
  }
}
