// (item 1777) What's said about the water dispenser's bottle (game/service/waterJug, the owner's 「記得他有容升數，是會用完」): a customer at it
// with the bottle and its tank run dry, the taps giving nothing (GuestBar3D's 'water' errand), before they put the cup back and go back to
// their seat; the stock keeper setting out to change it, and finding there's no spare bottle to put on (it's bought in the stock's supplies)
import type { Lang } from './i18n'

type Lines = Record<Lang, readonly string[]>
/** a customer at the dispenser, nothing coming out of its tap */
export const WATER_DRY: Lines = {
  zh: ['咦，沒水了？', '飲水機沒水了耶。', '按了半天，一滴都沒有…', '水好像用完了，等一下再來。'],
  ja: ['あれ、水が出ない？', 'ウォーターサーバー、空っぽだ。', '押しても一滴も出ないな…', '水切れか。あとでまた来よう。'],
  en: ["Huh, no water?", "The water dispenser's empty.", 'Not a drop comes out...', "It's run dry. I'll come back later."],
}
/** the stock keeper setting out with a full bottle, the dispenser's run dry */
export const JUG_GO: Lines = {
  zh: ['飲水機的水沒了，我去換一桶。', '桶裝水喝完了，我搬一桶新的過去。'],
  ja: ['ウォーターサーバーが空だ。ボトルを替えてくる。', '水のボトルが空いた。新しいのを運んでくる。'],
  en: ["The water dispenser's dry. I'll change the bottle.", "The water bottle's empty. I'll bring a new one over."],
}
/** the stock keeper, the dispenser's run dry and no spare bottle in the stock room */
export const JUG_NO_SPARE: Lines = {
  zh: ['飲水機的水沒了，倉庫也沒有備用的桶裝水。記得到庫存補貨。', '桶裝水用完了，沒有新的可以換。補了貨我再去換。'],
  ja: ['ウォーターサーバーが空なのに、予備のボトルがない。在庫から補充しておいてくれ。', '水のボトルを切らしてる。補充したら替えに行く。'],
  en: ["The water dispenser's dry and there's no spare bottle. Restock some from the stock.", "We're out of water bottles. I'll change it once there are some."],
}
