import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type QrPage } from '@/game/guests/qrOrder'
import { unit2 } from '@/game/staff/commute'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { NO_RAY } from '@/scene/interact/pickable'
import { PHONE, PHONE_CASES, phonePieces } from '@/scene/people/phoneLook'
import { useCarriedFrame } from './carried'
import { phoneInTray, QR, QR_MOST, qrPhoneAt } from './qrScan'
import { SEAT_TRAYS, type PlaceAt } from './seatTrays'

/** how wide one's drawn (the bar's units: as big as in anyone's hand, item 1951's), and what makes its model's so */
const WIDE = 0.085, K = WIDE / PHONE.w
/** its screen's pages, side by side in one picture (px a page) */
const PAGES: readonly QrPage[] = ['camera', 'found', 'menu', 'done', 'off'], PW = 128, PH = 256
/** the pages: pictures only, nothing to read in one language or another */
function paintPages(g: CanvasRenderingContext2D) {
  const rr = (x: number, y: number, w: number, h: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
  /** the card at the window's foot, as its camera has it */
  const card = (x: number, y: number) => {
    rr(x, y, 84, 100, 5, '#f3ead6')
    rr(x, y, 84, 20, 5, '#b3261e'); g.fillRect(x, y + 12, 84, 8)
    g.fillStyle = '#f7eedd'
    for (let i = 0; i < 4; i++) g.fillRect(x + 14 + i * 15, y + 5, 10, 10)
    g.fillStyle = '#1d1712'
    const s = 5
    for (let r = 0; r < 13; r++) for (let q = 0; q < 13; q++) {
      const eye = (a: number, b: number) => a >= 0 && a < 4 && b >= 0 && b < 4
      const corner = eye(r, q) || eye(r, 12 - q) || eye(12 - r, q)
      const er = r < 4 ? r : 12 - r, eq = q < 4 ? q : 12 - q
      if (corner ? er === 0 || er === 3 || eq === 0 || eq === 3 || (er > 0 && er < 3 && eq > 0 && eq < 3 && er + eq < 3) : Math.sin(r * 12.9 + q * 78.2) * 43758.5 % 1 > 0.05) g.fillRect(x + 9.5 + q * s, y + 27 + r * s, s, s)
    }
  }
  PAGES.forEach((page, i) => {
    g.save()
    g.translate(i * PW, 0)
    g.beginPath(); g.rect(0, 0, PW, PH); g.clip()
    if (page === 'off') {
      // (item 1966: put away, its glass dark, the room's light a band across it)
      g.fillStyle = '#15161b'; g.fillRect(0, 0, PW, PH)
      g.fillStyle = 'rgba(150,165,190,.13)'; g.beginPath(); g.moveTo(PW * 0.62, 0); g.lineTo(PW, 0); g.lineTo(PW, PH * 0.3); g.lineTo(0, PH); g.lineTo(0, PH * 0.74); g.fill()
    } else if (page === 'camera' || page === 'found') {
      g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, PW, PH)
      g.fillStyle = '#c99a5c'; g.fillRect(0, 176, PW, 80)
      card(22, 70)
      const ok = page === 'found', c = ok ? '#45d06a' : '#ffffff'
      g.strokeStyle = c; g.lineWidth = ok ? 7 : 5; g.lineCap = 'round'
      for (const [x, y, sx, sy] of [[12, 60, 1, 1], [116, 60, -1, 1], [12, 182, 1, -1], [116, 182, -1, -1]] as const) { g.beginPath(); g.moveTo(x + sx * 22, y); g.lineTo(x, y); g.lineTo(x, y + sy * 22); g.stroke() }
      if (ok) { g.fillStyle = c; g.beginPath(); g.arc(64, 222, 17, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(55, 222); g.lineTo(62, 229); g.lineTo(74, 215); g.stroke() }
      else { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(64, 226, 14, 0, Math.PI * 2); g.fill() }
    } else {
      g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, PW, PH)
      g.fillStyle = '#b3261e'; g.fillRect(0, 0, PW, 44)
      g.fillStyle = '#ffd9a0'; g.beginPath(); g.moveTo(64, 7); g.bezierCurveTo(80, 20, 76, 38, 64, 38); g.bezierCurveTo(52, 38, 48, 26, 56, 20); g.bezierCurveTo(58, 26, 62, 22, 64, 7); g.fill()
      if (page === 'menu') {
        // (three dishes, each its picture, its name and its price; what's been put in, and the button)
        for (const [k, c] of ['#8fb1c4', '#c98a4b', '#7fa35a'].entries()) {
          const y = 54 + k * 48
          rr(8, y, 44, 40, 6, '#e9dcc4')
          g.fillStyle = c; g.beginPath(); g.ellipse(30, y + 20, 16, 8, -0.2, 0, Math.PI * 2); g.fill()
          g.fillStyle = '#5b3d28'; g.fillRect(60, y + 7, 44, 7)
          g.fillStyle = '#b9a88f'; g.fillRect(60, y + 20, 30, 5)
          g.fillStyle = '#b3261e'; g.fillRect(60, y + 31, 22, 6)
          rr(102, y + 24, 18, 14, 7, k === 1 ? '#b3261e' : '#d9c6a6')
        }
        rr(8, 206, 112, 38, 10, '#b3261e'); g.fillStyle = '#fbf6ec'; g.fillRect(38, 221, 52, 8)
      } else {
        g.fillStyle = '#2f9e52'; g.beginPath(); g.arc(64, 126, 36, 0, Math.PI * 2); g.fill()
        g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'
        g.beginPath(); g.moveTo(46, 127); g.lineTo(59, 141); g.lineTo(84, 111); g.stroke()
        g.fillStyle = '#5b3d28'; g.fillRect(34, 184, 60, 8)
        g.fillStyle = '#b9a88f'; g.fillRect(44, 200, 40, 6)
      }
    }
    g.restore()
  })
}
let parts: { body: THREE.BufferGeometry; pages: Record<QrPage, THREE.BufferGeometry>; screen: THREE.MeshBasicMaterial; made: (tint: string) => THREE.Group } | null = null
/** the phone made up: its case (white, its owner's colour on it), glass and lenses in one; its screen, a page of the picture on it */
function partsOf() {
  if (parts) return parts
  const c = document.createElement('canvas')
  c.width = PW * PAGES.length; c.height = PH
  paintPages(c.getContext('2d')!)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const all = phonePieces(), col = new THREE.Color()
  const body = mergeGeometries(all.filter((p) => p.pic !== 4).map((p) => {
    const n = p.geo.attributes.position.count, rgb = new Float32Array(n * 3)
    col.set(p.colour)
    for (let i = 0; i < n; i++) rgb.set([col.r, col.g, col.b], i * 3)
    p.geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    return p.geo
  }))
  const lit = all.find((p) => p.pic === 4)!.geo, uv0 = lit.attributes.uv
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (let i = 0; i < uv0.count; i++) { u0 = Math.min(u0, uv0.getX(i)); u1 = Math.max(u1, uv0.getX(i)); v0 = Math.min(v0, uv0.getY(i)); v1 = Math.max(v1, uv0.getY(i)) }
  const pages = {} as Record<QrPage, THREE.BufferGeometry>
  PAGES.forEach((page, i) => {
    const g = lit.clone(), uv = g.attributes.uv.clone() as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + 0.01 + 0.98 * ((uv0.getX(k) - u0) / (u1 - u0))) / PAGES.length, (uv0.getY(k) - v0) / (v1 - v0))
    g.setAttribute('uv', uv)
    pages[page] = g
  })
  const screen = new THREE.MeshBasicMaterial({ map })
  const made = (tint: string) => {
    const g = new THREE.Group(), m = new THREE.Mesh(body, new THREE.MeshToonMaterial({ color: tint, vertexColors: true })), s = new THREE.Mesh(pages.menu, screen)
    m.castShadow = true
    m.raycast = s.raycast = NO_RAY
    m.name = 'qr-phone'; s.name = 'qr-phone-screen'
    m.scale.setScalar(K); s.scale.setScalar(K)
    g.add(m, s)
    inkModel(g, (x) => x === s, { width: 0.0011 / K, weld: true })
    return g
  }
  return (parts = { body, pages, screen, made })
}
// (none out till the night's first customer orders: its programs made with the shop's)
if (typeof document !== 'undefined') warmLater(partsOf().made('#ffffff'))

const M = new THREE.Matrix4(), INV = new THREE.Matrix4()
/** (item 1957) The phones out over the bar, each in its customer's hand (guestbar/qrScan: where), its page as far as they've got; (item 1966) and those lying in the drawers that are out just
 * now, and one a server's found in one (`place`: a place by its number). Drawn after the figures, by the same clock as their hands; nothing's shown while none's out: no draw */
export const QrPhones = memo(function QrPhones({ clock, place }: { clock: { current: number }; place: (seat: number) => PlaceAt | null }) {
  const root = useRef<THREE.Group>(null), was = useRef(0)
  const pool = useMemo(() => Array.from({ length: QR_MOST + 2 }, () => { const g = partsOf().made('#ffffff'); g.visible = false; g.matrixAutoUpdate = false; return g }), [])
  useEffect(() => () => { for (const g of pool) ((g.children[0] as THREE.Mesh).material as THREE.Material).dispose() }, [pool])
  useCarriedFrame(() => {
    const r = root.current
    const found = SEAT_TRAYS.inHand
    if (!r || (!QR.acts.size && !SEAT_TRAYS.phones.size && !found && !was.current)) return
    r.updateWorldMatrix(true, false)
    INV.copy(r.matrixWorld).invert()
    let n = 0
    const show = (id: number, page: QrPage, frame: THREE.Object3D) => {
      const g = pool[n]
      if (!g) return
      n++
      const body = g.children[0] as THREE.Mesh, screen = g.children[1] as THREE.Mesh
      ;(body.material as THREE.MeshToonMaterial).color.set(PHONE_CASES[Math.floor(unit2(id, 53) * PHONE_CASES.length)])
      screen.geometry = partsOf().pages[page]
      g.matrix.multiplyMatrices(INV, frame.matrixWorld).multiply(M)
      g.matrixWorldNeedsUpdate = true
      g.visible = true
    }
    for (const a of QR.acts.values()) { const b = qrPhoneAt(a, clock.current, M); if (b.up > 0.02) show(a.id, b.page, a.seat.frame) }
    for (const [seat, id] of SEAT_TRAYS.phones) {
      const st = SEAT_TRAYS.at[seat] > 0.004 && !QR.acts.has(id) ? place(seat) : null
      if (st) { phoneInTray(st, seat, M); show(id, 'off', st.frame) }
    }
    const by = found?.shown ? place(found.seat) : null
    if (found && by) { M.copy(found.m); show(found.id, 'off', by.frame) }
    for (let i = n; i < was.current; i++) pool[i].visible = false
    was.current = n
  })
  return <group ref={root} name="qr-phones">{pool.map((g, i) => <primitive key={i} object={g} />)}</group>
})
