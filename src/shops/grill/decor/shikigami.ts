// The paper laid at each place at the bar (敷紙, item 310, the owner's, 2026-11-18: 「這張借你參考發揮」, a woodblock illustration of an Edo
// eating house). Item 1239, the owner's 「餐桌紙不好看，請重新設計兩個版本」「會交替使用」 (the one before: a line drawing of the hearth, three
// fish, a fan and a tokkuri, crowded and thin): two prints, laid in turn along the bar (every other place the other one), both on cream washi,
// the middle left plain for the plate, the corner the paper's folded back shows (its top left) plain washi:
// A, sumi and vermilion: down the right a band of vermilion brushed on, the shop's name reversed out of it in a brush hand; 炭火焼 and the
// owner's verse in small columns beside it, a red seal; on the left a salt-grilled sea bream on its skewer in sumi wash, its salt on its fins,
// over a few lumps of charcoal with embers among them, a curl of smoke.
// B, indigo: down the left a band of indigo printed with seigaiha, as a tenugui's edge, a vermilion line beside it; on the right the shop's
// crest, 火 in a double ring, 炭火焼 under it and its name in spaced Roman capitals; two maple leaves in vermilion; a red seal.
// Both are painted one over the other in one picture (SHIKI_ATLAS, 1024 square: B its top half, A its bottom), each place's paper taking its
// half by its place (barTableware's SHIKI_MAT). One over the other, not side by side: the shop's pictures are held at no more than 1024 on a
// side (scene/render/textureCap), and two side by side came out at half their width; stacked, each is as wide as the one print was, 512 high
// (its 611 drawn squeezed into them, stretched back on the paper)
const INK = '#1d1712'
const VERMILION = '#b5322a'
const INDIGO = '#233f6c'
const PAPER = '#efe5cf'
const BRUSH = '"LXGW WenKai TC", "Noto Serif TC", serif'
/** the shop's name's brush hand (Yuji Boku: index.html has it for 祭火鉢 alone), the Kai if it isn't in yet */
const NAME_BRUSH = `"Yuji Boku", ${BRUSH}`
/** the crest's 火 (Zen Antique, as the shop's sign) */
const CREST = `"Zen Antique", ${BRUSH}`
/** a seeded random sequence, so the paper's fibres and the charcoal fall the same each time */
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

/** one print's size (px): its 0.57 by 0.34 m (item 1965), a pixel as long one way as the other */
export const SHIKI_SIZE: [number, number] = [1024, 611]
/** the two prints one over the other in one picture, each 512 high */
export const SHIKI_ATLAS: [number, number] = [SHIKI_SIZE[0], 1024]
/** which print a place's paper is (0: A, 1: B): every other place along the bar */
export const shikiSideOf = (place: number) => place % 2
/** the letters the prints are written in, for the fonts to be fetched for them */
export const SHIKI_LETTERS = { kai: '炭火焼炭の香や串の雫に秋の声', name: '火鉢', crest: '火' }

/** cream washi: the pulp a little thicker here and there, its long fibres through it, its edges a shade darker */
function washi(g: CanvasRenderingContext2D, rnd: () => number, W: number, H: number) {
  g.fillStyle = PAPER
  g.fillRect(0, 0, W, H)
  for (let k = 0; k < 36; k++) {
    const x = rnd() * W, y = rnd() * H, r = 30 + rnd() * 90
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, rnd() < 0.55 ? 'rgba(255, 252, 240, 0.32)' : 'rgba(200, 178, 140, 0.1)')
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)')
    g.fillStyle = gr
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (let k = 0; k < 900; k++) {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(160, 130, 90, 0.16)' : 'rgba(255, 250, 235, 0.42)'
    g.lineWidth = 0.6 + rnd() * 0.8
    const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, l = 6 + rnd() * 22
    g.beginPath(); g.moveTo(x, y)
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 6, y + Math.sin(a) * l * 0.5 + (rnd() - 0.5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l)
    g.stroke()
  }
  for (const [x0, y0, x1, y1] of [[0, 0, 0, 16], [0, H, 0, H - 16], [0, 0, 16, 0], [W, 0, W - 16, 0]]) {
    const e = g.createLinearGradient(x0, y0, x1, y1)
    e.addColorStop(0, 'rgba(150, 118, 76, 0.14)')
    e.addColorStop(1, 'rgba(150, 118, 76, 0)')
    g.fillStyle = e
    g.fillRect(0, 0, W, H)
  }
}

/** a red seal stamped: a square of vermilion, its edge a little worn, 火 reversed out of it */
function seal(g: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, s: number) {
  g.save()
  g.fillStyle = VERMILION
  g.beginPath()
  const j = () => (rnd() - 0.5) * s * 0.05
  g.moveTo(x + j(), y + j()); g.lineTo(x + s + j(), y + j()); g.lineTo(x + s + j(), y + s + j()); g.lineTo(x + j(), y + s + j()); g.closePath()
  g.fill()
  g.fillStyle = PAPER
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `700 ${Math.round(s * 0.74)}px ${BRUSH}`
  g.fillText('火', x + s / 2, y + s * 0.53)
  // (where the stamp took the paper unevenly: specks of the paper in it)
  for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(x + rnd() * s, y + rnd() * s, 0.6 + rnd() * 1.1, 0, Math.PI * 2); g.fill() }
  g.restore()
}

/** a maple leaf (momiji): five lobes, each a long point with a tooth or two up its sides, the middle three the longest, cut deep between
 * them; its veins paler; its stem */
function maple(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, colour: string) {
  g.save()
  g.translate(x, y); g.rotate(a)
  g.fillStyle = colour
  const lobes = [[-2, 0.62], [-1, 0.9], [0, 1], [1, 0.9], [2, 0.62]] as const
  g.beginPath()
  g.moveTo(0, r * 0.16)
  for (const [k, len] of lobes) {
    const ang = -Math.PI / 2 + k * 0.72, half = 0.2, l = r * len
    const side = (s: number, f: number, w: number) => [Math.cos(ang + s * half * w) * l * f, Math.sin(ang + s * half * w) * l * f]
    const [ax, ay] = side(-1, 0.3, 1.6), [bx, by] = side(-1, 0.62, 1.1), [tx, ty] = [Math.cos(ang) * l, Math.sin(ang) * l]
    const [cx, cy] = side(1, 0.62, 1.1), [dx, dy] = side(1, 0.3, 1.6)
    g.lineTo(ax, ay)
    // (a tooth on the way out each side)
    g.lineTo(bx + Math.cos(ang - Math.PI / 2) * r * 0.05, by + Math.sin(ang - Math.PI / 2) * r * 0.05)
    g.lineTo(tx, ty)
    g.lineTo(cx + Math.cos(ang + Math.PI / 2) * r * 0.05, cy + Math.sin(ang + Math.PI / 2) * r * 0.05)
    g.lineTo(dx, dy)
    g.lineTo(Math.cos(ang + 0.36) * r * 0.16, Math.sin(ang + 0.36) * r * 0.16)
  }
  g.closePath(); g.fill()
  g.strokeStyle = 'rgba(255, 236, 214, 0.45)'; g.lineWidth = Math.max(0.6, r * 0.04)
  for (const [k, len] of lobes) { const ang = -Math.PI / 2 + k * 0.72; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ang) * r * len * 0.8, Math.sin(ang) * r * len * 0.8); g.stroke() }
  g.strokeStyle = colour; g.lineWidth = Math.max(1, r * 0.08); g.lineCap = 'round'
  g.beginPath(); g.moveTo(0, r * 0.12); g.quadraticCurveTo(r * 0.06, r * 0.4, r * 0.18, r * 0.66); g.stroke()
  g.restore()
}

/** letters set out across with room between them (`gap` px), round a middle */
function spaced(g: CanvasRenderingContext2D, text: string, cx: number, y: number, gap: number) {
  const ws = [...text].map((ch) => g.measureText(ch).width)
  const total = ws.reduce((s, w) => s + w, 0) + gap * (ws.length - 1)
  let x = cx - total / 2
  g.textAlign = 'left'
  ;[...text].forEach((ch, i) => { g.fillText(ch, x, y); x += ws[i] + gap })
  g.textAlign = 'center'
}

/** a salt-grilled sea bream on its skewer in sumi wash, stood slanting over the coals, its head down (`cx, cy` its middle, `a` its slant) */
function fishInSumi(g: CanvasRenderingContext2D, rnd: () => number, cx: number, cy: number, a: number, s = 1) {
  g.save()
  g.translate(cx, cy); g.rotate(a); g.scale(s, s)
  const body = new Path2D('M -115 0 C -112 -16 -95 -38 -70 -46 C -40 -56 10 -54 40 -40 C 60 -30 78 -16 86 -10 L 86 10 C 78 16 58 30 36 38 '
    + 'C 6 48 -48 50 -80 38 C -100 30 -112 14 -115 0 Z')
  const tail = new Path2D('M 82 -10 C 96 -20 108 -34 126 -50 C 120 -26 115 -9 113 0 C 115 9 120 26 126 50 C 108 34 96 20 82 10 Z')
  // (its dorsal fin: a row of spines, the membrane dipping between them)
  const tips: [number, number][] = [[-58, -64], [-48, -73], [-38, -78], [-28, -79], [-18, -77], [-8, -73], [2, -68], [12, -62], [22, -56]]
  const dorsal = new Path2D(`M -66 -46 L ${tips[0][0]} ${tips[0][1]} ` + tips.slice(1).map(([x, y], i) => `Q ${(x + tips[i][0]) / 2} ${Math.max(y, tips[i][1]) + 7} ${x} ${y}`).join(' ')
    + ' C 34 -54 44 -46 50 -36 C 30 -44 0 -50 -66 -46 Z')
  const anal = new Path2D('M 14 44 L 20 62 L 28 52 L 34 62 C 44 54 52 42 56 30 C 44 36 28 42 14 44 Z')
  const pelvic = new Path2D('M -50 44 C -46 56 -40 64 -32 68 C -34 58 -38 50 -40 44 Z')
  // (the skewer through it, out at its head and past its tail: bamboo, an ink edge)
  g.lineCap = 'round'
  g.strokeStyle = INK; g.lineWidth = 6
  g.beginPath(); g.moveTo(-178, 6); g.lineTo(176, 2); g.stroke()
  g.strokeStyle = '#a07c50'; g.lineWidth = 3.6
  g.beginPath(); g.moveTo(-178, 6); g.lineTo(176, 2); g.stroke()
  // (the fins dark, the ink thinned toward their edges)
  const finInk = g.createLinearGradient(0, -80, 0, 70)
  finInk.addColorStop(0, 'rgba(29, 23, 18, 0.55)'); finInk.addColorStop(0.5, 'rgba(29, 23, 18, 0.85)'); finInk.addColorStop(1, 'rgba(29, 23, 18, 0.55)')
  g.fillStyle = finInk
  for (const p of [tail, dorsal, anal, pelvic]) g.fill(p)
  g.strokeStyle = 'rgba(239, 229, 207, 0.35)'; g.lineWidth = 1
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(86, 0); g.lineTo(122, k * 15); g.stroke() }
  for (const [x, y] of tips) { g.beginPath(); g.moveTo(x - 4, -48); g.lineTo(x, y + 2); g.stroke() }
  // (the body: the wash dark along its back, paler to its belly, laid on in two passes)
  const wash = g.createLinearGradient(0, -56, 0, 50)
  wash.addColorStop(0, '#2b221c'); wash.addColorStop(0.4, '#5d4f43'); wash.addColorStop(0.76, '#9c8b78'); wash.addColorStop(1, '#c6b6a1')
  g.fillStyle = wash
  g.fill(body)
  g.save()
  g.clip(body)
  // (dry brush along it: paler streaks where the brush ran light; charred blots along its back; the scales hinted in rows)
  for (let k = 0; k < 26; k++) {
    g.strokeStyle = `rgba(239, 229, 207, ${0.06 + rnd() * 0.12})`; g.lineWidth = 1 + rnd() * 2.4
    const y = -44 + rnd() * 84
    g.beginPath(); g.moveTo(-110, y + (rnd() - 0.5) * 6); g.bezierCurveTo(-40, y - 6, 30, y - 4, 90, y + (rnd() - 0.5) * 8); g.stroke()
  }
  for (let k = 0; k < 14; k++) {
    const x = -80 + rnd() * 150, y = -40 + rnd() * 36, r = 5 + rnd() * 9
    const b = g.createRadialGradient(x, y, 0, x, y, r)
    b.addColorStop(0, 'rgba(10, 6, 4, 0.5)'); b.addColorStop(1, 'rgba(10, 6, 4, 0)')
    g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  g.strokeStyle = 'rgba(239, 229, 207, 0.16)'; g.lineWidth = 0.9
  for (let row = 0; row < 7; row++) for (let x = -64 + (row % 2) * 6; x < 80; x += 12) { g.beginPath(); g.arc(x, -30 + row * 11, 5.5, 0.2, Math.PI - 0.2); g.stroke() }
  // (salt on its skin, fine)
  g.fillStyle = 'rgba(255, 252, 244, 0.85)'
  for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(-96 + rnd() * 180, -44 + rnd() * 86, 0.6 + rnd() * 1.1, 0, Math.PI * 2); g.fill() }
  g.restore()
  // (its outline, a brush's: heavier along its belly)
  g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 3
  g.stroke(body)
  // (its gill cover, its mouth, its eye)
  g.lineWidth = 2.4
  g.beginPath(); g.moveTo(-74, -40); g.bezierCurveTo(-62, -18, -62, 14, -74, 34); g.stroke()
  g.strokeStyle = 'rgba(239, 229, 207, 0.45)'; g.lineWidth = 1.4
  g.beginPath(); g.moveTo(-70, -36); g.bezierCurveTo(-59, -16, -59, 12, -70, 30); g.stroke()
  g.strokeStyle = INK; g.lineWidth = 2
  g.beginPath(); g.moveTo(-115, 0); g.lineTo(-101, 3); g.stroke()
  g.fillStyle = PAPER
  g.beginPath(); g.arc(-92, -15, 7.5, 0, Math.PI * 2); g.fill()
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke()
  g.fillStyle = INK
  g.beginPath(); g.arc(-91, -14.5, 3.8, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#fff'
  g.beginPath(); g.arc(-89.6, -16.2, 1.2, 0, Math.PI * 2); g.fill()
  // (its pectoral fin, a tapered stroke back from its gill)
  g.fillStyle = 'rgba(29, 23, 18, 0.7)'
  g.beginPath(); g.moveTo(-64, 6); g.bezierCurveTo(-46, 8, -28, 14, -14, 24); g.bezierCurveTo(-30, 22, -48, 18, -64, 12); g.closePath(); g.fill()
  // (the salt caked white on its fins, 化粧塩: grains along the tail's edges and the dorsal's tips)
  g.fillStyle = 'rgba(255, 253, 246, 0.95)'
  const grains = (pts: [number, number][]) => { for (const [x, y] of pts) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * 5, y + (rnd() - 0.5) * 5, 0.9 + rnd() * 1.3, 0, Math.PI * 2); g.fill() } }
  grains(Array.from({ length: 9 }, (_, i) => [100 + i * 3, -24 - i * 3] as [number, number]))
  grains(Array.from({ length: 9 }, (_, i) => [100 + i * 3, 24 + i * 3] as [number, number]))
  grains(tips.map(([x, y]) => [x, y + 2] as [number, number]))
  g.restore()
}

/** a few lumps of charcoal glowing, embers among them, a soft glow off them, smoke curling up (`x, y` their middle) */
function coals(g: CanvasRenderingContext2D, rnd: () => number, x: number, y: number) {
  g.save()
  const glow = g.createRadialGradient(x, y, 0, x, y, 92)
  glow.addColorStop(0, 'rgba(232, 112, 48, 0.32)'); glow.addColorStop(1, 'rgba(232, 112, 48, 0)')
  g.fillStyle = glow; g.fillRect(x - 92, y - 92, 184, 184)
  // (smoke: two long curls, thinning as they go)
  g.lineCap = 'round'
  for (let k = 0; k < 2; k++) {
    g.strokeStyle = `rgba(80, 66, 58, ${0.26 - k * 0.08})`; g.lineWidth = 3 - k
    const x0 = x - 30 + k * 64
    g.beginPath(); g.moveTo(x0, y - 18)
    g.bezierCurveTo(x0 + 34, y - 70, x0 - 30, y - 120, x0 + 18, y - 176 - k * 20)
    g.stroke()
  }
  // (a little heap: a row along the bottom, a few on them)
  const lumps: [number, number][] = [[-66, 6], [-38, 9], [-10, 8], [18, 9], [46, 6], [-52, -8], [-24, -6], [4, -9], [32, -6], [-38, -20], [-8, -21], [20, -18]]
  for (const [ox, oy] of lumps) {
    const cx = x + ox + (rnd() - 0.5) * 5, cy = y + oy + (rnd() - 0.5) * 3, rx = 12 + rnd() * 5, ry = 7 + rnd() * 2.5, rot = (rnd() - 0.5) * 0.6
    g.fillStyle = INK
    g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); g.fill()
    // (the glow in its cracks: a broken line or two across it, and a hot spot)
    g.strokeStyle = rnd() < 0.5 ? '#e0582c' : '#f08a3a'; g.lineWidth = 1.2 + rnd() * 0.8; g.lineCap = 'round'
    for (let c = 0; c < 2; c++) {
      const a0 = rnd() * Math.PI, l = rx * (0.35 + rnd() * 0.4), sx = cx + (rnd() - 0.5) * rx * 0.6, sy = cy + (rnd() - 0.5) * ry * 0.6
      g.beginPath(); g.moveTo(sx - Math.cos(a0) * l / 2, sy - Math.sin(a0) * l / 2)
      g.lineTo(sx + (rnd() - 0.5) * 3, sy + (rnd() - 0.5) * 3)
      g.lineTo(sx + Math.cos(a0) * l / 2, sy + Math.sin(a0) * l / 2); g.stroke()
    }
    if (rnd() < 0.6) { g.fillStyle = 'rgba(255, 170, 80, 0.9)'; g.beginPath(); g.arc(cx + (rnd() - 0.5) * rx, cy + (rnd() - 0.5) * ry * 0.6, 1.4 + rnd() * 1.4, 0, Math.PI * 2); g.fill() }
  }
  for (let k = 0; k < 9; k++) {
    g.fillStyle = rnd() < 0.5 ? '#e0582c' : '#f4a24a'
    g.beginPath(); g.arc(x - 70 + rnd() * 140, y - 14 - rnd() * 40, 1 + rnd() * 1.6, 0, Math.PI * 2); g.fill()
  }
  g.restore()
}

/** A: sumi and vermilion */
function printA(g: CanvasRenderingContext2D, W: number, H: number) {
  const rnd = seeded(1239)
  washi(g, rnd, W, H)
  g.strokeStyle = 'rgba(29, 23, 18, 0.62)'; g.lineWidth = 1.4
  g.strokeRect(30, 30, W - 60, H - 60)
  // (the vermilion band, brushed on down the right: its long edges a little ragged, the colour thinner where the brush ran dry)
  const bx0 = W - 184, bx1 = W - 68, by0 = 46, by1 = H - 46
  g.save()
  g.beginPath(); g.moveTo(bx0, by0)
  for (let y = by0; y <= by1; y += 12) g.lineTo(bx0 + (rnd() - 0.5) * 3.4, y)
  for (let x = bx0; x <= bx1; x += 10) g.lineTo(x, by1 + (rnd() - 0.5) * 5)
  for (let y = by1; y >= by0; y -= 12) g.lineTo(bx1 + (rnd() - 0.5) * 3.4, y)
  for (let x = bx1; x >= bx0; x -= 10) g.lineTo(x, by0 + (rnd() - 0.5) * 5)
  g.closePath()
  g.fillStyle = VERMILION; g.fill()
  g.clip()
  for (let k = 0; k < 26; k++) {
    g.strokeStyle = `rgba(250, 226, 200, ${0.03 + rnd() * 0.06})`; g.lineWidth = 0.8 + rnd() * 3
    const x = bx0 + rnd() * (bx1 - bx0)
    g.beginPath(); g.moveTo(x, by0); g.lineTo(x + (rnd() - 0.5) * 8, by1); g.stroke()
  }
  g.restore()
  // (the shop's name reversed out of it, big, in a brush hand)
  g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'
  const nx = (bx0 + bx1) / 2
  g.font = `400 120px ${NAME_BRUSH}`
  g.fillText('火', nx, H * 0.3)
  g.fillText('鉢', nx, H * 0.3 + 136)
  // (炭火焼 beside it; the owner's verse in two small columns, right to left, a softer ink; the seal under it)
  g.fillStyle = INK; g.font = `700 36px ${BRUSH}`
  ;[...'炭火焼'].forEach((ch, i) => g.fillText(ch, bx0 - 40, H * 0.19 + i * 44))
  g.fillStyle = '#4a3e34'; g.font = `400 23px ${BRUSH}`
  ;['炭の香や', '串の雫に秋の声'].forEach((line, c) => [...line].forEach((ch, i) => g.fillText(ch, bx0 - 84 - c * 30, H * 0.42 + i * 26)))
  seal(g, rnd, bx0 - 117, H - 96, 36)
  // (on the left the fish, its head down to the coals)
  coals(g, rnd, 196, H - 112)
  fishInSumi(g, rnd, 214, H * 0.5, -0.42, 1.18)
}

/** B: indigo */
function printB(g: CanvasRenderingContext2D, W: number, H: number) {
  const rnd = seeded(12391)
  washi(g, rnd, W, H)
  g.strokeStyle = 'rgba(35, 63, 108, 0.6)'; g.lineWidth = 1.4
  g.strokeRect(30, 30, W - 60, H - 60)
  // (the indigo band down the left, seigaiha printed on it: rows of waves, each over the one behind it half a wave along)
  const bx0 = 46, bx1 = 160, by0 = 46, by1 = H - 46
  g.save()
  g.beginPath(); g.rect(bx0, by0, bx1 - bx0, by1 - by0); g.clip()
  g.fillStyle = INDIGO; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0)
  const R = 19
  for (let row = 0, y = by0 - R; y < by1 + R * 2; row++, y += R * 0.5) {
    for (let x = bx0 - R + (row % 2 ? R : 0); x < bx1 + R; x += 2 * R) {
      g.fillStyle = INDIGO
      g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.lineTo(x + R, y + 1); g.lineTo(x - R, y + 1); g.closePath(); g.fill()
      g.strokeStyle = 'rgba(236, 226, 202, 0.78)'; g.lineWidth = 1.5
      for (const r of [R - 1.8, R * 0.67, R * 0.36]) { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.stroke() }
    }
  }
  // (the dye a little uneven, as a print on cloth)
  for (let k = 0; k < 30; k++) {
    const x = bx0 + rnd() * (bx1 - bx0), y = by0 + rnd() * (by1 - by0), r = 10 + rnd() * 30
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, rnd() < 0.5 ? 'rgba(10, 20, 40, 0.18)' : 'rgba(240, 232, 210, 0.08)'); gr.addColorStop(1, 'rgba(0, 0, 0, 0)')
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  g.restore()
  g.strokeStyle = VERMILION; g.lineWidth = 2.2
  g.beginPath(); g.moveTo(bx1 + 9, by0); g.lineTo(bx1 + 9, by1); g.stroke()
  // (the crest on the right: 火 in a double ring; 炭火焼 under it, the name in spaced capitals)
  const cx = W - 164, cy = H * 0.37
  g.strokeStyle = INDIGO
  g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 80, 0, Math.PI * 2); g.stroke()
  g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy, 66, 0, Math.PI * 2); g.stroke()
  g.fillStyle = INDIGO; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `400 92px ${CREST}`
  g.fillText('火', cx, cy + 4)
  g.fillStyle = INK; g.font = `700 34px ${BRUSH}`
  ;[...'炭火焼'].forEach((ch, i) => g.fillText(ch, cx - 50 + i * 50, cy + 126))
  g.fillStyle = INDIGO; g.font = '600 15px Georgia, "Times New Roman", serif'
  spaced(g, 'SUMIBIYAKI   HIBACHI', cx, cy + 166, 3.4)
  // (two maple leaves fallen, the season's red)
  maple(g, W * 0.69, H * 0.79, 26, 0.55, '#c0462e')
  maple(g, W * 0.745, H * 0.87, 17, -0.5, '#d5683c')
  seal(g, rnd, cx + 74, H - 96, 34)
}

/** the two prints one over the other (B the top half, A the bottom: a picture's v runs up it), on the picture SHIKI_ATLAS big, each drawn
 * at its own size squeezed into its half */
export function paintShikigami(g: CanvasRenderingContext2D) {
  const [W, H] = SHIKI_SIZE, half = SHIKI_ATLAS[1] / 2
  g.setTransform(1, 0, 0, 1, 0, 0)
  for (const [top, print] of [[0, printB], [half, printA]] as const) {
    g.save()
    g.beginPath(); g.rect(0, top, W, half); g.clip()
    g.translate(0, top); g.scale(1, half / H)
    print(g, W, H)
    g.restore()
  }
}
