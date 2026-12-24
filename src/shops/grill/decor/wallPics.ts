// The photographs and the signed boards on the wall by the way in, as the files they're served in (item 1880, the owner's 「員工合照以及美食家簽名可以
// 更細緻、自然、真實些」; they were painted here on a canvas, the shop's people flat and round-faced, the signatures and the lettering a font's). The
// photographs are taken of the game's own figures and its own room (blender/wallphotos.py: the sun, a lens and its focus), then printed (film's grain,
// faded blacks, the camera's date) and framed; the signed boards written stroke by stroke by a hand of each signer's own (blender/wallhand.py,
// blender/wallpieces.py, which makes both files). Their clothes or their faces changed: run those again.
import * as THREE from 'three'
import { whenDrawn } from '@/scene/render/flatGate'

type Rect = readonly [number, number, number, number]
/** each file (public/textures/wall): the outing's picture, frame and mount and all; and the rest of them on one sheet */
type WallFile = 'outing' | 'pieces'
/** where each is on pieces.webp (pixels; blender/wallpieces.py's AT, and it prints them): two a millimetre, those of the signed board's as they go on
 * its canvas (WALL_SIGNS at SIGNS_PX) */
export const WALL_PICS = {
  shikishi: [0, 0, 440, 490], round: [444, 0, 360, 360], black: [392, 798, 340, 240], wood: [392, 1042, 380, 240], gold: [116, 798, 272, 300], tanzaku: [0, 494, 112, 640],
  polaroid: [808, 0, 184, 220], opening: [116, 494, 400, 300], celebrity: [520, 494, 400, 300],
  toast: [116, 1102, 244, 144], night: [736, 798, 236, 140], fish: [776, 942, 172, 168], cat: [808, 224, 148, 140],
  // (for a page in Japanese or English: the words on the opening's print, the board the owner holds up in the outing's)
  openingJa: [776, 1114, 204, 42], outingJa: [776, 1160, 192, 89],
} satisfies Record<string, Rect>
/** where those last two go: on the opening's picture, on the outing's */
export const OPENING_WORDS: Rect = [28, 28, 204, 42], OUTING_BOARD: Rect = [273, 570, 192, 89]
/** the outing's picture's size */
export const OUTING_PX: [number, number] = [1024, 803]

const got: Partial<Record<WallFile, HTMLImageElement>> = {}
const wanted: Partial<Record<WallFile, (() => void)[]>> = {}
/** `then` called once a file's in (each canvas it's drawn on painted again); asked for the first time it's wanted, with the shop's own files */
export function whenWallPic(file: WallFile, then: () => void) {
  const list = wanted[file]
  if (list) { list.push(then); if (got[file]) then(); return }
  wanted[file] = [then]
  whenDrawn(() => new THREE.ImageLoader().load(`${import.meta.env.BASE_URL}textures/wall/${file}.webp`, (img) => {
    got[file] = img
    for (const f of wanted[file] ?? []) f()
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
