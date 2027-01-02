// (item 1952) What's said over the rice bin (game/kitchen/riceBin, the owner's 「米袋都倒進去保存，烹飪時會挖米桶的米」): the stock keeper setting out to pour the next sack in, the
// bin nearly down; whoever's about to put the rice on, going to pour one in themselves first, there being less in it than a pot takes.
import type { SayLines } from './waterLines'

/** the stock keeper, the bin down to a pot's worth */
export const RICE_GO: SayLines = {
  zh: ['米桶快見底了，我去倒一袋。', '白米快沒了，再開一袋倒進桶裡。'],
  ja: ['米びつが底をつきそうだ。一袋あけてくる。', '米が残り少ない。新しい袋を移しておこう。'],
  en: ["The rice bin's nearly empty. I'll pour a sack in.", "Rice is running low. I'll open another sack."],
}
/** (item 2021) the stock keeper, taking a sack from the stock room over to the bin */
export const SACK_GO: SayLines = {
  zh: ['我把米袋搬到米桶旁。', '倉庫的米，先抱一袋過去。'],
  ja: ['米袋を米びつの横まで運んでおく。', '倉庫の米、一袋持っていくよ。'],
  en: ["I'll take a sack of rice over to the bin.", 'One sack from the back, over by the bin.'],
}
/** whoever cooks, the bin short of a pot */
export const RICE_FIRST: SayLines = {
  zh: ['桶裡的米不夠一鍋，先開一袋。', '先把米袋倒進桶裡，再來洗米。'],
  ja: ['一釜分に足りないな。先に一袋あけよう。', 'まず米びつに移して、それから研ごう。'],
  en: ["Not enough here for a pot. A new sack first.", "I'll fill the bin first, then wash the rice."],
}
