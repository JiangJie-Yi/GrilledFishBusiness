// (item 1879, the owner's 「點開寶箱會打開介面，有格子的那種」; item 1979, his 「這邊要叫藏寶箱…請參考Diablo的道具格式」) The treasure chest under the beckoning
// cats, opened by a click on it (shops/grill/guestbar/catHoard): the chest itself seen into from above (blender/treasures.py's), its lining sewn in
// squares, and each thing lying on as many of them as it takes. Taken hold of and laid somewhere else (green where it goes, red where it doesn't, on
// another the two change places), all laid out again at a press; pointed at, its card says what it is and who gave it; clicked, it's taken out and seen
// large, those with a voice heard. What it hasn't got is only in the album (圖鑑), a mount left for each and how it's come by.
import { memo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { tl, type Lang } from '@/data/i18n'
import { GRADES, TREASURE_BY, TREASURES, type TreasureId } from '@/data/treasures'
import { laid, LUCK, TREASURE_COLS, TREASURE_ROWS, type Got, type Spot, type TreasureBooks } from '@/game/play/treasures'
import { Glyph } from '@/ui/art/GameIcons'
import { TreasurePic } from '@/ui/art/TreasurePic'
import { CHEST_PIC } from '@/ui/art/treasureSheet'
import { FitLine } from '@/ui/kit/FitLine'
import { treasureSound, treasureTune, wontFitSound } from '@/ui/kit/treasureSound'
import { layTreasure, shutTreasureBox, tidyTreasures, treasureSeen, useTreasureBox } from '@/ui/kit/treasureStore'
import { farOf, howOf, whence } from '@/ui/kit/treasureWords'
import { tabSound, usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'

/** how far (px) a press goes before it's taken as carrying the thing off */
const DRAG_PX = 5
const box = (id: TreasureId, [x, y]: Spot) => ({ '--x': x, '--y': y, '--w': TREASURE_BY[id].size[0], '--h': TREASURE_BY[id].size[1] }) as CSSProperties

/** a thing's card: its name in its grade's colour, its story, where it's from, what it does */
function Words({ lang, id, got, books }: { lang: Lang; id: TreasureId; got: Got; books: TreasureBooks }) {
  const t = TREASURE_BY[id]
  return (
    <>
      <p className="treasure-name"><FitLine>{tl(lang, ...t.name)}</FitLine><small>{tl(lang, ...GRADES[t.grade])}</small></p>
      <FitLine className="treasure-about">{tl(lang, ...t.about)}</FitLine>
      <FitLine className="treasure-whence">{whence(lang, id, got, books)}</FitLine>
      {t.lucky && <FitLine className="treasure-luck">{tl(lang, `帶來好運：客人多 ${Math.round(LUCK * 100)}%`, `福を招く：お客さん +${Math.round(LUCK * 100)}%`, `Lucky: ${Math.round(LUCK * 100)}% more customers`)}</FitLine>}
    </>
  )
}

export const TreasureBox = memo(function TreasureBox({ lang }: { lang: Lang }) {
  const { open, got, books } = useTreasureBox()
  usePanelSound(open)
  return open ? <Chest lang={lang} got={got} books={books} /> : null
})

function Chest({ lang, got, books }: { lang: Lang; got: Got; books: TreasureBooks }) {
  const [over, setOver] = useState<TreasureId | null>(null), [out, setOut] = useState<TreasureId | null>(null), [album, setAlbum] = useState(false)
  // (one carried: the square its top left corner's nearest, for the green or the red under it; where it's carried to is set on it straight, a pointer's move at a time)
  const [held, setHeld] = useState<{ id: TreasureId; to: Spot } | null>(null)
  const grip = useRef<{ id: TreasureId; el: HTMLElement; x: number; y: number; on: boolean } | null>(null), lining = useRef<HTMLDivElement>(null)
  // (the click that comes after a carrying isn't one)
  const carried = useRef(false)
  const have = TREASURES.filter((t) => t.id in got)
  useEsc(true, shutTreasureBox)
  useEsc(album, () => leaf(false))
  useEsc(out !== null, () => putBack())
  const point = (id: TreasureId | null) => { setOver(id); if (id) treasureSeen(id) }
  const takeOut = (id: TreasureId) => { const { made, tune } = TREASURE_BY[id]; point(id); setOut(id); treasureSound(made, true); if (tune) treasureTune(tune) }
  const putBack = () => { if (out) treasureSound(TREASURE_BY[out].made, false); setOut(null) }
  const leaf = (on: boolean) => { tabSound(); setAlbum(on); setOver(null) }

  /** the square a thing carried `dx`, `dy` px from where it lies is nearest to */
  const nearest = (id: TreasureId, dx: number, dy: number): Spot => {
    const q = lining.current!.getBoundingClientRect().width / TREASURE_COLS, [w, h] = TREASURE_BY[id].size, [x, y] = got[id]!.at!
    return [Math.min(TREASURE_COLS - w, Math.max(0, Math.round(x + dx / q))), Math.min(TREASURE_ROWS - h, Math.max(0, Math.round(y + dy / q)))]
  }
  const grab = (e: PointerEvent<HTMLButtonElement>, id: TreasureId) => {
    if (e.button !== 0) return
    grip.current = { id, el: e.currentTarget, x: e.clientX, y: e.clientY, on: false }
    carried.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const carry = (e: PointerEvent) => {
    const g = grip.current
    if (!g) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (!g.on) {
      if (Math.hypot(dx, dy) < DRAG_PX) return
      g.on = true
      treasureSound(TREASURE_BY[g.id].made, true)
      treasureSeen(g.id)
    }
    g.el.style.translate = `${dx}px ${dy}px`
    const to = nearest(g.id, dx, dy)
    setHeld((h) => (h?.id === g.id && h.to[0] === to[0] && h.to[1] === to[1] ? h : { id: g.id, to }))
  }
  /** let go of: laid there, or, where it doesn't go (or let go of by the browser, not the hand), back where it was */
  const letGo = (e: PointerEvent, dropped: boolean) => {
    const g = grip.current
    grip.current = null
    if (!g?.on) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y, to = nearest(g.id, dx, dy), [x, y] = got[g.id]!.at!
    let there = false
    // (its place and its carrying let go of in the one drawing, so it slides from the hand to its squares)
    flushSync(() => { there = dropped && layTreasure(g.id, to); setHeld(null) })
    g.el.style.translate = ''
    if (there || (to[0] === x && to[1] === y)) treasureSound(TREASURE_BY[g.id].made, false)
    else if (dropped) wontFitSound()
    carried.current = true
  }
  const nudge = (e: KeyboardEvent, id: TreasureId) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!by) return
    e.preventDefault()
    const [x, y] = got[id]!.at!
    treasureSound(TREASURE_BY[id].made, !layTreasure(id, [x + by[0], y + by[1]]))
  }
  const fits = held && laid(got, held.id, held.to)
  // (laid on another, that one goes where this was: shown too)
  const other = fits && have.find((t) => t.id !== held.id && fits[t.id]!.at !== got[t.id]!.at)?.id
  const title = tl(lang, '藏寶箱', '宝箱', 'Treasure Chest')
  const at = over && !held && got[over]?.at, size = over && TREASURE_BY[over].size
  return (
    <div className="reg-manual-veil" onClick={shutTreasureBox} role="presentation">
      <div className="treasure-box" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="treasure-chest" style={{ '--cw': CHEST_PIC.wide, '--ch': CHEST_PIC.high, '--cx': CHEST_PIC.x, '--cy': CHEST_PIC.y, '--pic': `url(${import.meta.env.BASE_URL + CHEST_PIC.file})` } as CSSProperties}>
          <h2><FitLine>{album ? tl(lang, '圖鑑', '図鑑', 'Album') : title}</FitLine></h2>
          <button type="button" className="panel-x" onClick={shutTreasureBox} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
          <div className="treasure-lining" ref={lining}>
            {held && <i className={`treasure-spot ${fits ? 'is-fit' : 'is-not'}`} style={box(held.id, held.to)} />}
            {held && fits && other && <i className="treasure-spot is-back" style={box(other, fits[other]!.at!)} />}
            {have.map(({ id, name, grade }) => (
              <button key={id} type="button" className={`treasure-item is-g${grade}${held?.id === id ? ' is-held' : ''}${got[id]!.fresh ? ' is-new' : ''}`} style={box(id, got[id]!.at ?? [0, 0])} aria-label={tl(lang, ...name)}
                onPointerEnter={() => { if (!grip.current?.on) point(id) }} onPointerLeave={() => { if (!grip.current?.on) setOver(null) }} onFocus={() => point(id)} onBlur={() => setOver(null)}
                onPointerDown={(e) => grab(e, id)} onPointerMove={carry} onPointerUp={(e) => letGo(e, true)} onPointerCancel={(e) => letGo(e, false)} onKeyDown={(e) => nudge(e, id)} onClick={() => { if (!carried.current) takeOut(id); carried.current = false }}>
                <TreasurePic id={id} />
                {got[id]!.fresh && <b className="treasure-new">{tl(lang, '新', '新', 'New')}</b>}
              </button>
            ))}
            {/* (its card under it, or over it where the chest's foot is near; from its left edge, or its right one past the middle) */}
            {at && over && !out && (
              <div className={`treasure-card is-g${TREASURE_BY[over].grade}${at[1] + size![1] > 4 ? ' is-over' : ''}${at[0] > 5 ? ' is-left' : ''}`} style={box(over, at)} role="status"><Words lang={lang} id={over} got={got} books={books} /></div>
            )}
            {out && (
              <button type="button" className={`treasure-out is-g${TREASURE_BY[out].grade}`} style={box(out, [0, 0])} onClick={putBack} aria-label={tl(lang, '放回去', '戻す', 'Put it back')}>
                <TreasurePic id={out} />
                <span className="treasure-out-words"><Words lang={lang} id={out} got={got} books={books} /></span>
              </button>
            )}
            {album && <Album lang={lang} got={got} books={books} />}
            <i className="treasure-lid" />
          </div>
        </div>
        <nav className="treasure-tags">
          {!album && <button type="button" onClick={() => { tidyTreasures(); tabSound() }}><Glyph id="tidy" size={15} />{tl(lang, '整理', '整理', 'Tidy')}</button>}
          <button type="button" onClick={() => leaf(!album)} aria-pressed={album}><Glyph id={album ? 'box' : 'book'} size={15} />{album ? tl(lang, '回箱子', '箱に戻る', 'Chest') : <>{tl(lang, '圖鑑', '図鑑', 'Album')}<small>{have.length} / {TREASURES.length}</small></>}</button>
        </nav>
      </div>
    </div>
  )
}

/** the album: a mount for each there is, what's been got printed on its own, how the rest are come by told as one's pointed at */
function Album({ lang, got, books }: { lang: Lang; got: Got; books: TreasureBooks }) {
  const [on, setOn] = useState<TreasureId | null>(null), n = TREASURES.filter((t) => t.id in got).length
  const t = on && TREASURE_BY[on]
  return (
    <div className="treasure-album" onPointerLeave={() => setOn(null)}>
      <ul>
        {TREASURES.map(({ id, size: [w, h], name, grade }) => (
          <li key={id}>
            <button type="button" className={id in got ? `is-g${grade}` : 'is-missing'} aria-label={id in got ? tl(lang, ...name) : howOf(lang, id, books)} style={{ '--fit': Math.max(w, h) } as CSSProperties} onPointerEnter={() => setOn(id)} onFocus={() => setOn(id)}>
              {id in got && <TreasurePic id={id} />}
            </button>
          </li>
        ))}
      </ul>
      <footer aria-live="polite">
        {!t ? <><FitLine className="treasure-name">{tl(lang, `收到 ${n} 件，還有 ${TREASURES.length - n} 件`, `${n} 点、あと ${TREASURES.length - n} 点`, `${n} found, ${TREASURES.length - n} to come`)}</FitLine><FitLine className="treasure-about">{tl(lang, '指著空格，看怎麼得到', '空きを指すと手に入れ方', 'Point at an empty mount for how to get it')}</FitLine></>
          : t.id in got ? <><FitLine className="treasure-name">{tl(lang, ...t.name)}</FitLine><FitLine className="treasure-about">{whence(lang, t.id, got, books)}</FitLine></>
          : <><FitLine className="treasure-name">{tl(lang, '還沒有', 'まだない', 'Not yet')}{farOf(lang, t.id, books) && <small>{farOf(lang, t.id, books)}</small>}</FitLine><FitLine className="treasure-about">{howOf(lang, t.id, books)}</FitLine></>}
      </footer>
    </div>
  )
}
