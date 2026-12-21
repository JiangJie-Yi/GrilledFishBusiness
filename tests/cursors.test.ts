import { describe, expect, it } from 'vitest'
import { cursorHot, cursorKit, cursorParts, cursorSvg, cursorValue, CURSOR_KINDS, OUTLINE, THIN, type CursorKind } from '@/scene/interact/cursors'

// (item 1672, the owner's 「hover要有專屬的游標，設計一套。供遊戲內觸發使用」) the game's own pointers: each kind a picture at 1x and 2x with its
// point inside its 32 px; set on an element by kind, and asked of it by kind, never by its CSS string

/** an element as the kit touches it: its style's cursor, its dataset, and its style map's `has` */
function fakeEl() {
  const style = { cursor: '' }
  return { style, dataset: {} as Record<string, string>, attributeStyleMap: { has: (p: string) => p === 'cursor' && style.cursor !== '' } }
}

/** a point of the 32-unit grid, or a way across it */
type Pt = [number, number]
/** one stretch of a path: its two ends, whether it's straight, the way it goes at each end (a curve's tangents), and an arc's middle */
type Seg = { a: Pt; b: Pt; straight: boolean; da: Pt; db: Pt; mid?: Pt }
/** the way from a to b */
const way = (a: Pt, b: Pt): Pt => [b[0] - a[0], b[1] - a[1]]
const none = (v: Pt) => v[0] === 0 && v[1] === 0
/** the first of these ways that isn't nothing (a curve's tangent at an end whose handle is on it) */
const firstWay = (...vs: Pt[]): Pt => vs.find((v) => !none(v)) ?? [0, 0]
/** whether two ways lie along one line (either way along it) */
const along = (u: Pt, v: Pt) => Math.abs(u[0] * v[1] - u[1] * v[0]) <= 1e-9 * Math.hypot(...u) * Math.hypot(...v)
const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9
/** whether a stretch is a straight run along the grid (across or down), not nothing */
const run = (s: Seg) => s.straight && !none(s.da) && (s.da[0] === 0 || s.da[1] === 0)

/** a circle's arc from a to b, as SVG draws it (a radius too short for its chord stretched to fit it; sweep 1 round the way the angle
 * grows, clockwise on the screen): the way it goes at each end, square to the radius there, and its middle point */
function arcOf(a: Pt, b: Pt, r: number, large: number, sweep: number): Seg {
  const hx = (a[0] - b[0]) / 2, hy = (a[1] - b[1]) / 2, h2 = hx * hx + hy * hy, rr = Math.max(r * r, h2)
  const k = (large === sweep ? -1 : 1) * Math.sqrt((rr - h2) / h2)
  const c: Pt = [(a[0] + b[0]) / 2 + k * hy, (a[1] + b[1]) / 2 - k * hx]
  const round = (p: Pt): Pt => { const [x, y] = way(c, p); return sweep ? [-y, x] : [y, -x] }
  const t0 = Math.atan2(a[1] - c[1], a[0] - c[0])
  let turn = Math.atan2(b[1] - c[1], b[0] - c[0]) - t0
  if (sweep && turn < 0) turn += 2 * Math.PI
  if (!sweep && turn > 0) turn -= 2 * Math.PI
  const t = t0 + turn / 2, R = Math.sqrt(rr)
  return { a, b, straight: false, da: round(a), db: round(b), mid: [c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)] }
}

/** a path's subpaths (absolute M L H V C A Z only, as the art's are), each its stretches in order and whether it's closed */
function walk(d: string) {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)/g) ?? []
  const subs: { segs: Seg[]; closed: boolean }[] = []
  let at = 0, cmd = '', p: Pt = [0, 0], start: Pt = [0, 0]
  const n = () => {
    const v = Number(tokens[at++])
    if (Number.isNaN(v)) throw new Error(`a number wanted in ${d}`)
    return v
  }
  const sub = () => {
    const s = subs[subs.length - 1]
    if (!s) throw new Error(`no M first in ${d}`)
    return s
  }
  const line = (b: Pt) => { sub().segs.push({ a: p, b, straight: true, da: way(p, b), db: way(p, b) }); p = b }
  while (at < tokens.length) {
    if (/[A-Za-z]/.test(tokens[at])) cmd = tokens[at++]
    switch (cmd) {
      case 'M': p = start = [n(), n()]; subs.push({ segs: [], closed: false }); cmd = 'L'; break
      case 'L': line([n(), n()]); break
      case 'H': line([n(), p[1]]); break
      case 'V': line([p[0], n()]); break
      case 'C': {
        const c1: Pt = [n(), n()], c2: Pt = [n(), n()], b: Pt = [n(), n()]
        const da = firstWay(way(p, c1), way(p, c2), way(p, b)), db = firstWay(way(c2, b), way(c1, b), way(p, b))
        sub().segs.push({ a: p, b, straight: false, da, db })
        p = b
        break
      }
      case 'A': {
        const rx = n(), ry = n(), tilt = n(), large = n(), sweep = n(), b: Pt = [n(), n()]
        if (rx !== ry || tilt !== 0) throw new Error(`a circle's arc wanted in ${d}`)
        sub().segs.push(arcOf(p, b, rx, large, sweep))
        p = b
        break
      }
      case 'Z':
        if (p[0] !== start[0] || p[1] !== start[1]) line(start)
        sub().closed = true
        cmd = ''
        break
      default: throw new Error(`${cmd || 'a number'} in ${d}: the art's paths are absolute M L H V C A Z only`)
    }
  }
  return subs
}
/** every subpath of the parts drawn round in the outline's ink or a thin line, with its picture and part's names (for the failures) */
function lined() {
  const out: { who: string; segs: Seg[]; closed: boolean }[] = []
  for (const k of CURSOR_KINDS) cursorParts(k).forEach((p, i) => {
    if (p.line === OUTLINE || p.line === THIN) for (const s of walk(p.d)) out.push({ who: `${k} ${i}`, ...s })
  })
  return out
}

describe('游標（第 1672 項）', () => {
  it('每一種都有自己的圖，指的點在 32 px 裡面', () => {
    expect(CURSOR_KINDS).toEqual(['point', 'talk', 'grab', 'hold', 'look', 'climb', 'shake', 'no'])
    for (const k of CURSOR_KINDS) {
      const [x, y] = cursorHot(k)
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(32)
      expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThan(32)
      expect(cursorSvg(k)).toMatch(/^<svg [^>]*viewBox="0 0 32 32"/)
    }
    // (the pointing hand's point its finger's tip, up near the top; the speech bubble's its tail's end, top left)
    expect(cursorHot('point')[1]).toBeLessThan(6)
    expect(cursorHot('talk')).toEqual([3, 3])
  })

  it('高解析度螢幕用 2x 的圖；瀏覽器不認得 image-set 就只用 1x；沒有圖就用一般的游標', () => {
    expect(cursorValue('grab', 'a1', 'a2', 'image-set')).toBe(`image-set(url("a1") 1x, url("a2") 2x) ${cursorHot('grab').join(' ')}, grab`)
    expect(cursorValue('hold', 'a1', 'a2', '')).toBe(`url("a1") ${cursorHot('hold').join(' ')}, grabbing`)
    expect(cursorValue('no', '', '', 'image-set')).toBe('not-allowed')
    expect(cursorValue('talk', '', '', '')).toBe('pointer')
    // (item 1763: with its 1.5x between)
    expect(cursorValue('grab', 'a1', 'a2', 'image-set', 'a15')).toBe(`image-set(url("a1") 1x, url("a15") 1.5x, url("a2") 2x) ${cursorHot('grab').join(' ')}, grab`)
  })

  it('同一種的圖只畫一次；設上去的是哪一種，問的時候照種類回答', () => {
    const drawn: string[] = []
    const kit = cursorKit((k: CursorKind, s: number) => { drawn.push(`${k}${s}`); return `pic:${k}${s}` }, () => 'image-set')
    const el = fakeEl() as unknown as HTMLElement
    kit.set(el, 'talk')
    kit.set(el, 'talk')
    kit.set(el, 'grab')
    kit.set(el, 'talk')
    // (item 1763: a 1.5x too, for a screen scaled 125 to 150 %)
    expect(drawn.filter((d) => d.startsWith('talk'))).toEqual(['talk1', 'talk2', 'talk1.5'])
    expect(kit.of(el)).toBe('talk')
    expect(el.style.cursor).toContain('pic:talk2')
    kit.set(el, 'none')
    expect(kit.of(el)).toBe('none')
    expect(el.style.cursor).toBe('none')
    kit.set(el, '')
    expect(kit.of(el)).toBe('')
    expect(el.style.cursor).toBe('')
  })

  it('游標被別的方式改掉了，就不再當成自己設的那一種', () => {
    const kit = cursorKit(() => 'pic', () => '')
    const el = fakeEl() as unknown as HTMLElement
    kit.set(el, 'point')
    el.style.cursor = ''
    expect(kit.of(el)).toBe('')
    kit.set(el, 'point')
    expect(kit.of(el)).toBe('point')
  })

  // (item 1747, the owner's 「cursor 鼠標的白邊要清掉，比例要工整且乾淨。」)
  it('沒有白邊、沒有陰影：每一種都只有墨線、和紙底與一個重點色', () => {
    for (const k of CURSOR_KINDS) {
      const svg = cursorSvg(k)
      expect(svg).not.toMatch(/opacity/)
      expect(svg).not.toMatch(/stroke="#000"/)
      // (no part drawn twice under the picture: every path's d is the art's own, once)
      expect(svg.match(/<path /g)?.length).toBe(cursorParts(k).length)
    }
  })

  it('墨線只有兩種粗細：外框 2、裡面的細線 1；指的點落在整數格上', () => {
    expect([OUTLINE, THIN]).toEqual([2, 1])
    for (const k of CURSOR_KINDS) {
      for (const p of cursorParts(k)) if (p.line && !p.stroke) expect([OUTLINE, THIN, 3 + 2 * OUTLINE]).toContain(p.line)
      const [x, y] = cursorHot(k)
      expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true)
    }
    // (the pointing hand's point the top of its forefinger, straight up: no turn any more; item 1763: its finger 11 to 16 across, the ink
    // of its tip from 2 down: the point that top pixel, the finger's middle)
    expect(cursorHot('point')).toEqual([13, 2])
    expect(cursorSvg('point')).not.toMatch(/rotate/)
  })

  // (item 1763, the owner's 「cursor 鼠標的白邊要清掉，比例要工整且乾淨。」 asked again with 「你做的cursor 品質不太OK」: a straight run of the
  // outline or of a thin line off the grid comes out a blurred grey seam at 1x (the outline's 2 on a half unit: 50/100/50 %; a thin line,
  // moved its half pixel, two pixels at 50 % each) in a hand whose other runs are crisp)
  it('外框與細線的每一段直線都落在整數格上（第 1763 項）', () => {
    const off: string[] = []
    for (const { who, segs } of lined()) for (const s of segs) {
      if (!run(s)) continue
      if (s.da[0] === 0 && !Number.isInteger(s.a[0])) off.push(`${who}: down at x ${s.a[0]}`)
      if (s.da[1] === 0 && !Number.isInteger(s.a[1])) off.push(`${who}: across at y ${s.a[1]}`)
    }
    expect(off).toEqual([])
  })

  it('圓頭接上直線不折，圓頭的頂也在整數格上（第 1763 項）', () => {
    const off: string[] = []
    for (const { who, segs, closed } of lined()) segs.forEach((s, j) => {
      const next = segs[j + 1] ?? (closed && segs.length > 1 ? segs[0] : undefined)
      // (a curve out of a straight run, or into one, goes on along it: a kink there is a notch in the ink; back up it, as a knuckle does
      // out of the finger beside it, is the same line)
      if (next && run(s) && !next.straight && !along(s.da, next.da)) off.push(`${who}: a kink at ${next.a}`)
      if (next && !s.straight && run(next) && !along(s.db, next.da)) off.push(`${who}: a kink at ${s.b}`)
      // (a round end on a level chord (a fingertip, a knuckle) or an upright one (the fist's thumb): its far edge on the grid too)
      if (s.mid && s.a[1] === s.b[1] && !whole(s.mid[1])) off.push(`${who}: a round top at y ${s.mid[1]}`)
      if (s.mid && s.a[0] === s.b[0] && !whole(s.mid[0])) off.push(`${who}: a round end at x ${s.mid[0]}`)
    })
    expect(off).toEqual([])
  })

  // (item 428, the owner's 「cursor 需克制化，一個人走樓梯的樣子」; item 1763 had put an arrow in its place)
  it('上下樓梯是一個人走上樓梯：實心的墨色人形，在和紙底與墨線的踏階上，沒有別的顏色（第 428、1763 項）', () => {
    const svg = cursorSvg('climb')
    const ink = svg.match(/stroke="([^"]+)"/)?.[1]
    const colours = new Set([...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]).filter((c) => c !== 'none'))
    expect(colours.size).toBe(2)
    expect(cursorParts('climb').some((p) => p.fill === ink && !p.line)).toBe(true)
  })
})
