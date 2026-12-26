// (items 1540, 1550, 1551) What's said on the waiting bench by those who know each other (game/guests/acquaint, benchTalk), by those dozing
// there as they come to, and by the staff caught nodding off at their post (game/staff/doze). Each in Chinese, Japanese and English.
import { KINDS, type GuestKind } from './guests'
import type { Lang } from './i18n'

/** the circles customers know each other in (game/guests/acquaint's CIRCLE_OF) */
export type Circle = 'office' | 'school' | 'kids' | 'campus' | 'neighbours' | 'night' | 'rough'
/** one said and the other's answer, in each language; `circle` whose it is (none: anyone's); `laugh` they laugh at it; (item 1946) `by`: only these open with it,
 * `to`: only these answer it (none: any of the circle) */
export type BenchLine = { readonly circle?: Circle; readonly laugh?: boolean; readonly by?: readonly GuestKind[]; readonly to?: readonly GuestKind[]
  readonly a: Record<Lang, string>; readonly b: Record<Lang, string> }
const l = (a: [string, string, string], b: [string, string, string], circle?: Circle, laugh?: boolean, who: Pick<BenchLine, 'by' | 'to'> = {}): BenchLine =>
  ({ circle, laugh, ...who, a: { zh: a[0], ja: a[1], en: a[2] }, b: { zh: b[0], ja: b[1], en: b[2] } })
/** (item 1946) the street's circle has the shrine's maiden, the monk, the postman and the constable in it now, the night's a cabin crew: what's a grandmother's to
 * say (or to be asked), what's those who keep a home's, and what's anyone's but these */
const ELDERS: readonly GuestKind[] = ['grandma', 'grandpa', 'ama'], HOMES: readonly GuestKind[] = [...ELDERS, 'uncle', 'housewife', 'yukataLady']
const but = (...who: GuestKind[]): readonly GuestKind[] => KINDS.map((k) => k.kind).filter((k) => !who.includes(k))

/** seeing each other as the second sits down: the first's surprise, the other's answer (by their circle) */
export const BENCH_MEET: readonly BenchLine[] = [
  l(['咦？你也來啦！', 'あれ、来てたの？', "Oh, you're here too?"], ['剛下班，一起等吧。', '今上がったとこ。一緒に待とう。', "Just got off. Let's wait together."], 'office'),
  l(['欸！是你喔！', 'あっ、偶然！', 'Hey! It\'s you!'], ['好巧！你也來吃？', 'そっちも来てたんだ！', 'No way, you too?'], 'school'),
  l(['啊！是你！', 'あっ！', 'Oh! It\'s you!'], ['你也來了耶！', 'きてたの！', 'You came too!'], 'kids'),
  l(['你也來吃喔？', 'あ、先輩も？', 'You eating here too?'], ['對啊，報告寫完來犒賞自己。', 'レポート終わったご褒美にね。', 'Treating myself after that report.'], 'campus'),
  l(['哎呀，是你啊！', 'あらまあ、奇遇ねえ！', 'Well, if it isn\'t you!'], ['好久不見，最近好嗎？', 'お久しぶり、お元気？', 'Long time! Keeping well?'], 'neighbours', false, { by: HOMES }),
  l(['喔，你也來啦！', 'おや、こちらでしたか。', "Oh, you're here too!"], ['趁空檔來吃點好的。', 'ええ、ちょっと一息入れに。', 'Just stopping for a good bite.'], 'neighbours'),
  l(['喲，收工啦？', 'おっ、上がり？', 'Hey, done for the night?'], ['剛下班，你也是？', '今終わったとこ。そっちも？', 'Just knocked off. You too?'], 'night', false, { by: but('cabinCrew') }),
  l(['你也剛忙完？', 'そちらも今上がり？', 'You just finished too?'], ['對啊，整個人都沒電了。', 'ええ、もうくたくた。', 'Just now. Worn right out.'], 'night', false, { by: ['cabinCrew', 'nurse'] }),
  l(['喲！', 'おう！', 'Yo!'], ['喲，你也在啊。', 'おう、お前もか。', 'Yo, you too?'], 'rough'),
]

/** a word while they wait (a few in a wait, one after another): anyone's, and their circle's own */
export const BENCH_CHAT: readonly BenchLine[] = [
  l(['這家人好多喔。', '混んでるね。', 'Busy place.'], ['好吃的店都要排啦。', 'うまい店は並ぶもんだよ。', 'The good ones always are.']),
  l(['你要點什麼？', '何頼む？', 'What are you having?'], ['當然是烤魚啊！', 'そりゃ焼き魚でしょ！', 'The grilled fish, obviously!'], undefined, true, { to: but('monk') }),
  l(['你要點什麼？', '何頼む？', 'What are you having?'], ['烤青菜，簡單就很有滋味。', '焼き野菜を。素朴で、味わい深い。', 'Grilled greens. Plain, and so good.'], undefined, false, { to: ['monk'] }),
  l(['好香喔，肚子好餓。', 'いい匂い、腹減った。', "Smells so good, I'm starving."], ['再忍一下就到我們了。', 'もうすぐだよ。', 'Not long now.']),
  l(['今天又加班喔？', '今日も残業？', 'Overtime again?'], ['別提了，部長又改企劃。', '言うなよ、部長がまた企画変えてさ。', "Don't. The boss changed the plan again."], 'office', true),
  l(['明天的會議準備好了嗎？', '明日の会議、準備できた？', "Ready for tomorrow's meeting?"], ['……先喝一杯再說。', '……まずは一杯だ。', '...A drink first.'], 'office', true),
  l(['考試考得怎樣？', 'テストどうだった？', "How'd the test go?"], ['別問啦……', '聞かないで……', "Don't ask..."], 'school', true),
  l(['明天要交作業耶。', '明日、宿題の提出だよ。', "Homework's due tomorrow."], ['啊！我忘了！', 'あっ、忘れてた！', 'Oh no, I forgot!'], 'school', true),
  l(['我要吃烤魚！', '焼き魚食べるんだ！', "I'm having fish!"], ['我也是！', 'いっしょだ！', 'Me too!'], 'kids', true),
  l(['下週期中考準備了嗎？', '来週の中間、準備した？', 'Studied for the midterm?'], ['還沒，今天先吃再說。', 'まだ。今日は食べてから。', 'Not yet. Food first.'], 'campus', true),
  l(['你家孫子幾歲啦？', 'お孫さん、いくつになった？', "How old's your grandson now?"], ['上小學了，長好快喔。', 'もう小学生よ、早いわねえ。', 'At school already. They grow so fast.'], 'neighbours', false, { by: [...ELDERS, 'uncle', 'housewife'], to: ELDERS }),
  l(['今天市場的魚好便宜。', '今日の市場、魚が安かったわよ。', 'Fish was cheap at the market today.'], ['真的？明天我也去看看。', 'ほんと？明日行ってみるわ。', "Really? I'll go tomorrow."], 'neighbours', false, { by: [...HOMES, 'florist'], to: [...HOMES, 'florist'] }),
  l(['巷口的路燈又不亮了。', '角の街灯、また消えてますね。', 'The corner street lamp is out again.'], ['我明天跟里長說一聲。', '明日、町内会長に伝えておきます。', "I'll tell the ward chief tomorrow."], 'neighbours'),
  l(['你家的貓回來了沒？', 'おたくの猫、帰ってきました？', 'Did your cat come home?'], ['回來了，還胖了一圈。', '帰ってきました、しかも太って。', 'It did. Fatter, too.'], 'neighbours', true),
  l(['今晚忙嗎？', '今夜忙しかった？', 'Busy night?'], ['累死了，吃完回家睡。', 'くたくた。食って寝るわ。', 'Dead on my feet. Eat, then bed.'], 'night', true),
  l(['你的機車改好了沒？', 'なあ、バイク直った？', 'Bike fixed yet?'], ['快了啦，下次載你去兜風。', 'もうすぐ。今度乗せてやるよ。', "Nearly. I'll take you for a spin."], 'rough', true),
]

/** one of them called to a stool: their goodbye, the other's */
export const BENCH_BYE: readonly BenchLine[] = [
  l(['先進去囉！', '先に入るね！', "I'm going in first!"], ['好，待會見！', 'うん、またあとで！', 'Sure, see you!']),
  l(['輪到我了，先走一步。', '呼ばれた、お先に。', "That's me. After you later."], ['慢慢吃喔！', 'ごゆっくり！', 'Enjoy!']),
  l(['我先幫你看看位子。', '席、見といてあげる。', "I'll keep an eye out for a seat."], ['好啊，謝啦！', 'うん、ありがと！', 'Thanks!']),
]

/** one called while asleep, a friend beside them: the friend's nudge, and their start */
export const BENCH_NUDGE_CALL: BenchLine = l(['喂，醒醒！叫到你了！', 'ちょっと、起きて！呼ばれてるよ！', "Hey, wake up! They're calling you!"],
  ['啊！謝、謝啦！', 'はっ！あ、ありがと！', 'Huh! Th-thanks!'])
/** a friend come to sit beside one asleep: their nudge, and the sleepy greeting */
export const BENCH_NUDGE_MEET: BenchLine = l(['欸，別睡啦！', 'ねえ、寝ないでよ！', 'Hey, no sleeping!'], ['嗯……啊，是你喔！', 'ん……あっ、来てたんだ！', 'Mm... oh, it\'s you!'])

type Pool = Record<Lang, readonly string[]>
/** one asleep on the bench called to a stool, startled awake */
export const DOZE_CALLED: Pool = {
  zh: ['啊！輪、輪到我了？', '哇！我沒睡著喔！', '咦？叫我嗎？'],
  ja: ['はっ！じ、自分の番？', 'わっ！寝てないです！', 'えっ？呼ばれた？'],
  en: ['Huh! M-my turn?', "Whoa! I wasn't asleep!", 'Eh? Was that me?'],
}
/** one asleep on the bench coming to of themselves */
export const DOZE_WOKE: Pool = {
  zh: ['……嗯？我睡著了？', '呼啊……還沒輪到啊。'],
  ja: ['……ん？寝てた？', 'ふわあ……まだかあ。'],
  en: ['...Hm? Did I nod off?', 'Yawn... still not us.'],
}

/** (item 1551) the staff caught napping, by what woke them: the boss, the player's click, a customer wanting them, a crash, a colleague's
 * nudge (and the colleague's word), or themselves */
export const STAFF_WOKE: Record<'boss' | 'click' | 'call' | 'noise' | 'mate' | 'self', Pool> = {
  boss: {
    zh: ['老、老闆！我沒在睡！', '是！馬上做！'],
    ja: ['て、店長！寝てません！', 'はい！すぐやります！'],
    en: ["B-boss! I wasn't sleeping!", 'Yes! On it!'],
  },
  click: {
    zh: ['啊！在、在！', '是！我醒著！'],
    ja: ['はっ！は、はい！', '起きてます！'],
    en: ['Huh! Y-yes!', "I'm awake!"],
  },
  call: {
    zh: ['來了來了！', '不好意思，馬上來！'],
    ja: ['はーい、ただいま！', 'すみません、すぐ参ります！'],
    en: ['Coming, coming!', 'Sorry, right away!'],
  },
  noise: {
    zh: ['什麼聲音？！', '哇！怎麼了？'],
    ja: ['な、何の音！？', 'わっ！何事！？'],
    en: ['What was that?!', 'Whoa! What happened?'],
  },
  mate: {
    zh: ['呃……謝了，差點睡著。'],
    ja: ['うっ……助かった、寝るとこだった。'],
    en: ['Ugh... thanks, nearly dropped off.'],
  },
  self: {
    zh: ['……呼，差點睡著。', '不行不行，要撐住。'],
    ja: ['……ふう、寝るとこだった。', 'だめだめ、しっかりしないと。'],
    en: ['...Phew, nearly nodded off.', 'No, no, stay awake.'],
  },
}
/** the colleague who nudged one awake (item 1613: as their hand shakes them) */
export const STAFF_NUDGE: Pool = {
  zh: ['喂，醒醒啦！', '別睡啦，老闆會看到！'],
  ja: ['おい、起きろって！', '寝るなよ、店長に見つかるぞ！'],
  en: ['Oi, wake up!', "No napping, the boss'll see!"],
}
/** (item 1613) a colleague who sees one asleep and can't get over to them (sat at the till, a long way round, the orders pressing): a call */
export const STAFF_CALL_OVER: Pool = {
  zh: ['喂！別睡了！', '欸，醒醒！客人在看喔！'],
  ja: ['おーい！寝るなー！', 'おい、起きろ！お客さんが見てるぞ！'],
  en: ['Hey! No sleeping!', 'Oi, wake up! The customers can see!'],
}
/** (item 1613) one shaken or called awake by a colleague, sorry to them with a bob of the head */
export const STAFF_SORRY: Pool = {
  zh: ['啊，抱歉抱歉！', '對不起，我馬上做！', '謝啦……不好意思。'],
  ja: ['あっ、すみません！', 'ごめん、すぐやる！', '助かった……すまん。'],
  en: ['Ah, sorry, sorry!', "Sorry, I'm on it!", 'Thanks... my bad.'],
}
/** (item 1613) the owner catching one of the staff asleep at their post: come by them, or calling over from his fire */
export const BOSS_CATCH: Pool = {
  zh: ['喂，醒醒！還在營業喔。', '累了嗎？再撐一下，等等讓你休息。'],
  ja: ['おい、起きろ。営業中だぞ。', '疲れたか？もう少しだ、後で休ませる。'],
  en: ["Oi, wake up. We're open.", "Tired? Hang on a bit, you'll get a break."],
}
