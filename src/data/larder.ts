/**
 * What the larder's crates and basket on the floor before the sacks hold (blender/produce.py's VegCrate, VegCrate2 and VegBasket): each of the
 * model's kinds of vegetable and the stock it shows, as many as there's stock for (item 262); null, a kind that isn't on the menu (the
 * basket's cabbage, napa, broccoli, radishes, zucchini), there while the larder has anything at all. Only what's kept at room temperature
 * (data/storage): item 1193, the corn here in its husk; item 1196, the owner's 「根菜木箱的冷藏蔬菜也改成對上庫存」: the carrots, daikon and
 * leeks are kept chilled, so they're shown in the cook table's fridge (KitchenStores' CubbyStock), where the cooks fetch them (chefFlow's
 * storeOf), not in the crate beside the burdock.
 */
export const VEG_STOCK: Record<string, string | null> = {
  Tomato: 'Tomato', Paprika: 'Paprika', Eggplant: 'Eggplant', Piman: 'Piman', Corn: 'GrilledCorn',
  Gobo: 'Gobo',
  Cucumber: 'Cucumber', Zucchini: null, Napa: null, Cabbage: null, Broccoli: null, Radish: null,
}

/**
 * (item 1379, the owner's 「檢查一下實際營業時，會不會翻冰箱、根莖蔬菜區拿食材，這點很重要，要有實際感。」) which of the three each of the
 * model's kinds of vegetable is in (blender/produce.py's bins(<container>, ...)): the summer vegetables' crate (VegCrate), the corn's and the
 * burdock's (VegCrate2) or the wicker basket (VegBasket). The cook goes to the one what he's fetching is in: he took the corn, the tomatoes, the
 * aubergines, the peppers and the burdock out of the basket, which has none of them. (Item 1834, the owner's 「請做得飽滿一些」: the corn beside
 * the burdock, both of them long, and the other four a quarter of the first crate each: heaped, five kinds in one ran into each other.)
 */
export const VEG_IN: Record<string, 'VegCrate' | 'VegCrate2' | 'VegBasket'> = {
  Tomato: 'VegCrate', Paprika: 'VegCrate', Eggplant: 'VegCrate', Piman: 'VegCrate',
  Corn: 'VegCrate2', Gobo: 'VegCrate2',
  Cucumber: 'VegBasket', Zucchini: 'VegBasket', Napa: 'VegBasket', Cabbage: 'VegBasket', Broccoli: 'VegBasket', Radish: 'VegBasket',
}
/** (item 1379) what's in the three open sacks, in their order (KitchenStores' PILES and its produce-sack-0 to 2): he takes the onions out
 * of the onions' sack, not out of whichever sack's nearest */
export const SACKS = ['Potato', 'SweetPotato', 'Onion'] as const
