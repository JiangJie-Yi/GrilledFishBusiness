import * as THREE from 'three'
import { Sprigs } from '@/scene/props/foliage'

/**
 * The grass on the ground before the shop, a blade at a time (item 2006, as every plant there: scene/props/foliage; it was a picture of a tuft on
 * three crossed cards). Its kinds as item 1083 had them (the owner's 「草可以細緻、自然、多元些」): 0 mondo grass (竜のひげ: narrow dark blades
 * arching out), 1 fine wild grass (thin, paler, nearer upright, a seed head or two), 2 clover (シロツメクサ: leaflets in threes on short stalks, a
 * white flower over them), 3 foxtail (エノコログサ: thin stems nodding under fuzzy heads, blades at their foot). Two tufts made of each, by turns
 */
export const TUFT_KINDS = 4
/** how wide and how high a tuft of each kind is */
export const TUFT_SIZE: readonly [number, number][] = [[0.15, 0.12], [0.15, 0.14], [0.13, 0.075], [0.15, 0.2]]
/** how far round its middle a tuft's blades come up out of the ground (of its width) */
export const TUFT_FOOT = 0.17

const col = (c: string) => new THREE.Color(c)
const DARK = col('#22401c'), MONDO = [col('#5d8f49'), col('#79a65c')], FINE0 = col('#48682c'), FINE = [col('#a5bf69'), col('#8bb055')], SEED = col('#d9d09a')
const CLOVER0 = col('#2f6428'), CLOVER = [col('#5a9c49'), col('#6fae58')], STALK = col('#58863f'), WHITE = col('#f7f5ee'), CREAM = col('#d9d6b4')
const FOX0 = col('#34561f'), FOX = [col('#86a852'), col('#97b45e')], HEAD0 = col('#a3ad5c'), HEAD = col('#e2e2a8')

function tuft(kind: number, turn: number): Sprigs {
  const s = new Sprigs()
  let seed = 2006 + kind * 31 + turn * 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const [w, h] = TUFT_SIZE[kind], foot = w * TUFT_FOOT
  /** `n` places round the tuft: which way out, where its foot is */
  const round = (n: number, i: number) => { const a = ((i + rnd() * 0.7) / n) * Math.PI * 2 + turn, r = foot * (0.25 + 0.75 * rnd()); return [a, Math.cos(a) * r, Math.sin(a) * r] as const }
  if (kind === 0) {
    for (let i = 0; i < 8; i++) {
      const [a, x, z] = round(8, i), arch = i % 2 === 0
      s.blade(x, z, a, h * (arch ? 0.55 + rnd() * 0.3 : 0.75 + rnd() * 0.25), w * (arch ? 0.34 + rnd() * 0.16 : 0.12 + rnd() * 0.08), 0.0075 + rnd() * 0.002, DARK, MONDO[i % 2], arch)
    }
  } else if (kind === 1) {
    for (let i = 0; i < 8; i++) {
      const [a, x, z] = round(8, i), up = h * (0.5 + rnd() * 0.5), out = w * (0.08 + rnd() * 0.24)
      s.blade(x, z, a, up, out, 0.0055 + rnd() * 0.0015, FINE0, FINE[i % 2])
      // (its seed head: a grain or two along its tip)
      if (i % 4 === 0) s.blade(x + Math.cos(a) * out * 0.8, z + Math.sin(a) * out * 0.8, a + 0.5, h * 0.17, w * 0.05, 0.0065, HEAD0, SEED, false, up * 0.86)
    }
  } else if (kind === 2) {
    for (let i = 0; i < 3; i++) {
      const [a, x, z] = round(3, i), up = h * (0.32 + rnd() * 0.36), r = 0.019 + rnd() * 0.005, tx = x + Math.cos(a) * w * 0.17, tz = z + Math.sin(a) * w * 0.17
      s.blade(x, z, a, up, w * 0.17, 0.003, CLOVER0, STALK)
      // (its three leaflets, each a wedge, wide at its end, tipped up a little out from the stalk)
      for (let k = 0; k < 3; k++) {
        const b = a + (k * Math.PI * 2) / 3, at = (f: number, da: number): [number, number, number] => [tx + Math.cos(b + da) * r * f, up + r * 0.28 * f, tz + Math.sin(b + da) * r * f]
        s.tri([[tx, up, tz], at(1, 0.46), at(1, -0.46)], [[0.05, 0.5], [0.9, 0], [0.9, 1]], [CLOVER0, CLOVER[i % 2], CLOVER[(i + 1) % 2]], 'leaf')
      }
    }
    // (its flower: a ball of white, the four faces of it seen from over it)
    const f = 0.0105, y = h * 0.86, fx = foot * 0.3 * (turn ? -1 : 1)
    s.blade(0, 0, turn, y, fx, 0.0028, CLOVER0, STALK)
    for (let k = 0; k < 4; k++) {
      const p = (q: number): [number, number, number] => [fx + Math.cos((q * Math.PI) / 2) * f, y - f * 0.2, Math.sin((q * Math.PI) / 2) * f]
      s.tri([p(k + 1), p(k), [fx, y + f * 1.1, 0]], [[0, 0], [0, 1], [1, 0.5]], [CREAM, CREAM, WHITE], 'petal')
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const [a, x, z] = round(4, i)
      s.blade(x, z, a, h * (0.22 + rnd() * 0.22), w * (0.2 + rnd() * 0.14), 0.0075, FOX0, FOX[i % 2])
    }
    for (let i = 0; i < 3; i++) {
      const [a, x, z] = round(3, i), up = h * (0.62 + rnd() * 0.24), out = w * (0.12 + rnd() * 0.12), c = Math.cos(a), sn = Math.sin(a)
      s.blade(x, z, a, up, out, 0.0034, FOX0, HEAD0)
      // (its head nodding on past the stem's end: a long lozenge, thick at its middle)
      const L = h * 0.21, o: [number, number, number] = [x + c * out * 0.96, up * 0.985, z + sn * out * 0.96], e: [number, number, number] = [o[0] + c * L * 0.75, o[1] + L * 0.5, o[2] + sn * L * 0.75]
      const m = o.map((q, k) => q + (e[k] - q) * 0.45), b = 0.0085
      const l: [number, number, number] = [m[0] - sn * b, m[1] + b * 0.5, m[2] + c * b], r: [number, number, number] = [m[0] + sn * b, m[1] + b * 0.5, m[2] - c * b]
      s.tri([o, r, l], [[0, 0.5], [0.45, 1], [0.45, 0]], [HEAD0, HEAD, HEAD])
      s.tri([l, r, e], [[0.45, 0], [0.45, 1], [1, 0.5]], [HEAD, HEAD, HEAD])
    }
  }
  return s
}
/** the tufts made: of each kind, two */
export const TUFTS: readonly (readonly Sprigs[])[] = Array.from({ length: TUFT_KINDS }, (_, k) => [tuft(k, 0), tuft(k, 1)])

/** all of the ground's grass in one shape: each tuft (x, z, its turn, its size, its kind) stood at `y`, its height's share and its tint by its turn
 * among its kind's (as they were) */
export function grassGeometry(tufts: readonly (readonly [number, number, number, number, number])[], y: number, tints: readonly (readonly string[])[]): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], rgb: number[] = [], turnOf = new Array<number>(TUFT_KINDS).fill(0), c = new THREE.Color()
  for (const [x, z, turn, k, kind] of tufts) {
    const i = turnOf[kind]++, t = TUFTS[kind][i % 2], ky = k * (0.85 + ((i * 37) % 10) / 30), cs = Math.cos(turn), sn = Math.sin(turn)
    c.set(tints[kind][i % tints[kind].length])
    for (let j = 0; j < t.pos.length; j += 3) {
      const px = t.pos[j] * k, pz = t.pos[j + 2] * k
      pos.push(x + px * cs + pz * sn, y + t.pos[j + 1] * ky, z - px * sn + pz * cs)
      rgb.push(t.rgb[j] * c.r, t.rgb[j + 1] * c.g, t.rgb[j + 2] * c.b)
    }
    for (const q of t.uv) uv.push(q)
  }
  const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length)
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
  return g
}
