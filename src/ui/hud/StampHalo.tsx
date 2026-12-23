// (item 1875, the owner's 「開運、滿座 這類Buff 背後的光圈要圓的，開運可換樣式。」) The round behind a stamped card (ui/hud/StampCard): a plain ring of
// light for the full house's and a buff's; for the opening's (開運) a picture in it, one of four (game/guests/buffStamps' luckLook says which):
// the first sun up out of the sea, a pair of sea bream, a pair of daruma, Mount Fuji. Drawn as the shop's tags and seals are: flat colours, a
// brown ink line, gold round the edge. A circle whatever the window (200 px across, the card's middle its own), level though the card's askew.
import type { ReactElement } from 'react'
import type { LuckLook } from '@/game/guests/buffStamps'
import { Fish } from './BlessingCard'

/** a row of the sea's scales (青海波) at `y`, each `r` across its half, begun `off` along */
const Scales = ({ y, r, off = 0 }: { y: number; r: number; off?: number }) => (
  <>{Array.from({ length: Math.ceil(200 / (r * 2)) + 1 }, (_, i) => -100 + off + i * r * 2).map((x) => (
    <g key={x} transform={`translate(${x} ${y})`}><circle r={r} className="sh-sea" /><circle r={r * 0.62} className="sh-foam" /><circle r={r * 0.28} className="sh-foam" /></g>
  ))}</>
)
const Sea = ({ top }: { top: number }) => <g><Scales y={top + 15} r={15} /><Scales y={top + 25} r={15} off={-15} /><Scales y={top + 35} r={15} /><Scales y={top + 45} r={15} off={-15} /><Scales y={top + 55} r={15} /></g>
/** a band of mist (霞), as the old screens have it */
const Mist = ({ x, y, flip }: { x: number; y: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`}><path className="sh-mist" d="M-30 0 a6 6 0 0 1 0 -12 H14 a6 6 0 0 1 0 12 H30 a6 6 0 0 1 0 12 H-10 a6 6 0 0 1 0 -12 Z" /></g>
)
/** a daruma, its foot at the middle: both eyes painted in, or (`one`) the first, the other to come */
const Daruma = ({ x, one }: { x: number; one?: boolean }) => (
  <g transform={`translate(${x} 68) scale(0.94)`}><g className={`sh-rock${one ? ' is-late' : ''}`}>
    <path className="sh-red" d="M0 -66 C18 -66 28 -50 28 -30 C28 -10 18 0 0 0 C-18 0 -28 -10 -28 -30 C-28 -50 -18 -66 0 -66 Z" />
    <path className="sh-face" d="M0 -55 C12 -55 20 -49 20 -40 C20 -31 12 -26 0 -26 C-12 -26 -20 -31 -20 -40 C-20 -49 -12 -55 0 -55 Z" />
    <path className="sh-brow" d="M-16 -48 Q-9 -54 -3 -48 M16 -48 Q9 -54 3 -48" />
    <circle className="sh-eye" cx="-8.5" cy="-41" r="4.6" /><circle className="sh-eye" cx="8.5" cy="-41" r="4.6" />
    <circle className="sh-ink" cx="-8.5" cy="-41" r="2.4" />{!one && <circle className="sh-ink" cx="8.5" cy="-41" r="2.4" />}
    <path className="sh-brow is-thin" d="M-5 -32 Q0 -29.5 5 -32" />
    <path className="sh-goldline" d="M-19 -17 Q-10 -23 -5 -14 M19 -17 Q10 -23 5 -14 M-9 -7 Q0 -12 9 -7" />
  </g></g>
)
/** a plum flower */
const Plum = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} className="sh-plum" cy={-r} r={r * 0.78} transform={`rotate(${a})`} />)}<circle className="sh-gold" r={r * 0.55} /></g>
)

const SCENES: Record<LuckLook, () => ReactElement> = {
  sunrise: () => (
    <>
      <circle className="sh-sky is-dawn" r="92" />
      <g className="sh-rise"><circle className="sh-sun is-wide" cy="2" r="72" /><circle className="sh-sun" cy="2" r="62" /></g>
      <Mist x={-66} y={-30} /><Mist x={68} y={-44} flip />
      <path className="sh-bird" d="M50 -10 q5 -6 9 0 q5 -6 9 0 M-74 4 q4 -5 7 0 q4 -5 7 0" />
      <Sea top={34} />
    </>
  ),
  tai: () => (<><circle className="sh-sky is-sea" r="92" /><circle className="sh-ripple" r="80" /><circle className="sh-ripple" r="68" /><Sea top={52} /></>),
  daruma: () => (
    <>
      <circle className="sh-sky is-gold" r="92" />
      <path className="sh-twig" d="M-96 -22 Q-72 -34 -48 -70 M-74 -36 Q-62 -34 -52 -38 M96 -22 Q72 -34 48 -70 M74 -36 Q62 -34 52 -38" />
      <Plum x={-60} y={-54} r={6} /><Plum x={-76} y={-32} r={5} /><Plum x={-52} y={-36} r={4} /><Plum x={60} y={-54} r={6} /><Plum x={76} y={-32} r={5} /><Plum x={52} y={-36} r={4} />
      <path className="sh-floor" d="M-100 58 H100 V100 H-100 Z" />
    </>
  ),
  fuji: () => (
    <>
      <circle className="sh-sky is-clear" r="92" />
      <circle className="sh-sun is-red" cx="-65" cy="-34" r="13" />
      <path className="sh-hill" d="M-112 70 C-66 44 -38 -20 -17 -80 Q-8 -76 0 -80 Q8 -76 17 -80 C38 -20 66 44 112 70 V100 H-112 Z" />
      <path className="sh-snow" d="M-17 -80 Q-8 -76 0 -80 Q8 -76 17 -80 C30 -42 44 -10 61 17 L53 13 L51 26 L42 10 L34 20 L20 -10 H-20 L-34 20 L-42 10 L-51 26 L-53 13 L-61 17 C-44 -10 -30 -42 -17 -80 Z" />
      <g className="sh-drift"><Mist x={-62} y={44} /><Mist x={64} y={36} flip /></g>
      <path className="sh-pine" d="M-100 74 q8 -12 16 0 q8 -14 17 0 q8 -11 16 0 q8 -13 17 0 q8 -11 17 0 q9 -14 17 0 q8 -11 17 0 q8 -13 16 0 q9 -12 17 0 q8 -14 17 0 q8 -11 16 0 q8 -12 17 0 V100 H-100 Z" />
    </>
  ),
}

/** the round: plain, or the opening's picture (`look`) */
export function StampHalo({ look }: { look?: LuckLook }) {
  if (!look) return <span className="ooiri-halo" />
  const Scene = SCENES[look]
  return (
    <span className={`ooiri-halo is-${look}`}>
      <svg viewBox="-100 -100 200 200">
        <clipPath id="sh-round"><circle r="92" /></clipPath>
        <g clipPath="url(#sh-round)"><Scene /></g>
        <circle className="sh-rim" r="92" /><circle className="sh-rim is-in" r="87" />
        {look === 'daruma' && <><Daruma x={-68} /><Daruma x={68} one /></>}
      </svg>
      {look === 'tai' && <><i className="sh-tai"><Fish /></i><i className="sh-tai is-right"><Fish /></i></>}
    </span>
  )
}
