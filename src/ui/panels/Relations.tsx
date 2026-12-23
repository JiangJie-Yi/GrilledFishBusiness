import { useState, useSyncExternalStore } from 'react'
import { OFFICE_FOCUS, officeFocusAt, onOfficeFocus } from '@/ui/kit/officeFocus'
import { personName } from '@/data/people'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import type { Worker } from '@/data/staff'
import { BOND_DELTA, BOND_STAGES, BOND_START, bondOf, moodWord, pairKey, stageOf } from '@/game/staff/affinity'
import { SCOLD_KEEP, SCOLD_PER_DAY, scoldedOften, scoldsWithin } from '@/game/staff/scold'
import { canGiftToday, GIFTS, giftOk, type GiftId, type Taste } from '@/game/staff/gifts'
import { hasRoom } from '@/game/staff/lodging'
import type { BondNote, Rota } from '@/game/staff/shifts'
import { onShift } from '@/game/staff/shifts'
import { Avatar } from '@/ui/art/Avatar'
import { Glyph } from '@/ui/art/GameIcons'
import { GLYPHS } from '@/ui/art/glyphs'
import { partnerOf, ROOF_DELTA, DATE_AT, DATE_AFTER, type Ties } from '@/game/staff/romance'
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
 * known); the last few things that moved their bond; who of the others they're closest to, and furthest from.
 */
const SIZE = 300, MID = SIZE / 2, RING = 112, FACE = 40
const warmth = (b: number) => (b >= 65 ? 'var(--bond-warm, #3f9a5a)' : b >= 40 ? 'var(--bond-mid, #9a8f80)' : '#c0503a')
const width = (b: number) => 1 + (bondOf(b) / 100) * 4
/** whether two on these shifts are ever on the same day */
const together = (a: string | undefined, b: string | undefined) => (a ?? 'A') === 'both' || (b ?? 'A') === 'both' || (a ?? 'A') === (b ?? 'A')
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
  chide: ['被老闆說了一句', '店主にひと言', 'A word from you'], scold: ['被老闆念', '店主に叱られた', 'Told off'],
  nag: ['同一天又被念', '同じ日にまた叱られた', 'Told off again'], cheer: ['撐過尖峰被謝', 'ピーク後のねぎらい', 'Thanked after a rush'],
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
/** (item 1684) two going out with each other: the line between them a solid rose, a heart (ui/art/glyphs') at its middle; at odds, the heart
 * cracked, the line broken. Drawn in the glyph's own 16 box, centred on the point */
const LOVE = '#d0577a'
const tieMark = (x: number, y: number, spat: boolean) => (
  <g transform={`translate(${x - 8.8} ${y - 8.8}) scale(1.1)`} className={`rel-heart${spat ? ' is-spat' : ''}`}>
    {(spat ? GLYPHS.heartBreak : GLYPHS.heart).map((p, k) => <path key={k} d={p.d} fillRule={p.eo ? 'evenodd' : undefined} />)}
  </g>
)
/** (item 1694) one told off by the owner of late: a cross little face (ui/art/glyphs' crossFace) on the line from him to them, red told off
 * often (game/staff/scold's scoldedOften). Drawn in the glyph's own 16 box, centred on the point */
const scoldMark = (x: number, y: number, often: boolean) => (
  <g transform={`translate(${x - 8.8} ${y - 8.8}) scale(1.1)`} className={`rel-scold${often ? ' is-often' : ''}`}>
    <path d="M8 1.6a6.4 6.4 0 1 1 0 12.8A6.4 6.4 0 1 1 8 1.6Z" className="rel-scold-disc" />
    {GLYPHS.crossFace.map((p, k) => <path key={k} d={p.d} strokeWidth={p.stroke} />)}
  </g>
)
const bubble = (x: number, y: number) => (
  <g className="rel-ask-mark" transform={`translate(${x} ${y})`}>
    <path d="M-8 -6 H8 A2 2 0 0 1 10 -4 V3 A2 2 0 0 1 8 5 H-1 L-5 9 L-4 5 H-8 A2 2 0 0 1 -10 3 V-4 A2 2 0 0 1 -8 -6 Z" />
    <circle cx="-4" cy="-0.5" r="1.3" /><circle cx="0" cy="-0.5" r="1.3" /><circle cx="4" cy="-0.5" r="1.3" />
  </g>
)

export function Relations({ people, hired, pairs, ties = {}, atmos, today, lang, cash = 0, lodgers = 0, roleName = (r) => r, onGift, onStay }: {
  people: Worker[]; hired: Record<string, Rota>; pairs: Record<string, number>; atmos: number; today: number; lang: Lang
  /** (item 1684) what's between each pair beyond their bond: going out, at odds (game/staff/romance) */
  ties?: Ties
  /** (item 696) the cash in hand (a gift's paid from it), how many live upstairs, each job's name; a gift given, her asking answered */
  cash?: number; lodgers?: number; roleName?: (role: string) => string
  onGift?: (w: Worker, g: GiftId) => void
  onStay?: (w: Worker, act: 'yes' | 'no' | 'end') => void
}) {
  const t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const staff = people.filter((w) => hired[w.id])
  // (the one shown in full: one asking him something first, else the first of them; kept while the tab's up. Item 1224: her asking to stay
  // asked for from the day's log's button shown while it's still to be answered, unless a face's been clicked since (whichever's later);
  // answered, she's kept shown)
  const [pick, setPick] = useState<{ id: string; at: number } | null>(null)
  const focusAt = useSyncExternalStore(onOfficeFocus, officeFocusAt)
  const fid = OFFICE_FOCUS.staff
  const linked = OFFICE_FOCUS.ask === 'stay' && fid && (hired[fid]?.compAsk ?? -1) >= 0 && focusAt > (pick?.at ?? -1) ? fid : null
  const asking = staff.find((w) => (hired[w.id].compAsk ?? -1) >= 0)
  const sel = staff.find((w) => w.id === (linked ?? pick?.id)) ?? asking ?? staff[0]
  const at = (k: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(1, staff.length)
    return { x: MID + Math.cos(a) * RING, y: MID + Math.sin(a) * RING }
  }
  const spots = staff.map((w, k) => ({ w, ...at(k), on: onShift(hired[w.id].shift, today), bond: bondOf(hired[w.id].bond) }))
  const words = [t3('冷淡', 'ぎすぎす', 'Cold'), t3('生硬', 'ぎこちない', 'Stiff'), t3('普通', 'ふつう', 'As usual'), t3('融洽', 'なごやか', 'Good'), t3('熱絡', 'にぎやか', 'Warm')]
  const nm = (x: { zh: string; ja: string; en: string }) => t3(x.zh, x.ja, x.en)
  const colon = lang === 'en' ? ': ' : '：'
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
            {/* (between each two of them, fine; only those who can be on the same day: a pair on different shifts never works together) */}
            {/* (item 1684: and two living upstairs, under one roof whatever their shifts; a couple's a solid rose, broken at odds) */}
            {spots.flatMap((a, i) => spots.slice(i + 1).filter((b) => together(hired[a.w.id].shift, hired[b.w.id].shift) || (hired[a.w.id].lives && hired[b.w.id].lives)
              || !!ties[pairKey(a.w.id, b.w.id)]?.s).map((b) => {
              const k = pairKey(a.w.id, b.w.id), v = pairs[k] ?? BOND_START, s = ties[k]?.s
              if (s) return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={LOVE} strokeWidth={s === 'dating' ? 2.6 : 1.6}
                strokeDasharray={s === 'spat' ? '6 4' : undefined} opacity={0.9} />
              return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={warmth(v)} strokeWidth={width(v) * 0.45}
                strokeDasharray="3 3" opacity={a.on && b.on ? 0.75 : 0.25} />
            }))}
            {spots.flatMap((a, i) => spots.slice(i + 1).map((b) => {
              const s = ties[pairKey(a.w.id, b.w.id)]?.s
              return s ? <g key={`t-${a.w.id}-${b.w.id}`}>{tieMark((a.x + b.x) / 2, (a.y + b.y) / 2, s === 'spat')}</g> : null
            }))}
            {/* (the owner to each) */}
            {spots.map((s) => <line key={s.w.id} x1={MID} y1={MID} x2={s.x} y2={s.y} stroke={warmth(s.bond)} strokeWidth={width(s.bond)} opacity={s.on ? 0.95 : 0.35} />)}
            {/* (item 1694: and on it, a cross little face by each told off by him this past week) */}
            {spots.filter((s) => scoldsWithin(hired[s.w.id].scolds, today) > 0).map((s) => (
              <g key={`s-${s.w.id}`}>{scoldMark(s.x + (MID - s.x) * 0.36, s.y + (MID - s.y) * 0.36, scoldedOften(hired[s.w.id].scolds, today))}</g>
            ))}
            {/* (a little house by the owner and by each who lives upstairs (item 361: each their own matter); a heart by his companion, and a
                bubble by one asking to stay (item 696)) */}
            {house(MID + FACE * 0.62, MID - FACE * 0.62)}
            {spots.filter((s) => hired[s.w.id].lives).map((s) => <g key={s.w.id}>{house(s.x + FACE * 0.62, s.y - FACE * 0.62)}</g>)}
            {spots.filter((s) => hired[s.w.id].companion).map((s) => <g key={s.w.id}>{heart(s.x - FACE * 0.62, s.y - FACE * 0.58)}</g>)}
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
        </div>
      )}
      {sel && (() => {
        const r = hired[sel.id], b = Math.round(bondOf(r.bond)), st = stageOf(b), name = personName(sel, lang)
        const asks = (r.compAsk ?? -1) >= 0, given = !canGiftToday(r, today)
        const who = { id: sel.id, female: sel.look.female, years: sel.years, role: sel.role }
        const tie = partnerOf(sel.id, ties), mateW = tie ? staff.find((o) => o.id === tie.other) : undefined
        const mate = tie && mateW ? { s: tie.s, w: mateW } : null
        const others = staff.filter((o) => o.id !== sel.id).map((o) => ({ o, v: Math.round(pairs[pairKey(sel.id, o.id)] ?? BOND_START) })).sort((a, c) => c.v - a.v)
        const noteWhat = (n: BondNote) => (n.k === 'gift' ? t3(`收到${GIFTS.find((g) => g.id === n.g)?.zh ?? ''}`, `${GIFTS.find((g) => g.id === n.g)?.ja ?? ''}をもらった`,
          `Given the ${GIFTS.find((g) => g.id === n.g)?.en ?? 'gift'}`) : (NOTE_WORDS[n.k] ? t3(...NOTE_WORDS[n.k]) : n.k))
        return (
          <section className="rel-card" aria-label={name}>
            <header className="rel-who">
              <Avatar id={sel.id} look={sel.look} role={sel.role} size={52} />
              <span className="rel-who-id">
                <b>{name}</b>
                <small>{roleName(sel.role)}・{sel.look.female ? t3('女', '女性', 'F') : t3('男', '男性', 'M')}・{sel.years}{t3('歲', '歳', ' yrs')}</small>
              </span>
              <span className="rel-chips">
                <em className={onShift(r.shift, today) ? 'is-on' : ''}>{onShift(r.shift, today) ? t3('今天上班', '今日は出勤', 'On today') : t3('今天休息', '今日は休み', 'Off today')}</em>
                {r.lives && <em className="is-dorm">{t3('住二樓', '二階住まい', 'Lives in')}</em>}
                {r.companion && <em className="is-mate">{t3('陪伴', '付き添い', 'Companion')}</em>}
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
            <p className="rel-next">{nm(st.stage.does)}{st.next ? t3(`｜再 ${st.toNext} 到「${st.next.zh}」`, `｜あと ${st.toNext} で「${st.next.ja}」`, ` | ${st.toNext} more to ${st.next.en}`) : ''}</p>
            {asks && (
              <div className="rel-ask">
                <p>{name}{colon}{t3('「老闆……我可以住下來嗎？想離你近一點。」', '「店長……ここに住んでもいいですか？もっと近くにいたいんです。」', '"Boss... could I stay here? I\'d like to be closer to you."')}</p>
                <span>
                  <button type="button" disabled={!r.lives && !hasRoom(lodgers)} onClick={() => { setPick({ id: sel.id, at: performance.now() }); onStay?.(sel, 'yes') }}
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
            {others.length > 0 && (
              <p className="rel-pals">
                <b>{t3('同事', '同僚', 'Colleagues')}</b>
                <span>{t3('最要好', '一番仲良し', 'Closest')}{colon}{personName(others[0].o, lang)} <em style={{ color: warmth(others[0].v) }}>{others[0].v}</em></span>
                {others.length > 1 && <span>{t3('最不合', '一番合わない', 'Furthest')}{colon}{personName(others[others.length - 1].o, lang)} <em style={{ color: warmth(others[others.length - 1].v) }}>{others[others.length - 1].v}</em></span>}
              </p>
            )}
          </section>
        )
      })()}
      <p className="rel-key">
        <span><i style={{ background: '#3f9a5a' }} />{t3('好', '良い', 'Warm')}</span>
        <span><i style={{ background: '#9a8f80' }} />{t3('普通', 'ふつう', 'As usual')}</span>
        <span><i style={{ background: '#c0503a' }} />{t3('差', '悪い', 'Cold')}</span>
        <span><svg width="14" height="14" viewBox="-8 -7 16 15" className="rel-dorm-key"><path d="M-7 1 L0 -6 L7 1 L5 1 L5 7 L-5 7 L-5 1 Z" /></svg>{t3('住宿', '住み込み', 'Lives in')}</span>
        <span><svg width="14" height="14" viewBox="-8 -7 16 15"><path className="rel-heart" d="M0 6 C-7 1 -7 -5 -3 -5.5 C-1.2 -5.7 -0.3 -4.6 0 -3.6 C0.3 -4.6 1.2 -5.7 3 -5.5 C7 -5 7 1 0 6 Z" /></svg>{t3('陪伴', '付き添い', 'Companion')}</span>
        <span><svg width="14" height="14" viewBox="0 0 16 16">{tieMark(8, 8, false)}</svg>{t3('交往中', '交際中', 'Going out')}</span>
        <span><svg width="14" height="14" viewBox="0 0 16 16">{tieMark(8, 8, true)}</svg>{t3('吵架中', 'けんか中', 'At odds')}</span>
        <span><svg width="14" height="14" viewBox="0 0 16 16">{scoldMark(8, 8, false)}</svg>{t3('這週被念過', '今週叱られた', 'Told off this week')}</span>
        <span>{t3('實線老闆、虛線同事；點頭像看詳細', '実線は店主、点線は同僚。顔を押すと詳しく', 'Solid: you · dashed: each other; click a face for more')}</span>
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
      {/* (item 1684: what living under one roof does, and going out) */}
      <p className="rel-key rel-bands">
        <span>{t3(`同住二樓：男女每晚好感 +${ROOF_DELTA.mixed}、同性 +${ROOF_DELTA.same}`, `二階で同居：男女は毎晩 +${ROOF_DELTA.mixed}、同性は +${ROOF_DELTA.same}`,
          `Under one roof: a man and a woman +${ROOF_DELTA.mixed} a night, two of a sex +${ROOF_DELTA.same}`)}</span>
        <span>{t3(`男女好感 ${DATE_AT} 以上、相處 ${DATE_AFTER} 天以上可能交往`, `男女で好感度 ${DATE_AT} 以上、${DATE_AFTER} 日以上一緒なら交際することも`,
          `A man and a woman at ${DATE_AT}+, ${DATE_AFTER}+ days shared, may start going out`)}</span>
        <span>{t3('交往中同一天上班做事快一點，吵架時慢一點', '交際中は同じ日の出勤で少し速く、けんか中は少し遅い', 'Going out: a little quicker on the same day; at odds, slower')}</span>
      </p>
      {/* (item 1694: the owner's telling-off and his thanks) */}
      <p className="rel-key rel-bands">
        <span>{t3(`打瞌睡、菜放著沒端會被老闆念：好感 ${BOND_DELTA.scold}，同一天第二次 ${BOND_DELTA.nag}，一天最多 ${SCOLD_PER_DAY} 次`,
          `居眠りやパスの料理の放置は叱られる：好感度 ${BOND_DELTA.scold}、同じ日の二回目は ${BOND_DELTA.nag}、一日 ${SCOLD_PER_DAY} 回まで`,
          `Nodding off or leaving food at the pass gets them told off: bond ${BOND_DELTA.scold}, a second time that day ${BOND_DELTA.nag}, ${SCOLD_PER_DAY} a day at most`)}</span>
        <span>{t3(`撐過尖峰、沒人抱怨，老闆會謝大家：好感 +${BOND_DELTA.cheer}`, `ピークを苦情なしで乗り切ると店主がねぎらう：好感度 +${BOND_DELTA.cheer}`,
          `A rush got through with no complaints, you thank them: bond +${BOND_DELTA.cheer}`)}</span>
        <span>{t3(`被念的臉：這 ${SCOLD_KEEP} 天被念過，紅色是常被念`, `怒り顔：この ${SCOLD_KEEP} 日に叱られた、赤はよく叱られる`, `Cross face: told off in the last ${SCOLD_KEEP} days; red, often`)}</span>
      </p>
      <p className="rel-key rel-bands">
        <span>{t3('工作氣氛：今天上班的人對老闆和彼此的好感平均，越高做事越快', '職場の空気：今日の出勤者の店主と互いへの好感度の平均。高いほど作業が速い',
          'Atmosphere: how today\'s crew feel for you and each other, together; the warmer, the quicker the work')}</span>
      </p>
    </div>
  )
}
