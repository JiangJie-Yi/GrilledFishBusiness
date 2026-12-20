/**
 * The owner's clothes as the player's chosen them (item 376): which colour each part is (data/bossOutfit), read from what's kept (anything
 * not a known part's known colour falling back to as he's made), a little store the 3D (Boss) and the panel share; and how a picture's pixel
 * is recoloured: by how light it is against the part's own colour, so the weave, the creases and the letters stay as they were drawn.
 */
import { OUTFIT_COLOURS, OUTFIT_PARTS, type OutfitPart } from '@/data/bossOutfit'
import { keep } from '@/game/system/hotKeep'

export type Outfit = Record<OutfitPart, string>
export const OUTFIT_DEFAULT: Outfit = Object.fromEntries(OUTFIT_PARTS.map((p) => [p, OUTFIT_COLOURS[p][0].id])) as Outfit
export const OUTFIT_KEY = 'jgs-boss-outfit-1'

/** what's kept made an outfit: each part a colour it has, else as he's made */
export function readOutfit(raw: unknown): Outfit {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return Object.fromEntries(OUTFIT_PARTS.map((p) => [p, OUTFIT_COLOURS[p].some((c) => c.id === o[p]) ? (o[p] as string) : OUTFIT_DEFAULT[p]])) as Outfit
}
/** the part's chosen colour (0..1 sRGB), or null: as he's made */
export function colourOf(o: Outfit, part: OutfitPart): [number, number, number] | null {
  const hex = OUTFIT_COLOURS[part].find((c) => c.id === o[part])?.hex
  if (!hex) return null
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
/** one key for an outfit (what's made of it is kept by it) */
export const outfitKey = (o: Outfit) => OUTFIT_PARTS.map((p) => o[p]).join('|')

const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
/**
 * A pixel (0..1 sRGB) of a part whose own colour is `base`, in the colour `target`: the target, as much lighter or darker as the pixel is than
 * the part's colour (a crease darker, the weave's light threads lighter; letters far lighter than a dark cloth, white still)
 */
export function recolour(px: readonly number[], base: readonly number[], target: readonly number[]): [number, number, number] {
  const k = lum(px) / Math.max(1e-3, lum(base))
  // (far lighter than its cloth (letters, a print): toward white, not a brighter shade of the dye; on a light dye (a white headband) the
  // print in the cloth's own colour as it was painted, as a white tenugui's is printed: white on white it was gone (item 376))
  const w = Math.min(1, Math.max(0, (k - 1.6) / 2.4))
  const light = lum(target) > LIGHT_DYE
  return [0, 1, 2].map((i) => Math.min(1, target[i] * k) * (1 - w) + w * (light ? base[i] : Math.min(1, px[i] * 1.0 + 0.04))) as [number, number, number]
}
/** a dye this light or lighter takes its print dark (the cloth's own colour), not white */
export const LIGHT_DYE = 0.6

/** a part's recolouring: its own colour as painted, the colour it's to be (0..1 sRGB); `flat`, a plain cloth: its print and its lighter
 * threads in the dye's colour too, only its creases' shade kept (item 1244: the owner's apron under his yukata after his bath, its letters
 * gone) */
export type Dye = { base: readonly number[]; target: readonly number[]; flat?: boolean }
/** how much lighter than its cloth a plain dye's pixel may come out (a fold's light side), its print no lighter */
export const FLAT_MOST = 1.05
/** (item 1711) the least shade the apron's place takes on his nightwear: its folds, not its binding's dark edge */
export const APRON_LEAST = 0.9
/**
 * A picture's pixels (RGBA bytes, `src`) recoloured into `out` as `recolour` does each one, without a new array a pixel (half a million of
 * them at a click): pixel p by its part, `partOf[p]` (0: as it is; k: `dyes[k - 1]`, null: as it is), or all by `dyes[0]` with no `partOf`
 */
export function recolourPixels(src: ArrayLike<number>, out: { [i: number]: number; length: number }, partOf: ArrayLike<number> | null, dyes: ReadonlyArray<Dye | null>) {
  const ks = dyes.map((d) => d && { b: Math.max(1e-3, lum(d.base)), t0: d.target[0], t1: d.target[1], t2: d.target[2], light: lum(d.target) > LIGHT_DYE, b0: d.base[0], b1: d.base[1], b2: d.base[2],
    flat: !!d.flat })
  for (let i = 0, p = 0; i < src.length; i += 4, p++) {
    const part = partOf ? partOf[p] : 1
    const q = part ? ks[part - 1] : null
    const r = src[i] / 255, g = src[i + 1] / 255, b = src[i + 2] / 255
    out[i + 3] = src[i + 3]
    if (!q) { out[i] = src[i]; out[i + 1] = src[i + 1]; out[i + 2] = src[i + 2]; continue }
    const k0 = (0.2126 * r + 0.7152 * g + 0.0722 * b) / q.b
    const k = q.flat ? Math.min(k0, FLAT_MOST) : k0
    const w = q.flat ? 0 : Math.min(1, Math.max(0, (k - 1.6) / 2.4))
    out[i] = Math.round((Math.min(1, q.t0 * k) * (1 - w) + w * (q.light ? q.b0 : Math.min(1, r + 0.04))) * 255)
    out[i + 1] = Math.round((Math.min(1, q.t1 * k) * (1 - w) + w * (q.light ? q.b1 : Math.min(1, g + 0.04))) * 255)
    out[i + 2] = Math.round((Math.min(1, q.t2 * k) * (1 - w) + w * (q.light ? q.b2 : Math.min(1, b + 0.04))) * 255)
  }
}

// ---- (item 1285, the owner's 「睡衣好看點」) his own nightwear after his bath, painted over his clothes on his body's picture
/**
 * His body's picture as blender/boss.py lays it out: u round him from his front (toward his left, +x, as it grows), v up him from his feet
 * (the picture's top row the top of him) to `top`; his shape's radius up him (`profile`: height, radius; his own units, boss.py's PROFILE
 * stood up by its BH), where his coat's hem and his apron's cord come, how far round either way his apron goes, and `dy` (boss.py's DY, the
 * collar's heights are from it)
 */
export const BODY_MAP = {
  top: 0.6,
  profile: [[0.00992, 0.08], [0.0372, 0.155], [0.0868, 0.21], [0.2108, 0.2546], [0.2976, 0.262], [0.4836, 0.225], [0.5456, 0.19], [0.5828, 0.14]] as const,
  hem: 0.2108, belt: 0.2914, apronA: (68 * Math.PI) / 180, dy: 0.12,
}
/** his radius at height `y` (boss.py's rb) */
export function bodyRadius(y: number) {
  const p = BODY_MAP.profile
  if (y < p[0][0]) return p[0][1]
  for (let i = 0; i + 1 < p.length; i++) if (y <= p[i + 1][0]) return p[i][1] + ((p[i + 1][1] - p[i][1]) * (y - p[i][0])) / (p[i + 1][0] - p[i][0])
  return 0
}
/**
 * (item 1285) the owner's nightwear (寝間着): brown cotton in a cream 翁格子 (a broad check, two fine lines through each, as an old man's
 * is), its collar and its soft sash (兵児帯) navy, the sash tied in a bow at his left front, the white of his undershirt in the V at his
 * neck. Crossed left over right (右前: the left side's collar from his left shoulder down across him to his right, the right side's under
 * it, showing above it only), on the lines his kappōgi's is drawn on (boss.py; the other way round, 左前, is how the dead are dressed).
 * `round`: the checks round him; `broad`, `fine`: the lines' widths (of a check); `broadK`, `fineK`: how much each shows; `sash`: half the
 * sash's width; `bowAt`: its bow's place round him from his front toward his left (radians)
 */
export const NIGHTWEAR = {
  cloth: [0.37, 0.27, 0.2], check: [0.9, 0.85, 0.74], navy: [0.16, 0.2, 0.32], under: [0.92, 0.9, 0.84],
  round: 16, broad: 0.1, fine: 0.04, broadK: 0.5, fineK: 0.28, sash: 0.032, bowAt: 0.95,
} as const
/** the collar's bands on his front (x across him, his left +; y up him; his units): the V of his undershirt at the neck; the right side's
 * band (under, from his right shoulder in to his middle); the left side's (over it, from his left shoulder down across to his right); and
 * each one's width */
const DY = BODY_MAP.dy
const NECK_V = [[-0.08, 0.44 + DY], [0, 0.385 + DY], [0.08, 0.44 + DY]] as const, NECK_W = 0.03
const UNDER = [[-0.1, 0.43 + DY], [0, 0.32 + DY]] as const, UNDER_W = 0.05
const OVER = [[0.1, 0.43 + DY], [-0.14, 0.24 + DY]] as const, OVER_W = 0.055
/** a band's edge: this wide (his units), its shade */
const EDGE = 0.004, EDGE_K = 0.72
/** the sash's bow (his units, round him from the bow's middle, and up from the sash's): its two loops' middles and their half sizes, its knot's
 * half size, its two tails (from, to, width) */
const BOW = { loopX: 0.042, loopY: 0.008, loopW: 0.042, loopH: 0.026, knotW: 0.014, knotH: 0.02, tail: [[0.006, -0.012], [0.03, -0.085]] as const, tailW: 0.022 }
const SIDES = [-1, 1] as const
/** each part's own colour as painted (boss.py's COAT, APRON, PANTS), a pixel's shade measured against it */
const PART_LUM = [0.2126 * 0.96 + 0.7152 * 0.94 + 0.0722 * 0.9, 0.2126 * 0.12 + 0.7152 * 0.16 + 0.0722 * 0.28, 0.2126 * 0.2 + 0.7152 * 0.25 + 0.0722 * 0.4]
const segDist = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => {
  const dx = x1 - x0, dy = y1 - y0
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - x0 - t * dx, y - y0 - t * dy)
}
/** how much of a pixel a line `half` wide (in pixels) covers, `d` pixels from its middle */
const cover = (d: number, half: number) => Math.max(0, Math.min(1, half - d + 0.5))
/**
 * (item 1285) his body's picture (`src`, RGBA bytes, `w` by `h`; `partOf` each pixel's part: 1 the coat, 2 the apron, 3 the trousers, 0 the
 * rest) painted as his nightwear into `out`: the cloth's checks over all of him, the shade of each of his clothes' pixels against its own
 * colour kept (its folds and creases; no lighter than FLAT_MOST, so the apron's letters and waves are gone; its darker edges taken off), the
 * rest (his collar's bands, the apron's cord and bow, his pin) the plain cloth; the sash round his waist and its bow, the collar over it all
 */
export function nightwearPixels(src: ArrayLike<number>, out: { [i: number]: number; length: number }, partOf: ArrayLike<number> | null, w: number, h: number, nw = NIGHTWEAR) {
  const { top, belt, hem, apronA } = BODY_MAP
  const checkH = (2 * Math.PI * 0.262) / nw.round, pxU = w / nw.round, pxV = (h / top) * checkH, pxY = h / top
  // (across: each column's angle round him from his front, and where it is in a check)
  const aws = new Float32Array(w), sinA = new Float32Array(w), cosA = new Float32Array(w), vert = new Float32Array(w)
  for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w
    const a = ((((u * 2 * Math.PI + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI
    aws[i] = a; sinA[i] = Math.sin(a); cosA[i] = Math.cos(a)
    const c = (u * nw.round) % 1, d = Math.min(c, 1 - c), f = Math.min(Math.abs(c - 1 / 3), Math.abs(c - 2 / 3))
    vert[i] = Math.max(nw.broadK * cover(d * pxU, (nw.broad / 2) * pxU), nw.fineK * cover(f * pxU, (nw.fine / 2) * pxU))
  }
  const rBelt = bodyRadius(belt), [n0, n1, n2] = nw.navy
  for (let j = 0, p = 0; j < h; j++) {
    const y = (1 - (j + 0.5) / h) * top, r = bodyRadius(y)
    const c = (y / checkH) % 1, d = Math.min(c, 1 - c), f = Math.min(Math.abs(c - 1 / 3), Math.abs(c - 2 / 3))
    const horiz = Math.max(nw.broadK * cover(d * pxV, (nw.broad / 2) * pxV), nw.fineK * cover(f * pxV, (nw.fine / 2) * pxV))
    const sashD = Math.abs(y - belt), inSash = sashD < nw.sash + 0.002, hemBand = y >= hem && y < hem + 0.01
    for (let i = 0; i < w; i++, p++) {
      const q = p * 4, part = partOf ? partOf[p] : 1
      // ---- the shade of his clothes' picture here, against its own colour
      let k = 1
      if (part >= 1 && part <= 3) {
        k = (0.2126 * src[q] + 0.7152 * src[q + 1] + 0.0722 * src[q + 2]) / 255 / PART_LUM[part - 1]
        if (part === 2) k /= Math.max(0.75, Math.min(1, (apronA - Math.abs(aws[i])) / 0.08))
        if (part === 1 && hemBand) k /= 0.84
        // (item 1711: the apron's binding, its waistband and its stitching drawn into it, darker and lighter than its navy: none of them on
        // his nightwear, only its folds (it was a dark frame where the apron had been))
        k = Math.max(part === 2 ? APRON_LEAST : 0.55, Math.min(FLAT_MOST, k))
      }
      // ---- the cloth: its checks, the lines crossing a little lighter still
      const s = 1 - (1 - vert[i]) * (1 - horiz)
      let cr = nw.cloth[0] + (nw.check[0] - nw.cloth[0]) * s, cg = nw.cloth[1] + (nw.check[1] - nw.cloth[1]) * s, cb = nw.cloth[2] + (nw.check[2] - nw.cloth[2]) * s
      // ---- the sash round his waist: navy, a soft sheen along it, its edges darker; its bow at his left front
      if (inSash) {
        const sheen = 0.93 + 0.07 * Math.sin(aws[i] * 90) + 0.04 * Math.cos(((y - belt) / nw.sash) * Math.PI * 1.5)
        const e = Math.abs(sashD - nw.sash) * pxY < EDGE * pxY ? EDGE_K : 1
        const m = cover(sashD * pxY, nw.sash * pxY)
        cr += (n0 * sheen * e - cr) * m; cg += (n1 * sheen * e - cg) * m; cb += (n2 * sheen * e - cb) * m
      }
      const bs = (aws[i] - nw.bowAt) * rBelt, by = y - belt
      if (Math.abs(bs) < 0.1 && by > -0.1 && by < 0.05) {
        let m = 0, e = 1, lift = 1
        for (const sd of SIDES) {
          const td = segDist(bs, by, sd * BOW.tail[0][0], BOW.tail[0][1], sd * BOW.tail[1][0], BOW.tail[1][1])
          if (td < BOW.tailW / 2) { m = 1; e = td > BOW.tailW / 2 - EDGE ? EDGE_K : 1; lift = 0.95 }
        }
        for (const sd of SIDES) {
          const lp = Math.hypot((bs - sd * BOW.loopX) / BOW.loopW, (by - BOW.loopY) / BOW.loopH)
          if (lp < 1) { m = 1; e = lp > 0.86 ? EDGE_K : 1; lift = 1.04 + 0.06 * Math.max(0, (by - BOW.loopY) / BOW.loopH) }
        }
        if (Math.abs(bs) < BOW.knotW && Math.abs(by - 0.002) < BOW.knotH) {
          m = 1; lift = 0.98; e = Math.abs(bs) > BOW.knotW - EDGE || Math.abs(by - 0.002) > BOW.knotH - EDGE ? EDGE_K : 1
        }
        if (m) { cr = n0 * lift * e; cg = n1 * lift * e; cb = n2 * lift * e }
      }
      // ---- the collar on his front: the undershirt's V at his neck, the right side's band under, the left side's over it
      if (cosA[i] > 0 && y > 0.3) {
        const x = r * sinA[i]
        let col: readonly number[] | null = null, kk = 1, e2 = 1
        const dn = Math.min(segDist(x, y, NECK_V[0][0], NECK_V[0][1], NECK_V[1][0], NECK_V[1][1]), segDist(x, y, NECK_V[1][0], NECK_V[1][1], NECK_V[2][0], NECK_V[2][1]))
        if (dn < NECK_W / 2) { col = nw.under; e2 = NECK_W / 2 - dn < EDGE ? EDGE_K : 1 }
        // (the right side's band shows above the left side's middle only: the left's over it below that)
        const overY = OVER[0][1] + ((OVER[1][1] - OVER[0][1]) * (x - OVER[0][0])) / (OVER[1][0] - OVER[0][0])
        const du = y > overY ? segDist(x, y, UNDER[0][0], UNDER[0][1], UNDER[1][0], UNDER[1][1]) : 9
        if (du < UNDER_W / 2) { col = nw.navy; kk = 0.9; e2 = UNDER_W / 2 - du < EDGE ? EDGE_K : 1 }
        const dov = segDist(x, y, OVER[0][0], OVER[0][1], OVER[1][0], OVER[1][1])
        if (dov < OVER_W / 2) { col = nw.navy; kk = 1; e2 = OVER_W / 2 - dov < EDGE ? EDGE_K : 1 }
        if (col) { cr = col[0] * kk * e2; cg = col[1] * kk * e2; cb = col[2] * kk * e2 }
      }
      out[q] = Math.round(Math.min(1, cr * k) * 255)
      out[q + 1] = Math.round(Math.min(1, cg * k) * 255)
      out[q + 2] = Math.round(Math.min(1, cb * k) * 255)
      out[q + 3] = src[q + 3]
    }
  }
}

// ---- the store: the outfit now, and who wants telling when it changes
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const OUTFIT_NOW = keep(import.meta.hot, 'outfit', { now: OUTFIT_DEFAULT as Outfit, subs: new Set<() => void>() })
export const getOutfit = () => OUTFIT_NOW.now
export function setOutfit(o: Outfit) {
  if (outfitKey(o) === outfitKey(OUTFIT_NOW.now)) return
  OUTFIT_NOW.now = o
  for (const f of OUTFIT_NOW.subs) f()
}
export function subscribeOutfit(f: () => void) { OUTFIT_NOW.subs.add(f); return () => { OUTFIT_NOW.subs.delete(f) } }
