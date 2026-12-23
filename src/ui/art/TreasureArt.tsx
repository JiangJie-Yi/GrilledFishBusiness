// (item 1879) The chest's twelve treasures (data/treasures), drawn here: each on 64 units, dark ink round flat colours, a light on it. Not got
// yet, the same one all in shadow (styles/treasure-box.css).
import type { ReactElement } from 'react'
import type { TreasureId } from '@/data/treasures'

const INK = '#24160c'
const ink = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const BRUSH = { fontFamily: 'var(--brush)', fontWeight: 700, textAnchor: 'middle' } as const
/** a word down a strip, a figure under another */
const Down = ({ text, x, y, size, fill }: { text: string; x: number; y: number; size: number; fill: string }) => (
  <>{[...text].map((c, i) => <text key={i} x={x} y={y + i * size * 1.06} fontSize={size} fill={fill} {...BRUSH}>{c}</text>)}</>
)
const ART: Record<TreasureId, ReactElement> = {
  koban: <>
    <ellipse cx="32" cy="32" rx="18" ry="27" fill="#eebb3a" {...ink} /><ellipse cx="32" cy="32" rx="14" ry="23" fill="none" stroke="#b47a14" strokeWidth="1.4" />
    <path d="M22 20h20M20 25h24M20 39h24M22 44h20" stroke="#b47a14" strokeWidth="1.3" /><circle cx="32" cy="14.5" r="3" fill="none" stroke="#b47a14" strokeWidth="1.4" /><circle cx="32" cy="49.5" r="3" fill="none" stroke="#b47a14" strokeWidth="1.4" />
    <text x="32" y="36.5" fontSize="12" fill="#7d4d08" {...BRUSH}>壹兩</text><path d="M19 22a16 22 0 0 1 7-11" stroke="#fff3c4" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </>,
  omamori: <>
    <path d="M32 4c-7 3-7 9 0 12 7-3 7-9 0-12Z" fill="none" stroke={INK} strokeWidth="4.4" /><path d="M32 4c-7 3-7 9 0 12 7-3 7-9 0-12Z" fill="none" stroke="#f3e7c6" strokeWidth="2" />
    <path d="M22 16h20l6 8v35H16V24Z" fill="#c81f2e" {...ink} /><path d="M17 55c4-6 8-6 10 0 2-6 8-6 10 0 2-6 8-6 10 0v3H17Z" fill="#e2b04a" />
    <rect x="25" y="26" width="14" height="27" fill="#fbf5e6" stroke="#e2b04a" strokeWidth="1.6" /><Down text="御守" x={32} y={37.5} size={11.5} fill={INK} /><path d="M22 16h20" stroke="#f3e7c6" strokeWidth="3" />
  </>,
  photo: <>
    <path d="M9 12 53 8l3 44-44 4Z" fill="#fbf6ea" {...ink} /><path d="M13.5 16 49.6 12.7l2 29.2-36.1 3.3Z" fill="#7fa3b5" stroke={INK} strokeWidth="1.4" />
    <path d="M15.2 40.5 51.4 37.2l.3 4.7-36.1 3.3Z" fill="#6b4a32" /><path d="M20 17.5 44 15.3l.6 7-24 2.2Z" fill="#b3261e" /><text x="32.5" y="22.2" fontSize="6" fill="#fbf6ea" transform="rotate(-5 32 20)" {...BRUSH}>火鉢</text>
    <circle cx="26" cy="31" r="3.6" fill="#f1c9a2" stroke={INK} strokeWidth="1.2" /><path d="M20.5 42.8c0-6 11-7 11.6-1Z" fill="#fff" stroke={INK} strokeWidth="1.2" /><path d="M22.4 29.6 29.6 29" stroke="#c23b2a" strokeWidth="2" />
    <circle cx="39.6" cy="30.6" r="3.3" fill="#f1c9a2" stroke={INK} strokeWidth="1.2" /><path d="M34.6 41.6c0-6 10-6.8 10.6-1Z" fill="#33503f" stroke={INK} strokeWidth="1.2" />
    <text x="34" y="52" fontSize="6.5" fill="#7a6450" transform="rotate(-5 34 50)" {...BRUSH}>開店紀念</text>
  </>,
  ooiri: <>
    <rect x="17" y="5" width="30" height="54" rx="1.5" fill="#cf2a22" {...ink} /><path d="M17 14h30" stroke="#8e1712" strokeWidth="1.4" /><rect x="21" y="18" width="22" height="37" fill="none" stroke="#f0c65a" strokeWidth="1.4" />
    <text x="32" y="36" fontSize="17" fill="#fff6e2" {...BRUSH}>大</text><text x="32" y="52.5" fontSize="17" fill="#fff6e2" {...BRUSH}>入</text><path d="M20.5 8v3" stroke="#ff9d8a" strokeWidth="2" strokeLinecap="round" />
  </>,
  daruma: <>
    <path d="M32 6c15 0 24 11 24 26 0 16-9 26-24 26S8 48 8 32C8 17 17 6 32 6Z" fill="#cc2b20" {...ink} /><path d="M32 17c11 0 17 5 17 13s-6 12-17 12-17-4-17-12 6-13 17-13Z" fill="#f7e2c4" stroke={INK} strokeWidth="1.6" />
    <path d="M18 25c3-5 8-5 11-1M46 25c-3-5-8-5-11-1" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" /><circle cx="24" cy="30" r="4.2" fill="#fff" stroke={INK} strokeWidth="1.4" /><circle cx="40" cy="30" r="4.2" fill="#fff" stroke={INK} strokeWidth="1.4" />
    <circle cx="24" cy="30" r="2" fill={INK} /><circle cx="40" cy="30" r="2" fill={INK} /><path d="M27 38.5h10" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
    <text x="32" y="55" fontSize="10" fill="#f0c65a" {...BRUSH}>福</text><path d="M13 47c3 4 6 6 9 7M51 47c-3 4-6 6-9 7" fill="none" stroke="#f0c65a" strokeWidth="2" strokeLinecap="round" /><path d="M15 18a20 20 0 0 1 8-7" stroke="#ff9d8a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </>,
  hundred: <>
    <path d="M32 3v9" stroke={INK} strokeWidth="3" /><path d="M20 11h24l3 5v43H17V16Z" fill="#dcb277" {...ink} /><circle cx="32" cy="16.5" r="2.2" fill={INK} />
    <path d="M21 22c1 12-1 24 0 34M43 20c-1 14 1 24 0 36" stroke="#b98a4e" strokeWidth="1.2" fill="none" /><text x="32" y="37" fontSize="16.5" fill={INK} {...BRUSH}>百</text><text x="32" y="54" fontSize="16.5" fill={INK} {...BRUSH}>客</text>
  </>,
  thousand: <>
    <path d="M32 2v6" stroke={INK} strokeWidth="2" /><path d="M32 11c14 0 20 9 20 21s-6 21-20 21-20-9-20-21 6-21 20-21Z" fill="#fdf0d0" {...ink} />
    <path d="M14.5 22h35M12.3 29h39.4M12.3 36h39.4M14.5 43h35" stroke="#d3b27a" strokeWidth="1.2" /><rect x="22" y="7" width="20" height="6" rx="1" fill="#2c2622" stroke={INK} strokeWidth="1.4" /><rect x="22" y="51" width="20" height="6" rx="1" fill="#2c2622" stroke={INK} strokeWidth="1.4" />
    <text x="25" y="31" fontSize="12.5" fill="#c23b2a" {...BRUSH}>萬</text><text x="25" y="44.5" fontSize="12.5" fill="#c23b2a" {...BRUSH}>來</text><text x="39" y="31" fontSize="12.5" fill="#c23b2a" {...BRUSH}>千</text><text x="39" y="44.5" fontSize="12.5" fill="#c23b2a" {...BRUSH}>客</text>
    <path d="M32 57v5" stroke="#c23b2a" strokeWidth="3" />
  </>,
  soroban: <>
    <rect x="4" y="15" width="56" height="34" rx="2" fill="#6a3a20" {...ink} /><rect x="8" y="19" width="48" height="26" fill="#efe0c0" /><path d="M8 28h48" stroke="#6a3a20" strokeWidth="2.4" />
    {[13, 20.6, 28.2, 35.8, 43.4, 51].map((x, i) => <g key={x}><path d={`M${x} 19v26`} stroke="#8d6a44" strokeWidth="1.2" />
      {[23.6 - (i % 3 ? 1.6 : 0), 33.4, 37.2 + (i % 2 ? 1 : 0), 41.8].map((y, k) => <path key={k} d={`M${x - 3.2} ${y}l2-1.9h2.4l2 1.9-2 1.9h-2.4Z`} fill="#eebb3a" stroke="#7d4d08" strokeWidth="0.8" />)}</g>)}
    <path d="M7 17.6h20" stroke="#b27b45" strokeWidth="1.4" strokeLinecap="round" />
  </>,
  stars: <>
    <path d="M20 3h9l6 20h-9ZM44 3h-9l-6 20h9Z" fill="#c23b2a" {...ink} />
    <circle cx="32" cy="41" r="19" fill="#eebb3a" {...ink} /><circle cx="32" cy="41" r="14.5" fill="#f8d468" stroke="#b47a14" strokeWidth="1.4" />
    <path d="M32 30.5 35 37.6l7.7.6-5.9 5 1.9 7.5L32 46.6l-6.7 4.1 1.9-7.5-5.9-5 7.7-.6Z" fill="#c97f10" stroke="#8a5406" strokeWidth="1" strokeLinejoin="round" /><path d="M17 35a16 16 0 0 1 7-8" stroke="#fff3c4" strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </>,
  choko: <>
    <path d="M9 22h46l-6 32c-1 3-3 5-6 5H21c-3 0-5-2-6-5Z" fill="#f7f7f2" {...ink} /><path d="M13.6 46h36.8l-1.2 6H14.8Z" fill="#dcdfe0" /><ellipse cx="32" cy="22" rx="23" ry="12" fill="#fdfdfa" {...ink} />
    <ellipse cx="32" cy="24" rx="15.5" ry="7.4" fill="none" stroke="#2456a8" strokeWidth="3" /><ellipse cx="32" cy="24.5" rx="7.6" ry="3.6" fill="none" stroke="#2456a8" strokeWidth="2.8" /><path d="M16 34l3 17" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
  </>,
  kokeshi: <>
    <path d="M22 28h20c3 10 4 21 2 31H20c-2-10-1-21 2-31Z" fill="#e8c48e" {...ink} /><path d="M20.3 39h23.4l.8 8H19.5ZM20 53h24l-.2 5.8H20.2Z" fill="#c23b2a" /><path d="M32 41v4M29 43h6" stroke="#f7e2c4" strokeWidth="2" strokeLinecap="round" />
    <circle cx="32" cy="19" r="14.5" fill="#f3d6a8" {...ink} /><path d="M18 17C19 7 25 4.6 32 4.6S45 7 46 17c-4-3-8-5-9-7-1 2-9 2-10 0-1 2-5 4-9 7Z" fill={INK} /><path d="M27 4.5c2 2 8 2 10 0" stroke="#c23b2a" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M24 20.5q2.5-2 5 0M35 20.5q2.5-2 5 0" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" /><path d="M31 27h2.6" stroke="#c23b2a" strokeWidth="2.4" strokeLinecap="round" /><circle cx="23.5" cy="24.5" r="2" fill="#eb9d86" /><circle cx="40.5" cy="24.5" r="2" fill="#eb9d86" />
  </>,
  ledger: <>
    <path d="M25 4c0 5 14 5 14 0" fill="none" stroke={INK} strokeWidth="2" /><path d="M15 9h34v50H15Z" fill="#d8c08c" {...ink} /><path d="M15 9h30v47H15Z" fill="#f1e3bd" stroke={INK} strokeWidth="1.6" />
    <path d="M15 15h30" stroke="#8d6a44" strokeWidth="1.6" /><circle cx="24" cy="12" r="1.3" fill={INK} /><circle cx="36" cy="12" r="1.3" fill={INK} /><Down text="大福帳" x={30} y={28} size={12.5} fill={INK} />
    <path d="M47 13v43M43 58.5h5" stroke="#a88a54" strokeWidth="1" />
  </>,
}
export function TreasureArt({ id }: { id: TreasureId }) {
  return <svg viewBox="0 0 64 64" aria-hidden="true">{ART[id]}</svg>
}
