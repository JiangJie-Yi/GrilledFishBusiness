// (item 1379) What each thing in the two fridges under the cook table is in the stock (KitchenStores' CubbyStock draws them by it), on its
// own so the second cook's walk (roasting/crew) finds what he reaches in to without the stores' components
/**
 * What each thing in the two fridges is in the stock (item 275, the owner's, 2026-11-17: 「這個遊戲是模擬真實世界，不是亂塞些模型的」; with 274's
 * 「調料...跟庫存的對不上」): each shown by its own stock, where they all went at once by whether there was any of anything (items 182, 199). Its
 * stock (or either of two: the box both mushrooms are in), and where there are several of one (bottles, tins, lemons, cobs, skewers, rice
 * balls...) which of them it is, its name's number: as many shown as there's stock for (game/pantry's unitsShown), what holds them there
 * while any of them is.
 */
export const CUBBY_PARTS: { re: RegExp; ids: string[]; counted?: true }[] = [
  { re: /^StockBottle(?:Label)?(\d)$/, ids: ['season:soy'], counted: true },
  { re: /^StockPickle/, ids: ['season:soy'] },
  { re: /^StockMiso/, ids: ['season:miso'] },
  { re: /^StockMilkTin(\d)$/, ids: ['season:milk'], counted: true },
  { re: /^StockWasabi/, ids: ['season:wasabi'] },
  { re: /^StockYuzu/, ids: ['season:yuzu'] },
  { re: /^StockLemon(\d)$/, ids: ['season:lemon'], counted: true },
  { re: /^StockLemonDish$/, ids: ['season:lemon'] },
  // (item 1193, the owner's 「玉米不該在冷藏區，應該是長溫，可放在木箱」: the corn's kept at room temperature now, in its husk in the summer
  // vegetables' crate by the sacks (VegCrate2's Corn). Item 1196, the owner's 「根菜木箱的冷藏蔬菜也改成對上庫存」: where its crate stood, the
  // roots kept chilled (data/storage), as there's stock for them: six carrots and two of the three daikon on a tray (the first daikon the one
  // at the front of the floor); not in the larder's crate of roots any more, that's all burdock)
  { re: /^StockCarrot(?:Top)?(\d)$/, ids: ['Carrot'], counted: true },
  { re: /^StockRootTray$/, ids: ['Carrot', 'Daikon'] },
  { re: /^StockShiitake(?:Stem)?(\d)$/, ids: ['GrilledShiitake'], counted: true },
  { re: /^StockEringi(\d)$/, ids: ['KingOyster'], counted: true },
  { re: /^StockMushroomBox$/, ids: ['GrilledShiitake', 'KingOyster'] },
  { re: /^StockAsparagus(\d)$/, ids: ['Asparagus'], counted: true },
  { re: /^StockAsparaTie$/, ids: ['Asparagus'] },
  { re: /^StockShishito(\d)$/, ids: ['Shishito'], counted: true },
  { re: /^StockShishitoBasket$/, ids: ['Shishito'] },
  // (their twine with the second of them (item 1196): round one leek alone it hung loose, a ring three leeks wide)
  { re: /^StockLeek(?:Tie)?(\d)$/, ids: ['Negi'], counted: true },
  { re: /^StockDaikon(?:Root|Top)(\d)$/, ids: ['Daikon'], counted: true },
  // (the skewer trays: each tray its own meat, each of its four skewers one of them (its name's second number))
  { re: /^Stock(?:TraySkewer|Meat|Fat|Sausage)0(\d)/, ids: ['Yakitori'], counted: true },
  { re: /^StockSkewerTray0$/, ids: ['Yakitori'] },
  { re: /^Stock(?:TraySkewer|Meat|Fat|Sausage)1(\d)/, ids: ['PorkBelly'], counted: true },
  { re: /^StockSkewerTray1$/, ids: ['PorkBelly'] },
  { re: /^Stock(?:TraySkewer|Meat|Fat|Sausage)2(\d)/, ids: ['Sausage'], counted: true },
  { re: /^StockSkewerTray2$/, ids: ['Sausage'] },
  // (the rice balls made ready for the grill, from the rice, each in its sheet of nori)
  { re: /^Stock(?:Onigiri|Nori)(\d)$/, ids: ['Onigiri'], counted: true },
  { re: /^StockOnigiriPlate$/, ids: ['Onigiri'] },
]
/** (item 1379) the parts of the cupboards' stock that show a food (their names' patterns), the dish or tray they're on first: what the second
 * cook reaches in to for it (roasting/crew's cubbySpot) */
export const cubbyPartsOf = (id: string) =>
  [...CUBBY_PARTS.filter((e) => !e.counted && e.ids.includes(id)), ...CUBBY_PARTS.filter((e) => e.counted && e.ids.includes(id))].map((e) => e.re)
