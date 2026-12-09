// What the owner says on his round out to the stone lantern before the way in (item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」):
// as he sets out to light its candle at dusk (the shop shut, or with the doors open once his fire's quiet, or let clear for him: item 1383),
// and once it's lit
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
