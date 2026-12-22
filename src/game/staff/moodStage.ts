/**
 * Who of the whole shop may act a feeling out just now (item 1827, 「同一時間全店最多兩三個人在演，不要此起彼落」; and the owner's of item 1118,
 * 「同時會有很多員工都有表情冒出是什時候? 通常應該會有針對的人、事、物」): so many at it at once, the customers, the staff and the owner together, and the
 * small things a while apart (data/moodActs' STAGE has how many and how long). One kept back has it on their face and over their head as ever, and
 * nobody's work waits for it. Pure: scene/people/moodPose asks as each act's about to begin.
 */
import { STAGE, type ActMood } from '@/data/moodActs'
import { actS, endAct, type ActState } from './moodAct'

/** how much it matters that it's seen: `small` nice to see and no more (a plate put down before them, a grumble at the wait, a chat); `event`
 * something's happened (a fright, a dish that's let them down, a raise); `lost` a customer walking out over the wait: in the place of either of those,
 * put off only behind as many who matter as much; `sure` what the player's just done (one of them told off, money out of the till), and the owner at
 * the thunder: always, there and then */
export type Weight = 'small' | 'event' | 'lost' | 'sure'
const RANK: Readonly<Record<Weight, number>> = { small: 0, event: 1, lost: 2, sure: 3 }

/** (`s` more than one: they're drawn more than once, one of the figures to be seen at a time (the owner at his fire and out on a job of the floor's, a cook
 * helping out there): all of them at it, they're one) */
type On = { who: string | number; s: ActState[]; weight: Weight }
/** who's at it; when the last of them began (s), at what, and how long none of the small things is begun after it (s) */
export type Stage = { on: On[]; at: number; mood: ActMood | null; gap: number }
export const newStage = (): Stage => ({ on: [], at: -Infinity, mood: null, gap: 0 })
const frac = (x: number) => x - Math.floor(x)

/** how many are at it besides `who`. Whoever's done is off it; one gone from the shop half way through theirs, once it would have been over */
export function atIt(st: Stage, who: string | number, now: number): number {
  let n = 0
  for (let i = st.on.length - 1; i >= 0; i--) {
    const o = st.on[i]
    for (let j = o.s.length - 1; j >= 0; j--) if (!o.s[j].mood || now - o.s[j].at >= actS(o.s[j])) o.s.splice(j, 1)
    if (!o.s.length) st.on.splice(i, 1)
    else if (o.who !== who) n++
  }
  return n
}

/** letting go of theirs already (each of the figures they're drawn as) */
const left = (s: ActState) => s.left
const leaving = (o: On) => o.s.every(left)

/** whoever besides `who` is at something that matters less than `weight`, the least of it and the longest at it (null: nobody, or they've all been let go) */
function least(st: Stage, who: string | number, weight: Weight): On | null {
  let l: On | null = null
  for (const o of st.on) if (o.who !== who && !leaving(o) && RANK[o.weight] < RANK[weight] && (!l || RANK[o.weight] < RANK[l.weight] || (o.weight === l.weight && o.s[0].at < l.s[0].at))) l = o
  return l
}

/** whether the last of them to begin did only just now, and on `mood` too: the one thing come over several of them (two served at once, a treat for all the
 * staff) */
export const together = (st: Stage, mood: ActMood, now: number) => st.mood === mood && now - st.at < STAGE.together

/** whether `who` may begin on `mood` at `now` (s), come over them at `came`: two at the same small thing together only as it's come over them together, not
 * as they've each been waiting for their turn */
export function mayAct(st: Stage, who: string | number, mood: ActMood, weight: Weight, now: number, came = now): boolean {
  if (weight === 'sure') return true
  const n = atIt(st, who, now)
  if (weight === 'small') return n < STAGE.small && (now - st.at >= st.gap || (together(st, mood, now) && came > st.at - STAGE.together))
  return n < STAGE.most || (weight === 'lost' && !!least(st, who, weight))
}

/** `who`'s other figure, the one out of sight, is at it too (`s`, just as the one that's seen has it): let go of along with that one, should `who` give way
 * as it's come to be the one that's seen */
export function goesAlong(st: Stage, who: string | number, s: ActState) {
  for (const o of st.on) if (o.who === who && !o.s.includes(s)) o.s.push(s)
}

/** `who`'s begun on theirs (`s`, as it's just begun). More than there's room for: those at what matters less let go of theirs, the least of it first
 * (they've the end of it left, coming back from it: a second or so, up to 1.8 s for one who'd only just begun) */
export function began(st: Stage, who: string | number, weight: Weight, s: ActState, now: number) {
  let mine: On | null = null, n = 0
  atIt(st, who, now)
  for (const o of st.on) if (o.who === who) mine = o; else if (!leaving(o)) n++
  for (; n >= STAGE.most; n--) {
    const l = least(st, who, weight)
    if (!l) break
    for (const a of l.s) endAct(a, now)
  }
  if (!mine) st.on.push({ who, s: [s], weight })
  else { if (!mine.s.includes(s)) mine.s.push(s); mine.weight = weight }
  st.at = now
  st.mood = s.mood
  st.gap = STAGE.gap[0] + (STAGE.gap[1] - STAGE.gap[0]) * frac(Math.sin(now * 12.9898) * 43758.5453)
}
