// (item 1946, the owner's 「高中生但有不同學校」) The neighbourhood's three high schools, made up (none of the names is a real school's): each its own uniform, crest and
// bag (data/outfits: a school's two ways of dressing are its pictures 2n and 2n + 1), and what a pupil of one says of it
import type { Lang } from './i18n'

export type SchoolId = 'momiji' | 'tsukimi' | 'shirasagi'
export type School = { id: SchoolId } & Record<Lang, string> & {
  /** as its own pupils call it */
  short: Record<Lang, string> }

export const SCHOOLS: readonly School[] = [
  // (a private one up in the maples: a navy blazer, wine check, a maple leaf on a shield; a nylon bag in the hand)
  { id: 'momiji', zh: '紅葉谷學園', ja: '紅葉谷学園', en: 'Momijidani Academy', short: { zh: '紅葉谷', ja: '紅葉谷', en: 'Momijidani' } },
  // (the old one by the bridge: the sailor suit and the stand collar, a moon over a bridge; a leather satchel in the hand)
  { id: 'tsukimi', zh: '月見橋高中', ja: '月見橋高校', en: 'Tsukimibashi High', short: { zh: '月見橋', ja: '月見橋', en: 'Tsukimibashi' } },
  // (the sports one on the hill: sky blue, piped, an egret; an enamel bag slung across the back)
  { id: 'shirasagi', zh: '白鷺坂高中', ja: '白鷺坂高校', en: 'Shirasagizaka High', short: { zh: '白鷺坂', ja: '白鷺坂', en: 'Shirasagizaka' } },
]
