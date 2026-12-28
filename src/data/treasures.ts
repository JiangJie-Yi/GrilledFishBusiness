// (items 1879 and 1979, the owner's 「點開寶箱會打開介面，有格子的那種」, 「這邊要叫藏寶箱…請參考Diablo的道具格式，這邊主要是老闆可能會隨機獲得或是有客人、好友贈與的一些小道具物件會放入」)
// What the treasure chest (藏寶箱) under the beckoning cats can hold: the shop's own and what its books earn it (a first day closed, a full house ...),
// what customers give the owner, what comes by post from friends, and what he finds himself. Each so many squares of the chest (`size`, across and
// down), one of three grades as a sushi or an eel set's (並, 上, 特上), a line about it, how it's come by (the album's clue), and for a gift who might
// bring it, from which day of the shop's, and what they say as they hold it out.
import type { GuestKind } from './guests'

export type TreasureId =
  | 'koban' | 'omamori' | 'photo' | 'ooiri' | 'daruma' | 'hundred' | 'thousand' | 'soroban' | 'stars' | 'choko' | 'kokeshi' | 'ledger'
  | 'ticket' | 'marble' | 'capsule' | 'feltcat' | 'coaster' | 'crane' | 'keyring' | 'matchbox' | 'float' | 'bag' | 'chime' | 'postcard' | 'harmonica' | 'knife' | 'bear' | 'hidariuma'
export type Say = readonly [zh: string, ja: string, en: string]
/** 並・上・特上 */
export type Grade = 0 | 1 | 2
export const GRADES: readonly Say[] = [['並', '並', 'Regular'], ['上', '上', 'Choice'], ['特上', '特上', 'Prime']]
/** where it comes from: the shop's own, its books' doing, a customer at the bar, a friend by post, found by the owner */
export type Source = 'shop' | 'books' | 'gift' | 'post' | 'found'
export type Treasure = {
  id: TreasureId; size: readonly [across: number, down: number]; grade: Grade; from: Source
  name: Say; about: Say
  /** how it's come by, the album's clue while it isn't there (`{n}` its number in it) */
  how: Say
  /** a customer's gift: who might bring it, not before which day of the shop's (1 the first), and their words with it */
  givers?: readonly GuestKind[]; day?: number; say?: Say
  /** what it's made of: the sound of it taken up and put down (ui/kit/treasureSound); `tune`: a click plays it */
  made: 'metal' | 'wood' | 'paper' | 'cloth' | 'glass' | 'china'
  tune?: 'bell' | 'harp' | 'beads' | 'clack' | 'jingle'
  /** one of the lucky ones: a few more customers with it in the shop (game/play/treasures' luckOf) */
  lucky?: true
}
export const TREASURES: readonly Treasure[] = [
  // (the shop's own, and what its books earn it: item 1879's twelve)
  { id: 'koban', size: [1, 2], grade: 2, from: 'shop', made: 'metal', lucky: true, name: ['小判', '小判', 'Koban'], about: ['招財納福的金幣，據說能招引巨財', '福を招く金貨、大金を呼ぶという', 'The lucky gold coin, said to call in a fortune'], how: ['開店就有', '最初からある', 'The shop’s from the start'] },
  { id: 'omamori', size: [1, 2], grade: 1, from: 'shop', made: 'cloth', lucky: true, name: ['御守', 'お守り', 'Omamori'], about: ['開運招福：保佑生意興隆', '開運招福：商売繁盛のお守り', 'For luck, and a busy shop'], how: ['開店就有', '最初からある', 'The shop’s from the start'] },
  { id: 'photo', size: [2, 2], grade: 1, from: 'books', made: 'paper', name: ['開店紀念照', '開店記念写真', 'Opening-day photo'], about: ['第一天打烊後，在門口拍的一張', '初日の閉店後、店先で撮った一枚', 'Taken at the door after the first night'], how: ['做完第一天的生意', '初日の営業を終える', 'Finish the first day'] },
  { id: 'ooiri', size: [1, 2], grade: 1, from: 'books', made: 'paper', name: ['大入袋', '大入袋', 'Full-house envelope'], about: ['客滿那晚發的紅包袋，裡面一枚五圓', '満席の夜に配る祝儀袋、中は五円玉', 'Handed round on a full house, a coin inside'], how: ['吧台坐滿一次', 'カウンターを満席にする', 'Fill every seat at the bar'] },
  { id: 'daruma', size: [2, 2], grade: 1, from: 'books', made: 'wood', lucky: true, name: ['達磨', 'だるま', 'Daruma'], about: ['達成心願，兩眼都點上了', '願いが叶い、両目が入った', 'A wish come true: both its eyes are in'], how: ['連續 {n} 天達成營業目標', '{n} 日続けて売上目標を達成', 'Meet the day’s target {n} days running'] },
  { id: 'hundred', size: [1, 2], grade: 1, from: 'books', made: 'wood', name: ['百客木札', '百客の木札', 'Hundred-guest tag'], about: ['第一百位客人的木札', '百人目のお客さんの木札', 'The hundredth customer’s wooden tag'], how: ['招待滿 {n} 位客人', 'お客さん {n} 人', 'Serve {n} customers'] },
  { id: 'thousand', size: [2, 2], grade: 2, from: 'books', made: 'paper', name: ['千客萬來', '千客万来', 'A thousand guests'], about: ['千客萬來的小提燈，常客一起送的', '常連さん一同からの小さな提灯', 'A little lantern from all the regulars'], how: ['招待滿 {n} 位客人', 'お客さん {n} 人', 'Serve {n} customers'] },
  { id: 'soroban', size: [2, 1], grade: 2, from: 'books', made: 'wood', tune: 'beads', name: ['金珠算盤', '金玉のそろばん', 'Golden abacus'], about: ['那天算到手痠，珠子都磨亮了', '弾きすぎて珠が光りだした', 'Its beads worn bright by one long count'], how: ['單日營業額 {n}', '一日の売上 {n}', 'Take {n} in a day'] },
  { id: 'stars', size: [1, 2], grade: 2, from: 'books', made: 'metal', name: ['好評金牌', '好評の金メダル', 'Gold medal'], about: ['街坊的口碑換來的一面', 'ご近所の評判がくれた一枚', 'What the neighbourhood thinks of the shop'], how: ['30 則評價以上，平均 {n} 顆星', '口コミ 30 件以上で平均 {n} つ星', '30 reviews or more, {n} stars on average'] },
  { id: 'choko', size: [1, 1], grade: 1, from: 'books', made: 'china', name: ['利酒杯', '利き猪口', 'Tasting cup'], about: ['杯底藍色蛇目，看酒色用的', '底の蛇の目で酒の色を見る', 'The blue rings show the sake’s colour'], how: ['酒架上的 {n} 種酒都試過', '酒棚の {n} 種をすべて味わう', 'Taste all {n} on the sake stand'] },
  { id: 'kokeshi', size: [1, 2], grade: 1, from: 'books', made: 'wood', name: ['小芥子', 'こけし', 'Kokeshi doll'], about: ['員工旅行，在溫泉街買的', '社員旅行、温泉街のおみやげ', 'From the hot-spring town on the staff trip'], how: ['帶員工去旅行一次', '社員旅行に一度行く', 'Take the staff on a trip'] },
  { id: 'ledger', size: [2, 3], grade: 2, from: 'books', made: 'paper', name: ['大福帳', '大福帳', 'Old account book'], about: ['一頁一天，寫滿了一個月', '一日一頁、ひと月分が埋まった', 'A page a day, a month filled'], how: ['做滿 {n} 天的生意', '{n} 日営業する', 'Be open {n} days'] },
  // (item 1979: found by the owner himself)
  { id: 'ticket', size: [1, 1], grade: 0, from: 'found', day: 1, made: 'paper', name: ['夜車車票', '夜行列車の切符', 'Night-train ticket'], about: ['港町往大阪，單程。還夾在那隻舊行李箱裡', '港町から大阪、片道。古いスーツケースに挟まっていた', 'Harbour town to Osaka, one way. Still in the old suitcase'], how: ['老闆整理那隻舊行李箱', '大将が古いスーツケースを片付ける', 'The owner goes through his old suitcase'] },
  { id: 'marble', size: [1, 1], grade: 0, from: 'found', day: 3, made: 'glass', tune: 'clack', name: ['三顆彈珠', 'ビー玉三つ', 'Three marbles'], about: ['從吧台底下掃出來的，不知是哪年的孩子', 'カウンターの下から出てきた、いつの子のものやら', 'Swept out from under the bar, some child’s, some year'], how: ['打烊掃地時', '閉店後の掃除で', 'Sweeping up after closing'] },
  // (what customers bring)
  { id: 'capsule', size: [1, 1], grade: 0, from: 'gift', givers: ['kid', 'kidGirl', 'schoolboy'], made: 'glass', tune: 'jingle', name: ['扭蛋招財貓', 'ガチャの招き猫', 'Capsule-toy cat'], about: ['轉了三次才轉到，捨不得打開', '三回まわしてやっと出た、開けられない', 'Took three goes to get, too good to open'],
    how: ['小朋友送的', '子どもからの贈り物', 'A present from a schoolkid'], say: ['老闆，這個給你！我轉了三次耶。', '大将、これあげる！三回も回したんだよ。', 'This is for you! It took me three goes.'] },
  { id: 'feltcat', size: [1, 1], grade: 1, from: 'gift', givers: ['schoolgirl', 'maidCoser', 'gyaru', 'florist'], made: 'cloth', name: ['羊毛氈三花貓', '羊毛フェルトの三毛猫', 'Felted calico cat'], about: ['一針一針戳出來的，越看越像門口那隻', '一針ずつ刺して作った、店先のあの子にそっくり', 'Poked into shape a stab at a time, the image of the one outside'],
    how: ['手很巧的女孩送的', '手先の器用な女の子から', 'From a girl clever with her hands'], say: ['我自己戳的，像不像門口那隻貓？', '自分で作ったの。店の前の猫に似てない？', 'I made it myself. Isn’t it just like the cat outside?'] },
  { id: 'coaster', size: [1, 1], grade: 0, from: 'gift', givers: ['housewife', 'officeLady'], made: 'cloth', name: ['手鉤杯墊', '手編みのコースター', 'Crocheted coaster'], about: ['藍白紅三色毛線，杯子放上去剛剛好', '青と白と赤の毛糸、コップにぴったり', 'Blue, white and red wool, just the size of a cup'],
    how: ['手作杯墊的客人', '編み物好きのお客さんから', 'From a customer who crochets'], say: ['在家鉤的，墊杯子剛好，不嫌棄的話。', '家で編んだの。よかったら使って。', 'I crocheted it at home. For your cup, if you like it.'] },
  { id: 'crane', size: [1, 1], grade: 0, from: 'gift', givers: ['nurse', 'civilServant', 'salaryman', 'postman', 'cabinCrew', 'shrineMaiden'], made: 'paper', name: ['筷袋紙鶴', '箸袋の折り鶴', 'Chopstick-sleeve crane'], about: ['等菜的時候用筷袋摺的，翅膀上還看得到店名', '料理を待つ間に箸袋で折った、羽に店の名前', 'Folded from a chopstick sleeve while waiting, the shop’s name on its wing'],
    how: ['下班後來坐坐的客人', '仕事帰りのお客さんから', 'From someone in after work'], say: ['等的時候摺的，送你，今天也辛苦了。', '待ってる間に折ったんだ。今日もお疲れさま。', 'Folded it while I waited. Long day for you too.'] },
  { id: 'keyring', size: [1, 1], grade: 0, from: 'gift', givers: ['collegeStudent', 'delinquent', 'bosozoku'], day: 2, made: 'metal', name: ['鯛魚燒鑰匙圈', 'たい焼きのキーホルダー', 'Taiyaki key ring'], about: ['裡面沒有餡，看了還是會餓', '中にあんこはない、見るとお腹が空く', 'No filling in it, and still it makes you hungry'],
    how: ['年輕的熟面孔', '顔なじみの若者から', 'From one of the young regulars'], say: ['欸，夾娃娃夾到兩個，一個給你。', 'ゲーセンで二つ取れたから、一つやるよ。', 'Won two of these at the arcade. Have one.'] },
  { id: 'matchbox', size: [1, 1], grade: 0, from: 'gift', givers: ['taxiDriver', 'uncle'], day: 2, made: 'wood', name: ['喫茶店火柴盒', '喫茶店のマッチ箱', 'Coffee-house matches'], about: ['「純喫茶 みなと」早就收了，火柴還點得著', '「純喫茶みなと」はもうない、マッチはまだ点く', 'The Minato coffee house is long gone. The matches still light'],
    how: ['深夜愛聊往事的客人', '深夜に昔話をするお客さんから', 'From someone who talks of old times late at night'], say: ['以前常去的店，剩這一盒，放你這裡吧。', '昔よく通った店のだ。ここに置いといてくれ。', 'From a place I used to go. Last box. You keep it.'] },
  { id: 'float', size: [1, 2], grade: 0, from: 'gift', givers: ['uncle', 'constructionWorker'], day: 2, made: 'wood', name: ['釣魚浮標', '釣りの浮き', 'Fishing float'], about: ['那天一條都沒釣到，倒是釣到了這間店', 'その日は坊主、代わりにこの店が釣れた', 'Not one bite that day. He caught this shop instead'],
    how: ['愛釣魚的大叔', '釣り好きのおじさんから', 'From an uncle who fishes'], say: ['今天一條都沒釣到，浮標送你，魚還是吃你的。', '今日は坊主だ。浮きをやるよ、魚はここで食う。', 'Caught nothing today. Have my float, I’ll eat your fish.'] },
  { id: 'bag', size: [2, 2], grade: 1, from: 'gift', givers: ['ama'], day: 3, made: 'cloth', name: ['茄芷袋', '台湾の漁師バッグ', 'Taiwanese market bag'], about: ['阿嬤說：袋子耐用，人也要耐用', 'おばあちゃん曰く、袋も人も丈夫が一番', 'Grandma says: a bag should last, and so should you'],
    how: ['提著同款袋子的阿嬤', '同じ袋を提げたおばあちゃんから', 'From the grandma who carries one'], say: ['少年仔，這咖予你去市場裝菜。', 'お兄ちゃん、これ市場で使いなさい。', 'Here, young man. For when you go to market.'] },
  { id: 'chime', size: [1, 2], grade: 1, from: 'gift', givers: ['yukataLady', 'grandma'], day: 3, made: 'glass', tune: 'bell', name: ['金魚風鈴', '金魚の風鈴', 'Goldfish wind chime'], about: ['兩條金魚在裡面游，一有風就響', '金魚が二匹泳いでいる、風が吹くと鳴る', 'Two goldfish swim in it, and it rings with the wind'],
    how: ['夏天的味道，女客人送的', '夏のおすそわけ、女性のお客さんから', 'A bit of summer, from a lady customer'], say: ['逛風鈴市時看到的，跟這裡很搭。', '風鈴市で見つけました。ここに似合うと思って。', 'I saw it at the wind-chime fair. It belongs here.'] },
  { id: 'harmonica', size: [2, 1], grade: 1, from: 'gift', givers: ['bandman'], day: 4, made: 'metal', tune: 'harp', name: ['街頭口琴', '路上ライブのハーモニカ', 'Busker’s harmonica'], about: ['吹過三百場街頭，最後一首是在這裡吹的', '路上で三百回、最後の一曲はこの店で', 'Three hundred nights on the street, its last tune played here'],
    how: ['深夜來的樂手', '深夜のバンドマンから', 'From a musician late at night'], say: ['要出道了，這把跟我最久的，留給你。', 'デビューが決まった。一番長い相棒だ、預かって。', 'We got signed. This one’s been with me longest. Keep it.'] },
  { id: 'hidariuma', size: [2, 2], grade: 2, from: 'gift', givers: ['grandpa'], day: 6, made: 'wood', lucky: true, name: ['左馬', '左馬', 'Hidari-uma'], about: ['馬字反過來寫：客人會自己跑進門', '馬を逆さに書く：客が自分から駆け込んでくる', 'The horse written backwards: customers come galloping in'],
    how: ['下棋的老爺爺', '将棋好きのおじいちゃんから', 'From the old man who plays shogi'], say: ['我刻的。做生意的人家，都要擺一個。', 'わしが彫った。商売をする家には要るもんだ。', 'I carved it. Every shop ought to have one.'] },
  // (what friends send)
  { id: 'postcard', size: [2, 1], grade: 1, from: 'post', day: 4, made: 'paper', name: ['港口的明信片', '港からの絵はがき', 'Postcard from a harbour'], about: ['從很遠的地方寄來：「還記得那晚的烤魚」', '遠い国から「あの夜の焼き魚が忘れられない」', 'From far away: “I still dream of that grilled fish”'], how: ['招待過外國觀光客，等他寄來', '外国人観光客をもてなして、便りを待つ', 'Look after a foreign tourist, then wait for the post'] },
  { id: 'knife', size: [2, 1], grade: 2, from: 'post', day: 8, made: 'metal', name: ['師傅的柳刃', '親方の柳刃', 'The master’s yanagiba'], about: ['磨了三十年，短了一大截。師傅說：換你了', '三十年研いで、ずいぶん短くなった。「次はお前だ」', 'Thirty years on the stone, a hand shorter. “Your turn,” he wrote'], how: ['以前的師傅寄來的', '昔の親方から届く', 'Sent by his old master'] },
  { id: 'bear', size: [2, 2], grade: 2, from: 'post', day: 13, made: 'wood', name: ['木雕熊', '木彫りの熊', 'Carved bear'], about: ['市場的老朋友從北海道扛回來的，叼著一條鮭魚', '市場の旧友が北海道から担いできた、鮭をくわえた熊', 'An old friend at the fish market lugged it back from Hokkaido, salmon and all'], how: ['魚市場的老朋友旅行回來', '市場の旧友が旅から帰る', 'An old friend from the fish market comes back from a trip'] },
]
/** said by one of the floor's staff, him not at his fire to say it himself */
export const GIFT_THANKS_CREW: { zh: readonly string[]; ja: readonly string[]; en: readonly string[] } = {
  zh: ['謝謝您！老闆一回來我就跟他說。', '謝謝！老闆看到一定很高興。'],
  ja: ['ありがとうございます！店主が戻ったら伝えますね。', 'ありがとうございます！店主も喜びます。'],
  en: ['Thank you! I’ll tell the owner as soon as he’s back.', 'Thank you! The owner will be so pleased.'],
}
/** the owner's thanks for one, back over the bar */
export const GIFT_THANKS: { zh: readonly string[]; ja: readonly string[]; en: readonly string[] } = {
  zh: ['給我的？太客氣了，謝謝！', '哎呀，這怎麼好意思，謝謝你！', '謝謝，我會好好收著。', '有心了！下次來，招待你一杯。'],
  ja: ['え、俺に？ありがとうございます！', 'いやあ、お気遣いなく。ありがとう！', 'ありがとう、大事にしますよ。', 'うれしいなあ。次の一杯はおごりますよ。'],
  en: ['For me? You shouldn\'t have. Thank you!', 'Oh, you really needn\'t have. Thank you!', 'Thank you. I\'ll take good care of it.', 'That\'s kind of you! Your next drink\'s on me.'],
}
/** each by its id */
export const TREASURE_BY = Object.fromEntries(TREASURES.map((t) => [t.id, t])) as Readonly<Record<TreasureId, Treasure>>
