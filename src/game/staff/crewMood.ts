/**
 * How each of the staff feels just now, and what of it shows (item 381, the owner's, 2026-11-19: 「員工也得有情緒」, after items 183, 347 and
 * 368: their faces changed, but only for a few seconds after a word of praise or a cut, and a face is a few pixels across from where the
 * game's watched; the customers grow cross and steam, the staff never showed a thing). Pure: the figure asks it each frame (scene/
 * StaffFigure) with what the shop knows of them, and draws what it says: an emote over their head, their bearing, their face.
 *
 * What they feel comes from what's already there: how hard pressed the shop is (the customers waiting for their food, and how near the end of
 * their patience: CREW_LOAD), whether they're worn out, what's just been said or done to them (a word of praise, a raise or a cut, a word with
 * a colleague: CREW_MOOD; urged on: URGED), a customer's complaint (RUSH), and how they get on with the owner and the rest (their bond, the
 * shop's atmosphere). One thing shows at a time, the most pressing first:
 *
 * - alarm (a customer's just complained, or they've been startled): a "!" over them
 * - anger (a cut, a curt word with a colleague, or cold with the owner and pressed hard): the anger mark, steam off the top
 * - shy (praised): blush lines; happy, proud (a raise, the staff meal, a good word with a friend): sparkles, a spring in their step
 * - gloom (worn out): the gloom lines over them, their shoulders down, slower (item 1654: the lines a moment as it comes over them and now and
 *   then after, TIRED_*; their shoulders and their face as long as it lasts)
 * - sweat (the shop hard pressed, or just urged on): sweat flying off them, leaning into it, quicker; in bursts (item 510, the owner's
 *   「有一些突發狀況的時候老闆或員工會一直冷汗直流」: it ran the whole time they were pressed): a burst as it comes on, and after a fright,
 *   another now and then while it lasts, between them only their hurry
 * - note (getting on well and not pressed): now and then humming, a note over them
 * - a sigh (cold with the owner, not pressed): now and then the gloom lines, a moment
 * - (item 1551) nodding off where they stand (worn out and left to themselves: game/staff/doze): the doze mark (a Z and a z, more rising
 *   off them) over all the rest; woken, the "!" as they start, then (caught at it) the blush lines, a moment, as they hurry back to it
 *
 * Each at something (item 1118, the owner's 「同時會有很多員工都有表情冒出是什時候? 通常應該會有針對的人、事、物。」, a shot of five of
 * the staff sweating at once): the shop's load came over them all the same frame, a burst of sweat over every head together, the cashier's
 * and the stock keeper's too; a complaint startled every one of them wherever they were. Now the load's on those the waiting customers wait
 * on (the cooks and the servers, at their work just then: loadFor), and each one's first burst of sweat a while of their own after it comes
 * on (firstBurstOf), as the later ones are, so a burst over one head, then another's, and none while BURST_CROWD of the others are sweating;
 * a complaint's heard by the nearest of them to the customer (HEAR_MOST, within HEAR_R), the nearer the sooner (heardAt)
 */
import type { Role } from '@/data/staff'

// (item 1960: `heart`, two of them sweet on each other upstairs: asked for by the room there, never by how the evening's going)
export type CrewEmote = 'none' | 'alarm' | 'anger' | 'shy' | 'sparkle' | 'gloom' | 'sweat' | 'note' | 'doze' | 'heart'

export type CrewFeel = 'shy' | 'happy' | 'mad' | 'proud' | 'surprised'

export type CrewMoodIn = {
  /** the time (ms, as performance.now) */
  now: number
  /** worn out (data/staff's isTired: STAFF_TIRED) */
  tired: boolean
  /** how hard pressed the shop is for them (0..1: CREW_LOAD, as loadFor gives it them) */
  load: number
  /** their bond with the owner (0..100), and the shop's atmosphere (0..100) */
  bond: number
  atmos: number
  /** when they heard a customer last complain of the wait (ms: heardAt of RUSH; long ago if they didn't) */
  rushAt: number
  /** when they were last urged on (ms: URGED), if ever */
  urgedAt?: number
  /** a feeling put on them a while (CREW_MOOD): what, and till when (ms) */
  feel?: { face: CrewFeel; until: number }
  /** (item 1118) how many of the others are sweating just now, for whatever (StaffFigure keeps them) */
  crowd?: number
  /** (item 1551) asleep on their feet, starting awake, or caught at it a moment after (game/staff/doze's phase; one come to of themselves
   * not caught: none) */
  doze?: 'doze' | 'startle' | 'sheepish'
  /** (item 1969) how often they hum to themselves, times the usual; and short of temper (game/staff/nature's shortWith): pressed, cross with it a moment at a time, not in a sweat */
  hums?: number
  short?: boolean
}

/** what they carry from one frame to the next: whether they're feeling pressed (and since when the load's been up), their next hum or sigh;
 * their burst of cold sweat (till when) and when the next one comes while they're still pressed, and whether they were pressed last frame */
export type CrewMoodState = { loadSince: number; pressed: boolean; nextAt: number; spellUntil: number; spell: 'none' | 'note' | 'gloom'
  burstUntil: number; nextBurstAt: number; wasPressed: boolean
  /** (item 1654) worn out last frame; the gloom lines up till, and the next of them; the soonest the next sigh may come */
  wasTired: boolean; tiredUntil: number; tiredNext: number; sighNext: number }

export const newCrewMood = (now: number, seed: number): CrewMoodState => ({ loadSince: -1, pressed: false, nextAt: now + spellGap(seed, 0), spellUntil: 0,
  spell: 'none', burstUntil: 0, nextBurstAt: 0, wasPressed: false, wasTired: false, tiredUntil: 0, tiredNext: 0, sighNext: 0 })

/** what shows, how strongly (0..1), and their bearing: `slump` (shoulders down, slower), `bounce` (a spring in their step), `hurry` (leaning in,
 * quicker) */
export type CrewMoodOut = { emote: CrewEmote; level: number; slump: number; bounce: number; hurry: number }

/** the load from which they feel pressed (held this long, ms), and below which it passes: a gap between, so it doesn't flicker on and off.
 * Measured (tests/e2e/_load381.mjs, an evening at x2, busy or as usual): five to eight are always waiting for their food (a grilled fish
 * takes its time), the most impatient a fifth to nearly half way through their patience; pressed from about two fifths of it, a little before
 * the customers themselves start to show it (their anger mark from 0.55, item 347) */
export const PRESS_ON = 0.55
export const PRESS_OFF = 0.4
export const PRESS_HOLD = 1500
/** (item 1118) whom the waiting customers press: those they wait on, the cooks and the servers, while they're at their work (an idle
 * moment, nothing in hand: nothing to sweat over); not the cashier, nor the stock keeper; (item 2029) the part-timers with the servers: the dirty places and the washing up are theirs */
export const LOADED_ROLES: ReadonlySet<Role> = new Set<Role>(['chef', 'sous', 'server', 'part'])
export const loadFor = (role: Role, idle: boolean, load: number) => (LOADED_ROLES.has(role) && !idle ? load : 0)
/** (item 1118) a customer's complaint (RUSH: when, and where in the world, x and z, their seat): heard by the nearest HEAR_MOST of the staff
 * within HEAR_R of it (`closer`: how many of the others are nearer it), the nearer the sooner (HEAR_LAG, and up to HEAR_LAG_FAR more at the
 * edge); by none where it isn't known. When they hear it (long ago: they don't) */
export const HEAR_R = 3.5
export const HEAR_MOST = 2
export const HEAR_LAG = 150
export const HEAR_LAG_FAR = 450
export function heardAt(rush: { at: number; x?: number; z?: number }, x: number, z: number, closer = 0) {
  const rx = rush.x ?? NaN, rz = rush.z ?? NaN
  if (!Number.isFinite(rx) || !Number.isFinite(rz) || closer >= HEAR_MOST) return -1e9
  const d = Math.hypot(x - rx, z - rz)
  return d > HEAR_R ? -1e9 : rush.at + HEAR_LAG + HEAR_LAG_FAR * (d / HEAR_R)
}
/** a burst of cold sweat (ms): as they go pressed or are urged on; and after a fright (a customer's complaint), once the "!" is gone. Pressed
 * still, the next burst 14 to 24 s on, each their own (item 510) */
export const SWEAT_MS = 3200
export const SWEAT_AFTER_ALARM_MS = 2400
const sweatGap = (seed: number, n: number) => 14000 + 10000 * frac(Math.sin(seed * 39.3468 + n * 11.135) * 24634.6345)
/** (item 1118) the first burst as they go pressed: not that moment for all of them (the load comes on for all at once), each their own while
 * after it, FIRST_BURST and up to FIRST_SPREAD more, by who they are */
export const FIRST_BURST = 300
export const FIRST_SPREAD = 8000
export const firstBurstOf = (seed: number) => FIRST_BURST + FIRST_SPREAD * frac(Math.sin(seed * 91.7311 + 3.17) * 15731.743)
/** (item 1118) no more than this many in a burst of it at once: another's due, it waits BURST_WAIT and looks again */
export const BURST_CROWD = 2
export const BURST_WAIT = 800
/** how long a customer's complaint startles them (ms); how long after being urged they hurry (ms) */
export const ALARM_MS = 1600
export const URGE_MS = 6000
/** bonds (0..100): from this, getting on well (humming now and then, with the atmosphere as warm: friendly and up, game/affinity's bands);
 * below this, cold (a sigh now and then) */
export const WARM_BOND = 60
export const COLD_BOND = 25
/** a hum's or a sigh's length (ms), and the time between them: 12 to 26 s, each their own */
export const SPELL_MS = 2600
const spellGap = (seed: number, n: number) => 12000 + 14000 * frac(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453)
/** (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」 over a cashier under the gloom lines at a quiet till) a sigh comes no sooner
 * than SIGH_GAP after the last, and up to SIGH_SPREAD more, each their own (it came at each hum's or sigh's turn, every 12 to 26 s: under the
 * lines three times a minute through a quiet hour) */
export const SIGH_GAP = 30000
export const SIGH_SPREAD = 30000
const sighGap = (seed: number, n: number) => SIGH_GAP + SIGH_SPREAD * frac(Math.sin(seed * 27.4419 + n * 31.917) * 23421.6311)
/**
 * (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」 over a worn-out cashier sat at a quiet till under the gloom lines the
 * whole night: they stood over them as long as they were worn out, a sticker, not a feeling) Worn out: the lines over them as it comes over
 * them (TIRED_FIRST_MS), then a moment of them now and then (TIRED_SPELL_MS, every TIRED_GAP to TIRED_GAP + TIRED_SPREAD, each their own: a
 * heavy sigh); between, nothing over their head, but their shoulders down, slower, their tired face and its shade (StaffFigure, item 1087)
 */
export const TIRED_FIRST_MS = 4000
export const TIRED_SPELL_MS = 2800
export const TIRED_GAP = 20000
export const TIRED_SPREAD = 20000
const tiredGap = (seed: number, n: number) => TIRED_GAP + TIRED_SPREAD * frac(Math.sin(seed * 63.7264 + n * 10.873) * 51734.1235)
const frac = (x: number) => x - Math.floor(x)

/** the shop's load from its waiting customers (CREW_LOAD): the most impatient one's patience used (0..1, item 347's FUMING; from a tenth of it
 * to seven tenths, the most of it), and a little how many are waiting for their food (eight or more, all of the rest: some are always waiting
 * at a grill, so it counts for little) */
export function loadOf(patienceUsed: readonly number[]) {
  const waiting = patienceUsed.filter((v) => v > 0)
  if (!waiting.length) return 0
  const top = Math.max(...waiting)
  return Math.min(1, 0.75 * Math.min(1, Math.max(0, (top - 0.1) / 0.6)) + 0.25 * Math.min(1, waiting.length / 8))
}

export function crewMood(s: CrewMoodState, i: CrewMoodIn, seed: number): CrewMoodOut {
  const { now } = i
  // (pressed: the load up past PRESS_ON a moment; it passes once it's down under PRESS_OFF)
  if (i.load >= PRESS_ON) { if (s.loadSince < 0) s.loadSince = now } else s.loadSince = -1
  if (!s.pressed && s.loadSince >= 0 && now - s.loadSince >= PRESS_HOLD) s.pressed = true
  if (s.pressed && i.load < PRESS_OFF) s.pressed = false
  // (a burst of cold sweat a while of their own after the shop goes pressed (item 1118), and another now and then while it stays so)
  if (s.pressed && !s.wasPressed) s.nextBurstAt = now + firstBurstOf(seed)
  if (s.pressed && now >= s.nextBurstAt) {
    if ((i.crowd ?? 0) >= BURST_CROWD) s.nextBurstAt = now + BURST_WAIT
    else { s.burstUntil = now + SWEAT_MS; s.nextBurstAt = now + SWEAT_MS + sweatGap(seed, now / 1000) }
  }
  s.wasPressed = s.pressed
  // (item 1654: worn out, the gloom lines a moment as it comes over them, and now and then after)
  if (i.tired && !s.wasTired) { s.tiredUntil = now + TIRED_FIRST_MS; s.tiredNext = now + TIRED_FIRST_MS + tiredGap(seed, now / 1000) }
  else if (i.tired && now >= s.tiredNext) { s.tiredUntil = now + TIRED_SPELL_MS; s.tiredNext = now + TIRED_SPELL_MS + tiredGap(seed, now / 1000) }
  s.wasTired = i.tired
  const urged = i.urgedAt !== undefined && now - i.urgedAt < URGE_MS
  const sinceRush = now - i.rushAt
  const sweating = (s.pressed && now < s.burstUntil) || (i.urgedAt !== undefined && now - i.urgedAt < SWEAT_MS)
    || (sinceRush >= ALARM_MS && sinceRush < ALARM_MS + SWEAT_AFTER_ALARM_MS)
  const feel = i.feel && i.feel.until > now ? i.feel : undefined
  const left = feel ? Math.min(1, (feel.until - now) / 1200) : 0
  // (now and then, not pressed and not worn out: a hum (getting on well) or a sigh (cold with the owner))
  const warm = i.bond >= WARM_BOND && i.atmos >= 50
  const cold = i.bond < COLD_BOND
  if (s.spell !== 'none' && now >= s.spellUntil) s.spell = 'none'
  if (now >= s.nextAt) {
    s.nextAt = now + spellGap(seed, now / 1000) / (warm ? i.hums ?? 1 : 1)
    // (item 1654: a sigh not before its own while after the last)
    if (!s.pressed && !i.tired && !urged && (warm || (cold && now >= s.sighNext))) {
      s.spell = warm ? 'note' : 'gloom'
      s.spellUntil = now + SPELL_MS
      if (!warm) s.sighNext = now + sighGap(seed, now / 1000)
    }
  }
  if (s.pressed || i.tired || urged) s.spell = 'none'

  const out: CrewMoodOut = { emote: 'none', level: 0, slump: i.tired ? 1 : 0, bounce: 0, hurry: s.pressed || urged ? 1 : 0 }
  // (item 1551: a nap over everything else; the start and the blush after it over everything but a complaint just heard)
  if (i.doze === 'doze') return { emote: 'doze', level: 1, slump: 1, bounce: 0, hurry: 0 }
  if (i.doze === 'startle') return { ...out, emote: 'alarm', level: 1, slump: 0 }
  if (i.doze === 'sheepish' && !(sinceRush >= 0 && sinceRush < ALARM_MS)) return { ...out, emote: 'shy', level: 0.8, slump: 0, hurry: 1 }
  if ((sinceRush >= 0 && sinceRush < ALARM_MS) || feel?.face === 'surprised') return { ...out, emote: 'alarm', level: 1 }
  if (feel?.face === 'mad') return { ...out, emote: 'anger', level: Math.max(0.6, left) }
  // (cold with the owner and pressed hard: cross with it, the anger mark, a little)
  if (cold && s.pressed && i.load >= 0.8) return { ...out, emote: 'anger', level: 0.6 }
  if (i.short && !feel && !i.tired && s.pressed && now < s.burstUntil) return { ...out, emote: 'anger', level: 0.6 }
  if (feel?.face === 'shy') return { ...out, emote: 'shy', level: Math.max(0.6, left), bounce: 0.5 }
  if (feel?.face === 'happy' || feel?.face === 'proud') return { ...out, emote: 'sparkle', level: Math.max(0.6, left), bounce: 1 }
  if (i.tired) return now < s.tiredUntil ? { ...out, emote: 'gloom', level: 1 } : out
  if (sweating) return { ...out, emote: 'sweat', level: s.pressed ? Math.min(1, 0.5 + i.load * 0.5) : 0.6 }
  if (s.spell === 'note') return { ...out, emote: 'note', level: 1, bounce: 0.6 }
  if (s.spell === 'gloom') return { ...out, emote: 'gloom', level: 0.5, slump: 0.4 }
  return out
}
