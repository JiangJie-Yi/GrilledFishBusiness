import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/**
 * A spotlight over the whole page (item 1841, the owner's: "it doesn't glow, and the glow's hardly to be seen; the rest wants darkening"):
 * everything darkened but the one thing to click, a warm gold ring breathing round it and a wave going out from it. It's a layer of its own
 * over every panel, never a class on the thing itself: the shop's switch had an animation of its own that outweighed the old glow's, and
 * never glowed at all. Nothing's in the way of the pointer. The dark stands still (only the ring moves, by transform and opacity, on the
 * compositor), and is put in its place again only on a frame where what it's on has moved.
 *
 * `find`: what's to be lit now, asked for eight times a second (a panel opening or shutting as the player goes): an element, 'all' (all
 * dark, the card over it), or null (no dark at all). `onAt`: told as that changes, and as what's lit moves.
 */
type Props = { find: () => Element | 'all' | null; onAt?: (lit: DOMRect | 'all' | null) => void }

/** the room left round what's lit (px), and the ring's own width outside it */
const PAD = 8, RIM = 4
/** how far out the ring's wave goes (px), how much wider the light starts than it ends up (of the window's longer side), and for how long (ms) */
const WAVE = 30, FROM = 0.34, CLOSE_MS = 420
const EVERY = 120

/** a corner's radius (px, or % of the box) as px, no more than half the box, and the padding's more */
const corner = (css: string, w: number, h: number) => {
  const v = parseFloat(css) || 0
  return Math.min(css.includes('%') ? (v / 100) * Math.min(w, h) : v, Math.min(w, h) / 2) + PAD
}

export function Spotlight({ find, onAt }: Props) {
  const spot = useRef<HTMLDivElement>(null), hole = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null)
  // (asked through a ref: a new `find` with each step doesn't start the loop again)
  const ask = useRef({ find, onAt })
  useEffect(() => { ask.current = { find, onAt } })
  useEffect(() => {
    const el = spot.current, hl = hole.current, rg = ring.current
    if (!el || !hl || !rg) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0, asked = -EVERY, on: Element | 'all' | null = null, next: Element | 'all' | null = null
    // (`since`: when the light started closing in; -1: it's there)
    const box = { x: NaN, y: NaN, w: 0, h: 0, since: -1 }
    const place = (e: Element, now: number) => {
      const b = e.getBoundingClientRect()
      // (gone since it was last looked for: left where it was till the next look)
      if (b.width < 2) return
      const x = b.left - PAD, y = b.top - PAD, w = b.width + 2 * PAD, h = b.height + 2 * PAD
      // (closing in: `out`, how far out of its place the light's edge still is)
      const k = box.since < 0 ? 1 : Math.min(1, (now - box.since) / CLOSE_MS), out = (1 - k * k * (3 - 2 * k)) * FROM * Math.max(innerWidth, innerHeight)
      if (box.since < 0 && Math.abs(x - box.x) < 0.1 && Math.abs(y - box.y) < 0.1 && Math.abs(w - box.w) < 0.1 && Math.abs(h - box.h) < 0.1) return
      const s = getComputedStyle(e)
      const r = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((c) => corner(c, b.width, b.height))
      for (const [p, o] of [[hl, out], [rg, RIM]] as const) {
        p.style.left = `${x - o}px`; p.style.top = `${y - o}px`; p.style.width = `${w + 2 * o}px`; p.style.height = `${h + 2 * o}px`
        p.style.borderRadius = r.map((c) => `${c + o}px`).join(' ')
      }
      if (k === 1) box.since = -1
      if (w !== box.w || h !== box.h) { rg.style.setProperty('--wave-x', `${1 + (2 * WAVE) / w}`); rg.style.setProperty('--wave-y', `${1 + (2 * WAVE) / h}`) }
      box.x = x; box.y = y; box.w = w; box.h = h
      ask.current.onAt?.(b)
    }
    const put = (to: Element | 'all' | null, now: number) => {
      on = to
      el.classList.toggle('is-on', to !== null)
      // (going out, it goes as it was: the light and the dark fade together)
      if (to === null) { ask.current.onAt?.(null); return }
      el.classList.toggle('is-all', to === 'all')
      if (to === 'all') { ask.current.onAt?.('all'); return }
      // (the light closes in on it, for the eye to follow: from the card at the foot of the screen up to a button in the corner)
      box.x = NaN
      box.since = still.matches ? -1 : now
      place(to, now)
      if (!still.matches && box.w) rg.animate([{ opacity: 0, transform: `scale(${1 + 160 / box.w}, ${1 + 160 / box.h})` }, { opacity: 1, transform: 'none' }], { duration: CLOSE_MS, easing: 'ease-in-out' })
    }
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - asked >= EVERY) {
        asked = now
        const to = ask.current.find()
        // (seen twice running before it's moved: something passing over it for a moment doesn't put the light out)
        if (to !== on && to === next) put(to, now)
        next = to
      }
      if (on && on !== 'all') place(on, now)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return createPortal(
    <div ref={spot} className="spot" aria-hidden="true">
      <div ref={hole} className="spot-hole" />
      <div ref={ring} className="spot-ring"><i /><i /></div>
    </div>, document.body)
}
