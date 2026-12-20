// The game's own mouse pointers (item 1672, the owner's 「hover要有專屬的游標，設計一套。供遊戲內觸發使用」, over an off-duty cook whose tag
// promised 「點一下：慰勞或陪伴」 under the browser's plain arrow): one picture for each thing a click does in the shop, drawn as ui/art/glyphs'
// are (the dark ink, a washi fill, at most one colour more), on a grid of 32 units shown 32 CSS px across (no bigger: Chrome won't show a
// pointer over 32 near the page's edge). Only the 3D scene's: the panels keep the browser's own, and so does the editor.
//
// Item 1747 (the owner's 「cursor 鼠標的白邊要清掉，比例要工整且乾淨。」): no pale rim round the ink any more, and no shadow under it; each
// picture's washi body is what shows it on the night street, its ink edge what shows it on a pale wall. Drawn to one rule: the outline is 2
// units of ink (OUTLINE) on whole units, so its edges fall on whole pixels at 1x and 2x; the lines within it are 1 unit (THIN), on whole
// units too and moved half a pixel at 1x (THIN's odd width on a whole unit would straddle two pixels there); the round ones centred on whole
// units; each about 24 to 27 units of the 32 tall or wide.
//
// Item 1763 (the owner's 「你做的cursor 品質不太OK，且不直覺，請修正，而且有些應該是手卻是放大鏡。」): the hands drawn again as hands, each its
// own path, not one mitten-shaped maker's: fingers 4.5 across and of their own lengths (the middle the longest, the little one short), the
// palm rounded down to the wrist, the thumb set in at the forefinger's root; the pointing hand's other three curled, their knuckles stepping
// down to the right; the fist rounder, its thumb across it; the stair a tile with three treads and a vermilion arrow up them (the little
// climber in it was too small to read at 32). And a 1.5x picture beside the 1x and 2x, for a screen scaled 125 to 150 %.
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

/** a part of a picture: a path (SVG's, absolute commands only, in the 32-unit grid), filled and/or drawn round in ink (`line` wide; `stroke`
 * another colour); `cap`: its ends square */
type Part = { d: string; fill?: string; line?: number; stroke?: string; cap?: 'butt' | 'round' }
/** a picture: its parts, back to front, and its point (the hotspot), whole units */
type Art = { parts: Part[]; hot: [number, number] }

/** whether a part is drawn half a pixel over at 1x: a line THIN wide with nothing filled (on whole units, it'd straddle two pixels) */
const nudged = (p: Part, scale: number) => scale === 1 && p.line === THIN && !p.fill

const ART: Record<CursorKind, Art> = {
  // (the pointing hand: the forefinger straight up, its tip the point; the other three curled under it, their knuckles stepping down to the
  // right; the thumb in along the forefinger's side; the palm rounded down to the wrist)
  point: {
    parts: [
      { d: 'M10.5 17.5V5A2.5 2.5 0 0 1 15.5 5V12.5A2.25 2.25 0 0 1 20 12.75A2.25 2.25 0 0 1 24.5 14A2 2 0 0 1 28.5 15.5V22.5C28.5 26.5 25.5 29.5 21.5 29.5H16C12.5 29.5 10.5 27.5 9 25L5.6 19.6A2.2 2.2 0 0 1 9.4 17.4L10.5 19',
        fill: WASHI, line: OUTLINE },
      { d: 'M15.5 12.5V18M20 12.75V18M24.5 14V18.5', line: THIN },
    ],
    hot: [13, 2],
  },
  // (a round speech bubble (11 round its middle), its tail out to the top left corner (the point), three dots in it in vermilion, 6 apart)
  talk: {
    parts: [
      { d: 'M7.03 12.35L4 4L12.35 7.03A11 11 0 1 1 7.03 12.35Z', fill: WASHI, line: OUTLINE },
      { d: 'M9 17A2 2 0 1 1 13 17A2 2 0 1 1 9 17ZM15 17A2 2 0 1 1 19 17A2 2 0 1 1 15 17ZM21 17A2 2 0 1 1 25 17A2 2 0 1 1 21 17Z', fill: VERMILION },
    ],
    hot: [3, 3],
  },
  // (the open hand: four fingers, the middle the longest, the little finger short, the thumb out to the lower left; its point the palm's middle)
  grab: {
    parts: [
      { d: 'M9.5 17V8A2.25 2.25 0 0 1 14 8V6A2.25 2.25 0 0 1 18.5 6V7A2.25 2.25 0 0 1 23 7V10.5A2 2 0 0 1 27 10.5V22C27 26.4 23.9 29.5 19.5 29.5H16C12.8 29.5 10.9 28 9.3 25.6L4.6 18.6A2.2 2.2 0 0 1 8.2 16Z',
        fill: WASHI, line: OUTLINE },
      { d: 'M14 8V16M18.5 7V16M23 10.5V16', line: THIN },
    ],
    hot: [16, 19],
  },
  // (the hand closed on what it holds: four knuckles in a row over the curled fingers, the thumb across the first two, rounded at the wrist)
  hold: {
    parts: [
      { d: 'M6.5 15V12A2.4 2.4 0 0 1 11.3 12A2.4 2.4 0 0 1 16.1 11.5A2.4 2.4 0 0 1 20.9 12A2.4 2.4 0 0 1 25.7 12.5V22C25.7 26.4 22.6 29.5 18.2 29.5H13.5C9.6 29.5 6.5 26.4 6.5 22.5Z',
        fill: WASHI, line: OUTLINE },
      { d: 'M11.3 12V15.5M16.1 11.5V15.5M20.9 12V15.5', line: THIN },
      { d: 'M6.5 17H17A2.5 2.5 0 0 1 17 22H8', fill: WASHI, line: OUTLINE },
    ],
    hot: [16, 19],
  },
  // (a magnifier: its glass a pale blue with a glint, on a wooden handle down to the right; the point the glass's middle)
  look: {
    parts: [
      { d: 'M19.5 19.5L26.5 26.5', line: 3 + 2 * OUTLINE },
      { d: 'M19.5 19.5L26.5 26.5', line: 3, stroke: WOOD },
      { d: 'M5 13A8 8 0 1 1 21 13A8 8 0 1 1 5 13Z', fill: GLASS, line: OUTLINE },
      { d: 'M8.6 11.2A5 5 0 0 1 11.2 8.6', line: OUTLINE, stroke: WASHI },
    ],
    hot: [13, 13],
  },
  // (the way up or down a stair: a washi tile, three wooden treads rising to the right across it, a vermilion arrow up along them; its point the middle)
  climb: {
    parts: [
      { d: 'M8 4H24A4 4 0 0 1 28 8V24A4 4 0 0 1 24 28H8A4 4 0 0 1 4 24V8A4 4 0 0 1 8 4Z', fill: WASHI },
      { d: 'M4 24H12V19H20V14H28V24A4 4 0 0 1 24 28H8A4 4 0 0 1 4 24Z', fill: WOOD },
      { d: 'M4 24H12V19H20V14H28', line: THIN },
      { d: 'M9 17L19 8M13 8H19V14', line: OUTLINE + 1, stroke: VERMILION },
      { d: 'M8 4H24A4 4 0 0 1 28 8V24A4 4 0 0 1 24 28H8A4 4 0 0 1 4 24V8A4 4 0 0 1 8 4Z', line: OUTLINE },
    ],
    hot: [16, 16],
  },
  // (one asleep shaken awake: the open hand, a vermilion swing mark either side of its fingers)
  shake: {
    parts: [
      { d: 'M10.5 17V9.5A2 2 0 0 1 14.5 9.5V7.5A2 2 0 0 1 18.5 7.5V8.5A2 2 0 0 1 22.5 8.5V11.5A1.8 1.8 0 0 1 26.1 11.5V22C26.1 26.1 23.2 29 19.1 29H16.3C13.4 29 11.6 27.6 10.2 25.4L6 19.2A2 2 0 0 1 9.3 16.8Z',
        fill: WASHI, line: OUTLINE },
      { d: 'M14.5 9.5V16.5M18.5 8.5V16.5M22.5 11.5V16.5', line: THIN },
      { d: 'M4 13A7 7 0 0 1 6.5 6M28 6.5A7 7 0 0 1 29.5 13', line: OUTLINE, stroke: VERMILION },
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
/** the plain pointer after each picture, where a picture's not taken (item 1763: what's only to be read about the plain arrow, never the
 * pointing hand, the owner's 「cursor icon 的放大鏡別亂用」 and 「有些應該是手卻是放大鏡」 both ways: the hand only over what a click does something with) */
const FALLBACK: Record<CursorKind, string> = { point: 'pointer', talk: 'pointer', look: 'default', grab: 'grab', hold: 'grabbing', no: 'not-allowed',
  climb: 'pointer', shake: 'pointer' }
/**
 * Whether the game's own pictures are put up as the pointer (item 1672's set). Item 1776, the owner's 「剛剛看一下遊戲 cursor 整個亂掉」 and
 * 「可以先改回原本的，然後再重新繪製一套新版的來套上，cursor icon 的放大鏡別亂用」: off, the pointers as they were before it, the browser's own
 * (each kind's plain one, FALLBACK: the pointing hand over what a click does something with, the open and closed hand over what's taken up
 * and while it's carried, no entry), and over what's only named nothing at all (the plain arrow: no magnifier). The new set (item 1763) goes
 * on by turning this on again, the magnifier only where there's nothing to do but read. Its pictures are still drawn for the page where the
 * pointer itself can't be (strayCat's hand as it strokes the cat: cursorPicture).
 */
// (item 1763: on again, the new set: each kind seen at the game's own size over what it's put up over (tests/e2e/_cur1763shot.mjs, outside
// git), each thing in every view swept for its kind (tests/e2e/_cur1763.mjs): the hand over what a click takes, opens or does, the magnifier
// only over what's only named)
export const GAME_CURSORS: boolean = true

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

/** the CSS pointer for a kind, given its pictures' urls (1x, 2x, and 1.5x if drawn) and the browser's spelling of image-set: the point after
 * the picture, the plain keyword after that (alone without a picture). (Item 1763: the 1.5x for a screen scaled 125 to 150 % (Windows'
 * usual): the 2x's 64 px squeezed to 40 or 48 came out soft) */
export function cursorValue(kind: CursorKind, one: string, two: string, set: ImageSet, mid = '') {
  const [x, y] = cursorHot(kind), fb = FALLBACK[kind]
  if (!one) return fb
  if (!two || !set) return `url("${one}") ${x} ${y}, ${fb}`
  return `${set}(url("${one}") 1x, ${mid ? `url("${mid}") 1.5x, ` : ''}url("${two}") 2x) ${x} ${y}, ${fb}`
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
  const picture = (kind: CursorKind, scale: 1 | 1.5 | 2) => {
    const key = `${kind}${scale}`
    let p = pics.get(key)
    if (p === undefined) { p = draw(kind, scale); pics.set(key, p) }
    return p
  }
  const cssOf = (kind: CursorKind) => {
    let v = css.get(kind)
    if (v === undefined) {
      if (set === null) set = spell()
      v = cursorValue(kind, picture(kind, 1), picture(kind, 2), set, picture(kind, 1.5))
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
/** a kind's picture (a PNG's data url, 32 px at 1, 48 at 1.5, 64 at 2): drawn on the page where the pointer itself can't be (strayCat's hand) */
export const cursorPicture = KIT.picture
/** The magnifier over what's only named, nothing to do with it (bar's nameOver, hoverTip's shownOver and whoOver): the page's body's, under
 * any other: it's put up only where there's no other pointer, and the canvas's own (set over whatever's under the pointer) covers it */
export const lookOn = () => { if (GAME_CURSORS && typeof document !== 'undefined' && !cursorOf(document.body)) setCursor(document.body, 'look') }
/** and taken down, if it's still the one up */
export const lookOff = () => { if (GAME_CURSORS && typeof document !== 'undefined' && cursorOf(document.body) === 'look') setCursor(document.body, '') }
