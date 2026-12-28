import type { SaidPool } from '@/data/talkLines'

/**
 * (item 2024) What's said about the dearest dishes (the lobster, the kinki), each in the three languages: ordering one, by what they've come for (game/guests/purse's Occasion; `{l}` all they're having, the
 * same as data/talkLines' ORDER), true of one sat on their own as of two; and, as it's set down, by somebody near them who's looked round at it (`{d}` the dish), and by the one it's for.
 */
export const TREAT_ORDER: Record<'host' | 'celebrate' | 'regular' | 'traveller', SaidPool> = {
  host: {
    zh: ['案子談成了！{l}，今天不看價錢。', '獎金剛下來，{l}，麻煩老闆！', '先來試試，下次帶客戶來：{l}。'],
    ja: ['契約が取れた！{l}、今日は値段を見ないぞ。', 'ボーナス出たんで、{l}お願いします！', '次は取引先を連れてくるから、まず味見に{l}。'],
    en: ["We closed the deal! {l}, and hang the price.", 'Bonus came in today. {l}, please!', "I'm bringing a client next time, so let me try it first: {l}."],
  },
  celebrate: {
    zh: ['今天有好事，要好好慶祝：{l}！', '一年就這麼一次，{l}！', '等這一天等好久了，{l}，麻煩你！'],
    ja: ['今日はお祝いなの、{l}！', '年に一度だもの、{l}！', 'この日をずっと待ってたの。{l}、お願いします！'],
    en: ["There's something to celebrate tonight: {l}!", 'Once a year, why not? {l}!', "I've been looking forward to this for ages. {l}, please!"],
  },
  regular: {
    zh: ['今天要吃好一點：{l}！', '忍了一個月，就等這個：{l}！', '到這個年紀，對自己好一點。{l}。'],
    ja: ['今日は贅沢するぞ、{l}！', 'ひと月がまんしたんだ、{l}！', 'この歳になったら自分にご褒美だ。{l}。'],
    en: ["I'm eating well tonight: {l}!", "A month I've held out for this. {l}!", "At my age you treat yourself. {l}."],
  },
  traveller: {
    zh: ['就是為了這個來的，{l}！', '旅行就是要吃好的，{l}！', '難得來一趟，{l}，拜託了！'],
    ja: ['これを食べに来ました、{l}！', '旅先ではいいものを食べないと、{l}！', 'せっかく来たんだし、{l}、お願いします！'],
    en: ['This is what I came for: {l}!', 'You have to eat well when you travel. {l}!', "I've come all this way. {l}, please!"],
  },
}
/** somebody near by, as it's set down */
export const TREAT_SEEN: SaidPool = {
  zh: ['哇，那盤{d}也太大了吧！', '好香……那是{d}嗎？', '看隔壁那盤{d}，我口水都要流下來了。'],
  ja: ['うわ、あの{d}、でかっ！', 'いい匂い……あれ、{d}？', '隣の{d}、見てるだけでよだれが……。'],
  en: ['Whoa, look at the size of that {d}!', 'That smells amazing. Is it the {d}?', "I can't take my eyes off that {d}."],
}
/** and whoever it's for */
export const TREAT_SERVED: SaidPool = {
  zh: ['來了來了！先拍一張。', '光看就值得了。', '這個油光……開動了！'],
  ja: ['きたきた！まず写真を一枚。', '見てるだけでもう満足。', 'この照り……いただきます！'],
  en: ['Here it is! One picture first.', 'Worth it for the look alone.', "Look at that shine. Let's eat!"],
}
