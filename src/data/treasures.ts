// (item 1879, the owner's 「點開寶箱會打開介面，有格子的那種，大概4x3。」) What the chest under the beckoning cats can hold: twelve, four across and
// three down, in this order. The shop's own first; the rest what the shop's own books already tell of (game/play/treasures: a first day
// closed, a full house, a run of targets met ...), each with how it's got, said in its place till it is.
export type TreasureId = 'koban' | 'omamori' | 'photo' | 'ooiri' | 'daruma' | 'hundred' | 'thousand' | 'soroban' | 'stars' | 'choko' | 'kokeshi' | 'ledger'
type Say = readonly [zh: string, ja: string, en: string]
/** `how`: `{n}` its number in it */
export const TREASURES: readonly { id: TreasureId; name: Say; about: Say; how: Say }[] = [
  { id: 'koban', name: ['小判', '小判', 'Koban'], about: ['招財納福的金幣，據說能招引巨財', '福を招く金貨、大金を呼ぶという', 'The lucky gold coin, said to call in a fortune'], how: ['開店就有', '最初からある', 'The shop’s from the start'] },
  { id: 'omamori', name: ['御守', 'お守り', 'Omamori'], about: ['開運招福：保佑生意興隆', '開運招福：商売繁盛のお守り', 'For luck, and a busy shop'], how: ['開店就有', '最初からある', 'The shop’s from the start'] },
  { id: 'photo', name: ['開店紀念照', '開店記念写真', 'Opening-day photo'], about: ['第一天打烊後，在門口拍的一張', '初日の閉店後、店先で撮った一枚', 'Taken at the door after the first night'], how: ['做完第一天的生意', '初日の営業を終える', 'Finish the first day'] },
  { id: 'ooiri', name: ['大入袋', '大入袋', 'Full-house envelope'], about: ['客滿那晚發的紅包袋，裡面一枚五圓', '満席の夜に配る祝儀袋、中は五円玉', 'Handed round on a full house, a coin inside'], how: ['吧台坐滿一次', 'カウンターを満席にする', 'Fill every seat at the bar'] },
  { id: 'daruma', name: ['達磨', 'だるま', 'Daruma'], about: ['達成心願，兩眼都點上了', '願いが叶い、両目が入った', 'A wish come true: both its eyes are in'], how: ['連續 {n} 天達成營業目標', '{n} 日続けて売上目標を達成', 'Meet the day’s target {n} days running'] },
  { id: 'hundred', name: ['百客木札', '百客の木札', 'Hundred-guest tag'], about: ['第一百位客人的木札', '百人目のお客さんの木札', 'The hundredth customer’s wooden tag'], how: ['招待滿 {n} 位客人', 'お客さん {n} 人', 'Serve {n} customers'] },
  { id: 'thousand', name: ['千客萬來', '千客万来', 'A thousand guests'], about: ['千客萬來的小提燈，常客一起送的', '常連さん一同からの小さな提灯', 'A little lantern from all the regulars'], how: ['招待滿 {n} 位客人', 'お客さん {n} 人', 'Serve {n} customers'] },
  { id: 'soroban', name: ['金珠算盤', '金玉のそろばん', 'Golden abacus'], about: ['那天算到手痠，珠子都磨亮了', '弾きすぎて珠が光りだした', 'Its beads worn bright by one long count'], how: ['單日營業額 {n}', '一日の売上 {n}', 'Take {n} in a day'] },
  { id: 'stars', name: ['好評金牌', '好評の金メダル', 'Gold medal'], about: ['街坊的口碑換來的一面', 'ご近所の評判がくれた一枚', 'What the neighbourhood thinks of the shop'], how: ['30 則評價以上，平均 {n} 顆星', '口コミ 30 件以上で平均 {n} つ星', '30 reviews or more, {n} stars on average'] },
  { id: 'choko', name: ['利酒杯', '利き猪口', 'Tasting cup'], about: ['杯底藍色蛇目，看酒色用的', '底の蛇の目で酒の色を見る', 'The blue rings show the sake’s colour'], how: ['酒架上的 {n} 種酒都試過', '酒棚の {n} 種をすべて味わう', 'Taste all {n} on the sake stand'] },
  { id: 'kokeshi', name: ['小芥子', 'こけし', 'Kokeshi doll'], about: ['員工旅行，在溫泉街買的', '社員旅行、温泉街のおみやげ', 'From the hot-spring town on the staff trip'], how: ['帶員工去旅行一次', '社員旅行に一度行く', 'Take the staff on a trip'] },
  { id: 'ledger', name: ['大福帳', '大福帳', 'Old account book'], about: ['一頁一天，寫滿了一個月', '一日一頁、ひと月分が埋まった', 'A page a day, a month filled'], how: ['做滿 {n} 天的生意', '{n} 日営業する', 'Be open {n} days'] },
]
