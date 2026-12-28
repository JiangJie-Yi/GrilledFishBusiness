// What the owner mutters to himself as he goes about his grill: never quite quiet. By the game's clock (game/talkTime's bossSituation, item
// 372, the owner's 「老闆的話要能對得上時間」: it went by the page's dark or light theme, 「午餐時間要快」 at a quarter past five in the evening):
// shut, from the dawn after closing (tired, squaring the till) through the morning's fish and stock and the afternoon's getting ready, to a
// shop that should be open and isn't; open, from the first customers through the dinner rush, the drinkers' evening and the deep night to
// the last orders. No welcome or thanks among them: those are the shop's, as a customer comes in or goes (shops/grill/crewTalk).
// (item 1234, the owner's 「然後老闆有時會講一些話跟自己做的事情不符的狀況。」: and by what's so as he says it: 「炭要先燒透」 over a cold, bare
// hearth, 「先試烤一串看看」 with nothing on it, 「客人等太久會生氣喔」 in an empty shop, 「燈籠還沒點」 under lit lanterns: a line that tells of
// the fire, what's on it, his fan, the customers, the lanterns, a cat, the till or the night's work is said only while that's so (`when`))
import type { Lang } from './i18n'

export type BossSituation = 'closedDawn' | 'closedMorning' | 'closedPrep' | 'closedEvening' | 'closedLate' | 'openEarly' | 'openPeak' | 'openNight'
  | 'openLate' | 'openLast'
type Line = { zh: string; ja: string; en: string }
/**
 * (item 1234) what's to be so for a line to be said (all of a line's `when`): `lit` the fire's lit; `food` something's on it; `fanning` his
 * fan in his hand; `guests` customers in; `empty` the shop open and no one in; `noneYet` open and no one in yet tonight; `lanterns` the door's
 * lanterns lit, `unlit` not; `cat` a cat calling at the door; `till` the till still to be taken up tonight; `worked` the shop open tonight;
 * `justOpened` its doors opened a moment ago; `nearDawn` the sky about to lighten (from 04:15, item 2008: the shop shuts at half past two now); `dusk` falling dark (dusk or night)
 * (item 1516, the owner's 「老闆說的話要能對的上」 to 「門口有人在看菜單呢。」 said with no one at the board out front: item 1234 had gone
 * through what he says of his fire, his fan, the customers, the lanterns, the cat and the till, and not what he says of the street, the
 * weather and the night that was. A line that tells of what's to be seen or heard just then is said only while it's so; one of what isn't in
 * the game at all (a taxi at the door, sparrows calling, the shops next door) is put as what he supposes): `menu` the menu chalked on the
 * board out front (something on it); `riceBalls` rice balls on tonight's menu; `served` customers in at the night's opening; `dry` not
 * raining just then (the rain heard); `company` two or more customers in; `busy` three or more; `crew` any of his staff about with him;
 * and over his order book and his phone (shut): `soldLast` customers in within the last day and a quarter (someone to have said a word
 * of the fish; item 1614: the night before's takings go by its closing sheet, below), `mackerelOn` the mackerel on tonight's menu,
 * `sauryTime` the saury's season (August to October, the shop's calendar),
 * `rainTomorrow` / `fineTomorrow` the next day a rain day / a fine one (game/world/weather's weatherOf: what's coming); `typhoonTomorrow` a
 * typhoon's (item 1686)
 * (item 1481, the owner's 「但燈籠已經點著了」 to 「燈籠還沒點……」 said with the stone lantern by the steps alight: that's the candle he lights
 * himself at dusk, shut or open (game/world/stoneCandle); the door's lanterns are lit only as the shop opens. So a line that says the door's
 * lanterns aren't lit, or are to be put out, names them: the red lanterns out front, 表の赤提灯, as the way in's view has them)
 * (item 1580, the owner's 「那老闆真的要去洗」「就是說的話得對上行動」: 「等一下來洗米。」 said and nobody went to the rice; and of what
 * else he said he'd go and do (soak the skewers, look in the fridge again, mop, simmer the sauce, a cup of tea, a sake, tea over rice, wash
 * his hands, grill a few ahead) none was ever done: those put as what he sees or feels instead, and the one he does do kept with what it has
 * him do (a line's `does`): `riceDue` the afternoon's rice his to wash and put on, him free to go (game/kitchen/rice's riceErrandDue,
 * staff/Boss). The door's lights named as what's on their circuit with or without the long red lanterns (item 1590 took them down): the
 * fish lantern out front, 表の魚の提灯 (one since item 1621))
 * (item 1614, the owner's 「老闆說營業額還不錯，但財務是赤字」: 「昨天的營業額……嗯，還不錯。」 over his book after any night with customers
 * in, the cash top right at NT$-10,948 in its deep red) and what the money's come to as he goes over it (game/money/moneyWord's moneyCues):
 * `madeLast` the last day's closing sheet (the day before's) came out over nought, `lostLast` under it, `lostRun` it and the sheet before
 * it both under; `black` the cash in hand out of the red as it's shown, `tillBlack` in the red but out of it once the till's takings over its
 * float are taken up, `red` in the red even so
 */
export type BossCue = 'lit' | 'food' | 'fanning' | 'guests' | 'empty' | 'noneYet' | 'lanterns' | 'unlit' | 'cat' | 'till' | 'worked' | 'justOpened'
  | 'nearDawn' | 'dusk' | 'menu' | 'riceBalls' | 'served' | 'dry' | 'company' | 'busy' | 'crew' | 'crews'
  | 'soldLast' | 'mackerelOn' | 'sauryTime' | 'rainTomorrow' | 'fineTomorrow' | 'typhoonTomorrow' | 'riceDue'
  | 'madeLast' | 'lostLast' | 'lostRun' | 'black' | 'tillBlack' | 'red'
/** what's so just now, for what he says (Boss works it out as he's about to say something) */
export type BossNow = Partial<Record<BossCue, boolean>>
/** (item 1580, the owner's 「就是說的話得對上行動」) what he goes and does having said a line: 'rice' he washes the rice and puts it on
 * (GuestBar3D's plater walker taking him out on it: bar's RICE_ERRAND) */
export type BossDoes = 'rice'
export type BossLine = Line & { when?: BossCue[]; does?: BossDoes }

export const BOSS_LINES: Record<BossSituation, BossLine[]> = {
  // (02:30-08:00, just shut: tidying up, tired, the day summed up, the dawn coming)
  closedDawn: [
    { zh: '呼……今天也辛苦了。', ja: 'ふう……今日もお疲れさん。', en: 'Phew… another day done.', when: ['worked'] },
    { zh: '收銀機的帳對一下……', ja: 'レジの締め、合わせとくか……', en: 'Better square the till…', when: ['till'] },
    { zh: '炭火要確實熄掉才能上樓。', ja: '火の始末だけはしっかりな。', en: "Make sure the fire's out before bed.", when: ['lit'] },
    { zh: '天都快亮了……', ja: 'もうすぐ夜が明けるな……', en: 'Nearly dawn already…', when: ['nearDawn'] },
    { zh: '肩膀好痠喔……', ja: '肩が凝ったなあ……', en: 'My shoulders ache…' },
    { zh: '收工的一杯最好喝。', ja: '仕事上がりの一杯が一番うまい。', en: 'The drink after closing is the best one.', when: ['worked'] },
    { zh: '今天那位客人笑得真開心。', ja: '今日のあのお客さん、いい顔してたな。', en: 'That customer today really smiled.', when: ['served'] },
    { zh: '呵～欠～', ja: 'ふぁ～あ……', en: 'Yaaawn…' },
    { zh: '今晚烤了不少串呢。', ja: '今夜はよく焼いたなあ。', en: 'Grilled a fair few skewers tonight.', when: ['worked', 'served'] },
    { zh: '明天……不對，已經是今天了。', ja: '明日……いや、もう今日か。', en: "Tomorrow… no, it's today already." },
  ],
  // (08:00-12:00: the market's fish, the stock. Item 1243: the shrine's line said at the shrine, the morning's prayer: MORNING_PRAYER)
  closedMorning: [
    { zh: '今天的魚看起來不錯喔。', ja: '今日の魚はいい顔してるな。', en: 'The fish look good today.' },
    { zh: '冷藏櫃的魚夠不夠呢……', ja: '冷蔵庫の魚、足りるかな……', en: "Wonder if there's enough fish in the fridge…" },
    { zh: '魚市場今天的鯖魚很肥。', ja: '今日の市場、鯖が脂のってたな。', en: 'The mackerel at the market was fat today.' },
    { zh: '早上的空氣真舒服。', ja: '朝の空気は気持ちいいな。', en: 'Lovely morning air.', when: ['dry'] },
    { zh: '鹽……鹽放哪去了？', ja: '塩……塩はどこやった？', en: 'Salt… where did I put the salt?' },
    { zh: '這把扇子該換了吧……', ja: 'この団扇もそろそろ替え時か……', en: 'This fan needs replacing…', when: ['fanning'] },
    { zh: '哼～哼哼～', ja: 'ふんふ～ん', en: 'Hmm-hm-hmm~' },
    { zh: '今天也要烤出好魚。', ja: '今日もいい魚を焼くぞ。', en: 'Good fish on the grill today too.' },
  ],
  // (12:00-16:30: getting ready: the coals, the skewers, the sauce, the floor)
  closedPrep: [
    { zh: '炭要先燒透，急不得……', ja: '炭はじっくり熾さんとな……', en: 'Coals need time to catch…', when: ['lit'] },
    { zh: '網上的這串，烤得怎麼樣了……', ja: '網の上のこいつ、焼け具合はどうかな……', en: "How's this one on the grill coming along…", when: ['lit', 'food'] },
    { zh: '開店前的這段時間，最讓人期待了。', ja: '開店前のこの時間が、一番わくわくする。', en: 'This hour before opening is the best part.' },
    { zh: '串子穿好了沒……', ja: '串打ち、終わったかな……', en: 'Are the skewers all threaded…' },
    { zh: '再過一會兒就開店了。', ja: 'もうすぐ開店だな。', en: 'Not long till we open.' },
    { zh: '炭火的聲音真好聽。', ja: '炭のはぜる音はいいなあ。', en: 'I love the crackle of the coals.', when: ['lit'] },
    { zh: '不知道今天會是什麼樣的客人……', ja: '今日はどんなお客さんが来るかな……', en: "Wonder who'll come in tonight…" },
    { zh: '今天的客人應該會多。', ja: '今日は客が来そうだ。', en: "There'll be a crowd today." },
    { zh: '等一下來洗米。', ja: 'あとで米を研ごう。', en: 'Wash the rice in a bit.', when: ['riceDue'], does: 'rice' },
  ],
  // (16:30-23:00 and still shut: a shop that should be open)
  closedEvening: [
    { zh: '該開店了吧……', ja: 'そろそろ開けるか……', en: 'Time we opened…' },
    { zh: '門口的菜單都寫好了，就差開門。', ja: '表の品書きは書いてある、あとは開けるだけだ。', en: "The board out front's written up; just open the door.", when: ['menu'] },
    { zh: '門口的魚燈還沒點……', ja: '表の魚の提灯、まだ灯してないな……', en: "The fish lantern out front isn't lit yet…", when: ['unlit'] },
    { zh: '別家這時候都開門了吧……', ja: 'よその店はもう開けてる頃だな……', en: 'Everyone else will be open by now…' },
    { zh: '今天要不要休息一天呢……', ja: '今日は休みにするか……', en: 'Maybe a day off today…' },
    { zh: '肚子有點餓了。', ja: 'ちょっと腹が減ったな。', en: 'Getting a bit peckish.' },
    { zh: '炭都燒好了，就等開門。', ja: '炭はできてる、あとは開けるだけ。', en: 'The coals are ready; just open up.', when: ['lit'] },
    { zh: '外面這時候正熱鬧吧。', ja: '外は今ごろ賑わってるんだろうな。', en: "It'll be lively out there about now." },
  ],
  // (23:00-02:30 and shut: too late to open)
  closedLate: [
    { zh: '這麼晚了，今天就休息吧。', ja: 'こんな時間か、今日は休みだな。', en: 'This late? A day off, then.' },
    { zh: '外面好安靜啊。', ja: '外は静かだねえ。', en: 'So quiet outside.', when: ['dry'] },
    { zh: '這時間，別家也都打烊了吧。', ja: 'この時間じゃ、よその店も閉まってるだろうな。', en: 'Everyone else will have shut by now.' },
    { zh: '明天要進什麼魚呢……', ja: '明日はなにを仕入れるか……', en: 'What fish tomorrow…' },
    { zh: '門口的魚燈還亮著。', ja: '表の魚の提灯、まだ灯ってるな。', en: 'The fish lantern out front is still lit.', when: ['lanterns'] },
    { zh: '野貓又在叫了。', ja: 'また野良猫が鳴いてる。', en: "That stray's yowling again.", when: ['cat'] },
    { zh: '火還沒熄呢。', ja: 'まだ火が残ってるな。', en: "The fire's still going.", when: ['lit'] },
    { zh: '呼～好睏。', ja: 'ふあ、眠い。', en: 'Mm, sleepy.' },
  ],
  // (open, 16:30-18:30: the doors just open, the first customers)
  openEarly: [
    { zh: '開門囉！今天也請多指教。', ja: '開店だ！今日もよろしく頼むよ。', en: "We're open! Here's to today.", when: ['justOpened'] },
    { zh: '第一位客人快來了吧。', ja: '一人目のお客さん、そろそろかな。', en: 'The first customer should be along soon.', when: ['noneYet'] },
    { zh: '火候剛剛好。', ja: '火加減、ちょうどいい。', en: "The heat's just right.", when: ['lit'] },
    { zh: '晚餐時間快到了。', ja: 'そろそろ晩飯時だな。', en: "Dinner time's nearly here." },
    { zh: '天色暗下來了。', ja: '日が暮れてきたな。', en: "It's getting dark.", when: ['dusk'] },
    { zh: '炭要補了嗎？', ja: '炭、足しとくか？', en: 'Need more charcoal?', when: ['lit'] },
    { zh: '好香啊～', ja: 'いい匂いだ～', en: 'Smells good~', when: ['food'] },
    { zh: '下班的人差不多要出來了。', ja: 'そろそろ仕事帰りの人が出てくる頃だ。', en: "The after-work crowd'll be out soon." },
    { zh: '今天也要用心烤。', ja: '今日も心を込めて焼くぞ。', en: 'Grill with care today, too.' },
    { zh: '今天也要麻煩大家了。', ja: '今日もみんな、よろしく頼むよ。', en: 'Counting on you all again tonight.', when: ['crews'] },
  ],
  // (18:30-21:30: the dinner rush)
  openPeak: [
    { zh: '晚餐時間，要快、要快！', ja: '晩飯時だ、手早く、手早く！', en: 'Dinner rush, quick, quick!', when: ['guests'] },
    { zh: '那桌的魚翻面了沒？', ja: 'あの魚、ひっくり返したか？', en: 'Did that fish get turned?', when: ['food'] },
    { zh: '盤子夠不夠啊？', ja: '皿、足りてるか？', en: 'Enough plates?', when: ['guests'] },
    { zh: '客人等太久會生氣喔。', ja: 'お客さん待たせすぎるなよ。', en: "Don't keep them waiting.", when: ['guests'] },
    { zh: '火再旺一點，再一點……', ja: '火、もうちょい強く……', en: 'More heat… a bit more…', when: ['fanning'] },
    { zh: '熱鬧起來囉～', ja: 'にぎやかになってきたな～', en: 'Getting lively~', when: ['busy'] },
    { zh: '鹽烤最好吃，相信我。', ja: '塩焼きが一番うまいんだ。', en: 'Salt-grilled is best, trust me.' },
    { zh: '這個時段最見真功夫。', ja: 'この時間帯が腕の見せどころだ。', en: "This is the hour that shows a cook's hand." },
    { zh: '鹽要撒得均勻。', ja: '塩はまんべんなく振るんだ。', en: 'Salt it evenly, all over.' },
    { zh: '一串一串來，別慌。', ja: '一本ずつ、慌てるな。', en: 'One skewer at a time, no panic.', when: ['food'] },
    { zh: '這串烤得剛剛好。', ja: 'この串、ちょうどいい焼き加減だ。', en: 'This one is just right.', when: ['food'] },
    { zh: '尖峰時間，店裡卻空空的……', ja: 'ピークなのに、店はがらがらだ……', en: 'Rush hour, and the place is empty…', when: ['empty'] },
  ],
  // (21:30-24:00: the rush over, the drinkers' evening)
  openNight: [
    { zh: '晚上就是要配一杯啊。', ja: '夜はやっぱり一杯だよな。', en: 'Night calls for a drink.' },
    { zh: '清酒還夠嗎？', ja: '酒はまだあるか？', en: 'Enough sake left?' },
    { zh: '門口的魚燈亮著，客人就會來。', ja: '表の魚の提灯が灯れば、客が来る。', en: 'Light the fish lantern and they come.', when: ['lanterns'] },
    { zh: '喝第二攤的客人來了。', ja: '二軒目のお客さんが来る頃だ。', en: 'Here come the second-round drinkers.', when: ['guests'] },
    { zh: '這個時間，烤飯糰最受歡迎。', ja: 'この時間は焼きおにぎりが出るんだよな。', en: "This time of night, it's the grilled rice balls.", when: ['riceBalls'] },
    { zh: '尖峰過了，喘口氣。', ja: 'ピークは過ぎた、ひと息だ。', en: 'Rush is over; breathe.' },
    { zh: '吧台的客人聊得真開心。', ja: 'カウンターの客、楽しそうだな。', en: "The counter's having a good time.", when: ['company'] },
    { zh: '魚還剩幾條……', ja: '魚、あと何尾だ……', en: 'How many fish left…' },
    { zh: '今晚有點冷清啊。', ja: '今夜はちょっと静かだな。', en: 'Quiet night tonight.', when: ['empty'] },
  ],
  // (00:00-01:30: the deep night)
  openLate: [
    { zh: '夜深了，火別太大。', ja: '夜も更けた、火は控えめに。', en: 'Late now, easy on the fire.', when: ['lit'] },
    { zh: '末班車都走了，還有客人呢。', ja: '終電も行ったのに、まだ客がいる。', en: "The last train's gone and they're still here.", when: ['guests'] },
    { zh: '深夜的客人都很安靜。', ja: '深夜の客は静かだな。', en: "The late crowd's a quiet one.", when: ['guests'] },
    { zh: '這個時間，肚子都餓了……', ja: 'この時間になると、腹が減るなあ……', en: 'Gets me hungry, this hour…' },
    { zh: '呵……不能睏。', ja: 'ふぁ……寝ちゃいかん。', en: "Mm… mustn't nod off." },
    { zh: '這個時間還有人點魚，真好。', ja: 'この時間に魚が出るのはありがたい。', en: 'Fish orders at this hour, lovely.', when: ['food'] },
    { zh: '這麼晚了，客人等一下要叫計程車吧。', ja: 'この時間だ、お客さんはタクシーで帰るんだろうな。', en: "This late, they'll be taking taxis home.", when: ['guests'] },
    { zh: '再撐幾個小時。', ja: 'あと何時間か、踏ん張ろう。', en: 'A few more hours.' },
    { zh: '沒客人了，等下一位吧。', ja: '客が引けたな、次を待とう。', en: 'No one in. Wait for the next.', when: ['empty'] },
  ],
  // (01:30 on: the last orders, the shop shutting)
  openLast: [
    { zh: '最後點餐囉。', ja: 'ラストオーダーだ。', en: 'Last orders now.' },
    { zh: '今天的最後一條魚！', ja: '今日最後の一尾だ！', en: 'Last fish of the day!', when: ['food'] },
    { zh: '再撐一下就打烊了。', ja: 'もうひと踏ん張りで店じまいだ。', en: 'Nearly closing time.' },
    { zh: '爐子可以慢慢收了。', ja: '炉はそろそろ落としていい。', en: 'We can let the fire down now.', when: ['lit'] },
    { zh: '客人回去的路上要小心啊。', ja: 'お客さん、帰り道気をつけてな。', en: 'Hope they all get home safe.', when: ['guests'] },
    { zh: '收拾一下，準備打烊。', ja: '片付けて、店じまいの支度だ。', en: 'Tidy up; time to shut.', when: ['crew'] },
    { zh: '今天辛苦大家了。', ja: '今日もみんなご苦労さん。', en: 'Good work today, everyone.', when: ['crews'] },
    { zh: '剩下的炭留到明天。', ja: '残りの炭は明日に回そう。', en: 'Save the rest of the coal for tomorrow.' },
  ],
}

/** (item 1234) whether a line can be said with things as they are (`now`; not given, any line can) */
export const bossLineFits = (l: BossLine, now?: BossNow) => !l.when || !now || l.when.every((c) => !!now[c])

/** the next thing he says (an index into the situation's lines), `r` in 0..1: any that fits things as they are (`now`, item 1234) but the
 * one he's just said; -1 when none does (he says nothing just then) */
export function nextBossLine(s: BossSituation, last: number | null, r: number, now?: BossNow): number {
  const ls = BOSS_LINES[s]
  // (item 1580: one that has him go and do something, its time come (all its `when` so), said first: the rice is a cook's first job of an
  // afternoon's getting ready; once said, it's no longer so (it's under way))
  if (now) for (let i = 0; i < ls.length; i++) if (ls[i].does && i !== last && bossLineFits(ls[i], now)) return i
  let n = 0
  for (let i = 0; i < ls.length; i++) if (i !== last && bossLineFits(ls[i], now)) n++
  if (!n) return -1
  let k = Math.min(n - 1, Math.floor(r * n))
  for (let i = 0; i < ls.length; i++) if (i !== last && bossLineFits(ls[i], now) && k-- === 0) return i
  return -1
}

/** (item 1580) whether one of this time's lines that has him go and do something is due just now (all its `when` so): said even from over
 * his order book or his phone (Boss's muttering otherwise waits for them, what he reads off them being what he says then), him looking up
 * from it. Of an afternoon with his crew in he's at his book some 24 seconds of every 29 (bossChores' shutAct), and 「等一下來洗米。」 waited
 * the hour and a half out behind it, never said (tests/e2e/_rice1580.mjs) */
export const doesLineDue = (s: BossSituation, now: BossNow) => BOSS_LINES[s].some((l) => !!l.does && bossLineFits(l, now))

export const bossLineText = (s: BossSituation, i: number, lang: Lang) => {
  const l = BOSS_LINES[s][i]
  return lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh
}

/** (item 1243, the owner's 「他說這句時，可以安排在早上拜拜時後」) what he says before the shrine after his two claps (Boss's prayer): it was
 * among his morning's muttering, said whatever he was doing. (Item 1359, the owner's 「老闆會說神明保佑之類的話語，看能不能讓文字內涵再豐富點，
 * 神明是帶來豐收的惠比壽七福神。」) said to the shrine's own god by name, Ebisu (its statue: of the seven lucky gods, the fishermen's and the
 * merchants', his great sea bream under his arm; good catches, a good trade, the harvest, luck to a smiling door), one of several and not
 * the one he said last time (game/staff/bossPrayer's prayerPick): of a morning, the shop still shut, the day asked for (the trade, the
 * catch, the guests, the fishermen at sea, his fire, his crew, the year's harvest; the first, the line the owner put there, named); of a
 * night on his way to his futon, thanks for the day; a night after a day with no one in, or no shop open (prayerKind), the next one asked
 * for. Said with his palms together, all of it (prayHoldFor). (Item 1614: a night with customers in that came out at a loss, its closing
 * sheet under nought (game/money/moneyWord's nightLost), not 「今天生意託您的福」 for a good day's trade: the day got through given thanks
 * for, the next one's trade asked for (`lean`)) */
export const PRAYERS: Record<'morning' | 'night' | 'quiet' | 'lean', Line[]> = {
  morning: [
    { zh: '惠比壽大神保佑，今天也生意興隆。', ja: '恵比寿様、今日も商売繁盛でお願いします。', en: "Ebisu, a good day's trade again today, please." },
    { zh: '惠比壽大神，保佑今天漁獲豐收、魚貨新鮮。', ja: '恵比寿様、今日も大漁で、いい魚が入りますように。', en: 'Ebisu, a big catch today, and good fish to our door.' },
    { zh: '惠比壽大神，請讓今天千客萬來、座無虛席。', ja: '恵比寿様、今日も千客万来、満席になりますように。', en: 'Ebisu, guests by the thousand, and not a seat to spare.' },
    { zh: '惠比壽大神，保佑出海的漁夫們平安回港。', ja: '恵比寿様、海に出る漁師さんたちをお守りください。', en: 'Ebisu, bring the fishermen safe home from the sea.' },
    { zh: '惠比壽大神，今天的炭火也請您照看著。', ja: '恵比寿様、今日も炭火を見守っていてください。', en: 'Ebisu, keep an eye on my coals today.' },
    { zh: '笑門來福。惠比壽大神，讓客人都笑著回家。', ja: '笑う門には福来る。お客さんみんなに笑顔を、恵比寿様。', en: 'Luck comes to a smiling door. Smiles all round today, Ebisu.' },
    { zh: '抱著大鯛魚的惠比壽大神，分我們一點福氣吧。', ja: '鯛を抱えた恵比寿様、うちにも福を分けてください。', en: 'Ebisu of the sea bream, a little of your luck, please.' },
    { zh: '七福神的惠比壽大神，保佑大家今天平安不受傷。', ja: '七福神の恵比寿様、今日もみんな怪我なく働けますように。', en: 'Ebisu of the seven lucky gods, keep us all from harm today.' },
    { zh: '惠比壽大神，願五穀豐收、漁船滿載而歸。', ja: '恵比寿様、五穀豊穣、大漁満船をお願いします。', en: 'Ebisu, full fields and full boats this year, please.' },
  ],
  night: [
    { zh: '惠比壽大神，今天也平安收工了，謝謝您。', ja: '恵比寿様、今日も無事に店を閉められました。', en: 'Ebisu, another day closed safe and sound. Thank you.' },
    { zh: '託惠比壽大神的福，今天的魚都烤得恰到好處。', ja: '恵比寿様のおかげで、今日も魚がうまく焼けました。', en: 'Thanks to you, Ebisu, the fish grilled just right today.' },
    { zh: '客人們吃得開開心心，謝謝惠比壽大神的福氣。', ja: '恵比寿様、今日もお客さんが笑顔で帰りました。', en: 'Ebisu, every guest went home happy. Thank you for the luck.' },
    { zh: '大家今天都辛苦了。惠比壽大神，明天也拜託您。', ja: 'みんなよく働いてくれました。恵比寿様、明日もどうか。', en: 'Everyone worked hard. Ebisu, tomorrow too, please.' },
    { zh: '謝謝惠比壽大神保佑漁夫平安，送來這麼好的魚。', ja: '恵比寿様、いい魚と漁師さんの無事を、ありがとうございます。', en: 'Thank you, Ebisu: good fish, and the fishermen home safe.' },
    { zh: '炭火熄了，碗盤也洗好了。惠比壽大神，晚安。', ja: '炭も落とした、器も洗った。恵比寿様、おやすみなさい。', en: 'Coals out, dishes washed. Goodnight, Ebisu.' },
    { zh: '託七福神的福，今天沒人受傷，平平安安。', ja: '七福神のご加護で、今日も誰も怪我なく終われました。', en: "By the lucky gods' grace, nobody hurt today. All's well." },
    { zh: '今天生意託您的福。惠比壽大神，明天也一樣興隆。', ja: '恵比寿様、今日もおかげさまで繁盛しました。明日もどうか。', en: "A good day's trade, Ebisu, thanks to you. The same tomorrow!" },
  ],
  quiet: [
    { zh: '今天店裡冷清了點……惠比壽大神，明天請帶客人上門。', ja: '今日は静かでした……恵比寿様、明日はお客さんをお願いします。', en: 'A quiet day... Ebisu, send us some guests tomorrow.' },
    { zh: '生意有起有落，明天再努力。惠比壽大神，請看著吧。', ja: '商売は浮き沈み。恵比寿様、明日また頑張ります。', en: 'Trade comes and goes. Tomorrow I try again, Ebisu.' },
    { zh: '客人不多，也平安過了一天，謝謝惠比壽大神。', ja: 'お客さんは少なくても、無事な一日でした。恵比寿様に感謝。', en: 'Few guests, but a safe day all the same. Thank you, Ebisu.' },
  ],
  lean: [
    { zh: '今天的帳不太好看……惠比壽大神，明天請保佑生意好轉。', ja: '恵比寿様、今日は赤字でした……明日は商売が上向きますように。', en: 'Ebisu, the books came out red today... let trade pick up tomorrow.' },
    { zh: '雖然虧了錢，大家都平安收工了。謝謝惠比壽大神，明天再拚。', ja: '赤字でも、みんな無事に店を閉められました。恵比寿様、明日また頑張ります。', en: 'We lost money, but everyone got through safe. Thank you, Ebisu. Tomorrow we try again.' },
    { zh: '惠比壽大神，客人有來，錢卻沒賺到……請保佑明天做得更好。', ja: '恵比寿様、お客さんは来てくれたのに儲かりませんでした……明日はもっとうまくやれますように。', en: "Ebisu, the guests came but the money didn't... help me do better tomorrow." },
  ],
}

/** what he says as he comes over to taste something from the tasting bowl */
export const TASTE_LINES: Line[] = [
  { zh: '我嚐嚐看～', ja: 'どれどれ、味見～', en: 'Let me taste…' },
  { zh: '來，試吃一口！', ja: '一口いただき！', en: 'One bite to try!' },
  { zh: '嗯……這火候如何呢？', ja: 'うむ……焼き加減はどうかな？', en: "Hm… how's it done?" },
]
export const tasteLineText = (r: number, lang: Lang) => {
  const l = TASTE_LINES[Math.floor(r * TASTE_LINES.length) % TASTE_LINES.length]
  return lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh
}

/** what he says while he chews it (the bites crunching, his cheeks going) */
export const MUNCH_LINES: Line[] = [
  { zh: '（嚼嚼）嗯……', ja: '（もぐもぐ）うむ……', en: '*munch munch* hm…' },
  { zh: '咔滋……唔……', ja: 'カリッ……んー……', en: '*crunch*… mm…' },
  { zh: '（嚼）……嗯嗯。', ja: '（もぐ）……ふむふむ。', en: '*chew*… mm-hm.' },
]
export const munchLineText = (r: number, lang: Lang) => {
  const l = MUNCH_LINES[Math.floor(r * MUNCH_LINES.length) % MUNCH_LINES.length]
  return lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh
}

/** how he finds what he's tasted, by its 美味 (0..100): very good from 80, good from 60, so-so from 35, else bad */
export type TasteVerdict = 'great' | 'good' | 'meh' | 'bad'
export const tasteVerdict = (taste: number): TasteVerdict => (taste >= 80 ? 'great' : taste >= 60 ? 'good' : taste >= 35 ? 'meh' : 'bad')
/** what he says once he's swallowed it */
export const VERDICT_LINES: Record<TasteVerdict, Line[]> = {
  great: [
    { zh: '好吃！就是這個味道！', ja: 'うまい！これだよ、これ！', en: "Delicious! That's the one!" },
    { zh: '完美，可以上菜單了！', ja: '完璧だ、品書きに載せられる！', en: 'Perfect. Menu-worthy!' },
  ],
  good: [
    { zh: '嗯，不錯吃。', ja: 'うん、悪くない。', en: 'Mm, not bad at all.' },
    { zh: '好吃，再調一下會更好。', ja: 'うまい、もう一工夫でもっと良くなる。', en: 'Good. A tweak and it’s great.' },
  ],
  meh: [
    { zh: '普通……還差一點。', ja: 'まあまあ……もう一歩だな。', en: 'So-so… not quite there.' },
    { zh: '嗯……味道有點淡。', ja: 'うーん……ちょっと物足りない。', en: 'Hm… a bit flat.' },
  ],
  bad: [
    { zh: '不行，這個不能端給客人。', ja: 'だめだ、これは客に出せん。', en: "No. Can't serve this." },
    { zh: '唔……烤壞了吧。', ja: 'うっ……焼き損じたな。', en: 'Ugh… that one went wrong.' },
  ],
}
export const verdictLineText = (v: TasteVerdict, r: number, lang: Lang) => {
  const ls = VERDICT_LINES[v]
  const l = ls[Math.floor(r * ls.length) % ls.length]
  return lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh
}

/** (item 1360, the owner's 「老闆偶爾也會自己烤魚試吃」) what he says grilling himself a fish to try, the shop shut (shops/grill's Roasting,
 * `{f}` the fish's name): taking it out of the stock (`go`; `again`, a second after one that came out badly), finding his phone's had him and
 * it's been left on (`slip`), binning it burnt (`burnt`) */
export const GRILL_LINES: Record<'go' | 'again' | 'slip' | 'burnt', Line[]> = {
  go: [
    { zh: '今天的{f}，先烤一條試試。', ja: '今日の{f}、まず一尾焼いてみるか。', en: "Today's {f}. Let me grill one to try." },
    { zh: '開店前，自己先嚐一條{f}。', ja: '開店前に、{f}を一尾味見しとこう。', en: 'One {f} for me before we open.' },
    { zh: '火候怎麼樣？烤條{f}就知道。', ja: '火の具合は？{f}を焼けばわかる。', en: "How's the fire? A {f} will tell me." },
  ],
  again: [
    { zh: '剛才那條不行，再烤一條{f}。', ja: 'さっきのはだめだ、もう一尾{f}を焼こう。', en: 'That last one was off. Another {f}.' },
    { zh: '不甘心，再來一條{f}。', ja: '悔しいな、もう一尾{f}だ。', en: "Not having that. One more {f}." },
  ],
  slip: [
    { zh: '啊，顧著看手機……烤過頭了。', ja: 'あっ、スマホ見てたら……焼きすぎた。', en: 'Ah, my phone… left it on too long.' },
    { zh: '糟了，忘了還在火上。', ja: 'しまった、火にかけたままだった。', en: 'Oops, forgot it was still on.' },
  ],
  burnt: [
    { zh: '燒焦了……這條只能丟了。', ja: '焦げた……これは捨てるしかないな。', en: "Burnt… that one's for the bin." },
  ],
}
export const grillLineText = (kind: keyof typeof GRILL_LINES, fish: Line, r: number, lang: Lang) => {
  const ls = GRILL_LINES[kind]
  return lineIn(ls[Math.floor(r * ls.length) % ls.length], lang).replace('{f}', lineIn(fish, lang))
}

/** what he says as he drinks what he's been handed */
export const DRINK_LINES: Line[] = [
  { zh: '噗哈～冰得剛好！', ja: 'ぷはーっ、よく冷えてる！', en: 'Ahh, nice and cold!' },
  { zh: '謝啦，正渴呢！', ja: 'ありがとよ、ちょうど喉が渇いてた！', en: 'Thanks, I was parched!' },
  { zh: '工作中來一口，最棒了。', ja: '仕事中の一杯、最高だね。', en: 'A sip on the job — the best.' },
]
export const drinkLineText = (r: number, lang: Lang) => {
  const l = DRINK_LINES[Math.floor(r * DRINK_LINES.length) % DRINK_LINES.length]
  return lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh
}
/** (item 1541) the app on his phone as he reads it: the port's prices, a video, the shop's own page on the map app with its reviews, the weather,
 * the news (shops/grill/staff/bossPhone paints it) */
export type BossPhoneApp = 'market' | 'video' | 'reviews' | 'weather' | 'news'
/** what he reads off his phone, the shop shut, a moment into it (item 475, the owner's 「老闆也會滑手機，有生活感」), and the face he makes at it.
 * (Item 1516: what it tells of the shop or of tomorrow only while it's so: a guest's word on the fish once there've been guests; tomorrow's
 * rain when tomorrow's a rain day, its fine weather when it's fine (`when`, Boss's bossNow); the port's prices and the charcoal's, news.)
 * (Item 1541, the owner's 「老闆及客人的手機也應該跟著優化」: and the app it's read off, on his phone's screen as he reads it (`app`)) */
export const PHONE_LINES: (BossLine & { face: 'surprised' | 'happy' | 'proud' | 'half' | 'mad'; app: BossPhoneApp })[] = [
  { zh: '哦，今天漁港的香魚很便宜。', ja: 'お、今日は港の鮎が安いな。', en: 'Oh, sweetfish is cheap at the port today.', face: 'surprised', app: 'market' },
  // (item 1354, the owner's 「這句話要等老闆有外出餵食或看到貓咪時才說。」: the cat's line only with a cat there (CAT_FEED_LINES, CAT_SEEN_LINES))
  { zh: '哈哈，這部影片也太好笑了。', ja: 'はは、この動画おもしろすぎる。', en: 'Ha, this video is too funny.', face: 'happy', app: 'video' },
  { zh: '有客人說我們的烤魚好吃耶！', ja: 'うちの焼き魚がうまいってさ！', en: 'Someone says our grilled fish is great!', face: 'proud', when: ['soldLast'], app: 'reviews' },
  { zh: '明天會下雨啊……', ja: '明日は雨か……', en: 'Rain tomorrow, huh...', face: 'half', when: ['rainTomorrow'], app: 'weather' },
  { zh: '颱風明天要來了啊……風雨會很大吧。', ja: '明日は台風か……荒れそうだな。', en: "A typhoon tomorrow... it'll be wild out.", face: 'surprised', when: ['typhoonTomorrow'], app: 'weather' },
  { zh: '明天是好天氣呢。', ja: '明日は晴れか、いいね。', en: 'Fine weather tomorrow. Nice.', face: 'happy', when: ['fineTomorrow'], app: 'weather' },
  { zh: '什麼？炭又要漲價了？', ja: 'なに、炭がまた値上がり？', en: "What? Charcoal's going up again?", face: 'mad', app: 'news' },
]
/** (item 1516) one of `ls` that fits things as they are (`now`; any with none), `r` in 0..1: failing that, one that's said whatever's so */
export function pickFit<T extends BossLine>(ls: readonly T[], r: number, now?: BossNow, not?: string): T {
  const fit = ls.filter((l) => bossLineFits(l, now))
  const all = fit.length ? fit : ls.filter((l) => !l.when)
  // (not the one he said last (`not`, its Chinese), if there's another: the same news off his phone twice running, four minutes apart, read
  // as a loop (item 1516's check))
  const from = not && all.length > 1 ? all.filter((l) => l.zh !== not) : all
  return from[Math.floor(r * from.length) % from.length]
}
export const phoneLine = (r: number, now?: BossNow, not?: string) => pickFit(PHONE_LINES, r, now, not)
/** (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」) what he says over his order book, the shop shut (the day's buying and the
 * night's takings gone over, a pen in his hand), a moment into it, and the face he makes at it.
 * (Item 1516, the owner's 「老闆說的話要能對的上」: it had 「竹莢魚還有三尾」「備長炭還剩兩箱」「米快沒了」 whatever there was. What he tells of
 * the stock is the stock as it is: the fish and the charcoal counted (fishCountLine, charcoalLine: game/staff/bossBook's bookSay has them
 * said with these; item 1656: the rice too, riceLine, by the sacks in the store room: 「米還有好幾袋，這個月夠了。」 was said whatever
 * there was, the cooker saying the sack was empty); the sauce, not stocked, what he means to do; the night
 * before's takings only after a night with guests in, the saury's season only in its months, the mackerel the special only with it on
 * the menu (`when`)). (Item 1614: the night before's takings by what its closing sheet came to and the cash as it stands (game/money/
 * moneyWord): 「還不錯」 only with the night over nought and the cash in hand out of the red; over nought with the cash still in the red,
 * the till's takings to be taken up first or more work to be done; under it, worried, and the more so a second night running) */
export const BOOK_LINES: (BossLine & { face: BookFace })[] = [
  { zh: '醬汁明天再熬一鍋吧。', ja: 'タレは明日また仕込もう。', en: 'Another pot of sauce tomorrow, I think.', face: 'focused' },
  { zh: '昨天的營業額……嗯，還不錯。', ja: '昨日の売上は……うん、悪くない。', en: "Yesterday's takings... not bad at all.", face: 'happy', when: ['madeLast', 'black'] },
  { zh: '昨天有賺，收銀機的錢收起來就不是赤字了。', ja: '昨日は黒字。レジの売上を回収すれば赤字じゃなくなるな。', en: "Made money yesterday. Take up what's in the till and we're out of the red.", face: 'focused', when: ['madeLast', 'tillBlack'] },
  { zh: '昨天有賺，不過帳上還是赤字，得再加把勁。', ja: '昨日は黒字だったが、帳簿はまだ赤字だ。もうひと踏ん張りだな。', en: 'Made money yesterday, but the books are still in the red. Got to push on.', face: 'focused', when: ['madeLast', 'red'] },
  { zh: '昨天虧錢了……得想想辦法。', ja: '昨日は赤字か……何か手を考えないと。', en: 'Lost money yesterday... I need to think of something.', face: 'tired', when: ['lostLast'] },
  { zh: '昨天又虧了……這樣下去不行。', ja: '昨日もまた赤字か……このままじゃまずい。', en: "Another loss yesterday... can't go on like this.", face: 'tired', when: ['lostRun'] },
  { zh: '秋刀魚的季節到了，進一些吧。', ja: '秋刀魚の季節だ、仕入れるか。', en: "Saury season's here. Let's get some in.", face: 'happy', when: ['sauryTime'] },
  { zh: '今天的推薦，就寫鹽烤鯖魚吧。', ja: '今日のおすすめは鯖の塩焼きにしよう。', en: "Today's special: salt-grilled mackerel.", face: 'happy', when: ['mackerelOn'] },
]
// (item 1614: 'tired', its brows drooped, worried over a night at a loss)
type BookFace = 'focused' | 'happy' | 'half' | 'tired'
const ZH_NUM = '零一二三四五六七八九'
/** (item 1516) a count as it's said in Chinese before a measure word: 兩 for two, 十二, 二十; past 99 in figures */
export const zhCount = (n: number) => n === 2 ? '兩' : n < 10 ? ZH_NUM[n] : n < 20 ? `十${n % 10 ? ZH_NUM[n % 10] : ''}`
  : n < 100 ? `${ZH_NUM[Math.floor(n / 10)]}十${n % 10 ? ZH_NUM[n % 10] : ''}` : String(n)
/** (item 1516) as many of a fish as he'd call enough for a night */
export const FISH_PLENTY = 10
/** (item 1516) a fish counted in his book (its names), `n` of it in stock: whole fish, one a portion */
export const fishCountLine = (f: Line, n: number): BossLine & { face: BookFace } => n <= 0
  ? { zh: `${f.zh}一尾都不剩了，得叫貨了。`, ja: `${f.ja}が切れてる、仕入れないと。`, en: `${f.en}: none left. Must order some in.`, face: 'half' }
  : n < FISH_PLENTY
    ? { zh: `${f.zh}只剩${zhCount(n)}尾了，明天多叫一些。`, ja: `${f.ja}はあと${n}尾か、明日は多めに頼もう。`, en: `${f.en}: only ${n} left. More tomorrow.`, face: 'focused' }
    : { zh: `${f.zh}還有${zhCount(n)}尾……今天應該夠。`, ja: `${f.ja}はあと${n}尾……今日は足りるな。`, en: `${f.en}: ${n} left... enough for today.`, face: 'focused' }
/** (item 1516) the charcoal counted in his book: `sticks` of it, `perSack` to a sack */
export function charcoalLine(sticks: number, perSack: number): BossLine & { face: BookFace } {
  if (sticks <= 0) return { zh: '備長炭用完了，今天一定要叫。', ja: '備長炭が切れた、今日こそ頼まないと。', en: "Binchotan's all gone. Must order today.", face: 'half' }
  if (sticks < perSack) return { zh: '備長炭剩不到一袋了，記一下。', ja: '備長炭はもう一袋もないな、メモしとこう。', en: 'Less than a sack of binchotan left. Noting that.', face: 'focused' }
  const k = Math.floor(sticks / perSack), more = sticks % perSack > 0
  return { zh: `備長炭還剩${zhCount(k)}袋${more ? '多' : ''}，記一下。`, ja: `備長炭はあと${k}袋${more ? 'ちょっと' : ''}、メモしとこう。`,
    en: `${more ? 'Just over ' : ''}${k} sack${k === 1 ? '' : 's'} of binchotan left. Noting that.`, face: 'focused' }
}
/** (item 1656) this much rice in the store room or more (kg), and it's enough for days; less than this, more's to be ordered */
export const RICE_PLENTY = 15, RICE_SHORT = 5
/** (item 1656) the rice counted in his book, as the charcoal is. Item 1516 had kept 「米還有好幾袋，這個月夠了。」 as one of his book's lines whatever there was: the owner's shot (item 1655) had the
 * rice cooker saying the sack was empty, and him saying that over it. (Item 2021: by the kilo, `kg` of it: it was by the sack, and a sack's 2 kg, 5 or 10 now) */
export function riceLine(kg: number): BossLine & { face: BookFace } {
  if (kg <= 0) return { zh: '米桶空了，今天得先叫米。', ja: '米びつが空だ、今日はまず米を頼まないと。', en: "The rice bin's empty. Rice first today.", face: 'half' }
  const k = Math.floor(kg + 1e-6), more = kg - k > 0.05
  if (k < 1) return { zh: '米剩不到一公斤了，記得叫。', ja: '米はもう1キロもないな、頼んでおこう。', en: 'Less than a kilo of rice left. Must order.', face: 'focused' }
  if (k < RICE_SHORT) return { zh: `米只剩${zhCount(k)}公斤${more ? '多' : ''}，記得叫。`, ja: `米はあと${k}キロ${more ? 'ちょっと' : ''}か、頼んでおこう。`, en: `Only ${more ? 'just over ' : ''}${k} kg of rice left. Must order.`, face: 'focused' }
  if (k >= RICE_PLENTY) return { zh: `米還有${zhCount(k)}公斤，這幾天夠了。`, ja: `米はまだ${k}キロある、しばらくは足りるな。`, en: `${k} kg of rice. Enough for a while.`, face: 'happy' }
  return { zh: `米還剩${zhCount(k)}公斤${more ? '多' : ''}，記一下。`, ja: `米はあと${k}キロ${more ? 'ちょっと' : ''}、メモしとこう。`,
    en: `${more ? 'Just over ' : ''}${k} kg of rice left. Noting that.`, face: 'focused' }
}
export const lineIn = (l: Line, lang: Lang) => (lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh)
/** what the owner says, worn out, as he sets off to lay his futon down by the stair instead of going up it (item 444) */
export const BED_LINES: Line[] = [
  { zh: '累壞了……今晚就睡這裡吧', ja: 'くたくただ……今夜はここで寝よう', en: "Worn out... I'll sleep down here tonight" },
  { zh: '樓梯今天爬不上去了……', ja: '今日はもう階段を上がれん……', en: "Can't face the stairs tonight..." },
  { zh: '鋪個被子，躺一下就好……', ja: '布団を敷いて、ちょっと横になろう……', en: 'Just a futon, a little lie-down...' },
]
export const bedLineText = (r: number, lang: Lang) => {
  const l = BED_LINES[Math.floor(r * BED_LINES.length) % BED_LINES.length]
  return lang === 'ja' ? l.ja : lang === 'en' ? l.en : l.zh
}
/** what the owner says, delighted, as the money's taken out of the till's drawer (the owner's), or as the day's target for its takings is
 * passed (app/domains/chatLog's onGoal) */
export const CASH_LINES: Line[] = [
  { zh: '喔喔！今天收成真好！', ja: 'おおっ！今日は大漁だ！', en: 'Ooh! A good haul today!' },
  { zh: '太棒了！有錢賺囉！', ja: 'やった！儲かったぞ！', en: "Brilliant! We're making money!" },
  { zh: '嘿嘿，今天也是大豐收～', ja: 'へへっ、今日も大漁だね〜', en: 'Heh heh, another bumper day~' },
]
/** (item 1614) the same with the cash in hand still in the red after it (game/money/moneyWord's inRed): no 「有錢賺囉」 with the books in
 * the red; the money in all the same, a step out of it */
export const CASH_RED_LINES: Line[] = [
  { zh: '好！有進帳，離擺脫赤字又近一步。', ja: 'よし、入ったぞ！赤字脱出にまた一歩だ。', en: 'Money in! One step nearer out of the red.' },
  { zh: '有進帳就好……帳上還是赤字，繼續拚。', ja: '入ってくるだけありがたい……まだ赤字だ、踏ん張ろう。', en: 'Money coming in, at least... still in the red. Keep at it.' },
  { zh: '一點一點來，赤字總會補回來的。', ja: '少しずつだ、赤字はきっと取り戻せる。', en: "Bit by bit. We'll climb out of the red." },
]
export const cashLineText = (r: number, lang: Lang, red = false) => {
  const ls = red ? CASH_RED_LINES : CASH_LINES
  return lineIn(ls[Math.floor(r * ls.length) % ls.length], lang)
}
/** (item 1204) what the owner says as he hears the cat calling at the door and sets off to it with a sardine, and as he crouches by it while
 * it eats (the owner's 「會有貓咪在門口喵喵叫，老闆都會拿魚去餵食」) */
export const CAT_GO_LINES: Line[] = [
  { zh: '來了來了，別叫了。', ja: 'はいはい、今行くよ。', en: 'Coming, coming. Hush now.' },
  { zh: '又是你啊？等一下喔。', ja: 'またお前か？ちょっと待ってな。', en: 'You again? Hang on a moment.' },
  { zh: '肚子餓啦？等等，烤一條給你。', ja: '腹減ったか？待ってな、一匹焼いてやる。', en: "Hungry? Hold on, I'll grill you one." },
]
/** (item 1995) no fish left in the freezer for it (staff/Boss, once a visit) */
export const CAT_NONE_LINES: Line[] = [
  { zh: '今天沒有魚了，明天再來啊。', ja: '今日は魚がないんだ、また明日おいで。', en: 'No fish left today. Come back tomorrow.' },
  { zh: '抱歉啊，冷凍庫空了。', ja: 'ごめんな、冷凍庫が空っぽなんだ。', en: "Sorry, the freezer's empty." },
]
/** (item 1995) its fish done and on its plate, on his way out with it: hot off the fire, for a cat */
export const CAT_DONE_LINES: Line[] = [
  { zh: '烤好了。貓舌頭怕燙，吹涼一點。', ja: '焼けたぞ。猫舌だからな、少し冷ましてやろう。', en: "It's done. Cats can't take it hot, so I'll let it cool a bit." },
  { zh: '沒加鹽的，專門烤給你。', ja: '塩なしだ、お前用だぞ。', en: 'No salt on this one. Made just for you.' },
  { zh: '剛烤好的，小心燙喔。', ja: '焼きたてだ、熱いから気をつけな。', en: 'Straight off the grill. Mind, it is hot.' },
]
/** (item 1995) it's gone off before its fish was done: his own now */
export const CAT_LEFT_LINES: Line[] = [
  { zh: '走掉啦？那這條我吃了。', ja: '行っちゃったか。じゃあ俺が食うか。', en: "Gone already? I'll have this one myself, then." },
]
export const CAT_FEED_LINES: Line[] = [
  { zh: '慢慢吃，沒人跟你搶。', ja: 'ゆっくり食え、誰も取らんよ。', en: "Take your time. No one's taking it." },
  { zh: '現烤的比較香吧。', ja: '焼きたてはうまいだろ。', en: 'Better fresh off the grill, eh?' },
  { zh: '乖，吃飽了就回家吧。', ja: 'よしよし、食ったら帰りな。', en: "Good cat. Off home once you're full." },
  { zh: '吃得真香，好可愛。', ja: 'うまそうに食うなあ、かわいい。', en: 'Look at you tuck in. So cute.' },
]
/** (items 1226, 1306, the owner's 「老闆也沒講甚麼話，不夠生動」「老闆會說貓咪好可愛之類的話，然後冒愛心」) what he says to it out there at
 * each of his beats (game/world/catFeed's feedTalkDue): putting the plate down; stroking it (a fond word: his hearts up, and the cat's); watching
 * it eat (CAT_FEED_LINES); getting up to go */
export const CAT_PUT_LINES: Line[] = [
  { zh: '來，今天的份。', ja: 'ほら、今日の分だ。', en: "Here. Today's share." },
  { zh: '給你，吃吧。', ja: 'ほれ、食いな。', en: 'There you go. Eat up.' },
  { zh: '新鮮的沙丁魚，特地留給你的。', ja: '新鮮なイワシだ、取っといたぞ。', en: 'A fresh sardine. Kept it just for you.' },
]
export const CAT_PET_LINES: Line[] = [
  { zh: '好可愛喔～', ja: 'かわいいなあ〜', en: "Aren't you cute~" },
  { zh: '乖孩子，毛好軟。', ja: 'いい子だ、ふわふわだな。', en: 'Good kitty. So soft.' },
  { zh: '你怎麼這麼可愛啊。', ja: 'お前はなんでこんなにかわいいんだ。', en: 'How are you this cute?' },
  { zh: '小可愛，好乖喔。', ja: 'かわいいやつめ、おりこうだな。', en: 'Little cutie. Such a good one.' },
]
/** (item 1367, the owner's 「玩耍或是在地上打滾給老闆摸」) rolled over on its back for him once it's eaten, its belly rubbed (his hearts up,
 * and its): the owner's own word for it first (item 1354's: it was said watching it eat) */
export const CAT_RUB_LINES: Line[] = [
  { zh: '哈哈，這隻貓也太可愛了。', ja: 'はは、この猫かわいすぎる。', en: 'Ha, this cat is too cute.' },
  { zh: '肚子給我摸喔？好啦好啦。', ja: 'お腹見せてくれるのか？よしよし。', en: 'Showing me your tummy? There, there.' },
  { zh: '翻肚撒嬌啊，真拿你沒辦法。', ja: '腹出して甘えてるのか、しょうがないなあ。', en: "Belly up for a fuss? What am I going to do with you." },
  { zh: '毛軟軟的，很舒服吧？', ja: 'ふわふわだな、気持ちいいか？', en: 'So fluffy. Feels nice, huh?' },
]
export const CAT_BYE_LINES: Line[] = [
  { zh: '好啦，我回去了，下次再來喔。', ja: 'じゃあ戻るよ、また来いよ。', en: 'Right, back in I go. Come again.' },
  { zh: '要乖乖的喔，明天見。', ja: 'いい子にしてろよ、また明日な。', en: 'Be good. See you tomorrow.' },
  { zh: '吃飽了吧？路上小心。', ja: '腹いっぱいか？気をつけて帰れよ。', en: 'Full now? Mind how you go.' },
]
const CAT_TALK = { put: CAT_PUT_LINES, pet: CAT_PET_LINES, watch: CAT_FEED_LINES, rub: CAT_RUB_LINES, bye: CAT_BYE_LINES }
/** (items 1226, 1306) one of his words to it for that beat */
export const catTalkText = (kind: keyof typeof CAT_TALK, r: number, lang: Lang) => {
  const ls = CAT_TALK[kind]
  return lineIn(ls[Math.floor(r * ls.length) % ls.length], lang)
}
export const catGoLineText = (r: number, lang: Lang) => lineIn(CAT_GO_LINES[Math.floor(r * CAT_GO_LINES.length) % CAT_GO_LINES.length], lang)
/** (item 1995) his word on its fish: none left, done, or the cat gone before it was */
const CAT_MEAL_TALK = { none: CAT_NONE_LINES, done: CAT_DONE_LINES, left: CAT_LEFT_LINES }
export const catMealText = (what: keyof typeof CAT_MEAL_TALK, r: number, lang: Lang) => { const ls = CAT_MEAL_TALK[what]; return lineIn(ls[Math.floor(r * ls.length) % ls.length], lang) }
/** (item 1354, the owner's 「這句話要等老闆有外出餵食或看到貓咪時才說。」) what he says seeing a stray sat by the door looking in, the shop
 * shut and he free at his place (staff/Boss, once a visit: game/world/catFeed's catSeenDue); off his phone it was said with no cat about */
export const CAT_SEEN_LINES: Line[] = [
  { zh: '哈哈，這隻貓也太可愛了。', ja: 'はは、この猫かわいすぎる。', en: 'Ha, this cat is too cute.' },
  { zh: '喔，門口有隻貓在看我們。', ja: 'お、入口で猫がこっち見てるな。', en: "Oh, there's a cat at the door watching us." },
  { zh: '又是那隻貓，聞到烤魚香了吧。', ja: 'またあの猫か、焼き魚の匂いにつられたな。', en: 'That cat again. Smelled the fish, I bet.' },
]
export const catSeenText = (r: number, lang: Lang) => lineIn(CAT_SEEN_LINES[Math.floor(r * CAT_SEEN_LINES.length) % CAT_SEEN_LINES.length], lang)
/** (item 1208, the owner's 「貓咪偶爾會在外面打架」) two cats squaring up on the street outside, yowling: what he says hearing it (the last,
 * of the customers, only while the shop's open) */
export const CAT_FIGHT_LINES: Line[] = [
  { zh: '外面的貓又吵起來了……', ja: '外の猫がまた喧嘩してるな……', en: 'The cats outside are at it again...' },
  { zh: '又是那兩隻在搶地盤。', ja: 'またあの二匹が縄張り争いか。', en: 'Those two fighting over their patch again.' },
  { zh: '哎呀，打起來了。', ja: 'あーあ、始まったな。', en: 'Uh-oh. There they go.' },
  { zh: '喂喂，別吵了，客人會怕。', ja: 'おいおい、静かにしろ。お客さんが驚くだろ。', en: "Hey, hey, pipe down. You'll scare the customers." },
]
export const catFightLineText = (r: number, lang: Lang, open: boolean) => {
  const n = open ? CAT_FIGHT_LINES.length : CAT_FIGHT_LINES.length - 1
  return lineIn(CAT_FIGHT_LINES[Math.floor(r * n) % n], lang)
}
