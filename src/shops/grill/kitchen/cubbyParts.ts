// (item 1379) What each thing in the two fridges under the cook table is in the stock (KitchenStores' CubbyStock draws them by it), on its
// own so the second cook's walk (roasting/crew) finds what he reaches in to without the stores' components
/**
 * What each thing in the two fridges is in the stock (item 275, the owner's, 2026-11-17: 「這個遊戲是模擬真實世界，不是亂塞些模型的」; with 274's
 * 「調料...跟庫存的對不上」): each shown by its own stock, where they all went at once by whether there was any of anything (items 182, 199). Its
 * stock (or either of two: the crate both roots are in), and where there are several of one (bottles, tins, lemons, sausages, tofu...)
 * which of them it is, its name's number: as many shown as there's stock for (game/pantry's unitsShown), what holds them there while any of
 * them is. Each heap's pieces are numbered as they fell into it (blender/cubbystock.py, items 1824 and 1831): the last on top, the first gone.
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
  // (item 1196, the owner's 「根菜木箱的冷藏蔬菜也改成對上庫存」: the roots kept chilled (data/storage), a crate of them, the daikon at its back;
  // the corn that stood there before is at room temperature, in its husk by the sacks (item 1193, 「玉米不該在冷藏區，應該是長溫，可放在木箱」))
  { re: /^StockCarrot(\d)$/, ids: ['Carrot'], counted: true },
  { re: /^StockDaikon(\d)$/, ids: ['Daikon'], counted: true },
  { re: /^StockRootTray$/, ids: ['Carrot', 'Daikon'] },
  { re: /^StockShiitake(\d)$/, ids: ['GrilledShiitake'], counted: true },
  { re: /^StockEringi(\d)$/, ids: ['KingOyster'], counted: true },
  { re: /^StockMushroomBox$/, ids: ['GrilledShiitake', 'KingOyster'] },
  // (a bundle's tape comes and goes with the last of those it holds (item 1196): round one leek alone it hung loose, a ring three leeks wide)
  { re: /^StockAspara(?:gus|Tie)(\d)$/, ids: ['Asparagus'], counted: true },
  { re: /^StockLeek(?:Tie)?(\d)$/, ids: ['Negi'], counted: true },
  { re: /^StockShishito(\d)$/, ids: ['Shishito'], counted: true },
  { re: /^StockShishitoBasket$/, ids: ['Shishito'] },
  { re: /^StockOkra(\d)$/, ids: ['Okra'], counted: true },
  { re: /^StockOkraBasket$/, ids: ['Okra'] },
  // (item 1665, the owner's 「不叫蝦串…他是食材」: cut and ready for their sticks on their trays, not the skewers they're made into; three trays
  // of ready skewers stood here before)
  { re: /^StockChicken(\d)$/, ids: ['Yakitori'], counted: true },
  { re: /^StockTrayChicken$/, ids: ['Yakitori'] },
  { re: /^StockPork(\d)$/, ids: ['PorkBelly'], counted: true },
  { re: /^StockTrayPork$/, ids: ['PorkBelly'] },
  { re: /^StockSausage(\d)$/, ids: ['Sausage'], counted: true },
  { re: /^StockTraySausage$/, ids: ['Sausage'] },
  { re: /^StockCake(\d)$/, ids: ['BloodCake'], counted: true },
  { re: /^StockTrayCake$/, ids: ['BloodCake'] },
  { re: /^StockMochi(\d)$/, ids: ['NetMochi'], counted: true },
  { re: /^StockTrayMochi$/, ids: ['NetMochi'] },
  // (the cold tofu's and the pickles' own, kept chilled and shown nowhere before. Item 1896, the owner's 「我發現飯糰冰冰箱?」: two plates of rice
  // balls stood here; their rice is kept at room temperature, in its sacks, and they're shaped as they're wanted, warm from the pot)
  { re: /^StockTofu(\d)$/, ids: ['Hiyayakko'], counted: true },
  { re: /^StockTrayTofu$/, ids: ['Hiyayakko'] },
  { re: /^StockTakuan(\d)$/, ids: ['Tsukemono'], counted: true },
  { re: /^StockTrayTakuan$/, ids: ['Tsukemono'] },
]
/** (item 1379) the parts of the cupboards' stock that show a food (their names' patterns), the dish or tray they're on first: what the second
 * cook reaches in to for it (roasting/crew's cubbySpot) */
export const cubbyPartsOf = (id: string) =>
  [...CUBBY_PARTS.filter((e) => !e.counted && e.ids.includes(id)), ...CUBBY_PARTS.filter((e) => e.counted && e.ids.includes(id))].map((e) => e.re)
