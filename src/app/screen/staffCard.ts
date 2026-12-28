// (item 1860) what one's card (ui/panels/StaffPop) shows of them: their job and how many nights a week in a line, their pay, their days and how they are
import { tl, type Lang } from '@/data/i18n'
import { isTired, ROLE_EN, type Job, type Worker } from '@/data/staff'
import { personName } from '@/data/people'
import { bondOf, stageOf } from '@/game/staff/affinity'
import { ownerTie } from '@/game/staff/companion'
import type { DayWork } from '@/game/staff/attendance'
import { weekFrom, type Rota } from '@/game/staff/shifts'
import { rotaDay } from '@/app/core/rotaDay'
import type { DayRecord } from '@/game/money/daySummary'
import { minutesOf } from '@/game/world/hours'
import { getClock } from '@/ui/kit/clockStore'
import { charmOf } from '@/game/staff/charm'
import { nerveOf } from '@/game/staff/nerve'
import type { StaffPopWho } from '@/ui/panels/StaffPop'

import { spiritMost, spiritOf as ownSpirit } from '@/game/staff/bossVigor'

const spiritOf = (fatigue: number) => Math.round(100 - fatigue)

export function staffCard(lang: Lang, w: Worker, r: Rota, job: Job | undefined, pay: { hour: number; market: number }, live: DayWork | null, gone: boolean, resting = false): StaffPopWho {
  const dot = lang === 'en' ? ', ' : '・', nights = weekFrom(r, rotaDay(false)).filter((d) => d !== 'off').length, { stage } = stageOf(r.bond)
  const role = job ? tl(lang, job.zh.split('（')[0], job.ja, ROLE_EN[job.role] ?? job.zh) : ''
  const about = [role, tl(lang, `一週 ${nights} 天`, `週 ${nights} 日`, `${nights} nights a week`), w.look.female ? tl(lang, '女', '女性', 'F') : tl(lang, '男', '男性', 'M'),
    tl(lang, `${w.years} 歲`, `${w.years} 歳`, `${w.years} yrs`)].join(dot)
  return { id: w.id, name: personName(w, lang), look: w.look, role: w.role, w, tie: ownerTie(r), about, sheet: { live, gone, resting, att: r.att ?? [], mon: r.mon, pay: { ...pay, raise: pay.hour - w.wage }, spirit: spiritOf(r.fatigue), worn: isTired(r.fatigue),
    bond: Math.round(bondOf(r.bond)), stage: tl(lang, stage.zh, stage.ja, stage.en), stats: { skill: w.skill, speed: w.speed, stamina: w.stamina, nerve: nerveOf(w), charm: charmOf(w) } } }
}

/** the owner's own: in every day the shop was open, by the books' days (their hours), and no pay; his spirit out of the most he can have (item 2032: `vigor` over the usual hundred) */
export function ownerCard(lang: Lang, name: string, fatigue: number, vigor: number, days: readonly DayRecord[], open: { day: number; from: string } | null): StaffPopWho {
  const worked = (d: number, from: string, to: number | null): DayWork => {
    const a = d * 1440 + (minutesOf(from) ?? 0), b = d * 1440 + (to ?? 0)
    // (shut past midnight: the next day's small hours)
    const end = b < a ? b + 1440 : b
    return { d, s: 'in', from: a, to: end, min: end - a }
  }
  const c = getClock()
  return { id: 'owner', name, look: { female: false, age: 'middle' }, role: 'owner', about: tl(lang, '老闆・大廚', '店主・大将', 'Owner and head chef'),
    sheet: { live: open ? { ...worked(open.day, open.from, 0), min: Math.max(0, Math.round(c.day * 1440 + c.minute) - open.day * 1440 - (minutesOf(open.from) ?? 0)) } : null,
      att: days.filter((x) => x.open && x.close).slice(-7).map((x) => worked(x.day, x.open!, minutesOf(x.close!))), spirit: ownSpirit(fatigue, vigor), most: spiritMost(vigor), worn: isTired(fatigue) } }
}
