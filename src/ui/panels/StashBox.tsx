// (item 2013, taken out of ui/panels/TreasureBox as the safe upstairs came to be opened the same way: the owner's 「保險箱要做的跟藏寶箱一樣」) A box seen into from
// above, its lining sewn in squares, each thing lying on as many of them as it takes: the treasure chest's and the safe's one panel, the picture of
// the box and what lies in it theirs. Taken hold of and laid somewhere else (green where it goes, red where it doesn't, on another the two change
// places); pointed at, its card says what it is; clicked, it's taken out and seen large.
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { tl, type Lang } from '@/data/i18n'
import type { Treasure } from '@/data/treasures'
import { STASH_COLS, STASH_ROWS, type Size, type Spot } from '@/game/play/stash'
import { FitLine } from '@/ui/kit/FitLine'
import { treasureSound, wontFitSound } from '@/ui/kit/treasureSound'
import { useEsc } from '@/ui/kit/useEsc'

/** how far (px) a press goes before it's taken as carrying the thing off */
const DRAG_PX = 5
/** one lying in it: its card's words (`words`) and its picture (.treasure-pic, `size` squares), its grade's colour, what it's made of (heard as it's
 * taken up and laid down); `n`: how many of it lie together, on its corner; `fresh`: not looked at yet */
export interface StashThing<K extends string> { id: K; name: string; grade: 0 | 1 | 2; size: Size; at: Spot; made: Treasure['made']; pic: ReactNode; words: ReactNode; n?: string; fresh?: boolean }
/** the box's own picture: so many of its squares wide and high, its lining's top left at x, y */
export interface StashPic { readonly file: string; readonly wide: number; readonly high: number; readonly x: number; readonly y: number }

const box = ([w, h]: Size, [x, y]: Spot) => ({ '--x': x, '--y': y, '--w': w, '--h': h }) as CSSProperties

export function StashBox<K extends string>({ lang, title, name = title, pic, things, onShut, would, lay, onSeen, onOut, cover, onCoverShut, tags, children }: {
  lang: Lang
  /** what it's called, and what's on its plate, where that's something else (the album's) */
  title: string; name?: string
  pic: StashPic; things: readonly StashThing<K>[]; onShut: () => void
  /** where they'd all lie with one laid there (null: it doesn't go), and that done (whether it went) */
  would: (id: K, at: Spot) => Partial<Record<K, { at?: Spot }>> | null; lay: (id: K, at: Spot) => boolean
  /** one looked at; one taken out */
  onSeen?: (id: K) => void; onOut?: (id: K) => void
  /** laid over the lining (the album), and that taken off again */
  cover?: ReactNode; onCoverShut?: () => void
  /** what hangs from its foot; what else is on its lining */
  tags: ReactNode; children?: ReactNode
}) {
  const [over, setOver] = useState<K | null>(null), [out, setOut] = useState<K | null>(null)
  // (one carried: the square its top left corner's nearest, for the green or the red under it; where it's carried to is set on it straight, a pointer's move at a time)
  const [held, setHeld] = useState<{ id: K; to: Spot } | null>(null)
  const grip = useRef<{ t: StashThing<K>; el: HTMLElement; x: number; y: number; on: boolean } | null>(null), lining = useRef<HTMLDivElement>(null)
  // (the click that comes after a carrying isn't one)
  const carried = useRef(false)
  const of = (id: K | null) => things.find((t) => t.id === id)
  const point = (id: K) => { setOver(id); onSeen?.(id) }
  const takeOut = (t: StashThing<K>) => { point(t.id); setOut(t.id); treasureSound(t.made, true); onOut?.(t.id) }
  const taken = of(out)
  const putBack = () => { if (taken) treasureSound(taken.made, false); setOut(null) }
  useEsc(true, onShut)
  useEsc(!!cover, () => onCoverShut?.())
  useEsc(!!taken, putBack)

  /** the square a thing carried `dx`, `dy` px from where it lies is nearest to */
  const nearest = ({ size: [w, h], at: [x, y] }: StashThing<K>, dx: number, dy: number): Spot => {
    const q = lining.current!.getBoundingClientRect().width / STASH_COLS
    return [Math.min(STASH_COLS - w, Math.max(0, Math.round(x + dx / q))), Math.min(STASH_ROWS - h, Math.max(0, Math.round(y + dy / q)))]
  }
  const grab = (e: PointerEvent<HTMLButtonElement>, t: StashThing<K>) => {
    if (e.button !== 0) return
    grip.current = { t, el: e.currentTarget, x: e.clientX, y: e.clientY, on: false }
    carried.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const carry = (e: PointerEvent) => {
    const g = grip.current
    if (!g) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y, { id } = g.t
    if (!g.on) {
      if (Math.hypot(dx, dy) < DRAG_PX) return
      g.on = true
      treasureSound(g.t.made, true)
      onSeen?.(id)
    }
    g.el.style.translate = `${dx}px ${dy}px`
    const to = nearest(g.t, dx, dy)
    setHeld((h) => (h?.id === id && h.to[0] === to[0] && h.to[1] === to[1] ? h : { id, to }))
  }
  /** let go of: laid there, or, where it doesn't go (or let go of by the browser, not the hand), back where it was */
  const letGo = (e: PointerEvent, dropped: boolean) => {
    const g = grip.current
    grip.current = null
    if (!g?.on) return
    const to = nearest(g.t, e.clientX - g.x, e.clientY - g.y), [x, y] = g.t.at
    let there = false
    // (its place and its carrying let go of in the one drawing, so it slides from the hand to its squares)
    flushSync(() => { there = dropped && lay(g.t.id, to); setHeld(null) })
    g.el.style.translate = ''
    if (there || (to[0] === x && to[1] === y)) treasureSound(g.t.made, false)
    else if (dropped) wontFitSound()
    carried.current = true
  }
  const nudge = (e: KeyboardEvent, { id, at: [x, y], made }: StashThing<K>) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!by) return
    e.preventDefault()
    treasureSound(made, !lay(id, [x + by[0], y + by[1]]))
  }
  const fits = held && would(held.id, held.to), up = of(held?.id ?? null)
  // (laid on another, that one goes where this was: shown too)
  const other = fits && things.find((t) => t.id !== held.id && fits[t.id] && fits[t.id]!.at !== t.at)
  const told = !held && !taken && !cover ? of(over) : undefined
  return (
    <div className="reg-manual-veil" onClick={onShut} role="presentation">
      <div className="treasure-box" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="treasure-chest" style={{ '--cw': pic.wide, '--ch': pic.high, '--cx': pic.x, '--cy': pic.y, '--pic': `url(${import.meta.env.BASE_URL + pic.file})` } as CSSProperties}>
          <h2><FitLine>{name}</FitLine></h2>
          <button type="button" className="panel-x" onClick={onShut} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
          <div className="treasure-lining" ref={lining}>
            {children}
            {held && up && <i className={`treasure-spot ${fits ? 'is-fit' : 'is-not'}`} style={box(up.size, held.to)} />}
            {other && <i className="treasure-spot is-back" style={box(other.size, fits![other.id]!.at!)} />}
            {things.map((t) => (
              <button key={t.id} type="button" className={`treasure-item is-g${t.grade}${held?.id === t.id ? ' is-held' : ''}${t.fresh ? ' is-new' : ''}`} style={box(t.size, t.at)} aria-label={t.n ? `${t.name} ${t.n}` : t.name}
                onPointerEnter={() => { if (!grip.current?.on) point(t.id) }} onPointerLeave={() => { if (!grip.current?.on) setOver(null) }} onFocus={() => point(t.id)} onBlur={() => setOver(null)}
                onPointerDown={(e) => grab(e, t)} onPointerMove={carry} onPointerUp={(e) => letGo(e, true)} onPointerCancel={(e) => letGo(e, false)} onKeyDown={(e) => nudge(e, t)} onClick={() => { if (!carried.current) takeOut(t); carried.current = false }}>
                {t.pic}
                {t.fresh && <b className="treasure-new">{tl(lang, '新', '新', 'New')}</b>}
                {t.n && <b className="treasure-n">{t.n}</b>}
              </button>
            ))}
            {/* (its card under it, or over it where the box's foot is near; from its left edge, or its right one past the middle) */}
            {told && (
              <div className={`treasure-card is-g${told.grade}${told.at[1] + told.size[1] > 4 ? ' is-over' : ''}${told.at[0] > 5 ? ' is-left' : ''}`} style={box(told.size, told.at)} role="status">{told.words}</div>
            )}
            {taken && (
              <button type="button" className={`treasure-out is-g${taken.grade}`} style={box(taken.size, [0, 0])} onClick={putBack} aria-label={tl(lang, '放回去', '戻す', 'Put it back')}>
                {taken.pic}
                <span className="treasure-out-words">{taken.words}</span>
              </button>
            )}
            {cover}
            <i className="treasure-lid" />
          </div>
        </div>
        <nav className="treasure-tags">{tags}</nav>
      </div>
    </div>
  )
}
