// The photographs and the signed boards on the wall by the way in, as the files they're served in (item 1880, the owner's 「員工合照以及美食家簽名可以
// 更細緻、自然、真實些」; they were painted here on a canvas, the shop's people flat and round-faced, the signatures and the lettering a font's). The
// photographs are taken of the game's own figures and its own room (blender/wallphotos.py: the sun, a lens and its focus), then printed (film's grain,
// faded blacks) and framed; the signed boards written stroke by stroke by a hand of each signer's own (blender/wallsign.py,
// blender/wallpieces.py, which makes both files). Their clothes or their faces changed: run those again.
// Item 1925, the owner's 「簽名牆還有不少AI感，再調整一下，再豐富一些無訪」: the pen's movement a hand's now (blender/wallflow.py), each board laid out
// its own way and aged its own much; eight more things that aren't boards signed alike, on a sheet of their own (blender/wallvisitors.py). Then the cork
// board's sixteen notes, each in its writer's own hand and pen (blender/wallnotes.py), a sheet for a page in Chinese and one for Japanese and English.
// Item 2036, the owner's 「簽名要正式、好看!」: every name signed again as one signed ten thousand times (blender/wallsign.py), no date on anything (the first
// day's 2026-12-04), and the opening day's photograph, big (opening.webp, in the outing's frame and mount) and small.
import * as THREE from 'three'
import { whenDrawn } from '@/scene/render/flatGate'

type Rect = readonly [number, number, number, number]
/** each file (public/textures/wall): the outing's picture, frame and mount and all; the opening day's, framed as it is (item 2034); the rest of them on one
 * sheet; what's come to hang by them (item 1925); the cork board's notes, in Chinese, in Japanese */
export type WallFile = 'outing' | 'opening' | 'pieces' | 'visitors' | 'notes' | 'notesJa'
/** where each is on pieces.webp (pixels; blender/wallpieces.py's AT, and it prints them): two a millimetre, those of the signed board's as they go on
 * its canvas (WALL_SIGNS at SIGNS_PX) */
export const WALL_PICS = {
  shikishi: [552, 337, 440, 490], round: [0, 0, 360, 360], black: [520, 831, 340, 240], wood: [364, 0, 380, 240], gold: [748, 0, 272, 300], tanzaku: [0, 364, 112, 640],
  polaroid: [364, 244, 184, 220], opening: [116, 468, 400, 300], celebrity: [116, 772, 400, 300],
  // (for a page in Japanese or English: the words on the opening's small print, the one word that's another on its big one (記念, not 紀念; item 2036),
  // the board the owner holds up in the outing's)
  openingJa: [116, 364, 204, 42], bigOpeningJa: [864, 836, 53, 52], outingJa: [552, 244, 192, 89],
} satisfies Record<string, Rect>
/** where those three go: on the opening's small picture, on opening.webp, on the outing's */
export const OPENING_WORDS: Rect = [28, 28, 204, 42], BIG_OPENING_WORDS: Rect = [200, 106, 53, 52], OUTING_BOARD: Rect = [273, 570, 192, 89]
/** the outing's picture's size */
export const OUTING_PX: [number, number] = [1024, 803]
/** (item 1925) where each is on visitors.webp (pixels, two a millimetre; blender/wallvisitors.py's AT, and it prints them): a wrestler's handprint, a bream
 * printed off itself in ink, a pitcher's board, the owner drawn by a cartoonist, a magazine's page, a TV programme's sticker, a beer mat, a full-house envelope;
 * and their edges' swatches */
export const VISITORS = {
  tegata: [604, 0, 380, 428], gyotaku: [0, 0, 600, 260], player: [0, 264, 340, 380], cartoon: [0, 648, 300, 336], page: [480, 448, 272, 352],
  sticker: [344, 264, 180, 180], mat: [756, 432, 190, 190], pouch: [344, 448, 132, 224],
} satisfies Record<string, Rect>
export const VISITOR_EDGES = { gold: [950, 432, 20, 20], white: [950, 456, 20, 20], red: [950, 480, 20, 20], film: [950, 504, 20, 20], board: [950, 528, 20, 20] } satisfies Record<string, Rect>
/** visitors.webp's size (it's drawn straight from its file, on no canvas of the game's) */
export const VISITORS_PX: [number, number] = [1024, 1024]
/** (item 1925) where each of the cork board's notes is on notes.webp, and on notesJa.webp (pixels, NOTE_PX a millimetre; blender/wallnotes.py's NOTES), by its
 * piece's id (wallPhotos' CORK_NOTES) without its `cork-`: as cut, see-through round its torn edge and its tape */
export const NOTES = {
  thanks: [243, 426, 250, 215], boss: [0, 604, 225, 200], fish: [496, 506, 240, 290], toast: [556, 0, 330, 260], night: [233, 0, 320, 240], crayon: [516, 263, 320, 240],
  english: [233, 243, 280, 180], bday: [0, 0, 230, 230], saba: [839, 278, 180, 215], stamps: [739, 759, 250, 150], title: [0, 807, 575, 110], cat: [739, 506, 210, 250],
  lost: [0, 426, 240, 175], motto: [228, 644, 260, 160], omikuji: [889, 0, 100, 275], wanted: [0, 233, 230, 180],
} satisfies Record<string, Rect>
export const NOTE_PX = 2.5
/** each notes' sheet's size (drawn straight from the file, as visitors.webp is) */
export const NOTES_PX: [number, number] = [1024, 920]

const got: Partial<Record<WallFile, HTMLImageElement>> = {}
type Then = (img: HTMLImageElement) => void
const wanted: Partial<Record<WallFile, Then[]>> = {}
/** `then` called once a file's in, with it (each canvas it's drawn on painted again); asked for the first time it's wanted, with the shop's own files */
export function whenWallPic(file: WallFile, then: Then) {
  const list = wanted[file], img = got[file]
  // (in already: `then` isn't kept, nor what it holds on to (a signed paper's canvas, item 2034))
  if (img) { then(img); return }
  if (list) { list.push(then); return }
  wanted[file] = [then]
  whenDrawn(() => new THREE.ImageLoader().load(`${import.meta.env.BASE_URL}textures/wall/${file}.webp`, (img) => {
    got[file] = img
    for (const f of wanted[file] ?? []) f(img)
    wanted[file] = []
  }))
}
/** one of the sheet's drawn over a place on a canvas; false: its file isn't in yet */
export function drawWallPic(g: CanvasRenderingContext2D, name: keyof typeof WALL_PICS, x: number, y: number, w: number, h: number) {
  const img = got.pieces
  if (!img) return false
  const [sx, sy, sw, sh] = WALL_PICS[name]
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h)
  return true
}
/** the outing's photograph on its canvas; the board in it in Chinese, or Japanese */
export function paintOuting(g: CanvasRenderingContext2D, w: number, h: number, zh: boolean) {
  g.setTransform(1, 0, 0, 1, 0, 0)
  if (!got.outing) { g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, h); return }
  g.imageSmoothingQuality = 'high'
  g.drawImage(got.outing, 0, 0, w, h)
  const k = w / OUTING_PX[0], [x, y, bw, bh] = OUTING_BOARD
  if (!zh) drawWallPic(g, 'outingJa', x * k, y * k, bw * k, bh * k)
}
/** (item 2034, the owner's 「剛開業時是在門口拍張照」) the big frame's picture: the owner at his door on the opening day, till the first trip's photograph takes its
 * place; its little print in the meantime, enlarged, while its file isn't in */
export function paintBigFrame(g: CanvasRenderingContext2D, w: number, h: number, zh: boolean, trip: boolean) {
  if (trip) { paintOuting(g, w, h, zh); return }
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, h)
  g.imageSmoothingQuality = 'high'
  if (!got.opening) { drawWallPic(g, 'opening', 0, 0, w, h); return }
  g.drawImage(got.opening, 0, 0, w, h)
  // (item 2036: what's written on it in Japanese, on a page not in Chinese)
  const k = w / OUTING_PX[0], [x, y, bw, bh] = BIG_OPENING_WORDS
  if (!zh) drawWallPic(g, 'bigOpeningJa', x * k, y * k, bw * k, bh * k)
}
