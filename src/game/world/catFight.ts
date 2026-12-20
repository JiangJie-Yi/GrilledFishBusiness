/**
 * (item 1208, the owner's 「貓咪偶爾會在外面打架」) Now and then, by night, two of the neighbourhood's cats (game/world/strayCats) meet on the
 * street before the shop and fight over it: one in from either end along the strip of earth past the curb (never into the shop nor onto its
 * gravel, as every cat), each slowing to a stalk once it sees the other; face to face on the bins' side of the door's way (clear of who comes
 * and goes), turned side-on, fur on end, yowling at each other turn about and inching closer; a swat or two, hissing; then up on their hind
 * legs at each other, a scuffle and a scream, and one breaks and runs back the way it came with the other after it a little way, which stands
 * glaring after it and goes back the way it came. Some never come to blows: after the stare one backs off and slinks away. Anyone coming near
 * either of them and it's off, each running back the way it came. Pure: when the next one is (fightGap, fightsNow), its plan and the two
 * cats' ways (planCatFight), its beats (fightBeat), whether it's off (fightBroken).
 */
import { skyAt } from './clock'
import { CAT_COATS, DOOR_CLEAR, RUN_NEAR, type CatCoat, type CatPoint, type CatStreet, type CatVisit } from './strayCats'

/** game minutes from the game's start to the first (on its first night, the owner's way of seeing a thing soon), and from one to the next:
 * about once a game day (a day's two dozen minutes of ours), never by day (due by day, it waits for the night: fightsNow) */
export const FIRST_FIGHT: [number, number] = [9 * 60, 15 * 60]
export const FIGHT_GAP: [number, number] = [18 * 60, 40 * 60]
export const fightGap = (rnd: () => number, [a, b]: [number, number] = FIGHT_GAP) => a + rnd() * (b - a)
/** whether one can start now: by night only (the cats out about their ground after dark); (item 1281) never in the rain (`wet`, strayCats'
 * catWet: they're all under cover, and one going on as it comes on is broken off, each off out of it) */
export const fightsNow = (minute: number, wet = false) => skyAt(minute) === 'night' && !wet

/** how near they get before they see each other and slow to a stalk (the street's units, their middles) */
export const SEE = 2.2
/** how far apart they stop to face off (their middles, the street's units: a cat 0.31 from nose to rump at the street's scale, side-on a
 * little less along the strip; their noses a hand apart), and how much nearer each inches over the stare */
export const GAP: [number, number] = [0.62, 0.72]
export const CREEP = 0.05
/** how long they stare each other down; one exchange of swats; how many in a fight that comes to blows; how long the scuffle lasts (s) */
export const STARE_S: [number, number] = [3.5, 5.5]
export const SWAT_S = 0.8
export const SWATS: [number, number] = [1, 3]
/** (item 1705: the scuffle a cartoon's brawl (game/world/catBrawl), its cloud churning a few seconds with things sticking out of it: it
 * was 1.6 to 2.4, up on their hind legs at each other) */
export const SCUFFLE_S: [number, number] = [3.4, 4.6]
/** of the fights, how many never come to blows: one backs off after the stare (a swat at most) */
export const BACK_DOWN = 0.3
/** how far the winner chased the loser (the street's units: none since item 1705, each bolting its own way), how long it stands glaring
 * after it (s) */
export const CHASE: [number, number] = [0.8, 1.5]
export const GLARE_S: [number, number] = [2.2, 3.4]
/** how far either side of the door's way they keep (the face-off, the chase): clear of who comes and goes, and room for both */
export const FIGHT_CLEAR = DOOR_CLEAR + 0.45

export type FightStage = 'stare' | 'swat' | 'scuffle' | 'part'
/**
 * A fight: the two cats (0 in from the bins' end, 1 from the door's: never the same coat), where they face off (`meetX`, between them, along
 * the front), how far apart they stop (`gap`); how long they stare, how many swats (turn about, `first` swatting first), how long they scuffle
 * (0: never comes to blows); the one that breaks and runs, how far the other chases it and how long it stands glaring after; each cat's visit
 * (its way: game/world/strayCats' catWay): in from its own end to its place, on after the loser for the winner, and back the way it came
 */
export type FightPlan = {
  coats: [CatCoat, CatCoat]; meetX: number; gap: number
  stare: number; swats: number; first: 0 | 1; scuffle: number
  loser: 0 | 1; chase: number; glare: number
  visits: [CatVisit, CatVisit]
}
const span = (rnd: () => number, [a, b]: [number, number]) => a + rnd() * (b - a)

/** where it is and how it goes (the street's lines: game/world/strayCats' CatStreet) */
export function planCatFight(rnd: () => number, st: CatStreet): FightPlan {
  const c0 = CAT_COATS[Math.min(CAT_COATS.length - 1, Math.floor(rnd() * CAT_COATS.length))]
  const rest = CAT_COATS.filter((c) => c !== c0)
  const c1 = rest[Math.min(rest.length - 1, Math.floor(rnd() * rest.length))]
  const gap = span(rnd, GAP)
  // (on the bins' side of the door's way, past the corner's round by a body's length or so; the door's far side is too short for it)
  const lo = st.sideX[0] + st.round + 0.9 + gap / 2, hi = Math.max(lo, st.door[0] - FIGHT_CLEAR - gap / 2)
  const meetX = lo + rnd() * (hi - lo)
  const backDown = rnd() < BACK_DOWN
  const swats = backDown ? (rnd() < 0.5 ? 1 : 0) : Math.round(span(rnd, [SWATS[0] - 0.49, SWATS[1] + 0.49]))
  const first: 0 | 1 = rnd() < 0.5 ? 0 : 1
  const scuffle = backDown ? 0 : span(rnd, SCUFFLE_S)
  const loser: 0 | 1 = rnd() < 0.5 ? 0 : 1
  const glare = span(rnd, GLARE_S)
  // (each at its place; the winner after the loser toward the loser's end, short of the door's way (going toward it) or of the corner)
  const at: [number, number] = [meetX - gap / 2, meetX + gap / 2]
  const w = (1 - loser) as 0 | 1
  // (item 1705: one that came to blows ends as its cloud breaks up, each bolting its own way: no chase, no glaring after it (it was CHASE
  // after the loser); one that backed down, the other stood its ground)
  const want = 0
  const toX = w === 0 ? Math.min(at[0] + want, st.door[0] - FIGHT_CLEAR) : Math.max(at[1] - want, st.sideX[0] + st.round + 0.3)
  const chase = Math.max(0, Math.abs(toX - at[w]))
  const visit = (i: 0 | 1): CatVisit => {
    const coat = i === 0 ? c0 : c1
    const stops: CatVisit['stops'] = [{ kind: 'fight', x: at[i], secs: 0 }]
    if (i === w && chase > 0.05) stops.push({ kind: 'glare', x: toX, secs: glare })
    return { coat, from: i, to: i, stops, turn: stops[stops.length - 1].x }
  }
  return { coats: [c0, c1], meetX, gap, stare: span(rnd, STARE_S), swats, first, scuffle, loser, chase: chase > 0.05 ? chase : 0, glare, visits: [visit(0), visit(1)] }
}

/** the whole of it from the stare to the parting (s) */
export const fightLen = (p: FightPlan) => p.stare + p.swats * SWAT_S + p.scuffle
/** which swat's whose (turn about from `first`) */
export const striker = (p: FightPlan, i: number) => ((p.first + i) % 2) as 0 | 1
/** where they're at: the stage, how far through it (0..1), which swat it is (the swats) */
export type FightBeat = { stage: FightStage; k: number; swat: number }
/** where they're at `t` s after they've both come to their places (into `out`, kept from frame to frame: nothing new made each frame) */
export function fightBeat(p: FightPlan, t: number, out: FightBeat = { stage: 'stare', k: 0, swat: -1 }): FightBeat {
  out.swat = -1
  if (t < p.stare) { out.stage = 'stare'; out.k = Math.max(0, t / p.stare); return out }
  let at = p.stare
  if (t < at + p.swats * SWAT_S) { const i = Math.floor((t - at) / SWAT_S); out.stage = 'swat'; out.k = (t - at - i * SWAT_S) / SWAT_S; out.swat = i; return out }
  at += p.swats * SWAT_S
  if (t < at + p.scuffle) { out.stage = 'scuffle'; out.k = (t - at) / p.scuffle; return out }
  out.stage = 'part'; out.k = 1
  return out
}
/** whether it's off: someone come near either of them (as any cat runs from: game/world/strayCats' RUN_NEAR) */
export function fightBroken(cats: readonly CatPoint[], people: readonly CatPoint[]) {
  for (let i = 0; i < cats.length; i++) for (let j = 0; j < people.length; j++) {
    if (Math.hypot(people[j].x - cats[i].x, people[j].z - cats[i].z) < RUN_NEAR) return true
  }
  return false
}
