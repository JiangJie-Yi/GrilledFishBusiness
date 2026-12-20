/**
 * (item 1635, the owner's 「當負債變得嚴重的時候，老闆說話會開始變緊張，且睡覺容易失眠。」, a shot of the cash top right at NT$-27,922 in its
 * deep red) What the owner says to himself of the money, in the red: now and then one of WORRY_LINES in place of one of his round's words
 * (game/staff/bossWorry's worryDue, staff/Boss's muttering), and one of LYING_AWAKE as he lies awake at night (bossWorry's restlessOn's
 * 'sigh'). Written as he says them, nervous already: not through bossWorry's nervousLine. Each tells of what's so as he says it (`when`):
 * `crew` his staff on the books (game/world/shopState's CREW_BONDS) with the cash in the red, their pay owed (item 1645: a day that ends in
 * the red pays no one); `open` the shop open, `guests` customers in, `empty` open and no one in; `idle` shut in its hours (the rent's owed
 * all the same: game/money/costs); `lostLast` the last day's closing sheet under nought, `lostRun` it and the one before (game/money/
 * moneyWord's); `deep` past the deep red's line (game/money/debt's DEEP_DEBT), `sunk` past half way to where the shop closes (bossWorry's
 * WORRY.full, game/money/economy's second BANKRUPT_WARN). `{n}` is what he owes as he'd say it (owedWords). A worried face with each: its
 * brows up and his lids heavy ('tired'), or the cold sweat of the brink ('panic').
 * Not the same twice running (nextWorry), nor one of the last few while another fits: item 1645, the owner's 「老闆還是再說一樣的話」.
 */
import type { Lang } from './i18n'

export type WorryCue = 'crew' | 'open' | 'guests' | 'empty' | 'idle' | 'lostLast' | 'lostRun' | 'deep' | 'sunk'
/** what's so just now, for what he worries over (staff/Boss works it out: game/staff/bossWorry's worryNow) */
export type WorryNow = Partial<Record<WorryCue, boolean>>
export type WorryLine = { zh: string; ja: string; en: string; when?: WorryCue[]; face?: 'tired' | 'panic' }

/** in place of one of his round's words, now and then */
export const WORRY_LINES: readonly WorryLine[] = [
  { zh: '錢……錢……一想到錢就頭痛。', ja: '金……金……考えるだけで頭が痛い。', en: 'Money… money… thinking about it gives me a headache.' },
  { zh: '帳上已經欠了{n}了……', ja: '帳簿じゃ{n}の赤字か……', en: '{n} in the red now…' },
  { zh: '{n}啊……要烤多少串才補得回來。', ja: '{n}か……何本焼けば取り戻せるんだ。', en: '{n}… how many skewers to win that back?', when: ['deep'] },
  { zh: '這個月的房租，要去哪裡湊……', ja: '今月の家賃、どこから工面するか……', en: "This month's rent… where's it coming from…" },
  { zh: '店門不開，房租一樣照付啊……', ja: '店を開けなくても、家賃は待ってくれん……', en: 'Open or shut, the rent still comes due…', when: ['idle'] },
  { zh: '大家的薪水還沒發……真對不起他們。', ja: 'みんなの給料、まだ払えてない……申し訳ない。', en: "Haven't paid everyone yet… I'm letting them down.", when: ['crew'] },
  { zh: '他們還願意來上班，我可不能倒。', ja: 'あいつらがまだ来てくれるんだ、ここで潰れるわけにはいかん。', en: "They still turn up for me. I can't go under now.", when: ['crew'] },
  { zh: '進貨都是賒的……這帳越滾越大。', ja: '仕入れもツケだ……借りがどんどん膨らむ。', en: "Even the stock's on credit… and it keeps piling up." },
  { zh: '電費、水費、炭錢……樣樣都要錢。', ja: '電気代、水道代、炭代……何でも金がかかる。', en: 'Power, water, charcoal… everything costs money.' },
  { zh: '菜單的價錢，是不是該重新算一算……', ja: '品書きの値段、見直したほうがいいか……', en: 'Maybe the prices on the menu need another look…' },
  { zh: '客人怎麼還不來……', ja: 'お客さん、まだ来ないのか……', en: 'Where are the customers…', when: ['empty'] },
  { zh: '不行不行，不能在客人面前垮著臉。', ja: 'いかんいかん、客の前で暗い顔はできん。', en: "No, no. Can't let the customers see me like this.", when: ['guests'] },
  { zh: '今晚多賣一點，再多賣一點就好……', ja: '今夜はもう少し売れれば……もう少しだけ……', en: 'Sell a bit more tonight… just a bit more…', when: ['open'] },
  { zh: '昨天虧了……到底是哪裡沒做好。', ja: '昨日は赤字か……どこがまずかったんだ。', en: 'A loss yesterday… where did I go wrong?', when: ['lostLast'] },
  { zh: '天天都在虧……我是不是不適合開店啊。', ja: '毎日赤字だ……店なんて向いてないのか。', en: "Losing money every day… maybe I'm not cut out for this.", when: ['lostRun'] },
  { zh: '押上全部積蓄開的店……不能就這樣收掉。', ja: '蓄えを全部賭けた店だ……ここで畳めるか。', en: "Bet everything I had on this place… I can't fold now.", when: ['deep'] },
  { zh: '再欠下去，這家店就撐不住了……', ja: 'これ以上赤字が膨らんだら、この店はもう……', en: 'Any deeper and this place is finished…', when: ['sunk'], face: 'panic' },
  { zh: '{n}……到底要怎麼還啊……', ja: '{n}……どうやって返せばいいんだ……', en: '{n}… how will I ever pay it back…', when: ['sunk'], face: 'panic' },
  { zh: '撐下去……一定會好轉的。', ja: '踏ん張れ……きっと良くなる。', en: "Hang in there… it'll turn around." },
]

/** lying awake: a sigh, a word of it, to the dark (short: where his Zz would rise) */
export const LYING_AWAKE: readonly WorryLine[] = [
  { zh: '唉……', ja: 'はあ……', en: 'Haah…' },
  { zh: '睡不著……', ja: '眠れん……', en: "Can't sleep…" },
  { zh: '錢……錢……', ja: '金……金……', en: 'Money… money…' },
  { zh: '房租……', ja: '家賃……', en: 'The rent…' },
  { zh: '{n}……', ja: '{n}……', en: '{n}…' },
  { zh: '明天……會有客人吧……', ja: '明日は……客、来るよな……', en: "Tomorrow… they'll come in, won't they…" },
  { zh: '薪水……怎麼辦……', ja: '給料……どうする……', en: 'The wages… what do I do…', when: ['crew'] },
  { zh: '數羊好了……一隻、兩隻……', ja: '羊でも数えるか……一匹、二匹……', en: 'Count sheep… one, two…' },
  { zh: '唉……怎麼辦才好……', ja: 'はあ……どうしたもんか……', en: 'Sigh… what am I going to do…' },
]

/** whether a line can be said with things as they are (all its `when` so) */
export const worryFits = (l: WorryLine, now: WorryNow) => !l.when || l.when.every((c) => !!now[c])

/**
 * The next of `ls` he says (its index), `r` in 0..1: of those that fit what's so (`now`), one he hasn't said of late (`recent`, the latest
 * last); failing that, any but the last he said; -1 with none
 */
export function nextWorry(ls: readonly WorryLine[], now: WorryNow, r: number, recent: readonly number[]): number {
  const last = recent.length ? recent[recent.length - 1] : -1
  const fit: number[] = []
  for (let i = 0; i < ls.length; i++) if (worryFits(ls[i], now)) fit.push(i)
  let from = fit.filter((i) => !recent.includes(i))
  if (!from.length) from = fit.filter((i) => i !== last)
  if (!from.length) return -1
  return from[Math.min(from.length - 1, Math.floor(Math.max(0, r) * from.length))]
}

/**
 * What he owes (NT$, whole) as he'd say it, rounded down to the thousand: 2萬7千多 (and 多 for what's over it), 2万7千, 27 thousand; under a
 * thousand as it is
 */
export function owedWords(owed: number, lang: Lang) {
  const n = Math.max(0, Math.round(owed))
  if (lang === 'en') return n >= 1000 ? `${Math.floor(n / 1000)} thousand` : String(n)
  const man = Math.floor(n / 10000), sen = Math.floor((n % 10000) / 1000)
  if (lang === 'ja') return man ? `${man}万${sen ? `${sen}千` : ''}` : sen ? `${sen}千` : String(n)
  const more = n > man * 10000 + sen * 1000 ? '多' : ''
  return man ? `${man}萬${sen ? `${sen}千` : ''}${more}` : sen ? `${sen}千${more}` : `${n}塊`
}

/** one of them in `lang`, what he owes (`owed`, NT$) put in for its `{n}` */
export const worryText = (l: WorryLine, lang: Lang, owed: number) =>
  (lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh).replace('{n}', owedWords(owed, lang))
