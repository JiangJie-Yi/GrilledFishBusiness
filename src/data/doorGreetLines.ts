// (item 1701, the owner's 「員工進門，彼此的互動及打招呼要有，必較有活人感。」) What the staff say to each other as one of them comes in for the day
// or goes home (game/staff/doorGreet's Say): hello for the time of day (in Japanese おはようございます whatever the hour, as a shop's staff
// say it the first time they see each other in a day; お疲れさまです later on), a word more between friends, something sweet between a
// couple; going home 「先走了」 / お先に失礼します, answered 「辛苦了」 / お疲れさまでした. Over their heads only.
import type { Lang } from './i18n'

type Lines = Record<Lang, readonly string[]>
/** the time of day (game/staff/doorGreet's dayPart) */
export type DayPart = 'morning' | 'afternoon' | 'evening' | 'late'
/** what's said: hello for the time of day, a word more (friends), something sweet (a couple); going home, 「先走了」 (theirs, the owner not
 * there to say it to), 「辛苦了」, a word more, something sweet; (item 1975) off for their break (theirs), what they're told, and as they're in again from it */
export type Say = 'hi' | 'hiMore' | 'hiSweet' | 'leave' | 'bye' | 'byeMore' | 'byeSweet' | 'offEat' | 'byeEat' | 'backEat'

/** hello, for the time of day */
export const DOOR_HI: Record<DayPart, Lines> = {
  morning: { zh: ['早安！', '早～'], ja: ['おはようございます！', 'おはよう！'], en: ['Morning!', 'Morning~'] },
  afternoon: { zh: ['午安～', '來啦！'], ja: ['おはようございます！', 'お疲れさまです！'], en: ['Afternoon!', 'Oh, you\'re in!'] },
  evening: { zh: ['晚上好～', '來啦，辛苦了！'], ja: ['お疲れさまです！', 'おはようございます！'], en: ['Evening!', 'Hey, there you are!'] },
  late: { zh: ['這麼晚還來，辛苦了！'], ja: ['遅くまでお疲れさまです！'], en: ['This late? Thanks for coming!'] },
}
/** the rest of what's said */
export const DOOR_SAY: Record<Exclude<Say, 'hi'>, Lines> = {
  hiMore: {
    zh: ['今天看起來精神不錯喔！', '等等一起加油！', '外面冷不冷？'],
    ja: ['今日も元気そうだね！', '今日も一緒にがんばろう！', '外、寒かった？'],
    en: ['You look lively today!', "Let's do this today!", 'Cold out there?'],
  },
  hiSweet: {
    zh: ['你來啦…', '嘿，等你好久了。'],
    ja: ['来たね…', 'ふふ、待ってたよ。'],
    en: ['You\'re here...', 'Hey, I was waiting for you.'],
  },
  leave: { zh: ['先走了！', '我先走囉～'], ja: ['お先に失礼します！', 'お先です！'], en: ["I'm off!", 'Heading out first!'] },
  bye: { zh: ['辛苦了！', '辛苦啦～'], ja: ['お疲れさまでした！', 'お疲れさまです！'], en: ['Good work!', 'Thanks, see you!'] },
  byeMore: {
    zh: ['辛苦了，明天見！', '辛苦啦，回去好好休息！'],
    ja: ['お疲れ！また明日ね！', 'お疲れさま、ゆっくり休んでね！'],
    en: ['Good work, see you tomorrow!', 'Thanks, get some rest!'],
  },
  byeSweet: {
    zh: ['路上小心喔…', '到家傳個訊息給我。'],
    ja: ['気をつけて帰ってね…', '着いたら連絡してね。'],
    en: ['Get home safe...', 'Text me when you\'re home.'],
  },
  offEat: { zh: ['我去吃飯囉～'], ja: ['休憩いただきます～'], en: ['Off for a bite!'] },
  byeEat: { zh: ['慢慢吃，這邊我顧！', '去吧，多吃點！'], ja: ['いってらっしゃい、ここは任せて！', 'ゆっくりしてきてね！'], en: ["Take your time, I've got this!", 'Go on, eat plenty!'] },
  backEat: { zh: ['回來啦！', '吃飽了嗎？'], ja: ['おかえり！', 'ちゃんと食べた？'], en: ['Welcome back!', 'Had enough to eat?'] },
}
/** a line of it, for the time of day (`min`, the clock's minutes) */
export const doorLines = (say: Say, part: DayPart, lang: Lang) => (say === 'hi' ? DOOR_HI[part] : DOOR_SAY[say])[lang]
