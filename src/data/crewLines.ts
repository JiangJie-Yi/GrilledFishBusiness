// What the crew call out and say to each other on the floor (item 324, the owner's, 2026-11-18: 「老闆與員工說的話還是很不自然，然後員工多半
// 沉默?」), as a Japanese grill's floor really sounds: a customer in, the whole shop's welcome passed along; an order taken, said back; a
// customer out, thanks together; busy, calls to each other (the plates, the coal); quiet, a few words between two, warm or curt as they get
// on (game/affinity). Each in Chinese, Japanese and English; shops/grill/crewTalk picks who says what and never the same twice running.
import type { Lang } from './i18n'
import type { Role } from './staff'
import type { Said, TalkWhen } from './talkLines'

/** the part of the night it is, as game/talkTime's talkPart says it (a type only: data imports no game) */
export type TalkPart = 'early' | 'peak' | 'night' | 'late' | 'last'
// (item 1723: a pool's lines may be for a moment only (data/talkLines' `when`), picked by game/guests/talkPick)
type Pool = Record<Lang, readonly Said[]>
const w = (t: string, when: TalkWhen): Said => ({ t, when })

/** the welcome, each one's own way of calling it as it's passed along the floor */
export const CREW_WELCOME: Pool = {
  zh: ['歡迎光臨！', '歡迎光臨～', '您好，歡迎光臨！', '歡迎～裡面請！', '晚安，歡迎光臨！', '歡迎光臨，幾位呢？', w('歡迎光臨，外面雨很大吧！', { pour: true }), w('歡迎光臨，雨小一點了吧？', { light: true }), w('歡迎光臨，雷好大，快進來！', { storm: true }), w('這麼晚了，歡迎光臨！', { late: true }), w('歡迎光臨！不好意思現在比較滿喔！', { busy: true }), w('啊，歡迎回來！', { regular: true })],
  ja: ['いらっしゃいませー！', 'いらっしゃいませ！', 'らっしゃいませー！', 'いらっしゃいませ、どうぞー！', 'いらっしゃいませ、何名様ですか？', 'こんばんは、いらっしゃいませ！', w('いらっしゃいませ、雨すごいですね！', { pour: true }), w('いらっしゃいませ、雨、小降りですか？', { light: true }), w('いらっしゃいませ、雷すごいですね、どうぞ中へ！', { storm: true }), w('遅くまでようこそ、いらっしゃいませ！', { late: true }), w('いらっしゃいませ！ただいま混み合ってます！', { busy: true }), w('あ、おかえりなさい！', { regular: true })],
  en: ['Welcome!', 'Irasshaimase!', 'Welcome in!', 'Evening, welcome!', 'Evening, welcome!', 'Welcome, how many?', w('Welcome! Pouring out there, isn\'t it?', { pour: true }), w('Welcome! Has the rain eased off?', { light: true }), w('Welcome, quick, out of the thunder!', { storm: true }), w('Welcome, night owls!', { late: true }), w('Welcome! It is a bit full right now!', { busy: true }), w('Oh, welcome back!', { regular: true })],
}
/** (item 1929, the owner's 「人沒撐傘會淋濕」) one run in out of the rain with nothing over them: what they say shaking it off at the door, and what they're called in
 * with; going, it raining still, the shop's clear umbrella lent them, and their thanks for it */
export const SOAKED_SAY: Record<'in' | 'lent' | 'run', Pool> = {
  in: {
    zh: ['雨怎麼說下就下啊！', '淋成落湯雞了……', '哇，全身都濕了。', '忘了帶傘，好慘。', '先讓我躲一下雨！', '頭髮都在滴水了。'],
    ja: ['急に降ってきた！', 'びしょ濡れだ……', 'うわ、ずぶ濡れ。', '傘、忘れちゃって。', 'ちょっと雨宿りさせて！', '髪から水が垂れてる。'],
    en: ['It just came down!', "I'm soaked...", 'Ugh, wet through.', 'Forgot my umbrella.', 'Let me in out of this!', 'My hair is dripping.'],
  },
  lent: {
    zh: ['謝謝，下次拿來還！', '太好了，借一下喔！', '得救了，謝謝！'],
    ja: ['ありがとう、今度返しに来ます！', '助かります、お借りします！', '助かった、ありがとう！'],
    en: ["Thanks, I'll bring it back!", 'Great, just borrowing it!', 'You saved me, thanks!'],
  },
  run: {
    zh: ['很近，用跑的！', '衝回去囉！', '算了，淋就淋吧！'],
    ja: ['近いんで、走ります！', 'ダッシュで帰ります！', 'まあ、濡れてもいいや！'],
    en: ["It's close, I'll run!", 'Making a dash for it!', "Oh well, I'll get wet!"],
  },
}
export const CREW_SOAKED: Pool = {
  zh: ['快進來！毛巾給您擦一下。', '淋濕了吧？先喝點熱的。', '辛苦了，快進來暖一暖！', '哎呀，快擦一擦，別感冒了！'],
  ja: ['早く中へ！タオルどうぞ。', '濡れましたね、温かいものでも。', '大変でしたね、どうぞ中へ！', 'あらら、拭いてください、風邪ひきますよ！'],
  en: ['Come in, quick! Here, a towel.', 'You got wet! Something warm first?', 'Come in and warm up!', "Oh dear, dry off, don't catch cold!"],
}
export const CREW_LENT: Pool = {
  zh: ['傘借您用，下次再還就好！', '外面還在下，拿把傘走吧！', '店裡的傘先撐回去！'],
  ja: ['傘、お貸しします。返すのは次でいいですよ！', 'まだ降ってますから、傘どうぞ！', '店の傘、使ってください！'],
  en: ['Take an umbrella, bring it back next time!', 'Still raining, take one of ours!', 'Use the shop umbrella!'],
}
/** a customer gone out of the door: thanks together */
export const CREW_THANKS: Pool = {
  zh: ['謝謝光臨！', '謝謝～再來喔！', '謝謝您，路上小心！', '謝謝光臨，慢走！', '謝謝光臨，下次見！', '謝謝～慢走喔！', w('謝謝光臨，雨天小心路滑！', { wet: true }), w('謝謝光臨，打雷了，路上小心！', { storm: true }), w('謝謝光臨，早點回家休息！', { late: true }), w('謝謝，下次再來報到！', { regular: true })],
  ja: ['ありがとうございましたー！', 'またお越しくださいませー！', 'ありがとうございました、お気をつけて！', 'まいどありがとうございます！', 'ありがとうございました、またね！', 'ありがとうございましたー、お気をつけて！', w('ありがとうございました、足元お気をつけて！', { wet: true }), w('雷が鳴ってます、お気をつけて！', { storm: true }), w('ありがとうございました、おやすみなさい！', { late: true }), w('またいつでもどうぞ！', { regular: true })],
  en: ['Thank you!', 'Come again!', 'Thanks, take care!', 'Thank you, good night!', 'Thanks, see you!', 'Thank you, safe home!', w('Thank you, mind the wet roads!', { wet: true }), w('Careful in that thunder, thanks!', { storm: true }), w('Thank you, good night!', { late: true }), w('See you next time, as always!', { regular: true })],
}
/** an order said back as it's taken (the dish's name put in) */
export const CREW_ECHO: Record<Lang, readonly ((dish: string, one: boolean) => string)[]> = {
  // (item 1526: 「一份」 only for a single dish, one of it (data/lines' echoOf); two of them had been 「A、B一份」, two of one 「A、A一份」)
  zh: [(d, one) => (one ? `${d}一份，好的！` : `${d}，好的！`), (d) => `好的～${d}！`, (d) => `${d}，馬上來！`],
  ja: [(d, one) => (one ? `${d}一丁、はいよー！` : `${d}、はいよー！`), (d) => `${d}、喜んでー！`, (d) => `${d}入りまーす！`],
  en: [(d, one) => (one ? `One ${d}, coming up!` : `${d}, coming up!`), (d) => `${d}, you got it!`, (d) => `${d}, on its way!`],
}
/** (item 1526, the owner's 「客人的互動要更真實一點」) a customer's word of praise for their dish, answered from the fire; one who didn't
 * like it, sorry; one up to pay, answered from the till. Nobody had ever answered anything a customer said */
export const CREW_PRAISED: Pool = {
  zh: ['謝謝！', '謝謝您～', '太好了，謝謝！', '喜歡就好！', '嘿嘿，謝謝誇獎！', '我們老闆會很開心的！', '好吃就多來喔！', w('下雨天能讓您開心就好！', { wet: true }), w('謝謝！今天忙但很值得！', { busy: true })],
  ja: ['ありがとうございます！', 'どうもー！', 'うれしいです！', 'ありがとうございまーす！', 'へへ、ありがとうございます！', '大将が喜びます！', 'また食べに来てくださいね！', w('雨の日に喜んでもらえてよかった！', { wet: true }), w('ありがとうございます！忙しい甲斐があります！', { busy: true })],
  en: ['Thank you!', 'Glad you like it!', 'Thanks so much!', 'Happy to hear it!', 'Aw, thank you!', 'The chef will be thrilled!', 'Come back for more!', w('Glad it brightened a rainy day!', { wet: true }), w('Thanks! Worth the rush!', { busy: true })],
}
export const CREW_SORRY: Pool = {
  zh: ['不好意思！', '抱歉，下次會更好！'],
  ja: ['申し訳ありません！', '失礼しました、次はもっと！'],
  en: ['Sorry about that!', "Sorry, we'll do better!"],
}
export const CREW_PAYGO: Pool = {
  zh: ['好的，這邊結帳～', '好的，請到櫃檯～', '來了，這邊請！', '好的，這邊幫您結帳！', '來了來了，櫃檯這邊！', w('好的，稍等一下喔，現在比較多人！', { busy: true })],
  ja: ['はーい、お会計こちらへどうぞ！', 'お会計ですね、こちらへ！', 'はい、ただいま！', 'はい、こちらでお会計です！', 'はいはい、レジこちらです！', w('少々お待ちください、ただいま混んでます！', { busy: true })],
  en: ['Sure, over here please!', 'Right this way to pay!', "Coming, I'll ring you up!", 'Sure, I will ring you up here!', 'Coming, the till is this way!', w('One moment, it is busy right now!', { busy: true })],
}
/** (item 1936) setting off to the till, someone stood at it a while with nobody there */
export const CREW_TOTILL: Pool = {
  zh: ['來了來了，馬上幫您結！', '不好意思，讓您久等了！', '馬上來！', '好的，我來結帳！', '來了～這就過去！', w('不好意思，太忙了，馬上來！', { busy: true })],
  ja: ['はーい、ただいま！', 'お待たせしました、今行きます！', 'すぐ参ります！', 'はい、お会計いたします！', '今行きまーす！', w('すみません、立て込んでまして、すぐ参ります！', { busy: true })],
  en: ['Coming, one second!', 'Sorry to keep you, coming!', 'Right there!', 'I will ring you up!', 'On my way to the till!', w('Sorry, full house, right with you!', { busy: true })],
}
/** a dish called ready at the grill, answered from the floor (item 372) */
export const CREW_ANSWER: Pool = {
  zh: ['來了！', '好，我來端！', '收到！', '馬上去！', '我來！', w('來了，等我一下！', { busy: true })],
  ja: ['はーい！', '今行きます！', 'はい、持っていきます！', 'すぐ行きます！', '行きます！', w('はい、少々お待ちを！', { busy: true })],
  en: ['Coming!', 'On my way!', 'Got it!', 'Right away!', 'I have got it!', w('Coming, one sec!', { busy: true })],
}
/** (item 1133) a plate taken up off the plating place: the owner at the fire hands it over, and the server taking it answers */
export const CREW_HANDOFF: Pool = {
  zh: ['麻煩了！', '小心燙！', '這盤拜託了！', '這盤剛好，快送！', '端穩喔！', w('快快快，客人在等！', { busy: true })],
  ja: ['お願いします！', '熱いから気をつけて！', '頼んだよ！', 'ちょうどいい焼き加減、急いで！', 'しっかり持ってね！', w('急いで、お待ちかねだ！', { busy: true })],
  en: ['All yours!', "Careful, it's hot!", 'Thanks!', 'Perfect, quick, out it goes!', 'Steady with it!', w('Quick, they are waiting!', { busy: true })],
}
/** (item 1133) squeezing past behind one of the cooks at their work, no room to go round: the server says so, the cook now and then answers */
export const CREW_BEHIND: Pool = {
  zh: ['借過！', '後面借過一下！', '小心後面！', '不好意思，借過！', '後面過喔！'],
  ja: ['後ろ通ります！', '後ろ失礼します！', '後ろ、通ります！', 'すみません、通ります！', '失礼します、後ろです！'],
  en: ['Behind you!', 'Coming through behind!', 'Behind!', 'Excuse me, behind!', 'Passing behind!'],
}
export const CREW_BEHIND_OK: Pool = {
  zh: ['好！', '請過！'],
  ja: ['はい！', 'どうぞ！'],
  en: ['Go ahead!', 'Okay!'],
}
export const CREW_TAKE: Pool = {
  zh: ['好！', '收到！', '我端過去！', '交給我！', '好，送過去！', w('好，這盤先送！', { busy: true })],
  ja: ['はい！', 'お預かりします！', '持っていきます！', '任せて！', 'はい、運びます！', w('はい、これ先に出します！', { busy: true })],
  en: ['Got it!', 'On it!', 'Taking it out!', 'Leave it to me!', 'Taking it over!', w('Right, this one goes first!', { busy: true })],
}
/** busy: the plates running short, the fire wanting coal */
export const CREW_PLATES: Pool = {
  zh: ['盤子快不夠了，我去拿！', '補盤子！', '碗盤不夠，去櫃子拿一疊！'],
  ja: ['お皿足りないです、取ってきます！', 'お皿補充しまーす！', '器が足りない、棚から取ってきます！'],
  en: ['Plates are low, getting more!', 'Topping up the plates!', 'Short of plates, fetching a stack!'],
}
export const CREW_COAL: Pool = {
  zh: ['炭快沒了，補一把！', '火變弱了，加炭！', '炭來了！'],
  ja: ['炭足しまーす！', '火、弱くなってます！', '炭いきまーす！'],
  en: ['Coal is low, adding some!', 'The fire is dropping, more coal!', 'Coal coming!'],
}
/** a few words between two in a quiet moment, and the other's answer: as they get on (warm, as usual, cold) */
export const CREW_CHAT: Record<'warm' | 'usual' | 'cold', Record<Lang, readonly [string, string][]>> = {
  warm: {
    zh: [['剛那串烤得真漂亮。', '嘿嘿，跟老闆偷學的。'], ['好香，我都餓了。', '忍一下，等員工餐！'], ['收工去吃拉麵？', '好啊，你請客！'],
      ['今天手感不錯喔。', '因為有你幫忙啊。'], ['那桌客人好有趣。', '對啊，一直誇魚好吃。'], ['你今天的頭巾綁得好帥。', '少來，快去端菜啦。'], ['等一下休息要不要喝飲料？', '好啊，我請你！']],
    ja: [['今の串、きれいに焼けてるね。', 'へへ、店長の見て覚えた。'], ['いい匂い、お腹すいた。', 'まかないまで我慢！'], ['上がったらラーメン行く？', '行く行く、おごりね！'],
      ['今日調子いいね。', '手伝ってくれるからだよ。'], ['あのお客さん面白いね。', 'ね、魚ずっと褒めてた。'], ['今日のハチマキ、かっこいいね。', 'からかわないで、ほら料理運んで。'], ['休憩でジュース飲む？', 'いいね、おごるよ！']],
    en: [['That skewer came out beautifully.', 'Learned it watching the boss.'], ['Smells so good, I am starving.', 'Hold on till the staff meal!'],
      ['Ramen after close?', 'Sure, your treat!'], ['You are on form today.', 'Because you have my back.'], ['That table is fun.', 'Right? They keep praising the fish.'], ['Your headband looks sharp today.', 'Stop it, go take the food out.'], ['Drink on our break?', 'Sure, my treat!']],
  },
  usual: {
    zh: [['那邊桌子我擦好了。', '好，謝了。'], ['醬油還夠嗎？', '剛補過了。'], ['三號的魚快好了。', '收到，我去端。'], ['這批串洗好了。', '放回架上吧。'], ['筷子我補好了。', '好，謝謝。'], ['二號那桌要加水。', '我去倒。'], ['紙巾快沒了。', '倉庫還有一箱。']],
    ja: [['あっちのテーブル拭いときました。', 'はい、ありがとう。'], ['醤油まだある？', 'さっき足しました。'], ['三番の魚、もうすぐです。', '了解、持っていきます。'], ['串、洗い終わりました。', '棚に戻しといて。'], ['お箸、補充しときました。', 'はい、ありがとう。'], ['二番さん、お水です。', '注いできます。'], ['紙ナプキンが切れそう。', '倉庫に一箱あります。']],
    en: [['Wiped that table down.', 'Thanks.'], ['Enough soy out there?', 'Just topped it up.'], ['The fish for three is nearly up.', 'Got it, I will take it.'], ['Skewers are washed.', 'Rack them, please.'], ['Chopsticks topped up.', 'Thanks.'], ['Table two needs water.', 'I will pour it.'], ['Napkins are running out.', 'There is a box in the store room.']],
  },
  cold: {
    zh: [['你那邊快一點。', '……知道啦。'], ['又是我洗？', '不然呢。'], ['……', '……嗯。']],
    ja: [['そっち、早くして。', '……わかってる。'], ['また私が洗うの？', '他に誰がいるの。'], ['……', '……うん。']],
    en: [['Hurry up over there.', '...I know.'], ['Me washing again?', 'Who else.'], ['...', '...yeah.']],
  },
}
/** (item 1723) a few words between two about the moment (the rain, a storm, the deep night, the rush, a quiet spell): said in a quiet
 * moment, as CREW_CHAT's, instead of them when they fit */
export type MomentChat = { a: string; b: string; when: TalkWhen }
const mc = (a: string, b: string, when: TalkWhen): MomentChat => ({ a, b, when })
export const CREW_CHAT_MOMENT: Record<Lang, readonly MomentChat[]> = {
  zh: [mc('雨越下越大了。', '等一下客人進來地板會濕，我去鋪墊子。', { pour: true }), mc('雨停了耶。', '等一下客人就多了，準備一下。', { cleared: true }), mc('下雨天客人好像比較少。', '來的都是真愛啦。', { wet: true, calm: true }),
    mc('剛剛那個雷好近！', '燈有閃一下，嚇死我。', { storm: true }), mc('這種天氣還開店喔……', '老闆說熟客一定會來。', { storm: true }),
    mc('好睏喔……', '撐住，再兩個小時。', { late: true }), mc('這時間的客人都好安靜。', '累了吧，跟我們一樣。', { late: true }),
    mc('今天怎麼這麼多人！', '別說了，先端菜！', { busy: true }), mc('盤子快洗不完了。', '我等一下來幫你。', { busy: true }),
    mc('現在好閒喔。', '趁現在把桌子擦一擦。', { calm: true }), mc('今天好多熟面孔。', '那位大叔又坐老位子了。', { regular: true })],
  ja: [mc('雨、強くなってきた。', '床が濡れるから、マット敷いてくる。', { pour: true }), mc('雨、やんだね。', 'お客さん増えるよ、準備しよう。', { cleared: true }), mc('雨の日はお客さん少ないね。', '来てくれるのは常連さんだよ。', { wet: true, calm: true }),
    mc('今の雷、近かった！', '電気がちょっと消えたよね、びっくりした。', { storm: true }), mc('こんな天気でも営業するの……', '大将が、常連さんは必ず来るって。', { storm: true }),
    mc('眠い……', 'がんばれ、あと二時間。', { late: true }), mc('この時間のお客さん、静かだね。', '疲れてるんだよ、私たちと同じで。', { late: true }),
    mc('今日、なんでこんなに混んでるの！', 'いいから、まず運んで！', { busy: true }), mc('お皿、洗っても洗っても終わらない。', 'あとで手伝うよ。', { busy: true }),
    mc('今、暇だね。', '今のうちにテーブル拭いとこう。', { calm: true }), mc('今日は顔なじみが多いね。', 'あのおじさん、またいつもの席だ。', { regular: true })],
  en: [mc('The rain is getting heavier.', 'I will put a mat down for wet shoes.', { pour: true }), mc('The rain has stopped.', 'They will be coming in now. Get ready.', { cleared: true }), mc('Fewer customers on rainy days.', 'The ones who come are the faithful.', { wet: true, calm: true }),
    mc('That thunder was close!', 'The lights flickered, scared me.', { storm: true }), mc('Open in weather like this…', 'The boss says the regulars always come.', { storm: true }),
    mc('So sleepy…', 'Hang on, two more hours.', { late: true }), mc('The customers are so quiet this late.', 'Tired, like us.', { late: true }),
    mc('Why is it so packed today!', 'No time, just take the food out!', { busy: true }), mc('The dishes never end.', 'I will help you in a bit.', { busy: true }),
    mc('So quiet right now.', 'Let us wipe the tables while we can.', { calm: true }), mc('Lots of familiar faces today.', 'That uncle is in his usual seat again.', { regular: true })],
}
/** busy (item 372, the owner's 「員工都沒說話很怪」: the shop full, they used to fall silent but for the welcome): calls between two at their
 * work, and the other's answer: the floor asking the kitchen, the kitchen calling the floor, the cooks to each other */
export const CREW_BUSY: Record<'ask' | 'call' | 'kitchen', Record<Lang, readonly [string, string][]>> = {
  ask: {
    zh: [['三號的魚好了嗎？', '馬上好！'], ['白飯還有嗎？', '剛煮好一鍋！'], ['客人問今天推薦什麼。', '跟他說紅喉很肥！'], ['清酒一合，幫我溫一下！', '好，溫上了！'],
      ['外帶兩份，要快一點喔。', '收到，排前面！'], ['吧台那位要加一碗飯。', '好，馬上盛！'], ['那位客人問有沒有不辣的。', '鹽烤的都不辣！'], ['吧台說魚要烤熟一點。', '好，多烤一分鐘！']],
    ja: [['三番の魚、上がりますか？', 'すぐ上がるよ！'], ['ご飯まだありますか？', '今炊けたとこ！'], ['お客さんがおすすめ聞いてます。', 'のどぐろが脂のってるって！'],
      ['お酒一合、燗お願いします！', 'はいよ、つけた！'], ['お持ち帰り二つ、急ぎで！', '了解、先にやる！'], ['カウンターの方、ご飯おかわりです。', 'はい、すぐよそう！'], ['辛くないのあるかって聞かれました。', '塩焼きは全部辛くないよ！'], ['カウンターの方、よく焼きでって。', 'はいよ、一分長めに！']],
    en: [['Is the fish for three ready?', 'Coming right up!'], ['Any rice left?', 'Fresh pot just done!'], ['They want to know what is good today.', 'Tell them the rosy seabass is rich!'],
      ['One flask of sake, warmed please!', 'On it, warming!'], ['Two takeaways, quick as you can.', 'Got it, they go first!'], ['Counter wants another bowl of rice.', 'Scooping it now!'], ['They are asking for something not spicy.', 'All the salt-grilled ones are mild!'], ['Counter wants it well done.', 'Right, one more minute!']],
  },
  call: {
    zh: [['鹽烤好了，端出去！', '來了！'], ['這盤小心燙！', '好！'], ['吧台那位的味噌湯！', '馬上送！'], ['盤子！盤子！', '來了來了！'], ['一號桌可以收了。', '我去收！'], ['外帶的好了！', '我拿去櫃檯！'], ['這串是三號的！', '收到！']],
    ja: [['塩焼き上がり、お願い！', 'はーい！'], ['これ熱いから気をつけて！', 'はい！'], ['カウンターの方の味噌汁！', 'すぐ持っていきます！'], ['皿！皿！', '今行きます！'],
      ['一番さん、下げていいよ。', '下げてきます！'], ['お持ち帰り、上がり！', 'レジに持っていきます！'], ['この串、三番さん！', 'はい！']],
    en: [['Salt-grilled is up, take it out!', 'Coming!'], ['Careful, this one is hot!', 'Right!'], ['Miso soup for the counter!', 'On its way!'], ['Plates! Plates!', 'Coming, coming!'],
      ['Table one can be cleared.', 'I will clear it!'], ['Takeaway is up!', 'Taking it to the till!'], ['This skewer is for three!', 'Got it!']],
  },
  kitchen: {
    zh: [['炭再加一點！', '好，馬上！'], ['串子還有嗎？', '剛洗好一批！'], ['這條翻面了嗎？', '翻了！'], ['飯還要多久？', '再五分鐘！'], ['鹽遞給我一下。', '給你！']],
    ja: [['炭、もう少し！', 'はい、すぐ！'], ['串、まだある？', '今洗ったのがある！'], ['これ、返した？', '返しました！'], ['ご飯あとどれくらい？', 'あと五分！'], ['塩、取って。', 'はい！']],
    en: [['Bit more coal!', 'Right away!'], ['Any skewers left?', 'Just washed a batch!'], ['Has this one been turned?', 'Turned!'], ['How long on the rice?', 'Five more minutes!'],
      ['Pass the salt.', 'Here!']],
  },
}
/** a word to themselves at their own work (item 372), each job its own */
export const CREW_SELF: Record<Role, Pool> = {
  chef: {
    zh: ['這條魚真肥。', '串好了，下一批。', '冰箱的蔥快用完了。', '刀要再磨一下。'],
    ja: ['この魚、脂のってるな。', '串打ち完了、次。', 'ネギ、そろそろなくなる。', '包丁、研ぎ直さないと。'],
    en: ['Fat one, this fish.', 'Skewered; next batch.', 'Running low on spring onion.', 'This knife wants honing.'],
  },
  sous: {
    zh: ['飯快好了。', '炭火還很旺。', '這盤擺得漂亮。', '串子洗好了。'],
    ja: ['ご飯、もうすぐ炊ける。', '炭はまだ元気。', 'この盛り付け、きれいにできた。', '串、洗い終わり。'],
    en: ['Rice is nearly done.', 'The coals are still going strong.', 'That plate looks good.', 'Skewers washed.'],
  },
  server: {
    zh: ['今天客人好多喔。', '那桌的茶要加了。', '筷子要補了。', '笑容、笑容。'],
    ja: ['今日はお客さん多いなあ。', 'あの卓、お茶足さなきゃ。', 'お箸、補充しとこう。', '笑顔、笑顔。'],
    en: ['Busy today.', 'That table needs more tea.', 'Chopsticks need topping up.', 'Keep smiling.'],
  },
  cashier: {
    zh: ['零錢要補了。', '收據紙還夠。', '今天的帳很漂亮。', '十元的快沒了。'],
    ja: ['小銭、補充しないと。', 'レシートの紙はまだある。', '今日の売上、いい感じ。', '十円玉がなくなりそう。'],
    en: ['Need more change.', 'Plenty of receipt roll.', "Today's takings look good.", 'Running out of small coins.'],
  },
  stock: {
    zh: ['啤酒剩兩箱了。', '冷藏櫃該整理了。', '明天要記得叫貨。', '米還夠撐到週末。'],
    ja: ['ビール、あと二ケース。', '冷蔵庫、整理しないと。', '明日、発注忘れずに。', '米は週末までもつな。'],
    en: ['Two crates of beer left.', 'The fridge needs sorting.', "Don't forget tomorrow's order.", 'Rice will last to the weekend.'],
  },
  // (item 1549: the manager, at the counter beside the cashier, the buying his)
  manager: {
    zh: ['鮭魚明天要多叫一點。', '今天的帳對得起來。', '外送的單又來了。', '炭的錢這個月漲了。'],
    ja: ['明日は鮭、多めに頼もう。', '今日の帳簿、ぴったり。', 'また出前の注文だ。', '今月は炭が値上がりしたな。'],
    en: ['More salmon in tomorrow.', "Today's books balance.", 'Another delivery order.', 'Charcoal went up this month.'],
  },
  // (item 2029: the part-timers, students and those on a working holiday; what they say at the sink, with a box or a broom in hand is data/partLines')
  part: {
    zh: ['碗盤怎麼一直來一直來。', '店裡的圍裙，尺寸有點大。', '褲管再捲高一點，好做事。', '這雙帆布鞋還真耐穿。'],
    ja: ['お皿、次から次へと来るなあ。', '店のエプロン、ちょっと大きいな。', '裾まくって、よし。', 'このスニーカー、けっこう丈夫だな。'],
    en: ['The plates just keep coming.', 'This apron runs a bit big.', 'Trousers rolled up, there we go.', 'These canvas shoes really hold up.'],
  },
}
/** a word to themselves about the part of the night it is (item 372; game/talkTime's talkPart): the opening, the rush, the drinkers' evening,
 * the deep night, the last orders */
export const CREW_SELF_TIME: Record<TalkPart, Pool> = {
  early: {
    zh: ['今天也加油！', '天黑得好快。', '第一桌客人來囉。'],
    ja: ['今日も頑張ろう！', '日が暮れるの早いなあ。', '最初のお客さんだ。'],
    en: ['Here we go again!', 'Gets dark so early.', 'First table of the night.'],
  },
  peak: {
    zh: ['好忙好忙！', '腳都不用停。', '尖峰時間到了。'],
    ja: ['忙しい忙しい！', '足が止まらない。', 'ピークだ。'],
    en: ['Busy, busy!', 'Never stop moving.', 'Here comes the rush.'],
  },
  night: {
    zh: ['尖峰總算過了。', '喝酒的客人變多了。', '肚子有點餓。'],
    ja: ['やっとピーク過ぎた。', '飲みのお客さんが増えてきた。', 'ちょっとお腹すいた。'],
    en: ['Rush is finally over.', 'More drinkers now.', 'Bit hungry.'],
  },
  late: {
    zh: ['好睏……再撐一下。', '深夜了，外面好安靜。', '撐住，還有幾個小時。'],
    ja: ['眠い……もうちょっと。', '深夜だ、外静か。', 'あと何時間か、頑張ろう。'],
    en: ['Sleepy… hang on.', 'Late now, so quiet outside.', 'A few more hours, keep going.'],
  },
  last: {
    zh: ['最後點餐了，加油。', '快收工了！', '等一下要把桌子都擦一遍。'],
    ja: ['ラストオーダーだ、もう少し。', 'もうすぐ上がりだ！', 'あとでテーブル全部拭かなきゃ。'],
    en: ['Last orders, nearly there.', 'Almost home time!', 'All the tables to wipe after this.'],
  },
}
/**
 * (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: with nobody in, a server said 「今天客人好多喔。」 and 「那桌的茶要加了。」 to
 * herself, two had 「三號的魚快好了。」「收到，我去端。」 between them, another 「喝酒的客人變多了。」) which of the lines above speak of customers in
 * (`guests`), or of work in hand (`work`: customers in, or an order being made, a fish on the go, a plate dressed), by their place in their list (the
 * same in each language): only said as they fit (game/staff/quietTalk's fitting); the rest fit any time
 */
export type TalkNeeds = 'guests' | 'work'
export const SELF_NEEDS: Partial<Record<Role, Readonly<Record<number, TalkNeeds>>>> = {
  chef: { 0: 'work', 1: 'work' }, sous: { 0: 'work', 2: 'work' }, server: { 0: 'guests', 1: 'guests' }, manager: { 2: 'work' }, part: { 0: 'guests' },
}
export const SELF_TIME_NEEDS: Partial<Record<TalkPart, Readonly<Record<number, TalkNeeds>>>> = {
  early: { 2: 'guests' }, peak: { 0: 'guests', 1: 'guests', 2: 'guests' }, night: { 1: 'guests' },
}
export const CHAT_NEEDS: Partial<Record<'warm' | 'usual' | 'cold', Readonly<Record<number, TalkNeeds>>>> = { warm: { 0: 'work', 4: 'guests' }, usual: { 2: 'guests' } }
/** the owner, the air gone cold: a word to lift it */
export const OWNER_LIFT: Pool = {
  zh: ['大家辛苦了，忙完一起吃個員工餐吧。', '再撐一下，今天大家都很棒！'],
  ja: ['みんなお疲れ、落ち着いたらまかない食べよう。', 'もうひと踏ん張り、今日はみんないい感じだよ！'],
  en: ['Good work, everyone. Staff meal once it calms down.', 'Hang in there, you are all doing great today!'],
}
