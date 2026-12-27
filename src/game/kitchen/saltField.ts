// (item 2025, the owner's 「整個照影片改」「最重要的是前置作業」) The hearth's salt as it lies: a field of dots, each so high over the salt's level, so stained (last night's fat and ash baked in it) and so new
// (white, out of the sack; what's been there a while is ivory). Every tool he takes to it changes the dots it goes over and no others, where it goes and as it goes: the shovel turns it up,
// the sieve lets clean salt down on it, the sack heaps it, the board spreads and presses it, the rake combs it into rings. Its colours and slopes are worked out from that (`paintSalt`), so
// what's seen is what was done. Pure numbers, no three (shops/grill/roasting/hearthBed draws it), in the fire's frame (./hearthBox).
import { PIPE, SALT } from './hearthBox'

/** a dot's size (m), and how many: along the table (a row), and across it (the first row the customers' side) */
export const DOT = 0.0042
export const SALT_W = Math.round((SALT.u[1] - SALT.u[0]) / DOT), SALT_H = Math.round((SALT.v[1] - SALT.v[0]) / DOT)
/** `high`: over the salt's level (m); `stain` 0..1; `fresh` 0..1. `dirty`: the dots changed since it was last painted (x0, y0, x1, y1; none: x1 <= x0) */
export type SaltField = { high: Float32Array; stain: Float32Array; fresh: Float32Array; dirty: [number, number, number, number] }

// ---- numbers that look like nothing in particular, the same every time
const GRID = 64, HASH = new Float32Array(GRID * GRID)
{ let s = 20251; for (let i = 0; i < HASH.length; i++) { s = (s * 16807) % 2147483647; HASH[i] = s / 2147483647 } }
/** smoothly between whole places' numbers, 0..1; round again after 64 */
export function drift(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b)
  const i0 = i & 63, i1 = (i + 1) & 63, j0 = (j & 63) << 6, j1 = ((j + 1) & 63) << 6
  const p = HASH[j0 | i0], q = HASH[j1 | i0]
  return p + (HASH[j0 | i1] - p) * s + (q + (HASH[j1 | i1] - q) * s - p - (HASH[j0 | i1] - p) * s) * t
}
/** broad, middling and fine of it together, -1..1 */
const clods = (x: number, y: number) => 1.1 * (drift(x, y) - 0.5) + 0.6 * (drift(x * 2.1 + 9.3, y * 2.1 + 3.1) - 0.5) + 0.3 * (drift(x * 4.4 + 1.7, y * 4.4 + 5.9) - 0.5)
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const X = (x: number) => SALT.u[0] + (x + 0.5) * DOT, Z = (y: number) => SALT.v[0] + (y + 0.5) * DOT

// ---- the marks each thing leaves
/** the rake's five claws, so far apart: its rings from just round the pipe out, the outermost past the far corner */
export const CLAWS = 5, PITCH = 0.085, RAKE_W = CLAWS * PITCH, RING_FROM = 0.125
export const RINGS = Math.ceil((Math.hypot(SALT.u[0], SALT.v[0]) - RING_FROM) / RAKE_W)
/** (his hand's, not a lathe's: no ring quite round) */
const waver = (r: number, turn: number) => 0.011 * Math.sin(3 * turn + 1.7 * r) + 0.006 * Math.sin(7 * turn + 0.4 + 3 * r)
/** how high combed salt stands at a spot: furrows with ridges between, the fifth claw's shallower (it goes along the edge of the ring before) */
export function combed(u: number, v: number) {
  const r = Math.hypot(u, v), q = (r + waver(r, Math.atan2(v, u)) - RING_FROM) / PITCH
  if (q < 0) return 0
  const n = Math.floor(q), k = q - n, deep = n % CLAWS === CLAWS - 1 ? 0.62 : 1
  // (a claw's furrow, narrow at its foot; the salt it throws up either side, round)
  const c = Math.cos(2 * Math.PI * (k - 0.5))
  return deep * (0.013 * (0.5 - 0.5 * c) ** 0.7 - 0.0085)
}
/** how much of a comb's marks there are so near the frame: a hand's breadth of it is left smooth all round, where the block pressed it to */
const bordered = (u: number, v: number) => smooth(0.025, 0.055, Math.min(u - SALT.u[0], SALT.u[1] - u, v - SALT.v[0], SALT.v[1] - v))
/** where a night's fire has stained it, of all it can: grey-black about the fire, spots of fat under where the fish stand, a few further off */
export function stained(u: number, v: number) {
  const r = Math.hypot(u, v), n = drift(u * 5 + 31, v * 5 + 7)
  const heart = smooth(0.66, 0.26, r + 0.34 * (n - 0.5)), spots = smooth(0.6, 0.74, drift(u * 6.3 + 3, v * 6.3 + 40) * 0.7 + 0.3 * drift(u * 15, v * 15)) * smooth(1.25, 0.6, r)
  const far = smooth(0.7, 0.8, drift(u * 4.1 + 50, v * 4.1 + 12) * 0.75 + 0.25 * drift(u * 13, v * 13 + 5))
  return Math.min(1, heart + 0.55 * spots + 0.3 * far)
}
/** where the skewers were stuck in it (./fireSlots' ring, the bearings of its places) */
const HOLES = Array.from({ length: 8 }, (_, i) => { const a = ((123 + (i * 171) / 7) * Math.PI) / 180; return [Math.cos(a) * 0.69, Math.sin(a) * 0.6] as const })

const touch = (f: SaltField, x0: number, y0: number, x1: number, y1: number) => {
  const d = f.dirty
  if (d[2] <= d[0]) { d[0] = x0; d[1] = y0; d[2] = x1; d[3] = y1 } else { d[0] = Math.min(d[0], x0); d[1] = Math.min(d[1], y0); d[2] = Math.max(d[2], x1); d[3] = Math.max(d[3], y1) }
}
const col = (u: number) => Math.min(SALT_W, Math.max(0, Math.round((u - SALT.u[0]) / DOT))), row = (v: number) => Math.min(SALT_H, Math.max(0, Math.round((v - SALT.v[0]) / DOT)))
/** every dot within (u0..u1, v0..v1), its place told */
function over(f: SaltField, u0: number, u1: number, v0: number, v1: number, each: (i: number, u: number, v: number) => void) {
  const x0 = col(u0), x1 = col(u1), y0 = row(v0), y1 = row(v1)
  if (x1 <= x0 || y1 <= y0) return
  touch(f, x0, y0, x1, y1)
  for (let y = y0; y < y1; y++) { const v = Z(y); for (let x = x0, i = y * SALT_W + x0; x < x1; x++, i++) each(i, X(x), v) }
}

/** a bed as it's left in the afternoon: combed, white; and as a night over it leaves it (`worn` 0..1), its rows the `from`th to the `to`th (all of them: once it's opened; a few at a time: as
 * the evening goes on) */
export const newSalt = (): SaltField => ({ high: new Float32Array(SALT_W * SALT_H), stain: new Float32Array(SALT_W * SALT_H), fresh: new Float32Array(SALT_W * SALT_H), dirty: [0, 0, 0, 0] })
export function layBed(f: SaltField, worn: number, from = 0, to = SALT_H) {
  touch(f, 0, from, SALT_W, to)
  const k = Math.min(1, Math.max(0, worn))
  for (let y = from; y < to; y++) {
    const v = Z(y)
    for (let x = 0, i = y * SALT_W; x < SALT_W; x++, i++) {
      const u = X(x), r = Math.hypot(u, v)
      let h = combed(u, v) * bordered(u, v), s = 0
      if (k > 0) {
        s = stained(u, v) * Math.min(1, k * 1.25)
        // (trodden flat and pitted round the fire: the charcoal fed and raked together over it)
        const flat = k * smooth(0.85, 0.35, r)
        h = mix(h, 0.012 * clods(u * 9, v * 9) - 0.012 * smooth(0.5, 0.1, r), flat) - 0.003 * s
        if (k > 0.2 && r > 0.45 && r < 0.85) for (const [a, b] of HOLES) { const d = (u - a) * (u - a) + (v - b) * (v - b); if (d < 0.0009) { const deep = smooth(0.03, 0.012, Math.sqrt(d)); h -= 0.035 * deep; s = Math.max(s, 0.85 * deep) } }
      }
      f.high[i] = h; f.stain[i] = s; f.fresh[i] = 1 - 0.55 * k
    }
  }
}

/** how the salt lies turned over, clods and hollows; how it lies once it's been through the sieve: a fine drift */
const TURNED = (u: number, v: number) => 0.085 * clods(u * 4.2, v * 4.2) + 0.03 * (drift(u * 15 + 3, v * 15) - 0.5)
const LOOSE = (u: number, v: number) => 0.03 * clods(u * 3.1 + 11, v * 3.1 + 4)
/** the shovel's blade gone from (au, av) to (bu, bv) through it: turned over either side of its way, as far as the salt's thrown (`w`), its crust broken up in it: brown and black crumbs through
 * the white */
export function digSalt(f: SaltField, au: number, av: number, bu: number, bv: number, w = 0.42) {
  const du = bu - au, dv = bv - av, l2 = du * du + dv * dv || 1e-9
  over(f, Math.min(au, bu) - w, Math.max(au, bu) + w, Math.min(av, bv) - w, Math.max(av, bv) + w, (i, u, v) => {
    const t = Math.min(1, Math.max(0, ((u - au) * du + (v - av) * dv) / l2)), d = Math.hypot(u - au - du * t, v - av - dv * t)
    if (d >= w) return
    const k = smooth(w, w * 0.45, d + 0.1 * (drift(u * 9, v * 9) - 0.5))
    if (k <= 0) return
    f.high[i] = mix(f.high[i], TURNED(u, v), k)
    const n = drift(u * 8 + 2, v * 8) * 0.6 + 0.4 * drift(u * 21, v * 21 + 8), was = Math.max(f.stain[i], 0.55 * stained(u * 0.8, v * 0.8))
    f.stain[i] = mix(f.stain[i], Math.min(1, was * (0.35 + 0.9 * n) + 0.28 * smooth(0.52, 0.8, n)), k)
    f.fresh[i] = mix(f.fresh[i], 0.12, k)
  })
}
/** the hole the pipe leaves, pulled out: the salt thrown up round it, its sides falling in (`k` of it: 0 none .. 1 all; the pipe back in, none again) */
export function pipeHole(f: SaltField, k: number) {
  const R = 0.34
  over(f, -R, R, -R, R, (i, u, v) => {
    const r = Math.hypot(u, v)
    if (r > R) return
    const hole = smooth(PIPE.r * 1.15, PIPE.r * 0.7, r), lip = Math.exp(-(((r - 0.19) / 0.055) ** 2))
    const h = mix(TURNED(u, v) * smooth(0.06, 0.2, r) + 0.035 * lip, -0.13, hole)
    f.high[i] = mix(f.high[i], h, k * smooth(R, R * 0.7, r))
    f.stain[i] = Math.max(f.stain[i], hole * k)
  })
}
/** the pipe stood back in it: its hole gone, the salt drawn in round it */
export function pipeBack(f: SaltField) {
  over(f, -0.34, 0.34, -0.34, 0.34, (i, u, v) => {
    const r = Math.hypot(u, v), k = smooth(0.34, 0.2, r)
    f.high[i] = mix(f.high[i], 0.02 * clods(u * 6, v * 6) + 0.018 * Math.exp(-(((r - 0.13) / 0.05) ** 2)), k)
    if (r < 0.16) f.stain[i] = Math.min(f.stain[i], 0.5)
  })
}
/** clean salt falling out of the sieve for a moment, at (cu, cv): `much` of it (m at the middle), as wide as the sieve lets it down (`w`) */
export function siftSalt(f: SaltField, cu: number, cv: number, much: number, w = 0.4) {
  over(f, cu - w, cu + w, cv - w, cv + w, (i, u, v) => {
    const d = Math.hypot(u - cu, v - cv) / w
    if (d >= 1) return
    const k = (1 - d * d) ** 2
    f.high[i] += (0.14 - f.high[i]) * Math.min(1, (much * k) / 0.14)
    // (over what was there: its crumbs buried)
    const c = Math.min(1, much * k * 38)
    f.stain[i] *= 1 - 0.95 * c
    f.fresh[i] = mix(f.fresh[i], 0.42, c)
  })
}
/** new salt out of the sack for a moment, at (cu, cv): heaped `much` (m at the middle) up to `most` */
export function pourSalt(f: SaltField, cu: number, cv: number, much: number, w = 0.5, most = 0.26) {
  over(f, cu - w, cu + w, cv - w, cv + w, (i, u, v) => {
    const d = Math.hypot(u - cu, v - cv) / w
    if (d >= 1) return
    // (a heap's sides at the slope salt stands at, its top round)
    const k = Math.max(0, 1 - d) * (0.55 + 0.45 * (1 - d))
    f.high[i] = Math.min(Math.max(f.high[i], most * k + 0.01), f.high[i] + much * k * 1.6)
    const c = Math.min(1, much * k * 60)
    f.stain[i] *= 1 - c
    f.fresh[i] = mix(f.fresh[i], 1, c)
  })
}
/**
 * The levelling board gone from (au, av) to (bu, bv), `half` wide either side, square to the way it goes. `press` 0: salt spread, what it goes over left loose and near level, the heap carried
 * on out along it, new salt over the old. 1: pressed down hard and smooth, a faint edge left along either side. `new_`: how white what it spreads is
 */
export function levelSalt(f: SaltField, au: number, av: number, bu: number, bv: number, half: number, press: number, new_ = 1) {
  const l = Math.hypot(bu - au, bv - av)
  if (l < 1e-6) return
  const du = (bu - au) / l, dv = (bv - av) / l, w = half + 0.05, lead = 0.05
  over(f, Math.min(au, bu) - w, Math.max(au, bu) + w, Math.min(av, bv) - w, Math.max(av, bv) + w, (i, u, v) => {
    const on = (u - au) * du + (v - av) * dv, side = Math.abs((v - av) * du - (u - au) * dv)
    if (on < -0.02 || on > l + lead || side > w) return
    const edge = smooth(w, half - 0.03, side) * smooth(-0.02, 0.01, on)
    // (what it's pushing before it)
    const ahead = on > l ? 1 - (on - l) / lead : 0
    if (press > 0.5) {
      const line = Math.exp(-(((side - half) / 0.012) ** 2)) * 0.0035
      f.high[i] = mix(f.high[i], 0.0012 * (drift(u * 40, v * 40) - 0.5) + line, on > l ? 0 : edge) + (ahead > 0 ? 0.006 * ahead * edge * smooth(0.004, 0.02, f.high[i]) : 0)
    } else {
      f.high[i] = mix(f.high[i], LOOSE(u, v) + 0.012 * ahead, 0.82 * edge)
      f.stain[i] *= 1 - 0.9 * edge * new_
      f.fresh[i] = Math.max(f.fresh[i], mix(f.fresh[i], 1, edge * new_))
    }
  })
}
/** all of it seen to at once, as the board's gone over it: the corners it doesn't get to with its end drawn in with the rest (`k` of the way) */
export function settleSalt(f: SaltField, k: number, press: number, new_ = 1) {
  over(f, SALT.u[0], SALT.u[1], SALT.v[0], SALT.v[1], (i, u, v) => {
    f.high[i] = mix(f.high[i], press > 0.5 ? 0 : LOOSE(u, v), k)
    f.stain[i] *= 1 - k * new_
    f.fresh[i] = Math.max(f.fresh[i], mix(f.fresh[i], 1, k * new_))
  })
}
/** the rake gone round ring `n` (0 the innermost) from bearing `from` to `to` (radians, `to` over `from`, no more than a turn): its furrows where it's been */
export function combSalt(f: SaltField, n: number, from: number, to: number) {
  if (to <= from) return
  const r0 = RING_FROM + n * RAKE_W, r1 = r0 + RAKE_W, T = 2 * Math.PI, wide = to - from >= T - 1e-6
  // (no more of the bed looked over than that much of the ring takes up)
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9
  const at = (r: number, a: number) => { const u = r * Math.cos(a), v = r * Math.sin(a); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v) }
  const steps = Math.max(2, Math.ceil((to - from) / 0.3))
  for (let k = 0; k <= steps; k++) { const a = from + ((to - from) * k) / steps; at(r0, a); at(r1 * 1.02, a) }
  over(f, u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, (i, u, v) => {
    const r = Math.hypot(u, v), a = Math.atan2(v, u), w = r + waver(r, a)
    if (w < r0 - (n ? 0 : 0.02) || w >= r1) return
    if (!wide) { const on = (((a - from) % T) + T) % T; if (on > to - from) return }
    f.high[i] = combed(u, v) * bordered(u, v)
  })
}

// ---- how it looks
/** the salt as he poured it, what's been there a while, what's baked in it by the fire and further off (sRGB) */
const WHITE = [250, 248, 241], OLD = [222, 208, 180], CHAR = [70, 63, 58], FAT = [126, 92, 58]
/**
 * Its colours and slopes painted, the dots from (x0, y0) to (x1, y1): `colour` RGBA (sRGB), `normal` RGBA (its red along the table, its green across it: how far it leans that way); shaded a
 * little where a dot lies lower than those round it, and grained: salt, not plaster
 */
export function paintSalt(f: SaltField, colour: Uint8Array | Uint8ClampedArray, normal: Uint8Array | Uint8ClampedArray, x0 = 0, y0 = 0, x1 = SALT_W, y1 = SALT_H) {
  const { high, stain, fresh } = f, W = SALT_W, H = SALT_H, by = 1 / (2 * DOT), R = 4, Q = 20
  for (let y = y0; y < y1; y++) {
    const v = Z(y), up = y > 0 ? -W : 0, dn = y < H - 1 ? W : 0, uf = y >= R ? -R * W : 0, df = y < H - R ? R * W : 0, uq = y >= Q ? -Q * W : 0, dq = y < H - Q ? Q * W : 0
    for (let x = x0, i = y * W + x0; x < x1; x++, i++) {
      const l = x > 0 ? -1 : 0, r = x < W - 1 ? 1 : 0, lf = x >= R ? -R : 0, rf = x < W - R ? R : 0
      const grain = HASH[((y * 7 + (x >> 6) * 13) & 63) << 6 | ((x * 5 + (y >> 6) * 29) & 63)]
      const g1 = HASH[((y * 3 + 11) & 63) << 6 | ((x * 3 + (y >> 5) * 17) & 63)]
      let nx = (high[i + l] - high[i + r]) * by + (grain - 0.5) * 0.16, ny = (high[i + up] - high[i + dn]) * by + (g1 - 0.5) * 0.16
      const n = 1 / Math.sqrt(nx * nx + ny * ny + 1), j = i * 4
      nx *= n; ny *= n
      normal[j] = 127.5 + 127.5 * nx; normal[j + 1] = 127.5 + 127.5 * ny; normal[j + 2] = 127.5 + 127.5 * n; normal[j + 3] = 255
      const low = (high[i + lf] + high[i + rf] + high[i + uf] + high[i + df]) * 0.25 - high[i]
      // (and lower than what's a hand's breadth off, or on the side of a heap: the light from over it falls less on either)
      const deep = (high[i + (x >= Q ? -Q : 0)] + high[i + (x < W - Q ? Q : 0)] + high[i + uq] + high[i + dq]) * 0.25 - high[i]
      const shade = Math.max(0.42, Math.min(1.05, 1 - (low > 0 ? low * 40 : low * 8) - (deep > 0 ? deep * 6.5 : deep * 1.2) - 0.55 * (1 - n))) * (0.93 + 0.09 * grain), s = stain[i], a = fresh[i]
      const u = X(x), near = smooth(0.8, 0.35, Math.sqrt(u * u + v * v)), k = s * (0.86 + 0.2 * (g1 - 0.5))
      for (let c = 0; c < 3; c++) {
        const salt = OLD[c] + (WHITE[c] - OLD[c]) * a, dirt = FAT[c] + (CHAR[c] - FAT[c]) * near
        colour[j + c] = Math.min(255, (salt + (dirt - salt) * k) * shade)
      }
      colour[j + 3] = 255
    }
  }
}
/** how high it lies about a spot, for the face it's drawn on (its fine marks are the pictures'): the mean of a few dots */
export function heightNear(f: SaltField, u: number, v: number) {
  const x = Math.min(SALT_W - 1, Math.max(0, Math.round((u - SALT.u[0]) / DOT - 0.5))), y = Math.min(SALT_H - 1, Math.max(0, Math.round((v - SALT.v[0]) / DOT - 0.5)))
  let s = 0, n = 0
  for (let j = -4; j <= 4; j += 4) for (let i = -4; i <= 4; i += 4) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < SALT_W && b < SALT_H) { s += f.high[b * SALT_W + a]; n++ } }
  return s / n
}
