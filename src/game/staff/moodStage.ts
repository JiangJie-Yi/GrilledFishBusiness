/**
 * Who of the whole shop may act a feeling out just now (item 1827, 「同一時間全店最多兩三個人在演，不要此起彼落」; and the owner's of item 1118,
 * 「同時會有很多員工都有表情冒出是什時候? 通常應該會有針對的人、事、物」): so many at it at once, the customers, the staff and the owner together, and the
 * small things a while apart (data/moodActs' STAGE has how many and how long). One kept back has it on their face and over their head as ever, and
 * nobody's work waits for it. Pure: scene/people/moodPose asks as each act's about to begin.
 */
import { STAGE, type ActMood } from '@/data/moodActs'
import { actS, endAct, type ActState } from './moodAct'

/** how much it matters that it's seen: `small` nice to see and no more (a plate put down before them, a grumble at the wait, a chat); `event`
 * something's happened (a fright, a dish that's let them down, a raise); `sure` what the player's just done, or a customer lost (told off, money out of
 * the till, walked out): always acted out */
export type Weight = 'small' | 'event' | 'sure'
const RANK: Readonly<Record<Weight, number>> = { small: 0, event: 1, sure: 2 }

type On = { who: string | number; s: ActState; weight: Weight }
/** who's at it, and when the last of them began (s), and at what */
export type Stage = { on: On[]; at: number; mood: ActMood | null }
export const newStage = (): Stage => ({ on: [], at: -Infinity, mood: null })

/** how many are at it besides `who`. Whoever's done is off it; one gone from the shop half way through theirs, once it would have been over */
export function atIt(st: Stage, who: string | number, now: number): number {
  let n = 0
  for (let i = st.on.length - 1; i >= 0; i--) {
    const o = st.on[i]
    if (!o.s.mood || now - o.s.at >= actS(o.s)) st.on.splice(i, 1)
    else if (o.who !== who) n++
  }
  return n
}

/** whether `who` may begin on `mood` at `now` (s) */
export function mayAct(st: Stage, who: string | number, mood: ActMood, weight: Weight, now: number): boolean {
  if (weight === 'sure') return true
  const n = atIt(st, who, now)
  if (weight === 'event') return n < STAGE.most
  const since = now - st.at
  return n < STAGE.small && (since >= STAGE.gap || (since < STAGE.together && st.mood === mood))
}

/** `who`'s begun on theirs (`s`, as it's just begun). One more than there's room for (a `sure` one): whoever's at something that matters less, the least
 * of it and the longest, lets go of theirs */
export function began(st: Stage, who: string | number, weight: Weight, s: ActState, now: number) {
  let mine: On | null = null, least: On | null = null
  const full = atIt(st, who, now) >= STAGE.most
  for (const o of st.on) {
    if (o.who === who) mine = o
    else if (!least || RANK[o.weight] < RANK[least.weight] || (o.weight === least.weight && o.s.at < least.s.at)) least = o
  }
  if (full && least && RANK[least.weight] < RANK[weight]) endAct(least.s, now)
  if (mine) { mine.s = s; mine.weight = weight } else st.on.push({ who, s, weight })
  st.at = now
  st.mood = s.mood
}
