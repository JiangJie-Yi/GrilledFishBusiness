// What's said at the wall fan (item 1884: game/world/wallFan): a customer pulling it on or off, and the owner thanking them; the owner seeing to it
// himself, and switching it off as he shuts up. By what it's for: the smoke, the heat out of doors, so many in the room.
import type { Lang } from './i18n'

/** (game/world/wallFan's FanWhy) */
type FanWhy = 'smoke' | 'hot' | 'crowd'
type Lines = Record<Lang, readonly string[]>
export const FAN_GUEST_ON: Record<FanWhy, Lines> = {
  crowd: {
    zh: ['人多有點悶，我開個風扇喔。', '好熱鬧，也好熱……借我拉一下風扇。', '炭火好暖，吹點風剛剛好。'],
    ja: ['人が多くてちょっとこもってるな。扇風機つけますね。', 'にぎやかで暑いくらい。扇風機、お借りします。', '炭の熱がすごい。少し風がほしいな。'],
    en: ["Bit stuffy with this many in. I'll put the fan on.", 'Lively in here, and warm! Mind if I pull the fan on?', 'That charcoal gives off some heat. A breeze would be nice.'],
  },
  hot: {
    zh: ['熱死了，風扇開一下！', '外面好熱，先讓我吹個風扇。', '這種天氣，沒有風扇不行啊。'],
    ja: ['暑い暑い、扇風機つけよう！', '外は蒸し風呂だよ。まず風に当たらせて。', 'この暑さ、扇風機なしじゃ無理だね。'],
    en: ["Too hot! Fan on, please.", "It's a steam bath out there. Let me get some air first.", 'No getting through weather like this without a fan.'],
  },
  smoke: {
    zh: ['煙有點大，開風扇吹一吹。', '香是香，就是有點嗆，我拉個風扇。', '眼睛都要流淚了，吹散一點。'],
    ja: ['ちょっと煙いな。扇風機で飛ばそう。', 'いい匂いだけど煙たいね。扇風機つけるよ。', '目にしみる……少し風を送ろう。'],
    en: ["Bit smoky. Let's blow it about some.", "Smells great, but it's thick in here. I'll pull the fan on.", 'My eyes are watering. A little air, please.'],
  },
}
export const FAN_GUEST_OFF: Lines = {
  zh: ['風扇有點冷，我關掉囉。', '夜深了，吹風會著涼，先關起來。', '人少就涼了，風扇休息一下。'],
  ja: ['ちょっと風が冷たいな。扇風機止めますね。', '夜も更けたし、風邪ひいちゃう。切っておこう。', '人が減ると涼しいね。扇風機はもういいか。'],
  en: ["The fan's a bit cold now. I'll switch it off.", "It's late. I'll catch a chill sitting in this wind.", 'Cooler now there are fewer in. The fan can have a rest.'],
}
/** the owner back to the customer who's seen to it */
export const FAN_THANKS: Lines = {
  zh: ['不好意思，麻煩你了！', '多謝多謝，當自己家！', '謝啦，我這邊正走不開。'],
  ja: ['すみませんね、助かります！', 'ありがとう！自分の家だと思って。', '悪いね、いま手が離せなくて。'],
  en: ['Sorry to trouble you, and thanks!', 'Much obliged. Make yourself at home!', "Thanks! I couldn't get away just now."],
}
export const FAN_OWNER_ON: Record<FanWhy, Lines> = {
  crowd: {
    zh: ['人多了，幫大家開個風扇。', '有點悶吧？我把風扇開起來。'],
    ja: ['混んできたな。扇風機つけよう。', 'ちょっとこもってきたか。風を回すよ。'],
    en: ["Filling up. I'll put the fan on for everyone.", "Bit close in here? I'll get some air moving."],
  },
  hot: {
    zh: ['今天這麼熱，風扇先開起來。', '熱天就是要吹風扇配冰啤酒。'],
    ja: ['今日は暑いからな。先に扇風機つけておくか。', '暑い日は扇風機と冷えたビール、これに限る。'],
    en: ['Hot as this, the fan goes on first.', 'Hot nights are for a fan and a cold beer.'],
  },
  smoke: {
    zh: ['煙大了點，開風扇吹散它。', '嗆到客人就不好了，風扇開起來。'],
    ja: ['煙が出てきたな。扇風機で散らすか。', 'お客さんがむせたら大変だ。風を回そう。'],
    en: ["Smoke's building. The fan'll shift it.", "Can't have the customers coughing. Fan on."],
  },
}
export const FAN_OWNER_OFF: Lines = {
  zh: ['有點涼了，風扇關起來，別讓客人著涼。', '夜裡冷，風扇先停一下。'],
  ja: ['冷えてきたな。お客さんが風邪ひかないように止めておこう。', '夜は冷えるからな。扇風機は止めるか。'],
  en: ["Getting cool. Fan off, before anyone catches a chill.", "Nights are cold. The fan can stop for now."],
}
/** and as he shuts up */
export const FAN_OWNER_SHUT: Lines = {
  zh: ['風扇關好，今天辛苦了。', '最後一件事，風扇關掉。'],
  ja: ['扇風機も止めて、と。今日もお疲れさん。', '最後に扇風機を切って、おしまい。'],
  en: ["Fan off. That's us done for the night.", 'Last job: the fan.'],
}
