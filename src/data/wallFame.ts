// (item 2034, the owner's 「門口名人簽名是漸進式獲得，剛開業時是在門口拍張照」 and, item 2036, 「簽名牆那個整體要符合邏輯」) What comes to hang by the way in, one thing at a
// time: whose each is (a name's own signature, a customer's keepsake, the owner's, the staff's, the post's), from which day, who among the customers leaves
// it, and what's said of it. How often and to whom it falls: game/play/wallFame. Each one's `id` is its piece's on the wall (shops/grill/decor/wallPhotos).
// Everyone and every name made up.
import type { GuestKind } from './guests'
import type { Say } from './treasures'

/** how it's come by, at the customer's own place (game/guests/signing): a board of the owner's signed, a hand pressed on it, a photograph signed, a note of their own
 * written, a keepsake just given (none said: a name's a board, anyone else's a keepsake) */
export type FameHow = 'board' | 'press' | 'photo' | 'note' | 'give'
/** whose it is: `famous`, a name's, asked for by the owner on a board of his; `guest`, a customer's own; `owner`; `crew`; `post`, sent in */
export type Whose = 'famous' | 'guest' | 'owner' | 'crew' | 'post'
export type FameId =
  | 'sign-photo0' | 'sign-photo1' | 'sign-card1' | 'sign-card2' | 'sign-card3' | 'sign-card4' | 'sign-card5' | 'sign-card6' | 'sign-card7'
  | 'sign-tegata' | 'sign-player' | 'sign-sticker' | 'sign-gyotaku' | 'sign-page' | 'sign-mat' | 'sign-cartoon' | 'sign-pouch'
  | 'cork-fish' | 'cork-thanks' | 'cork-saba' | 'cork-cat' | 'cork-boss' | 'cork-lost' | 'cork-toast' | 'cork-crayon' | 'cork-english' | 'cork-stamps'
  | 'cork-motto' | 'cork-omikuji' | 'cork-night' | 'cork-bday' | 'cork-wanted'
export type Fame = {
  id: FameId
  /** the signed wall, or the cork board under the shrine's shelf */
  on: 'sign' | 'cork'
  whose: Whose
  /** the first day (the shop's own count) it may come: the day an old shop's is dated, too */
  from: number
  /** the sorts of customer it's from; `wide`, those who'll do once none of them's been for days (none: only ever one of them, a wrestler's hand a wrestler's) */
  who?: readonly GuestKind[]
  wide?: readonly GuestKind[]
  /** the shop's stars it takes */
  stars?: number
  /** left on a wet night, or one without a crowd */
  quiet?: true
  /** come by an event of its own, at no pace: the first full house, the first trip, the hundredth day */
  once?: 'house' | 'trip' | 'day'
  how?: FameHow
  /** what it is, whose, in a line of the log and on its card */
  what: Say
  /** (a name's) what the staff whisper among themselves as they see who's sat down */
  spot?: Say
  /** what's said with it: by the one who's written it as it's handed over, or by the owner of his own and what's come by post */
  say?: Say
}

export const WALL_FAME: readonly Fame[] = [
  // ---- the customers' own, from the first days
  { id: 'sign-card4', on: 'sign', whose: 'guest', from: 3, who: ['officeLady', 'gyaru', 'florist'], wide: ['maidCoser', 'nurse', 'yukataLady', 'cabinCrew'],
    what: ['林小雨送的拍立得', '林小雨さんのチェキ', 'Xiaoyu’s instant photo'], say: ['好吃到差點哭出來。這張給你們貼。', 'おいしくて泣きそうでした。これ、貼ってください。', 'It nearly made me cry. This one’s for your wall.'] },
  { id: 'sign-card5', on: 'sign', whose: 'guest', from: 5, who: ['constructionWorker', 'uncle', 'marketWorker'], wide: ['taxiDriver', 'salaryman', 'offShiftChef', 'postman', 'fireCorps', 'grandpa'],
    what: ['常客阿翔送的木札', '常連の阿翔さんの木札', 'the wooden tag from Ahsiang, a regular'], say: ['木頭是我自己刨的，祝你生意興隆。', '板は自分で削ったんだ。商売繁盛でな。', 'Planed it myself. Here’s to good business.'] },
  { id: 'sign-mat', on: 'sign', whose: 'guest', from: 7, how: 'note', who: ['foreignTourist'],
    what: ['拿坡里來的 Marco 寫的杯墊', 'ナポリの Marco さんのコースター', 'Marco of Naples’ beer mat'], say: ['Best saba in town! 這張留給你們。', 'Best saba in town! これ、置いていくよ。', 'Best saba in town! This is for you.'] },
  // ---- the names, asked for a board
  { id: 'sign-cartoon', on: 'sign', whose: 'famous', from: 10, who: ['collegeStudent', 'bandman'], wide: ['salaryman', 'uncle', 'offShiftChef', 'civilServant'],
    what: ['漫畫家墨魚畫的老闆', '漫画家・墨魚さんの描いた大将', 'the owner, by the cartoonist Moyu'], spot: ['那位是不是漫畫家墨魚？我有買他的漫畫！', 'あの方、漫画家の墨魚さんじゃない？単行本、持ってます！', 'Isn’t that Moyu, the cartoonist? I’ve got all the books!'],
    say: ['老闆的鬍子太好畫了，一筆就像。', '大将のひげ、描きやすくて助かります。', 'That moustache draws itself.'] },
  { id: 'sign-card6', on: 'sign', whose: 'famous', from: 12, who: ['yukataLady', 'officeLady'], wide: ['cabinCrew', 'gyaru', 'florist', 'nurse', 'maidCoser'],
    what: ['女演員美咲的金箔色紙', '女優・美咲さんの金箔色紙', 'the actress Misaki’s gold-leaf board'], spot: ['那位……是演員美咲吧？小聲一點。', 'あの方……女優の美咲さんですよね？しーっ。', 'Is that… Misaki, the actress? Keep it down.'],
    say: ['拍戲這幾天，就靠這裡的魚了。我會再來。', '撮影のあいだ、ここの魚に救われました。また来ますね。', 'Your fish got me through this shoot. I’ll be back.'] },
  { id: 'sign-card7', on: 'sign', whose: 'famous', from: 14, quiet: true, who: ['grandpa', 'monk'], wide: ['uncle', 'grandma', 'yukataLady', 'civilServant'],
    what: ['俳人青嵐的短冊', '俳人・青嵐さんの短冊', 'a haiku slip by the poet Seiran'], spot: ['那位是寫俳句的青嵐老師吧？', 'あの方、俳人の青嵐先生では？', 'Isn’t that Seiran, the haiku poet?'],
    say: ['等串的時候，剛好得了一句。', '串を待つ間に、一句できましてな。', 'A verse came to me while the skewers grilled.'] },
  { id: 'sign-gyotaku', on: 'sign', whose: 'owner', from: 17,
    what: ['老闆在明石釣的真鯛，拓下來了', '大将が明石で釣った真鯛の魚拓', 'the owner’s sea bream from Akashi, printed in ink'], say: ['今天一早在明石釣到一尾真鯛，一尺七寸，拓下來了。', '今朝、明石で真鯛が上がった。一尺七寸、魚拓に取ったぞ。', 'Caught a bream off Akashi this morning, half a metre of it. Took a print.'] },
  { id: 'sign-tegata', on: 'sign', whose: 'famous', from: 20, how: 'press', who: ['wrestler'],
    what: ['力士鯖ノ海的手形', '力士・鯖ノ海の手形', 'the wrestler Sabanoumi’s handprint'], spot: ['是鯖ノ海！炭火部屋的那位力士！', '鯖ノ海だ！炭火部屋の！', 'It’s Sabanoumi! From the Sumibi stable!'],
    say: ['吃得很飽。手借你們按一個。', 'ごっつぁんです。手形、押しときます。', 'Good food. Here, have my hand.'] },
  { id: 'sign-page', on: 'sign', whose: 'post', from: 22, stars: 4,
    what: ['雜誌《巷食》介紹這間店的一頁', '雑誌『巷食』のこの店の記事', 'the page on this shop from Alley Eats'], say: ['《巷食》寄來這一期，有一頁寫我們。', '『巷食』の今月号が届いた。うちの記事が一ページ。', 'Alley Eats sent this month’s issue: there’s a page on us.'] },
  { id: 'sign-player', on: 'sign', whose: 'famous', from: 23, who: ['ballPlayer'],
    what: ['投手 Riky（17 號）的簽名色紙', '投手・Riky（背番号 17）のサイン色紙', 'number 17, the pitcher Riky’s signed board'], spot: ['17 號的 Riky！今天完投的那個投手！', '背番号 17 の Riky だ！今日完投したピッチャーですよ！', 'Number 17, Riky! He pitched the whole game today!'],
    say: ['贏球就想吃這個。', '勝った日は、これが食いたくて。', 'A win calls for this.'] },
  { id: 'sign-card2', on: 'sign', whose: 'famous', from: 27, who: ['housewife', 'cabinCrew', 'officeLady'], wide: ['florist', 'yukataLady', 'gyaru', 'nurse'],
    what: ['美食家さくら的圓色紙', '食通・さくらさんの丸色紙', 'the food critic Sakura’s round board'], spot: ['那位是美食家さくら，她在數第幾家……', '食通のさくらさんだ。何軒目か数えてる……', 'That’s Sakura, the food critic. She’s counting shops…'],
    say: ['吃遍烤魚店，這裡是第一百家。', '焼き魚めぐり、ここが百軒目です。', 'A hundred grills, and this is the hundredth.'] },
  { id: 'sign-card1', on: 'sign', whose: 'famous', from: 29, stars: 4.2, who: ['uncle', 'grandpa'], wide: ['civilServant', 'salaryman', 'monk', 'taxiDriver'],
    what: ['作家黒川的色紙', '作家・黒川さんの色紙', 'the writer Kurokawa’s signed board'], spot: ['那位是不是作家黒川？專寫烤魚的那位……', 'あの方、作家の黒川さんでは？焼き魚の本の……', 'Isn’t that Kurokawa, who writes about grilled fish?'],
    say: ['寫烤魚寫了三十年，這張寫得最順。', '焼き魚を書いて三十年。この一枚は、筆がよく走った。', 'Thirty years of writing about fish, and this one came easiest.'] },
  { id: 'sign-photo0', on: 'sign', whose: 'famous', from: 31, how: 'photo', who: ['bandman'],
    what: ['歌手 Shiro 的簽名合照', '歌手・Shiro さんのサイン入り写真', 'a photo with the singer Shiro, signed'], spot: ['是歌手 Shiro！剛剛就在天滿開唱！', '歌手の Shiro だ！さっき天満で歌ってた！', 'He was just on stage in Tenma! He really came!'],
    say: ['唱完就餓了。合照？來，一起。', '歌うと腹が減るんだ。写真？いいよ、撮ろう。', 'Singing’s hungry work. A photo? Sure, everyone in.'] },
  { id: 'sign-sticker', on: 'sign', whose: 'post', from: 35, stars: 4.3,
    what: ['節目《飢情大探索》的推薦貼紙', '番組『飢情大探索』のおすすめ店ステッカー', 'the sticker from Hunger Hunters, the TV show'], say: ['上次來拍的節目播了，寄來這張推薦貼紙。', 'この前の取材が放送されて、おすすめ店のステッカーが届いた。', 'The show that filmed here went out, and they’ve sent this sticker.'] },
  { id: 'sign-card3', on: 'sign', whose: 'post', from: 100, once: 'day',
    what: ['健與結衣祝賀開店百日的黑卡', '健さん・結衣さんの開店百日祝い', 'Ken and Yui’s card for the hundredth day'], say: ['開店一百天了！做美食節目的健和結衣送卡片來。', '開店百日！食べ歩き番組の健さんと結衣さんからカードが届いた。', 'A hundred days open! A card from Ken and Yui, of the food show.'] },
  { id: 'sign-pouch', on: 'sign', whose: 'owner', from: 1, once: 'house',
    what: ['第一次客滿的大入袋', '初めて満席の夜の大入袋', 'the envelope from the first full house'], say: ['客滿了！大入袋，每個人都有。', '満席だ！大入袋、みんなにな。', 'Full house! An envelope for everyone.'] },
  { id: 'sign-photo1', on: 'sign', whose: 'owner', from: 1, once: 'trip',
    what: ['開店那天的合照', '開店の日の写真', 'the opening-day photo'], say: ['旅行的合照換進大框，開店那張掛到簽名牆。', '旅行の写真を大きい額に、開店の日のはサインの壁に移そう。', 'The trip’s photo goes in the big frame; opening day moves to the signed wall.'] },
  // ---- the cork board's notes, on the nights between
  { id: 'cork-fish', on: 'cork', whose: 'guest', from: 2, who: ['collegeStudent', 'gyaru', 'officeLady', 'schoolgirl'], wide: ['foreignTourist', 'maidCoser', 'salaryman', 'florist'], what: ['客人拍的烤魚', 'お客さんの撮った焼き魚', 'a customer’s photo of the fish'] },
  { id: 'cork-thanks', on: 'cork', whose: 'guest', from: 4, how: 'note', who: ['salaryman', 'officeLady', 'civilServant'], wide: ['postman', 'nurse', 'taxiDriver', 'uncle'], what: ['上班族的「謝謝招待」', '会社員の「ごちそうさま」', 'an office worker’s thank-you'] },
  { id: 'cork-saba', on: 'cork', whose: 'guest', from: 6, who: ['uncle', 'marketWorker', 'salaryman'], wide: ['grandpa', 'constructionWorker', 'housewife', 'collegeStudent'], what: ['圈起來的小票：必點', '丸をつけたレシート「必食」', 'a receipt with the mackerel circled'] },
  { id: 'cork-cat', on: 'cork', whose: 'guest', from: 8, who: ['schoolgirl', 'maidCoser', 'florist'], wide: ['schoolboy', 'collegeStudent', 'nurse', 'housewife', 'gyaru'], what: ['客人拍的門口的貓', 'お客さんの撮った玄関の猫', 'a customer’s photo of the doorstep cat'] },
  { id: 'cork-boss', on: 'cork', whose: 'guest', from: 9, how: 'note', who: ['gyaru', 'officeLady', 'housewife'], wide: ['schoolgirl', 'nurse', 'ama', 'grandma', 'florist'], what: ['女客人寫的「老闆好帥」', '女性客の「大将かっこいい」', 'a note: the owner’s so handsome'] },
  { id: 'cork-lost', on: 'cork', whose: 'crew', from: 11, what: ['員工貼的失物招領', 'スタッフの貼った落とし物のお知らせ', 'the staff’s lost and found'] },
  { id: 'cork-toast', on: 'cork', whose: 'guest', from: 13, who: ['salaryman', 'officeLady', 'civilServant'], wide: ['constructionWorker', 'marketWorker', 'nurse', 'uncle'], what: ['同事聚餐的合照', '会社の飲み会の写真', 'a photo of colleagues out for a drink'] },
  { id: 'cork-crayon', on: 'cork', whose: 'guest', from: 15, how: 'note', who: ['kid', 'kidGirl'], wide: ['housewife'], what: ['小晴畫的老闆與魚', 'はるなちゃんの描いた大将と魚', 'Haruna’s drawing of the owner and a fish'] },
  { id: 'cork-english', on: 'cork', whose: 'guest', from: 16, how: 'note', who: ['foreignTourist'], what: ['Tom 寫的卡片', 'Tom さんのカード', 'Tom’s card'] },
  { id: 'cork-stamps', on: 'cork', whose: 'guest', from: 18, who: ['constructionWorker', 'uncle', 'marketWorker'], wide: ['taxiDriver', 'salaryman', 'offShiftChef', 'postman', 'grandpa'], what: ['阿翔的集點卡', '阿翔さんのスタンプカード', 'Ahsiang’s stamp card'] },
  { id: 'cork-motto', on: 'cork', whose: 'crew', from: 19, what: ['員工抄的老闆語錄', 'スタッフの書いた大将の名言', 'the owner’s motto, by the staff'] },
  { id: 'cork-omikuji', on: 'cork', whose: 'guest', from: 21, who: ['shrineMaiden', 'yukataLady', 'grandma'], wide: ['ama', 'grandpa', 'monk', 'housewife', 'officeLady'], what: ['客人抽到的大吉', 'お客さんの引いた大吉', 'a customer’s great-luck slip'] },
  { id: 'cork-night', on: 'cork', whose: 'guest', from: 24, who: ['grandpa', 'housewife', 'grandma'], wide: ['uncle', 'ama', 'civilServant', 'postman'], what: ['鄰居拍的夜裡的店', 'ご近所さんの撮った夜の店', 'a neighbour’s photo of the shop at night'] },
  { id: 'cork-bday', on: 'cork', whose: 'guest', from: 26, how: 'note', who: ['kid', 'kidGirl'], wide: ['housewife'], what: ['小翔六歲的生日卡', 'しょうくん六歳の誕生日カード', 'Sho’s birthday card, six today'] },
  { id: 'cork-wanted', on: 'cork', whose: 'crew', from: 28, what: ['員工貼的徵人啟事：限貓', 'スタッフの貼った試食係募集（猫に限る）', 'the staff’s ad for a taster, cats only'] },
]
/** each by its id */
export const FAME_BY = Object.fromEntries(WALL_FAME.map((f) => [f.id, f])) as Readonly<Record<FameId, Fame>>

export const howOf = (f: Fame): FameHow => f.how ?? (f.whose === 'famous' ? 'board' : 'give')

type Lines = { zh: readonly string[]; ja: readonly string[]; en: readonly string[] }
/** the owner asking a name for one, a blank board in his hand; a wrestler for his hand; a singer to sign the photograph they've just had taken */
export const FAME_ASK: Readonly<Record<'board' | 'press' | 'photo', Lines>> = {
  board: {
    zh: ['可以請您簽一張嗎？', '不好意思，能幫我們簽個名嗎？'],
    ja: ['サインを一枚、お願いできますか？', 'すみません、色紙にサインをいただけますか？'],
    en: ['Would you sign one for us?', 'Sorry to ask: could we have your autograph?'],
  },
  press: { zh: ['可以請您按個手印嗎？'], ja: ['手形を一枚、いただけますか？'], en: ['Could we have your handprint?'] },
  photo: { zh: ['剛剛的合照，可以請您簽個名嗎？'], ja: ['さっきの写真に、サインをいただけますか？'], en: ['Would you sign the photo we just took?'] },
}
/** a customer with a note for the board (the ones with no word of their own) */
export const NOTE_SAYS: Lines = {
  zh: ['這張可以貼在你們牆上嗎？', '寫了一張給你們。', '這個給你們貼。'],
  ja: ['これ、壁に貼ってもらえますか？', '一枚、書いてみました。', 'これ、貼ってください。'],
  en: ['Could this go on your board?', 'I wrote you something.', 'Here, for your board.'],
}
/** the owner to himself, the last of the night's hung, the shop shut */
export const FAME_HUNG: Lines = {
  zh: ['嗯，掛正了。', '掛這裡，客人一進門就看得到。', '又多了一張。'],
  ja: ['よし、まっすぐだ。', 'ここなら、入ってすぐ見える。', 'また一枚、増えたな。'],
  en: ['There. Straight.', 'Right here, first thing they’ll see.', 'One more for the wall.'],
}
/** and the owner's thanks for that */
export const NOTE_THANKS: Lines = {
  zh: ['謝謝，打烊後就貼上去。', '好，一定貼。'],
  ja: ['ありがとうございます。閉店後に貼りますね。', 'はい、必ず貼ります。'],
  en: ['Thank you. It goes up after closing.', 'It’ll be up there tonight.'],
}
/** one of the staff's, for either, him away from his fire */
export const CREW_THANKS: Lines = {
  zh: ['謝謝您！我先收好，等一下拿給老闆。', '謝謝！老闆看到一定很高興。'],
  ja: ['ありがとうございます！お預かりして、店主に渡しますね。', 'ありがとうございます！店主も喜びます。'],
  en: ['Thank you! I’ll keep it safe for the owner.', 'Thank you! The owner will be so pleased.'],
}
/** the owner's thanks for one, and for a name's */
export const FAME_THANKS: Lines = {
  zh: ['謝謝！打烊後就掛起來。', '真的可以嗎？謝謝，一定掛在最顯眼的地方。', '太感謝了，我會好好掛著。'],
  ja: ['ありがとうございます！店を閉めたら飾ります。', 'いいんですか？一番目立つ所に飾りますよ。', 'ありがたい。大事に飾らせてもらいます。'],
  en: ['Thank you! It goes up as soon as we close.', 'Really? Thank you. It’ll have the best spot on the wall.', 'I’m much obliged. It’ll hang where everyone can see it.'],
}
