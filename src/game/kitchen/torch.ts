/**
 * (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」) The cassette-gas torch on the cook table
 * (卡式瓦斯噴槍: a can of butane and its burner, as Taiwan's and Japan's kitchens keep one by the grill to get binchotan going).
 *
 * (Item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」) charcoal doesn't light itself: laid on a cold hearth it's black till this torch is played on it (game/kitchen/kindle:
 * where its flame falls is red first, and the rest catch from there). So with charcoal laid and none of it red it's taken up whatever the crowd, before the doors open too
 * (the evening's fire, the owner's own fish), and played on it till a few sticks are red. And over a fire that's burning, fresh charcoal catching from what's red: with the shop
 * busy and the heat still under what a busy kitchen wants of it, as ever, to have it along sooner. Whoever's free takes it: the owner, at his
 * fire with his hands empty; with him away from it (tasting, out on the floor), the second cook from his board, into the owner's place at
 * the fire (only that place and the third cook's bay are near enough the coals, and the notch has room for one). It's put back, and not taken up
 * again for TORCH_COOL_S but to light a cold hearth.
 *
 * Pure: when it's wanted and by whom (torchCall), which of the sticks it's played on (coldSpot: the still-black ones, not the salt beside
 * them) and for how long (torchTick's `hold`), and the beats of one use, each its own easing (torchBeat and the curves after it: the hands,
 * the body's lean, the flame), for the scene to draw (shops/grill/kitchen/torch).
 */
import { STICK_R } from './coalPile'
import { BUSY_AT, BUSY_LOW } from './fireTend'

/** 人多: this many customers at the bar make the shop busy, whatever's ordered yet (they're about to) */
export const TORCH_CROWD = 6
/** 單多: this many skewers on the fire or waiting for it (fireTend's BUSY_AT: the kitchen keeps its fire up from there) */
export const TORCH_LOAD = BUSY_AT
/** the heat a busy kitchen wants of its fire (fireTend's BUSY_LOW: charcoal goes on under it); at it or over, the fire's caught well enough */
export const TORCH_WANT = BUSY_LOW
/** fresh charcoal on the bed not caught yet (the bed past the heat by this much, a handful's two thirds): what the torch is for. Less, it's
 * caught in a moment from what's red beside it */
export const TORCH_GAP = 0.12
/** (item 1943) once it's put back with nothing lit by it after all (broken off), how long before it's taken up to light them again */
export const TORCH_AGAIN_S = 3
/** (item 1943) how many sticks red are enough to leave the rest to catch from them, and how long (s) it's played on them for that at the most, past its own spray */
export const TORCH_LIT = 6, TORCH_HOLD_S = 8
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
  /** the second cook at his board with nothing on (no round of his own, not out plating or helping the floor); and whether orders wait in their stores for him to fetch */
  secondFree: boolean
  secondWaits?: boolean
  /** (item 1943) charcoal laid on the bed and none of it red: nothing but the torch will light it. And wanted lit with the doors shut (`light`): the evening's fire, the
   * owner's own fish (open, always) */
  cold?: boolean
  light?: boolean
}

/** whether the shop's busy enough for it: 人多 or 單多 */
export const torchBusy = (s: Pick<TorchNow, 'load' | 'guests'>) => s.load >= TORCH_LOAD || s.guests >= TORCH_CROWD
/** whether the fire's catching too slowly for the kitchen: under what it wants, with fresh charcoal on the bed still to catch */
export const torchSlow = (s: Pick<TorchNow, 'heat' | 'bed'>) => s.heat < TORCH_WANT && s.bed - s.heat >= TORCH_GAP

/** who takes the torch up now, or no one: the charcoal laid and none of it lit (item 1943: however few the customers, and before the doors open once it's wanted lit); or
 * the shop open and busy, the fire slow to catch, the torch rested. It in its place; the owner if
 * he's free at his fire, else the second cook if he's free and the owner's away from it (the notch is the owner's: busy at it, he's waited for), his own orders fetched first;
 * but not over a cold hearth, where nothing he fetched would cook (item 1943: his board full of raw skewers, more of them waiting, he stood by it and it stayed cold) */
export function torchCall(s: TorchNow): TorchHand | null {
  if (s.out) return null
  const lights = !!s.cold && (s.open || !!s.light) && s.since >= TORCH_AGAIN_S
  if (!lights && (!s.open || s.since < TORCH_COOL_S || !torchBusy(s) || !torchSlow(s))) return null
  if (s.ownerFree) return 'owner'
  if (!s.ownerHere && s.secondFree && (lights || !s.secondWaits)) return 'second'
  return null
}

/** a stick of charcoal on the bed as the torch's aim sees it (the hearth's own frame: x, z across the bed, y its middle's height; `wide`
 * its girth to a stick's, STICK_R; landed on the bed or still in the air, burnt away or crumbling) */
export type BedStick = { x: number; y: number; z: number; heat: number; wide?: number; settled?: boolean; gone?: boolean; dying?: boolean
  /** (item 1943) how far it's caught at its foot, its middle and its head (game/kitchen/kindle) */
  along?: readonly number[] }
/** a stick under this heat is still catching (black, a dull red in its cracks): what the torch is played on */
export const TORCH_COLD = 0.8
/** (item 2025) of a pile of them, its foot: those lying no higher than this over the lowest */
export const TORCH_FOOT = STICK_R * 3
/**
 * Where on the bed the torch's flame is played (`out`: the top of a stick): among the sticks lying on the bed still catching (TORCH_COLD),
 * those within `reach` (flat) of `from` (the user's hands as it's played: as far as its wand and flame go), their middle, each weighed by
 * how far it's still to go (the blacker, the more); then the one of them lying nearest that middle (the flame on a stick, never on the salt
 * between two). Whether there's one. (Item 2025: the charcoal's a tower now: of those, the ones at its foot, as a cook lights one, the fire climbing up it from there. In at the top of
 * it, as high up as his hands had the torch, its flame went by over it: the owner played it on eighteen black sticks again and again, and not one of them caught)
 */
export function coldSpot(sticks: readonly (BedStick | null | undefined)[], from: { x: number; z: number }, reach: number, out: { x: number; y: number; z: number }) {
  const ok = (s: BedStick | null | undefined): s is BedStick => !!s && !s.gone && !s.dying && s.settled !== false && s.heat < TORCH_COLD
    && Math.hypot(s.x - from.x, s.z - from.z) <= reach
  let low = Infinity
  for (let i = 0; i < sticks.length; i++) { const s = sticks[i]; if (ok(s) && s.y < low) low = s.y }
  low += TORCH_FOOT
  let w = 0, x = 0, z = 0
  for (let i = 0; i < sticks.length; i++) {
    const s = sticks[i]
    if (!ok(s) || s.y > low) continue
    const k = 1 - s.heat / TORCH_COLD
    w += k; x += k * s.x; z += k * s.z
  }
  if (w <= 0) return false
  x /= w; z /= w
  let best: BedStick | null = null, bd = Infinity
  for (let i = 0; i < sticks.length; i++) {
    const s = sticks[i]
    if (!ok(s) || s.y > low) continue
    // (as near it as each other: the one on his side)
    const d = Math.hypot(s.x - x, s.z - z) + 0.05 * Math.hypot(s.x - from.x, s.z - from.z)
    if (d < bd) { bd = d; best = s }
  }
  if (!best) return false
  out.x = best.x; out.z = best.z; out.y = best.y + (best.wide ?? 1) * STICK_R
  return true
}

/** (item 1943) lighting a cold bed, a stick with any of it over this has caught, and will go on by itself */
export const TORCH_TOOK = 0.55
/**
 * (item 1943) lighting a cold bed, where the flame's to be next (`out`): it's kept on a stick till that's caught (TORCH_TOOK), then on to the nearest one that hasn't, of those within
 * `reach` of `from` (item 2025: round the foot of a tower of them before any higher up). Whether there's one.
 */
export function nextSpot(sticks: readonly (BedStick | null | undefined)[], at: { x: number; z: number }, from: { x: number; z: number }, reach: number, out: { x: number; y: number; z: number }) {
  let best: BedStick | null = null, bd = Infinity, low = Infinity
  const ok = (s: BedStick | null | undefined): s is BedStick => !!s && !s.gone && !s.dying && s.settled !== false && Math.max(...(s.along ?? [s.heat])) < TORCH_TOOK && Math.hypot(s.x - from.x, s.z - from.z) <= reach
  for (let i = 0; i < sticks.length; i++) { const s = sticks[i]; if (ok(s) && s.y < low) low = s.y }
  for (let i = 0; i < sticks.length; i++) {
    const s = sticks[i]
    if (!ok(s)) continue
    const d = Math.hypot(s.x - at.x, s.z - at.z) + Math.max(0, s.y - low - TORCH_FOOT) * 9
    if (d < bd) { bd = d; best = s }
  }
  if (!best) return false
  out.x = best.x; out.z = best.z; out.y = best.y + (best.wide ?? 1) * STICK_R
  return true
}

/**
 * One use's beats, in order, and their seconds (the shop's): `reach` the hands out to it where it lies on the table (leant in to it);
 * `lift` it up off the table and back toward the body, a step back from the table with it, its nozzle tipped up (still the way it lay: it's
 * behind the seasonings' rack, its wand never swept through what stands on that); `aim` turned to the fire and the hands raised all the
 * way, only then a step in over the rack, the nozzle swung down at the coals as it goes over, a touch past and back; `click` the trigger
 * squeezed (a hair's dip before it, the piezo's click, the flame popping on, a little big at first, and the hands jolted back a
 * centimetre); `spray` the flame held on the coals, the hands steady and the body leant a little back from the heat, the nozzle drawn
 * slowly over the bed; `off` the trigger let go, the flame dying, the hands lifting as its push goes; `lower` the nozzle up again, a step
 * back, only then the hands down and it turned back the way it lay; `set` a step over to its place, down level, laid there, settling, the
 * hands back. (Its user's waited on before it's taken up and before it's let go of: torchTick.)
 */
export type TorchPhase = 'reach' | 'lift' | 'aim' | 'click' | 'spray' | 'off' | 'lower' | 'set'
export const TORCH_SPRAY_S = 2.6
export const TORCH_BEATS: readonly { phase: TorchPhase; s: number }[] = [
  { phase: 'reach', s: 0.45 }, { phase: 'lift', s: 0.6 }, { phase: 'aim', s: 0.7 }, { phase: 'click', s: 0.3 },
  { phase: 'spray', s: TORCH_SPRAY_S }, { phase: 'off', s: 0.3 }, { phase: 'lower', s: 0.6 }, { phase: 'set', s: 0.6 },
]
/** a whole use (seconds) */
export const TORCH_USE_S = TORCH_BEATS.reduce((a, b) => a + b.s, 0)
/** from when in the click the trigger's in (its click heard, the flame on) */
export const CLICK_AT = 0.4

/** where in a use `t` seconds in is: the beat, how far through it (0..1), and its place in the list; past the end, the last beat done. Into
 * `out` (made if not given: the scene's own, and this module's below, each frame) */
export type TorchBeatNow = { phase: TorchPhase; k: number; i: number }
export function torchBeat(t: number, out: TorchBeatNow = { phase: 'reach', k: 0, i: 0 }): TorchBeatNow {
  let from = 0
  for (let i = 0; i < TORCH_BEATS.length; i++) {
    const b = TORCH_BEATS[i]
    if (t < from + b.s) { out.phase = b.phase; out.k = Math.max(0, (t - from) / b.s); out.i = i; return out }
    from += b.s
  }
  out.phase = 'set'; out.k = 1; out.i = TORCH_BEATS.length - 1
  return out
}
// (this module's own, for the functions below: each takes its beat out of it at once)
const BEAT: TorchBeatNow = { phase: 'reach', k: 0, i: 0 }
const STARTS = {} as Record<TorchPhase, number>
{
  let from = 0
  for (let i = 0; i < TORCH_BEATS.length; i++) { STARTS[TORCH_BEATS[i].phase] = from; from += TORCH_BEATS[i].s }
}
/** when (seconds into a use) a beat begins */
export const beatAt = (phase: TorchPhase) => STARTS[phase]

/**
 * Where its user's hands have to be before it goes on (seconds into a use): at it where it lies before it's taken up (the reach's end), and
 * back over its place before it's let go of (the set's middle, as it's down level). He may be a step behind the beats (the owner eased over,
 * the second cook walked): without these it would fly to his hands, or out of them to its place. The use waits on him there, TORCH_WAIT_S
 * at the most at each, then goes on as it is (never held up for good).
 */
export const TORCH_WAITS: readonly number[] = [beatAt('lift'), beatAt('set') + 0.5 * TORCH_BEATS[TORCH_BEATS.length - 1].s]
export const TORCH_WAIT_S = 1.2
/** a use's clock: seconds into it (`t`), how long it's waited on its user at the wait it's at (`waited`), and (item 1943) how long it's been played on past its own spray (`more`) */
export type TorchClock = { t: number; waited: number; more?: number }
/** (item 1943) where in the spray it stays while it's played on: its sweep not yet dying away */
export const HOLD_AT = beatAt('off') - 0.45
/** the use's clock `dt` seconds (the shop's) on, held at a wait (TORCH_WAITS) while its user's hands aren't there yet (`there`); (item 1943) and in the spray while it's to be played on
 * (`hold`: too few of the sticks red yet), TORCH_HOLD_S at the most */
export function torchTick(c: TorchClock, dt: number, there: boolean, hold = false) {
  const to = c.t + dt
  if (hold && c.t <= HOLD_AT && to > HOLD_AT && (c.more ?? 0) < TORCH_HOLD_S) { c.more = (c.more ?? 0) + to - HOLD_AT; c.t = HOLD_AT; return }
  for (let i = 0; i < TORCH_WAITS.length; i++) {
    const w = TORCH_WAITS[i]
    if (c.t <= w && to > w) {
      if (!there && c.waited < TORCH_WAIT_S) { c.waited += dt; c.t = w; return }
      c.waited = 0
    }
  }
  c.t = to
}

/** eased in and out (cubic) */
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
/** the same, held at 0 before its span and at 1 after */
const ease01 = (k: number) => easeInOut(k < 0 ? 0 : k > 1 ? 1 : k)
/** eased out, a little past and back (an overshoot of `o`) */
export const easeOutBack = (k: number, o = 1.70158) => 1 + (o + 1) * (k - 1) ** 3 + o * (k - 1) ** 2

/**
 * Where a use is, as the scene draws it (each 0 .. 1 unless said): `held` the torch from its place on the table to its user's hands;
 * `rise` the hands from down at the table up before the chest, `high` on up over the seasonings' rack; `step` where its user stands: by it
 * (0), a step back from the table with it (1), a step in to play it (2); `face` turned to it where it lies .. to the coals; its length's
 * way `yaw` as it lay .. toward the coals (the short way round), `up` level .. its nozzle tipped up, `aim` .. pointed down at the coals
 * (past it a moment as it's swung in: over 1); `slide` a hair's slide back on the table before it's taken up (the anticipation), `settle`
 * its rock as it's laid down (the table's give, read as its weight). Each eased, the hands up and the nozzle up before it's turned over the
 * rack, the step in only as they go over it, and the same back the other way. Into `out` (made if not given: the scene's own, each frame).
 */
export type TorchPose = { held: number; rise: number; high: number; step: number; face: number; yaw: number; up: number; aim: number; slide: number; settle: number }
export function torchPose(t: number, out: TorchPose = { held: 0, rise: 0, high: 0, step: 0, face: 0, yaw: 0, up: 0, aim: 0, slide: 0, settle: 0 }): TorchPose {
  const { phase, k } = torchBeat(t, BEAT)
  out.slide = 0
  out.settle = 0
  switch (phase) {
    case 'reach':
      out.held = 0; out.rise = 0; out.high = 0; out.step = 0; out.face = 0; out.yaw = 0; out.up = 0; out.aim = 0
      out.slide = 0.6 * Math.sin(Math.PI * Math.max(0, (k - 0.55) / 0.45))
      break
    case 'lift':
      out.held = ease01(k / 0.35); out.rise = ease01(k / 0.6); out.high = 0; out.step = ease01((k - 0.2) / 0.65); out.face = 0; out.yaw = 0
      out.up = ease01((k - 0.25) / 0.75); out.aim = 0
      break
    case 'aim':
      // (item 1562: up first, the step in after (the hands all the way up before it's over the rack: they're drawn a beat behind), turned
      // to the fire meanwhile, the nozzle down only as it's stepped in (its wand never dipped into what stands on the rack))
      out.held = 1; out.rise = 1; out.high = ease01(k / 0.45); out.step = 1 + ease01((k - 0.25) / 0.75); out.face = ease01(k / 0.55)
      out.yaw = ease01(k / 0.6); out.up = 1; out.aim = k < 0.45 ? 0 : easeOutBack((k - 0.45) / 0.55, 1.2)
      break
    case 'click': case 'spray': case 'off':
      out.held = 1; out.rise = 1; out.high = 1; out.step = 2; out.face = 1; out.yaw = 1; out.up = 1; out.aim = 1
      break
    case 'lower':
      // (the other way: the nozzle up, the step back, and only then the hands down and the torch turned back the way it lay)
      out.held = 1; out.rise = 1; out.high = 1 - ease01((k - 0.4) / 0.6); out.step = 2 - ease01(k / 0.6); out.face = 1 - ease01((k - 0.4) / 0.6)
      out.yaw = 1 - ease01((k - 0.4) / 0.6); out.up = 1; out.aim = 1 - ease01(k / 0.45)
      break
    case 'set':
      out.held = 1 - ease01((k - 0.5) / 0.25); out.rise = 1 - ease01((k - 0.1) / 0.4); out.high = 0; out.step = 1 - ease01(k / 0.45); out.face = 0
      out.yaw = 0; out.up = 1 - ease01((k - 0.1) / 0.45); out.aim = 0
      out.settle = k < 0.75 ? 0 : Math.sin(Math.PI * (k - 0.75) / 0.25)
      break
  }
  return out
}

/** how far (0 none .. 1 a full flame; a little over as it pops on) the flame's out of the nozzle `t` seconds into a use: none till the
 * trigger's in (CLICK_AT of the click), popping on past its size and back (easeOutBack), held through the spray, dying away in the off */
export function flameOf(t: number): number {
  const { phase, k } = torchBeat(t, BEAT)
  if (phase === 'click') return k < CLICK_AT ? 0 : easeOutBack(Math.min(1, (k - CLICK_AT) / (1 - CLICK_AT)), 2.4)
  if (phase === 'spray') return 1
  if (phase === 'off') return (1 - k) ** 2
  return 0
}
/** whether the bed's under the flame (its heat sped up): from half a flame on */
export const torchHeats = (t: number) => flameOf(t) >= 0.5

/**
 * The user's body as the beats go: leant in reaching for it, upright as it's taken back, in a little as he steps in over the rack, leant a
 * little back from the heat through the spray, upright stepping back, in again laying it down (radians, + forward); and the hands' jolt
 * (metres back toward the body, + back): a hair forward as the trigger's squeezed (the anticipation), back a centimetre as the flame pops on
 * (the recoil), and their tremble through the spray (`tremble`, 0 .. 1). Into `out` (made if not given)
 */
export type TorchBodyNow = { lean: number; jolt: number; tremble: number }
export function torchBody(t: number, out: TorchBodyNow = { lean: 0, jolt: 0, tremble: 0 }): TorchBodyNow {
  const { phase, k } = torchBeat(t, BEAT)
  out.jolt = 0
  out.tremble = 0
  switch (phase) {
    case 'reach': out.lean = 0.16 * easeInOut(k); break
    case 'lift': out.lean = 0.16 * (1 - ease01(k / 0.7)); break
    case 'aim': out.lean = 0.06 * Math.sin(Math.PI * k) - 0.02 * easeInOut(k); break
    case 'click': {
      const pre = k < CLICK_AT ? -0.004 * Math.sin(Math.PI * k / CLICK_AT) : 0
      const kick = k >= CLICK_AT ? 0.012 * Math.sin(Math.PI * Math.min(1, (k - CLICK_AT) / (1 - CLICK_AT))) : 0
      out.lean = -0.02 - 0.05 * easeInOut(k); out.jolt = pre + kick
      break
    }
    case 'spray': out.lean = -0.07; out.tremble = 1; break
    case 'off': out.lean = -0.07 + 0.05 * easeInOut(k); out.jolt = -0.006 * Math.sin(Math.PI * k); out.tremble = 1 - k; break
    case 'lower': out.lean = -0.02 + 0.02 * easeInOut(k); break
    case 'set': out.lean = 0.14 * Math.sin(Math.PI * k); break
  }
  return out
}
/** the nozzle drawn slowly to and fro over the bed through the spray (radians about the up axis), eased in and out of it (`more`: how long it's been held on it past that) */
export function torchSweep(t: number, more = 0): number {
  const { phase, k } = torchBeat(t, BEAT)
  if (phase !== 'spray') return 0
  const s = k * TORCH_SPRAY_S
  return 0.16 * Math.sin((s + more) * 2.1) * Math.min(1, s / 0.4) * Math.min(1, (TORCH_SPRAY_S - s) / 0.4)
}

/**
 * (item 1867, the owner's 「噴燈…為可互動元件」) the torch in the player's hands: a click on it stands it up on its can and lights it, another puts it out and lays it
 * back; taken up and dragged, it's in the hand, lit while it's over the coals (which catch under it as under anybody's), and laid back as it's let go of.
 * `up`: how far it's stood up (0 lying .. 1), `f` its flame (0..1), `s` how long it's stood there lit (s): forgotten, it's out after PLAYER_LIT_S.
 */
export type PlayerTorch = { lit: boolean; held: boolean; up: number; f: number; s: number }
export const newPlayerTorch = (): PlayerTorch => ({ lit: false, held: false, up: 0, f: 0, s: 0 })
/** whether it's the player's just now: nobody else takes it up meanwhile */
export const playerHas = (p: PlayerTorch) => p.lit || p.held || p.up > 0 || p.f > 0
export const PLAYER_LIT_S = 40, PLAYER_UP_S = 0.32
/** clicked: lit, or put out */
export const clickTorch = (p: PlayerTorch) => { p.lit = !p.lit; p.s = 0 }
/** `dt` s on, `over` the coals in the player's hand or not. What's heard of it: its trigger as it lights, its valve as it's put out */
export function stepPlayerTorch(p: PlayerTorch, dt: number, over: boolean): 'light' | 'out' | null {
  if (p.lit && !p.held && (p.s += dt) > PLAYER_LIT_S) p.lit = false
  const was = p.f > 0, burns = p.held ? over : p.lit && p.up >= 0.75
  p.up = p.lit || p.held ? Math.min(1, p.up + dt / PLAYER_UP_S) : p.f > 0 ? p.up : Math.max(0, p.up - dt / PLAYER_UP_S)
  p.f = burns ? Math.min(1, p.f + dt / 0.14) : Math.max(0, p.f - dt / 0.12)
  if (burns && !was) return 'light'
  return !burns && was && p.f <= 0 ? 'out' : null
}
