// (item 1619, the owner's 「被位移的時候不應該這樣說，要有的風趣的回覆」 to 「哦？放這邊啊，好吧。」: said as of a thing moved, not by one picked
// up himself) What the owner says as he's let go where he's been carried (staff/Boss's takeUp and its let-go, items 635, 652): his own word
// on being lifted and set down like a figure off the shelf, by what he was at as he was taken up (his fish on the fire, his fire, a seat), by
// how many times running it's been, or where he'd not stand at all. Picked by game/staff/bossMoved's movedLine. Short (a bubble's one line).
type Line = { zh: string; ja: string; en: string }

/** put down where he can't stand (he springs back where he was) */
const cant: Line[] = [
  { zh: '欸欸，那裡連腳都塞不下啦。', ja: 'おいおい、そこじゃ足も入らんよ。', en: "Hey now, my feet won't even fit there." },
  { zh: '那裡站不住，我又不是貓。', ja: 'そこには立てん。猫じゃあるまいし。', en: "Can't stand there. I'm not a cat." },
  { zh: '放那裡？我會變成擺設的。', ja: 'そこに置いたら、置物になっちまう。', en: "Put me there? I'd turn into decor." },
]
/** taken off his fire with something on it */
const fish: Line[] = [
  { zh: '欸！我的魚還在火上啊！', ja: 'おい！魚がまだ火の上だぞ！', en: 'Hey! My fish is still on the fire!' },
  { zh: '魚要是烤焦了，算你的喔。', ja: '魚が焦げたら、あんたのせいだからな。', en: "If that fish burns, it's on you." },
]
/** taken off his fire with nothing on it */
const grill: Line[] = [
  { zh: '把大廚從爐前拎走，真狠。', ja: '板前を焼き場から引きはがすとはな。', en: 'Pulling the chef off his grill? Ruthless.' },
  { zh: '火才剛顧好，就把我拎走。', ja: '火の具合がちょうど良かったのに。', en: "I'd only just got the fire right." },
]
/** taken up off a seat (the waiting bench, item 1056; the till's, item 1103) */
const seat: Line[] = [
  { zh: '我才剛坐下欸……', ja: '座ったばかりなんだがなあ……', en: "I'd only just sat down..." },
  { zh: '椅子還熱著，就把我搬走了。', ja: '椅子がまだ温かいのに、もう運ぶのか。', en: "The seat's still warm, and off I go." },
]
/** taken up again soon after he was let go (game/staff/bossMoved's MOVED_AGAIN_S): the second time, the third, the fourth; on from there,
 * either of the last two */
const again: Line[] = [
  { zh: '又來？我是行李嗎？', ja: 'またか？荷物じゃないんだぞ。', en: 'Again? Am I luggage now?' },
  { zh: '第三次了，乾脆幫我裝輪子吧。', ja: '三度目だぞ。いっそ車輪でも付けてくれ。', en: 'Third time. Just put wheels on me.' },
  { zh: '好啦好啦，今天你才是老闆。', ja: 'はいはい、今日はあんたが店主だ。', en: "Fine, fine. Today you're the boss." },
  { zh: '頭好暈……這裡是哪裡？', ja: '目が回る……ここはどこだ？', en: "My head's spinning... where am I?" },
  { zh: '再搬下去，我要收搬運費了。', ja: 'これ以上運ぶなら、運び賃をもらうぞ。', en: "Keep this up and I'm charging a moving fee." },
]
/** put down anywhere else off his round */
const moved: Line[] = [
  { zh: '我是老闆，不是招財貓啊。', ja: '店主だぞ、招き猫じゃないんだから。', en: "I'm the owner, not the lucky cat." },
  { zh: '站這？好，就當是我自己想來的。', ja: 'ここか。よし、自分で来たことにしよう。', en: "Here? Fine, let's say it was my idea." },
  { zh: '剛剛那下，我的腳在空中走路。', ja: '今の一瞬、足が宙を歩いてたぞ。', en: 'For a second there I was walking on air.' },
  { zh: '下次先講一聲，我好吸個肚子。', ja: '次はひと声かけてくれ、腹を引っ込めるから。', en: "Warn me next time. I'll suck my belly in." },
  { zh: '這裡風水比較好？我信你一次。', ja: 'ここの方が風水がいいのか？一度だけ信じよう。', en: "Better feng shui here? I'll trust you once." },
  { zh: '哦，視野不錯，這位子我收下了。', ja: 'おお、眺めがいい。この場所、もらった。', en: "Oh, nice view. I'll take this spot." },
]

export const BOSS_MOVED = { cant, fish, grill, seat, again, moved } satisfies Record<string, readonly Line[]>
export type MovedSet = keyof typeof BOSS_MOVED
