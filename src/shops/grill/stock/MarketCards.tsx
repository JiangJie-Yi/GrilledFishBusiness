// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食，有機會在市集採買到較划算or特殊的魚種」) The two small cards of his rides to the market: the scooter's (off he goes, or why he can't), by a
// click on it; and the picture he sends from the stalls, beside the shop as it goes on: each good with its hand-written price ticket, how far under usual it is, so many ticked, the rare fish on
// top when there's one; bought as ticked, or left to him. (What's behind them: stock/specialNow, app/domains/market.)
import { memo, type ReactNode } from 'react'
import type { Lang } from '@/data/i18n'
import { DISHES } from '@/data/menu'
import { money } from '@/data/currency'
import { findItem } from '@/data/recipes'
import { ingredientName } from '@/data/storage'
import { marketCards } from '@/data/marketText'
import { SPECIAL_FISH, weightSaid } from '@/data/specialFish'
import { allOf, picksCost, picksRoom, ROOM, spendMost, withGood, withRare, type Picks } from '@/game/stock/marketStalls'
import { MOST } from '@/game/stock/marketTrip'
import { pagesOf } from '@/game/play/fishRubbings'
import { rainAt, weatherOf } from '@/game/world/weather'
import { hhmm } from '@/game/world/clock'
import { FitLine } from '@/ui/kit/FitLine'
import { FoodArt } from '@/ui/art/FoodArt'
import { Glyph } from '@/ui/art/GameIcons'
import { useClock } from '@/ui/kit/clockStore'
import { useEsc } from '@/ui/kit/useEsc'
import { tabSound, usePanelSound } from '@/ui/kit/uiSound'
import { useTrip } from './marketNow'
import { answer, heed, openCard, SPECIAL, today, useSpecial, type Ask } from './specialNow'

const STORE = DISHES[0].id
export const nameOf = (id: string, lang: Lang) => { const it = findItem(DISHES[0], id); return it ? ingredientName(it, lang) : id }

/** a card's head: its title, and its cross */
export function CardHead({ title, children, close, onClose }: { title: string; children?: ReactNode; close: string; onClose: () => void }) {
  return <header><b>{title}</b>{children}<button type="button" className="panel-x" onClick={onClose} aria-label={close} /></header>
}

function Photo({ ask, lang, stock }: { ask: Ask; lang: Lang; stock: Readonly<Record<string, number>> }) {
  const w = marketCards(lang), { offer, picks, cash } = ask, cost = picksCost(offer, picks), room = picksRoom(offer, picks), rare = offer.special
  const at = useClock((c) => c.day * 1440 + Math.floor(c.minute)), left = Math.max(0, Math.min(1, (ask.until - at) / Math.max(1, ask.until - ask.at)))
  const put = (p: Picks) => { if (p !== picks) { tabSound(); heed(p) } }
  const every = allOf(offer, cash), all = picksRoom(offer, every) === room && every.special === picks.special
  return (
    <section className="mkt-card mkt-photo" aria-label={w.photo} onPointerEnter={() => heed()}>
      <CardHead title={w.photo} close={w.close} onClose={() => answer('later')} />
      <i className="mkt-time" aria-hidden="true"><s style={{ width: `${left * 100}%` }} /></i>
      {rare && (
        <button type="button" className={`mkt-rare${picks.special ? ' is-on' : ''}`} aria-pressed={picks.special} onClick={() => put(withRare(offer, picks, !picks.special, cash))}
          disabled={!picks.special && withRare(offer, picks, true, cash) === picks} title={!picks.special && withRare(offer, picks, true, cash) === picks ? w.dear : SPECIAL_FISH[rare.id].about[lang]}>
          <span className="mkt-stamp">{w.rare}</span>
          <FoodArt id={rare.id} store={STORE} size={112} band />
          <span className="mkt-what"><b><FitLine min={11}>{SPECIAL_FISH[rare.id].name[lang]}</FitLine></b><small><FitLine min={10}>{w.whole(weightSaid(rare.kg), rare.n)}</FitLine></small></span>
          <span className="mkt-price"><b>{money(rare.price)}</b><small>{picks.special ? <><Glyph id="check" size={11} />{w.taken}</> : w.take}</small></span>
        </button>
      )}
      <ul>
        {offer.stalls.map((s) => {
          const n = picks.goods[s.id] ?? 0
          return (
            <li key={s.id} className={n ? 'is-on' : ''}>
              <FoodArt id={s.id} store={STORE} size={58} band />
              <span className="mkt-what"><b><FitLine min={10}>{nameOf(s.id, lang)}</FitLine></b><small>{w.have(stock[s.id] ?? 0)}</small></span>
              <span className="mkt-price"><b>{money(s.price)}</b><em>{w.off(Math.round(s.off * 100))}</em></span>
              <span className="mkt-step">
                <button type="button" onClick={() => put(withGood(offer, picks, s.id, n - 1, cash))} disabled={!n} aria-label={w.least}><Glyph id="minus" size={12} /></button>
                <b>{n}<small>/{s.n}</small></b>
                <button type="button" onClick={() => put(withGood(offer, picks, s.id, n + 1, cash))} disabled={withGood(offer, picks, s.id, n + 1, cash) === picks} aria-label={w.more}><Glyph id="plus" size={12} /></button>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="mkt-sum"><span>{w.crate} <b>{room}</b>/{ROOM}</span><i><s style={{ width: `${(room / ROOM) * 100}%` }} /></i><b className="money">{money(cost)}</b><small>/ {money(spendMost(cash))}</small></p>
      <footer>
        <button type="button" onClick={() => answer('his')}><FitLine min={10}>{w.his}</FitLine></button>
        <button type="button" onClick={() => put(every)} disabled={all}><FitLine min={10}>{w.all}</FitLine></button>
        <button type="button" className="is-main" onClick={() => answer('these')}><FitLine min={10}>{room ? w.these : w.none}</FitLine></button>
      </footer>
    </section>
  )
}

function Scooter({ lang }: { lang: Lang }) {
  const w = marketCards(lang), trip = useTrip(), minute = useClock((c) => Math.floor(c.minute)), pages = pagesOf(useSpecial((s) => s.kept.book))
  const why = trip.phase !== 'home' ? 'away' : SPECIAL.app?.why() ?? null
  return (
    <section className="mkt-card mkt-scooter" aria-label={w.scooter}>
      <CardHead title={w.scooter} close={w.close} onClose={() => openCard(null)} />
      <button type="button" className="mkt-go" disabled={!!why} onClick={() => { SPECIAL.app?.send(); openCard(null) }}><FitLine min={11}>{w.go}</FitLine></button>
      <p>{why ? w.no(why, rainAt(weatherOf(today()), minute) > 0, hhmm((trip.due + MOST.coming) % 1440)) : w.self}</p>
      <button type="button" className="mkt-book" onClick={() => openCard('book')}><Glyph id="fish" size={14} />{w.book}<b>{pages}/8</b></button>
    </section>
  )
}

export const MarketCards = memo(function MarketCards({ lang, stock }: { lang: Lang; stock: Readonly<Record<string, number>> }) {
  const ask = useSpecial((s) => s.ask), away = useTrip().phase === 'away', scooter = useSpecial((s) => s.card === 'scooter')
  const photo = !!ask && ask.shown > 0 && !ask.shut && away
  usePanelSound(scooter)
  useEsc(scooter, () => openCard(null))
  useEsc(photo, () => answer('later'))
  return (<>
    {photo && <Photo ask={ask} lang={lang} stock={stock} />}
    {scooter && <Scooter lang={lang} />}
  </>)
})
