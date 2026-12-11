// The line for the till on the way out (item 1495). The genkan's too small to queue in: the one paying at the till, the step where shoes are
// changed, the shoe cupboard with someone at their cubby, the takeaways waiting by the door, and the way through it from the door to the step,
// all within a body's width or two of each other. The first in line used to wait down in it, their shoes on, a body's length (QUEUE_GAP) back
// along their way from the till: 0.17 from the step and 0.14 from where one stands at the cubbies nearest it, in the way of everyone coming
// in to the step and going to those cubbies, and boxed in there by those who don't give way (the one at their cubby, the one paying).
// Now the line waits up in the room before the step, their shoes not on yet, a body's length back from it each, as those waiting for the step
// itself do. The first of it goes down for their shoes once the till will be free by the time they've got them on (the one paying's time
// left there, and the step's if someone else is on it or before them for it; a takeaway's turn at it, whose length can't be told, waited
// out up there till their bag's being handed over), and goes on up to it as it's free. Till it is, their shoes on, they wait at the step,
// theirs meanwhile: never down in the genkan short of the till, where the line stood. One on their way down
// already as it's taken, past where its first would wait, goes on down as one set off: stopped there, those up in the room behind them would
// walk through them going down (the shop has them first in it). Done while one's up there waiting for it (or on their way to where it
// waits), one sits on (the shop's ROOM_UP) till they've gone down for their shoes: the second in line stood a body's length further in, on
// the way from the step to the seats between the bench and the bar, and those coming in walked through them, the staff by them. Each waits
// a body's length back from the step for each before them still up in the room, not for those gone down (upAhead). (Sat on till they had gone down,
// the till stood empty while they came over from their seats: they get up as they're about to.) Pure: the shop gives each
// one going out's walk (in its own terms: the time at its stops counted in as so much of it) and how things stand at the till and the step,
// and holds them while this says so.

/** where one going out stops for the till as things stand (their walk's own terms), whether they wait there this frame, whether they've
 * set off down to the step for their shoes (kept from frame to frame: once off they don't stop again short of the step), and whether
 * they're in the line (up to their place in it, the till taken or others before them, or past it on their way down) */
export type TillWait = { stop: number; held: boolean; going: boolean; inLine: boolean }

/** what tillWait says: the same one each time, read it at once */
const WAIT: TillWait = { stop: 0, held: false, going: false, inLine: false }

/**
 * One going out, `raw` along their walk (the time stood at its stops counted in as so much of it): their stop at the genkan's step
 * (their shoes out of the cupboard and on) begins `shoeAt` along it and is `shoeHold` long, they're up at the till `payAt` along it.
 * `ahead`: how many are before them in the line; `up`: how many of those are still up in the room (waiting there for it, or on their way to
 * where it waits: upAhead), where they wait up there a body's length back from the step for each, and themselves. `taken`: whether the till's taken (someone paying at it, or about it). `freeIn`: in
 * how long it'll be free as far as can be told (seconds; Infinity, a turn at it whose length can't be told under way or next). `stepIn`:
 * in how long the step will be free, someone else on it (seconds; 0 if it's free). `v`: how far along their walk they go in a second;
 * `gap`: a body's length in a line; `going` as it was the frame before; `walking`: whether they were on their way the frame before, not
 * in the line nor stood waiting (for it or the step).
 */
export function tillWait(raw: number, shoeAt: number, shoeHold: number, payAt: number, ahead: number, up: number, taken: boolean, freeIn: number, stepIn: number,
  v: number, gap: number, going: boolean, walking: boolean): TillWait {
  const shod = shoeAt + shoeHold, inside = shoeAt - gap * (1 + up)
  WAIT.stop = payAt; WAIT.held = false; WAIT.going = going; WAIT.inLine = false
  // (nobody at it and nobody before them, or up at it already: straight on to it; down at the step, nobody up in the room's before them)
  if ((!taken && (ahead <= 0 || raw >= shoeAt)) || raw >= payAt) return WAIT
  WAIT.stop = shod; WAIT.inLine = true
  // (their shoes on, at the step, and it's still taken: they wait there)
  if (raw >= shod) { WAIT.held = true; return WAIT }
  // (at the step putting them on, or set off down to it for them: on to it)
  if (raw >= shoeAt || going) return WAIT
  // (on their way, not in the line yet, nobody in it before them, and past where its first waits up in the room: on down, as one set off. Stood
  // waiting (in it, or for the step), they're at their place: held the frame they came to it, a frame's walk past it, and kept there. Others in it
  // before them, gone down already: they're coming to where its first waits, and wait there behind them (the shop had them first, set off down)
  if (walking && ahead <= 0 && raw > shoeAt - gap) { WAIT.going = true; return WAIT }
  // (the first in line, at their place: down for their shoes once it'll be free by the time they've got them on)
  if (ahead <= 0 && raw >= inside && freeIn <= stepIn + (shod - raw) / v) { WAIT.going = true; return WAIT }
  // (or up in the room, a body's length back from the step for each before them still up there, themselves too, till then)
  WAIT.stop = inside; WAIT.held = raw >= inside; WAIT.inLine = raw >= inside
  return WAIT
}

/** how many of the first `n` in the till's line (`line`, in its order) are still up in the room (`room`: waiting there for it, or on their way to
 * where it waits, the frame before), for where the one after them waits up there */
export function upAhead(line: readonly number[], n: number, room: { has(id: number): boolean }): number {
  let up = 0
  for (let i = 0; i < n && i < line.length; i++) if (room.has(line[i])) up++
  return up
}
