import { memo, useEffect, type CSSProperties } from 'react'
import { guestLabel } from '@/data/guests'
import { tl, type Lang } from '@/data/i18n'
import { platformOf } from '@/data/platforms'
import { allOut, type Ticket } from '@/game/kitchen/orderTickets'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { openTickets, useTicketFocus, useTickets, useTicketsOpen } from '@/ui/kit/ticketStore'
import { lineName, ticketHead, ticketOut, ticketTime } from '@/ui/kit/ticketWords'
import { usePanelSound } from '@/ui/kit/uiSound'

/** whose, under its big head: the place's word, the kind of customer, or the delivery app in its own colours */
function whose(t: Ticket, lang: Lang) {
  if (t.kind === 'seat') return <span className="kt-who">{tl(lang, '號座', '番席', 'Seat')}</span>
  if (t.kind === 'app') {
    const p = platformOf(t.id)
    return <span className="kt-who is-app" style={{ '--app': p.colour, '--app-ink': p.ink } as CSSProperties}><FitLine>{p.name}</FitLine></span>
  }
  return <span className="kt-who"><FitLine>{guestLabel(t.id, lang)}</FitLine></span>
}
/** how it stands: still coming off the printer, how many of its dishes are out, all of them */
const stands = (t: Ticket, lang: Lang) => t.clipAt === undefined ? tl(lang, '出單中', '印刷中', 'Printing')
  : allOut(t) ? tl(lang, '全部上完', '全品提供済', 'All out') : ticketOut(t, lang)

/**
 * The kitchen's tickets (item 1539), opened by a click on the order printer or a ticket on its rail (shops/grill/kitchen/orderRail): each order
 * the kitchen has in, as its paper reads, the oldest first: whose, when, its dishes (those out struck off), how far along it is; the one
 * clicked on marked. Only those sent to the kitchen (one sat at the bar is, as their order's said back to them) and not yet taken down.
 */
export const KitchenTickets = memo(function KitchenTickets({ lang }: { lang: Lang }) {
  const on = useTicketsOpen()
  usePanelSound(on)
  useEffect(() => {
    if (!on) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { openTickets(false); e.preventDefault() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [on])
  return on ? <Sheet lang={lang} /> : null
})

function Sheet({ lang }: { lang: Lang }) {
  const list = useTickets(), focus = useTicketFocus()
  const shown = list.filter((t) => Number.isFinite(t.printAt) && t.downAt === undefined)
  const title = tl(lang, '廚房的單', '厨房の伝票', "The kitchen's tickets")
  return (
    <div className="kitchen-tickets-veil" onClick={() => openTickets(false)} role="presentation">
      <div className="kitchen-tickets" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <span><Glyph id="receipt" size={17} />{title}</span>
          <span className="kt-count">{tl(lang, `${shown.length} 張`, `${shown.length} 枚`, `${shown.length} in`)}</span>
          <button type="button" className="panel-x" onClick={() => openTickets(false)} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
        </header>
        {shown.length ? (
          <ol className="kt-rail">
            {shown.map((t) => (
              <li key={t.key} className={`kt-slip${t.key === focus ? ' is-focus' : ''}${allOut(t) ? ' is-done' : ''}`}
                ref={t.key === focus ? (el) => { el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) } : undefined}>
                <div className="kt-paper">
                  <header><b><FitLine>{ticketHead(t, lang)}</FitLine></b>{whose(t, lang)}</header>
                  <p className="kt-meta"><time>{ticketTime(t)}</time><span>No.{String(t.key).padStart(3, '0')}</span></p>
                  <ol>
                    {t.dishes.map((d, i) => (
                      <li key={i} className={t.done[i] ? 'is-out' : undefined}>
                        <FitLine>{lineName(d, lang)}</FitLine>
                        {t.done[i] && <Glyph id="check" size={13} />}
                      </li>
                    ))}
                  </ol>
                  <footer>{stands(t, lang)}</footer>
                </div>
              </li>
            ))}
          </ol>
        ) : <p>{tl(lang, '現在沒有單。客人點的菜一進廚房，出單機會響一聲印出單子，夾上單架。', '今は伝票がありません。注文が入るとプリンターが鳴って伝票が出て、レールに挟まれます。', 'No tickets in. When an order comes into the kitchen the printer rings, prints it, and it goes up on the rail.')}</p>}
        <footer>
          <FitLine>{tl(lang, '上了哪道劃哪道；全部上完，單子就從單架取下。滑鼠指著單架上的單，看得到它寫什麼。', '出した品から線で消し、全部出たらレールから外します。レールの伝票にポインターを合わせると中身が見えます。', 'Each dish is struck off as it goes out; once all are out the ticket comes down. Point at one on the rail to read it.')}</FitLine>
        </footer>
      </div>
    </div>
  )
}
