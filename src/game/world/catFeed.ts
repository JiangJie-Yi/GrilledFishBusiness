/**
 * (item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) One of the neighbourhood's cats (game/world/strayCats)
 * comes to the door now and then to be fed: it sits on the strip of earth beside the door's way, faces the shop and calls; the owner hears it,
 * takes a sardine from his table and goes out to it, crouches beside it, puts the fish down before it and strokes its head as it eats, and goes
 * back in; it eats, licks itself clean and goes on its way. Only while the shop's shut and he's up at his fire with nothing asked of him (at
 * his fire through business, he's the one turning what's on it; a cat that knows the shop comes when he's free): it calls a while and gives
 * up if he doesn't come. Pure: whether a visit is one (begs), where it sits, where he stands and where the fish goes (begSpot), how often it
 * calls (meowGap), his beats out there (feedBeat), how much of the fish is left as it eats (fishLeft).
 * (Item 1225, the owner's 「超怪，盤子都沒有」: the fish on the bare earth) The fish goes out on a plate (guestbar/catPlate): carried out in
 * both his hands, put down before it, the fish lying on it; he waits by it till it's eaten it all, takes the plate up and carries it back in
 * (feedOn, the take). Called in before he's taken it up, it's left there, and he goes out for it once he's free again (FETCH_ORDER).
 * (Item 1292, the owner's 「魚好像被吸過去一樣，然後花草穿過盤子?」) It eats the fish a bite at a time (biteU, biteShown, biteDrawn): its head
 * down to the fish's end, its teeth in, a tug back with its chin tucked that draws the fish after its mouth a bite's length (what of the bite
 * is in its mouth gone as it comes), its head up tearing the rest off; then chewing it, its head up, the fish still. It had slid in to its
 * mouth the whole time it ate, its head still. And the plate goes down on clear ground (begSpot's `clear`): it went down on a tuft by the
 * curb, their blades up through it.
 * (Item 1367, the owner's 「玩耍或是在地上打滾給老闆摸」) Most of them, once they've eaten, step back off the plate and roll over on their
 * backs beside it (game/world/catPlay's roll, held on its back as long as he's at it): he reaches over and rubs its belly, says how sweet
 * it is, its hearts and his up, and takes the plate up once he's done (feedOn, the rub); one that doesn't, he takes it up as before.
 */

/** of the visits that come while he's free, how many come to be fed (the rest pass by as before: two or three a day while the shop's shut) */
export const BEG_SHARE = 0.5
/** whether a visit's one come to be fed: only while he could come out to it (`free`), and then half of them */
export const begs = (free: boolean, r: number) => free && r < BEG_SHARE

/** how long it calls at the door before it gives up and goes on (s, the game's pace) */
export const BEG_WAIT = 75
/** (item 1465) how long it calls when he can't come out to it (not free: the shop open, him at his grill, in bed, carried...): two bouts or so,
 * then on its way; it was the whole BEG_WAIT, heard all over the shop with no one going out */
export const BEG_ALONE = 30
/**
 * How it calls sat waiting (item 1465, the owner's 「沒見貓咪卻一直有喵喵叫的聲音」: it was a meow every 2.6 to 4.8 s for as long as it
 * waited, twenty or more, heard all over the shop): a bout of two or three (MEOW_BOUT) a few seconds apart (MEOW_GAP), then quiet a while
 * (MEOW_REST), sat looking at the door, before the next bout, as a cat at a door does; quicker once it can see him coming (MEOW_GAP_SEEN:
 * out of the door and near it, strayCat's SEEN_W)
 */
export const MEOW_BOUT: [number, number] = [2, 3]
export const MEOW_GAP: [number, number] = [2.0, 3.2]
export const MEOW_REST: [number, number] = [16, 26]
export const MEOW_GAP_SEEN: [number, number] = [1.4, 2.2]
/** the gap before its next call (s): him seen coming; else in a bout (`left` calls more to come in it), or the rest after one */
export const meowGap = (seen: boolean, r: number, left = 1) => {
  const [a, b] = seen ? MEOW_GAP_SEEN : left > 0 ? MEOW_GAP : MEOW_REST
  return a + Math.min(1, Math.max(0, r)) * (b - a)
}
/** how many calls a bout is (MEOW_BOUT, from a roll 0..1) */
export const boutOf = (r: number) => MEOW_BOUT[0] + Math.min(MEOW_BOUT[1] - MEOW_BOUT[0], Math.floor(Math.max(0, r) * (MEOW_BOUT[1] - MEOW_BOUT[0] + 1)))

/**
 * Where it sits to call (the street's frame, game/world/strayCats' CatStreet: x along the front, z out to the street): on the strip's line
 * (`laneZ`), on the side of the door's way it came from, `off` past that side's edge; where he crouches to it, toward the door's way along
 * the strip (`stand`: he comes out of the door and along the strip to it, facing it); and where the fish goes down between them (`fish`, its
 * middle: lying along the strip, its head toward the cat, a step before it as it gets up to it)
 */
/** how far past the door's way's edge it sits (the street's units: the door's way 1.24 wide; at 0.38, where one sits to look in, he'd have
 * crouched in the door's way's middle) */
export const BEG_OFF: [number, number] = [0.66, 0.76]
/** how far from it he stands, and the fish's middle from it (the street's units: his round body 0.225 from his middle to his belly, the fish
 * 0.18 long; the fish's tail 0.07 before his belly, its head a cat's step before its nose as it sits, his hand from his crouch on its back
 * as it eats); (item 1225) the fish on its plate, the plate's middle 0.02 further from him than the fish's was (0.32): his palms on its near
 * rim crouched to it, putting it down and taking it up, the backs of his mittens were 2.4 cm into his belly */
export const STAND_OFF = 0.66, FISH_OFF = 0.3
/** where he crouches and where the fish goes, for one sat at `x` on the strip's line on its side of the door's way (0 the bins'); (item
 * 1225) the plate's middle where the fish's is, the fish lying along it; (item 1292) the plate `gap` from it (FISH_OFF but where that's in
 * the tufts), him as far past the plate as ever */
export function besideCat(x: number, laneZ: number, side: 0 | 1, gap = FISH_OFF) {
  const k = side === 0 ? 1 : -1
  return { stand: { x: x + k * (gap + STAND_OFF - FISH_OFF), z: laneZ }, fish: { x: x + k * gap, z: laneZ } }
}
/** (item 1292) put down where its ground's clear: the plate's middle as near the cat as PLATE_GAP[0] or as far as PLATE_GAP[1] (FISH_OFF its
 * own; nearer, it can't step back from it: its mouth's reach over its forepaws, the fish's head end the plate's lip, guestbar/strayCat's
 * EAT_REACH; at 0.24 its forepaws stood 6 mm onto the plate's rim as it ate, tests/e2e/_eat1292b.mjs), the cat as much as BEG_ROOM further
 * from the door than its spot for it, him no further into the door's way than DOOR_IN (on its far side, where the building's corner's in the
 * way, he was 0.15 into it: tests/e2e/_plate1292.mjs); short of the front's straight's ends by BEG_END where it can be (the cat sits there to
 * call, its tail behind it) */
export const PLATE_GAP: [number, number] = [0.25, 0.36], BEG_ROOM = 0.3, DOOR_IN = 0.16, BEG_END = 0.1
// (and never out past the straight of the front (`ends`: its corners rounded onto the side strips): on the door's far side the building's
// corner is 0.61 past the door's way's edge, the cat there short of its spot by as much, him nearer the door's way)
// (item 1292: `clear`, whether the plate's ground is clear with its middle at x on the strip's line: where its spot's isn't, the nearest
// that is, the cat's place and the plate's gap from it as little changed as can be (a hundredth at a time); none, its spot as it was)
export function begSpot(door: [number, number], laneZ: number, side: 0 | 1, r: number, ends: [number, number] = [-Infinity, Infinity],
  clear?: (x: number) => boolean) {
  const k = side === 0 ? 1 : -1, edge = side === 0 ? door[0] : door[1]
  const want = BEG_OFF[0] + Math.min(1, Math.max(0, r)) * (BEG_OFF[1] - BEG_OFF[0])
  const at = (off: number, end: number) => Math.min(ends[1] - end, Math.max(ends[0] + end, edge - k * off))
  let x = at(want, BEG_END), gap = FISH_OFF
  if (clear && !clear(x + k * gap)) {
    let best = Infinity
    const x0 = x
    for (let i = 0; BEG_OFF[0] + i / 100 <= want + BEG_ROOM + 1e-9; i++) {
      const cx = at(BEG_OFF[0] + i / 100, 0)
      for (let j = 0; PLATE_GAP[0] + j / 100 <= PLATE_GAP[1] + 1e-9; j++) {
        const g = PLATE_GAP[0] + j / 100, fx = cx + k * g
        if (k * (fx + k * (STAND_OFF - FISH_OFF) - edge) > DOOR_IN + 1e-9 || !clear(fx)) continue
        const cost = Math.abs(cx - x0) + Math.abs(g - FISH_OFF)
        if (cost < best - 1e-9) { best = cost; x = cx; gap = g }
      }
    }
  }
  return { cat: { x, z: laneZ }, ...besideCat(x, laneZ, side, gap), gap }
}
/** (item 1292) the plate's ground clear of the tufts there (`tufts`: each its root and how far round it its blades come up, guestbar/ground's
 * TUFT_ROOTS): none of them within its rim (`R` round, the street's units) and PLATE_CLEAR more */
export const PLATE_CLEAR = 0.01
export const tuftsClear = (tufts: readonly { x: number; z: number; r: number }[], x: number, z: number, R: number) =>
  tufts.every((t) => Math.hypot(t.x - x, t.z - z) >= R + PLATE_CLEAR + t.r)

/** his beats out there (s): crouched down beside it, turned to it; the plate with the fish on it put down before it (let go LET_GO into
 * it); a moment's wait as it gets up and steps to it; its head stroked as it eats (STROKES times); watching it eat, his hands on his knees
 * (item 1225: held till it's eaten it all, feedOn); (item 1367) its belly rubbed as it lies on its back for him (his hand out to it, the
 * rub, back to his knee: RUB; held till it's over on its back, none if it doesn't roll over: feedOn); the plate taken up off the street
 * (in his hands TAKE_AT into it); up again with it */
export const FEED_BEAT = { kneel: 0.6, put: 0.9, wait: 0.7, pet: 3.0, watch: 1.4, take: 0.9, rub: 4.8, rise: 0.6 }
export type FeedBeat = keyof typeof FEED_BEAT
export const FEED_ORDER: readonly FeedBeat[] = ['kneel', 'put', 'wait', 'pet', 'watch', 'take', 'rub', 'rise']
/** (item 1367) his rub (s): his hand out from his knee to its belly, rubbing it (small rounds, RUB_ROUNDS of them), back to his knee */
// (item 1851, the owner's 「貓咪翻肚給人摸的時候動作太過僵硬」, a hand on its belly with no arm to it: from where he put the plate down, the plate
// between them, it was three arms' lengths off) The plate taken up first; then, it in his left hand by his knee, he shuffles up to the cat (RUB_NEAR of the
// world nearer, once the plate's out of the way) and strokes its belly from its chest down, RUB_ROUNDS strokes; back where he crouched, and up
export const RUB = { reach: 1.2, rub: 2.8, back: 0.8 }, RUB_ROUNDS = 3, RUB_NEAR = 0.42
/** (item 1367) how many of the fed ones roll over for him once they've eaten (the rest lick themselves clean and go, as before); the longest
 * one lies on its back for him (s: he's called in, it gets up) */
export const ROLL_FED = 0.7, ROLL_FED_MOST = 9
/** (item 1367) its roll for him, as he sees it: none (it won't, or it's getting up again), coming (it's eating, or rolling over), on its
 * back (its belly up for him) */
export type FedRoll = 'no' | 'coming' | 'belly'
/** (item 1225) out only for the plate, left there as he was called in before he'd taken it up: down by it, taken up, up again */
export const FETCH_ORDER: readonly FeedBeat[] = ['kneel', 'take', 'rise']
export const LET_GO = 0.6, TAKE_AT = 0.45
export const STROKES = 3
/** (item 1225) the longest he waits by it past his watch's own (s): it eats it in EAT_S; never this long, but for one that never does */
export const WATCH_MOST = 14
/** the whole of his time out there (s), held for none of it */
export const feedLen = (order = FEED_ORDER) => order.reduce((a, b) => a + FEED_BEAT[b], 0)
/** which beat he's at `t` into it, and how far through it (0..1); past the end, the last at its end */
export function feedBeat(t: number, order = FEED_ORDER): { beat: FeedBeat; k: number } {
  let at = 0
  for (const b of order) {
    if (t < at + FEED_BEAT[b]) return { beat: b, k: Math.max(0, (t - at) / FEED_BEAT[b]) }
    at += FEED_BEAT[b]
  }
  return { beat: order[order.length - 1], k: 1 }
}
/** when a beat begins (s) */
export const beatAt = (beat: FeedBeat, order = FEED_ORDER) => {
  let at = 0
  for (const b of order) { if (b === beat) return at; at += FEED_BEAT[b] }
  return at
}
/** how far down he's crouched (0 stood .. 1): down through the kneel, up through the rise */
export function crouchOf(t: number, order = FEED_ORDER) {
  const { beat, k } = feedBeat(t, order)
  return beat === 'kneel' ? k : beat === 'rise' ? 1 - k : 1
}
/** whether the plate (the fish on it) is out of his hands (put down) `t` into it */
export const fishDown = (t: number) => t >= beatAt('put') + LET_GO * FEED_BEAT.put
/** (item 1225) whether the plate's back in his hands (taken up off the street) `t` into his beats */
export const plateUp = (t: number, order = FEED_ORDER) => t >= beatAt('take', order) + TAKE_AT * FEED_BEAT.take
/** (item 1225) his beats on `dt` from `t`: held at his watch's end till it's eaten it all (`done`: or it's gone, or he's waited WATCH_MOST);
 * (item 1367) the plate taken up, then, as it rolls for him (`roll`): held there till it's over on its back, on through his rub once it is; none
 * (it won't, or it's up again, or he's called: `off`), straight up, or, his hand out to it already, back from as far as it is (item 1851) */
export function feedOn(t: number, dt: number, done: boolean, order = FEED_ORDER, roll: FedRoll = 'no', off = false) {
  if (!order.includes('watch')) return t + dt
  const rub = beatAt('rub', order), take = beatAt('take', order), rise = beatAt('rise', order), back = rub + RUB.reach + RUB.rub
  if (t >= rise) return t + dt
  if (t < take) return Math.min(take, t + dt)
  if (t < rub) return t <= take && !done ? t : t + dt < rub ? t + dt : roll === 'no' || off ? rise : rub
  if (roll === 'no' || off) return t <= rub ? rise : t < rub + RUB.reach ? back + (1 - (t - rub) / RUB.reach) * RUB.back : t < back ? back : t + dt
  return roll === 'coming' && t <= rub ? rub : t + dt
}

/**
 * (items 1226, 1306, the owner's 「老闆也沒講甚麼話，不夠生動」「老闆會說貓咪好可愛之類的話，然後冒愛心」) what he says to it, in turn: as he
 * puts the plate down (let go of it); as he strokes it, a fond word (his hearts up; its head pushed up into his hand, its hearts up); as he
 * watches it eat (half the fish gone, or a while into his watch); as he gets up to go. Only out to feed it (not out for the plate alone);
 * one at a time, each once: jumped on past one (the cat gone, he's called), only the latest of those due is said
 */
export type FeedTalk = 'put' | 'pet' | 'watch' | 'rub' | 'bye'
export const FEED_TALK: readonly FeedTalk[] = ['put', 'pet', 'watch', 'rub', 'bye']
/** (items 1226, 1306) how far into his first stroke he says his fond word (s), and into his watch at the latest his next (s); (item 1367)
 * how far into his rub he says how sweet it is (his hand on its belly) */
export const PET_SAY = 0.3, WATCH_SAY = 1.5, RUB_SAY = RUB.reach + 0.2
const talkDue = (k: FeedTalk, t: number, eaten: number, rubbed: boolean) =>
  k === 'put' ? t >= beatAt('put') + LET_GO * FEED_BEAT.put
    : k === 'pet' ? t >= beatAt('pet') + PET_SAY
      : k === 'watch' ? t >= beatAt('watch') && (eaten >= 0.5 || t >= beatAt('watch') + WATCH_SAY)
        : k === 'rub' ? rubbed && t >= beatAt('rub') + RUB_SAY
          : t >= beatAt('rise')
/** (items 1226, 1306) his next word to it `t` into his beats, `said` of FEED_TALK said so far, `eaten` of the fish gone (item 1367: `rubbed`,
 * whether he's rubbing its belly: none if it didn't roll over for him): which, and how many are said with it; none due, null */
export function feedTalkDue(t: number, said: number, eaten: number, order = FEED_ORDER, rubbed = false): { kind: FeedTalk; said: number } | null {
  if (order !== FEED_ORDER) return null
  let due = -1
  for (let i = said; i < FEED_TALK.length; i++) if (talkDue(FEED_TALK[i], t, eaten, rubbed)) due = i
  return due < 0 ? null : { kind: FEED_TALK[due], said: due + 1 }
}
/** (item 1367) where his hand is in his rub `k` through it (0..1): how far out from his knee to its belly (0..1), and how far round its
 * rounds (radians: rubbing, small circles on its belly) */
export function rubHand(k: number) {
  const t = Math.min(1, Math.max(0, k)) * FEED_BEAT.rub, r = RUB.reach, m = RUB.rub
  const out = t < r ? ease(t / r) : t < r + m ? 1 : 1 - ease((t - r - m) / RUB.back)
  const round = t < r ? 0 : 2 * Math.PI * RUB_ROUNDS * Math.min(1, (t - r) / m)
  return { out, round, on: t >= r * 0.85 && t <= r + m }
}

/** how long it takes over the fish (s), and licking itself clean after */
export const EAT_S = 9, LICK_S = 4
/** (item 1292) each bite's time (EAT_S shared out between its bites): its head down to the fish's end and its teeth in it (BITE_REACH of it),
 * a tug back with it (BITE_TUG of it: the fish drawn after its mouth a bite's length through BITE_PULL of the tug, its chin tucked back with
 * it; its head up from BITE_TEAR of the tug to its end, the bite torn off), chewing it the rest, the fish still */
export const BITE_REACH = 0.25, BITE_TUG = 0.3, BITE_PULL = 0.7, BITE_TEAR = 0.55
/** (item 1292) of a bite, how much is gone into its mouth by the time the fish is drawn after it: its chin comes back 1.6-1.8 cm of the 3 cm
 * the fish does (strayCat's EAT_TUCK, tests/e2e/_neck1292.mjs), so the fish's end stays at its chin, not in past it through its throat
 * (measured as it eats, from either side: the fish's end drawn back 1.3-2.8 cm, 0.4-0.8 cm short of its chin all the way,
 * tests/e2e/_eat1292c.mjs) */
export const BITE_MOUTH = 0.55
const ease = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c) }
/** (item 1292) how far through its bite it is (0 .. 1), `eaten` of its time over the fish gone, in `bites` bites */
export function biteU(eaten: number, bites: number) {
  const e = Math.min(1, Math.max(0, eaten)) * bites
  return e - Math.min(bites - 1, Math.floor(e))
}
/** which bite it's at (0 .. bites - 1) */
const biteK = (eaten: number, bites: number) => Math.min(bites - 1, Math.floor(Math.min(1, Math.max(0, eaten)) * bites))
/** (item 1292) how far through its tug it is, `u` through its bite (0 before it .. 1 after it) */
export const tugOf = (u: number) => Math.min(1, Math.max(0, (u - BITE_REACH) / BITE_TUG))
/** (item 1292) through its tug (`s`): the fish drawn after its mouth, its head back up with it (0 .. 1) */
export const bitePull = (s: number) => ease(s / BITE_PULL)
/** (item 1292) through its tug: the bite torn off (0 .. 1) */
export const biteTear = (s: number) => ease((s - BITE_TEAR) / (1 - BITE_TEAR))
/** (item 1292) through its tug: how much of the bite is gone (0 .. 1): into its mouth as the fish is drawn after it (BITE_MOUTH of it), the
 * rest as it tears off */
export const biteGone = (s: number) => Math.max(biteTear(s), BITE_MOUTH * bitePull(s))
/** (item 1292) how much of the fish is gone as it's shown, `eaten` of its time over it gone, in `bites` bites: a bite more through each tug
 * (biteGone); still while it reaches and chews */
export const biteShown = (eaten: number, bites: number) => (biteK(eaten, bites) + biteGone(tugOf(biteU(eaten, bites)))) / bites
/** (item 1292) how far the fish is drawn in after its mouth (as much as is gone, catPlate's fishOnPlate): a bite more through each tug, ahead
 * of its going (what's still to go held out past the plate's lip in its teeth); still while it reaches and chews */
export const biteDrawn = (eaten: number, bites: number) => (biteK(eaten, bites) + bitePull(tugOf(biteU(eaten, bites)))) / bites
/** (item 1292) the way its head's turned for a bite as it chews (+1 or -1: the other way each bite) */
export const biteSide = (eaten: number, bites: number) => (biteK(eaten, bites) % 2 ? 1 : -1)
/** how much of the fish is left (1 whole .. 0 gone) as it's eaten (0 .. 1) */
export const fishLeft = (eaten: number) => Math.min(1, Math.max(0, 1 - eaten))

/** what the cat's at, called to be fed: calling (sat, facing the shop), up to meet him (he's out and near), stepping to the fish once it's down,
 * eating it, (item 1367) rolled over on its back for him, licking itself clean after; or given up (he never came) */
export type BegStage = 'call' | 'greet' | 'step' | 'eat' | 'roll' | 'lick' | 'done'
/** its next stage, by what's happened: `waited` s calling, `near` him out and near it, `down` the fish put down, `eaten` how much of it's
 * gone, `licked` s licking; (item 1367) `rolls`, whether it rolls over for him once it's eaten (he's still out there), `rolled` its roll over
 * (up again and shaken) */
export function begNext(st: BegStage, w: { waited: number; near: boolean; coming: boolean; down: boolean; stepped: boolean; eaten: number; licked: number
  rolls?: boolean; rolled?: boolean; free?: boolean }): BegStage {
  if (st === 'call' || st === 'greet') {
    if (w.down) return 'step'
    if (w.near) return 'greet'
    // (item 1465: `free` false, he can't come out to it: given up sooner)
    if (!w.coming && w.waited >= (w.free === false ? BEG_ALONE : BEG_WAIT)) return 'done'
    return 'call'
  }
  if (st === 'step') return w.stepped ? 'eat' : 'step'
  if (st === 'eat') return w.eaten >= 1 ? (w.rolls ? 'roll' : 'lick') : 'eat'
  if (st === 'roll') return w.rolled ? 'lick' : 'roll'
  if (st === 'lick') return w.licked >= LICK_S ? 'done' : 'lick'
  return 'done'
}

/**
 * (item 1354, the owner's 「這句話要等老闆有外出餵食或看到貓咪時才說。」, over the owner at his place on his phone saying 「哈哈，這隻貓也太可愛了。」
 * with no cat about) Whether he says something about a stray he can see from his place: he's free there (the shop shut, nothing asked of him,
 * not out to one, not saying something else), it's sat on the strip by the door looking in (its stop, within SEEN_NEAR of the door's middle
 * along the front), and he hasn't on this visit (`said`: the visit he last did, `visit` this one's). Once a visit, then not again till the next
 */
export const SEEN_NEAR = 1.2
export const catSeenDue = (s: { free: boolean; sitting: boolean; fromDoor: number; visit: number; said: number }) =>
  s.free && s.sitting && s.visit > 0 && s.fromDoor <= SEEN_NEAR && s.visit !== s.said
