import { keep } from '@/game/system/hotKeep'
import { LOADED_ROLES, loadFor } from './crewMood'
import type { Role, Worker } from '@/data/staff'
/**
 * EQ, as it's named on the cards (the owner's, 12-24: 「把抗壓性那一段改成 EQ」): how well each of the staff stands up to pressure (item 1914, the owner's 「想要再增加一項數值，那這個數值叫做抗壓性。它會影響到員工的情緒管理程度。」, and
 * 「這點會影響到員工的情緒控管問題，精神抗壓性好的還會提供情緒價值，使客人對店內的評價更高。」): their sixth value beside 手藝, 速度, 體力, their spirit and
 * their bond. 0..100, by who they are (nothing more kept of them: the same each time they're looked at), the young sooner rattled, the old hands
 * steadier; it isn't in what they ask an hour, so it's for the player to look out for.
 *
 * What weighs on them: the customers kept waiting (the shop's load, on those they wait on), being worn out, being hurried, a complaint heard, a
 * telling-off. It builds the faster, the higher and is the slower to pass, the lower their nerve (strainStep). Past RATTLE_AT they're rattled, till
 * it's down under SETTLE_AT: cross with it (the anger mark, a grumble), slower at their work (RATTLED_PACE), and short with the customers they bring
 * things to. One with the nerve for it stays as they are, and has a kind word as they put it down, the busier the more it's worth: the customer's the
 * more satisfied with the shop (`care`, in their visit: game/guests/reputation), a wait forgiven; and a colleague near them comes round the sooner.
 */

const RANGE: Record<Worker['look']['age'], readonly [number, number]> = { young: [34, 84], middle: [48, 92], old: [62, 97] }
/** 0..1, by some words */
const unit = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
export const nerveOf = (w: Pick<Worker, 'zh' | 'years' | 'skill' | 'speed' | 'stamina' | 'look'>) => {
  const [a, b] = RANGE[w.look.age]
  return Math.round(a + (b - a) * unit(`${w.zh}|${w.years}|${w.skill}|${w.speed}|${w.stamina}`))
}
/** the shop's own hands' (nobody taken on for the job), and anyone's not known yet */
export const NERVE_PLAIN = 60

/** what's on one of them just now (0..1), whether they're rattled, and how long they have been (s, the game's) */
export type Strain = { p: number; rattled: boolean; for: number }
export const newStrain = (): Strain => ({ p: 0, rattled: false, for: 0 })
/** what weighs on them: the shop's load (0..1, crewMood's loadFor); and whether there's a steady colleague by them */
/** (`faced`: a customer wanting their money back, just now, to their face: the counter's) */
export type Weighs = { load: number; tired: boolean; urged: boolean; heard: boolean; told: boolean; mate: boolean; faced?: boolean }

export const RATTLE_AT = 0.7
export const SETTLE_AT = 0.42
/** how soon it builds and passes (s, the game's), one of a middling nerve; rattled still, they let it out again every so long */
const RISE_S = 14
const FALL_S = 26
export const AGAIN_S = 40
/** from this up they've the nerve to be a help to the rest, as long as it isn't too much for them too */
export const STEADY = 72
export const STEADY_P = 0.55
export const NEAR = 2.6
/** rattled, everything takes them longer */
export const RATTLED_PACE = 0.85

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** where it's heading with that on them */
export const strainTo = (w: Weighs, nerve: number) =>
  clamp((0.85 * w.load + (w.tired ? 0.22 : 0) + (w.urged ? 0.25 : 0) + (w.heard ? 0.35 : 0) + (w.told ? 0.3 : 0) + (w.faced ? 0.9 : 0)) * (1.35 - 0.0095 * nerve) - (w.mate ? 0.12 : 0), 0, 1)
/** `dt` (s, the game's) on: whether they've just been rattled, are at it still (every AGAIN_S), or have come round */
export function strainStep(s: Strain, w: Weighs, nerve: number, dt: number): 'rattled' | 'again' | 'settled' | null {
  const n = nerve / 100, to = strainTo(w, nerve)
  const over = to > s.p ? RISE_S * (0.5 + n) : FALL_S * (1.6 - n) * (w.mate ? 0.6 : 1)
  s.p += (to - s.p) * (1 - Math.exp(-dt / over))
  if (!s.rattled) {
    if (s.p < RATTLE_AT) return null
    s.rattled = true; s.for = 0
    return 'rattled'
  }
  if (s.p < SETTLE_AT) { s.rattled = false; return 'settled' }
  const was = Math.floor(s.for / AGAIN_S)
  s.for += dt
  return Math.floor(s.for / AGAIN_S) > was ? 'again' : null
}
/** how much of the rush is on one of them (0..1): all of it on those the waiting customers wait on, at their work (crewMood's loadFor); a part of it on the rest, who hear it */
export const RUSH_HEARD = 0.4
export const rushOn = (role: Role, idle: boolean, load: number) => (LOADED_ROLES.has(role) ? loadFor(role, idle, load) : RUSH_HEARD * load)
export const steadyNow = (nerve: number, s?: Strain) => nerve >= STEADY && !s?.rattled && (s?.p ?? 0) < STEADY_P
/** what being served by them is worth to a customer (-1..1): short with them, rattled; else by their nerve, the most in the thick of it */
export const careOf = (nerve: number, s?: Strain, load = 0) =>
  s?.rattled ? -0.8 : clamp((nerve - 55) / 40, -0.25, 1) * (nerve > 55 ? 0.6 + 0.4 * clamp(load / 0.6, 0, 1) : 1)

/** each of those in: their nerve, and what's on them */
export const STRAIN = keep(import.meta.hot, 'STRAIN_1914', { nerve: new Map<string, number>(), of: new Map<string, Strain>() })
export const nerveBy = (id: string) => STRAIN.nerve.get(id) ?? NERVE_PLAIN
export const strainOf = (id: string) => { let s = STRAIN.of.get(id); if (!s) STRAIN.of.set(id, s = newStrain()); return s }
export const strainPace = (id: string) => (STRAIN.of.get(id)?.rattled ? RATTLED_PACE : 1)
/** said by the figures as it comes over them, for the app to give them a word and a face (app/domains/nerveTell); `by`, the steady one near them */
export const NERVE_TELL = keep(import.meta.hot, 'NERVE_TELL_1914', { tell: (_: { id: string; kind: 'rattled' | 'again' | 'settled'; by: string | null }) => {} })

/** what each customer in has had of it: the sum, and how many times they've been served */
const CARED = keep(import.meta.hot, 'CARED_1914', new Map<number, [number, number]>())
export const servedBy = (guest: number, id: string | undefined, load: number) => {
  if (!id) return
  const c = CARED.get(guest) ?? [0, 0]
  c[0] += careOf(nerveBy(id), STRAIN.of.get(id), load); c[1]++
  CARED.set(guest, c)
}
/** and their visit's, as they go (none, nobody having brought them a thing) */
export const careGot = (guest: number) => {
  const c = CARED.get(guest)
  CARED.delete(guest)
  return c ? Math.round((c[0] / c[1]) * 100) / 100 : undefined
}
/** (the counter's) a customer wanting their money back, had to their face by whoever's at the till (`who`), when (ms), and on them so long (s, the game's): one short of
 * nerve is rattled by it, the next to pay kept the longer; one with the nerve for it smooths it over, that customer's visit the better for it. (All night a cashier
 * and a manager had nothing on them: the rush was on the cooks and the servers only) */
const FACED = keep(import.meta.hot, 'FACED_1914', { at: -1e9, who: '' })
export const FACED_S = 25
export const facedBy = (guest: number | undefined, who: string, load: number, now: number) => {
  if (!who) return
  FACED.at = now; FACED.who = who
  if (guest !== undefined) servedBy(guest, who, load)
}
export const facing = (id: string, now: number, speed = 1) => FACED.who === id && now - FACED.at < (FACED_S * 1000) / Math.max(1, speed)
/** the shop shut: nothing on anyone */
export const restNerves = () => { STRAIN.of.clear(); CARED.clear(); FACED.who = '' }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __nerve: { STRAIN, CARED } })
