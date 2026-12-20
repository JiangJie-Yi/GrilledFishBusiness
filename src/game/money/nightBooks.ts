// (item 1738) A night's books in outline, for balancing the shop to Osaka's prices (the owner's 「原物料及價位需要按照大阪那邊的價位」; the
// target, the Origin window's: a Tenma izakaya's bill about ¥3,000 to ¥4,000 a head, food about 30%, labour about 30%, rent about 10%; a
// normal full night a little made, a quiet one a little lost). Pure: what the counter's places take over a night at a bill a head, less
// what it was made of, the crew's pay, the day's rent and the card company's cut.
import { CARD_FEE, RENT_PER_DAY } from '@/data/osaka'

export type NightPlan = {
  /** places at the bar, and how many times each is sat at over the night */
  seats: number; turns: number
  /** NT$ a head, and what that was made of (bought in) */
  check: number; food: number
  /** each one of the crew on the night: NT$ an hour, and the hours */
  crew: readonly { wage: number; hours: number }[]
  /** the day's rent (data/osaka's RENT_PER_DAY), the gas, water and power (game/utilities, about NT$200 a night) */
  rent?: number; utility?: number
  /** how much of the takings is paid by card (the card company keeps CARD_FEE of it) */
  byCard?: number
}

export type NightBooks = { guests: number; revenue: number; food: number; labour: number; rent: number; other: number; net: number }

export function nightBooks(p: NightPlan): NightBooks {
  const guests = p.seats * p.turns
  const revenue = guests * p.check, food = guests * p.food
  const labour = p.crew.reduce((n, c) => n + c.wage * c.hours, 0)
  const rent = p.rent ?? RENT_PER_DAY
  const other = (p.utility ?? 200) + revenue * (p.byCard ?? 0.5) * CARD_FEE
  return { guests, revenue, food, labour, rent, other, net: revenue - food - labour - rent - other }
}
