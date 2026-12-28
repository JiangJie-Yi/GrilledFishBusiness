/**
 * (item 2024) The places on the grill's net (data/menu's `netSpots`): what's toasted on it takes one of the first of them each; what takes the whole of the net (`netWhole`: the split
 * lobster, its two halves side by side) lies on its middle, the last of them, by itself: only once the net's clear, and nothing else goes on till it's off it.
 *
 * `taken`: those held now; `n`: how many there are, the middle the last of them. The place for the next, or -1 while it has to wait (first ordered, first on: Roasting asks for one
 * after another in that order, and stops at the first that can't, so the lobster isn't passed by for the rice balls ordered after it).
 */
export function netFree(taken: ReadonlySet<number>, n: number, whole: boolean): number {
  const middle = n - 1
  if (taken.has(middle)) return -1
  if (whole) return taken.size ? -1 : middle
  for (let k = 0; k < middle; k++) if (!taken.has(k)) return k
  return -1
}
