// (item 1960, the owner's 「員工在2樓，沒事的時候也會做做其它事…整體很生活化」) What those living upstairs are about, as the room there has it while it's looked at: the one
// director of them all (game/staff/dormHome) stepped a frame at a time, the pose each of them is in worked out from it (game/staff/dormPoses) and
// handed to their figure, and what the rest of the room asks of it (is the table out, is the light on, who's in the way). Gone down from and soon up to again,
// they're where they were; else found in the middle of something.
import type * as THREE from 'three'
import { CREW_WOMEN, natureBy } from '@/game/staff/nature'
import { pairKey, pairNow } from '@/game/staff/affinity'
import { OWNER_SOUL, soulOf, type Soul } from '@/game/staff/charm'
import { mayCourt } from '@/game/staff/courtship'
import { SHOWS_AT, mayTalk } from '@/game/staff/friction'
import { sceneFor, threeScene } from '@/game/staff/heartScenes'
import { MEDIATE_AT, crossLook } from '@/game/staff/heartPoses'
import { CANDIDATES } from '@/game/staff/hiring'
import type { Said } from '@/game/staff/crewActs'
import type { Pin } from '@/scene/people/pinnedHand'
import { dormDoing, lightsOut, type SitsUp } from '@/game/staff/dormLife'
import type { GameId } from '@/data/dormGames'
import { matchAt, newMatch, type Match } from '@/game/staff/dormGame'
import { OWNER_AT_HOME, endGame, gameAlone, gamePair, newDay, newHome, setAct, sidling, stepHome, washBy, washSeen, type Home, type HomeCtx, type HomePerson } from '@/game/staff/dormHome'
import { SKIPPED, WET, sinceTen, washGoes } from '@/game/staff/dormWash'
import { PAIR_ACTS, type HomeAct } from '@/game/staff/dormActs'
import { PHONE_CALLS, type CallScript } from '@/data/phoneCalls'
import { callFits, callLen } from '@/game/guests/guestCalls'
import { CALLED, phoneHabit } from '@/game/people/phoneActs'
import { CREW_PHONE, dealFit, newPack } from '@/game/staff/idleActs'
import { TOP, blendPose, copyPose, homePose, newPose, type HomeFace, type HomePose, type PoseIn } from '@/game/staff/dormPoses'
import { WASH_ALL, facing, type Pt } from '@/game/staff/dormPlaces'
import { rested } from '@/game/staff/dormRest'
import { homeRoom, type Room } from '@/game/staff/shortArm'
import { SPIN, deed, lean, passTime, roomDue, roomSeason, type Deed, type RoomWord } from '@/game/staff/dormThings'
import { keep } from '@/game/system/hotKeep'
import { REST_UP, TIES_NOW } from '@/game/world/dormNow'
import { COMPANION, CREW_BONDS, SHOP, STAFF_TALK, STAFF_TIRED } from '@/game/world/shopState'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { HOME_VISIT } from '@/shops/grill/bar'
import { getClock } from '@/ui/kit/clockStore'
import { ROOM } from './roomState'
import { WASH, washHours } from './washNow'

/** what a figure up here is told (its group's userData, StaffFigure's job): how they hold themselves, their face; and their body, told back, for what's in their hands */
export type HomeJob = { home: HomePose | null; homeBody?: THREE.Object3D; face?: HomeFace
  /** (item 2026) at the bathroom's door: what they do with it, their hand on its pull */
  act?: Said; pin?: Pin
  /** (item 2012) how far their body may go after their hands, as they're stood, sat or lying (game/staff/shortArm) */ homeRoom?: Room }
/** a pose as it's drawn: eased from the one before (`from`) as what they're at changes (`key`) */
type Drawn = { pose: HomePose; from: HomePose; to: HomePose; key: string; at: number }

/** the room looked away from this long (ms), they've got on with something else by the time it's looked at again */
const AWAY_MS = 20000
/** from one pose to the next (s) */
const BLEND_S = 0.35

// (item 2031: another name for what a hot update hands on: a room from before its things were to be used has no word of the machine on it)
export const AT_HOME = keep(import.meta.hot, 'AT_HOME_2031', {
  h: newHome(1), seen: -1e9,
  jobs: new Map<string, HomeJob>(), drawn: new Map<string, Drawn>(),
  /** others up and about in the room who aren't at anything of the director's (coming up the stair, to and from the bath, to bed; the owner at the safe): where, and when that
   * was last said (performance.now()) */
  walkers: new Map<string, Pt & { at: number }>(),
  /** no futon's laid: the table's out; someone's asleep; the television's held off by the player */
  table: true, asleep: false, tvOff: false,
  /** whether each of those living in (by their place) is seen up there just now; and lying in their futon */
  here: [] as boolean[], abed: [] as boolean[],
  /** those at their phone just now: the call it is, if it's one, and how far app/domains/dormTalk's got with what's said at it (the beat, the line) */
  phones: new Map<string, { call: CallScript | null; beat: number; line: number }>(), calls: newPack(),
  /** (item 2015) somebody's off today, up here till the evening */
  stays: false,
  /** the light's out for the night; and how much of the lamp is lit just now (0..1, eased) */
  out: false, lamp: 1,
  /** told as a comic gets a laugh out of one of them, and as one at the game by themselves has won it or lost it (app/domains/dormTalk has it said) */
  laughed: null as ((id: string) => void) | null, ended: null as ((id: string, won: boolean) => void) | null,
  /** (item 2015) and as one of them's off to fetch the washing in out of the rain */
  rained: null as ((id: string) => void) | null,
  /** (item 2031) and as one of them's something to say about what they've just done to one of the room's things */
  said: null as ((id: string, w: RoomWord) => void) | null,
  /** what the others call them, for the game's screen (the same hook's; in the page's language) */
  nameOf: null as ((id: string) => string) | null,
  /** the match on the console as it stands (null: none), whoever's on the left of the screen and on its right (null: the console itself) */
  match: null as Match | null, players: [null, null] as [string | null, string | null],
  /** the game shown off with nobody at it (the player's click on the console with nobody up here): since when (performance.now()), which, its own number */
  demo: { at: -1e9, game: 'race' as GameId, seed: 0 },
  /** how many things two of them have done together up here since the last day's end, by their pair's key (app/domains/hearts takes them then) */
  did: {} as Record<string, number>,
  /** the owner's sat two of them down over it: how it goes (1 well, -1 not), and what comes of it in the books (app/domains/hearts) */
  talkTo: null as ((a: string, b: string) => 1 | -1 | 0) | null,
})
// (in development: what's going on up there to look at, and one of them set to something at once, __homeAct('staff-id', 'manga'))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __atHome: AT_HOME, __homeAct: (id: string, act: HomeAct, other: string | string[] | null = null, there = true, way: Parameters<typeof setAct>[6] = null) => setAct(AT_HOME.h, id, act, other, HOME_CTX, there, way) })

/** the console showing itself off, this long (ms) */
export const DEMO_MS = 30000
const MATCH = newMatch()
/** the match on the console just now: the two at it, one by themselves, or its own show; the two on the screen as they sit, left and right of one another */
function matchNow(h: Home, now: number): Match | null {
  const A = AT_HOME, pair = gamePair(h), one = pair ? null : gameAlone(h), who = A.players
  if (pair) {
    const first = pair.seats[0] === 1 ? 1 : 0
    who[first] = pair.ids[0]; who[1 - first] = pair.ids[1]
    if (pair.on) return matchAt(pair.game ?? 'race', pair.seed, pair.t, pair.len, MATCH)
    // (one of them sat there pad in hand, the other still to come: its title, going on and off)
    const p = h.who.get(pair.ids[0]), q = h.who.get(pair.ids[1])
    if (![p, q].some((x) => x?.pair === pair && x.beats[x.n]?.gate && x.low >= 1 && !x.way)) return null
    return matchAt(pair.game ?? 'race', pair.seed, 0.42 + (h.t % 0.83), pair.len, MATCH)
  }
  if (one) { who[0] = null; who[1] = one.id; return matchAt(one.game, one.r, one.t, one.beats[one.n].s, MATCH) }
  if (now - A.demo.at < DEMO_MS) { who[0] = who[1] = null; return matchAt(A.demo.game, A.demo.seed, (now - A.demo.at) / 1000, DEMO_MS / 1000, MATCH) }
  return null
}

const SOULS = new Map<string, Soul>()
const soulAt = (id: string): Soul | null => {
  if (id === OWNER_AT_HOME) return OWNER_SOUL
  const had = SOULS.get(id), w = had ? null : Object.values(CANDIDATES).flat().find((x) => x.id === id)
  if (w) SOULS.set(id, soulOf(w))
  return had ?? SOULS.get(id) ?? null
}
/** whether there could be anything of the kind between two of them: both of age, whatever the books have (game/staff/courtship's mayCourt) */
export const mayBe = (a: string, b: string) => { const p = soulAt(a), q = soulAt(b); return !!p && !!q && mayCourt(p, q) }
export const HOME_CTX: HomeCtx = {
  minute: 0, tvOff: false, table: true, asleep: false,
  of: (id) => ({ nature: id === OWNER_AT_HOME ? 'sunny' : natureBy(id), worn: STAFF_TIRED.has(id) }),
  // (how it stands between two of them, out of the books: what there is of it to be seen)
  scene: (a, b) => {
    const k = pairKey(a, b), t = TIES_NOW.ties[k], three = TIES_NOW.three, day = SHOP.day
    return sceneFor({ step: t?.r ?? 0, going: !!t?.s || (COMPANION.id !== null && k === pairKey(OWNER_AT_HOME, COMPANION.id)), spat: t?.s === 'spat', sore: t?.q ?? 0,
      rowed: t?.row !== undefined && (day - t.row < 1 || (t.q ?? 0) >= 1.5), amended: t?.made !== undefined && day - t.made < 1, may: mayBe(a, b), rivals: three?.k === 2 && k === pairKey(three.a, three.b) }, SHOWS_AT)
  },
  trio: () => { const t = TIES_NOW.three, act = t ? threeScene(t.k) : null; return t && act && mayBe(t.x, t.a) && mayBe(t.x, t.b) ? { act, ids: [t.a, t.b, t.x] } : null },
  // (item 2031: the room's own things: rooms/dorm/roomState as they are, game/staff/dormThings' rules)
  room: {
    due: (busy) => roomDue(ROOM.t, ROOM.a, busy), lean: (act, id) => lean(ROOM.t, act, id, ROOM.a), did: (id, d) => roomDid(id, d),
    hot: () => ROOM.t.heat > 0.5, washed: () => ROOM.t.spin >= SPIN, stove: () => ROOM.a.season === 'cold' && ROOM.t.air,
  },
  bond: (a, b) => (a === OWNER_AT_HOME ? CREW_BONDS.get(b) ?? 50 : b === OWNER_AT_HOME ? CREW_BONDS.get(a) ?? 50 : pairNow(TIES_NOW.pairs, a, b, natureBy(a), natureBy(b))),
}
/** (item 2031) who's about the room, as its driver has them this frame: those living in and those here for a few hours (`ids`, by their places), those living in alone, the owner up and about in it or
 * asleep on its free futon */
export type Folk = { ids: readonly string[]; lodgers: readonly string[]; ownerUp: boolean; ownerAbed: boolean }
/** (item 2031) something done to one of the room's things by one of them: what's come of it, what they've to say about it, who's the better for it */
function roomDid(id: string, d: Deed) {
  const w = deed(ROOM.t, d, id, ROOM.a)
  if (d === 'on' || d === 'low') ROOM.tugged = performance.now()
  // (a warm drink for whoever poured it and everybody sat at the table)
  if (d === 'poured') for (const p of AT_HOME.h.who.values()) if (p.id === id || (p.seat >= 0 && p.seat < 3)) REST_UP.set(p.id, rested(REST_UP.get(p.id), 'tea', ROOM.a.now))
  ROOM.heard?.(d, id)
  if (w) AT_HOME.said?.(id, w)
}
/** the room gone on with to this frame: what's about it just now, and what its things have come to (game/staff/dormThings). `fresh`: only now looked at, nobody of theirs placed yet */
function stepRoom(nowS: number, all: readonly SitsUp[], folk: Folk, fresh: boolean, night: boolean) {
  const A = AT_HOME, h = A.h, a = ROOM.a, ck = getClock(), here = HERE, w = h.wash
  here.length = 0
  let up = 0, abed = 0, bath: number | null = null
  for (let k = 0; k < all.length; k++) {
    const id = folk.ids[k], b = all[k].bath, p = h.who.has(id)
    if (p || (fresh && all[k].here && !night)) { here.push(id); up++ } else if (fresh ? all[k].here : A.abed[k]) abed++
    else if (A.walkers.has(id) || (all[k].here && b && nowS >= b.from && nowS < b.to)) up++
    if (b && b.to > nowS) bath = bath === null ? b.from - nowS : Math.min(bath, b.from - nowS)
    // (out of a bath with something in it)
    if (b && nowS >= b.to && nowS < b.to + 4 && ROOM.t.salts && (REST_UP.get(id)?.bath ?? 0) < nowS + 60) REST_UP.set(id, rested(REST_UP.get(id), 'bath', nowS))
  }
  if (folk.ownerUp || h.who.has(OWNER_AT_HOME)) up++
  if (folk.ownerAbed) abed++
  a.living = folk.lodgers; a.now = nowS; a.rain = HOME_CTX.rain ?? 0; a.dark = typeof document !== 'undefined' && document.documentElement.dataset.sky !== 'day'
  a.here = here; a.up = up; a.abed = abed; a.season = roomSeason(ck.day, ck.minute); a.bathIn = bath
  a.drum = w.drum > 0; a.out = !!h.line.plan && !h.line.done; a.load = w.hung + w.piled >= WASH_ALL
  NAPS.length = 0
  for (const id of ROOM.naps.keys()) NAPS.push(id)
  a.naps = NAPS
  for (const r of passTime(ROOM.t, a)) ROOM.heard?.(r, '')
}
const HERE: string[] = [], NAPS: string[] = []
/** the light's to go out for the night: somebody's up to its cord first, waited for this long at the most (s) */
const TO_CORD = 13
/** (item 2015) who's fetching the washing in, or about to */
const fetching = (h: Home): string | null => { for (const p of h.who.values()) if (p.act === 'bringIn' || p.wish === 'bringIn') return p.id; return null }
/** whether a word of theirs is being said over their head just now */
const saying = (id: string, now: number) => { for (const w of STAFF_TALK) if (w.id === id && now >= w.at && now < w.out + 250) return true; return false }

const IN: PoseIn = { pose: 'idle', t: 0, s: 0, hold: null, seed: 0, r: 0, seat: 0, pt: -1, side: 0, places: null, way: null, says: false, hears: false, steer: 0, tense: 0, end: 0, ended: 0, hand: null, takes: null }
/** (item 2031) where the thing their hand goes to is, in their own frame (their figure as big as in the room: DormRoom's FIG_SCALE; its floor) */
const HAND = { x: 0, y: 0, z: 0 }, FIG = 0.823, FLOOR = 0.055
function handTo(p: HomePerson, to: readonly [number, number, number]) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = to[0] - p.x, dz = to[2] - p.z
  HAND.x = (dx * c - dz * s) / FIG; HAND.y = (to[1] - FLOOR) / FIG; HAND.z = (dx * s + dz * c) / FIG
  return HAND
}
/** what they look like at it, eased from what they were at */
function poseOf(h: Home, p: HomePerson, dt: number, now: number): Drawn {
  let d = AT_HOME.drawn.get(p.id)
  if (!d) AT_HOME.drawn.set(p.id, (d = { pose: newPose(), from: newPose(), to: newPose(), key: '', at: 9 }))
  const b = p.beats[p.n], walking = !!p.way && !b?.round, down = !p.way && (p.low < 1 || p.stance !== b?.stance) && p.stance !== 'stand'
  IN.pose = walking ? (sidling(p) ? 'sidle' : 'walk') : down ? 'down' : b?.gate && p.pair && !p.pair.on ? (b.pose === 'chat' ? 'wait' : b.pose) : b?.pose ?? 'idle'
  IN.t = walking ? h.t + p.seed * 9 : p.t; IN.s = b?.s ?? 1
  IN.after = !!p.beats[p.n - 1]?.main; IN.hold = p.hold; IN.seed = p.seed; IN.r = p.pair ? p.pair.seed : p.r; IN.seat = p.seat < 0 ? 3 : p.seat
  IN.pt = p.pair?.on ? p.pair.t : -1; IN.side = p.side; IN.places = p.pair?.places ?? null; IN.way = p.pair?.way ?? null
  IN.piece = b?.piece
  IN.hand = b?.to && !walking ? handTo(p, b.to) : null; IN.takes = b?.takes ?? null
  IN.says = saying(p.id, now); IN.hears = !!p.pair && p.pair.ids.some((id) => id !== p.id && saying(id, now))
  // (at the game: how the match has them)
  const m = b?.pose === 'game' ? AT_HOME.match : null, i = m && AT_HOME.players[1] === p.id ? 1 : 0
  IN.steer = m ? m.steer[i] : 0; IN.tense = m ? m.tense[i] : 0; IN.end = m ? m.end[i] : 0; IN.ended = m && m.phase === 'result' ? m.t : 0
  if (p.pair?.act === 'mediate') IN.end = p.pair.end
  const key = `${IN.pose}:${walking || down ? '' : p.act}:${p.n}`
  if (key !== d.key) { if (d.key) copyPose(d.pose, d.from); d.at = d.key ? 0 : 9; d.key = key }
  d.at += dt
  homePose(IN, d.to)
  crossed(h, p, d.to)
  const k = Math.min(1, d.at / BLEND_S)
  if (k >= 1) copyPose(d.to, d.pose)
  else blendPose(d.from, d.to, k * k * (3 - 2 * k), d.pose)
  return d
}
/** (item 1960, three of them in it) one of two after the same one, that one at something with the other: a look across at the two of them now and then, cross */
function crossed(h: Home, p: HomePerson, to: HomePose) {
  const t = TIES_NOW.three
  if (!t || (p.id !== t.a && p.id !== t.b) || p.way || p.low < 1 || p.act === 'nap' || p.act === 'vacuum') return
  const x = h.who.get(t.x), other = h.who.get(p.id === t.a ? t.b : t.a)
  if (!x?.pair?.on || x.pair !== other?.pair || p.pair === x.pair || !mayBe(p.id, t.x)) return
  crossLook(to, h.t + p.seed * 8, facing(p, x) - p.yaw)
}
/** (the shop's own for the staff: game/staff/idleActs' CREW_PHONE, scene/people/crewPhone) one in how many of the times one sits down to their phone it's somebody on the line; how high their hands
 * go over the table's top */
const CALLS = 0.24, OVER_TABLE = TOP + 0.07
const atPhone = (p: HomePerson) => { const b = p.beats[p.n]; return p.act === 'phone' && !!b?.main && !p.way && p.low >= 1 && p.stance === b.stance }
/** each of them sat or laid down to their phone has it out, in the middle of it if they are; and away again as soon as they're off it */
function phones(h: Home, minute: number) {
  const A = AT_HOME
  for (const id of A.phones.keys()) { const p = h.who.get(id); if (p && atPhone(p)) continue; CREW_PHONE.delete(id); A.phones.delete(id); if (p) p.call = false }
  for (const p of h.who.values()) {
    if (!atPhone(p) || A.phones.has(p.id)) continue
    const seed = Math.floor(p.r * 1e6), n = p.stance === 'sit' && p.t < 1 && (p.r * 17) % 1 < CALLS ? dealFit(A.calls, PHONE_CALLS.home.length, (i) => callFits(PHONE_CALLS.home[i], minute), Math.random) : -1
    const call = n < 0 ? null : PHONE_CALLS.home[n], way = (p.r * 29) % 1 < 0.6 ? 'in' : 'out'
    // (a call's as long as what's said in it)
    if (call) p.beats[p.n] = { ...p.beats[p.n], s: p.t + callLen(call, way) }
    p.call = !!call
    A.phones.set(p.id, { call, beat: -9, line: 0 })
    CREW_PHONE.set(p.id, { seed, at: call ? 0 : p.t, len: call ? callLen(call, way) : p.beats[p.n].s, habit: phoneHabit(seed, { female: CREW_WOMEN.has(p.id), nature: natureBy(p.id) }), own: true, stance: p.stance === 'back' ? 'lie' : 'sit',
      over: p.stance === 'sit' && p.seat < 3 ? OVER_TABLE : undefined, ...(call ? { call: way, who: CALLED[call.who] } : {}) })
  }
}
/** the room looked away from: none of their phones out any more (they're soon somebody at work down in the shop) */
export function phonesDown() {
  for (const id of AT_HOME.phones.keys()) CREW_PHONE.delete(id)
  AT_HOME.phones.clear()
}
/** what counts between two of them for having done it together (the rest of heartScenes' are what's come of it) */
const COUNTS: ReadonlySet<HomeAct> = new Set<HomeAct>([...PAIR_ACTS, 'flirt', 'near', 'sweet'])
/** everything of theirs on by `dt` (the scene's step, at the game's speed): `day` the clock's day, `all` those living in, whether each is up here and their turn in the bath
 * (for the light going out: game/staff/dormLife), `folk` who they are; `sit` how long they sit up after the last of those */
export function stepAtHome(dt: number, nowS: number, all: readonly SitsUp[], folk: Folk, sit?: number) {
  const A = AT_HOME, now = performance.now(), ck = getClock(), fresh = now - A.seen > 1000
  if (now - A.seen > AWAY_MS) { A.h = newHome((Math.floor(now) ^ 0x5bd1e995) >>> 0); A.drawn.clear(); A.walkers.clear() }
  A.seen = now
  const h = A.h
  // (a day up here from ten to ten: the washing and the sweeping done again each)
  // (item 2015: and by its weather the washing's hours out on the balcony; how it stands as it's been seen to with nobody looking (washNow), or over the hours skipped)
  const day = Math.floor((nowS - 600) / 1440), plan = washHours(day), w = WASH.now, m10 = sinceTen(ck.minute)
  const another = h.day !== day, found = fresh || w.day !== day || m10 - w.m > SKIPPED
  if (found) washGoes(w, day, ck.minute, plan, false, A.stays)
  newDay(h, day, ck.minute, plan, A.stays, w)
  if (found) washSeen(h, w)
  // (item 2031: what somebody's put in the machine tonight, for the morning)
  if (another && ROOM.t.day === day && ROOM.t.packed) washBy(h, 'loaded')
  const c = HOME_CTX
  c.minute = ck.minute; c.tvOff = A.tvOff; c.table = A.table; c.asleep = A.asleep; c.stays = A.stays
  c.rain = rainAt(weatherOf(businessDay(ck.day, ck.minute)), ck.minute)
  // (once out, out till the morning, whoever goes down or comes up meanwhile)
  const m = ck.minute, night = dormDoing(m) === 'sleep'
  const out = night && (A.out || lightsOut(m, nowS, all, sit))
  if (out && !A.out && h.who.size && !fresh && ROOM.t.lamp === 2 && ROOM.bedFor < TO_CORD) { ROOM.a.bed = true; ROOM.bedFor += dt } else { ROOM.a.bed = false; ROOM.bedFor = 0; A.out = out }
  stepRoom(nowS, all, folk, fresh, out)
  h.guests.length = 0
  for (const [id, w] of A.walkers) { if (now - w.at > 400) A.walkers.delete(id); else if (!h.who.has(id)) h.guests.push(w) }
  // (the set switched off on them at it: the pads down)
  if (A.tvOff && (gamePair(h)?.on || gameAlone(h))) endGame(h, true)
  const wet = c.rain >= WET && !h.line.done && h.line.out > 0, had = wet ? fetching(h) : null
  stepHome(h, dt, c)
  w.day = day; w.m = m10; w.out = h.line.out; w.done = h.line.done; WASH.told = now
  if (wet && !had) { const id = fetching(h); if (id) A.rained?.(id) }
  phones(h, ck.minute)
  for (const s of h.shared) if (COUNTS.has(s.act)) { const k = pairKey(s.ids[0], s.ids[1]); A.did[k] = (A.did[k] ?? 0) + 1 }
  h.shared.length = 0
  // (the owner between two of them: how it goes, settled as he's heard them both)
  for (const p of h.who.values()) if (p.side === 2 && p.pair?.act === 'mediate' && p.pair.on && !p.pair.end && p.pair.t >= MEDIATE_AT.call) p.pair.end = A.talkTo?.(p.pair.ids[0], p.pair.ids[1]) || 1
  const was = A.match?.phase, m0 = (A.match = matchNow(h, now)), alone = m0 && was === 'play' && m0.phase === 'result' && !A.players[0] ? A.players[1] : null
  if (alone) A.ended?.(alone, m0!.end[1] > 0)
  for (const p of h.who.values()) {
    const job = A.jobs.get(p.id)
    if (!job) continue
    const d = poseOf(h, p, dt, now)
    job.home = d.pose; job.homeRoom = homeRoom(p.stance, p.seat >= 0 && p.seat < 3 && A.table)
    if (d.pose.face === 'laugh' && job.face !== 'laugh' && p.act === 'manga') A.laughed?.(p.id)
    job.face = d.pose.face ?? undefined
  }
}
/** (the player's click on one of two at odds up there) the owner to sit the two of them down (`day`: the business day): up to them if he can come, at it as soon as he's there; not free to,
 * a word up the stair is all they get of him. Whether there was anything to sit them down over */
export function sitDown(id: string, day: number): boolean {
  const pair = AT_HOME.h.who.get(id)?.pair, V = HOME_VISIT
  if (!pair || (pair.act !== 'row' && pair.act !== 'huff')) return false
  const [a, b] = pair.ids
  if (!mayTalk(TIES_NOW.ties[pairKey(a, b)], day)) return false
  if (V.on ? !V.leave && !V.gone : V.can) { V.talk = [a, b]; if (!V.on) V.asked = performance.now(); return true }
  AT_HOME.talkTo?.(a, b)
  pair.len = Math.min(pair.len, pair.t + 0.6)
  return true
}
/** someone of the room's others, where they are this frame */
export function walkerAt(id: string, x: number, z: number) {
  const w = AT_HOME.walkers.get(id)
  if (w) { w.x = x; w.z = z; w.at = performance.now() } else AT_HOME.walkers.set(id, { x, z, at: performance.now() })
}
