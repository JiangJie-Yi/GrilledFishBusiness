// (item 1992, the owner's 「員工有機會也會喝飲料，會記載這上，除非老闆說會請」) One of the staff having a drink out of the shop's fridges, in a quiet moment with the doors open or
// after their night's work (game/service/selfDrink): put down on their own account at what it cost the shop, and off that day's pay (their card shows it, game/staff/
// attendance). Unless the owner says it's on him: then it's the shop's own use, as his own are, and they're a little fonder of him for it.

/** what one's put down at: what it cost the shop, in whole dollars */
export const tabPrice = (cost: number) => Math.max(1, Math.round(cost))
/** an account as it stands today: how many drinks, and what they come to (NT$) */
export type Tab = { tabs?: number; tab?: number }
export const onTab = (p: Tab, price: number) => { p.tabs = (p.tabs ?? 0) + 1; p.tab = (p.tab ?? 0) + price }
/** the owner's treat after all: the whole of today's off it; what that came to */
export function offTab(p: Tab): number { const sum = p.tab ?? 0; p.tab = p.tabs = undefined; return sum }

/** whether there's time, with the doors open, for one of the floor's to have one: nobody waiting for a seat, and no more customers sat than the others of them (`others`) can see
 * to: half the seats' worth, or with no one else on the floor two */
export const quietFor = (q: { sat: number; seats: number; bench: number; others: number }) => q.bench === 0 && q.sat <= (q.others > 0 ? Math.floor(q.seats / 2) : 2)
/** whether the owner, there to see it, says it's on him of his own accord (`roll`, 0..1): one in five; a good night for the till, or them worn out, likelier */
export const treatsThem = (roll: number, n: { good: boolean; worn: boolean }) => roll < 0.2 + (n.good ? 0.25 : 0) + (n.worn ? 0.2 : 0)
