import { memo, useEffect, type CSSProperties } from 'react'
import { guestLabel } from '@/data/guests'
import { tl, type Lang } from '@/data/i18n'
import { tallyNames } from '@/data/lines'
import { platformOf } from '@/data/platforms'
import { phoneTally, RING_S, type PhoneOrder } from '@/game/guests/phoneOrders'
import { platformCut } from '@/game/money/costs'
import { hhmm } from '@/game/world/clock'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { openPhone, pausePhone, usePhoneList, usePhoneOpen, usePhonePaused } from '@/ui/kit/phoneStore'
import { usePanelSound } from '@/ui/kit/uiSound'
import { money } from '@/data/currency'

const nt = (n: number) => `${money(n)}`
const orders = (n: number, lang: Lang) => tl(lang, `${n} 單`, `${n}件`, `${n} ${n === 1 ? 'order' : 'orders'}`)
/** how one stands, in a word or two; one on its way with the time it's for */
function stands(o: PhoneOrder, lang: Lang) {
  const at = o.told ? ` ${hhmm(o.told)}` : ''
  switch (o.state) {
    case 'ringing': return tl(lang, '響鈴中', '着信中', 'Ringing')
    case 'cooking': return tl(lang, `製作中${at}`, `調理中${at}`, `Cooking${at}`)
    case 'ready': return tl(lang, '等人來拿', '受取待ち', 'To be fetched')
    case 'fetched': return tl(lang, '已取走', '受取済み', 'Fetched')
    case 'missed': return tl(lang, '沒接到', '取りこぼし', 'Missed')
    case 'soldOut': return tl(lang, '已售完', '売り切れ', 'Sold out')
    case 'left': return tl(lang, '等太久走了', '待ちきれず帰宅', 'Gave up waiting')
    case 'late': return tl(lang, '來不及，已退單', '間に合わず取消', 'Too late: cancelled')
  }
}
/** and what it's for; nothing taken of it, why not */
const holds = (o: PhoneOrder, lang: Lang) => o.dishes.length ? tallyNames(o.dishes.map((d) => d[lang]), ' ×').join(lang === 'en' ? ', ' : '、')
  : o.state === 'missed' ? tl(lang, '響太久沒人接', '誰も出られなかった', 'Nobody took it in time')
    : o.state === 'soldOut' ? tl(lang, '想點的都賣完了', '頼みたい物が売り切れ', 'Nothing left of what they wanted')
      : o.state === 'late' ? tl(lang, '打烊前做不完', '閉店に間に合わない', 'Could not be made by closing') : ''

/**
 * The day's orders on the shop's phone (item 1403), opened by a click on it as it lies on the counter (till/OrderPhone): what the delivery apps and those who rang
 * came to, the apps' share of theirs, how many nobody took; each one, the latest first, how it stands; and a switch to take none for a while, the kitchen full
 */
export const PhoneOrders = memo(function PhoneOrders({ lang }: { lang: Lang }) {
  const on = usePhoneOpen()
  usePanelSound(on)
  useEffect(() => {
    if (!on) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { openPhone(false); e.preventDefault() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [on])
  return on ? <Sheet lang={lang} /> : null
})

function Sheet({ lang }: { lang: Lang }) {
  const list = usePhoneList(), paused = usePhonePaused()
  const n = phoneTally(list), title = tl(lang, '今天的手機訂單', '本日の電話・デリバリー', "Today's phone orders")
  return (
    <div className="phone-orders-veil" onClick={() => openPhone(false)} role="presentation">
      <div className="phone-orders" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <span>{title}</span>
          <button type="button" className="panel-x" onClick={() => openPhone(false)} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
        </header>
        <dl>
          <div>
            <dt><Glyph id="bag" size={15} />{tl(lang, '外送平台', 'デリバリー', 'Delivery apps')}</dt>
            <dd>{nt(n.appTotal)}</dd>
            <dd>{orders(n.app, lang)}{n.appTotal > 0 && tl(lang, `，平台抽走 ${nt(platformCut(n.appTotal))}`, `・手数料 ${nt(platformCut(n.appTotal))}`, `, ${nt(platformCut(n.appTotal))} to the apps`)}</dd>
          </div>
          <div>
            <dt><Glyph id="call" size={15} />{tl(lang, '電話外帶', '電話注文', 'Rung in')}</dt>
            <dd>{nt(n.callTotal)}</dd>
            <dd>{orders(n.call, lang)}{tl(lang, '，來拿時付', '・受取時に支払い', ', paid when fetched')}</dd>
          </div>
          <div className={n.missed ? 'is-missed' : undefined}>
            <dt>{tl(lang, '沒接到', '取りこぼし', 'Missed')}</dt>
            <dd>{orders(n.missed, lang)}</dd>
            <dd>{tl(lang, `響 ${RING_S} 分沒人接就取消`, `${RING_S}分出ないと取消`, `Gone after ${RING_S} min`)}</dd>
          </div>
        </dl>
        {list.length ? (
          <ol>
            {list.map((o) => {
              const p = o.by === 'app' ? platformOf(o.id) : null
              return (
                <li key={o.id} className={`is-${o.state}`}>
                  <time>{hhmm(o.at)}</time>
                  <span className="phone-who" style={p ? ({ '--app': p.colour, '--app-ink': p.ink } as CSSProperties) : undefined}><FitLine>{p ? p.name : guestLabel(o.id, lang)}</FitLine></span>
                  <FitLine className="phone-what">{holds(o, lang)}</FitLine>
                  <b>{o.total ? nt(o.total) : ''}</b>
                  <em>{stands(o, lang)}</em>
                </li>
              )
            })}
          </ol>
        ) : <p>{tl(lang, '今天還沒有訂單。手機響了，櫃台的人會去接；沒人在，點手機自己接。', 'まだ注文はありません。鳴ったらレジ係が出ます。誰もいなければクリックで。', 'None yet. Whoever is at the counter takes them; if nobody is, click the phone.')}</p>}
        <footer>
          <span className={paused ? 'is-off' : undefined}>{paused ? tl(lang, '暫停中，只收走進來點的外帶', '停止中、店頭の持ち帰りのみ', 'Paused: walk-in takeaways only') : tl(lang, '接單中', '受付中', 'Taking orders')}</span>
          <button type="button" onClick={() => pausePhone(!paused)}>{paused ? <><Glyph id="play" size={13} className="is-lead" />{tl(lang, '恢復接單', '受付を再開', 'Take orders again')}</> : <><Glyph id="pause" size={13} className="is-lead" />{tl(lang, '暫停接單', '受付を一時停止', 'Pause orders')}</>}</button>
        </footer>
      </div>
    </div>
  )
}
