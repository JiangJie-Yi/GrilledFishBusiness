// The game's own mouse pointers (item 1672, the owner's 「hover要有專屬的游標，設計一套。供遊戲內觸發使用」, over an off-duty cook whose tag
// promised 「點一下：慰勞或陪伴」 under the browser's plain arrow): one picture for each thing a click does in the shop, drawn as ui/art/glyphs'
// are (the dark ink, a washi fill, at most one colour more), on a grid of 32 units shown 32 CSS px across (no bigger: Chrome won't show a
// pointer over 32 near the page's edge). Only the 3D scene's: the panels keep the browser's own, and so does the editor.
//
// Item 1747 (the owner's 「cursor 鼠標的白邊要清掉，比例要工整且乾淨。」): no pale rim round the ink any more, and no shadow under it; each
// picture's washi body is what shows it on the night street, its ink edge what shows it on a pale wall. Drawn to one rule: the outline is 2
// units of ink (OUTLINE) on whole units, so its edges fall on whole pixels at 1x and 2x; the lines within it are 1 unit (THIN), on whole
// units too and moved half a pixel at 1x (THIN's odd width on a whole unit would straddle two pixels there); the hands' fingers all 4 units
// across (FINGER) with the same thumb; the round ones centred on whole units; each about 24 to 27 units of the 32 tall or wide.
//
// The pictures are paths (SVG's, so the same ones draw the review sheet off the page): drawn once each, when first wanted, on a canvas at 1x
// and 2x, the pointer an image-set of the two with its point (the hotspot) and a plain keyword after it. Set through setCursor, which keeps
// the kind on the element (data-cursor): the style's own string is the browser's to spell (an image-set may come back written otherwise), so
// whose pointer is up is asked of the kind (cursorOf), never of the string.

/** what a click does there, each its own picture: `point` press, open, shut, switch; `talk` a person a click does something with; `grab`
 * something to take up or drag; `hold` while it's carried; `look` only named, nothing to do; `climb` the way up or down a stair; `shake`
 * one asleep shaken awake; `no` not to be done now */
export type CursorKind = 'point' | 'talk' | 'grab' | 'hold' | 'look' | 'climb' | 'shake' | 'no'
/** what an element's pointer can be set to: a kind, 'none' (hidden: something drawn in its place), or '' (the browser's own, inherited) */
export type CursorSet = CursorKind | 'none' | ''

const INK = '#24160c', WASHI = '#fff6e6'
const VERMILION = '#c8442c', GLASS = '#d3ebf4', WOOD = '#b27b45'
/** the ink round each picture, and the lines within it (units of the 32) */
export const OUTLINE = 2, THIN = 1
/** a finger's width (units): every hand's but the small one shaken (4, to leave room for its swing marks) */
const FINGER = 5

/** a part of a picture: a path (SVG's, absolute commands only, in the 32-unit grid), filled and/or drawn round in ink (`line` wide; `stroke`
 * another colour); `cap`: its ends square */
type Part = { d: string; fill?: string; line?: number; stroke?: string; cap?: 'butt' | 'round' }
/** a picture: its parts, back to front, and its point (the hotspot), whole units */
type Art = { parts: Part[]; hot: [number, number] }

/** whether a part is drawn half a pixel over at 1x: a line THIN wide with nothing filled (on whole units, it'd straddle two pixels) */
const nudged = (p: Part, scale: number) => scale === 1 && p.line === THIN && !p.fill

const fix = (v: number) => +v.toFixed(2)
/** A hand, palm out: four fingers side by side from x, each `f` across, rounded at the top (their tops' ends at `tops`), the palm under them
 * down to y 28, the thumb out to the lower left, `f` across too, along 3 : 4; and the lines between the fingers, from where they part down
 * `len` units, or down to y `to` */
function hand(x: number, tops: [number, number, number, number], f = FINGER) {
  const r = f / 2, cx = x - 0.7 * f, cy = 18
  // (the thumb: its tip round c, its sides along (0.6, 0.8) to the palm, the upper meeting the forefinger's side, the lower the palm's foot)
  const p1 = [cx + 0.8 * r, cy - 0.6 * r], p2 = [cx - 0.8 * r, cy + 0.6 * r]
  const join = fix(p1[1] + (0.8 * (x - p1[0])) / 0.6), foot = [fix(p2[0] + 4.2), fix(p2[1] + 5.6)]
  let d = `M${x} ${join}`
  tops.forEach((t, i) => { d += `V${t}A${r} ${r} 0 0 1 ${x + f * (i + 1)} ${t}` })
  const right = x + 4 * f
  d += `V22C${right} 25.9 ${right - 2.5} 28 ${right - 6} 28H${x + 7}C${x + 4.5} 28 ${fix(foot[0] + 1.5)} ${fix(foot[1] + 2)} ${foot[0]} ${foot[1]}`
    + `L${fix(p2[0])} ${fix(p2[1])}A${r} ${r} 0 0 1 ${fix(p1[0])} ${fix(p1[1])}Z`
  const seams = (opt: { len?: number; to?: number }) => [1, 2, 3].map((i) => {
    const y = Math.max(tops[i - 1], tops[i])
    return `M${x + f * i} ${y}V${opt.to ?? y + (opt.len ?? 3)}`
  }).join('')
  return { d, seams }
}
const OPEN = hand(9, [8, 6, 7, 10]), POINT = hand(9, [5.5, 14, 15, 16]), SHAKE = hand(8, [8, 6, 7, 10], 4)

const ART: Record<CursorKind, Art> = {
  // (a hand, the forefinger straight up, the other three curled under it, the thumb out at its side: the point the finger's tip)
  point: {
    parts: [{ d: POINT.d, fill: WASHI, line: OUTLINE }, { d: POINT.seams({ len: 3 }), line: THIN }],
    hot: [11, 2],
  },
  // (a round speech bubble (11 round its middle), its tail out to the top left corner (the point, its sides 20 degrees either side of the
  // diagonal), three dots in it in vermilion, 6 apart)
  talk: {
    parts: [
      { d: 'M7.03 12.35L4 4L12.35 7.03A11 11 0 1 1 7.03 12.35Z', fill: WASHI, line: OUTLINE },
      { d: 'M9 17A2 2 0 1 1 13 17A2 2 0 1 1 9 17ZM15 17A2 2 0 1 1 19 17A2 2 0 1 1 15 17ZM21 17A2 2 0 1 1 25 17A2 2 0 1 1 21 17Z', fill: VERMILION },
    ],
    hot: [3, 3],
  },
  // (the open hand, its point the palm's middle)
  grab: {
    parts: [{ d: OPEN.d, fill: WASHI, line: OUTLINE }, { d: OPEN.seams({ to: 16 }), line: THIN }],
    hot: [16, 20],
  },
  // (the fist closed on what it holds, seen from the front: four knuckles in a row, the thumb across the first two)
  hold: {
    parts: [
      { d: 'M6 22V9A2.5 2.5 0 0 1 11 9A2.5 2.5 0 0 1 16 9A2.5 2.5 0 0 1 21 9A2.5 2.5 0 0 1 26 9V22C26 25.3 23.3 28 20 28H12C8.7 28 6 25.3 6 22Z',
        fill: WASHI, line: OUTLINE },
      { d: 'M11 9V16M16 9V16M21 9V16M6 16H19.5A2.5 2.5 0 0 1 19.5 21H6', line: THIN },
    ],
    hot: [16, 18],
  },
  // (a magnifier: its glass a pale blue with a glint, on a wooden handle down to the right; the point the glass's middle)
  look: {
    parts: [
      { d: 'M19 19L26 26', line: 3 + 2 * OUTLINE },
      { d: 'M19 19L26 26', line: 3, stroke: WOOD },
      { d: 'M5 13A8 8 0 1 1 21 13A8 8 0 1 1 5 13Z', fill: GLASS, line: OUTLINE },
      { d: 'M8.3 11.29A5 5 0 0 1 11.29 8.3', line: OUTLINE, stroke: WASHI },
    ],
    hot: [13, 13],
  },
  // (one going up a stair (item 428, the owner's 「一個人走樓梯的樣子」): a washi tile, four wooden treads rising to the right across its
  // lower part (6 across, 3 up), and on them one climbing, leaning into it, the back foot on the second tread, the front on the third. The point its middle)
  climb: {
    parts: [
      { d: 'M8 4H24A4 4 0 0 1 28 8V24A4 4 0 0 1 24 28H8A4 4 0 0 1 4 24V8A4 4 0 0 1 8 4Z', fill: WASHI },
      { d: 'M4 25H10V22H16V19H22V16H28V24A4 4 0 0 1 24 28H8A4 4 0 0 1 4 24Z', fill: WOOD },
      { d: 'M4 25H10V22H16V19H22V16H28', line: THIN },
      { d: 'M15 8A2 2 0 1 1 19 8A2 2 0 1 1 15 8Z', fill: INK },
      { d: 'M16.5 11L15 16L13.5 18.5L12.5 20.5M15 16L18 15.5L18.5 17.5M16.3 12L13.5 14.5M16.3 12L19.5 13.5', line: OUTLINE },
      { d: 'M8 4H24A4 4 0 0 1 28 8V24A4 4 0 0 1 24 28H8A4 4 0 0 1 4 24V8A4 4 0 0 1 8 4Z', line: OUTLINE },
    ],
    hot: [16, 16],
  },
  // (one asleep shaken awake: the open hand, smaller (its fingers 4 across), a vermilion swing mark either side of its fingers)
  shake: {
    parts: [
      { d: SHAKE.d, fill: WASHI, line: OUTLINE },
      { d: SHAKE.seams({ to: 16 }), line: THIN },
      { d: 'M3 12A6 6 0 0 1 5 6M29 12A6 6 0 0 0 27 6', line: OUTLINE, stroke: VERMILION },
    ],
    hot: [16, 18],
  },
  // (no: a vermilion ring struck through (3 wide, inside the ink), on a washi disc)
  no: {
    parts: [
      { d: 'M4 16A12 12 0 1 1 28 16A12 12 0 1 1 4 16Z', fill: WASHI, line: OUTLINE },
      { d: 'M6.5 16A9.5 9.5 0 1 1 25.5 16A9.5 9.5 0 1 1 6.5 16ZM9.3 9.3L22.7 22.7', line: 3, stroke: VERMILION, cap: 'butt' },
    ],
    hot: [16, 16],
  },
}
/** the kinds, in the order the sheet shows them */
export const CURSOR_KINDS = Object.keys(ART) as CursorKind[]
/** the plain pointer after each picture, where a picture's not taken */
const FALLBACK: Record<CursorKind, string> = { point: 'pointer', talk: 'pointer', look: 'pointer', grab: 'grab', hold: 'grabbing', no: 'not-allowed',
  climb: 'pointer', shake: 'pointer' }
/**
 * Whether the game's own pictures are put up as the pointer (item 1672's set). Item 1776, the owner's 「剛剛看一下遊戲 cursor 整個亂掉」 and
 * 「可以先改回原本的，然後再重新繪製一套新版的來套上，cursor icon 的放大鏡別亂用」: off, the pointers as they were before it, the browser's own
 * (each kind's plain one, FALLBACK: the pointing hand over what a click does something with, the open and closed hand over what's taken up
 * and while it's carried, no entry), and over what's only named nothing at all (the plain arrow: no magnifier). The new set (item 1763) goes
 * on by turning this on again, the magnifier only where there's nothing to do but read. Its pictures are still drawn for the page where the
 * pointer itself can't be (strayCat's hand as it strokes the cat: cursorPicture).
 */
export const GAME_CURSORS: boolean = false

/** a picture's point in the 32 px it's shown at (whole px) */
export function cursorHot(kind: CursorKind): [number, number] {
  return ART[kind].hot
}
/** a picture's parts (the tests': the line widths each is drawn at) */
export const cursorParts = (kind: CursorKind): readonly Readonly<Part>[] => ART[kind].parts

/** the picture as SVG, `px` across (the review sheet's, off the page; the canvas below draws the same parts the same way, half a pixel
 * over for the thin lines at 32) */
export function cursorSvg(kind: CursorKind, px = 32) {
  const scale = px / 32
  const parts = ART[kind].parts.map((p) => `<path d="${p.d}" fill="${p.fill ?? 'none'}"${p.line ? ` stroke="${p.stroke ?? INK}" stroke-width="${p.line}" `
    + `stroke-linecap="${p.cap ?? 'round'}" stroke-linejoin="round"` : ''}${nudged(p, scale) ? ' transform="translate(0.5 0.5)"' : ''}/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32">${parts}</svg>`
}

/** the picture drawn on a canvas `scale` times 32 px across, as a PNG's data url ('' without a canvas) */
function drawPng(kind: CursorKind, scale: number) {
  if (typeof document === 'undefined') return ''
  const c = document.createElement('canvas')
  c.width = c.height = 32 * scale
  const g = c.getContext('2d')
  if (!g) return ''
  g.lineJoin = 'round'
  for (const p of ART[kind].parts) {
    const shift = nudged(p, scale) ? 0.5 : 0
    g.setTransform(scale, 0, 0, scale, shift * scale, shift * scale)
    const path = new Path2D(p.d)
    if (p.fill) { g.fillStyle = p.fill; g.fill(path) }
    if (p.line) { g.strokeStyle = p.stroke ?? INK; g.lineWidth = p.line; g.lineCap = p.cap ?? 'round'; g.stroke(path) }
  }
  return c.toDataURL('image/png')
}

/** which spelling of image-set the browser takes in a pointer ('': neither, the 1x picture alone) */
export type ImageSet = 'image-set' | '-webkit-image-set' | ''
function imageSetOf(): ImageSet {
  const ok = (v: string) => typeof CSS !== 'undefined' && !!CSS.supports?.('cursor', `${v}(url("a.png") 1x, url("b.png") 2x) 1 1, pointer`)
  return ok('image-set') ? 'image-set' : ok('-webkit-image-set') ? '-webkit-image-set' : ''
}

/** the CSS pointer for a kind, given its pictures' urls (1x, 2x) and the browser's spelling of image-set: the point after the picture, the
 * plain keyword after that (alone without a picture) */
export function cursorValue(kind: CursorKind, one: string, two: string, set: ImageSet) {
  const [x, y] = cursorHot(kind), fb = FALLBACK[kind]
  if (!one) return fb
  if (!two || !set) return `url("${one}") ${x} ${y}, ${fb}`
  return `${set}(url("${one}") 1x, url("${two}") 2x) ${x} ${y}, ${fb}`
}

/** whether an element's own style has a pointer set (its style map asked: no string made of an image-set's two data urls on every move) */
const hasCursor = (el: HTMLElement) => {
  const map = (el as HTMLElement & { attributeStyleMap?: { has: (p: string) => boolean } }).attributeStyleMap
  return map ? map.has('cursor') : !!el.style.cursor
}

/** The pointers drawn by `draw` (a kind at 1x or 2x: a picture's url, '' none), in the spelling `spell` finds (asked once): each kind's CSS
 * made once and kept; and the setting of them (the game's: below; the tests' with their own drawing) */
export function cursorKit(draw: (kind: CursorKind, scale: number) => string = drawPng, spell: () => ImageSet = imageSetOf) {
  const pics = new Map<string, string>(), css = new Map<CursorKind, string>()
  let set: ImageSet | null = null
  let vars = false
  const picture = (kind: CursorKind, scale: 1 | 2) => {
    const key = `${kind}${scale}`
    let p = pics.get(key)
    if (p === undefined) { p = draw(kind, scale); pics.set(key, p) }
    return p
  }
  const cssOf = (kind: CursorKind) => {
    let v = css.get(kind)
    if (v === undefined) {
      if (set === null) set = spell()
      v = cursorValue(kind, picture(kind, 1), picture(kind, 2), set)
      css.set(kind, v)
    }
    return v
  }
  /** the kind an element's pointer was set to here ('' none, or set over since by other means) */
  const of = (el: HTMLElement | null | undefined): CursorSet => {
    const k = el?.dataset?.cursor
    return k && hasCursor(el) ? (k as CursorSet) : ''
  }
  /** an element's pointer set to a kind ('' back to the browser's): nothing done when it's that already (it's asked on every move) */
  const put = (el: HTMLElement | null | undefined, kind: CursorSet) => {
    if (!el?.style || !el.dataset) return
    if ((el.dataset.cursor ?? '') === kind && hasCursor(el) === (kind !== '')) return
    el.style.cursor = kind === '' ? '' : kind === 'none' ? 'none' : cssOf(kind)
    if (kind) el.dataset.cursor = kind
    else delete el.dataset.cursor
    // (the closed hand as the page's pointer while anything's carried: styles/roasting-tags.css's .is-carrying takes it from here)
    if (!vars && kind && typeof document !== 'undefined') { vars = true; document.documentElement.style.setProperty('--cursor-hold', cssOf('hold')) }
  }
  return { css: cssOf, picture, of, set: put }
}

const KIT = cursorKit()
/** (item 1776) the pointers put up: the game's own pictures, or (GAME_CURSORS off) a kit that draws none, each kind its plain pointer */
const SHOWN = GAME_CURSORS ? KIT : cursorKit(() => '', () => '')
/** an element's pointer set to one of the game's (the canvas's, or the page's body under it), or '' back to the browser's */
export const setCursor = SHOWN.set
/** the kind an element's pointer is set to ('' none) */
export const cursorOf = KIT.of
/** a kind's picture (a PNG's data url, 32 px at 1, 64 at 2): drawn on the page where the pointer itself can't be (strayCat's hand) */
export const cursorPicture = KIT.picture
/** The magnifier over what's only named, nothing to do with it (bar's nameOver, hoverTip's shownOver and whoOver): the page's body's, under
 * any other: it's put up only where there's no other pointer, and the canvas's own (set over whatever's under the pointer) covers it */
export const lookOn = () => { if (GAME_CURSORS && typeof document !== 'undefined' && !cursorOf(document.body)) setCursor(document.body, 'look') }
/** and taken down, if it's still the one up */
export const lookOff = () => { if (GAME_CURSORS && typeof document !== 'undefined' && cursorOf(document.body) === 'look') setCursor(document.body, '') }
