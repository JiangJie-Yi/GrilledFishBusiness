/**
 * (item 1877, the owner's 「壓水的時候水會直接流，除非我拖曳紙杯架的紙杯，它可以放到水台上」) A tap of the water dispenser held in: water runs from
 * its spout for as long as it's held, into the cup stood under it, or, with none, into the drip tray. How fast it runs, what comes down out
 * of the bottle for it (a glug at a time, a bubble going up for each), how a cup fills and brims over, and how the tray fills and drains. (Item
 * 1807's press pulled a cup, filled it and brought it to someone by itself; the cup's the player's to take and place now.)
 */
import { CUP_LITRES, TANK_LITRES, type Jug } from './waterJug'

/** how long a cup takes to fill (s), and how fast that is (litres a second) */
export const FILL_S = 2.1, TAP_LPS = CUP_LITRES / FILL_S
/** what comes down out of the bottle at a time (litres: a cup's four glugs) */
export const GLUG_LITRES = CUP_LITRES / 4
const EPS = 1e-6

/** `litres` asked of a tap: what runs out of the tank under it (`out`, no more than it has), and what glugs down into the tank for it from the
 * bottle (`fed`: whole glugs, as there's room for them; the last of the bottle however little) */
export function runTap(j: Jug, litres: number): { jug: Jug; out: number; fed: number } {
  const out = Math.max(0, Math.min(j.tank, litres)), tank = j.tank - out, glugs = Math.floor((TANK_LITRES - tank + EPS) / GLUG_LITRES)
  const fed = j.bottle > EPS ? Math.min(j.bottle, glugs * GLUG_LITRES) : 0
  return { jug: { bottle: j.bottle - fed, tank: tank + fed }, out, fed }
}
/** whether anything comes out of it */
export const tapRuns = (j: Jug) => j.tank > EPS

/** a cup filled up to its brim, past what a customer takes (1: a finger's breadth under its lip) */
export const BRIM = 1.2
/** a cup `full` (0 .. BRIM) with `litres` more run into it: how full it is then, and what's gone over its lip (litres) */
export function pourInto(full: number, litres: number): { full: number; over: number } {
  const want = full + litres / CUP_LITRES
  return { full: Math.min(BRIM, want), over: Math.max(0, want - BRIM) * CUP_LITRES }
}

/** what the drip tray holds to its bars (litres), and how long a full one takes to go down again (s: it drains into the dispenser's foot) */
export const TRAY_LITRES = 0.4, TRAY_DRAIN_S = 14
/** the tray `level` (0 dry .. 1 over its bars) after `dt` s with `litres` run into it */
export const trayStep = (level: number, litres: number, dt: number) => Math.max(0, Math.min(1, level + litres / TRAY_LITRES) - dt / TRAY_DRAIN_S)

/** the stream: how far its head has fallen `t` s after the tap's in, and its tail after it's let go (the dispenser's metres) */
export const streamFall = (t: number) => (t <= 0 ? 0 : 0.35 * t + 4.9 * t * t)
