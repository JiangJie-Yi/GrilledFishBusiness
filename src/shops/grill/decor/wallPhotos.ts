// The wall by the way in where the shop's visitors have left their mark (item 295): where every piece of it stands, and the one canvas they're all drawn
// on: the cork board and its notes painted here, the photographs and the signed boards drawn onto it from their files (item 1880: wallPics). Everyone
// and every name in them made up.
import { drawWallPic, OPENING_WORDS, VISITOR_EDGES, VISITORS } from './wallPics'

const INK = '#2e2018'
type Ctx = CanvasRenderingContext2D

/** a soft colour a little lighter (k > 0) or darker (k < 0) */
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`
}

/** a point of a smooth outline; a third value of 1 makes it a corner */
type SP = [number, number] | [number, number, number]
/** a smooth outline through the points (Catmull-Rom, as Béziers), closed unless said */
function spline(g: Ctx, pts: SP[], closed = true) {
  const n = pts.length
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
    const a = p1[2] ? 0 : 1 / 6, b = p2[2] ? 0 : 1 / 6
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * a, p1[1] + (p2[1] - p0[1]) * a, p2[0] - (p3[0] - p1[0]) * b, p2[1] - (p3[1] - p1[1]) * b, p2[0], p2[1])
  }
  if (closed) g.closePath()
}
/** a part: filled in its shade, then lit where the light from the upper left falls (the part again, moved (ox, oy), over its shade); what's
 * on its cloth (`deco`, kept inside it); its ink line round it (`lw`; none if 0) */
function toon(g: Ctx, path: () => void, lit: string, dark: string, ox: number, oy: number, lw: number, deco?: () => void) {
  g.save()
  g.beginPath(); path(); g.clip()
  g.fillStyle = dark; g.fill()
  g.save(); g.translate(ox, oy); g.beginPath(); path(); g.fillStyle = lit; g.fill(); g.restore()
  deco?.()
  g.restore()
  if (lw > 0) { g.beginPath(); path(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke() }
}


/** a seeded run of numbers 0..1 */
const seeded = (seed: number) => { let r = seed; return () => ((r = (r * 16807) % 2147483647) / 2147483647) }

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
   * 42 by 30 held seven), in the canvas's free corner by the tanzaku */
  board: [64, 690, 600, 330] as Rect,
  photos: [[430, 0, 200, 150], [640, 0, 200, 150]] as Rect[],
  /** the notes on the cork board (CORK_NOTES' order), each its own picture, upright in its place (as cut: torn and curled edges see-through):
   * the yellow note and the pink one where they were, the rest where the board was */
  notes: [[0, 310, 100, 86], [105, 310, 90, 80], [276, 0, 96, 116], [0, 0, 132, 104], [140, 0, 128, 96], [0, 120, 128, 96], [136, 120, 112, 72],
    [252, 120, 92, 92], [346, 120, 72, 86], [0, 224, 100, 60], [108, 224, 230, 44],
    // (item 1206: five more, under the photographs: the cat on the doorstep, lost and found, the boss's motto, a fortune slip, wanted: a taster)
    [430, 160, 84, 100], [520, 160, 96, 70], [622, 160, 104, 64], [732, 160, 40, 110], [778, 160, 92, 72]] as Rect[],
  /** the seven signed pieces, SIGN_PICS' order: the shikishi, the round one, the black card, the polaroid, the wooden board, the little
   * gold shikishi, the tanzaku */
  signs: [[0, 430, 220, 245], [225, 430, 180, 180], [410, 430, 170, 120], [585, 430, 92, 110], [682, 430, 190, 120], [877, 430, 136, 150],
    [0, 680, 56, 320]] as Rect[],
  /** swatches: the frames' and the ledge's dark wood, the cards' white edge, the shikishi's gold, the black card's edge, the wooden board's
   * hinoki; the pins' heads (red, blue, green, yellow), each with its shine; washi tapes (pink with dots, mint with stripes, yellow, blue
   * checks) */
  wood: [850, 0, 20, 20] as Rect, card: [875, 0, 20, 20] as Rect, gold: [900, 0, 20, 20] as Rect, black: [925, 0, 20, 20] as Rect,
  hinoki: [950, 0, 20, 20] as Rect,
  /** (item 1880) the nails' and the card's pins' brass (a pin's head, its shine), the cord's hemp */
  brass: [975, 0, 20, 20] as Rect, cord: [1000, 0, 20, 20] as Rect,
  pins: [[850, 50, 36, 36], [890, 50, 36, 36], [930, 50, 36, 36], [970, 50, 36, 36]] as Rect[],
  tapes: [[850, 100, 60, 20], [915, 100, 60, 20], [850, 125, 60, 20], [915, 125, 60, 20]] as Rect[],
  size: [1024, 1024] as [number, number],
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
// (item 1880: each where he put it, hung as a hand hangs it: a degree off true, the photographs on their nails, the wooden slip by a cord, the black
// card on two brass pins, the polaroid under a strip of tape)
export const WALL_PIECES: WallPiece[] = [
  // (item 616, the owner's 「留言板移駕到紅框區。」: under the shrine's shelf, its middle under the shrine's (back 1.98, its 1.48 to 2.49), its top
  // 10 cm under the shelf's foot (up 1.46): 0.30 clear of the light switches (1.41), well over the bench under it (0.38); it was under the
  // ledge, 0.88 back, 1.1 up)
  // (item 1206, the owner's 「留言板要大張一些，內容要豐富、趣味點」: 69 by 38, as big as it goes where he hung it (between the outing photo and the
  // signed board's ledge, over the light switches, under the exit sign: a couple of centimetres clear of each), its picture drawn over it)
  { id: 'sign-cork', label: '軟木留言板', back: 1.984, up: 1.2, t: 0.02, tilt: 0, layer: 0, rect: WALL_SIGNS.board, edge: WALL_SIGNS.wood, wall: true, size: [690, 380] },
  // (item 1314, the owner's 「這些都移動後，然後 Reset」 with his panel's numbers (object space: X along the wall, + toward the door; Y up):
  // the two photographs off the ledge to beyond its far end, one over the other (the opening's 1.9 cm under the celebrity's), the polaroid
  // beside them, the black card and the wooden board in the column by the door changed round (the board over, 2 cm between); they were the
  // photographs over the shikishi and the round one at 1.66, the column the black card 1.645, the polaroid 1.435, the board 1.24)
  { id: 'sign-photo0', label: '合照（名人來店）', tip: ['【合照】名人來店', '歌手唱完來吃宵夜，簽在照片上'], back: 1.584, up: 1.233, t: 0.012, tilt: 0.7, layer: 0, rect: WALL_SIGNS.photos[0], edge: WALL_SIGNS.wood, frame: [6, 5], hold: 'nail' },
  { id: 'sign-photo1', label: '合照（開店紀念）', tip: ['【合照】開店紀念', '開店那天，第一張全員合照'], back: 1.584, up: 1.402, t: 0.012, tilt: -0.9, layer: 0, rect: WALL_SIGNS.photos[1], edge: WALL_SIGNS.wood, frame: [6, 5], hold: 'nail' },
  { id: 'sign-card1', label: '簽名色紙（黒川）', tip: ['【色紙】黒川', '專寫烤魚的作家，只寫了四個字'], back: 1.027, up: 0, t: 0.004, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[0], edge: WALL_SIGNS.gold, lean: true },
  { id: 'sign-card2', label: '圓色紙（さくら）', tip: ['【圓色紙】さくら', '吃遍烤魚店，這裡是第一百家'], back: 0.792, up: 0, t: 0.005, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[1], edge: WALL_SIGNS.gold, lean: true, round: true },
  { id: 'sign-card3', label: '黑卡金字（健與結衣）', tip: ['【黑卡】健與結衣', '開店一周年那天送來的'], back: 0.4, up: 1.37, t: 0.002, tilt: -0.8, layer: 0, rect: WALL_SIGNS.signs[2], edge: WALL_SIGNS.black, hold: 'pins' },
  { id: 'sign-card4', label: '拍立得（林小雨）', tip: ['【拍立得】林小雨', '好吃到想哭的那一晚'], back: 1.412, up: 1.387, t: 0.002, tilt: 2.6, layer: 0, rect: WALL_SIGNS.signs[3], edge: WALL_SIGNS.card, hold: 'tape1', tape: 1 },
  { id: 'sign-card5', label: '木牌（阿翔）', tip: ['【木牌】阿翔', '常客，木板也是自己刨的'], back: 0.393, up: 1.51, t: 0.008, tilt: 1.1, layer: 0, rect: WALL_SIGNS.signs[4], edge: WALL_SIGNS.hinoki, hold: 'cord' },
  { id: 'sign-card6', label: '金箔小色紙（美咲）', tip: ['【金箔色紙】美咲', '從大阪來，說會再來'], back: 0.599, up: 0, t: 0.003, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[5], edge: WALL_SIGNS.gold, lean: true },
  { id: 'sign-card7', label: '短冊（青嵐）', tip: ['【短冊】青嵐', '等烤串時寫下的一句'], back: 1.2, up: 0, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[6], edge: WALL_SIGNS.gold, lean: true },
  // (item 1925, the owner's 「簽名牆還有不少AI感，再調整一下，再豐富一些無訪」: seven boards signed alike read as made in one go. Eight things of other kinds
  // round them, what a grill's wall really gathers: hung in a loose row over the boards and the photographs, 3 cm and more between any two, the
  // cartoon under the black card, the full-house envelope between the haiku slip and the instant photo; those the owner placed left where he put them)
  { id: 'sign-tegata', label: '手形色紙（鯖ノ海）', tip: ['【手形】鯖ノ海', '力士的手，比菜單還大'], back: 1.585, up: 1.637, t: 0.004, tilt: -0.6, layer: 0, ...visitor('tegata', 'gold'), hold: 'nail' },
  { id: 'sign-player', label: '簽名色紙（17 號）', tip: ['【色紙】17 號', '投手，贏球那晚來的'], back: 1.375, up: 1.6, t: 0.004, tilt: 1.3, layer: 0, ...visitor('player', 'gold'), hold: 'tape', tape: 2 },
  { id: 'sign-sticker', label: '節目貼紙（飢情大探索）', tip: ['【貼紙】飢情大探索', '電視節目來拍過'], back: 1.1, up: 1.66, t: 0.0006, tilt: -2.4, layer: 0, ...visitor('sticker', 'film'), round: true, stuck: true },
  { id: 'sign-gyotaku', label: '魚拓（真鯛）', tip: ['【魚拓】真鯛', '老闆在基隆釣的，一尺七寸'], back: 0.835, up: 1.665, t: 0.001, tilt: 0.5, layer: 0, ...visitor('gyotaku', 'white'), hold: 'pins', curl: 7 },
  { id: 'sign-page', label: '雜誌剪報（巷食）', tip: ['【雜誌】巷食', '九月號，介紹這間店的一頁'], back: 0.585, up: 1.625, t: 0.0012, tilt: -1.2, layer: 0, ...visitor('page', 'film'), hold: 'pins', gloss: true },
  { id: 'sign-mat', label: '杯墊（Marco）', tip: ['【杯墊】Marco', '拿坡里來的客人，原子筆寫的'], back: 0.36, up: 1.69, t: 0.0016, tilt: -2.8, layer: 0, ...visitor('mat', 'board'), round: true, hold: 'pin', tape: 1 },
  { id: 'sign-cartoon', label: '漫畫像（老闆）', tip: ['【漫畫像】老闆', '漫畫家墨魚，喝到一半畫的'], back: 0.4, up: 1.195, t: 0.004, tilt: 1.6, layer: 0, ...visitor('cartoon', 'gold'), hold: 'tape1', tape: 3 },
  { id: 'sign-pouch', label: '大入袋', tip: ['【大入袋】', '客滿那天，老闆發給大家的'], back: 1.297, up: 1.4, t: 0.0014, tilt: -1.7, layer: 0, ...visitor('pouch', 'red'), hold: 'pin', tape: 3 },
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
 * size its picture's place's, WALL_SIGNS.notes), its slant (radians, as the picture turns: + clockwise to the eye), its pins about its middle (along, up, which colour), the
 * yellow one's corner curling up off the board; `layer` how many papers' thickness over the cork (one lying a little over another).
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
export const CORK_NOTES = [
  { id: 'cork-thanks', label: '便利貼（黃）', dz: -0.132, dy: 0.068, rot: -0.05, pins: [[-0.039, 0.035, 0]], curl: true },
  { id: 'cork-boss', label: '便利貼（粉紅）', dz: -0.135, dy: -0.027, rot: 0.05, pins: [[0.035, 0.031, 1]] },
  { id: 'cork-fish', label: '烤魚的照片', dz: 0.027, dy: 0.048, rot: -0.035, pins: [[0, 0.05, 2]] },
  { id: 'cork-toast', label: '合照（乾杯）', dz: -0.258, dy: 0.116, rot: -0.04, pins: [[0, 0.044, 3]] },
  { id: 'cork-night', label: '店面夜景的照片', dz: 0.262, dy: 0.119, rot: 0.03, pins: [[-0.054, 0.04, 2], [0.054, 0.04, 0]] },
  { id: 'cork-crayon', label: '小朋友的畫', dz: -0.262, dy: -0.11, rot: 0.03, pins: [[-0.055, 0.04, 1], [0.055, 0.04, 3]] },
  { id: 'cork-english', label: '英文留言卡', dz: -0.02, dy: -0.06, rot: 0.03, pins: [[-0.047, 0.029, 1]], layer: 1 },
  { id: 'cork-bday', label: '牛皮紙卡片', dz: -0.13, dy: -0.125, rot: -0.04, pins: [[0.038, 0.04, 0]] },
  { id: 'cork-saba', label: '收銀小票', dz: 0.27, dy: -0.115, rot: 0.06, pins: [[-0.027, 0.036, 1]], layer: 1 },
  { id: 'cork-stamps', label: '集點卡', dz: -0.025, dy: -0.14, rot: -0.03, pins: [[-0.043, 0.023, 2]] },
  { id: 'cork-title', label: '留言板標題', dz: -0.04, dy: 0.143, rot: -0.015, pins: [] },
  { id: 'cork-cat', label: '門口野貓的照片', dz: 0.13, dy: 0.1, rot: 0.04, pins: [[0, 0.046, 3]] },
  { id: 'cork-lost', label: '失物招領', dz: 0.13, dy: 0.003, rot: -0.03, pins: [[-0.04, 0.03, 0], [0.04, 0.03, 2]] },
  { id: 'cork-motto', label: '老闆語錄', dz: -0.264, dy: 0.02, rot: 0.025, pins: [[0, 0.028, 1]] },
  { id: 'cork-omikuji', label: '大吉籤', dz: -0.053, dy: 0.04, rot: 0.07, pins: [[0, 0.048, 0]], layer: 1 },
  { id: 'cork-wanted', label: '徵人啟事（限貓）', dz: 0.255, dy: 0.015, rot: 0.035, pins: [[0.038, 0.03, 3]], layer: 2 },
] as { id: string; label: string; dz: number; dy: number; rot: number; pins: [number, number, number][]; curl?: boolean; layer?: number }[]
const BRUSH = '"LXGW WenKai TC", "Noto Serif TC", serif'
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
    // (the frame: dark wood, a lighter bevel inside, its grain)
    g.fillStyle = '#3e2615'; g.fillRect(x, y, w, h)
    g.strokeStyle = 'rgba(160,110,70,0.35)'; g.lineWidth = 1
    for (let k = 0; k < 24; k++) { const yy = y + 2 + k * 12.3; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy - 2, x + w * 0.6, yy + 3, x + w, yy); g.stroke() }
    g.fillStyle = '#7a5232'; g.fillRect(x + 9, y + 9, w - 18, h - 18)
    g.fillStyle = '#2a180c'; g.fillRect(x + 11, y + 11, w - 22, h - 22)
    // (the cork: a warm ground, darker toward the frame, its grains, a few darker crumbs and pale chips; the holes of pins long gone)
    const cx0 = x + 12, cy0 = y + 12, cw = w - 24, ch = h - 24
    const cg = g.createRadialGradient(cx0 + cw / 2, cy0 + ch / 2, 20, cx0 + cw / 2, cy0 + ch / 2, cw * 0.7)
    cg.addColorStop(0, '#c99c66'); cg.addColorStop(1, '#a97c4a')
    g.fillStyle = cg; g.fillRect(cx0, cy0, cw, ch)
    const cols = ['138,90,48', '216,176,124', '168,116,66', '232,200,148', '110,70,38']
    for (let k = 0, n = Math.round((5200 * cw * ch) / (396 * 276)); k < n; k++) {
      const sz = rnd() < 0.82 ? 1 : rnd() < 0.8 ? 2 : 3
      g.fillStyle = `rgba(${cols[Math.floor(rnd() * cols.length)]},${0.35 + rnd() * 0.45})`
      g.fillRect(cx0 + rnd() * cw, cy0 + rnd() * ch, sz, sz * (0.7 + rnd() * 0.6))
    }
    g.fillStyle = 'rgba(60,36,16,0.55)'
    for (let k = 0; k < 22; k++) { g.beginPath(); g.arc(cx0 + 8 + rnd() * (cw - 16), cy0 + 8 + rnd() * (ch - 16), 0.9, 0, Math.PI * 2); g.fill() }
  }
  // (handwriting: a line of it, as big as fits, a touch uneven)
  const hand = (text: string, cx: number, cy: number, size: number, maxW: number, col = '#23284a') => {
    g.fillStyle = col
    g.font = `700 ${size}px ${BRUSH}`
    const fit = Math.min(1, maxW / Math.max(1, g.measureText(text).width))
    g.font = `700 ${Math.floor(size * fit)}px ${BRUSH}`
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(text, cx, cy)
  }
  // (each note in the middle of its own place, upright: the piece carrying it is turned and pinned on the board in the room)
  const note = (k: number, draw: () => void) => {
    const [x, y, w, h] = WALL_SIGNS.notes[k]
    g.save(); g.translate(x + w / 2, y + h / 2); draw(); g.restore()
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  // (pen and crayon: a five-pointed star, a heart, a fish drawn in pen, a polaroid's white frame (its foot wider))
  const star = (cx: number, cy: number, r: number, col: string) => {
    g.fillStyle = col; g.beginPath()
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) }
    g.closePath(); g.fill()
  }
  const heart = (cx: number, cy: number, r: number, col: string) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy + r * 0.9)
    g.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.7, cy - r * 1.4, cx, cy - r * 0.45)
    g.bezierCurveTo(cx + r * 0.7, cy - r * 1.4, cx + r * 1.6, cy - r * 0.2, cx, cy + r * 0.9)
    g.fill()
  }
  /** a fish in pen, its head to the left: `L` long; its body filled `fill`, grill marks on it if `grilled` */
  const penFish = (cx: number, cy: number, L: number, fill: string, grilled: boolean, ink = INK) => {
    const x0 = cx - L / 2, x1 = cx + L * 0.3, hh = L * 0.2
    g.lineWidth = Math.max(1.1, L * 0.045); g.lineJoin = 'round'; g.lineCap = 'round'
    g.beginPath(); g.moveTo(x0, cy)
    g.bezierCurveTo(x0 + L * 0.18, cy - hh * 1.25, x1 - L * 0.2, cy - hh * 1.1, x1, cy - hh * 0.25)
    g.lineTo(cx + L / 2, cy - hh * 0.95); g.lineTo(cx + L * 0.43, cy); g.lineTo(cx + L / 2, cy + hh * 0.95); g.lineTo(x1, cy + hh * 0.25)
    g.bezierCurveTo(x1 - L * 0.2, cy + hh * 1.1, x0 + L * 0.18, cy + hh * 1.2, x0, cy)
    g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.stroke()
    // (its dorsal fin, its gill, its eye)
    g.beginPath(); g.moveTo(cx - L * 0.08, cy - hh * 1.02); g.quadraticCurveTo(cx + L * 0.02, cy - hh * 1.6, cx + L * 0.14, cy - hh * 0.9); g.stroke()
    g.beginPath(); g.arc(x0 + L * 0.2, cy, hh * 0.75, -Math.PI * 0.4, Math.PI * 0.4); g.stroke()
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x0 + L * 0.1, cy - hh * 0.25, L * 0.05, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillStyle = ink; g.beginPath(); g.arc(x0 + L * 0.1, cy - hh * 0.25, L * 0.022, 0, Math.PI * 2); g.fill()
    if (grilled) {
      g.strokeStyle = 'rgba(70,30,10,0.75)'
      for (const k of [0, 1, 2]) { const x = cx - L * 0.05 + k * L * 0.12; g.beginPath(); g.moveTo(x - L * 0.04, cy - hh * 0.75); g.lineTo(x + L * 0.04, cy + hh * 0.75); g.stroke() }
    }
  }
  // (item 1252: paper as paper is: its colour lit a touch from the upper left and a touch darker toward its lower right, its fibres (fine
  // hairs of it, lighter and darker), its edge a little darker where it's been handled. `o.edge`: its outline when it isn't the rect (it's
  // cut out of its picture there); `o.under`: what's printed on it, the fibres over that too; `o.flecks`: a kraft paper's darker flecks)
  const paper = (x: number, y: number, w: number, h: number, base: string, seed: number, o: { edge?: () => void; under?: () => void; flecks?: number } = {}) => {
    const outline = () => { g.beginPath(); if (o.edge) o.edge(); else g.rect(x, y, w, h) }
    g.save()
    outline(); g.fillStyle = base; g.fill(); g.clip()
    o.under?.()
    const lg = g.createLinearGradient(x, y, x + w * 0.5, y + h)
    lg.addColorStop(0, 'rgba(255,255,255,0.3)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(70,46,20,0.1)')
    g.fillStyle = lg; g.fillRect(x, y, w, h)
    const rnd = seeded(seed), n = Math.round((w * h) / 90)
    g.lineWidth = 0.3; g.lineCap = 'round'
    for (const col of ['rgba(255,255,255,0.45)', 'rgba(96,70,38,0.14)']) {
      g.strokeStyle = col; g.beginPath()
      for (let i = 0; i < n; i++) {
        const fx = x + rnd() * w, fy = y + rnd() * h, a = rnd() * Math.PI, l = 0.8 + rnd() * 2.6
        g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l)
      }
      g.stroke()
    }
    if (o.flecks) {
      g.fillStyle = 'rgba(92,60,28,0.35)'
      for (let i = 0; i < o.flecks; i++) g.fillRect(x + rnd() * w, y + rnd() * h, 0.4 + rnd() * 0.8, 0.3 + rnd() * 0.5)
    }
    outline(); g.strokeStyle = 'rgba(96,64,30,0.18)'; g.lineWidth = 1.8; g.stroke()
    g.restore()
  }
  /** a polaroid's paper, its foot wider; returns its print's rect (its edge sunk a hair into the paper: a fine shade along its top and left) */
  const polaroid = (w: number, h: number, foot: number, seed = 5) => {
    paper(-w / 2, -h / 2, w, h, '#fbfaf6', seed)
    const f = { x: -w / 2 + 5, y: -h / 2 + 5, w: w - 10, h: h - 10 - foot }
    g.fillStyle = 'rgba(60,50,40,0.3)'; g.fillRect(f.x - 0.5, f.y - 0.5, f.w + 0.5, 0.5); g.fillRect(f.x - 0.5, f.y, 0.5, f.h)
    return f
  }
  /** a photograph in its place on a print (its paper's grey till its file's in), its edge a hair darker where the paper's coating stops */
  const print = (name: Parameters<typeof drawWallPic>[1], f: { x: number; y: number; w: number; h: number }) => {
    if (!drawWallPic(g, name, f.x, f.y, f.w, f.h)) { g.fillStyle = '#8a8274'; g.fillRect(f.x, f.y, f.w, f.h) }
    g.strokeStyle = 'rgba(30,24,18,0.35)'; g.lineWidth = 0.4; g.strokeRect(f.x, f.y, f.w, f.h)
  }
  // 1 (a yellow sticky note, its lower right corner curling up off the cork (the piece's corner itself turns up)): thanks, the fish drawn
  // properly in pen, five stars
  note(0, () => {
    // (item 1252: its paper, the glue's band along its top a touch deeper; the corner curled up: its back paler and duller, lit along the fold)
    paper(-48, -41, 96, 82, '#fbee94', 31, {
      edge: () => { g.moveTo(-48, -41); g.lineTo(48, -41); g.lineTo(48, 25); g.lineTo(32, 41); g.lineTo(-48, 41); g.closePath() },
      under: () => { g.fillStyle = 'rgba(214,180,40,0.12)'; g.fillRect(-48, -41, 96, 13) },
    })
    const cf = g.createLinearGradient(40, 33, 35, 28); cf.addColorStop(0, '#f6e9a0'); cf.addColorStop(1, '#d9c463')
    g.fillStyle = cf; g.beginPath(); g.moveTo(48, 25); g.lineTo(32, 41); g.lineTo(36, 27); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(120,96,20,0.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(48, 25); g.lineTo(36, 27); g.lineTo(32, 41); g.stroke()
    hand(zh ? '謝謝招待！' : 'ごちそうさま！', 0, -25, 19, 86)
    penFish(-4, 5, 46, '#f4b46c', true, '#23284a')
    for (let k = 0; k < 5; k++) star(-26 + k * 11, 29, 4.3, '#e0951a')
  })
  // 2 (a pink sticky note): the boss is handsome, from the next table, two hearts
  note(1, () => {
    paper(-43, -38, 86, 76, '#fcceda', 32, { under: () => { g.fillStyle = 'rgba(230,120,150,0.12)'; g.fillRect(-43, -38, 86, 12) } })
    hand(zh ? '老闆好帥！' : '大将かっこいい！', 0, -14, 20, 80)
    hand(zh ? '— 隔壁桌' : '— となりの席', 12, 12, 12, 58, '#7a3a50')
    heart(-26, 22, 6.5, '#e0506e'); heart(-14, 27, 4, '#ea7a92')
  })
  // 3 (a polaroid of the grilled mackerel as it was set down. Item 1880: a photograph)
  note(2, () => {
    const f = polaroid(96, 116, 22, 33)
    print('fish', f)
    hand(zh ? '烤魚超讚！' : '焼き魚最高！', 0, 45, 15, 82)
  })
  // 4 (a polaroid of a table of colleagues, a warm night in the shop, their mugs up. Item 1880: a photograph)
  note(3, () => {
    const f = polaroid(132, 104, 22)
    print('toast', f)
    hand(zh ? '同事聚餐 11/03' : '会社の飲み会 11/03', 0, 40, 13, 118)
  })
  // 5 (a print of the shop at night, from across the lane; written under it, the season. Item 1880: a photograph, the date burnt into its corner)
  note(4, () => {
    paper(-64, -48, 128, 96, '#fbfaf6', 34)
    print('night', { x: -59, y: -43, w: 118, h: 70 })
    hand(zh ? '秋夜' : '秋の夜', 0, 38, 13, 60)
  })
  // 6 (a child's crayon drawing: the sun, the boss in his headband holding up a big fish, the grass; written in crayon, wobbly)
  note(5, () => {
    paper(-64, -48, 128, 96, '#fffdf4', 35)
    let r = 23
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
    // (a crayon's stroke: the same line laid down three times a little apart, half there each time)
    const crayon = (col: string, w: number, path: () => void, fill = false) => {
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'
      for (let k = 0; k < 3; k++) {
        g.globalAlpha = fill ? 0.35 : 0.55
        g.translate((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2)
        g.beginPath(); path(); if (fill) g.fill(); else g.stroke()
      }
      g.restore()
    }
    // (the sun and its rays)
    crayon('#f2b51a', 2.4, () => g.arc(-46, -30, 9, 0, Math.PI * 2), true)
    crayon('#f29a1a', 1.6, () => { for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; g.moveTo(-46 + 12 * Math.cos(a), -30 + 12 * Math.sin(a)); g.lineTo(-46 + 17 * Math.cos(a), -30 + 17 * Math.sin(a)) } })
    // (the grass)
    crayon('#4aa040', 2.4, () => { g.moveTo(-60, 40); for (let x = -60; x <= 60; x += 6) g.lineTo(x, 38 + (Math.round(x / 6) % 2 ? -3 : 1)) })
    // (the boss: his round face, his white headband, his white coat, his arms up holding the fish)
    crayon('#f1c79a', 1.5, () => g.arc(22, -10, 11, 0, Math.PI * 2), true)
    crayon('#3a2a20', 1.4, () => g.arc(22, -10, 11, 0, Math.PI * 2))
    crayon('#d83a2a', 2.6, () => { g.moveTo(11.5, -15); g.lineTo(32.5, -15) })
    crayon('#3a2a20', 1.5, () => { g.moveTo(18, -9); g.lineTo(18.5, -8); g.moveTo(26, -9); g.lineTo(26.5, -8); g.moveTo(18, -4); g.quadraticCurveTo(22, 0, 26, -4) })
    crayon('#9ab4d8', 1.5, () => { g.moveTo(12, 2); g.lineTo(32, 2); g.lineTo(36, 34); g.lineTo(8, 34); g.closePath() }, true)
    crayon('#3a2a20', 1.4, () => { g.moveTo(12, 2); g.lineTo(32, 2); g.lineTo(36, 34); g.lineTo(8, 34); g.closePath() })
    crayon('#3a2a20', 1.6, () => { g.moveTo(10, 8); g.lineTo(-4, -4); g.moveTo(34, 8); g.lineTo(44, -6) })
    // (the big fish he holds up, smiling)
    crayon('#f07a2a', 1.8, () => { g.ellipse(-16, -8, 15, 8, -0.15, 0, Math.PI * 2); g.moveTo(-30, -6); g.lineTo(-38, -13); g.lineTo(-38, 1); g.closePath() }, true)
    crayon('#b84a10', 1.4, () => { g.ellipse(-16, -8, 15, 8, -0.15, 0, Math.PI * 2) })
    crayon('#3a2a20', 1.6, () => { g.moveTo(-6, -11); g.lineTo(-5.5, -10.5); g.moveTo(-9, -5); g.quadraticCurveTo(-6, -2, -3, -5) })
    // (written in red crayon, wobbly; her name and age)
    g.save(); g.rotate(-0.06); hand(zh ? '老闆加油！' : 'たいしょう がんばって！', -12, 24, 15, 76, '#d23a2a'); g.restore()
    hand(zh ? '小晴 5歲' : 'はるな 5さい', 44, 42, 9, 34, '#3a5ac8')
  })
  // 7 (a pale blue card in English)
  note(6, () => {
    paper(-56, -36, 112, 72, '#dde9f6', 36)
    g.strokeStyle = '#8aa6cc'; g.lineWidth = 1; g.strokeRect(-52, -32, 104, 64)
    hand('Best grilled fish', 0, -15, 15, 98, '#1e3a6a')
    hand('in town!', 0, 3, 15, 98, '#1e3a6a')
    hand('— Tom, London', 16, 22, 10.5, 70, '#3a4a6a')
    // (a fish's bones drawn by it)
    g.strokeStyle = '#3a4a6a'; g.lineWidth = 1.1; g.lineCap = 'round'
    g.beginPath(); g.moveTo(-46, 22); g.lineTo(-24, 22); g.stroke()
    for (let k = 0; k < 4; k++) { const x = -42 + k * 5; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 2, 22); g.lineTo(x, 26); g.stroke() }
    g.beginPath(); g.moveTo(-24, 22); g.lineTo(-19, 18); g.lineTo(-19, 26); g.closePath(); g.stroke()
    g.beginPath(); g.arc(-48, 22, 2.6, 0, Math.PI * 2); g.stroke()
  })
  // 8 (a kraft card for a birthday: the cake in two tiers, cream dripping, strawberries, three candles lit; who and when. Item 1252: the
  // kraft's flecks; the cake round, in its light and shade: each tier's top an ellipse, its side shaded round, its cream run down the side in
  // drips, a ribbon round the lower one tied in a bow, cream piped round its rim, the strawberries glossy with their seeds, the candles
  // striped, their flames lit and glowing; confetti either side)
  note(7, () => {
    paper(-46, -46, 92, 92, '#d6b88a', 37, { flecks: 170 })
    const rnd = seeded(771)
    const conf = ['#e0506e', '#f2b51a', '#4a9ad8', '#5ab06a', '#b070d0']
    for (let k = 0; k < 60; k++) {
      const a = rnd() * Math.PI * 2, d = 32 + rnd() * 10, x = Math.cos(a) * d * 1.08, y = Math.sin(a) * d * 0.62 - 2, turn = rnd() * Math.PI
      if (Math.abs(x) < 33 || Math.abs(x) > 43 || y < -25 || y > 26) continue
      g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = conf[k % conf.length]
      if (k % 3) g.fillRect(-1.4, -0.6, 2.8, 1.2); else { g.beginPath(); g.arc(0, 0, 0.9, 0, Math.PI * 2); g.fill() }
      g.restore()
    }
    hand(zh ? '生日快樂' : 'お誕生日おめでとう', 0, -33, 17, 84, '#5a2a18')
    // (a tier: its side from its top's ellipse (at cy, rx by ry) down h, shaded round; its cream over its top, run down the front in drips)
    const tier = (cy: number, rx: number, ry: number, h: number, drips: number) => {
      const side = () => { g.moveTo(-rx, cy); g.lineTo(-rx, cy + h); g.ellipse(0, cy + h, rx, ry, 0, Math.PI, 0, true); g.lineTo(rx, cy); g.ellipse(0, cy, rx, ry, 0, 0, Math.PI, false); g.closePath() }
      toon(g, side, '#fbf1e2', '#dcc8ac', -rx * 0.22, 0, 0.6, () => {
        const sh = g.createLinearGradient(-rx, 0, rx, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.22, 'rgba(255,255,255,0.55)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)')
        g.fillStyle = sh; g.fillRect(-rx, cy, rx * 2, h + ry)
      })
      const pts: SP[] = []
      for (let i = 0; i <= drips * 2; i++) {
        const a = (i / (drips * 2)) * Math.PI
        pts.push([rx * 1.02 * Math.cos(a), cy + ry * 1.02 * Math.sin(a) + (i % 2 ? 1.6 + rnd() * h * 0.28 : 0.6)])
      }
      toon(g, () => { spline(g, pts, false); g.ellipse(0, cy, rx * 1.02, ry * 1.02, 0, Math.PI, Math.PI * 2, false); g.closePath() }, '#fffbf4', '#e8dcca', -0.8, -1, 0.55)
    }
    // (the plate under it, its gold line, its shadow on the card)
    g.fillStyle = 'rgba(80,46,18,0.3)'; g.beginPath(); g.ellipse(1.4, 21, 32, 4.2, 0, 0, Math.PI * 2); g.fill()
    toon(g, () => g.ellipse(0, 19.6, 32, 4.6, 0, 0, Math.PI * 2), '#fbf8f0', '#d4ccbc', -1.4, -1, 0.6)
    g.strokeStyle = 'rgba(200,170,90,0.8)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(0, 19.6, 29.5, 3.9, 0, 0, Math.PI * 2); g.stroke()
    // (the lower tier, its ribbon and bow; the upper tier; cream piped round the lower one's rim)
    tier(3.6, 24, 4.4, 15, 7)
    toon(g, () => { g.moveTo(-24, 13.6); g.ellipse(0, 13.6, 24, 4.4, 0, Math.PI, 0, true); g.lineTo(24, 16.6); g.ellipse(0, 16.6, 24, 4.4, 0, 0, Math.PI, false); g.closePath() },
      '#f08aa4', '#c05a74', -5, 0, 0.45)
    for (const s of [-1, 1]) toon(g, () => g.ellipse(s * 2.6, 19.4, 2.6, 1.6, s * 0.35, 0, Math.PI * 2), '#f08aa4', '#c05a74', -0.4, -0.5, 0.45)
    toon(g, () => g.ellipse(0, 19.7, 1.1, 1.3, 0, 0, Math.PI * 2), '#f6a0b8', '#c05a74', -0.3, -0.3, 0.45)
    tier(-9.4, 15, 2.8, 13, 5)
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + (0.84 * i) / 6), x = 24 * 0.9 * Math.cos(a), y = 3.6 + 4.4 * 0.9 * Math.sin(a) - 0.7
      toon(g, () => g.arc(x, y, 1.7, 0, Math.PI * 2), '#fffdf8', '#e6d8c4', -0.5, -0.6, 0.4)
      g.strokeStyle = 'rgba(190,170,140,0.7)'; g.lineWidth = 0.3; g.beginPath(); g.arc(x, y, 0.95, 0.4, 4.6); g.stroke()
    }
    // (three candles at the back of the top, striped, their wicks, their flames and their glow)
    const candles = [[-5.5, '#6a9ae0'], [0.5, '#e87a9a'], [6.5, '#e8b830']] as const, base = -10.8, top = base - 7.5
    for (const [x] of candles) {
      const gl = g.createRadialGradient(x, top - 3, 0.5, x, top - 3, 7); gl.addColorStop(0, 'rgba(255,214,120,0.6)'); gl.addColorStop(1, 'rgba(255,214,120,0)')
      g.fillStyle = gl; g.beginPath(); g.arc(x, top - 3, 7, 0, Math.PI * 2); g.fill()
    }
    for (const [x, col] of candles) {
      toon(g, () => g.rect(x - 0.9, top, 1.8, 7.5), '#f6f8fc', '#c8d0e0', -0.5, 0, 0.4, () => {
        g.strokeStyle = col; g.lineWidth = 0.7; g.beginPath()
        for (let k = -1; k < 5; k++) { g.moveTo(x - 1, top + k * 1.8); g.lineTo(x + 1, top + k * 1.8 - 1.2) }
        g.stroke()
      })
      g.strokeStyle = '#2a1a10'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(x, top); g.lineTo(x, top - 1); g.stroke()
      g.fillStyle = '#ffa828'; g.beginPath(); spline(g, [[x, top - 5.2], [x + 1.2, top - 2.2], [x, top - 0.6], [x - 1.2, top - 2.2]]); g.fill()
      g.fillStyle = '#fff4b0'; g.beginPath(); spline(g, [[x, top - 3.6], [x + 0.6, top - 1.8], [x, top - 1], [x - 0.6, top - 1.8]]); g.fill()
    }
    // (strawberries at the front of the top: glossy, their seeds)
    for (const [x, y] of [[-9, -8], [0.2, -7.4], [9.4, -8]] as const) {
      const p = () => spline(g, [[x, y - 5.1], [x + 2.3, y - 3.2], [x + 2.75, y - 0.95], [x + 1.9, y + 0.66], [x, y + 1.05], [x - 1.9, y + 0.66], [x - 2.75, y - 0.95], [x - 2.3, y - 3.2]])
      toon(g, p, '#e8343e', '#a01822', -0.7, -0.8, 0.5, () => {
        g.fillStyle = '#f8d860'
        for (const [dx, dy] of [[-1.1, -2.5], [0.6, -3.2], [1.3, -1.3], [-0.4, -0.8], [-1.7, -0.6], [0.4, 0.2], [1.5, 0.2], [-0.6, -1.9]] as const) { g.beginPath(); g.ellipse(x + dx, y + dy, 0.21, 0.3, 0, 0, Math.PI * 2); g.fill() }
        g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - 1, y - 2.7, 0.48, 0.95, -0.4, 0, Math.PI * 2); g.fill()
      })
    }
    hand(zh ? '小翔 6歲' : 'しょう 6さい', 0, 31, 11, 60, '#5a2a18')
    hand('2026.10', 0, 41, 8.5, 40, '#7a4a28')
  })
  // 9 (a till slip, its foot torn zigzag: the saba circled, a must)
  note(8, () => {
    paper(-34, -41, 68, 81, '#fbf9f2', 38, { edge: () => {
      g.moveTo(-34, -41); g.lineTo(34, -41); g.lineTo(34, 35)
      for (let i = 0; i <= 8; i++) g.lineTo(34 - i * 8.5, 35 + (i % 2 ? 5 : 0))
      g.closePath()
    } })
    hand(zh ? '收據' : 'レシート', 0, -32, 9, 40, '#555555')
    g.strokeStyle = 'rgba(60,60,60,0.35)'; g.setLineDash([3, 3]); g.lineWidth = 1
    g.beginPath(); g.moveTo(-28, -24); g.lineTo(28, -24); g.stroke(); g.setLineDash([])
    hand(zh ? '鹽烤鯖魚' : '鯖の塩焼き', 0, -10, 14, 58, '#2a2a2a')
    hand('NT$ 280', 0, 4, 10, 50, '#444444')
    g.strokeStyle = '#c0281c'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -4, 31, 16, 0.04, 0, Math.PI * 2); g.stroke()
    hand(zh ? '必點！' : '必食！', 0, 24, 17, 56, '#c0281c')
  })
  // 10 (a stamp card: ten places, seven stamped with a red fish; ten get a grilled rice ball)
  note(9, () => {
    paper(-50, -30, 100, 60, '#fffaf0', 39)
    g.strokeStyle = '#c0382a'; g.lineWidth = 1.4; g.strokeRect(-47, -27, 94, 54)
    hand(zh ? '集點卡' : 'スタンプカード', 0, -19, 11, 70, '#c0382a')
    for (let k = 0; k < 10; k++) {
      const x = -32 + (k % 5) * 16, y = -4 + Math.floor(k / 5) * 14
      g.strokeStyle = 'rgba(192,56,42,0.55)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.stroke()
      if (k < 7) {
        g.fillStyle = 'rgba(200,40,30,0.85)'; g.beginPath(); g.arc(x, y, 5.2, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#fff6ee'; g.beginPath(); g.ellipse(x - 0.8, y, 3, 1.6, 0, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.moveTo(x + 1.8, y); g.lineTo(x + 3.6, y - 1.6); g.lineTo(x + 3.6, y + 1.6); g.closePath(); g.fill()
      }
    }
    hand(zh ? '集滿 10 點送烤飯糰' : '10個で焼きおにぎり', 0, 22, 8.5, 90, '#8a2a20')
  })
  // 11 (the board's heading: a strip of cream paper taped up across its top, written large; two hearts)
  note(10, () => {
    paper(-113, -20, 226, 40, '#fbf3df', 40)
    // (washi tape over its two ends)
    g.save(); g.translate(-104, -14); g.rotate(-0.5); g.fillStyle = 'rgba(244,191,205,0.92)'; g.fillRect(-12, -5, 24, 10)
    g.fillStyle = '#fff2f6'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-9 + i * 6, 0, 1.4, 0, Math.PI * 2); g.fill() }
    g.restore()
    g.save(); g.translate(104, -14); g.rotate(0.5); g.fillStyle = 'rgba(184,226,208,0.92)'; g.fillRect(-12, -5, 24, 10); g.restore()
    hand(zh ? '留言板' : '伝言板', 0, 1, 26, 150, '#5a2a18')
    heart(-88, 2, 7, '#e0506e'); heart(88, 2, 7, '#e0506e')
  })
  // 12 (item 1206: a polaroid of the stray cat sat on the doorstep by night: a regular, the guests say; item 1880: a photograph)
  note(11, () => {
    const f = polaroid(84, 100, 20, 41)
    print('cat', f)
    hand(zh ? '常客（貓）' : '常連さん（猫）', 0, 40, 13, 74)
  })
  // 13 (item 1206: lost and found: a white sheet, its heading in red, what's been left: a black folding umbrella (drawn), a left glove. Item
  // 1252: each thing drawn by its line, in its light and shade: the umbrella furled, its folds, its strap and snap, the ferrule, its hooked
  // handle of wood; the glove knitted red, its cuff ribbed cream; a dotted rule over the counter's note)
  note(12, () => {
    paper(-48, -35, 96, 70, '#fbfbf7', 42, { under: () => {
      const rb = g.createLinearGradient(0, -35, 0, -19); rb.addColorStop(0, '#d63c32'); rb.addColorStop(1, '#b42820')
      g.fillStyle = rb; g.fillRect(-48, -35, 96, 16)
      g.strokeStyle = 'rgba(150,140,130,0.45)'; g.lineWidth = 0.4; g.setLineDash([1.6, 1.4])
      g.beginPath(); g.moveTo(-44, 19.5); g.lineTo(44, 19.5); g.stroke(); g.setLineDash([])
    } })
    hand(zh ? '失物招領' : '落とし物', 0, -27, 12, 84, '#fff6ee')
    // (the umbrella, furled, lying across)
    g.save(); g.translate(-27, -7)
    g.lineCap = 'round'
    g.strokeStyle = '#6a4024'; g.lineWidth = 2.2
    g.beginPath(); g.moveTo(-11, 0); g.lineTo(-15.5, 0); g.arc(-15.5, 3, 3, -Math.PI / 2, Math.PI / 2, true); g.lineTo(-14, 6); g.stroke()
    g.strokeStyle = 'rgba(214,166,116,0.6)'; g.lineWidth = 0.6
    g.beginPath(); g.moveTo(-11, -0.6); g.lineTo(-15.5, -0.6); g.arc(-15.5, 3, 3.6, -Math.PI / 2, -Math.PI * 0.9, true); g.stroke()
    g.fillStyle = '#9aa0a8'; g.fillRect(-11.4, -1.3, 1.4, 2.6)
    toon(g, () => spline(g, [[-10, -1.6, 1], [-4, -3.4], [4, -3.6], [11, -2], [15, -0.4, 1], [11, 1.6], [4, 3], [-4, 3], [-10, 1.6, 1]]), '#40404a', '#1c1c22', -0.6, -0.8, 0.5, () => {
      g.lineWidth = 0.5
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.beginPath()
      for (const [y0, y1] of [[-2.4, -0.8], [-0.6, 0.2], [1.4, 0.8]] as const) { g.moveTo(-10, y0); g.quadraticCurveTo(2, y0 - 0.4, 14, y1) }
      g.stroke()
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.beginPath()
      for (const [y0, y1] of [[-1.4, -0.4], [0.6, 0.4]] as const) { g.moveTo(-10, y0); g.quadraticCurveTo(2, y0 + 0.3, 14, y1) }
      g.stroke()
    })
    toon(g, () => g.roundRect(-1.4, -4, 2.8, 8, 0.8), '#2a2a32', '#16161a', -0.4, 0, 0.4)
    g.fillStyle = '#c8ccd4'; g.beginPath(); g.arc(0, 0.4, 0.8, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#8a9098'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(15, -0.4); g.lineTo(18.5, -0.4); g.stroke()
    g.restore()
    // (its two lines alike in size: as big as the longer one fits)
    const items = zh ? ['黑色折疊傘', '左手手套一隻'] : ['黒い折りたたみ傘', '左手の手袋 片方']
    g.font = `700 10px ${BRUSH}`
    const itemSize = Math.min(10, (10 * 50) / Math.max(...items.map((t) => g.measureText(t).width)))
    hand(items[0], 22, -7, itemSize, 60, '#2a2a2a')
    // (the glove: a left one, knitted red, its thumb out to the right, its cuff ribbed cream)
    g.save(); g.translate(-27, 10.5); g.rotate(-0.12)
    toon(g, () => spline(g, [[-4.6, 4.2, 1], [-5, -1], [-4.8, -5.6], [-4, -6.8], [-3.1, -6], [-2.9, -2.6, 1], [-2.6, -7.8], [-1.7, -8.8], [-0.8, -7.9],
      [-0.6, -2.8, 1], [-0.2, -8.4], [0.8, -9.2], [1.7, -8.2], [1.6, -2.6, 1], [2.1, -7.2], [3, -7.8], [3.8, -6.8], [3.9, -1.8], [4.6, -0.8, 1],
      [6.8, -3.4], [8, -3.2], [7.6, -1.6], [5.4, 1.4], [4.6, 4.2, 1]]), '#d0343c', '#8c1c24', -0.6, -0.7, 0.5, () => {
      g.strokeStyle = 'rgba(80,10,16,0.35)'; g.lineWidth = 0.3; g.beginPath()
      for (let y = -8.4; y < 4; y += 1.2) for (let x = -4.6; x < 8; x += 1.2) { g.moveTo(x, y); g.lineTo(x + 0.4, y + 0.6); g.lineTo(x + 0.8, y) }
      g.stroke()
    })
    toon(g, () => g.roundRect(-5, 3.6, 10, 4, 0.6), '#f2ece0', '#cfc6b4', -0.4, -0.4, 0.5, () => {
      g.strokeStyle = 'rgba(150,130,110,0.6)'; g.lineWidth = 0.3; g.beginPath()
      for (let x = -4.2; x < 5; x += 1) { g.moveTo(x, 3.6); g.lineTo(x, 7.6) }
      g.stroke()
    })
    g.restore()
    hand(items[1], 22, 10, itemSize, 60, '#2a2a2a')
    hand(zh ? '請洽櫃檯' : 'レジまでどうぞ', 0, 27, 9, 80, '#8a2a20')
  })
  // 14 (item 1206: the boss's motto, written up by the staff on a lined memo, the shop's red seal under it)
  note(13, () => {
    paper(-52, -32, 104, 64, '#eef6e4', 43)
    g.strokeStyle = 'rgba(90,140,90,0.35)'; g.lineWidth = 0.8
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-50, -18 + k * 9); g.lineTo(50, -18 + k * 9); g.stroke() }
    hand(zh ? '老闆語錄' : '大将の名言', -10, -23, 10, 60, '#2a5a3a')
    hand(zh ? '「魚只翻一次！」' : '「魚は一度しか返すな！」', 0, -2, 13, 96, '#1e2a4a')
    hand(zh ? '— 員工一同' : '— スタッフ一同', 12, 18, 9, 56, '#3a4a6a')
    // (the shop's seal: 火 in a red square, pressed a little crooked)
    g.save(); g.translate(-38, 18); g.rotate(-0.12)
    g.strokeStyle = 'rgba(200,40,30,0.85)'; g.lineWidth = 1.4; g.strokeRect(-7, -7, 14, 14)
    hand('火', 0, 0.5, 11, 12, 'rgba(200,40,30,0.9)')
    g.restore()
  })
  // 15 (item 1206: a guest's fortune slip (御神籤), 大吉, pinned up for luck: long and thin, red-bordered, its folds still in it)
  note(14, () => {
    paper(-20, -55, 40, 110, '#fbf8f0', 44)
    g.strokeStyle = '#c8322a'; g.lineWidth = 1.2; g.strokeRect(-17, -52, 34, 104)
    g.strokeStyle = 'rgba(120,100,80,0.25)'; g.lineWidth = 1
    for (const y of [-22, 12, 34]) { g.beginPath(); g.moveTo(-20, y); g.lineTo(20, y); g.stroke() }
    hand(zh ? '御神籤' : 'おみくじ', 0, -43, 7.5, 30, '#c8322a')
    g.save(); g.font = `700 22px ${BRUSH}`; g.fillStyle = '#c8322a'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('大', 0, -24); g.fillText('吉', 0, -2); g.restore()
    g.fillStyle = '#3a3030'; g.font = `400 5.5px ${BRUSH}`
    const lines = zh ? ['願望 必成', '待人 會來', '商賣 大興'] : ['願望 叶う', '待人 来る', '商売 繁盛']
    lines.forEach((t, k) => g.fillText(t, 0, 18 + k * 9))
  })
  // 16 (item 1206: a joke the staff put up: wanted, a taster, cats only; a cat's face drawn by it, eyeing a fish)
  note(15, () => {
    paper(-46, -36, 92, 72, '#fbec92', 45, { under: () => { g.fillStyle = 'rgba(214,180,40,0.12)'; g.fillRect(-46, -36, 92, 12) } })
    hand(zh ? '誠徵 試吃員' : '試食係 募集中', 0, -24, 14, 84, '#7a2a18')
    hand(zh ? '※限貓' : '※ネコに限る', 18, -6, 11, 46, '#c8322a')
    // (a cat's face, round, looking at a fish)
    g.strokeStyle = '#3a2a20'; g.lineWidth = 1.3; g.lineCap = 'round'; g.lineJoin = 'round'
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-24, 12, 11, 0, Math.PI * 2); g.fill(); g.stroke()
    g.beginPath(); g.moveTo(-33, 6); g.lineTo(-31, -4); g.lineTo(-26, 2); g.moveTo(-15, 6); g.lineTo(-17, -4); g.lineTo(-22, 2); g.stroke()
    g.beginPath(); g.arc(-28, 11, 1.4, 0, Math.PI * 2); g.arc(-20, 11, 1.4, 0, Math.PI * 2); g.fillStyle = '#3a2a20'; g.fill()
    g.beginPath(); g.moveTo(-26, 16); g.quadraticCurveTo(-24, 18, -22, 16); g.stroke()
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-24 + s * 6, 15); g.lineTo(-24 + s * 15, 13); g.stroke() }
    penFish(14, 18, 30, '#9ac8e8', false, '#3a2a20')
    hand(zh ? '待遇：魚' : '報酬：魚', 16, 30, 8.5, 40, '#7a2a18')
  })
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
