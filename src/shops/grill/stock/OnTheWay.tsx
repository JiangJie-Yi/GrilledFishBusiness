// (item 1977) What's on its way, as it's seen in the stock panel and on the button that opens it: the three suppliers side by side under the tabs, each with its van's place on
// its road to the shop, when it's at the door and how long that is, and, once it's there, how many of its boxes have been carried in. Before that, what's been handed over to be ordered of
// it: the manager counting or the owner's hands full, then on the phone. Always the same height, with an order or without: a row that came and went moved the cards' buttons from under the pointer.
import { money } from '@/data/currency'
import { deliverySays, inLang, VAN_BRINGS, VAN_NAME } from '@/data/deliveryText'
import { tl, type Lang } from '@/data/i18n'
import { boxesDown, boxesLeft, goodsOfOrder, LOADS, VANS, type Asked, type Order, type Orders, type Van } from '@/game/stock/deliveries'
import { partOf, TAKE_MOST, vansOf } from '@/game/stock/stockTake'
import { hhmm } from '@/game/world/clock'
import { setTip } from '@/scene/interact/hoverTip'
import { VanArt } from '@/ui/art/VanArt'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { useClock } from '@/ui/kit/clockStore'
import { askedNow, comingSaid, dueSaid, goodsSaid, useOrders, useOwed, useStages } from './onOrder'

/** the game's minutes from day 0, whole ones (drawn again once a minute) */
const useMinute = () => useClock((c) => c.day * 1440 + Math.floor(c.minute))

/** what's handed over to be ordered, pointed at: who has it and how far they've got, and what's paid as it's hung up */
const askedTip = (a: Asked, lang: Lang) => deliverySays(lang).askedTip[askedNow(a)](money(a.cost), hhmm((a.at + TAKE_MOST) % 1440))
/** ... and its picture: the board he counts with, the phone, or a clock till the owner's hands are free */
const ASKED_GLYPH = { counting: 'clipboard', waiting: 'clock', calling: 'call', market: 'call' } as const

function Tile({ lang, van, list, asked, now }: { lang: Lang; van: Van; list: readonly Order[]; /** what's handed over to be ordered, some of it of theirs */ asked: Asked | null; now: number }) {
  const says = deliverySays(lang), o = list[0], name = inLang(VAN_NAME[van], lang), stageOf = useStages()
  // (in English its first word: with what it sells after it, it ran out over the next one's card)
  const called = lang === 'en' ? name.split(' ')[0] : name
  const stage = o ? stageOf(o, now) : null, all = o?.boxes.length ?? 0, there = stage === 'door' || stage === 'sign' || stage === 'carry'
  // (item 1999: put down by the front door, then, signed for, carried in from there)
  const done = !o ? 0 : stage === 'carry' ? all - boxesLeft(o) : boxesDown(o)
  // (its road's the last stretch, from when it's loaded up; till then it stands at its own end; nearly here, a little short of the shop)
  const along = !o || stage === 'ordered' ? 0 : there ? 1 : stage === 'soon' ? 0.92 : Math.min(0.92, 1 - Math.max(0, o.due - now) / LOADS)
  const tag = asked ? says.askedTag[askedNow(asked)] : stage === 'door' ? says.door(done, all) : stage === 'sign' ? says.sign : stage === 'carry' ? says.carry(done, all) : stage === 'soon' ? says.soon : stage === 'road' ? says.road : stage === 'ordered' ? says.ordered : null
  const wants = asked && partOf(asked.goods, van)
  const tip = asked && wants ? { title: `${name}：${goodsSaid(wants, lang, 5)}`, hint: askedTip(asked, lang) } : o && {
    title: `${name}：${dueSaid(o.due, lang, now)}`,
    hint: `${goodsSaid(goodsOfOrder(o, true, true), lang, 5)}，${says.paid(money(o.paid))}${list.length > 1 ? `。${says.next(dueSaid(list[1].due, lang, now))}` : ''}`,
  }
  // (how many more are on their way behind the one drawn)
  const more = !asked && list.length > 1
  return (
    <li className={`way-van is-${van}${stage ? ` is-${stage}` : ''}${asked ? ' is-asked' : ''}`} onPointerEnter={tip ? () => setTip(tip) : undefined} onPointerLeave={tip ? () => setTip(null) : undefined}>
      <span className="way-head"><FitLine className="way-name">{called}</FitLine>{tag && <i>{asked && <Glyph id={ASKED_GLYPH[askedNow(asked)]} size={11} />}{tag}{more && <b>+{list.length - 1}</b>}</i>}</span>
      <span className="way-road" aria-hidden="true">
        <span className="way-line"><i style={{ width: `${along * 100}%` }} /></span>
        <span className="way-truck" style={{ transform: `translateX(calc(${(along * 100).toFixed(1)}% - ${(along * 38).toFixed(1)}px))` }}><VanArt van={van} /></span>
        <Glyph id="home" size={13} className="way-shop" />
      </span>
      <FitLine className="way-when" min={9}>{!o ? (wants ? goodsSaid(wants, lang, 2) : inLang(VAN_BRINGS[van], lang)) : stage === 'door' ? says.toDoor(all - done) : stage === 'sign' ? says.toSign : stage === 'carry' ? says.toStore(all - done) : <><b>{dueSaid(o.due, lang, now)}</b>{stage !== 'soon' && ` ${says.left(o.due - now)}`}</>}</FitLine>
    </li>
  )
}

/** the strip: what each of the three has on its way */
export function OnTheWay({ lang }: { lang: Lang }) {
  const orders = useOrders(), now = useMinute(), of = orders.asked ? vansOf(orders.asked.goods) : []
  return (
    <ul className="way" aria-label={deliverySays(lang).title}>
      {VANS.map((van) => <Tile key={van} lang={lang} van={van} list={orders.list.filter((o) => o.van === van)} asked={of.includes(van) ? orders.asked! : null} now={now} />)}
    </ul>
  )
}

/** by the cash in the panel's head: what's to be paid for what's been handed over, once it's rung in */
export function Held({ lang }: { lang: Lang }) {
  const sum = useOwed()
  return sum > 0 ? <i className="cash-held">{deliverySays(lang).held(money(sum))}</i> : null
}

/** on a card, under its stock's bar: how many more are ordered and when they're at the door */
export function OnOrderLine({ lang, orders, id, n }: { lang: Lang; orders: Orders; id: string; n: number }) {
  if (!n) return null
  const due = orders.list.find((o) => o.boxes.some((b) => !b.in && (b.goods[id] ?? 0) > 0))?.due, says = deliverySays(lang)
  return (
    <span className="chiller-way" title={comingSaid(orders, id, n, lang)}>
      <Glyph id={due === undefined ? 'clipboard' : 'truck'} size={12} /><FitLine min={8}>{due === undefined ? says.handed(n) : <>{says.coming(n)}<em>{dueSaid(due, lang)}</em></>}</FitLine>
    </span>
  )
}

/** on the button that opens the stock: the next van, how long till it's here (the panel shut: it can still be seen that something's coming); or that it's being seen to, before it's ordered */
export function NextVan({ lang }: { lang: Lang }) {
  const orders = useOrders(), now = useMinute(), stageOf = useStages()
  const o = orders.list.reduce<Order | null>((a, b) => (!a || b.due < a.due ? b : a), null), a = orders.asked, says = deliverySays(lang)
  // (handed over to be ordered: that first, for the moment it takes)
  if (a) return (
    <span className={`way-next is-asked is-${vansOf(a.goods)[0]}`} title={askedTip(a, lang)}>
      <Glyph id={ASKED_GLYPH[askedNow(a)]} size={12} />{says.askedTag[askedNow(a)]}
    </span>
  )
  if (!o) return null
  const stage = stageOf(o, now), left = Math.max(0, Math.ceil(o.due - now)), all = o.boxes.length, van = stage === 'door' || stage === 'sign'
  const there = stage === 'door' ? says.door(boxesDown(o), all) : stage === 'sign' ? says.sign : stage === 'carry' ? says.carry(all - boxesLeft(o), all) : null
  return (
    <span className={`way-next is-${o.van}${van ? ' is-door' : ''}`} title={`${inLang(VAN_NAME[o.van], lang)}：${there ?? `${dueSaid(o.due, lang, now)}（${stage === 'soon' ? says.soon : says.left(left)}）`}`}>
      <Glyph id="truck" size={13} />{stage === 'sign' ? says.sign : there ? `${stage === 'carry' ? all - boxesLeft(o) : boxesDown(o)}/${all}` : stage === 'soon' ? says.soon : left >= 60 ? hhmm(o.due % 1440) : tl(lang, `${left} 分`, `${left}分`, `${left} min`)}
    </span>
  )
}
