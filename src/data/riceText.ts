// (item 2021) What's said of the shop's rice wherever it's seen: over a sack or the bin when it's pointed at, on an opened sack's card, on the stock's shelf. In the three languages, short enough
// to stand on one line (the owner's 「字不斷行、說明要短」); weights come in as they're shown (game/kitchen/riceKinds' weightSaid).
import type { Lang } from './i18n'
import { RICE_KINDS, type RiceDish, type RiceId } from './rice'

const of = (lang: Lang, zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)

/** what it goes in, by the short names there's room for */
const DISH: Record<RiceDish, Record<Lang, string>> = {
  Rice: { zh: '白飯', ja: '白飯', en: 'Rice' }, Onigiri: { zh: '飯糰', ja: 'おにぎり', en: 'Rice balls' },
  Omurice: { zh: '蛋包飯', ja: 'オムライス', en: 'Omurice' }, HandRoll: { zh: '手捲', ja: '手巻き', en: 'Hand rolls' },
}
/** what one's best for (all four of them: anything) */
export const riceBestFor = (id: RiceId, lang: Lang) => {
  const best = RICE_KINDS[id].best
  return best.length === Object.keys(DISH).length ? of(lang, '什麼都合', '何にでも合う', 'Anything') : best.map((d) => DISH[d][lang]).join(lang === 'en' ? ', ' : '、')
}

/** the one it is and where it's from: 「水鏡 滋賀」 */
const named = (id: RiceId, lang: Lang) => { const r = RICE_KINDS[id]; return of(lang, `${r.zh} ${r.from.zh}`, `${r.ja} ${r.from.ja}`, `${r.en}, ${r.from.en}`) }
/** over a sack: how much there is in it, or, not opened, how much it holds */
export const sackTitle = (id: RiceId, lang: Lang, left?: string) =>
  left === undefined ? `${named(id, lang)}${lang === 'en' ? ', ' : ' '}${RICE_KINDS[id].kg} kg` : of(lang, `${named(id, lang)} 剩 ${left}`, `${named(id, lang)} 残り ${left}`, `${named(id, lang)}, ${left} left`)
/** ... and what a click does, or why it doesn't */
export const SACK_HINTS = {
  open: { zh: '點一下打開', ja: 'クリックで開ける', en: 'Click to open' },
  look: { zh: '點一下看看', ja: 'クリックで見る', en: 'Click for a look' },
  two: { zh: '前面兩袋先用', ja: '手前の2袋を先に使う', en: 'Use up the two in front first' },
  busy: { zh: '正在倒進米桶', ja: '米びつに移している', en: 'Being poured into the bin' },
} as const

/** over the bin: which rice, how much of it, how many sacks by it aren't opened */
export const binHints = (id: RiceId, left: string | null, sewn: number, lang: Lang): string[] => [
  left === null ? of(lang, '桶裡沒有米了', '米びつは空', 'The bin’s empty') : of(lang, `${RICE_KINDS[id].zh} 剩 ${left}`, `${RICE_KINDS[id].ja} 残り ${left}`, `${RICE_KINDS[id].en}, ${left} left`),
  sewn ? of(lang, `旁邊 ${sewn} 袋沒開`, `未開封 ${sewn} 袋`, `${sewn} unopened sack${sewn === 1 ? '' : 's'}`) : of(lang, '沒有沒開的米袋', '未開封の袋なし', 'No unopened sacks'),
]
export const BIN_NAME = { zh: '白米桶', ja: '米びつ', en: 'Rice bin' } as const
export const BIN_HINT = { zh: '點一下看米的貨架', ja: 'クリックで米の棚を見る', en: 'Click for the rice shelf' } as const

/** on an opened sack's card, and the stock's shelf of them */
export const riceUi = (lang: Lang) => ({
  left: of(lang, '剩', '残り', 'Left'),
  of: (kg: number) => of(lang, `一袋 ${kg} kg`, `1袋 ${kg} kg`, `${kg} kg bag`),
  bite: of(lang, '口感', '食感', 'Bite'),
  bowl: (g: number) => of(lang, `一碗 ${g} g`, `1杯 ${g} g`, `A bowl (${g} g)`),
  best: of(lang, '最合', '合う', 'Best for'),
  next: of(lang, '接著用這袋', '次はこの袋を使う', 'Use this one next'),
  isNext: of(lang, '接著就用這袋', '次に使う袋', 'Next to be used'),
  /** when it'll go in: with the bin down to that */
  when: (bin: string, at: string) => of(lang, `米桶剩 ${bin}，用到 ${at} 就倒這袋`, `米びつ残り ${bin}、${at} になったら移す`, `Bin: ${bin}. This goes in at ${at}`),
  shelf: of(lang, '米的貨架', '米の棚', 'The rice shelf'),
  per100: of(lang, '每 100 g', '100 g', '100 g'),
  /** what there is by the bin, and all of it with what's in the bin */
  all: (kg: string) => of(lang, `店裡 ${kg}`, `店に ${kg}`, `${kg} in`),
  bags: (sewn: number, open: number) => of(lang, `沒開 ${sewn} 袋・開著 ${open} 袋`, `未開封 ${sewn}・開封 ${open}`, `${sewn} sealed, ${open} open`),
  buy: of(lang, '買一袋', '1袋買う', 'Buy one'),
  usual: of(lang, '平常補這一種', '普段はこれを補充', 'Restock with this'),
  isUsual: of(lang, '平常補的', '普段の米', 'The usual'),
  full: of(lang, '放不下了', '置ききれない', 'No room'),
})
