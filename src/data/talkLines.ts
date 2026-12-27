import type { Lang } from './i18n'
import type { PairLine } from './lines'

/**
 * (item 1723, the owner's 「對話內容略顯單調，可以的話再豐富些。」) More to say, and said by the moment. A line is a string (said any time)
 * or `{ t, when }`, said only when `when` is met (game/guests/talkPick's `fits`): wet (raining, or a storm), (item 1821, by how hard: before, one
 * said it was pouring in a drizzle, and that it had stopped while it rained) pour (hard, 60 % or more), light (raining, under 40 %), cleared (not
 * raining, but it was within the hour), storm (thunder or a typhoon),
 * (and 'hot', 'fried', 'cold' for what comes from the stove, the fryer and the small cold plates: game/guests/talkPick's talkDish)
 * late (midnight to five), early (before seven in the evening), busy, calm, regular (a day of regulars), the dish's kind ('fish', 'sea',
 * 'meat', 'veg'). `{l}` in an order's line is what's ordered. The shop's in Taiwan (the owner's, item 1526): its customers and staff talk
 * Taiwanese Mandarin on the Chinese page; the Japanese page is Japanese throughout, the English page English. The first lines of each are
 * those there were before (data/lines'), kept.
 */
export type TalkWhen = { wet?: boolean; pour?: boolean; light?: boolean; cleared?: boolean; storm?: boolean; late?: boolean; early?: boolean; busy?: boolean; calm?: boolean; regular?: boolean
  dish?: string }
export type Said = string | { t: string; when: TalkWhen }
export type SaidPool = Record<Lang, readonly Said[]>

const w = (t: string, when: TalkWhen): Said => ({ t, when })

/** a customer's order (`{l}`, what they want) */
export const ORDER: SaidPool = {
  zh: ['老闆，{l}！', '麻煩給我{l}。', '我要{l}，謝謝！', '{l}，麻煩你！', '那就{l}好了。', '先來{l}！',
    w('老樣子，{l}！', { regular: true }), w('跟上次一樣，{l}。', { regular: true }),
    w('外面雨好大，先來{l}暖一下。', { pour: true }), w('雷打得好可怕……{l}，麻煩了。', { storm: true }),
    w('這麼晚還開真好，{l}！', { late: true }), w('趁人還不多，{l}！', { early: true }), w('看你們很忙，{l}就好，不急。', { busy: true })],
  ja: ['すみません、{l}！', '{l}お願いします。', '{l}ください！', '{l}で。', 'じゃあ、{l}にしよう。', 'とりあえず{l}！',
    w('いつもの、{l}！', { regular: true }), w('この前と同じ、{l}で。', { regular: true }),
    w('雨すごいね、まずは{l}であったまろう。', { pour: true }), w('雷こわっ……{l}お願いします。', { storm: true }),
    w('こんな時間までやっててありがたい、{l}！', { late: true }), w('空いてるうちに、{l}！', { early: true }), w('忙しそうだね、{l}だけ、ゆっくりでいいよ。', { busy: true })],
  en: ['Excuse me, {l}!', '{l}, please.', 'Could I get {l}?', '{l} for me.', "Let's go with {l}.", 'To start, {l}!',
    w('The usual: {l}!', { regular: true }), w('Same as last time, {l}.', { regular: true }),
    w("Pouring out there. {l} to warm up, please.", { pour: true }), w('That thunder… {l}, please.', { storm: true }),
    w("So glad you're open this late. {l}!", { late: true }), w('While it is quiet: {l}!', { early: true }), w('You look busy. Just {l}, no rush.', { busy: true })],
}
/** what a customer thinks of their dish, by its stars (1 to 5) */
export const VERDICT: Record<1 | 2 | 3 | 4 | 5, SaidPool> = {
  1: {
    zh: ['有點焦了…', '跟想像的不太一樣。', '嗯……這個火候怪怪的。', '這味道……算了。', w('魚刺好多，又有點苦……', { dish: 'fish' }), w('肉好柴喔。', { dish: 'meat' })],
    ja: ['ちょっと焦げてる…', '思ってたのと違うな。', 'うーん……焼き加減が変だ。', 'この味は……まあいいや。', w('小骨が多いし、ちょっと苦い……', { dish: 'fish' }), w('肉がパサパサだ。', { dish: 'meat' })],
    en: ['A bit burnt...', 'Not what I hoped.', 'Hmm… the grilling is off.', 'This taste… never mind.', w('So many bones, and bitter…', { dish: 'fish' }), w('The meat is dry.', { dish: 'meat' })],
  },
  2: {
    zh: ['還可以。', '普普通通。', '還好欸，沒什麼特別。', '調味有點淡。', w('魚有點乾。', { dish: 'fish' }), w('菜烤得有點軟。', { dish: 'veg' })],
    ja: ['まあまあかな。', '普通だね。', 'うーん、特にこれといって。', '味付けがちょっと薄い。', w('魚がちょっとパサついてる。', { dish: 'fish' }), w('野菜がちょっとしなっとしてる。', { dish: 'veg' })],
    en: ['It is okay.', 'Pretty average.', 'Nothing special, really.', 'A little bland.', w('The fish is a bit dry.', { dish: 'fish' }), w('The veg went a bit soft.', { dish: 'veg' })],
  },
  3: {
    zh: ['不錯，挺香的。', '配啤酒剛好！', '蠻好吃的耶。', '炭烤的香味有出來。', w('這魚還不錯，鹹度剛好。', { dish: 'fish' }), w('肉汁還蠻多的。', { dish: 'meat' }),
      w('蔬菜烤過甜甜的。', { dish: 'veg' }), w('下雨天吃這個剛好。', { wet: true })],
    ja: ['なかなか香ばしい。', 'ビールに合う！', 'けっこうおいしいね。', '炭の香りがいい。', w('この魚、塩加減ちょうどいい。', { dish: 'fish' }), w('肉汁けっこうある。', { dish: 'meat' }),
      w('焼いた野菜って甘いね。', { dish: 'veg' }), w('雨の日にはこういうのがいい。', { wet: true })],
    en: ['Nice and smoky.', 'Goes well with a beer!', 'Pretty tasty, actually.', 'You can taste the charcoal.', w('Good fish, salted just right.', { dish: 'fish' }),
      w('Nice and juicy.', { dish: 'meat' }), w('Grilled veg gets so sweet.', { dish: 'veg' }), w('Just the thing on a rainy day.', { wet: true })],
  },
  4: {
    zh: ['外酥內嫩，好吃！', '火候剛好，好吃！', '這個讚喔！', '好香喔，一口接一口。', '難怪這麼多人來。', w('魚皮烤得好脆！', { dish: 'fish' }), w('魚肉一撥就開，好嫩。', { dish: 'fish' }),
      w('這個肉好有嚼勁。', { dish: 'meat' }), w('烤得好入味喔。', { dish: 'meat' }), w('蔬菜烤得甜甜的，好吃！', { dish: 'veg' }), w('鮮甜！好新鮮。', { dish: 'sea' }),
      w('半夜吃這個太罪惡了，可是好好吃。', { late: true }), w('外面下雨，吃這個好幸福。', { wet: true })],
    ja: ['外はカリッと中はふっくら、おいしい！', '火加減ばっちり、おいしい！', 'これいいね！', '香ばしくて箸が止まらない。', '人気なわけだ。', w('皮がパリパリ！', { dish: 'fish' }), w('身がほろっとほぐれる、やわらかい。', { dish: 'fish' }),
      w('この肉、歯ごたえがいい。', { dish: 'meat' }), w('味がしっかり染みてる。', { dish: 'meat' }), w('焼き野菜、甘くておいしい！', { dish: 'veg' }), w('甘い！新鮮だね。', { dish: 'sea' }),
      w('夜中にこれは罪深い、でもうまい。', { late: true }), w('外は雨、これ食べてると幸せ。', { wet: true })],
    en: ['Crisp outside, tender inside!', 'Grilled just right!', 'This is great!', 'So fragrant, I can not stop.', 'No wonder it is busy.', w('The skin is so crisp!', { dish: 'fish' }),
      w('It flakes right off, so tender.', { dish: 'fish' }), w('Great bite to this meat.', { dish: 'meat' }), w('Really soaked up the flavour.', { dish: 'meat' }),
      w('The veg is so sweet grilled!', { dish: 'veg' }), w('Sweet and so fresh!', { dish: 'sea' }), w('Sinful at this hour, but so good.', { late: true }),
      w('Raining out, and I have this. Bliss.', { wet: true })],
  },
  5: {
    zh: ['太好吃了吧！', '這是我吃過最好吃的！', '天啊，也太好吃！', '我要跟朋友推爆這間。', '這個價錢吃到這個，賺到了。', '好吃到說不出話……', '下次還要再來吃！',
      w('這條魚是今天抓的吧？超鮮！', { dish: 'fish' }), w('魚油都烤出來了，香死了！', { dish: 'fish' }), w('這肉也太嫩了吧！', { dish: 'meat' }), w('醬汁跟炭香絕配！', { dish: 'meat' }),
      w('沒想到蔬菜可以這麼好吃！', { dish: 'veg' }), w('海味滿滿，好鮮！', { dish: 'sea' }), w('半夜能吃到這個，值了。', { late: true }), w('淋雨來吃也值得！', { wet: true }),
      w('來這麼多次，還是一樣好吃。', { regular: true })],
    ja: ['うますぎる！', '今まで食べた中で一番！', 'うわ、これはおいしい！', '友達に絶対すすめる。', 'この値段でこれは大当たり。', 'うますぎて言葉が出ない……', 'また食べに来よう！',
      w('この魚、今朝あがったやつでしょ？新鮮！', { dish: 'fish' }), w('脂がじゅわっと、たまらない！', { dish: 'fish' }), w('肉、やわらかすぎる！', { dish: 'meat' }), w('タレと炭の香りが最高！', { dish: 'meat' }),
      w('野菜がこんなにうまいなんて！', { dish: 'veg' }), w('磯の香りいっぱい、うまい！', { dish: 'sea' }), w('夜中にこれが食べられるなんて、来てよかった。', { late: true }), w('雨の中来た甲斐があった！', { wet: true }),
      w('何度来ても、やっぱりうまい。', { regular: true })],
    en: ['Incredible!', 'The best I have ever had!', 'Oh wow, this is so good!', 'I am telling all my friends.', 'A steal for this price.', 'Too good for words…', 'Coming back for this!',
      w('Was this caught this morning? So fresh!', { dish: 'fish' }), w('All that oil crisped up. Heaven!', { dish: 'fish' }), w('This meat is so tender!', { dish: 'meat' }),
      w('The glaze and the charcoal, perfect!', { dish: 'meat' }), w('Who knew veg could taste this good!', { dish: 'veg' }), w('Tastes of the sea, so fresh!', { dish: 'sea' }),
      w('Worth staying up for.', { late: true }), w('Worth getting soaked for!', { wet: true }), w('Every time I come, still this good.', { regular: true })],
  },
}
/** every stool taken: sat on the genkan's bench to wait, and gone, waited too long */
export const ON_BENCH: SaidPool = {
  zh: ['客滿了啊⋯⋯那我在這邊坐著等一下。', '生意真好！我坐這裡排一下。', '沒位子了？那我等等，一定要吃到！', '好多人喔，等一下應該很快。', '聞到這個香味，等多久都值得。', '我先坐一下，有位子叫我喔。',
    w('雨這麼大，在裡面等剛好。', { pour: true }), w('外面在打雷，先躲進來等。', { storm: true }), w('這麼晚還要排隊，太誇張了吧。', { late: true }), w('熟面孔好多喔，大家都來了。', { regular: true })],
  ja: ['満席かぁ⋯⋯じゃあここで座って待つよ。', '繁盛してるね！ここで順番待ちするよ。', '席がない？じゃあ待つよ、絶対食べたいし！', '人多いね、すぐ空くかな。', 'この匂い、いくらでも待てる。', 'ちょっと座って待ってます、空いたら呼んでね。',
    w('雨すごいし、中で待てるのはありがたい。', { pour: true }), w('外は雷だ、中で待たせてもらおう。', { storm: true }), w('こんな時間に並ぶなんてすごいな。', { late: true }), w('顔なじみばっかりだね。', { regular: true })],
  en: ['Full up, huh… I’ll sit here and wait my turn.', 'Busy place! I’ll wait here in line.', 'No seats? I’ll wait, I really want to eat here!', 'So many people, should be quick.', 'With that smell, worth any wait.', 'I will sit here, call me when there is room.',
    w('Pouring out there, glad to wait inside.', { pour: true }), w('Thunder outside, I will wait in here.', { storm: true }), w('A queue at this hour? Wow.', { late: true }), w('All the regulars are here tonight.', { regular: true })],
}
export const OFF_BENCH: SaidPool = {
  zh: ['等不到位子，下次再來吧。', '還是沒空位……改天早點來好了。', '肚子等不及了，先去別家！', '算了，下次早點來。', '等好久喔，先走了。',
    w('雨停了，先回家好了。', { cleared: true }), w('太晚了，明天還要上班。', { late: true })],
  ja: ['席が空かないな、また今度にするよ。', 'やっぱり空かないか……次は早めに来よう。', '腹が限界だ、他を当たるよ！', 'まあいいや、次は早く来る。', 'けっこう待ったな、帰ろう。',
    w('雨やんだし、帰ろうかな。', { cleared: true }), w('もう遅いし、明日も仕事だ。', { late: true })],
  en: ['No seat coming free. Another time, then.', 'Still nothing… I’ll come earlier next time.', 'I’m too hungry to wait, trying elsewhere!', 'Oh well, earlier next time.', 'Waited ages, I am off.',
    w('Rain has stopped, I will head home.', { cleared: true }), w('Too late now, work tomorrow.', { late: true })],
}
/** up to pay */
export const PAY_GO: SaidPool = {
  zh: ['肚子飽到不行！老闆，買單～！', '吃得太過癮了！來去櫃檯算一下帳！', '最後一口收工！差不多該結帳了。', '撐死我了……老闆，麻煩算一下！', '好啦，來結帳。', '吃飽喝足，買單囉！',
    w('趁雨小一點趕快走，買單！', { light: true }), w('很晚了，結帳結帳。', { late: true }), w('看你們很忙，我們自己去櫃檯結。', { busy: true })],
  ja: ['お腹いっぱい大満足！大将、お勘定頼むよ！', 'いやあ食った食った！レジで会計しようか！', '最後の一口ごちそうさま！そろそろお会計で。', 'もう食べられない……大将、お勘定！', 'さて、お会計。', '食べて飲んで、お会計！',
    w('雨が弱いうちに帰ろう、お会計！', { light: true }), w('もう遅いし、お会計しよう。', { late: true }), w('忙しそうだから、レジに行こう。', { busy: true })],
  en: ['Bursting at the seams! Check please, Chef!', 'What a feast! Let’s head to the register and settle up!', 'Last bite done! Time to pay up.', 'I can’t eat another thing… check, please!', 'Right, let us pay.', 'Fed and watered, bill time!',
    w('Let us go while the rain is light. Bill!', { light: true }), w('Getting late, let us pay.', { late: true }), w('You are busy, we will go to the till.', { busy: true })],
}
/** (item 1936) stood at the till, nobody at it: a word for someone to come */
export const TILL_CALL: SaidPool = {
  zh: ['不好意思，結帳！', '請問櫃檯有人嗎？', '老闆，這邊要結帳喔！', '不好意思～這邊買單！', '哈囉，麻煩結一下帳～', w('不好意思，有空再幫我結就好！', { busy: true }), w('不好意思，想趕快回家了，結帳！', { late: true })],
  ja: ['すみませーん、お会計！', 'レジ、どなたかいますか？', '大将、こっちお会計お願い！', 'すみません、お勘定お願いします！', 'あのー、お会計いいですか？', w('手が空いたらお会計お願いします！', { busy: true }), w('もう遅いので、お会計お願いします！', { late: true })],
  en: ['Excuse me, the bill, please!', 'Anyone at the till?', 'Chef, ready to pay over here!', 'Hello, could we pay, please?', 'Hi, may I pay?', w('Whenever you have a hand free, the bill!', { busy: true }), w('It is late, may I pay, please?', { late: true })],
}
/** (item 1936) and nobody come at all: the money put down for them */
export const TILL_MONEY: SaidPool = {
  zh: ['不好意思趕時間，錢我放櫃檯上喔！', '沒人在耶……錢先放這裡囉！'],
  ja: ['すみません、急ぐのでお代ここに置いときますね！', '誰もいないな……お代、ここに置いておきます！'],
  en: ['Sorry, in a hurry, I will leave the money here!', 'Nobody about… I will put the money down here!'],
}
/** their thanks as they pay */
export const PAY_THANKS: SaidPool = {
  zh: ['謝謝招待，很好吃！', '老闆，今天也很好吃！', '吃得好飽，謝謝老闆！', '下次再來！', '謝啦，很讚！', '好吃，會再來！',
    w('雨天還這麼好吃，謝啦！', { wet: true }), w('這麼晚還有熱的吃，謝謝！', { late: true }), w('辛苦了，你們好忙喔！', { busy: true }), w('下禮拜再來報到！', { regular: true })],
  ja: ['ごちそうさまでした！', 'おいしかったです！', 'お腹いっぱい、ありがとう！', 'また来ます！', 'どうも、最高でした！', 'おいしかった、また来るね！',
    w('雨の日にこれは沁みた、ありがとう！', { wet: true }), w('こんな時間に温かいもの、ありがとう！', { late: true }), w('お疲れさま、忙しそうだね！', { busy: true }), w('来週また来ます！', { regular: true })],
  en: ['Thanks, that was great!', 'Gochisousama!', 'So full, thank you!', 'We will be back!', 'Thanks, loved it!', 'Delicious, see you next time!',
    w('Just what a rainy day needed, thanks!', { wet: true }), w('Hot food at this hour, thank you!', { late: true }), w('Hang in there, you are so busy!', { busy: true }), w('See you next week!', { regular: true })],
}
/** their food come: a word before the chopsticks (data/lines' itadaki) */
export const ITADAKI: SaidPool = {
  zh: ['開動了！', '我要開動囉！', '看起來好好吃，開動！', '來了來了，開動！', '好香，先拍一張再吃。', '終於來了！',
    w('冷冷的天吃這個剛好，開動！', { wet: true }), w('宵夜時間，開動！', { late: true })],
  ja: ['いただきます！', 'いただきまーす！', 'おいしそう、いただきます！', 'きたきた、いただきます！', 'いい匂い、写真撮ってから。', 'やっと来た！',
    w('雨の日はこれだね、いただきます！', { wet: true }), w('夜食タイム、いただきます！', { late: true })],
  en: ["Let's eat!", 'Looks great, digging in!', 'Thanks for the food!', 'Here it is, dig in!', 'Smells so good. A photo first.', 'Finally!',
    w('Perfect for a wet night. Dig in!', { wet: true }), w('Midnight snack time!', { late: true })],
}
/** (item 1967) too much wasabi, gone up their nose */
export const WASABI_HOT: SaidPool = {
  zh: ['嗆、嗆到了！', '哇！鼻子——！', '放太多了…眼淚都出來了', '水！水！'],
  ja: ['つ、つーん！', 'は、鼻にきたっ！', 'つけすぎた…涙が出る', 'み、水！'],
  en: ['Oof, my nose!', 'Too much wasabi!', "Whoa… I'm tearing up", 'Water! Water!'],
}
/** a toast with the one they came with */
export const KANPAI: SaidPool = {
  zh: ['乾杯！', '乾啦！', '來，乾杯～！', '敬今天！', '辛苦了，乾杯！', '隨意隨意～',
    w('敬這場大雨！', { pour: true }), w('敬還沒睡的我們！', { late: true })],
  ja: ['乾杯！', 'かんぱーい！', 'お疲れさま、乾杯！', '今日に乾杯！', '今夜に乾杯！', 'ゆっくり飲もう～',
    w('この大雨に乾杯！', { pour: true }), w('まだ起きてる私たちに乾杯！', { late: true })],
  en: ['Cheers!', 'Kanpai!', 'Bottoms up!', 'To today!', 'Good work. Cheers!', 'Here is to us!',
    w('To the rain!', { pour: true }), w('To still being up!', { late: true })],
}
/** asked at the till for their carrier (Taiwan's e-invoice): they've one, or want it on paper */
export const CARRIER_YES: SaidPool = {
  zh: ['有，刷這個。', '有，麻煩你。', '要，存手機條碼。', '有載具，在這裡。', '有喔，掃這個。', '存載具，謝謝。'],
  ja: ['はい、これで。', 'はい、お願いします。', 'スマホに入れてください。', 'バーコード、ここです。', 'あるよ、これ読んで。', 'スマホに入れて、ありがとう。'],
  en: ['Yes, here.', 'Yes, please.', 'On my phone, thanks.', 'Here’s my barcode.', 'Yep, scan this.', 'Save it to my phone, thanks.'],
}
export const CARRIER_NO: SaidPool = {
  zh: ['沒有，印出來就好。', '不用，給我紙本。', '沒有耶，幫我印出來。', '印紙本，我要對獎！', '紙本就好，謝謝。', '沒載具，印給我。'],
  ja: ['いえ、紙でお願いします。', '紙のレシートをください。', '持ってないので、紙で。', '紙で。くじの番号を見たいので！', '紙で大丈夫です。', 'バーコードないので、印刷で。'],
  en: ['No, just print it.', 'On paper, please.', 'I don’t have one, print it please.', 'On paper: I want to check the lottery!', 'Paper is fine, thanks.', 'No barcode, print it.'],
}

/** the server setting a customer's dish down (data/lines' serveSay) */
/** (item 1914) by one the pressure's got to, short with them; and by one with the nerve for a busy night, a kind word with it */
export const SERVE_CURT: SaidPool = {
  zh: ['您的。', '放這邊了。', '來了來了。'],
  ja: ['どうぞ。', 'ここ置きますね。', 'はいはい、お待ち。'],
  en: ['Here.', "I'll leave it here.", 'Yes, yes, here it is.'],
}
export const SERVE_WARM: SaidPool = {
  zh: ['讓您久等了，幫您挑了最漂亮的一份。', '今天人多，謝謝您等我們，趁熱吃喔。', '慢慢吃，需要什麼叫我就好。', '辛苦了一天，先吃點熱的吧。'],
  ja: ['お待たせしました、一番きれいに焼けたのをどうぞ。', '混んでいるのに待っていただいて、ありがとうございます。', 'ごゆっくり、何かあれば呼んでくださいね。', '一日お疲れさまでした、温かいうちにどうぞ。'],
  en: ['Thank you for waiting. I picked the best one for you.', 'Busy tonight, thank you for bearing with us. Eat it hot!', 'Take your time, just call me if you need anything.', "Long day? Here's something warm."],
}
export const SERVE: SaidPool = {
  zh: ['久等了，請慢用。', '小心燙，請慢用。', w('烤魚來了，趁熱吃喔。', { dish: 'fish' }), '剛烤好的，請慢用～', '幫您放這邊喔。', '熱騰騰的來了！',
    w('魚皮最脆的時候，趁熱！', { dish: 'fish' }), w('魚刺小心一點喔。', { dish: 'fish' }), w('肉剛起鍋，小心燙。', { dish: 'meat' }), w('烤蔬菜來了，甜甜的喔。', { dish: 'veg' }),
    w('海鮮趁熱吃最鮮！', { dish: 'sea' }), w('讓您久等了，今天比較忙，不好意思！', { busy: true }), w('外面下雨，吃點熱的暖暖身子。', { wet: true }), w('這麼晚了，慢慢吃不急喔。', { late: true })],
  ja: ['お待たせしました、ごゆっくりどうぞ。', '熱いのでお気をつけて。', w('焼き魚です、熱いうちにどうぞ。', { dish: 'fish' }), '焼きたてです、ごゆっくり～', 'こちらに置きますね。', 'アツアツです！',
    w('皮が一番パリッとしてるうちに！', { dish: 'fish' }), w('小骨にお気をつけください。', { dish: 'fish' }), w('お肉、焼きたてで熱いです。', { dish: 'meat' }), w('焼き野菜です、甘いですよ。', { dish: 'veg' }),
    w('海鮮は熱いうちが一番です！', { dish: 'sea' }), w('お待たせしてすみません、今日は混んでて！', { busy: true }), w('外は雨ですね、温かいうちにどうぞ。', { wet: true }), w('遅い時間ですし、ごゆっくり。', { late: true })],
  en: ['Thanks for waiting, enjoy!', 'Careful, it is hot. Enjoy!', w('Grilled fish, best while hot!', { dish: 'fish' }), 'Fresh off the grill, enjoy~', 'I will put it here.', 'Piping hot!',
    w('Eat it while the skin is crisp!', { dish: 'fish' }), w('Mind the little bones.', { dish: 'fish' }), w('Straight off the grill, it is hot.', { dish: 'meat' }), w('Grilled veg, nice and sweet.', { dish: 'veg' }),
    w('Seafood is best piping hot!', { dish: 'sea' }), w('Sorry for the wait, busy night!', { busy: true }), w('Raining out, something hot to warm you.', { wet: true }), w('No rush at this hour, take your time.', { late: true })],
}
/** a dish from the stove, the fryer or the board (`{l}`, its name) set at their place: they'd said it was the miso soup */
export const SIDE_DISH: SaidPool = {
  zh: ['{l}來了，請慢用。', '您的{l}，請慢用。', '{l}幫您放這邊喔。', '久等了，這份{l}給您。',
    w('剛做好的{l}，小心燙。', { dish: 'hot' }), w('剛炸好的{l}，趁熱吃最脆！', { dish: 'fried' }), w('先來點{l}，清爽開胃喔。', { dish: 'cold' })],
  ja: ['{l}です、どうぞ。', 'お待たせしました、{l}です。', '{l}、こちらに置きますね。', 'ご注文の{l}です。',
    w('できたての{l}です、熱いですよ。', { dish: 'hot' }), w('揚げたての{l}です、サクサクのうちに！', { dish: 'fried' }), w('まずは{l}で、さっぱりどうぞ。', { dish: 'cold' })],
  en: ['Your {l}. Enjoy.', 'Here is your {l}.', 'I will put the {l} here.', 'Thanks for waiting, your {l}.',
    w('Your {l}, just made. Careful, hot.', { dish: 'hot' }), w('Your {l}, just fried: best while crisp!', { dish: 'fried' }), w('Start with the {l}, nice and light.', { dish: 'cold' })],
}
/** a customer's rice, their miso soup, or both, set at their place by the server who carried them out (data/lines' sideServe) */
export const SIDE_RICE: SaidPool = {
  zh: ['白飯來了，請慢用。', '您的白飯，剛盛的，請慢用。', '白飯幫您放這邊喔。', '熱騰騰的白飯來了。', w('剛煮好的一鍋，很香喔。', { early: true }), w('白飯來了，配魚剛好。', { dish: 'fish' })],
  ja: ['ご飯です、どうぞ。', 'ご飯、炊きたてです、どうぞ。', 'ご飯、こちらに置きますね。', 'ほかほかのご飯です。', w('炊きたての一釜目です、いい香りですよ。', { early: true }), w('ご飯です、焼き魚にぴったりですよ。', { dish: 'fish' })],
  en: ['Your rice. Enjoy.', 'Your rice, fresh from the pot.', 'I will put your rice here.', 'Steaming rice for you.', w('First pot of the night, smells great.', { early: true }), w('Your rice, perfect with the fish.', { dish: 'fish' })],
}
export const SIDE_SOUP: SaidPool = {
  zh: ['味噌湯來了，小心燙。', '您的味噌湯，請慢用。', '味噌湯幫您放這邊，小心燙。', '熱湯來了，慢慢喝。', w('外面下雨，喝碗熱湯暖暖。', { wet: true }), w('這麼晚了，喝點熱湯暖胃。', { late: true })],
  ja: ['お味噌汁です、熱いのでお気をつけて。', 'お味噌汁です、どうぞ。', 'お味噌汁、こちらに置きます、熱いですよ。', '温かい汁物です、ゆっくりどうぞ。', w('外は雨ですね、温かいお味噌汁でどうぞ。', { wet: true }), w('遅い時間ですし、温かいのでほっとしてください。', { late: true })],
  en: ['Your miso soup. Careful, it is hot.', 'Your miso soup. Enjoy.', 'Miso soup here, mind, it is hot.', 'Hot soup, take your time.', w('Raining out, a hot soup to warm up.', { wet: true }), w('At this hour, something hot for the stomach.', { late: true })],
}
export const SIDE_BOTH: SaidPool = {
  zh: ['白飯跟味噌湯來了，請慢用。', '您的白飯、味噌湯，小心燙。', '飯和湯幫您放這邊，請慢用。', '飯湯都來了，配著吃喔。', w('熱飯熱湯，下雨天剛好。', { wet: true }), w('飯湯來了，宵夜慢慢吃。', { late: true })],
  ja: ['ご飯とお味噌汁です、どうぞ。', 'ご飯とお味噌汁、熱いのでお気をつけて。', 'ご飯と汁物、こちらに置きますね。', 'ご飯とお味噌汁、そろいました。', w('雨の日は温かいご飯と汁物ですね。', { wet: true }), w('ご飯と汁物です、夜食にゆっくりどうぞ。', { late: true })],
  en: ['Your rice and miso soup. Enjoy.', 'Rice and miso soup, careful, hot.', 'Rice and soup here for you.', 'Rice and soup, all set.', w('Hot rice and soup, just right for the rain.', { wet: true }), w('Rice and soup, a late supper. Take your time.', { late: true })],
}
/** the cashier asking for their carrier as they step up (data/lines' askCarrier) */
export const ASK_CARRIER: SaidPool = {
  zh: ['請問有載具嗎？', '您好，要刷載具嗎？', '請問發票要存載具嗎？', '發票要存載具還是印出來？', '請問需要載具嗎？', '有手機條碼嗎？'],
  ja: ['電子レシートはお使いですか？', 'レシートのバーコードはお持ちですか？', 'レシートはスマホに入れますか？', 'レシートはスマホと紙、どちらにしますか？', '電子レシートにしますか？', 'スマホのバーコードはお持ちですか？'],
  en: ['Do you have an e-invoice barcode?', 'Invoice to your phone?', 'Is the invoice going on your phone?', 'Phone, or shall I print it?', 'Invoice on your phone today?', 'Got a phone barcode?'],
}
/** the cashier seeing a customer off once they've paid (data/lines' cashierThanks): by the hour, the rain */
export const SEE_OFF: SaidPool = {
  zh: ['謝謝光臨，慢走，歡迎再來！', '謝謝光臨，下次見！', '謝謝您，期待再來喔！', '謝謝光臨，祝您有個好夜晚！',
    w('謝謝光臨，晚了，路上小心！', { late: true }), w('謝謝，這麼晚了騎車小心喔！', { late: true }), w('謝謝光臨，早點休息喔！', { late: true }),
    w('謝謝光臨，外面在下雨，路上小心！', { wet: true }), w('雨很大，傘別忘了喔，謝謝光臨！', { pour: true }), w('雨小了，路上慢走，謝謝光臨！', { light: true }), w('雨剛停，地上滑，慢走喔！', { cleared: true }), w('在打雷，路上千萬小心，謝謝光臨！', { storm: true }),
    w('謝謝光臨，晚餐愉快！', { early: true }), w('謝謝您的耐心，今天比較忙！', { busy: true }), w('謝謝，老樣子下次見！', { regular: true })],
  ja: ['ありがとうございました、またお越しください！', 'ありがとうございました、またね！', 'ありがとうございます、お待ちしてます！', 'ありがとうございました、よい夜を！',
    w('ありがとうございました、遅いのでお気をつけて！', { late: true }), w('ありがとうございました、夜道お気をつけて！', { late: true }), w('ありがとうございました、ゆっくり休んでくださいね！', { late: true }),
    w('ありがとうございました、雨なのでお気をつけて！', { wet: true }), w('雨すごいので、傘お忘れなく！ありがとうございました！', { pour: true }), w('小降りになりましたね、お気をつけて！', { light: true }), w('雨、やみましたよ。足元お気をつけて！', { cleared: true }), w('雷が鳴ってます、お気をつけて！', { storm: true }),
    w('ありがとうございました、よい晩ごはんを！', { early: true }), w('お待たせしてすみません、ありがとうございました！', { busy: true }), w('ありがとうございました、またいつもので！', { regular: true })],
  en: ['Thank you, come again!', 'Thank you, see you!', 'Thanks, hope to see you soon!', 'Thank you, have a good night!',
    w('Thank you, it is late, take care!', { late: true }), w('Thanks, careful on the road this late!', { late: true }), w('Thank you, get some rest!', { late: true }),
    w('Thank you, it is raining, take care!', { wet: true }), w('Pouring out, do not forget your umbrella!', { pour: true }), w('The rain has eased, safe home!', { light: true }), w('It has stopped raining, mind the wet ground!', { cleared: true }), w('There is thunder, do take care!', { storm: true }),
    w('Thank you, enjoy your evening!', { early: true }), w('Thanks for your patience, busy night!', { busy: true }), w('Thanks, see you for the usual!', { regular: true })],
}
/** (item 1842) and with others waiting for the till: a word, said in the time it takes them to turn away */
export const SEE_OFF_SHORT: SaidPool = {
  zh: ['謝謝光臨！', '謝謝，慢走！', '謝謝您，再見！', '感謝，下次見！', '慢走，再來喔！', '謝謝，路上小心！'],
  ja: ['ありがとうございました！', 'どうも、お気をつけて！', 'またどうぞ！', 'お気をつけて！', 'ありがとうございます！', 'またお待ちしてます！'],
  en: ['Thank you, bye!', 'Thanks, take care!', 'Thank you, see you!', 'Thanks, safe home!', 'Good night, thanks!', 'Thanks, come again!'],
}
/** (item 1842) past closing, one done and still sat asked by a server come round to them if they'd like the bill, and what they say to it (`back`); `line`, only with someone at
 * the till before them: they sit on till it's nearly their turn */
export type CloseAsk = { ask: string; back: readonly string[]; line?: boolean }
export const CLOSE_ASK: Record<Lang, readonly CloseAsk[]> = {
  zh: [
    { ask: '不好意思，我們要打烊囉，幫您結帳好嗎？', back: ['好，這就過去。', '好喔，不好意思坐這麼晚！'] },
    { ask: '吃得還可以嗎？要打烊了，幫您結帳好嗎？', back: ['很好吃！這就去結。', '吃得很飽，好，結帳。'] },
    { ask: '不好意思，差不多要收店了，麻煩到櫃台結帳喔。', back: ['啊，這麼晚了！好，馬上來。', '好，辛苦你們了。'] },
    { ask: '前面快好了，等等就幫您結帳喔，不好意思！', back: ['沒關係，慢慢來。', '好，不急。'], line: true },
    { ask: '櫃台還有客人，再一下就幫您結帳喔！', back: ['好，我再坐一下。', '沒問題，你們先忙。'], line: true },
    { ask: '要打烊囉，等等輪到您結帳，先收收東西喔。', back: ['好，我收一下。', '好喔，謝謝提醒！'], line: true },
  ],
  ja: [
    { ask: 'すみません、そろそろ閉店です。お会計よろしいですか？', back: ['はい、今行きます。', '遅くまですみません、お会計で。'] },
    { ask: 'お口に合いましたか？閉店ですので、お会計お願いします。', back: ['おいしかったです！行きますね。', 'お腹いっぱい、はい、お会計。'] },
    { ask: '恐れ入ります、店じまいのお時間です。レジでお会計を。', back: ['あ、もうこんな時間！すぐ行きます。', 'はい、遅くまでお疲れさまです。'] },
    { ask: '前の方がもうすぐです。お会計、少々お待ちください。', back: ['大丈夫ですよ、ゆっくりで。', 'はい、急ぎません。'], line: true },
    { ask: 'レジにまだお客さまが。お会計、もう少しだけお待ちを！', back: ['はい、もう少し座ってます。', 'どうぞ、お気になさらず。'], line: true },
    { ask: 'そろそろ閉店です。順番にお会計しますので、お支度を。', back: ['はい、荷物まとめますね。', 'お知らせどうも！'], line: true },
  ],
  en: [
    { ask: 'Sorry, we are closing up. Shall I get your bill?', back: ['Sure, coming right over.', 'Yes please. Sorry to keep you so late!'] },
    { ask: 'How was everything? We are closing: shall we do the bill?', back: ['Lovely, thanks! On my way.', 'So full! Yes, the bill, please.'] },
    { ask: 'Sorry, nearly locking up. The bill is at the till, please.', back: ['Oh, that late already? Coming!', 'Sure. Good work tonight!'] },
    { ask: 'Nearly your turn. I will do your bill in a moment, sorry!', back: ['No problem, take your time.', 'Sure, no rush.'], line: true },
    { ask: 'Someone is still at the till. Your bill right after!', back: ['Fine, I will sit a bit longer.', 'Go ahead, no hurry.'], line: true },
    { ask: 'We are closing up. Your bill is next, so do gather your things.', back: ['Will do, just packing up.', 'Thanks for telling me!'], line: true },
  ],
}

/** (item 1723) more for two who came in together to say between them (added to data/lines' pairTalk): some only when it fits (`when`), and
 * some a three-way exchange (`c`: the one who began says it once the answer's been heard) */
export type PairMore = PairLine & { c?: string; when?: TalkWhen }
const pr = (kind: PairLine['kind'], eat: boolean, by: PairLine['by'], a: string, b: string, more: { c?: string; when?: TalkWhen; laugh?: PairLine['laugh'] } = {}): PairMore =>
  ({ kind, eat, by, a, b, ...more })
export const PAIR_MORE: Record<Lang, readonly PairMore[]> = {
  zh: [
    pr('couple', false, 'either', '你今天上班還好嗎？', '還好啦，主管今天沒來。', { c: '難怪你心情這麼好。' }),
    pr('couple', false, 'either', '要不要點個清酒？', '好啊，冷的還熱的？', { c: '冷的吧，配烤魚剛好。' }),
    pr('couple', false, 'either', '這家我同事推薦的。', '你同事很懂吃喔。'),
    pr('couple', false, 'either', '欸你看，他們烤魚好專業。', '那個火候，在家烤不出來。'),
    pr('couple', false, 'either', '我們好久沒出來吃了。', '對啊，最近都在加班。', { c: '那今天吃好一點！' }),
    pr('couple', true, 'either', '這個好下飯喔。', '我要再加一碗飯。', { laugh: 'both' }),
    pr('couple', true, 'either', '你那個給我吃一口。', '一口喔，只能一口。', { c: '……兩口。', laugh: 'both' }),
    pr('couple', true, 'either', '下次帶我爸媽來。', '好啊，他們一定喜歡。'),
    pr('couple', true, 'either', '這醬汁是什麼做的？', '應該有加味噌吧。'),
    pr('family', false, 'kid', '我今天考試考一百分！', '哇，那今天可以多吃一串。', { c: '耶！' }),
    pr('family', false, 'kid', '為什麼那個貓咪一直揮手？', '牠在叫客人進來啊。'),
    pr('family', false, 'grown', '功課寫完了嗎？', '……吃完再寫。', { laugh: 'a' }),
    pr('family', true, 'kid', '這個魚沒有刺耶！', '有啦，你慢慢吃。'),
    pr('family', true, 'grown', '青菜也要吃喔。', '我吃了一口了！', { c: '再兩口。' }),
    pr('couple', false, 'either', '雨好大喔，你有帶傘嗎？', '有啦，一把而已。', { c: '那等一下一起撐。', when: { pour: true } }),
    pr('couple', false, 'either', '剛那個雷嚇死我了。', '我也是，杯子差點掉。', { when: { storm: true } }),
    pr('family', false, 'kid', '外面在打雷，好可怕。', '在店裡很安全喔。', { when: { storm: true } }),
    pr('couple', true, 'either', '下雨天吃烤魚好幸福。', '再配熱湯就完美了。', { when: { wet: true } }),
    pr('couple', false, 'either', '都這麼晚了還這麼多人。', '大家都跟我們一樣睡不著吧。', { when: { late: true } }),
    pr('couple', true, 'either', '半夜吃這個會不會胖？', '明天再說。', { when: { late: true }, laugh: 'both' }),
    pr('couple', false, 'either', '好多人喔，菜會不會很慢？', '慢慢等，聊聊天也好。', { when: { busy: true } }),
    pr('couple', false, 'either', '今天人好少。', '這樣剛好，比較安靜。', { when: { calm: true } }),
    pr('couple', false, 'either', '老闆好像記得我們。', '我們來這麼多次了嘛。', { when: { regular: true } }),
  ],
  ja: [
    pr('couple', false, 'either', '今日の仕事どうだった？', 'まあまあ。上司が休みだった。', { c: 'だから機嫌いいんだ。' }),
    pr('couple', false, 'either', '日本酒頼もうか？', 'いいね、冷や？燗？', { c: '冷やかな、焼き魚に合うし。' }),
    pr('couple', false, 'either', 'ここ、同僚のおすすめなんだ。', 'その人、わかってるね。'),
    pr('couple', false, 'either', 'ねえ見て、焼き方がプロだね。', 'あの火加減は家じゃ無理だ。'),
    pr('couple', false, 'either', '外食、久しぶりだね。', '最近残業ばっかりだったし。', { c: 'じゃあ今日はいいもの食べよう！' }),
    pr('couple', true, 'either', 'これ、ご飯が進む。', 'ご飯おかわりしようかな。', { laugh: 'both' }),
    pr('couple', true, 'either', 'それ、ひと口ちょうだい。', 'ひと口だけね。', { c: '……ふた口。', laugh: 'both' }),
    pr('couple', true, 'either', '今度、両親も連れてこよう。', 'うん、きっと喜ぶよ。'),
    pr('couple', true, 'either', 'このタレ、何でできてるのかな？', '味噌が入ってると思う。'),
    pr('family', false, 'kid', '今日テスト百点だった！', 'すごい、じゃあ一本多く食べていいよ。', { c: 'やった！' }),
    pr('family', false, 'kid', 'なんであの猫、ずっと手を振ってるの？', 'お客さんを呼んでるんだよ。'),
    pr('family', false, 'grown', '宿題終わった？', '……食べてからやる。', { laugh: 'a' }),
    pr('family', true, 'kid', 'この魚、骨ないよ！', 'あるよ、ゆっくり食べてね。'),
    pr('family', true, 'grown', '野菜も食べなさい。', 'ひと口食べたよ！', { c: 'あとふた口。' }),
    pr('couple', false, 'either', '雨すごいね、傘ある？', 'あるよ、一本だけ。', { c: 'じゃあ帰りは相合傘ね。', when: { pour: true } }),
    pr('couple', false, 'either', 'さっきの雷、びっくりした。', '私も、コップ落としそうだった。', { when: { storm: true } }),
    pr('family', false, 'kid', '外、雷こわい。', 'お店の中は大丈夫だよ。', { when: { storm: true } }),
    pr('couple', true, 'either', '雨の日の焼き魚、幸せ。', 'あったかい汁物があれば完璧。', { when: { wet: true } }),
    pr('couple', false, 'either', 'こんな時間なのに人多いね。', 'みんな眠れないんだよ、私たちみたいに。', { when: { late: true } }),
    pr('couple', true, 'either', '夜中にこれ、太るかな？', '明日考えよう。', { when: { late: true }, laugh: 'both' }),
    pr('couple', false, 'either', '混んでるね、料理遅いかな？', 'ゆっくり待とう、話もできるし。', { when: { busy: true } }),
    pr('couple', false, 'either', '今日は空いてるね。', 'ちょうどいい、静かで。', { when: { calm: true } }),
    pr('couple', false, 'either', '大将、私たちのこと覚えてるみたい。', 'こんなに通ってるしね。', { when: { regular: true } }),
  ],
  en: [
    pr('couple', false, 'either', 'How was work today?', 'Fine. The boss was off.', { c: 'That explains the good mood.' }),
    pr('couple', false, 'either', 'Shall we get some sake?', 'Sure, cold or warm?', { c: 'Cold, it goes with the fish.' }),
    pr('couple', false, 'either', 'A colleague told me about this place.', 'Your colleague knows food.'),
    pr('couple', false, 'either', 'Look, they really know how to grill.', 'You cannot get that heat at home.'),
    pr('couple', false, 'either', 'We have not eaten out in ages.', 'All that overtime lately.', { c: 'Then let us treat ourselves!' }),
    pr('couple', true, 'either', 'This goes so well with rice.', 'I am getting another bowl.', { laugh: 'both' }),
    pr('couple', true, 'either', 'Give me a bite of yours.', 'One bite. Just one.', { c: '…Two.', laugh: 'both' }),
    pr('couple', true, 'either', 'Let us bring my parents next time.', 'Yes, they would love it.'),
    pr('couple', true, 'either', 'What is in this glaze?', 'Some miso, I think.'),
    pr('family', false, 'kid', 'I got full marks on my test!', 'Wow, one more skewer for you then.', { c: 'Yay!' }),
    pr('family', false, 'kid', 'Why does that cat keep waving?', 'It is calling customers in.'),
    pr('family', false, 'grown', 'Homework done?', '…After dinner.', { laugh: 'a' }),
    pr('family', true, 'kid', 'This fish has no bones!', 'It does, eat slowly.'),
    pr('family', true, 'grown', 'Eat your veggies too.', 'I had a bite!', { c: 'Two more.' }),
    pr('couple', false, 'either', 'It is pouring. Got an umbrella?', 'Just the one.', { c: 'Then we share it home.', when: { pour: true } }),
    pr('couple', false, 'either', 'That thunder made me jump.', 'Me too, nearly dropped my glass.', { when: { storm: true } }),
    pr('family', false, 'kid', 'The thunder is scary.', 'We are safe in here.', { when: { storm: true } }),
    pr('couple', true, 'either', 'Grilled fish on a rainy day, bliss.', 'With hot soup it would be perfect.', { when: { wet: true } }),
    pr('couple', false, 'either', 'So many people this late.', 'Everyone who cannot sleep, like us.', { when: { late: true } }),
    pr('couple', true, 'either', 'Will this make me fat at midnight?', 'Worry about it tomorrow.', { when: { late: true }, laugh: 'both' }),
    pr('couple', false, 'either', 'It is packed. Will the food be slow?', 'Let us wait and talk.', { when: { busy: true } }),
    pr('couple', false, 'either', 'Quiet tonight.', 'Just right, nice and calm.', { when: { calm: true } }),
    pr('couple', false, 'either', 'The chef seems to remember us.', 'We do come here a lot.', { when: { regular: true } }),
  ],
}
