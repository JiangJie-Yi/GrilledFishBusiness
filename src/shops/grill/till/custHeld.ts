// What a customer holds out over the till besides their money (item 1409): their phone, their carrier's barcode on its screen, turned face down
// over the scanner; their card, over the reader (item 1133 had their hand go to it with nothing in it). Each made once and shared, as one
// pays at a time; coloured as each customer's own (the phone as the one they're on at their table, scene/people/phoneLook). guestbar/register
// puts them with their hand.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PHONE, PHONE_CASES, phonePieces } from '@/scene/people/phoneLook'
import { hash } from '@/scene/people/Person3D'
import { colourVertices } from '@/scene/render/StaticBatch'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { carrierCode } from '@/game/money/invoice'

/** (their colours on their points, one plain toon material for both) */
const HELD_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true })
/** a shape with each of its points the one colour */
const coloured = (g: THREE.BufferGeometry, c: string) => { colourVertices(g, new THREE.Color(c)); return g }
/** the colour of a shape's first `n` points changed */
const TINT = new THREE.Color()
function tint(g: THREE.BufferGeometry, n: number, colour: string) {
  const a = g.attributes.color as THREE.BufferAttribute
  TINT.set(colour)
  for (let i = 0; i < n; i++) a.setXYZ(i, TINT.r, TINT.g, TINT.b)
  a.needsUpdate = true
}

/** the phone's screen: the carrier's page of the app, its bars and what they say */
const PW = 128, PH = 256
const SCREEN = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = PW
  c.height = PH
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { g: c.getContext('2d')!, t }
})()
function drawCarrier(id: number) {
  if (!SCREEN) return
  const { g, t } = SCREEN, code = carrierCode(id), SANS = '"Noto Sans TC", "Microsoft JhengHei", sans-serif'
  g.fillStyle = '#eef1f4'
  g.fillRect(0, 0, PW, PH)
  g.fillStyle = '#2b7a78'
  g.fillRect(0, 0, PW, 40)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#ffffff'
  g.font = `700 16px ${SANS}`
  g.fillText('手機條碼', PW / 2, 25)
  g.fillStyle = '#ffffff'
  g.beginPath(); g.roundRect(8, 58, PW - 16, 112, 8); g.fill()
  // (the bars: theirs, by their code; made up, they read as nothing)
  g.fillStyle = '#111111'
  for (let x = 17, i = 0; x < PW - 18; i++) { const w = 1 + (Math.imul(code.charCodeAt(1 + (i % 7)) + i * 31, 0x9e3779b1) >>> 29) % 4; g.fillRect(x, 70, w, 68); x += w + 1 + (code.charCodeAt(1 + ((i * 3) % 7)) + i) % 3 }
  g.font = '700 15px "Courier New", monospace'
  g.fillText(code, PW / 2, 154)
  g.fillStyle = '#7b8794'
  g.font = `500 12px ${SANS}`
  g.fillText('發票存入載具', PW / 2, 196)
  g.fillStyle = '#c3cad2'
  g.beginPath(); g.roundRect(PW / 2 - 20, PH - 12, 40, 4, 2); g.fill()
  t.needsUpdate = true
}

/** their phone, its middle at its group's origin (phoneLook's frame: along it +y, its screen on its -z side); in the figure's units, as drawn at
 * a customer's own size */
function makePhone() {
  const group = new THREE.Group()
  group.name = 'till-phone'
  const pieces = phonePieces(), shown = pieces.filter((p) => p.pic !== 4)
  const body = mergeGeometries(shown.map((p) => coloured(p.geo, p.colour)))!
  const caseN = pieces.find((p) => p.pic === 5)!.geo.attributes.position.count
  for (const p of shown) p.geo.dispose()
  const mesh = new THREE.Mesh(body, HELD_MAT)
  group.add(mesh)
  inkModel(mesh, () => false, { width: 0.0022, weld: true })
  // (the screen: its right edge, seen from in front, at -x, as phoneLook's)
  const screen = pieces.find((p) => p.pic === 4)!.geo
  screen.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
  group.add(new THREE.Mesh(screen, new THREE.MeshBasicMaterial({ map: SCREEN?.t ?? null, toneMapped: false })))
  return { group, body, caseN }
}
/** a card's size (the till's frame: a real one's, to the phone in their hand), and the cards they have */
const CARD = { w: 0.038, h: 0.06, d: 0.0014 }
const CARDS = ['#20385f', '#c8a44a', '#26272b', '#e8e6e0', '#a32a33', '#2f7d78', '#6a4c93', '#3d73b8']
/** their card, its middle at its group's origin: along it +y, its face (the chip) +z */
function makeCard() {
  const group = new THREE.Group()
  group.name = 'till-credit-card'
  const flat = (w: number, h: number, y: number, z: number, c: string) => coloured(new THREE.PlaneGeometry(w, h).toNonIndexed().translate(0, y, z), c)
  const body = coloured(new THREE.BoxGeometry(CARD.w, CARD.h, CARD.d).toNonIndexed(), '#ffffff')
  const back = flat(CARD.w, 0.009, CARD.h / 2 - 0.011, 0.0002, '#17171a').rotateY(Math.PI)
  const all = mergeGeometries([body, flat(0.0095, 0.0075, 0.011, CARD.d / 2 + 0.0002, '#e3c069'), back.translate(0, 0, -CARD.d / 2 - 0.0002)])!
  const mesh = new THREE.Mesh(all, HELD_MAT)
  group.add(mesh)
  inkModel(mesh, () => false, { width: 0.0014, weld: true })
  return { group, body: all, n: body.attributes.position.count }
}

const PHONE_HELD = typeof document === 'undefined' ? null : makePhone()
const CARD_HELD = typeof document === 'undefined' ? null : makeCard()
if (PHONE_HELD && CARD_HELD) for (const o of [PHONE_HELD.group, CARD_HELD.group]) { const g = new THREE.Group(); g.add(o.clone()); warmLater(g) }
for (const h of [PHONE_HELD, CARD_HELD]) if (h) { h.group.visible = false; h.group.traverse((o) => { o.raycast = () => {} }) }
/** the two, to be put in the till's frame (guestbar/register), and what they're held by: the phone's half length */
export const HELD = { phone: PHONE_HELD?.group ?? null, card: CARD_HELD?.group ?? null }
export const PHONE_HALF = PHONE.h / 2, CARD_HALF = CARD.h / 2

/** the phone and the card made a customer's own */
let whose = -1
export function heldBy(id: number) {
  if (whose === id) return
  whose = id
  if (PHONE_HELD) tint(PHONE_HELD.body, PHONE_HELD.caseN, PHONE_CASES[Math.floor(hash(id, 53) * PHONE_CASES.length)])
  if (CARD_HELD) tint(CARD_HELD.body, CARD_HELD.n, CARDS[Math.floor(hash(id, 59) * CARDS.length)])
  drawCarrier(id)
}
