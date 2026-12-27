// (item 1960) The games on the television upstairs, drawn: the title, the match as it goes (game/staff/dormGame's: the same numbers the two of them lean and throw their hands up
// by), who's won. The first's always red, the second blue. Plain canvas, the sets' own brush (dining/tvBrush); what doesn't move painted once.
import { GAME_NAMES, GAME_WORDS, type GameId } from '@/data/dormGames'
import type { Lang } from '@/data/i18n'
import { JUMP_S, OPENING, own, type Match } from '@/game/staff/dormGame'
import { PIC_H as H, PIC_W as W, box, dot, limb, oval, painted, poly, say, type G } from '@/shops/grill/dining/tvBrush'

const RED = '#ff5a45', BLUE = '#3f9dff', RED_DARK = '#a92a1e', BLUE_DARK = '#1c5aa8', GOLD = '#ffd257', INK = '#1a1018'
const TINT = [RED, BLUE] as const, DARK = [RED_DARK, BLUE_DARK] as const
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** how often its picture's drawn while there's a match on (a second) */
export const GAME_FPS = 20
/** the glow each throws about the set */
export const GAME_GLOWS: Record<GameId, string> = { race: '#ff9a5a', fight: '#8f7bff', coop: '#ffcf70' }

/** a paper lantern hung from (x, y), so big */
function lantern(g: G, x: number, y: number, r: number, c = '#ff6a3c') {
  g.fillStyle = '#2a1510'; g.fillRect(x - r * 0.45, y, r * 0.9, r * 0.22)
  oval(g, x, y + r * 1.05, r * 0.86, r, c)
  oval(g, x, y + r * 1.0, r * 0.5, r * 0.78, 'rgba(255,226,150,0.75)')
  g.fillStyle = '#2a1510'; g.fillRect(x - r * 0.45, y + r * 1.92, r * 0.9, r * 0.22)
}
/** a line of words dark-edged, in the middle */
const big = (g: G, s: string, y: number, px: number, lang: Lang, color = GOLD, max = 470) => say(g, s, W / 2, y, { lang, px, max, align: 'center', color, edge: INK, w: 900 })

// ------------------------------------------------------------------------------------------------ the race
const HORIZON = 118
const raceSky = () => painted('game-race', (g) => {
  const c = g.createLinearGradient(0, 0, 0, HORIZON)
  c.addColorStop(0, '#2b1c55'); c.addColorStop(0.6, '#c4506a'); c.addColorStop(1, '#ffb45e')
  g.fillStyle = c; g.fillRect(0, 0, W * 1.5, HORIZON + 2)
  dot(g, 520, 78, 30, '#ffe3a0')
  // (the hills, then the roofs of a street of shops, their lamps lit)
  for (let i = 0; i < 6; i++) oval(g, i * 150 + 20, HORIZON + 26, 120, 58 + (i % 3) * 14, '#5c2d59')
  for (let i = 0; i < 16; i++) {
    const x = i * 50, h = 20 + ((i * 7) % 4) * 6
    g.fillStyle = '#2c1838'; g.fillRect(x, HORIZON - h, 44, h + 2)
    poly(g, [x - 6, HORIZON - h, x + 22, HORIZON - h - 13, x + 50, HORIZON - h], '#3a1f45')
    g.fillStyle = '#ffd98a'; g.fillRect(x + 8, HORIZON - h + 7, 10, 8); g.fillRect(x + 26, HORIZON - h + 7, 10, 8)
  }
}, W * 1.5, HORIZON + 2)
/** a cart of glowing charcoal from behind, its driver in a headband; `w` its width */
function cart(g: G, x: number, y: number, w: number, tilt: number, who: 0 | 1, t: number) {
  g.save()
  g.translate(x, y); g.rotate(tilt * 0.14)
  oval(g, 0, w * 0.05, w * 0.58, w * 0.1, 'rgba(0,0,0,0.35)')
  // (the fire out behind it)
  const f = 0.8 + 0.2 * Math.sin(t * 31 + who)
  for (const s of [-1, 1]) { oval(g, s * w * 0.2, -w * 0.08, w * 0.09, w * 0.16 * f, '#ff8a2a'); oval(g, s * w * 0.2, -w * 0.05, w * 0.05, w * 0.1 * f, '#fff0a0') }
  box(g, -w * 0.56, -w * 0.26, w * 0.2, w * 0.3, w * 0.06, '#19161c'); box(g, w * 0.36, -w * 0.26, w * 0.2, w * 0.3, w * 0.06, '#19161c')
  poly(g, [-w * 0.4, -w * 0.08, w * 0.4, -w * 0.08, w * 0.34, -w * 0.42, -w * 0.34, -w * 0.42], TINT[who])
  g.fillStyle = DARK[who]; g.fillRect(-w * 0.38, -w * 0.16, w * 0.76, w * 0.08)
  // (the coals heaped in it)
  for (let i = 0; i < 5; i++) oval(g, (i - 2) * w * 0.135, -w * 0.45, w * 0.09, w * 0.07, i % 2 ? '#ff7a2c' : '#3a2320')
  // (the driver's back and head, leaning in to the bend)
  const l = tilt * w * 0.1
  oval(g, l * 0.6, -w * 0.62, w * 0.17, w * 0.17, '#f4ead8')
  dot(g, l, -w * 0.84, w * 0.16, '#3b2620')
  g.fillStyle = TINT[who]; g.fillRect(l - w * 0.165, -w * 0.88, w * 0.33, w * 0.065)
  limb(g, l + w * 0.02, -w * 0.84, l + w * 0.12, -w * 0.72, w * 0.045, TINT[who])
  g.restore()
}
function race(g: G, m: Match, names: readonly [string, string], lang: Lang) {
  const t = m.gone / 38
  // (the hills swing by as the road bends)
  g.drawImage(raceSky(), -W * 0.25 - m.bend * 70, 0, W * 1.5, HORIZON + 2)
  // the road, a strip at a time from the far end: bent away to the side as it goes off, striped as it comes on
  const far = H - HORIZON, at = (p: number) => W / 2 + m.bend * 200 * (1 - p) ** 2
  for (let y = HORIZON; y < H; y += 4) {
    const p = (y - HORIZON + 2) / far, z = 1 / (p + 0.035), on = Math.floor(z * 1.35 + m.gone * 0.16) & 1, w = 16 + 236 * p, x = at(p)
    g.fillStyle = on ? '#6f8a3c' : '#7f9b46'; g.fillRect(0, y, W, 4)
    g.fillStyle = on ? '#e8443a' : '#f7efe2'; g.fillRect(x - w * 1.09, y, w * 2.18, 4)
    g.fillStyle = on ? '#4a4450' : '#524b58'; g.fillRect(x - w, y, w * 2, 4)
    if (on) { g.fillStyle = '#f3ead6'; g.fillRect(x - w * 0.018, y, w * 0.036, 4) }
  }
  // (lamps along both sides, coming on)
  for (let k = 7; k >= 0; k--) {
    const z = 1.05 + (k + 1 - ((m.gone * 0.02) % 1)) * 1.1, p = clamp(1 / z - 0.035, 0, 1), y = HORIZON + far * p, h = 150 * p
    for (const s of [-1, 1]) { const x = at(p) + s * (16 + 236 * p) * 1.34; limb(g, x, y, x, y - h, Math.max(1.2, 7 * p), '#3a2620'); lantern(g, x, y - h, 26 * p + 1) }
  }
  // the carts, the one behind drawn over the one ahead
  const order = m.lead >= 0 ? ([0, 1] as const) : ([1, 0] as const)
  for (const i of order) {
    const off = (i ? -m.lead : m.lead) / 2, p = clamp(0.62 / (1 + off * 0.1), 0.3, 0.95), y = HORIZON + far * p
    cart(g, at(p) + m.side[i] * (16 + 236 * p) * 0.86, y, 30 + 104 * p, m.steer[i], i, t)
  }
  // who's where, how far there is to go, how fast
  const first = m.lead >= 0 ? 0 : 1
  for (const i of [0, 1] as const) {
    box(g, 10, 10 + i * 34, 168, 30, 6, i === first ? 'rgba(20,12,24,0.88)' : 'rgba(20,12,24,0.62)')
    box(g, 10, 10 + i * 34, 8, 30, 3, TINT[i])
    say(g, i === first ? GAME_WORDS.first[lang] : GAME_WORDS.second[lang], 26, 26 + i * 34, { lang, px: 17, max: 54, color: i === first ? GOLD : '#cfc4d4', w: 800 })
    say(g, names[i], 84, 26 + i * 34, { lang, px: 17, max: 88, w: 700 })
  }
  box(g, 356, 12, 146, 12, 6, 'rgba(20,12,24,0.8)')
  for (const i of [1, 0] as const) dot(g, 362 + 134 * clamp(m.k + (i ? -1 : 1) * m.lead * 0.004, 0, 1), 18, 8, TINT[i])
  say(g, `${m.kph}`, 462, 46, { lang: 'en', px: 34, max: 80, align: 'right', num: true, edge: INK, w: 900 })
  say(g, 'km/h', 466, 52, { lang: 'en', px: 15, max: 40, num: true, edge: INK, w: 800 })
}

// ------------------------------------------------------------------------------------------------ the fight
const STAGE = 232
const fightBack = () => painted('game-fight', (g) => {
  const c = g.createLinearGradient(0, 0, 0, STAGE)
  c.addColorStop(0, '#141136'); c.addColorStop(1, '#5a3a86')
  g.fillStyle = c; g.fillRect(0, 0, W, STAGE)
  dot(g, 256, 118, 66, '#ffe9b0'); dot(g, 236, 104, 12, '#f2d692'); dot(g, 282, 136, 17, '#f2d692')
  // (the gate behind the stage, its beams; a string of lamps either side)
  const gate = '#8c2b26'
  g.fillStyle = gate; g.fillRect(146, 82, 16, 152); g.fillRect(350, 82, 16, 152); g.fillRect(132, 98, 248, 12)
  poly(g, [112, 62, 400, 62, 388, 84, 124, 84], gate); poly(g, [104, 54, 408, 54, 400, 64, 112, 64], '#2a1420')
  for (let i = 0; i < 4; i++) { lantern(g, 18 + i * 34, 60 + Math.sin(i * 1.1) * 8, 13); lantern(g, 494 - i * 34, 60 + Math.sin(i * 1.1) * 8, 13) }
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#a8713f' : '#99632f'; g.fillRect(0, STAGE + i * 7, W, 7) }
  g.fillStyle = '#5e3818'; g.fillRect(0, STAGE - 3, W, 5)
})
/** a fighter's bearing: along (x), up off the boards, tipped (radians), its arm and leg out (0..1), knocked back (0..1), down (0..1) */
type Bearing = { x: number; up: number; tip: number; arm: number; leg: number; hurt: number; down: number }
const eyes = (g: G, x: number, y: number, s: number, hurt: number) => {
  for (const k of [-1, 1]) {
    if (hurt > 0.3) { limb(g, x + k * 7 * s - 4 * s, y - 3 * s, x + k * 7 * s + 4 * s, y + 3 * s, 2.4 * s, INK); limb(g, x + k * 7 * s + 4 * s, y - 3 * s, x + k * 7 * s - 4 * s, y + 3 * s, 2.4 * s, INK) } else {
      oval(g, x + k * 7 * s, y, 5 * s, 5.6 * s, '#ffffff'); dot(g, x + k * 7 * s + 1.6 * s, y + 0.6 * s, 2.6 * s, INK)
      limb(g, x + k * 12 * s, y - (k > 0 ? 7 : 9) * s, x + k * 2 * s, y - (k > 0 ? 4 : 6) * s, 2.6 * s, INK)
    }
  }
}
/** the skewer (chicken, leek, chicken on a stick) and the grilled fish stood on its tail, each with fists and feet, facing right; the picture turned about for the one on
 * the right */
function fighter(g: G, b: Bearing, who: 0 | 1, t: number) {
  g.save()
  g.translate(b.x, STAGE - b.up)
  oval(g, 0, b.up, 34, 7, 'rgba(0,0,0,0.35)')
  if (who) g.scale(-1, 1)
  g.rotate(b.tip - b.down * 1.45)
  g.translate(0, b.down * 10)
  const bob = Math.sin(t * 7 + who * 2) * 2 * (1 - b.down)
  // (legs, the front one out in a kick)
  limb(g, -8, -26, -14, 0, 9, DARK[who]); limb(g, 8, -26, 14 + 40 * b.leg, -2 - 22 * b.leg, 9, DARK[who])
  g.translate(0, bob)
  if (who === 0) {
    limb(g, 0, -128, 0, -14, 5, '#e6c690')
    box(g, -21, -58, 42, 36, 13, '#c9793a'); box(g, -16, -76, 32, 20, 6, '#7fb24a'); box(g, -14, -76, 28, 6, 3, '#d8ecb0'); box(g, -23, -116, 46, 42, 15, '#d98a45')
    for (const y of [-50, -38]) limb(g, -14, y, 12, y - 4, 3, '#8a4a1e')
    limb(g, -14, -112, 6, -114, 4, '#f0b878')
    g.fillStyle = RED; g.fillRect(-23, -108, 46, 7); limb(g, -22, -104, -36, -98 + bob, 5, RED)
    eyes(g, 7, -92, 1, b.hurt)
  } else {
    oval(g, 0, -72, 21, 50, '#4d86b8'); oval(g, 6, -70, 12, 44, '#dcecf5')
    poly(g, [-4, -28, 4, -28, 16, -8, 0, -15, -16, -8], '#3f6f9c')
    poly(g, [-18, -92, -34, -74, -18, -58], '#3f6f9c')
    for (const y of [-60, -48]) limb(g, -14, y, -4, y + 3, 3, '#2f557c')
    g.fillStyle = BLUE; g.fillRect(-18, -108, 36, 7); limb(g, -17, -104, -32, -97 + bob, 5, BLUE)
    eyes(g, 6, -90, 0.9, b.hurt)
  }
  // (fists: the back one up by its chin, the front one out)
  limb(g, -12, -66, -2, -60, 8, DARK[who]); dot(g, 0, -61, 8, TINT[who])
  limb(g, 14, -68, 27 + 40 * b.arm, -72 + 2 * b.arm, 8, DARK[who]); dot(g, 30 + 42 * b.arm, -72 + 2 * b.arm, 10 + 2 * b.arm, TINT[who])
  g.restore()
}
const FIGHTERS: [Bearing, Bearing] = [{ x: 0, up: 0, tip: 0, arm: 0, leg: 0, hurt: 0, down: 0 }, { x: 0, up: 0, tip: 0, arm: 0, leg: 0, hurt: 0, down: 0 }]
const hump = (u: number, a: number, b: number) => Math.sin(Math.PI * clamp((u - a) / (b - a), 0, 1))
function star(g: G, x: number, y: number, r: number, c: string, spin: number) {
  g.save(); g.translate(x, y); g.rotate(spin)
  g.fillStyle = c; g.beginPath()
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
  g.closePath(); g.fill(); g.restore()
}
function fight(g: G, m: Match, names: readonly [string, string], lang: Lang) {
  g.drawImage(fightBack(), 0, 0, W, H)
  const b = m.blow, on = (1 - b.by) as 0 | 1, over = m.phase === 'result', t = over ? 99 + m.t : m.k * 60
  for (const i of [0, 1] as const) {
    const f = FIGHTERS[i], to = i ? -1 : 1, hits = !over && m.phase === 'play' && i === b.by, struck = !over && m.phase === 'play' && i === on
    // (drawn back a little before it, then in; whoever's struck thrown back)
    const wind = hits ? hump(b.u, 0.02, 0.24) : 0, go = hits ? hump(b.u, 0.18, 0.72) : 0, back = struck && b.lands ? hump(b.u, 0.4, 0.98) : 0
    f.x = 256 - to * (62 - 26 * go + 12 * wind + 26 * back) + Math.sin(t * 1.3 + i * 2) * 4
    f.up = hits && b.how === 'leap' ? 54 * hump(b.u, 0.12, 0.6) : struck && b.lands && b.how === 'leap' ? 16 * back : 0
    f.tip = 0.2 * go - 0.1 * wind - 0.36 * back
    f.arm = hits && b.how !== 'sweep' ? hump(b.u, 0.26, 0.62) : struck && !b.lands ? 0.25 * hump(b.u, 0.3, 0.7) : 0
    f.leg = hits && b.how === 'sweep' ? hump(b.u, 0.26, 0.64) : 0
    f.hurt = back; f.down = 0
    if (over) {
      const lost = m.end[i] < 0, u = clamp(m.t / 0.5, 0, 1)
      f.down = lost ? u * u : 0; f.x = 256 - to * (lost ? 86 : 50); f.up = lost ? 0 : 18 * Math.abs(Math.sin(m.t * 5)); f.arm = lost ? 0 : 0.2; f.hurt = lost ? 1 : 0
    }
  }
  fighter(g, FIGHTERS[on], on, t); fighter(g, FIGHTERS[b.by], b.by, t)
  if (!over && m.phase === 'play' && b.u > 0.4 && b.u < 0.62) {
    const x = (FIGHTERS[0].x + FIGHTERS[1].x) / 2 + (b.by ? -10 : 10), y = b.how === 'sweep' ? STAGE - 30 : STAGE - 76, k = (b.u - 0.4) / 0.22
    if (b.lands) { star(g, x, y, 34 - 12 * k, '#ffffff', k); star(g, x, y, 24 - 9 * k, GOLD, -k) } else { star(g, x, y, 20 - 6 * k, '#9ad8ff', k); say(g, GAME_WORDS.block[lang], x, y - 40, { lang, px: 22, max: 120, align: 'center', color: '#bfe6ff', edge: INK, w: 900 }) }
  }
  // what each has left, the seconds
  for (const i of [0, 1] as const) {
    const x = i ? 290 : 12, hp = m.hp[i]
    box(g, x, 12, 210, 20, 5, 'rgba(12,8,20,0.85)')
    const w = 202 * hp
    g.fillStyle = hp < 0.28 ? '#ff5548' : GOLD; g.fillRect(i ? x + 4 : x + 4 + (202 - w), 16, w, 12)
    say(g, names[i], i ? 500 : 12, 45, { lang, px: 19, max: 180, align: i ? 'right' : 'left', edge: INK, w: 800, color: i ? '#a9d4ff' : '#ffb3a6' })
  }
  dot(g, 256, 24, 22, INK); say(g, String(m.clock), 256, 25, { lang: 'en', px: 25, max: 36, align: 'center', num: true, w: 900 })
  if (over && m.t < 1.6) big(g, 'K.O.', 130, 74 + 20 * Math.max(0, 1 - m.t * 4), 'en', '#ff6a3c')
}

// ------------------------------------------------------------------------------------------------ the level
const FLOOR = 222
const levelBack = () => painted('game-coop', (g) => {
  // (the inside of a shop going by: boards, a curtain, a shelf of bottles, a lamp; W wide, side to side the same)
  g.fillStyle = '#8a5a34'; g.fillRect(0, 0, W, FLOOR)
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8f5f38' : '#83542f'; g.fillRect(i * 32, 0, 30, FLOOR) }
  g.fillStyle = '#5b3719'; g.fillRect(0, 0, W, 16); g.fillRect(0, 150, W, 8)
  for (let i = 0; i < 4; i++) { box(g, 36 + i * 44, 16, 41, 62, 3, '#2d4f8a'); dot(g, 56 + i * 44, 46, 12, '#e9eef8') }
  g.fillStyle = '#4a2b12'; g.fillRect(286, 96, 170, 9)
  for (let i = 0; i < 8; i++) { const c = ['#5f8f5a', '#b04a35', '#d8c28a', '#4a6f9c'][i % 4]; box(g, 296 + i * 20, 62, 13, 34, 4, c); g.fillStyle = c; g.fillRect(300 + i * 20, 52, 5, 12) }
  lantern(g, 250, 20, 17); lantern(g, 486, 20, 17)
})
/** one of the two of them: round, in a coloured coat and headband, running or up in a leap; `face` 1 to the right */
function hero(g: G, x: number, y: number, who: 0 | 1, step: number, down: boolean, cheer: number) {
  g.save()
  g.translate(x, y)
  if (down) g.rotate(-1.4)
  const k = Math.sin(step) * 9
  limb(g, -6, -8, -8 - k, 0, 8, '#2b2030'); limb(g, 6, -8, 8 + k, 0, 8, '#2b2030')
  oval(g, 0, -24, 17, 19, TINT[who]); oval(g, 5, -22, 9, 14, '#f7efe0')
  limb(g, 11, -28, 22, cheer > 0 ? -52 : -26 + k * 0.6, 7, TINT[who]); limb(g, -11, -28, -20, cheer > 0 ? -52 : -22 - k * 0.6, 7, TINT[who])
  dot(g, 1, -52, 17, '#f6cfa6'); oval(g, -3, -61, 17, 10, '#33211c')
  g.fillStyle = '#ffffff'; g.fillRect(-15, -60, 33, 6); dot(g, 13, -57, 3, TINT[who])
  if (down) { limb(g, 6, -53, 12, -47, 2.4, INK); limb(g, 12, -53, 6, -47, 2.4, INK) } else { dot(g, 7, -50, 2.7, INK); dot(g, 14, -50, 2.7, INK) }
  g.restore()
}
/** the boss: a great cockroach in a crown, so far in from the right */
function roach(g: G, x: number, y: number, t: number, hurt: number, beaten: number) {
  g.save()
  g.translate(x + Math.sin(t * 40) * 5 * hurt, y - Math.abs(Math.sin(t * 3)) * 7 * (1 - beaten))
  g.rotate(beaten * 2.9); g.scale(1, 1 - 0.15 * hurt)
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) limb(g, i * 24 - 22, -34, i * 26 - 24 + s * 20, -2 + Math.sin(t * 14 + i * 2 + s) * 4, 6, '#3d1d10')
  oval(g, 8, -52, 66, 40, '#6b3318'); oval(g, 16, -58, 52, 30, '#8f4a22')
  limb(g, 4, -86, 60, -48, 3, '#4a220f'); limb(g, 0, -56, 66, -44, 2, '#5c2c13')
  dot(g, -48, -58, 27, hurt > 0.2 ? '#c4512c' : '#7a3b1c')
  for (const s of [0, 1]) { g.strokeStyle = '#3d1d10'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-58, -78); g.quadraticCurveTo(-90 - s * 14, -122 + s * 26, -112 - s * 6, -92 + s * 24 + Math.sin(t * 6 + s) * 7); g.stroke() }
  poly(g, [-68, -78, -72, -106, -58, -92, -48, -112, -38, -92, -25, -104, -30, -78], GOLD); dot(g, -48, -86, 4, RED)
  for (const s of [-1, 1]) { oval(g, -56 + s * 9, -60, 7, 8, '#ffffff'); dot(g, -58 + s * 9, -58, 3.4, INK); limb(g, -56 + s * 15, -73 + (s < 0 ? 2 : -2), -56 + s * 4, -68, 3, INK) }
  limb(g, -64, -44, -50, -42, 3.4, INK)
  g.restore()
}
const heart = (g: G, x: number, y: number, r: number, c: string) => { dot(g, x - r * 0.5, y, r * 0.56, c); dot(g, x + r * 0.5, y, r * 0.56, c); poly(g, [x - r * 1.0, y + r * 0.2, x + r * 1.0, y + r * 0.2, x, y + r * 1.25], c) }
/** a skewer to pick up */
const skewer = (g: G, x: number, y: number) => { limb(g, x, y - 16, x, y + 15, 2.6, '#f0dcae'); box(g, x - 7, y - 13, 14, 9, 4, '#c9793a'); box(g, x - 6, y - 4, 12, 6, 2, '#7fb24a'); box(g, x - 7, y + 2, 14, 9, 4, '#c9793a') }
function level(g: G, m: Match, _names: readonly [string, string], lang: Lang) {
  const over = m.phase === 'result', beat = m.won === 2, t = over ? 100 + m.t : m.gone / 62 + m.bossOn, go = m.gone
  const x0 = -((go * 0.55) % W)
  g.drawImage(levelBack(), x0, 0, W, H); g.drawImage(levelBack(), x0 + W, 0, W, H)
  // (the boards underfoot, the front of the counter below them)
  g.fillStyle = '#c98d4c'; g.fillRect(0, FLOOR, W, 14); g.fillStyle = '#7a4a22'; g.fillRect(0, FLOOR + 14, W, H - FLOOR - 14)
  for (let i = -1; i < 10; i++) { const x = i * 60 - (go % 60); g.fillStyle = '#a8713a'; g.fillRect(x, FLOOR, 3, 14); g.fillStyle = '#6a3e1b'; g.fillRect(x + 24, FLOOR + 14, 4, H - FLOOR - 14) }
  // what's in the way (a cask, a crate), what's to be picked up over it: each comes under them as they leap (game/staff/dormGame's JUMP_S)
  const now = go / 62
  if (m.bossOn < 1) for (let j = Math.max(0, Math.floor(now / JUMP_S) - 1); j < now / JUMP_S + 5; j++) {
    const x = 156 + ((j + 0.55) * JUMP_S - now) * 172
    if (x < -40 || x > W + 40) continue
    if (own(m.seed, 70 + j) < 0.5) { box(g, x - 19, FLOOR - 38, 38, 38, 8, '#e4d3a4'); g.fillStyle = '#9c7a3e'; g.fillRect(x - 19, FLOOR - 30, 38, 4); g.fillRect(x - 19, FLOOR - 12, 38, 4); dot(g, x, FLOOR - 19, 7, RED) } else {
      box(g, x - 20, FLOOR - 32, 40, 32, 3, '#b67a3c'); limb(g, x - 16, FLOOR - 28, x + 16, FLOOR - 4, 4, '#8a5626'); limb(g, x + 16, FLOOR - 28, x - 16, FLOOR - 4, 4, '#8a5626')
    }
    if (x > 168) for (let q = 0; q < 1 + Math.floor(own(m.seed, 80 + j) * 3); q++) skewer(g, x + (q - 0.5) * 26, FLOOR - 104 - 6 * Math.sin(t * 5 + q))
  }
  if (m.bossOn > 0) roach(g, 660 - 272 * m.bossOn, FLOOR, t + m.t, m.hitFor < 0.35 ? 1 - m.hitFor / 0.35 : 0, over && beat ? clamp(m.t / 0.6, 0, 1) : 0)
  for (const i of [1, 0] as const) {
    const lost = over && !beat, x = 156 - i * 58 + m.bossOn * 40 + 96 * m.leap[i] * m.bossOn * (over ? 0 : 1)
    hero(g, x, FLOOR - (over ? (beat ? 24 * Math.abs(Math.sin(m.t * 6 + i)) : 0) : 78 * m.leap[i]), i, m.leap[i] > 0.05 ? 1.2 : (m.bossOn < 1 ? now * 15 : t * 4) + i * 1.6, lost, over && beat ? 1 : 0)
  }
  if (m.hitFor < 0.3) star(g, 340, FLOOR - 74, 34 - 60 * m.hitFor, '#ffffff', m.hitFor * 3)
  for (let i = 0; i < 3; i++) heart(g, 26 + i * 32, 24, 12, i < m.hearts ? '#ff4f5f' : 'rgba(30,16,16,0.6)')
  if (m.bossOn > 0.5) {
    say(g, GAME_WORDS.boss[lang], 500, 22, { lang, px: 19, max: 170, align: 'right', edge: INK, w: 800, color: '#ffd9c2' })
    box(g, 300, 36, 200, 14, 5, 'rgba(12,8,20,0.85)'); g.fillStyle = '#e2553c'; g.fillRect(303 + 194 * (1 - m.boss), 39, 194 * m.boss, 8)
  } else { skewer(g, 442, 26); say(g, `${m.picked}`, 458, 27, { lang: 'en', px: 28, max: 50, num: true, edge: INK, w: 900 }) }
}

/** the screen as the match stands: `names` the two of them */
export function drawGame(g: G, m: Match, names: readonly [string, string], lang: Lang) {
  if (m.game === 'race') race(g, m, names, lang)
  else if (m.game === 'fight') fight(g, m, names, lang)
  else level(g, m, names, lang)
  if (m.phase === 'title') {
    // (its name over it, dimmed; the count off the last of it)
    const left = OPENING - m.t, on = clamp(m.t / 0.35, 0, 1)
    g.fillStyle = 'rgba(14,8,20,0.55)'; g.fillRect(0, 0, W, H)
    big(g, GAME_NAMES[m.game][lang], 112 - 30 * (1 - on), 56, lang, GOLD)
    if (left > 1.9) { if (Math.floor(m.t * 2.4) % 2 === 0) say(g, GAME_WORDS.press[lang], W / 2, 186, { lang, px: 23, max: 300, align: 'center', edge: INK, w: 800 }) } else big(g, left > 0.55 ? String(Math.ceil((left - 0.55) / 0.45)) : GAME_WORDS.go[lang], 196, 58, left > 0.55 ? 'en' : lang, '#ffffff')
  } else if (m.phase === 'result' && (m.game !== 'fight' || m.t >= 1.6)) {
    const u = m.game === 'fight' ? m.t - 1.6 : m.t, on = clamp(u / 0.25, 0, 1), i = m.won === 1 ? 1 : 0
    const word = m.won === 2 ? GAME_WORDS.clear[lang] : m.won === -1 ? GAME_WORDS.over[lang] : GAME_WORDS.wins[lang].replace('{n}', names[i])
    big(g, word, 104, 54 + 34 * (1 - on), lang, m.won === -1 ? '#c9c2d6' : m.won === 2 ? GOLD : i ? '#8cc8ff' : '#ff9a86', 480)
    // (paper streamers coming down)
    if (m.won !== -1) for (let k = 0; k < 26; k++) { const y = ((own(m.seed, 200 + k) + u * (0.35 + 0.3 * own(m.seed, 230 + k))) % 1.1) * H, x = own(m.seed, 260 + k) * W + Math.sin(u * 4 + k) * 9; g.save(); g.translate(x, y); g.rotate(u * 5 + k); g.fillStyle = [GOLD, RED, BLUE, '#7fd27a', '#ffffff'][k % 5]; g.fillRect(-4, -7, 8, 14); g.restore() }
  }
}
