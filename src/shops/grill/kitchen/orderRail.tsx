/**
 * The kitchen's order printer and its ticket rail (item 1539, the owner's 「接單的時候也得有鈴聲、互動」): on the cook table beyond the second
 * cook's board, between the bamboo basket and the hearth's corner (blender/orderprinter.py), where he looks up from it and the owner at the
 * fire beside him sees it too. Every order sent to the kitchen (ui/kit/ticketStore) rings the printer's bell as it comes, a busy moment's once, and prints
 * its ticket up out of the printer's top, line by line, as heard (sounds/orderBell); printed, it's torn off and pushed up into the rail over
 * it, the newest by the printer and the older ones along to the left, and one of the kitchen answers its call (crewTalk's crewTicket) with a
 * nod, the second cook at his board with a hand up as he does. Its lines are crossed off as their dishes go out; it's lifted off the rail
 * once they're all out, or its customer's gone. Pointed at, a ticket says whose it is and what; a click on it or the printer lists them all
 * (ui/panels/KitchenTickets).
 *
 * The tickets are one mesh of paper strips (SLIPS of them, each bent along its length, its front and back), their pictures one canvas, a cell
 * a strip, drawn again only as a ticket changes: one draw, one picture, made at load and kept (no new material, texture or program while the
 * shop's open); the strips' points are written only while one's printing, going up, sliding along the rail or coming off it, and nothing's
 * made in a frame.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { DOWN_MS, nextClip, onRail, RAIL_PLACES, type Ticket } from '@/game/kitchen/orderTickets'
import { STAFF_TALK } from '@/game/world/shopState'
import { setTip } from '@/scene/interact/hoverTip'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { mergeByMaterial, plainColours } from '@/scene/render/StaticBatch'
import { ALONG, FETCHER, LAY, OWNER_GRILL, seenLately, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { orderBell, orderPrint, ticketClip, ticketTear } from '@/shops/grill/sounds/orderBell'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { crewTicket } from '@/shops/grill/staff/crewTalk'
import { ticketPaper } from '@/shops/grill/stock/inUse'
import { openTickets, ticketClipped, ticketList, ticketTick, ticketVer } from '@/ui/kit/ticketStore'
import { lineName, ticketHead, ticketTime, ticketWords } from '@/ui/kit/ticketWords'

const URL = import.meta.env.BASE_URL + 'models/orderPrinter.glb'
/** where it stands (the room's frame: Roasting puts it with the table): on the cook table beyond the cutting board (its far edge at lay 1.116,
 * the stand's front at 0.645), between the basket (its rim 2 cm off the stand's corner) and the hearth's frame (from along -0.209, 3.6 cm
 * off), the fan's peg (lay 0.84) clear behind; its front to the cooks (LAY), its foot 1.5 mm over the table's top (y 0) (measured,
 * tests/e2e/_lip1539.mjs outside git) */
// (item 2025: the hearth's frame comes to along -0.55 now: 0.36 further from it and 0.62 toward the customers, clear of the basket and of the frame by 5 cm each)
const AT = new THREE.Vector3().addScaledVector(ALONG, -0.905).addScaledVector(LAY, -0.17).setY(0.0015)
const YAW = Math.atan2(LAY.x, LAY.z)
/** the stand as made is K times its first size (blender/orderprinter.py): the tickets are worked out in that first size, drawn K times over */
const K = 1.5
/** (in its own frame at its first size) the middle of the printer's slot, where the paper comes up; the rail's gap between its back plate
 * (front at z -0.102) and its lip (back at -0.096, y 0.375..0.395), a ticket's top up in it 1 cm behind the lip; the places along it, the
 * newest's by the printer (+x) */
const SLOT = new THREE.Vector3(0.1, 0.1415, 0.055)
const RAIL = { y: 0.385, z: -0.1015, dz: 0.0005, newest: 0.15, oldest: -0.15, step: 0.095 }
/** a ticket's paper: as wide as this, as long as it has lines (a cell of the picture is the longest) */
const SLIP_W = 0.08, CELL_L = 0.16
const slipLength = (t: Ticket) => Math.min(CELL_L, 0.06375 + 0.0125 * t.dishes.length)
/** how far its paper curls back coming up out of the printer (1/m) */
const CURL = 4.5
/** how long a printed ticket hangs before it's torn off; its way up into the rail, the part of it that's up under the rail (then pushed up
 * into it), and how far under (ms, m) */
const HANG_MS = 380, CLIP_MS = 460, UNDER_K = 0.62, UNDER = 0.035
/** the strips: how many at once, and each one's rows along it */
const SLIPS = 12, SEG = 4, ROWS = SEG + 1, VPS = ROWS * 4, TPS = SEG * 4

/** the tickets' picture: COLS by 2 cells, a strip's each, 128 by 256 (a cell CELL_L long) */
const COLS = 6, CW = 128, CH = 256, AW = COLS * CW, AH = 2 * CH
const PAPER = '#fbf8f1', INK = '#22242a', FADED = '#9a968c', RED = '#b5322a'
/** (px) the bare paper at a ticket's top, up in the rail behind its lip (1 cm, 16 px) and a little under it */
const TOP_PX = 26
const FONT: Record<Lang, string> = {
  zh: '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif',
  ja: '"Noto Sans JP", "Yu Gothic", "Meiryo", "Hiragino Sans", sans-serif',
  en: '"Noto Sans", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
}
const ATLAS = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = AW
  c.height = AH
  const g = c.getContext('2d')!
  g.fillStyle = PAPER
  g.fillRect(0, 0, AW, AH)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { g, t }
})()
/** (the paper as the other notes are drawn: toon, the picture on it) */
const SLIP_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: ATLAS?.t ?? null })
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), SLIP_MAT)); warmLater(g) }

/** a line of text as wide as it may be: drawn smaller to fit, down to `min` px, cut short past that; how wide it came out */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, px: number, min: number, weight: string, font: string) {
  let size = px
  g.font = `${weight} ${size}px ${font}`
  while (size > min && g.measureText(text).width > w) { size--; g.font = `${weight} ${size}px ${font}` }
  let s = text
  while (s.length > 1 && g.measureText(s).width > w) s = s.slice(0, -1)
  const shown = s === text ? s : `${s.slice(0, -1)}…`
  g.fillText(shown, x, y)
  return g.measureText(shown).width
}
/** ticket `t`'s picture in cell `c`: a margin at its top (up in the rail, behind its lip), its place (or how it goes) big, the time and its
 * number, a rule, a line a dish, those out struck through */
function drawCell(c: number, t: Ticket, lang: Lang) {
  if (!ATLAS) return
  const { g } = ATLAS, x0 = (c % COLS) * CW, y0 = Math.floor(c / COLS) * CH, F = FONT[lang]
  g.save()
  g.beginPath(); g.rect(x0, y0, CW, CH); g.clip()
  g.fillStyle = PAPER
  g.fillRect(x0, y0, CW, CH)
  g.textBaseline = 'alphabetic'
  g.textAlign = 'left'
  g.fillStyle = t.kind === 'seat' ? INK : RED
  fitText(g, ticketHead(t, lang), x0 + 9, y0 + TOP_PX + 36, 64, t.kind === 'seat' ? 34 : 24, 14, '800', F)
  g.fillStyle = INK
  g.textAlign = 'right'
  fitText(g, ticketTime(t), x0 + CW - 8, y0 + TOP_PX + 18, 50, 14, 10, '600', F)
  g.fillStyle = FADED
  fitText(g, `No.${t.key}`, x0 + CW - 8, y0 + TOP_PX + 35, 50, 11, 9, '500', F)
  g.textAlign = 'left'
  g.strokeStyle = FADED
  g.setLineDash([4, 3])
  g.lineWidth = 1.5
  g.beginPath(); g.moveTo(x0 + 8, y0 + TOP_PX + 48); g.lineTo(x0 + CW - 8, y0 + TOP_PX + 48); g.stroke()
  g.setLineDash([])
  t.dishes.forEach((d, i) => {
    const y = y0 + TOP_PX + 70 + i * 20
    if (y > y0 + CH - 8) return
    const out = t.done[i]
    g.fillStyle = out ? FADED : INK
    const w = fitText(g, lineName(d, lang), x0 + 9, y, CW - 18, 15, 10, out ? '500' : '700', F)
    if (out) {
      g.strokeStyle = INK
      g.lineWidth = 1.6
      g.beginPath(); g.moveTo(x0 + 6, y - 5); g.lineTo(x0 + 12 + w, y - 5); g.stroke()
    }
  })
  g.restore()
}

/** the strips' mesh: SLIPS strips of ROWS rows, each its front's points then its back's, two a row */
function slipGeometry() {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SLIPS * VPS * 3), 3).setUsage(THREE.DynamicDrawUsage))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(SLIPS * VPS * 3), 3).setUsage(THREE.DynamicDrawUsage))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(SLIPS * VPS * 2), 2).setUsage(THREE.DynamicDrawUsage))
  const idx: number[] = []
  for (let s = 0; s < SLIPS; s++) {
    const f = s * VPS, b = f + ROWS * 2
    for (let j = 0; j < SEG; j++) {
      const l0 = f + j * 2, r0 = l0 + 1, l1 = l0 + 2, r1 = l0 + 3
      idx.push(l0, r0, r1, l0, r1, l1)
      const bl0 = b + j * 2, br0 = bl0 + 1, bl1 = bl0 + 2, br1 = bl0 + 3
      idx.push(bl0, br1, br0, bl0, bl1, br1)
    }
  }
  g.setIndex(idx)
  // (bounds fixed round the stand: its strips move, and a ray and the view's cull test against these)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.25, 0), 0.42)
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.25, 0, -0.2), new THREE.Vector3(0.25, 0.45, 0.2))
  for (let s = 0; s < SLIPS; s++) hideSlip(g.attributes.position as THREE.BufferAttribute, s)
  return g
}

/** a strip's shape: each row's middle and the way along it (its top's row SEG) */
type Pose = { c: THREE.Vector3[]; t: THREE.Vector3[] }
const pose = (): Pose => ({ c: Array.from({ length: ROWS }, () => new THREE.Vector3()), t: Array.from({ length: ROWS }, () => new THREE.Vector3()) })
/** coming up out of the printer, `s` of it out: row j (0 at the slot .. SEG its top) curling back over the printer */
function printerPose(o: Pose, s: number) {
  for (let j = 0; j < ROWS; j++) {
    const a = (CURL * s * j) / SEG
    o.c[j].set(SLOT.x, SLOT.y + Math.sin(a) / CURL, SLOT.z - (1 - Math.cos(a)) / CURL)
    o.t[j].set(0, Math.cos(a), -Math.sin(a))
  }
}
/** hanging from the rail at `x`, its top up in it, its foot curled out a little, `down` under it */
function railPose(o: Pose, l: number, x: number, z: number, down = 0) {
  for (let j = 0; j < ROWS; j++) {
    const d = l * (1 - j / SEG), k = d / l
    o.c[j].set(x, RAIL.y - d - down, z + 0.012 * k * k)
    o.t[j].set(0, 1, (-0.024 * k) / l).normalize()
  }
}
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
const easeOut = (k: number) => 1 - (1 - k) ** 3
/** (pushed up into the rail: a little past, and back) */
const easeBack = (k: number) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2

const ACROSS = new THREE.Vector3(1, 0, 0), N = new THREE.Vector3(), TOP = new THREE.Vector3(), P0 = pose(), P1 = pose(), WORLD = new THREE.Vector3()
const HAND = new THREE.Vector3()
/** (the second cook's right hand up beside his head and a little out before him as he answers, in his own frame) */
const HAND_UP = new THREE.Vector3(0.24, 0.96, 0.18)
/** how long an answer's nod and hand up last (ms); how long the nod waits for its word to come out (it waits for what they're saying or
 * hearing, crewTalk's sayOver: let go past its WORD_LATE), no nod if it doesn't */
const NOD_MS = 700, HAND_MS = 1100, SAY_WAIT_MS = 4000

export const OrderRail = memo(function OrderRail({ lang }: { lang: Lang }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const stand = useMemo(() => {
    const r = gltf.scene.clone(true)
    const made = new Map<THREE.Material, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) { t = new THREE.MeshToonMaterial({ color: src.color.clone() }); made.set(src, t) }
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, () => false, { width: 0.003, weld: true })
    // (it never moves: its plain colours one material, drawn as one)
    plainColours(r)
    mergeByMaterial(r)
    return r
  }, [gltf])
  const slips = useMemo(() => new THREE.Mesh(slipGeometry(), SLIP_MAT), [])
  useEffect(() => () => slips.geometry.dispose(), [slips])
  /** (the strips' group: the stand's frame at its first size) */
  const g = useRef<THREE.Group>(null)
  /** what's become of the tickets as last seen: each strip's ticket (its key, the ticket, what its cell shows, where it is along the rail and
   * where it's going, how far out from the rail's back), those whose print's been heard, the strip going up into the rail now, the list and
   * the language last seen, whether the rail's laid out, whether the strips were left still, what's pointed at, the answer being made by whom */
  const W = useRef({
    key: new Int32Array(SLIPS).fill(-1), t: Array<Ticket | null>(SLIPS).fill(null), drawn: Array<string>(SLIPS).fill(''),
    x: new Float32Array(SLIPS), to: new Float32Array(SLIPS).fill(NaN), z: new Float32Array(SLIPS).fill(RAIL.z),
    heard: new Set<number>(), clip: -1, clipAt: 0, ver: -1, lang: '' as string, laid: false, still: false, over: -1,
    answer: null as null | { o: THREE.Object3D | null; who: string; text: string; since: number; at: number; hand: boolean },
  })
  const slotAt = (v: THREE.Vector3) => (g.current ? g.current.localToWorld(WORLD.copy(v)) : WORLD.copy(v))
  /** an answer's nod (and hand) put down: as it was */
  const answered = () => {
    const a = W.current.answer
    if (!a) return
    if (a.o && a.at >= 0) {
      a.o.userData.nod = 0
      if (a.hand) a.o.userData.reachR = undefined
    }
    W.current.answer = null
  }
  useEffect(() => answered, [])
  /** whether one who'd answer is in the kitchen to: a cook's figure there, at work (not on their way in or out: staff/commuteWalk's
   * COMMUTERS, their walk then their figure's nod; not out with plates), the owner at his fire (Boss's OWNER_GRILL.seenAt) */
  const inKitchen = (id: string) => {
    if (id === 'owner') return seenLately(OWNER_GRILL.seenAt, 1500)
    const o = g.current ? crewOf(g.current, id) : null
    return !!o && o.visible && !o.userData.onStair && !COMMUTERS.get(id)?.trip
  }
  useFrame(() => {
    const now = performance.now(), w = W.current, list = ticketList(), ver = ticketVer()
    // (the list changed: each strip's ticket as it is now, those gone let go of; the rail laid out afresh)
    if (ver !== w.ver) {
      for (let c = 0; c < SLIPS; c++) {
        if (w.key[c] < 0) continue
        let t: Ticket | null = null
        for (let i = 0; i < list.length; i++) if (list[i].key === w.key[c]) { t = list[i]; break }
        if (!t) { w.heard.delete(w.key[c]); w.key[c] = -1; w.drawn[c] = ''; w.to[c] = NaN; if (w.clip === c) w.clip = -1 }
        w.t[c] = t
      }
      for (const k of w.heard) if (!list.some((t) => t.key === k)) w.heard.delete(k)
      w.laid = false
      w.still = false
    }
    // (each one's print as it begins: the bell if it's the first of a busy moment, the printer at it for as long; not one gone by unheard a
    // while (the page away))
    for (let i = 0; i < list.length; i++) {
      const t = list[i]
      if (t.printAt > now || !Number.isFinite(t.printAt) || w.heard.has(t.key)) continue
      w.heard.add(t.key)
      // (item 1973: a slip off its roll)
      ticketPaper()
      if (now - t.printAt < 1200) {
        const p = slotAt(SLOT)
        if (t.bell) orderBell(p)
        orderPrint(p, t.printMs - (now - t.printAt))
      }
    }
    // (a strip and its cell for each one printing, printed or up, while there's one free)
    for (let i = 0; i < list.length; i++) {
      const t = list[i]
      if (t.printAt > now || !Number.isFinite(t.printAt) || t.downAt !== undefined) continue
      let has = false, free = -1
      for (let c = 0; c < SLIPS; c++) { if (w.key[c] === t.key) { has = true; break } if (free < 0 && w.key[c] < 0) free = c }
      if (has || free < 0) continue
      w.key[free] = t.key
      w.t[free] = t
      w.to[free] = NaN
      w.drawn[free] = ''
      w.lang = ''
      w.still = false
    }
    // (the first printed of those hanging off the printer torn off and pushed up into the rail, a beat after it's out, one at a time; its call
    // answered as it is: a nod, the second cook's hand up too if it's him at his board)
    if (w.clip < 0) {
      const h = getEdit().on ? undefined : nextClip(list, now - HANG_MS)
      let c = -1
      if (h) for (let k = 0; k < SLIPS; k++) if (w.key[k] === h.key) { c = k; break }
      if (h && c >= 0) {
        w.clip = c
        w.clipAt = now
        w.laid = false
        w.still = false
        ticketTear(slotAt(SLOT))
        const said = crewTicket(lang, h.kind, h.caller, 0, inKitchen)
        if (said) { answered(); w.answer = { o: g.current ? crewOf(g.current, said.who) : null, who: said.who, text: said.text, since: now, at: -1, hand: false } }
      }
    } else if (now - w.clipAt >= CLIP_MS) {
      const c = w.clip
      w.clip = -1
      if (w.key[c] >= 0) {
        ticketClipped(w.key[c])
        ticketClip(slotAt(HAND.set(w.x[c], RAIL.y - 0.02, RAIL.z)))
      }
    }
    // (the answer: as its word comes out (the staff's words in the order said: back from the last till one from before it), a nod, and the
    // second cook's hand up over his board toward it and down again if he's free there)
    const a = w.answer
    if (a && a.at < 0) {
      for (let i = STAFF_TALK.length - 1; i >= 0; i--) {
        const s = STAFF_TALK[i]
        if (s.at < a.since - 50) break
        if (s.id === a.who && s.text === a.text) { a.at = s.at; a.hand = a.who === FETCHER.id && !FETCHER.busy; break }
      }
      if (a.at < 0 && now - a.since > SAY_WAIT_MS) answered()
    }
    if (a && w.answer === a && a.at >= 0) {
      const k = (now - a.at) / NOD_MS
      if (!a.o || !a.o.parent || (k >= 1 && now - a.at >= HAND_MS)) answered()
      else {
        a.o.userData.nod = k < 1 ? 0.45 * Math.sin(Math.PI * Math.max(0, k)) : 0
        if (a.hand) a.o.userData.reachR = now - a.at < HAND_MS && !FETCHER.busy ? a.o.localToWorld(HAND.copy(HAND_UP)) : undefined
      }
    }
    // (those all out a while taken down, and those taken down long enough ago let go of)
    ticketTick(now)
    // (each cell drawn afresh as its ticket's changed: new, a line out, the page's language)
    if (ver !== w.ver || lang !== w.lang) {
      w.ver = ver
      w.lang = lang
      let drew = false
      for (let c = 0; c < SLIPS; c++) {
        const t = w.t[c]
        if (!t || w.key[c] < 0) continue
        const sig = `${t.key}|${lang}|${t.done.join('')}`
        if (w.drawn[c] === sig) continue
        w.drawn[c] = sig
        drawCell(c, t, lang)
        drew = true
      }
      if (drew && ATLAS) ATLAS.t.needsUpdate = true
      w.still = false
    }
    // (where each strip goes along the rail: in the order they went up, the newest by the printer, the rest along at a step, closer as there are
    // more, the newest in front; the one going up among them, last)
    if (!w.laid) {
      w.laid = true
      const up = onRail(list), going = w.clip >= 0 ? w.t[w.clip] : null
      const n = up.length + (going && !up.some((r) => r.t.key === going.key) ? 1 : 0)
      const step = n > 1 ? Math.min(RAIL.step, (RAIL.newest - RAIL.oldest) / (n - 1)) : 0
      const place = (key: number, i: number) => {
        for (let c = 0; c < SLIPS; c++) if (w.key[c] === key) { w.to[c] = RAIL.newest - (n - 1 - i) * step; w.z[c] = RAIL.z + RAIL.dz * (i % RAIL_PLACES) }
      }
      up.forEach((r, i) => place(r.t.key, i))
      if (going && n > up.length) place(going.key, n - 1)
    }
    let moving = false
    for (let c = 0; c < SLIPS; c++) {
      const to = w.to[c], t = w.t[c]
      if (w.key[c] < 0 || Number.isNaN(to) || c === w.clip || !t || t.clipAt === undefined) continue
      const d = to - w.x[c]
      if (Math.abs(d) > 1e-4) { w.x[c] += d * 0.16; moving = true } else w.x[c] = to
    }
    // (the strips' points written only while one's moving: printing, going up, along, coming off)
    let busy = moving || w.clip >= 0
    for (let c = 0; c < SLIPS && !busy; c++) {
      const t = w.t[c]
      if (t && w.key[c] >= 0 && ((t.printAt <= now && now < t.printAt + t.printMs + 50) || t.downAt !== undefined)) busy = true
    }
    if (!busy && w.still) return
    w.still = !busy
    const geo = slips.geometry, pos = geo.attributes.position as THREE.BufferAttribute, nor = geo.attributes.normal as THREE.BufferAttribute
    const uv = geo.attributes.uv as THREE.BufferAttribute
    for (let c = 0; c < SLIPS; c++) {
      const t = w.t[c]
      if (w.key[c] < 0 || !t) { hideSlip(pos, c); continue }
      const l = slipLength(t)
      let seen = l
      if (c === w.clip) {
        // (torn off: up first (off the tear bar), then back over the printer to under the rail where it's going, below its lip; then pushed up
        // into it)
        const k = Math.min(1, (now - w.clipAt) / CLIP_MS), to = Number.isNaN(w.to[c]) ? RAIL.newest : w.to[c]
        if (k < UNDER_K) {
          printerPose(P0, l)
          railPose(P1, l, to, w.z[c], UNDER)
          const q = k / UNDER_K, ey = easeOut(q), ez = ease(q)
          for (let j = 0; j < ROWS; j++) {
            const p = P0.c[j], b = P1.c[j]
            p.set(p.x + (b.x - p.x) * ez, p.y + (b.y - p.y) * ey, p.z + (b.z - p.z) * ez)
            P0.t[j].lerp(P1.t[j], ez).normalize()
          }
        } else railPose(P0, l, to, w.z[c], UNDER * (1 - easeBack((k - UNDER_K) / (1 - UNDER_K))))
        w.x[c] = to
      } else if (t.clipAt === undefined) {
        seen = l * Math.min(1, Math.max(0, (now - t.printAt) / t.printMs))
        printerPose(P0, seen)
      } else railPose(P0, l, w.x[c], w.z[c])
      let size = 1
      // (taken down: lifted off and gone, drawn in to its top)
      if (t.downAt !== undefined) {
        const e = ease(Math.min(1, (now - t.downAt) / DOWN_MS))
        TOP.copy(P0.c[SEG])
        for (let j = 0; j < ROWS; j++) P0.c[j].sub(TOP).multiplyScalar(1 - e).add(TOP).y += 0.04 * e
        size = 1 - e
      }
      writeSlip(pos, nor, uv, c, P0, seen, size)
    }
    pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true
  })
  type Ev = ThreeEvent<PointerEvent>
  /** the ticket under the pointer on the strips (by the triangle hit), or none */
  const ticketAt = (e: Ev): Ticket | undefined => {
    const c = e.faceIndex === undefined || e.faceIndex === null ? -1 : Math.floor(e.faceIndex / TPS)
    return c >= 0 && c < SLIPS && W.current.key[c] >= 0 ? W.current.t[c] ?? undefined : undefined
  }
  const standWords = () => {
    const n = ticketList().filter((t) => t.downAt === undefined && t.clipAt !== undefined).length
    return { title: tl(lang, '出單機與單架', 'キッチンプリンターと伝票レール', 'Order printer and ticket rail'),
      hint: n ? tl(lang, `單架上 ${n} 張單・點一下看廚房的單`, `伝票 ${n} 枚・クリックで厨房の伝票`, `${n} on the rail. Click for the kitchen's tickets`)
        : tl(lang, '單架上沒有單・點一下看廚房的單', '伝票なし・クリックで厨房の伝票', "None on the rail. Click for the kitchen's tickets") }
  }
  const pointSlip = (e: Ev, over: boolean) => {
    const t = over ? ticketAt(e) : undefined, words = t ? ticketWords(t, lang) : standWords(), h = tipOver(words.title, words.hint)
    W.current.over = over && !getEdit().on && t ? t.key : -1
    ;(over ? h.onPointerOver : h.onPointerOut)(e as never)
  }
  const moveSlip = (e: Ev) => {
    if (getEdit().on) return
    const t = ticketAt(e)
    if (!t || W.current.over === t.key) return
    W.current.over = t.key
    setTip(ticketWords(t, lang))
  }
  const pointStand = (e: Ev, over: boolean) => {
    const words = standWords(), h = tipOver(words.title, words.hint)
    ;(over ? h.onPointerOver : h.onPointerOut)(e as never)
  }
  return (
    <Movable id="orderprinter" label="出單機與單架">
      <group position={AT} rotation-y={YAW} name="order-printer">
        <group onPointerOver={(e) => pointStand(e, true)} onPointerOut={(e) => pointStand(e, false)}
          onClick={(e) => { e.stopPropagation(); if (!getEdit().on) openTickets(true) }}>
          <primitive object={stand} />
        </group>
        <group ref={g} scale={K}>
          <primitive object={slips} onPointerOver={(e: Ev) => pointSlip(e, true)} onPointerOut={(e: Ev) => pointSlip(e, false)} onPointerMove={moveSlip}
            onClick={(e: Ev) => { e.stopPropagation(); if (getEdit().on) return; openTickets(true, ticketAt(e)?.key ?? -1) }} />
        </group>
      </group>
    </Movable>
  )
})

/** a strip's points as posed (`seen` of it out, the rest still in the printer: its picture from its top down that far), drawn `size` big
 * (1 whole) */
function writeSlip(pos: THREE.BufferAttribute, nor: THREE.BufferAttribute, uv: THREE.BufferAttribute, c: number, o: Pose, seen: number, size: number) {
  const f = c * VPS, b = f + ROWS * 2, hw = (SLIP_W / 2) * size
  const u0 = ((c % COLS) * CW + 2) / AW, u1 = ((c % COLS) * CW + CW - 2) / AW
  const vTop = 1 - (Math.floor(c / COLS) * CH) / AH, vCell = CH / AH
  // (its back bare paper: the cell's foot's corner, past where any ticket's lines go)
  const ub = u1 - 0.004, vb = vTop - vCell + 0.004
  for (let j = 0; j < ROWS; j++) {
    const p = o.c[j], d = seen - (seen * j) / SEG
    N.crossVectors(ACROSS, o.t[j]).normalize()
    const v = vTop - (d / CELL_L) * vCell
    pos.setXYZ(f + j * 2, p.x - hw, p.y, p.z); pos.setXYZ(f + j * 2 + 1, p.x + hw, p.y, p.z)
    pos.setXYZ(b + j * 2, p.x - hw, p.y, p.z); pos.setXYZ(b + j * 2 + 1, p.x + hw, p.y, p.z)
    nor.setXYZ(f + j * 2, N.x, N.y, N.z); nor.setXYZ(f + j * 2 + 1, N.x, N.y, N.z)
    nor.setXYZ(b + j * 2, -N.x, -N.y, -N.z); nor.setXYZ(b + j * 2 + 1, -N.x, -N.y, -N.z)
    uv.setXY(f + j * 2, u0, v); uv.setXY(f + j * 2 + 1, u1, v)
    uv.setXY(b + j * 2, ub, vb); uv.setXY(b + j * 2 + 1, ub, vb)
  }
}
/** a strip not in use: all its points at one (nothing drawn, nothing to hit) */
function hideSlip(pos: THREE.BufferAttribute, c: number) {
  for (let i = c * VPS; i < (c + 1) * VPS; i++) pos.setXYZ(i, 0, 0.01, 0)
}
/** the kitchen's one by `id`: the group their figure reads its job from (roasting/crewWalk's crew-<id>; not the owner's) */
function crewOf(from: THREE.Object3D, id: string): THREE.Object3D | null {
  let root: THREE.Object3D = from
  while (root.parent) root = root.parent
  return root.getObjectByName(`crew-${id}`) ?? null
}

useGLTF.preload(URL)
