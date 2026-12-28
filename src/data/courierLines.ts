// (item 2002, the owner's 「圖5，送貨員來要有互動感，包括客人或任何人也需要，不能無視」) What's said to a supplier's driver as he comes, goes by and is off (game/staff/courierMeet has who and when), and his
// own few words on his way through. Nothing in them that isn't so: who's come (`van`), and whether he's putting it down at the door or carrying it all the way in.
import type { Lang } from './i18n'

type Van = 'food' | 'drinks' | 'goods'
type Lines = Readonly<Record<Lang, readonly string[]>>
/** who's speaking to him */
export type MeetWho = 'owner' | 'staff' | 'child' | 'old' | 'regular' | 'plain'

const OWNER_COME: Readonly<Record<'door' | 'in', Lines>> = {
  door: { zh: ['喔，來得正好！', '來啦！放門口就好。'], ja: ['おっ、いいところに！', '来たか！入口に置いといてくれ。'], en: ['Oh, right on time!', 'There you are! By the door is fine.'] },
  in: { zh: ['喔，來得正好！', '來啦！麻煩搬到後面。'], ja: ['おっ、いいところに！', '来たか！奥まで頼むよ。'], en: ['Oh, right on time!', 'There you are! In the back, please.'] },
}
const OWNER_BY: Lines = { zh: ['辛苦啦！', '小心腳下。'], ja: ['ご苦労さん！', '足元、気をつけてな。'], en: ['Good work!', 'Mind your step.'] }
const OWNER_BYE: Lines = { zh: ['路上小心！', '慢走，下次也拜託啦！'], ja: ['気をつけてな！', 'おう、次も頼むよ！'], en: ['Drive safe!', 'Bye now, see you next time!'] }
/** (not 「辛苦了」: that's how whoever signs for it begins, data/deliveryText's signerSays, a moment after) */
const STAFF_COME: Lines = { zh: ['啊，貨到了！', '麻煩你了！'], ja: ['あ、荷物が来ました！', 'いつもどうも！'], en: ['Oh, the delivery!', 'Thanks for coming!'] }
const STAFF_BY: Lines = { zh: ['辛苦了。', '這邊請過。'], ja: ['お疲れさまです。', 'こちらどうぞ。'], en: ['Thank you.', 'This way, go ahead.'] }
const STAFF_BYE: Lines = { zh: ['慢走！', '謝謝，路上小心！'], ja: ['ありがとうございました！', 'お気をつけて！'], en: ['Bye!', 'Thank you, take care!'] }
const CHILD: Lines = { zh: ['哇，好多箱子！', '好大的車！', '裡面裝什麼呀？'], ja: ['わあ、箱がいっぱい！', '大きい車！', '中、なに入ってるの？'], en: ['Wow, so many boxes!', 'What a big truck!', "What's in there?"] }
const OLD: Lines = { zh: ['年輕人，辛苦囉。', '小心腰，慢慢搬。'], ja: ['若いの、ご苦労さん。', '腰に気をつけてな。'], en: ['Hard at work, young one.', 'Mind your back, take it slow.'] }
/** (someone who's often here, of what's come) */
const REGULAR: Readonly<Record<Van, Lines>> = {
  food: { zh: ['喔，新鮮的來了！', '這家的魚是你送的啊？'], ja: ['おっ、新鮮なのが来たね！', 'ここの魚、あんたが運んでるのか。'], en: ['Oh, the fresh stuff is here!', 'So you bring the fish here?'] },
  drinks: { zh: ['酒來了，太好了！', '這麼重，辛苦了。'], ja: ['酒が来た、ありがたい！', '重いのに、ご苦労さん。'], en: ['The drinks are here, good!', "That's heavy. Good work."] },
  goods: { zh: ['又補貨啦？生意不錯喔。', '這麼多東西，辛苦了。'], ja: ['また仕入れ？繁盛してるね。', 'たくさんだね、ご苦労さん。'], en: ['Restocking? Business must be good.', "That's a lot. Good work."] },
}
const PLAIN: Lines = { zh: ['辛苦了。', '啊，我讓一下。'], ja: ['お疲れさまです。', 'あ、どうぞ。'], en: ['Hello.', 'Oh, go ahead.'] }

/** what `who` has to say to him: as he comes, goes by, or is off (`inside`: he's carrying it all the way in) */
export function toCourier(who: MeetWho, when: 'come' | 'by' | 'go', van: Van, inside: boolean, lang: Lang): readonly string[] {
  if (who === 'owner') return (when === 'come' ? OWNER_COME[inside ? 'in' : 'door'] : when === 'go' ? OWNER_BYE : OWNER_BY)[lang]
  if (who === 'staff') return (when === 'come' ? STAFF_COME : when === 'go' ? STAFF_BYE : STAFF_BY)[lang]
  return (who === 'child' ? CHILD : who === 'old' ? OLD : who === 'regular' ? REGULAR[van] : PLAIN)[lang]
}
/** his own: with his arms full through a narrow place; somebody come up to the door he's before */
export const COURIER_SAYS: Readonly<Record<'letBy' | 'afterYou' | 'vanBy' | 'vanHush' | 'vanThanks', Lines>> = {
  /** (item 2022) out of his cab: the line stood in his truck's way, by day and with the neighbours asleep; past them */
  vanBy: { zh: ['不好意思，車子借過一下！', '麻煩讓一讓，車要過囉！', '抱歉抱歉，過一下就好！'], ja: ['すみません、車が通ります！', 'ちょっとだけ、前を失礼します！', 'すみませーん、通してくださーい！'], en: ['Excuse me, van coming through!', 'Could you let me by, please?', 'Sorry, just squeezing past!'] },
  vanHush: { zh: ['不好意思，借過一下……', '抱歉，車子過一下就好……'], ja: ['すみません、車が通ります……', '夜分にすみません、前を失礼します……'], en: ['Sorry, could I get by...', 'Excuse me, just getting past...'] },
  vanThanks: { zh: ['謝謝大家！', '謝謝，不好意思啊！'], ja: ['ありがとうございます！', 'どうもすみません！'], en: ['Thank you!', 'Thanks, sorry about that!'] },
  letBy: { zh: ['借過一下，謝謝！', '不好意思，借過～'], ja: ['すみません、通ります！', '失礼、後ろ通ります！'], en: ['Excuse me, coming through!', 'Sorry, just getting by!'] },
  afterYou: { zh: ['您先請！', '不好意思，請進！'], ja: ['お先にどうぞ！', 'すみません、どうぞ！'], en: ['After you!', 'Sorry, go ahead!'] },
}
/** (item 2022) one of those in the line, his horn sounded behind them, to the rest as they step in */
export const LINE_ASIDE: Lines = {
  zh: ['車子要過，靠邊一點。', '啊，擋到車了。', '來，讓一下車。'], ja: ['車が通るよ、寄って寄って。', 'あ、車だ、よけよう。', 'おっと、道をふさいでた。'], en: ['Van coming, step in a bit.', "Oh, we're in its way.", 'Mind the van.'],
}
