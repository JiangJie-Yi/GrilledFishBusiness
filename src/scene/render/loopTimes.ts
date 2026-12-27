import { _roots, type RenderCallback } from '@react-three/fiber'
import { steadyRef } from './steadyLoop'

/**
 * (item 1913) Which of the shop's own workings take a frame's time, for the FPS panel: each useFrame timed, and told by the component it's in. On the dev
 * server only: in a build the components have lost their names. Every frame callback is a ref of its own component's (R3F's useFrame), so it's timed by having
 * the ref hand out one that takes the time as it goes, and put back as it was afterwards; whose it is is asked of React's own tree, only as new ones come.
 */
type Fn = RenderCallback
type Ref = { current: Fn }
type Sub = { ref: Ref }
type Row = { own: Fn; ms: number; name: string }
const rows = new Map<Ref, Row>()

const ask = (ref: Ref) => {
  const row: Row = { own: ref.current, ms: 0, name: '' }
  const timed: Fn = (...a) => { const t = performance.now(); try { row.own(...a) } finally { row.ms += performance.now() - t } }
  Object.defineProperty(ref, 'current', { configurable: true, enumerable: true, get: () => timed, set: (f: Fn) => { row.own = f } })
  rows.set(ref, row)
}
const letGo = (ref: Ref, row: Row) => { Object.defineProperty(ref, 'current', { configurable: true, enumerable: true, writable: true, value: row.own }); rows.delete(ref) }

type Fiber = { type: unknown; memoizedState: unknown; child: Fiber | null; sibling: Fiber | null; return: Fiber | null }
type Hook = { memoizedState: unknown; next: Hook | null }
const nameOf = (t: unknown): string => {
  if (typeof t === 'function') return (t as { displayName?: string }).displayName || t.name
  const o = t as { displayName?: string; type?: unknown; render?: unknown } | null
  return o && typeof o === 'object' ? o.displayName || nameOf(o.type ?? o.render) : ''
}
/** whose the callbacks without a name yet are */
function name() {
  for (const root of _roots.values()) {
    const top = (root.fiber as { current?: Fiber }).current
    for (let f: Fiber | null = top ?? null; f; ) {
      if (typeof f.type === 'function' || (typeof f.type === 'object' && f.type !== null)) {
        for (let h = f.memoizedState as Hook | null; h && typeof h === 'object' && 'next' in h; h = h.next) {
          const row = rows.get(steadyRef(h.memoizedState) ?? (h.memoizedState as Ref))
          if (row && !row.name) row.name = nameOf(f.type) || '?'
        }
      }
      if (f.child) { f = f.child; continue }
      while (f && !f.sibling) f = f.return
      f = f?.sibling ?? null
    }
  }
}

/** all of them timed that are there now (new ones as they come, one no longer there let go of) */
export function timeLoops(subs: readonly Sub[]) {
  const now = new Set(subs.map((s) => s.ref))
  for (const [ref, row] of rows) if (!now.has(ref)) letGo(ref, row)
  let fresh = false
  for (const ref of now) if (!rows.has(ref)) { ask(ref); fresh = true }
  if (fresh) name()
}
export function untimeLoops() { for (const [ref, row] of [...rows]) letGo(ref, row) }
/** the ones that took the most since they were last read, a frame of `frames` on average: whose, how many of them, and how long (ms) */
export function readLoops(frames: number, most: number): { name: string; n: number; ms: number }[] {
  const by = new Map<string, { name: string; n: number; ms: number }>()
  for (const row of rows.values()) {
    const k = row.name || '?', o = by.get(k) ?? { name: k, n: 0, ms: 0 }
    o.n++; o.ms += row.ms / Math.max(1, frames); row.ms = 0
    by.set(k, o)
  }
  return [...by.values()].sort((a, b) => b.ms - a.ms).slice(0, most)
}
