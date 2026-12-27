// The game's day and time, under the round buttons top right (the owner's: the day's count moved there; a second of ours a minute of the
// game's, the day's light coming round with it): the part of the day (the sun coming up, the sun, the sun going down, the moon), 第 3 天,
// 14:25. Only it redraws as the minutes go by. The part of the day is a button (the owner's: to look at the shop's lights in each without
// waiting): it moves the clock on to where the next part starts, and the room dissolves into that light.
import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import { hhmm, nextSky, skyAt, type Sky } from '@/game/world/clock'
import { isLate } from '@/game/world/hours'
import { DOORS_FROM, nextStop, skipsPrep } from '@/game/world/nextStop'
import { PREP_FROM } from '@/game/kitchen/hearthPrep'
import { RAIN_GEAR, businessDay, rainAt, rainPercent, rainWord, stormAt, weatherOf, type RainWord } from '@/game/world/weather'
import { tl, type Lang } from '@/data/i18n'
import { setTip } from '@/scene/interact/hoverTip'
import { Glyph } from '@/ui/art/GameIcons'
import { setSfxMuted, useSfxMuted } from '@/scene/interact/sfx'
import { getClock, setClock, useClock } from '@/ui/kit/clockStore'

const NAMES: Record<Sky, [string, string, string]> = {
  dawn: ['清晨', '明け方', 'Dawn'], day: ['白天', '昼', 'Day'], dusk: ['黃昏', '夕暮れ', 'Dusk'], night: ['黑夜', '夜', 'Night'],
}
const AFTER: Record<Sky, Sky> = { dawn: 'day', day: 'dusk', dusk: 'night', night: 'dawn' }
/** the weather's word (item 623, game/weather): clear, cloudy, a passing shower; (item 1821) a rain day's rain stopped for now */
const WX = { clear: ['晴', '晴れ', 'Clear'], cloudy: ['陰', '曇り', 'Cloudy'], lull: ['雨暫歇', '雨の合間', 'A break in the rain'], shower: ['陣雨', 'にわか雨', 'Shower'], typhoon: ['颱風', '台風', 'Typhoon'], thunder: ['雷雨', '雷雨', 'Thunderstorm'], building: ['雷雨將至', '雷雨が来そう', 'Storm coming'] } as const
/** (item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」) how hard it's raining, in a word (game/world/weather's rainWord), said with its
 * number: 「中雨 45%」 */
const HOW_HARD: Record<RainWord, readonly [string, string, string]> = {
  drizzle: ['毛毛雨', '霧雨', 'Drizzle'], light: ['小雨', '小雨', 'Light rain'], steady: ['中雨', '本降り', 'Steady rain'],
  heavy: ['大雨', '大雨', 'Heavy rain'], pour: ['豪雨', '豪雨', 'Downpour'],
}
/** a cloud over the part of the day's mark, at its foot to the right; the rain falling from it, a drop more for each word of it (item 1821) */
const CLOUD = 'M7.2 13.4h6.1a2.1 2.1 0 0 0 .3-4.2 3.1 3.1 0 0 0-5.9-.4 2.3 2.3 0 0 0-.5 4.6Z'
const RAIN: Record<RainWord, string> = {
  drizzle: 'M10.6 14.6l-.4.8',
  light: 'M9.6 14.5l-.6 1.2M12 14.5l-.6 1.2',
  steady: 'M8.3 14.5l-.6 1.2M10.7 14.5l-.6 1.2M13.1 14.5l-.6 1.2',
  heavy: 'M7.8 14.4l-.7 1.4M9.8 14.4l-.7 1.4M11.8 14.4l-.7 1.4M13.8 14.4l-.7 1.4',
  pour: 'M7.4 14.3l-.8 1.6M9.1 14.3l-.8 1.6M10.8 14.3l-.8 1.6M12.5 14.3l-.8 1.6M14.2 14.3l-.8 1.6',
}
/** (item 1686) a typhoon's: its rain blown over, and the wind's two curls at the mark's left */
const RAIN_BLOWN = 'M8.9 14.4l-1.4 1.1M11.3 14.4l-1.4 1.1M13.7 14.4l-1.4 1.1'
const WIND = 'M.7 11.6h3.6a1.1 1.1 0 1 0-1.1-1.1M.7 13.7h5.2a1 1 0 1 1-1 1'
/** (item 1707) a thunderstorm's: a bolt down from the cloud, its rain either side of it */
const BOLT = 'M11.4 13.5 10.1 15.1h1.5l-1 1.3'
const RAIN_STORM = 'M8.2 14.5l-.6 1.2M13.4 14.5l-.6 1.2'
const nameOf = (lang: Lang, s: Sky) => tl(lang, ...NAMES[s])

/** rays round (x, y) from r0 out to r1, n of them over the turn from a0 to a1 */
const rays = (x: number, y: number, r0: number, r1: number, n: number, a0: number, a1: number) => Array.from({ length: n }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / Math.max(1, n - (a1 - a0 >= Math.PI * 2 ? 0 : 1)), c = Math.cos(a), s = Math.sin(a)
  return <line key={i} x1={x + c * r0} y1={y + s * r0} x2={x + c * r1} y2={y + s * r1} />
})

/** the part of the day, small: the moon; the sun; at dawn and dusk half a sun on the horizon, its rays over it, a little arrow up or down */
function SkyIcon({ sky }: { sky: Sky }) {
  if (sky === 'night') return <path d="M10.6 2.2a6 6 0 1 0 3.2 9.9A5 5 0 0 1 10.6 2.2Z" />
  if (sky === 'day') return <><circle cx="8" cy="8" r="3.2" />{rays(8, 8, 5, 6.8, 8, 0, Math.PI * 2)}</>
  return (
    <>
      <path d="M4.7 10.6a3.3 3.3 0 0 1 6.6 0Z" />
      {rays(8, 10.6, 4.7, 6.3, 5, Math.PI, Math.PI * 2)}
      <line x1="1.6" y1="10.6" x2="14.4" y2="10.6" />
      <path className="game-clock-arrow" d={sky === 'dawn' ? 'M6.4 14.6 8 13 9.6 14.6' : 'M6.4 13 8 14.6 9.6 13'} />
    </>
  )
}

function GameClockImpl({ lang }: { lang: Lang }) {
  const day = useClock((c) => c.day)
  const minute = useClock((c) => Math.floor(c.minute))
  const sky = skyAt(minute)
  // (the day's weather (item 623): a cloud over the mark when it's cloudy, the rain from it while it rains; said in its name)
  // (item 1821: how hard it's raining beside the mark in per cent, and with its word on being pointed at; from the first of it that's seen,
  // as the umbrellas go up (it was from 15 % on))
  const w = weatherOf(businessDay(day, minute)), rain = rainAt(w, minute), wet = rain >= RAIN_GEAR, percent = `${rainPercent(rain)}%`
  const typhoon = w.sky === 'typhoon'
  // (item 1707: a thunderstorm's day: said as it is once the storm's building (stormAt), its bolt shown; fine before it, as it looks)
  const storm = stormAt(w, minute), stormy = w.sky === 'thunder' && storm > 0.05
  const wx: readonly [string, string, string] | null = typhoon ? WX.typhoon : stormy ? (wet ? WX.thunder : WX.building) : w.sky === 'rain' ? (wet ? null : WX.lull) : wet ? WX.shower : WX[w.sky === 'thunder' ? 'clear' : w.sky]
  // (item 1059: in English a middle dot of its own, not the Japanese one)
  const dot = lang === 'en' ? ' · ' : '・'
  const said = [wx && tl(lang, ...wx), wet && `${tl(lang, ...HOW_HARD[rainWord(rain)])} ${percent}`].filter(Boolean).join(dot)
  const hovered = useRef(false)
  const tip = () => setTip({ title: `${nameOf(lang, sky)}${dot}${said}`, hint: tl(lang, `點一下換到${nameOf(lang, AFTER[sky])}`, `クリックで${nameOf(lang, AFTER[sky])}へ`, `Click for ${nameOf(lang, AFTER[sky]).toLowerCase()}`) })
  // (pressed with the pointer still on it: its label says what it is now)
  useEffect(() => { if (hovered.current) tip() })
  // (how wide it's drawn, on the page for what stands beside it in its row (ui/DayGoal, item 175: the day's target left of it))
  const pill = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const w = pill.current?.offsetWidth, st = document.documentElement.style
    // (item 1833: only as it changes: told to the root, every element's style is worked out again)
    if (w && st.getPropertyValue('--clock-w') !== `${w}px`) st.setProperty('--clock-w', `${w}px`)
  })
  useEffect(() => () => { if (hovered.current) setTip(null) }, [])
  return (
    <div ref={pill} className={`game-clock${sky === 'night' ? ' is-night' : ''}`} role="timer"
      aria-label={tl(lang, `第 ${day} 天 ${hhmm(minute)}`, `${day} 日目 ${hhmm(minute)}`, `Day ${day}, ${hhmm(minute)}`)}>
      <button type="button" className={`game-clock-sky is-${sky}`} onClick={() => setClock(nextSky(getClock()))}
        aria-label={tl(lang, `${nameOf(lang, sky)}・${said}，換到${nameOf(lang, AFTER[sky])}`, `${nameOf(lang, sky)}・${said}、${nameOf(lang, AFTER[sky])}へ`, `${nameOf(lang, sky)}, ${said.toLowerCase()}: go on to ${nameOf(lang, AFTER[sky]).toLowerCase()}`)}
        onPointerEnter={() => { hovered.current = true; tip() }} onPointerLeave={() => { hovered.current = false; setTip(null) }}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><SkyIcon sky={sky} />{(wet || stormy || (w.sky !== 'clear' && w.sky !== 'thunder')) && <path className="game-clock-cloud" d={CLOUD} />}{wet && <path className="game-clock-rain" d={typhoon ? RAIN_BLOWN : stormy ? RAIN_STORM : RAIN[rainWord(rain)]} />}{stormy && <path className="game-clock-bolt" d={BOLT} />}{typhoon && <path className="game-clock-wind" d={WIND} />}</svg>
        {wet && <span className="game-clock-wet">{percent}</span>}
      </button>
      <span className="game-clock-day">{tl(lang, `第 ${day} 天`, `${day} 日目`, `Day ${day}`)}</span>
      <span className="game-clock-time">{hhmm(minute)}</span>
      {/* (past midnight: the deep night (game/hours' isLate; the owner's), the staff tiring faster, the night's crowd in) */}
      {isLate(minute) && <span className="game-clock-late" title={tl(lang, '深夜模式：員工疲勞加劇、客人換成夜間的客群', '深夜：疲れが早く、夜の客層に', 'Late night: staff tire faster, the night crowd comes in')}>{tl(lang, '深夜', '深夜', 'Late')}</span>}
      <SfxToggle lang={lang} />
    </div>
  )
}
export const GameClock = memo(GameClockImpl)

/**
 * The shop shut and its day done: on to the next business day's getting ready, a button under the clock (item 327, the owner's, 2026-11-18:
 * 「下班後就直接馬上轉到下一個上班日(做個button)作為切換使用」: putting away the day's sheet no longer moves the clock on by itself). Not in the
 * last half hour, when the shop's to be opened (there it would only skip the day); its label says where it goes. (Item 2025: it sets it down
 * as the owner starts on the hearth, and while he's at it goes on to that last half hour: game/world/nextStop)
 */
function NextDayButtonImpl({ lang, shown, onGo }: { lang: Lang; shown: boolean; onGo: () => void }) {
  const nowhere = useClock((c) => nextStop(c) === null)
  const to = useClock((c) => nextStop(c)?.day ?? c.day)
  const past = useClock(skipsPrep)
  const hovered = useRef(false)
  const tip = () => setTip(past
    ? { title: tl(lang, '直接到開店前', '開店前まで進める', 'On to opening'),
      hint: tl(lang, `快轉到 ${hhmm(DOORS_FROM)}｜老闆把爐子整理好了`, `${hhmm(DOORS_FROM)} まで進める｜炉の支度は済んでいる`, `On to ${hhmm(DOORS_FROM)}｜The hearth will be ready`) }
    : { title: tl(lang, `前往第 ${to} 天`, `${to} 日目へ`, `On to day ${to}`),
      hint: tl(lang, `快轉到 ${hhmm(PREP_FROM)}，老闆開始整理爐子｜員工這段時間休息`, `${hhmm(PREP_FROM)}、店主が炉の支度を始める｜その間スタッフは休む`,
        `On to ${hhmm(PREP_FROM)}, the hearth made ready｜The staff rest till then`) })
  const off = !shown || nowhere
  useEffect(() => { if (hovered.current) { if (off) { hovered.current = false; setTip(null) } else tip() } })
  useEffect(() => () => { if (hovered.current) setTip(null) }, [])
  if (off) return null
  return (
    <button type="button" className="game-clock-next" onClick={onGo}
      aria-label={past ? tl(lang, '直接到開店前', '開店前まで進める', 'On to opening') : tl(lang, `前往下一個營業日（第 ${to} 天）`, `次の営業日へ（${to} 日目）`, `To the next business day (day ${to})`)}
      onPointerEnter={() => { hovered.current = true; tip() }} onPointerLeave={() => { hovered.current = false; setTip(null) }}>
      <Glyph id="calendar" size="14px" />
      <span>{past ? tl(lang, '直接到開店前', '開店前まで進める', 'On to opening') : tl(lang, '前往下一個營業日', '次の営業日へ', 'Next business day')}</span>
      <Glyph id="chevR" size="11px" className="game-clock-next-go" />
    </button>
  )
}
export const NextDayButton = memo(NextDayButtonImpl)

/** all the sound on or off, the music with the effects (the owner's), a little speaker at the clock's end, its waves while it sounds, struck
 * through while it's muted; no hover label (the owner's) */
function SfxToggle({ lang }: { lang: Lang }) {
  const muted = useSfxMuted()
  return (
    <button type="button" className={`game-clock-sfx${muted ? ' is-off' : ''}`} aria-pressed={!muted}
      aria-label={tl(lang, muted ? '開啟聲音' : '關閉聲音', muted ? '音をオン' : '音をオフ', muted ? 'Turn sound on' : 'Turn sound off')}
      onClick={() => setSfxMuted(!muted)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path className="game-clock-sfx-box" d="M2.5 6h2.6L8.6 3v10L5.1 10H2.5Z" />
        {muted ? <path d="M10.6 6 14 9.8M14 6l-3.4 3.8" /> : <path d="M10.6 5.6a3.4 3.4 0 0 1 0 4.8M12.4 3.9a5.8 5.8 0 0 1 0 8.2" />}
      </svg>
    </button>
  )
}
