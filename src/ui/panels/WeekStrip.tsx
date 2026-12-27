import { DUTY_NAME, DUTY_WORD, WEEKDAY } from '@/data/dutyText'
import { tl, type Lang } from '@/data/i18n'
import { personName } from '@/data/people'
import type { Worker } from '@/data/staff'
import { breakPlan } from '@/game/staff/mealBreak'
import { inWith, spanText, type Span } from '@/game/staff/rotaView'
import { dutyOf, type Rota } from '@/game/staff/shifts'
import { dateAt } from '@/game/world/clock'
import { setTip } from '@/scene/interact/hoverTip'

/** how many of those in with them are named, by the page's language: English spells a name out about twice as long */
const NAMED: Record<Lang, number> = { zh: 4, ja: 4, en: 3 }

/**
 * (Item 1948, the owner's 「看不太懂班表的排法，且避免漸層」 of the four little orange and blue blurs that stood here) one of the staff's nights to come, on their card: today's hours in words (item 2007: under the word for today,
 * as a night's box is under its day), then a box a night with its day of the week over it, filled for one they work (the shift's word on it, in the colour its badge on their face has) and hollow for one off, today's framed. Pointed at,
 * a night says its hours and who else is in; clicked, to the whole shop's rota to change it. `on`: each night's crew with their hours (rotaView's hoursOn), today's first
 */
export function WeekStrip({ w, rota, on, people, today, lang, onOpen }: {
  w: Worker; rota: Rota; on: readonly ReadonlyMap<string, Span>[]; people: readonly Worker[]; today: number; lang: Lang; onOpen: () => void
}) {
  const t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en), now = on[0].get(w.id)
  const tip = (i: number) => {
    const date = dateAt({ day: today + i, minute: 0 }), md = `${date.getMonth() + 1}/${date.getDate()}`, day = tl(lang, ...WEEKDAY[date.getDay()]), duty = dutyOf(rota, today + i), span = on[i].get(w.id)
    const with_ = inWith(w.id, on[i]).map((id) => people.find((x) => x.id === id)).filter((x): x is Worker => !!x), more = with_.length - NAMED[lang]
    // (a name kept on one line: “Kaito” at the end of one, “Fujii” on the next)
    const names = with_.slice(0, NAMED[lang]).map((x) => personName(x, lang).replaceAll(' ', '\u00a0')).join(lang === 'en' ? ', ' : '、')
    // (item 1975: and when their break is, 45 minutes of it, an hour the whole night in; none for a short one, or with nobody to leave their place to)
    const rest = breakPlan(people, on[i]).get(w.id), at = rest ? spanText([rest[0], rest[0]]).slice(0, 5) : ''
    const mates = !span ? dutyOf(rota, today + i) === 'off' ? '' : t3('同時段的人比位置多，不用來', '持ち場が足りず出勤なし', 'No place for them: not in') : !with_.length ? t3('自己一個人上班', '一人で出勤', 'In by themselves')
      : more > 0 ? t3(`一起上班：${names} 等 ${with_.length} 人`, `一緒に出勤：${names} ほか ${more} 名`, `In with ${names} and ${more} more`) : t3(`一起上班：${names}`, `一緒に出勤：${names}`, `In with ${names}`)
    setTip({ title: t3(`週${day} ${md}　${tl(lang, ...DUTY_NAME[duty])}${span ? ` ${spanText(span)}` : ''}`, `${md}（${day}）${tl(lang, ...DUTY_NAME[duty])}${span ? ` ${spanText(span)}` : ''}`, `${day} ${md}: ${tl(lang, ...DUTY_NAME[duty])}${span ? ` ${spanText(span)}` : ''}`),
      hint: `${mates}｜${rest ? t3(`${at} 左右休息 ${rest[1] - rest[0]} 分。`, `${at} ごろ ${rest[1] - rest[0]} 分休憩。`, `${rest[1] - rest[0]} minutes’ break about ${at}. `) : ''}${t3('點一下去班表改', 'クリックでシフト表へ', 'Click to change it on the rota')}` })
  }
  return (
    <button type="button" className="ofc-week" onClick={() => { setTip(null); onOpen() }} onPointerLeave={() => setTip(null)}
      aria-label={t3('這七天的班，點一下去班表改', '7 日分のシフト。クリックで変更', 'Their next seven nights: click to change them')}>
      <span className="ofc-week-now"><small>{t3('今天', '今日', 'Today')}</small><b>{now ? spanText(now) : dutyOf(rota, today) === 'off' ? t3('休假', '休み', 'Off') : t3('人已滿', '満員', 'Full')}</b></span>
      {on.map((_, i) => {
        const duty = dutyOf(rota, today + i)
        return (
          <span key={i} className={`ofc-day${i ? '' : ' is-today'}`} onPointerEnter={() => tip(i)}>
            <small>{tl(lang, ...WEEKDAY[dateAt({ day: today + i, minute: 0 }).getDay()])}</small><i className={`duty-box is-${duty}`}>{tl(lang, ...DUTY_WORD[duty])}</i></span>
        )
      })}
    </button>
  )
}
