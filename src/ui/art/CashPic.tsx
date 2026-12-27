// (items 1978, 2013) The money's own pictures, off scripts/cash-art.mjs's sheet of each currency (its notes down the left, four places of 216 by 104; its coins
// down the right from x 220, 64 square): one for the till's slots as a background, and a pile of them for the safe's squares, drawn from as many as there are.
import { memo, type CSSProperties } from 'react'
import { CASH } from '@/data/cash'
import type { Currency } from '@/data/currency'

const fileOf = (cur: Currency) => `${import.meta.env.BASE_URL}textures/cash-${cur}.webp`
/** the sheet as a background, and the place on it of the `i`th note or coin, whatever size it's shown at */
export const sheetOf = (cur: Currency) => `url(${fileOf(cur)})`
export const placed = (i: number, coin: boolean) => (coin ? `98.214% ${(i * 64) / 3.52}%` : `0 ${(i * 100) / 3}%`)

/** each note's length and width and each coin's across, in millimetres (scripts/cash-art-data.mjs's NOTES_MM, COINS_MM), the biggest first; what a millimetre is on the sheet */
const NOTES_MM: Readonly<Record<Currency, readonly (readonly [number, number])[]>> = {
  JPY: [[160, 76], [156, 76], [150, 76]], NTD: [[160, 70], [155, 70], [145, 70]], USD: [[156, 66], [156, 66], [156, 66], [156, 66]],
}
const COINS_MM: Readonly<Record<Currency, readonly number[]>> = { JPY: [26.5, 22.6, 21, 23.5, 22, 20], NTD: [28, 26, 22, 20], USD: [24.3, 17.9, 21.2, 19] }
const NOTE = 1.35, COIN = 2.25
const INK = '#23170f', PAPER = '#ece5d0', EDGE = '#a89d82', STRAP = '#c8653f', STRAP_DARK = '#a34c2b'

/** one note, its middle at 0, 0 */
function Note({ cur, i }: { cur: Currency; i: number }) {
  const [w, h] = [NOTES_MM[cur][i][0] * NOTE, NOTES_MM[cur][i][1] * NOTE]
  return (
    <>
      <svg x={-w / 2} y={-h / 2} width={w} height={h} viewBox={`${(216 - w) / 2 + 0.6} ${i * 104 + (104 - h) / 2 + 0.6} ${w - 1.2} ${h - 1.2}`} preserveAspectRatio="none"><image href={fileOf(cur)} width="288" height="416" /></svg>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1.5" fill="none" stroke={INK} strokeWidth="2.4" />
    </>
  )
}
/** the near side of so many notes one on another: the paper's edges, `t` thick */
function Side({ w, y, t }: { w: number; y: number; t: number }) {
  const lines = Math.max(1, Math.round(t / 4) - 1)
  return (
    <>
      <rect x={-w / 2} y={y} width={w} height={t} fill={PAPER} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d={Array.from({ length: lines }, (_, i) => `M${-w / 2 + 2} ${y + (t * (i + 1)) / (lines + 1)}h${w - 4}`).join('')} stroke={EDGE} strokeWidth="1" />
    </>
  )
}
const BAND = 24
/** a pile of a hundred, or of so many hundreds one on another (`straps`), a paper band round each; or loose ones: up to four fanned, more squared up */
function Notes({ cur, i, n, straps }: { cur: Currency; i: number; n: number; straps?: number }) {
  const w = NOTES_MM[cur][i][0] * NOTE, h = NOTES_MM[cur][i][1] * NOTE
  if (!straps && n <= 4) return <>{Array.from({ length: n }, (_, k) => {
    const d = k - (n - 1) / 2
    return <g key={k} transform={`translate(${121.5 + d * 6} ${81 + d * 14}) rotate(${n === 1 ? -2 : (k % 2 ? 1.4 : -1.2)})`}><Note cur={cur} i={i} /></g>
  })}</>
  const k = straps ? Math.min(4, straps) : 1, t = straps ? 15 : Math.min(13, 4 + n * 0.1)
  return (
    <g transform={`translate(121.5 ${81 - (k * t) / 2})`}>
      {Array.from({ length: k }, (_, j) => k - 1 - j).map((j) => (
        <g key={j} transform={`translate(${j ? (j % 2 ? 2.5 : -2) : 0} 0)`}>
          <Side w={w} y={h / 2 + j * t} t={t} />
          {straps && <path d={`M${-BAND / 2} ${h / 2 + j * t}h${BAND}v${t}h${-BAND}z`} fill={STRAP_DARK} stroke={INK} strokeWidth="1.6" />}
        </g>
      ))}
      {!straps && <g transform="rotate(1.6)"><Note cur={cur} i={i} /></g>}
      <Note cur={cur} i={i} />
      {straps && <rect x={-BAND / 2} y={-h / 2} width={BAND} height={h} fill={STRAP} stroke={INK} strokeWidth="1.6" />}
    </g>
  )
}
/** a row of coins, each on the one before */
function Coins({ cur, i, n }: { cur: Currency; i: number; n: number }) {
  const d = COINS_MM[cur][i] * COIN, by = n > 1 ? Math.min(d * 0.62, (152 - d) / (n - 1)) : 0
  return <>{Array.from({ length: n }, (_, k) => (
    <g key={k} transform={`translate(${81 + (k - (n - 1) / 2) * by} ${40.5 + (n > 1 ? (k % 2 ? 4 : -4) : 0)})`}>
      <svg x={-d / 2} y={-d / 2} width={d} height={d} viewBox={`${252 - d / 2} ${i * 64 + 32 - d / 2} ${d} ${d}`}><image href={fileOf(cur)} width="288" height="416" /></svg>
      <circle r={d / 2 - 0.4} fill="none" stroke={INK} strokeWidth="2.2" />
    </g>
  ))}</>
}
/** (item 2013) so many of a note or a coin lying together in the safe: three squares by two of notes, two by one of coins (game/money/safeStacks) */
export const CashPic = memo(function CashPic({ cur, v, n, straps }: { cur: Currency; v: number; n: number; straps?: number }) {
  const { notes, coins } = CASH[cur], i = notes.indexOf(v), note = i >= 0, [w, h] = note ? [3, 2] : [2, 1]
  return (
    <svg className="treasure-pic" style={{ '--w': w, '--h': h } as CSSProperties} viewBox={`0 0 ${w * 81} ${h * 81}`} aria-hidden="true">
      {note ? <Notes cur={cur} i={i} n={n} straps={straps} /> : <Coins cur={cur} i={coins.indexOf(v)} n={n} />}
    </svg>
  )
})
