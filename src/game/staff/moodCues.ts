/**
 * What has someone act their feelings out (item 1827), and how big: a thing that's happened to them, not how they've felt all evening (at
 * their work they're quiet: the owner's 「整間店一直在演」 is what it mustn't be). The staff's, the owner's and the customers'. Pure: the figures
 * ask each frame and hand it on to game/staff/moodAct, which begins it once.
 *
 * Item 1901 (the owner's 「情緒掌握應該拿捏好，除非很嚴重才有大怒或是大哭」): cross and sad come by degrees. HELD, held in (data/moodActs: a frown and a huff;
 * the eyes brimming, looked up to keep it there), is what most things are worth: the wait, a dish that's let them down, a word from the owner, a pay
 * cut, a refusal, the shop in the red. The whole of it, the shouting and the wailing, only the worst: patience all but gone or walked out over, a visit
 * under two stars, told off again and again the same day, pay cut as low as it goes, left by the owner, the debt past all bearing.
 */
import { HELD, STAGE, type ActMood } from '@/data/moodActs'
import { CROSS_FUME, RAGE_FUME } from '@/game/guests/guestFace'
import type { CrewEmote, CrewFeel } from './crewMood'
import type { Weight } from './moodStage'
import { HANG_AT, HANG_S, SORE_S, type ScoldKind } from './scold'

/** what to act out (null: nothing, their face says it alone), and how big (1 the whole of it); `news` a thing of its own, acted out however lately they
 * were at the same (moodAct's stepAct); `weight` how much it matters that it's seen, with others of the shop at theirs (moodStage) */
export type Cue = { mood: ActMood | null; size: number; news: boolean; weight: Weight }
export const noCue = (): Cue => ({ mood: null, size: 1, news: false, weight: 'event' })
/** in passing: a word between two at their work, a goal on the television */
export const SMALL = 0.5
/** what a feeling put on them (game/world/shopState's moodFor) is acted out as, if whoever put it there doesn't say */
export const ACT_OF: Readonly<Record<CrewFeel, ActMood | null>> = { happy: 'joy', proud: 'joy', mad: 'anger', surprised: 'surprise', shy: null }
/** (s) a burst of cold sweat at their work is only sweat (game/staff/crewMood's SWEAT_MS); the first of them, and one after this long, the whole
 * flurry */
export const FLURRY_GAP = 45
/** (s) a flurry's own length, about: still the same one this long after it began */
const FLURRY_ON = 4
const once = (since: number) => since < FLURRY_ON || since > FLURRY_GAP
/** (s) told off: their head's hung first (game/staff/scold's hangOf), and as it comes up again they burst out crying */
export const TOLD_CRY: readonly [number, number] = [HANG_AT + HANG_S - 0.45, HANG_AT + HANG_S + 1.1]
/** (s) the sore look they've had on since is the crying's: nothing else made of it till it's off them (a rage came over them half way through) */
const TOLD_OVER = HANG_AT + SORE_S + 0.1

/**
 * One of the staff's: `emote` what shows of how they feel (game/staff/crewMood), `feel` the feeling put on them just now and what's to be made
 * of it; `jolted` a clap of thunder overhead this moment; `told` how long since the owner told them off (s; under 0 not) and how hard; `flurry`,
 * `raged` how long since they were last all in a flurry, in a rage (s)
 */
export function crewCue(i: { emote: CrewEmote; feel?: { face: CrewFeel; act?: ActMood | null; size?: number } | null; jolted: boolean; told: number; kind?: ScoldKind; flurry: number; raged: number }, out: Cue): Cue {
  out.size = 1
  out.mood = null
  out.weight = 'event'
  // (over everything: a fright)
  if (i.jolted) { out.mood = 'surprise'; return out }
  // (asleep on their feet, or caught at it a moment after: their nap's own)
  if (i.emote === 'doze') return out
  if (i.told >= 0 && i.told < TOLD_OVER) {
    out.weight = 'sure'
    // (a word in kindness to one worn out isn't wept over)
    if (i.told < HANG_AT) { out.mood = 'surprise'; out.size = SMALL } else if (i.told >= TOLD_CRY[0] && i.told < TOLD_CRY[1] && i.kind !== 'chide') { out.mood = 'sorrow'; out.size = i.kind === 'nag' ? 1 : HELD }
    return out
  }
  const f = i.feel
  const say = f ? (f.act !== undefined ? f.act : ACT_OF[f.face]) : null, size = f?.size ?? (f?.face === 'mad' ? HELD : 1)
  // (cross with no one, cold with the owner and run off their feet: once, and the mark over their head has the rest of it, as with a flurry)
  if (i.emote === 'alarm') { out.mood = 'surprise'; if (f?.face === 'surprised') out.size = size } else if (i.emote === 'anger') { out.mood = f?.face === 'mad' ? say : once(i.raged) ? 'anger' : null; out.size = f ? size : HELD } else if (f && (i.emote === 'sparkle' || i.emote === 'shy')) { out.mood = say; out.size = size } else if (i.emote === 'sweat' && once(i.flurry)) out.mood = 'panic'
  if (out.size <= 0) out.mood = null
  if (out.size <= SMALL) out.weight = 'small'
  return out
}

/** (a face asked for, the character viewer's buttons) what's acted out with it */
export const ACT_OF_FACE: Readonly<Partial<Record<string, ActMood>>> = { laugh: 'joy', happy: 'joy', proud: 'joy', mad: 'anger', rage: 'anger', sad: 'sorrow', cry: 'sorrow', surprised: 'surprise', panic: 'panic' }
/** and how much of it: the cross and the sad one held in, the raging and the crying one the whole */
export const sizeOfFace = (face: string | null | undefined) => (face === 'mad' || face === 'sad' ? HELD : 1)

/**
 * The owner's: `face` the one he has on for what's going on round him (staff/Boss's own, before his words' and his blinks'), `asked` one put on
 * him for a while (his worries, a glass broken, one of them told off: BOSS_FACE); `glad` the till's money taken out, or the day's target made; `rushed` a customer near
 * him has just complained; `liked` a customer's just shown how well they've eaten; `fret` he's muttering of the money, in the red, `deep` as deep as
 * worries him wholly (game/staff/bossWorry); `flurry`,
 * `wept`, `cheered` how long since he was last in a flurry, in tears, all pleased (s)
 */
export function bossCue(i: { asked: string | null; fret: boolean; deep?: boolean; glad: boolean; rushed: boolean; jolted: boolean; liked: boolean; flurry: number; wept: number; cheered: number }, out: Cue): Cue {
  out.size = 1
  out.mood = null
  // (he's whom the player watches: jumping at the thunder, telling one off, glad of the money, always)
  out.weight = 'sure'
  if (i.jolted) { out.mood = 'surprise'; return out }
  const felt = i.asked ? ACT_OF_FACE[i.asked] : undefined
  if (felt) { out.mood = felt; out.size = sizeOfFace(i.asked); return out }
  const rush = i.rushed && (i.flurry < FLURRY_ON || i.flurry > FLURRY_GAP / 2)
  if (rush || !i.glad) out.weight = 'event'
  if (rush) out.mood = 'panic'
  else if (i.glad) out.mood = 'joy'
  else if (i.liked && (i.cheered < CHEER_ON || i.cheered > CHEER_GAP)) { out.mood = 'joy'; out.size = 0.9 }
  else if (i.fret && (i.wept < WEEP_ON || i.wept > WEEP_GAP)) { out.mood = 'sorrow'; out.size = i.deep ? 1 : HELD }
  return out
}
/** (item 1854, the owner's 「自然就好」) what of that he shows, `free` stood with nothing in hand or not: pleased at his work it's a look round and a smile,
 * never the whole cheer; the one he's begun on (`on`) he goes through with, his hands free by then or not */
export const quietly = (mood: ActMood | null, free: boolean, on: ActMood | null): ActMood | null => (mood === 'joy' && (on === 'smile' || (on !== 'joy' && !free)) ? 'smile' : mood)
/** (s) he's in tears over the money no more often than this (he mutters of it all evening, deep in the red), and one bout of it about so long */
export const WEEP_GAP = 75
const WEEP_ON = 4
/** when a customer last showed how well they'd eaten (performance.now()): the owner's pleased with it a moment after (s: from, till); he'd his back
 * to the shop at his fire all evening and nothing on his face. No more often than CHEER_GAP (s), one of it about CHEER_ON */
export const LIKED = { at: -Infinity }
export const LIKED_NEWS = [0.5, 1.7] as const
export const CHEER_GAP = 40
const CHEER_ON = 4
/** (s) no cheer at the next plate so soon after they've wept over the last one */
export const WEPT_FED = 10

/** a customer cross with the wait: from this much of their patience gone (game's FUMING, 0..1) they let it out, a while of it every so often
 * (s, each their own: FUME_ON long, the first within FUME_FIRST, begun again FUME_EVERY and up to FUME_MORE more after, up to FUME_LESS sooner the
 * nearer the end of their patience), held in till that's all but gone (item 1901). With the frown on their face and over their head */
export const FUME_FROM = CROSS_FUME
export const FUME_ON = 3
export const FUME_FIRST = 5
export const FUME_EVERY = 12
export const FUME_MORE = 7
export const FUME_LESS = 4
const frac = (x: number) => x - Math.floor(x)
/** one's, kept from frame to frame: how long they've been at it (s, as the shop runs: none of it stood still), as last looked at `at` (s), and how far
 * into that the next of it comes */
export type Fumes = { on: number; at: number; next: number }
export const newFumes = (): Fumes => ({ on: 0, at: 0, next: -1 })
/** the most one look at it counts for (s): they've been away from their seat, or the page has */
const FUME_STEP = 0.25
/** whether they're letting it out at `now` (s), one of `seed`, `fume` (0..1) of the way through their patience; `running` false while the shop stands
 * still (the developer's mode, the day's sheet): no more of it then */
export function fuming(f: Fumes, seed: number, now: number, fume: number, running = true): boolean {
  if (fume < FUME_FROM) { f.next = -1; return false }
  if (f.next < 0) { f.on = 0; f.next = FUME_FIRST * frac(Math.sin(seed * 3.11) * 4711.3) } else if (running) f.on += Math.min(FUME_STEP, Math.max(0, now - f.at))
  f.at = now
  if (f.on >= f.next + FUME_ON) f.next += FUME_EVERY + FUME_MORE * frac(Math.sin(seed * 5.37 + 2.2) * 9143.77) - FUME_LESS * Math.min(1, (fume - FUME_FROM) / (1 - FUME_FROM))
  return f.on >= f.next
}

/**
 * A customer's: `fed` their food's just been put before them; `mood` how they've taken it all, as it first shows on them (people.ts's Mood: cross and glum held
 * in, mad and sad the whole);
 * `leaving` up and walking out over the wait; `fuming` letting out how cross the wait has them (above), `fume` how cross that is (0..1);
 * `jolted` a clap of thunder overhead; `crash` something's smashed near them; `vermin` they've seen something run across the floor; `wept` how long
 * since they were last in tears, `cheered` since they last cheered (s)
 */
export function guestCue(i: { fed: boolean; mood: 'joy' | 'cross' | 'mad' | 'glum' | 'sad' | null; leaving: boolean; fuming: boolean; fume: number; jolted: boolean; crash: boolean; vermin: boolean; wept: number; cheered: number }, out: Cue): Cue {
  out.size = 1
  out.mood = null
  out.news = false
  out.weight = 'event'
  if (i.jolted || i.crash) out.mood = 'surprise'
  else if (i.vermin) out.mood = 'panic'
  else if (i.leaving || i.mood === 'mad') { out.mood = 'anger'; out.news = true; out.weight = 'lost' }
  else if (i.fed && i.wept > WEPT_FED && (i.cheered < CHEER_ON || i.cheered > STAGE.plate)) { out.mood = 'joy'; out.size = FED_SIZE; out.weight = 'small' }
  else if (i.fuming || i.mood === 'cross') { out.mood = 'anger'; out.size = i.fume >= RAGE_FUME ? 1 : HELD; out.weight = 'small' }
  else if (i.mood === 'joy') { out.mood = 'joy'; out.weight = 'small' }
  else if (i.mood === 'sad') out.mood = 'sorrow'
  else if (i.mood === 'glum') { out.mood = 'sorrow'; out.size = HELD }
  return out
}
/** a cheer at a plate that's put down before one: a small one (the whole of it's for how they liked it) */
export const FED_SIZE = 0.7
