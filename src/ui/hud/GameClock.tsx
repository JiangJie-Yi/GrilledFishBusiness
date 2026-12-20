// The game's day and time, under the round buttons top right (the owner's: the day's count moved there; a second of ours a minute of the
// game's, the day's light coming round with it): the part of the day (the sun coming up, the sun, the sun going down, the moon), 第 3 天,
// 14:25. Only it redraws as the minutes go by. The part of the day is a button (the owner's: to look at the shop's lights in each without
// waiting): it moves the clock on to where the next part starts, and the room dissolves into that light.
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { hhmm, nextSky, skyAt, type Sky } from '@/game/world/clock'
import { isLate } from '@/game/world/hours'
import { businessDay, rainAt, stormAt, weatherOf } from '@/game/world/weather'
import { tl, type Lang } from '@/data/i18n'
import { setTip } from '@/scene/interact/hoverTip'
import { Glyph } from '@/ui/art/GameIcons'
import { setSfxMuted, useSfxMuted } from '@/scene/interact/sfx'
import { getClock, setClock, useClock } from '@/ui/kit/clockStore'
import { CURRENCIES, SYMBOL, type Currency } from '@/data/currency'
import { pickCurrency, useCurrency } from '@/ui/kit/currency'
import { usePanelSound } from '@/ui/kit/uiSound'

const NAMES: Record<Sky, [string, string, string]> = {
  dawn: ['清晨', '明け方', 'Dawn'], day: ['白天', '昼', 'Day'], dusk: ['黃昏', '夕暮れ', 'Dusk'], night: ['黑夜', '夜', 'Night'],
}
const AFTER: Record<Sky, Sky> = { dawn: 'day', day: 'dusk', dusk: 'night', night: 'dawn' }
/** the weather's word (item 623, game/weather): clear, cloudy, a rain day's rain, a passing shower */
const WX = { clear: ['晴', '晴れ', 'Clear'], cloudy: ['陰', '曇り', 'Cloudy'], rain: ['下雨', '雨', 'Rain'], shower: ['陣雨', 'にわか雨', 'Shower'], typhoon: ['颱風', '台風', 'Typhoon'], thunder: ['雷雨', '雷雨', 'Thunderstorm'], building: ['雷雨將至', '雷雨が来そう', 'Storm coming'] } as const
/** a cloud over the part of the day's mark, at its foot to the right; the rain falling from it */
const CLOUD = 'M7.2 13.4h6.1a2.1 2.1 0 0 0 .3-4.2 3.1 3.1 0 0 0-5.9-.4 2.3 2.3 0 0 0-.5 4.6Z'
const RAIN = 'M8.3 14.5l-.6 1.2M10.7 14.5l-.6 1.2M13.1 14.5l-.6 1.2'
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
  const w = weatherOf(businessDay(day, minute)), wet = rainAt(w, minute) > 0.15
  const typhoon = w.sky === 'typhoon'
  // (item 1707: a thunderstorm's day: said as it is once the storm's building (stormAt), its bolt shown; fine before it, as it looks)
  const storm = stormAt(w, minute), stormy = w.sky === 'thunder' && storm > 0.05
  const wx = WX[typhoon ? 'typhoon' : stormy ? (wet ? 'thunder' : 'building') : wet ? (w.sky === 'rain' ? 'rain' : 'shower') : w.sky === 'thunder' ? 'clear' : w.sky]
  const hovered = useRef(false)
  // (item 1059: in English a middle dot of its own, not the Japanese one)
  const tip = () => setTip({ title: `${nameOf(lang, sky)}${lang === 'en' ? ' · ' : '・'}${tl(lang, wx[0], wx[1], wx[2])}`, hint: tl(lang, `點一下換到${nameOf(lang, AFTER[sky])}`, `クリックで${nameOf(lang, AFTER[sky])}へ`, `Click for ${nameOf(lang, AFTER[sky]).toLowerCase()}`) })
  // (pressed with the pointer still on it: its label says what it is now)
  useEffect(() => { if (hovered.current) tip() })
  // (how wide it's drawn, on the page for what stands beside it in its row (ui/DayGoal, item 175: the day's target left of it))
  const pill = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const w = pill.current?.offsetWidth
    if (w) document.documentElement.style.setProperty('--clock-w', `${w}px`)
  })
  useEffect(() => () => { if (hovered.current) setTip(null) }, [])
  return (
    <div ref={pill} className={`game-clock${sky === 'night' ? ' is-night' : ''}`} role="timer"
      aria-label={tl(lang, `第 ${day} 天 ${hhmm(minute)}`, `${day} 日目 ${hhmm(minute)}`, `Day ${day}, ${hhmm(minute)}`)}>
      <button type="button" className={`game-clock-sky is-${sky}`} onClick={() => setClock(nextSky(getClock()))}
        aria-label={tl(lang, `${nameOf(lang, sky)}・${wx[0]}，換到${nameOf(lang, AFTER[sky])}`, `${nameOf(lang, sky)}・${wx[1]}、${nameOf(lang, AFTER[sky])}へ`, `${nameOf(lang, sky)}, ${wx[2].toLowerCase()}: go on to ${nameOf(lang, AFTER[sky]).toLowerCase()}`)}
        onPointerEnter={() => { hovered.current = true; tip() }} onPointerLeave={() => { hovered.current = false; setTip(null) }}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><SkyIcon sky={sky} />{(wet || stormy || (w.sky !== 'clear' && w.sky !== 'thunder')) && <path className="game-clock-cloud" d={CLOUD} />}{wet && <path className="game-clock-rain" d={typhoon ? RAIN_BLOWN : stormy ? RAIN_STORM : RAIN} />}{stormy && <path className="game-clock-bolt" d={BOLT} />}{typhoon && <path className="game-clock-wind" d={WIND} />}</svg>
      </button>
      <span className="game-clock-day">{tl(lang, `第 ${day} 天`, `${day} 日目`, `Day ${day}`)}</span>
      <span className="game-clock-time">{hhmm(minute)}</span>
      {/* (past midnight: the deep night (game/hours' isLate; the owner's), the staff tiring faster, the night's crowd in) */}
      {isLate(minute) && <span className="game-clock-late" title={tl(lang, '深夜模式：員工疲勞加劇、客人換成夜間的客群', '深夜：疲れが早く、夜の客層に', 'Late night: staff tire faster, the night crowd comes in')}>{tl(lang, '深夜', '深夜', 'Late')}</span>}
      <SfxToggle lang={lang} />
      <CurrencyPick lang={lang} />
    </div>
  )
}
export const GameClock = memo(GameClockImpl)

/**
 * The shop shut and its day done: on to the next business day's getting ready, a button under the clock (item 327, the owner's, 2026-11-18:
 * 「下班後就直接馬上轉到下一個上班日(做個button)作為切換使用」: putting away the day's sheet no longer moves the clock on by itself). Not in the
 * half hour of getting ready, when the shop's to be opened (there it would only skip the day); its label says where it goes
 */
function NextDayButtonImpl({ lang, shown, prepAt, openAt, onGo }: { lang: Lang; shown: boolean; prepAt: number; openAt: number; onGo: () => void }) {
  const inPrep = useClock((c) => c.minute >= prepAt && c.minute < openAt)
  const to = useClock((c) => (c.minute < prepAt ? c.day : c.day + 1))
  const hovered = useRef(false)
  const tip = () => setTip({ title: tl(lang, `前往第 ${to} 天`, `${to} 日目へ`, `On to day ${to}`),
    hint: tl(lang, `快轉到 ${hhmm(prepAt)} 開店準備｜員工這段時間休息`, `${hhmm(prepAt)} の開店準備まで進める｜その間スタッフは休む`,
      `On to ${hhmm(prepAt)}, getting ready to open｜The staff rest till then`) })
  const off = !shown || inPrep
  useEffect(() => { if (hovered.current) { if (off) { hovered.current = false; setTip(null) } else tip() } })
  useEffect(() => () => { if (hovered.current) setTip(null) }, [])
  if (off) return null
  return (
    <button type="button" className="game-clock-next" onClick={onGo}
      aria-label={tl(lang, `前往下一個營業日（第 ${to} 天）`, `次の営業日へ（${to} 日目）`, `To the next business day (day ${to})`)}
      onPointerEnter={() => { hovered.current = true; tip() }} onPointerLeave={() => { hovered.current = false; setTip(null) }}>
      <Glyph id="calendar" size="14px" />
      <span>{tl(lang, '前往下一個營業日', '次の営業日へ', 'Next business day')}</span>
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

/** the currencies' names, for the list */
const CUR_NAMES: Record<Currency, [string, string, string]> = {
  NTD: ['新台幣', '台湾ドル', 'Taiwan dollar'], JPY: ['日圓', '日本円', 'Japanese yen'], USD: ['美元', '米ドル', 'US dollar'],
}
/**
 * The currency the sums are shown in (item 1738, the owner's 「貨幣單位可以選，有NTD、JPD、USD」), after the sound at the clock's end: its
 * symbol, a little list of the three under it as it's clicked. The books stay in NT$ (data/currency): only what's shown changes, at once
 * everywhere, and it's kept (ui/kit/currency)
 */
function CurrencyPick({ lang }: { lang: Lang }) {
  const cur = useCurrency()
  const [open, setOpen] = useState(false)
  usePanelSound(open)
  const box = useRef<HTMLSpanElement>(null)
  // (shut by a click anywhere else, or Esc)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', away, true)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc) }
  }, [open])
  const label = tl(lang, '顯示的貨幣', '表示する通貨', 'Currency shown')
  return (
    <span ref={box} className="game-clock-cur-wrap">
      <button type="button" className={`game-clock-cur${open ? ' is-open' : ''}`} aria-haspopup="listbox" aria-expanded={open}
        aria-label={`${label}: ${tl(lang, ...CUR_NAMES[cur])}`} title={`${label}: ${tl(lang, ...CUR_NAMES[cur])}`}
        onClick={() => setOpen((v) => !v)}>
        {SYMBOL[cur]}
      </button>
      {open && (
        <span className="game-clock-cur-list" role="listbox" aria-label={label}>
          {CURRENCIES.map((c) => (
            <button key={c} type="button" role="option" aria-selected={c === cur} className={c === cur ? 'is-on' : undefined}
              onClick={() => { pickCurrency(c); setOpen(false) }}>
              <b>{SYMBOL[c]}</b><span>{tl(lang, ...CUR_NAMES[c])}</span>
            </button>
          ))}
        </span>
      )}
    </span>
  )
}
