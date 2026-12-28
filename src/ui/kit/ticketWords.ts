// What a kitchen ticket says (item 1539), in the page's language: on its paper (shops/grill/kitchen/orderRail), pointed at, and in the list
// of them (ui/panels/KitchenTickets).
import { tl, type Lang } from '@/data/i18n'
import type { Ticket, TicketLine } from '@/game/kitchen/orderTickets'
import { hhmm } from '@/game/world/clock'

/** a line's dish, as the page names it */
export const lineName = (d: TicketLine, lang: Lang) => (lang === 'ja' ? d.ja : lang === 'en' ? d.en : d.zh)
/** whose it is: the place at the bar, or how it's to go */
export const ticketTitle = (t: Ticket, lang: Lang) => t.kind === 'seat' ? tl(lang, `${t.seat} 號座`, `${t.seat}番席`, `Seat ${t.seat}`)
  // (item 2023: on the house, for whichever place)
  : t.kind === 'treat' ? tl(lang, `招待・${t.seat} 號座`, `サービス・${t.seat}番席`, `On the house · Seat ${t.seat}`)
  : t.kind === 'walk' ? tl(lang, '外帶', 'お持ち帰り', 'Takeaway') : t.kind === 'call' ? tl(lang, '電話外帶', '電話のお持ち帰り', 'Phone takeaway')
    : tl(lang, '外送', 'デリバリー', 'Delivery')
/** the same, short, big at the top of its paper (a place's number alone) */
export const ticketHead = (t: Ticket, lang: Lang) => t.kind === 'seat' ? `${t.seat}` : t.kind === 'treat' ? tl(lang, `招待 ${t.seat}`, `ｻｰﾋﾞｽ ${t.seat}`, `TREAT ${t.seat}`) : t.kind === 'walk' ? tl(lang, '外帶', '持帰', 'TO GO')
  : t.kind === 'call' ? tl(lang, '電話', '電話', 'PHONE') : tl(lang, '外送', '配達', 'DELIV')
/** when it was ordered (the shop's clock) */
export const ticketTime = (t: Ticket) => hhmm(t.minute)
/** how far along it is: so many of its lines out of all */
export const ticketOut = (t: Ticket, lang: Lang) => tl(lang, `已上 ${t.out}／${t.dishes.length}`, `${t.out}／${t.dishes.length} 品済`, `${t.out} of ${t.dishes.length} out`)
/** pointed at: whose, when, what (those out marked so), and that a click lists them all */
export function ticketWords(t: Ticket, lang: Lang) {
  const dishes = t.dishes.map((d, i) => (t.done[i] ? tl(lang, `${lineName(d, lang)}（已上）`, `${lineName(d, lang)}（済）`, `${lineName(d, lang)} (out)`) : lineName(d, lang)))
  return {
    title: `${ticketTitle(t, lang)}${tl(lang, '・', '・', ' · ')}${ticketTime(t)}`,
    hint: `${dishes.join(tl(lang, '、', '、', ', '))}${tl(lang, '・', '・', '. ')}${tl(lang, '點一下看廚房的單', 'クリックで厨房の伝票', "Click for the kitchen's tickets")}`,
  }
}
