import { JUMPS } from '@/game/staff/shortArm'

/**
 * (item 2034, the owner's 「門口名人簽名是漸進式獲得」) One of them hung by the owner once the shop's shut: stood before the wall he lifts it over his head in both hands, gets down for a jump, is off
 * the floor with it and has it on the wall at the top of that (his arms are short: item 2012's 「看要不要拉長身子or跳躍來拿」), lands, and has a look at it as it sways on its nail. How
 * far along each of it is, at each moment, the wall as high over his hands as it is (`hop`: the bar's units, 0 what he can get at stood on his toes). Pure
 */
const ease = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** (s) lifted over his head; down for the jump; squashed as he lands; how long he looks at it after */
export const HANG = { raise: 0.55, crouch: 0.17, land: 0.24, look: 0.95 } as const
/** how long a jump that high has him off the floor (s) */
const airOf = (hop: number) => (hop > 0 ? 0.3 + 0.34 * hop : 0.36)
/** when it's on the wall (s in): the top of the jump, or, stood on his toes, as it gets there */
export const hungAt = (hop: number) => HANG.raise + HANG.crouch + airOf(hop) / 2
export const hangOver = (hop: number) => HANG.raise + HANG.crouch + airOf(hop) + HANG.look
/** the highest any of them jumps for one, as high as anybody in the shop does for a thing (../staff/shortArm's REACHING); what's over that yet it's tossed up the last of the way, onto its nail (item 2040, the owner's 「跳躍的部份先取消」: all of it, for now) */
export const HOP_MOST = 0.6 * JUMPS
/** a jump as high as it takes for hands `reach` up him to be `to` up; next to nothing: he has it on his toes */
export const hopFor = (to: number, reach: number) => (to - reach < 0.03 ? 0 : Math.min(HOP_MOST, to - reach))
/** `up`: from before his chest to over his head (0..1); `on`: from there to the wall; `air`: how high he's off the floor; `down`: how far down on his heels (0..1); `look`: his
 * head back to look at it; `hung`: it's on the wall, his hands off it */
export type HangBeat = { up: number; on: number; air: number; down: number; look: number; hung: boolean; over: boolean }
export const newHang = (): HangBeat => ({ up: 0, on: 0, air: 0, down: 0, look: 0, hung: false, over: false })
export function hangBeat(t: number, hop: number, o: HangBeat): HangBeat {
  const off = HANG.raise + HANG.crouch, air = airOf(hop), s = Math.min(1, Math.max(0, (t - off) / air)), down = off + air
  o.up = ease(t, 0, HANG.raise)
  o.on = s <= 0 ? 0 : s >= 0.5 ? 1 : 4 * s * (1 - s)
  o.air = hop * 4 * s * (1 - s)
  o.down = hop > 0 ? 0.8 * Math.sin(Math.PI * ease(t, HANG.raise - 0.04, off + 0.03)) + (t > down ? 0.6 * Math.sin(Math.PI * Math.min(1, (t - down) / HANG.land)) : 0) : 0
  o.look = ease(t, HANG.raise * 0.6, off) * (1 - ease(t, hangOver(hop) - 0.25, hangOver(hop)))
  o.hung = t >= hungAt(hop)
  o.over = t >= hangOver(hop)
  return o
}

// ---- a note of the staff's own, put up on the cork board by one of them on the way home (guestbar/crewPins)
/** `by`: how far over they are from their way to the board (0..1); `back`: on their way back from it; `over`: on their way again */
export type PinBeat = { by: number; back: boolean; over: boolean }
/** `t` in, the board `walk` (s) from their way: over to it, up on it as he hangs one (`hang`: hangBeat's, from when they're there), a shorter look, and back */
export function pinBeat(t: number, walk: number, hop: number, o: PinBeat, hang: HangBeat): PinBeat {
  const at = t - walk, done = hangOver(hop) - 0.45
  hangBeat(Math.max(0, at), hop, hang)
  o.by = at < done ? ease(t, 0, walk) : 1 - ease(at, done, done + walk)
  o.back = at >= done
  o.over = at >= done + walk
  return o
}

/** how long it sways after (s), lightly, there and back twice; the angle (radians) it's at, `t` after it's on the wall */
export const SWAYS = 1.7
export const swayAt = (t: number) => (t <= 0 || t >= SWAYS ? 0 : 0.085 * Math.exp(-1.9 * t) * (1 - t / SWAYS) * Math.sin((t / SWAYS) * Math.PI * 4))
