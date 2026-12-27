// (item 2021, the owner's 「米有不同種類可以選購使用，各種米有不同的口感及風味，也用不同的包裝袋；公克數及價錢也得算進去」) The seven rices the shop can buy, from his own picture of
// them: the ones grown round Osaka and those from next door, what each is like to eat (0 to 5), what a bag holds and costs at an Osaka supermarket, and how its bag's printed. The names are
// the varieties' own; the shops, the farms and the marks on the bags are made up. The rules are game/kitchen/riceKinds', the bags blender/ricesacks'.
import type { Lang } from './i18n'

export type RiceId = 'hino' | 'kinunose' | 'kinumusume' | 'inochi' | 'mizukagami' | 'koshi' | 'kinukyo'
/** what's made with the shop's rice, and how much of it raw one takes (g): the bowl, the grilled ball (alone or in a set), the omurice's chicken rice, the hand roll's */
export const RICE_GRAMS = { Rice: 80, Onigiri: 50, Omurice: 90, HandRoll: 35 } as const
export type RiceDish = keyof typeof RICE_GRAMS
export const RICE_DISHES = Object.keys(RICE_GRAMS) as RiceDish[]

/** what one's like to eat: how sticky, sweet, fragrant, springy, and how big its grain is */
export type Bite = { sticky: number; sweet: number; scent: number; spring: number; grain: number }
export const BITES = ['sticky', 'sweet', 'scent', 'spring', 'grain'] as const
export const BITE_NAMES: Record<(typeof BITES)[number], Record<Lang, string>> = {
  sticky: { zh: '黏', ja: '粘り', en: 'Sticky' }, sweet: { zh: '甜', ja: '甘み', en: 'Sweet' }, scent: { zh: '香', ja: '香り', en: 'Scent' },
  spring: { zh: '彈', ja: '弾力', en: 'Spring' }, grain: { zh: '粒', ja: '粒', en: 'Grain' },
}

export type Says = Record<Lang, string>
export type RiceKind = {
  id: RiceId
  zh: string; ja: string; en: string
  /** where it's grown: as it's printed, and as it's said */
  from: Says; origin: Says
  /** a bag: how much it holds (kg), what it costs at a supermarket in Osaka (¥, 2026: the shop's price goes by it, riceKinds' sackCost) */
  kg: 2 | 5 | 10; yen: number
  bite: Bite
  /** a line on what it's like */
  about: Says
  /** what it's best for, of what the shop makes with it */
  best: readonly RiceDish[]
  /** its bag's colours: the cloth or paper, the big letters, the band (the UI's own; the picture on the bag is scripts/rice-art's); woven of jute (the rest are paper) */
  bag: { cloth: string; ink: string; band: string; jute?: boolean }
}

/** the rice the shop's always had: what a game from before there were others has, what's ordered as a rule till the player says otherwise */
export const RICE_PLAIN: RiceId = 'hino'
/** what the shop's always paid for a 5 kg bag of it (NT$): the others in proportion to their prices in the shops */
export const RICE_PLAIN_COST = 540

export const RICE_KINDS: Record<RiceId, RiceKind> = {
  hino: { id: 'hino', zh: '日之光', ja: 'ひのひかり', en: 'Hinohikari', from: { zh: '大阪', ja: '大阪', en: 'Osaka' }, origin: { zh: '大阪', ja: '大阪', en: 'Osaka' },
    kg: 5, yen: 2980, bite: { sticky: 3, sweet: 3, scent: 2, spring: 3, grain: 3 },
    about: { zh: '冷了也好吃', ja: '冷めてもうまい', en: 'Good even cold' }, best: ['Rice', 'Onigiri'], bag: { cloth: '#b98f55', ink: '#1d1712', band: '#c8402c', jute: true } },
  kinunose: { id: 'kinunose', zh: '絹光米', ja: 'キヌヒカリ', en: 'Kinuhikari', from: { zh: '大阪・能勢', ja: '大阪・能勢', en: 'Nose, Osaka' }, origin: { zh: '大阪能勢', ja: '大阪の能勢', en: 'Nose, in Osaka' },
    kg: 5, yen: 3180, bite: { sticky: 2, sweet: 2, scent: 2, spring: 3, grain: 3 },
    about: { zh: '潔白清爽，不黏', ja: '白くて粘らない', en: 'White and light' }, best: ['Omurice', 'HandRoll'], bag: { cloth: '#f3f1ea', ink: '#22507d', band: '#2f6ea5' } },
  kinumusume: { id: 'kinumusume', zh: '絹娘', ja: 'きぬむすめ', en: 'Kinumusume', from: { zh: '大阪', ja: '大阪', en: 'Osaka' }, origin: { zh: '大阪', ja: '大阪', en: 'Osaka' },
    kg: 5, yen: 3280, bite: { sticky: 4, sweet: 3, scent: 3, spring: 2, grain: 3 },
    about: { zh: '柔軟，光澤最美', ja: 'やわらか、つやつや', en: 'Soft and glossy' }, best: ['Rice', 'Onigiri'], bag: { cloth: '#efd9d3', ink: '#8c2743', band: '#c25b78' } },
  inochi: { id: 'inochi', zh: '龍之瞳', ja: 'いのちの壱', en: 'Inochi-no-Ichi', from: { zh: '大阪・河內長野', ja: '大阪・河内長野', en: 'Kawachinagano' }, origin: { zh: '大阪河內長野', ja: '大阪の河内長野', en: 'Kawachinagano, in Osaka' },
    kg: 2, yen: 3480, bite: { sticky: 4, sweet: 4, scent: 5, spring: 5, grain: 5 },
    about: { zh: '粒大一倍半，又香又彈', ja: '粒が1.5倍、香り高い', en: 'Huge grains, fragrant' }, best: ['Rice'], bag: { cloth: '#28231f', ink: '#d9b45a', band: '#b0302a' } },
  mizukagami: { id: 'mizukagami', zh: '水鏡', ja: 'みずかがみ', en: 'Mizukagami', from: { zh: '滋賀', ja: '滋賀', en: 'Shiga' }, origin: { zh: '滋賀琵琶湖', ja: '滋賀の琵琶湖のほとり', en: 'Lake Biwa, in Shiga' },
    kg: 5, yen: 3380, bite: { sticky: 3, sweet: 3, scent: 3, spring: 4, grain: 3 },
    about: { zh: '有彈性，甜味溫和', ja: '弾力、やさしい甘み', en: 'Springy, gently sweet' }, best: ['Rice', 'Onigiri', 'Omurice', 'HandRoll'], bag: { cloth: '#cfe6e4', ink: '#11575d', band: '#2b8f95' } },
  koshi: { id: 'koshi', zh: '越光', ja: 'コシヒカリ', en: 'Koshihikari', from: { zh: '兵庫・丹波篠山', ja: '兵庫・丹波篠山', en: 'Tamba-Sasayama' }, origin: { zh: '兵庫丹波篠山', ja: '兵庫の丹波篠山', en: 'Tamba-Sasayama, in Hyogo' },
    kg: 5, yen: 4280, bite: { sticky: 4, sweet: 5, scent: 4, spring: 3, grain: 3 },
    about: { zh: '香氣與甜味最濃', ja: '香りと甘みが濃い', en: 'Sweetest, fragrant' }, best: ['Rice'], bag: { cloth: '#dba63a', ink: '#1c1512', band: '#2f5d3a' } },
  kinukyo: { id: 'kinukyo', zh: '絹光', ja: 'きぬひかり', en: 'Kinuhikari', from: { zh: '京都・滋賀', ja: '京都・滋賀', en: 'Kyoto and Shiga' }, origin: { zh: '京都跟滋賀', ja: '京都と滋賀', en: 'Kyoto and Shiga' },
    kg: 10, yen: 5480, bite: { sticky: 2, sweet: 2, scent: 2, spring: 3, grain: 3 },
    about: { zh: '量大便宜，清爽', ja: '大袋で割安、さっぱり', en: 'Big, cheap and light' }, best: ['Omurice', 'HandRoll'], bag: { cloth: '#c3a67a', ink: '#2c2015', band: '#5a4a9c' } },
}
export const RICE_IDS = Object.keys(RICE_KINDS) as RiceId[]
/** the shelves they're bought off, as the owner's picture has them: what's grown in Osaka, and what's from next door */
export const RICE_SHELVES: readonly { id: string; says: Says; rices: readonly RiceId[] }[] = [
  { id: 'osaka', says: { zh: '大阪在地', ja: '大阪の米', en: 'Grown in Osaka' }, rices: ['hino', 'kinunose', 'kinumusume', 'inochi'] },
  { id: 'near', says: { zh: '關西周邊', ja: '関西の米', en: 'From nearby' }, rices: ['mizukagami', 'koshi', 'kinukyo'] },
]
export const isRice = (id: unknown): id is RiceId => typeof id === 'string' && Object.hasOwn(RICE_KINDS, id)
export const riceKindName = (id: RiceId, lang: Lang) => RICE_KINDS[id][lang]

/** what each dish likes in its rice: so many points of its score for each step a rice has of it more than the shop's plain one. The bowl, sweet and fragrant; the ball, one that holds together;
 * the omurice's fried rice and the hand roll, one whose grains come apart */
export const RICE_LIKES: Record<RiceDish, Partial<Bite>> = {
  Rice: { sticky: 1, sweet: 0.5, scent: 1.5, grain: 0.5 },
  Onigiri: { sticky: 2, sweet: 0.5, scent: 0.5, spring: 0.5, grain: -0.5 },
  Omurice: { sticky: -3, sweet: -1, scent: 0.5, spring: 1.5 },
  HandRoll: { sticky: -2, sweet: -1, scent: 0.5, spring: 1.5 },
}

/** what a customer says of a rice that suits what they've just had it in: a word on it; then one who asks what it is, which whoever's serving can answer (riceAnswer). Said a few mouthfuls into
 * whatever it is, hot: true of a bowl of it and of what else it's best for */
export const RICE_PRAISE: Record<RiceId, { says: Says; asks: Says }> = {
  hino: { says: { zh: '飯粒飽滿，吃起來很安心。', ja: 'ふっくらしていて、ほっとする味だ。', en: 'Plump grains. Tastes like home.' },
    asks: { zh: '越嚼越甜，這是什麼米？', ja: '噛むほど甘いね。何の米？', en: 'Sweeter the more you chew. What rice is it?' } },
  kinunose: { says: { zh: '飯很清爽，一點都不黏口。', ja: 'さっぱりして、べたつかないご飯だ。', en: 'Light rice, not sticky at all.' },
    asks: { zh: '米粒一顆一顆的，是哪裡的米？', ja: '粒が立ってるね。どこの米？', en: 'Every grain stands apart. Where is it from?' } },
  kinumusume: { says: { zh: '這飯好軟，帶一點甜。', ja: 'ふんわりして、ほんのり甘い。', en: 'So soft, with a touch of sweetness.' },
    asks: { zh: '這飯吃起來好潤，是什麼米？', ja: 'しっとりしていいねえ。何の米？', en: 'Lovely and moist. What rice is this?' } },
  inochi: { says: { zh: '米粒好大！嚼起來很有彈性。', ja: '粒が大きい！噛みごたえがある。', en: 'These grains are huge! So springy.' },
    asks: { zh: '米香好濃，這是什麼米？', ja: '香りがすごい。何の米？', en: 'What a scent. What rice is this?' } },
  mizukagami: { says: { zh: '飯很有彈性，甜味剛剛好。', ja: '弾力があって、甘さもちょうどいい。', en: 'Springy, and just sweet enough.' },
    asks: { zh: '這飯好順口，是什麼米？', ja: '食べやすいご飯だね。何の米？', en: 'Easy to eat, this. What rice is it?' } },
  koshi: { says: { zh: '飯好甜，光吃飯就夠了。', ja: 'ご飯が甘い。これだけで食べられる。', en: 'So sweet I could eat it plain.' },
    asks: { zh: '好香的飯，是哪裡的米？', ja: '香りのいいご飯だ。どこの米？', en: 'Lovely scent. Where is this rice from?' } },
  kinukyo: { says: { zh: '飯粒鬆爽，吃不膩。', ja: 'ほどけがよくて、食べ飽きない。', en: 'Loose and light. I could keep going.' },
    asks: { zh: '不黏口，吃得清爽，是什麼米？', ja: 'べたつかなくていいね。何の米？', en: 'Not sticky at all. What rice is it?' } },
}
/** whoever's serving, asked */
export const riceAnswer = (id: RiceId, lang: Lang) => {
  const r = RICE_KINDS[id]
  return lang === 'ja' ? `${r.origin.ja}の${r.ja}です。` : lang === 'en' ? `${r.en}, from ${r.origin.en}.` : `這是${r.origin.zh}的${r.zh}。`
}
