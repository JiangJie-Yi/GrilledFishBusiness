// (item 1973, the owner's 「統一查看一下有哪些是耗材，但沒被編入列」) The stock's supplies as one table (they were cards of eight sorts, some of what's used up on none of them): by what
// they're for, each with how much is left (and of the one in use: the gas in the torch's can ...), about how much of it goes in a night and how many nights that's enough for, what one costs,
// under how many the stock keeper orders it in, and a pack to be ordered now. Its rows in game/stock/supplyTable, how they stand in ./supplyNow, their pictures in ./supplyIcons.
import { useMemo } from 'react'
import { coming } from '@/game/stock/deliveries'
import { comingSaid, useOrders } from './onOrder'
import { money, moneyFine } from '@/data/currency'
import { tl, type Lang } from '@/data/i18n'
import type { Stock } from '@/game/money/economy'
import { JUG } from '@/game/stock/jugStock'
import { rackFits } from '@/game/stock/jugRack'
import { supplyName } from '@/game/stock/supplies'
import { about, nightCost, nightsLeft, nightsSaid, perNight, SUPPLY_GROUPS, supplyRows, type SupplyRow } from '@/game/stock/supplyTable'
import { supplyTip } from '@/game/stock/supplyTips'
import { FitLine } from '@/ui/kit/FitLine'
import { spent } from '@/ui/kit/spend'
import { SupplyIcon } from './supplyIcons'
import { USED } from './inUse'
import { supplyNow, supplyState } from './supplyNow'

/** a level: a flat bar of one colour, filled so far (0 .. 1) */
const Level = ({ k, className }: { k: number; className: string }) => <span className={className} aria-hidden="true"><i style={{ width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` }} /></span>

/** a name as the table has it: in English a capital to it, though it's a word in a sentence elsewhere (toilet rolls) */
const nameOf = (id: string, lang: Lang) => { const n = supplyName(id, lang) ?? id; return lang === 'en' ? n[0].toUpperCase() + n.slice(1) : n }

function Row({ lang, row, stock, cash, onBuySupply }: { lang: Lang; row: SupplyRow; stock: Readonly<Stock>; cash: number; onBuySupply: (id: string, packs: number) => number | 'asked' | void }) {
  const now = supplyNow(row.id, stock, lang), state = supplyState(row, now)
  const unit = row.unit[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0], some = (n: number | string) => (unit ? `${n} ${unit}` : `${n}`)
  const per = perNight(USED.nights, row), lasts = nightsLeft(now.have + (now.open ?? 0), per)
  const orders = useOrders(), due = useMemo(() => coming(orders)[row.id] ?? 0, [orders, row.id])
  const roomy = row.id !== JUG || rackFits((stock[JUG] ?? 0) + due, 1), can = roomy && cash >= row.cost
  return (
    <div role="row" className={`supply-row is-${state}`} data-id={row.id} title={supplyTip(row.id, lang)}>
      <span role="cell" className="supply-what">
        <SupplyIcon id={row.id} />
        <span className="supply-name">
          <FitLine>{nameOf(row.id, lang)}</FitLine>
          {now.says && <small>{now.open !== null && <Level k={now.open} className={`supply-open${now.open <= 0.2 ? ' is-low' : ''}`} />}<FitLine min={8}>{now.says}</FitLine></small>}
        </span>
      </span>
      <span role="cell" className="supply-left">
        {/* (item 1977: and what's on its way) */}
        <FitLine min={8}><b>{now.have}</b>{unit && ` ${unit}`}{due > 0 && <em className="supply-due" title={comingSaid(orders, row.id, due, lang)}>+{due}</em>}</FitLine>
        {/* (against what there is just after the stock keeper's order) */}
        <Level k={now.have / (row.low - 1 + row.n)} className="supply-level" />
      </span>
      <span role="cell"><FitLine>{some(about(per))}</FitLine></span>
      <span role="cell"><FitLine className={lasts < 1 ? 'is-short' : undefined}>{nightsSaid(lasts, lang)}</FitLine></span>
      <span role="cell"><FitLine>{moneyFine(row.cost / row.n)}</FitLine></span>
      <span role="cell"><FitLine>{tl(lang, `少於 ${some(row.low)}`, `${some(row.low)}未満`, `Under ${row.low}`)}</FitLine></span>
      <span role="cell">
        <button type="button" className={`chiller-btn supply-order${can ? '' : ' is-off'}`} aria-disabled={!can} onClick={(e) => spent(e, can && onBuySupply(row.id, 1))}
          title={roomy ? tl(lang, `訂一包：${some(row.n)}，${money(row.cost)}`, `1つ注文：${some(row.n)}、${money(row.cost)}`, `Order a pack: ${row.n}, ${money(row.cost)}`) : tl(lang, '倉庫的架子放滿了', '倉庫のラックがいっぱいです', 'The store room’s rack is full')}>
          <FitLine>{`+${some(row.n)}`}</FitLine><FitLine className="supply-price">{money(row.cost)}</FitLine>
        </button>
      </span>
    </div>
  )
}

export function SupplyTable({ lang, stock, cash, onBuySupply }: { lang: Lang; stock: Readonly<Stock>; /** what may be spent on stock */ cash: number; onBuySupply: (id: string, packs: number) => number | 'asked' | void }) {
  const groups = useMemo(() => SUPPLY_GROUPS.map((g) => ({ ...g, rows: supplyRows().filter((r) => r.group === g.id) })).filter((g) => g.rows.length), [])
  const L = lang === 'ja' ? 1 : lang === 'en' ? 2 : 0, night = money(Math.round(nightCost(USED.nights)))
  const heads: readonly (readonly [string, string, string])[] = [['品項', '品名', 'Item'], ['剩多少', '残り', 'Left'], ['每晚用', '1晩の量', 'A night'], ['還能撐', 'あと', 'Lasts'], ['單價', '単価', 'Each'], ['自動補', '自動発注', 'Reorder'], ['訂購', '注文', 'Order']]
  return (
    <>
      <div className="chiller-scroll supply-table" role="table" aria-label={tl(lang, '耗材', '消耗品', 'Supplies')}>
        <div role="row" className="supply-heads">{heads.map((h) => <span key={h[2]} role="columnheader"><FitLine>{h[L]}</FitLine></span>)}</div>
        {groups.map((g) => (
          <div key={g.id} role="rowgroup" className={`supply-group is-${g.id}`}>
            <h3>{g.says[L]}</h3>
            {g.rows.map((r) => <Row key={r.id} lang={lang} row={r} stock={stock} cash={cash} onBuySupply={onBuySupply} />)}
          </div>
        ))}
      </div>
      <p className="supply-foot">
        <FitLine min={9}>{tl(lang, `照這幾晚的用量，耗材一晚約 ${night}；低於「自動補」的數量，補貨時會各訂一包。`, `この数日の使用量だと消耗品は1晩およそ ${night}。「自動発注」の数を切ったものは、補充のとき1つずつ注文される。`,
          `At these nights’ use, about ${night} of supplies a night; what falls under its Reorder is ordered in a pack at a time at the restock.`)}</FitLine>
      </p>
    </>
  )
}
