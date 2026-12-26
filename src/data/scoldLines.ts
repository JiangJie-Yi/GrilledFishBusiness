/**
 * (item 1694, the owner's 「員工表現不好的時候，老闆會念他，而且這會影響老闆和員工之間的關係。」) What the owner says telling one of his staff
 * off (game/staff/scold's kinds and what for), what they say back, his thanks after a rush got through and theirs. A shop in Taiwan: the
 * Chinese as a Taiwanese owner says it, the Japanese as a Japanese one would. Each pool's three tongues line up one for one.
 */
import type { Spoken } from './commuteLines'

export type Pool = { zh: readonly string[]; ja: readonly string[]; en: readonly string[] }

/** the owner's word: caught asleep at their post (`doze`); worn out and asleep, only a word (`chide`); food gone cold at the pass while they
 * stood about (`pass`); a second time the same day (`nag`) */
export const BOSS_SCOLD: Record<'doze' | 'chide' | 'pass' | 'nag', Pool> = {
  doze: {
    zh: ['上班時間在睡覺？客人都看到了！', '醒醒！這裡不是你家。', '站著也能睡？振作一點！'],
    ja: ['勤務中に居眠りか？お客さんに見られてるぞ！', '起きろ！ここは家じゃないぞ。', '立ったまま寝るな、しっかりしろ！'],
    en: ['Asleep on the job? The customers can see you!', 'Wake up! This isn\'t your living room.', 'Sleeping standing up? Pull yourself together!'],
  },
  chide: {
    zh: ['累了就跟我說，別在這裡睡著。', '撐不住先去喝口水，別睡在客人面前。'],
    ja: ['疲れたなら言え、ここで寝るなよ。', 'きついなら水でも飲んでこい、客の前で寝るな。'],
    en: ['If you\'re that tired, tell me. Don\'t nod off out here.', 'Go and have some water if you\'re flagging, not a nap in front of the customers.'],
  },
  pass: {
    zh: ['菜好了沒看到嗎？快端出去，都要涼了！', '出餐口的菜在等人，還站著幹嘛？', '眼睛看出餐口！客人在等了。'],
    ja: ['料理上がってるぞ、冷めちまう、早く出せ！', '出来てる料理が待ってるのに、何突っ立ってる？', 'パスを見ろ！お客さんが待ってるぞ。'],
    en: ['Can\'t you see the food\'s up? Get it out before it\'s cold!', 'Plates waiting at the pass and you\'re just standing there?', 'Eyes on the pass! People are waiting.'],
  },
  nag: {
    zh: ['又是你？今天第二次了。', '我剛剛才講過，怎麼又來了？', '同樣的事要我講幾次？'],
    ja: ['またお前か？今日二回目だぞ。', 'さっき言ったばかりだろ、またか？', '同じこと何回言わせるんだ？'],
    en: ['You again? That\'s twice today.', 'I only just told you. Again?', 'How many times do I have to say it?'],
  },
}

/** what they say back: to a telling-off, to a word when worn out, to being nagged */
export const STAFF_SCOLDED: Record<'scold' | 'chide' | 'nag', Pool> = {
  scold: {
    zh: ['對不起，老闆，我會注意。', '是……不會再犯了。', '抱歉，我馬上去。'],
    ja: ['すみません、気をつけます。', 'はい……もうしません。', '申し訳ありません、すぐ行きます。'],
    en: ['Sorry, boss. I\'ll watch it.', 'Yes... it won\'t happen again.', 'Sorry, on it now.'],
  },
  chide: {
    zh: ['不好意思……我還撐得住。', '謝謝老闆，我去洗把臉。'],
    ja: ['すみません……まだ大丈夫です。', 'ありがとうございます、顔洗ってきます。'],
    en: ['Sorry... I can keep going.', 'Thanks, boss. I\'ll splash some water on my face.'],
  },
  nag: {
    zh: ['……是。', '我知道了啦……', '……對不起。'],
    ja: ['……はい。', 'わかってますって……', '……すみません。'],
    en: ['...Yes.', 'I know, I know...', '...Sorry.'],
  },
}

/** the owner's thanks, a rush got through with no one complaining of the wait (item 1983: one of them in with him, to that one); and theirs back */
export const BOSS_CHEER: Spoken = {
  to: {
    one: {
      zh: ['好，撐過去了！辛苦你了。', '剛剛那波做得漂亮！', '不錯喔，一個客人都沒讓他等太久。'],
      ja: ['よし、乗り切った！お疲れさん。', 'さっきの波、見事だったぞ！', 'いいぞ、一人も待たせなかったな。'],
      en: ['Right, we got through it! Well done.', 'That last rush, nicely handled!', 'Good work. Not one of them kept waiting.'],
    },
  },
  zh: ['好，撐過去了！大家辛苦了。', '剛剛那波做得漂亮！', '不錯喔，一個客人都沒讓他等太久。'],
  ja: ['よし、乗り切った！みんなお疲れ。', 'さっきの波、見事だったぞ！', 'いいぞ、一人も待たせなかったな。'],
  en: ['Right, we got through it! Well done, everyone.', 'That last rush, nicely handled!', 'Good work. Not one of them kept waiting.'],
}
export const STAFF_CHEERED: Pool = {
  zh: ['謝謝老闆！', '嘿嘿，還好啦。', '老闆也辛苦了！'],
  ja: ['ありがとうございます！', 'えへへ、どうも。', '店長もお疲れさまです！'],
  en: ['Thanks, boss!', 'Ha, it was nothing.', 'You too, boss!'],
}

/** the log's line (who, what for, the bond it cost): 「老闆念了青木 亮：打瞌睡（好感 −4）」; and his thanks, 「撐過尖峰，老闆謝了大家：…」 */
export const SCOLD_WHY: Record<'doze' | 'pass', [string, string, string]> = {
  doze: ['打瞌睡', '居眠り', 'nodding off'],
  pass: ['菜放在出餐口沒端', 'パスの料理を放置', 'food left at the pass'],
}
export const scoldLog = (lang: 'zh' | 'ja' | 'en', name: string, why: 'doze' | 'pass', bond: string) =>
  lang === 'ja' ? `${name}を叱った：${SCOLD_WHY[why][1]}（好感度 ${bond}）` : lang === 'en' ? `You told ${name} off: ${SCOLD_WHY[why][2]} (bond ${bond})`
    : `老闆念了${name}：${SCOLD_WHY[why][0]}（好感 ${bond}）`
/** (more than CHEER_NAMES of them: the first few and how many in all) */
export const CHEER_NAMES = 3
export const cheerLog = (lang: 'zh' | 'ja' | 'en', names: readonly string[], bond: string) => {
  const sep = lang === 'en' ? ', ' : '、', few = names.slice(0, CHEER_NAMES).join(sep), more = names.length > CHEER_NAMES
  const who = !more ? few : lang === 'ja' ? `${few}ら ${names.length} 人` : lang === 'en' ? `${few} and the rest (${names.length})` : `${few}等 ${names.length} 人`
  return lang === 'ja' ? `ピークを乗り切り、店主がねぎらった：${who}（好感度 ${bond}）` : lang === 'en' ? `Through the rush, you thanked them: ${who} (bond ${bond})`
    : `撐過尖峰，老闆謝了大家：${who}（好感 ${bond}）`
}
