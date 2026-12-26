// (item 1946, the owner's new customers) What each of them says that nobody else would: ordering, sat at ease, and two of a school in together. As
// data/talkLines' (their times' `when`, the shop in Taiwan, the Japanese page Japanese throughout); `{l}` what's ordered, `{s}` their school (data/schools)
// as they call it. None of a pupil's or a child's has a drink in it. Who's in which kind: data/guests
import type { GuestKind } from './guests'
import type { Lang } from './i18n'
import type { PairMore, Said } from './talkLines'

type Own = { order: readonly Said[]; sat: readonly Said[] }
/** the fire corps' round is walked of an evening: said of it once it's dark (from seven) */
const walked = (t: string): Said => ({ t, when: { early: false } })
/** out of doors all day: said of it on a dry one only; and of a match rained off */
const fine = (t: string): Said => ({ t, when: { wet: false, cleared: false } }), rained = (t: string): Said => ({ t, when: { wet: true } })
// (true whatever the hour they're in at and the day of the week, but for those with a `when`)
export const OWN_TALK: Partial<Record<GuestKind, Record<Lang, Own>>> = {
  schoolgirl: {
    zh: { order: ['零用錢還夠……{l}！', '社團結束好餓，{l}！'], sat: ['我們{s}快校慶了，好期待。', '社團練到現在，餓扁了。', '下禮拜期中考……先吃再說。', '校門口的鯛魚燒收了，好可惜。'] },
    ja: { order: ['お小遣い、まだある……{l}！', '部活帰りでぺこぺこ、{l}！'], sat: ['もうすぐ{s}の文化祭なんだ。', '部活帰り、お腹ぺこぺこ。', '来週中間テスト……まず食べよう。', '校門前のたい焼き屋、閉まっちゃった。'] },
    en: { order: ['Pocket money check… {l}!', 'Starving after club. {l}!'], sat: ['The {s} school fair is coming up!', 'Straight from club. So hungry!', 'Midterms next week… food first.', 'The taiyaki place by school closed.'] },
  },
  schoolboy: {
    zh: { order: ['練完球餓死了，{l}！', '{l}！便當早就吃完了。'], sat: ['練完球直接從{s}過來的。', '我媽說別太晚回家。', '{s}的福利社沒有這麼香的。', '英文單字怎麼都背不完……'] },
    ja: { order: ['部活帰りで腹ペコ、{l}！', '{l}！弁当じゃ足りなくて。'], sat: ['{s}から部活帰りに直行。', '遅くなるなって親に言われてる。', '{s}の購買にこんなうまいのないよ。', '英単語、全然覚えられない……'] },
    en: { order: ['Starving after practice. {l}!', '{l}! Lunch was hours ago.'], sat: ['Straight here from {s} after practice.', 'Mum says not to stay out late.', 'The {s} canteen has nothing like this.', 'So many English words to learn…'] },
  },
  kidGirl: {
    zh: { order: ['我要{l}！', '可以點{l}嗎？'], sat: ['我會吹直笛了喔！', '營養午餐的青椒我有吃完喔。', '老師說我寫字很漂亮。'] },
    ja: { order: ['{l}がいい！', '{l}、頼んでいい？'], sat: ['リコーダー、吹けるようになったよ！', '給食のピーマン、全部食べたよ。', '先生に字がきれいって言われた。'] },
    en: { order: ['I want {l}!', 'Can I have {l}?'], sat: ['I can play the recorder now!', 'I ate all my green peppers at lunch.', 'Teacher says my writing is pretty.'] },
  },
  shrineMaiden: {
    zh: { order: ['今天辛苦自己了，{l}。', '神社的事都忙完了，先來{l}。'], sat: [fine('今天來參拜的人好多，終於下班了。'), '今天包了三百個護身符。', '您這裡的神棚擺得很端正呢。', '站了一整天授與所，腳好痠。'] },
    ja: { order: ['今日のご褒美に、{l}を。', 'お社の片付けも済みました、{l}を。'], sat: [fine('今日は参拝の方が多くて、やっと上がりです。'), '今日はお守りを三百個包みました。', 'こちらの神棚、きちんとしてますね。', '授与所に立ちっぱなしで、足が……。'] },
    en: { order: ['A little reward for today: {l}.', 'All done at the shrine. {l}, please.'], sat: [fine('So many at the shrine today. Off at last.'), 'I wrapped 300 charms today.', 'You keep your little shrine so well.', 'On my feet at the charm counter all day.'] },
  },
  policeOfficer: {
    zh: { order: ['吃完還要巡邏，{l}，麻煩了。', '{l}，簡單吃一下就走。'], sat: ['附近巡過了，都很平靜。', '騎腳踏車回家記得開燈喔。', '無線電很安靜，是好事。'] },
    ja: { order: ['巡回に戻るので、{l}を早めに。', '{l}で。さっと食べて戻ります。'], sat: ['この辺り、異常なしです。', '自転車のライト、忘れずに。', '無線が静かなのは、いいことです。'] },
    en: { order: ['Back on the beat soon. {l}, please.', '{l}. A quick one, then back out.'], sat: ['All quiet on my beat.', 'Mind your bicycle lights, everyone.', 'A quiet radio is a good radio.'] },
  },
  postman: {
    zh: { order: ['信送完了，{l}！', '跑了一整天，{l}，謝謝。'], sat: ['今天的信全送完了。', '這條巷子的狗都認得我了。', '你們的信箱該上點油囉。'] },
    ja: { order: ['配達完了！{l}を。', '一日走り回ったんで、{l}を。'], sat: ['今日の配達、全部終わりました。', 'この路地の犬はみんな顔なじみ。', 'お店のポスト、油を差すといいですよ。'] },
    en: { order: ['All delivered! {l}, please.', 'On the road all day. {l}, thanks.'], sat: ['Every letter delivered.', 'Every dog on this lane knows me.', 'Your letterbox could do with some oil.'] },
  },
  fireCorps: {
    zh: { order: ['{l}！吃飽才有力氣。', walked('夜巡走完了，{l}！')], sat: ['小心火燭！炭火也要顧好喔。', walked('夜巡走完一圈，坐下歇歇腿。'), '滅火器放哪裡，大家記一下喔。'] },
    ja: { order: ['{l}！食わなきゃ力が出ないんで。', walked('夜回りも済んだ、{l}！')], sat: ['火の用心、マッチ一本火事のもと！', walked('夜回り一周、ちょっとひと休み。'), '消火器の場所、覚えといてくださいね。'] },
    en: { order: ['{l}! No strength on an empty stomach.', walked('Night round done. {l}!')], sat: ['Mind the fire! One match can do it.', walked('One round done. Time to sit a while.'), 'Do you know where the extinguisher is?'] },
  },
  monk: {
    zh: { order: ['合掌，{l}就好。', '素的就好，{l}。'], sat: ['一粒米也得來不易。', '今天做了三場法事，嗓子都啞了。', '青菜烤過，滋味很深。'] },
    ja: { order: ['合掌。{l}をいただきます。', '精進で。{l}を。'], sat: ['一粒のお米にも感謝を。', '今日は法事が三件、声がかれました。', '焼いた野菜は、味わい深い。'] },
    en: { order: ['With thanks: {l}.', 'Something plain. {l}, please.'], sat: ['Thanks for every grain of rice.', 'Three services today. My voice is gone.', 'Grilled greens have such depth.'] },
  },
  cabinCrew: {
    zh: { order: ['不用趕飛機了，{l}，慢慢來。', '今天就對自己好一點，{l}。'], sat: ['今天飛了四段，終於落地了。', '機上餐吃膩了，就想吃烤魚。', '時差還沒調過來呢。'] },
    ja: { order: ['今日はもう飛ばないので、{l}をゆっくり。', '自分にご褒美、{l}を。'], sat: ['今日は四便、やっと着陸です。', '機内食より焼き魚が恋しくて。', 'まだ時差ぼけなんです。'] },
    en: { order: ['No flight to catch. {l}, no rush.', 'Treating myself today: {l}.'], sat: ['Four flights today. Landed at last.', 'On board I dream of grilled fish.', 'Still in another time zone.'] },
  },
  florist: {
    zh: { order: ['搬了一天的花，{l}！', '三點就起來跑花市，{l}！'], sat: ['今天剩的花，帶回家自己插。', '吧檯上擺一枝花會很好看喔。', '手上都是玫瑰的刺，哈哈。'] },
    ja: { order: ['一日花を運びました、{l}を！', '花市場で三時起き、{l}を！'], sat: ['今日の残りの花、うちに飾ります。', 'カウンターに一輪、きっと映えますよ。', 'バラのとげで手が傷だらけ。'] },
    en: { order: ['Hauled flowers all day. {l}!', 'Up at three for the market. {l}!'], sat: ['Leftover flowers, coming home with me.', 'One bloom on this bar would look lovely.', 'My hands are all rose thorns.'] },
  },
  ballPlayer: {
    zh: { order: ['全隊就我最會吃，{l}！', fine('慶功！{l}！'), fine('打完九局餓死了，{l}！'), rained('比賽下雨取消了，{l}！')],
      sat: ['球衣上的泥巴怎麼都洗不掉。', fine('九局下半逆轉勝！'), fine('今天三打數三安打。'), fine('球打進隔壁院子，道完歉才來的。'), rained('下雨沒得打，只好來吃飯。')] },
    ja: { order: ['チーム一の大食いなんで、{l}！', fine('祝勝会だ、{l}！'), fine('九回投げきった、{l}！'), rained('試合は雨で流れた、{l}！')],
      sat: ['ユニフォームの泥、なかなか落ちなくて。', fine('九回裏、逆転サヨナラ！'), fine('今日は三打数三安打。'), fine('ボールが隣の庭に……謝ってきました。'), rained('雨で試合なし、だから飯だ。')] },
    en: { order: ['Biggest eater on the team. {l}!', fine("We're celebrating! {l}!"), fine('Nine innings. Starving. {l}!'), rained('Rained off today. {l}!')],
      sat: ['The mud never comes out of this shirt.', fine('Bottom of the ninth, we came back!'), fine('Three for three today.'), fine('Hit one into a garden. Said sorry first.'), rained('No game in this rain, so I eat.')] },
  },
  wrestler: {
    zh: { order: ['{l}，都要大份的！', '先來{l}，等等再加。'], sat: ['早上稽古練完，晚上要吃夠本。', '相撲鍋以外，就屬這裡的烤魚。', '這個凳子……撐得住吧？'] },
    ja: { order: ['{l}、全部大盛りで！', 'まずは{l}、あとで追加するっす。'], sat: ['朝稽古の分、しっかり食べるっす。', 'ちゃんこの次に、ここの焼き魚っす。', 'この椅子……大丈夫っすかね？'] },
    en: { order: ['{l}. Big ones, please!', '{l} to begin with. More after.'], sat: ['Morning practice done. Now I eat.', 'After chanko stew, this fish is best.', 'This stool… it will hold, right?'] },
  },
}

const mt = (eat: boolean, a: string, b: string, more: Pick<PairMore, 'c' | 'laugh' | 'when'> = {}): PairMore => ({ kind: 'mates', eat, by: 'either', a, b, ...more })
/** two of one school in together after it's out (data/lines' pairTalk is a couple's and a family's) */
export const MATE_TALK: Record<Lang, readonly PairMore[]> = {
  zh: [
    mt(false, '數學作業借我看一下。', '吃完再說啦。', { c: '小氣。', laugh: 'both' }),
    mt(false, '校慶我們班要擺什麼攤？', '烤魚？', { c: '……學校會被我們燒掉。', laugh: 'both' }),
    mt(false, '下次比賽對誰？', '上次輸兩分的那間。', { c: '這次討回來！' }),
    mt(false, '末班公車幾點？', '還早，慢慢吃。'),
    mt(true, '這個比福利社的好吃一百倍。', '不要拿福利社來比啦。', { laugh: 'both' }),
    mt(true, '跟你換一口？', '好，你的給我。'),
    mt(true, '吃飽就不想唸書了。', '你本來就沒在唸。', { laugh: 'both' }),
    mt(false, '制服都濕了。', '離爐子近，一下就乾了。', { when: { wet: true } }),
  ],
  ja: [
    mt(false, '数学の宿題、見せて。', '食べてからね。', { c: 'けち。', laugh: 'both' }),
    mt(false, '文化祭、うちのクラス何の店にする？', '焼き魚？', { c: '……学校、燃えちゃうよ。', laugh: 'both' }),
    mt(false, '次の試合、相手どこだっけ？', '前に二点差で負けたとこ。', { c: '今度は勝つ！' }),
    mt(false, '終バス何時？', 'まだ平気、ゆっくり食べよ。'),
    mt(true, '購買より百倍おいしい。', '購買と比べちゃだめでしょ。', { laugh: 'both' }),
    mt(true, 'ひと口交換しない？', 'いいよ、そっちちょうだい。'),
    mt(true, '食べたら勉強する気なくなった。', '最初からないでしょ。', { laugh: 'both' }),
    mt(false, '制服びしょびしょ。', '火のそばだし、すぐ乾くよ。', { when: { wet: true } }),
  ],
  en: [
    mt(false, 'Let me see your maths homework.', 'After we eat.', { c: 'Meanie.', laugh: 'both' }),
    mt(false, 'What stall for the school fair?', 'Grilled fish?', { c: '…We would burn the school down.', laugh: 'both' }),
    mt(false, 'Who do we play next?', 'The ones who beat us by two.', { c: 'Not this time!' }),
    mt(false, 'When is the last bus?', 'Ages yet. Take your time.'),
    mt(true, 'A hundred times better than the canteen.', 'That is a low bar.', { laugh: 'both' }),
    mt(true, 'Trade you a bite?', 'Sure, give me yours.'),
    mt(true, 'Too full to study now.', 'You never study anyway.', { laugh: 'both' }),
    mt(false, 'My uniform is soaked.', 'We are by the grill. It will dry.', { when: { wet: true } }),
  ],
}
