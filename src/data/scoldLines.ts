/**
 * (item 1694, the owner's 「員工表現不好的時候，老闆會念他，而且這會影響老闆和員工之間的關係。」) What the owner says telling one of his staff
 * off (game/staff/scold's kinds and what for), what they say back, his thanks after a rush got through and theirs. A shop in Taiwan: the
 * Chinese as a Taiwanese owner says it, the Japanese as a Japanese one would. Each pool's three tongues line up one for one.
 */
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

/** the owner's thanks, a rush got through with no one complaining of the wait; and theirs back */
export const BOSS_CHEER: Pool = {
  zh: ['好，撐過去了！大家辛苦了。', '剛剛那波做得漂亮！', '不錯喔，一個客人都沒讓他等太久。'],
  ja: ['よし、乗り切った！みんなお疲れ。', 'さっきの波、見事だったぞ！', 'いいぞ、一人も待たせなかったな。'],
  en: ['Right, we got through it! Well done, everyone.', 'That last rush, nicely handled!', 'Good work. Not one of them kept waiting.'],
}
export const STAFF_CHEERED: Pool = {
  zh: ['謝謝老闆！', '嘿嘿，還好啦。', '老闆也辛苦了！'],
  ja: ['ありがとうございます！', 'えへへ、どうも。', '店長もお疲れさまです！'],
  en: ['Thanks, boss!', 'Ha, it was nothing.', 'You too, boss!'],
}

/** the log's line: told off for what; thanked */
export const SCOLD_LOG: Record<'doze' | 'pass', [string, string, string]> = {
  doze: ['打瞌睡被老闆念了', '居眠りを店主に叱られた', 'told off for nodding off'],
  pass: ['菜放在出餐口沒端，被老闆念了', 'パスの料理を放っておいて叱られた', 'told off for leaving food at the pass'],
}
export const CHEER_LOG: [string, string, string] = ['撐過尖峰，老闆謝了大家', 'ピークを乗り切り、店主がみんなをねぎらった', 'got through the rush; the owner thanked everyone']
