// (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」) what the owner and his staff say to each other with the shop
// shut: one of them come in for the day's getting ready saying what they'll see to first, and the owner answering them by name; what he asks
// of each before the doors open and their answer; the bar reported wiped and laid; a word between them while they wait; and, at the day's
// end, those going home or up the stair saying so, the owner seeing each off by name. `{n}`: the one he's speaking to, by the name he calls
// them (game/staff/closedTalk's callName). Over their heads only: the day's log has the comings and goings already (data/commuteLines)
import type { Lang } from './i18n'
import type { Role } from './staff'

type Lines = Record<Lang, readonly string[]>
/** who starts a word ('o' the owner, 's' the one of his staff), what they say, and the other's answer */
export type ChatLine = readonly ['o' | 's', string, string]
type Chats = Record<Lang, readonly ChatLine[]>

/** come in, what they'll see to first (the first two in say data/commuteLines' OPEN_HOME instead, to all) */
export const IN_SAY: Record<Role, Lines> = {
  server: {
    zh: ['老闆好！我先去拿抹布擦吧台。', '辛苦了～我先從吧台開始弄。'],
    ja: ['お疲れさまです！先に布巾でカウンター拭いてきます。', 'お疲れさまです～まずカウンターからやりますね。'],
    en: ["Hi, boss! I'll grab a cloth and wipe the bar first.", "Evening~ I'll start with the bar."],
  },
  chef: {
    zh: ['老闆好，我先把今天的魚處理一下。', '辛苦了，砧板這邊我先準備。'],
    ja: ['お疲れさまです、先に今日の魚、下ごしらえしときます。', 'お疲れさまです。まな板まわり、準備しときます。'],
    en: ["Hi, boss. I'll get today's fish ready first.", "Evening. I'll get the board ready."],
  },
  sous: {
    zh: ['老闆好，出餐口我先整理一下。', '辛苦了！擺盤的東西我先備好。'],
    ja: ['お疲れさまです、先に出し口、片付けときます。', 'お疲れさまです！盛り付けの準備、しときますね。'],
    en: ["Hi, boss. I'll tidy the pass first.", "Evening! I'll get the plating things ready."],
  },
  cashier: {
    zh: ['老闆好，我先把零錢點一點。', '辛苦了～收銀台我先整理一下。'],
    ja: ['お疲れさまです、先に釣り銭数えておきます。', 'お疲れさまです～レジ、整えておきますね。'],
    en: ["Hi, boss. I'll count the change first.", "Evening~ I'll tidy up the till."],
  },
  stock: {
    zh: ['老闆好，我先去看一下倉庫的貨。', '辛苦了，冰箱跟倉庫我先巡一遍。'],
    ja: ['お疲れさまです、倉庫の在庫見てきます。', 'お疲れさまです。冷蔵庫と倉庫、ひと回りしてきます。'],
    en: ["Hi, boss. I'll check what's in the store.", "Evening. I'll go round the fridges and the store."],
  },
  // (item 1549: the manager, his deputy: the day's goods and the books)
  manager: {
    zh: ['老闆好，我先對一下今天進的貨。', '辛苦了，昨天的帳我先對一對。'],
    ja: ['お疲れさまです、先に今日の入荷を確かめておきます。', 'お疲れさまです。昨日の帳簿、先に合わせておきます。'],
    en: ["Evening, boss. I'll check today's deliveries first.", "Evening. I'll go over yesterday's books first."],
  },
  // (item 2029: the part-timers: the sweeping's theirs in the getting ready, and the washing up after)
  part: {
    zh: ['老闆好！我先去把地掃一掃。', '辛苦了～掃地、洗碗都交給我！'],
    ja: ['お疲れさまです！先に床、掃いてきます。', 'お疲れさまです～掃除も洗い物も任せてください！'],
    en: ["Hi, boss! I'll give the floor a sweep first.", 'Evening~ Leave the sweeping and the washing up to me!'],
  },
}
/** come in, cold with him (their bond low): a word, no more */
export const IN_COOL: Lines = {
  zh: ['……老闆好。', '喔，老闆。'],
  ja: ['……お疲れさまです。', 'あ、どうも。'],
  en: ['...Evening.', 'Oh. Boss.'],
}
/** the owner to one come in, by how things are: raining out, one he's fond of (and fond of him), one cold with him (he tries), else */
export const IN_REPLY: Record<'plain' | 'rain' | 'fond' | 'cool', Lines> = {
  plain: {
    zh: ['{n}，來啦！今天也拜託了。', '喔，{n}。先喝口水再開始吧。', '{n}辛苦了，還有時間，不用急。'],
    ja: ['おう{n}、来たか。今日も頼むな。', 'お、{n}。水でも一杯飲んでから始めな。', '{n}、お疲れ。まだ時間あるから慌てなくていいぞ。'],
    en: ['{n}, there you are! Counting on you today.', 'Oh, {n}. Have some water before you start.', "Evening, {n}. No rush, there's time yet."],
  },
  rain: {
    zh: ['{n}，外面在下雨吧？先擦乾，別著涼了。', '淋濕了沒，{n}？先擦一擦再開始。'],
    ja: ['{n}、雨だったろ。まず拭いとけ、風邪ひくなよ。', '濡れなかったか、{n}？拭いてからでいいぞ。'],
    en: ["{n}, wet out there, eh? Dry off first, don't catch cold.", 'Get wet, {n}? Dry off before you start.'],
  },
  fond: {
    zh: ['{n}來了啊，有你在我就放心了。', '喔，{n}！今天也靠你囉。'],
    ja: ['{n}か。お前が来ると安心するよ。', 'おっ、{n}！今日も頼りにしてるぞ。'],
    en: ["{n}'s here. Now I can relax.", 'Ah, {n}! Relying on you again today.'],
  },
  cool: {
    zh: ['嗯，{n}。……今天也麻煩你了。', '{n}啊，來了就好。'],
    ja: ['ん、{n}か。……今日も頼むよ。', '{n}か。来てくれて助かる。'],
    en: ['Mm, {n}. ...Thanks for coming in.', "{n}. Good, you're here."],
  },
}
/** the owner to two or more come in together */
export const IN_GROUP: Lines = {
  zh: ['喔，大家都來啦！今天也拜託了。', '來得正好，大家一起準備吧！'],
  ja: ['おう、みんな来たか！今日も頼むぞ。', 'ちょうどいい、みんなで支度しよう！'],
  en: ["Oh, everyone's here! Counting on you all today.", "Good timing. Let's all get ready!"],
}
/** what the owner asks of each before the doors open, by their job (the floor's only while the bar's still to be wiped and laid) */
export const PREP_ASK: Record<Role, Lines> = {
  server: {
    zh: ['{n}，吧台擦好了就把餐墊紙鋪上。', '{n}，吧台從頭擦到尾，一個位子一張餐墊紙。'],
    ja: ['{n}、カウンター拭いたら敷紙も頼む。', '{n}、カウンターは端から端まで拭いて、一席に一枚敷紙な。'],
    en: ["{n}, once the bar's wiped, lay the papers.", '{n}, wipe the bar end to end, a paper at every place.'],
  },
  chef: {
    zh: ['{n}，今天的魚先處理好。', '{n}，蔥跟根莖類也先切好。'],
    ja: ['{n}、今日の魚、先に下ごしらえしといてくれ。', '{n}、ネギと根菜も先に切っといてくれ。'],
    en: ["{n}, get today's fish prepped.", '{n}, cut the leeks and the roots ahead too.'],
  },
  sous: {
    zh: ['{n}，盤子先拿一些到出餐口備著。', '{n}，出餐口的盤子先補上，等等要用。'],
    ja: ['{n}、皿を何枚か出し口に出しといてくれ。', '{n}、出し口の皿、先に補充しといてくれ。すぐ要るからな。'],
    en: ['{n}, bring some plates out to the pass ready.', "{n}, stock the pass with plates first, we'll need them."],
  },
  cashier: {
    zh: ['{n}，零錢先點一下。', '{n}，收銀台整理一下，開店就忙了。'],
    ja: ['{n}、釣り銭、先に数えといてくれ。', '{n}、レジ周り整えといてくれ。開けたらすぐ忙しくなるぞ。'],
    en: ['{n}, count the change in the till first.', "{n}, tidy round the till. It'll be busy the moment we open."],
  },
  stock: {
    zh: ['{n}，冰箱的飲料看一下，少的記下來。', '{n}，倉庫的炭跟米還夠嗎？看一下。'],
    ja: ['{n}、冷蔵庫の飲み物見て、足りないの控えといてくれ。', '{n}、倉庫の炭と米、足りてるか見てくれ。'],
    en: ["{n}, check the drinks in the fridges, note what's short.", '{n}, see if we have enough charcoal and rice in the store.'],
  },
  manager: {
    zh: ['{n}，看一下今晚的貨夠不夠，不夠就叫。', '{n}，外帶跟外送的單幫我盯著。'],
    ja: ['{n}、今夜の在庫見て、足りなきゃ発注頼む。', '{n}、持ち帰りと出前の注文、見といてくれ。'],
    en: ["{n}, see if we've enough in for tonight, and order what we haven't.", '{n}, keep an eye on the takeaway and delivery orders for me.'],
  },
  // (item 2029: asked only while the aisle's still to be swept, and reported done once it is: the sweep's really theirs to do)
  part: {
    zh: ['{n}，開店前把走道掃一掃。', '{n}，地就麻煩你掃了，角落也要喔。'],
    ja: ['{n}、開ける前に通路、掃いといてくれ。', '{n}、床の掃除頼むな。隅っこもな。'],
    en: ['{n}, give the aisle a sweep before we open.', "{n}, the floor's yours to sweep. The corners too, mind."],
  },
}
/** (each the same place in its list as what was asked of them in PREP_ASK's) a while after, back to him with it done; the floor's their
 * bar reported ready (READY_SAY) */
export const PREP_DONE: Record<Exclude<Role, 'server'>, Lines> = {
  chef: {
    zh: ['老闆，魚都處理好了！', '老闆，蔥跟根莖類都切好了。'],
    ja: ['店長、魚の下ごしらえ、終わりました！', '店長、ネギと根菜、切り終わりました。'],
    en: ['Boss, the fish is all prepped!', 'Boss, the leeks and roots are cut.'],
  },
  sous: {
    zh: ['老闆，盤子拿到出餐口了。', '老闆，出餐口的盤子補好了。'],
    ja: ['店長、皿、出し口に出しときました。', '店長、出し口の皿、補充しました。'],
    en: ['Boss, the plates are out at the pass.', 'Boss, the pass is stocked with plates.'],
  },
  cashier: {
    zh: ['老闆，零錢點好了，沒問題。', '老闆，收銀台整理好了。'],
    ja: ['店長、釣り銭数えました。大丈夫です。', '店長、レジ周り整えました。'],
    en: ['Boss, the change is counted. All good.', "Boss, the till's tidied."],
  },
  stock: {
    zh: ['老闆，冰箱看過了，少的我記下來了。', '老闆，倉庫看過了，開店後再補。'],
    ja: ['店長、冷蔵庫見ました。足りないの控えてあります。', '店長、倉庫見ました。開けたら補充します。'],
    en: ["Boss, I've checked the fridges and noted what's short.", "Boss, I've been through the store. I'll top things up once we open."],
  },
  manager: {
    zh: ['老闆，貨都看過了，缺的已經叫了。', '老闆，外帶跟外送我會盯著。'],
    ja: ['店長、在庫見ました。足りないのは発注済みです。', '店長、持ち帰りと出前、見ておきます。'],
    en: ["Boss, I've been through the stock and ordered what was short.", "Boss, I'll keep an eye on the takeaways and deliveries."],
  },
  part: {
    zh: ['老闆，走道掃好了！', '老闆，地掃好了，角落也掃了。'],
    ja: ['店長、通路、掃き終わりました！', '店長、床、掃きました。隅っこもばっちりです。'],
    en: ['Boss, the aisle is swept!', "Boss, the floor's done, corners and all."],
  },
}
export const DONE_THANKS: Lines = {
  zh: ['好，謝啦，{n}。', '辛苦了，{n}。'],
  ja: ['おう、ありがとな、{n}。', 'ご苦労さん、{n}。'],
  en: ['Good, thanks, {n}.', 'Nice work, {n}.'],
}
/** their answer to it; cold with him, curt */
export const PREP_OK: Lines = {
  zh: ['好的！', '收到～', '了解，馬上去。', '沒問題！'],
  ja: ['はい！', '了解です～', 'わかりました、すぐやります。', '任せてください！'],
  en: ['Sure!', 'Got it~', 'On it.', 'No problem!'],
}
export const OK_COOL: Lines = {
  zh: ['……知道了。', '喔。'],
  ja: ['……はい。', 'あ、はい。'],
  en: ['...Fine.', 'Mm.'],
}
/** one of the floor's to the owner as the bar's wiped all along and every place's paper laid, and his thanks */
export const READY_SAY: Lines = {
  zh: ['老闆，吧台都擦好，餐墊紙也鋪好了！', '老闆，外場準備好了！'],
  ja: ['店長、カウンター拭いて敷紙も敷きました！', '店長、ホールの準備できました！'],
  en: ["Boss, the bar's wiped and the papers are down!", "Boss, the floor's ready!"],
}
export const READY_THANKS: Lines = {
  zh: ['好，{n}辛苦了！', '{n}動作真快，謝啦。'],
  ja: ['よし、{n}ご苦労さん！', '{n}、早いな。ありがとう。'],
  en: ['Good, thanks, {n}!', "That was quick, {n}. Thanks."],
}
/** a word between the owner and one of them while they wait for the doors to open, by what it's about (game/staff/closedTalk's chatTopic):
 * the time to open come (the player opens the shop: the owner says only that it's nearly time), the rain, one worn out, one he gets on
 * well with, one cold with him (he tries; they don't say much), else anything */
export const IDLE_CHAT: Record<'open' | 'rain' | 'tired' | 'fond' | 'cool' | 'plain', Chats> = {
  open: {
    zh: [['s', '老闆，時間差不多了，要開店了嗎？', '嗯，再檢查一下就開。'], ['o', '{n}，差不多要開店了，準備好了嗎？', '隨時都可以！']],
    ja: [['s', '店長、そろそろ開けますか？', 'ん、もう一回見てから開けよう。'], ['o', '{n}、そろそろ開けるぞ。いけるか？', 'いつでもいけます！']],
    en: [['s', "Boss, it's about time. Shall we open?", "Mm. One more look round, then we open."], ['o', "{n}, nearly time to open. Ready?", 'Ready when you are!']],
  },
  rain: {
    zh: [['o', '外面下雨，{n}，今天客人可能會少一點。', '說不定大家反而想來吃點熱的呢。'], ['s', '老闆，這雨會下到什麼時候啊？', '誰知道呢。先把店弄好再說。']],
    ja: [['o', 'この雨だと、{n}、今日は客が少ないかもな。', '逆に温かいもの食べたくて来るかもしれませんよ。'], ['s', '店長、この雨いつまで降るんですかね？', 'さあな。まずは店の支度だ。']],
    en: [['o', "With rain like this, {n}, it might be quiet tonight.", 'Maybe they\'ll all want something hot instead.'], ['s', 'Boss, how long is this rain going to last?', "Who knows. Let's get the shop ready first."]],
  },
  tired: {
    zh: [['o', '{n}，看你有點累。今天別太勉強。', '謝謝老闆，我會注意的。'], ['s', '老闆，昨天真的好累喔……', '辛苦了。今天撐一下，忙完早點回去休息。']],
    ja: [['o', '{n}、ちょっと疲れてるな。今日は無理するなよ。', 'ありがとうございます、気をつけます。'], ['s', '店長、昨日ほんと疲れました……', 'ご苦労さん。今日も頑張って、終わったら早く休めよ。']],
    en: [["o", "{n}, you look a bit tired. Don't push it today.", "Thanks, boss. I'll take care."], ['s', 'Boss, yesterday wore me right out...', "Thanks for sticking it out. Get through today, then rest early."]],
  },
  fond: {
    zh: [['o', '{n}，你來店裡也一陣子了，時間過得真快。', '對啊，在這裡做得很開心！'], ['s', '老闆，上次你教的那招，我練得差不多了。', '喔？那今天就看你的了。']],
    ja: [['o', '{n}、うちに来てもうだいぶ経つな。早いもんだ。', 'はい、ここで働くの楽しいです！'], ['s', '店長、この前教わったやつ、だいぶ慣れてきました。', 'おっ、じゃあ今日は任せたぞ。']],
    en: [['o', "{n}, you've been with us a while now. Time flies.", "It does! I love working here."], ['s', 'Boss, that trick you showed me, I think I\'ve got it now.', "Oh? Then tonight's your chance."]],
  },
  cool: {
    zh: [['o', '{n}，最近還好嗎？有什麼事可以跟我說。', '……嗯，沒事。'], ['o', '{n}，最近辛苦你了。', '……還好。']],
    ja: [['o', '{n}、最近どうだ？何かあったら言ってくれよ。', '……いえ、別に。'], ['o', '{n}、最近ご苦労さんだな。', '……まあ。']],
    en: [['o', '{n}, how are things? You can tell me if something\'s up.', '...No, it\'s fine.'], ['o', "{n}, you've been working hard lately.", '...I guess.']],
  },
  plain: {
    zh: [['o', '{n}，昨天睡得好嗎？', '還不錯！今天精神很好。'], ['s', '老闆，今天會很忙嗎？', '天氣不錯，應該會有不少客人。'], ['o', '今天也要好好幹喔，{n}。', '好！交給我吧。']],
    ja: [['o', '{n}、昨日はよく眠れたか？', 'はい！今日は元気です。'], ['s', '店長、今日は忙しくなりそうですか？', '天気もいいし、客は来るだろうな。'], ['o', '今日もしっかり頼むぞ、{n}。', 'はい！任せてください。']],
    en: [['o', '{n}, sleep well last night?', 'Not bad! Full of beans today.'], ['s', 'Boss, think it\'ll be busy tonight?', "Nice weather. We should get a good crowd."], ['o', "Let's make it a good one today, {n}.", 'Leave it to me!']],
  },
}
/** at the day's end, one of them going home (not those who've said data/commuteLines' CLOSE_HOME), or up the stair to their room */
export const OUT_SAY: Lines = {
  zh: ['老闆，我先下班囉，辛苦了！', '老闆，那我先走了！'],
  ja: ['お先に失礼します！', '店長、お疲れさまでした！'],
  en: ["I'm off now, boss. Good work!", 'Heading home, boss!'],
}
export const OUT_COOL: Lines = {
  zh: ['……先走了。', '……辛苦了。'],
  ja: ['……お先です。', '……お疲れさまです。'],
  en: ['...Off now.', '...Night.'],
}
export const UP_SAY: Lines = {
  zh: ['老闆，我先上樓了。', '那我先上去休息囉。'],
  ja: ['店長、先に上がります。', 'じゃ、先に上で休みますね。'],
  en: ["Boss, I'm heading up.", "I'll go up and rest, then."],
}
/** the owner seeing one off by name, by how things are: raining out, one worn out, one he's fond of, one cold with him, else */
export const OUT_REPLY: Record<'plain' | 'rain' | 'tired' | 'fond' | 'cool', Lines> = {
  plain: {
    zh: ['{n}，辛苦了，路上小心。', '好，{n}，回去好好休息！'],
    ja: ['{n}、お疲れさん。気をつけて帰れよ。', 'おう{n}、ゆっくり休めよ！'],
    en: ['Good work, {n}. Mind how you go.', 'Right, {n}, get some good rest!'],
  },
  rain: {
    zh: ['{n}，外面在下雨，傘帶了沒？', '{n}，雨天路滑，慢慢騎。'],
    ja: ['{n}、外は雨だぞ。傘持ってるか？', '{n}、雨で道滑るから気をつけてな。'],
    en: ["{n}, it's raining out. Got an umbrella?", '{n}, the roads are slick. Go carefully.'],
  },
  tired: {
    zh: ['{n}，今天累壞了吧，回去早點睡。', '辛苦你了，{n}，好好休息。'],
    ja: ['{n}、今日はくたびれたろ。帰ったら早く寝ろよ。', '{n}、ご苦労さん。ゆっくり休んでくれ。'],
    en: ['{n}, you must be worn out. Get to bed early.', 'Thanks for today, {n}. Rest up.'],
  },
  fond: {
    zh: ['{n}，今天也多虧你了，路上小心！', '{n}，謝啦，有你真好。'],
    ja: ['{n}、今日も助かったよ。気をつけてな！', '{n}、ありがとな。お前がいてくれてよかった。'],
    en: ["{n}, couldn't have done it without you. Take care!", 'Thanks, {n}. Glad to have you.'],
  },
  cool: {
    zh: ['嗯，{n}，辛苦了。', '{n}……今天謝謝你。'],
    ja: ['ん、{n}、お疲れ。', '{n}……今日はありがとな。'],
    en: ['Mm. Good work, {n}.', '{n}... thanks for today.'],
  },
}
export const UP_REPLY: Lines = {
  zh: ['好，{n}，早點睡。', '{n}辛苦了，晚安。'],
  ja: ['おう{n}、早く寝ろよ。', '{n}、お疲れ。おやすみ。'],
  en: ['Right, {n}, get some sleep.', 'Good work, {n}. Good night.'],
}
/** his answer to two or more saying so at once ({n}: their names together), home or up the stair alike */
export const OUT_BOTH: Lines = {
  zh: ['{n}，都辛苦了！', '好，{n}，今天辛苦了，好好休息！'],
  ja: ['{n}、お疲れさん！', 'おう、{n}、今日もお疲れ。ゆっくり休めよ！'],
  en: ['Good work today, {n}!', 'Thanks, {n}. Get some rest!'],
}
/** (item 1693, the owner's 「下班後，記得員工要收好椅子」) one of the floor, the bar's stools all put away as the shop's left, telling the owner so */
export const STOOLS_SAY: Lines = {
  zh: ['老闆，椅子都收好了。', '老闆，吧台的椅子都推回去了。'],
  ja: ['店長、椅子、全部しまいました。', '店長、カウンターの椅子、戻しておきました。'],
  en: ["Boss, the stools are all put away.", "Boss, the bar's stools are all pushed in."],
}
/** and his answer, a look along the bar first */
export const STOOLS_OK: Lines = {
  zh: ['嗯，整齊。{n}辛苦了。', '好，{n}，謝啦。'],
  ja: ['うん、きれいだ。{n}、ご苦労さん。', 'よし、{n}、ありがとな。'],
  en: ['Mm, neat. Thanks, {n}.', 'Good, {n}. Thanks.'],
}
