// The genkan's step, one at a time (item 414, found by the crowd audit, 2026-11-20: two customers who'd come in together, or got up and gone
// together, stood at the step in each other as they changed their shoes; and those on their way in to the bench walked into whoever stood
// there putting theirs on. The crowd's stepping aside was no help: no room abreast in the genkan's narrow way, the shoe cupboard one side and
// the stools the other, and two standing still aren't put one behind the other as two walking the same way are). As at a real genkan's
// narrow step: one there changing their shoes, the rest in line, a body's length apart, each moving up as the one ahead steps on. Pure: the
// shop gives each customer's walk (how far along their way, where their stop at the step is on it, how far on they let it go) and holds them
// while this says they wait.

/**
 * How long one's been held on their walk (`hold`), a frame on: held the frame before (waitsForStep; the line for the till), all of what this one's
 * moved them on (`went`, seconds), so they stand right where they were. (item 1431: the frame before's own time was taken back, and one longer or shorter
 * than it had them on or back by the difference: in line at the genkan's edge they were shaken to and fro, up on it and down, walking on the spot)
 */
export const holdOn = (hold: number | undefined, went: number) => (hold ?? 0) + went

/** who has the step (a customer's id, -1 no one) and the frame they were last seen with it; this frame; those waiting for it in turn, and
 * the frame each was last seen (one not walked a frame, gone from the shop's list, is out of it); (item 1495) those of them going out, down from the room;
 * (item 1511) those of them coming in still out at the sliding door, not yet past their stop at it */
export type StepTurn = { by: number; tick: number; now: number; line: number[]; seen: Map<number, number>; out: Set<number>; door: Set<number> }

export const newStepTurn = (): StepTurn => ({ by: -1, tick: 0, now: 0, line: [], seen: new Map(), out: new Set(), door: new Set() })

/** a new frame (before the customers are walked in it): one who had the step, or was waiting for it, and wasn't walked the frame before (gone
 * from the shop's list: sent away, out of the door, the shop shut) no longer has it, or their place in the line */
export function stepFrame(t: StepTurn) {
  t.now++
  if (t.by >= 0 && t.tick < t.now - 1) t.by = -1
  for (let i = t.line.length - 1; i >= 0; i--) {
    const id = t.line[i]
    if ((t.seen.get(id) ?? -1) < t.now - 1) { t.seen.delete(id); t.out.delete(id); t.door.delete(id); t.line.splice(i, 1) }
  }
}

/** (item 1462) how far short of their stop at the sliding door the second in line and on wait, coming in: their hand not on it yet */
const DOOR_SHORT = 0.12
/** how far back from the step one `d` along their way waits with `k` others before them: a body's length (`gap`) for each. `door`: coming in, how far back from it their stop at
 * the sliding door is: still out there, they wait out there, not in its way (item 1462: the second and on stood just in from it, those going out went through them), a body's
 * length further out for each before them waiting out there too (`t.door`); past it as another came to the line before them, where they'd have stood. (item 1511: the first in
 * line too: they'd come in and wait a body's length short of the step, in the genkan by the cupboard, where the one on the step walks over to their cubby and back (its
 * stand 0.05 to 0.12 from them, a body's 0.38 wide): they wait at the door, the genkan the one changing their shoes', and come in when it's theirs) */
const backOf = (t: StepTurn, k: number, d: number, at: number, gap: number, door: number) => {
  if (!(door > 0 && d <= at - door + 1e-6)) return gap * (k + 1)
  let n = 0
  for (let i = 0; i < k && i < t.line.length; i++) if (t.door.has(t.line[i])) n++
  return door + DOOR_SHORT + gap * n
}
/** (item 1495) how many of the first `k` in its line one `same` (down from the room for their shoes, first in line for the till, or in that line on their way to
 * where it waits up in the room: waitsForStep's `first`, `own`) waits back from it for: those
 * going out, down from the room, as they are; not one coming in, waiting the far side of it by the cupboard (behind them they stood a body's length further up in
 * the room, on the way from the step to the seats between the bench and the bar: those coming in walked through them, the till meanwhile free) */
const backFor = (t: StepTurn, k: number, same: boolean) => {
  if (!same) return k
  let n = 0
  for (let i = 0; i < k && i < t.line.length; i++) if (t.out.has(t.line[i])) n++
  return n
}
/** (item 1462) how far along their way one coming up to it will stop, as things stand: at it, or in line for it (those stepping aside for them see them on as far as that);
 * `first` (item 1495): the first in line for the till, down for their shoes (waitsForStep's) */
export function stepStop(t: StepTurn, id: number, d: number, at: number, gap: number, door = 0, first = false, own = false) {
  const k = t.line.indexOf(id), ahead = k < 0 ? (first ? Math.min(1, t.line.length) : t.line.length) : k
  return t.by === id || (t.by < 0 && ahead === 0) ? at : at - backOf(t, backFor(t, ahead, first || own), d, at, gap, door)
}

/**
 * Whether customer `id`, `d` along their way (their walk as it stands, any stops before the step taken out), their stop at the step `at`
 * along it, waits this frame. The first within `gap` of it with no one on it and no one ahead of them in line takes it, and has it till
 * they're `until` along (past their stop: up into the room, or on their way out), or gone back out of the way to it. Anyone else coming up to
 * it joins the line and waits a body's length (`gap`) back from it for each one ahead of them, along their own way: the first `gap` back,
 * the next twice that, moving up as the line does (`door`: backOf's). `first` (item 1495): one coming down from the room for their shoes to
 * pay at the till, its line kept up there till it's about to be free (game/guests/tillQueue): next after the first in line (stood down in the
 * genkan for it, a body's length from it, by the cupboard: not kept there through another's turn), before those waiting out at the door (their
 * time at the till's reckoned from when they'll be down; behind all those, the till stood empty a step's turn or more each), a body's length back from it
 * for each going out before them (backFor), not one coming in. `out` (item 1495): one going out, down from the room. `own`: one going out in the
 * till's line, on their way to where it waits up in the room: as `first`, back from it only for those going out before them (behind one coming in
 * they stood a body's length further in, though nobody of theirs was before them there).
 */
export function waitsForStep(t: StepTurn, id: number, d: number, at: number, until: number, gap: number, door = 0, first = false, out = false, own = false): boolean {
  if (t.by === id && (d >= until || d < at - gap - 0.05)) t.by = -1
  if (t.by === id) { t.tick = t.now; return false }
  let k = t.line.indexOf(id)
  if (first && k > 1) { t.line.splice(k, 1); t.line.splice(1, 0, id); k = 1 }
  // (where they'd join it: at its back, or `first`, next after the first in it)
  const joins = first ? Math.min(1, t.line.length) : t.line.length
  // (past it, or not yet up to the back of the line: not waiting, and out of the line if they were in it)
  if (d >= until || (k < 0 && d < at - backOf(t, backFor(t, joins, first || own), d, at, gap, door))) {
    if (k >= 0) { t.line.splice(k, 1); t.seen.delete(id); t.out.delete(id); t.door.delete(id) }
    return false
  }
  // (item 1511: in line, still out at the sliding door or come in past it)
  if (door > 0 && d <= at - door + 1e-6) t.door.add(id); else t.door.delete(id)
  // (no one on it, and no one ahead of them: theirs once they're within a body's length of it)
  if (t.by < 0 && (k === 0 || (k < 0 && t.line.length === 0))) {
    if (d < at - gap) { if (k === 0) t.seen.set(id, t.now); return false }
    if (k === 0) t.line.shift()
    t.seen.delete(id); t.out.delete(id); t.door.delete(id)
    t.by = id; t.tick = t.now
    return false
  }
  if (k < 0) { t.line.splice(joins, 0, id); k = joins }
  if (out) t.out.add(id)
  t.seen.set(id, t.now)
  return d >= at - backOf(t, backFor(t, k, first || own), d, at, gap, door)
}
