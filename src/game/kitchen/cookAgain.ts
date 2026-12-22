// What the kitchen does about a customer's food burnt and thrown away (item 1837: 「丟掉重烤」 the chef said, and nothing ever was: whoever had ordered
// it sat on till they gave up, and a takeaway with it was never done, its customer still there as the staff went home): another's made for them, in its
// old place in line; and with nothing left to make it of, it's off what they ordered, their money for it back.

/** whether another `id` has to be made, one of them thrown away: more of it still owed to those here (`owed`) than there's coming for them (`coming`: in the
 * store, on the board, on the fire, or cooked and kept warm with nobody's name on it). None, and whoever ordered it has gone */
export const cookAgain = (id: string, owed: Readonly<Record<string, number>>, coming: Readonly<Record<string, number>>) => (owed[id] ?? 0) > (coming[id] ?? 0)

/** what someone ordered, but one of `id`: there's none left to make it of */
export function without(orders: readonly string[], id: string): string[] {
  const i = orders.lastIndexOf(id)
  return i < 0 ? [...orders] : orders.filter((_, k) => k !== i)
}
/** whether there's nothing left of what they ordered to take away: a cup of soup on its own isn't an order */
export const nothingLeft = (orders: readonly string[]) => orders.every((id) => id === 'MisoSoup')
