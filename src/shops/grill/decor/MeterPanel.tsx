// (item 1874, the owner's 「水錶與電錶都可以按，並觸發介面，可看細節。」) The two meters' own panel, opened by a click on either (decor/meters): its
// dial large, turning with the one on the wall or in the yard (the very count and turn they're drawn at, METER_LIVE.shown); today's use, the use
// just now, the day before's; what's using it, only what the game does meter (game/money/utilities' LOADS and USES); the month's bill and the
// tariff; and whatever's running for nothing, with what stops it. (Item 1970: and the gas meter's, a third.)
import { memo, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { money, moneyFine } from '@/data/currency'
import { WASTE_TEXT } from '@/data/meterText'
import { GAS_BURNERS, GAS_KW, type GasId } from '@/game/kitchen/gas'
import { againstLast, BILL_DAYS, dialOf, drawOf, GAS_BASE, GAS_TIERS, gasText, kwhText, litresIn, LOADS, m3Text, monthBill, POWER_BASE, POWER_TIERS, tierNow, todayOf, USES, wasteNow, WATER_TIERS, wheelAt, type Conditions, type Use } from '@/game/money/utilities'
import { keep } from '@/game/system/hotKeep'
import { FitLine } from '@/ui/kit/FitLine'
import { Glyph } from '@/ui/art/GameIcons'
import { useEsc } from '@/ui/kit/useEsc'
import { usePanelSound } from '@/ui/kit/uiSound'
import { METER_LIVE, SOUP } from '@/shops/grill/bar'
import { GAS } from '@/shops/grill/kitchen/gasState'
import { GasArt } from './gasArt'
import { BARS, lcdLayout } from './gasLcd'

type Kind = 'power' | 'water' | 'gas'
const OPEN = keep(import.meta.hot, 'open', { kind: null as Kind | null, subs: new Set<() => void>() })
const set = (kind: Kind | null) => { OPEN.kind = kind; OPEN.subs.forEach((f) => f()) }
export const openMeter = (kind: Kind) => set(kind)
const subscribe = (f: () => void) => { OPEN.subs.add(f); return () => { OPEN.subs.delete(f) } }

const DARK: Conditions = { open: false, lights: false, fire: false, music: false, freezerSet: -20, freezerOpen: false, fridgeOpen: false }
const INK = '#2a2722', ARIAL = 'Arial, sans-serif', WHEELS = 'Consolas, "Courier New", monospace'

/** a row of wheels in their window: each its ten figures one under another (the nought again after the nine), slid to where it stands */
function Wheels({ units, x, y, w, h, reds, put }: { units: readonly number[]; x: number; y: number; w: number; h: number; reds: number; put: (i: number, g: SVGGElement | null) => void }) {
  return (
    <g>
      <rect x={x - 4} y={y - 4} width={units.length * w + 8} height={h + 8} fill="#c9bb98" />
      <rect x={x - 2} y={y - 2} width={units.length * w + 4} height={h + 4} fill="#17181a" />
      {units.map((u, i) => {
        const red = i >= units.length - reds
        return (
          <svg key={u} x={x + i * w + 0.5} y={y} width={w - 1} height={h} viewBox={`0 0 ${w - 1} ${h}`} overflow="hidden">
            <rect width={w - 1} height={h} fill={red ? '#b0261a' : '#26282b'} />
            <g ref={(g) => put(i, g)}>
              {Array.from({ length: 11 }, (_, d) => (
                <text key={d} x={(w - 1) / 2} y={d * h + h / 2} fill="#f4f1e8" fontFamily={WHEELS} fontWeight={700} fontSize={h * 0.78} textAnchor="middle" dominantBaseline="central">{d % 10}</text>
              ))}
            </g>
            {/* (rounded: darker to its top and its foot) */}
            <rect width={w - 1} height={h} fill="url(#meter-wheel)" />
          </svg>
        )
      })}
    </g>
  )
}

const ELEC_UNITS = [1e4, 1e3, 100, 10, 1, 0.1], WATER_UNITS = [1e4, 1e3, 100, 10, 1, 0.1, 0.01, 0.001]
const TICKS = 20, DISC = { x: 120, r: 76, y: 137, h: 13 }
const LCD = lcdLayout(50, 83.5, { w: 11.8, h: 27, t: 3.2 }, { w: 9, h: 20.5, t: 2.6 }, 3.2)
/** (item 1970) the gas meter's: its case's front as decor/gasMeter draws it, the count on its liquid crystal, its lamp blinking with the one on the wall */
function GasDial({ lang }: { lang: Lang }) {
  const bars = useRef<(SVGPathElement | null)[]>([]), lamp = useRef<SVGCircleElement>(null), said = useRef<HTMLElement>(null)
  useEffect(() => {
    let id = 0, was = '', lit: boolean | null = null
    const step = () => {
      const text = gasText(GAS.shown < 0 ? dialOf(METER_LIVE.meter).gas : GAS.shown)
      if (text !== was) {
        was = text
        text.replace('.', '').split('').forEach((d, i) => { for (let b = 0; b < 7; b++) bars.current[i * 7 + b]?.setAttribute('fill', BARS[+d] & (1 << b) ? '#20261b' : 'rgba(40, 48, 34, 0.08)') })
        if (said.current) said.current.textContent = text
      }
      if (lit !== GAS.lamp) { lit = GAS.lamp; lamp.current?.setAttribute('fill', lit ? '#ff4a30' : '#5c1712') }
      id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <figure className="meter-dial is-gas">
      <svg viewBox="0 0 240 240" role="img" aria-label={tl(lang, '天然氣錶', 'ガスメーター', 'Gas meter')}>
        <defs>
          <linearGradient id="gas-case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9c4b2" /><stop offset="0.12" stopColor="#e2dfd2" /><stop offset="0.8" stopColor="#d6d2c2" /><stop offset="1" stopColor="#b9b4a2" /></linearGradient>
        </defs>
        {/* (the pipes in and out of its head, their nuts) */}
        {[70, 170].map((x) => <g key={x}><rect x={x - 11} y="0" width="22" height="14" fill="#a8a497" stroke={INK} strokeWidth="1.5" /><rect x={x - 17} y="12" width="34" height="12" rx="2" fill="#8d897c" stroke={INK} strokeWidth="1.5" /><path d={`M${x - 6} 12v12M${x + 6} 12v12`} stroke={INK} strokeWidth="1" opacity="0.5" /></g>)}
        {/* (its case: two pressed halves bolted together at the flange) */}
        <rect x="14" y="24" width="212" height="86" rx="17" fill="url(#gas-case)" stroke={INK} strokeWidth="2.5" />
        <rect x="14" y="116" width="212" height="118" rx="17" fill="url(#gas-case)" stroke={INK} strokeWidth="2.5" />
        <rect x="6" y="104" width="228" height="15" rx="4" fill="#cbc6b5" stroke={INK} strokeWidth="2" />
        {[22, 87, 153, 218].map((x) => <circle key={x} cx={x} cy="111.5" r="4.2" fill="#9b978a" stroke={INK} strokeWidth="1.2" />)}
        {/* (the liquid crystal in its window) */}
        <rect x="38" y="42" width="152" height="56" rx="6" fill="#2b2d2e" stroke={INK} strokeWidth="1.5" />
        <rect x="43" y="47" width="142" height="46" rx="2" fill="#aeb79c" /><path d="M43 47h142v4H47v42h-4Z" fill="#28301f" opacity="0.18" />
        {LCD.cells.flatMap((c, i) => c.paths.map((d, b) => <path key={`${i}-${b}`} ref={(p) => { bars.current[i * 7 + b] = p }} d={d} fill="rgba(40, 48, 34, 0.08)" />))}
        <rect x={LCD.point.x} y={LCD.point.y} width={LCD.point.s} height={LCD.point.s} fill="#20261b" />
        <text x={LCD.unit - 0.5} y="83.5" fill="#20261b" fontFamily={ARIAL} fontSize="10.5" fontWeight="700">m³</text>
        {/* (its lamp, which blinks as the gas goes by; what it's for) */}
        <circle cx="208" cy="60" r="8.5" fill="#3a3732" stroke={INK} strokeWidth="1.2" /><circle ref={lamp} cx="208" cy="60" r="5.6" fill="#5c1712" />
        <text x="208" y="82" fill={INK} fontSize="9" fontWeight="700" textAnchor="middle">{tl(lang, '遮斷', '遮断', 'CUT')}</text>
        {/* (its plate) */}
        <rect x="46" y="134" width="148" height="84" fill="#efece1" stroke="#6d6a60" strokeWidth="1.5" />
        <text x="120" y="155" fill={INK} fontSize={lang === 'en' ? 15 : 17} fontWeight="700" textAnchor="middle">{tl(lang, '天然氣錶', 'ガスメーター', 'GAS METER')}</text>
        <path d="M56 163h128" stroke={INK} strokeWidth="1" />
        <text x="56" y="178" fill={INK} fontSize="10.5" fontWeight="700">{tl(lang, '天然氣 13A', '都市ガス 13A', 'Town gas 13A')}</text>
        <text x="56" y="192" fill={INK} fontFamily={ARIAL} fontSize="10.5">Qmax 10 m³/h</text>
        <text x="56" y="206" fill={INK} fontFamily={ARIAL} fontSize="10.5">No. 197-04130</text>
        <g transform="rotate(-8 166 190)" stroke="#b4402e" fill="none"><circle cx="166" cy="190" r="17" strokeWidth="1.8" /><text x="166" y="188" fill="#b4402e" stroke="none" fontSize="9" fontWeight="700" textAnchor="middle">{tl(lang, '檢定', '検定', 'OK')}</text><text x="166" y="199" fill="#b4402e" stroke="none" fontFamily={ARIAL} fontSize="8.5" fontWeight="700" textAnchor="middle">2026</text></g>
      </svg>
      <figcaption>{tl(lang, '表上', 'メーター', 'Reading')} <b ref={said} /> {tl(lang, '度', 'm³', 'm³')}</figcaption>
    </figure>
  )
}

/** the dial itself, as the meter's own is drawn (decor/meters), its wheels, its disc or its pointer moved every frame */
function Dial({ kind, lang }: { kind: Exclude<Kind, 'gas'>; lang: Lang }) {
  const wheels = useRef<(SVGGElement | null)[]>([]), ticks = useRef<(SVGRectElement | null)[]>([]), hand = useRef<SVGGElement>(null), said = useRef<HTMLElement>(null)
  const put = (i: number, g: SVGGElement | null) => { wheels.current[i] = g }
  const units = kind === 'power' ? ELEC_UNITS : WATER_UNITS, h = kind === 'power' ? 32 : 28
  useEffect(() => {
    let id = 0
    const step = () => {
      const s = METER_LIVE.shown, d = dialOf(METER_LIVE.meter)
      const at = kind === 'power' ? (s.kwh < 0 ? d.kwh : s.kwh) : (s.m3 < 0 ? d.m3 : s.m3)
      units.forEach((u, i) => wheels.current[i]?.setAttribute('transform', `translate(0 ${(-wheelAt(at, u, i === units.length - 1) * h).toFixed(2)})`))
      // (the disc seen edge on: its marks round with it, the near half's shown, the broad black one among them)
      if (kind === 'power') ticks.current.forEach((t, i) => {
        const a = s.turn + (i / TICKS) * Math.PI * 2, near = Math.cos(a), wide = (i ? 1.6 : 11) * Math.max(0, near)
        t?.setAttribute('x', (DISC.x + Math.sin(a) * DISC.r - wide / 2).toFixed(2))
        t?.setAttribute('width', wide.toFixed(2))
      })
      else hand.current?.setAttribute('transform', `rotate(${(((at * 1000) % 10) * 36).toFixed(2)} 120 112)`)
      if (said.current) {
        const r = m3Text(at), text = kind === 'power' ? kwhText(at) : `${r.whole}.${r.litres}`
        if (said.current.textContent !== text) said.current.textContent = text
      }
      id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [kind, units, h])
  return (
    <figure className={`meter-dial is-${kind}`}>
      <svg viewBox="0 0 240 240" role="img" aria-label={kind === 'power' ? tl(lang, '電表', '電力量計', 'Electricity meter') : tl(lang, '水表', '水道メーター', 'Water meter')}>
        <defs>
          <linearGradient id="meter-wheel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.6" /><stop offset="0.3" stopColor="#000" stopOpacity="0" /><stop offset="0.7" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.6" /></linearGradient>
          <radialGradient id="meter-enamel" cy="0.42"><stop offset="0.4" stopColor="#fbf6e8" /><stop offset="0.8" stopColor="#f0e8d3" /><stop offset="1" stopColor="#d8cbad" /></radialGradient>
          <linearGradient id="meter-disc" x1="0" x2="1"><stop offset="0" stopColor="#77797c" /><stop offset="0.35" stopColor="#e9ebec" /><stop offset="0.6" stopColor="#c3c6c8" /><stop offset="1" stopColor="#6d6f72" /></linearGradient>
          <linearGradient id="meter-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2bd6c" /><stop offset="0.5" stopColor="#b48a3c" /><stop offset="1" stopColor="#7d5a22" /></linearGradient>
        </defs>
        {kind === 'power' ? (
          <>
            <circle cx="120" cy="120" r="117" fill="#3a3732" stroke="#1d1712" strokeWidth="3" />
            <circle cx="120" cy="120" r="106" fill="url(#meter-enamel)" stroke={INK} strokeWidth="2" />
            <circle cx="120" cy="120" r="98" fill="none" stroke={INK} strokeWidth="1" />
            <text x="120" y="48" fill={INK} fontSize={lang === 'en' ? 11 : 15} fontWeight="700" textAnchor="middle">{tl(lang, '瓦時計', '電力量計', 'WATT-HOUR METER')}</text>
            <Wheels units={units} x={51} y={62} w={23} h={h} reds={1} put={put} />
            <text x="120" y="115" fill={INK} fontFamily={ARIAL} fontSize="13" fontWeight="700" textAnchor="middle">kWh</text>
            {Array.from({ length: 21 }, (_, i) => <rect key={i} x={50 + i * 7 - 0.5} y={i % 5 ? 126 : 122} width="1" height={i % 5 ? 4 : 8} fill={INK} />)}
            <rect x="38" y="132" width="164" height="23" fill="#c9bb98" />
            <rect x="41" y="135" width="158" height="17" fill="#141416" />
            <rect x={DISC.x - DISC.r} y={DISC.y} width={DISC.r * 2} height={DISC.h} rx="2" fill="url(#meter-disc)" />
            {Array.from({ length: TICKS }, (_, i) => <rect key={i} ref={(t) => { ticks.current[i] = t }} y={DISC.y + (i ? 5 : 0)} height={DISC.h - (i ? 5 : 0)} width="0" fill={i ? '#4d5053' : '#17181a'} />)}
            <text x="120" y="174" fill={INK} fontFamily={ARIAL} fontSize="10.5" textAnchor="middle">110/220V  60Hz  10(60)A</text>
            <text x="120" y="187" fill={INK} fontFamily={ARIAL} fontSize="10.5" textAnchor="middle">600 Rev/kWh</text>
            <text x="120" y="203" fill="#9c2a1c" fontFamily={ARIAL} fontSize="11" fontWeight="700" textAnchor="middle">No. 016430</text>
          </>
        ) : (
          <>
            <circle cx="120" cy="120" r="117" fill="url(#meter-brass)" stroke="#3a2710" strokeWidth="3" />
            <circle cx="120" cy="120" r="103" fill="#2a2c2e" />
            <circle cx="120" cy="120" r="99" fill="#f4f3ee" />
            {Array.from({ length: 50 }, (_, i) => <rect key={i} x={119.3} y={i % 5 ? 27 : 24} width={i % 5 ? 1 : 2.4} height={i % 5 ? 5 : 10} fill={INK} transform={`rotate(${i * 7.2} 120 112)`} />)}
            {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return <text key={i} x={120 + Math.sin(a) * 66} y={112 - Math.cos(a) * 66} fill={INK} fontFamily={ARIAL} fontSize="13" fontWeight="700" textAnchor="middle" dominantBaseline="central">{i * 2}</text> })}
            <text x="120" y="76" fill={INK} fontFamily={ARIAL} fontSize="10" textAnchor="middle">×0.001 m³</text>
            <Wheels units={units} x={48} y={138} w={18} h={h} reds={3} put={put} />
            <text x="120" y="184" fill={INK} fontFamily={ARIAL} fontSize="13" fontWeight="700" textAnchor="middle">m³</text>
            <g ref={hand}><path d="M120 40 125 108a5 5 0 0 1-10 0ZM117.6 112h4.8v20h-4.8Z" fill="#c2281c" stroke="#5e120b" strokeWidth="1" /></g>
            <circle cx="120" cy="112" r="6" fill="#3a3732" />
          </>
        )}
        {/* (the glass: a window's light down its shoulder) */}
        <path d="M50 74A84 84 0 0 1 98 34L103 46A72 72 0 0 0 62 80Z" fill="#fff" opacity="0.34" />
      </svg>
      <figcaption>{tl(lang, '表上', 'メーター', 'Reading')} <b ref={said} /> {kind === 'power' ? tl(lang, '度', 'kWh', 'kWh') : 'm³'}</figcaption>
    </figure>
  )
}

const Figure = ({ label, value, unit, sub }: { label: string; value: string; unit: string; sub: string }) => (
  <div className="meter-figure"><FitLine className="meter-figure-label" min={9}>{label}</FitLine><FitLine className="meter-figure-n" min={12}><b>{value}</b> {unit}</FitLine><FitLine className="meter-figure-sub" min={9}>{sub}</FitLine></div>
)
const Row = ({ pic, name, sub, share, mid, end, dim }: { pic?: ReactNode; name: string; sub?: string; share: number; mid: string; end: string; dim?: boolean }) => (
  <li className={dim ? 'is-off' : undefined}>{pic}{sub ? <span><FitLine min={9}>{name}</FitLine><small><FitLine min={9}>{sub}</FitLine></small></span> : <FitLine min={9}>{name}</FitLine>}<i><s style={{ width: `${Math.min(100, share * 100).toFixed(1)}%` }} /></i><em>{mid}</em><b>{end}</b></li>
)

/** (item 1970) what each of the gas's burners is doing just now, in a few words under its name: the soup's rings as they're set, the fryer's with its oil's heat, the pan stove's */
const doing = (id: GasId, lang: Lang) => {
  const oil = `${Math.round(GAS.oil.at)}°C`
  if (id === 'soup' && !GAS.tap) return tl(lang, '櫃子裡的瓦斯栓關著', '戸棚のガス栓が閉', 'Its valve is shut')
  if (id === 'soup') return GAS.kw.soup >= GAS_KW.soup[2] ? tl(lang, '兩圈都開，大火', '内も外も強火', 'Both rings, full') : GAS.kw.soup > 0 ? tl(lang, '外圈小火，湯保溫著', '外側のとろ火で保温', 'Outer ring low, the soup kept hot') : tl(lang, '沒點火', '消えている', 'Not lit')
  if (id === 'pan') return GAS.kw.pan > 0 ? tl(lang, '上面有鍋，點著火', 'フライパンを火にかけている', 'A pan on the fire') : tl(lang, '有菜要煎才點火', '焼くものがあるときだけ点火', 'Lit only with a pan to go on it')
  if (!GAS.fryer) return tl(lang, `沒開，油 ${oil}`, `切・油 ${oil}`, `Switched off, oil at ${oil}`)
  return GAS.oil.lit ? tl(lang, `點著火加熱，油 ${oil}`, `加熱中・油 ${oil}`, `Heating, oil at ${oil}`) : tl(lang, `油夠熱，先熄火，油 ${oil}`, `適温で消火中・油 ${oil}`, `Hot enough, burner off, oil at ${oil}`)
}

export const MeterPanel = memo(function MeterPanel({ lang }: { lang: Lang }) {
  const kind = useSyncExternalStore(subscribe, () => OPEN.kind), isOpen = kind !== null
  usePanelSound(isOpen)
  useEsc(isOpen, () => set(null))
  // (its figures drawn again as the metering writes them, every second while it's open)
  const [, tick] = useState(0)
  useEffect(() => {
    if (!isOpen) return
    const id = window.setInterval(() => tick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [isOpen])
  if (!kind) return null
  const m = METER_LIVE.meter, on = METER_LIVE.on ?? DARK, day = todayOf(m), bill = monthBill(m), power = kind === 'power', gas = kind === 'gas'
  const du = tl(lang, '度', 'kWh', 'kWh'), litre = tl(lang, '公升', 'L', 'L'), cubic = tl(lang, '度', 'm³', 'm³')
  const rate = tierNow(POWER_TIERS, m.kwh), waterRate = WATER_TIERS[0].rate, gasRate = tierNow(GAS_TIERS, m.gasM3 ?? 0)
  const share = againstLast(power ? day.kwh : gas ? day.gasM3 ?? 0 : day.m3, power ? m.last?.kwh : gas ? m.last?.gasM3 : m.last?.m3)
  const hour = litresIn(METER_LIVE.hour)
  // (the gas's own: a burner on by hand under an empty pot (item 1970))
  const waste = gas ? [] : wasteNow(on, METER_LIVE.taps).filter((w) => (w.lpm > 0) !== power)
  const dry = gas && GAS.main && SOUP.heat !== 'auto' && SOUP.heat > 0 && SOUP.pot.state === 'empty'

  let rows: ReactNode
  if (power) {
    const heats = Object.entries(day.by?.power ?? {}).filter(([id]) => id.startsWith('heat:')).map(([id, kwh]) => { const u = USES[id.slice(5) as Use]; return { id, name: tl(lang, `${u.zh}・加熱`, `${u.ja}・加熱`, `${u.en}, heating`), watts: null as number | null, kwh } })
    const all = [...LOADS.map((l) => ({ id: l.id, name: tl(lang, l.zh, l.ja, l.en), watts: drawOf(l, on) as number | null, kwh: day.by?.power[l.id] ?? 0 })), ...heats]
      .sort((a, b) => (b.watts ?? 0.1) - (a.watts ?? 0.1) || b.kwh - a.kwh)
    const most = Math.max(1, ...all.map((r) => r.watts ?? 0))
    rows = all.map((r) => <Row key={r.id} name={r.name} share={(r.watts ?? 0) / most} mid={r.watts === null ? tl(lang, '用時', '使用時', 'as used') : r.watts > 0 ? `${Math.round(r.watts)} W` : tl(lang, '關著', '切', 'off')} end={`${r.kwh.toFixed(2)} ${du}`} dim={r.watts === 0} />)
  } else if (gas) {
    // (item 1970: the three that burn it, what each is burning now and has burnt today)
    const all = GAS_BURNERS.map((n) => ({ n, kw: GAS.main ? GAS.kw[n.id] : 0, m3: day.by?.gas?.[n.id] ?? 0 })).sort((a, b) => b.kw - a.kw || b.m3 - a.m3)
    // (each by the biggest burner's whole flame: the soup kept hot is a short bar, the fryer lit a full one)
    const most = GAS_KW.fryer
    rows = all.map(({ n, kw, m3 }) => <Row key={n.id} pic={<GasArt id={n.id} lit={kw > 0} />} name={tl(lang, n.zh, n.ja, n.en)} sub={doing(n.id, lang)} share={kw / most} mid={kw > 0 ? `${kw.toFixed(1)} kW` : tl(lang, '關著', '消火', 'off')} end={`${m3.toFixed(3)} ${cubic}`} dim={!kw} />)
  } else {
    const all = (Object.keys(USES) as Use[]).filter((u) => USES[u].litres > 0).map((u) => ({ u, litres: day.by?.water[u] ?? 0 })).sort((a, b) => b.litres - a.litres)
    const most = Math.max(1, ...all.map((r) => r.litres))
    // (a tap's counted by the minute, the rest by the time)
    rows = all.map(({ u, litres }) => { const n = Math.round(litres / USES[u].litres); return <Row key={u} name={tl(lang, USES[u].zh, USES[u].ja, USES[u].en)} share={litres / most} mid={u === 'tap' || u === 'wcTap' ? tl(lang, `${n} 分鐘`, `${n} 分`, `${n} min`) : tl(lang, `${n} 次`, `${n} 回`, `×${n}`)} end={`${litres.toFixed(litres < 100 ? 1 : 0)} ${litre}`} dim={!litres} /> })
  }
  const title = power ? tl(lang, '電表・用電明細', '電力量計・電気の明細', 'Electricity meter') : gas ? tl(lang, '天然氣錶・瓦斯明細', 'ガスメーター・ガスの明細', 'Gas meter') : tl(lang, '水表・用水明細', '水道メーター・水の明細', 'Water meter')
  return (
    <div className="reg-manual-veil" onClick={() => set(null)} role="presentation">
      <div className={`meter-panel is-${kind}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <span>{title}</span>
          <nav>
            {(['power', 'water', 'gas'] as const).map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => set(k)}><Glyph id={k === 'power' ? 'bolt' : k === 'gas' ? 'flame' : 'drop'} size={13} />{k === 'power' ? tl(lang, '電', '電気', 'Power') : k === 'gas' ? tl(lang, '瓦斯', 'ガス', 'Gas') : tl(lang, '水', '水道', 'Water')}</button>)}
          </nav>
          <button type="button" className="panel-x" onClick={() => set(null)} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
        </header>
        <div className="meter-body">
          <section className="meter-left">
            {kind === 'gas' ? <GasDial lang={lang} /> : <Dial key={kind} kind={kind} lang={lang} />}
            <h4>{tl(lang, `這個月的${power ? '電費' : gas ? '瓦斯費' : '水費'}`, `今月の${power ? '電気代' : gas ? 'ガス代' : '水道代'}`, `This month’s ${power ? 'power' : gas ? 'gas' : 'water'}`)}<small>{tl(lang, `第 ${Math.max(1, m.day)} / ${BILL_DAYS} 營業日`, `${Math.max(1, m.day)} / ${BILL_DAYS} 営業日`, `day ${Math.max(1, m.day)} of ${BILL_DAYS}`)}</small></h4>
            <p className="meter-bill"><b>{money(power ? bill.power : gas ? bill.gas : bill.water)}</b><span>{power ? `${m.kwh.toFixed(1)} ${du}` : gas ? `${(m.gasM3 ?? 0).toFixed(2)} ${cubic}` : `${m.m3.toFixed(2)} m³`}</span></p>
            {power ? (
              <ul className="meter-tiers">
                {POWER_TIERS.map((t, i) => <li key={t.upTo} aria-current={i === rate.i || undefined}><span>{i ? POWER_TIERS[i - 1].upTo + 1 : 1}{t.upTo === Infinity ? '+' : `–${t.upTo}`} {du}</span><b>{i ? `${moneyFine(t.rate)} / ${du}` : tl(lang, `最低電費 ${money(POWER_BASE)}`, `最低料金 ${money(POWER_BASE)}`, `minimum ${money(POWER_BASE)}`)}</b></li>)}
              </ul>
            ) : gas ? (
              // (its bill by steps too, the more the cheaper: those a shop this size ever comes to; and what's paid with none burnt)
              <ul className="meter-tiers">
                <li><span>{tl(lang, '基本費', '基本料金', 'Standing charge')}</span><b>{tl(lang, `每月 ${money(GAS_BASE)}`, `月 ${money(GAS_BASE)}`, `${money(GAS_BASE)} a month`)}</b></li>
                {GAS_TIERS.slice(0, 4).map((t, i) => <li key={t.upTo} aria-current={i === gasRate.i || undefined}><span>{i ? `${GAS_TIERS[i - 1].upTo}–${t.upTo}` : `0–${t.upTo}`} {cubic}</span><b>{moneyFine(t.rate)} / {cubic}</b></li>)}
              </ul>
            ) : (
              <ul className="meter-tiers"><li aria-current><span>1 m³ = 1,000 {litre}</span><b>{moneyFine(waterRate)} / m³</b></li></ul>
            )}
          </section>
          <section className="meter-right">
            <div className="meter-figures">
              <Figure label={tl(lang, '今天到現在', '今日ここまで', 'Today so far')} value={power ? day.kwh.toFixed(2) : gas ? (day.gasM3 ?? 0).toFixed(2) : (day.m3 * 1000).toFixed(0)} unit={power ? du : gas ? cubic : litre} sub={moneyFine(power ? day.power : gas ? day.gas ?? 0 : day.water)} />
              {power
                ? <Figure label={tl(lang, '現在每小時', 'いま1時間あたり', 'Now, per hour')} value={(METER_LIVE.watts / 1000).toFixed(2)} unit={du} sub={moneyFine((METER_LIVE.watts / 1000) * rate.rate)} />
                : gas ? <Figure label={tl(lang, '現在每小時', 'いま1時間あたり', 'Now, per hour')} value={(GAS.main ? GAS.flow : 0).toFixed(2)} unit={cubic} sub={moneyFine((GAS.main ? GAS.flow : 0) * gasRate.rate)} />
                : <Figure label={tl(lang, '最近一小時', 'この1時間', 'The last hour')} value={hour.toFixed(0)} unit={litre} sub={moneyFine((hour / 1000) * waterRate)} />}
              <Figure label={tl(lang, '昨天一整天', '昨日一日', 'All of yesterday')} value={!m.last || (gas && m.last.gasM3 === undefined) ? '—' : power ? m.last.kwh.toFixed(2) : gas ? (m.last.gasM3 ?? 0).toFixed(2) : (m.last.m3 * 1000).toFixed(0)} unit={!m.last || (gas && m.last.gasM3 === undefined) ? '' : power ? du : gas ? cubic : litre}
                sub={share === null ? tl(lang, '還沒有紀錄', '記録なし', 'none kept yet') : tl(lang, `今天用到昨天的 ${Math.round((share + 1) * 100)}%`, `今日は昨日の ${Math.round((share + 1) * 100)}%`, `today is at ${Math.round((share + 1) * 100)}% of it`)} />
            </div>
            <h4>{power ? tl(lang, '誰在用電', '電気を使っているもの', 'What’s using it') : gas ? tl(lang, '哪個爐子在用', 'ガスを使っているもの', 'What’s burning it') : tl(lang, '水用在哪裡', '水の使い道', 'Where it goes')}<small>{power || gas ? tl(lang, '現在・今天', 'いま・今日', 'now, today') : tl(lang, '今天', '今日', 'today')}</small></h4>
            <ul className="meter-rows">{rows}</ul>
          </section>
          <section className="meter-save">
            <h4>{tl(lang, '可以省的', '節約できるもの', 'To save')}</h4>
            {waste.length ? (
              <ul>{waste.slice(0, 3).map((w) => <li key={w.id}><FitLine min={9}>{tl(lang, ...WASTE_TEXT[w.id].on)}</FitLine><FitLine min={9}>{tl(lang, ...WASTE_TEXT[w.id].stop)}</FitLine><b>{w.lpm ? `−${w.lpm} ${tl(lang, '公升/分', 'L/分', 'L/min')}` : `−${Math.round(w.watts)} W`}</b></li>)}</ul>
            ) : dry ? (
              <ul><li><FitLine min={9}>{tl(lang, ...WASTE_TEXT.dryPot.on)}</FitLine><FitLine min={9}>{tl(lang, ...WASTE_TEXT.dryPot.stop)}</FitLine><b>−{GAS.kw.soup.toFixed(1)} kW</b></li></ul>
            ) : gas ? <p><Glyph id="check" size={13} />{GAS.main ? tl(lang, '沒有空燒的爐子', '空焚きはない', 'Nothing burning for nothing') : tl(lang, '總開關關著，沒有在用瓦斯', '元栓が閉まっている', 'Shut off at the meter')}</p>
              : <p><Glyph id="check" size={13} />{power ? tl(lang, '沒有白白開著的', 'つけっぱなしのものはない', 'Nothing left on for nothing') : tl(lang, '沒有白白流著的水', '出しっぱなしの水はない', 'No tap left running')}</p>}
          </section>
        </div>
      </div>
    </div>
  )
})
