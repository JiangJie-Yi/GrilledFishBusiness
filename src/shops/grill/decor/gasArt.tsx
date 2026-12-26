// (item 1970) the three that burn the gas, drawn for the gas meter's panel (./MeterPanel): each as it stands on the counter (kitchen/Stove's: the soup's pot on its iron
// rings, the fryer's two baskets, the pan stove), inked as the stock's pictures are, its flames there while it burns.
import type { GasId } from '@/game/kitchen/gas'

const INK = '#3b2a20'
const o = { stroke: INK, strokeWidth: 1.1, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const gleam = { stroke: '#ffffff', strokeWidth: 1.2, strokeLinecap: 'round' as const, fill: 'none', opacity: 0.8 }

/** a row of the gas's blue flames, their feet at `y` */
const Flames = ({ at, y, h = 5 }: { at: readonly number[]; y: number; h?: number }) => (
  <>
    {at.map((x) => <path key={x} d={`M${x} ${y}q-2.6-${h * 0.45} 0-${h}q2.6 ${h * 0.55} 0 ${h}Z`} fill="#3f78f2" />)}
    {at.map((x) => <path key={x} d={`M${x} ${y}q-1.1-${h * 0.25} 0-${h * 0.55}q1.1 ${h * 0.3} 0 ${h * 0.55}Z`} fill="#cfeaff" />)}
  </>
)

export function GasArt({ id, lit }: { id: GasId; lit: boolean }) {
  return (
    <svg viewBox="0 0 56 44" aria-hidden="true">
      <ellipse cx="28" cy="41.4" rx="22" ry="1.8" fill="#1d2a36" opacity="0.18" />
      {id === 'soup' ? (
        <>
          <path d="M6.5 36.4H49.5L46.4 40.6H9.6Z" fill="#c4cace" {...o} />
          <path d="M11.4 36.4L12.6 31.4H16.4L17.6 34.2H38.4L39.6 31.4H43.4L44.6 36.4Z" fill="#33302f" {...o} />
          {lit && <Flames at={[19.4, 23.7, 28, 32.3, 36.6]} y={35} />}
          <path d="M13.8 18.4H9.6Q8 18.4 8 20V21.6Q8 23.2 9.6 23.2H14.4M42.2 18.4H46.4Q48 18.4 48 20V21.6Q48 23.2 46.4 23.2H41.6" fill="none" {...o} strokeWidth={2.4} />
          <path d="M13.6 14.4H42.4L41.2 28.6Q41 30.6 39 30.6H17Q15 30.6 14.8 28.6Z" fill="#bcc4c9" {...o} />
          <path d="M14.9 27.4H41.1L41 28.6Q40.9 30.4 39 30.4H17Q15.1 30.4 15 28.6Z" fill="#8d8076" opacity="0.6" />
          <path d="M20.4 18v3M25.4 19.4v3M30.6 18v3M35.6 19.4v3M20.4 23.6v2.4M30.6 23.6v2.4" stroke="#8f989e" strokeWidth="1" strokeLinecap="round" />
          <path d="M11.8 14.6Q28 5.6 44.2 14.6Z" fill="#96602f" {...o} />
          <path d="M17 12.6Q28 8.4 39 12.6" stroke="#6f431f" strokeWidth="0.9" fill="none" />
          <rect x="24.6" y="6" width="6.8" height="3.8" rx="1" fill="#7a4822" {...o} />
          <path d="M17.2 17.4V25" {...gleam} />
        </>
      ) : id === 'fryer' ? (
        <>
          <path d="M10.4 5.4H45.6V19H10.4Z" fill="#b3bbc1" {...o} />
          <path d="M14 8h3.4M19.6 8h3.4M25.2 8h3.4M30.8 8h3.4M36.4 8h3.4" stroke="#5d666d" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8 18.4H48V22H8Z" fill="#dfe4e7" {...o} />
          <path d="M11.4 18.4H44.6V20.4H11.4Z" fill="#e4a632" />
          <path d="M9 22H47V40H9Z" fill="#c6cdd2" {...o} />
          {[19.4, 36.6].map((x) => (
            <g key={x}>
              <path d={`M${x - 5.6} 20.2V13.6H${x + 5.6}V20.2`} fill="#8c959b" fillOpacity="0.35" {...o} />
              <path d={`M${x - 2.8} 13.6V20M${x} 13.6V20M${x + 2.8} 13.6V20M${x - 5.6} 16.8H${x + 5.6}`} stroke="#5d666d" strokeWidth="0.7" />
              <path d={`M${x} 15.4V24`} stroke="#8c959b" strokeWidth="1.6" strokeLinecap="round" />
              <path d={`M${x} 23V30.4`} stroke="#26231f" strokeWidth="3.4" strokeLinecap="round" />
              <path d={`M${x} 30.4V30.6`} stroke="#c23b2c" strokeWidth="3.4" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="13.4" cy="35.4" r="2.5" fill="#26231f" {...o} strokeWidth={0.8} />
          <circle cx="28" cy="35.2" r="3.2" fill={lit ? '#16224a' : '#3a3f45'} {...o} strokeWidth={0.8} />
          {lit && <Flames at={[26.8, 29.2]} y={37.4} h={4.2} />}
          <path d="M40.6 35.4H45" stroke="#d8a02c" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M11.4 24.4V31" {...gleam} />
        </>
      ) : (
        <>
          <path d="M8.4 30H47.6L49 40.6H7Z" fill="#c4cace" {...o} />
          <circle cx="16" cy="35.6" r="2.7" fill="#26231f" {...o} strokeWidth={0.8} />
          <path d="M35 35.6H42" stroke="#8f989e" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M15 30L16.4 25H19.4L20.4 28H35.6L36.6 25H39.6L41 30Z" fill="#33302f" {...o} />
          {lit && <Flames at={[23, 28, 33]} y={29.4} h={5.4} />}
          <path d="M42 18.6L53.4 14.6" stroke={INK} strokeWidth="4.2" strokeLinecap="round" /><path d="M42 18.6L53.4 14.6" stroke="#4a4644" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 17.4H44L40.4 24Q40 24.8 39 24.8H17Q16 24.8 15.6 24Z" fill="#3d3a3a" {...o} />
          {lit && <path d="M16.4 17.4Q28 11.6 39.6 17.4Z" fill="#f2c24c" {...o} />}
          <path d="M17 19.8L18.6 22.6" {...gleam} opacity={0.45} />
        </>
      )}
    </svg>
  )
}
