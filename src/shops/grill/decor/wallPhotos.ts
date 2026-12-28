// The wall by the way in where the shop's visitors have left their mark (item 295): where every piece of it stands, and the one canvas its boards are drawn
// on: the cork, the tapes and the pins painted here, the photographs and the signed boards drawn onto it from their files (item 1880: wallPics; what's come
// since, and the cork board's notes, have pictures of their own, item 1925). Everyone and every name in them made up.
import { drawWallPic, NOTE_PX, NOTES, OPENING_WORDS, VISITOR_EDGES, VISITORS, WALL_PICS, type WallFile } from './wallPics'

/** a soft colour a little lighter (k > 0) or darker (k < 0) */
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`
}

/**
 * The corner by the way in where the shop's visitors have left their mark (item 295, the owner's, 2026-11-17: 「靠近玄關的門處牆壁會有些美食家
 * 的簽名及留言板+照片」), all made up. Every piece its own (item 402, the owner's 「物件要拆細、拆散 然後再group」). Laid out to a design (item 409,
 * the owner's 「玄關門口的塗鴉簽名牆太亂了，還是拿掉，至於簽名板可以留 但要用有設計感的方式編排」「簽名板太像了」, after item 406's collage:
 * everything taped up at its own slant, the plaster scribbled over all round it): a slim display ledge across the middle, the four Japanese
 * boards standing on it leaning back on the wall, tallest at the far end and stepping down toward the door; the two framed photographs
 * over it, each over the board under it, their tops and feet in line; the three Western ones (a black card, a polaroid, a wooden board) in a
 * column by the door on one line down, the board's top in line with the ledge's; the cork board with its notes under the shrine's shelf
 * (item 616; it was under the ledge, in its middle); nothing at a slant, the gaps alike. Seven boards no two alike (SIGN_PICS). Every piece's picture on one canvas (WALL_SIGNS'
 * places on it), for the pieces that carry them
 * (DiningRoom's WallSigns, each piece movable on its own, all one group). Its millimetres a unit.
 */
type Rect = [number, number, number, number]
/** the wall signs' canvas over WALL_SIGNS.size (its pixels per place) */
export const SIGNS_PX = 2
export const WALL_SIGNS = {
  /** the cork board: its frame and its cork (its notes are pieces of their own); 60 by 33 (item 413, the owner's 「這有點看不懂，可以豐富一點」:
   * 42 by 30 held seven) */
  board: [0, 0, 600, 330] as Rect,
  photos: [[0, 332, 200, 150], [204, 332, 200, 150]] as Rect[],
  /** the seven signed pieces, SIGN_PICS' order: the shikishi, the round one, the black card, the polaroid, the wooden board, the little
   * gold shikishi, the tanzaku */
  signs: [[664, 0, 220, 245], [408, 332, 180, 180], [592, 332, 170, 120], [888, 154, 92, 110], [766, 332, 190, 120], [888, 0, 136, 150],
    [604, 0, 56, 320]] as Rect[],
  /** swatches: the frames' and the ledge's dark wood, the cards' white edge, the shikishi's gold, the black card's edge, the wooden board's
   * hinoki; the pins' heads (red, blue, green, yellow), each with its shine; washi tapes (pink with dots, mint with stripes, yellow, blue
   * checks) */
  wood: [664, 276, 20, 20] as Rect, card: [688, 276, 20, 20] as Rect, gold: [712, 276, 20, 20] as Rect, black: [736, 276, 20, 20] as Rect,
  hinoki: [760, 276, 20, 20] as Rect,
  /** (item 1880) the nails' and the card's pins' brass (a pin's head, its shine), the cord's hemp */
  brass: [784, 276, 20, 20] as Rect, cord: [808, 276, 20, 20] as Rect,
  pins: [[986, 154, 36, 36], [986, 194, 36, 36], [986, 234, 36, 36], [986, 274, 36, 36]] as Rect[],
  tapes: [[664, 250, 60, 20], [728, 250, 60, 20], [792, 250, 60, 20], [888, 270, 60, 20]] as Rect[],
  /** (item 1925: half as tall as it was: the notes were on it) */
  size: [1024, 512] as [number, number],
}
/** (item 1880) the signed boards' pictures (wallPics' WALL_PICS), WALL_SIGNS.signs' order: 黒川, who writes about grilled fish (a heavy brush); さくら, at her
 * hundredth grill (a slim one, an ink fish); 健 and 結衣, a couple who eat their way round (gold paint pen); 小雨's polaroid; 阿翔, a regular (a fat
 * marker, a fish); 美咲 up from Osaka (a pink pen); 青嵐, who writes haiku. All made up */
const SIGN_PICS = ['shikishi', 'round', 'black', 'polaroid', 'wood', 'gold', 'tanzaku'] as const
/** how a piece is held up: washi tape over its two top corners (`tape`), one strip over its top (`tape1`), or nothing seen (it hangs); (item 1880) a brass pin in each top
 * corner (`pins`), a nail over its middle its ring hangs on (`nail`), or a nail its cord goes over (`cord`); (item 1925) one coloured pushpin through its top
 * (`pin`: `tape` which colour, WALL_SIGNS.pins) */
export type Hold = 'tape' | 'tape1' | 'pins' | 'nail' | 'cord' | 'pin'
/** a piece on the wall: where its middle is (back from the wall's end at the door, up from the floor; metres), how thick, its slant (degrees,
 * + turning its top toward the door), how far over what's under it (layer: 3 mm each), its picture (its size: a millimetre a unit), its edges'
 * picture, how it's held and which tape; `lean`: it stands on the ledge (WALL_LEDGE) leaning back on the wall, its foot against the ledge's
 * lip (its `up` not its own then); `round`: a disc, its picture's square's circle */
// (`wall`, item 1112: its place along the wall is the wall's own, not drawn in toward the door with the rest (the cork board, under the
// shrine's shelf): dining/wallSigns' alongOf)
export type WallPiece = { id: string; label: string; back: number; up: number; t: number; tilt: number; layer: number
  rect: Rect; edge: Rect; hold?: Hold; tape?: number; lean?: boolean; round?: boolean; wall?: boolean
  /** (item 1206) its size on the wall (millimetres) where it's not its picture's: the picture drawn over it */
  size?: [number, number]
  /** (item 1880) a framed photograph: its frame's rail and the mount inside it (millimetres), stood off the picture's own flat */
  frame?: [number, number]
  /** (item 1925) its picture and its edges on visitors.webp, not the signs' canvas (`rect` and `edge` in that sheet's millimetres then: VISITOR_MM); `curl` how
   * far (mm) its foot has come off the wall, a thin paper held by its top corners; `gloss` laminated, a sheen over it as the photographs' glass; `stuck` on
   * the plaster itself: no gap behind it, no shade; `tip` what the pointer says over it, its name and a line on it */
  sheet?: 'visitors'; curl?: number; gloss?: boolean; stuck?: boolean; tip?: [title: string, hint: string] }
/** (item 1925) a place on visitors.webp in millimetres (it's two pixels a millimetre), its edge's too */
const VISITOR_MM = 2
const visitor = (name: keyof typeof VISITORS, edge: keyof typeof VISITOR_EDGES): Pick<WallPiece, 'rect' | 'edge' | 'sheet'> =>
  ({ rect: VISITORS[name].map((v) => v / VISITOR_MM) as Rect, edge: VISITOR_EDGES[edge].map((v) => v / VISITOR_MM) as Rect, sheet: 'visitors' })
/** the display ledge (item 409): a slim shelf of the frames' dark wood, `deep` out from the wall, `thick`, its lip along its front `lip`
 * thick and `lipUp` over its top; from `back0` to `back1` back, its top `up` */
// (item 792, the owner's 「薄一點」: its front 3 cm tall (the shelf 18 mm, the lip 12 mm over it) read as a heavy dark beam under the boards;
// the shelf 10 mm, the lip 7 mm thick and 8 mm over it: 1.8 cm)
export const WALL_LEDGE = { id: 'sign-ledge', label: '展示層架', back0: 0.52, back1: 1.24, up: 1.3, deep: 0.045, thick: 0.01, lip: 0.007, lipUp: 0.008 }
/** the design (item 409): on the ledge, 3.5 cm apart, the tanzaku (its top at 1.62), the shikishi (1.55), the round one (1.48) and the
 * little gold one (1.45); the photographs over the shikishi and the round one, centred on them, 1.585 to 1.735; the column by the door (its
 * middle 0.40 back) the black card (its foot on the photographs' line), the polaroid and the wooden board (its top on the ledge's line); the
 * cork board under the shrine's shelf, between its brackets, 1.035 to 1.365 (item 616). Clear of the light switches (back 1.20 to 1.41, up 1.05 to 1.19), the shrine's shelf
 * (back 1.27 on, up 1.46 on), the exit sign (back 0.42 to 0.82, up 1.8 on) and the doorway (0.26 back) */
// (item 1880: each where he put it, the photographs on their nails, the wooden slip by a cord, the black card on two brass pins, the polaroid under a strip of
// tape; item 2036: all of them true, no slant (they hung a degree off))
export const WALL_PIECES: WallPiece[] = [
  // (item 616, the owner's 「留言板移駕到紅框區。」: under the shrine's shelf, its middle under the shrine's (back 1.98, its 1.48 to 2.49), its top
  // 10 cm under the shelf's foot (up 1.46): 0.30 clear of the light switches (1.41), well over the bench under it (0.38); it was under the
  // ledge, 0.88 back, 1.1 up)
  // (item 1206, the owner's 「留言板要大張一些，內容要豐富、趣味點」: 69 by 38, as big as it goes where he hung it (between the outing photo and the
  // signed board's ledge, over the light switches, under the exit sign: a couple of centimetres clear of each), its picture drawn over it)
  { id: 'sign-cork', label: '軟木留言板', tip: ['【留言板】', '來過的客人都能貼一張'], back: 1.984, up: 1.2, t: 0.02, tilt: 0, layer: 0, rect: WALL_SIGNS.board, edge: WALL_SIGNS.wood, wall: true, size: [690, 380] },
  // (item 1314, the owner's 「這些都移動後，然後 Reset」 with his panel's numbers (object space: X along the wall, + toward the door; Y up):
  // the two photographs off the ledge to beyond its far end, one over the other (the opening's 1.9 cm under the celebrity's), the polaroid
  // beside them, the black card and the wooden board in the column by the door changed round (the board over, 2 cm between); they were the
  // photographs over the shikishi and the round one at 1.66, the column the black card 1.645, the polaroid 1.435, the board 1.24)
  { id: 'sign-photo0', label: '合照（名人來店）', tip: ['【合照】歌手 Shiro', '唱完來吃宵夜，簽在照片上'], back: 1.584, up: 1.233, t: 0.012, tilt: 0, layer: 0, rect: WALL_SIGNS.photos[0], edge: WALL_SIGNS.wood, frame: [6, 5], hold: 'nail' },
  { id: 'sign-photo1', label: '合照（開店紀念）', tip: ['【合照】開店紀念', '老闆開店那天，在店門口拍的'], back: 1.584, up: 1.402, t: 0.012, tilt: 0, layer: 0, rect: WALL_SIGNS.photos[1], edge: WALL_SIGNS.wood, frame: [6, 5], hold: 'nail' },
  { id: 'sign-card1', label: '簽名色紙（黒川）', tip: ['【色紙】黒川', '專寫烤魚的作家，吃完當場寫的'], back: 1.027, up: 0, t: 0.004, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[0], edge: WALL_SIGNS.gold, lean: true },
  { id: 'sign-card2', label: '圓色紙（さくら）', tip: ['【圓色紙】さくら', '美食家，這裡是她吃的第一百家'], back: 0.792, up: 0, t: 0.005, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[1], edge: WALL_SIGNS.gold, lean: true, round: true },
  { id: 'sign-card3', label: '黑卡金字（健與結衣）', tip: ['【黑卡】健與結衣', '做美食節目的夫妻，開店百日那天送來的'], back: 0.4, up: 1.37, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[2], edge: WALL_SIGNS.black, hold: 'pins' },
  { id: 'sign-card4', label: '拍立得（林小雨）', tip: ['【拍立得】林小雨', '客人送的，好吃到想哭的那一晚'], back: 1.412, up: 1.387, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[3], edge: WALL_SIGNS.card, hold: 'tape1', tape: 1 },
  { id: 'sign-card5', label: '木牌（阿翔）', tip: ['【木札】阿翔', '常客送的，木板也是自己刨的'], back: 0.393, up: 1.51, t: 0.008, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[4], edge: WALL_SIGNS.hinoki, hold: 'cord' },
  { id: 'sign-card6', label: '金箔小色紙（美咲）', tip: ['【金箔色紙】美咲', '大阪出身的女演員，說會再來'], back: 0.599, up: 0, t: 0.003, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[5], edge: WALL_SIGNS.gold, lean: true },
  { id: 'sign-card7', label: '短冊（青嵐）', tip: ['【短冊】青嵐', '俳人，等烤串時寫下的一句'], back: 1.2, up: 0, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[6], edge: WALL_SIGNS.gold, lean: true },
  // (item 1925, the owner's 「簽名牆還有不少AI感，再調整一下，再豐富一些無訪」: seven boards signed alike read as made in one go. Eight things of other kinds
  // round them, what a grill's wall really gathers, the cartoon under the black card, the full-house envelope between the haiku slip and the instant photo;
  // those the owner placed left where he put them. Item 2036, his 「簽名牆那個整體要符合邏輯，且簽名要正式、好看!」: in one row over the boards and the photographs,
  // their tops in a line (1.73), 7 cm between any two (they hung in a loose one, each a degree or three off true), the mat over the column by the door)
  { id: 'sign-tegata', label: '手形色紙（鯖ノ海）', tip: ['【手形】鯖ノ海', '相撲力士的手，比菜單還大'], back: 1.585, up: 1.623, t: 0.004, tilt: 0, layer: 0, ...visitor('tegata', 'gold'), hold: 'nail' },
  { id: 'sign-player', label: '簽名色紙（17 號）', tip: ['【色紙】Riky（17 號）', '投手，贏球那晚來的'], back: 1.335, up: 1.635, t: 0.004, tilt: 0, layer: 0, ...visitor('player', 'gold'), hold: 'tape', tape: 2 },
  { id: 'sign-sticker', label: '節目貼紙（飢情大探索）', tip: ['【貼紙】飢情大探索', '電視節目播出後，寄來的推薦貼紙'], back: 1.136, up: 1.685, t: 0.0006, tilt: 0, layer: 0, ...visitor('sticker', 'film'), round: true, stuck: true },
  { id: 'sign-gyotaku', label: '魚拓（真鯛）', tip: ['【魚拓】真鯛', '老闆在明石釣的，一尺七寸'], back: 0.872, up: 1.665, t: 0.001, tilt: 0, layer: 0, ...visitor('gyotaku', 'white'), hold: 'pins', curl: 7 },
  { id: 'sign-page', label: '雜誌剪報（巷食）', tip: ['【雜誌】巷食', '雜誌社寄來的，有一頁介紹這間店'], back: 0.585, up: 1.642, t: 0.0012, tilt: 0, layer: 0, ...visitor('page', 'film'), hold: 'pins', gloss: true },
  { id: 'sign-mat', label: '杯墊（Marco）', tip: ['【杯墊】Marco', '拿坡里的客人送的，原子筆寫的'], back: 0.4, up: 1.6825, t: 0.0016, tilt: 0, layer: 0, ...visitor('mat', 'board'), round: true, hold: 'pin', tape: 1 },
  { id: 'sign-cartoon', label: '漫畫像（老闆）', tip: ['【漫畫像】老闆', '漫畫家墨魚，喝到一半畫的'], back: 0.4, up: 1.195, t: 0.004, tilt: 0, layer: 0, ...visitor('cartoon', 'gold'), hold: 'tape1', tape: 3 },
  { id: 'sign-pouch', label: '大入袋', tip: ['【大入袋】', '第一次客滿那晚，老闆發給大家的'], back: 1.297, up: 1.387, t: 0.0014, tilt: 0, layer: 0, ...visitor('pouch', 'red'), hold: 'pin', tape: 3 },
]
/**
 * (item 1112, the owner's 「玄關的簽名刊版調整一下」) How far along the wall from its end at the door the signed pieces reach, in their own
 * units (their ledge, the photographs, the boards and the column by the door; the cork board apart, under the shrine's shelf, whose stretch is
 * clear already): no picture's hung over that stretch (DiningRoom). Item 1096 drew the shrine's shelf ROOM_K the size and the stretch kept
 * clear round it narrower; a place by it came free, and the wave print hung over the photographs and the boards on the ledge
 */
/**
 * Item 1175 (the owner's 「留言版與簽名版，放大 1.15 然後 Reset」): the signed board (its ledge, the photographs, the cards: the editor's
 * grp-signboard) and the cork board with its notes (grp-corkboard) each drawn SIGNS_GROW times as big, every piece, gap, pin and tape with
 * them, as the editor's size on a group would (dining/wallSigns' WallSigns): the signed board about SIGNS_PIVOT, the middle of its height at
 * its end by the way in (its gap to the door's frame kept, it grows along the ledge away from the door: its top 20 cm under the frieze's
 * rail still, the exit sign's glow over its photographs' top edge a little more); the cork board about its own middle (under the shrine's
 * shelf, clear of the shelf's brackets either side, 17 cm under their feet)
 */
export const SIGNS_GROW = 1.15
const SIGNED = WALL_PIECES.filter((p) => !p.wall)
/** the point the signed board grows about: back from the wall's end as its nearest piece to the door (the wooden board's edge), up the
 * middle of its height (the board's foot to the photographs' tops) as the pieces stood for item 1175; item 1314 kept it there: worked out
 * from the pieces as the owner moved five of them by hand, it went with them (to 0.298 back, 1.389 up), and the whole board, grown about
 * it, stood 1 cm higher than he set it */
export const SIGNS_PIVOT = { back: 0.305, up: 1.4575 }
export const SIGNS_REACH = SIGNS_PIVOT.back + (Math.max(WALL_LEDGE.back1, ...SIGNED.map((p) => p.back + p.rect[2] / 2000)) - SIGNS_PIVOT.back) * SIGNS_GROW
/** the notes pinned on the cork board (item 402: each a piece of its own): about the board's middle (along it, + toward the door; up) (its
 * size its picture's, `noteSize`), its slant (radians, as the picture turns: + clockwise to the eye), its pins about its middle (along, up, which colour), the
 * yellow one's corner curling up off the board; `layer` how many papers' thickness over the cork (one lying a little over another); `tip` what the pointer
 * says over it (item 1925). What's written on each and by whose hand: blender/wallnotes.py.
 * Item 413 (the owner's 「這有點看不懂，可以豐富一點」, over the seven: a crude fish, a cake a box, a night photo a dark blur, the till slip cut
 * off at the frame, nothing saying what the board was): the board 60 by 33, its heading at the top (客人的話), eleven cards none over another's
 * words: three photographs plain to read (the grilled fish on its plate, a table of colleagues raising their beers, the shop at night, its
 * lantern lit), the guests' notes (thanks with the fish drawn properly, the boss is handsome, a birthday with its cake, a child's crayon
 * drawing of the boss with a fish, a note in English, the saba circled on a till slip) and a stamp card */
// (item 1206, the owner's 「內容要豐富、趣味點」: re-laid over the board grown to 69 by 38 (its cork ±0.321 by ±0.168 from its middle), five more
// among them: the stray cat sat on the doorstep (a regular, the guests say), lost and found, the boss's motto in the staff's hand, a guest's
// fortune slip (大吉) pinned up for luck, and a joke: wanted, a taster (cats only); a few lying a little over their neighbours, as on any
// board; the heading 留言板 now, the shop's notices on it too)
// (item 1215, the owner's 「不疊再一起」: laid again with none over another, each clear of its neighbours by half a centimetre or more and of
// the cork's edge, so the board's notes are each read whole)
type CorkNote = { id: string; pic: keyof typeof NOTES; label: string; tip: [title: string, hint: string]; dz: number; dy: number; rot: number; pins: [number, number, number][]
  curl?: boolean; layer?: number }
export const CORK_NOTES = [
  { id: 'cork-thanks', pic: 'thanks', tip: ['【便利貼】謝謝招待', '每個星期五都來的上班族'], label: '便利貼（黃）', dz: -0.132, dy: 0.068, rot: -0.012, pins: [[-0.039, 0.035, 0]], curl: true },
  { id: 'cork-boss', pic: 'boss', tip: ['【便利貼】老闆好帥', '後面兩桌也跟著加一'], label: '便利貼（粉紅）', dz: -0.135, dy: -0.027, rot: 0.013, pins: [[0.035, 0.031, 1]] },
  { id: 'cork-fish', pic: 'fish', tip: ['【拍立得】烤魚', '上桌先拍，再動筷子'], label: '烤魚的照片', dz: 0.027, dy: 0.048, rot: -0.009, pins: [[0, 0.05, 2]] },
  { id: 'cork-toast', pic: 'toast', tip: ['【拍立得】同事聚餐', '加班後的第一杯'], label: '合照（乾杯）', dz: -0.258, dy: 0.116, rot: -0.01, pins: [[0, 0.044, 3]] },
  { id: 'cork-night', pic: 'night', tip: ['【照片】夜裡的店', '住對面的鄰居拍的'], label: '店面夜景的照片', dz: 0.262, dy: 0.119, rot: 0.008, pins: [[-0.054, 0.04, 2], [0.054, 0.04, 0]] },
  { id: 'cork-crayon', pic: 'crayon', tip: ['【蠟筆畫】老闆與魚', '小晴畫的，五歲'], label: '小朋友的畫', dz: -0.262, dy: -0.11, rot: 0.008, pins: [[-0.055, 0.04, 1], [0.055, 0.04, 3]] },
  { id: 'cork-english', pic: 'english', tip: ['【留言卡】Tom', '沒趕上末班車，他說值得'], label: '英文留言卡', dz: -0.02, dy: -0.06, rot: 0.008, pins: [[-0.047, 0.029, 1]], layer: 1 },
  { id: 'cork-bday', pic: 'bday', tip: ['【卡片】生日快樂', '小翔在這裡過六歲生日'], label: '牛皮紙卡片', dz: -0.13, dy: -0.125, rot: -0.01, pins: [[0.038, 0.04, 0]] },
  { id: 'cork-saba', pic: 'saba', tip: ['【小票】鹽烤鯖魚套餐', '客人自己圈起來：必點'], label: '收銀小票', dz: 0.27, dy: -0.115, rot: 0.015, pins: [[-0.027, 0.036, 1]], layer: 1 },
  { id: 'cork-stamps', pic: 'stamps', tip: ['【集點卡】阿翔', '再三點就換烤飯糰'], label: '集點卡', dz: -0.025, dy: -0.14, rot: -0.007, pins: [[-0.043, 0.023, 2]] },
  { id: 'cork-title', pic: 'title', tip: ['【留言板】', '來過的客人都能貼一張'], label: '留言板標題', dz: -0.04, dy: 0.143, rot: -0.004, pins: [] },
  { id: 'cork-cat', pic: 'cat', tip: ['【拍立得】門口的貓', '每晚打烊前來坐一下'], label: '門口野貓的照片', dz: 0.13, dy: 0.1, rot: 0.01, pins: [[0, 0.046, 3]] },
  { id: 'cork-lost', pic: 'lost', tip: ['【失物招領】', '雨傘領回了，手套還在等'], label: '失物招領', dz: 0.13, dy: 0.003, rot: -0.007, pins: [[-0.04, 0.03, 0], [0.04, 0.03, 2]] },
  { id: 'cork-motto', pic: 'motto', tip: ['【老闆語錄】', '員工在數他今天說了幾次'], label: '老闆語錄', dz: -0.264, dy: 0.02, rot: 0.006, pins: [[0, 0.028, 1]] },
  { id: 'cork-omikuji', pic: 'omikuji', tip: ['【御神籤】大吉', '客人抽到，釘在這裡分福氣'], label: '大吉籤', dz: -0.053, dy: 0.04, rot: 0.018, pins: [[0, 0.048, 0]], layer: 1 },
  { id: 'cork-wanted', pic: 'wanted', tip: ['【徵人】試吃員', '限貓，已經有一隻蓋了掌印'], label: '徵人啟事（限貓）', dz: 0.255, dy: 0.015, rot: 0.009, pins: [[0.038, 0.03, 3]], layer: 2 },
] as CorkNote[]
/** a note's size (millimetres): its picture's */
export const noteSize = (n: CorkNote): [number, number] => { const [, , w, h] = NOTES[n.pic]; return [w / NOTE_PX, h / NOTE_PX] }
/** (item 2034) a piece's own picture (its file, its place there in pixels, in a page's Chinese or not) and what's said of it: for the card that shows it hung */
export function pieceShown(id: string, zh: boolean): { file: WallFile; at: Rect; round: boolean; tip: [title: string, hint: string] } | null {
  const n = CORK_NOTES.find((x) => x.id === id)
  if (n) return { file: zh ? 'notes' : 'notesJa', at: NOTES[n.pic], round: false, tip: n.tip }
  const p = WALL_PIECES.find((x) => x.id === id)
  if (!p?.tip || p.wall) return null
  if (p.sheet) return { file: 'visitors', at: p.rect.map((v) => v * VISITOR_MM) as Rect, round: !!p.round, tip: p.tip }
  const k = WALL_SIGNS.signs.indexOf(p.rect), name = k >= 0 ? SIGN_PICS[k] : p.rect === WALL_SIGNS.photos[0] ? 'celebrity' : 'opening'
  return { file: 'pieces', at: WALL_PICS[name], round: !!p.round, tip: p.tip }
}
/** (item 1925) a granule of cork: a chip of it, five to seven corners, no two alike */
function granule(g: CanvasRenderingContext2D, x: number, y: number, r: number, rnd: () => number) {
  const n = 5 + Math.floor(rnd() * 3), a0 = rnd() * 7, flat = 0.6 + rnd() * 0.4, t = rnd() * 7, c = Math.cos(t), s = Math.sin(t)
  g.beginPath()
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2, q = r * (0.75 + rnd() * 0.45), u = Math.cos(a) * q, v = Math.sin(a) * q * flat
    g.lineTo(x + u * c - v * s, y + u * s + v * c)
  }
  g.closePath(); g.fill()
}
/** (item 1925) cork as a board's is, granules pressed together, each its own shape and shade (it was a ground scattered with little squares, which showed close
 * to): a tile that meets itself, made once */
let CORK: HTMLCanvasElement | null = null
function corkTile() {
  if (CORK) return CORK
  const N = 256, n = 56, c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!, tones = ['#bf915c', '#b88a54', '#c69a66', '#b0824e', '#cda271', '#a87945', '#d4ad7e']
  let r = 11
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647), over = (v: number) => (v < 6 ? [0, N] : v > N - 6 ? [0, -N] : [0])
  g.fillStyle = '#a2723f'; g.fillRect(0, 0, N, N)
  for (let k = 0; k < n * n; k++) {
    const x = ((k % n) + rnd()) * (N / n), y = (Math.floor(k / n) + rnd()) * (N / n), R = 1.8 + rnd() * 2, was = r
    g.fillStyle = tones[Math.floor(rnd() ** 1.4 * tones.length)]
    for (const dx of over(x)) for (const dy of over(y)) { r = was; granule(g, x + dx, y + dy, R, rnd) }
  }
  return (CORK = c)
}
/** the canvas painted: the swatches, the tapes, the pins' heads, the cork, and the pictures off their file (the opening's print in the page's language) */
export function paintWallSigns(g: CanvasRenderingContext2D, zh: boolean) {
  const [W, H] = WALL_SIGNS.size
  // (painted at twice its places' pixels (item 356: close to, it blurred): the canvas is WALL_SIGNS.size times SIGNS_PX)
  g.setTransform(SIGNS_PX, 0, 0, SIGNS_PX, 0, 0)
  g.clearRect(0, 0, W, H)
  g.fillStyle = '#3a2416'; g.fillRect(...WALL_SIGNS.wood)
  g.fillStyle = '#e4e2dc'; g.fillRect(...WALL_SIGNS.card)
  g.fillStyle = '#c9a24a'; g.fillRect(...WALL_SIGNS.gold)
  g.fillStyle = '#151518'; g.fillRect(...WALL_SIGNS.black)
  g.fillStyle = '#d9bf8f'; g.fillRect(...WALL_SIGNS.hinoki)
  {
    const [x, y, w, h] = WALL_SIGNS.brass, b = g.createRadialGradient(x + w * 0.36, y + h * 0.34, 0.5, x + w / 2, y + h / 2, w * 0.62)
    b.addColorStop(0, '#fff3c8'); b.addColorStop(0.35, '#d8ac52'); b.addColorStop(1, '#7a5620')
    g.fillStyle = b; g.fillRect(x, y, w, h)
  }
  g.fillStyle = '#a98a5c'; g.fillRect(...WALL_SIGNS.cord)
  // (a pushpin's head as the eye meets it: its colour, a shine up to the left, darker to its edge; laid over each pin's top)
  ;['#d23a2a', '#2a5ad2', '#2aa04a', '#e0a020'].forEach((col, k) => {
    const [x, y, w, h] = WALL_SIGNS.pins[k], cx = x + w / 2, cy = y + h / 2, r = w / 2
    const hg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.06, cx, cy, r)
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.28, col); hg.addColorStop(1, shade(col, -0.45))
    g.fillStyle = hg; g.fillRect(x, y, w, h)
  })
  // (washi tape: the paper's colour and its pattern)
  const tape = ([x, y, w, h]: Rect, base: string, draw: (x: number, y: number, w: number, h: number) => void) => {
    g.fillStyle = base; g.fillRect(x, y, w, h)
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(x, y, w, h); g.restore()
  }
  tape(WALL_SIGNS.tapes[0], '#f4bfcd', (x, y) => {
    g.fillStyle = '#fff2f6'
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + 3 + i * 7 + (j % 2) * 3.5, y + 4 + j * 6, 1.5, 0, Math.PI * 2); g.fill() }
  })
  tape(WALL_SIGNS.tapes[1], '#b8e2d0', (x, y, _w, h) => {
    g.fillStyle = '#e6f6ef'
    for (let i = -4; i < 14; i++) { g.beginPath(); g.moveTo(x + i * 6, y + h); g.lineTo(x + i * 6 + 3, y + h); g.lineTo(x + i * 6 + 3 + h, y); g.lineTo(x + i * 6 + h, y); g.fill() }
  })
  tape(WALL_SIGNS.tapes[2], '#f3dc84', (x, y, w, h) => { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + h * 0.36, w, h * 0.28) })
  tape(WALL_SIGNS.tapes[3], '#b6cdee', (x, y, w, h) => {
    g.fillStyle = '#dce8f8'
    for (let i = 0; i < w; i += 5) for (let j = 0; j < h; j += 5) if ((i / 5 + j / 5) % 2 === 0) g.fillRect(x + i, y + j, 5, 5)
  })
  // (the cork board (item 356, the owner's 「不OK」 over it: flat coloured squares each with a line and a squiggle, dots for pins, a lighthouse
  // postcard that had nothing to do with the shop): its frame's wood eased at the edge, the cork's grains of every size and shade; what's
  // pinned on it is pieces of its own now (item 402), each casting its own shadow)
  {
    const [x, y, w, h] = WALL_SIGNS.board
    let r = 5
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
    // (the frame: four rails of dark wood mitred at the corners, each with its grain along it, the top one catching the light; a lighter bevel inside)
    const B = 12, X = x + w, Y = y + h
    for (const [tone, level, P] of [['#472c19', true, [[x, y], [X, y], [X - B, y + B], [x + B, y + B]]], ['#36200f', true, [[x, Y], [X, Y], [X - B, Y - B], [x + B, Y - B]]],
      ['#3e2615', false, [[x, y], [x + B, y + B], [x + B, Y - B], [x, Y]]], ['#3a2313', false, [[X, y], [X - B, y + B], [X - B, Y - B], [X, Y]]]] as [string, boolean, number[][]][]) {
      g.save(); g.beginPath(); P.forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.clip()
      g.fillStyle = tone; g.fillRect(x, y, w, h)
      g.strokeStyle = 'rgba(160,110,70,0.3)'; g.lineWidth = 0.6
      const [a0, b0] = P[0], from = level ? (b0 === y ? y : Y - B) : a0 === x ? x : X - B, long = level ? w : h, start = level ? x : y
      for (let k = 0; k < 5; k++) {
        const at = from + 1.2 + k * 2.1 + rnd() * 0.9, d = () => at + (rnd() - 0.5) * 1.6
        g.beginPath()
        if (level) { g.moveTo(start, at); g.bezierCurveTo(start + long * 0.3, d(), start + long * 0.6, d(), start + long, at) } else { g.moveTo(at, start); g.bezierCurveTo(d(), start + long * 0.3, d(), start + long * 0.6, at, start + long) }
        g.stroke()
      }
      g.restore()
    }
    g.fillStyle = '#7a5232'; g.fillRect(x + 9, y + 9, w - 18, h - 18)
    g.fillStyle = '#2a180c'; g.fillRect(x + 11, y + 11, w - 22, h - 22)
    // (the cork: its granules (corkTile), a few dark and pale ones of no tile's, darker toward the frame; the holes of pins long gone)
    const cx0 = x + 12, cy0 = y + 12, cw = w - 24, ch = h - 24, cork = g.createPattern(corkTile(), 'repeat')!
    g.save(); g.beginPath(); g.rect(cx0, cy0, cw, ch); g.clip()
    g.setTransform(1, 0, 0, 1, cx0 * SIGNS_PX, cy0 * SIGNS_PX)
    g.fillStyle = cork; g.fillRect(0, 0, cw * SIGNS_PX, ch * SIGNS_PX)
    for (let k = 0; k < 220; k++) { g.fillStyle = k % 5 < 3 ? '#84592f' : '#dfbd8c'; granule(g, rnd() * cw * SIGNS_PX, rnd() * ch * SIGNS_PX, 1.6 + rnd() * 2.6, rnd) }
    g.restore()
    const cg = g.createRadialGradient(cx0 + cw / 2, cy0 + ch / 2, 40, cx0 + cw / 2, cy0 + ch / 2, cw * 0.62)
    cg.addColorStop(0, 'rgba(255,226,170,0.1)'); cg.addColorStop(0.5, 'rgba(90,52,20,0)'); cg.addColorStop(1, 'rgba(70,38,12,0.22)')
    g.fillStyle = cg; g.fillRect(cx0, cy0, cw, ch)
    g.fillStyle = 'rgba(60,36,16,0.55)'
    for (let k = 0; k < 22; k++) { g.beginPath(); g.arc(cx0 + 8 + rnd() * (cw - 16), cy0 + 8 + rnd() * (ch - 16), 0.9, 0, Math.PI * 2); g.fill() }
  }
  // (item 1880: the two framed photographs and the seven signed boards, off their file: decor/wallPics)
  const put = (name: Parameters<typeof drawWallPic>[1], [x, y, w, h]: Rect) => { if (!drawWallPic(g, name, x, y, w, h)) { g.fillStyle = '#b9ad97'; g.fillRect(x, y, w, h) } }
  g.imageSmoothingQuality = 'high'
  put('celebrity', WALL_SIGNS.photos[0])
  put('opening', WALL_SIGNS.photos[1])
  // (its words are the owner's hand, on the print: 紀 in Chinese, 記 in Japanese)
  const [ox, oy] = WALL_SIGNS.photos[1], [wx, wy, ww, wh] = OPENING_WORDS.map((v) => v / SIGNS_PX)
  if (!zh) put('openingJa', [ox + wx, oy + wy, ww, wh])
  SIGN_PICS.forEach((name, k) => put(name, WALL_SIGNS.signs[k]))
}
