// (item 2021, the owner's 「可以通過觸發來打開米袋…各種米有不同的口感及風味…公克數及價錢也得算進去」) An opened sack's own card, up by a click on it (dining/riceSacks): its bag, which rice it is and
// where it's from, how it eats (five short scales), how much of it is left, what a bowl of it costs, what it's best for, and the player's word that it's the one to go in the bin next.
import { memo, useSyncExternalStore, type CSSProperties } from 'react'
import { moneyFine } from '@/data/currency'
import { tl, type Lang } from '@/data/i18n'
import { BITE_NAMES, BITES, RICE_GRAMS, RICE_KINDS } from '@/data/rice'
import { riceBestFor, SACK_HINTS, sackCardUi } from '@/data/riceText'
import { poursAt } from '@/game/kitchen/riceBin'
import { gramCostOf, hundredCost, riceSaid } from '@/game/kitchen/riceKinds'
import { keep } from '@/game/system/hotKeep'
import { Glyph } from '@/ui/art/GameIcons'
import { RiceSackArt } from '@/ui/art/RiceSackArt'
import { useClock } from '@/ui/kit/clockStore'
import { FitLine } from '@/ui/kit/FitLine'
import { useEsc } from '@/ui/kit/useEsc'
import { usePanelSound } from '@/ui/kit/uiSound'
import { bagBy, bagHas, nextBag, RICE_BIN, riceInBin, sackBusy, sackNext, useSacks, type Bag } from '@/shops/grill/kitchen/riceStore'

const OPEN = keep(import.meta.hot, 'sackCard', { id: 0, subs: new Set<() => void>() })
const set = (id: number) => { OPEN.id = id; OPEN.subs.forEach((f) => f()) }
/** an opened sack's card, brought up */
export const openSackCard = (id: number) => set(id)
const subscribe = (f: () => void) => { OPEN.subs.add(f); return () => { OPEN.subs.delete(f) } }

const FIVE = [1, 2, 3, 4, 5]
/** how much of one thing there is in how it eats, out of five */
const Scale = ({ name, n }: { name: string; n: number }) => (
  <li><FitLine min={9}>{name}</FitLine><span role="img" aria-label={`${n} / 5`}>{FIVE.map((k) => <i key={k} className={k <= n ? 'is-on' : undefined} />)}</span></li>
)
const Figure = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div><FitLine className="sack-label" min={9}>{label}</FitLine><FitLine className="sack-value" min={11}>{value}</FitLine><FitLine className="sack-label" min={9}>{sub}</FitLine></div>
)

function Card({ lang, bag, onClose }: { lang: Lang; bag: Bag; onClose: () => void }) {
  // (what's in the bin as it's scooped out: looked at again each of the clock's minutes)
  useClock((c) => c.day * 1440 + Math.floor(c.minute))
  const r = RICE_KINDS[bag.kind], ui = sackCardUi(lang), next = nextBag(), isNext = next === bag, busy = sackBusy()
  const at = RICE_BIN.held ? poursAt(RICE_BIN.held) : 0, bin = riceInBin()
  const says = bag.at === 'arms' ? SACK_HINTS.busy[lang] : !isNext && next ? ui.after(next.kind) : bin <= at ? ui.soon : ui.when(riceSaid(bin), riceSaid(at))
  return (
    <div className="reg-manual-veil" onClick={onClose} role="presentation">
      <div className="sack-card" role="dialog" aria-label={r[lang]} style={{ '--band': r.bag.band } as CSSProperties} onClick={(e) => e.stopPropagation()}>
        <header>
          <b>{r[lang]}</b><FitLine min={9}>{lang === 'ja' ? r.from.ja : `${r.ja}${lang === 'en' ? ', ' : '・'}${r.from[lang]}`}</FitLine>
          <button type="button" className="panel-x" onClick={onClose} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
        </header>
        <div className="sack-bites">
          <RiceSackArt id={bag.kind} open />
          <div><FitLine className="sack-about" min={11}>{r.about[lang]}</FitLine><ul>{BITES.map((b) => <Scale key={b} name={BITE_NAMES[b][lang]} n={r.bite[b]} />)}</ul></div>
        </div>
        <span className="sack-left" aria-hidden="true"><i style={{ width: `${(bag.full * 100).toFixed(1)}%` }} /></span>
        <div className="sack-figures">
          <Figure label={ui.left} value={riceSaid(bagHas(bag))} sub={ui.of(r.kg)} />
          <Figure label={ui.bowl(RICE_GRAMS.Rice)} value={moneyFine(gramCostOf(bag.kind) * RICE_GRAMS.Rice)} sub={`100 g ${moneyFine(hundredCost(bag.kind))}`} />
          <Figure label={ui.best} value={riceBestFor(bag.kind, lang)} />
        </div>
        <footer>
          {isNext ? <b className="sack-next is-next"><Glyph id="check" size={13} />{ui.isNext}</b>
            : <button type="button" className="sack-next" disabled={busy} onClick={() => sackNext(bag)}><Glyph id="arrowR" size={13} />{ui.next}</button>}
          <FitLine min={9}>{says}</FitLine>
        </footer>
      </div>
    </div>
  )
}

export const SackCard = memo(function SackCard({ lang }: { lang: Lang }) {
  const id = useSyncExternalStore(subscribe, () => OPEN.id)
  useSacks()
  // (poured out to the last grain while it's looked at: gone, and its card with it)
  const bag = id ? bagBy(id) : null, isOpen = !!bag && bag.at !== 'pile'
  usePanelSound(isOpen)
  useEsc(isOpen, () => set(0))
  return isOpen ? <Card lang={lang} bag={bag} onClose={() => set(0)} /> : null
})
