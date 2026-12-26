// The names customers leave their reviews under, as on a map app's (the owner's): a real name, a nickname, a handle, fixed by each
// customer's id. The shop's in Osaka (the owner's, 2026-11-10): about three in four Japanese, the rest Taiwanese visitors and tourists from
// further off; each written as its owner writes it (a review site doesn't translate names), the same whatever the page's language. And
// each reviewer's profile, as the map app shows it: a Local Guide or not, how many reviews they've written, how many found this one useful.
import { drinksAlcohol, isMinor, kindOf, WOMEN } from './guests'

const JAPANESE = [
  '佐藤 美咲', '鈴木 大輔', '高橋 陽菜', '田中 翔太', '伊藤 結衣', '渡辺 健', '山本 さくら', '中村 拓海', '小林 葵', '加藤 誠',
  '吉田 彩', '山田 太郎', '佐々木 優', '山口 蓮', '松本 美穂', '井上 悠斗', '木村 七海', '林 隼人', '清水 杏', '斎藤 亮',
  '森 千尋', '池田 大和', '橋本 茜', '阿部 剛', '石川 真由', '前田 一輝', '藤田 舞', '岡田 修', '後藤 楓', '長谷川 陸',
  '村上 結菜', '近藤 慎也', '坂本 麻衣', '遠藤 浩二', '青木 美月', '西村 颯', '福田 恵', '太田 康介', '三浦 遥', '藤井 直樹',
  'ゆき', 'たっくん', 'みーちゃん', 'けんじ', 'あやの', 'ぽんた', 'さとし', 'はるか', 'のりお', 'まめ', 'こうへい', 'ちひろ',
  'Yuki S.', 'Kenta M.', 'Aoi T.', 'Ryo K.', 'Mika H.', 'Sho N.', 'Daiki O.', 'Rina F.',
  '飲み歩き部長', '焼き魚好き', '夜更かし会社員', 'グルメ探偵', '週末ハンター', '天満の住人', '大阪食べ歩き', '酒場めぐり', 'なにわの呑兵衛', 'はしご酒課長',
]
const TAIWANESE = [
  '陳怡君', '林志豪', '張雅婷', '王俊傑', '李佩珊', '黃冠宇', '吳欣怡', '劉家豪', '小魚', '阿凱', 'Kevin 林', 'Amy Chen', '台北通勤族', '吃貨小姐',
]
const FOREIGN = [
  'Mike Thompson', 'Sarah Lee', 'David Kim', 'Emily Chen', 'James Wilson', 'Olivia Brown', 'Sophie Martin', 'Lucas Garcia',
  'foodie_kat', 'nightowl88', 'tokyo_wanderer', 'Osaka Explorer', 'Jake R.', 'Anna K.',
]
/** the names, by where their reviewers are from */
export const REVIEWER_NAMES = { japanese: JAPANESE, taiwanese: TAIWANESE, foreign: FOREIGN }
// (item 1946: the picture beside a name shows who they are now (ui/art/Portrait), as what they are always did: a monk had been 「佐藤 美咲」, a schoolgirl
// 「はしご酒課長」) a woman's names, and a man's; a drinker's, and a grown-up's; the rest anyone's
const HERS: ReadonlySet<string> = new Set(['佐藤 美咲', '高橋 陽菜', '伊藤 結衣', '山本 さくら', '小林 葵', '吉田 彩', '松本 美穂', '木村 七海', '清水 杏', '森 千尋', '橋本 茜', '石川 真由', '藤田 舞', '後藤 楓', '村上 結菜',
  '坂本 麻衣', '青木 美月', '福田 恵', '三浦 遥', 'ゆき', 'みーちゃん', 'あやの', 'はるか', 'Yuki S.', 'Aoi T.', 'Mika H.', 'Rina F.', '陳怡君', '張雅婷', '李佩珊', '吳欣怡', 'Amy Chen', '吃貨小姐',
  'Sarah Lee', 'Emily Chen', 'Olivia Brown', 'Sophie Martin', 'Anna K.'])
const HIS: ReadonlySet<string> = new Set(['鈴木 大輔', '田中 翔太', '渡辺 健', '中村 拓海', '加藤 誠', '山田 太郎', '山口 蓮', '井上 悠斗', '林 隼人', '斎藤 亮', '池田 大和', '阿部 剛', '前田 一輝', '岡田 修', '長谷川 陸',
  '近藤 慎也', '遠藤 浩二', '西村 颯', '太田 康介', '藤井 直樹', 'たっくん', 'けんじ', 'さとし', 'のりお', 'こうへい', 'Kenta M.', 'Ryo K.', 'Sho N.', 'Daiki O.', '林志豪', '王俊傑', '黃冠宇', '劉家豪', '阿凱', 'Kevin 林',
  'Mike Thompson', 'David Kim', 'James Wilson', 'Lucas Garcia', 'Jake R.'])
const TOPERS: ReadonlySet<string> = new Set(['飲み歩き部長', '酒場めぐり', 'なにわの呑兵衛', 'はしご酒課長']), GROWN: ReadonlySet<string> = new Set(['夜更かし会社員', 'nightowl88'])
/** whether customer `id` would go by `name` (a tourist may be either a man or a woman) */
export function suits(id: number, name: string): boolean {
  const kind = kindOf(id).kind
  if (kind !== 'foreignTourist' && (WOMEN.has(kind) ? HIS : HERS).has(name)) return false
  return !(TOPERS.has(name) && !drinksAlcohol(id)) && !(GROWN.has(name) && isMinor(id))
}
/** how many in a hundred reviewers are Japanese, and how many Taiwanese (the rest from further off) */
export const JAPANESE_SHARE = 76
export const TAIWANESE_SHARE = 12

/** a well-scattered number from an id (each `salt` its own) */
function mix(id: number, salt: number) {
  let h = Math.imul(id ^ salt, 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 15), 0x297a2d39)
  h ^= h >>> 13
  return h >>> 0
}
/** where a reviewer's from: their pool of names */
const poolOf = (id: number) => {
  const k = mix(id, 0x5bd1e995) % 100
  return k < JAPANESE_SHARE ? JAPANESE : k < JAPANESE_SHARE + TAIWANESE_SHARE ? TAIWANESE : FOREIGN
}

/** the name a customer reviews under: fixed by their id, scattered so neighbours seldom match; the next in its pool where that one isn't for who they are */
export const reviewerName = (id: number): string => nameOf(id)
/** and not one of those `used`, while there's another for them */
function nameOf(id: number, used?: ReadonlySet<string>): string {
  const pool = poolOf(id), at = mix(id, 0x1b873593) % pool.length
  let theirs = ''
  for (let k = 0; k < pool.length; k++) {
    const name = pool[(at + k) % pool.length]
    if (!suits(id, name)) continue
    if (!used?.has(name)) return name
    theirs ||= name
  }
  return theirs || pool[at]
}

/** the names of reviews shown together: each its own, but where one would repeat a name already on the page, the next in its pool that
 * isn't (the same every time for the same list) */
export function reviewerNames(ids: number[]): string[] {
  const used = new Set<string>()
  return ids.map((id) => {
    const name = nameOf(id, used)
    used.add(name)
    return name
  })
}

/** a reviewer's profile, as a map app shows it: a Local Guide or not (about a third are), how many reviews they've written, and how many
 * found this one useful */
export function reviewerProfile(id: number) {
  const g = mix(id, 0x68e31da4)
  const guide = g % 100 < 34
  const reviews = guide ? 12 + ((g >>> 8) % 260) : 1 + ((g >>> 8) % 18)
  const useful = (g >>> 17) % 100 < 45 ? 1 + ((g >>> 24) % (guide ? 14 : 5)) : 0
  return { guide, reviews, useful }
}
