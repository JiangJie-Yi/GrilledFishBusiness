/**
 * The staff's pace as the work piles up (item 1858, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」「營運很容易虧錢超難賺」): all through a busy evening
 * a plate stood ready at the plating place seven tenths of the time with no one on their way to it, both servers walking as they do on a quiet one. The more
 * there's waiting on them the brisker they all go, as anyone does; an easy evening as ever.
 */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), soft = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
/** as brisk as they go, of their own pace: under what a good push from the owner and the music come to together, never a run */
export const RUSH_PACE = 1.25
/** how busy the shop is (0..1): the customers still waiting for their first dish, the plates ready to carry out and the places left to clear; up to two in
 * all an easy evening, seven and more a rush */
export const shopBusy = (waiting: number, ready: number, dirty: number) => soft((waiting + ready + dirty - 2) / 5)
export const rushPace = (busy: number) => 1 + (RUSH_PACE - 1) * clamp(busy)
/** and stood at a job with their hands (a plate taken up, a bowl filled, a place cleared, what's left scraped off), quicker than that: practised hands in a rush, their
 * feet no faster. Past nine both servers and the third cook were never idle: a third of a server's night was their hands at such jobs */
export const RUSH_HANDS = 1.55
/** those jobs, by what one's about (the shop's names for them: GuestBar3D's servers and the third cook). Not a dish on the stove, a wait, or what goes with somebody else's own time */
const BY_HAND: ReadonlySet<string> = new Set(['pickup', 'set', 'setPut', 'clearTake', 'toss', 'tossIn', 'drop', 'bowlRice', 'bowlSoup', 'bowlUp', 'bowlSet', 'bowlWith', 'againUp',
  'unloadTake', 'unloadPut', 'basketTake', 'wash', 'handwash', 'skTake', 'skWash', 'skPut', 'sakePour', 'sakeUp', 'sakeSet', 'boxTake', 'standPut', 'clothIn', 'clothWash', 'clothHook',
  'take', 'put', 'takeLow', 'putLow', 'scoopRaw', 'load', 'takeSk', 'washSk', 'putSk', 'stir', 'shape', 'caseUp', 'caseShut', 'riceBowl', 'soupBowl', 'bowlPut', 'grate', 'dishPut', 'prepCut', 'pulpPack', 'pourSake'])
/** how much quicker than the shop's pace (rushPace) one goes at what they're about */
export const handsPace = (busy: number, at: string) => (BY_HAND.has(at) ? (1 + (RUSH_HANDS - 1) * clamp(busy)) / rushPace(busy) : 1)
/** (item 2023) one with something on their hands that won't wait (a dish on the house for one cross with waiting): so much brisker than their pace just now, come to and gone from by degrees over
 * HASTE_S (s); however much there is on, no more than HASTE_MOST of their own pace: they hurry, they don't run */
export const HASTE_PACE = 1.25, HASTE_MOST = 1.75, HASTE_S = 0.6
/** how far into it they are (0..1), `dt` on from `was` */
export const hasteOf = (was: number, on: boolean, dt: number) => clamp(was + (on ? dt : -dt) / HASTE_S)
/** their pace for being so far into it; one that's as quick as that already, or at a standstill, as they were */
export const hastePace = (pace: number, haste: number) => Math.max(pace, Math.min(pace * (1 + (HASTE_PACE - 1) * haste), HASTE_MOST))
/** (s) into it and out of it by degrees, no one quicker from one step to the next */
export const BUSY_EASE_S = 1.5
export const easeBusy = (now: number, to: number, dt: number) => now + (to - now) * (1 - Math.exp(-dt / BUSY_EASE_S))
