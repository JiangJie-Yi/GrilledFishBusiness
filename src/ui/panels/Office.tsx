import { ownerName } from '@/data/owner'
import { CHARM_WORD, charmDoes } from '@/data/charmLines'
import { OWNER_TIES } from '@/data/heartNews'
import { charmOf, SEEN } from '@/game/staff/charm'
import { nerveOf } from '@/game/staff/nerve'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { spiritMost, spiritOf as ownSpirit } from '@/game/staff/bossVigor'
import { personName } from '@/data/people'
import { canDismiss } from '@/game/staff/hiring'
import { createPortal } from 'react-dom'
import { useEffect, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { askTab, OFFICE_FOCUS, officeFocusAt, onOfficeFocus } from '@/ui/kit/officeFocus'
import { useDrag } from '@/ui/kit/useDrag'
import { tl, type Lang } from '@/data/i18n'
import { peopleIn } from '@/data/peopleText'
import type { Dish } from '@/data/menu'
import { hireCap, isTired, ROLE_EN, ROLES, SKILLS, TIERS, type Role, type Worker } from '@/data/staff'
import { atCounter, counterRoom, openPlaces } from '@/game/staff/counterCrew'
import { CANDIDATES, fillHires, pickHires, replaceOf, ROLLS_PER_DAY } from '@/game/staff/hiring'
import { DiceIcon, Glyph, SkillIcon, StatusIcon } from '@/ui/art/GameIcons'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { setTip } from '@/scene/interact/hoverTip'
import { lateBy, nightOf } from '@/game/staff/rotaPlan'
import { hoursOn } from '@/game/staff/rotaView'
import { dutyOf, type Rota, signedFor, WEEK_DAYS, worksOn } from '@/game/staff/shifts'
import { DUTY_NAME, DUTY_WORD } from '@/data/dutyText'
import { Avatar } from '@/ui/art/Avatar'
import { CharmTag } from '@/ui/art/CharmTag'
import { MateTag } from '@/ui/art/MateTag'
import { NatureTag } from '@/ui/art/NatureTag'
import { ownerTie } from '@/game/staff/companion'
import { natureWord } from '@/data/natures'
import { bondWith, natureOf } from '@/game/staff/nature'
import { Relations } from './Relations'
import { FitLine } from '@/ui/kit/FitLine'
import { WeekRota } from './WeekRota'
import { WeekStrip } from './WeekStrip'
import type { Three } from '@/game/staff/courtship'
import type { Ties } from '@/game/staff/romance'
import { BOND_DELTA, bondOf, CUT_BOND, CUT_MAX, moodWord, PRAISE_AFTER_H, RAISE_MAX, RAISE_STEP, raiseBond, stageOf } from '@/game/staff/affinity'
import { DORM_CAP, lodgeAtHiring, lodgeWhy, NO_BOND, SAYS_FIRST, wantsLodging } from '@/game/staff/lodging'
import type { GiftId } from '@/game/staff/gifts'
import { money, moneyFigure } from '@/data/currency'

/** (item 1224) a request's card asked for from the log: lit this long (its glow's two pulses, styles' ofc-asked); asked for longer ago than
 * ASK_FRESH_MS (the panel's first loading, its tab turned), not lit again */
const ASK_LIT_MS = 2600, ASK_FRESH_MS = 8000
/** the office's tabs: the kitchen's notebook, the staff, the books; the staff's relations chart (item 323). (Item 1900: the recipe book's
 * dishes are in the kitchen's own list) */
export type OfficeTab = 'book' | 'staff' | 'rota' | 'ledger' | 'bonds'

type Props = {
  dish: Dish
  lang: Lang
  cash: number
  hired: Record<string, Rota>
  /** the business day by the count of them (game/world/shopState's dutyDay): what's done once a day done already or not */
  today: number
  /** `w` taken on in `out`'s place, their week theirs */
  onSwap: (w: Worker, out: Worker) => void
  /** (item 2029) `lodged`, with a place upstairs there and then */
  onHire: (w: Worker, lodged?: boolean) => void
  /** the dice: how many draws of the applicants again by hand are left today, and drawing one (the owner's) */
  rollsLeft: number
  onRoll: () => void
  onFire: (w: Worker) => void
  /** the shop's open: no one can be let go until it's shut */
  shopOpen?: boolean
  /** (item 323) each pair of the staff's feeling for each other, the shop's atmosphere (0..100), how many days till the staff can be taken
   * out to dinner again (0: now) and what it'd cost; a word of praise for one of them, the dinner for those on today. (Item 1679) the same of
   * the staff trip, all of them hired, on a day the shop's shut */
  pairs: Record<string, number>
  /** (item 1684) what's between each pair beyond their bond: going out, at odds (game/staff/romance) */
  ties?: Ties
  /** (item 1960) three of them in it at once; two at odds sat down for a word; the owner's answer to the two after him: the relations tab's */
  three?: Three | null
  onTalkTo?: (a: string, b: string) => void
  onChoose?: (pick: string) => void
  atmos: number
  mealWait: number
  mealCost: number
  tripWait: number
  tripCost: number
  onPraise: (w: Worker) => void
  onMeal: () => void
  onTrip: () => void
  /** (item 370) whether a word of praise means anything now (game/affinity's canPraise), their hours on today; their pay an hour and the going
   * rate for them; a raise or a cut */
  praiseOk?: (w: Worker) => boolean
  hoursOf?: (w: Worker) => number
  payOf?: (w: Worker) => number
  marketOf?: (w: Worker) => number
  onPay?: (w: Worker, dir: 1 | -1) => void
  /** (item 361, game/lodging) how many live upstairs; their asking answered, an offer, moving out */
  lodgers?: number
  onLodge?: (w: Worker, act: 'yes' | 'no' | 'offer' | 'out') => void
  /** (item 696, game/gifts, game/companion) a gift for one of them; her asking to stay answered, or his companion asked to be one of the staff
   * again: the relations tab's */
  onGift?: (w: Worker, g: GiftId) => void
  onStay?: (w: Worker, act: 'yes' | 'no' | 'end') => void
  /** the owner's own tiredness (0..100, item 444): his spirit round his face in the roster */
  bossFatigue?: number
  /** (item 2032) how far over the usual hundred his most spirit is */
  vigor?: number
  /** (item 1860) a face on the roster clicked: their card (ui/panels/StaffPop) opened there, their pay and attendance out; the owner's by 'owner' */
  onCard: (id: string, x: number, y: number, by: { left: number; right: number; foot: number }) => void
  onClose: () => void
  /** which tab is showing, and the research notebook and the books to show in their own */
  tab: OfficeTab
  onTab: (t: OfficeTab) => void
  book: ReactNode
  ledger: ReactNode
  /** (item 1858) the week's rota, its own page: the nights gone by, and what's done on it; (item 1948) `night`, which of its nights is tonight's, or the next: the calendar's
   * (game/staff/rotaView's rotaNight; `today` counts those the shop's opened) */
  rota: Pick<ComponentProps<typeof WeekRota>, 'days' | 'auto' | 'onDuty' | 'onPlan' | 'onCopy'> & { night: number }
  /** start the business over (wipes the save) */
  onReset: () => void
  owner: string
}

/** what moves the bond, in a line each way (items 359, 370, 361) */
// (item 1969: what anyone makes of them; each takes some more to heart, some less, by their nature: the tag by their age says which)
const BOND_HOW = {
  zh: '每個人看性格多一點或少一點　↑ 稱讚（上班滿 4 小時，一天一次）+3｜員工聚餐 +6｜員工旅遊 +14｜休息夠 +1｜加薪 +5 起｜薪水高於行情 每天 +1｜住二樓（想住的人）每天 +1　↓ 超過 10 小時 -2｜累壞 -3｜發不出薪水 -8｜減薪 -8｜薪水低於行情 每天 -1｜拒絕住宿 -4',
  ja: '性格によって多少ちがう　↑ 褒める（4時間以上、1日1回）+3｜食事会 +6｜社員旅行 +14｜よく休む +1｜昇給 +5〜｜相場より高い 毎日 +1｜二階住み（希望者）毎日 +1　↓ 10時間超え -2｜疲労 -3｜給料未払い -8｜減給 -8｜相場より低い 毎日 -1｜住み込み拒否 -4',
  en: 'More or less for each, by their nature. Up: praise (after 4 h, once a day) +3 | staff dinner +6 | staff trip +14 | rested +1 | a raise +5 and down | pay over the going rate +1 a day | living upstairs (if wanted) +1 a day   Down: past 10 h -2 | worn out -3 | unpaid -8 | a cut -8 | pay under the going rate -1 a day | lodging refused -4',
}
/** a 1..100 rating as a short bar, with its number */
const Stat = ({ label, v }: { label: string; v: number }) => (
  <span className="ofc-stat" title={`${label} ${v}`}>
    <span>{label}</span>
    <i><b style={{ width: `${v}%` }} className={v >= 80 ? 'is-high' : v < 60 ? 'is-low' : ''} /></i>
    <em>{v}</em>
  </span>
)
/** (item 1945) how winning they are, as a bar as the rest are, and in a word whom it draws; most have some, so it's never drawn as low (as the rest are under 60); greyed for a job the customers
 * never see, where it does nothing. Pointed at, what it does */
const CharmStat = ({ w, lang }: { w: Worker; lang: Lang }) => {
  const v = charmOf(w), seen = SEEN.has(w.role), word = CHARM_WORD[lang], hint = charmDoes(w.look.female, seen)[lang]
  return <>
    <span className={`ofc-stat is-charm${seen ? '' : ' is-idle'}`} aria-label={`${word} ${v}`} onPointerEnter={() => setTip({ title: `${word} ${v}`, hint })} onPointerLeave={() => setTip(null)}>
      <span>{word}</span>
      <i><b style={{ width: `${v}%` }} className={v >= 80 ? 'is-high' : ''} /></i>
      <em>{v}</em>
    </span>
    <small className={`ofc-draws${seen ? '' : ' is-idle'}`}>{!seen ? tl(lang, '內場不受影響', '厨房では効果なし', 'none in the kitchen') : w.look.female ? tl(lang, '吸引男客', '男性客を呼ぶ', 'draws men in') : tl(lang, '吸引女客', '女性客を呼ぶ', 'draws women in')}</small>
  </>
}
/** (item 2029) the staff strip's order after the owner: with him, the first line full of the kitchen's and the counter's eight places, the second the floor's, the stock room's and the part-timers' */
const STRIP: readonly Role[] = ['manager', 'chef', 'sous', 'cashier', 'server', 'stock', 'part']
/** (item 444: the owner's; item 1666, the owner's 「精神統一像老闆那樣做在外圈」: everyone's, on the roster and on their card) one's spirit round their
 * face: a faint track and the spirit's arc from the top round, green, amber below half (`is-low` on the face's holder), red worn out (`is-worn`);
 * under them an ink rim, from inside the face's own inked edge to under the ring (item 1761, the owner's 「SVG頭像有白邊感，要處理掉」: the 38 px
 * face's edge ends 18.8 px out and the ring begins at 19.2, the paper showed between them, a pale line all round the face) */
const SPIRIT_C = 2 * Math.PI * 20.5
/** (`over` item 2032: how far past the usual hundred the owner's most spirit's come: the ring's last stretch, gilt, for what's over) */
const SpiritRing = ({ spirit, over = 0 }: { spirit: number; over?: number }) => (
  <svg className="ofc-seat-spirit" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="18.9" />
    <circle cx="22" cy="22" r="20.5" />
    <circle cx="22" cy="22" r="20.5" strokeDasharray={`${(SPIRIT_C * spirit) / (100 + over)} ${SPIRIT_C}`} />
    {over > 0 && <circle cx="22" cy="22" r="20.5" strokeDasharray={`0 ${(SPIRIT_C * 100) / (100 + over)} ${SPIRIT_C}`} opacity={spirit > 100 ? 1 : 0.5} />}
  </svg>
)
const spiritOf = (fatigue: number) => Math.round(100 - fatigue)
const spiritCls = (fatigue: number) => (isTired(fatigue) ? ' is-worn' : spiritOf(fatigue) < 50 ? ' is-low' : '')

/**
 * The back office of the shop on screen: 人事, the kitchen and the floor as places to fill — the owner as head chef,
 * two cooks, someone on the floor and at the till — each filled with a face, or open, with the people who could
 * fill it. (Buying in is done on the 試做 board itself, tag by tag.)
 */
export function Office({ dish, lang, cash, hired, onHire, onFire, onClose, onReset, owner, tab, onTab, book, ledger, rota: { night, ...rota }, shopOpen = false, rollsLeft, onRoll, today, onSwap,
  pairs, ties, atmos, mealWait, mealCost, tripWait, tripCost, onPraise, onMeal, onTrip, praiseOk, hoursOf, payOf, marketOf, onPay, lodgers = 0,
  onLodge, onGift, onStay, three, onTalkTo, onChoose, bossFatigue = 0, vigor = 0, onCard }: Props) {
  const roles = ROLES[dish.id] ?? []
  const people = CANDIDATES[dish.id] ?? []
  const ja = lang === 'ja'
  // (what runs between two words: ・ in Chinese and Japanese, a comma in English)
  const dot = lang === 'en' ? ', ' : '・'
  // (English for what has it; the rest falls back to the Chinese)
  const EN: Record<string, string> = { 一鍵徵人: 'Hire all', 人事: 'Staff', '大廚（你）': 'Head chef (you)', 女: 'F', 廚房: 'Kitchen', 手藝: 'Skill', 歲: ' yrs',
    '營業中不能解雇，請先閉店': 'Can’t dismiss while open: close first', 現金: 'Cash',
    男: 'M', 精神: 'Spirit', 經營: 'Office', 帳簿: 'Ledger', 老闆: 'Owner', 解雇: 'Dismiss', 速度: 'Speed', 重新開始遊戲: 'Start over', 雇用: 'Hire', 全: 'All', 班別: 'Shift', 疲勞: 'Tired', 空缺: 'Open', '能力減半・動作變慢': 'Half as able, slower', 替換: 'Swap in', '營業中不能替換，請先閉店': 'Not while open: close the shop first', 體力: 'Stamina', 點我徵人: 'Hiring',
    關閉: 'Close', 大廚: 'Head chef' }
  const roleOf = (r: { role: Role; zh: string; ja: string }, short = false) =>
    ja ? r.ja : lang === 'en' ? ROLE_EN[r.role] ?? r.zh : short ? r.zh.split('（')[0] : r.zh
  const t = (zh: string, jp: string) => (ja ? jp : lang === 'en' ? EN[zh] ?? zh : zh)
  /** the same with its English given (what's put together, a number in it, isn't in EN's table) */
  const t3 = (zh: string, jp: string, en: string) => (ja ? jp : lang === 'en' ? en : zh)
  const drag = useDrag('office')
  // (a skill's label taken away with the office, if it was up when it shut)
  useEffect(() => () => setTip(null), [])
  // (two shifts' worth of every job (game/shifts, the owner's), for the one-click hiring: one a shift at the counter (item 1409), where two may be,
  // the second the player's to take on; item 1666: the manager too, as the auto-run takes him on (game/staff/hiring's fillHires); the wages are the
  // shift on duty's)
  const openHires = fillHires(people, roles, hired)
  // (item 1549: the counter's two places a shift its cashiers' and the manager's together: one more of them taken on only with room for them on a
  // shift (game/staff/counterCrew's counterRoom); a shift's button, only one it has room on)
  const counterHands = people.filter((x) => atCounter(x.role) && hired[x.id]).map((x) => ({ id: x.id, role: x.role, shift: hired[x.id].shift }))
  const roomFor = (role: string) => !atCounter(role) || counterRoom(role, counterHands)
  // (item 1975: what an hour's pay is for, on an applicant's)
  const hoursWord = (role: Role) => ((h) => t3(`一天 ${h} 小時（含備料與收店）；22:00–05:00 加 25%，超過 8 小時再加 25%`, `1日 ${h} 時間（仕込み・片付け込み）。22時～5時は 25% 増、8時間を超えた分も 25% 増`,
    `${h} hours a day, getting ready and closing up included; +25% from 22:00 to 05:00, +25% past eight hours`))(signedFor(role))
  const counterFull = t3('櫃台的人手滿了（收銀與掌櫃合計，同時最多坐兩位）', 'カウンターは満員（レジと番頭を合わせて、同時に 2 人まで）', 'The counter’s full (cashiers and the manager, two of them at a time)')
  // (who'd like to live in, said as they come for the job: item 1975, the owner's 「多半會要求主動住下來」, of the managers; item 2029, his 「一般會希望能供住」, of the part-timers. Taken on with a place
  // upstairs there and then while there's a bed; all of them taken, said so by the button, and they can be taken on without. Not given it, they ask for it once they've worked a night or two)
  const wishTag = (w: Worker) => SAYS_FIRST.has(w.role) && wantsLodging(w.id, w.role) && ((why) => (
    <em className="ofc-lodge is-ask" title={t3(`${why.zh}：雇用時就能一起答應，沒答應的話，上班兩晚後會來問`, `${why.ja}：雇うときに一緒に決められる。決めなければ二晩働いたあとに願い出る`,
      `${why.en}: settle it as you hire, or they'll ask after two nights`)}>{t3('希望供住', '住込み希望', 'Wants a room')}</em>))(lodgeWhy(w.id, w.role))
  const hireBy = (w: Worker, full = false, then?: () => void) => {
    const room = full ? null : lodgeAtHiring(w.id, w.role, lodgers), take = (lodged?: boolean) => { onHire(w, lodged); then?.() }
    return (<>
      {room === 'offer' && <button type="button" onClick={() => take(true)} title={t3(`二樓還有 ${DORM_CAP - lodgers} 張床：今天就搬進來`, `二階はあと ${DORM_CAP - lodgers} 床：今日から住み込み`, `${DORM_CAP - lodgers} beds free upstairs: moves in today`)}>
        <Glyph id="home" size={12} className="is-lead" />{t3('雇用並供住', '住み込みで雇う', 'Hire + room')}</button>}
      <button type="button" className={room === 'offer' ? 'is-plain' : undefined} disabled={full} onClick={() => take()}>
        <Glyph id="hire" size={12} className="is-lead" />{room === 'offer' ? t3('只雇用', '通いで雇う', 'Hire only') : t('雇用', '雇う')}</button>
      {room === 'full' && <small className="ofc-full" title={t3('先雇用也可以，有床空出來再邀', '先に雇って、空いたら誘える', 'Take them on now, and offer it when a bed is free')}>{t3('二樓住滿了', '二階は満室', 'Upstairs is full')}</small>}
    </>)
  }
  const onToday = (w: Worker) => !!hired[w.id] && worksOn(hired[w.id], night)
  // (item 1948: each of the seven nights to come, who's in and when, for the strip on each one's card)
  const crew = people.filter((w) => hired[w.id]), weekOn = Array.from({ length: WEEK_DAYS }, (_, i) => hoursOn(crew, hired, night + i))
  // (what tonight's come to: each one's shift at what they're paid now, raises and cuts in (item 370), the premiums in and the break out (item 1975: the rota's own, rotaPlan's nightOf;
  // it was the whole crew's hourly pay together, and twelve hours of it))
  const tonight = nightOf(crew.map((w) => ({ id: w.id, role: w.role, wage: payOf ? payOf(w) : w.wage })), hired, night, lateBy(rota.days))
  // (taking someone on in a full job (替換): who they'd replace, chosen from those in it, the two compared side by side first (the owner's));
  // and a word as it's done
  const [swap, setSwap] = useState<{ w: Worker; out: string } | null>(null)
  const [done, setDone] = useState<string | null>(null)
  // (an open place clicked: its job's applicants listed; an applicant being dragged: their job, its open places lit)
  const [picking, setPicking] = useState<string | null>(null)
  const [dragRole, setDragRole] = useState<string | null>(null)
  usePanelSound(!!swap)
  useEsc(!!swap, () => setSwap(null))
  useEffect(() => { if (!done) return; const k = window.setTimeout(() => setDone(null), 2600); return () => window.clearTimeout(k) }, [done])
  const roleName = (role: string) => { const r = roles.find((x) => x.role === role); return r ? roleOf(r) : role }
  // (item 1224: a request's card asked for from the day's log's button (ui/kit/officeFocus): once 人事 is up, brought into view as the roster's
  // faces bring it, and lit a moment; only as it's asked for (this panel loaded on its first opening, a moment after), not each time the tab's
  // turned back to)
  const focusAt = useSyncExternalStore(onOfficeFocus, officeFocusAt)
  useEffect(() => {
    if (!focusAt || tab !== 'staff' || (OFFICE_FOCUS.ask && askTab(OFFICE_FOCUS.ask) === 'bonds') || !OFFICE_FOCUS.staff || performance.now() - focusAt > ASK_FRESH_MS) return
    const el = document.getElementById(`ofc-${OFFICE_FOCUS.staff}`)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.remove('is-asked')
    void el.offsetWidth
    el.classList.add('is-asked')
    const k = window.setTimeout(() => el.classList.remove('is-asked'), ASK_LIT_MS)
    return () => { window.clearTimeout(k); el.classList.remove('is-asked') }
  }, [focusAt, tab])
  /** (item 1860) a face on the roster clicked: their card, beside this panel */
  const card = (id: string, e: React.MouseEvent<HTMLElement>) => {
    const p = e.currentTarget.closest('.office')!.getBoundingClientRect(), r = e.currentTarget.closest('.ofc-roster')!.getBoundingClientRect()
    onCard(id, e.clientX, e.clientY, { left: p.left, right: p.right, foot: r.bottom })
  }
  // (put on the page itself, over the menu and everything else)
  return createPortal(
    <>
    <h2 className="dock-title" aria-hidden="true">{lang === 'en' ? 'Office' : t('經營', '経営')}<small lang="en">OFFICE</small></h2>
    <section className="office" aria-label={t('經營', '事務所')} style={drag.move}>
      <header {...drag.handle}>
        {/* (item 1610, the owner's 「Button 都要加入 icon」: each tab its picture before its word: the books a ledger, the staff two of them, their
            relations two hearts, the kitchen a pot) */}
        <div className="ofc-tabs" role="tablist">
          {/* (the books first: the cash button top right opens them; the cash itself shows there, not again here) */}
          <button type="button" role="tab" data-tab="ledger" aria-selected={tab === 'ledger'} onClick={() => onTab('ledger')}><Glyph id="ledger" size={14} />{t('帳簿', '帳簿')}</button>
          <button type="button" role="tab" data-tab="staff" aria-selected={tab === 'staff'} onClick={() => onTab('staff')}><Glyph id="staff" size={14} />{t('人事', '人事')}</button>
          {/* (item 1858: who's in on which night, ui/panels/Rota) */}
          <button type="button" role="tab" data-tab="rota" aria-selected={tab === 'rota'} onClick={() => onTab('rota')}><Glyph id="calendar" size={14} />{t3('班表', 'シフト', 'Rota')}</button>
          {/* (beside 人事, the staff's relations (item 323)) */}
          <button type="button" role="tab" data-tab="bonds" aria-selected={tab === 'bonds'} onClick={() => onTab('bonds')}><Glyph id="bonds" size={14} />{t3('關係', '関係', 'Relations')}</button>
          <button type="button" role="tab" data-tab="book" aria-selected={tab === 'book'} onClick={() => onTab('book')}><Glyph id="pot" size={14} />{t('廚房', '厨房')}</button>
        </div>
        <button type="button" className="panel-x" onClick={onClose} aria-label={t('關閉', '閉じる')}>×</button>
      </header>
      {tab === 'book' ? book : tab === 'rota' ? <div className="ofc-staff"><WeekRota people={people} roles={roles} hired={hired} lang={lang} today={night} shopOpen={shopOpen} payOf={(w) => (payOf ? payOf(w) : w.wage)} {...rota} /></div> : tab === 'ledger' ? <div className="ofc-ledger ledger">{ledger}</div>
        : tab === 'bonds' ? <div className="ofc-bonds"><Relations people={people} hired={hired} pairs={pairs} ties={ties} atmos={atmos} today={today} night={night} lang={lang}
          cash={cash} lodgers={lodgers} roleName={roleName} onGift={onGift} onStay={onStay} three={three} onTalkTo={onTalkTo} onChoose={onChoose} /></div> : (
        <div className="ofc-staff" onScroll={(e) => { e.currentTarget.querySelector('.ofc-roster-bar')?.classList.toggle('is-scrolled', e.currentTarget.scrollTop > 2) }}>
          {/* the team as it stands, a strip of seats by job (the owner's: the big cards took over half the panel): the owner, then each job's
              places, a small round face with its shift on it, or a dashed ring where one's open; a face opens their card by it (item 1860: their pay and
              attendance) and brings the list down to them, an open ring hires the best value for the job */}
          <div className="ofc-roster-bar">
          <div className="ofc-roster">
            <div className="ofc-roster-group">
              <span className="ofc-roster-role"><FitLine>{t('大廚', '大将')}</FitLine></span>
              <span className="ofc-roster-seats">
                {/* (his spirit round his face (item 444): green, amber as he tires, red worn out; asleep on his futon down in the shop, a 睡 by
                    it) */}
                {(() => {
                  const spirit = ownSpirit(bossFatigue, vigor), worn = isTired(bossFatigue), asleep = BOSS_BODY.bed === 'asleep' || BOSS_BODY.bed === 'laying'
                  return (
                    <button type="button" className={`ofc-seat is-owner${spiritCls(bossFatigue)}`} onClick={(e) => card('owner', e)}
                      title={`${ownerName(owner, lang)}${dot}${t('大廚（你）', '大将（あなた）')}${dot}${t('精神', '元気')} ${spirit}${vigor ? ` / ${spiritMost(vigor)}` : ''}${worn ? `${dot}${t('疲勞', '疲労')}` : ''}${asleep ? `${dot}${t3('在一樓打地舖睡', '一階で布団を敷いて寝ている', 'asleep on a futon downstairs')}` : ''}`}>
                      <Avatar id="owner" look={{ female: false, age: 'middle' }} role="owner" size={38} />
                      <SpiritRing spirit={spirit} over={vigor} />
                      {asleep && <span className="ofc-seat-zz">{t3('睡', '寝', 'Zz')}</span>}
                    </button>
                  )
                })()}
              </span>
            </div>
            {/* (item 2029: the kitchen's and the counter's on the first line, the floor's, the stock room's and the part-timers' on the second: eight places to each) */}
            {[...roles].sort((a, b) => STRIP.indexOf(a.role) - STRIP.indexOf(b.role)).map((r) => {
              const mine = people.filter((x) => x.role === r.role && hired[x.id])
              const best = pickHires(people.filter((x) => x.role === r.role && !hired[x.id]), [{ role: r.role, max: 1 }], {})[0]
              // (item 1982, the owner's 「這個可以Remove」: the open places only those someone can still be taken on for; the counter full, none, and a job with
              // nobody in it either not on the strip at all)
              const places = mine.length + openPlaces(r.role, hireCap(r) - mine.length, counterHands)
              if (!places) return null
              return (
                <div key={r.role} className={`ofc-roster-group is-${r.role}`} style={{ '--seats': places } as CSSProperties}>
                  <span className="ofc-roster-role"><FitLine>{roleOf(r, true)}</FitLine></span>
                  <span className="ofc-roster-seats">
                    {Array.from({ length: places }, (_, i) => {
                      const w = mine[i]
                      if (w) {
                        // (item 1666: their spirit round their face, as the owner's)
                        const duty = dutyOf(hired[w.id], night), f = hired[w.id].fatigue, tie = ownerTie(hired[w.id])
                        return (
                          <button key={i} type="button" className={`ofc-seat${spiritCls(f)}${onToday(w) ? '' : ' is-off'}`}
                            title={`${personName(w, lang)}${tie ? `${dot}${OWNER_TIES[tie][w.look.female ? 'f' : 'm'][lang]}` : ''}${dot}${t('精神', '元気')} ${spiritOf(f)}${isTired(f) ? `${dot}${t('疲勞', '疲労')}` : ''}`}
                            onClick={(e) => { document.getElementById(`ofc-${w.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); card(w.id, e) }}>
                            <Avatar id={w.id} look={w.look} role={w.role} size={38} />
                            <SpiritRing spirit={spiritOf(f)} />
                            {duty !== 'off' && <span className={`ofc-shift-tag is-${duty}`}>{t3(...DUTY_WORD[duty])}</span>}
                            {tie && <span className="ofc-seat-mate"><Glyph id={tie === 'married' ? 'rings' : 'heart'} size={9} /></span>}
                          </button>
                        )
                      }
                      // (an open place: clicked, who could fill it listed under the strip; an applicant of this job dragged onto it, taken on)
                      const fits = dragRole === r.role
                      return (
                        <button key={i} type="button" className={`ofc-seat is-open${fits ? ' is-drop' : ''}${picking === r.role ? ' is-picking' : ''}`} disabled={!best}
                          onClick={() => setPicking((p) => (p === r.role ? null : r.role))}
                          onDragOver={(e) => { if (fits) e.preventDefault() }}
                          onDrop={(e) => { e.preventDefault(); const w = people.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (w && w.role === r.role && !hired[w.id]) onHire(w); setDragRole(null) }}
                          title={best ? t3('點一下選人，或把應徵者拖到這裡', 'クリックで選ぶ／応募者をここへドラッグ', 'Click to choose, or drag an applicant here') : ''}>
                          <span className="ofc-seat-ring"><Glyph id="plus" size={11} /><small>{t('空缺', '空き')}</small></span>
                        </button>
                      )
                    })}
                  </span>
                </div>
              )
            })}
          </div>
          {/* (the place clicked: who could fill it, each with what they're paid and a button to take them on) */}
          {picking && (() => {
            const can = people.filter((x) => x.role === picking && !hired[x.id])
            const r = roles.find((x) => x.role === picking)!
            const full = people.filter((x) => x.role === picking && hired[x.id]).length >= hireCap(r) || !roomFor(r.role)
            return (
              <div className="ofc-pick">
                <b>{t3(`選擇要指派至【${roleName(picking)}】的夥伴`, `【${roleName(picking)}】に入れる人を選ぶ`, `Choose someone for ${roleName(picking)}`)}
                  {/* (item 2029: how many beds there are for those who'd like one) */}
                  {SAYS_FIRST.has(r.role) && <small>{lodgers < DORM_CAP ? t3(`二樓還有 ${DORM_CAP - lodgers} 張床`, `二階はあと ${DORM_CAP - lodgers} 床`, `${DORM_CAP - lodgers} beds free upstairs`) : t3('二樓住滿了', '二階は満室', 'Upstairs is full')}</small>}</b>
                <ul>
                  {can.map((w) => (
                    <li key={w.id}>
                      <Avatar id={w.id} look={w.look} role={w.role} size={30} />
                      <span className="ofc-pick-who"><FitLine>{personName(w, lang)}</FitLine><small>{w.look.female ? t('女', '女性') : t('男', '男性')}{dot}{w.years}{t('歲', '歳')}{wishTag(w)}</small>
                        <span className="ofc-pick-traits"><NatureTag w={w} lang={lang} /><CharmTag w={w} lang={lang} /><Traits w={w} lang={lang} /></span></span>
                      {/* (their three, and their nerve (item 1914), as bars, as on their card below (the owner's: a glance shows the strong and the weak)) */}
                      <span className="ofc-pick-stats ofc-stars">
                        <Stat label={t('手藝', '腕')} v={w.skill} />
                        <Stat label={t('速度', '速さ')} v={w.speed} />
                        <Stat label={t('體力', '体力')} v={w.stamina} />
                        <Stat label="EQ" v={nerveOf(w)} />
                        <CharmStat w={w} lang={lang} />
                      </span>
                      {/* (item 2029: their pay over what's pressed, as on their card below: side by side, the name was left a finger's width) */}
                      <span className="ofc-pick-go"><b className="money" title={hoursWord(w.role)}>{money(w.wage)}<small>/h</small></b>{hireBy(w, full, () => setPicking(null))}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })()}
          </div>
          <p className="ofc-today">{t3(`第 ${today} 營業日：${weekOn[0].size} 人上班`, `${today} 日目：${weekOn[0].size} 人出勤`, `Day ${today}: ${weekOn[0].size} on duty`)}</p>
          {/* (the staff meal (まかない) for those on today, once a day, paid from the cash; and the shop's air as it is (item 323)): a row of
              their own under the day's note (in the wages' row they ran over its words). Item 1247, the owner's 「這邊改成員工聚餐」: named a
              dinner together (員工聚餐, 食事会), what it does the same */}
          <div className="ofc-care">
            {/* (item 1679, the owner's 「應該是外出吃，可以增加員工旅遊」: the dinner's out now, every three days; the trip beside it, every two
                weeks, all of them, only while shut; the days still to go on each, when there are) */}
            <button type="button" className="ofc-meal" disabled={mealWait > 0 || mealCost <= 0 || cash < mealCost} onClick={onMeal}
              title={cash < mealCost && mealWait <= 0 ? t3('現金不夠', '現金が足りない', 'Not enough cash') : mealWait > 0 ? t3(`${mealWait} 天後才能再聚餐（三天一次）`, `次の食事会は ${mealWait} 日後（3 日に 1 回）`, `Another in ${mealWait} day${mealWait > 1 ? 's' : ''} (one every three days)`)
                : t3(`收店後帶今天上班的人出去吃（${money(mealCost)}），好感度 +6，一起去的人彼此 +3`,
                  `閉店後、今日のスタッフと外で食事（${money(mealCost)}）、好感度 +6、一緒に行った人同士 +3`,
                  `Take today's crew out to eat after closing (${money(mealCost)}): bond +6, +3 between those who went`)}>
              <Glyph id="cheers" size={13} className="is-lead" />{t3('員工聚餐', '食事会', 'Staff dinner')}
              {mealWait > 0 && <small className="ofc-wait">{t3(`${mealWait} 天後`, `${mealWait} 日後`, `in ${mealWait} d`)}</small>}</button>
            <button type="button" className="ofc-meal" disabled={shopOpen || tripWait > 0 || tripCost <= 0 || cash < tripCost} onClick={onTrip}
              title={cash < tripCost && tripWait <= 0 ? t3('現金不夠', '現金が足りない', 'Not enough cash') : tripWait > 0 ? t3(`${tripWait} 天後才能再去旅遊（兩星期一次）`, `次の社員旅行は ${tripWait} 日後（2 週間に 1 回）`, `Another in ${tripWait} day${tripWait > 1 ? 's' : ''} (one a fortnight)`)
                : shopOpen ? t3('營業中不能去，收店後再說', '営業中は行けない。閉店後に', 'Not while open: after closing')
                : t3(`全店的人包車出去玩一天（${money(tripCost)}），好感度 +14、疲勞全消，彼此 +6`,
                  `店のみんなで日帰り旅行（${money(tripCost)}）、好感度 +14、疲れが全部取れる、互いに +6`,
                  `A day out for the whole crew (${money(tripCost)}): bond +14, all tiredness gone, +6 between each pair`)}>
              <Glyph id="trip" size={13} className="is-lead" />{t3('員工旅遊', '社員旅行', 'Staff trip')}
              {tripWait > 0 && <small className="ofc-wait">{t3(`${tripWait} 天後`, `${tripWait} 日後`, `in ${tripWait} d`)}</small>}</button>
            <span className="ofc-mood" title={t3('工作氣氛：大家對老闆與彼此的好感度，影響做事的速度', '職場の空気：店主と互いへの好感度。作業の速さに影響',
              'The atmosphere: how they all feel for you and each other; it speeds or slows the work')}>
              {t3('氣氛', '空気', 'Mood')} {[t3('冷淡', 'ぎすぎす', 'cold'), t3('生硬', 'ぎこちない', 'stiff'), t3('普通', 'ふつう', 'usual'), t3('融洽', 'なごやか', 'good'), t3('熱絡', 'にぎやか', 'warm')][moodWord(atmos)]}</span>
          </div>
          <div className="ofc-wages">
            {/* (two lines of their own, neither broken: the night's, and how many of them it's for under it) */}
            <span className="ofc-wages-sum" title={t3('從到班算到下班，休息不計薪。一班 8 小時：22 點後加 25% 深夜加給，超過 8 小時再加 25%（日本勞動基準法）',
              '出勤から退勤まで、休憩は除く。一番 8 時間：22 時以降は深夜割増 25%、8 時間を超えるとさらに 25%（労働基準法）',
              'From clocking in to going home, the break left out. A shift is 8 hours: 25% more after 22:00, 25% more again past 8 hours (the Labour Standards Act of Japan)')}>
              <b>{t3(`今晚的人事成本約 ${money(tonight.pay)}`, `今夜の人件費 約 ${money(tonight.pay)}`, `Tonight’s wages: about ${money(tonight.pay)}`)}</b>
              <small>{t3(`${weekOn[0].size} 位上班，含深夜、加班加給`, `${weekOn[0].size} 名出勤、深夜・残業割増込み`, `${weekOn[0].size} in, night and overtime pay with it`)}</small></span>
            {/* every open job filled at once, by who's the best value for their pay */}
            <button type="button" className="ofc-hireall" disabled={!openHires.length}
              onClick={() => { for (const w of openHires) onHire(w) }}
              title={t3('每個空缺各雇一位最划算的人', '空いている枠に一番お得な人を雇う', 'One of the best value for each empty place')}><Glyph id="hire" size={13} className="is-lead" />{t('一鍵徵人', 'おまかせ採用')}</button>
            {/* (the dice: the applicants drawn again, twice a day; a new lot comes each day by itself as well) */}
            <button type="button" className="ofc-roll" disabled={rollsLeft <= 0} onClick={onRoll}
              title={t3(`重新刷新應徵名單（每天 ${ROLLS_PER_DAY} 次，隔天重置；每天也會自動換一批）`, `応募者を引き直す（1 日 ${ROLLS_PER_DAY} 回、翌日リセット。毎日自動でも入れ替わる）`,
                `Draw the applicants again (${ROLLS_PER_DAY} a day, back tomorrow; a new lot comes each day by itself too)`)}>
              <DiceIcon />{t3('刷新', '引き直し', 'Reroll')} {rollsLeft}/{ROLLS_PER_DAY}</button>
          </div>
          {roles.map((r) => {
            const mine = people.filter((w) => w.role === r.role && hired[w.id])
            const open = people.filter((w) => w.role === r.role && !hired[w.id])
            return (
              <div key={r.role} className={`ofc-role is-${r.role}`}>
                <h4>{roleOf(r)} <small>{mine.length}/{hireCap(r)}</small></h4>
                {mine.map((w) => (
                  <div key={w.id} id={`ofc-${w.id}`} className="ofc-person is-hired">
                    {/* (item 2007, the owner's 「人事介面有些壅擠優化一下」: `shots/2007/owner.png`, four lines of small pink buttons, 解雇 level with 稱讚.) Four things apart, each in its own place on every
                        card: who they are; how they feel for him, and a word of praise for it; what they're paid, stepped up and down where it stands, and where they live; and under a rule
                        their nights, and in the far corner, quiet, letting them go. What's pressed stands in one column at the right */}
                    {/* (item 1666, the owner's 「精神統一像老闆那樣做在外圈。這一條可以拿掉。」: their spirit round their face, as on the roster, its number right under the ring) */}
                    <span className={`ofc-face${spiritCls(hired[w.id].fatigue)}`}>
                      <span><Avatar id={w.id} look={w.look} role={w.role} size={38} /><SpiritRing spirit={spiritOf(hired[w.id].fatigue)} /></span>
                      <small>{t('精神', '元気')} {spiritOf(hired[w.id].fatigue)}</small>
                      {isTired(hired[w.id].fatigue) && <em className="ofc-tired" title={t('能力減半・動作變慢', '能力半減・動きが遅い')}>{t('疲勞', '疲労')}</em>}
                    </span>
                    <div className="ofc-who">
                      <b className="ofc-name">{personName(w, lang)}<MateTag tie={ownerTie(hired[w.id])} female={w.look.female} lang={lang} /><span className={`ofc-tag-who${w.look.female ? ' is-f' : ''}`}>
                        {w.look.female ? t('女', '女性') : t('男', '男性')}{dot}{w.years}{t('歲', '歳')}</span><NatureTag w={w} lang={lang} /><CharmTag w={w} lang={lang} /><Traits w={w} lang={lang} /></b>
                      <div className="ofc-facts">
                      {/* (their feeling for the owner, and a word of praise, once a day (item 323)) */}
                      {(() => {
                        // (its band, what it does, how far to the next, and what moves it (items 359, 370))
                        const b = Math.round(bondOf(hired[w.id].bond)), st = stageOf(b), nm = (x: { zh: string; ja: string; en: string }) => t3(x.zh, x.ja, x.en)
                        const next = st.next ? t3(`再 ${st.toNext} 到「${st.next.zh}」`, `あと ${st.toNext} で「${st.next.ja}」`, `${st.toNext} more to ${st.next.en}`) : t3('已經是最高', '最高の段階', 'At the top')
                        return (
                          <span className={`ofc-bond is-st${st.k}`} title={`${t3('好感度', '好感度', 'Bond')} ${b}（${nm(st.stage)}）：${nm(st.stage.does)}｜${next}\n${BOND_HOW[lang === 'ja' ? 'ja' : lang === 'en' ? 'en' : 'zh']}`}>
                            <small>{t3('好感', '好感度', 'Bond')}</small><span><i><b style={{ width: `${b}%` }} /></i><em>{b}</em><span className="ofc-stage">{nm(st.stage)}</span></span>
                          </span>
                        )
                      })()}
                      {(() => {
                        const done = hired[w.id].praised === today, ok = praiseOk ? praiseOk(w) : !done
                        const h = hoursOf?.(w) ?? 0, gain = bondWith(natureOf(w), 'praise', BOND_DELTA.praise)
                        return (
                          <button type="button" className="ofc-act is-praise" disabled={!ok} onClick={() => onPraise(w)}
                            title={done ? t3('今天已經稱讚過了', '今日はもう褒めた', 'Already praised today')
                              : ok ? t3(`今天上了 ${h.toFixed(1)} 小時的班，稱讚${w.look.female ? '她' : '他'}（好感 +${gain}，一天一次）`, `今日 ${h.toFixed(1)} 時間働いた。褒める（好感度 +${gain}、1日1回）`, `On ${h.toFixed(1)} h today: praise them (bond +${gain}, once a day)`)
                                : t3(`今天還沒有值得稱讚的表現（上班滿 ${PRAISE_AFTER_H} 小時後才能稱讚）`, `まだ褒めるほどの働きがない（${PRAISE_AFTER_H} 時間働いてから）`, `Nothing to praise yet (after ${PRAISE_AFTER_H} hours on today)`)}>
                            {done ? <><Glyph id="check" size={11} className="is-lead" />{t3('已稱讚', '褒めた', 'Praised')}</> : <><Glyph id="thumb" size={11} className="is-lead" />{t3('稱讚', '褒める', 'Praise')}</>}</button>
                        )
                      })()}
                      {/* (their pay, a raise or a cut (item 370): the one button each side of it, how far it's been moved after it) */}
                      {(() => {
                        const pay = payOf ? payOf(w) : w.wage, mk = marketOf?.(w) ?? w.wage, raised = pay - w.wage, nat = natureOf(w)
                        const up = bondWith(nat, 'raise', raiseBond(Math.max(0, raised))), down = bondWith(nat, 'cut', CUT_BOND)
                        const vs = pay >= mk * 1.1 ? t3('高於行情：每天好感 +1', '相場より高い：毎日好感度 +1', 'Over the going rate: bond +1 a day')
                          : pay < mk * 0.9 ? t3('低於行情：每天好感 -1', '相場より低い：毎日好感度 -1', 'Under the going rate: bond -1 a day') : t3('跟行情差不多', '相場並み', 'About the going rate')
                        return (
                          <span className="ofc-pay" title={t3(`時薪 ${money(pay)}（行情 ${money(mk)}）｜${vs}`, `時給 ${money(pay)}（相場 ${money(mk)}）｜${vs}`, `${money(pay)}/h (going rate ${money(mk)}) | ${vs}`)}>
                            <small>{t3('時薪', '時給', 'Pay')}</small><span>
                              <span className="ofc-stepper">
                                <button type="button" aria-label={t3('減薪', '減給', 'Cut')} disabled={raised <= -CUT_MAX} onClick={() => onPay?.(w, -1)}
                              title={t3(`減薪 ${money(RAISE_STEP)}/時：好感 ${down}`, `時給 ${money(RAISE_STEP)} 下げる：好感度 ${down}`, `A cut of ${money(RAISE_STEP)}/h: bond ${down}`)}><Glyph id="minus" size={11} /></button>
                                <b>{money(pay)}</b>
                                <button type="button" aria-label={t3('加薪', '昇給', 'Raise')} disabled={raised >= RAISE_MAX} onClick={() => onPay?.(w, 1)}
                              title={t3(`加薪 ${money(RAISE_STEP)}/時：這次好感 +${up}，之後遞減`, `時給 ${money(RAISE_STEP)} 上げる：今回は好感度 +${up}、以後減る`, `A raise of ${money(RAISE_STEP)}/h: bond +${up} this time, less after`)}><Glyph id="plus" size={11} /></button>
                              </span>
                              {raised !== 0 && <em className={raised > 0 ? 'is-up' : 'is-down'}>{raised > 0 ? '+' : '−'}{moneyFigure(Math.abs(raised))}</em>}
                            </span>
                          </span>
                        )
                      })()}
                      {/* (living upstairs, asked for, offered, moving out (item 361)) */}
                      {(() => {
                        const r = hired[w.id], full = lodgers >= DORM_CAP
                        const why = lodgeWhy(w.id, w.role), wy = t3(why.zh, why.ja, why.en)
                        const home = (where: string, why?: string) => <b className="ofc-room" title={why}>{where}</b>
                        if (r.lives) return (<>
                          {home(t3('住二樓', '二階住み', 'Lives upstairs'), t3('住在二樓：不用通勤；想住的人每天好感 +1', '二階に住む：通勤なし。住みたかった人は毎日好感度 +1', 'Lives upstairs: no commute; bond +1 a day if they wanted it'))}
                          <button type="button" className="ofc-act" onClick={() => onLodge?.(w, 'out')}
                              title={wantsLodging(w.id, w.role) ? t3(`請${w.look.female ? '她' : '他'}搬出（想住下來的，好感 -6）`, '出てもらう（住みたいので好感度 -6）', 'Ask them to move out (they want to stay: bond -6)') : t3(`請${w.look.female ? '她' : '他'}搬出`, '出てもらう', 'Ask them to move out')}>
                            <Glyph id="moveOut" size={11} className="is-lead" />{t3('請搬出', '退去', 'Move out')}</button>
                        </>)
                        // (their own asking (item 1158, the owner's 「我剛剛還沒請它邀住宿它就來了」: 「想住二樓 准」 read as nothing of theirs, the
                        // 准 taken for an offer): who asked said, and the answer to it worded as one, 答應 or 婉拒)
                        if (r.lodgeAsk !== undefined) return (
                          <span className="ofc-room is-ask">
                            <em className="ofc-lodge is-ask" title={wy}>{t3(`${w.look.female ? '她' : '他'}想住二樓`, '住み込み希望', 'Asks to live in')}</em>
                            <button type="button" className="ofc-act" disabled={full} onClick={() => onLodge?.(w, 'yes')}
                              title={full ? t3(`二樓已住滿（${DORM_CAP} 人）`, `二階は満室（${DORM_CAP} 人）`, `Upstairs is full (${DORM_CAP})`) : t3(`答應${w.look.female ? '她' : '他'}自己提的：${wy}`, `許可：${wy}`, `Yes to their asking: ${wy}`)}><Glyph id="check" size={11} className="is-lead" />{t3('答應', '許可', 'Yes')}</button>
                            <button type="button" className="ofc-act" onClick={() => onLodge?.(w, 'no')}
                              title={t3(`婉拒：好感 ${bondWith(natureOf(w), 'lodgeNo', NO_BOND)}，一星期內不再提`, `断る：好感度 ${bondWith(natureOf(w), 'lodgeNo', NO_BOND)}、1週間は言わない`, `No: bond ${bondWith(natureOf(w), 'lodgeNo', NO_BOND)}, won't ask for a week`)}><Glyph id="ban" size={11} className="is-lead" />{t3('婉拒', '断る', 'No')}</button>
                          </span>
                        )
                        return (<>
                          {home(t3('通勤', '通い', 'Commutes'))}
                          <button type="button" className="ofc-act" disabled={full} onClick={() => onLodge?.(w, 'offer')}
                              title={full ? t3(`二樓已住滿（${lodgers}/${DORM_CAP}）`, `二階は満室（${lodgers}/${DORM_CAP}）`, `Upstairs is full (${lodgers}/${DORM_CAP})`)
                                : t3(`邀他住二樓（${lodgers}/${DORM_CAP}）：想住的人一定答應，不想住的看好感`, `二階に誘う（${lodgers}/${DORM_CAP}）：住みたい人は必ず、そうでない人は好感度次第`,
                                  `Offer the room upstairs (${lodgers}/${DORM_CAP}): yes if they want it, else as fond as they are`)}>
                            <Glyph id="home" size={11} className="is-lead" />{t3('邀住宿', '住み込み', 'Offer room')}</button>
                        </>)
                      })()}
                      </div>
                      {/* (items 1858, 1948: their next seven nights off the week's rota, tonight's first, along the foot of the card; to the rota to change them) */}
                      <div className="ofc-nights">
                        <WeekStrip w={w} rota={hired[w.id]} on={weekOn} people={crew} today={night} lang={lang} onOpen={() => onTab('rota')} />
                        <button type="button" className="ofc-fire" disabled={!canDismiss(shopOpen)} onClick={() => { if (canDismiss(shopOpen)) onFire(w) }}
                      title={canDismiss(shopOpen) ? undefined : t('營業中不能解雇，請先閉店', '営業中は解雇できません。先に閉店してください')}><Glyph id="dismiss" size={12} className="is-lead" />{t('解雇', '解雇')}</button>
                      </div>
                    </div>
                  </div>
                ))}
                {/* (who could fill it, shown when the job's full too (the owner's: they went missing): only not hireable till a place opens) */}
                {open.map((w) => (
                  <div key={w.id} className="ofc-person" draggable
                    onDragStart={(e) => { e.dataTransfer.setData('text/plain', w.id); e.dataTransfer.effectAllowed = 'move'; setDragRole(w.role) }}
                    onDragEnd={() => setDragRole(null)}>
                    <Avatar id={w.id} look={w.look} role={w.role} />
                    <div className="ofc-who">
                      <b className="ofc-name">{personName(w, lang)}<span className={`ofc-tag-who${w.look.female ? ' is-f' : ''}`}>
                        {w.look.female ? t('女', '女性') : t('男', '男性')}{dot}{w.years}{t('歲', '歳')}</span><NatureTag w={w} lang={lang} /><CharmTag w={w} lang={lang} /><Traits w={w} lang={lang} />
                        {wishTag(w)}</b>
                      <span className="ofc-stars">
                        <Stat label={t('手藝', '腕')} v={w.skill} />
                        <Stat label={t('速度', '速さ')} v={w.speed} />
                        <Stat label={t('體力', '体力')} v={w.stamina} />
                        <Stat label="EQ" v={nerveOf(w)} />
                        <CharmStat w={w} lang={lang} />
                      </span>
                      <small className="ofc-note">{peopleIn(w.note, lang)}</small>
                      <small className="ofc-intro">{lang === 'en' ? `“${peopleIn(w.intro, lang, true)}”` : `「${peopleIn(w.intro, lang, true)}」`}</small>
                    </div>
                    <div className="ofc-hire">
                      <b className="money" title={hoursWord(w.role)}>{money(w.wage)}<small>/h</small></b>
                      {mine.length < hireCap(r) && roomFor(r.role)
                        ? hireBy(w)
                        // (item 1549: the counter full on both shifts, none of this job there to swap: nobody taken on at it)
                        : !mine.length
                        ? <button type="button" disabled title={counterFull}><Glyph id="hire" size={12} className="is-lead" />{t('雇用', '雇う')}</button>
                        // (the job full: taken on in place of the weakest there (the owner's: 雇用並替換); not while the shop's open, as firing isn't)
                        : (() => {
                            const out = replaceOf(mine), can = !!out && canDismiss(shopOpen)
                            return <button type="button" className="is-swap" disabled={!can} onClick={() => { if (out && can) setSwap({ w, out: out.id }) }}
                              title={!can ? t('營業中不能替換，請先閉店', '営業中は入れ替えできません') : t3('選擇要換掉誰，先比較再決定', '誰と入れ替えるか選んで比べる', 'Choose who goes, and compare first')}><Glyph id="swap" size={12} className="is-lead" />{t('替換', '入替')}</button>
                          })()}
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
          {/* (starting the whole business over, out of the way at the foot; the game's own card asks first, item 1588; its picture the rating
              drawer's tab's (item 1610)) */}
          <p className="ofc-foot"><button type="button" className="ofc-restart" onClick={onReset}><Glyph id="restart" size={12} className="is-lead" />{t3('另起爐灶', '一からやり直す', 'Start over')}</button></p>
        </div>
      )}
    </section>
    {swap && (() => {
      const { w } = swap
      const mine = people.filter((x) => x.role === w.role && hired[x.id])
      const o = mine.find((x) => x.id === swap.out) ?? mine[0]
      if (!o) return null
      const rows: [string, number, number, boolean][] = [
        [t('手藝', '腕'), o.skill, w.skill, false], [t('速度', '速さ'), o.speed, w.speed, false], [t('體力', '体力'), o.stamina, w.stamina, false],
        ['EQ', nerveOf(o), nerveOf(w), false], [CHARM_WORD[lang], charmOf(o), charmOf(w), false],
        [t3('時薪', '時給', 'Wage'), o.wage, w.wage, true],
      ]
      const confirm = () => {
        if (!canDismiss(shopOpen)) return
        onSwap(w, o)
        setSwap(null)
        setDone(t3(`${personName(w, lang)} 正式上任【${roleName(w.role)}】！`, `${personName(w, lang)} が【${roleName(w.role)}】に就任！`, `${personName(w, lang)} is now on as ${roleName(w.role)}!`))
      }
      return (
        <div className="ofc-swap-veil" onClick={() => setSwap(null)}>
          <div className="ofc-swap" role="dialog" aria-label={t3('選擇要替換的現役夥伴', '入れ替える人を選ぶ', 'Choose who to replace')} onClick={(e) => e.stopPropagation()}>
            <header>
              <b>{t3('選擇要替換的現役夥伴', '入れ替える人を選ぶ', 'Choose who to replace')}</b>
              <button type="button" className="panel-x" onClick={() => setSwap(null)} aria-label={t('關閉', '閉じる')}>×</button>
            </header>
            {/* (those in the same job: the one picked lit; the weakest picked to begin with) */}
            <ul className="ofc-swap-list">
              {mine.map((x) => (
                <li key={x.id}>
                  <button type="button" aria-pressed={x.id === o.id} onClick={() => setSwap({ w, out: x.id })}>
                    <Avatar id={x.id} look={x.look} role={x.role} />
                    <span><small>{roleName(x.role)}</small>{personName(x, lang)}</span>
                    <em>{t3(...DUTY_NAME[dutyOf(hired[x.id], night)])}</em>
                  </button>
                </li>
              ))}
            </ul>
            {/* (the two side by side: what each has, and what the change makes of it, better green, worse red (the wage the other way)) */}
            <table className="ofc-swap-cmp">
              <thead><tr><th /><th>{personName(o, lang)}</th><th>{personName(w, lang)}</th><th>{t3('差異', '差', 'Change')}</th></tr></thead>
              <tbody>
                {/* (item 1969: and what each is like) */}
                <tr><th>{t3('性格', '性格', 'Nature')}</th><td>{natureWord(natureOf(o), o.look.female)[lang]}</td><td>{natureWord(natureOf(w), w.look.female)[lang]}</td><td /></tr>
                {rows.map(([label, a, b, cost]) => {
                  const d = b - a, good = cost ? d < 0 : d > 0
                  return (
                    <tr key={label}>
                      <th>{label}</th>
                      <td>{cost ? `${money(a)}/h` : a}</td>
                      <td>{cost ? `${money(b)}/h` : b}</td>
                      <td className={d === 0 ? '' : good ? 'is-up' : 'is-down'}>{d !== 0 && <StatusIcon up={d > 0} />}{d > 0 ? '+' : ''}{cost ? money(d) : d}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <footer>
              <button type="button" className="ofc-swap-cancel" onClick={() => setSwap(null)}><Glyph id="close" size={12} className="is-lead" />{t3('取消', 'やめる', 'Cancel')}</button>
              <button type="button" className="ofc-swap-go" disabled={!canDismiss(shopOpen)} onClick={confirm}><Glyph id="swap" size={13} className="is-lead" />{t3('確認交接換人', '入れ替える', 'Swap them')}</button>
            </footer>
          </div>
        </div>
      )
    })()}
    {done && <div className="ofc-swap-done" role="status">{done}</div>}
    </>,
    document.body,
  )
}

/** someone's special skills (data/staff's SKILLS; the owner's), a chip after their name: its icon and name, in its quality's colour (特殊
 * green, 菁英 blue, 稀有 purple, 極品 dark gold); pointed at, the quality and what it does, in the shop's paper label */
function Traits({ w, lang }: { w: Worker; lang: Lang }) {
  if (!w.skills?.length) return null
  const ja = lang === 'ja'
  return <>{w.skills.map((k) => {
    const sk = SKILLS[k], tier = TIERS[sk.tier]
    // (pointed at: the quality and what it does in the shop's own paper label, as everything pointed at in the room says itself (the owner's))
    const title = `${ja ? tier.ja : lang === 'en' ? tier.en : tier.zh}${lang === 'en' ? ': ' : '・'}${ja ? sk.ja : lang === 'en' ? sk.en : sk.zh}`, hint = ja ? sk.jaSays : lang === 'en' ? sk.enSays : sk.zhSays
    return <em key={k} className={`ofc-trait is-${sk.tier}`} aria-label={`${title}：${hint}`}
      onPointerEnter={() => setTip({ title, hint })} onPointerLeave={() => setTip(null)}><SkillIcon id={k} />{ja ? sk.ja : lang === 'en' ? sk.en : sk.zh}</em>
  })}</>
}
