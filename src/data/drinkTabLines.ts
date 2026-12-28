// (item 1992) what's said over a drink one of the staff has out of the shop's fridges: put down to them as they take it; the owner's treat, and their thanks for it.
// The Chinese as it's said in Taiwan, the Japanese and the English as they'd be there; each pool's three tongues line up one for one.
import type { Pool } from './scoldLines'

/** `zh` 「可樂」, `unit` 「罐」, `ja` 「コーラ」, `en` 'cola' */
export const tabSays = (d: { zh: string; unit: string; ja: string; en: string }): Pool => ({
  zh: [`${d.zh}一${d.unit}，記我帳上。`, `口渴了，拿一${d.unit}${d.zh}，記我的。`, `${d.zh}一${d.unit}，從我薪水扣。`],
  ja: [`${d.ja}ひとつ、ツケといてください。`, `のど渇いた……${d.ja}、ツケでもらいます。`, `${d.ja}ひとつ、給料から引いといてください。`],
  en: [`One ${d.en}, on my tab.`, `Thirsty... a ${d.en}, put it down to me.`, `One ${d.en}, out of my pay.`],
})
export const BOSS_TREAT: Pool = {
  zh: ['飲料我請，辛苦了！', '不用記帳，算我的。', '今天很認真，飲料我請客。'],
  ja: ['飲み物は俺のおごりだ、お疲れさん。', 'ツケなくていい、俺が持つ。', '今日はよく頑張ってる、一杯おごるよ。'],
  en: ['That drink\'s on me. Good work!', 'Don\'t put it down, it\'s mine.', 'You\'re working hard today. My treat.'],
}
export const STAFF_TREATED: Pool = {
  zh: ['謝謝老闆！', '哇，那我不客氣了！', '老闆最好了！'],
  ja: ['ごちそうさまです！', 'わあ、遠慮なくいただきます！', '店長、最高です！'],
  en: ['Thanks, boss!', 'Oh, don\'t mind if I do!', 'You\'re the best, boss!'],
}
