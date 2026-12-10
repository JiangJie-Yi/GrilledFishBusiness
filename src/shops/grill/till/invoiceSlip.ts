// The invoice on paper (item 1409, the owner's 「會有兩個地方會印發票」): the slip the register or the tablet's printer feeds out, bent as paper off
// a roll is; its picture (a Taiwanese electronic invoice's proof slip, 電子發票證明聯, its shop, numbers and codes made up). One at a time, as
// payments are: one shape bent afresh as it goes (no new one a frame) and one picture drawn again for each. guestbar/register puts it where
// it is: standing out of its slot, in a hand, on the change tray.
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { SELLER_ID, type Invoice } from '@/game/money/invoice'

/** its size (the till's frame, metres: a 57 mm roll's width, cut short) */
export const SLIP = { w: 0.056, h: 0.088 } as const
const SEG = 6, ROW = SEG + 1
/**
 * the slip's shape: a strip of six pieces, its front and its back (24 triangles). Its own frame: +y along it from its foot to its head, +z out
 * of its printed face. The back's points all on one white spot of the picture
 */
export function slipGeometry() {
  const g = new THREE.BufferGeometry(), n = ROW * 4
  const uv = new Float32Array(n * 2), index: number[] = []
  // (the points: the front's row by row, left and right, then the back's)
  for (let i = 0; i < ROW; i++) {
    const a = i * 2, b = ROW * 2 + i * 2
    uv.set([0, i / SEG, 1, i / SEG], a * 2)
    uv.set([0.013, 0.5, 0.013, 0.5], b * 2)
    if (i < SEG) index.push(a, a + 1, a + 3, a, a + 3, a + 2, b + 1, b, b + 2, b + 1, b + 2, b + 3)
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(index)
  bendSlip(g, 1, 0, 0)
  // (moved about by its group, always near the till: never left out by a shape worked out for another bend)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SLIP.h * 1.1)
  return g
}
/**
 * the slip bent: `out` of it (0 to 1: the head's end, the rest still in the machine), its way leaning from `foot` at its foot to `head` at its
 * head (radians, back away from its printed face), its foot at its frame's origin, or with `byHead` its head there
 */
export function bendSlip(g: THREE.BufferGeometry, out: number, foot: number, head: number, byHead = false) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute
  const step = (SLIP.h * out) / SEG, hw = SLIP.w / 2
  let y = 0, z = 0
  if (byHead) for (let i = 0; i < SEG; i++) { const a = foot + ((head - foot) * (i + 0.5)) / SEG; y -= step * Math.cos(a); z += step * Math.sin(a) }
  for (let i = 0; i < ROW; i++) {
    const a = foot + ((head - foot) * i) / SEG, ny = Math.sin(a), nz = Math.cos(a), f = i * 2, b = ROW * 2 + i * 2, v = 1 - out * (1 - i / SEG)
    p.setXYZ(f, -hw, y, z); p.setXYZ(f + 1, hw, y, z); p.setXYZ(b, -hw, y, z); p.setXYZ(b + 1, hw, y, z)
    n.setXYZ(f, 0, ny, nz); n.setXYZ(f + 1, 0, ny, nz); n.setXYZ(b, 0, -ny, -nz); n.setXYZ(b + 1, 0, -ny, -nz)
    uv.setY(f, v); uv.setY(f + 1, v)
    const m = foot + ((head - foot) * (i + 0.5)) / SEG
    y += step * Math.cos(m)
    z -= step * Math.sin(m)
  }
  p.needsUpdate = n.needsUpdate = uv.needsUpdate = true
}

/** (its picture: 57 by 90 mm at four dots a millimetre) */
const W = 228, H = 360
const PAPER = '#fcfbf8', INK = '#26262a'
const PICTURE = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { g: c.getContext('2d')!, t }
})()
/** (its paper as the notes are drawn: toon, its picture on it) */
export const SLIP_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: PICTURE?.t ?? null })
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Mesh(slipGeometry(), SLIP_MAT)); warmLater(g) }

/** figures scattered from an invoice's number, for its codes: made up, they read as nothing */
const dots = (seed: number) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
/** a square of made-up code, 21 by 21, its three corners' rings */
function squareCode(g: CanvasRenderingContext2D, x: number, y: number, cell: number, rnd: () => number) {
  for (let j = 0; j < 21; j++) {
    for (let i = 0; i < 21; i++) {
      const cx = i < 8 ? i : i > 12 ? 20 - i : -1, cy = j < 8 ? j : j > 12 ? 20 - j : -1
      const corner = cx >= 0 && cy >= 0 && !(i > 12 && j > 12)
      const d = corner ? Math.max(Math.abs(cx - 3), Math.abs(cy - 3)) : -1
      if (corner ? d === 3 || d <= 1 : rnd() < 0.48) g.fillRect(x + i * cell, y + j * cell, cell, cell)
    }
  }
}
/** the invoice printed: its picture drawn for `v` */
export function drawInvoice(v: Invoice) {
  if (!PICTURE) return
  const { g, t } = PICTURE, SANS = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif'
  const rnd = dots(Number(v.no.replace(/\D/g, '')) ^ 0x2545f491)
  g.fillStyle = PAPER
  g.fillRect(0, 0, W, H)
  g.fillStyle = INK
  g.textBaseline = 'alphabetic'
  const mid = (text: string, y: number, font: string) => { g.font = `${font} ${SANS}`; g.textAlign = 'center'; g.fillText(text, W / 2, y, W - 20) }
  mid('火鉢居酒屋', 34, '900 25px')
  mid('電子發票證明聯', 68, '700 26px')
  mid(v.period, 101, '900 31px')
  mid(v.no, 135, '900 31px')
  g.font = `500 14px ${SANS}`
  g.textAlign = 'left'
  g.fillText(v.at, 16, 157)
  g.fillText(`隨機碼 ${v.code}`, 16, 176)
  g.fillText(`賣方 ${SELLER_ID}`, 16, 195)
  g.textAlign = 'right'
  g.fillText(`總計 ${v.total.toLocaleString('en-US')}`, W - 16, 176)
  // (the bars across it, and the two square codes)
  for (let x = 16; x < W - 18;) { const w = 1 + Math.floor(rnd() * 3); g.fillRect(x, 204, w, 30); x += w + 1 + Math.floor(rnd() * 3) }
  squareCode(g, 18, 246, 4, rnd)
  squareCode(g, W - 18 - 84, 246, 4, rnd)
  t.needsUpdate = true
}
drawInvoice({ period: '115年11-12月', no: 'GK-20481216', at: '2026-12-10 18:30:00', code: '0418', total: 0 })
