// What customers go for (item 1594, the owner's 「我發現都沒人點烤地瓜跟馬鈴薯?」). A customer's pick off the menu is drawn by each dish's
// pull (game/kitchen/orderPick's pickOrders): an ordinary dish 1; the shop's grilled fish, what people come into a 焼き魚 shop for, the most;
// the baked sweet potato and the potato (焼き芋, じゃがバター), an izakaya's standards, more than an ordinary vegetable but never more than the
// fish. Every dish was drawn alike before, the fish no more than a cucumber.
// And the standards a kitchen keeps on its menu: put up first, one dish each, when the cooks make a menu, and by the manager before opening
// while the menu has room (game/kitchen/menuMix's standardsFirst, standardsDue). The menu-maker took the vegetables' five places by how well
// their seasonings suit them (game/kitchen/taste's PAIRING), the aubergine, the daikon, the leek and the shiitake first: the potatoes were on
// 15% of the menus it made, and a menu once made was kept as it was, so most shops never had them to order.
import { FISH } from './foodKinds'

/** how much a dish draws a customer's pick, by its food's id (an ordinary dish 1) */
export const PULL: Readonly<Record<string, number>> = { ...Object.fromEntries(FISH.map((id) => [id, 1.3])), SweetPotato: 1.2, Potato: 1.2 }
export const pullOf = (id: string) => PULL[id] ?? 1
/** (item 1965) how many times over each fish draws one sat at the bar who's none ordered yet (game/kitchen/orderPick's mainPull) */
export const MAIN_PULL = 4
/** the foods a kitchen keeps a dish of on its menu, in the order they're put up */
export const STANDARDS: readonly string[] = ['SweetPotato', 'Potato']
