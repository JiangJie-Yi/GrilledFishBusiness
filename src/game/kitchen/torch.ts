/**
 * (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」) The cassette-gas torch on the cook table
 * (卡式瓦斯噴槍: a can of butane and its burner, as Taiwan's and Japan's kitchens keep one by the grill to get binchotan going).
 *
 * Fresh charcoal on the bed catches a little at a time (game/money/economy's heatStep: the heat rising toward what's on it at FIRE_CATCH a
 * second). With the shop busy and the fire still catching under what a busy kitchen wants of it (the opening's crowd coming in on a cold
 * hearth, or a fire built up again in a rush), whoever's free takes the torch up, lights it and plays it over the coals: the owner, at his
 * fire with his hands empty; with him away from it (tasting, out on the floor), the second cook from his board, into the owner's place at
 * the fire (only that place and the third cook's bay are near enough the coals, and the notch has room for one). What's on the bed catches
 * TORCH_CATCH times as fast under its flame; it's put back, and not taken up again for TORCH_COOL_S.
 *
 * Pure: when it's wanted and by whom (torchCall), how much faster the bed catches under it (torchHeatStep), and the beats of one use, each
 * its own easing (torchBeat and the curves after it: the hands, the body's lean, the flame), for the scene to draw (shops/grill/kitchen/torch).
 */
import { heatStep } from '@/game/money/economy'
import { BUSY_AT, BUSY_LOW } from './fireTend'

/** 人多: this many customers at the bar make the shop busy, whatever's ordered yet (they're about to) */
export const TORCH_CROWD = 6
/** 單多: this many skewers on the fire or waiting for it (fireTend's BUSY_AT: the kitchen keeps its fire up from there) */
export const TORCH_LOAD = BUSY_AT
/** the heat a busy kitchen wants of its fire (fireTend's BUSY_LOW: charcoal goes on under it); at it or over, the fire's caught well enough */
export const TORCH_WANT = BUSY_LOW
/** fresh charcoal on the bed not caught yet (the bed past the heat by this much, a handful's two thirds): what the torch is for. Less, it's
 * caught in a moment by itself */
export const TORCH_GAP = 0.12
/** how many times as fast what's on the bed catches under the torch's flame (a handful in about a second, a cold bed in six or seven) */
export const TORCH_CATCH = 4
/** once it's put back, how long (the shop's seconds) before it's taken up again: a fire torched is a fire caught; then it's up to the charcoal */
export const TORCH_COOL_S = 45

export type TorchHand = 'owner' | 'second'
export type TorchNow = {
  /** the shop open */
  open: boolean
  /** the torch out of its place just now (someone has it) */
  out: boolean
  /** seconds (the shop's) since it was last put back (Infinity: never yet) */
  since: number
  /** the skewers on the fire or waiting for it */
  load: number
  /** customers at the bar */
  guests: number
  /** the fire's heat, and what's on the bed (0..1) */
  heat: number
  bed: number
  /** the owner at his fire with nothing in his hands (not carrying, seasoning or skewering) */
  ownerFree: boolean
  /** the owner at his fire at all (busy or not): the notch is his, and there's room in it for one */
  ownerHere: boolean
  /** the second cook at his board with nothing on (no round of his own, none waiting for him, not out plating or helping the floor) */
  secondFree: boolean
}

/** whether the shop's busy enough for it: 人多 or 單多 */
export const torchBusy = (s: Pick<TorchNow, 'load' | 'guests'>) => s.load >= TORCH_LOAD || s.guests >= TORCH_CROWD
/** whether the fire's catching too slowly for the kitchen: under what it wants, with fresh charcoal on the bed still to catch */
export const torchSlow = (s: Pick<TorchNow, 'heat' | 'bed'>) => s.heat < TORCH_WANT && s.bed - s.heat >= TORCH_GAP

/** who takes the torch up now, or no one: the shop open and busy, the fire slow to catch, the torch in its place and rested; the owner if
 * he's free at his fire, else the second cook if he's free and the owner's away from it (the notch is the owner's: busy at it, he's waited for) */
export function torchCall(s: TorchNow): TorchHand | null {
  if (!s.open || s.out || s.since < TORCH_COOL_S) return null
  if (!torchBusy(s) || !torchSlow(s)) return null
  if (s.ownerFree) return 'owner'
  if (!s.ownerHere && s.secondFree) return 'second'
  return null
}

/** the fire's heat `dt` seconds on (economy's heatStep), the torch's flame on the bed or not: under it, what's on the bed catches TORCH_CATCH
 * times as fast; never past what's on it, and down with it at once as ever */
export const torchHeatStep = (heat: number, bed: number, dt: number, torched: boolean) => heatStep(heat, bed, torched ? dt * TORCH_CATCH : dt)

/** a stick of charcoal right where the flame meets the bed kindles TORCH_KINDLE times as fast (red-hot in a few seconds); less the further
 * from it, as it goes, out to KINDLE_R (the world's units: the hot spot's round) and as ever past that */
export const TORCH_KINDLE = 6, KINDLE_R = 0.17
/** how much faster a stick `d` from where the flame meets the bed kindles (1: as ever) */
export const kindleBoost = (d: number) => (d >= KINDLE_R ? 1 : 1 + (TORCH_KINDLE - 1) * (1 - Math.max(0, d) / KINDLE_R))

/**
 * One use's beats, in order, and their seconds (the shop's): `reach` the hands out to it where it lies on the table (leant in to it); `lift`
 * it up off the table into both hands before the chest, turned to the fire; `aim` up over the seasonings' ledge and pointed down at the near
 * coals, a touch past and back; `click` the trigger squeezed (a hair's dip before it, the piezo's click, the flame popping on, a little big
 * at first, and the hands jolted back a centimetre); `spray` the flame held on the coals, the hands steady and the body leant a little back
 * from the heat, the nozzle drawn slowly over the bed; `off` the trigger let go, the flame dying, the hands lifting as its push goes;
 * `lower` back down toward the table, the nozzle turned away; `set` laid in its place, settling, the hands back.
 */
export type TorchPhase = 'reach' | 'lift' | 'aim' | 'click' | 'spray' | 'off' | 'lower' | 'set'
export const TORCH_SPRAY_S = 2.6
export const TORCH_BEATS: readonly { phase: TorchPhase; s: number }[] = [
  { phase: 'reach', s: 0.45 }, { phase: 'lift', s: 0.45 }, { phase: 'aim', s: 0.4 }, { phase: 'click', s: 0.3 },
  { phase: 'spray', s: TORCH_SPRAY_S }, { phase: 'off', s: 0.3 }, { phase: 'lower', s: 0.45 }, { phase: 'set', s: 0.4 },
]
/** a whole use (seconds) */
export const TORCH_USE_S = TORCH_BEATS.reduce((a, b) => a + b.s, 0)
/** from when in the click the trigger's in (its click heard, the flame on) */
export const CLICK_AT = 0.4

/** where in a use `t` seconds in is: the beat, how far through it (0..1), and its place in the list; past the end, the last beat done */
export function torchBeat(t: number): { phase: TorchPhase; k: number; i: number } {
  let from = 0
  for (let i = 0; i < TORCH_BEATS.length; i++) {
    const b = TORCH_BEATS[i]
    if (t < from + b.s) return { phase: b.phase, k: Math.max(0, (t - from) / b.s), i }
    from += b.s
  }
  return { phase: 'set', k: 1, i: TORCH_BEATS.length - 1 }
}
/** when (seconds into a use) a beat begins */
export const beatAt = (phase: TorchPhase) => {
  let from = 0
  for (const b of TORCH_BEATS) { if (b.phase === phase) return from; from += b.s }
  return from
}

/** eased in and out (cubic) */
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
/** eased out, a little past and back (an overshoot of `o`) */
export const easeOutBack = (k: number, o = 1.70158) => 1 + (o + 1) * (k - 1) ** 3 + o * (k - 1) ** 2

/**
 * How far the torch is from its place on the table to the user's hands (0 lying there .. 1 held), and from held before the chest to
 * aimed over the coals (0 .. 1): reached for (still lying), lifted (eased, a little anticipation as it leaves the table: a hair's slide back
 * before it rises, `slide`), aimed (past and back), held through the click, the spray and the off; lowered back to the chest pose, then set
 * down in its place, settling (a little below it and back, `settle`: the table's give, read as its weight).
 */
export function torchPose(t: number): { held: number; aim: number; slide: number; settle: number } {
  const { phase, k } = torchBeat(t)
  switch (phase) {
    case 'reach': return { held: 0, aim: 0, slide: 0.6 * Math.sin(Math.PI * Math.max(0, (k - 0.55) / 0.45)), settle: 0 }
    case 'lift': return { held: easeInOut(k), aim: 0, slide: 0, settle: 0 }
    case 'aim': return { held: 1, aim: easeOutBack(k, 1.2), slide: 0, settle: 0 }
    case 'click': case 'spray': case 'off': return { held: 1, aim: 1, slide: 0, settle: 0 }
    case 'lower': return { held: 1, aim: 1 - easeInOut(k), slide: 0, settle: 0 }
    case 'set': {
      const down = easeInOut(Math.min(1, k / 0.7))
      return { held: 1 - down, aim: 0, slide: 0, settle: k < 0.7 ? 0 : Math.sin(Math.PI * (k - 0.7) / 0.3) }
    }
  }
}

/** how far (0 none .. 1 a full flame; a little over as it pops on) the flame's out of the nozzle `t` seconds into a use: none till the
 * trigger's in (CLICK_AT of the click), popping on past its size and back (easeOutBack), held through the spray, dying away in the off */
export function flameOf(t: number): number {
  const { phase, k } = torchBeat(t)
  if (phase === 'click') return k < CLICK_AT ? 0 : easeOutBack(Math.min(1, (k - CLICK_AT) / (1 - CLICK_AT)), 2.4)
  if (phase === 'spray') return 1
  if (phase === 'off') return (1 - k) ** 2
  return 0
}
/** whether the bed's under the flame (its heat sped up): from half a flame on */
export const torchHeats = (t: number) => flameOf(t) >= 0.5

/**
 * The user's body as the beats go: leant in reaching for it and setting it down, upright as it's lifted, leant a little back from the heat
 * through the spray (radians, + forward); and the hands' jolt (metres back toward the body, + back): a hair forward as the trigger's
 * squeezed (the anticipation), back a centimetre as the flame pops on (the recoil), and their tremble through the spray (`tremble`, 0 .. 1)
 */
export function torchBody(t: number): { lean: number; jolt: number; tremble: number } {
  const { phase, k } = torchBeat(t)
  switch (phase) {
    case 'reach': return { lean: 0.16 * easeInOut(k), jolt: 0, tremble: 0 }
    case 'lift': return { lean: 0.16 * (1 - easeInOut(k)), jolt: 0, tremble: 0 }
    case 'aim': return { lean: -0.02 * easeInOut(k), jolt: 0, tremble: 0 }
    case 'click': {
      const pre = k < CLICK_AT ? -0.004 * Math.sin(Math.PI * k / CLICK_AT) : 0
      const kick = k >= CLICK_AT ? 0.012 * Math.sin(Math.PI * Math.min(1, (k - CLICK_AT) / (1 - CLICK_AT))) : 0
      return { lean: -0.02 - 0.05 * easeInOut(k), jolt: pre + kick, tremble: 0 }
    }
    case 'spray': return { lean: -0.07, jolt: 0, tremble: 1 }
    case 'off': return { lean: -0.07 + 0.05 * easeInOut(k), jolt: -0.006 * Math.sin(Math.PI * k), tremble: 1 - k }
    case 'lower': return { lean: -0.02 + 0.1 * easeInOut(k), jolt: 0, tremble: 0 }
    case 'set': return { lean: 0.08 + 0.06 * Math.sin(Math.PI * Math.min(1, k / 0.8)) - 0.08 * easeInOut(k), jolt: 0, tremble: 0 }
  }
}
/** the nozzle drawn slowly to and fro over the bed through the spray (radians about the up axis), eased in and out of it */
export function torchSweep(t: number): number {
  const { phase, k } = torchBeat(t)
  if (phase !== 'spray') return 0
  const s = k * TORCH_SPRAY_S
  return 0.16 * Math.sin(s * 2.1) * Math.min(1, s / 0.4) * Math.min(1, (TORCH_SPRAY_S - s) / 0.4)
}
