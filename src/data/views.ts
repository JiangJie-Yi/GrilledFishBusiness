// The views the eye button (bottom left) offers, and the numbered spots edit mode marks them with (as Sketchfab's annotations): each a part of
// the shop, what it's called, a line on what's there, and what in the room it looks at (a named group, `look-…`; the grill's own view and
// the whole shop's have their own framing).
import type { Lang } from './i18n'

export type ViewId = 'free' | 'grill' | 'till' | 'genkan' | 'altar' | 'drinks' | 'toilet' | 'back' | 'window' | 'store' | 'boss' | 'top' | 'upstairs' | 'yard' | 'cats'
export type ViewSpot = {
  id: ViewId
  zh: string
  ja: string
  en: string
  /** what the view's on, a line for the numbered spot's tag */
  about: Record<Lang, string>
  /** the named group in the room it looks at (none: the grill's own view, or the whole shop) */
  anchor?: string
  /** how far back the camera stands from it, and how high above it */
  back?: number
  up?: number
  /** the point looked at moved this far across the room (x, z) from the anchor: for a part by the room's open side, so the frame
   * keeps to the room and not the empty outside */
  shift?: [number, number]
  /** (item 1473) the point looked at (and the camera with it) raised this far over the anchor: a part whose anchor is at its foot (the
   * shrine's shelf, the fridges' floor) framed by its middle, not sat at the top of the picture with bare wall or floor below it */
  aimUp?: number
  /** the way (x, z) the camera stands off from what it looks at, in place of the overview's */
  from?: [number, number]
  /** seen from straight in front of what it looks at (its own +z), not from the room's open side */
  faceOn?: boolean
  /** goes with what it's on (the owner): from behind him, his own eyes at its nearest (item 1950: app/bossView) */
  follow?: boolean
  /** its lens (degrees, vertical): each view its own, as a cameraman would pick (the owner's) */
  fov?: number
  /** (item 1979) gone to from the room itself alone (its key sent to the cats' cupboard's lock): not in the eye's list, no key of its own, no camera to place by hand */
  aside?: boolean
  /** what it looks at is put in the scene only once it's first visited (the room upstairs, item 350): not waited for as the shop loads */
  lazy?: boolean
  /** (item 1976) nothing past it but the dark (out behind the shop): in the middle of what's seen, the window's with no board out at its right, the stage's beside
   * one (app/Scene), as the whole shop is (item 1515); not at the stage's with the rest of the window standing empty */
  alone?: boolean
  /** (item 1976) in edit mode, how near what it's of (m) a thing has to be to go in its area for being in sight: one that sees the whole shop through from outside */
  sight?: number
}

// (in the owner's order (item 165, 2026-11-15): the window sixth, after the shrine; the back room called the sink (流理台), ninth)
// (item 1473, the owner's 「運鏡」, each framed again as a cameraman would (tests/e2e/_frame1473.mjs, outside git: the tries side by side at
// the owner's screen size, by day and at night with the shop full): the till from a little further round to the north, aimed between the
// register and the cashier's chair: at night she sits at the frame's left third and the register stands clear by her head, its round window
// lit below and the stone lantern and the two paper lanterns over the street to the right (a third of the frame was the gravel outside; 1.2
// further south, as first chosen by day, her back covered the register once she sat down); the entrance from further along the room, its
// noren and door whole (its cloth was a white wall down the frame's side); the shrine in the middle of its frame (it sat at the top, bare
// plaster below it); the round window from in front of the lamp that hung across it, the window in the middle, the scroll and the cat clock
// either side; the drink fridges with their signs over them (cut off at the top), the lanterns in front of them to either side; the sink
// aimed at its counter, not the floor before it: the sink, the freezer and both racks across the middle (half the frame was floor; from
// lower down the racks fell out of it))
export const VIEW_SPOTS: ViewSpot[] = [
  { id: 'free', zh: '自由視角', ja: '全体', en: 'Overview', fov: 35, about: { zh: '從高處斜看整間店', ja: '店全体を高いところから', en: 'The whole shop from up high' } },
  { id: 'grill', zh: '火烤灶台', ja: '炉端', en: 'Grill', fov: 40, about: { zh: '圍爐燒烤的灶台：炭火、烤魚、調味', ja: '囲炉裏の炉端：炭火、焼き魚、味付け', en: 'The hearth grill: charcoal, fish, seasoning' } },
  // (item 1859: 4° further round: whoever sits there is 14 cm lower since their chair's legs were cut, and the back of their head stood before the lock of the drawer under
  // the tablet, the owner's key ring in it: 26 dots of a hundred of it to be seen, 79 from here, 66 as it was)
  { id: 'till', zh: '櫃檯', ja: 'レジ', en: 'Till', anchor: 'TillMarble', back: 4.8, up: 2.6, from: [0.978, -0.209], shift: [0, 0.7], fov: 40,
    about: { zh: '收銀櫃檯：收銀機、平板、刷卡機、服務鈴', ja: 'レジカウンター：レジ、タブレット、カード端末、呼び鈴', en: 'The till counter: register, tablet, card reader, bell' } },
  { id: 'genkan', zh: '玄關', ja: '玄関', en: 'Entrance', anchor: 'look-door', back: 4.4, up: 3.2, shift: [-1.5, 0], from: [0.4, 0.92], fov: 45,
    about: { zh: '入口：門簾、魚燈、鞋櫃、招財貓台', ja: '入口：暖簾、魚の提灯、下駄箱、招き猫の台', en: 'The entrance: noren, fish lantern, shoe rack, lucky cats' } },
  { id: 'altar', zh: '小神龕', ja: '神棚', en: 'Shrine', anchor: 'look-altar', back: 2.3, up: -0.3, aimUp: 0.4, shift: [0, 0.5], fov: 33,
    about: { zh: '神棚與供桌：點御神酒供一瓶清酒，客人、點單、氣氛都變好', ja: '神棚と供え台：御神酒を供えると客も注文も雰囲気も上向く', en: 'The household shrine: offer a bottle of sake for more guests, orders and cheer' } },
  { id: 'window', zh: '窗口', ja: '丸窓', en: 'Window', anchor: 'look-window', back: 3.0, up: 0.5, shift: [-0.73, 0.53], faceOn: true, fov: 40,
    about: { zh: '牆上的圓窗：白天是竹影，夜晚有月光與飄浮的塵埃', ja: '丸窓：昼は竹の影、夜は月明かりと舞う塵', en: 'The round window: bamboo shadows by day, moonlight and drifting dust by night' } },
  { id: 'drinks', zh: '飲品櫃', ja: '飲み物', en: 'Drinks', anchor: 'look-fridge', back: 6.2, up: 1.6, aimUp: 0.4, from: [0.808, -0.589], shift: [1.13, 0.32], fov: 38,
    about: { zh: '飲料冷藏櫃：客人自己拿飲料', ja: '飲み物の冷蔵庫：客がセルフで取る', en: 'The drinks fridge: customers help themselves' } },
  { id: 'toilet', zh: '廁所', ja: 'お手洗い', en: 'Toilets', anchor: 'look-wc-m', back: 5.8, up: 2.3, from: [0.808, -0.589], shift: [-0.55, -0.76], fov: 45,
    about: { zh: '男女廁所的拉門與洗手台', ja: '男女のお手洗いの引き戸と手洗い', en: 'The toilets: sliding doors and wash basins' } },
  { id: 'back', zh: '流理台', ja: '流し台', en: 'Sink', anchor: 'look-sink', back: 4.4, up: 4.6, shift: [0, 0.5], aimUp: 0.45, faceOn: true, fov: 40,
    about: { zh: '流理台：水槽、瀝水籃、碗盤架與冷凍櫃', ja: '流し台：シンク、水切りかご、食器ラックと冷凍庫', en: 'The sink: basin, draining basket, dish racks and freezer' } },
  // (item 1714, the owner's 「0為倉庫」: the stock room behind its noren, its shelves of stock, the rice sacks and the stocker at work: the
  // tenth view, key 0 (the owner's eyes moved to the key left of 1, in the top-down view's stead); framed from over its noren's side, high,
  // into the room's middle (its noren hangs at its doorway's top, the room behind the drink fridges: aimed 2.8 in and 1.3 along from it,
  // 2.3 down to its floor): its cartons, the cloths on their hooks, the crates (tests/e2e/_store1714b.mjs, outside git: six framings tried))
  // (item 1820: a metre nearer the doorway and a third further back (its shift was -2.8, -1.3, its way back 4.2 and 4.2 up): the water bottles'
  // rack stands on the floor by the doorway now, its foot off the picture's lower edge before; its shelf of spare candles too)
  { id: 'store', zh: '倉庫', ja: '倉庫', en: 'Stockroom', anchor: 'look-store', shift: [-2.21, -0.49], aimUp: -2.3, from: [0.6, 0.8], back: 5.46, up: 5.46, fov: 38,
    about: { zh: '倉庫：貨架上的庫存、米袋，倉儲在這裡補貨', ja: '倉庫：棚の在庫と米袋、在庫係がここで補充する', en: 'The stockroom: stock on its shelves, rice sacks, where the stocker restocks' } },
  // (item 1714, the owner's 「換成老闆視角」 at the top-down view's line in the eye's list: the owner's on the key left of 1 (`), the
  // top-down view (item 181) gone from the list; item 1950, 「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」: from behind him, it was his eyes)
  { id: 'boss', zh: '老闆', ja: '店主', en: 'Owner', anchor: 'BossFollow', follow: true,
    about: { zh: '跟在老闆背後，上二樓也跟著：W／A／S／D 往畫面裡走、空白鍵跳，拖曳繞著看，滾輪拉到最近是他的眼睛', ja: '店主を後ろから、二階へも：W／A／S／D で画面の向きに歩き、スペースでジャンプ。ドラッグで見回し、ホイールで寄り切ると店主の目線',
      en: 'Behind the owner, upstairs too: W/A/S/D walk him by the picture, Space jumps; drag to look round him, the wheel all the way in is his own eyes' } },
  // (the staff room upstairs (item 325, the owner's, 2026-11-18: 「捏個2F小房間，會切換場景，可以上樓去」): up the stair behind the staff
  // door, a scene of its own (shops/grill/DormRoom), seen from its open front as a doll's house is)
  { id: 'upstairs', zh: '二樓', ja: '二階', en: 'Upstairs', anchor: 'look-dorm', back: 11, up: 6.2, faceOn: true, fov: 40, lazy: true,
    about: { zh: '二樓員工休息室兼宿舍：老闆與二廚住這裡，員工休息時上來喝茶', ja: '二階の休憩室兼寮：店主と二番手が住み、スタッフが休憩に上がる',
      en: 'The staff room upstairs: the owner and the sous chef live here; the crew come up for a break' } },
  // (item 1976, the owner's 「將垃圾桶往後院移動…並在後院追加路燈」: the yard behind the shop, seen from over the back lane: its key the one right of 0 (-))
  { id: 'yard', zh: '後院', ja: '裏庭', en: 'Back yard', anchor: 'look-yard', back: 17, up: 6.8, aimUp: 0.8, faceOn: true, fov: 35, alone: true, sight: 8,
    about: { zh: '後院：後門、垃圾桶與回收桶、公用路燈，倉儲從這裡倒垃圾', ja: '裏庭：裏口、ゴミ箱とリサイクル箱、公共の街灯。在庫係がここでゴミを出す', en: 'The yard behind: the back door, the bins, the town’s street lamp; where the stocker takes the rubbish out' } },
  // (item 1979: the beckoning cats' stand from before its cupboard's doors, the treasure chest behind them: none of the views above has them on the page)
  { id: 'cats', zh: '招財貓台', ja: '招き猫の台', en: 'Lucky cats', anchor: 'CatStand', aside: true, shift: [0.39, 0.53], aimUp: -0.42, from: [0.589, 0.808], back: 2.5, up: 1.35, fov: 38,
    about: { zh: '招財貓與底下的拉門，藏寶箱在裡面', ja: '招き猫と、その下の引き戸。中に宝箱', en: 'The beckoning cats, and the treasure chest behind the doors under them' } },
]
/** the key that brings each view up (its place in the list): 1 to 9, 0 the tenth (the stockroom, item 1714), ` the owner's eyes, - the back
 * yard (item 1976) */
export const viewKey = (i: number) => (VIEW_SPOTS[i]?.id === 'boss' ? '`' : VIEW_SPOTS[i]?.id === 'upstairs' ? '2F' : VIEW_SPOTS[i]?.id === 'yard' ? '-' : i === 9 ? '0' : String(i + 1))
/** the view a key brings up (its `key`, and its place on the keyboard `code`: ` and - by that, whatever the layout or an IME makes of them) */
export function viewOfKey(key: string, code: string): ViewId | undefined {
  if (code === 'Backquote') return 'boss'
  if (code === 'Minus' || code === 'NumpadSubtract') return 'yard'
  return /^[0-9]$/.test(key) ? VIEW_SPOTS[key === '0' ? 9 : +key - 1]?.id : undefined
}

export const viewName = (v: ViewSpot, lang: Lang) => (lang === 'ja' ? v.ja : lang === 'en' ? v.en : v.zh)

/** (item 1492) the shop's outline: the furthest any of it goes every way round, in the world's units: the plot's corners under its edging,
 * the walls' tops, the entrance's eaves and its roof's ridge, the barrel by the plot's front, the staff door's frame. Measured with the shop
 * closed by day (tests/e2e/_fit1492.mjs, outside git: every vertex drawn, the furthest along 936 directions round, of any two within 10 cm
 * one kept): what the free view has all of in its stage. (Item 1976, the owner's 「門前與門後的深度須拉高」: the ground run out 1.0 further before the
 * shop and 1.35 behind it (game/world/yard's DEEPER, the floor's units), its corners moved with it; and the street lamp's pole's top out in the
 * yard's corner) */
export const SHOP_OUTLINE: readonly (readonly [number, number, number])[] = [
  [15.294, -1.864, -2.366], [14.146, -1.861, -1.258], [-6.298, -1.861, 13.634], [-6.605, -1.864, 13.585], [-15.514, -1.864, 1.355],
  [6.385, -1.864, -14.596], [-6.231, 4.46, 12.944], [-2.598, 2.51, 9.493], [-4.15, 2.369, 10.549], [-7.215, 2.435, 6.375], [3.36, 4.129, -10.532],
  [5.488, 3.532, -10.097], [5.606, 3.532, -9.936], [9.883, 1.04, 0.433], [-11.258, 2.435, 0.142], [4.501, 2.834, -11.358],
  [10.84, 1.04, -0.849], [-2.142, 2.51, 9.161], [3.037, 4.129, -10.297], [5.245, 4.392, -7.783], [5.117, 4.392, -7.624],
  [-9.558, 2.723, -0.512],
]
/** (item 1758, the owner's 「整個模型的 Center Pointer 應為正中間」「這樣模型在轉才不會有偏差」, again 「pointer center 要在正中心，我在旋轉才不會偏移太多」
 * with a red cross from straight above, in the middle of all of it: the plot out back, the shelves, the entrance's eaves) the middle across
 * and along of the box round `points`, on the box's foot (its lowest point's height) */
export function footMiddle(points: readonly (readonly [number, number, number])[]): [number, number, number] {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (const p of points) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]) }
  return [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
}
/** (item 1758) how far under the plot's ground the shop's middle is (m): the owner's cross, drawn from straight above, says only where it is
 * across and along. The free view looks down on the shop at 38 degrees, the plot's nearer half drawn bigger than its further one, and the
 * middle of the picture is under the cross 1.5 m under the ground: with the middle there the overview has all of the shop in standing 35.73
 * off at 1600x900, the shop drawn as big as item 1515's framing had it at 34.73 (99.8% as tall, 1.8% wider). On the ground, it stood 38.79
 * off, the shop 9% smaller; at the box's middle up and down (3.1 m over the ground), 45.2, a quarter smaller, its top third empty.
 * (Item 1976: with the ground run out before and behind the shop, 2.5 under it: 39.50 off with the pole and the yard in, the shop drawn 90% of
 * the size it was; at 1.5, 41.41 off, 85%) */
export const MIDDLE_UNDER = 2.5
/** (item 1758) the whole shop's middle, as the views turn round it: its outline's box's (SHOP_OUTLINE's) middle across and along, MIDDLE_UNDER
 * under the box's foot (the plot's ground). Seen from straight above it's the cross; the free view turns round it,
 * held where scene/interact/shopFrame's rule has it (item 1809: the shop's outline as far from the one side as the other) (app/Scene) */
export const SHOP_MIDDLE: [number, number, number] = (() => {
  const [x, y, z] = footMiddle(SHOP_OUTLINE)
  return [x, y - MIDDLE_UNDER, z]
})()
/** (item 1758) the shop's floor (m): its boards' and, under the cross, the kitchen's, at 0 (the genkan's stone a step under them), 3.36
 * over the shop's middle. Brought in or turned low, the free view's camera is kept over it as it was with the middle on it (app/Scene,
 * scene/interact/orbitGuard's nearOver): kept over the plot's ground instead (1.86 under the floor), the wheel all the way in on the
 * overview stood it 0.75 under the boards, the picture their underside */
export const SHOP_FLOOR_Y = 0
/** (item 1758) and where it is, from above: its middle, how far round it's turned (the plot's edges' way, SHOP_OUTLINE's corners), half its
 * length either way, out to the walls' (their tops in SHOP_OUTLINE) and the entrance's front: past it the street and the yard, no floor over them */
export const SHOP_FLOOR = { x: -0.38, z: 0.04, turn: 0.941, half: [6.34, 9.26] } as const
/** the room the free view leaves round the shop: shares of the stage's half width either side, and of its half height above (the shop's
 * sign over the top left corner) and below (item 1515: 6% below, as the owner's picture has it); and the shop a hair left of the middle,
 * 2.4% of the half width (item 1515: as in the owner's picture, set by hand, 23 px at 1920; dead in the middle the two laid over each other
 * matched 0.90, so, 0.97; since item 1758 the free view holds the shop's own middle, SHOP_MIDDLE, dead in the middle instead, since item 1809
 * the shop's outline, and this lean isn't used there) */
export const FREE_ROOM = { side: 0.04, top: 0.1, bottom: 0.06, lean: 0.024 }
