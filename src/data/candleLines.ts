// What the owner says on his round out to the stone lantern before the way in (item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」):
// as he sets out to light its candle at dusk (the shop shut, or with the doors open once his fire's quiet, or let clear for him: item 1383),
// and once it's lit; (item 1652, the owner's 「火柴盒與蠟燭也是耗材之一」) and as he'd set out with nothing to light it with, once a night;
// (item 1782) and as he turns back on his way out, the player's hand at it first
import type { Lang } from './i18n'

type Lines = Record<Lang, readonly string[]>
/** setting out, the shop shut */
export const CANDLE_GO: Lines = {
  zh: ['天快黑了，去把門口的石燈籠點上。', '差不多該點燈了，我出去一下。', '石燈籠的蠟燭還沒點，我去點一下。'],
  ja: ['そろそろ暗くなるな。表の石灯籠に火を入れてくるか。', 'そろそろ灯りの時間だ。ちょっと表に出てくる。', '石灯籠のろうそく、まだだったな。点けてくる。'],
  en: ["It's getting dark. I'll go light the stone lantern out front.", "About time for the lantern. I'll just pop outside.", "The stone lantern's candle isn't lit yet. I'll go and light it."],
}
/** setting out with the doors open, his fire quiet */
export const CANDLE_GO_OPEN: Lines = {
  zh: ['火這邊空著，趁現在去把石燈籠點上。', '石燈籠還暗著，我去點一下，馬上回來。'],
  ja: ['火が空いてるうちに、表の石灯籠に火を入れてくる。', '石灯籠がまだ暗いな。すぐ戻るから点けてくる。'],
  en: ["The fire's quiet. I'll light the stone lantern while I can.", "The stone lantern's still dark. I'll light it, back in a moment."],
}
/** the candle lit, the little door shut again */
export const CANDLE_LIT: Lines = {
  zh: ['好，點上了。今晚也拜託你囉。', '亮了亮了，這樣客人遠遠就看得到。', '嗯，火苗很穩。'],
  ja: ['よし、点いた。今夜も頼むぞ。', '灯った灯った。これで遠くからでも分かるな。', 'うん、いい火だ。'],
  en: ["There, it's lit. Look after us tonight.", "There we go. They'll see it from down the street.", 'Mm, a nice steady flame.'],
}
/** (item 1782) on his way out to it, the player's lighting it instead: he turns back to his fire */
export const CANDLE_RECALL: Lines = {
  zh: ['喔，你要自己點？那就交給你了。', '有人先去點了，那我回去顧火。'],
  ja: ['お、自分で灯すか。じゃあ任せた。', '先に点けてくれるのか。なら火に戻る。'],
  en: ["Oh, lighting it yourself? It's yours, then.", "Someone's got it. I'll get back to the fire."],
}
/** (item 1811) the player's asked for a new candle, the one in the lantern burnt down: off to the stock room for it first */
export const CANDLE_FETCH: Lines = {
  zh: ['蠟燭燒完了啊，我去倉庫拿一根新的來換。', '好，先去倉庫拿蠟燭，再去換。'],
  ja: ['ろうそくが燃え尽きたか。倉庫から新しいのを取ってくる。', 'よし、倉庫でろうそくを取って、替えてくる。'],
  en: ["Candle's burnt out, is it? I'll fetch a new one from the stock room.", "Right, a candle from the stock room first, then I'll change it."],
}
/** (item 1811) at dusk, the candle in it with some left, not enough to burn till daybreak: a new one fetched all the same */
export const CANDLE_FETCH_SHORT: Lines = {
  zh: ['石燈籠那根剩下的撐不到天亮，我去倉庫拿根新的換上。', '蠟燭只剩一小截了，先去倉庫拿新的。'],
  ja: ['石灯籠のろうそく、残りじゃ朝までもたないな。倉庫から新しいのを取ってくる。', 'ろうそくがだいぶ短い。倉庫で新しいのを取ってから行く。'],
  en: ["What's left of the lantern's candle won't last till morning. I'll get a new one from the stock room.", "That candle's down to a stump. A new one from the stock room first."],
}
/** (item 1811) a new one stood in it by day, not lit till dusk (or by the player's hand) */
export const CANDLE_CHANGED: Lines = {
  zh: ['換好了，天黑了就能點。', '新蠟燭放好了。'],
  ja: ['替えたぞ。暗くなったら灯せる。', '新しいろうそく、立てておいた。'],
  en: ["There, changed. Ready for tonight.", 'A new candle, all set.'],
}
/** (item 1652) he'd set out, but the matches are used up: it stays dark till they're restocked */
export const CANDLE_NO_MATCH: Lines = {
  zh: ['火柴用完了，石燈籠點不了。記得到庫存補火柴。', '石燈籠的火柴沒了，今晚先暗著吧。補了火柴我再去點。'],
  ja: ['マッチを切らしてる。石灯籠に火が入れられない。在庫から補充しておいてくれ。', '石灯籠のマッチがない。補充したら点けに行く。'],
  en: ["We're out of matches, so the stone lantern stays dark. Restock some from the stock.", "No matches for the stone lantern. I'll light it once there are some."],
}
/** (item 1652) he'd set out, but its candle's burnt down and there's no spare to put in */
export const CANDLE_NO_CANDLE: Lines = {
  zh: ['石燈籠的蠟燭燒完了，備用的也沒了。記得到庫存補蠟燭。', '沒有蠟燭可換，石燈籠今晚點不了。補了我再去點。'],
  ja: ['石灯籠のろうそくが燃え尽きて、予備もない。在庫から補充しておいてくれ。', '替えのろうそくがない。今夜は石灯籠に火が入れられないな。'],
  en: ["The stone lantern's candle is burnt down and there's no spare. Restock candles from the stock.", "No candle to put in. The stone lantern stays dark until we get some."],
}
