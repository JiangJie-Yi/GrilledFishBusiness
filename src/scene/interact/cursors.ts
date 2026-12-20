// The game's own mouse pointers (item 1672, the owner's 「hover要有專屬的游標，設計一套。供遊戲內觸發使用」, over an off-duty cook whose tag
// promised 「點一下：慰勞或陪伴」 under the browser's plain arrow): one picture for each thing a click does in the shop, drawn as ui/art/glyphs'
// are (the dark ink, a washi fill, at most one colour more), on a grid of 32 units shown 32 CSS px across (no bigger: Chrome won't show a
// pointer over 32 near the page's edge), a thin pale rim outside the ink and a faint shadow under it, so each reads on the night street and on
// a pale wall alike. Only the 3D scene's: the panels keep the browser's own, and so does the editor.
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
const VERMILION = '#c8442c', MOSS = '#5f7d3a', GLASS = '#d3ebf4', WOOD = '#b27b45'
/** the pale rim's width outside the ink (units); the shadow's drop (units, down and right) and how dark it is */
const RIM = 1, DROP = 1, SHADE = 0.3

/** a part of a picture: a path (SVG's, absolute commands only, in the 32-unit grid), filled and/or drawn round in ink (`line` wide; `stroke`
 * another colour). `inner`: a detail within the outline, left out of the rim and the shadow; `cap`: its ends square */
type Part = { d: string; fill?: string; line?: number; stroke?: string; inner?: boolean; cap?: 'butt' | 'round' }
/** a picture: its parts, back to front; its point (the hotspot) in its own units; turned (degrees about cx, cy) and moved as it's drawn */
type Art = { parts: Part[]; hot: [number, number]; turn?: { deg: number; cx: number; cy: number; dx: number; dy: number } }

/** a path's numbers moved: every point p to c + s (p - c), an arc's radii by s (its turn and flags as they were). Absolute commands only */
function scaled(d: string, s: number, cx: number, cy: number) {
  const X = (v: number) => +(cx + s * (v - cx)).toFixed(2), Y = (v: number) => +(cy + s * (v - cy)).toFixed(2)
  let out = '', cmd = '', k = 0
  for (const t of d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? []) {
    if (/[A-Za-z]/.test(t)) { out += t; cmd = t; k = 0; continue }
    const v = +t
    const j = k % 7
    const w = cmd === 'H' ? X(v) : cmd === 'V' ? Y(v) : cmd === 'A' ? (j < 2 ? +(v * s).toFixed(2) : j < 5 ? v : j === 5 ? X(v) : Y(v)) : k % 2 ? Y(v) : X(v)
    out += `${k ? ' ' : ''}${w}`
    k++
  }
  return out
}

// (the open hand: four fingers up off the palm, the thumb out to the left, the lines between the fingers drawn down into it)
const PALM = 'M9.3 19.5V8.4A1.9 1.9 0 0 1 13.1 8.4V6.1A1.9 1.9 0 0 1 16.9 6.1V7.1A1.9 1.9 0 0 1 20.7 7.1V10.35A1.75 1.75 0 0 1 24.2 10.35'
  + 'V22C24.2 26.6 21.6 29.3 17.6 29.3H15.4C12.2 29.3 10.2 27.8 8.8 25.6L4 18.6A1.9 1.9 0 0 1 7.2 16.6Z'
const PALM_LINES = 'M13.1 8.4V15.6M16.9 7.1V15.4M20.7 10.35V15.8'

const ART: Record<CursorKind, Art> = {
  // (a hand, the forefinger up and leaning a little left, the other three curled under it, the thumb out at its side: the point the finger's tip)
  point: {
    parts: [
      { d: 'M9.6 19.6V5.2A2.45 2.45 0 0 1 14.5 5.2V13A2 2 0 0 1 18.5 13V13.6A1.8 1.8 0 0 1 22.1 13.6V14.8A1.6 1.6 0 0 1 25.3 14.8V22'
        + 'C25.3 26.5 23.2 29.2 19 29.2H14C11.3 29.2 9.6 27.6 8.6 25.4L5.2 19.6A1.9 1.9 0 0 1 8.4 17.6Z', fill: WASHI, line: 2 },
      { d: 'M14.5 13V16.8M18.5 13.6V16.4M22.1 14.8V16.6', line: 1.5, inner: true },
    ],
    hot: [12.05, 2.9],
    turn: { deg: -14, cx: 17, cy: 29, dx: 0.6, dy: 0 },
  },
  // (a round speech bubble, its tail out to the top left corner (the point), three dots in it in vermilion)
  talk: {
    parts: [
      { d: 'M3 3Q8.9 4.9 13.2 8.29A11 10 0 1 1 7.53 13.27Q4.5 8.8 3 3Z', fill: WASHI, line: 2 },
      { d: 'M10 17.5A2 2 0 1 1 14 17.5A2 2 0 1 1 10 17.5ZM15.5 17.5A2 2 0 1 1 19.5 17.5A2 2 0 1 1 15.5 17.5ZM21 17.5A2 2 0 1 1 25 17.5A2 2 0 1 1 21 17.5Z',
        fill: VERMILION, inner: true },
    ],
    hot: [3, 3],
  },
  // (the open hand, its point the palm's middle)
  grab: {
    parts: [{ d: PALM, fill: WASHI, line: 2 }, { d: PALM_LINES, line: 1.5, inner: true }],
    hot: [16.5, 20],
  },
  // (the fist closed on what it holds: four knuckles over the folded fingers, the thumb across them)
  hold: {
    parts: [
      { d: 'M7 14.6A2.4 2.4 0 0 1 11.8 14.2A2.4 2.4 0 0 1 16.6 13.8A2.4 2.4 0 0 1 21.4 14.2A2.4 2.4 0 0 1 26.2 15V20.5C26.2 24.2 24.6 26.4 22.4 27.4'
        + 'V29.4H11.8V27.4C8.8 26 7 23.8 7 20.5Z', fill: WASHI, line: 2 },
      { d: 'M11.8 14.2V17M16.6 13.8V16.8M21.4 14.2V17.2', line: 1.5, inner: true },
      { d: 'M7.3 21.3C9 19.2 12.2 18.4 15.8 18.7C17.9 18.9 18.9 20.1 18.4 21.4C18 22.4 16.9 22.7 15.6 22.5C12.9 22.1 10.6 22.6 8.9 24.2Z', fill: WASHI, line: 1.6, inner: true },
    ],
    hot: [16.5, 20],
  },
  // (a magnifier: its glass a pale blue with a glint, on a wooden handle down to the right; the point the glass's middle)
  look: {
    parts: [
      { d: 'M20.2 20.2L26.6 26.6', line: 7.4, cap: 'round' },
      { d: 'M20.2 20.2L26.6 26.6', line: 3.4, stroke: WOOD, inner: true },
      { d: 'M4.6 13A8.4 8.4 0 1 1 21.4 13A8.4 8.4 0 1 1 4.6 13Z', fill: GLASS, line: 2.4 },
      { d: 'M8.1 11.6A5.2 5.2 0 0 1 11.6 8.1', line: 1.6, stroke: WASHI, inner: true },
    ],
    hot: [13, 13],
  },
  // (one going up a stair (item 428, the owner's 「一個人走樓梯的樣子」): four treads rising to the right, and on them one climbing, leaning
  // into it, the back foot on the first, the front on the second; a small moss arrow up over the top tread. The point their head)
  climb: {
    parts: [
      { d: 'M3.5 28.5V24.5H9.5V20.5H15.5V16.5H21.5V12.5H27.5V28.5Z', fill: WASHI, line: 2 },
      { d: 'M10.1 8.5A2.3 2.3 0 1 1 14.7 8.5A2.3 2.3 0 1 1 10.1 8.5Z', fill: INK, line: 0.6 },
      { d: 'M11.2 11.1L9.4 16.9M9.4 16.9L7.9 20.4L6.6 23.8M9.4 16.9L12.2 17.8L13.1 19.6M10.9 12.1L8.1 14.7M10.9 12.1L13.9 13.9', line: 2.1 },
      { d: 'M25.5 1.2L28.6 4.6H26.6V7.2H28.6L25.5 10.6L22.4 7.2H24.4V4.6H22.4Z', fill: MOSS, line: 0.6, stroke: MOSS },
    ],
    hot: [12, 8],
  },
  // (one asleep shaken awake: the open hand smaller, a swing mark either side of it)
  shake: {
    parts: [
      { d: scaled(PALM, 0.78, 16, 17.5), fill: WASHI, line: 2 },
      { d: scaled(PALM_LINES, 0.78, 16, 17.5), line: 1.4, inner: true },
      { d: 'M5 10.5A9 9 0 0 0 5 22.5M27.4 10.5A9 9 0 0 1 27.4 22.5', line: 1.9 },
    ],
    hot: [16, 17],
  },
  // (no: a ring struck through, vermilion on washi)
  no: {
    parts: [
      { d: 'M3.5 16A12.5 12.5 0 1 1 28.5 16A12.5 12.5 0 1 1 3.5 16Z', fill: WASHI, line: 1.6 },
      { d: 'M6.9 16A9.1 9.1 0 1 1 25.1 16A9.1 9.1 0 1 1 6.9 16ZM9.6 9.6L22.4 22.4', line: 3.6, stroke: VERMILION, inner: true },
    ],
    hot: [16, 16],
  },
}
/** the kinds, in the order the sheet shows them */
export const CURSOR_KINDS = Object.keys(ART) as CursorKind[]
/** the plain pointer after each picture, where a picture's not taken */
const FALLBACK: Record<CursorKind, string> = { point: 'pointer', talk: 'pointer', look: 'pointer', grab: 'grab', hold: 'grabbing', no: 'not-allowed',
  climb: 'pointer', shake: 'pointer' }

/** a picture's point in the 32 px it's shown at (turned and moved as it's drawn), whole px */
export function cursorHot(kind: CursorKind): [number, number] {
  const a = ART[kind], [x, y] = a.hot, t = a.turn
  if (!t) return [Math.round(x), Math.round(y)]
  const r = (t.deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), dx = x - t.cx, dy = y - t.cy
  return [Math.round(t.cx + t.dx + dx * c - dy * s), Math.round(t.cy + t.dy + dx * s + dy * c)]
}

/** the picture as SVG, `px` across (the review sheet's, off the page; the canvas below draws the same parts the same way) */
export function cursorSvg(kind: CursorKind, px = 32) {
  const a = ART[kind], t = a.turn
  const turn = t ? ` transform="translate(${t.dx} ${t.dy}) rotate(${t.deg} ${t.cx} ${t.cy})"` : ''
  const outline = (col: string) => a.parts.filter((p) => !p.inner).map((p) => `<path d="${p.d}" fill="${p.fill ? col : 'none'}" stroke="${col}" `
    + `stroke-width="${(p.line ?? 0) + 2 * RIM}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const parts = a.parts.map((p) => `<path d="${p.d}" fill="${p.fill ?? 'none'}"${p.line ? ` stroke="${p.stroke ?? INK}" stroke-width="${p.line}" `
    + `stroke-linecap="${p.cap ?? 'round'}" stroke-linejoin="round"` : ''}/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32">`
    + `<g transform="translate(${DROP} ${DROP})" opacity="${SHADE}"><g${turn}>${outline('#000')}</g></g><g${turn}>${outline(WASHI)}${parts}</g></svg>`
}

/** the picture drawn on a canvas `scale` times 32 px across, as a PNG's data url ('' without a canvas) */
function drawPng(kind: CursorKind, scale: number) {
  if (typeof document === 'undefined') return ''
  const px = 32 * scale, a = ART[kind], t = a.turn
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = px; return c }
  const main = make(), shade = make()
  const g = main.getContext('2d'), h = shade.getContext('2d')
  if (!g || !h) return ''
  const frame = (x: CanvasRenderingContext2D) => {
    x.setTransform(scale, 0, 0, scale, 0, 0)
    if (t) { x.translate(t.dx + t.cx, t.dy + t.cy); x.rotate((t.deg * Math.PI) / 180); x.translate(-t.cx, -t.cy) }
    x.lineCap = 'round'; x.lineJoin = 'round'
  }
  const paths = a.parts.map((p) => new Path2D(p.d))
  const outline = (x: CanvasRenderingContext2D, col: string) => a.parts.forEach((p, i) => {
    if (p.inner) return
    x.fillStyle = col; x.strokeStyle = col
    if (p.fill) x.fill(paths[i])
    x.lineWidth = (p.line ?? 0) + 2 * RIM
    x.stroke(paths[i])
  })
  // (the shadow drawn whole first, then laid under the picture faintly: overlapping parts not darker where they overlap)
  frame(h); outline(h, '#000')
  g.globalAlpha = SHADE; g.drawImage(shade, DROP * scale, DROP * scale); g.globalAlpha = 1
  frame(g); outline(g, WASHI)
  a.parts.forEach((p, i) => {
    if (p.fill) { g.fillStyle = p.fill; g.fill(paths[i]) }
    if (p.line) { g.strokeStyle = p.stroke ?? INK; g.lineWidth = p.line; g.lineCap = p.cap ?? 'round'; g.stroke(paths[i]) }
  })
  return main.toDataURL('image/png')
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
/** an element's pointer set to one of the game's (the canvas's, or the page's body under it), or '' back to the browser's */
export const setCursor = KIT.set
/** the kind an element's pointer is set to ('' none) */
export const cursorOf = KIT.of
/** a kind's picture (a PNG's data url, 32 px at 1, 64 at 2): drawn on the page where the pointer itself can't be (strayCat's hand) */
export const cursorPicture = KIT.picture
/** The magnifier over what's only named, nothing to do with it (bar's nameOver, hoverTip's shownOver and whoOver): the page's body's, under
 * any other: it's put up only where there's no other pointer, and the canvas's own (set over whatever's under the pointer) covers it */
export const lookOn = () => { if (typeof document !== 'undefined' && !cursorOf(document.body)) setCursor(document.body, 'look') }
/** and taken down, if it's still the one up */
export const lookOff = () => { if (typeof document !== 'undefined' && cursorOf(document.body) === 'look') setCursor(document.body, '') }
