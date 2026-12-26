// The customers' things against the rain (item 623, part three; the owner's 「進來的客人會穿雨衣或帶雨傘」): who comes in with an umbrella,
// who in a raincoat, in what colour; the umbrella stand's places; and the beats of their moments with them, at the sliding door (an
// umbrella closed and put in the stand coming in, taken out and opened going) and at the genkan's step (a raincoat off and folded coming
// in, put on going), each a pose at a time into it. Pure rules: the shop (GuestBar3D) times them, the figure (FolkFigure) takes the pose.

import { RIDER_KINDS, type GuestKind } from '@/data/guests'
import { unit2 } from '@/game/staff/commute'
import { SPELL_K, rainGear } from '@/game/world/weather'

/** the umbrellas' colours: navy, wine, black, khaki, and the clear vinyl one (ビニール傘) nearly everyone in Japan has one of */
export const UMB_COLOURS = [
  { name: 'navy', hex: '#2f4168' }, { name: 'wine', hex: '#7c2a36' }, { name: 'black', hex: '#2a2a30' },
  { name: 'khaki', hex: '#b39f78' }, { name: 'vinyl', hex: '#e4edf2' },
] as const
/** which is the clear one (drawn see-through while it's open) */
export const VINYL = UMB_COLOURS.findIndex((c) => c.name === 'vinyl')
/** the raincoats' colours: navy, olive, a children's yellow, a pale grey poncho */
export const COAT_COLOURS = [
  { name: 'navy', hex: '#2c4a7c' }, { name: 'olive', hex: '#66703f' }, { name: 'yellow', hex: '#e8b62c' }, { name: 'grey', hex: '#aeb9c0' },
] as const

/**
 * (Item 1688, the owner's 「然後可以有穿雨衣的客人，進門口前會在玄關脫掉。」) Of those who come in with something against the rain, how likely
 * one of each kind is in a raincoat rather than under an umbrella (COAT_LEAN; COAT_USUAL any other): those who ride here on a scooter in it
 * (data/guests' RIDER_KINDS: in Taiwan a scooter's rider wears one, an umbrella's no use on one), the building site's and the fish market's
 * hands out in the weather all day, a child in a yellow one; least a suit's, a yukata's, the taxi driver's (from the car to the door).
 * (Item 1823, the owner's 「然後記得以及會穿雨衣」: about one in five of the usual ones whatever the rain, before) All but those who'd be in one in
 * any rain (COAT_ANY: they've it on them) go by how hard it rains: from half as likely (COAT_BY_RAIN) in a drizzle (10 %) to half as likely
 * again in a downpour (100 %): a usual one 15 to 45 %
 */
export const COAT_USUAL = 0.3
export const COAT_BY_RAIN = [0.5, 1.5] as const
export const COAT_RIDER = 0.72
export const COAT_LEAN: Partial<Record<GuestKind, number>> = {
  constructionWorker: 0.8, marketWorker: 0.75, kid: 0.5, offShiftChef: 0.35,
  salaryman: 0.08, officeLady: 0.06, civilServant: 0.08, yukataLady: 0.03, taxiDriver: 0.05, maidCoser: 0.1,
  // (item 1946: the postman's round goes on whatever the weather, the constable's beat and the fire corps' too; never over a kimono's sleeves or a robe's)
  kidGirl: 0.5, postman: 0.8, policeOfficer: 0.5, fireCorps: 0.5, cabinCrew: 0.05, shrineMaiden: 0.03, monk: 0.05, wrestler: 0,
}
/** (item 1823) in a raincoat as likely in a drizzle as in a downpour, by their kind (the scooter's riders with them) */
export const COAT_ANY: ReadonlySet<GuestKind> = new Set<GuestKind>(['constructionWorker', 'marketWorker', 'kid', 'kidGirl', 'postman'])
/** on a typhoon's day an umbrella's blown inside out: more come in a raincoat (by COAT_TYPHOON, to COAT_MOST; (item 1823) those who go by how
 * hard it rains by COAT_GALE: its downpour has most of it in already). (Item 1764: none with nothing any more, on any wet day: TYPHOON_BARE,
 * fewer of them on a typhoon's, went with them) */
export const COAT_TYPHOON = 1.6, COAT_GALE = 1.2, COAT_MOST = 0.92
/** how likely one of a `kind` is in a raincoat, it raining this hard (0..1), on a typhoon's or a thunderstorm's day (`typhoon`) or any other */
export function coatLean(kind: GuestKind | undefined, rain: number, typhoon = false) {
  const rider = kind !== undefined && RIDER_KINDS.has(kind), base = (kind && COAT_LEAN[kind]) ?? (rider ? COAT_RIDER : COAT_USUAL)
  if (rider || (kind && COAT_ANY.has(kind))) return Math.min(COAT_MOST, base * (typhoon ? COAT_TYPHOON : 1))
  const wet = Math.min(1, Math.max(0, (rain - SPELL_K[0]) / (SPELL_K[1] - SPELL_K[0])))
  return Math.min(COAT_MOST, base * (COAT_BY_RAIN[0] + (COAT_BY_RAIN[1] - COAT_BY_RAIN[0]) * wet) * (typhoon ? COAT_GALE : 1))
}

/** what a customer coming in now has against the rain: none when it isn't raining (game/world/weather's rainGear); else a raincoat or an
 * umbrella by their kind and how hard it rains (coatLean, more of them on a typhoon's day), but one carrying a briefcase brings an umbrella rather than a raincoat
 * (their left hand's the briefcase's) */
export function gearOf(id: number, rain: number, briefcase: boolean, kind?: GuestKind, typhoon = false): 'umbrella' | 'coat' | null {
  if (!rainGear(id, rain)) return null
  const coat = unit2(id, 15) < coatLean(kind, rain, typhoon)
  return coat && !briefcase ? 'coat' : 'umbrella'
}

/** their umbrella's colour (its index in UMB_COLOURS): about a third the clear vinyl kind, the rest the others alike */
export function umbrellaOf(id: number): number {
  const r = unit2(id, 12)
  return r < 0.32 ? VINYL : Math.floor(((r - 0.32) / 0.68) * 4) % 4
}

/** their raincoat's colour (its index in COAT_COLOURS): a child's always yellow; a grown-up's navy, olive or grey, never yellow */
export function coatOf(id: number, kid: boolean): number {
  if (kid) return 2
  const r = unit2(id, 13)
  return r < 0.45 ? 0 : r < 0.75 ? 1 : 3
}
/** (item 1764) how far ahead (the clock's minutes) one come for a takeaway looks at the sky: in, waiting and out again within about it. One
 * who rang or ordered on the app comes about as it's ready (phoneOrders' fetchedAt); one who walks in waits there while it's cooked */
export const VISIT_AHEAD = { fetch: 30, walk: 60 } as const
export const visitAhead = (walkIn: boolean) => (walkIn ? VISIT_AHEAD.walk : VISIT_AHEAD.fetch)
/**
 * (Item 1764, the owner's 「下雨天人在外面應該要撐傘」) a takeaway's customer or a delivery rider come while it's raining, or about to (`wet`):
 * their raincoat on the whole of their visit (its colour; -1 none, dry). They come on their scooters, as Taiwan does in the rain, and both
 * their hands are on the bag, the pay and their phone, none for an umbrella; nor's it taken off for so short a stop. The second one waits out
 * before the door, past the eave (item 1134): stood there in the rain with nothing over them before
 */
export const visitorCoat = (id: number, wet: boolean): number => (wet ? coatOf(id, false) : -1)

/** the stand's places: six round its inside and three nearer its middle (item 700: in the genkan's corner by the shoe cupboard, walls on
 * two sides and the way in on the third, none leant against its outside as on the step out at the door) */
export const STAND_SLOTS = 9
/** the first free place in the stand (`used`: each place, taken or not), -1 if there's none */
export const freeSlot = (used: readonly boolean[]) => used.findIndex((u) => !u)

const ss = (x: number, a: number, b: number) => (x <= a ? 0 : x >= b ? 1 : ((x - a) / (b - a)) ** 2 * (3 - 2 * ((x - a) / (b - a))))

/** an umbrella's pose at a moment of a beat: how open (1) or furled (0); how far turned over, tip down (1); a jolt down as it's shaken
 * (0..1); how far the hand's out to the stand (0..1) and raised over it (1: its tip clear of the rim); how far they're turned to the stand
 * (0..1); whether it's stood in the stand (out of the hand) */
export type UmbPose = { open: number; flip: number; shake: number; reach: number; lift: number; turn: number; inStand: boolean
  /** (item 1686, umbBlowBeat) blown inside out: 0 as it's made, 1 its ribs swung right over (a little past and under: its overshoot and its
   * pressing down as the gust gets under it); how hard its cloth's flapping (0..1); how hard the wind's pulling the hand that holds it (0..1);
   * how far the other hand's up to the shaft to hold it with both (0..1) */
  bloom: number; flutter: number; pull: number; grab: number }
export const newUmbPose = (): UmbPose => ({ open: 1, flip: 0, shake: 0, reach: 0, lift: 0, turn: 0, inStand: false, bloom: 0, flutter: 0, pull: 0, grab: 0 })

/**
 * (Item 1686, the owner's 「傘會被吹開花」) A typhoon's gust catching an open umbrella out in the street, on the beat's own clock `t` (s), they
 * stood where it caught them (their walk held: BLOW_S, or BLOW_FURL_S as they furl it), written into `p`:
 * - a moment's breath (0 to 0.16): the gust under it, its canopy pressed down deeper (bloom a little under 0), the hand jerked up;
 * - it goes (0.16 to 0.34): its ribs swung over, inside out, a little past (bloom 1.12) and back, its cloth flapping, the hand pulled hard
 *   the way the wind goes;
 * - they fight it (to 1.45): tugged this way and that, the other hand up to the shaft (by 0.7), its cloth flapping all the while;
 * - then either turned into the wind and pulled down (to 1.85), its ribs snapping back over (a little past the other way, settled by 2.0),
 *   the hands easing off, the other let go (by 2.3); or (`furl`) closed as it is, inside out (open to 0 by 2.1), its ribs drawn in and
 *   straight again with it, turned over tip down (by 2.4), the other hand let go: on with it furled (and at the door no opening it again).
 * Outside it, all of these 0. What it does to the open, the turn over, the rest of the pose is left to the beat it's in (umbInBeat's)
 */
export const BLOW_S = 2.4, BLOW_FURL_S = 2.6
/** how far a gust carries them aside (the bar's units) as it catches them, in its first half second; stepped back in its last */
export const BLOW_DRIFT = 0.09
/** how much faster than their walk they hurry on to the door afterwards */
export const BLOW_HURRY = 1.35
const back1 = (x: number) => { const c = 1.9, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y }
export function umbBlowBeat(t: number, furl: boolean, p: UmbPose): UmbPose {
  const end = furl ? BLOW_FURL_S : BLOW_S
  if (t <= 0 || t >= end) { p.bloom = 0; p.flutter = 0; p.pull = 0; p.grab = 0; return p }
  // (the breath, then over with its overshoot)
  const pop = t < 0.16 ? -0.12 * ss(t, 0, 0.16) : t < 0.34 ? -0.12 + 1.12 * back1((t - 0.16) / 0.18) : 1
  if (!furl) {
    const snap = (t - 1.45) / 0.4
    p.bloom = snap <= 0 ? pop : snap < 1 ? 1 - back1(snap) * 1.08 + 0.08 * snap : 0
    p.flutter = t < 0.2 ? 0 : (1 - ss(t, 1.5, 1.95)) * ss(t, 0.2, 0.34)
    p.pull = ss(t, 0, 0.12) * (0.75 + 0.25 * Math.sin(t * 9.3) * (1 - ss(t, 1.2, 1.5))) * (1 - ss(t, 1.6, 2.2))
    p.grab = ss(t, 0.35, 0.7) * (1 - ss(t, 1.95, 2.3))
    p.open = Math.min(p.open, 1)
  } else {
    p.open = Math.min(p.open, 1 - ss(t, 1.45, 2.1))
    p.bloom = (t < 0.34 ? pop : 1) * (1 - ss(t, 1.7, 2.1))
    p.flutter = (t < 0.2 ? 0 : ss(t, 0.2, 0.34)) * (1 - ss(t, 1.45, 2.0))
    p.pull = ss(t, 0, 0.12) * (0.75 + 0.25 * Math.sin(t * 9.3) * (1 - ss(t, 1.2, 1.45))) * (1 - ss(t, 1.5, 2.1))
    p.grab = ss(t, 0.35, 0.7) * (1 - ss(t, 2.1, 2.5))
    p.flip = Math.max(p.flip, ss(t, 2.05, 2.4))
  }
  return p
}
/** (item 1686) how far aside they've been carried at `t` into the beat (0..1 of BLOW_DRIFT): quickly as it catches them, a step back at its end */
export const blowDrift = (t: number, furl: boolean) => ss(t, 0.12, 0.5) * (1 - ss(t, (furl ? BLOW_FURL_S : BLOW_S) - 0.7, furl ? BLOW_FURL_S : BLOW_S))
/** (item 1686) how far they lean the way it pulls them (radians) at `t` into the beat: pulled over as it goes, braced back as they fight it */
export const blowLean = (t: number, furl: boolean) => 0.16 * ss(t, 0.1, 0.32) * (1 - 0.5 * ss(t, 0.5, 1.0)) * (1 - ss(t, (furl ? BLOW_FURL_S : BLOW_S) - 0.8, furl ? BLOW_FURL_S : BLOW_S))
/** (item 1686) how many of those walking in with an umbrella up have it blown inside out the first time a gust catches them out in the street
 * (a roll of theirs under it); and how many of those then furl it (the rest turn it back the right way). (Item 1764, the owner's 「下雨天人在
 * 外面應該要撐傘」: none furls it any more, 0.4 did, and walked on to the door in the rain under nothing: all turn it back and go on under it;
 * the furling beat kept, umbBlowBeat's `furl`) */
export const BLOWN_SHARE = 0.7, FURL_SHARE = 0
/** how hard a gust must be blowing to catch one (game/world/weather's gustAt, eased) */
export const BLOW_GUST = 0.6

/**
 * (item 1431) How an umbrella's carried furled, tip down, `long` from its grip to its point: the hand out to the side and before them (UMB_HAND, the figure's own
 * frame), how high it is (`y`), how far back from it the umbrella's leant (`back`, radians): its point beside their feet, `off` over the floor, whatever their
 * size. Straight down from the hand, its point was ahead of them, at the door a whole step deep in the one before them; the hand as high for all, a child's was
 * 0.08 in the floor
 */
export const UMB_HAND = { x: -0.3, z: 0.16 } as const
export function furledHold(long: number, off: number) {
  const back = Math.asin(Math.min(1, UMB_HAND.z / long))
  return { y: long * Math.cos(back) + off, back }
}
/** (item 1431) how high the hand is as it's turned over, `k` of the way from `over` (open over them) to `at` (furledHold's): up till it's nearly round, then down
 * with it; up more the longer it is for them (a child's): its point goes by over the door's steps before them, not through them */
export const turnOverY = (over: number, at: number, long: number, k: number) => over + (at - over) * k ** 4 + 4 * Math.max(0, long - 0.55) * k * (1 - k)

/** coming in, how long after they show at the door they start closing it (the door's sliding open for them meanwhile) */
export const UMB_CLOSE_AT = 0.6
/** coming in, their moment out at the door (s): closed, turned over, shaken; then they come in with it furled, tip down (item 700: the stand's
 * inside now, by the shoe cupboard, as a genkan's is: an umbrella's closed and shaken out under the eave, not brought in dripping open) */
export const UMB_DOOR_S = UMB_CLOSE_AT + 1.25
/** coming in, their moment at the stand, stopped just in from the door beside it (s): turned to it, put in, turned back */
export const UMB_PUT_S = 1.1
/** coming in, both moments (s; the walk in between not counted) */
export const UMB_IN_S = UMB_DOOR_S + UMB_PUT_S
/**
 * Coming in with an umbrella, on the beat's own clock `t` (s): out on the step under it from 0 to UMB_DOOR_S, a moment as the door slides
 * open, closed (0.5 s), turned over, tip down (0.35), shaken twice; held at UMB_DOOR_S as they walk in with it; on from there by the stand,
 * turned to it, the hand out to it high, the tip over the rim, lowered in (0.3) and let go, turned back. Writes into `p`.
 */
export function umbInBeat(t: number, p: UmbPose): UmbPose {
  const a = t - UMB_CLOSE_AT
  p.open = 1 - ss(a, 0, 0.5)
  p.flip = ss(a, 0.5, 0.85)
  const sh = (a - 0.85) / 0.35
  p.shake = sh > 0 && sh < 1 ? Math.sin(Math.PI * ((sh * 2) % 1)) ** 2 : 0
  const q = t - UMB_DOOR_S, back = ss(q, 0.8, 1.1)
  p.turn = ss(q, 0, 0.25) * (1 - back)
  p.reach = ss(q, 0.1, 0.5) * (1 - back)
  p.lift = q < 0.5 ? 1 : 1 - ss(q, 0.5, 0.8)
  p.inStand = q >= 0.8
  return p
}

/** going out, their moment at the stand just in from the door (s): turned to it, taken out, turned back to the door */
export const UMB_TAKE_S = 1.1
/** going out, both moments (s): at the stand, then (raining) out past the door, opened; dry, nothing more */
export const umbOutS = (raining: boolean) => (raining ? UMB_TAKE_S + 0.85 : UMB_TAKE_S)
/**
 * Going out with an umbrella in the stand, on the beat's own clock `t` (s): stopped by the stand just in from the door from 0 to UMB_TAKE_S,
 * turned to it, the hand to its handle, taken and pulled up out of it, the hand back; held there as they walk out through the door, furled,
 * tip down; out on the step, raining, turned over (tip up) and opened over them; dry, held furled, tip down. Writes into `p`.
 */
export function umbOutBeat(t: number, raining: boolean, p: UmbPose): UmbPose {
  const back = ss(t, 0.8, 1.1)
  p.turn = ss(t, 0, 0.3) * (1 - back)
  p.reach = ss(t, 0.15, 0.45) * (1 - back)
  p.inStand = t < 0.45
  p.lift = t < 0.45 ? 0 : ss(t, 0.45, 0.8)
  p.shake = 0
  p.flip = raining ? 1 - ss(t, 1.1, 1.45) : 1
  p.open = raining ? ss(t, 1.45, 1.95) : 0
  return p
}

/**
 * (Item 1764, the owner's 「下雨天人在外面應該要撐傘」) Going out into the rain with no umbrella in the stand and no raincoat (they came in
 * dry): out past the door, stopped on the step, a folding one out of their bag, up over them and opened (as one does who keeps one in it),
 * on the beat's own clock `t` (s): nothing in the hand till FOLD_AT (its getting out), then held up furled, tip up, opened from FOLD_OPEN
 * to FOLD_S; they go on (and fade) once it's open. Writes into `p`; whether there's one in the hand yet is `t >= FOLD_AT`.
 */
export const FOLD_AT = 0.3, FOLD_OPEN = 0.45, FOLD_S = 0.95
/**
 * (item 1764's reviews) with a takeaway's bag in the hand it's to go in (`bag`), that's handed over to the other first (bagSwap), BAG_S (s)
 * before they look for it: where the beat's clock starts
 */
export const BAG_S = 0.45
export const foldFrom = (bag: boolean) => (bag ? -BAG_S : 0)
/**
 * (item 1764) going out, how long (s) they stand on the step out past the door, under the eave (where those coming in close theirs), their
 * umbrella being opened there before they walk on out into the rain: one out of the stand, raining as it was taken (the rest of umbOutBeat
 * past UMB_TAKE_S), a folding one out of their bag (umbFoldBeat, from foldFrom: a takeaway's `bag` handed over first); nothing, dry. They'd
 * walked on out to the street first and opened it there
 */
export const eaveHoldS = (fromStand: boolean, wet: boolean, folding: boolean, bag = false) =>
  (fromStand && wet ? umbOutS(true) - UMB_TAKE_S : 0) + (folding ? FOLD_S - foldFrom(bag) : 0)
export function umbFoldBeat(t: number, p: UmbPose): UmbPose {
  p.flip = 0; p.shake = 0; p.reach = 0; p.lift = 0; p.turn = 0; p.inStand = false
  p.open = ss(t, FOLD_OPEN, FOLD_S)
  return p
}
/** (item 1764) a folding umbrella's colour (UMB_COLOURS): theirs (umbrellaOf), but none's the clear vinyl kind (that's the long one bought
 * at a shop: a folding one's cloth), black for those (FOLD_BLACK: found once, not looked for each time one's asked; the shop keeps each
 * one's on them as it comes out) */
export const FOLD_BLACK = UMB_COLOURS.findIndex((u) => u.name === 'black')
export const foldOf = (id: number) => { const c = umbrellaOf(id); return c === VINYL ? FOLD_BLACK : c }
/**
 * (item 1764) a takeaway's customer come in under a folding one (opened out in the street, rained on on their way up or waiting out there
 * for their turn): at the step in at the door it's closed, held up as it is, and put back in their bag, on the beat's own clock `t` (s):
 * closed by 0.45, gone from the hand at FOLD_AWAY_S (the shop stops showing it then); they keep it (no stand for them). Writes into `p`.
 */
export const FOLD_AWAY_S = 0.7
export function umbFoldAwayBeat(t: number, p: UmbPose): UmbPose {
  p.flip = 0; p.shake = 0; p.reach = 0; p.lift = 0; p.turn = 0; p.inStand = false
  p.open = 1 - ss(t, 0, 0.45)
  return p
}

/** a raincoat's moment: whether it's on them; their hands at its collar, spread out and back as it's shrugged off (or on), folding it in
 * front (0..1 each); the folded coat: 0 none, 1 between their hands, 2 in their left hand.
 * (Item 1688) and at the rack by the door: how far it's held up open before them by its shoulders (0..1, `held`); a shake's jolt (`shake`:
 * up under 0 as it's lifted for it, 1 its snap down); how far they're turned to the rack (`turn`), their hands out to its hook (`reach`)
 * and up over it (`lift`, 1: the hood's loop clear over the peg); whether it hangs there (`onHook`).
 * (Item 1823) and how far up over their head its hood may be (`hood`, 1; 0 pushed back off it: hoodStep has whether it's wanted up) */
export type CoatPose = { worn: boolean; collar: number; spread: number; fold: number; bundle: 0 | 1 | 2
  held: number; shake: number; turn: number; reach: number; lift: number; onHook: boolean; hood: number }
export const newCoatPose = (): CoatPose => ({ worn: true, collar: 0, spread: 0, fold: 0, bundle: 0, held: 0, shake: 0, turn: 0, reach: 0, lift: 0, onHook: false, hood: 1 })

/**
 * (Item 1823, the owner's 「然後記得以及會穿雨衣」) A raincoat's hood, worn up over the head while they're out in the rain (it was only painted,
 * bunched at the back of the neck: a downpour fell on their bare heads, and a raincoat looked like a blue shirt): how far along it is to being
 * up (`t`, 0..1 over HOOD_S; under 0 not seen yet), how far up it's drawn (`up`), and how far up at its rim a hand is to move it (`hand`): the
 * hand up to it first, the hood over (or back) with it, the hand down after
 */
export type HoodAt = { t: number; up: number; hand: number }
export const newHood = (): HoodAt => ({ t: -1, up: 0, hand: 0 })
/** how long putting a hood up takes, or pushing it back (s), out of a beat of the coat's own */
export const HOOD_S = 0.55
/** a hood a step of `s` on toward up (`want`) or back: as it's to be from the first it's seen (one come into sight in the rain has it up
 * already); in a beat of the coat's (`pose`: taken off, put on), no further up than the beat has it, the beat's own hands at the collar moving
 * it. Writes into `h` */
export function hoodStep(h: HoodAt, want: boolean, s: number, pose: CoatPose | null = null): HoodAt {
  h.t = h.t < 0 ? (want ? 1 : 0) : Math.min(1, Math.max(0, h.t + (want ? s : -s) / HOOD_S))
  const up = ss(h.t, 0.28, 0.72)
  h.up = pose ? Math.min(up, pose.hood) : up
  h.hand = pose ? 0 : ss(h.t, 0, 0.28) * (1 - ss(h.t, 0.72, 1))
  return h
}

/** how long taking a raincoat off at the step takes, and putting it on (s), on top of the shoes */
export const COAT_OFF_S = 1.0, COAT_ON_S = 1.0
/** taking it off (`t` s into it): the hands to the collar, shrugged off (it's off as they spread), folded in front, into the left hand */
export function coatOffBeat(t: number, p: CoatPose): CoatPose {
  p.collar = ss(t, 0, 0.25) * (1 - ss(t, 0.3, 0.45))
  p.spread = ss(t, 0.3, 0.45) * (1 - ss(t, 0.5, 0.65))
  p.worn = t < 0.42
  p.fold = ss(t, 0.55, 0.7) * (1 - ss(t, 0.85, 1.0))
  p.bundle = t < 0.6 ? 0 : t < 0.88 ? 1 : 2
  // (item 1823: its hood pushed back by the hands at the collar, first)
  p.hood = 1 - ss(t, 0.12, 0.36)
  return p
}
/** putting it on (`t` s into it): the folded coat out of the left hand, shaken open, arms in (it's on as they spread), the collar set */
export function coatOnBeat(t: number, p: CoatPose): CoatPose {
  p.bundle = t < 0.15 ? 2 : t < 0.3 ? 1 : 0
  p.fold = ss(t, 0, 0.15) * (1 - ss(t, 0.25, 0.4))
  p.spread = ss(t, 0.3, 0.45) * (1 - ss(t, 0.5, 0.65))
  p.worn = t >= 0.45
  p.collar = ss(t, 0.55, 0.7) * (1 - ss(t, 0.85, 1.0))
  // (item 1823: its hood up last)
  p.hood = ss(t, 0.66, 0.92)
  return p
}

// ---- (item 1688) the raincoat hung up by the door: taken off just in from it (where an umbrella's put in the stand), shaken out, hung on
// the rack's hook over the stand, and taken down and put on there going; not carried folded to the stool any more
/** the rack's hooks */
export const HOOK_SLOTS = 3
/** one shake's jolt at `u` (0..1 through it): lifted a little first (its anticipation, under 0), snapped down (to 1, over the shortest
 * part), let swing back up past where it was held, settling */
function jolt(u: number) {
  if (u <= 0 || u >= 1) return 0
  if (u < 0.35) return -0.45 * Math.sin((Math.PI / 2) * (u / 0.35))
  if (u < 0.5) return -0.45 + 1.45 * ss(u, 0.35, 0.5)
  return Math.cos(((u - 0.5) / 0.5) * Math.PI * 1.5) * (1 - ss(u, 0.5, 1)) * (1 - 0.4 * ss(u, 0.5, 0.7))
}
/** coming in with a raincoat, their moment stopped just in from the door (s) */
export const COAT_HANG_S = 3.0
/**
 * Coming in with a raincoat, on the beat's own clock `t` (s), stood just in from the door: the hands to its collar (its hood pushed back),
 * shrugged off over the shoulders (off at 0.55), held up open before them by its shoulders; shaken out twice (each lifted first, snapped
 * down, swinging back); turned to the rack, held up over its hook and let down onto it (hung at 2.3), the hands back, turned back to the
 * way in. Writes into `p`.
 */
export function coatHangBeat(t: number, p: CoatPose): CoatPose {
  p.collar = ss(t, 0, 0.3) * (1 - ss(t, 0.35, 0.5))
  p.spread = ss(t, 0.35, 0.55) * (1 - ss(t, 0.6, 0.8))
  p.worn = t < 0.55
  p.fold = 0
  p.bundle = 0
  p.onHook = t >= 2.3
  p.held = p.onHook ? 0 : ss(t, 0.55, 0.8)
  p.shake = t < 0.85 || t > 1.75 ? 0 : jolt((t - 0.85) / 0.45 - (t >= 1.3 ? 1 : 0))
  const back = ss(t, 2.45, 2.9)
  p.turn = ss(t, 1.7, 2.0) * (1 - back)
  p.reach = ss(t, 1.8, 2.15) * (1 - back)
  p.lift = t < 2.15 ? 1 : 1 - ss(t, 2.15, 2.35)
  // (item 1823: the hood pushed back by the hands at the collar, before it's off their shoulders)
  p.hood = 1 - ss(t, 0.18, 0.46)
  return p
}
/** going out, their moment at the rack just in from the door (s) */
export const COAT_TAKE_S = 2.8
/**
 * Going out with their raincoat on the rack, on the beat's own clock `t` (s), stood just in from the door: turned to it, the hands up to
 * the hook, lifted off it (at 0.5) and over the peg, turned back holding it up open; shaken out once; put on: arms in as it's swung round
 * (on at 1.75), its collar set, the hood up; the hands down. Writes into `p`.
 */
export function coatTakeBeat(t: number, p: CoatPose): CoatPose {
  const back = ss(t, 0.75, 1.05)
  p.turn = ss(t, 0, 0.3) * (1 - back)
  p.reach = ss(t, 0.1, 0.45) * (1 - back)
  p.lift = (t < 0.5 ? 0 : ss(t, 0.5, 0.7)) * (1 - back)
  p.onHook = t < 0.5
  p.held = p.onHook ? 0 : 1 - ss(t, 1.6, 1.8)
  p.shake = jolt((t - 1.05) / 0.45)
  p.spread = ss(t, 1.55, 1.75) * (1 - ss(t, 1.85, 2.05))
  p.worn = t >= 1.75
  p.collar = ss(t, 1.95, 2.2) * (1 - ss(t, 2.45, 2.75))
  p.fold = 0
  p.bundle = 0
  // (item 1823: the hood up with them)
  p.hood = ss(t, 2.12, 2.48)
  return p
}
