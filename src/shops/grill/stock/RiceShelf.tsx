// (item 2021, the owner's 「米有不同種類可以選購(圖2)使用，各種米有不同的口感及風味，也用不同的包裝袋；公克數及價錢也得算進去」) The rice's shelf, first in the stock's larder where its one card was: what's grown in
// Osaka on the upper board, what's from next door on the lower with the shop's own bin, each in its own bag over its ticket (how much it holds, what a hundred grams of it is), what it's like,
// what it's best for, how many there are; bought by the bag, ordered as everything else is (stock/onOrder), and one of them the rice that's bought in by itself. The bin's how much there
// is in all and where: what's bought is what's used and what's left, all of it the stock's one number.
import { memo, useMemo } from 'react'
import { money, moneyFine } from '@/data/currency'
import { tl, type Lang } from '@/data/i18n'
import { RICE_KINDS, RICE_SHELVES, type RiceId } from '@/data/rice'
import { riceBestFor, shelfUi } from '@/data/riceText'
import { bagsRoom } from '@/game/money/economy'
import { hundredCost, mainRice, RICE_STOCK, riceGood, riceIn, riceSaid, sackCost } from '@/game/kitchen/riceKinds'
import { coming } from '@/game/stock/deliveries'
import { RiceBinArt, RiceSackArt } from '@/ui/art/RiceSackArt'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { denyShake, spent } from '@/ui/kit/spend'
import { tabSound } from '@/ui/kit/uiSound'
import { binMix, riceWhere, sacksKept, setUsual, useRiceLeft } from '@/shops/grill/kitchen/riceStore'
import { comingSaid, riceBuy, useOrders, withOrders } from './onOrder'

/** researching at the grill: how many rice balls are out to try; one more, one put back */
type Taste = { n: number; add: () => void; back: () => void } | null
export function RiceShelf({ lang, stock, cash, onBuy, taste }: {
  lang: Lang
  /** all the shop's stock; what may be spent on it */
  stock: Record<string, number>; cash: number
  onBuy: (id: string, n: number) => number | 'asked' | void
  taste: Taste
}) {
  useRiceLeft()
  const orders = useOrders(), way = useMemo(() => coming(orders), [orders]), ui = shelfUi(lang)
  const buys = riceBuy(), have = withOrders(stock)[RICE_STOCK] ?? 0
  return (
    <section className="chiller-zone is-ambient rice-shelf" data-id={RICE_STOCK}>
      <h3 className="chiller-zone-head"><span>{ui.title}</span><i>{ui.all(riceSaid(stock[RICE_STOCK] ?? 0))}</i></h3>
      <div role="radiogroup" aria-label={ui.usual}>
        {RICE_SHELVES.map((s) => (
          <div key={s.id} className="rice-board">
            <h4>{s.says[lang]}</h4>
            <ul>
              {s.rices.map((id) => {
                const cost = sackCost(id), room = bagsRoom(id, have, buys.sewn) > 0, due = way[riceGood(id)] ?? 0, { sewn, open } = sacksKept(id)
                return <Bay key={id} lang={lang} id={id} price={money(cost)} each={moneyFine(hundredCost(id))} can={room && cash >= cost} room={room} usual={buys.kind === id}
                  sewn={sewn} open={open} due={due} tip={comingSaid(orders, riceGood(id), due, lang)} onBuy={onBuy} />
              })}
              {s.id === 'near' && <BinBay lang={lang} all={stock[RICE_STOCK] ?? 0} taste={taste} />}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

/** one of them (drawn again only as something of its own changes: not for each bowl dished up, as the bin's is) */
const Bay = memo(function Bay({ lang, id, price, each, can, room, usual, sewn, open, due, tip, onBuy }: {
  lang: Lang; id: RiceId; price: string; each: string; can: boolean; room: boolean; usual: boolean; sewn: number; open: number; due: number; tip: string; onBuy: (id: string, n: number) => number | 'asked' | void
}) {
  const r = RICE_KINDS[id], ui = shelfUi(lang)
  return (
    <li className={usual ? 'is-usual' : undefined}>
      <span className="rice-stand"><RiceSackArt id={id} /></span>
      <span className="rice-ticket"><b>{r.kg} kg</b><FitLine min={8}>{`100 g ${each}`}</FitLine></span>
      <FitLine className="rice-name" min={10}>{r[lang]}</FitLine>
      <FitLine className="rice-from" min={8}>{r.from[lang]}</FitLine>
      <FitLine min={9}>{r.about[lang]}</FitLine>
      <span className="rice-best" title={ui.best(id)}><Glyph id="bowl" size={12} /><FitLine min={8}>{riceBestFor(id, lang)}</FitLine></span>
      <FitLine className={sewn || open || due ? 'rice-have' : 'rice-have is-none'} min={8}>{ui.have(sewn, open)}{due > 0 && <em title={tip}>+{due}</em>}</FitLine>
      <button type="button" className={`chiller-btn chiller-fill${can ? '' : ' is-off'}`} aria-disabled={!can} title={room ? ui.buyTip(id, price) : ui.full} onClick={(e) => spent(e, can && onBuy(riceGood(id), 1))}>
        <FitLine min={9}>{`${ui.buy} ${price}`}</FitLine>
      </button>
      <label title={ui.usualTip}><input type="radio" name="rice-usual" checked={usual} onChange={() => { setUsual(id); tabSound() }} /><FitLine min={8}>{ui.usual}</FitLine></label>
    </li>
  )
})

/** the bin: which rice there's most of in it, and where the rest is; researching, a click takes a rice ball out of it to try, a right click puts one back */
function BinBay({ lang, all, taste }: { lang: Lang; all: number; taste: Taste }) {
  const ui = shelfUi(lang), at = riceWhere(), out = Math.max(0, all - at.sewn - at.open - at.bin), main = RICE_KINDS[mainRice(binMix())]
  const rows = [['bin', main[lang], at.bin], ['open', ui.open, at.open], ['sewn', ui.sewn, at.sewn], ['out', ui.out, out]] as const
  const body = (
    <>
      <span className="rice-stand"><RiceBinArt />{!!taste?.n && <b key={taste.n} className="chiller-taken">{tl(lang, '試', '試', 'Try')}×{taste.n}</b>}</span>
      <span className="rice-ticket"><b>{ui.bin}</b><FitLine min={8}>{riceSaid(at.bin)}</FitLine></span>
      <span className="rice-where" aria-hidden="true">{rows.map(([k, , n]) => n > 0 && <i key={k} className={`is-${k}`} style={{ flexGrow: n, ...(k === 'bin' ? { background: main.bag.band } : null) }} />)}</span>
      {rows.map(([k, name, n]) => <span key={k} className="rice-row"><FitLine min={8}>{name}</FitLine><b>{riceSaid(n)}</b></span>)}
      {taste && <span className="chiller-btn">{ui.taste}</span>}
    </>
  )
  return !taste ? <li className="rice-binbay">{body}</li> : (
    <li className={`rice-binbay${taste.n > 0 ? ' is-taken' : ''}`}>
      <button type="button" aria-pressed={taste.n > 0} aria-label={ui.taste} onClick={(e) => (all >= riceIn(RICE_STOCK) ? taste.add() : denyShake(e.currentTarget))}
        onContextMenu={(e) => { e.preventDefault(); taste.back() }}>{body}</button>
    </li>
  )
}
