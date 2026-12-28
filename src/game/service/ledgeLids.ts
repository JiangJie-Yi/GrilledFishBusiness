// The seasonings' lids by the fire (item 1972, the owner's 「都沒人在，食材就這樣裸露」): nine vessels of them stand in a row on the hearth's ledge, open all night with nobody there. Each has a
// cap of bent wood now (blender/ledgelids.py made them, and says where each goes): on its vessel while the shop's shut, hung by its rim under the ledge's front edge, right below its vessel,
// while it's in use. They're the owner's to put on, once his fire's out for the night, and to take down before the doors open: both his hands at it, from the middle of the row out. Off as well
// while the player tries something at the fire of a day: one of the seasonings pointed at there or in hand, the fire lit, something on it; not for a look at it only. Pure: kitchen/lidsStore has how they are just now, kitchen/LedgeLids draws them, staff/Boss his hands.
import { OPEN_AT } from '@/game/world/hours'
import { OWNER_SETS, SETTLE_S } from '@/game/service/counterCare'
import { glide } from '@/game/staff/counterRound'

/** a cap in the ledge's own frame (x along it from the fan's end, y up from its top, z out to the cook): whose it is, its middle along the ledge, how high it lies on its vessel, how high its
 * middle hangs and how far out it is then, its radius; and how what stands in its vessel leans as it goes up through the cap's notch (along, and out to the cook, for each unit up) */
export type LidSpot = { of: string; x: number; on: number; hung: number; out: number; r: number; lean: readonly [number, number] }
export const LID_SPOTS: readonly LidSpot[] = [
  { of: 'salt', x: -0.685, on: 0.112, hung: -0.1015, out: 0.1465, r: 0.0755, lean: [0, 0] },
  { of: 'soy', x: -0.4955, on: 0.126, hung: -0.102, out: 0.1465, r: 0.076, lean: [0.12, 0.51] },
  { of: 'milk', x: -0.339, on: 0.131, hung: -0.092, out: 0.1525, r: 0.066, lean: [-0.17, 0.63] },
  { of: 'peanut', x: -0.142, on: 0.092, hung: -0.112, out: 0.1465, r: 0.086, lean: [0.42, 1.19] },
  { of: 'miso', x: 0.05, on: 0.092, hung: -0.09, out: 0.1425, r: 0.064, lean: [-0.27, 0.65] },
  { of: 'wasabi', x: 0.213, on: 0.066, hung: -0.102, out: 0.1425, r: 0.076, lean: [0.46, 1.42] },
  { of: 'shichimi', x: 0.375, on: 0.073, hung: -0.083, out: 0.1405, r: 0.057, lean: [-0.3, 0.96] },
  { of: 'yuzu', x: 0.521, on: 0.095, hung: -0.084, out: 0.1405, r: 0.058, lean: [0.28, 0.71] },
  { of: 'lemon', x: 0.685, on: 0.0925, hung: -0.107, out: 0.1765, r: 0.081, lean: [0, 0] },
]

/** what's going on just now: the shop open, everyone off home; the fire lit; the player using them, or something on it; the hour (minutes) */
export type LidsSeen = { open: boolean; leaving: boolean; lit: boolean; used: boolean; minute: number }
/** whether they're to be on: shut (or everyone leaving) and the fire out, nobody using them, and not yet time to get ready for the evening */
export function lidsWanted(s: LidsSeen): boolean {
  if (s.lit || s.used || (s.open && !s.leaving)) return false
  return s.open || s.minute < OPEN_AT - OWNER_SETS.before || s.minute >= OPEN_AT + OWNER_SETS.after
}
/** so long after the player's last use of them before they go on again (s): gone from the fire; still standing at it */
export const LIDS_LEFT = { gone: 4, there: 30 } as const
/** whether the player's using them, or only just was: not with the hours skipped over since, that's long past by then */
export const lidsUsed = (s: { at: boolean; there: boolean; leftS: number; skippedS: number }) => s.at || (s.leftS < (s.there ? LIDS_LEFT.there : LIDS_LEFT.gone) && s.leftS < s.skippedS)
/** whether they're simply as they'd be by now, nobody seen at it: the page only just opened, or the hours skipped over; never with the player using them, nor out of the owner's hands */
export const lidsSettle = (s: { seen: boolean; at: boolean; his: boolean; skippedS: number }) => !s.seen || (s.skippedS < SETTLE_S && !s.at && !s.his)
/** so long with the owner not coming to them before they see to themselves (s): the player using them; the shop open; shut */
export const LIDS_WAIT = { at: 0.3, open: 6, shut: 45 } as const
/** whether they see to themselves, `p` s into it: nobody come to them in all that time; or he's been taken off them half way, none to be left hanging in the air */
export const lidsAlone = (s: { p: number; letGoS: number; waitedS: number; at: boolean; open: boolean }) =>
  s.p > 0 && s.p < LIDS_S ? s.letGoS > 1 : s.waitedS > (s.at ? LIDS_WAIT.at : s.open ? LIDS_WAIT.open : LIDS_WAIT.shut)

/** his right hand's, then his left's (he faces the fire: his right the lemon's end), from the middle of the row out */
const HANDS = [[4, 5, 6, 7, 8], [3, 2, 1, 0]] as const
/** his hands to the first of them, from one to the next by the same hand, how long one's on its way, his hands back (s) */
const LEAD = 0.36, EACH = 0.7, GOES = 0.52, BACK = 0.34
/** when each is taken hold of, putting them on (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」: his right hand's all of them first, then his left's, him leant over to that side for them; the two
 * of them out to the row's two ends at once, his sleeves were drawn out to it) */
export const LID_FROM: readonly number[] = LID_SPOTS.map((_, i) => { const h = i > 3 ? 0 : 1; return LEAD + h * HANDS[0].length * EACH + HANDS[h].indexOf(i as never) * EACH })
/** the whole of putting them on, or taking them down (the same back to front) */
export const LIDS_S = Math.max(...LID_FROM) + GOES + BACK

/** how far over its vessel a cap comes in (the lemon's deep one over what it's to cover), how much nearer the cook it is then than its handle has it; the salt's, how far along, clear of the
 * fan's holder beside it */
const OVER = 0.036, OVER_LEMON = 0.085, SHY = 0.014, ASIDE = 0.042
/** a cap's way from its tongue to its vessel ([s, along, its height, how far out, how far tipped up to the cook]): off its tongue, out and up in front, turned over flat, in from the front with its
 * notch (at its far edge) round the handle that stands there, and down the way that leans */
const WAYS = LID_SPOTS.map((l) => {
  const salt = l.of === 'salt', over = l.of === 'lemon' ? OVER_LEMON : OVER, x = salt ? ASIDE : l.lean[0] * over, z = l.lean[1] * over + (l.lean[1] ? SHY : 0)
  return [
    [0, 0, l.hung, l.out, Math.PI / 2], [0.08, 0, l.hung + 0.018, l.out + 0.03, Math.PI / 2], [0.23, x, l.on + over - 0.014, Math.max(0.2, l.r + 0.13), 0.62],
    [0.37, x, l.on + over, z, 0.02], [0.47, salt ? 0 : x * 0.24, l.on + 0.24 * over + 0.004, l.lean[1] * over * 0.24, 0], [GOES, 0, l.on, 0, 0],
  ]
})
/** where a cap is (its middle: [along, up, out, how far it's tipped up to the cook, 0 flat .. a quarter turn]), `p` s into putting them on */
export function lidAt(i: number, p: number, out: number[]): number[] {
  glide(WAYS[i], p - LID_FROM[i], ROW)
  out[0] = LID_SPOTS[i].x + ROW[1]; out[1] = ROW[2]; out[2] = ROW[3]; out[3] = ROW[4]
  return out
}
const ROW = [0, 0, 0, 0, 0], LID = [0, 0, 0, 0]
const ease = (k: number) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c) }
/** his mitten's middle by a cap, in the cap's own measure (up, and toward its near edge past its rim): in front of its face as it hangs; laid flat, before its near edge and a little under it,
 * out of the way of the handle leaning out over it */
const HOLD = { hung: [0.085, -0.045], flat: [-0.03, 0.072] } as const
/** his fingers, tipped up: before a hung one's face, his palm to it; laid flat, forward, his palm down (radians) */
const TIP = { hung: 1.25, flat: 0.15 } as const
const palmOn = (i: number, p: number, out: number[]) => {
  lidAt(i, p, LID)
  const c = Math.cos(LID[3]), s = Math.sin(LID[3]), k = ease(LID[3] / (Math.PI / 2)), y = HOLD.flat[0] + (HOLD.hung[0] - HOLD.flat[0]) * k, z = LID_SPOTS[i].r + HOLD.flat[1] + (HOLD.hung[1] - HOLD.flat[1]) * k
  out[0] = LID[0]; out[1] = LID[1] + y * c - z * s; out[2] = LID[2] + y * s + z * c; out[3] = TIP.flat + (TIP.hung - TIP.flat) * k
  return out
}
const A = [0, 0, 0, 0], B = [0, 0, 0, 0]
/** where one of his hands is, `p` s into it (his palm's middle, the ledge's frame; his fingers tipped up from straight forward), and how much it's at it (0 by his side .. 1) */
export function lidsHand(p: number, right: boolean, out: number[]): number {
  const mine = HANDS[right ? 0 : 1]
  let j = 0
  while (j < mine.length - 1 && p >= LID_FROM[mine[j + 1]]) j++
  const i = mine[j], done = LID_FROM[i] + GOES
  palmOn(i, p, A)
  if (j < mine.length - 1 && p > done) {
    // (off that one, down and over to the next)
    const next = mine[j + 1], k = ease((p - done) / (LID_FROM[next] - done))
    palmOn(next, p, B)
    for (let n = 0; n < 4; n++) A[n] += (B[n] - A[n]) * k
    A[2] += 0.05 * Math.sin(Math.PI * k)
  }
  for (let n = 0; n < 4; n++) out[n] = A[n]
  const first = LID_FROM[mine[0]], last = LID_FROM[mine[mine.length - 1]] + GOES
  return Math.min(ease((p - first + LEAD) / LEAD), 1 - ease((p - last) / BACK))
}
/** a cap let go of on its tongue sways a moment (radians, about the tongue; `s` since) */
export const SWAY_S = 0.9
export const lidSway = (s: number) => (s <= 0 || s >= SWAY_S ? 0 : 0.11 * Math.exp(-4.2 * s) * Math.sin(15 * s))
/** how many have come to rest by `p` s into putting them on (each heard as it does) */
export const lidsDown = (p: number) => LID_FROM.reduce((n, f) => n + (p >= f + GOES - 0.02 ? 1 : 0), 0)
/** and how many are off their tongues */
export const lidsUp = (p: number) => LID_FROM.reduce((n, f) => n + (p > f + 0.02 ? 1 : 0), 0)
