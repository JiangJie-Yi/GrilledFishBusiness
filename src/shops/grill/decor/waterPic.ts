// (items 1717, 1792) The water dispenser's words and the paper cups' beside it, one picture drawn here for both models (their UVs on its
// bands: blender/waterdispenser.py's panel and the stand's two plates, blender/cuptube.py's bin's word and the tube's): over the taps each
// tap's word and light and a word of care for the hot; on the wooden stand's front, its cups the shop's own and, the paper ones to the right;
// on the bin, what goes in it; on the tube, what's in it and that it's pulled from below. Drawn again in the page's language.
import * as THREE from 'three'
import { ON_LANG } from '@/shops/grill/dining/ambient'

/** its size: 256 across; down it (the glTF's v, its top row first), the panel's 0.3, the stand's two plates a tenth each, the bin's word a
 * quarter, the tube's word the last quarter's left half */
const PIC_W = 256, PIC_H = 512
const PANEL = [0, PIC_H * 0.3], CLEAN = [PIC_H * 0.3, PIC_H * 0.4], USED = [PIC_H * 0.4, PIC_H * 0.5], BIN = [PIC_H * 0.5, PIC_H * 0.75], TUBE = [PIC_H * 0.75, PIC_H]
/** (blender/waterdispenser.py) the taps across the panel's 23 cm (x off its middle: hot, warm, cold), the panel 11 cm high; the stand's plates
 * 8 cm high, the clean one's 17 across, the other's 16 */
const TAPS = { hot: -0.07, warm: 0, cold: 0.07 }
const PANEL_W = 0.23, PANEL_H = 0.11, SIGN_H = 0.08, CLEAN_W = 0.17, USED_W = 0.16
/** (blender/cuptube.py) the bin's word 12.8 x 6.4 cm; the tube's 5.5 round it, 5 high */
const BIN_W = 0.128, BIN_H = 0.064, TUBE_W = 0.0546, TUBE_H = 0.05

const PIC = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = PIC_W
  c.height = PIC_H
  const tex = new THREE.CanvasTexture(c)
  // (the glTF's UVs run top row first: not flipped on upload)
  tex.flipY = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return { c, tex }
})()
type Words = { hot: string; warm: string; cold: string; care: string; own: string; paper: string; bin: string; tube: string; pull: string }
const WORDS: Record<string, Words> = {
  zh: { hot: '熱水', warm: '溫水', cold: '冷水', care: '小心燙', own: '店內自用', paper: '紙杯在右邊', bin: '紙杯回收', tube: '紙杯', pull: '由下方抽取' },
  ja: { hot: '熱湯', warm: '温水', cold: '冷水', care: 'やけど注意', own: '店用', paper: '紙コップは右', bin: '紙コップ回収', tube: '紙コップ', pull: '下から取る' },
  en: { hot: 'HOT', warm: 'WARM', cold: 'COLD', care: 'CAREFUL: HOT', own: 'STAFF ONLY', paper: 'PAPER CUPS', bin: 'USED CUPS', tube: 'CUPS', pull: 'PULL DOWN' },
}
const FONT = '"Arial", "Noto Sans TC", "Noto Sans JP", sans-serif'
/** how much a word's squeezed across to come out its own shape on a band `w` x `h` (metres) drawn over `pw` x `ph` of the picture */
const squeezeOf = (w: number, h: number, pw: number, ph: number) => (h / ph) / (w / pw)
/** a word drawn squeezed across by `sx` about its middle, no wider than `room` (each band is stretched across its face by a different
 * amount: drawn the other way, the words come out their own shape) */
function squeezed(g: CanvasRenderingContext2D, text: string, x: number, y: number, sx: number, room: number) {
  g.save(); g.translate(x, y); g.scale(sx, 1); g.fillText(text, 0, 0, room / sx); g.restore()
}
/** an arrow's head and shaft, pointing right or down (drawn, not a character: the page's fonts have no sure arrow) */
function arrow(g: CanvasRenderingContext2D, x: number, y: number, len: number, w: number, down: boolean, sx: number) {
  g.save(); g.translate(x, y)
  if (down) g.rotate(Math.PI / 2)
  g.scale(down ? 1 : sx, down ? sx : 1)
  g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'
  g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.moveTo(len / 2 - len * 0.32, -len * 0.3); g.lineTo(len / 2, 0); g.lineTo(len / 2 - len * 0.32, len * 0.3)
  g.stroke(); g.restore()
}
function drawPic() {
  if (!PIC) return
  const g = PIC.c.getContext('2d')!
  const lang = (document.documentElement.lang || 'zh').slice(0, 2), w = WORDS[lang] ?? WORDS.zh
  g.clearRect(0, 0, PIC_W, PIC_H)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  // ---- the panel over the taps: each tap's word and its light, the care for the hot under them
  const ph = PANEL[1] - PANEL[0], panelSx = squeezeOf(PANEL_W, PANEL_H, PIC_W, ph)
  g.fillStyle = '#eef0f0'; g.fillRect(0, PANEL[0], PIC_W, ph)
  g.fillStyle = '#2f3437'; g.fillRect(8, PANEL[0] + 8, PIC_W - 16, ph - 16)
  const at = (x: number) => PIC_W / 2 + (x / PANEL_W) * PIC_W
  g.font = `bold ${lang === 'en' ? 28 : 34}px ${FONT}`
  for (const [k, colour, light] of [['hot', '#ff5a4a', '#ff3b2e'], ['warm', '#ffb347', '#ff9a1f'], ['cold', '#58a6ff', '#3d8cff']] as const) {
    g.fillStyle = colour; squeezed(g, w[k], at(TAPS[k]), PANEL[0] + 68, panelSx, 74)
    g.fillStyle = light; g.beginPath(); g.ellipse(at(TAPS[k]), PANEL[0] + 30, 6 * panelSx, 6, 0, 0, Math.PI * 2); g.fill()
  }
  g.fillStyle = '#c9ced1'; g.font = `bold ${lang === 'zh' ? 20 : 16}px ${FONT}`
  squeezed(g, w.care, PIC_W / 2, PANEL[0] + 116, panelSx, PIC_W - 40)
  // ---- the stand's two plates (pale on the dark wood, the words in its brown): its stainless cups the shop's own; the paper ones to the
  // right of it, an arrow to them
  for (const [k, [y0, y1], bw] of [['own', CLEAN, CLEAN_W], ['paper', USED, USED_W]] as const) {
    const bh = y1 - y0, sx = squeezeOf(bw, SIGN_H, PIC_W, bh)
    g.fillStyle = '#f1e6cf'; g.fillRect(0, y0, PIC_W, bh)
    g.fillStyle = '#5a3a22'; g.strokeStyle = '#5a3a22'
    g.font = `bold ${lang === 'en' ? 30 : 34}px ${FONT}`
    if (k === 'paper') {
      // (the word to the left, the arrow after it: room for both across the plate)
      const room = PIC_W - 16 - 30 * sx
      g.textAlign = 'right'
      const tw = Math.min(room, g.measureText(w.paper).width * sx)
      const x0 = (PIC_W - tw - 34 * sx) / 2 + tw
      g.save(); g.translate(x0, y0 + bh / 2 + 2); g.scale(sx, 1); g.fillText(w.paper, 0, 0, room / sx); g.restore()
      g.textAlign = 'center'
      arrow(g, x0 + 20 * sx, y0 + bh / 2 + 1, 24, 4.5, false, sx)
    } else squeezed(g, w.own, PIC_W / 2, y0 + bh / 2 + 2, sx, PIC_W - 16)
  }
  // ---- the bin's word: white, its blue, a cup drawn beside it
  {
    const [y0, y1] = BIN, bh = y1 - y0, sx = squeezeOf(BIN_W, BIN_H, PIC_W, bh)
    g.fillStyle = '#f4f6f8'; g.fillRect(0, y0, PIC_W, bh)
    g.fillStyle = '#1f5fae'; g.fillRect(6, y0 + 6, PIC_W - 12, 8); g.fillRect(6, y1 - 14, PIC_W - 12, 8)
    // (a cup's outline, wide at its mouth, at the left)
    const cx = 44, cy = y0 + bh / 2, ch = 62, top = 22 * sx, foot = 15 * sx
    g.beginPath(); g.moveTo(cx - top, cy - ch / 2); g.lineTo(cx + top, cy - ch / 2); g.lineTo(cx + foot, cy + ch / 2); g.lineTo(cx - foot, cy + ch / 2); g.closePath()
    g.fill()
    g.fillStyle = '#f4f6f8'; g.fillRect(cx - top * 0.8, cy - ch / 2 + 16, top * 1.6, 7)
    g.fillStyle = '#1f5fae'; g.font = `bold ${lang === 'en' ? 40 : 44}px ${FONT}`
    squeezed(g, w.bin, PIC_W / 2 + 36, cy + 2, sx, PIC_W - 104)
  }
  // ---- the tube's word: a white sticker, what's in it and that they're pulled down out of its foot, an arrow down
  {
    const [y0, y1] = TUBE, bh = y1 - y0, half = PIC_W / 2, sx = squeezeOf(TUBE_W, TUBE_H, half, bh)
    g.fillStyle = '#f7f9fb'; g.fillRect(0, y0, half, bh)
    g.fillStyle = '#1f5fae'; g.strokeStyle = '#1f5fae'
    g.font = `bold ${lang === 'en' ? 34 : 38}px ${FONT}`
    squeezed(g, w.tube, half / 2, y0 + 30, sx, half - 12)
    g.font = `bold ${lang === 'zh' ? 19 : 16}px ${FONT}`
    squeezed(g, w.pull, half / 2, y0 + 70, sx, half - 10)
    arrow(g, half / 2, y0 + 104, 28, 5, true, 1)
  }
  PIC.tex.needsUpdate = true
}
drawPic()
if (PIC) ON_LANG.add(drawPic)
/** the picture's material, the dispenser's (its panel, the stand's plates) and the cups' (the tube's sticker, the bin's word) */
export const WATER_PIC_MAT = new THREE.MeshToonMaterial({ map: PIC?.tex ?? null })
WATER_PIC_MAT.name = 'DispPanelPic'
