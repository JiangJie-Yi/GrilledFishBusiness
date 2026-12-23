/**
 * A server taking a plate up off the plating place (item 1831). There's no room before the cook table for their tray: held out flat at their
 * waist, its far half was inside the table's front, and the plate with what's on it went down through the table's top onto it. So they come up with
 * it hugged against them, and with the right hand on the plate (after the reach, `k` 0..1 over the lift): the plate goes straight up off the
 * table, turning to lie across; the tray's raised and laid out flat under it over the table's top; the plate comes down onto it.
 *
 * `up` how far the plate's risen (1: PLATE_OVER over the table's top), `down` how far it's come down from there onto the tray, `over` how far
 * across from its place to its place on the tray, `turn` how far turned; the tray: `hug` how far it's still against them (1) or out flat (0), `lift`
 * how far raised from their waist to over the table's top.
 */
export interface PlateLift { up: number; down: number; over: number; turn: number; hug: number; lift: number }

const at = (k: number, from: number, to: number) => { const c = Math.min(1, Math.max(0, (k - from) / (to - from))); return c * c * (3 - 2 * c) }

/** how high over the table's top the plate's lifted (the bar's metres): over the tray's far rim as that comes up and out under it */
export const PLATE_OVER = 0.195

export function plateLift(k: number, out: PlateLift = { up: 0, down: 0, over: 0, turn: 0, hug: 1, lift: 0 }): PlateLift {
  out.up = at(k, 0, 0.36)
  out.turn = at(k, 0, 0.32)
  out.over = at(k, 0.38, 0.97)
  out.hug = 1 - at(k, 0.36, 0.64)
  // (raised part of the way as it's still upright, so its near half's over the table's edge as it's laid down)
  out.lift = 0.28 * at(k, 0.05, 0.46) + 0.72 * at(k, 0.36, 0.64)
  out.down = at(k, 0.64, 1)
  return out
}
