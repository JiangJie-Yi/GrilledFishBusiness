import * as THREE from 'three'
import { emptyTo, ease, scrapeTo, SHUT_TAKE, type Beat, type Beats, type TossBeat } from '@/game/staff/binRound'

/**
 * (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」) a server back from clearing with something on their tray for the bins by
 * the sink: to them first, the tray held in the left hand. Stood a little round from facing them (TOSS_TURN), the rubbish bin by their
 * right hand and the tray clear of both: their right hand to the rubbish lid's lip, up with it till it stands open; what's left on the plates
 * scraped off into the bin a stroke at a time (taken up off the plates into the hand, out over its mouth, let fall in); the lid brought back
 * down by its lip; each bottle or can on the tray taken up and pushed in through the recycling lid's hole. Then on to the sink with the
 * plates. GuestBar3D walks them and draws it; the beats, the lid's and what goes where are game/staff/binRound's (tossPlan, tossLid).
 */
export type TossJob = {
  beats: Beats<TossBeat>
  /** the run keys each scrape takes what's left off; the run keys whose empty goes in, in turn */
  scrape: number[][]; empty: number[]
  /** where they stand to the bins and the way they face there; the step out before it they wait at and come in from (the bar's frame) */
  stand: THREE.Vector3; yaw: number; before: THREE.Vector3
  /** which hand works at the bins, the one on their side as they stand (+1 their +x, StaffFigure's handR); the other holds the tray */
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

/** where a toss stands to the bins, in the staff's own size (STAFF_SCALE's units): out from the bins' fronts, along them from the rubbish
 * bin's middle toward the recycling, and turned from facing them square toward the recycling (radians, TOSS_TURN). Before the recycling bin's
 * outer edge, all but square to the two: the rubbish bin at their left hand (its lid's lip 0.43 to their left and 0.2 before them, 0.49
 * and 0.42 lifted), the recycling's hole before them (0.21 left, 0.33 out), the tray in their right hand out past the recycling bin's end,
 * clear of its front (4 cm; under the lids' height it can't be over them); their body 0.12 clear of the sink cabinet's corner and its
 * counter's overhang, the bins' fronts 0.01. (In before the rubbish bin (0.075 along, 0.365 out) and turned 1.05 toward the recycling, the
 * cabinet's front corner was at their back: their back 0.13 into it (15 cm at the sink's own size) through the whole toss, tests/e2e/sinkin.mjs; worked out in the bins'
 * plan from the body's own box as tests/e2e/_toss1381.mjs measures it: none of it in the cabinet now, at any beat). (Item 1553: the food bin
 * before the recycling bin's outer corner is kept clear of by TOSS_FOOD_R, TOSS_BODY_R below: out as far as it takes, from here) */
export const TOSS_OUT = 0.3, TOSS_ALONG = 0.37, TOSS_TURN = 0.25
/** (item 1553) the food bin before the recycling bin's outer corner (blender/sink.py's SinkFood*), stood straight before them as they toss:
 * how far it reaches across from its mouth's middle (the sink's own size: its staves at the top hoop and the bag turned over its rim), how
 * far their round body reaches out from their middle at its height (their own size) and what's kept between the two (their own size). The
 * stand's put out from the bins as far as keeps them so (GuestBar3D's tossSpot; the food bin a piece of its own, moved in the editor, kept
 * from where it is). Stood 0.34 out (5 cm further than before it came) their round body was 9 cm into its middle through the whole toss
 * (tests/e2e/sinkin.mjs: 18 looks, a server's body in SinkFoodTub, SinkFoodTub_1 and SinkFoodLiner; tests/e2e/_foodclip1553.mjs) */
export const TOSS_FOOD_R = 0.088, TOSS_BODY_R = 0.26, TOSS_FOOD_GAP = 0.012
/** the bins' half across (their lids', the sink's own size: blender/sink.py's LID_R), from a mouth's middle to its front */
export const TOSS_BIN_HALF = 0.128
/** the step out before the stand they wait at for whoever's at the bins (their own size, out from the stand) */
export const TOSS_WAIT_OUT = 0.55
/** how long a server waits at the step out for whoever's at the bins before going on to the sink with it all (s) */
export const TOSS_WAIT_MOST = 9
/** how far turned from the way they stand there the drawn figure may still be as a hand goes out (radians) */
export const TOSS_TURN_FIRST = 0.25
/** the hand over the rubbish bin's mouth (the bar's units: a hand's height over its rim) */
export const TOSS_OVER = 0.06
/** the hand with an empty over the recycling lid's hole, the empty's foot clear of the hole's ring (the bar's units, from the lid's top at
 * the hole: an empty hangs 0.72 of its height under the hand, a bottle 0.165 of the world's; the ring 0.016 proud of the lid), and the hand
 * come down onto the ring, the empty part way in under it: the hand's own points 0.09 under its bone and 0.23 across, the hole 0.12 across
 * (blender/sink.py's 0.041 round), so it stops on the ring and only what it holds goes in. (Down in through the hole, 0.035 under the lid's
 * top, its points went 0.18 into the lid and the bin, tests/e2e/_toss1381.mjs, and sinkin.mjs found its hand in the bin at every empty) */
export const HOLE_OVER = 0.1, HOLE_IN = 0.056
/** (item 1381) their tray lifted over the bins' lids, the hands under it just over them, as they come in to the bins and as they work at
 * them: full by this part of the way in from the step out; and eased on from there to the sink's top over this part of the way to it after.
 * Held at their waist, under the lids' height (0.04 under), it and the hand under it on the bins' side went 14 to 17 cm into the recycling
 * bin as they came up, and as that hand first went out from the tray to the rubbish lid (tests/e2e/sinkin.mjs) */
export const BIN_LIFT_IN = 0.6, BIN_LIFT_OUT = 0.8
/** where the recycling lid's hole is against its lip (its own frame, from the hinge): blender/sink.py's hole 0.045 before the bin's middle,
 * LID_R 0.128, so (0.128 + 0.045) / 0.256 of the way to the lip; on the lid's top (0.018 of the lip's 0.034 with the cleat) */
export const HOLE_Z = 0.676, HOLE_Y = 0.53

/** the points a toss's right hand goes between (the world's), filled in for each frame by whoever draws it */
export type TossAt = {
  /** over the tray's right part, where it rests between */
  rest: THREE.Vector3
  /** the rubbish lid's lip as the lid's turned now, where the hand holds it */
  lip: THREE.Vector3
  /** over the rubbish bin's mouth, the hand tipped there */
  mouth: THREE.Vector3
  /** over the recycling lid's hole, and down onto its ring (the empty in through it under the hand) */
  hole: THREE.Vector3; holeIn: THREE.Vector3
  /** over what each scrape takes on the tray; each empty's top */
  pick: THREE.Vector3[]; bottle: THREE.Vector3[]
  /** (item 1553) the food bin's lid's lip as it's turned now, and over its mouth */
  foodLip: THREE.Vector3; foodMouth: THREE.Vector3
  /** how high a move's arc goes (the world's) */
  arc: number
}

/** which beat `t` is in (the last once past it), its place in the list */
const beatIndex = (beats: Beats<TossBeat>, t: number) => { const i = beats.findIndex((b) => t < b[2]); return i < 0 ? beats.length - 1 : i }
/** where a beat leaves the hand */
const endOfBeat = (b: Beat<TossBeat>, at: TossAt) => (b[0] === 'scrape' ? at.mouth : b[0] === 'fscrape' ? at.foodMouth : b[0] === 'empty' ? at.holeIn
  : b[0] === 'done' ? at.rest : b[0] === 'freach' || b[0] === 'flift' || b[0] === 'fshut' ? at.foodLip : at.lip)
/** from `a` to `b` (k 0..1, already eased), over an arc `h` high at its middle */
const arcTo = (out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, k: number, h: number) => {
  out.lerpVectors(a, b, k)
  out.y += Math.sin(Math.PI * k) * h
  return out
}

/** the right hand's place (the world's) at `t` into a toss: out to the rubbish lid's lip and up with it; each scrape from where the last left
 * it to over the plates it takes and out over the bin's mouth; back to the lid's lip, stood open, and down with it; each empty from there to
 * its top on the tray, over the hole and down onto it, the empty going in under the hand; back over the tray. (Item 1553) the food bin's
 * first, the same with its own lid and mouth */
export function tossHand(beats: Beats<TossBeat>, t: number, at: TossAt, out: THREE.Vector3): THREE.Vector3 {
  const i = beatIndex(beats, t), [name, a, b, n = 0] = beats[i]
  const k = b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1
  const from = i > 0 ? endOfBeat(beats[i - 1], at) : at.rest
  if (name === 'reach' || name === 'freach') return arcTo(out, from, name === 'reach' ? at.lip : at.foodLip, ease(k), at.arc * 0.5)
  if (name === 'lift' || name === 'flift') return out.copy(name === 'lift' ? at.lip : at.foodLip)
  if (name === 'scrape' || name === 'fscrape') {
    const s = scrapeTo(k), pick = at.pick[n] ?? at.rest, mouth = name === 'scrape' ? at.mouth : at.foodMouth
    return s.toBin <= 0 ? arcTo(out, from, pick, s.toTray, at.arc) : arcTo(out, pick, mouth, s.toBin, at.arc)
  }
  if (name === 'shut' || name === 'fshut') {
    const lip = name === 'shut' ? at.lip : at.foodLip
    return k < SHUT_TAKE ? arcTo(out, from, lip, ease(k / SHUT_TAKE), at.arc * 0.5) : out.copy(lip)
  }
  if (name === 'empty') {
    const e = emptyTo(k), bt = at.bottle[n] ?? at.rest
    if (e.toHole <= 0) return arcTo(out, from, bt, e.toTray, at.arc)
    if (e.down <= 0) return arcTo(out, bt, at.hole, e.toHole, at.arc)
    return out.lerpVectors(at.hole, at.holeIn, e.down)
  }
  return arcTo(out, from, at.rest, ease(k), at.arc * 0.5)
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
