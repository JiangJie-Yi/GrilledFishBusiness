import { drinksAlcohol } from '@/data/guests'
import { isStrong } from './leftovers'

/**
 * (item 1849) Whether customer `id` is sold drink `d`: nothing with alcohol in it to a child, a pupil or whoever's driving, whatever's left (data/guests' drinksAlcohol, as
 * the shop's own sake goes by). With every one of the children's drinks sold out, a small child had a bottle of beer out of the fridge: "whatever there is", below, was
 * just that
 */
export const soldTo = (id: number, d: string) => drinksAlcohol(id) || !isStrong(d)

/**
 * (item 1725, the owner's 「冰箱是空的，但是客人拿的到?」) what a customer who wants a drink goes to the fridges for, as they stand: the one
 * they'd choose (`prefer`) if there's one there; else another of their own kind's (`own`, from just after it on, round); else whatever there
 * is (`all`, in its order); none anywhere, null: they don't get up for nothing. `have`: how many of a drink stand where they'd look for it.
 */
export const drinkPick = <T extends string>(prefer: T, own: readonly T[], all: readonly T[], have: (id: T) => number): T | null => {
  if (have(prefer) > 0) return prefer
  const at = own.indexOf(prefer)
  for (let i = 1; i <= own.length; i++) {
    const id = own[(Math.max(at, 0) + i) % own.length]
    if (have(id) > 0) return id
  }
  return all.find((id) => have(id) > 0) ?? null
}
