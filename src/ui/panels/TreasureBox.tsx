// (item 1879, the owner's 「點開寶箱會打開介面，有格子的那種，大概4x3。」) What's kept in the chest under the beckoning cats, opened by a click on it
// (shops/grill/guestbar/catHoard): the chest seen into from above, dark wood bound in iron, four squares by three. What the shop's got lies in
// its square, pointed at named in the lid's strip under them, clicked taken out and seen large; what it hasn't, its shadow, and how to get it.
import { memo, useState } from 'react'
import { money } from '@/data/currency'
import { tl, type Lang } from '@/data/i18n'
import { TREASURES, type TreasureId } from '@/data/treasures'
import { treasureAt } from '@/game/play/treasures'
import { TreasureArt } from '@/ui/art/TreasureArt'
import { FitLine } from '@/ui/kit/FitLine'
import { shutTreasureBox, useTreasureBox } from '@/ui/kit/treasureStore'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'

export const TreasureBox = memo(function TreasureBox({ lang }: { lang: Lang }) {
  const { open, got, books } = useTreasureBox()
  const [over, setOver] = useState<TreasureId | null>(null), [out, setOut] = useState<TreasureId | null>(null)
  const shut = () => { setOut(null); setOver(null); shutTreasureBox() }
  usePanelSound(open)
  useEsc(open, shut)
  useEsc(open && out !== null, () => setOut(null))
  if (!open) return null
  const have = TREASURES.filter((t) => t.id in got).length
  const how = (id: TreasureId) => {
    const t = TREASURES.find((x) => x.id === id)!, { of } = treasureAt(id, books)
    return tl(lang, ...t.how).replace('{n}', id === 'soroban' ? money(of) : of.toLocaleString('en-US'))
  }
  /** how far along: what's counted, not a thing done once */
  const far = (id: TreasureId) => {
    const { n, of } = treasureAt(id, books)
    if (of === 1) return ''
    if (id === 'stars') return books.stars === null ? '' : tl(lang, `現在 ${books.stars.toFixed(1)} 顆星・${books.reviews} 則`, `いま ${books.stars.toFixed(1)}・${books.reviews} 件`, `now ${books.stars.toFixed(1)}, ${books.reviews} reviews`)
    if (id === 'soroban') return tl(lang, `最高 ${money(n)}`, `最高 ${money(n)}`, `best ${money(n)}`)
    return `${n.toLocaleString('en-US')} / ${of.toLocaleString('en-US')}`
  }
  const since = (id: TreasureId) => { const day = got[id]; return typeof day === 'number' ? tl(lang, `第 ${day} 天得到`, `${day} 日目に入手`, `Got on day ${day}`) : '' }
  const t = TREASURES.find((x) => x.id === (out ?? over))
  const title = tl(lang, '千兩箱', '千両箱', 'The treasure chest')
  return (
    <div className="reg-manual-veil" onClick={shut} role="presentation">
      <div className="treasure-box" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <span>{title}</span>
          <small>{have} / {TREASURES.length}</small>
          <button type="button" className="panel-x" onClick={shut} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
        </header>
        <div className="treasure-in">
          <div className="treasure-grid" onPointerLeave={() => setOver(null)}>
            {TREASURES.map((x) => {
              const mine = x.id in got
              return (
                <button key={x.id} type="button" className={mine ? undefined : 'is-missing'} aria-label={mine ? tl(lang, ...x.name) : how(x.id)} aria-disabled={!mine}
                  onPointerEnter={() => setOver(x.id)} onFocus={() => setOver(x.id)} onClick={() => { if (mine) setOut(x.id); else setOver(x.id) }}><TreasureArt id={x.id} /></button>
              )
            })}
          </div>
          {out && (
            <button type="button" className="treasure-out" onClick={() => setOut(null)} aria-label={tl(lang, '放回去', '戻す', 'Put it back')}><TreasureArt id={out} /></button>
          )}
        </div>
        <footer aria-live="polite">
          {!t ? <><FitLine className="treasure-name">{tl(lang, `收著 ${have} 件`, `${have} 点しまってある`, `${have} kept in here`)}</FitLine><FitLine className="treasure-about">{tl(lang, '指著看是什麼，點一下拿起來看', '指すと名前、クリックで手に取る', 'Point to see what it is, click to take it out')}</FitLine></>
            : t.id in got ? <><FitLine className="treasure-name">{tl(lang, ...t.name)}<small>{since(t.id)}</small></FitLine><FitLine className="treasure-about">{tl(lang, ...t.about)}</FitLine></>
            : <><FitLine className="treasure-name">{tl(lang, '還沒有', 'まだない', 'Not yet')}<small>{far(t.id)}</small></FitLine><FitLine className="treasure-about">{how(t.id)}</FitLine></>}
        </footer>
      </div>
    </div>
  )
})
