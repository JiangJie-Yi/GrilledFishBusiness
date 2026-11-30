import { memo, useMemo, useState, type CSSProperties } from 'react'
import { typeTimes } from '@/game/world/speechPace'

/**
 * (item 1088, the owner's 「一個字一個字出來，取決於說話速度」) a line in a bubble said a character at a time (game/world/speechPace's
 * typeTimes, at the speaker's `pace`): each character its own span, hidden till its moment (the CSS's say-type, as long as its `--d`), the
 * whole line laid out from the start, so the bubble's its full size at once and nothing in it moves as they come; no timers, nothing drawn
 * again. `since`: how far into the line it already is as it's first shown (a word put up a moment before its bubble was)
 */
export const Typed = memo(function Typed({ text, pace = 1, since = 0 }: { text: string; pace?: number; since?: number }) {
  const [from] = useState(since)
  const chars = useMemo(() => {
    const { at } = typeTimes(text, pace)
    return Array.from(text, (c, i) => [c, Math.max(0, at[i] - from)] as const)
  }, [text, pace, from])
  return <span className="say-typed">{chars.map(([c, d], i) => <span key={i} style={d > 0 ? ({ '--d': `${d}ms` } as CSSProperties) : undefined}>{c}</span>)}</span>
})
