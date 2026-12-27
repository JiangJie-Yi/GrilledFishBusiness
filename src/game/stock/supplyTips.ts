// (item 1973) What each of the supplies is for, and what the shop does without it: said over its row in the stock's table.
import type { Lang } from '@/data/i18n'
import { ROLL, SOAP, TOWEL } from '@/game/guests/washroom'
import { CAN_S } from '@/game/kitchen/torchGas'
import { RECEIPT } from '@/game/money/receipts'
import { BED_BUSY, BED_DAY, BED_SALT } from './bedSalt'
import { CANDLE, MATCH } from './candleStock'
import { BENTO_BOX, BIN_BAG, CEDAR_BOX, FOIL, FRY_PAPER, GAS_CAN, NAPKIN, PLACEMAT, PULP_BOX, SOUP_CUP, SPLIT_STICKS, SPONGE, SPONGE_PLATES, TAKE_BAG } from './consumables'
import { CUPS } from './cupStock'
import { DISH_SOAP, TOILET_CLEANER } from './household'
import { RACK_MOST } from './jugRack'
import { JUG } from './jugStock'
import { CHARCOAL, FRYOIL } from './supplies'
import { TISSUE } from './tissues'

/** how much of a can a second of the torch takes (per cent) */
const A_SECOND = Math.round(100 / CAN_S)

const TIPS: Readonly<Record<string, readonly [string, string, string]>> = {
  [CHARCOAL]: ['桌上的炭箱空了，從地上的麻袋補滿；都空了就沒有炭可加', '卓上の炭箱が空になると床の袋から補充。袋も空なら炭は足せない', 'The crate on the table is filled from the sack; with both empty there is no charcoal to put on'],
  [BED_SALT]: [`老闆每天下午鋪鹽床用 ${BED_DAY} 袋，前一晚客人多就用 ${BED_BUSY} 袋；沒有就把舊鹽篩過再鋪`, `店主が毎日午後の塩床づくりに ${BED_DAY} 袋、前の晩が忙しければ ${BED_BUSY} 袋。なければ古い塩をふるって敷き直す`,
    `${BED_DAY} bag for the hearth’s bed each afternoon, ${BED_BUSY} after a busy night; with none, the old salt is sifted and laid again`],
  [GAS_CAN]: [`噴燈噴一秒用掉 ${A_SECOND}%；空了換一罐，沒有備用的就用火柴和報紙引火`, `トーチは1秒で${A_SECOND}%使う。空になったら缶を交換、予備がなければマッチと新聞紙で火を付ける`, `The torch burns ${A_SECOND}% a second; empty, its can is changed, and with no spare the fire is lit with a match and newspaper`],
  [MATCH]: ['點一次石燈籠用一根；噴燈沒瓦斯時也用它引火', '石灯籠を灯すたびに1本。トーチのガスが切れたときの火付けにも使う', 'One for each lighting of the stone lantern, and for the charcoal when the torch is out of gas'],
  [CANDLE]: ['石燈籠的蠟燭燒完換一根；沒有就點不了燈', '石灯籠のろうそくが燃え尽きたら1本。なければ灯せない', 'A new one in the stone lantern as the old one burns down; with none it stays dark'],
  [FRYOIL]: ['薯條、天婦羅炸一份用一份；沒有就不能點炸物', 'ポテトと天ぷら1人前に1つ。なければ揚げ物は頼めない', 'One a portion of fries or tempura; with none, nothing fried can be ordered'],
  [FRY_PAPER]: ['炸物的盤子上墊一張；沒有就直接裝盤', '揚げ物の皿に1枚敷く。なければそのまま盛る', 'A sheet under fried food; with none it goes straight on the plate'],
  [FOIL]: ['馬鈴薯、地瓜包一張埋進炭灰裡烤；沒有就不能點', 'じゃがいもとさつまいもを1枚で包んで灰で焼く。なければ頼めない', 'One round each potato baked in the ash; with none they cannot be ordered'],
  [PLACEMAT]: ['每位客人的位子上墊一張', 'お客さん1人の席に1枚', 'One at each customer’s place'],
  [TISSUE]: ['座位上的衛生紙抽完了，換一盒新的', '席のティッシュがなくなると新しい箱に交換', 'A new box at a seat as the one there runs out'],
  [RECEIPT]: ['結帳的收據、廚房的點單都用它，各一張；用完就開不出收據，會影響評價', '会計のレシートと厨房の伝票に1枚ずつ。切れるとレシートが出せず、評価が下がる', 'A slip for each receipt and each kitchen ticket; with none left there are no receipts, and the shop’s rating suffers'],
  [CEDAR_BOX]: ['外帶的烤物裝一個；沒有就不接外帶的烤物', '持ち帰りの焼き物に1つ。なければ焼き物の持ち帰りは受けない', 'One for grilled food to go; with none, no grilled takeaways'],
  [BENTO_BOX]: ['外帶的定食裝一個；沒有就改用杉木盒', '持ち帰りの定食に1つ。なければ杉の折箱を使う', 'One for a set meal to go; with none a cedar box does'],
  [PULP_BOX]: ['外帶的飯糰、炸物裝一個；沒有就不接', '持ち帰りのおにぎりと揚げ物に1つ。なければ受けない', 'One for rice balls and fried food to go; with none they are not sold to go'],
  [SOUP_CUP]: ['外帶的味噌湯一杯一個；沒有就不接外帶的湯', '持ち帰りの味噌汁1杯に1つ。なければ受けない', 'One for each miso soup to go; with none, no soup to go'],
  [TAKE_BAG]: ['一份外帶一個；沒有就不接外帶', '持ち帰り1件に1枚。なければ持ち帰りは受けない', 'One a takeaway; with none, no takeaways at all'],
  [SPLIT_STICKS]: ['外帶一人附一雙（店裡吃的筷子是洗了再用）', '持ち帰り1人に1膳（店内の箸は洗って使う）', 'A pair a person to go (the bar’s own are washed and used again)'],
  [NAPKIN]: ['外帶一人附兩張', '持ち帰り1人に2枚', 'Two a person to go'],
  [DISH_SOAP]: ['水槽洗碗盤用', 'シンクの食器洗いに', 'For the washing-up at the sink'],
  [SPONGE]: [`洗 ${SPONGE_PLATES} 個碗盤換一塊`, `食器 ${SPONGE_PLATES} 枚で1つ交換`, `A new one every ${SPONGE_PLATES} plates`],
  [BIN_BAG]: ['倒一次垃圾桶換一個', 'ゴミ箱を空けるたびに1枚', 'One each time a bin is emptied'],
  [ROLL]: ['男女廁各一捲，用完換新的', '男女のトイレに1つずつ。切れたら交換', 'A roll in each washroom, changed as it runs out'],
  [TOWEL]: ['洗手台的擦手紙，快空了補一包', '洗面台のペーパータオル。減ったら1袋補充', 'The washstands’ paper towels, a pack put in as they run low'],
  [SOAP]: ['洗手乳的補充包', 'ハンドソープの詰め替え', 'Refills for the hand soap'],
  [TOILET_CLEANER]: ['刷馬桶用；沒有就只能用水刷', 'トイレ掃除に。なければ水だけで磨く', 'For scrubbing the toilets; with none, only water'],
  [JUG]: [`飲水機空了換一桶；倉庫的架子最多放 ${RACK_MOST} 桶`, `サーバーが空になると1本交換。倉庫のラックは ${RACK_MOST} 本まで`, `A new one on the dispenser as it runs dry; the store room’s rack holds ${RACK_MOST}`],
  [CUPS]: ['飲水機旁的紙杯，快空了補一條', 'サーバー横の紙コップ。減ったら1本補充', 'The paper cups by the dispenser, a sleeve put in as they run low'],
}
export const supplyTip = (id: string, lang: Lang) => TIPS[id]?.[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0] ?? ''
