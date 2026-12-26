// (Item 1856, the owner's 「material感可以再細膩些」) What a customer's clothes are made of, as the light finds it: every one of them had the same matt
// toon cloth, a leather jacket, a rubber apron and a satin sukajan with grey stripes painted slantwise across them for their shine. Now a band
// of the lamps' own light on them (FolkFigure's folkMaterial), broken by their folds and moving as they turn or the view does; knits with their
// wool's down caught at the edge; their folds as deep as such a cloth's. No picture and no face more, and one program for them all
import type { GuestKind } from '@/data/guests'

/** `gloss`: how bright the light on it is (times what lights it); `from`: how straight at the lamp it has to face for it (0 to 1: the nearer 1,
 * the smaller the light, the harder the cloth); `fuzz`: its edges' down; `folds`: how deep its folds are, times the picture's; `on`: only where
 * it's that on them (half its width round from the front, how low, how high: 0 at their feet, 1 at the neck, as blender/folk.py's V), and
 * not where it's `open` down the front on what's worn under it: half that wide at the neck, closing (up them; left out: open all the way down), and up to where.
 * (Item 1946) `weave`: how it's woven, as it's seen from close by: the cloth above `split` (up them, as `on`'s), below it, and inside its opening */
export type ClothFeel = { gloss: number; from: number; fuzz: number; folds: number; on?: readonly [half: number, low: number, high: number]
  open?: readonly [half: number, closes?: number, upTo?: number]; weave?: readonly [top: Weave, foot?: Weave, split?: number, inside?: Weave] }
/** (item 1946, the group's 「衣服的布料要看得出來（毛料、牛仔、針織的法線）」) the weaves, drawn by the figures' one program with no picture (WEAVE_FN): a printed cotton
 * plain; a knit's rows of stitches; a twill's fine slanted ribs (a suit's, a uniform's wool); denim, twill with its uneven warp's paler and darker threads up it;
 * tweed's herringbone with its flecks; a plain-woven heavy cloth (an apron, a 作務衣) */
export type Weave = 'plain' | 'knit' | 'twill' | 'denim' | 'tweed' | 'canvas'
const WEAVES: readonly Weave[] = ['plain', 'knit', 'twill', 'denim', 'tweed', 'canvas']
/** a weave's number in the program */
export const weaveNo = (w: Weave) => WEAVES.indexOf(w)
/** how high each stands off its cloth (m), and how much darker its hollows */
const DEEP = [0, 0.0024, 0.0009, 0.0009, 0.0011, 0.0011], DARK = [0, 0.26, 0.15, 0.2, 0.2, 0.16]
/**
 * The program's own: how high a cloth of weave `k` is at `p` (metres round them and up them), 0 to 1; and what it does to its colour and its light. Gone from
 * further off than its threads can be told apart (`px`, how far apart two pixels are on it), so it never swims
 */
export const WEAVE_FN = /* glsl */ `uniform vec4 clothWeave;
uniform vec3 clothOpen;
float weaveOf(vec2 p, float k) {
  if (k < 1.5) {
    // (a knit: in columns of V's, each stitch two leaning strands)
    vec2 q = p / vec2(0.0135, 0.0105);
    float x = fract(q.x) - 0.5, a = fract(q.y + abs(x) * 1.15), s = 1.0 - pow(abs(a - 0.5) * 2.0, 2.0);
    return s * (1.0 - pow(abs(abs(x) - 0.25) * 4.0, 2.0) * 0.75);
  }
  if (k < 3.5) { float a = fract((p.x + p.y * 0.8) / (k < 2.5 ? 0.0062 : 0.0070)); return 1.0 - pow(abs(a - 0.5) * 2.0, 2.0); }
  if (k < 4.5) { float c = p.x / 0.021, side = fract(c * 0.5) < 0.5 ? 1.0 : -1.0, a = fract((p.x * side + p.y) / 0.0064); return (1.0 - pow(abs(a - 0.5) * 2.0, 2.0)) * smoothstep(0.0, 0.12, 0.5 - abs(fract(c) - 0.5)); }
  vec2 q = p / 0.0072; float over = mod(floor(q.x) + floor(q.y), 2.0);
  vec2 f = abs(fract(q) - 0.5) * 2.0;
  return over < 0.5 ? 1.0 - f.x * f.x * 0.9 : 1.0 - f.y * f.y * 0.9;
}
float weaveDeep(float k) { return ${DEEP.slice(1, -1).map((d, i) => `k < ${i + 1}.5 ? ${d.toFixed(4)} : `).join('')}${DEEP.at(-1)!.toFixed(4)}; }
float weaveDark(float k) { return ${DARK.slice(1, -1).map((d, i) => `k < ${i + 1}.5 ? ${d.toFixed(2)} : `).join('')}${DARK.at(-1)!.toFixed(2)}; }
float weaveRnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 weaveAt() { return vMapUv * vec2(1.476, 0.62); }
// (down their front, where what they've on is open: half as wide as this)
float clothGap(float up) { return up > clothOpen.z ? 0.0 : clothOpen.x * clamp((up - clothOpen.y) / (1.0 - clothOpen.y), 0.0, 1.0); }
float weaveHere() { float up = 1.0 - vMapUv.y; return up < clothWeave.z ? clothWeave.y : abs(vMapUv.x - 0.5) < clothGap(up) ? clothWeave.w : clothWeave.x; }
float weaveSeen(vec2 p, float k) { float px = max(length(dFdx(p)), length(dFdy(p))); return k < 0.5 ? 0.0 : 1.0 - smoothstep(0.0017, 0.0036, k < 1.5 ? px * 0.55 : px); }
// (its colour c, seen n much: the hollows darker; denim's threads up it, a length of one paler or darker than the next; tweed's flecks along its ribs)
vec3 weaveDye(vec3 c, vec2 p, float k, float n) {
  c *= 1.0 + n * weaveDark(k) * (weaveOf(p, k) - 0.66);
  if (k < 2.5 || k > 4.5) return c;
  float side = fract(p.x / 0.042) < 0.5 ? 1.0 : -1.0;
  vec2 q = k < 3.5 ? p / vec2(0.0040, 0.034) : vec2((p.x * side + p.y) / 0.0064, (p.y - p.x * side) / 0.010);
  float row = floor(q.x), at = q.y + weaveRnd(vec2(row, 1.7)) * 7.0, r = weaveRnd(vec2(row, floor(at) + 0.5)), e = n * smoothstep(0.0, 0.24, 0.5 - abs(fract(at) - 0.5));
  // (a pale cloth has none that show: her tights under a denim skirt)
  if (k < 3.5) return c * (1.0 + e * (1.0 - min(1.0, c.g * 1.4)) * (r > 0.74 ? 0.34 : r < 0.2 ? -0.16 : 0.0));
  return mix(c, r > 0.965 ? vec3(0.86, 0.72, 0.5) : r > 0.94 ? vec3(0.42, 0.13, 0.06) : vec3(0.1, 0.07, 0.05), e * smoothstep(0.0, 0.5, 1.0 - abs(fract(q.x) - 0.5) * 2.0) * (r > 0.94 || r < 0.04 ? 0.3 : 0.0));
}
`

export const COTTON: ClothFeel = { gloss: 0, from: 1, fuzz: 0, folds: 1 }
const WOOL: ClothFeel = { gloss: 0, from: 1, fuzz: 0.1, folds: 0.85, weave: ['twill'] }, KNIT: ClothFeel = { gloss: 0, from: 1, fuzz: 0.26, folds: 0.6, weave: ['knit'] }
const NYLON: ClothFeel = { gloss: 0.12, from: 0.86, fuzz: 0, folds: 1.25 }, SILK: ClothFeel = { gloss: 0.1, from: 0.82, fuzz: 0, folds: 1.2 }
const SATIN: ClothFeel = { gloss: 0.2, from: 0.84, fuzz: 0, folds: 1.6 }
/** a monk's robe: a matte black gauze, hanging in folds */
const ROBE: ClothFeel = { ...COTTON, folds: 1.2 }
/** the band man's jacket, down to its hem (his jeans below), not his tee; the market hand's apron, its bib (0.21 and 0.15 either side of the middle), or below
 * the waist under his quilted vest */
const LEATHER: ClothFeel = { gloss: 0.26, from: 0.9, fuzz: 0, folds: 1.8, on: [0.5, 0.4, 1], open: [0.075] }
const RUBBER: ClothFeel = { gloss: 0.24, from: 0.92, fuzz: 0, folds: 0.8 }
/** the raincoat over them, thin vinyl: all of it, whatever's under it */
const VINYL: ClothFeel = { gloss: 0.16, from: 0.85, fuzz: 0, folds: 0.9 }

/** a cloth so made, woven otherwise above and below somewhere up them */
const woven = (f: ClothFeel, top: Weave, foot: Weave = top, split = 0): ClothFeel => ({ ...f, weave: [top, foot, split] })
/** open as wide all the way down (so far down that it narrows by nothing) */
export const DOWN = -99
/** ...and open down the front on what's under it, woven `inside`: a V half this wide at the neck (round them), closing there; or all the way down;
 * or an apron's bib on it, up to its top */
const over = (f: ClothFeel, half: number, closes = DOWN, inside: Weave = 'plain', upTo = 1): ClothFeel => {
  const [top, foot = top, split = 0] = f.weave ?? ['plain']
  return { ...f, open: [half, closes, upTo], weave: [top, foot, split, inside] }
}
/** where a blouse's, a jumper's hem is up them, a jacket's, a belt, a long coat's */
const HEM = 0.429, JACKET = 0.398, BELT = 0.43, COAT = 0.126
/** each kind's two ways of dressing (blender/folk.py's `outfit`: its pictures 0 and 1, 2 and 3); those not here are in cotton both ways. (Item 1946: with how
 * each is woven: jeans under the jackets, a wool skirt under a jumper) */
const WEARS: Partial<Record<GuestKind, readonly [ClothFeel, ClothFeel]>> = {
  salaryman: [over(WOOL, 0.115, 0.56), woven(COTTON, 'plain', 'twill', BELT)], officeLady: [over(WOOL, 0.114, 0.645), woven(KNIT, 'knit', 'twill', HEM)],
  nurse: [COTTON, over(woven(KNIT, 'knit', 'plain', HEM), 0.0754)], collegeStudent: [over(woven(WOOL, 'twill', 'denim', BELT), 0.1325, 0.56), woven(NYLON, 'plain', 'denim', BELT)],
  uncle: [COTTON, woven(KNIT, 'plain')], grandpa: [over(woven(KNIT, 'knit', 'twill', JACKET), 0.152, 0.51), woven(COTTON, 'canvas')], grandma: [woven(KNIT, 'knit', 'twill', JACKET), COTTON],
  ama: [SILK, woven(KNIT, 'plain')], delinquent: [over(WOOL, 0.055), SATIN], bosozoku: [COTTON, SATIN], maidCoser: [SILK, COTTON], gyaru: [woven(COTTON, 'plain', 'denim', 0.46), woven(COTTON, 'plain', 'denim', 0.46)],
  foreignTourist: [COTTON, NYLON], civilServant: [over(WOOL, 0.112, 0.58), NYLON], constructionWorker: [NYLON, NYLON], taxiDriver: [over(WOOL, 0.138, 0.61), over(WOOL, 0.092, 0.6)],
  kid: [woven(COTTON, 'plain', 'denim', HEM), COTTON], housewife: [COTTON, over(woven(COTTON, 'knit', 'plain', HEM), 0.0705)],
  marketWorker: [{ ...RUBBER, on: [0.21, 0, 0.74] }, { ...RUBBER, on: [0.5, 0, 0.44] }], bandman: [woven(LEATHER, 'plain', 'denim', BELT), over(woven(WOOL, 'twill', 'denim', BELT), 0.0705)],
}
/** (item 1946) data/outfits' sets, by their pictures' numbers: the high schools' two each, the new customers', the offices' further ones */
const SETS: Partial<Record<GuestKind, Readonly<Record<number, ClothFeel>>>> = {
  schoolgirl: { 0: over(WOOL, 0.05, 0.606), 1: over(woven(KNIT, 'knit', 'twill', HEM), 0.116, 0.645), 2: WOOL, 3: over(woven(KNIT, 'knit', 'twill', HEM), 0.234, 0.62, 'twill'),
    4: woven(COTTON, 'plain', 'twill', HEM), 5: woven(NYLON, 'plain', 'twill', HEM) },
  schoolboy: { 0: over(WOOL, 0.05, 0.606), 1: over(woven(KNIT, 'knit', 'twill', HEM), 0.116, 0.645), 2: WOOL, 3: over(woven(WOOL, 'twill', 'twill', JACKET), 0.041, -0.2), 4: WOOL, 5: NYLON },
  kidGirl: { 0: COTTON, 1: woven(COTTON, 'plain', 'twill', 0.44), 2: over(woven(COTTON, 'plain', 'denim', 0.545), 0.073, DOWN, 'denim', 0.745), 3: woven({ ...COTTON, fuzz: 0.16 }, 'plain') },
  shrineMaiden: { 0: COTTON, 1: COTTON, 2: SILK },
  policeOfficer: { 0: over(WOOL, 0.05, 0.674), 1: over(woven(COTTON, 'canvas', 'twill', HEM), 0.047, 0.729) }, postman: { 0: woven(COTTON, 'twill'), 1: woven(COTTON, 'twill') },
  fireCorps: { 0: woven(COTTON, 'canvas', 'twill', 0.268), 1: woven(COTTON, 'canvas') }, monk: { 0: ROBE, 1: woven(COTTON, 'canvas'), 2: ROBE },
  cabinCrew: { 0: over(WOOL, 0.05, 0.665), 1: over(WOOL, 0.05, 0.665) }, florist: { 0: over(woven(COTTON, 'plain', 'canvas', 0.5), 0.0745, DOWN, 'canvas', 0.79), 1: over(woven(KNIT, 'knit', 'canvas', 0.5), 0.0745, DOWN, 'canvas', 0.79) },
  ballPlayer: { 0: COTTON, 1: COTTON }, wrestler: { 0: woven(COTTON, 'canvas'), 1: woven(COTTON, 'canvas') },
  salaryman: { 4: woven(COTTON, 'plain', 'twill', 0.5), 5: over(woven({ ...WOOL, fuzz: 0.16 }, 'tweed', 'tweed', JACKET), 0.068, 0.054), 6: over(woven({ ...WOOL, fuzz: 0.18 }, 'twill', 'twill', COAT), 0.05, 0.648) },
  officeLady: { 4: over(WOOL, 0.05, 0.542), 5: over(woven(KNIT, 'knit', 'twill', HEM), 0.108, 0.545), 6: over(woven(COTTON, 'twill'), 0.05, 0.677) },
  collegeStudent: { 4: over(woven({ ...WOOL, fuzz: 0.16 }, 'twill', 'denim', 0.47), 0.053, 0.4), 5: woven({ ...COTTON, fuzz: 0.16 }, 'plain', 'twill', 0.44) },
  constructionWorker: { 4: woven(COTTON, 'twill'), 5: woven(NYLON, 'plain', 'canvas', HEM) }, maidCoser: { 2: SILK, 3: SILK },
}
/** what the clothes called `outfit` (FolkSpec's: outfit_<kind>_<its number>) are made of */
export function feelOf(outfit: string): ClothFeel {
  const [, kind, n] = outfit.split('_')
  return SETS[kind as GuestKind]?.[Number(n)] ?? WEARS[kind as GuestKind]?.[Number(n) < 2 ? 0 : 1] ?? COTTON
}
/** what's seen on them: their raincoat while it's on (`coat`), or else their clothes */
export const wornFeel = (outfit: string, coat: boolean) => coat ? VINYL : feelOf(outfit)
