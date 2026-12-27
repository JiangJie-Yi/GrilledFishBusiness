import * as THREE from 'three'
import { emptyTo, ease, scrapeTo, type Beat, type Beats, type TossBeat } from '@/game/staff/binRound'

/**
 * (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」) a server back from clearing with something on their tray for the bins by
 * the sink: to them first. (Item 1956) the three in a row with pedals now: stood square before them, the tray swung out to their side clear of
 * the lids as they come up, on the one hand there; a foot on a bin's pedal, its lid up; what's left on the plates scraped off into it a stroke at a
 * time by the other hand (gathered along the plates, out over its mouth, let fall in); the pedal let go, the lid down; each bottle or can on the tray taken
 * up and pushed in through the recycling lid's hole. Then on to the sink with the plates. (Till then the lids were lifted by their lips, the tray held up over
 * two round bins.) GuestBar3D walks them and draws it; the beats, the lid's, the foot's and what goes where are game/staff/binRound's (tossPlan, tossLid, tossFoot).
 */
export type TossJob = {
  beats: Beats<TossBeat>
  /** the run keys each scrape takes what's left off; the run keys whose empty goes in, in turn */
  scrape: number[][]; empty: number[]
  /** where they stand to the bins and the way they face there; the step out before it they wait at and come in from (the bar's frame) */
  stand: THREE.Vector3; yaw: number; before: THREE.Vector3
  /** which hand works at the bins, the one on the sink's side (+1 their +x, StaffFigure's handR); the other has the tray, out on its own side */
  hand: 1 | -1
  /** how many scrapes' lots are in, how many empties; whether the lid's been heard going up, and coming down */
  scraped: number; landed: number; lifted: boolean; shut: boolean
  /** what the scrape under way (`heldOf`, -1 none) has in hand, each where it lay (its own parent's frame); the empty in hand (`emptyOf`) */
  held: Held[]; heldOf: number
  bottle: Held[]; emptyOf: number
  /** (item 1553) the run keys each stroke into the food bin takes the food off (what the customer left, the garnish); how many are in, what
   * the one under way has in hand (`fheldOf`, -1 none); whether its lid's been heard going up and coming down */
  food: number[][]; fed: number; fheld: Held[]; fheldOf: number; flifted: boolean; fshut: boolean
}

/** (item 1956) where a toss stands to the bins, in the staff's own size (STAFF_SCALE's units), square to them: out from the lids' fronts, and along the row from the
 * rubbish bin's middle, the end one by the sink's cabinet, toward the food's: all but before the row's middle, a hand's width on from it, their round body (0.31 to
 * either side) clear of the cabinet's end and the towel on it */
export const TOSS_OUT = 0.3, TOSS_ALONG = 0.217
/** the lids' fronts from the mouths' middles (the sink's own size: blender/sink.py's BD / 2, its LID_OUT and the lip) */
export const TOSS_BIN_HALF = 0.156
/** (item 1956) how long their tray takes to swing out to the side as they come in to the bins, and back before them as they go (s): in the walk in from the step out */
export const ASIDE_S = 0.45
/** (item 1956) and from how far short of the step out it begins to (the bar's units): out by the time they're near enough to the bins for it to be over them */
export const ASIDE_FROM = 0.4
/** the step out before the stand they wait at for whoever's at the bins (their own size, out from the stand) */
export const TOSS_WAIT_OUT = 0.55
/** how long a server waits at the step out for whoever's at the bins before going on to the sink with it all (s) */
export const TOSS_WAIT_MOST = 9
/** how far turned from the way they stand there the drawn figure may still be as a hand goes out (radians) */
export const TOSS_TURN_FIRST = 0.25
/** the hand over a bin's mouth (the bar's units, from its mark a hand's breadth under its rim): its own points 0.09 of theirs under its bone and wider than these
 * slim bins' mouths (item 1956), over the rim, what's in it falling in under it */
export const TOSS_OVER = 0.12
/** (item 1956) the hand over the plates on the tray as it gathers (the bar's units, from the top one's foot): its points just on it (at 0.04 they were 3 cm down
 * into it); and how high a move's arc goes: over the lids shut between, what's in the hand under it, from a tray lower than they are */
export const TOSS_ON = 0.065, TOSS_ARC = 0.08
/** (item 2012) how far in from the tray's middle, toward them, the hand it's on is under it there (the bar's) */
export const TOSS_NEAR = 0.11
/** the hand with an empty over the recycling lid's hole (the bar's units, from the ring's top: blender/sink.py's SinkBinRecHole), the empty's foot clear of the ring
 * (it hangs 0.72 of its height under the hand); and come down onto the ring, the empty in through it under it: the hand's wider than the hole, it stops there and
 * only what it holds goes in. (Down in through the hole its points went 0.18 into the lid and the bin, tests/e2e/_toss1381.mjs) */
export const HOLE_OVER = 0.13, HOLE_IN = 0.075
/** (item 1381) their tray lifted over the bins' lids, the hands under it just over them, as they come in to the bins and as they work at
 * them: full by this part of the way in from the step out; and eased on from there to the sink's top over this part of the way to it after.
 * Held at their waist, under the lids' height (0.04 under), it and the hand under it on the bins' side went 14 to 17 cm into the recycling
 * bin as they came up (tests/e2e/sinkin.mjs) */
export const BIN_LIFT_IN = 0.6, BIN_LIFT_OUT = 0.8
/** (item 1956) how far over a lid's hinge its top is, with the ring on it (the sink's own size) */
export const LID_TOP = 0.038
/** (item 1956) their foot on a pedal: a shoe's toe out from under them (the staff have no legs or feet: as the stock keeper's at the drum out front, stocker's FOOT), its
 * own size and where it's tucked under them (their own size: `side` by which side the bin's on); how high it's lifted on the way */
export const TOSS_TOE = { w: 0.074, h: 0.046, l: 0.13, back: 0.03, side: 0.09, lift: 0.045 } as const

/** the points a toss's working hand goes between (the world's), filled in for each frame by whoever draws it */
export type TossAt = {
  /** by the tray's near end: where it's from, and back to at the last, to take hold of it again */
  near: THREE.Vector3
  /** (item 1956) low before their chest over the middle bin's lid, where it waits between strokes, clear of either side's lid as it comes down (by the tray's end
   * it was beside their mouth, as if they were wiping it) */
  rest: THREE.Vector3
  /** (item 1956) over the plates' far part, where a stroke's gathered from */
  far: THREE.Vector3
  /** over the rubbish bin's mouth, the hand tipped there */
  mouth: THREE.Vector3
  /** over the recycling lid's hole, and down onto its ring (the empty in through it under the hand) */
  hole: THREE.Vector3; holeIn: THREE.Vector3
  /** over what each scrape takes on the tray; each empty's top */
  pick: THREE.Vector3[]; bottle: THREE.Vector3[]
  /** (item 1553) over the food bin's mouth */
  foodMouth: THREE.Vector3
  /** how high a move's arc goes (the world's) */
  arc: number
}

/** which beat `t` is in (the last once past it), its place in the list */
const beatIndex = (beats: Beats<TossBeat>, t: number) => { const i = beats.findIndex((b) => t < b[2]); return i < 0 ? beats.length - 1 : i }
/** where a beat leaves the hand */
const endOfBeat = (b: Beat<TossBeat>, at: TossAt) => (b[0] === 'scrape' ? at.mouth : b[0] === 'fscrape' ? at.foodMouth : b[0] === 'empty' ? at.holeIn
  : b[0] === 'done' ? at.near : b[0] === 'shut' || b[0] === 'fshut' ? at.rest : at.far)
/** from `a` to `b` (k 0..1, already eased), over an arc `h` high at its middle */
const arcTo = (out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, k: number, h: number) => {
  out.lerpVectors(a, b, k)
  out.y += Math.sin(Math.PI * k) * h
  return out
}

/** the working hand's place (the world's) at `t` into a toss: to the plates' far part as the foot goes to the pedal and treads it; each scrape along the plates it
 * takes, what's on them gathered under it, and out over the bin's mouth (from where the last left it: over the plates again first); aside to before their
 * chest as the lid's let down; each empty from there to its top on the tray, over the hole and down onto it, the empty going in under the hand; back by the
 * tray. (Item 1553)
 * the food bin's first, the same with its own mouth */
export function tossHand(beats: Beats<TossBeat>, t: number, at: TossAt, out: THREE.Vector3): THREE.Vector3 {
  const i = beatIndex(beats, t), [name, a, b, n = 0] = beats[i]
  const k = b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1
  const from = i > 0 ? endOfBeat(beats[i - 1], at) : at.near
  if (name === 'reach' || name === 'freach') return arcTo(out, from, at.far, ease(k), at.arc * 0.5)
  if (name === 'lift' || name === 'flift') return out.copy(at.far)
  if (name === 'scrape' || name === 'fscrape') {
    const s = scrapeTo(k), pick = at.pick[n] ?? at.near, mouth = name === 'scrape' ? at.mouth : at.foodMouth
    // (the first along the plates from their far part; from the bin, over them first)
    return s.toBin <= 0 ? arcTo(out, from, pick, s.toTray, n > 0 ? at.arc : 0) : arcTo(out, pick, mouth, s.toBin, at.arc)
  }
  // (out from over the mouth before the lid's down past it)
  if (name === 'shut' || name === 'fshut') return arcTo(out, from, at.rest, ease(k / 0.6), at.arc * 0.5)
  if (name === 'empty') {
    const e = emptyTo(k), bt = at.bottle[n] ?? at.near
    if (e.toHole <= 0) return arcTo(out, from, bt, e.toTray, at.arc)
    if (e.down <= 0) return arcTo(out, bt, at.hole, e.toHole, at.arc)
    return out.lerpVectors(at.hole, at.holeIn, e.down)
  }
  return arcTo(out, from, at.near, ease(k), at.arc * 0.5)
}

/** the scrape `n`'s stroke at `t`: how far it's got (0..1), or -1 when it's not that one's; (item 1553) `which` 'fscrape' a stroke into
 * the food bin */
export function scrapeK(beats: Beats<TossBeat>, t: number, n: number, which: 'scrape' | 'fscrape' = 'scrape'): number {
  const [name, a, b, m = 0] = beats[beatIndex(beats, t)]
  if (name !== which || m !== n) return t >= (beats.find((x) => x[0] === which && (x[3] ?? 0) === n)?.[2] ?? Infinity) ? 1 : -1
  return b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1
}
/** the empty `n`'s stroke at `t`: how far it's got (0..1), or -1 before it */
export function emptyK(beats: Beats<TossBeat>, t: number, n: number): number {
  const [name, a, b, m = 0] = beats[beatIndex(beats, t)]
  if (name !== 'empty' || m !== n) return t >= (beats.find((x) => x[0] === 'empty' && (x[3] ?? 0) === n)?.[2] ?? Infinity) ? 1 : -1
  return b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1
}
/** from what part of a scrape what it takes is in the hand (as it's lifted off the plates), and from what part it falls from it into the bin */
export const SCRAPE_TAKE = 0.4, SCRAPE_FALL = 0.82
/** from what part of an empty's stroke it's in the hand, and from what part it's gone in through the hole */
export const EMPTY_TAKE = 0.35, EMPTY_IN = 0.86

/** what's left on a cleared plate that's scraped off it into the rubbish bin (its run's group): the sticks, the bones, the tissue; and its
 * drink's paper pack, with them (packs go in the rubbish: no bin outside for them). Its bottle or can: `bottleOf`. (Item 1553: the garnish
 * no more: it's food, into the food bin with what the customer left: `foodOf`) */
export function scrapsOf(g: THREE.Object3D, pack: boolean, out: THREE.Object3D[]): THREE.Object3D[] {
  out.length = 0
  g.traverse((o) => { if (o.name === 'plate-stick' || o.name === 'plate-bones' || o.name === 'plate-tissue') out.push(o) })
  if (pack) { const b = bottleOf(g); if (b) out.push(b) }
  return out
}
/** (item 1553) what's left on a cleared plate to be eaten no more, scraped into the food bin: what the customer left of it and the garnish
 * (Taiwan's 廚餘: the food, drained) */
export function foodOf(g: THREE.Object3D, out: THREE.Object3D[]): THREE.Object3D[] {
  out.length = 0
  g.traverse((o) => { if (o.name === 'plate-scraps' || o.name === 'plate-garnish') out.push(o) })
  return out
}
/** a cleared plate's drink's bottle or can (its glass's first: a sake's cup by it stays, to be washed) */
export const bottleOf = (g: THREE.Object3D) => g.getObjectByName('plate-glass')?.children[0] ?? null

/** one thing in hand: what it is, where it lay (its own parent's frame) and its size there */
export type Held = { o: THREE.Object3D; home: THREE.Vector3; size: THREE.Vector3 }
/** take hold of what's to be carried: each where it lies now */
export function holdOf(objs: readonly THREE.Object3D[], out: Held[]): Held[] {
  out.length = 0
  for (const o of objs) out.push({ o, home: o.position.clone(), size: o.scale.clone() })
  return out
}
const HAND = new THREE.Vector3()
/** what's in hand to the hand's place (the world's) from where each lay: gathered into it (`k` 0..1, eased), `drop` under it (falling from
 * it, the world's), `shrink` its size (going in out of sight); each in its own parent's frame */
export function carryTo(held: readonly Held[], hand: THREE.Vector3, k: number, drop: number, shrink: number) {
  for (const h of held) {
    const par = h.o.parent
    if (!par) continue
    par.updateWorldMatrix(true, false)
    par.worldToLocal(HAND.copy(hand).setY(hand.y - drop))
    h.o.position.lerpVectors(h.home, HAND, k)
    h.o.scale.copy(h.size).multiplyScalar(shrink)
  }
}
/** gone in: not drawn any more (till its plate's gone into the sink with the rest, put back first in case it isn't) */
export function goneIn(held: readonly Held[]) { for (const h of held) h.o.visible = false }
/** put back where it lay, shown (a toss given up half way) */
export function putBack(held: readonly Held[]) { for (const h of held) { h.o.position.copy(h.home); h.o.scale.copy(h.size); h.o.visible = true } }
