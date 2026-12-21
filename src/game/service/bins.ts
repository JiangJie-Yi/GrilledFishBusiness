/**
 * The two bins by the sink (item 208, the owner's, 2026-11-16: 「垃圾桶及資源回收桶不好看，然後它們也得運作」): what's cleared off the
 * customers' places goes into them as the plates go into the sink: the bamboo sticks, the fish's bones, the crumpled tissues, the place's
 * used paper and a drink's paper pack into the rubbish bin; the empty bottles and cans into the recycling bin, each counted by what it is
 * (item 1178, the owner's 「也要有服務員打掃完，收完桌面候，有垃圾的部份丟到場內垃圾桶。然後到快要滿或者滿了再由倉儲丟到外面。(記得分類)」:
 * PET bottles, cans and glass bottles, the three bins out at the front). Each fills by what goes in (of 1: its bag full); once it's
 * EMPTY_AT full the stock keeper ties up its bag and carries it out of the front door: the rubbish into the dumpster, the recycling sorted
 * into the three bins by what each thing is (sortOut); then a new bag in. A full one takes more heaped up (pressed down), no more than
 * OVER; what's in them at the night's end is put out after closing (the next day starts with them empty).
 * Item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」: a third, the food bin in front of the recycling one, for what's left on the
 * plates to be eaten no more (a customer who couldn't finish: game/guests/leftovers) and the garnish left on them; sorted as Taiwan sorts a
 * kitchen's waste (環境部 and the cities' 環保局: 廚餘 the food itself, drained; 一般垃圾 the bamboo sticks, used tissues and the fish's bones
 * (新北's list puts bones and hard shells out of the food waste); 資源回收 the bottles and cans). Its bag goes out on its own, into the
 * food-waste drum before the shop (bagGoes), never into the dumpster with the rest; it's the first emptied, and the one taken out as the
 * shop shuts (game/service/closeUp's binAtClose): left overnight it smells and draws the pests.
 */
export type BinKind = 'rubbish' | 'recycle' | 'food'
/** (item 1178) the recycling by the bin it goes in out at the front: PET and other plastic bottles, cans, glass bottles */
export type Recyclable = 'pet' | 'can' | 'glass'
/** how full each is (of 1), and the recycling one's things by what they are (each counted: they're sorted into the bins outside) */
export type Bins = { rubbish: number; recycle: number; food: number; cans: number; pet: number; glass: number }
/** how much of its bin each thing takes (of 1: a 45-litre bag; a stick next to nothing, a whole fish's bones a good handful, a place's paper
 * or a tissue a little, a drink's paper pack a little more; a PET bottle more than a can, a glass bottle the most). (Item 1553) the food
 * bin's, of its own smaller bag (a 20-litre one): a quarter of a dish left on a plate (`scrap`, so a plate with half its fish left is two),
 * a plate's garnish left on it (the shiso leaf and the ginger, the lemon) a pinch: it fills about once on a busy night. (Item 1792) A paper
 * cup of water from the dispenser, taken back to a place and cleared with the plates (squashed), into the recycling: a paper cup's a
 * 紙容器, recycled in Taiwan, and it's held only water */
export const TAKES = { stick: 0.004, bone: 0.03, tissue: 0.012, paper: 0.01, pack: 0.02, can: 0.035, pet: 0.05, glass: 0.07, scrap: 0.02, garnish: 0.005, cup: 0.008 } as const
export type Waste = keyof typeof TAKES
/** which bin a thing goes in (item 1553: the food left on a plate and its garnish in the food bin) */
export const binOf = (w: Waste): BinKind => (w === 'can' || w === 'pet' || w === 'glass' || w === 'cup' ? 'recycle' : w === 'scrap' || w === 'garnish' ? 'food' : 'rubbish')
/** a bin's gone to once it's this full */
export const EMPTY_AT = 0.85
/** as full as a bin gets, heaped and pressed down */
export const OVER = 1.1
export const emptyBins = (): Bins => ({ rubbish: 0, recycle: 0, food: 0, cans: 0, pet: 0, glass: 0 })
/** `n` of a thing put in its bin */
export function toss(b: Bins, w: Waste, n = 1): Bins {
  if (n <= 0) return b
  const k = binOf(w)
  const next = { ...b, [k]: Math.min(OVER, b[k] + TAKES[w] * n) }
  if (w === 'can') next.cans += n
  if (w === 'pet') next.pet += n
  if (w === 'glass') next.glass += n
  return next
}
/** whether a bin wants emptying */
export const wantsEmptying = (b: Bins, k: BinKind) => b[k] >= EMPTY_AT
/** a bin's bag taken out and a new one put in */
export const bagOut = (b: Bins, k: BinKind): Bins => (k === 'rubbish' ? { ...b, rubbish: 0 } : k === 'food' ? { ...b, food: 0 } : { ...b, recycle: 0, cans: 0, pet: 0, glass: 0 })
/**
 * Where a bin's full bag goes (item 1178): out of the front door to the bins at the shop's front: the rubbish into the dumpster, the
 * recycling to the three recycling bins, sorted there (sortOut). Never through the staff door and up the stair (item 318, the owner's
 * 「我發現營業時，有人跑去開員工專用門」), and no longer stowed under the sink till closing (it was, while customers were about). (Item 1553)
 * the food bin's into the food-waste drum by the recycling bins (廚餘回收桶), on its own
 */
export const bagGoes = (k: BinKind): 'dumpster' | 'recycling' | 'foodDrum' => (k === 'rubbish' ? 'dumpster' : k === 'food' ? 'foodDrum' : 'recycling')
/** (item 1178) a recycling bag's things sorted into the bins outside, each bin with how many go in it; those with none left out */
export const sortOut = (b: Pick<Bins, 'cans' | 'pet' | 'glass'>): { into: Recyclable; n: number }[] =>
  ([['pet', b.pet], ['can', b.cans], ['glass', b.glass]] as const).filter(([, n]) => n > 0).map(([into, n]) => ({ into, n }))
/** the bin that wants emptying first (the fuller), or none; (item 1553) the food bin before either: it smells */
export const binToEmpty = (b: Bins): BinKind | null => {
  if (wantsEmptying(b, 'food')) return 'food'
  const r = wantsEmptying(b, 'rubbish'), c = wantsEmptying(b, 'recycle')
  if (r && c) return b.rubbish >= b.recycle ? 'rubbish' : 'recycle'
  return r ? 'rubbish' : c ? 'recycle' : null
}
