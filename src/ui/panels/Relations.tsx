import { useState, useSyncExternalStore, type CSSProperties } from 'react'
import { OFFICE_FOCUS, officeFocusAt, onOfficeFocus } from '@/ui/kit/officeFocus'
import { personName } from '@/data/people'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import type { Worker } from '@/data/staff'
import { BOND_DELTA, BOND_STAGES, bondOf, moodWord, pairKey, pairNow, stageOf } from '@/game/staff/affinity'
import { fitOf, fitWhy, fitWord, natureOf } from '@/game/staff/nature'
import type { Fit } from '@/data/natures'
import { SCOLD_KEEP, SCOLD_PER_DAY, scoldedOften, scoldsWithin } from '@/game/staff/scold'
import { canGiftToday, GIFTS, giftOk, type GiftId, type Taste } from '@/game/staff/gifts'
import { hasRoom } from '@/game/staff/lodging'
import type { BondNote, Rota } from '@/game/staff/shifts'
import { everTogether, worksOn } from '@/game/staff/shifts'
import { Avatar } from '@/ui/art/Avatar'
import { CharmTag } from '@/ui/art/CharmTag'
import { MateTag } from '@/ui/art/MateTag'
import { NatureTag } from '@/ui/art/NatureTag'
import { ownerTie } from '@/game/staff/companion'
import { Glyph } from '@/ui/art/GameIcons'
import { GLYPHS } from '@/ui/art/glyphs'
import { FitLine } from '@/ui/kit/FitLine'
import { STATE_NAMES, STEP_NAMES } from '@/data/heartNews'
import { OWNER, type Three } from '@/game/staff/courtship'
import { mayTalk } from '@/game/staff/friction'
import { OWNER_HEART, heartOf, mateOf } from '@/game/staff/heartDay'
import { standOf, type Stand } from '@/game/staff/heartSay'
import { keepOff, lineOf, placeMarks, standMark, STAND_LOOK, STAND_ORDER } from './relStand'
import { partnerOf, ROOF_DELTA, type Ties } from '@/game/staff/romance'
import { money } from '@/data/currency'

/**
 * The relations chart beside 人事 (item 323, the owner's, 2026-11-18: 「人事旁放一個關係圖，是老闆與員工，員工與員工之間，以及誰留宿」): the
 * owner in the middle, the staff round them; a line from the owner to each, as thick and as warm a colour as their bond (red cold, grey as
 * it stands, green warm), and between each two of them a finer one the same way; a little house by those who live upstairs (and the
 * owner); a heart by his companion, a speech bubble by one asking him something; those not on today faded. Over it the shop's atmosphere
 * (工作氣氛), what they all feel together.
 *
 * And under it (item 696, the owner's, 2026-11-25: 「這邊做細緻一些，且可以送禮，好感度達到一定的女員工會詢問可否住下來…」) the one picked on
 * the chart (a click on a face) in full: who they are; their bond on its bar, the bands marked, what it does and how far to the next; her
 * asking to stay, to answer, or his companion's standing; the gifts (one a day, paid from the cash; what they made of those given them
 * known); the last few things that moved their bond; the others, closest first.
 *
 * (item 1969, the owner's 「增加性格系統…這會影響至面部表情，也多少跟EQ、人際關係」) What they're like is stamped by their name; the lines to the others stand out over the rest, and by
 * each other's face, how the two get on (game/staff/nature's fitOf): in tune, a note of music; sparks, a bolt; a strong one filled in. Under it, why, in a line.
 *
 * (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情…三角關係…處不來，爭執的問題」) Where there's something between two of them (or one and the owner), their line has its stage's colour and mark
 * (relStand), and the pointer on it says in a line under the chart how things stand and why; in the card, how far along the road the one picked is with whom, and what the owner can do: two who've
 * had words sat down for a talk; his answer to the two of them after him.
 */
const SIZE = 300, MID = SIZE / 2, RING = 112, FACE = 40
const warmth = (b: number) => (b >= 65 ? 'var(--bond-warm, #3f9a5a)' : b >= 40 ? 'var(--bond-mid, #9a8f80)' : '#c0503a')
const width = (b: number) => 1 + (bondOf(b) / 100) * 4
/** what moved a bond, in a few words each (a gift's name its own) */
const NOTE_WORDS: Record<string, [string, string, string]> = {
  praise: ['稱讚', '褒めた', 'Praised'], meal: ['員工聚餐', '食事会', 'Staff dinner'], trip: ['員工旅遊', '社員旅行', 'Staff trip'], raise: ['加薪', '昇給', 'A raise'], cut: ['減薪', '減給', 'A pay cut'],
  lodgeNo: ['住宿沒答應', '住み込みを断られた', 'Lodging turned down'], stayYes: ['答應她住下來', '住むのを承諾', 'Said yes to staying'],
  stayNo: ['沒答應她住下來', '申し出を断った', 'Said no to staying'], stayEnd: ['說好只當同事', '同僚に戻った', 'Back to colleagues'],
  night: ['跟老闆共度', '店主と過ごした', 'A night together'], day: ['一天下來', '一日を終えて', 'The day itself'],
  // (item 1645: come in for a night the auto-run called off)
  off: ['白跑一趟（店沒開）', '無駄足（休業）', 'Came in, no opening'],
  // (items 770, 796: after work)
  thanks: ['道聲辛苦了', 'お疲れさま', 'Thanked'], beer: ['一起喝一杯', '一杯やった', 'A beer together'], shogi: ['下了一盤將棋', '将棋を指した', 'Played shogi'],
  radio: ['一起聽棒球', '野球中継を聴いた', 'The ball game'], tea: ['一起喝茶', 'お茶を飲んだ', 'Tea together'], latebite: ['請吃宵夜', '夜食をご馳走', 'A late bite'],
  hometown: ['聊了家鄉', '故郷の話', 'Talked of home'],
  // (item 1694: told off by the owner, a word when worn out, a second time the same day; thanked after a rush got through)
  // (item 1960: turned down by him, or chosen)
  heart: ['感情的事', '恋の行方', 'A matter of the heart'],
  chide: ['被老闆說了一句', '店主にひと言', 'A word from you'], scold: ['被老闆念', '店主に叱られた', 'Told off'],
  nag: ['同一天又被念', '同じ日にまた叱られた', 'Told off again'], cheer: ['撐過尖峰被謝', 'ピーク後のねぎらい', 'Thanked after a rush'],
  treat: ['老闆請喝飲料', '飲み物をおごった', 'Stood a drink'],
  // (item 2032: the rare fish off the market, grilled for them, or what was left of one)
  feast: ['老闆烤魚犒賞', '焼き魚のごちそう', 'Treated to a fish'], supper: ['收店後一起吃魚', '閉店後の賄い', 'Fish after closing'],
}
const TASTE_WORDS: Record<Taste, [string, string, string]> = {
  love: ['很喜歡', '大好き', 'Loves it'], like: ['喜歡', '好き', 'Likes it'], meh: ['普通', 'ふつう', 'So-so'], dislike: ['不喜歡', '苦手', 'Not keen'],
}
const house = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`} className="rel-dorm">
    <path d="M-7 1 L0 -6 L7 1 L5 1 L5 7 L-5 7 L-5 1 Z" />
    <rect x="-1.6" y="2.5" width="3.2" height="4.5" />
  </g>
)
const heart = (x: number, y: number) => (
  <path className="rel-heart" transform={`translate(${x} ${y})`} d="M0 6 C-7 1 -7 -5 -3 -5.5 C-1.2 -5.7 -0.3 -4.6 0 -3.6 C0.3 -4.6 1.2 -5.7 3 -5.5 C7 -5 7 1 0 6 Z" />
)
/** (item 2007) the one married to him: the tag's two rings by their face, where his companion has the heart */
const rings = (x: number, y: number) => <g transform={`translate(${x - 8} ${y - 8})`} className="rel-rings">{GLYPHS.rings.map((p, k) => <path key={k} d={p.d} strokeWidth={p.stroke} className={p.stroke ? '' : 'is-stone'} />)}</g>
/** (item 1694) one told off by the owner of late: a cross little face (ui/art/glyphs' crossFace) on the line from him to them, red told off
 * often (game/staff/scold's scoldedOften). Drawn in the glyph's own 16 box, centred on the point */
const scoldMark = (x: number, y: number, often: boolean) => (
  <g transform={`translate(${x - 8.8} ${y - 8.8}) scale(1.1)`} className={`rel-scold${often ? ' is-often' : ''}`}>
    <path d="M8 1.6a6.4 6.4 0 1 1 0 12.8A6.4 6.4 0 1 1 8 1.6Z" className="rel-scold-disc" />
    {GLYPHS.crossFace.map((p, k) => <path key={k} d={p.d} strokeWidth={p.stroke} />)}
  </g>
)
/** (item 1969) how two get on, as a mark: in tune, or sparks between them (nothing much: none) */
const fitGlyph = (fit: Fit) => (fit > 1 ? 'notes' : fit > 0 ? 'note' : fit < 0 ? 'bolt' : null)
const fitInk = (fit: Fit) => warmth(50 + 16 * fit)
const fitMark = (x: number, y: number, fit: Fit) => {
  const g = fitGlyph(fit)
  return g && (
    <g transform={`translate(${x} ${y})`} className={`rel-fit${Math.abs(fit) > 1 ? ' is-strong' : ''}`} style={{ '--fit': fitInk(fit) } as CSSProperties}>
      <circle r="7.6" />
      <g transform="translate(-5 -5) scale(0.625)">{GLYPHS[g].map((p, k) => <path key={k} d={p.d} />)}</g>
    </g>
  )
}
/** (item 1960) the key's marks, and what each is called; those of the one picked listed at the most */
const STAND_KEY: readonly [Stand, { zh: string; ja: string; en: string }][] = [['warm', STEP_NAMES[1]], ['tease', STEP_NAMES[2]], ['spark', STEP_NAMES[3]], ['dating', STEP_NAMES[4]],
  ['spat', STATE_NAMES.spat], ['three', STATE_NAMES.three], ['row', STATE_NAMES.row], ['omen', STATE_NAMES.omen]]
const HEARTS_SHOWN = 4
/** (item 1969) those on each side listed at the most: the rest counted */
const PALS_SHOWN = 4
const bubble = (x: number, y: number) => (
  <g className="rel-ask-mark" transform={`translate(${x} ${y})`}>
    <path d="M-8 -6 H8 A2 2 0 0 1 10 -4 V3 A2 2 0 0 1 8 5 H-1 L-5 9 L-4 5 H-8 A2 2 0 0 1 -10 3 V-4 A2 2 0 0 1 -8 -6 Z" />
    <circle cx="-4" cy="-0.5" r="1.3" /><circle cx="0" cy="-0.5" r="1.3" /><circle cx="4" cy="-0.5" r="1.3" />
  </g>
)

export function Relations({ people, hired, pairs, ties = {}, atmos, today, night, lang, cash = 0, lodgers = 0, roleName = (r) => r, onGift, onStay, three = null, onTalkTo, onChoose }: {
  people: Worker[]; hired: Record<string, Rota>; pairs: Record<string, number>; atmos: number; lang: Lang
  /** the business day by the count of them (a gift a day, a week's scoldings), and which of the rota's nights is tonight's (item 1948: the calendar's) */
  today: number; night: number
  /** (item 1684) what's between each pair beyond their bond: going out, at odds (game/staff/romance) */
  ties?: Ties
  /** (item 696) the cash in hand (a gift's paid from it), how many live upstairs, each job's name; a gift given, her asking answered */
  cash?: number; lodgers?: number; roleName?: (role: string) => string
  onGift?: (w: Worker, g: GiftId) => void
  onStay?: (w: Worker, act: 'yes' | 'no' | 'end') => void
  /** (item 1960) three of them in it at once; two at odds sat down for a word; the owner's answer to the two after him (one's id, or 'none'), or his stepping back ('bow') */
  three?: Three | null; onTalkTo?: (a: string, b: string) => void; onChoose?: (pick: string) => void
}) {
  const t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const staff = people.filter((w) => hired[w.id])
  // (the one shown in full: one asking him something first, else the first of them; kept while the tab's up. Item 1224: her asking to stay
  // asked for from the day's log's button shown while it's still to be answered, unless a face's been clicked since (whichever's later);
  // answered, she's kept shown)
  const [pick, setPick] = useState<{ id: string; at: number } | null>(null)
  const focusAt = useSyncExternalStore(onOfficeFocus, officeFocusAt)
  const fid = OFFICE_FOCUS.staff
  const linked = fid && focusAt > (pick?.at ?? -1) && (OFFICE_FOCUS.ask === 'stay' ? (hired[fid]?.compAsk ?? -1) >= 0 : (OFFICE_FOCUS.ask === 'row' || OFFICE_FOCUS.ask === 'three') && !!hired[fid]) ? fid : null
  const asking = staff.find((w) => (hired[w.id].compAsk ?? -1) >= 0)
  const sel = staff.find((w) => w.id === (linked ?? pick?.id)) ?? asking ?? staff[0]
  const at = (k: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(1, staff.length)
    return { x: MID + Math.cos(a) * RING, y: MID + Math.sin(a) * RING }
  }
  const spots = staff.map((w, k) => ({ w, ...at(k), on: worksOn(hired[w.id], night), bond: bondOf(hired[w.id].bond) }))
  const words = [t3('冷淡', 'ぎすぎす', 'Cold'), t3('生硬', 'ぎこちない', 'Stiff'), t3('普通', 'ふつう', 'As usual'), t3('融洽', 'なごやか', 'Good'), t3('熱絡', 'にぎやか', 'Warm')]
  const nm = (x: { zh: string; ja: string; en: string }) => t3(x.zh, x.ja, x.en)
  const colon = lang === 'en' ? ': ' : '：'
  // (item 1960: how each two of them stand, the owner with each and they with one another: those whose line is drawn; and of those the ones with something to tell, the most telling first)
  const [over, setOver] = useState<string | null>(null)
  const nameBy = (id: string) => { const w = staff.find((x) => x.id === id); return w ? personName(w, lang) : id === OWNER ? t3('老闆', '店主', 'You') : id }
  const hearts = new Map(staff.map((w) => [w.id, heartOf(mateOf(w, hired[w.id], bondOf(hired[w.id].bond), worksOn(hired[w.id], night)))]))
  const lines = [
    ...spots.map((s) => ({ key: pairKey(OWNER, s.w.id), a: OWNER, b: s.w.id, from: { x: MID, y: MID }, to: { x: s.x, y: s.y }, v: s.bond, on: s.on, always: true })),
    ...spots.flatMap((a, i) => spots.slice(i + 1).map((b) => ({ key: pairKey(a.w.id, b.w.id), a: a.w.id, b: b.w.id, from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y }, v: pairNow(pairs, a.w.id, b.w.id, natureOf(a.w), natureOf(b.w)), on: a.on && b.on,
      // (only those who can be on the same day: a pair on different shifts never works together; and (item 1684) two living upstairs, under one roof whatever their shifts)
      always: everTogether(hired[a.w.id], hired[b.w.id], night) || (!!hired[a.w.id].lives && !!hired[b.w.id].lives) }))),
  ].map((l) => ({ ...l, is: standOf(l.a === OWNER ? OWNER_HEART : hearts.get(l.a)!, hearts.get(l.b)!, { t: ties[l.key], v: l.v, three, day: today, companion: l.a === OWNER && !!hired[l.b].companion, lang, name: nameBy }) }))
    .map((l) => ({ ...l, look: STAND_LOOK[l.is.stand] })).filter((l) => l.always || l.look)
  const telling = lines.filter((l) => l.look).sort((x, y) => STAND_ORDER.indexOf(x.is.stand) - STAND_ORDER.indexOf(y.is.stand) || y.v - x.v)
  const marks = placeMarks(telling.map((l) => ({ a: l.from, b: l.to })),
    keepOff({ x: MID, y: MID }, FACE, spots, spots.filter((s) => hired[s.w.id].lives), spots.filter((s) => scoldsWithin(hired[s.w.id].scolds, today) > 0)), { x: MID, y: MID })
  const feel = (l: { key: string; a: string; b: string }) => ({ onPointerEnter: () => setOver(l.key), onPointerLeave: () => setOver((k) => (k === l.key ? null : k)),
    onClick: () => setPick({ id: l.a === OWNER || l.b === sel?.id ? l.b : l.a, at: performance.now() }) })
  const told = lines.find((l) => l.key === over) ?? telling.find((l) => l.a === sel?.id || l.b === sel?.id) ?? null
  /** the owner's part in the three of them: his answer to give, or his to step back from */
  const his = !three ? null : three.x === OWNER ? (three.k === 3 ? 'answer' : null) : three.a === OWNER || three.b === OWNER ? 'bow' : null
  return (
    <div className="rel">
      <div className="rel-mood">
        <b>{t3('工作氣氛', '職場の空気', 'Atmosphere')}</b>
        <i><span style={{ width: `${Math.round(atmos)}%`, background: warmth(atmos) }} /></i>
        <em>{Math.round(atmos)}・{words[moodWord(atmos)]}</em>
      </div>
      {staff.length === 0 ? <p className="rel-none">{t3('還沒有員工', 'スタッフがいません', 'No staff yet')}</p> : (
        <div className="rel-chart" style={{ width: SIZE, height: SIZE }}>
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
            {/* (between each two of them, fine and dashed; the owner to each, solid, both by their bond. Item 1969: the one picked's lines over the rest) */}
            {lines.filter((l) => !l.look).map((l) => {
              const theirs = l.a === sel?.id || l.b === sel?.id, own = l.a === OWNER
              return <line key={l.key} x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} stroke={warmth(l.v)} strokeWidth={width(l.v) * (own ? 1 : theirs ? 0.6 : 0.4)} strokeDasharray={own ? undefined : '3 3'}
                opacity={own ? (l.on ? 0.95 : 0.35) : theirs || l.key === over ? 0.95 : l.on ? 0.4 : 0.2} />
            })}
            {/* (item 1960: something between them: their stage's colour, over the rest, and its mark; the pointer's anywhere near a line, not on its two pixels) */}
            {telling.map((l, k) => <path key={l.key} d={lineOf(l.from, l.to, marks[k].q)} fill="none" stroke={l.look!.ink} strokeWidth={l.look!.w + (l.key === over ? 1 : 0)} strokeDasharray={l.look!.dash} strokeLinecap="round" />)}
            {/* (those with something to tell felt over the rest where they cross, and their marks over those: a heart pointed at is what's told of) */}
            {[...lines.filter((l) => !l.look), ...telling].map((l) => <path key={l.key} d={lineOf(l.from, l.to, l.look && marks[telling.indexOf(l)].q)} className="rel-feel" {...feel(l)} />)}
            {telling.map((l, k) => <g key={l.key} className="rel-stand-at" {...feel(l)}>{standMark(marks[k].x, marks[k].y, l.look!)}</g>)}
            {/* (item 1694: and on it, a cross little face by each told off by him this past week) */}
            {spots.filter((s) => scoldsWithin(hired[s.w.id].scolds, today) > 0).map((s) => (
              <g key={`s-${s.w.id}`}>{scoldMark(s.x + (MID - s.x) * 0.36, s.y + (MID - s.y) * 0.36, scoldedOften(hired[s.w.id].scolds, today))}</g>
            ))}
            {/* (a little house by the owner and by each who lives upstairs (item 361: each their own matter); a heart by his companion, and a
                bubble by one asking to stay (item 696)) */}
            {house(MID + FACE * 0.62, MID - FACE * 0.62)}
            {spots.filter((s) => hired[s.w.id].lives).map((s) => <g key={s.w.id}>{house(s.x + FACE * 0.62, s.y - FACE * 0.62)}</g>)}
            {spots.map((s) => { const tie = ownerTie(hired[s.w.id]); return tie && <g key={s.w.id}>{(tie === 'married' ? rings : heart)(s.x - FACE * 0.62, s.y - FACE * 0.58)}</g> })}
            {spots.filter((s) => (hired[s.w.id].compAsk ?? -1) >= 0).map((s) => <g key={s.w.id}>{bubble(s.x - FACE * 0.7, s.y - FACE * 0.72)}</g>)}
          </svg>
          <span className="rel-face is-owner" style={{ left: MID - FACE / 2, top: MID - FACE / 2 }} title={t3('老闆（你）', '店主（あなた）', 'Owner (you)')}>
            <Avatar id="owner" look={{ female: false, age: 'middle' }} role="owner" size={FACE} />
          </span>
          {spots.map((s) => (
            <button type="button" key={s.w.id} data-id={s.w.id} className={`rel-face${s.on ? '' : ' is-off'}${sel?.id === s.w.id ? ' is-sel' : ''}`}
              style={{ left: s.x - FACE / 2, top: s.y - FACE / 2 }} onClick={() => setPick({ id: s.w.id, at: performance.now() })}
              title={`${personName(s.w, lang)}${colon}${t3('好感', '好感度', 'bond')} ${Math.round(s.bond)}`}>
              <Avatar id={s.w.id} look={s.w.look} role={s.w.role} size={FACE} />
              <small style={{ color: warmth(s.bond) }}>{Math.round(s.bond)}</small>
            </button>
          ))}
          {/* (item 1969: over the faces, how each gets on with the one picked) */}
          {sel && (
            <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" className="rel-fits">
              {spots.filter((s) => s.w.id !== sel.id).map((s) => <g key={s.w.id}>{fitMark(s.x + FACE * 0.52, s.y + FACE * 0.2, fitOf(natureOf(sel), natureOf(s.w)))}</g>)}
            </svg>
          )}
        </div>
      )}
      {/* (item 1960: how the two stand whose line the pointer's on; else the one picked's most telling; one line, always there: nothing moves as it's read) */}
      {staff.length > 0 && (
        <p className="rel-says">
          {told ? <><b style={{ color: told.look?.ink ?? warmth(told.v) }}>{nm(told.is.name)}</b><FitLine min={9}>{told.is.says}</FitLine></>
            : <FitLine min={9}>{t3('指到兩個人之間的線，看他們現在怎麼了', '線を指すと、二人の今がわかる', 'Point at a line to see how the two of them stand')}</FitLine>}
        </p>
      )}
      {/* (his answer to the two of them after him; or, one of the two himself, his stepping back) */}
      {three && his && (
        <div className="rel-ask is-three">
          <p><FitLine min={9}>{his === 'answer' ? t3(`${nameBy(three.a)}和${nameBy(three.b)}都在等你的答案`, `${nameBy(three.a)}と${nameBy(three.b)}が返事を待っている`, `${nameBy(three.a)} and ${nameBy(three.b)} are waiting for your answer`)
            : t3(`你和${nameBy(three.a === OWNER ? three.b : three.a)}都喜歡${nameBy(three.x)}`, `あなたも${nameBy(three.a === OWNER ? three.b : three.a)}も${nameBy(three.x)}が好き`, `Both you and ${nameBy(three.a === OWNER ? three.b : three.a)} like ${nameBy(three.x)}`)}</FitLine></p>
          <span>
            {his === 'answer' ? <>
              {[three.a, three.b].map((id) => <button type="button" key={id} onClick={() => onChoose?.(id)}><Glyph id="heart" size={12} className="is-lead" />{t3(`選${nameBy(id)}`, `${nameBy(id)}を選ぶ`, `Choose ${nameBy(id)}`)}</button>)}
              <button type="button" onClick={() => onChoose?.('none')} title={t3('兩個人都會很受傷，之後還是同事', '二人とも傷つくが、同僚のまま', 'Both will be hurt; colleagues as before')}><Glyph id="heartBreak" size={12} className="is-lead" />{t3('都不選', 'どちらも選ばない', 'Neither')}</button>
            </> : <button type="button" onClick={() => onChoose?.('bow')} title={t3('你退一步，讓他們兩個在一起', '身を引いて、二人を応援する', 'Step aside for the two of them')}><Glyph id="heartBreak" size={12} className="is-lead" />{t3('退出，祝福他們', '身を引く', 'Step aside')}</button>}
          </span>
        </div>
      )}
      {sel && (() => {
        const r = hired[sel.id], b = Math.round(bondOf(r.bond)), st = stageOf(b), name = personName(sel, lang)
        const asks = (r.compAsk ?? -1) >= 0, given = !canGiftToday(r, today)
        const who = { id: sel.id, female: sel.look.female, years: sel.years, role: sel.role }
        const tie = partnerOf(sel.id, ties), mateW = tie ? staff.find((o) => o.id === tie.other) : undefined
        const mate = tie && mateW ? { s: tie.s, w: mateW } : null
        const nat = natureOf(sel)
        const others = staff.filter((o) => o.id !== sel.id).map((o) => ({ o, n: natureOf(o), fit: fitOf(nat, natureOf(o)), v: Math.round(pairNow(pairs, sel.id, o.id, nat, natureOf(o))) }))
        const plain = others.filter((x) => !x.fit)
        const noteWhat = (n: BondNote) => (n.k === 'gift' ? t3(`收到${GIFTS.find((g) => g.id === n.g)?.zh ?? ''}`, `${GIFTS.find((g) => g.id === n.g)?.ja ?? ''}をもらった`,
          `Given the ${GIFTS.find((g) => g.id === n.g)?.en ?? 'gift'}`) : (NOTE_WORDS[n.k] ? t3(...NOTE_WORDS[n.k]) : n.k))
        return (
          <section className="rel-card" aria-label={name}>
            <header className="rel-who">
              <Avatar id={sel.id} look={sel.look} role={sel.role} size={52} />
              <span className="rel-who-id">
                <b>{name}<MateTag tie={ownerTie(r)} female={sel.look.female} lang={lang} /></b>
                <small>{roleName(sel.role)}・{sel.look.female ? t3('女', '女性', 'F') : t3('男', '男性', 'M')}・{sel.years}{t3('歲', '歳', ' yrs')}<NatureTag w={sel} lang={lang} /><CharmTag w={sel} lang={lang} /></small>
              </span>
              <span className="rel-chips">
                <em className={worksOn(r, night) ? 'is-on' : ''}>{worksOn(r, night) ? t3('今天上班', '今日は出勤', 'On today') : t3('今天休息', '今日は休み', 'Off today')}</em>
                {r.lives && <em className="is-dorm">{t3('住二樓', '二階住まい', 'Lives in')}</em>}
                {/* (item 1684: going out with one of the others, or at odds with them) */}
                {mate && <em className={mate.s === 'dating' ? 'is-mate' : ''}>{mate.s === 'dating' ? t3('交往中', '交際中', 'Going out') : t3('吵架中', 'けんか中', 'At odds')}{colon}{personName(mate.w, lang)}</em>}
                {/* (item 1694: how often told off this past week) */}
                {scoldsWithin(r.scolds, today) > 0 && <em className="is-sore">{t3(`這週被念 ${scoldsWithin(r.scolds, today)} 次`, `今週 ${scoldsWithin(r.scolds, today)} 回叱られた`, `Told off ${scoldsWithin(r.scolds, today)}x this week`)}</em>}
              </span>
            </header>
            <div className="rel-bond">
              <span>{t3('好感', '好感度', 'Bond')}</span>
              <i>
                <span style={{ width: `${b}%`, background: warmth(b) }} />
                {BOND_STAGES.slice(1).map((x) => <s key={x.at} style={{ left: `${x.at}%` }} />)}
              </i>
              <em style={{ color: warmth(b) }}>{b}・{nm(st.stage)}</em>
            </div>
            <p className="rel-next"><span>{nm(st.stage.does)}</span>{st.next && <span>{t3(`再 ${st.toNext} 到「${st.next.zh}」`, `あと ${st.toNext} で「${st.next.ja}」`, `${st.toNext} more to ${st.next.en}`)}</span>}</p>
            {/* (item 1960: what's between them and whom, how far along the road, how things stand and why; two who've had words, the owner's to sit down) */}
            {(() => {
              const mine = telling.filter((l) => l.a === sel.id || l.b === sel.id)
              return mine.length > 0 && (
                <ul className="rel-hearts">
                  {mine.slice(0, HEARTS_SHOWN).map((l) => {
                    const at = STEP_NAMES.slice(1), sore = l.is.stand === 'row' || l.is.stand === 'omen', may = mayTalk(ties[l.key], today)
                    return (
                      <li key={l.key}>
                        <svg width="18" height="18" viewBox="-10 -10 20 20" aria-hidden="true">{standMark(0, 0, l.look!)}</svg>
                        <b>{nameBy(l.a === sel.id ? l.b : l.a)}</b>
                        {l.is.step > 0 && <ol className="rel-road">{at.map((s, k) => <li key={s.en} className={k + 1 <= l.is.step ? 'is-past' : ''} aria-current={k + 1 === l.is.step ? 'step' : undefined}>{nm(s)}</li>)}</ol>}
                        {l.look!.sign && <em style={{ color: l.look!.ink }}>{nm(l.is.name)}</em>}
                        {sore && onTalkTo && <button type="button" disabled={!may} onClick={() => { setPick({ id: sel.id, at: performance.now() }); onTalkTo(l.a, l.b) }}
                          title={may ? t3('坐下來把話說開：越信任老闆、EQ 越高，越談得攏', '座って話し合う：店主を信頼し EQ が高いほどうまくいく', 'Sit them down: the more they trust you and the higher their EQ, the better it goes') : t3('今天談過了，明天再試', '今日はもう話した。また明日', 'Talked to today; try again tomorrow')}>
                          <Glyph id="chat" size={12} className="is-lead" />{t3('找兩人談談', '二人と話す', 'Sit them down')}</button>}
                        <small><FitLine min={9}>{l.is.says}</FitLine></small>
                      </li>
                    )
                  })}
                </ul>
              )
            })()}
            {/* (item 1969: who of the others they get on with and who they don't, the strongest first, and why, in a line each; what's between them now at the end) */}
            {others.length > 0 && (
              <div className="rel-pals">
                {([1, -1] as const).map((side) => {
                  const list = others.filter((x) => Math.sign(x.fit) === side).sort((a, c) => Math.abs(c.fit) - Math.abs(a.fit) || (c.v - a.v) * side), ink = { color: fitInk(side) }
                  return (
                    <section key={side}>
                      <b><i style={ink}><Glyph id={side > 0 ? 'note' : 'bolt'} size={13} /></i>{side > 0 ? t3('合得來', '気が合う', 'Gets on with') : t3('不合', '合わない', 'At odds with')}</b>
                      {!list.length && <small>{side > 0 ? t3('沒有特別合的人', '特にいない', 'No one in particular') : t3('跟誰都處得來', '誰とでもうまくやれる', 'No one: gets by with them all')}</small>}
                      <ul>
                        {list.slice(0, PALS_SHOWN).map(({ o, n, fit, v }) => (
                          <li key={o.id}>
                            <span>{personName(o, lang)}<NatureTag w={o} lang={lang} />{Math.abs(fit) > 1 && <em style={ink}>{nm(fitWord(nat, n))}</em>}</span>
                            <strong style={{ color: warmth(v) }}>{v}</strong>
                            <small><FitLine>{nm(fitWhy(nat, n))}</FitLine></small>
                          </li>
                        ))}
                      </ul>
                      {list.length > PALS_SHOWN && <small title={list.slice(PALS_SHOWN).map((x) => `${personName(x.o, lang)}${colon}${nm(fitWhy(nat, x.n))}`).join('\n')}>
                        {t3(`還有 ${list.length - PALS_SHOWN} 位`, `ほか ${list.length - PALS_SHOWN} 名`, `and ${list.length - PALS_SHOWN} more`)}</small>}
                    </section>
                  )
                })}
                {plain.length > 0 && <p title={plain.map((x) => `${personName(x.o, lang)} ${x.v}`).join('\n')}>{t3(`其他 ${plain.length} 位：普通`, `ほか ${plain.length} 名：ふつう`, `${plain.length} more: so-so`)}</p>}
              </div>
            )}
            {asks && (
              <div className="rel-ask">
                <p>{name}{colon}{t3('「老闆……我可以住下來嗎？想離你近一點。」', '「店長……ここに住んでもいいですか？もっと近くにいたいんです。」', '"Boss... could I stay here? I\'d like to be closer to you."')}</p>
                <span>
                  <button type="button" className="is-yes" disabled={!r.lives && !hasRoom(lodgers)} onClick={() => { setPick({ id: sel.id, at: performance.now() }); onStay?.(sel, 'yes') }}
                    title={!r.lives && !hasRoom(lodgers) ? t3('二樓已經住滿了', '二階は満室', 'No room upstairs') : t3('答應：她住進二樓，閉店時在一樓陪你，睡覺時一起上樓', '承諾：二階に住み、閉店中は一階で付き添い、寝る時は一緒に二階へ', 'Yes: she lives upstairs, keeps you company downstairs while shut, and goes up with you at night')}>
                    <Glyph id="check" size={12} className="is-lead" />{t3('答應', '承諾する', 'Yes')}</button>
                  <button type="button" onClick={() => { setPick({ id: sel.id, at: performance.now() }); onStay?.(sel, 'no') }} title={t3('她會有點受傷，一星期內不會再提', '少し傷つき、1週間は言わない', 'A little hurt; she won\'t ask again for a week')}>
                    <Glyph id="clock" size={12} className="is-lead" />{t3('再想想', '考えさせて', 'Not now')}</button>
                </span>
              </div>
            )}
            {r.companion && (
              <div className="rel-mate">
                <p>{t3('閉店時她在一樓陪你，睡覺時一起上樓。', '閉店中は一階で付き添い、寝る時は一緒に二階へ。', 'While the shop\'s shut she keeps you company downstairs; at night you go up together.')}</p>
                <button type="button" onClick={() => onStay?.(sel, 'end')} title={t3('她會難過（好感 -6），仍住二樓', '悲しむ（好感度 -6）。二階には住み続ける', 'She\'ll be hurt (bond -6); she still lives upstairs')}>
                  <Glyph id="heartBreak" size={12} className="is-lead" />{t3('只當同事', '同僚に戻る', 'Just colleagues')}</button>
              </div>
            )}
            <div className="rel-gifts">
              <p><b>{t3('送禮', '贈り物', 'Gifts')}</b><small>{given ? t3('今天已經送過了', '今日はもう贈った', 'Given one today') : t3('一天一次，從現金付', '1日1回、現金から', 'One a day, from the cash')}</small></p>
              <span className="rel-gift-row">
                {GIFTS.map((g) => {
                  const known = r.gifts?.[g.id] as Taste | undefined, ok = giftOk(who, g.id), short = cash < g.price
                  const why = !ok ? t3('未成年，不送酒', '未成年にお酒は贈らない', 'Under age: no sake') : given ? t3('今天已經送過了', '今日はもう贈った', 'Given one today')
                    : short ? t3('現金不夠', '現金が足りない', 'Not enough cash') : known ? `${t3('上次', '前回', 'Last time')}${colon}${t3(...TASTE_WORDS[known])}`
                      : t3('還不知道喜不喜歡', '好みはまだわからない', 'Not yet known')
                  return (
                    <button type="button" key={g.id} className={`rel-gift${known ? ` is-${known}` : ''}`} disabled={!ok || given || short}
                      onClick={() => onGift?.(sel, g.id)} title={`${nm(g)} ${money(g.price.toLocaleString('en-US'))}${colon}${why}`}>
                      {/* (item 1610: a gift's ribbon before its name) */}
                      <span><Glyph id="gift" size={11} className="is-lead" />{nm(g)}</span>
                      <small>{money(g.price.toLocaleString('en-US'))}</small>
                      <em>{known ? t3(...TASTE_WORDS[known]) : t3('未知', '未知', 'Unknown')}</em>
                    </button>
                  )
                })}
              </span>
            </div>
            <div className="rel-log">
              <b>{t3('最近', '最近', 'Lately')}</b>
              {r.bondLog?.length ? (
                <ul>
                  {r.bondLog.map((n, k) => (
                    <li key={k}><small>{t3(`第 ${n.d} 天`, `${n.d} 日目`, `Day ${n.d}`)}</small><span>{noteWhat(n)}</span>
                      <em className={n.v > 0 ? 'is-up' : 'is-down'}>{n.v > 0 ? '+' : '−'}{Math.abs(Math.round(n.v))}</em></li>
                  ))}
                </ul>
              ) : <small>{t3('還沒有記錄', 'まだ記録なし', 'Nothing yet')}</small>}
            </div>

          </section>
        )
      })()}
      <p className="rel-key">
        <span><i style={{ background: '#3f9a5a' }} />{t3('好', '良い', 'Warm')}</span>
        <span><i style={{ background: '#9a8f80' }} />{t3('普通', 'ふつう', 'As usual')}</span>
        <span><i style={{ background: '#c0503a' }} />{t3('差', '悪い', 'Cold')}</span>
        <span><svg width="14" height="14" viewBox="-8 -7 16 15" className="rel-dorm-key"><path d="M-7 1 L0 -6 L7 1 L5 1 L5 7 L-5 7 L-5 1 Z" /></svg>{t3('住宿', '住み込み', 'Lives in')}</span>
        <span><svg width="14" height="14" viewBox="-8 -7 16 15"><path className="rel-heart" d="M0 6 C-7 1 -7 -5 -3 -5.5 C-1.2 -5.7 -0.3 -4.6 0 -3.6 C0.3 -4.6 1.2 -5.7 3 -5.5 C7 -5 7 1 0 6 Z" /></svg>{t3('陪伴', '付き添い', 'Companion')}</span>
        <span><svg width="14" height="14" viewBox="0 0 16 16">{scoldMark(8, 8, false)}</svg>{t3('這週被念過', '今週叱られた', 'Told off this week')}</span>
        <span><svg width="16" height="16" viewBox="-8 -8 16 16">{fitMark(0, 0, 2)}</svg>{t3('跟點選的人合得來', '選んだ人と気が合う', 'In tune with the one picked')}</span>
        <span><svg width="16" height="16" viewBox="-8 -8 16 16">{fitMark(0, 0, -2)}</svg>{t3('跟點選的人不合', '選んだ人と合わない', 'At odds with the one picked')}</span>
        <span>{t3('實線老闆、虛線同事；點頭像看詳細', '実線は店主、点線は同僚。顔を押すと詳しく', 'Solid: you · dashed: each other; click a face for more')}</span>
      </p>
      {/* (item 1960: how far it's gone between two of them, and what can come between them) */}
      <p className="rel-key">
        {STAND_KEY.map(([k, name]) => <span key={k}><svg width="16" height="16" viewBox="-10 -10 20 20" aria-hidden="true">{standMark(0, 0, STAND_LOOK[k]!)}</svg><b style={{ color: STAND_LOOK[k]!.ink }}>{nm(name)}</b></span>)}
      </p>
      {/* (what the numbers mean (item 359, the owner's 「關係系統有點看不懂」): the bond's four bands, and what the atmosphere is) */}
      <p className="rel-key rel-bands">
        {BOND_STAGES.map((st, k) => (
          <span key={st.zh} title={t3(st.does.zh, st.does.ja, st.does.en)}>
            <b>{t3(st.zh, st.ja, st.en)}</b>{st.at}{k < BOND_STAGES.length - 1 ? `–${BOND_STAGES[k + 1].at - 1}` : '–100'}
          </span>
        ))}
        <span>{t3('頭像下的數字是對老闆的好感，線越粗越好', '顔の下の数字は店主への好感度、線が太いほど良い', 'The number under each face is their bond with you; the thicker the line, the warmer')}</span>
      </p>
      {/* (item 1969: what a nature does; EQ's the holding of it in) */}
      <p className="rel-key rel-bands">
        <span>{t3('性格：看重什麼、跟誰合得來', '性格：何を大事にし、誰と気が合うか', 'Nature: what they take to heart, who they get on with')}</span>
        <span>{t3('相處越久，好感越往合或不合那邊走', '一緒に働くほど、相性どおりの仲になる', 'Side by side, each pair drifts to how they match')}</span>
        <span>{t3('EQ 高的壓得住脾氣，不合也能共事', 'EQ が高いと感情を抑え、合わなくても働ける', 'A high EQ keeps it down and works with anyone')}</span>
      </p>
      {/* (item 1684: what living under one roof does, and going out) */}
      <p className="rel-key rel-bands">
        <span>{t3(`同住二樓：男女每晚好感 +${ROOF_DELTA.mixed}、同性 +${ROOF_DELTA.same}`, `二階で同居：男女は毎晩 +${ROOF_DELTA.mixed}、同性は +${ROOF_DELTA.same}`,
          `Under one roof: a man and a woman +${ROOF_DELTA.mixed} a night, two of a sex +${ROOF_DELTA.same}`)}</span>
        {/* (item 1960) */}
        <span>{t3('一起上班、在二樓一起打電動和吃宵夜，感情會一步一步來', '一緒に働き、二階で遊ぶほど、少しずつ仲が進む', 'Working together, and evenings upstairs, bring two closer a step at a time')}</span>
        <span>{t3('魅力高容易讓人動心，EQ 高進展穩、少吵架', '魅力が高いと惹かれやすく、EQ が高いと穏やかに進む', 'Charm turns heads; a high EQ keeps it steady, with fewer quarrels')}</span>
        <span>{t3('處不來放著不管，會有人搬走：找兩人談談', '不仲を放っておくと出て行く人も：二人と話そう', "Left alone, two who don't get on end with one moving out: sit them down")}</span>
        <span>{t3('交往中同一天上班做事快一點，吵架時慢一點', '交際中は同じ日の出勤で少し速く、けんか中は少し遅い', 'Going out: a little quicker on the same day; at odds, slower')}</span>
      </p>
      {/* (item 1694: the owner's telling-off and his thanks) */}
      <p className="rel-key rel-bands">
        <span>{t3(`打瞌睡、菜放著沒端會被老闆念：好感約 ${BOND_DELTA.scold}`, `居眠りやパスの料理の放置は叱られる：好感度 約 ${BOND_DELTA.scold}`,
          `Nodding off or leaving food at the pass: told off, bond about ${BOND_DELTA.scold}`)}</span>
        <span>{t3(`同一天第二次約 ${BOND_DELTA.nag}，一天最多 ${SCOLD_PER_DAY} 次`, `同じ日の二回目は約 ${BOND_DELTA.nag}、一日 ${SCOLD_PER_DAY} 回まで`, `Again the same day ${BOND_DELTA.nag}; ${SCOLD_PER_DAY} a day at most`)}</span>
        <span>{t3(`撐過尖峰、沒人抱怨，老闆會謝大家：好感約 +${BOND_DELTA.cheer}`, `ピークを苦情なしで乗り切ると店主がねぎらう：好感度 約 +${BOND_DELTA.cheer}`,
          `Through a rush with no complaints, you thank them: bond about +${BOND_DELTA.cheer}`)}</span>
        <span>{t3(`被念的臉：這 ${SCOLD_KEEP} 天被念過，紅色是常被念`, `怒り顔：この ${SCOLD_KEEP} 日に叱られた、赤はよく叱られる`, `Cross face: told off in the last ${SCOLD_KEEP} days; red, often`)}</span>
      </p>
      <p className="rel-key rel-bands">
        <span>{t3('工作氣氛：今天上班的人對老闆和彼此的好感平均', '職場の空気：今日の出勤者の、店主と互いへの好感度の平均', 'Atmosphere: how today\'s crew feel for you and each other')}</span>
        <span>{t3('越高，做事越快', '高いほど作業が速い', 'The warmer it is, the quicker the work')}</span>
      </p>
    </div>
  )
}
