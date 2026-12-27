// (item 1860, the owner's 「點一下可以看到薪資明細以及出缺勤」) one's pay and attendance, on their card (ui/panels/StaffPop): what they're paid an
// hour, a day's pay in its parts, the month's so far, and their last seven days, each a click to see its own pay; how they are. All of it as it
// was paid (game/staff/attendance), so everybody's together is the wages on the day's closing sheet. The owner's own: his days, no pay
import { useState } from 'react'
import { CHARM_WORD } from '@/data/charmLines'
import { tl, type Lang } from '@/data/i18n'
import { money } from '@/data/currency'
import { ATT_DAYS, monthOf, monthWith, payOfDay, type DayWork, type MonthWork } from '@/game/staff/attendance'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'

export type SheetOf = {
  /** the shop's open: today as it stands (its number, and what they've done of it) */
  live: DayWork | null
  /** gone home already, the shop still open (their eight hours done); (item 1975) out on their break */
  gone?: boolean; resting?: boolean
  att: readonly DayWork[]; mon?: MonthWork
  /** their pay an hour now, the going rate, and how much of it is raises (or cuts); none: the owner, who draws none */
  pay?: { hour: number; market: number; raise: number }
  spirit: number; worn: boolean
  /** (item 2032) the most spirit the owner can have, over a hundred once he's eaten well (game/staff/bossVigor) */
  most?: number
  /** (the staff's) their feeling for the owner, its band's name, the three they were taken on for, how they stand up to a busy night and how winning they are */
  bond?: number; stage?: string
  stats?: { skill: number; speed: number; stamina: number; nerve: number; charm: number }
}

const two = (n: number) => String(n).padStart(2, '0')
/** a moment of the game's (minutes from day 0) as the clock had it */
const hm = (at: number) => { const m = ((at % 1440) + 1440) % 1440; return `${two(Math.floor(m / 60))}:${two(m % 60)}` }
const hrs = (min: number) => (min / 60).toFixed(1)

/**
 * (item 2001, the owner's 「這邊介面要優化，且要layout好畫面」: `shots/2001/owner.png`, seven bars run together in two columns, no two of them beginning in line, the bond's word alone in the last
 * place) How they are and what they can do, apart: what changes from day to day a line each, its name, its bar, its number and it in a word, the four in line down the two; and
 * what they were taken on for five alike in a row, as their seven days are over them: its number to be read, its bar to be measured against the next one's
 */
const State = ({ label, v, word, cls, most = 100 }: { label: string; v: number; word: string; cls: string; most?: number }) => (
  <span className={cls}><span>{label}</span><i><b style={{ width: `${(v / most) * 100}%` }} /></i><em>{v}{most > 100 && <s>/{most}</s>}</em><small>{word}</small></span>
)
/** red from 80, grey under 60, as on the applicants' cards (Office's Stat); their charm never low, as there */
const Skill = ({ label, v, charm }: { label: string; v: number; charm?: boolean }) => (
  <li className={v >= 80 ? 'is-high' : v < 60 && !charm ? 'is-low' : ''}><small>{label}</small><b>{v}</b><i><s style={{ width: `${v}%` }} /></i></li>
)

export function StaffSheet({ lang, of }: { lang: Lang; of: SheetOf }) {
  const t = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const { live, att, pay } = of
  // (today's own in place of what was kept of it from an opening earlier the same day)
  const days = (live ? [...att.filter((x) => x.d !== live.d), live] : att).slice(-ATT_DAYS)
  const [picked, setPicked] = useState<number | null>(null)
  // (the day picked; else today, or the last they worked)
  const day = days.find((x) => x.d === picked) ?? live ?? [...days].reverse().find((x) => x.s === 'in') ?? days[days.length - 1]
  const state = (w: DayWork) => (w.s === 'off' ? t('休假', '休み', 'Off') : w.s === 'none' ? (w === live ? t('未到', '未着', 'Due') : t('缺勤', '欠勤', 'Absent'))
    : w.late ? t('遲到', '遅刻', 'Late') : t('上班', '出勤', 'In'))
  const mon = live ? monthWith(of.mon, live, att.some((x) => x.d === live.d && x.s === 'in')) : of.mon
  const sum = (v: number) => money(v)
  return (
    <div className="sheet">
      {pay && (
        <p className="sheet-hour"><span>{t('時薪', '時給', 'Hourly pay')}</span><b>{sum(pay.hour)}</b>
          <small><FitLine min={9}>{`${t('行情', '相場', 'going rate')} ${sum(pay.market)}${pay.raise ? ` / ${pay.raise > 0 ? t('加薪', '昇給', 'raise') : t('減薪', '減給', 'cut')} ${pay.raise > 0 ? '+' : '-'}${sum(Math.abs(pay.raise))}` : ''}`}</FitLine></small></p>
      )}
      {day ? (
        <section className="sheet-day">
          <h5>{t(`第 ${day.d} 天`, `${day.d} 日目`, `Day ${day.d}`)}{day === live && <em>{of.gone ? t('已下班', '退勤済み', 'gone home') : of.resting ? t('休息中', '休憩中', 'on their break') : t('營業中', '営業中', 'open now')}</em>}
            {day.s === 'in' && <span>{hm(day.from!)}–{day === live && !of.gone ? t('現在', '現在', 'now') : hm(day.to!)}</span>}</h5>
          {day.s !== 'in' ? <p className="sheet-none">{day.s === 'off' ? t('休假，不支薪', '休み、給与なし', 'Off, not paid')
            : day === live ? t('還沒到店', 'まだ来ていない', 'Not in yet') : t('排了班沒有來，不支薪', '当番だが来なかった、給与なし', 'On the rota but not in, not paid')}</p> : (<>
            {!!day.late && <p className="sheet-none is-late">{t(`遲到 ${day.late} 分鐘`, `${day.late} 分の遅刻`, `${day.late} min late`)}</p>}
            {pay ? (
              <table><tbody>
                <tr><th>{t('底薪', '基本給', 'Base pay')}</th><td>{hrs(day.min!)} {t('小時', '時間', 'h')}</td><td>{sum(day.base!)}</td></tr>
                <tr className={day.over ? '' : 'is-nil'}><th>{t('加班加給', '残業割増', 'Overtime')}</th><td>{hrs(day.overMin!)} {t('小時', '時間', 'h')} +25%</td><td>{sum(day.over!)}</td></tr>
                <tr className={day.night ? '' : 'is-nil'}><th>{t('深夜加給', '深夜割増', 'Night pay')}</th><td>{hrs(day.nightMin!)} {t('小時', '時間', 'h')} +25%</td><td>{sum(day.night!)}</td></tr>
                {/* (item 1975: their break, out of the shop and out of their pay) */}
                {!!day.rest && <tr className="is-nil"><th>{t('休息', '休憩', 'Break')}</th><td>{day.rest} {t('分', '分', 'min')}</td><td>{t('不計薪', '無給', 'unpaid')}</td></tr>}
                {/* (item 1992: drinks of the shop's on their own account) */}
                {!!day.tab && <tr><th>{t('飲料記帳', '飲み物のツケ', 'Drinks on tab')}</th><td>{t(`${day.tabs} 瓶`, `${day.tabs} 本`, `${day.tabs}`)}</td><td>−{sum(day.tab)}</td></tr>}
                <tr className="is-sum"><th>{day === live && !of.gone ? t('目前合計', 'ここまでの計', 'So far') : t('當天薪水', '当日の給与', 'Paid')}</th><td /><td>{sum(payOfDay(day))}</td></tr>
              </tbody></table>
            ) : <p className="sheet-none">{t(`開店 ${hrs(day.min!)} 小時`, `営業 ${hrs(day.min!)} 時間`, `Open ${hrs(day.min!)} h`)}</p>}
          </>)}
        </section>
      ) : null}
      {!pay && <p className="sheet-none">{t('自己的店，不領薪水', '自分の店なので給料はなし', 'His own shop: no wages')}</p>}
      {pay && mon && mon.days > 0 && mon.m === monthOf(days[days.length - 1]?.d ?? 1) && (
        <p className="sheet-month"><span>{t('這個月累計', '今月の累計', 'This month')}</span>
          <small>{t(`${mon.days} 天・${hrs(mon.min)} 小時`, `${mon.days} 日・${hrs(mon.min)} 時間`, `${mon.days} day${mon.days > 1 ? 's' : ''}, ${hrs(mon.min)} h`)}</small><b>{sum(payOfDay(mon))}</b></p>
      )}
      <h5 className="sheet-att-h"><Glyph id="calendar" size={12} className="is-lead" />{t('最近七天出缺勤', '直近 7 日の勤怠', 'Last seven days')}</h5>
      {days.length ? (
        <ul className="sheet-att">
          {days.map((w) => (
            <li key={w.d}><button type="button" className={`is-${w.s}${w.late ? ' is-late' : ''}`} aria-pressed={w === day} onClick={() => setPicked(w.d)}>
              <small><FitLine min={8}>{t(`第 ${w.d} 天`, `${w.d} 日目`, `Day ${w.d}`)}</FitLine></small><b><FitLine min={9}>{state(w)}</FitLine></b>
              <i>{w.overMin ? t('加班', '残業', 'OT') : w.s === 'in' ? `${hrs(w.min!)}h` : '—'}</i></button></li>
          ))}
        </ul>
      ) : <p className="sheet-none">{t('還沒有紀錄', 'まだ記録がない', 'No record yet')}</p>}
      <div className="sheet-how">
        <h5><Glyph id="person" size={12} className="is-lead" />{t('現在的狀態', '今の様子', 'How they are')}</h5>
        <div className="sheet-state">
          <State label={t('精神', '元気', 'Spirit')} v={of.spirit} most={of.most} cls={of.worn ? 'is-worn' : of.spirit < 50 ? 'is-low' : 'is-spirit'}
            word={of.worn ? t('疲勞', '疲労', 'Worn out') : of.spirit < 50 ? t('有點累', '疲れ気味', 'Flagging') : of.spirit < 80 ? t('還好', 'まずまず', 'Fine') : t('飽滿', '絶好調', 'Fresh')} />
          {of.bond !== undefined && <State label={t('好感', '好感度', 'Bond')} v={of.bond} cls="is-bond" word={of.stage ?? ''} />}
        </div>
        {of.stats && (<>
          <h5><Glyph id="star" size={12} className="is-lead" />{t('本事', '腕前', 'What they can do')}</h5>
          <ul className="sheet-skills">
            <Skill label={t('手藝', '腕', 'Skill')} v={of.stats.skill} /><Skill label={t('速度', '速さ', 'Speed')} v={of.stats.speed} /><Skill label={t('體力', '体力', 'Stamina')} v={of.stats.stamina} />
            {/* (items 1914, 1945: how they stand up to a busy night; how winning they are) */}
            <Skill label="EQ" v={of.stats.nerve} /><Skill label={CHARM_WORD[lang]} v={of.stats.charm} charm />
          </ul>
        </>)}
      </div>
    </div>
  )
}
