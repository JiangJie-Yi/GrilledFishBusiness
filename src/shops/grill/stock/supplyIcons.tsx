// (item 1973) The supplies' little pictures, the ones there were (out of StockPanel) and the new ones beside them: drawn as the drinks' are (item 1305), each thing in its own colours, inked
// round, a gleam, its shadow under it.
import type { ReactNode } from 'react'
import { ROLL, SOAP, TOWEL } from '@/game/guests/washroom'
import { RECEIPT } from '@/game/money/receipts'
import { BED_SALT } from '@/game/stock/bedSalt'
import { CANDLE, MATCH } from '@/game/stock/candleStock'
import { BENTO_BOX, BIN_BAG, CEDAR_BOX, FOIL, FRY_PAPER, GAS_CAN, NAPKIN, PLACEMAT, PULP_BOX, SOUP_CUP, SPLIT_STICKS, SPONGE, TAKE_BAG } from '@/game/stock/consumables'
import { CUPS } from '@/game/stock/cupStock'
import { DISH_SOAP, HOUSEHOLD, TOILET_CLEANER, type Household } from '@/game/stock/household'
import { JUG } from '@/game/stock/jugStock'
import { CHARCOAL, FRYOIL } from '@/game/stock/supplies'
import { TISSUE } from '@/game/stock/tissues'

const INK = '#3b2a20'
const SHADOW = <ellipse cx="16" cy="29.2" rx="10" ry="1.5" fill="#1d2a36" opacity="0.2" />
const o = { stroke: INK, strokeWidth: 1, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const thin = { ...o, strokeWidth: 0.7, fill: 'none' }
const gleam = { stroke: '#ffffff', strokeWidth: 1, strokeLinecap: 'round' as const, fill: 'none', opacity: 0.75 }

/** the sack of binchotan: a burlap sack, its mouth rolled down, the black sticks standing in it */
function CharcoalIcon() {
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="29.2" rx="11" ry="1.6" fill="#1d2a36" opacity="0.2" />
      {[9.5, 12.5, 15.5, 18.5, 21.5].map((x, i) => <rect key={i} x={x} y={4 + (i % 2) * 2} width="2.6" height="12" rx="1" fill="#2a2a2e" stroke="#111" strokeWidth="0.6" />)}
      {/* (item 2043: each one's end, and the hole through it) */}
      {[9.5, 12.5, 15.5, 18.5, 21.5].map((x, i) => (
        <g key={i}>
          <ellipse cx={x + 1.3} cy={4.2 + (i % 2) * 2} rx="1.45" ry="1.1" fill="#6b6b73" stroke="#111" strokeWidth="0.45" />
          <ellipse cx={x + 1.3} cy={4.2 + (i % 2) * 2} rx="0.65" ry="0.48" fill="#08080a" />
        </g>
      ))}
      <path d="M6 13 C6 11 26 11 26 13 L25 25 C24.6 28 22 28.5 16 28.5 C10 28.5 7.4 28 7 25 Z" fill="#b89766" stroke="#4a3520" strokeWidth="1.2" />
      <path d="M6 13 C10 15.5 22 15.5 26 13" stroke="#7a5a34" strokeWidth="1.4" fill="none" />
      <path d="M9 18 h14 M8.6 21.5 h14.8 M9 25 h14" stroke="#9c7c4c" strokeWidth="0.8" opacity="0.7" />
      <rect x="12" y="18.5" width="8" height="6" rx="1" fill="#f3ead6" stroke="#4a3520" strokeWidth="0.6" />
      <text x="16" y="23.4" textAnchor="middle" fontSize="5" fontWeight="700" fill="#2a1d14">炭</text>
    </svg>
  )
}

/** (item 1652) a candle's picture: a white 和ろうそく, its flame */
function CandleIcon() {
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="29.2" rx="7.5" ry="1.5" fill="#1d2a36" opacity="0.2" />
      <path d="M12 13 Q12 11.8 13.2 11.8 h5.6 Q20 11.8 20 13 L20.6 27.4 Q20.6 28.6 19.4 28.6 h-6.8 Q11.4 28.6 11.4 27.4 Z" fill="#f4ead2" stroke="#8a7350" strokeWidth="0.9" />
      <path d="M16 11.8 v-2.2" stroke="#3a2a1e" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M16 2.8 Q19.4 6.8 16 9.6 Q12.6 6.8 16 2.8 Z" fill="#ffcf6b" stroke="#c9862a" strokeWidth="0.6" />
      <path d="M16 5.6 Q17.4 7.4 16 8.6 Q14.6 7.4 16 5.6 Z" fill="#fff4cf" />
    </svg>
  )
}

/** (item 1652) a matchbox's picture: its kraft sleeve, its label with a flame on it, a match laid across */
function MatchIcon() {
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="29.2" rx="11" ry="1.5" fill="#1d2a36" opacity="0.2" />
      <rect x="5" y="14.5" width="22" height="12.5" rx="1" fill="#c9a36b" stroke="#6a4a26" strokeWidth="0.9" />
      <rect x="5" y="25.2" width="22" height="1.8" fill="#5a3a2a" />
      <rect x="8" y="17" width="16" height="6.6" rx="0.8" fill="#f3ead6" stroke="#a3322a" strokeWidth="0.8" />
      <path d="M12.2 18.4 Q14 20.4 12.2 22.4 Q10.4 20.4 12.2 18.4 Z" fill="#d8452f" />
      <path d="M15.5 20.4 h6" stroke="#a3322a" strokeWidth="1" />
      <path d="M9 12.6 L24.6 5.4" stroke="#e4c896" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="25" cy="5.2" r="1.7" fill="#8e2a1e" />
    </svg>
  )
}

/** a bottle's picture: the dish soap's pump bottle (green), the toilet cleaner's bent-necked one (blue) */
function BottleIcon({ kind }: { kind: Household }) {
  const soap = kind === HOUSEHOLD[0]
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="29.2" rx="9" ry="1.5" fill="#1d2a36" opacity="0.2" />
      {soap ? <>
        <rect x="14.6" y="3" width="2.8" height="6" fill="#e8e8e8" stroke="#555" strokeWidth="0.6" />
        <path d="M13 3 h7 v2 h-7 z" fill="#f2f2f2" stroke="#555" strokeWidth="0.6" />
        <path d="M11 11 Q11 9 13 9 h6 Q21 9 21 11 L22 27 Q22 28.5 20.5 28.5 h-9 Q10 28.5 10 27 Z" fill="#7cc46a" stroke="#2f5a26" strokeWidth="1" />
        <rect x="12.5" y="15" width="7" height="7" rx="1" fill="#f6f3e6" stroke="#2f5a26" strokeWidth="0.5" />
      </> : <>
        <path d="M17 3 l5 3 -1.4 2.2 -4-2.2 Z" fill="#e94b3c" stroke="#7a1f16" strokeWidth="0.6" />
        <path d="M15 6 h4 v4 h-4 Z" fill="#dfe6ee" stroke="#4a5a6a" strokeWidth="0.6" />
        <path d="M11 12 Q11 10 13.5 10 h7 Q23 10 23 12 L23.5 27 Q23.5 28.5 22 28.5 h-10 Q10.5 28.5 10.5 27 Z" fill="#5aa2e0" stroke="#24507a" strokeWidth="1" />
        <rect x="13" y="16" width="8" height="7" rx="1" fill="#f3f7fb" stroke="#24507a" strokeWidth="0.5" />
      </>}
    </svg>
  )
}

/** the supplies' paper goods and the washrooms' soap, each its little picture: the box of tissues (a sheet up from its slot), the toilet
 * roll (its end hanging), the paper towels (a folded stack in its band), the hand soap's refill pouch, the till's roll of receipt paper */
function PaperIcon({ kind }: { kind: 'box' | 'roll' | 'towel' | 'soap' | 'receipt' }) {
  const o = { stroke: INK, strokeWidth: 1, strokeLinejoin: 'round' as const }
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      {SHADOW}
      {kind === 'box' && <>
        <path d="M5 15 H24 V27.4 H5 Z" fill="#cfe2ef" {...o} />
        <path d="M24 15 L28 12 V24.4 L24 27.4 Z" fill="#a9c8dd" {...o} />
        <path d="M5 15 L9 12 H28 L24 15 Z" fill="#eef5fa" {...o} />
        <path d="M5 21.4 H24" stroke="#6f9cc0" strokeWidth="1.8" />
        <path d="M24 21.4 L28 18.4" stroke="#5a86ab" strokeWidth="1.8" />
        <path d="M12 13.6 H21.4" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        <path d="M12.8 13.4 Q11.4 8.4 14.4 5.6 Q15.6 7.6 17.4 6.2 Q19 8.6 20.8 7.4 Q20.6 11 20.6 13.4 Z" fill="#ffffff" {...o} />
      </>}
      {kind === 'roll' && <>
        <path d="M7.6 9.6 V24.4 Q7.6 27.4 15.6 27.4 Q23.6 27.4 23.6 24.4 V9.6 Z" fill="#f7f7f2" {...o} />
        <path d="M19.4 12.2 V25.6 Q21.8 25.2 23.6 24.4 V9.6 Q22.6 11.4 19.4 12.2 Z" fill="#e2e4e3" />
        <ellipse cx="15.6" cy="9.6" rx="8" ry="2.8" fill="#ffffff" {...o} />
        <ellipse cx="15.6" cy="9.6" rx="2.6" ry="0.95" fill="#c9b28a" {...o} strokeWidth="0.7" />
        <path d="M23.6 13 H27.6 V25.6 H23.6" fill="#ffffff" {...o} />
        <path d="M23.8 17.4 H27.4 M23.8 21.6 H27.4" stroke="#b9bcbe" strokeWidth="0.7" strokeDasharray="0.8 0.8" />
        <path d="M9.6 13 V23.4" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </>}
      {kind === 'towel' && <>
        <path d="M5 13.4 H23 V27.4 H5 Z" fill="#ffffff" {...o} />
        <path d="M23 13.4 L27.6 10 V24 L23 27.4 Z" fill="#e6e8e6" {...o} />
        <path d="M5 13.4 L9.6 10 H27.6 L23 13.4 Z" fill="#f7f7f2" {...o} />
        <path d="M5.6 16.6 H22.4 M5.6 19.4 H22.4 M5.6 22.2 H22.4 M5.6 25 H22.4 M23.4 16 L27.2 13.2 M23.4 18.8 L27.2 16 M23.4 21.6 L27.2 18.8 M23.4 24.4 L27.2 21.6" stroke="#c4c8c6" strokeWidth="0.7" />
        <path d="M11.4 13.4 H16.6 V27.4 H11.4 Z" fill="#6aa84a" {...o} />
        <path d="M11.4 13.4 L16 10 H21.2 L16.6 13.4 Z" fill="#86c062" {...o} />
        <path d="M6.6 15 V25.6" stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" opacity="0.9" />
      </>}
      {kind === 'soap' && <>
        <path d="M10.4 8.6 Q10 6.2 12 5.4 L15.6 4.8 Q17.4 4.8 17.6 6.4 L18 8.4 Q24.6 10.2 24.6 18 V25.6 Q24.6 27.4 22.6 27.4 H9.4 Q7.4 27.4 7.4 25.6 V16.4 Q7.4 11 10.4 8.6 Z" fill="#f2a7b8" {...o} />
        <path d="M12.4 3.2 H16.6 V6 H12.4 Z" fill="#fbf8f0" {...o} strokeWidth="0.8" transform="rotate(-10 14.5 4.6)" />
        <path d="M10.4 15.4 H21.6 V23.4 H10.4 Z" fill="#fbf8f0" {...o} strokeWidth="0.8" />
        <path d="M16 16.8 Q14 19.4 14 20.6 Q14 22.2 16 22.2 Q18 22.2 18 20.6 Q18 19.4 16 16.8 Z" fill="#7fb6e0" stroke={INK} strokeWidth="0.6" />
        <path d="M9.4 12.4 Q8.8 16 9.2 24" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      </>}
      {kind === 'receipt' && <>
        <path d="M14.4 16.6 H23.4 V28 L21.6 27 L19.8 28 L18 27 L16.2 28 L14.4 27 Z" fill="#ffffff" {...o} strokeWidth="0.8" />
        <path d="M16 19.4 H21.8 M16 21.6 H20.4 M16 23.8 H21.8" stroke="#9aa0a8" strokeWidth="0.8" strokeLinecap="round" />
        <circle cx="13" cy="12.4" r="8.4" fill="#f7f7f2" {...o} />
        <circle cx="13" cy="12.4" r="5.4" fill="none" stroke="#e2e2dc" strokeWidth="0.8" />
        <circle cx="13" cy="12.4" r="2.6" fill="#d8cdb8" {...o} strokeWidth="0.8" />
        <path d="M13 20.8 H23.4 V16.6" fill="none" stroke={INK} strokeWidth="1" />
        <path d="M7.4 9.4 Q8.6 6.4 11.4 5.2" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </>}
    </svg>
  )
}

/** (item 1777) a dispenser bottle's picture: the 20 L bottle stood up, its pale blue plastic and the water in it, its ribs, its cap */
function JugIcon() {
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="29.2" rx="9" ry="1.5" fill="#1d2a36" opacity="0.2" />
      <path d="M13.6 3.2 h4.8 v3 h-4.8 Z" fill="#2f6fb3" stroke="#1d4a7a" strokeWidth="0.7" />
      <path d="M14 6.2 h4 l0.4 2.2 Q23.2 9.4 23.4 13 L23.6 26.4 Q23.6 28.4 21.6 28.4 h-11.2 Q8.4 28.4 8.4 26.4 L8.6 13 Q8.8 9.4 13.6 8.4 Z" fill="#a9d6f2" stroke="#2f6fb3" strokeWidth="1" />
      <path d="M8.7 15.6 h14.6 L23.5 26.4 Q23.5 28.3 21.6 28.3 h-11.2 Q8.5 28.3 8.5 26.4 Z" fill="#5aa6dc" opacity="0.75" />
      <path d="M8.6 19 h14.8 M8.6 23 h14.8" stroke="#2f6fb3" strokeWidth="0.7" opacity="0.8" />
      <path d="M11 11.6 Q10.4 16 10.8 25" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" fill="none" />
    </svg>
  )
}

/** (item 1792) the paper cups' picture: a few white cups nested mouth down, a blue band round each */
function PaperCupIcon() {
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="29.2" rx="8.5" ry="1.5" fill="#1d2a36" opacity="0.2" />
      <path d="M12.2 4.4 h7.6 L22.6 27.6 h-13.2 Z" fill="#f7f3ea" stroke="#8a8478" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M11.4 11.2 h9.2 M10.6 17.8 h10.8 M9.9 24.4 h12.2" stroke="#8a8478" strokeWidth="0.8" />
      <path d="M11.6 8.2 h8.8 l0.3 2 h-9.4 Z M10.8 14.8 h10.4 l0.3 2 h-11 Z M10.1 21.4 h11.8 l0.3 2 h-12.4 Z" fill="#3f7fc0" opacity="0.85" />
      <path d="M13.4 6 L11.6 26.4" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.8" fill="none" />
    </svg>
  )
}

/** (item 1973) what wasn't counted before */
const DRAWN: Readonly<Record<string, ReactNode>> = {
  // (the torch's can: its red band and flame, its shoulder, the valve)
  [GAS_CAN]: <>
    <path d="M15 3.2 H17 V5.8 H15 Z" fill="#eef1f3" {...o} strokeWidth={0.8} />
    <path d="M12.8 5.8 H19.2 V8.4 H12.8 Z" fill="#c3c9cf" {...o} />
    <path d="M9.6 12 Q9.6 8.4 13 8.4 H19 Q22.4 8.4 22.4 12 V26 Q22.4 27.8 20.6 27.8 H11.4 Q9.6 27.8 9.6 26 Z" fill="#f4efe4" {...o} />
    <path d="M10.1 14.2 H21.9 V23.4 H10.1 Z" fill="#c8382c" />
    <path d="M10.1 14.2 H21.9 M10.1 23.4 H21.9" stroke="#f0a03a" strokeWidth="1.2" />
    <path d="M16.2 15.4 Q19.4 18.2 18.2 20.8 Q17.4 22.2 16 22.2 Q14.4 22.2 13.8 20.6 Q13.2 18.6 14.6 17.6 Q14.8 18.8 15.6 19 Q15 17 16.2 15.4 Z" fill="#ffd27a" />
    <path d="M11.8 11.4 V25.6" {...gleam} />
  </>,
  // (item 2025: a 25 kg paper sack of salt: its mouth sewn shut, its blue band, 塩)
  [BED_SALT]: <>
    <path d="M8 6.6 Q16 4.8 24 6.6 L25.2 26.4 Q25.2 28 23.6 28 H8.4 Q6.8 28 6.8 26.4 Z" fill="#fbfaf5" {...o} />
    <path d="M21.8 7.2 Q22.8 17 22.2 27.4 H23.6 Q24.6 27.4 24.6 26.4 L23.5 7.2 Z" fill="#dcd9cf" />
    <path d="M8.4 9 Q16 7.2 23.6 9" fill="none" stroke="#b8442f" strokeWidth="0.9" strokeDasharray="1.6 1" />
    <path d="M7.2 21.8 H24.8 L25 25.4 H7 Z" fill="#2f6fae" />
    <text x="15.8" y="19.4" textAnchor="middle" fontSize="8.6" fontWeight="700" fill="#27598f">塩</text>
  </>,
  // (a roll of foil in its box's place, a sheet of it pulled out, creased)
  [FOIL]: <>
    <path d="M5.4 15.6 L6 27.6 L9 26.4 L12 27.6 L15 26.4 L18 27.6 L21.4 26.4 V17.6 Z" fill="#dfe5ea" {...o} />
    <path d="M9.4 18.6 L8.8 25.4 M13.4 18.4 L14 25.2 M17.6 18.6 L17 25.6" stroke="#aab4bd" strokeWidth="0.8" strokeLinecap="round" />
    <path d="M6.4 8.6 H23.6 V17.6 H6.4 Q4.2 13.1 6.4 8.6 Z" fill="#c4ccd4" {...o} />
    <path d="M7.4 11 H21.6" {...gleam} strokeWidth={1.4} />
    <ellipse cx="23.6" cy="13.1" rx="2.5" ry="4.5" fill="#eef1f4" {...o} />
    <ellipse cx="23.6" cy="13.1" rx="1" ry="1.9" fill="#a9814e" {...o} strokeWidth={0.6} />
  </>,
  // (sheets of paper, a chip's oil on the top one)
  [FRY_PAPER]: <>
    <path d="M4.6 22.4 L16 27.8 L27.6 21.4 L16.4 16 Z" fill="#dcd3bb" {...o} />
    <path d="M4.6 19.8 L16 25.2 L27.6 18.8 L16.4 13.4 Z" fill="#efe8d4" {...o} />
    <path d="M4.6 17 L16 22.4 L27.6 16 L16.4 10.6 Z" fill="#ffffff" {...o} />
    <path d="M11 16.6 L17.4 18.6 M12.6 14.6 L20.6 16.4 M15.4 19.4 L20.8 14" stroke="#b07018" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M11 16.6 L17.4 18.6 M12.6 14.6 L20.6 16.4 M15.4 19.4 L20.8 14" stroke="#f2bd4a" strokeWidth="1.5" strokeLinecap="round" />
  </>,
  // (a paper mat: a line round it, a fish in the shop's blue)
  [PLACEMAT]: <>
    <path d="M4 11.4 H28 V26 H4 Z" fill="#fbf6e8" {...o} />
    <path d="M6 13.4 H26 V24 H6 Z" fill="none" stroke="#b8442f" strokeWidth="0.9" />
    <path d="M10.4 18.7 Q14.8 14.8 19.4 18.4 L22.4 16.2 V21.2 L19.4 19 Q14.8 22.6 10.4 18.7 Z" fill="#2f5a9a" />
    <circle cx="13" cy="18.2" r="0.7" fill="#fbf6e8" />
  </>,
  // (a cedar box: its lid, its grain, the paper band round it)
  [CEDAR_BOX]: <>
    <path d="M4.4 16.6 H23.8 V26.8 H4.4 Z" fill="#e2b57a" {...o} />
    <path d="M23.8 16.6 L28 12.8 V23 L23.8 26.8 Z" fill="#c08c52" {...o} />
    <path d="M4.4 16.6 L8.8 12.8 H28 L23.8 16.6 Z" fill="#f2d3a2" {...o} />
    <path d="M5.6 19.6 H10.6 M5.6 22.6 H10.2 M18.4 20.6 H22.8 M18.6 23.8 H22.6" stroke="#b98448" strokeWidth="0.8" strokeLinecap="round" />
    <path d="M11.8 16.6 H16.6 V26.8 H11.8 Z" fill="#fbf8f0" {...o} strokeWidth={0.8} />
    <path d="M11.8 16.6 L16.2 12.8 H21 L16.6 16.6 Z" fill="#ffffff" {...o} strokeWidth={0.8} />
    <path d="M13 21.6 Q14.4 19.8 15.6 21.6 Q14.4 23.4 13 21.6 Z" fill="#b8442f" />
  </>,
  // (the compartment bento: black, red inside, rice in one part and fish in the other)
  [BENTO_BOX]: <>
    <path d="M3.8 14.6 H28.2 L26.4 26.8 H5.6 Z" fill="#2b2624" {...o} />
    <path d="M3.8 14.6 L7 9.8 H25 L28.2 14.6 Z" fill="#7a2620" {...o} />
    <path d="M7 14 L8.8 11 H14.6 L14.4 14 Z" fill="#ffffff" />
    <path d="M11 11.9 h1.4 v1.1 h-1.4 Z" fill="#c8382c" />
    <path d="M16.6 14 Q17 11.2 20.4 11.2 Q23.6 11.2 24.6 14 Z" fill="#e58a4a" />
    <path d="M15.5 9.8 V14.6" stroke="#2b2624" strokeWidth="1.1" />
    <path d="M7 17.6 L7.8 24" {...gleam} opacity={0.35} />
  </>,
  // (a pulp clamshell: its lid up)
  [PULP_BOX]: <>
    <path d="M6 18.6 L8.6 7.6 H23.4 L26 18.6 Z" fill="#e9dab8" {...o} />
    <path d="M9.4 16.4 L10.8 9.8 H21.2 L22.6 16.4 Z" fill="#dcc99f" {...o} strokeWidth={0.7} />
    <path d="M4.4 18.6 H27.6 L25.4 27 H6.6 Z" fill="#d6c094" {...o} />
    <path d="M13.6 18.6 H18.4 V21 H13.6 Z" fill="#e9dab8" {...o} strokeWidth={0.7} />
    <path d="M9 21.6 L9.6 25 M23 21.6 L22.4 25" stroke="#b39c6c" strokeWidth="0.8" strokeLinecap="round" />
  </>,
  // (a lidded cup, warm)
  [SOUP_CUP]: <>
    <path d="M12.6 7 Q11.2 5.4 12.6 4 M16.6 7 Q15.2 5.4 16.6 4 M20.6 7 Q19.2 5.4 20.6 4" stroke="#b9ab96" strokeWidth="1.1" strokeLinecap="round" fill="none" />
    <path d="M8.8 13.4 H23.2 L21.6 27.8 H10.4 Z" fill="#fbf8f0" {...o} />
    <path d="M9.5 18.2 H22.5 L22 23.2 H10 Z" fill="#b8442f" />
    <path d="M7.4 9.8 H24.6 V13.4 H7.4 Z" fill="#e8e1d2" {...o} />
    <path d="M12 15 L12.6 26" {...gleam} />
  </>,
  // (a kraft bag, its handles, the shop's fish stamped on it)
  [TAKE_BAG]: <>
    <path d="M10.4 11.4 Q10.4 4.4 14.4 4.4 Q18.4 4.4 18.4 11.4" fill="none" stroke={INK} strokeWidth="2.6" />
    <path d="M10.4 11.4 Q10.4 4.4 14.4 4.4 Q18.4 4.4 18.4 11.4" fill="none" stroke="#a87c46" strokeWidth="1.3" />
    <path d="M6.4 11 H22.4 V28 H6.4 Z" fill="#dcb884" {...o} />
    <path d="M22.4 11 L26.4 9 V26 L22.4 28 Z" fill="#b88d58" {...o} />
    <path d="M10 19.6 Q13.4 16.6 17 19.4 L19.2 17.8 V21.4 L17 19.8 Q13.4 22.6 10 19.6 Z" fill="#a3322a" />
    <path d="M8 13 V26" {...gleam} opacity={0.45} />
  </>,
  // (a pair in its paper sleeve)
  [SPLIT_STICKS]: <g transform="rotate(32 16 16)">
    <path d="M13 1.8 H15.4 V10 H13 Z M16.6 1.8 H19 V10 H16.6 Z" fill="#ecd09a" {...o} strokeWidth={0.8} />
    <path d="M11.8 7.6 L13.6 9.4 H18.4 L20.2 7.6 V29 H11.8 Z" fill="#fdfaf2" {...o} />
    <path d="M12.2 21.4 H19.8 V24 H12.2 Z" fill="#b8442f" />
    <path d="M16 12 V18.6" stroke="#2f5a9a" strokeWidth="1.4" strokeLinecap="round" />
  </g>,
  // (napkins folded in four, a pile)
  [NAPKIN]: <>
    <path d="M5 24.8 L16 28 L27 24.8 L16 21 Z" fill="#dfe4e6" {...o} />
    <path d="M5 21.8 L16 25.2 L27 21.8 L16 18 Z" fill="#f1f4f4" {...o} />
    <path d="M5 13 L16 9 L27 13 V18.6 L16 22.4 L5 18.6 Z" fill="#ffffff" {...o} />
    <path d="M5 13 L16 17 L27 13 M16 17 V22.4" {...thin} />
    <path d="M9 12.8 L16 10.6 L23 12.8 L16 15 Z" fill="none" stroke="#c9d1d4" strokeWidth="0.8" strokeDasharray="1.2 1" />
  </>,
  // (a yellow sponge, its green scouring side, suds)
  [SPONGE]: <>
    <path d="M4.6 16 L9 11.8 H28 L23.8 16 Z" fill="#fbe07e" {...o} />
    <path d="M23.8 16 L28 11.8 V21.6 L23.8 26 Z" fill="#d9ab34" {...o} />
    <path d="M4.6 16 H23.8 V26 H4.6 Z" fill="#f4cc4c" {...o} />
    <path d="M4.6 22.4 H23.8 V26 H4.6 Z" fill="#4f9a58" {...o} />
    <path d="M23.8 22.4 L28 18.2 V21.6 L23.8 26 Z" fill="#3c7b45" {...o} />
    <g fill="#cf9f2c"><ellipse cx="8.4" cy="18.8" rx="1.2" ry="0.8" /><ellipse cx="13.6" cy="20.2" rx="0.9" ry="0.6" /><ellipse cx="18.8" cy="18.6" rx="1.3" ry="0.9" /></g>
    <g fill="#ffffff" stroke="#8fb7cc" strokeWidth="0.7"><circle cx="8" cy="8.6" r="2.2" /><circle cx="12.4" cy="6.4" r="1.4" /><circle cx="12" cy="10" r="1.1" /></g>
  </>,
  // (a bottle of frying oil: gold through the glass, a red cap, a drop of it on the label)
  [FRYOIL]: <>
    <path d="M13 7 H19 V9.8 Q23.8 11.8 23.8 16.4 V25.4 Q23.8 28 21.2 28 H10.8 Q8.2 28 8.2 25.4 V16.4 Q8.2 11.8 13 9.8 Z" fill="#f2bd3e" {...o} />
    <path d="M8.2 21 V25.4 Q8.2 28 10.8 28 H21.2 Q23.8 28 23.8 25.4 V21 Z" fill="#dd9d28" opacity="0.55" />
    <rect x="12.3" y="3" width="7.4" height="4.4" rx="1.1" fill="#cf4430" {...o} />
    <rect x="10.4" y="15.6" width="11.2" height="8.8" rx="0.9" {...thin} fill="#fcf4de" />
    <path d="M16 16.8 Q18.9 20.3 18.2 21.6 Q17.5 23 16 23 Q14.5 23 13.8 21.6 Q13.1 20.3 16 16.8 Z" {...thin} fill="#e6a12a" stroke="#8a5a14" />
    <path d="M10.8 13.6 Q11.8 12.2 13.6 11.6" {...gleam} />
  </>,
  // (a full bin bag, tied)
  [BIN_BAG]: <>
    <path d="M12.6 3.6 Q14.6 6.2 16 5 Q17.4 6.2 19.4 3.6 L18.4 9 H13.6 Z" fill="#4d5563" {...o} />
    <path d="M13.8 8.6 H18.2 Q26.6 12.6 26 21 Q25.6 27.8 16 27.8 Q6.4 27.8 6 21 Q5.4 12.6 13.8 8.6 Z" fill="#39404c" {...o} />
    <path d="M13.4 8.8 H18.6" stroke="#c8d0da" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M12.6 12 Q9.4 15.4 9.6 21" {...gleam} opacity={0.5} />
    <path d="M18.4 12 Q21.4 15.4 21.2 20 M16 12.4 V17" stroke="#262b34" strokeWidth="0.9" strokeLinecap="round" fill="none" />
  </>,
}
/** any of the supplies' picture */
export function SupplyIcon({ id }: { id: string }) {
  switch (id) {
    case CHARCOAL: return <CharcoalIcon />
    case CANDLE: return <CandleIcon />
    case MATCH: return <MatchIcon />
    case JUG: return <JugIcon />
    case CUPS: return <PaperCupIcon />
    case DISH_SOAP: case TOILET_CLEANER: return <BottleIcon kind={id} />
    case TISSUE: return <PaperIcon kind="box" />
    case ROLL: return <PaperIcon kind="roll" />
    case TOWEL: return <PaperIcon kind="towel" />
    case SOAP: return <PaperIcon kind="soap" />
    case RECEIPT: return <PaperIcon kind="receipt" />
    default: return <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">{SHADOW}{DRAWN[id]}</svg>
  }
}
