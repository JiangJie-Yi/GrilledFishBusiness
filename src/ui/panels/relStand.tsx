// (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情…三角關係…處不來」) How two of them stand, drawn on the relations chart (Relations): each stage its own colour and its own mark at its line's middle,
// a heart filled further the further along the road they are, broken at odds; two hearts for three of them in it, a bolt for two who've had words, a house left for the one about to move out.
// What each is called and says of itself is game/staff/heartSay's.
import type { Stand } from '@/game/staff/heartSay'
import { GLYPHS, type GlyphId } from '@/ui/art/glyphs'

/** its line: the colour, how thick, broken or not; the mark on it, the heart as full as (0..4 of the road) or a sign on a disc. Those not here are plain lines, by their bond */
export type StandLook = { ink: string; w: number; dash?: string; heart?: 1 | 2 | 3 | 4; sign?: GlyphId }
export const STAND_LOOK: Readonly<Partial<Record<Stand, StandLook>>> = {
  warm: { ink: '#a8913c', w: 2, heart: 1 }, tease: { ink: '#dd8431', w: 2.4, heart: 2 }, spark: { ink: '#e07fa6', w: 2.8, heart: 3 }, dating: { ink: '#cc4a6d', w: 3.4, heart: 4 }, companion: { ink: '#cc4a6d', w: 3.4, heart: 4 },
  spat: { ink: '#cc4a6d', w: 2, dash: '6 4', sign: 'heartBreak' }, ex: { ink: '#9a837c', w: 1.6, dash: '2 4', sign: 'heartBreak' },
  three: { ink: '#8d5fb8', w: 3, sign: 'bonds' }, row: { ink: '#c4432e', w: 2.4, dash: '7 3', sign: 'bolt' }, omen: { ink: '#c4432e', w: 3.2, dash: '7 3', sign: 'moveOut' },
}
/** the most telling of them first (of several, those listed) */
export const STAND_ORDER: readonly Stand[] = ['three', 'omen', 'row', 'spat', 'dating', 'companion', 'spark', 'tease', 'ex', 'warm']

/** the heart's lower part, as full as each stage has it (the glyph's own 16 box) */
const FULL: Readonly<Record<1 | 2 | 3 | 4, string>> = {
  1: 'M8 14.2 5.2 11.45H10.8Z', 2: 'M8 14.2 2.3 8.6H13.7Z', 3: 'M8 14.2 2.3 8.6A3.63 3.63 0 0 1 1.52 6.35H14.48A3.63 3.63 0 0 1 13.7 8.6Z', 4: GLYPHS.heart[0].d,
}
/** the mark, centred on the point */
export const standMark = (x: number, y: number, k: StandLook) => k.heart ? (
  <g transform={`translate(${x - 8.8} ${y - 9.8}) scale(1.1)`} className="rel-stand" style={{ color: k.ink }}>
    <path d={GLYPHS.heart[0].d} className="rel-stand-shell" /><path d={FULL[k.heart]} fill="currentColor" />
  </g>
) : (
  <g transform={`translate(${x} ${y})`} className="rel-stand" style={{ color: k.ink }}>
    <circle r="8.4" fill="currentColor" className="rel-stand-disc" />
    <g transform="translate(-5.4 -5.4) scale(0.675)">
      {GLYPHS[k.sign!].map((p, i) => <path key={i} d={p.d} fillRule={p.eo ? 'evenodd' : undefined} className={p.stroke ? 'rel-stand-line' : 'rel-stand-fill'} strokeWidth={p.stroke ? p.stroke * 1.2 : undefined} />)}
    </g>
  </g>
)

type Dot = { x: number; y: number }
/** what a mark keeps clear of, each with how far from it: the faces (`face` across) and the number under each, how each gets on with the one picked, the houses of those living in, the owner's
 * scoldings on his lines to them; he in the `mid`dle, his house by him, no number */
export const keepOff = (mid: Dot, face: number, faces: readonly Dot[], homes: readonly Dot[] = [], scolded: readonly Dot[] = []) => [
  { ...mid, r: face / 2 + 9 }, ...faces.flatMap((s) => [{ ...s, r: face / 2 + 9 }, { x: s.x, y: s.y + face * 0.54, r: 19 }, { x: s.x + face * 0.52, y: s.y + face * 0.2, r: 16 }]),
  ...[mid, ...homes].map((s) => ({ x: s.x + face * 0.62, y: s.y - face * 0.62, r: 16 })), ...scolded.map((s) => ({ x: s.x + (mid.x - s.x) * 0.36, y: s.y + (mid.y - s.y) * 0.36, r: 17 })),
]
/** how far along a line its mark may sit: the middle first, then either side of it */
const ALONG = [0.5, 0.42, 0.58, 0.35, 0.65, 0.29, 0.71] as const
/** where each line's mark goes: at its middle, or as near it as it's clear of the faces and of the marks set before it (`off`, each with how far to keep from it); no such place on it (two next
 * to one another on the ring, or with a face right between them): the line bowed in toward the chart's middle (`mid`) till there's one, `q` the point it's bowed by */
export function placeMarks(lines: readonly { a: Dot; b: Dot }[], off: readonly (Dot & { r: number })[], mid: Dot, gap = 19): (Dot & { q?: Dot })[] {
  const set: (Dot & { q?: Dot })[] = []
  const freeAt = (p: Dot) => {
    let free = Infinity
    for (const o of off) free = Math.min(free, Math.hypot(p.x - o.x, p.y - o.y) - o.r)
    for (const m of set) free = Math.min(free, Math.hypot(p.x - m.x, p.y - m.y) - gap)
    return free
  }
  for (const { a, b } of lines) {
    const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, away = Math.hypot(mid.x - c.x, mid.y - c.y)
    let best: Dot & { q?: Dot } = c, room = -Infinity
    const take = (p: Dot & { q?: Dot }) => { const free = freeAt(p); if (free > room) { room = free; best = p } return free >= 0 }
    let done = ALONG.some((t) => take({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }))
    // (an owner's line starts at the chart's middle: never bowed)
    const his = Math.min(Math.hypot(a.x - mid.x, a.y - mid.y), Math.hypot(b.x - mid.x, b.y - mid.y)) < 1
    for (let d = 6; !done && !his && d <= Math.min(BOW_MOST, away - 30); d += 3) {
      const p = { x: c.x + ((mid.x - c.x) * d) / away, y: c.y + ((mid.y - c.y) * d) / away }
      done = take({ ...p, q: { x: 2 * p.x - c.x, y: 2 * p.y - c.y } })
    }
    set.push(best)
  }
  return set
}
const BOW_MOST = 60
/** the line itself, straight or bowed by `q` */
export const lineOf = (a: Dot, b: Dot, q?: Dot) => `M${a.x} ${a.y}${q ? `Q${q.x} ${q.y} ` : 'L'}${b.x} ${b.y}`
