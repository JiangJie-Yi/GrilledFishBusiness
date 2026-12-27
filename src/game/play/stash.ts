// (item 2013, taken out of game/play/treasures as the safe came to lie the same) Things lying on a box's squares, each taking so many across and down: where
// one goes, which two change places, and the first room there is for one. The treasure chest's things and the safe's money lie by these.

/** a box's squares: twelve across, seven down */
export const STASH_COLS = 12, STASH_ROWS = 7
/** where one lies: the square its top left corner's in, from the box's own */
export type Spot = readonly [x: number, y: number]
export type Size = readonly [w: number, h: number]

/** the rules for things known by `K`: how big each is, and those there are of `got` in their own order */
export function stashRules<K extends string, V extends { at?: Spot }>(sizeOf: (id: K) => Size, idsIn: (got: Partial<Record<K, V>>) => readonly K[]) {
  type Got = Partial<Record<K, V>>
  const inside = (id: K, [x, y]: Spot) => { const [w, h] = sizeOf(id); return x >= 0 && y >= 0 && x + w <= STASH_COLS && y + h <= STASH_ROWS }
  const meet = (a: K, [ax, ay]: Spot, b: K, [bx, by]: Spot) => {
    const [aw, ah] = sizeOf(a), [bw, bh] = sizeOf(b)
    return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah
  }
  /** those under `id` laid at `at` */
  const under = (got: Got, id: K, at: Spot) => idsIn(got).filter((o) => o !== id && got[o]!.at && meet(id, at, o, got[o]!.at!))
  /** one laid somewhere else in the box: as it all lies then; on another (one alone, and room for that where this was), the two change places; null, it
   * doesn't go there */
  const laid = (got: Got, id: K, at: Spot): Got | null => {
    const mine = got[id]
    if (!mine || !inside(id, at)) return null
    const there = under(got, id, at), next: Got = { ...got, [id]: { ...mine, at } }
    if (!there.length) return next
    if (there.length > 1 || !mine.at) return null
    const [o] = there, back = mine.at
    if (!inside(o, back) || meet(id, at, o, back) || under(next, o, back).length) return null
    return { ...next, [o]: { ...got[o]!, at: back } }
  }
  /** the first place there's room for one, a column at a time from the left */
  const roomFor = (got: Got, id: K): Spot | null => {
    for (let x = 0; x < STASH_COLS; x++) for (let y = 0; y < STASH_ROWS; y++) if (inside(id, [x, y]) && !under(got, id, [x, y]).length) return [x, y]
    return null
  }
  return { inside, under, laid, roomFor }
}
