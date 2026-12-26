import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { money, moneyFigure, SYMBOL, currencyNow } from '@/data/currency'
import { DUTY_NAME, DUTY_WORD, WEEKDAY, type Three } from '@/data/dutyText'
import { personName } from '@/data/people'
import { ROLE_EN, type Job, type Worker } from '@/data/staff'
import type { DayRecord } from '@/game/money/daySummary'
import { tempPay } from '@/game/staff/handover'
import { breakEven, crewFor, expectGuests, hoursPay, lateBy, leavesEach, nightOf, tillNights } from '@/game/staff/rotaPlan'
import { across, hoursOn, PEAK, SHORT_ROLES, shortOf, spanText, type Span } from '@/game/staff/rotaView'
import { DUTIES, DUTY_HOURS, dutyOf, nextDuty, WEEK_DAYS, weekSlot, type Duty, type Rota } from '@/game/staff/shifts'
import { dateAt } from '@/game/world/clock'
import { weatherOf, type Sky } from '@/game/world/weather'
import { setTip } from '@/scene/interact/hoverTip'
import { Avatar } from '@/ui/art/Avatar'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { tabSound } from '@/ui/kit/uiSound'

/**
 * (Item 1858, the owner's 「這樣要有個排班表，對吧?!」) The week's rota, a page of the office's: who's in on each of the next seven nights, and for which part of it, a cell a click goes round, or
 * painted along by dragging; and under each night how many customers it's likely to bring, what those down for it are paid, and how many it takes to pay for them, green when enough are
 * expected and red when not (game/staff/rotaPlan: the auto-run's own reckoning), held at the top as the people go by. (Item 1948, his 「看不太懂班表的排法，且避免漸層」) A cell's the night from
 * 16:30 to 04:30, a flat bar lying over the hours they're in, one colour a shift; the busiest hours, 18:00 to 22:00, a faint tint down the whole column behind them; and where a job's
 * short of hands, a line under its people with those hours marked out in red, how many more in them (game/staff/rotaView)
 */
type Props = {
  people: Worker[]; roles: Job[]; hired: Record<string, Rota>; lang: Lang
  /** the business day coming, or the one open (then its column can't be changed) */
  today: number; shopOpen?: boolean
  /** the auto-run's on: it makes the week out itself, but for the cells the player has set (a dot on each) */
  auto?: boolean
  payOf: (w: Worker) => number
  days: readonly DayRecord[]
  onDuty: (id: string, day: number, duty: Duty) => void
  onPlan: () => void
  onCopy: () => void
}
const SKY: Record<Sky, Three> = { clear: ['晴', '晴れ', 'Clear'], cloudy: ['陰', '曇り', 'Cloudy'], rain: ['雨', '雨', 'Rain'], thunder: ['雷雨', '雷雨', 'Thunderstorm'], typhoon: ['颱風', '台風', 'Typhoon'] }
/** a bar's place in its cell (the busiest hours' tint is the cell's own, --peak-from and --peak-wide set on the whole table) */
const lie = (s: Span): CSSProperties => { const { left, width } = across(s); return { left: `${left * 100}%`, width: `${width * 100}%` } }
const PEAK_AT = { '--peak-from': `${across(PEAK).left * 100}%`, '--peak-wide': `${across(PEAK).width * 100}%` }
/** (how wide the names' column is: a name spelt out is half as long again) */
const WHO_WIDE: Record<Lang, string> = { zh: '118px', ja: '118px', en: '148px' }

/** a night's weather, small: the sun; a cloud, its rain, its bolt; the typhoon's rain blown over */
function SkyMark({ sky }: { sky: Sky }) {
  const cloud = 'M4.6 9.8h7a2.4 2.4 0 0 0 .3-4.8A3.6 3.6 0 0 0 5 4.6a2.6 2.6 0 0 0-.4 5.2Z'
  return (
    <svg viewBox="0 0 16 16" className={`rota-sky is-${sky}`} aria-hidden="true">
      {sky === 'clear' ? <><circle cx="8" cy="8" r="3" /><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.2 1.2M11.2 11.2l1.2 1.2M3.6 12.4l1.2-1.2M11.2 4.8l1.2-1.2" /></> : <path d={cloud} />}
      {sky === 'rain' && <path d="M5.6 11.6l-.8 2M8.4 11.6l-.8 2M11.2 11.6l-.8 2" />}
      {sky === 'thunder' && <path d="M8.8 10.6 7 12.8h2l-1.2 2" />}
      {sky === 'typhoon' && <path d="M6.6 11.4l-2.6 1.4M9.6 11.4 7 12.8M12.6 11.4 10 12.8M8 13.8l-2 1" />}
    </svg>
  )
}

export function WeekRota({ people, roles, hired, lang, today, shopOpen, auto, payOf, days, onDuty, onPlan, onCopy }: Props) {
  const t = (w: Three) => tl(lang, ...w), t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const nights = Array.from({ length: WEEK_DAYS }, (_, i) => today + i), skyOf = (d: number) => weatherOf(d).sky
  const late = lateBy(days), each = leavesEach(days)
  const hands = people.filter((w) => hired[w.id]).map((w) => ({ id: w.id, role: w.role, wage: payOf(w) }))
  const sums = nights.map((d) => { const n = nightOf(hands, hired, d, late, auto); return { ...n, come: expectGuests(days, skyOf(d), skyOf), need: breakEven(n.pay, each), on: hoursOn(hands, hired, d, auto) } })
  // (item 1948: where each job's short, night by night: the crew the night's worth (the auto-run's own reckoning) against those down for it)
  const till = tillNights(today, sums.map((n) => n.come)), crews = sums.map((n, k) => crewFor(n.come, till.has(nights[k])))
  const shorts = new Map(SHORT_ROLES.map((role) => [role as string, sums.map((n, k) => shortOf(role, hands.flatMap((h) => { const s = h.role === role ? n.on.get(h.id) : undefined; return s ? [s] : [] }), crews[k], auto))]))
  // (painting: pressed on a cell, what it's put down for goes on every cell the pointer passes over till it's let go)
  const brush = useRef<Duty | null>(null)
  useEffect(() => {
    const up = () => { brush.current = null }
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); setTip(null) }
  }, [])
  const put = (id: string, d: number, duty: Duty) => { if (dutyOf(hired[id], d) !== duty) { tabSound(); onDuty(id, d, duty) } }
  const roleName = (r: Job) => (lang === 'ja' ? r.ja : lang === 'en' ? ROLE_EN[r.role] ?? r.zh : r.zh).split(/[（(]/)[0]
  const dateOf = (d: number) => dateAt({ day: d, minute: 0 }), md = (d: number) => `${dateOf(d).getMonth() + 1}/${dateOf(d).getDate()}`
  const dayName = (d: number) => (d === today ? t3('今晚', '今夜', 'Tonight') : t(WEEKDAY[dateOf(d).getDay()]))
  const locked = (d: number) => !!shopOpen && d === today
  const total = sums.reduce((a, n) => ({ pay: a.pay + n.pay, come: a.come + n.come, short: a.short + (n.come < n.need ? 1 : 0) }), { pay: 0, come: 0, short: 0 })
  const thin = nights.filter((_, k) => [...shorts.values()].some((s) => s[k].length)).length

  return (
    <div className="rota" style={{ ...PEAK_AT, '--who': WHO_WIDE[lang] } as CSSProperties}>
      <div className="rota-bar">
        <h3>{t3('全店班表', '全員のシフト', 'Everyone’s rota')}<small>{md(today)}–{md(today + WEEK_DAYS - 1)}</small></h3>
        <button type="button" onClick={onPlan} title={t3('照每天預估的來客排：人少的晚上少排人，每人一週最多五天', '毎日の見込み客数で組む：少ない夜は人数も少なく、一人週 5 日まで', 'By how many are expected each night: fewer in on the quiet ones, five nights a week each at most')}>
          <Glyph id="calendar" size={13} className="is-lead" />{t3('照人潮排七天', '客足で 7 日分組む', 'Plan the week')}</button>
        <button type="button" onClick={onCopy} title={t3('今晚每個人的班，七天都照這樣排', '今夜の全員のシフトを七日とも同じにする', 'Everyone’s shift tonight, put down for all seven nights')}><Glyph id="list" size={13} className="is-lead" />{t3('今晚的班抄到整週', '今夜のシフトを一週間に', 'Copy tonight')}</button>
      </div>
      {/* (item 1948: what a cell shows, each kind of it as it lies in the table: a shift's hours, the busiest of the night, where someone's wanted) */}
      <div className="rota-legend">
        {DUTIES.filter((d): d is Exclude<Duty, 'off'> => d !== 'off').map((d) => <span key={d}><i className="rota-cell"><i className={`rota-bar-of is-${d}`} style={lie(DUTY_HOURS[d])}>{t(DUTY_WORD[d])}</i></i>{spanText(DUTY_HOURS[d])}</span>)}
        <span><i className="rota-key-peak" />{t3('尖峰', 'ピーク', 'Busiest')} {spanText(PEAK)}</span>
        <span><i className="rota-key-short" />{t3('還缺人', '人手不足', 'Short of hands')}</span>
        {auto && <span><i className="rota-key-own" />{t3('你排的，自動經營不動', '自分で組んだ分（自動でも変えない）', 'Yours: the auto-run leaves it')}</span>}
      </div>
      {hands.length > 0 && (<>
        <p className="rota-word"><FitLine>{total.short === 0
          ? t3(`這七天估 ${total.come} 位客人、薪水 ${money(total.pay)}，每晚都打得平。`, `7 日間で見込み ${total.come} 名、人件費 ${money(total.pay)}。どの夜も黒字。`, `Seven nights: about ${total.come} customers, ${money(total.pay)} in wages, every one of them paying its way.`)
          : t3(`這七天估 ${total.come} 位客人、薪水 ${money(total.pay)}，有 ${total.short} 晚來客不夠付薪水。`, `7 日間で見込み ${total.come} 名、人件費 ${money(total.pay)}。${total.short} 晩は客数が足りない。`, `Seven nights: about ${total.come} customers, ${money(total.pay)} in wages, ${total.short} of them short of paying for themselves.`)}</FitLine></p>
        <p className={`rota-word${thin ? ' is-short' : ''}`}><FitLine>{thin
          ? t3(`有 ${thin} 晚還缺人，紅色虛線是缺人的時段。`, `${thin} 晩は人手不足。赤い点線が足りない時間。`, `${thin} of them short of hands: the hours marked out in red.`)
          : t3('每晚的人手都夠。', 'どの夜も人手は足りている。', 'Enough hands in on every one of them.')}</FitLine></p>
      </>)}
      {!hands.length ? <p className="rota-none">{t3('還沒有員工，先到人事雇人', 'まだスタッフがいません。「人事」で雇ってください', 'No staff yet: take someone on under Staff')}</p> : (
        <div className="rota-grid" role="grid" aria-label={t3('全店七天班表', '全員の 7 日分のシフト', 'The whole shop’s week')}>
          <div className="rota-head">
            <span className="rota-corner" />
            {nights.map((d) => (
              <span key={d} className={`rota-day${d === today ? ' is-today' : ''}`} role="columnheader"
                onPointerEnter={() => setTip({ title: t3(`第 ${d} 天`, `${d} 日目`, `Day ${d}`), hint: t(SKY[skyOf(d)]) })} onPointerLeave={() => setTip(null)}>
                {dayName(d)}<small>{md(d)}</small><SkyMark sky={skyOf(d)} /></span>
            ))}
            {/* (under each night: how many are likely, what they'd be paid, how many it takes; held at the top with the days as the people go by under them) */}
            <Row foot who={<span className="rota-name">{t3('預估來客', '見込み客数', 'Expected')}<small>{t3('位', '名', 'customers')}</small></span>}>
              {sums.map((n, k) => <span key={k} className="rota-sum">{n.come}</span>)}
            </Row>
            <Row foot who={<span className="rota-name">{t3('薪水', '人件費', 'Wages')}<small>{SYMBOL[currencyNow()]}</small></span>}>
              {sums.map((n, k) => <span key={k} className="rota-sum">{moneyFigure(n.pay)}</span>)}
            </Row>
            <Row foot who={<span className="rota-name">{t3('打平要', '採算ライン', 'Break-even')}<small>{t3('位', '名', 'customers')}</small></span>}>
              {sums.map((n, k) => (
                <span key={k} className={`rota-sum rota-even ${n.come >= n.need ? 'is-gain' : 'is-loss'}`}
                  onPointerEnter={() => setTip({ title: n.come >= n.need ? t3(`多 ${n.come - n.need} 位，賺錢`, `${n.come - n.need} 名多い、黒字`, `${n.come - n.need} over: it pays`) : t3(`差 ${n.need - n.come} 位，會賠`, `${n.need - n.come} 名足りない、赤字`, `${n.need - n.come} short: a loss`),
                    hint: t3(`每位客人扣掉食材約留下 ${money(Math.round(each))}`, `客一人あたり材料費を引いて約 ${money(Math.round(each))}`, `Each customer leaves about ${money(Math.round(each))} once their food’s paid for`) })}
                  onPointerLeave={() => setTip(null)}>{n.need}</span>
              ))}
            </Row>
          </div>
          {roles.map((r) => {
            const own = people.filter((w) => w.role === r.role && hired[w.id]), short = shorts.get(r.role), any = short?.some((s) => s.length)
            return [...own.map((w, i) => (
              <Row key={w.id} first={i === 0} who={<><Avatar id={w.id} look={w.look} role={w.role} size={26} /><span className="rota-name"><FitLine>{personName(w, lang)}</FitLine><small>{roleName(r)}</small></span></>}>
                {nights.map((d, k) => {
                  const duty = dutyOf(hired[w.id], d), off = locked(d), hours = sums[k].on.get(w.id) ?? null, over = !!hours && sums[k].over.includes(r.role === 'manager' ? 'cashier' : r.role)
                  const tip = () => setTip({ title: `${personName(w, lang)}　${dayName(d)} ${t(DUTY_NAME[duty])}${hours ? ` ${spanText(hours)}` : ''}`,
                    hint: `${over ? t3('同時段的人比位置多，多的人不會來、也不支薪', '同じ時間の人数が持ち場より多く、余った人は出勤せず給料もなし', 'More down at once than there are places: the ones over don’t come and aren’t paid')
                      : hours ? `${t3('約', '約', 'about')} ${money(Math.round(hoursPay(payOf(w), hours, late)))}` : ''}｜${
                      off ? t3('營業中，今晚的班打烊後才能改', '営業中、今夜のシフトは閉店後に', 'Open: tonight’s can be changed after closing') : t3('點一下換班，按住拖過去可以連續排', 'クリックで変更、押したままなぞると続けて', 'Click to change it; hold and drag to paint along')}` })
                  return (
                    <button key={d} type="button" role="gridcell" className={`rota-cell${over ? ' is-over' : ''}${auto && hired[w.id].own?.[weekSlot(d)] ? ' is-own' : ''}`} disabled={off}
                      aria-label={`${personName(w, lang)}, ${dayName(d)}: ${t(DUTY_NAME[duty])}${hours ? ` ${spanText(hours)}` : ''}`}
                      onPointerDown={(e: PointerEvent) => { if (e.button !== 0) return; brush.current = nextDuty(duty); put(w.id, d, brush.current) }}
                      onPointerEnter={() => { if (brush.current && !off) put(w.id, d, brush.current); tip() }} onPointerLeave={() => setTip(null)}
                      onClick={(e) => { if (e.detail === 0) put(w.id, d, nextDuty(duty)) }}>
                      {hours ? <i className={`rota-bar-of is-${duty}`} style={lie(hours)}>{t(DUTY_WORD[duty])}</i> : <small>{t(DUTY_WORD[duty])}</small>}</button>
                  )
                })}
              </Row>
            )), any && (
              <Row key={`${r.role} short`} first={!own.length} who={<span className="rota-name is-short">{t3('還缺人', '人手不足', 'Short')}<small>{roleName(r)}</small></span>}>
                {short!.map((s, k) => (
                  <span key={k} className="rota-cell" role="gridcell">{s.map((x) => {
                    const temp = x.none && (r.role === 'chef' || r.role === 'server'), pay = tempPay(r.role, nights[k])
                    return (
                      <i key={x.from} className="rota-short" style={lie([x.from, x.to])} onPointerLeave={() => setTip(null)}
                        onPointerEnter={() => setTip({ title: `${dayName(nights[k])} ${spanText([x.from, x.to])}　${t3(`${roleName(r)}缺 ${x.n} 位`, `${roleName(r)}が ${x.n} 名不足`, `${x.n} more for ${roleName(r)}`)}`,
                          hint: temp ? pay ? t3(`沒有人在，會叫臨時工，時薪 ${money(pay)}`, `誰もいないので臨時の人を呼ぶ、時給 ${money(pay)}`, `Nobody in: a temp’s called, ${money(pay)} an hour`) : t3('沒有人在，開店前三天有人免費來幫忙', '誰もいない。開店から三日は無料の助っ人が来る', 'Nobody in: help comes for nothing the first three nights')
                            : t3(`估 ${sums[k].come} 位客人，這段時間忙不過來`, `見込み ${sums[k].come} 名、この時間は手が足りない`, `About ${sums[k].come} customers: more than they can keep up with`) })}>{x.n}</i>
                    )
                  })}</span>
                ))}
              </Row>
            )]
          })}
        </div>
      )}
    </div>
  )
}

/** a line of the table: who or what it's of, and its seven cells (`first`: of a job, a stronger rule over it) */
function Row({ who, first, foot, children }: { who: ReactNode; first?: boolean; foot?: boolean; children: ReactNode }) {
  return <div className={`rota-row${first ? ' is-first' : ''}`} role="row"><span className={`rota-who${foot ? ' is-foot' : ''}`} role="rowheader">{who}</span>{children}</div>
}
