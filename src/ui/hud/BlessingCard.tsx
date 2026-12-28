// (item 1812, the owner's 「太陽春了，可以多變一點。比方說有個魚躍起來的感覺，可以說惠比壽的祝福，然後用水藍色。」) The sake offered at the shrine: not
// the red card stamped down (StampCard) but Ebisu's own, the god of the catch in the shop's shrine: water wells up over the top of the room, a
// water-blue card rises out of it, and his sea bream leaps out on one side, over the card, and dives in on the other, spray at both. Three,
// one after another (`nth`): one bream leaping (大漁, a big catch); the other way about, gold koban flung up with it (福来, luck come); two
// fish crossing over the card (繁盛, trade booming). Drawn and moved by the page's styles (styles/boss-floats.css, .bless); nothing of it
// there but while it's up.
import type { CSSProperties } from 'react'
import { CORNERS } from './cardCorners'

/** the scene's own px: its size, and where the water's top is */
const W = 260, FOOT = 186
type Leap = { from: 'left' | 'right'; at: number; low?: boolean; small?: boolean }
/** each of the three: who leaps, from which side and when (s from the start), and whether koban fly */
const SHOWS: readonly { leaps: readonly Leap[]; coins: boolean }[] = [
  { leaps: [{ from: 'left', at: 0.5 }], coins: false },
  { leaps: [{ from: 'right', at: 0.5 }], coins: true },
  { leaps: [{ from: 'left', at: 0.5 }, { from: 'right', at: 0.78, low: true, small: true }], coins: false },
]
/** how long a leap takes (s): the dive's spray that long after the leap's, a little before its nose is under */
const LEAP_S = 0.95, DIVE = 0.84
/** where they come out of the water and go in, from the scene's left */
const OUT_X = 42
/** a splash's drops: each how far across and up it's flung (px), how big, how much later */
const DROPS = [[-30, 34, 3, 0], [-19, 58, 4, 0.02], [-8, 74, 3, 0.05], [3, 84, 4.6, 0], [13, 66, 3.4, 0.04], [23, 50, 4, 0.02], [33, 30, 2.8, 0.06]] as const
/** the koban flung up with it: the same */
const COINS = [[-34, 96, 0], [-16, 126, 0.05], [4, 140, 0.02], [24, 118, 0.08], [44, 88, 0.04]] as const

const vars = (o: Record<string, string | number>) => o as CSSProperties
/** a water's top edge, a wave every 40 px, on past the scene's ends (it drifts a wave along and begins again), and down to its foot */
const wave = (top: number, high: number) => `M-40 ${top} ${Array.from({ length: 9 }, () => `q10 ${-high} 20 0 t20 0`).join(' ')} V60 H-40 Z`
const crest = (top: number, high: number) => `M-40 ${top} ${Array.from({ length: 9 }, () => `q10 ${-high} 20 0 t20 0`).join(' ')}`

/** Ebisu's sea bream, facing right, 100 by 64 about its middle; `small` the little gold one with it (item 1875: the opening's card has a
 * pair of them too, ui/hud/StampHalo) */
export function Fish({ small }: { small?: boolean }) {
  return (
    <svg className={`bless-fish-art${small ? ' is-small' : ''}`} viewBox="-54 -36 108 72" aria-hidden="true">
      <g className="bless-tail"><path className="bf-fin" d="M-29 2 L-45 -18 C-50 -20 -52 -16 -50 -12 C-46 -4 -46 8 -50 16 C-52 20 -50 25 -45 22 Z" /><path className="bf-ray" d="M-34 1 L-45 -10 M-35 2 H-46 M-34 4 L-45 15" /></g>
      <path className="bf-fin" d="M24 -17 C18 -30 4 -34 -8 -28 C-15 -24 -20 -17 -25 -8 C-12 -16 6 -20 24 -17 Z" />
      <path className="bf-ray" d="M14 -20 L11 -28 M4 -20 L0 -29 M-6 -18 L-11 -25 M-15 -14 L-19 -19" />
      <path className="bf-fin" d="M2 18 C-2 27 -9 29 -14 27 C-13 22 -11 18 -8 16 Z" />
      <path className="bf-body" d="M45 4 C41 -8 31 -18 12 -20 C-6 -21 -20 -11 -33 -3 C-35 -1 -35 6 -33 8 C-20 17 -4 21 12 19 C28 17 41 12 45 4 Z" />
      <path className="bf-belly" d="M43 6 C38 13 27 16.6 12 18 C-3 19.6 -18 16 -30 8 C-14 12 14 13 43 6 Z" />
      <path className="bf-line" d="M24 -13 C17 -4 18 7 25 14 M45 4 L38 5.5 M-22 -3 q4 -4 8 0 M-10 -7 q4 -4 8 0 M-12 3 q4 -4 8 0 M2 -9 q4 -4 8 0 M0 2 q4 -4 8 0" />
      <path className="bf-fin" d="M17 4 C6 3 -3 8 -7 15 C3 17 13 14 19 8 Z" />
      <g className="bf-spot"><circle cx="-16" cy="-9" r="1.3" /><circle cx="-4" cy="-13" r="1.3" /><circle cx="9" cy="-14" r="1.3" /><circle cx="-20" cy="2" r="1.1" /><circle cx="14" cy="-7" r="1.1" /></g>
      <circle className="bf-eye" cx="32" cy="-4" r="4" /><circle className="bf-pupil" cx="33" cy="-4" r="2.3" /><circle cx="33.8" cy="-5" r="0.8" fill="#fff" />
    </svg>
  )
}

/** spray where one breaks the water (`x` px across the scene, `at` s from the start), its ring, and the koban flung up with it */
function Splash({ x, at, soft, coins }: { x: number; at: number; soft?: boolean; coins?: boolean }) {
  return (
    <span className="bless-splash" style={vars({ left: `${x}px`, top: `${FOOT}px`, '--at': `${at}s` })}>
      <i className="bless-ring" />
      {DROPS.map(([dx, up, r, late], i) => <i key={i} className="bless-drop" style={vars({ '--dx': `${dx * (soft ? 0.8 : 1)}px`, '--up': `${-up * (soft ? 0.62 : 1)}px`, '--r': `${r}px`, '--late': `${late}s` })} />)}
      {coins && COINS.map(([dx, up, late], i) => <i key={`c${i}`} className="bless-coin" style={vars({ '--dx': `${dx}px`, '--up': `${-up}px`, '--late': `${late}s` })} />)}
    </span>
  )
}

/** the card: `big` down it (two characters), `small` on the seal in the water at its foot, `does` what it brings (item 2027), one after another as the bream dives; `onDone` as it's all gone under */
export function BlessingCard({ nth, big, small, does, onDone }: { nth: number; big: string; small: string; does: readonly string[]; onDone: () => void }) {
  const show = SHOWS[nth % SHOWS.length]
  return (
    <div className="bless" aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) onDone() }}>
      <span className="bless-glow" />
      <span className="bless-water is-back"><svg viewBox={`0 0 ${W} 60`}><g><path d={wave(16, 11)} /><path className="bless-crest" d={crest(16, 11)} /></g></svg></span>
      <span className="bless-dry">
        <span className="bless-card">
          <svg className="bless-corners" viewBox="0 0 84 124">
            {CORNERS.map(([x, y, sx, sy]) => (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
                <path d="M0 13 V0 H13" />
                <path d="M4 4 l3.2 -3.2 l3.2 3.2 l-3.2 3.2 z" transform="translate(-0.6 3.6)" />
              </g>
            ))}
          </svg>
          <b>{big}</b>
        </span>
        {show.leaps.map((l, i) => (
          <span key={i} className={`bless-leap from-${l.from}${l.low ? ' is-low' : ''}`} style={vars({ '--at': `${l.at}s`, '--for': `${LEAP_S}s` })}><Fish small={l.small} /></span>
        ))}
      </span>
      {show.leaps.map((l, i) => {
        const out = l.from === 'left' ? OUT_X : W - OUT_X
        return [<Splash key={`${i}o`} x={out} at={l.at + 0.06} soft={l.small} coins={show.coins} />, <Splash key={`${i}i`} x={W - out} at={l.at + DIVE} soft />]
      })}
      <span className="bless-water"><svg viewBox={`0 0 ${W} 60`}><defs><linearGradient id="bless-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0.1" stopColor="#74d8ee" /><stop offset="0.9" stopColor="#2b98c0" /></linearGradient></defs><g><path d={wave(14, 13)} /><path className="bless-crest" d={crest(14, 13)} /><path className="bless-swell" d="M8 30 q9 -7 18 0 M58 38 q9 -7 18 0 M112 31 q9 -7 18 0 M166 39 q9 -7 18 0 M214 30 q9 -7 18 0" /></g></svg></span>
      <small>{small}</small>
      <span className="bless-does">{does.map((d, i) => <i key={d} style={vars({ '--at': `${1.05 + i * 0.13}s` })}>{d}</i>)}</span>
    </div>
  )
}
