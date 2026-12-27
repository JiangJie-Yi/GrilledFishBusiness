// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What's written up in the room upstairs: whose turn it is on the duty board (a red magnet by their name, a stamp once they've been round), the
// name on each pudding's lid in the fridge, the month on the calendar, the days gone by struck through and today ringed. One small picture and one draw for all of it, painted again only as what's
// written changes; in what the room's own pictures are in (no program made for it).
import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { BOARD_WORD, MONTH_EN } from '@/data/dormThingsText'
import type { Cuts } from '@/game/staff/dormView'
import { dateAt } from '@/game/world/clock'

const PX = { w: 512, h: 332 }
const FONT = '"LXGW WenKai TC", "Klee One", "Noto Serif TC", serif'
const INK = '#3a2a22', RED = '#b8322a', BLUE = '#2f63b8'
type Cell = readonly [x: number, y: number, w: number, h: number]
/** each one's cell of the picture, and the four corners it's laid on in the room (its top left, top right, bottom left, bottom right; blender/dorm.py's TgDuty, TgCalendar and Pd*) */
const BOARD: Cell = [4, 4, 240, 320], MONTH: Cell = [252, 4, 256, 154], LIDS: readonly Cell[] = [[252, 166, 72, 72], [330, 166, 72, 72], [408, 166, 72, 72]]
const upright = (x0: number, x1: number, y0: number, y1: number, z: number) => [[x0, y1, z], [x1, y1, z], [x0, y0, z], [x1, y0, z]]
const flat = (x: number, y: number, z: number, r: number) => [[x - r, y, z - r], [x + r, y, z - r], [x - r, y, z + r], [x + r, y, z + r]]
const LAID: readonly { cell: Cell; at: readonly (readonly number[])[]; to: readonly number[] }[] = [
  { cell: BOARD, at: upright(-2.5, -2.26, 1.17, 1.49, -1.4025), to: [0, 0, 1] },
  { cell: MONTH, at: upright(0.24, 0.66, 1.101, 1.3535, -1.341), to: [0, 0, 1] },
  ...LIDS.map((cell, k) => ({ cell, at: flat(-2.375, 0.4706, -0.42 + 0.11 * k, 0.0228), to: [0, 1, 0] })),
]

/** what's to be read: whose turn, whether they've been round, those living in, the day; the words' language */
export type Written = { lang: Lang; names: readonly string[]; turn: number; done: boolean; day: number; minute: number }

/** as large as it goes, up to `px`, in `w` across */
function fitted(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, w: number, weight = 700) {
  g.font = `${weight} ${px}px ${FONT}`
  const wide = g.measureText(s).width
  if (wide > w) g.font = `${weight} ${(px * w) / wide}px ${FONT}`
  g.fillText(s, x, y)
}
function board(g: CanvasRenderingContext2D, [x, y, w, h]: Cell, s: Written) {
  const k = s.lang === 'ja' ? 1 : s.lang === 'en' ? 2 : 0
  g.fillStyle = '#f4ecd8'; g.fillRect(x, y, w, h)
  g.fillStyle = RED; g.fillRect(x, y, w, 56)
  g.fillStyle = '#fff6e4'; fitted(g, BOARD_WORD.title[k], x + w / 2, y + 30, 38, w - 24)
  for (let n = 0; n < 3; n++) {
    const top = y + 66 + n * 84, mid = top + 38, name = s.names[n], mine = n === s.turn
    g.fillStyle = mine ? '#fbdf9e' : '#fffaf0'; g.fillRect(x + 12, top, w - 24, 76)
    g.strokeStyle = '#cdbf9e'; g.lineWidth = 2; g.strokeRect(x + 12, top, w - 24, 76)
    if (!name) continue
    g.fillStyle = INK; fitted(g, name, x + (mine ? 116 : 120), mid + 2, 42, mine ? 112 : 180)
    if (!mine) continue
    // (the magnet by whoever's day it is, and a stamp once it's done)
    g.fillStyle = RED; g.beginPath(); g.arc(x + 36, mid, 12, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#e88a7c'; g.beginPath(); g.arc(x + 32, mid - 4, 3.6, 0, Math.PI * 2); g.fill()
    if (!s.done) continue
    g.save(); g.translate(x + w - 44, mid); g.rotate(-0.2)
    g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.stroke()
    g.fillStyle = RED; fitted(g, BOARD_WORD.stamp[k], 0, 1, 30, 38)
    g.restore()
  }
}
function month(g: CanvasRenderingContext2D, [x, y, w, h]: Cell, s: Written) {
  const now = dateAt({ day: s.day, minute: s.minute }), m = now.getMonth(), today = now.getDate(), first = new Date(now.getFullYear(), m, 1).getDay(), days = new Date(now.getFullYear(), m + 1, 0).getDate()
  const cw = (w - 16) / 7, ch = 21, top = y + 26
  g.fillStyle = '#f7f2e6'; g.fillRect(x, y, w, h)
  g.fillStyle = RED; fitted(g, s.lang === 'en' ? MONTH_EN[m] : `${m + 1}月`, x + w / 2, y + 13, 20, w - 20)
  for (let d = 1; d <= days; d++) {
    const c = (first + d - 1) % 7, r = Math.floor((first + d - 1) / 7), cx = x + 8 + (c + 0.5) * cw, cy = top + (r + 0.5) * ch
    g.fillStyle = c === 0 ? RED : c === 6 ? BLUE : INK
    fitted(g, String(d), cx, cy + 1, 16, cw)
    if (d < today) { g.strokeStyle = 'rgba(90,80,70,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 9, cy + 7); g.lineTo(cx + 9, cy - 7); g.stroke() }
    if (d === today) { g.strokeStyle = '#e0402f'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 14.5, 10.5, -0.12, 0, Math.PI * 2); g.stroke() }
  }
}
function lid(g: CanvasRenderingContext2D, [x, y, w, h]: Cell, name: string) {
  g.fillStyle = '#f6e3a4'; g.fillRect(x, y, w, h)
  g.fillStyle = '#fbf1cc'; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.46, 0, Math.PI * 2); g.fill()
  // (a strip of tape with their name in felt pen)
  g.fillStyle = '#ffffff'; g.fillRect(x + 6, y + h / 2 - 15, w - 12, 30)
  g.fillStyle = INK; fitted(g, name, x + w / 2, y + h / 2 + 1, 25, w - 18)
}

export class Writing {
  readonly mesh: THREE.Mesh
  private readonly g: CanvasRenderingContext2D
  private readonly tex: THREE.CanvasTexture
  private readonly index: THREE.BufferAttribute
  private key = ''
  private mask = -1
  private asked = ''
  private gone = false
  constructor(emissive: THREE.Color) {
    const c = document.createElement('canvas')
    c.width = PX.w; c.height = PX.h
    this.g = c.getContext('2d')!
    this.g.textAlign = 'center'; this.g.textBaseline = 'middle'
    this.tex = new THREE.CanvasTexture(c)
    this.tex.colorSpace = THREE.SRGBColorSpace
    this.tex.anisotropy = 4
    const pos: number[] = [], nor: number[] = [], uv: number[] = []
    for (const { cell: [x, y, w, h], at, to } of LAID) {
      for (const p of at) { pos.push(...p); nor.push(...to) }
      const u0 = (x + 0.5) / PX.w, u1 = (x + w - 0.5) / PX.w, v0 = 1 - (y + 0.5) / PX.h, v1 = 1 - (y + h - 0.5) / PX.h
      uv.push(u0, v0, u1, v0, u0, v1, u1, v1)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    this.index = new THREE.BufferAttribute(new Uint16Array(LAID.length * 6), 1)
    geo.setIndex(this.index)
    geo.setDrawRange(0, 0)
    // (laid over what it's written on, and over that lit under the pointer (rooms/dorm/lit))
    const mat = new THREE.MeshToonMaterial({ name: 'DormWriting', map: this.tex, emissive, emissiveIntensity: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })
    this.mesh = new THREE.Mesh(geo, mat)
    this.mesh.name = 'dorm-writing'
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.raycast = () => {}
    this.mesh.userData.inked = true
  }
  /** (each frame) which of it's to be seen: the board and the calendar while the walls they're on are, the lids of the puddings that are (`lids`: a bit to each) */
  show(away: Readonly<Cuts>, lids: number) {
    const mask = (away.closet ? 0 : 1) | (away.back ? 0 : 2) | (lids << 2)
    if (mask === this.mask) return
    this.mask = mask
    let n = 0
    for (let k = 0; k < LAID.length; k++) if (mask & (1 << k)) for (const i of [0, 2, 1, 1, 2, 3]) this.index.array[n++] = k * 4 + i
    this.mesh.geometry.setDrawRange(0, n)
    this.mesh.visible = n > 0
    this.index.needsUpdate = true
  }
  /** painted again if it isn't what's written already */
  write(s: Written) {
    const key = `${s.lang}|${s.names.join()}|${s.turn}|${s.done}|${s.day}`
    if (key === this.key) return
    this.key = key
    this.paint(s)
    const text = s.names.join('') + BOARD_WORD.title.join('') + BOARD_WORD.stamp.join('') + '0123456789月' + MONTH_EN.join('')
    if (text === this.asked) return
    this.asked = text
    // (again once the letters are here, if they weren't)
    void document.fonts?.load(`700 40px "LXGW WenKai TC"`, text).then(() => { if (!this.gone && key === this.key) this.paint(s) }).catch(() => {})
  }
  private paint(s: Written) {
    board(this.g, BOARD, s); month(this.g, MONTH, s)
    for (let k = 0; k < 3; k++) lid(this.g, LIDS[k], s.names[k] ?? '')
    this.tex.needsUpdate = true
  }
  /** (its shape and its material go with the room's own) */
  dispose() { this.gone = true }
}
