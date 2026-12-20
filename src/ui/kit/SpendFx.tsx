import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { COUNT_MS, dropPop, readPops, subscribePops } from './spend'
import { money } from '@/data/currency'

// (item 1737) what's drawn of money paid out (ui/kit/spend): the floats rising out of the buttons, and the cash counting down to what's left

/** the floats, where the buttons were (fixed to the page: put in a panel's own portal) */
export function SpendLayer() {
  const list = useSyncExternalStore(subscribePops, readPops)
  if (!list.length) return null
  return (
    <div className="spend-pops" aria-hidden="true">
      {list.map((p) => (
        <span key={p.id} className="spend-pop" style={{ left: p.x, top: p.y }} onAnimationEnd={() => dropPop(p.id)}>−{money(p.n)}</span>
      ))}
    </div>
  )
}

/** a sum of money that counts to its new figure (spend's COUNT_MS) rather than jumping, flashing red as it goes down; its text written
 * straight in as it counts (not drawn again by React each frame, as ui/hud/CashChip's) */
export function MoneyCount({ value, className }: { value: number; className?: string }) {
  const el = useRef<HTMLElement>(null)
  const shown = useRef(value), was = useRef(value), raf = useRef(0)
  const paint = (v: number) => {
    shown.current = v
    if (el.current) el.current.textContent = `${money(v)}`
  }
  useLayoutEffect(() => { paint(shown.current) })
  useEffect(() => {
    // (from what's shown: a sum come in while it's still counting goes on from there, not back to the last)
    const before = was.current, from = shown.current, to = value
    was.current = value
    if (Math.round(before) === Math.round(to) && Math.round(from) === Math.round(to)) { paint(to); return }
    const e = el.current
    if (e && to < before) { e.classList.remove('is-spent'); void e.offsetWidth; e.classList.add('is-spent') }
    const t0 = performance.now()
    cancelAnimationFrame(raf.current)
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / COUNT_MS), q = 1 - (1 - k) ** 3
      paint(from + (to - from) * q)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <b ref={el} className={className} onAnimationEnd={(ev) => { if (ev.animationName === 'money-spent') ev.currentTarget.classList.remove('is-spent') }} />
}
