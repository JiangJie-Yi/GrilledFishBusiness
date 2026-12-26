/** A customer's own picture of themselves as they come in (item 1946, the owner's 「小學生(女)、神社巫女..還有其他職業，以及同職業卻有不同類型的服飾」): those whose
 * work or school shows on them, their hat, their hair and their collar, in the reviews' round pictures (ReviewerAvatar's selfies), drawn to be told
 * apart at 38 px and with no colour to go by: each by its outline first (a brim, a visor, a knot, a rope round the brow), its colours second */
import type { ReactNode } from 'react'
import type { GuestKind } from '@/data/guests'

const INK = '#3b2a20', WHITE = '#fbf9f3', GOLD = '#e4b645'
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), f = (c: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)))
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`
}
/** a shape filled and inked; a line; a dot */
const P = (d: string, fill: string, w = 1) => <path d={d} fill={fill} stroke={INK} strokeWidth={w} strokeLinejoin="round" />
const L = (d: string, stroke: string, w = 1, dash?: string) => <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap={dash ? 'butt' : 'round'} strokeLinejoin="round" strokeDasharray={dash} />
const D = (cx: number, cy: number, r: number, fill: string, w = 0.6) => <circle cx={cx} cy={cy} r={r} fill={fill} stroke={w ? INK : 'none'} strokeWidth={w} />
/** a shape and its mirror image about the picture's middle */
const both = (x: ReactNode) => <>{x}<g transform="translate(48 0) scale(-1 1)">{x}</g></>

// ---- the hair: what's behind the head and shoulders, and what's over the brow
type Hair = { back?: (c: string) => ReactNode; front?: (c: string) => ReactNode }
const FRINGE = 'M14.4 24c-1.2-8.6 3-13.8 9.6-13.8S34.8 15.4 33.6 24c-.7-2.4-1.6-4.2-2.8-5.5-1.9 1-4.3 1.5-7 1.5l1.5-2.2c-2.6 1.7-5.6 2.5-8.3 2.4-1.1 1-2 2.2-2.6 3.8z'
const HAIRS: Record<string, Hair> = {
  crop: { front: (c) => P('M14.9 21.4c-.6-7.2 3.5-11 9.1-11s9.7 3.8 9.1 11c-1-1.8-1.7-3.2-2.1-4.8-4.4-1.4-9.6-1.4-14 0-.4 1.6-1.1 3-2.1 4.8z', c, 0.9) },
  short: { front: (c) => P('M14.5 22.4c-1-8 3.6-12.6 9.7-12.6 6.3 0 10.3 4.7 9.3 12.4-1.2-2-2-3.6-2.5-5.3-1.6 1-3.6 1.4-5.6 1.2l1.4-2c-3 2.4-6.6 3.4-9.7 3.3-.9.7-1.9 1.7-2.6 3z', c, 0.9) },
  long: { back: (c) => P('M12.8 20c0-8.2 5-12.8 11.2-12.8S35.2 11.8 35.2 20l.6 20.4H12.2z', c, 0.9), front: (c) => P(FRINGE, c, 0.9) },
  // (a princess's: straight to the shoulders and past, the fringe cut in one line, the locks by the cheeks cut in another)
  hime: { back: (c) => P('M12.2 20.4C11.8 12 16.6 7.8 24 7.8s12.2 4.2 11.8 12.6l.8 23.6H11.4z', c, 0.9),
    front: (c) => <>{P('M14.1 21.4C13.4 13.4 17.4 9.4 24 9.4s10.6 4 9.9 12z', c, 0.9)}{both(P('M12.9 18.4h3.4v11.2h-3.6z', c, 0.8))}</> },
  bob: { back: (c) => P('M12.6 20.6c-.3-8.4 4.4-12.8 11.4-12.8s11.7 4.4 11.4 12.8c0 4.4.2 8-1.6 11.6H14.2c-1.8-3.6-1.6-7.2-1.6-11.6z', c, 0.9), front: (c) => P(FRINGE, c, 0.9) },
  pony: { back: (c) => P('M30.6 11c6.8-1.6 11 5.6 7.4 17.2-1.6-1-2.4-2.4-2.6-4.4-.6 1-1.4 1.6-2.4 1.8 1-5-.2-9.8-2.4-14.6z', c, 0.9), front: (c) => P(FRINGE, c, 0.9) },
  twin: { back: (c) => both(P('M15 14.4c-6.6-2.6-10.6 4.6-8.6 17.6 1.8-.8 2.8-2 3.4-3.6.6.8 1.4 1.2 2.4 1.2-.6-5.6.4-10.4 2.8-15.2z', c, 0.9)), front: (c) => <>{P(FRINGE, c, 0.9)}{both(D(13.2, 16.4, 1.5, '#d8434a', 0.7))}</> },
  // (a child's: tied low by the ears, to the front of her shoulders)
  pigtails: { front: (c) => <>{P(FRINGE, c, 0.9)}{both(<>{P('M14.2 29.6c-3.4 1.6-4.4 6.4-2.6 12.4 2-.4 4-1.6 4.8-3.2-.8-3-.8-6 .2-8.2z', c, 0.9)}{D(14.6, 29.8, 1.7, '#d8434a', 0.7)}</>)}</> },
  // (drawn back off the brow, parted, a knot low behind)
  bunLow: { back: (c) => D(33.8, 28.8, 4.4, c, 0.9), front: (c) => <>{P('M14.5 23.6c-1-9 3.2-13.4 9.5-13.4s10.5 4.4 9.5 13.4c-1-4.2-3.2-6.8-6.4-7.8-1.2-.4-2.2-.7-3.1-1.3-.9.6-1.9.9-3.1 1.3-3.2 1-5.4 3.6-6.4 7.8z', c, 0.9)}{L('M24 14.4v-3.8', shade(c, 0.35), 0.7)}</> },
  sidePlait: { front: (c) => <>{P(FRINGE, c, 0.9)}{[[33.6, 29.4, 2.9], [33.9, 33.4, 2.8], [33.2, 37.2, 2.6], [32.2, 40.8, 2.3]].map(([x, y, r]) => <ellipse key={y} cx={x} cy={y} rx={r} ry={2.5} fill={c} stroke={INK} strokeWidth=".8" />)}{D(31.6, 43.6, 1.3, '#e9a63a', 0.7)}</> },
  shaven: { front: () => <>{<path d="M14.9 21.8c-.6-7.2 3.4-11 9.1-11s9.7 3.8 9.1 11c-1.6-3.6-4.9-5.4-9.1-5.4s-7.5 1.8-9.1 5.4z" fill="#51606e" opacity=".2" />}{L('M20.4 14.2q1.8-1.1 4.2-1', '#fff', 1.4)}</> },
  // (oiled, combed up and folded over, the wrestler's gingko leaf)
  topknot: { front: (c) => <>{P('M14.7 22c-.8-7.8 3.4-11.6 9.3-11.6s10.1 3.8 9.3 11.6c-1.8-4-5-5.8-9.3-5.8s-7.5 1.8-9.3 5.8z', c, 0.9)}{P('M24 9.6c-4.6-.2-7.2-2.2-7.6-4.6 2.2-1.6 4.8-2.2 7.6-2.2s5.4.6 7.6 2.2C31.2 7.4 28.6 9.4 24 9.6z', c, 0.9)}{P('M22.2 11.4h3.6V8.6h-3.6z', '#f4efe2', 0.7)}</> },
}

// ---- what's on the head
const visor = (c: string) => <>{P('M14.8 17.8h18.4c1.4 1.5 1.5 3 .5 3.6-2.7.8-6.1 1.1-9.7 1.1s-7-.3-9.7-1.1c-1-.6-.9-2.1.5-3.6z', c, 0.9)}{L('M17.6 19.8q6.4 1 11.6.2', shade(c, 0.45), 0.8)}</>
const peaked = (c: string, band: string, line: string, badge: string) => <>
  {P('M11.6 13c.4-4.8 5.8-7.4 12.4-7.4S36 8.2 36.4 13c-.7 1.6-1.9 2.6-3.2 3.2H14.8c-1.3-.6-2.5-1.6-3.2-3.2z', c)}
  {P('M14.7 15h18.6v3.2H14.7z', band, 0.9)}{L('M15 17.4h18', line, 0.7)}{visor('#20232c')}{P('M24 8.6l2.6 1.4-.3 2.8L24 14.4l-2.3-1.6-.3-2.8z', badge, 0.7)}</>
const cap = (c: string, brim: string, on: ReactNode) => <>{P('M14.7 18.2c-.4-7 3.6-11.2 9.3-11.2s9.7 4.2 9.3 11.2z', c)}{L('M18.6 8.6c-1.4 2.6-1.8 6-1.6 9.4M29.4 8.6c1.4 2.6 1.8 6 1.6 9.4', shade(c, -0.25), 0.7)}{on}{visor(brim)}</>
const HATS: Record<string, ReactNode> = {
  // (a primary school's yellow one: a round crown, a brim all round)
  brimhat: <>{P('M8.8 18.2c2.2-2.6 7.6-3.6 15.2-3.6s13 1 15.2 3.6c-2.4 2.5-8 3.6-15.2 3.6S11.2 20.7 8.8 18.2z', '#f2c62a')}{P('M14.9 17.4c-.3-6.8 3.3-11 9.1-11s9.4 4.2 9.1 11c-2.6 1-5.6 1.4-9.1 1.4s-6.5-.4-9.1-1.4z', '#f2c62a')}{L('M15.2 15.6c2.6 1 5.4 1.4 8.8 1.4s6.2-.4 8.8-1.4', '#2f4272', 2)}</>,
  police: peaked('#2e4070', '#1b2546', GOLD, GOLD), post: peaked('#33508c', '#d3473c', '#f4efe2', '#f0e2b0'), postGreen: peaked('#3d8f5c', '#2f6e49', '#f0e2b0', '#f0e2b0'),
  // (a towel twisted to a rope, tied at the side)
  rope: <>{P('M33 15.4l5.4-3.2.8 2.8-3.6 1.6 3.8 1.8-1.6 2.6-4.8-3.4z', WHITE, 0.8)}{L('M14.3 18.4c3.4-2.6 16-2.6 19.4 0', INK, 5.2)}{L('M14.3 18.4c3.4-2.6 16-2.6 19.4 0', WHITE, 3.4)}{L('M14.3 18.4c3.4-2.6 16-2.6 19.4 0', '#33508f', 3.4, '1.7 2.3')}</>,
  rescue: cap('#ee7f33', '#ee7f33', <>{P('M19.4 11.4h9.2v3.6h-9.2z', '#f4f0e4', 0.7)}{L('M20.8 13.2h6.4', '#2b3352', 1.2)}</>),
  // (a letter on each, of lines: no font to wait for)
  teamT: cap('#8c2b3c', '#8c2b3c', L('M20.8 10.8h6.4M24 10.8v5.4', '#f0c65a', 1.9)), teamK: cap('#2f7351', '#f0c93e', L('M21.6 10.6v5.8M26.8 10.6l-4.6 3.1 4.8 2.7', '#f0c93e', 1.7)),
  // (a cabin crew's pillbox, set a little to one side)
  cabin: <g transform="rotate(9 25 11)">{P('M16.6 13.4c.1-3.4.5-5.6 1.2-7.2 3.8-1.4 8.8-1.4 12.4 0 .7 1.6 1.1 3.8 1.2 7.2-4.4-1.4-10.4-1.4-14.8 0z', '#30426f')}{L('M17 11c4.2-1.2 9.8-1.2 14 0', '#6fb1dc', 1.3)}{D(28, 8.6, 1.1, GOLD, 0.5)}</g>,
  cabinPlum: <g transform="rotate(9 25 11)">{P('M16.6 13.4c.1-3.4.5-5.6 1.2-7.2 3.8-1.4 8.8-1.4 12.4 0 .7 1.6 1.1 3.8 1.2 7.2-4.4-1.4-10.4-1.4-14.8 0z', '#8f345c')}{L('M17 11c4.2-1.2 9.8-1.2 14 0', '#d9dee4', 1.3)}{D(28, 8.6, 1.1, '#d9dee4', 0.5)}</g>,
  kerchief: <>{P('M33 17.6l5 .6-.8 2.6 2 2-2 1.8-5-4.8z', '#4f9166', 0.8)}{P('M14.4 20.4c-1-7.6 3.4-11.8 9.6-11.8s10.6 4.2 9.6 11.8c-2.6-3-5.8-4.4-9.6-4.4s-7 1.4-9.6 4.4z', '#4f9166')}{[[19, 13.4], [24, 11.4], [29, 13.4]].map(([x, y]) => <circle key={x} cx={x} cy={y} r=".9" fill="#f8f5ec" />)}</>,
  kerchiefBlue: <>{P('M33 17.6l5 .6-.8 2.6 2 2-2 1.8-5-4.8z', '#5f83b2', 0.8)}{P('M14.4 20.4c-1-7.6 3.4-11.8 9.6-11.8s10.6 4.2 9.6 11.8c-2.6-3-5.8-4.4-9.6-4.4s-7 1.4-9.6 4.4z', '#5f83b2')}{L('M16.4 16.6c4.6-3.6 10.6-3.6 15.2 0', '#f0d9a4', 0.9, '1.4 1.2')}</>,
  // (a festival's: a plum blossom and its tassel)
  pin: <g>{L('M31.6 17v6.4', GOLD, 1.1, '1.1 .9')}{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={31.4 + 2.1 * Math.sin((a * Math.PI) / 180)} cy={14 - 2.1 * Math.cos((a * Math.PI) / 180)} r="1.6" fill="#f6f1e6" stroke="#c8362c" strokeWidth=".7" />)}{D(31.4, 14, 1, GOLD, 0)}</g>,
}

// ---- what's worn, to the picture's foot
const body = (c: string, d = 'M5 50c0-8.6 7.6-13 19-13s19 4.4 19 13z') => P(d, c, 1.1)
/** a shirt's front in the opening of a jacket, a tie or a bow at its neck */
const front = (tie: string, bow = false) => <>{P('M18.6 37.2L24 48.6l5.4-11.4z', WHITE, 0.8)}{bow ? <>{P('M24 41.2l-4.2-2.2v4.6zM24 41.2l4.2-2.2v4.6z', tie, 0.8)}{D(24, 41.2, 1.2, tie, 0.7)}</> : P('M22.6 39.4h2.8l.5 1.8-.6 6.4L24 49l-1.3-1.4-.6-6.4z', tie, 0.8)}</>
const lapels = (c: string) => both(P('M18.6 37l-4 3.2 3.4 1.8-1.2 1.6L23.8 50l.2-2z', shade(c, 0.1), 0.8))
const jacket = (c: string, tie: string, bow?: boolean, on?: ReactNode) => <>{body(c)}{front(tie, bow)}{lapels(c)}{on}</>
const vest = (c: string, edge: string, tie: string, bow?: boolean) => <>{body(WHITE)}{front(tie, bow)}{P('M12.4 39.2c1.7-1 3.8-1.7 6.2-2.1L24 48.4l5.4-11.3c2.4.4 4.5 1.1 6.2 2.1 1.6 3 2.4 6.6 2.4 10.8H10c0-4.2.8-7.8 2.4-10.8z', c)}{L('M18.9 38.6L24 49l5.1-10.4', edge, 1.2)}</>
const sailor = (c: string, collar: string, line: string, scarf: string) => <>{body(c)}{P('M11.4 40.6c2-1.8 4.6-3 7.6-3.6l5 6.6 5-6.6c3 .6 5.6 1.8 7.6 3.6L27 48.8h-6z', collar)}{L('M13.8 40.8l7.8 6.4M34.2 40.8l-7.8 6.4', line, 0.9)}{P('M24 44.6l-5.2 5.4h10.4z', scarf, 0.8)}{P('M22.2 43h3.6v3h-3.6z', scarf, 0.8)}</>
const standCollar = (c: string, line: string) => <>{P('M18 35.8c1.8 2 10.2 2 12 0l.8 4c-3 2.2-10.6 2.2-13.6 0z', c)}{L('M18.2 36c1.8 2 9.8 2 11.6 0', line, 0.9)}</>
/** a kimono's bands over the chest, the wearer's left one on top */
const bands = (c: string, under?: string) => <>{under && L('M18.2 37l7.4 9M29.8 37l-7.4 9', under, 4)}{L('M17 37.4L27 50', INK, 4.4)}{L('M17 37.4L27 50', c, 3)}{L('M31 37.4L20 50', INK, 4.4)}{L('M31 37.4L20 50', c, 3)}</>
const satchel = (c: string) => <>{P('M12.6 34.4c0-2 1.2-3 3-3h16.8c1.8 0 3 1 3 3V46H12.6z', c)}</>
const straps = (c: string) => both(P('M12.8 40.2l3.4-1.2 1.4 11h-4.2z', c, 0.9))
const roundCollar = <>{both(P('M24 38.4c-2.2.2-4.8-.4-6.2-1.6-2 1.6-2.4 4-1.2 5.8 3.4.8 6.6-.8 7.4-4.2z', WHITE, 0.8))}{P('M24 41l-3.6-1.9v4zM24 41l3.6-1.9v4z', '#d43a2c', 0.8)}{D(24, 41, 1.1, '#d43a2c', 0.6)}</>
const WIDE = 'M-1 50c0-9.8 10-14 25-14s25 4.2 25 14z', SMALL = 'M8.4 50c0-7.6 6-11.6 15.6-11.6S39.6 42.4 39.6 50z'

type Look = { hair?: string; hairColour?: string; hat?: string; behind?: (bag: string) => ReactNode; worn: (bag: string) => ReactNode; face?: 'woman' | 'girl' | 'elder' | 'big' }
const CRESTS = { momiji: <g>{D(34, 44.6, 1.9, '#d8a83c', 0.6)}</g> }
const LOOKS: Partial<Record<GuestKind, readonly Look[]>> = {
  schoolgirl: [
    { face: 'woman', worn: () => jacket('#2b3c69', '#a33a48', true, CRESTS.momiji) }, { face: 'woman', worn: () => vest('#efe4cb', '#a33a48', '#a33a48', true) },
    { face: 'woman', worn: () => sailor('#2a3459', '#2a3459', '#f4f2ec', '#d43a2c') }, { face: 'woman', worn: () => sailor('#c69a64', '#2a3459', '#f4f2ec', '#d43a2c') },
    { face: 'woman', worn: () => sailor('#f6f6f2', '#6fb1dc', '#ffffff', '#27406e') },
    { face: 'woman', worn: () => <>{body('#6fb1dc')}{both(<>{P('M5 50c0-6.6 4.2-10.6 10.8-12.2L13 50z', '#2b3c69', 0.9)}{L('M16.6 38.6L14.4 50', WHITE, 1.1)}</>)}{standCollar('#2b3c69', WHITE)}{L('M24 41v9', WHITE, 1.2)}</> },
  ],
  schoolboy: [
    { hair: 'short', worn: () => jacket('#2b3c69', '#a33a48', false, CRESTS.momiji) }, { hair: 'short', worn: () => vest('#efe4cb', '#a33a48', '#a33a48') },
    { hair: 'short', worn: () => <>{body('#2a2d38')}{standCollar('#363a48', WHITE)}{L('M24 41.4V50', '#5a5f70', 0.9)}{D(24, 44, 1.3, GOLD)}{D(24, 48, 1.3, GOLD)}</> },
    { hair: 'short', worn: () => <>{body('#2a2d38')}{P('M19.4 37.6L18 50h12l-1.4-12.4L24 40z', WHITE, 0.9)}{both(P('M18 35.8l2 2.8L18.6 50h-3.4l.6-12z', '#363a48', 0.9))}{both(<>{D(16.8, 44, 1, GOLD, 0.5)}{D(16.6, 47.6, 1, GOLD, 0.5)}</>)}</> },
    { hair: 'short', worn: () => <>{body('#35507c')}{standCollar('#35507c', WHITE)}{L('M24 41v9', WHITE, 1.6)}{L('M7.6 46q1.8-4 6-6M40.4 46q-1.8-4-6-6', WHITE, 1)}</> },
    { hair: 'short', worn: () => <>{body('#6fb1dc')}{both(<>{P('M5 50c0-6.6 4.2-10.6 10.8-12.2L13 50z', '#2b3c69', 0.9)}{L('M16.6 38.6L14.4 50', WHITE, 1.1)}</>)}{standCollar('#2b3c69', WHITE)}{L('M24 41v9', WHITE, 1.2)}</> },
  ],
  kidGirl: [
    { face: 'girl', hat: 'brimhat', behind: satchel, worn: (b) => <>{body(WHITE, SMALL)}{both(P('M16.6 41.4l3-1 .8 9.6h-3z', '#2f4272', 0.7))}{straps(b)}{roundCollar}</> },
    { face: 'girl', hat: 'brimhat', behind: satchel, worn: (b) => <>{body(WHITE, SMALL)}{both(P('M16.6 41.4l3-1 .8 9.6h-3z', '#8e2f3c', 0.7))}{straps(b)}{roundCollar}</> },
    { face: 'girl', behind: satchel, worn: (b) => <>{body('#f7d8df', SMALL)}{L('M11 45.6h26', '#f39aae', 1.4)}{P('M17.2 50l1-7.4h11.6l1 7.4z', '#5d86b8', 0.9)}{straps(b)}</> },
    { face: 'girl', behind: satchel, worn: (b) => <>{body('#7cc4ae', SMALL)}{P('M14 40c1-3.4 5-5 10-5s9 1.6 10 5c-3.4 3-16.6 3-20 0z', '#6bb39c', 0.9)}{straps(b)}{L('M21.6 42.4v4M26.4 42.4v4', WHITE, 1)}</> },
  ],
  shrineMaiden: [
    { face: 'woman', hairColour: '#1c1c22', worn: () => <>{body(WHITE)}{bands(WHITE, '#d43a2c')}</> },
    { face: 'woman', hairColour: '#1c1c22', hat: 'pin', worn: () => <>{body(WHITE)}{bands(WHITE, '#d43a2c')}{both(<>{L('M13.4 39.4L12 50', '#d43a2c', 1.3)}{L('M8.6 45.4q1.6-2 3.2 0', '#3f8f6a', 1.1)}</>)}</> },
    { face: 'woman', hairColour: '#1c1c22', worn: () => <>{body('#7d5a8c')}{P('M17.6 37.4L15.6 50h16.8l-2-12.6z', WHITE, 0.9)}{bands(WHITE, '#d43a2c')}{L('M18.4 46.6q5.6 2.4 11.2 0', '#e9dcc0', 1.4)}</> },
  ],
  policeOfficer: [
    { hair: 'crop', hat: 'police', worn: () => jacket('#2e4070', '#1b2546', false, <>{P('M33 42l2.4 1-.4 3-2 1.4-2-1.4-.4-3z', GOLD, 0.7)}{L('M7.4 45.4l3.6-3', GOLD, 1.3)}</>) },
    { hair: 'crop', hat: 'police', worn: () => <>{body('#a9cbea')}{front('#1f2b50')}{P('M12.8 39c1.8-1 3.6-1.6 5.6-1.9L23 50H10.4c0-4.4.8-8 2.4-11z', '#2b3a66')}{P('M35.2 39c-1.8-1-3.6-1.6-5.6-1.9L25 50h12.6c0-4.4-.8-8-2.4-11z', '#2b3a66')}{P('M27.8 43.4h7v2.8h-7.8z', '#eef2f4', 0.6)}</> },
  ],
  postman: [
    { hair: 'crop', hat: 'post', worn: () => <>{body('#33508c')}{P('M12.6 39l4-1.8L35.4 50h-6.6z', '#5b3f2c', 0.9)}{both(P('M18.4 36.6l-2.6 2.6 5.6 4L24 40.6z', '#d3473c', 0.8))}{L('M24 41v9', '#263a68', 1)}</> },
    { hair: 'crop', hat: 'postGreen', worn: () => <>{body('#3d8f5c')}{P('M12.6 39l4-1.8L35.4 50h-6.6z', '#5b3f2c', 0.9)}{both(P('M18.4 36.6l-2.6 2.6 5.6 4L24 40.6z', '#f0e2b0', 0.8))}{L('M24 41v9', '#2f6e49', 1)}</> },
  ],
  fireCorps: [
    { hair: 'crop', hat: 'rope', worn: () => <>{body('#345090')}{P('M18.8 37.2h10.4L24 45z', '#2c3657', 0.8)}{both(P('M18.8 36.8l-4.4 1.6L16.6 50h5.8l1.4-5.4z', WHITE, 0.9))}{both(L('M17.6 41v2.2M18.2 45v2.4', '#c8372c', 1.7))}</> },
    { hair: 'crop', hat: 'rescue', worn: () => <>{body('#ee7f33')}{both(P('M18.4 36.6l-3 2.8 5.8 3.8L24 40.6z', '#ee7f33', 0.9))}{L('M24 41v9', '#2b3352', 1.1)}{L('M7 46.6h10.6M30.4 46.6H41', '#f0f2ea', 2.4)}</> },
  ],
  monk: [
    { face: 'elder', worn: () => <>{body('#38353d')}{bands(WHITE)}{P('M12.2 39.6l5.4-2.4L38 50H27z', '#d9a83c', 0.9)}{L('M16 39.4L32.4 50', '#8c5a24', 0.8, '1.6 1.4')}</> },
    { worn: () => <>{body('#4a5f8c')}{bands('#3e5178')}{P('M16.4 36.6c2 2.8 13.2 2.8 15.2 0l2.6 3.4c-1.4 2.4-3.6 3.6-5.4 4l.6 6h-4.6l-.4-5.6c-4 .1-8.2-.9-10.6-4.4z', '#f4f1e8', 0.9)}{L('M26.4 46.4l2.2-.2', '#3f69a6', 0.9)}</> },
    { face: 'elder', worn: () => <>{body('#7d5236')}{bands(WHITE)}{P('M12.2 39.6l5.4-2.4L38 50H27z', '#8c2c3e', 0.9)}{L('M16 39.4L32.4 50', '#e9c46a', 0.8, '1.6 1.4')}</> },
  ],
  cabinCrew: [
    { face: 'woman', hairColour: '#2b1d14', hat: 'cabin', worn: () => <>{jacket('#30426f', '#e8eef4', false, L('M31.6 44.6q2-1.4 4.6-1', GOLD, 1.4))}{P('M17.4 36.6c2 2.6 11.2 2.6 13.2 0l1.4 3.4c-3 2.4-13 2.4-16 0z', '#6fb1dc', 0.9)}{P('M29.4 40l4.6 2.6-1.6 3.8-4.6-4.4zM29 40.4l-1.8 6.2 4 .4-.4-6z', '#6fb1dc', 0.8)}</> },
    { face: 'woman', hairColour: '#2b1d14', hat: 'cabinPlum', worn: () => <>{jacket('#8f345c', '#e8eef4', false, L('M31.6 44.6q2-1.4 4.6-1', '#d9dee4', 1.4))}{P('M17.4 36.6c2 2.6 11.2 2.6 13.2 0l1.4 3.4c-3 2.4-13 2.4-16 0z', '#f0c6d2', 0.9)}{P('M29.4 40l4.6 2.6-1.6 3.8-4.6-4.4zM29 40.4l-1.8 6.2 4 .4-.4-6z', '#f0c6d2', 0.8)}</> },
  ],
  florist: [
    { face: 'woman', hat: 'kerchief', worn: () => <>{body('#f8f5ec')}{L('M9.4 44v6M13 41v9M35 41v9M38.6 44v6', '#3d5a8c', 0.9)}{P('M16.4 50l1-8.6h13.2l1 8.6z', '#4f9166')}{both(L('M18 41.6l-1.6-4', '#427d57', 1.8))}{flowers()}</> },
    { face: 'woman', hat: 'kerchiefBlue', worn: () => <>{body('#dba63c')}{P('M16.4 50l1-8.6h13.2l1 8.6z', '#5f83b2')}{both(L('M18 41.6l-1.6-4', '#54759f', 1.8))}{flowers()}</> },
  ],
  ballPlayer: [
    { hair: 'crop', hat: 'teamT', worn: () => <>{body('#faf7ef')}{L('M9.6 43.6V50M13.6 40.8V50M34.4 40.8V50M38.4 43.6V50', '#8c2b3c', 0.6)}{both(P('M18.8 36.8L24 42.4l-1.4 1.6-5.6-5.4z', '#8c2b3c', 0.7))}{L('M12.4 47.2q11.6-4.4 23.2 0', '#8c2b3c', 3, '2 1.1')}</> },
    { hair: 'crop', hat: 'teamK', worn: () => <>{body('#c9d3cf')}{both(P('M18.8 36.8L24 42.4l-1.4 1.6-5.6-5.4z', '#2f7351', 0.7))}{L('M12.4 47.2q11.6-4.4 23.2 0', '#2f7351', 3, '2 1.1')}</> },
  ],
  wrestler: [
    { face: 'big', hairColour: '#1c1c22', worn: () => <>{body('#f7f4ea', WIDE)}{[[4, 46], [10, 42.6], [38, 42.6], [44, 46]].map(([x, y]) => <g key={x}>{L(`M${x - 2.6} ${y}a2.6 2.6 0 0 1 5.2 0M${x - 1.3} ${y}a1.3 1.3 0 0 1 2.6 0`, '#3f68ad', 0.9)}</g>)}{bands('#f7f4ea')}</> },
    { face: 'big', hairColour: '#1c1c22', worn: () => <>{body('#34508e', WIDE)}{[[5, 46], [11, 42.6], [37, 42.6], [43, 46]].map(([x, y]) => <g key={x}>{L(`M${x} ${y + 1.4}l-2.4-2.8M${x} ${y + 1.4}v-3.4M${x} ${y + 1.4}l2.4-2.8`, '#f4f1e6', 0.9)}</g>)}{bands('#34508e')}</> },
  ],
}
/** the day's cuttings in her apron's pocket */
function flowers() {
  return <>{L('M21.4 48.4l-.8-4M24 48.4v-5M26.6 48.4l.8-4', '#2f6b48', 1)}{D(20.4, 43.6, 1.6, '#d8574a', 0.6)}{D(24, 42.6, 1.6, '#fff6e8', 0.6)}{D(27.6, 43.6, 1.6, '#eebf45', 0.6)}</>
}

/** whether a customer of this kind has a picture of their own here, in that set of clothes */
export const hasPortrait = (kind: GuestKind, n: number) => !!LOOKS[kind]?.[n]

export function Portrait({ kind, n, hair, bag, skin, hairColour, glasses, peace }: { kind: GuestKind; n: number; hair?: string; bag: string; skin: string; hairColour: string; glasses?: boolean; peace?: boolean }) {
  const l = LOOKS[kind]?.[n]
  if (!l) return null
  const h = HAIRS[l.hair ?? hair ?? (kind === 'monk' ? 'shaven' : 'short')] ?? HAIRS.short, c = l.hairColour ?? hairColour
  const girl = l.face === 'girl', woman = l.face === 'woman', big = l.face === 'big', elder = l.face === 'elder'
  // (a child's head rounder and lower on her shoulders, her eyes lower in it; the wrestler's as wide as it's high)
  const head = girl ? 'translate(24 25.2) scale(1.1 .98) translate(-24 -23.4)' : big ? 'translate(24 23.8) scale(1.24 1.03) translate(-24 -23.4)' : undefined
  const ey = girl ? 26 : 24.4, ex = girl ? 4.1 : 3.8
  return (
    // (closer to than a face alone: room under it for what they wear)
    <g transform="translate(24 5) scale(.9) translate(-24 -5)">
      {l.behind?.(bag)}
      {h.back && <g transform={head}>{h.back(c)}</g>}
      <g transform="translate(0 36.6) scale(1 1.3) translate(0 -36.6)">{l.worn(bag)}</g>
      <path d={big ? 'M16.6 30h14.8v7c-2 2.6-4.6 3.4-7.4 3.4s-5.4-.8-7.4-3.4z' : 'M20.4 31.6h7.2v5.8c-1 1.8-2.4 2.6-3.6 2.6s-2.6-.8-3.6-2.6z'} fill={shade(skin, -0.12)} />
      <g transform={head}>
        {both(<ellipse cx="14.9" cy="25" rx="1.5" ry="2.2" fill={skin} stroke={INK} strokeWidth=".9" />)}
        <ellipse cx="24" cy="23.4" rx="9.2" ry="10.6" fill={skin} stroke={INK} strokeWidth="1.1" />
        {h.front?.(c)}
        {[-1, 1].map((s) => (
          <g key={s}>
            {elder || peace ? L(`M${24 + s * ex - 2} ${ey + 0.4}q2-2 4 0`, INK, 1.1)
              : <><ellipse cx={24 + s * ex} cy={ey} rx={girl ? 1.55 : 1.3} ry={girl ? 1.95 : 1.6} fill="#1d1a1a" /><circle cx={24 + s * ex - 0.45} cy={ey - 0.6} r=".5" fill="#fff" /></>}
            {(woman || girl) && !peace && L(`M${24 + s * (ex - 1.9)} ${ey - 1.5}q${s * 1.8} -1.3 ${s * 3.6} .1l${s * 0.9} -.7`, INK, 1)}
            {!woman && !girl && !elder && L(`M${24 + s * (ex - 1.8)} ${ey - 3.4}l${s * 3.6} ${big ? -0.5 : 0}`, INK, 1.2)}
            {elder && L(`M${24 + s * (ex + 2.6)} ${ey - 0.6}l${s * 1.2} -.5M${24 + s * (ex + 2.6)} ${ey + 0.8}l${s * 1.2} .4M${24 + s * 3.6} ${ey + 2.8}q${s * 1.4} 1.2 ${s * 1.1} 3`, shade(skin, -0.35), 0.7)}
            <ellipse cx={24 + s * (ex + 1.8)} cy={ey + 3.4} rx={girl ? 2.1 : 1.7} ry="1" fill="#f08a8a" opacity={woman || girl ? 0.55 : 0.3} />
          </g>
        ))}
        {glasses && <g fill="none" stroke={INK} strokeWidth=".9"><circle cx="20.2" cy={ey} r="3" /><circle cx="27.8" cy={ey} r="3" /><path d={`M23.2 ${ey - 0.2}h1.6`} /></g>}
        {woman || girl ? <path d={`M22.3 ${ey + 4.8}c.6 1.5 2.8 1.5 3.4 0z`} fill="#c4484f" stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
          : <path d={`M21.4 ${ey + 4.6}c.8 1.9 4.4 1.9 5.2 0z`} fill="#b8434a" stroke={INK} strokeWidth=".6" strokeLinejoin="round" />}
        {l.hat && HATS[l.hat]}
      </g>
    </g>
  )
}
