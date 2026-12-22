import * as THREE from 'three'
import { RAIN_GLSL, rainUniforms } from '@/scene/effects/rainGlsl'

/**
 * What's out of the upstairs window (item 452, the owner's, 2026-11-21: 「2樓窗外景色?」 over a shot of the window, a pale grey-white
 * nothing past its open shoji: it was the shop's doorway's street, its upper half, a standing person's view from the road): the view from
 * a first-floor window over the back of a Japanese town, in three layers each at its own depth behind the window and looked through it in
 * perspective (the round window's way, DiningRoom's ROUND_VIEW: as the camera turns, the near slides across the far):
 *  - near (1.2 behind it): the neighbour's tiled roof just below the window across the lane, its ridge and its end tile, a television
 *    aerial on it, and the power lines strung across in front;
 *  - far (5): the town's roofs on and on, a few blocks of flats and a bathhouse's tall chimney among them, a utility pole;
 *  - sky (20): by the part of the day, a few clouds by day, by night stars and the moon.
 * By the part of the day (the page's data-sky): day, dawn rose, dusk amber with the first windows lit, night dark blue with them all lit.
 * Each layer's picture spans `H` either way of the window's middle in the window's own units (metres), wrapping along it so it fills the
 * view turned; flat fills and gradients only (drawn on the CPU, once each time the part of the day turns).
 * And (item 1254, the owner's 「這邊也要能看到窗外的景色」) the lane behind the shop out of the stock room's window downstairs
 * (makeLaneView), the same way: near, the neighbour's fence across the lane; far, their house over it; the same sky (item 1467: in the
 * lane's own colours, lifted by night; and much more in the lane, lit by night: see drawLaneNear). The two views are one program: each
 * layer's depth, size and haze are its material's uniforms.
 */
export type AlleySky = 'dawn' | 'day' | 'dusk' | 'night'

const LOOK: Record<AlleySky, { top: string; low: string; glow: string; roof: string; roofLit: string; ridge: string; wall: string; dark: string; lit: number }> = {
  day: { top: '#6fa7de', low: '#dbe9f4', glow: '#f4f1e4', roof: '#5a606a', roofLit: '#7c838e', ridge: '#30343b', wall: '#d7ccb8', dark: '#3b3330', lit: 0 },
  dawn: { top: '#7e7cb6', low: '#f3c7b6', glow: '#ffe2c4', roof: '#56535e', roofLit: '#7a7380', ridge: '#2d2a33', wall: '#c4b1a6', dark: '#34282b', lit: 0.25 },
  dusk: { top: '#34417a', low: '#f29a5a', glow: '#ffc27a', roof: '#3d363d', roofLit: '#6b5a5a', ridge: '#221d22', wall: '#a8846c', dark: '#2a1e1c', lit: 0.8 },
  night: { top: '#080d20', low: '#232c56', glow: '#3a4478', roof: '#1d2029', roofLit: '#2e3240', ridge: '#0e1015', wall: '#2b2b37', dark: '#101015', lit: 1 },
}
/** each layer's depth behind the window and its picture's half-size (the window's units) */
export const ALLEY_LAYERS = { near: { d: 1.2, H: 1.3 }, far: { d: 5, H: 3.6 }, sky: { d: 20, H: 12 } }
/** (item 1254) the lane's out of the stock room's window (makeLaneView): its near (the neighbour's fence across the lane) and far (their
 * house over it; item 1467: two storeys now, its picture 2.4 either way (1.8 before), up to the upper floor's eaves); the sky the upstairs
 * window's */
export const LANE_LAYERS = { near: { d: 1.1, H: 1.0 }, far: { d: 2.6, H: 2.4 }, sky: ALLEY_LAYERS.sky }
type Layer = keyof typeof ALLEY_LAYERS
/** a picture's pixels from the window's units, for a picture `H` either way */
const pxH = (H: number, n: number) => ({ X: (x: number) => (x / H * 0.5 + 0.5) * n, Y: (y: number) => (0.5 - y / H * 0.5) * n, S: (l: number) => (l / H * 0.5) * n })
const px = (k: Layer, n: number) => pxH(ALLEY_LAYERS[k].H, n)
/** a little seeded noise, so the town's the same each time it's drawn */
const rnd = (k: number) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

function drawSky(g: CanvasRenderingContext2D, n: number, sky: AlleySky, s: { top: string; low: string; glow: string } = LOOK[sky]) {
  const P = px('sky', n)
  g.clearRect(0, 0, n, n)
  const gr = g.createLinearGradient(0, 0, 0, n)
  gr.addColorStop(0, s.top); gr.addColorStop(0.62, s.low); gr.addColorStop(0.8, s.glow); gr.addColorStop(1, s.glow)
  g.fillStyle = gr; g.fillRect(0, 0, n, n)
  if (sky === 'day' || sky === 'dawn') {
    // (a few soft clouds, flat-bottomed)
    g.fillStyle = sky === 'day' ? 'rgba(255,255,255,0.75)' : 'rgba(255,226,214,0.7)'
    for (let k = 0; k < 5; k++) {
      const x = P.X(-10 + k * 4.6 + rnd(k) * 2), y = P.Y(2 + rnd(k + 9) * 4), w = P.S(2.2 + rnd(k + 3) * 2)
      for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + (j - 1.5) * w * 0.35, y - (j % 2) * w * 0.12, w * 0.32, w * 0.16, 0, 0, Math.PI * 2); g.fill() }
      g.fillRect(x - w * 0.62, y, w * 1.24, w * 0.1)
    }
  }
  if (sky === 'night' || sky === 'dusk') {
    g.fillStyle = sky === 'night' ? 'rgba(236,240,255,0.85)' : 'rgba(255,240,220,0.5)'
    for (let k = 0; k < 60; k++) { const r = rnd(k + 40) > 0.85 ? 2 : 1; g.fillRect(rnd(k) * n, rnd(k + 100) * n * 0.55, r, r) }
  }
  if (sky === 'night') {
    // (the moon, a soft glow round it)
    const mx = P.X(3.5), my = P.Y(5.5), mr = P.S(0.5)
    const gl = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4)
    gl.addColorStop(0, 'rgba(255,248,220,0.35)'); gl.addColorStop(1, 'rgba(255,248,220,0)')
    g.fillStyle = gl; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8)
    g.fillStyle = '#fbf3d8'; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill()
  }
}

function drawFar(g: CanvasRenderingContext2D, n: number, sky: AlleySky) {
  const s = LOOK[sky], P = px('far', n)
  g.clearRect(0, 0, n, n)
  const win = (x: number, y: number, w: number, h: number, k: number) => {
    const on = s.lit > 0 && rnd(k) < 0.25 + 0.55 * s.lit
    g.fillStyle = on ? (rnd(k + 7) > 0.3 ? '#ffd58a' : '#ffefc4') : sky === 'night' ? '#15192a' : 'rgba(40,46,60,0.45)'
    g.fillRect(x, y, w, h)
  }
  // (blocks of flats and an office or two, rising behind the roofs, their windows in rows)
  for (let k = 0; k < 7; k++) {
    const x0 = -3.6 + k * 1.05 + rnd(k) * 0.4, w = 0.5 + rnd(k + 20) * 0.5, top = -0.55 + rnd(k + 40) * 0.95
    g.fillStyle = k % 3 ? s.wall : '#b9bcc0'
    if (sky === 'night') g.fillStyle = '#23242f'
    g.fillRect(P.X(x0), P.Y(top), P.S(w * 2), P.Y(-3.6) - P.Y(top))
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const wx = x0 + 0.06 + c * (w - 0.08) / 4, wy = top - 0.1 - r * 0.16
      if (wy < -2.2) continue
      win(P.X(wx), P.Y(wy), P.S(0.07 * 2), P.S(0.05 * 2), k * 40 + r * 5 + c)
    }
  }
  // (the bathhouse's chimney, tall and thin, a band near its top)
  const cx = 1.5
  g.fillStyle = sky === 'night' ? '#2a2422' : '#8c6d5c'
  g.beginPath(); g.moveTo(P.X(cx - 0.09), P.Y(-2)); g.lineTo(P.X(cx - 0.06), P.Y(1.1)); g.lineTo(P.X(cx + 0.06), P.Y(1.1)); g.lineTo(P.X(cx + 0.09), P.Y(-2)); g.fill()
  g.fillStyle = sky === 'night' ? '#4a1d1d' : '#a5403a'; g.fillRect(P.X(cx - 0.065), P.Y(1.0), P.S(0.13 * 2), P.S(0.05 * 2))
  // (the town's roofs, on and on: tiled, dark, ridge over ridge, lower ones nearer)
  for (let row = 0; row < 3; row++) {
    const base = -0.95 - row * 0.45
    for (let k = 0; k < 9; k++) {
      const x0 = -3.8 + k * 0.92 + (row % 2) * 0.4 + rnd(k + row * 30) * 0.2, w = 0.8 + rnd(k + row * 30 + 5) * 0.3, h = 0.22 + rnd(k + row * 30 + 9) * 0.12
      g.fillStyle = row === 0 ? s.roof : s.roofLit
      if (row === 1) g.fillStyle = s.roof
      g.beginPath()
      g.moveTo(P.X(x0), P.Y(base)); g.lineTo(P.X(x0 + w * 0.22), P.Y(base + h)); g.lineTo(P.X(x0 + w * 0.78), P.Y(base + h)); g.lineTo(P.X(x0 + w), P.Y(base))
      g.lineTo(P.X(x0 + w), P.Y(-3.6)); g.lineTo(P.X(x0), P.Y(-3.6)); g.closePath(); g.fill()
      g.fillStyle = s.ridge; g.fillRect(P.X(x0 + w * 0.2), P.Y(base + h) - 2, P.S(w * 0.6 * 2), 3)
      // (a lit window under the eaves now and then)
      win(P.X(x0 + w * 0.4), P.Y(base - 0.12), P.S(0.1 * 2), P.S(0.06 * 2), k * 13 + row * 7 + 900)
    }
  }
  // (a utility pole and its crossarms against the sky)
  g.fillStyle = s.dark
  g.fillRect(P.X(-1.8) - 3, P.Y(0.9), 6, P.Y(-2.5) - P.Y(0.9))
  for (const y of [0.78, 0.62]) g.fillRect(P.X(-2.05), P.Y(y), P.S(0.5 * 2), 4)
}

function drawNear(g: CanvasRenderingContext2D, n: number, sky: AlleySky) {
  const s = LOOK[sky], P = px('near', n)
  g.clearRect(0, 0, n, n)
  // (the neighbour's roof below the window, sloping down toward us: rows of grey tiles, each row a wave of round-backed tiles, a little
  // lighter on their crowns; its ridge along the top, an end tile at its end)
  const ridge = -0.36
  g.fillStyle = s.roof
  g.fillRect(0, P.Y(ridge), n, n - P.Y(ridge))
  const rowH = 0.075
  for (let r = 0; ; r++) {
    const y = ridge - 0.05 - r * rowH
    if (y < -1.3) break
    const yy = P.Y(y), step = P.S(0.11 * 2)
    g.fillStyle = s.roofLit
    for (let x = -((r % 2) * step) / 2; x < n + step; x += step) { g.beginPath(); g.ellipse(x + step / 2, yy - P.S(0.012 * 2), step * 0.4, P.S(0.022 * 2), 0, Math.PI, 0); g.fill() }
    g.fillStyle = s.ridge; g.fillRect(0, yy, n, Math.max(2, P.S(0.006 * 2)))
  }
  g.fillStyle = s.ridge; g.fillRect(0, P.Y(ridge + 0.04), n, P.S(0.06 * 2))
  g.fillStyle = s.roofLit; g.fillRect(0, P.Y(ridge + 0.04), n, Math.max(2, P.S(0.008 * 2)))
  // (its end tile (onigawara), a rounded block at the ridge's end)
  g.fillStyle = s.ridge
  g.beginPath(); g.ellipse(P.X(-0.95), P.Y(ridge + 0.03), P.S(0.08 * 2), P.S(0.07 * 2), 0, Math.PI, 0); g.fill()
  // (a television aerial on its ridge: a mast and its crossed bars)
  g.fillStyle = s.dark
  const ax = 0.55
  g.fillRect(P.X(ax) - 2, P.Y(0.42), 4, P.Y(ridge + 0.02) - P.Y(0.42))
  for (const [y, w] of [[0.38, 0.3], [0.3, 0.24], [0.22, 0.18]] as const) g.fillRect(P.X(ax - w / 2), P.Y(y), P.S(w * 2), 3)
  for (let k = 0; k < 6; k++) g.fillRect(P.X(ax - 0.14 + k * 0.056) - 1, P.Y(0.39), 2, P.S(0.03 * 2))
  // (the power lines strung across in front, sagging, the same height at either edge (the picture wraps))
  g.strokeStyle = sky === 'night' ? 'rgba(10,10,14,0.85)' : 'rgba(30,28,30,0.8)'
  g.lineWidth = 2
  for (const [y0, sag] of [[0.36, 0.1], [0.28, 0.09], [0.12, 0.12]] as const) {
    g.beginPath(); g.moveTo(0, P.Y(y0)); g.quadraticCurveTo(n / 2, P.Y(y0 - sag * 2), n, P.Y(y0)); g.stroke()
  }
}

/** (item 1467) the lane's own colours as the day goes (the upstairs window's town keeps LOOK): its sky (by night lifted, the town's glow
 * low in it); the neighbour's plaster, the upper floor's clapboard, the timber, the fence's boards (rgb) and its cap, roofs, the lane's
 * ground, the poles and wires (`dark`, `pole`), leaves, a sash's glass (the sky in it) and a dark room behind a pane (`inside`), metal,
 * the air conditioner's and the heater's casing (`unit`), curtains (`cloth`), the pots, a flower's red, the bicycle; `lit` how many of the
 * windows are lit (each its own threshold), `lamp` the street lamp's light (on from dusk till dawn) */
type LaneLook = {
  top: string; low: string; glow: string; wall: string; siding: string; wood: string; board: readonly [number, number, number]; cap: string
  roof: string; roofLit: string; ridge: string; ground: string; dark: string; pole: string; leaf: string; leafLit: string; glass: string
  inside: string; metal: string; unit: string; cloth: string; pot: string; glaze: string; foam: string; bloom: string; bike: string
  lit: number; lamp: number
}
const LANE: Record<AlleySky, LaneLook> = {
  day: {
    top: '#6fa7de', low: '#dbe9f4', glow: '#f4f1e4', wall: '#ddd2bd', siding: '#7d6553', wood: '#6b4a32', board: [146, 120, 94], cap: '#4d3a2a',
    roof: '#5a606a', roofLit: '#7c838e', ridge: '#30343b', ground: '#8a8378', dark: '#2e2a2a', pole: '#b4b0a6', leaf: '#2f5a2e', leafLit: '#58884a',
    glass: '#a9c0d2', inside: '#4e5866', metal: '#c9cdd0', unit: '#e6e2d6', cloth: '#e8dcc0', pot: '#b0643e', glaze: '#2f4f6e', foam: '#ecebe5',
    bloom: '#d8323a', bike: '#7fa6c4', lit: 0, lamp: 0,
  },
  dawn: {
    top: '#7e7cb6', low: '#f3c7b6', glow: '#ffe2c4', wall: '#cdb8ac', siding: '#6c5650', wood: '#54392c', board: [118, 96, 88], cap: '#3a2c28',
    roof: '#56535e', roofLit: '#7a7380', ridge: '#2d2a33', ground: '#6a605e', dark: '#34282b', pole: '#9a929a', leaf: '#2c4632', leafLit: '#4c6650',
    glass: '#d2b4be', inside: '#4a4452', metal: '#b4b0b8', unit: '#d0c6c4', cloth: '#d8c4c0', pot: '#9a5840', glaze: '#2c4260', foam: '#d8cfd0',
    bloom: '#b83040', bike: '#7d8aa4', lit: 0.25, lamp: 0.5,
  },
  dusk: {
    top: '#34417a', low: '#f29a5a', glow: '#ffc27a', wall: '#b8957a', siding: '#5c4436', wood: '#4a3222', board: [104, 80, 64], cap: '#2e2018',
    roof: '#3d363d', roofLit: '#6b5a5a', ridge: '#221d22', ground: '#5a4a40', dark: '#2a1e1c', pole: '#8a7a72', leaf: '#28402c', leafLit: '#4a6038',
    glass: '#e8b07e', inside: '#3a3038', metal: '#a8a2a0', unit: '#b9a088', cloth: '#c8a080', pot: '#8a4a30', glaze: '#2a3a52', foam: '#c8b4a0',
    bloom: '#a82a30', bike: '#6a6a80', lit: 0.8, lamp: 0.75,
  },
  night: {
    top: '#131d3e', low: '#2b3868', glow: '#514c74', wall: '#434659', siding: '#34302f', wood: '#2a211d', board: [62, 56, 60], cap: '#1c1a1e',
    roof: '#272b37', roofLit: '#3b4153', ridge: '#14161d', ground: '#2a2a32', dark: '#0f1015', pole: '#50525c', leaf: '#18271e', leafLit: '#2a3f2e',
    glass: '#2b3249', inside: '#1a1d2a', metal: '#6a6e78', unit: '#5b5d66', cloth: '#5a5560', pot: '#4a2a22', glaze: '#1f2a3a', foam: '#6a6c76',
    bloom: '#6a1e24', bike: '#3a4250', lit: 1, lamp: 1,
  },
}
/** the street lamp's light (a fluorescent tube's cool white) and a lit room's (warm) */
const LAMP_RGB = '226,236,255', ROOM_RGB = '255,186,104'
/** a palette colour made lighter or darker (`k` times) */
const shade = (hex: string, k: number) => {
  const v = parseInt(hex.slice(1), 16), c = (sh: number) => Math.min(255, Math.round(((v >> sh) & 255) * k))
  return `rgb(${c(16)},${c(8)},${c(0)})`
}
/** (item 1467) the lane's sky: the upstairs window's, in the lane's colours */
const drawLaneSky = (g: CanvasRenderingContext2D, n: number, sky: AlleySky) => drawSky(g, n, sky, LANE[sky])

type Pts = readonly (readonly [number, number])[]
/** (item 1467) a lane picture's brushes, in the window's units (`H` either way of its middle); the picture wraps along it, so `wrap` draws
 * a thing again a period either way, the part of it over one edge coming in at the other */
function laneBrush(g: CanvasRenderingContext2D, n: number, H: number) {
  const P = pxH(H, n)
  let off = 0
  const X = (x: number) => P.X(x + off), Y = P.Y, S = P.S
  const path = (pts: Pts) => {
    g.beginPath()
    for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i]; if (i) g.lineTo(X(x), Y(y)); else g.moveTo(X(x), Y(y)) }
  }
  return {
    X, Y, S,
    /** a box, (x0, y0) to (x1, y1) */
    box(x0: number, y0: number, x1: number, y1: number, f: string | CanvasGradient) { g.fillStyle = f; g.fillRect(X(x0), Y(y1), S(x1 - x0), S(y1 - y0)) },
    /** a shape through its corners */
    shape(pts: Pts, f: string | CanvasGradient) { g.fillStyle = f; path(pts); g.closePath(); g.fill() },
    /** an oval */
    oval(x: number, y: number, rx: number, ry: number, f: string | CanvasGradient) { g.fillStyle = f; g.beginPath(); g.ellipse(X(x), Y(y), S(rx), S(ry), 0, 0, Math.PI * 2); g.fill() },
    /** a line through its points, `w` wide (a pixel at least) */
    line(pts: Pts, w: number, s: string) { g.strokeStyle = s; g.lineWidth = Math.max(1, S(w)); path(pts); g.stroke() },
    /** a ring (a wheel's, a grille's) */
    ring(x: number, y: number, r: number, w: number, s: string) { g.strokeStyle = s; g.lineWidth = Math.max(1, S(w)); g.beginPath(); g.arc(X(x), Y(y), S(r), 0, Math.PI * 2); g.stroke() },
    /** a wire from (x0, y0) to (x1, y1), sagging `sag` at its middle */
    wire(x0: number, y0: number, x1: number, y1: number, sag: number, w: number, s: string) {
      g.strokeStyle = s; g.lineWidth = Math.max(1, S(w)); g.beginPath(); g.moveTo(X(x0), Y(y0))
      g.quadraticCurveTo(X((x0 + x1) / 2), Y((y0 + y1) / 2 - 2 * sag), X(x1), Y(y1)); g.stroke()
    },
    /** a soft round light at (x, y), `r` out (`squash` of that up and down), added to what's under it (on bare picture, a glow in the air);
     * only inside `clip` (x0, y0, x1, y1) if it's given */
    light(x: number, y: number, r: number, squash: number, rgb: string, a: number, clip?: readonly [number, number, number, number]) {
      if (a <= 0) return
      g.save()
      if (clip) { g.beginPath(); g.rect(X(clip[0]), Y(clip[3]), S(clip[2] - clip[0]), S(clip[3] - clip[1])); g.clip() }
      g.globalCompositeOperation = 'lighter'
      g.translate(X(x), Y(y)); g.scale(1, squash)
      const R = S(r), gr = g.createRadialGradient(0, 0, 0, 0, 0, R)
      gr.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`); gr.addColorStop(0.4, `rgba(${rgb},${(a * 0.45).toFixed(3)})`); gr.addColorStop(1, `rgba(${rgb},0)`)
      g.fillStyle = gr; g.fillRect(-R, -R, 2 * R, 2 * R)
      g.restore()
    },
    /** what `draw` draws, where it is and a period (2H) either way */
    wrap(draw: () => void) { for (const o of [0, -2 * H, 2 * H]) { off = o; draw() } off = 0 },
  }
}

/**
 * (item 1254) what's out of the stock room's window, up in the shop's back wall downstairs: the lane behind the shop. Item 1467 (the
 * owner's 「倉庫外面的景色得強化」, over a shot of it opened by night: a near-black navy with next to nothing in it) filled it and lit it.
 * Near, across the lane: the neighbour's board fence (cedar boards, a batten over each seam, a rail low, its cap a little under the window's
 * middle, so the window, high as it is, shows their house over it), a concrete gutter along its foot and its grating, pots along it
 * (geraniums, a nandina, a pine, spring onions in a styrofoam box, a watering can), a bicycle leaning on it, a podocarpus from their garden
 * over it; a concrete utility pole in the lane (a clinic's sign strapped to it, its plate, its step bolts up high) with the street lamp on
 * its arm, lit from dusk till dawn (its light pooled on the fence, the pots and the bicycle and on the ground, a halo round it), and the
 * wires from it. Far, over the fence: their two-storey house (the ground floor's plaster with its timber showing and a lattice window, lit
 * as the day goes, its light spilling on the wall; a pent roof over it; the upper floor in weathered clapboard, an aluminium sash window
 * with its curtains (drawn and lit by night), the laundry pole on its brackets before it (the washing out by day, one towel left at
 * dusk), an air conditioner's outdoor unit on its bracket, the eaves); a single-storey wing beside it (a bathroom's frosted window behind
 * its grille, lit by night, its vent hood, the gas water heater), its tiled roof, and over that the sky, a pole with its crossarm and
 * transformer, the power lines sagging across and a service line to the house. What the window's views see of it
 * (tests/e2e/_storecam1467.mjs): the overview, the fence by the pine; from the room's floor, up past the pole and the lamp at the upper
 * floor's window and its washing; level with it, the fence's cap, the clinic's sign and the lattice window over them; from the side, the
 * wing and the podocarpus.
 */
function drawLaneNear(g: CanvasRenderingContext2D, n: number, sky: AlleySky) {
  const s = LANE[sky], H = LANE_LAYERS.near.H, b = laneBrush(g, n, H)
  g.clearRect(0, 0, n, n)
  const top = -0.08, foot = -0.85, base = foot - 0.03, poleX = -0.45, pw = 0.0375, lampX = -0.27, lampY = 0.63
  // (the lane: asphalt, darker into the fence's shadow; a concrete gutter along the fence's foot, the slots of its grating)
  const eg = g.createLinearGradient(0, b.Y(base), 0, b.Y(-H))
  eg.addColorStop(0, s.dark); eg.addColorStop(0.3, s.ground); eg.addColorStop(1, shade(s.ground, 1.08))
  b.box(-H, -H, H, base, eg)
  b.box(-H, base, H, foot, shade(s.ground, 1.22))
  for (let k = 0; k < 32; k++) b.box(-H + k * 0.0625 + 0.01, base + 0.008, -H + k * 0.0625 + 0.05, foot - 0.008, 'rgba(0,0,0,0.42)')
  // (the fence: upright cedar boards, each its own shade, streaks of grain, a knot now and then; a rail across low; a batten over each seam,
  // lit down one edge; the cap along the top, lit on its top, a shadow under it)
  const [r0, g0, b0] = s.board, BW = 0.125
  const wood = (k: number) => `rgb(${Math.round(r0 * k)},${Math.round(g0 * k)},${Math.round(b0 * k)})`
  for (let k = 0; k < 16; k++) {
    const x = -H + k * BW
    b.box(x, foot, x + BW, top, wood(0.84 + rnd(k + 300) * 0.3))
    for (let j = 0; j < 3; j++) { const gx = x + BW * (0.2 + rnd(k * 3 + j) * 0.6); b.box(gx, foot, gx + 0.003, top, 'rgba(0,0,0,0.15)') }
    if (rnd(k + 77) > 0.55) b.oval(x + BW * (0.3 + rnd(k + 78) * 0.4), foot + 0.12 + rnd(k + 79) * 0.55, 0.008, 0.013, 'rgba(0,0,0,0.32)')
  }
  b.box(-H, -0.64, H, -0.6, wood(0.62))
  b.box(-H, -0.605, H, -0.6, wood(0.95))
  for (let k = 0; k <= 16; k++) {
    const x = -H + k * BW
    b.box(x - 0.01, foot, x + 0.01, top, wood(0.72))
    b.box(x - 0.01, foot, x - 0.005, top, wood(0.98))
  }
  b.box(-H, top - 0.012, H, top, 'rgba(0,0,0,0.25)')
  b.box(-H, top, H, top + 0.05, s.cap)
  b.box(-H, top + 0.038, H, top + 0.05, shade(s.cap, 1.9))
  // (a podocarpus from their garden over the fence: its trunk and branches, its foliage in clipped clumps over the cap, lit on their tops)
  const bark = shade(s.wood, 0.8)
  b.wrap(() => {
    b.line([[0.77, top + 0.04], [0.75, 0.16], [0.77, 0.3], [0.75, 0.44]], 0.02, bark)
    for (const [x0, y0, x1, y1] of [[0.76, 0.0, 0.53, 0.02], [0.76, 0.02, 0.97, 0.02], [0.75, 0.15, 0.59, 0.19], [0.76, 0.17, 0.96, 0.19], [0.77, 0.3, 0.67, 0.32], [0.77, 0.31, 0.9, 0.36]] as const) {
      b.line([[x0, y0], [x1, y1]], 0.01, bark)
    }
    for (const [x, y, r] of [[0.5, 0.0, 0.07], [0.61, 0.04, 0.08], [0.71, -0.01, 0.07], [0.84, 0.04, 0.085], [0.97, 0.0, 0.07], [0.58, 0.18, 0.07],
      [0.7, 0.15, 0.07], [0.85, 0.2, 0.08], [0.98, 0.17, 0.06], [0.66, 0.31, 0.065], [0.79, 0.33, 0.075], [0.91, 0.36, 0.06], [0.75, 0.45, 0.055]] as const) {
      b.oval(x, y, r, r * 0.6, s.leaf)
      b.oval(x - r * 0.12, y + r * 0.15, r * 0.74, r * 0.32, s.leafLit)
      b.oval(x + r * 0.2, y - r * 0.3, r * 0.6, r * 0.18, shade(s.leaf, 0.75))
    }
  })
  // (pots along its foot: geraniums in terracotta, a nandina in a glazed pot (its canes, its leaves in tiers, a few turned red), the pine,
  // spring onions in a styrofoam box, a watering can)
  const gx = -0.17
  b.shape([[gx - 0.05, base + 0.09], [gx + 0.05, base + 0.09], [gx + 0.04, base], [gx - 0.04, base]], s.pot)
  b.box(gx - 0.055, base + 0.085, gx + 0.055, base + 0.1, shade(s.pot, 1.15))
  for (const [x, y, r] of [[-0.025, 0.13, 0.04], [0.025, 0.14, 0.04], [0.0, 0.17, 0.035]] as const) b.oval(gx + x, base + y, r, r * 0.75, s.leaf)
  for (const [x, y] of [[-0.025, 0.17], [0.015, 0.19], [0.035, 0.155], [-0.01, 0.2], [-0.04, 0.145]] as const) {
    b.oval(gx + x, base + y, 0.016, 0.013, s.bloom)
    b.oval(gx + x + 0.004, base + y + 0.004, 0.006, 0.005, shade(s.bloom, 1.3))
  }
  const nx = 0.0
  b.shape([[nx - 0.05, base + 0.1], [nx + 0.05, base + 0.1], [nx + 0.04, base], [nx - 0.04, base]], s.glaze)
  b.box(nx - 0.055, base + 0.095, nx + 0.055, base + 0.11, shade(s.glaze, 1.3))
  for (const [x, h] of [[-0.02, 0.3], [0.0, 0.36], [0.02, 0.28]] as const) b.line([[nx + x, base + 0.1], [nx + x + 0.005, base + 0.1 + h]], 0.006, bark)
  for (let k = 0; k < 14; k++) {
    const x = nx - 0.04 + rnd(k + 500) * 0.09, y = base + 0.18 + rnd(k + 520) * 0.26
    b.oval(x, y, 0.022, 0.009, k % 5 === 0 ? shade(s.bloom, 0.85) : k % 2 ? s.leaf : s.leafLit)
  }
  const px0 = 0.24
  b.shape([[px0 - 0.11, base + 0.12], [px0 + 0.11, base + 0.12], [px0 + 0.08, base], [px0 - 0.08, base]], s.glaze)
  b.box(px0 - 0.115, base + 0.11, px0 + 0.115, base + 0.13, shade(s.glaze, 1.3))
  b.line([[px0, base + 0.13], [px0 - 0.02, base + 0.22], [px0 + 0.01, base + 0.3]], 0.016, bark)
  for (const [dx, dy, r] of [[-0.1, 0.27, 0.08], [0.02, 0.32, 0.1], [0.12, 0.25, 0.07], [-0.02, 0.22, 0.08]] as const) {
    b.oval(px0 + dx, base + dy, r, r * 0.6, s.leaf)
    b.oval(px0 + dx - r * 0.1, base + dy + r * 0.18, r * 0.7, r * 0.3, s.leafLit)
  }
  b.box(0.44, base, 0.7, base + 0.1, s.foam)
  b.box(0.44, base + 0.085, 0.7, base + 0.1, shade(s.foam, 1.08))
  b.box(0.44, base, 0.7, base + 0.012, 'rgba(0,0,0,0.12)')
  for (let k = 0; k < 17; k++) {
    const x = 0.46 + k * 0.0135, h = 0.1 + rnd(k + 600) * 0.1
    b.line([[x, base + 0.1], [x + (rnd(k + 610) - 0.5) * 0.03, base + 0.1 + h]], 0.007, k % 3 ? s.leafLit : s.leaf)
  }
  const can = shade(s.leafLit, 1.15), cx = -0.33
  b.shape([[cx - 0.05, base], [cx + 0.05, base], [cx + 0.045, base + 0.09], [cx - 0.045, base + 0.09]], can)
  b.line([[cx + 0.045, base + 0.03], [cx + 0.1, base + 0.11]], 0.012, can)
  b.line([[cx - 0.04, base + 0.09], [cx - 0.03, base + 0.13], [cx + 0.03, base + 0.13], [cx + 0.04, base + 0.09]], 0.01, can)
  // (a bicycle leaning on the fence left of the pole, its front to the right: the wheels (tyre, rim, spokes, hub, mudguard), a step-through
  // frame, the chain guard, a saddle, the handlebar and a wire basket on the front, its stand down; drawn in its own frame (u along from
  // its back axle, v up from the ground), its back wheel over the picture's left edge (drawn again round the wrap))
  const bk = 0.9, bx = -1.02, wr = 0.165, wy = wr
  const at = (u: number, v: number): [number, number] => [bx + u * bk, base + v * bk]
  const bl = (pts: Pts, w: number, c: string) => b.line(pts.map(([u, v]) => at(u, v)), w * bk, c)
  g.save()
  g.lineCap = 'round'; g.lineJoin = 'round'
  b.wrap(() => {
    for (const wu of [0, 0.4]) {
      const [cx0, cy0] = at(wu, wy)
      b.ring(cx0, cy0, (wr - 0.009) * bk, 0.018 * bk, '#18181b')
      b.ring(cx0, cy0, (wr - 0.024) * bk, 0.005 * bk, s.metal)
      for (let k = 0; k < 9; k++) {
        const a2 = (k * Math.PI) / 9, c = Math.cos(a2) * (wr - 0.026), sn = Math.sin(a2) * (wr - 0.026)
        bl([[wu - c, wy - sn], [wu + c, wy + sn]], 0.0018, shade(s.metal, 0.85))
      }
      b.oval(cx0, cy0, 0.018 * bk, 0.018 * bk, s.metal)
      bl([[wu - wr * 0.92, wy + 0.03], [wu - wr * 0.55, wy + wr * 0.88], [wu, wy + wr + 0.012], [wu + wr * 0.55, wy + wr * 0.88]], 0.01, s.bike)
    }
    const bb: [number, number] = [0.16, wy - 0.01], head: [number, number] = [0.35, wy + 0.25], seat: [number, number] = [0.12, wy + 0.27]
    bl([[0, wy], bb], 0.014, s.bike)
    bl([[0, wy], seat], 0.012, s.bike)
    bl([seat, bb], 0.02, s.bike)
    bl([bb, [0.22, wy + 0.05], [0.3, wy + 0.16], head], 0.024, s.bike)
    bl([head, [0.4, wy]], 0.014, s.metal)
    b.shape([at(0.02, wy - 0.02), at(bb[0] + 0.07, bb[1] - 0.04), at(bb[0] + 0.07, bb[1] + 0.05), at(0.02, wy + 0.03)], shade(s.bike, 0.7))
    const [bbx, bby] = at(bb[0], bb[1])
    b.oval(bbx, bby, 0.035 * bk, 0.035 * bk, shade(s.bike, 0.7))
    bl([seat, [seat[0] - 0.01, seat[1] + 0.06]], 0.012, s.metal)
    b.shape([at(seat[0] - 0.08, seat[1] + 0.065), at(seat[0] + 0.05, seat[1] + 0.075), at(seat[0] + 0.03, seat[1] + 0.05), at(seat[0] - 0.07, seat[1] + 0.045)], '#2a2224')
    bl([head, [head[0] - 0.02, head[1] + 0.1]], 0.014, s.metal)
    bl([[head[0] - 0.1, head[1] + 0.12], [head[0] - 0.02, head[1] + 0.1], [head[0] + 0.03, head[1] + 0.115]], 0.012, s.metal)
    const ku0 = head[0] + 0.005, ku1 = head[0] + 0.13, kv0 = head[1] - 0.02, kv1 = head[1] + 0.08
    b.shape([at(ku0, kv0), at(ku1, kv0), at(ku1, kv1), at(ku0, kv1)], 'rgba(20,20,24,0.25)')
    for (let k = 0; k <= 6; k++) bl([[ku0 + ((ku1 - ku0) * k) / 6, kv0], [ku0 + ((ku1 - ku0) * k) / 6, kv1]], 0.0025, s.metal)
    for (let k = 0; k <= 3; k++) bl([[ku0, kv0 + ((kv1 - kv0) * k) / 3], [ku1, kv0 + ((kv1 - kv0) * k) / 3]], 0.0025, s.metal)
    bl([bb, [bb[0] - 0.05, 0.005]], 0.008, s.metal)
  })
  g.restore()
  // (the utility pole: concrete, rounded by its shading, the lane's dirt at its foot; its step bolts from up high, its numbered plate)
  const pg = g.createLinearGradient(b.X(poleX - pw), 0, b.X(poleX + pw), 0)
  pg.addColorStop(0, shade(s.pole, 0.82)); pg.addColorStop(0.35, shade(s.pole, 1.08)); pg.addColorStop(1, shade(s.pole, 0.6))
  b.box(poleX - pw, base - 0.02, poleX + pw, H, pg)
  b.box(poleX - pw, base - 0.02, poleX + pw, base + 0.12, 'rgba(40,30,20,0.25)')
  for (let k = 0; k < 9; k++) {
    const y = 0.3 + k * 0.08
    if (k % 2) b.box(poleX + pw, y, poleX + pw + 0.028, y + 0.01, shade(s.dark, 1.6))
    else b.box(poleX - pw - 0.028, y, poleX - pw, y + 0.01, shade(s.dark, 1.6))
  }
  b.box(poleX - 0.02, 0.24, poleX + 0.02, 0.28, shade(s.metal, 1.05))
  b.box(poleX - 0.016, 0.255, poleX + 0.016, 0.262, 'rgba(0,0,0,0.5)')
  // (a clinic's sign strapped to it: white, a green band over its name, an arrow under it)
  const sx0 = poleX - 0.042, sx1 = poleX + 0.042, sy0 = -0.28, sy1 = 0.17
  b.box(sx0, sy0, sx1, sy1, shade(s.foam, 1.03))
  b.box(sx0, sy1 - 0.05, sx1, sy1, shade(s.leafLit, 0.9))
  b.box(sx0 - 0.004, sy1 - 0.03, sx1 + 0.004, sy1 - 0.022, s.dark)
  b.box(sx0 - 0.004, sy0 + 0.014, sx1 + 0.004, sy0 + 0.022, s.dark)
  g.save()
  g.fillStyle = s.leaf
  g.font = `bold ${Math.round(b.S(0.042))}px "Yu Gothic", "Hiragino Sans", "Meiryo", "Noto Sans CJK JP", sans-serif`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const name = 'ひだまり歯科'
  for (let k = 0; k < name.length; k++) g.fillText(name[k], b.X(poleX), b.Y(sy1 - 0.085 - k * 0.046))
  g.restore()
  b.shape([[poleX - 0.026, -0.236], [poleX + 0.008, -0.236], [poleX + 0.008, -0.222], [poleX + 0.03, -0.242], [poleX + 0.008, -0.262], [poleX + 0.008, -0.248], [poleX - 0.026, -0.248]], s.bloom)
  // (the street lamp: a curved arm out from the pole, a hood over its tube; lit from dusk till dawn)
  b.line([[poleX + pw, lampY - 0.04], [lampX - 0.12, lampY + 0.02], [lampX - 0.06, lampY + 0.035]], 0.012, shade(s.pole, 0.75))
  b.shape([[lampX - 0.075, lampY + 0.012], [lampX + 0.075, lampY + 0.012], [lampX + 0.06, lampY + 0.04], [lampX - 0.06, lampY + 0.04]], shade(s.dark, 2.2))
  b.box(lampX - 0.062, lampY - 0.006, lampX + 0.062, lampY + 0.012, s.lamp > 0 ? '#f6fbff' : shade(s.metal, 1.05))
  // (the telephone and cable lines from the pole, sagging to the next pole along (the picture wraps), a cable's closure on the lowest)
  b.wrap(() => {
    for (const [y0, sag] of [[0.86, 0.1], [0.78, 0.085], [0.7, 0.07]] as const) b.wire(poleX, y0, poleX + 2 * H, y0, sag, 0.005, shade(s.dark, 1.2))
  })
  const ct = (0.15 - poleX) / (2 * H), cy = 0.7 - 4 * 0.07 * ct * (1 - ct)
  b.box(0.12, cy - 0.02, 0.18, cy + 0.02, shade(s.dark, 1.3))
  // (its light: pooled on the fence, the pots and the bicycle under it and on the lane's ground, on the pole by it, a halo round it)
  if (s.lamp > 0) {
    b.wrap(() => {
      b.light(lampX + 0.05, -0.38, 1.0, 0.72, LAMP_RGB, 0.42 * s.lamp, [-H, -H, H, top + 0.05])
      b.light(lampX + 0.05, -0.95, 0.6, 0.3, LAMP_RGB, 0.32 * s.lamp, [-H, -H, H, base])
    })
    b.light(lampX, lampY - 0.1, 0.42, 1, LAMP_RGB, 0.3 * s.lamp, [poleX - pw, base, poleX + pw, H])
    b.light(lampX, lampY - 0.005, 0.15, 0.8, LAMP_RGB, 0.42 * s.lamp)
    b.box(lampX - 0.062, lampY - 0.006, lampX + 0.062, lampY + 0.012, '#ffffff')
  }
}

function drawLaneFar(g: CanvasRenderingContext2D, n: number, sky: AlleySky) {
  const s = LANE[sky], H = LANE_LAYERS.far.H, b = laneBrush(g, n, H)
  g.clearRect(0, 0, n, n)
  // (the eaves over the ground floor, the upper floor from over the pent roof to its eaves; the two-storey house from L to R, the wing
  // the rest of the way round)
  const eave = 0.95, up0 = 1.22, up1 = 2.2, L = -2.0, R = 0.6, lit = (k: number) => s.lit >= k
  const warm = sky === 'night' ? '#ffcf86' : '#ffdca4', spill = sky === 'night' ? 1 : 0.55
  /** a run of eaves from x0 to x1 at `y`, `h` up to the roof's top: the rafters' shadow, the fascia, the row of round eave tiles, the
   * roof's slope and its rows of tiles */
  const eaves = (x0: number, x1: number, y: number, h: number) => {
    b.box(x0, y - 0.06, x1, y + 0.01, 'rgba(0,0,0,0.25)')
    b.box(x0, y, x1, y + 0.07, s.ridge)
    b.box(x0, y + 0.07, x1, y + h, s.roof)
    for (let r = 1; 0.07 + r * 0.08 < h - 0.01; r++) b.box(x0, y + 0.07 + r * 0.08, x1, y + 0.076 + r * 0.08, s.ridge)
    for (let x = x0 + 0.055; x < x1; x += 0.11) b.oval(x, y + 0.085, 0.04, 0.033, s.roofLit)
    b.box(x0, y + h - 0.012, x1, y + h, s.roofLit)
  }
  // (the ground floor's plaster all along, its timber showing (shinkabe): posts, the beam across; a shadow under the eaves; the street
  // lamp's light on it)
  b.box(-H, -H, H, eave, s.wall)
  for (const x of [-1.98, -0.86, 0.02, 0.56, 1.08, 2.26]) b.box(x, -H, x + 0.06, eave, s.wood)
  b.box(-H, 0.78, H, 0.83, s.wood)
  b.box(-H, eave - 0.14, H, eave, 'rgba(0,0,0,0.13)')
  if (s.lamp > 0) b.light(-0.55, 0.3, 1.4, 0.7, LAMP_RGB, 0.15 * s.lamp, [-H, -H, H, eave])
  // (the ground floor's lattice window: lit from inside as the day goes, its light on the wall round it; dark glass when it isn't; its sill
  // and a potted plant on it)
  const wx0 = -0.75, wx1 = -0.05, wy0 = 0.15, wy1 = 0.57
  if (lit(0.2)) b.light(-0.4, 0.36, 0.8, 0.65, ROOM_RGB, 0.24 * spill, [-H, -H, H, eave])
  b.box(wx0, wy0, wx1, wy1, lit(0.2) ? warm : s.inside)
  if (!lit(0.2)) b.shape([[wx0 + 0.08, wy1], [wx0 + 0.24, wy1], [wx0 + 0.1, wy0], [wx0 - 0.06, wy0]], 'rgba(255,255,255,0.14)')
  for (let k = 0; k <= 8; k++) { const x = wx0 + ((wx1 - wx0) * k) / 8; b.box(x - 0.007, wy0, x + 0.007, wy1, s.dark) }
  b.box(wx0 - 0.02, wy1, wx1 + 0.02, wy1 + 0.025, s.dark)
  b.box(wx0 - 0.02, wy0 - 0.025, wx1 + 0.02, wy0, s.dark)
  b.box(wx0 - 0.05, wy0 - 0.05, wx1 + 0.05, wy0 - 0.025, s.ridge)
  const px0 = wx0 + 0.22
  for (const [dx, dy, r] of [[-0.05, 0.26, 0.06], [0.04, 0.29, 0.07], [0.0, 0.33, 0.05]] as const) b.oval(px0 + dx, dy, r, r * 0.8, s.leaf)
  b.shape([[px0 - 0.07, wy0 + 0.12], [px0 + 0.07, wy0 + 0.12], [px0 + 0.05, wy0 - 0.01], [px0 - 0.05, wy0 - 0.01]], s.pot)
  // (along the ground floor further: a toilet's small frosted window behind its grille, the electricity meter and its conduit up to the
  // beam, the gas meter low down and its pipe)
  const tx0 = -1.62, tx1 = -1.42, ty0 = 0.34, ty1 = 0.56
  b.box(tx0, ty0, tx1, ty1, shade(s.glass, 0.85))
  b.shape([[tx0 + 0.03, ty1], [tx0 + 0.09, ty1], [tx0 + 0.05, ty0], [tx0 - 0.01, ty0]], 'rgba(255,255,255,0.12)')
  for (let k = 1; k < 4; k++) { const x = tx0 + ((tx1 - tx0) * k) / 4; b.box(x - 0.005, ty0, x + 0.005, ty1, s.metal) }
  b.box(tx0 - 0.012, ty0 - 0.012, tx1 + 0.012, ty0, s.metal)
  b.box(tx0 - 0.012, ty1, tx1 + 0.012, ty1 + 0.012, s.metal)
  b.box(-1.24, 0.42, -1.226, 0.78, shade(s.metal, 0.75))
  b.box(-1.3, 0.2, -1.16, 0.42, shade(s.unit, 0.92))
  b.box(-1.29, 0.21, -1.17, 0.225, 'rgba(0,0,0,0.25)')
  b.oval(-1.23, 0.33, 0.04, 0.04, shade(s.dark, 1.8))
  b.oval(-1.235, 0.34, 0.022, 0.012, 'rgba(255,255,255,0.25)')
  b.box(-1.8, -0.32, -1.64, -0.1, shade(s.unit, 0.88))
  b.box(-1.77, -0.2, -1.67, -0.14, shade(s.dark, 1.8))
  b.box(-1.73, -0.1, -1.715, 0.1, shade(s.metal, 0.7))
  // (the wing: a bathroom's frosted window behind its grille (lit by night), its vent hood; the gas water heater on the wall, its pipes down)
  const bx0 = 1.2, bx1 = 1.5, by0 = 0.3, by1 = 0.62
  if (lit(0.9)) b.light((bx0 + bx1) / 2, (by0 + by1) / 2, 0.5, 0.8, ROOM_RGB, 0.2, [R, -H, H, eave])
  b.box(bx0, by0, bx1, by1, lit(0.9) ? '#f4dfb6' : shade(s.glass, 0.95))
  for (let k = 1; k < 6; k++) { const x = bx0 + ((bx1 - bx0) * k) / 6; b.box(x - 0.006, by0, x + 0.006, by1, s.metal) }
  b.box(bx0 - 0.015, by0 - 0.015, bx1 + 0.015, by0, s.metal)
  b.box(bx0 - 0.015, by1, bx1 + 0.015, by1 + 0.015, s.metal)
  b.box(bx0 - 0.015, by0, bx0, by1, s.metal)
  b.box(bx1, by0, bx1 + 0.015, by1, s.metal)
  b.shape([[1.57, 0.6], [1.69, 0.6], [1.69, 0.5], [1.57, 0.53]], s.metal)
  b.box(1.57, 0.5, 1.69, 0.506, 'rgba(0,0,0,0.3)')
  b.box(1.78, 0.0, 2.0, 0.42, s.unit)
  for (let k = 0; k < 5; k++) b.box(1.81, 0.33 - k * 0.022, 1.97, 0.338 - k * 0.022, 'rgba(0,0,0,0.35)')
  b.box(1.82, 0.1, 1.88, 0.14, shade(s.unit, 0.85))
  for (const x of [1.83, 1.88, 1.93]) b.box(x, -0.5, x + 0.016, 0.0, x === 1.88 ? shade(s.pot, 1.1) : shade(s.metal, 0.8))
  // (the wing's eaves and its tiled roof, round the wrap)
  b.wrap(() => eaves(R, L + 2 * H, eave, 0.5))
  // (the pent roof over the house's ground floor)
  eaves(L, R, eave, up0 - eave)
  // (the upper floor: weathered clapboard, each board's lip a shadow line; posts at its corners; a shadow under its eaves; the lamp's light
  // and its window's on it)
  b.box(L, up0, R, up1, s.siding)
  for (let y = up0 + 0.07; y < up1 - 0.02; y += 0.07) { b.box(L, y - 0.012, R, y, 'rgba(0,0,0,0.24)'); b.box(L, y, R, y + 0.006, 'rgba(255,255,255,0.07)') }
  b.box(L, up0, L + 0.055, up1, s.wood)
  b.box(R - 0.055, up0, R, up1, s.wood)
  b.box(L, up1 - 0.12, R, up1, 'rgba(0,0,0,0.15)')
  if (s.lamp > 0) b.light(-0.55, 1.35, 1.0, 0.8, LAMP_RGB, 0.08 * s.lamp, [L, up0, R, up1])
  if (lit(0.5)) b.light(-0.5, 1.62, 0.9, 0.75, ROOM_RGB, 0.28 * spill, [L, up0, R, up1])
  // (its aluminium sash window: by day the sky in its glass, the curtains drawn back; lit, the curtains drawn but for a gap, the light
  // through them)
  const ux0 = -0.95, ux1 = -0.05, uy0 = 1.4, uy1 = 1.86, um = (ux0 + ux1) / 2, on = lit(0.5)
  b.box(ux0, uy0, ux1, uy1, on ? warm : s.glass)
  if (!on) {
    b.shape([[ux0 + 0.12, uy1], [ux0 + 0.3, uy1], [ux0 + 0.12, uy0], [ux0 - 0.06, uy0]], 'rgba(255,255,255,0.22)')
    b.shape([[um + 0.15, uy1], [um + 0.24, uy1], [um + 0.06, uy0], [um - 0.03, uy0]], 'rgba(255,255,255,0.16)')
  }
  const curtain = (x0: number, x1: number) => {
    b.box(x0, uy0, x1, uy1, on ? (sky === 'night' ? '#e8b46c' : '#f0c890') : s.cloth)
    for (let x = x0 + 0.025; x < x1 - 0.01; x += 0.04) b.box(x, uy0, x + 0.012, uy1, on ? 'rgba(120,60,10,0.2)' : 'rgba(0,0,0,0.12)')
  }
  if (on) { curtain(ux0, um - 0.1); curtain(um + 0.04, ux1) } else { curtain(ux0, ux0 + 0.13); curtain(ux1 - 0.13, ux1) }
  b.box(ux0 - 0.022, uy0 - 0.03, ux1 + 0.022, uy0, s.metal)
  b.box(ux0 - 0.022, uy1, ux1 + 0.022, uy1 + 0.022, s.metal)
  b.box(ux0 - 0.022, uy0, ux0, uy1, s.metal)
  b.box(ux1, uy0, ux1 + 0.022, uy1, s.metal)
  b.box(um - 0.014, uy0, um + 0.014, uy1, s.metal)
  // (an air conditioner's outdoor unit on its bracket, its fan behind a round grille, slats beside it, its pipe in tape up into the wall)
  const ax0 = -1.78, ax1 = -1.32, ay0 = 1.3, ay1 = 1.6
  b.box(ax0 + 0.03, ay0 - 0.1, ax0 + 0.05, ay0, s.dark)
  b.box(ax1 - 0.05, ay0 - 0.1, ax1 - 0.03, ay0, s.dark)
  b.box(ax0, ay0 - 0.012, ax1, ay0, s.dark)
  b.box(ax0, ay0, ax1, ay1, s.unit)
  b.box(ax0, ay0, ax1, ay0 + 0.012, 'rgba(0,0,0,0.15)')
  const fanX = ax0 + 0.17, fanY = (ay0 + ay1) / 2, fanR = 0.11, grille = shade(s.unit, 0.85)
  b.oval(fanX, fanY, fanR, fanR, shade(s.unit, 0.45))
  for (const r of [0.03, 0.055, 0.08, 0.1]) b.ring(fanX, fanY, r, 0.004, grille)
  b.line([[fanX - fanR, fanY], [fanX + fanR, fanY]], 0.004, grille)
  b.line([[fanX, fanY - fanR], [fanX, fanY + fanR]], 0.004, grille)
  b.oval(fanX, fanY, 0.018, 0.018, shade(s.unit, 0.9))
  for (let k = 0; k < 6; k++) b.box(ax1 - 0.15 + k * 0.022, ay0 + 0.04, ax1 - 0.14 + k * 0.022, ay1 - 0.04, shade(s.unit, 0.78))
  b.box(ax1, ay0 + 0.14, ax1 + 0.1, ay0 + 0.175, shade(s.unit, 1.02))
  b.box(ax1 + 0.065, ay0 + 0.14, ax1 + 0.1, ay1 + 0.12, shade(s.unit, 1.02))
  b.oval(ax1 + 0.0825, ay1 + 0.13, 0.03, 0.02, shade(s.unit, 0.9))
  // (the laundry pole on its brackets before the window; the washing out on it by day (towels, a shirt on its hanger, a square pinch
  // hanger of socks and handkerchiefs), one towel left at dusk)
  for (const x of [-1.12, 0.12]) { b.box(x - 0.012, 1.9, x + 0.012, 1.99, s.dark); b.box(x - 0.03, 1.975, x + 0.03, 1.99, s.dark) }
  b.box(-1.22, 1.96, 0.24, 1.978, shade(s.metal, 0.95))
  if (sky === 'day' || sky === 'dusk') {
    const towel = (x0: number, x1: number, y1: number, c: string) => {
      b.box(x0, y1, x1, 1.968, c); b.box(x0, 1.93, x1, 1.968, shade(c, 0.86)); b.box(x0, y1, x1, y1 + 0.012, shade(c, 0.9))
    }
    towel(-1.08, -0.9, 1.7, sky === 'day' ? '#f3f2ec' : '#c9b8a6')
    if (sky === 'day') {
      towel(-0.86, -0.7, 1.73, '#9ec4dd')
      const shirt = '#e9d47e'
      b.line([[-0.5, 1.968], [-0.5, 1.935]], 0.006, s.dark)
      b.shape([[-0.6, 1.92], [-0.4, 1.92], [-0.34, 1.87], [-0.37, 1.845], [-0.41, 1.87], [-0.41, 1.66], [-0.59, 1.66], [-0.59, 1.87], [-0.63, 1.845], [-0.66, 1.87]], shirt)
      b.shape([[-0.53, 1.92], [-0.47, 1.92], [-0.5, 1.895]], shade(shirt, 0.8))
      b.line([[-0.17, 1.968], [-0.17, 1.922]], 0.006, s.metal)
      b.box(-0.3, 1.912, -0.04, 1.922, s.metal)
      const items = ['#2c3550', '#f0eee6', '#c94a4a', '#2c3550', '#e8e4d4', '#7aa0c8']
      for (let k = 0; k < items.length; k++) { const x = -0.29 + k * 0.045; b.box(x, 1.8 - (k % 2) * 0.03, x + 0.03, 1.912, items[k]) }
    }
  }
  // (the upper floor's eaves; a drainpipe down the corner from them past the pent roof to the ground)
  eaves(L, R, up1, 0.15)
  b.box(R + 0.015, -H, R + 0.05, up1 + 0.02, shade(s.metal, 0.8))
  b.box(R + 0.015, -H, R + 0.022, up1 + 0.02, 'rgba(255,255,255,0.12)')
  for (const y of [-0.4, 0.5, 1.4]) b.box(R + 0.008, y, R + 0.057, y + 0.02, shade(s.metal, 0.7))
  // (the utility pole along the lane past the wing: concrete; its crossarm up over the roofs, its insulators, a transformer; the power lines
  // from it sagging across to it again (the picture wraps), a service line to the house)
  const qx = 2.12, qw = 0.032
  const qg = g.createLinearGradient(b.X(qx - qw), 0, b.X(qx + qw), 0)
  qg.addColorStop(0, shade(s.pole, 0.8)); qg.addColorStop(0.35, shade(s.pole, 1.05)); qg.addColorStop(1, shade(s.pole, 0.6))
  b.box(qx - qw, -H, qx + qw, H, qg)
  b.box(qx - 0.24, 2.27, qx + 0.2, 2.3, s.dark)
  for (const x of [qx - 0.2, qx - 0.1, qx + 0.1, qx + 0.17]) b.oval(x, 2.31, 0.012, 0.014, shade(s.metal, 1.1))
  b.box(qx - 0.15, 1.98, qx - qw, 2.18, shade(s.pole, 0.85))
  b.box(qx - 0.15, 2.15, qx - qw, 2.18, shade(s.pole, 0.7))
  b.wrap(() => {
    for (const [x0, y0, sag] of [[qx - 0.2, 2.31, 0.17], [qx + 0.17, 2.31, 0.15], [qx, 2.16, 0.1]] as const) b.wire(x0, y0, x0 + 2 * H, y0, sag, 0.008, shade(s.dark, 1.1))
  })
  b.wire(qx - qw, 2.12, R - 0.05, 2.05, 0.04, 0.007, shade(s.dark, 1.1))
}

type Draw = (g: CanvasRenderingContext2D, n: number, sky: AlleySky) => void
/**
 * A window's view: its three pictures (each its own canvas, painted on the CPU as the part of the day turns) and its material looking
 * through them (a plane at the window's glass, its x along the window, y up, z toward the room; `uCam` the camera in that plane's frame,
 * set each frame); each layer's depth, size and haze (far, near) its uniforms, so every view is the one program
 */
function viewOf(draws: Record<Layer, { size: number; draw: Draw; wrap: THREE.Wrapping }>, L: Record<Layer, { d: number; H: number }>, haze: [number, number]) {
  const make = (size: number, draw: Draw, wrapS: THREE.Wrapping) => {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const g = c.getContext('2d')!
    const t = new THREE.CanvasTexture(c)
    t.wrapS = wrapS
    // (item 1467: sent as plain colour and made linear in the shader (layerOn): Chrome on D3D11 copies a canvas into an sRGB texture and
    // builds its smaller levels the slow way, the graphics card busy ~60 ms for these 1024 pictures, the frame after a part of the day
    // turned held that long (plain: no longer than a frame); filtering before the decode instead of after, not to be seen here)
    t.colorSpace = THREE.NoColorSpace
    t.anisotropy = 4
    return { t, paint: (sky: AlleySky) => { draw(g, size, sky); t.needsUpdate = true } }
  }
  const layers = { sky: make(draws.sky.size, draws.sky.draw, draws.sky.wrap), far: make(draws.far.size, draws.far.draw, draws.far.wrap),
    near: make(draws.near.size, draws.near.draw, draws.near.wrap) }
  let painted: AlleySky | null = null
  const paint = (sky: AlleySky) => { if (sky === painted) return; painted = sky; for (const l of Object.values(layers)) l.paint(sky) }
  paint('day')
  const mat = new THREE.ShaderMaterial({
    uniforms: { uSky: { value: layers.sky.t }, uFar: { value: layers.far.t }, uNear: { value: layers.near.t }, uCam: { value: new THREE.Vector3(0, 0, 3) },
      uD: { value: new THREE.Vector3(L.sky.d, L.far.d, L.near.d) }, uH: { value: new THREE.Vector3(L.sky.H, L.far.H, L.near.H) },
      uHaze: { value: new THREE.Vector2(haze[0], haze[1]) }, ...rainUniforms() },
    vertexShader: `varying vec3 vLocal;
void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uSky, uFar, uNear;
uniform vec3 uCam;
// (each layer's depth behind the window and its picture's half-size: sky, far, near; the haze over the far and the near)
uniform vec3 uD, uH;
uniform vec2 uHaze;
varying vec3 vLocal;
${RAIN_GLSL}
vec4 layerOn(sampler2D t, vec2 xy, float H) { vec2 uv = xy / (2.0 * H) + 0.5; return sRGBTransferEOTF(texture2D(t, vec2(uv.x, clamp(uv.y, 0.002, 0.998)))); }
void main() {
  // (the way the eye looks through this point of the window, out over the town: where it meets each layer; the far roofs hazed into the
  // sky by the air between)
  vec3 dir = normalize(vLocal - uCam);
  vec2 slope = dir.xy / max(-dir.z, 0.15);
  vec2 up = vLocal.xy + slope * uD.x;
  vec3 c = layerOn(uSky, up, uH.x).rgb;
  // (item 1821: the rain's cloud over it, the harder it rains the more: the moon and the stars gone, the clouds' bright edges)
  if (uCloud > 0.002) c = cloudOn(c, sRGBTransferEOTF(skyWide(uSky, vec2(up.x / (2.0 * uH.x) + 0.5, clamp(up.y / (2.0 * uH.x) + 0.5, 0.002, 0.998)))).rgb);
  // (item 1707: a lightning strike's flash on the sky, the roofs dark against it)
  if (uFlash > 0.002) c = flashSky(c, 0.6);
  vec3 air = c;
  vec4 f = layerOn(uFar, vLocal.xy + slope * uD.y, uH.y); c = mix(c, mix(f.rgb, air, uHaze.x), f.a);
  // (item 623: the rain's veil over the town, the far roofs dulled under it)
  if (uRain > 0.002) c = rainDull(c, uRain) + RAIN_INK * rainLit() * 0.16 * rainLayer(vLocal.xy + slope * 4.0, uRainT, vec2(0.06, 0.26), 1.9, 0.5, 0.014, 9.3);
  vec4 m = layerOn(uNear, vLocal.xy + slope * uD.z, uH.z); c = mix(c, mix(m.rgb, air, uHaze.y), m.a);
  // (and its streaks close by, between the window and the neighbour's roof, the roof wet too)
  if (uRain > 0.002) c = mix(c, rainDull(c, uRain), 0.5) + RAIN_INK * rainLit() * 0.34 * rainLayer(vLocal.xy + slope * 0.6, uRainT, vec2(0.04, 0.18), 2.6, 0.55, 0.007, 1.7);
  if (uFlash > 0.002) c = flashAll(c);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  })
  return { mat, paint }
}

/** the upstairs window's view over the town */
export function makeAlleyView() {
  if (typeof document === 'undefined') return null
  return viewOf({ sky: { size: 512, draw: drawSky, wrap: THREE.MirroredRepeatWrapping }, far: { size: 1024, draw: drawFar, wrap: THREE.MirroredRepeatWrapping },
    near: { size: 1024, draw: drawNear, wrap: THREE.RepeatWrapping } }, ALLEY_LAYERS, [0.32, 0.05])
}
/** (item 1254) the stock room's window's view of the lane: its sky's picture small; its far house close by, little haze. (item 1467: the
 * near and far pictures 1024 across (512 before): looked at close through the open half of a small window, a thing in them is a few
 * hundred pixels on the page) */
export function makeLaneView() {
  if (typeof document === 'undefined') return null
  return viewOf({ sky: { size: 256, draw: drawLaneSky, wrap: THREE.MirroredRepeatWrapping }, far: { size: 1024, draw: drawLaneFar, wrap: THREE.RepeatWrapping },
    near: { size: 1024, draw: drawLaneNear, wrap: THREE.RepeatWrapping } }, LANE_LAYERS, [0.12, 0.03])
}
const SKIES: readonly string[] = ['dawn', 'day', 'dusk', 'night']
/** (item 1254) the part of the day the page shows (its data-sky), as a view's painted to (asked each frame: nothing made) */
export function pageSky(): AlleySky {
  const s = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
  return (SKIES.includes(s) ? s : 'day') as AlleySky
}
