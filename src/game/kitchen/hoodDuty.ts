// The owner and the hood over the hearth (item 1836, the owner's, 2026-12-22: 「烤魚專案再加一項比較小的 task：每當營業的時候，老闆會自己去開抽油煙機。」):
// each time the shop opens, once he's said good morning to everyone, he reaches up for the hood's pull cord (shops/grill/decor/hoodCord, hung
// by his place at the fire) and switches it on; the night over and the fire out, he switches it off again, so the next opening's his to switch
// on too (left running it would be on from the one evening to the next, on the bill all day). The player's hand goes before his: switched on
// before him, he's nothing to do; switched off while the shop's open, it stays off till the next opening; switched by hand once the shop's
// shut (trying something on the fire), it's theirs to switch off. The first food of the evening waits on the board till it's on (`wait`: Roasting's
// runChef asks): opened while he was out lighting the stone lantern, the first customers had ordered ten seconds before he was back to switch the
// hood on, and nothing kept what they'd ordered off the fire till then.
// Pure: the owner's own (shops/grill/staff/Boss) asks it every frame what he's to do, and moves as pullPose has him.
import { keep } from '@/game/system/hotKeep'

/** how long after the opening he goes for it (s of the scene's clock): his good morning said first (app/domains/shopDay's, from 1.2 s) */
export const HOOD_ON_AFTER = 4.6
/** shut, the fire still glowing (it's put out half a minute after): stood at his place this long, he switches it off without waiting for it */
export const HOOD_EMBERS = 8
/** shut, the fire out and he still not back at his place by then (s: at the till, out at the front, asleep already): it stops by itself, and
 * he waits for it no more before he goes up */
export const HOOD_OFF_LAST = 120
/** the doors open, the hood still his to switch on: what's first for the fire waits on his board for it, no longer than this (s, those he's off
 * somewhere left out: at the stone lantern, at his rice, sweeping up, on his way up from his futon; there's nobody at the fire till he's back): held
 * up by the player, say, the kitchen begins without it. And wherever he is, no longer than the second after the opening, so nothing that keeps him
 * away keeps the fire empty all night */
export const HOOD_FIRST_MOST = 30, HOOD_FIRST_LAST = 90
/** the clock on by more than this from one frame to the next (the game's minutes): the hours skipped, on to the next day's getting ready */
const SKIP_MIN = 20

/** what's going on just now: the shop open, closing up (the last customers gone, the staff tidying); the hood's switch; the fire lit, and in
 * use (something on it, or the player at it); whether he's free (stood at his place, nothing in hand); the game's minutes from day 0; whether
 * he's off somewhere (out on a job: the stone lantern before the door, his rice, the floor's; in his futon, or on any way of his own), and whether
 * he's at the cord just now (his pull under way) */
export type HoodNow = { open: boolean; closing: boolean; hood: boolean; lit: boolean; used: boolean; free: boolean; minute: number; out: boolean; pulling: boolean }
/** what he keeps in mind of it: whether the shop was open at the last frame, how long since it opened or shut (s), whether the player's
 * switched it since; once shut, whether it's his to switch off, how long he's stood at his place, and whether the hours were skipped; open, how
 * long the kitchen's waited for it, and whether it's still to wait (nothing put on the fire) */
export type HoodDuty = { open: boolean; t: number; hand: boolean; due: boolean; stood: number; minute: number; skipped: boolean; waited: number; wait: boolean }
export const newHoodDuty = (): HoodDuty => ({ open: false, t: 0, hand: false, due: false, stood: 0, minute: NaN, skipped: false, waited: 0, wait: false })
/** his (kept through a hot update) */
export const HOOD_DUTY = keep(import.meta.hot, 'HOOD_DUTY', newHoodDuty())

/** the player's switched it, on or off (the hood clicked, or its cord): theirs till the shop next opens or shuts */
export function hoodByHand(d: HoodDuty) {
  d.hand = true
  d.due = false
}

/** what he's to do about it: switch it `on`, or `off`; `late`: nobody to switch it off in time, it's to stop by itself */
export type HoodJob = 'on' | 'off' | 'late'
/** asked every frame, `dt` s on: what's his to do now (the same answer till it's done, or no longer his), or nothing */
export function hoodJob(d: HoodDuty, n: HoodNow, dt: number): HoodJob | null {
  if (n.minute - d.minute > SKIP_MIN) d.skipped = true
  d.minute = n.minute
  if (n.open !== d.open) {
    d.open = n.open
    d.t = 0
    d.stood = 0
    d.hand = false
    d.skipped = false
    d.due = !n.open && n.hood
    d.waited = 0
  } else {
    d.t += dt
    if (!n.out) d.waited += dt
  }
  // (till he's done at the cord, not only till it clicks: something for the fire then, and his hand's off it before he's let it go)
  d.wait = n.open && !n.closing && (n.pulling || (!n.hood && !d.hand && d.waited < HOOD_FIRST_MOST && d.t < HOOD_FIRST_LAST))
  if (n.open) return !n.hood && !n.closing && !d.hand && d.t >= HOOD_ON_AFTER ? 'on' : null
  if (!n.hood) d.due = false
  if (!d.due || n.used) return null
  if (n.free) d.stood += dt
  if (!n.lit && (d.skipped || d.t >= HOOD_OFF_LAST)) return 'late'
  return !n.lit || d.stood >= HOOD_EMBERS ? 'off' : null
}
/** whether anything else he'd be sent off on waits for it, the shop `open`: his to switch on still (`wait`); and in the frame the doors open, asked before
 * he's seen them open himself (nobody hired for the floor, he was off to the sink's basket in that very frame) */
export const hoodFirst = (d: HoodDuty, open: boolean) => d.wait || (open && !d.open)
/** whether his going up for the night (or to feed the cat, to his bath) waits for it: it's his to switch off, nobody's cooking, and it's not
 * gone on too long */
export const hoodHolds = (d: HoodDuty, n: HoodNow) => !n.open && d.due && n.hood && !n.used && d.t < HOOD_OFF_LAST

/** his pull at the cord, a beat at a time (s of the scene's clock): the reach up to its bead (from a small dip at the knees, up on his toes),
 * the grip, the draw down (the switch clicks at its foot), a moment held there, his hand back to his side as the cord springs up, and a look
 * up at the hood as it starts */
export const PULL = { reach: 0.6, grip: 0.12, draw: 0.2, hold: 0.1, back: 0.5, look: 0.5 } as const
/** when the switch clicks, when he lets the cord go, and the whole of it */
export const PULL_CLICK = PULL.reach + PULL.grip + PULL.draw
export const PULL_LET = PULL_CLICK + PULL.hold
export const PULL_S = PULL_LET + PULL.back + PULL.look
/** how far the bead's drawn down (world units: a hand's pull) */
export const PULL_D = 0.1
/** how much shorter he dips before the reach, how much taller he's up on his toes at its top, and how much he sinks with the draw (shares of
 * his height) */
const DIP = 0.02, TIPTOE = 0.04, SINK = 0.024

/** where he is in it: how far his hand's gone up to the bead (0 at his side .. 1 at it) and how far down it's drawn (0..1), whether the cord's
 * in his hand; how much taller than he stands (a share, less than 0 lower); his body turned to the cord and his head back to look up (0..1
 * each); and whether it's over */
export type PullPose = { up: number; drawn: number; held: boolean; tall: number; turn: number; look: number; done: boolean }
export const newPullPose = (): PullPose => ({ up: 0, drawn: 0, held: false, tall: 0, turn: 0, look: 0, done: false })
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
/** eased in and out */
const ease = (k: number) => { const c = clamp01(k); return c * c * (3 - 2 * c) }
/** `t` s into it, into `out` */
export function pullPose(t: number, out: PullPose): PullPose {
  const drawAt = PULL.reach + PULL.grip, backK = clamp01((t - PULL_LET) / PULL.back)
  // (the hand sets out as the dip's at its lowest, quick through the middle, slowing as it comes to the bead)
  const reach = ease((t - PULL.reach * 0.16) / (PULL.reach * 0.84))
  out.up = t < PULL_LET ? reach : 1 - ease(backK)
  out.held = t >= PULL.reach && t < PULL_LET
  out.drawn = t < PULL_LET ? ease((t - drawAt) / PULL.draw) : 1 - ease(backK)
  // (down a little, up on his toes with the hand, down with the draw past where he stands, and up straight again)
  const dipK = t / (PULL.reach * 0.32), riseK = (t - PULL.reach * 0.32) / (PULL.reach * 0.68)
  out.tall = t < PULL.reach * 0.32 ? -DIP * ease(dipK)
    : t < drawAt ? -DIP + (DIP + TIPTOE) * ease(riseK)
      : t < PULL_LET ? TIPTOE - (TIPTOE + SINK) * ease((t - drawAt) / PULL.draw)
        : -SINK * (1 - ease(backK * 1.4))
  out.turn = out.up
  // (his eyes up at the bead as he reaches, then on up to the hood as it starts, down again as he's done)
  out.look = t < PULL_LET + PULL.back ? ease(t / (PULL.reach * 0.7)) : 1 - ease((t - PULL_LET - PULL.back) / PULL.look)
  out.done = t >= PULL_S
  if (out.done) { out.up = 0; out.drawn = 0; out.held = false; out.tall = 0; out.turn = 0; out.look = 0 }
  return out
}

/** the cord let go: how long it takes to spring back up */
export const CORD_BACK_S = 0.34
/** how far down it is still, `ts` s after it's let go (1 drawn down .. 0 as it hangs): back up, a little past, and settled */
export function cordBack(ts: number) {
  if (ts >= CORD_BACK_S) return 0
  const k = clamp01(ts / CORD_BACK_S) - 1, c = 1.9
  return -((c + 1) * k * k * k + c * k * k)
}
/** and how it swings on from there (radians): a few times, dying away */
export function cordSwing(ts: number) {
  return ts > 0 && ts < 8 ? 0.05 * Math.exp(-ts * 0.9) * Math.sin((2 * Math.PI * ts) / 1.5) : 0
}
