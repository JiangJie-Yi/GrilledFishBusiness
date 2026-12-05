/**
 * What the larder's crates and basket on the floor before the sacks hold (blender/produce.py's VegCrate, VegCrate2 and VegBasket): each of the
 * model's kinds of vegetable and the stock it shows, as many as there's stock for (item 262); null, a kind that isn't on the menu (the
 * basket's cabbage, napa, broccoli, radishes, zucchini), there while the larder has anything at all. Only what's kept at room temperature
 * (data/storage): item 1193, the corn here in its husk; item 1196, the owner's 「根菜木箱的冷藏蔬菜也改成對上庫存」: the carrots, daikon and
 * leeks are kept chilled, so they're shown in the cook table's fridge (KitchenStores' CubbyStock), where the cooks fetch them (chefFlow's
 * storeOf), not in the crate of roots, which holds the burdock.
 */
export const VEG_STOCK: Record<string, string | null> = {
  Tomato: 'Tomato', Paprika: 'Paprika', Eggplant: 'Eggplant', Piman: 'Piman', Corn: 'GrilledCorn',
  Gobo: 'Gobo',
  Cucumber: 'Cucumber', Zucchini: null, Napa: null, Cabbage: null, Broccoli: null, Radish: null,
}
