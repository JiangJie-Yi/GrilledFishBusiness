import type { Look, Role } from '@/data/staff'
import { featuresOf, TENUGUI, variantOf, WEAR, type CrewVariant } from '@/data/crewLook'

/*
 * A worker's picture (大頭貼), drawn rather than photographed, in the same hand-inked style as the rest: the same person their figure in the
 * shop is (item 321, the owner's: 「員工的SVG 大頭 需與 模型一致，要好好規劃」; item 1860, his 「員工的 SVG icon 要真的符合3D模型，髮片可以畫出來，
 * 老闆的就依照3D模型重畫」: all of it drawn again over pictures of the figures from the front). As they're made (blender/boss.py): a big round
 * head set straight down on a plump body, no neck, round ears low at its sides; the hair in its locks, their fringe's and their sides' points
 * cut as the models' are. What each wears and their own skin, hair and glasses come from the one list the figures are drawn from too
 * (data/crewLook); the face each place's own (FACES, scene/people/faceSheet's designs). The ground is the role's colour, lit from the top.
 *
 * Measured off the figures: a head 145 of their picture's units across to 25 here; its middle at 24, 20.6; the eyes ±4.6 at 21.2, the nose at
 * 23.8, the mouth at 26.4, the chin at 32. Flat colours in two tones, light from the upper right, an ink line round each shape.
 */

// (item 1549: the manager's wisteria, a deputy's colour)
const GROUND: Record<Role | 'owner', string> = { owner: '#c4442f', chef: '#e8b04a', sous: '#d9c27a', server: '#5a7a9a', cashier: '#7aa070', stock: '#a08a5c', manager: '#8a6aa0' }
const INK = '#3b2a20'
/** a colour a little lighter (k > 0) or darker (k < 0) */
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`
}
/** ink round a shape: the outer shapes', and the finer ones' */
const line = { stroke: INK, strokeWidth: 1.1, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const fine = { stroke: INK, strokeWidth: 0.8, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** the plump body, and its short round sleeves out at the sides */
const BODY = 'M18.6 31.2C14.4 32.6 12.2 37 11.8 49h24.4c-.4-12-2.6-16.4-6.8-17.8z'
const SLEEVES = 'M16.6 32.6C11.6 34 7.4 37.6 5.6 41.6c.4 2.4 2.8 4.2 5.4 4.4l2.6-3.6zM31.4 32.6c5 1.4 9.2 5 11 9-.4 2.4-2.8 4.2-5.4 4.4l-2.6-3.6z'
/** the head, a little wider than it's high, its chin broad */
const HEAD = 'M24 9.4c7.4 0 12.4 5 12.4 11.4 0 6.6-5 11.4-12.4 11.4s-12.4-4.8-12.4-11.4C11.6 14.4 16.6 9.4 24 9.4z'
/** the shade down the head's far side */
const HEAD_SHADE = 'M14.6 13.2c-2 2-3 4.6-3 7.6 0 6.6 5 11.4 12.4 11.4 1.8 0 3.4-.3 4.9-.8-7.600.4-13.300-3.400-14.600-9.200-.7-3.200-.6-6.300.3-9z'

/** each place's face (scene/people/faceSheet's LOOKS, as StaffFigure's CREW_LOOK gives them out) */
type Face = { eye: 'bean' | 'almond'; brow: 'thick' | 'short' | 'stern' | 'thin'; mouth: number; lips?: string; freckles?: boolean; mole?: boolean; stubble?: boolean; rosy?: boolean }
const FACES: Record<CrewVariant, Face> = {
  chef: { eye: 'almond', brow: 'thick', mouth: 1.9 },
  manager: { eye: 'almond', brow: 'thick', mouth: 1.9 },
  server: { eye: 'bean', brow: 'short', mouth: 2.2, freckles: true },
  stock: { eye: 'almond', brow: 'stern', mouth: 1.7, stubble: true },
  chefF: { eye: 'almond', brow: 'thin', mouth: 1.7, lips: '#c4524a', mole: true },
  serverF: { eye: 'bean', brow: 'short', mouth: 1.6, lips: '#b8483e', freckles: true },
  managerF: { eye: 'bean', brow: 'thin', mouth: 1.6, lips: '#b8483e', rosy: true },
}
const BROWS: Record<Face['brow'], string> = { thick: 'M-1.8 .1Q-.2-.8 1.9 .3', short: 'M-1.3 .2Q0-.7 1.4 .3', stern: 'M-1.9-.3Q0-.5 1.9 .7', thin: 'M-1.9 .6Q0-1.1 2 .2' }

/** the crown's hair down to the brow, its fringe in shallow locks, up over the middle of the brow and down to the temples: a man's, a woman's (lower) */
const CROWN = 'M11.7 20.2C10.7 12.6 15.8 8 24 8S37.3 12.6 36.3 20.2L35.2 18.8L34.2 19.4L32.5 17.6L31.1 18.2L29 16.9L27.4 17.5L25.5 16.4L24 17.1L22.5 16.4L20.6 17.5L19 16.9L16.9 18.2L15.5 17.6L13.8 19.4L12.8 18.8z'
const CROWN_F = 'M11.5 23C10.5 13 15.8 8 24 8S37.5 13 36.5 23L35.1 21L34 21.6L32.4 19.2L30.8 19.7L28.8 18.1L27.1 18.7L25.4 17.6L24 18.3L22.6 17.6L20.9 18.7L19.2 18.1L17.2 19.7L15.6 19.2L14 21.6L12.9 21z'
/** the locks' partings over the crown, from the parting's top down to between the fringe's points */
const STRANDS = 'M24 9.200v6.600M21.600 9.400c-1.300 1.700-1.800 4-1.700 6.400M26.400 9.400c1.300 1.700 1.800 4 1.700 6.400M19 10.200c-2 2-2.800 4.200-2.800 6.800M29 10.200c2 2 2.800 4.200 2.800 6.800M16.400 11.800c-1.900 2-2.700 4.200-2.800 6.600M31.600 11.800c1.900 2 2.700 4.200 2.800 6.600'
/** short hair at the sides, down in front of the ears in two points; a woman's long lock down in front of each */
const SIDES = 'M11.600 16.400c-.7 2.400-.7 4.600-.2 6.800l1.300-1.100.7 2 1-7.700zM36.400 16.400c.7 2.400.7 4.600.2 6.800l-1.300-1.100-.7 2-1-7.700z'
const LOCKS = 'M12.200 16c-1.900 3.400-2.100 7.600-.6 11.900.5 1.200 1.500 1.300 1.900.2l.4-1.400c-.5-3.400-.2-6.700 1.200-10.700zM35.800 16c1.900 3.400 2.100 7.600.6 11.900-.5 1.200-1.500 1.300-1.900.2l-.4-1.400c.5-3.400.2-6.700-1.200-10.700z'
/** the pale fish pressed on the owner's tenugui, its nose to the picture's right */
const FISH = 'M18.800 12.600c2-2.100 5.400-2.700 8-1.700 1.200.4 2.200 1 2.900 1.700-.8.9-1.900 1.600-3.200 1.900-2.600.7-5.700.1-7.700-1.500l-2.700 1.600c.5-1.300.4-2.700-.2-4z'

const Hair = ({ d, hair, strands = true }: { d: string; hair: string; strands?: boolean }) => (
  <>
    <path d={d} fill={hair} {...line} />
    {strands && <>
      <path d={STRANDS} stroke={shade(hair, -0.42)} strokeWidth=".6" fill="none" strokeLinecap="round" />
      {/* (the sheen across the locks, a lighter tone of its own, broken at the partings) */}
      <path d="M15.200 14.200l1.500-1.700M18.300 11.700l2-.8M27 10.700l2 .6M30.800 12.300l1.700 1.600" stroke={shade(hair, 0.38)} strokeWidth="1" strokeLinecap="round" fill="none" />
    </>}
  </>
)

/** what each wears, on the body's shape */
function Clothes({ v, uid }: { v: CrewVariant | 'owner'; uid: string }) {
  const wear = v === 'owner' ? null : WEAR[v]
  const coat = wear ? wear.coat : '#f7f3ea', collar = wear ? wear.collar : '#d8cfbd', neck = wear ? wear.neck : '#2d4592'
  const cook = v === 'owner' || v === 'chef' || v === 'chefF'
  return (
    <>
      <path d={SLEEVES} fill={coat} {...line} />
      <path d={BODY} fill={coat} {...line} />
      <g clipPath={`url(#${uid}b)`}>
        {wear?.grid && (
          // (the samue's woven strokes, slanting this way and that in patches)
          <path d="M7 40l3-2.500M8.500 42.500l3-2.500M12.500 36l2.400 2M12 38.800l2.400 2M16.500 34l-2 2.400M13.500 44l3-2.300M15 46.500l3-2.300M27 41.500l2.600 2M26 44l2.600 2M31.500 37l-2.600 2.200M33 39.500l-2.600 2.200M34 43l2.600 2M34.500 35.500l2.600 2M38.500 38l2.600 2.200M37.500 41l2.600 2.200M20 44.500l2.400 1.800"
            stroke="#b9c4e4" strokeWidth=".9" strokeLinecap="round" opacity=".8" />
        )}
        {wear?.flowers && (
          // (the kimono's linked rings (七宝), pale on the plum)
          <g fill="none" stroke="#f0d9c8" strokeWidth=".7" opacity=".75">
            {[[8, 38], [14, 36], [34, 36], [40, 38], [11, 42.500], [17.500, 41], [30.500, 41], [37, 42.500]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.600" />)}
          </g>
        )}
        {wear?.stripes && <path d="M9 36v12M12.500 33v15M16 32v16M19.500 31v17M28.500 31v17M32 32v16M35.500 33v15M39 36v12" stroke={wear.stripes} strokeWidth=".7" opacity=".8" />}
      </g>
      {/* the under-collar at the throat, then the collar's wide bands crossed left over right (the long one, on top, from the picture's right:
          item 1432) */}
      <path d="M19.800 31h8.400L24 37z" fill={neck} {...fine} />
      <path d="M18 30.600l2.700-.6 4.600 6-2.200 2.300z" fill={collar} {...fine} />
      <path d="M30 30.600l-2.700-.6L14.400 42.700l1.900 2.700z" fill={collar} {...fine} />
      {/* the belt: an obi, or the apron's top and its cord */}
      {wear?.obi ? (
        <g clipPath={`url(#${uid}w)`}><path d="M10 42.800h28V49H10z" fill={wear.obi} {...fine} /><path d="M11 45.600h26" stroke="#c4442f" strokeWidth="1" /></g>
      ) : v === 'stock' ? (
        // (his towel round his neck, its ends down his front, and his clipboard held up between them)
        <><path d="M17.200 30.800l3.200-.3 1 10.300-3.400.2zM30.800 30.800l-3.200-.3-1 10.300 3.400.2z" fill={TENUGUI} {...fine} />
          <path d="M20.300 40.800h7.400V48h-7.400z" fill="#c9a066" {...fine} /><path d="M22.600 40.200h2.800v1.500h-2.800z" fill="#8f8f8f" stroke={INK} strokeWidth=".6" /></>
      ) : (
        <g clipPath={`url(#${uid}w)`}><path d="M10 44.300h28V50H10z" fill={v === 'server' ? '#3a2a22' : '#1e3069'} {...fine} />
          {wear?.kaku && v === 'managerF' && <path d="M11.600 41.800h24.800v2.500H11.600z" fill={wear.kaku} {...fine} />}
          <path d="M11 44.500h26" stroke="#efe6d2" strokeWidth=".9" /></g>
      )}
      {v === 'owner' && <>
        {/* (his navy cuffs, and the little gold fish pinned to his chest) */}
        <path d="M5.800 42c1 1.900 2.900 3.200 5.200 3.400M42.200 42c-1 1.900-2.900 3.200-5.200 3.400" stroke="#2d4592" strokeWidth="1.500" fill="none" strokeLinecap="round" />
        <path d="M29.600 37.600c1-1 2.600-1 3.500 0l1.400-.9v2l-1.400-.9c-.9 1-2.500.9-3.500-.2z" fill="#e2a83a" stroke={INK} strokeWidth=".5" />
      </>}
      {cook && v !== 'owner' && <path d="M29.600 38.600h4v3.600h-4zM31 37.400v2M32.400 37.600v1.800" fill="none" stroke={INK} strokeWidth=".55" opacity=".7" />}
    </>
  )
}

/** the ink round of a pair of glasses, squarish, thick-rimmed; the arms back to the ears */
const Glasses = () => (
  <g fill="none" stroke="#2a201c" strokeWidth="1.050">
    <path d="M12 20.400l4-.2M36 20.400l-4-.2" strokeWidth=".9" />
    <rect x="16.100" y="18.100" width="6.600" height="6.200" rx="2.100" fill="#fff" fillOpacity=".1" />
    <rect x="25.300" y="18.100" width="6.600" height="6.200" rx="2.100" fill="#fff" fillOpacity=".1" />
    <path d="M22.700 20.700q1.300-.7 2.600 0" />
  </g>
)

/** an eye at `x`: a dark bean with a tiny light, or an almond with its white under a thick lid */
function Eye({ x, kind, lash }: { x: number; kind: 'bean' | 'almond'; lash: boolean }) {
  const o = x < 24 ? -1 : 1 // (the outer corner's side)
  return (
    <g transform={`translate(${x} 21.200) scale(${o} 1)`}>
      {kind === 'bean' ? <>
        <ellipse rx="1.350" ry="1.750" fill="#24180f" />
        <circle cx=".45" cy="-.7" r=".5" fill="#fff" />
      </> : <>
        <path d="M-1.900 .1C-1-1.900 1-1.900 1.900 .1 1 1.700-1 1.700-1.900 .1z" fill="#fff" />
        <circle cy=".05" r="1.250" fill="#24180f" />
        <circle cx=".45" cy="-.4" r=".42" fill="#fff" />
        <path d="M-2 .1C-1-1.900 1-1.900 2 .2" fill="none" stroke={INK} strokeWidth=".95" strokeLinecap="round" />
      </>}
      {lash && <path d="M1.300-1.200l1.400-1.100M1.800-.2l1.500-.7" stroke={INK} strokeWidth=".85" strokeLinecap="round" />}
    </g>
  )
}

export function Avatar({ id, look, role, size = 44 }: { id: string; look: Look; role: Role | 'owner'; size?: number }) {
  const own = featuresOf(id, look)
  const uid = `av${own.h.toString(36)}${role}`
  const owner = role === 'owner'
  const v: CrewVariant | 'owner' = owner ? 'owner' : variantOf(role, look.female)
  const head = v === 'owner' ? 'owner' : WEAR[v].head
  const face = v === 'owner' ? null : FACES[v]
  // (a woman's figure: the stock keeper's is one for both)
  const female = !!face?.lips
  const skin = owner ? '#dc9f6c' : own.skin, hair = owner ? '#5a3a2a' : own.hair
  const ground = GROUND[role], old = look.age === 'old'
  const browC = owner ? '#3a2418' : old ? shade(hair, -0.35) : shade(hair, -0.2)
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}g`} cx="50%" cy="28%" r="75%">
          <stop offset="0" stopColor={shade(ground, 0.35)} />
          <stop offset="1" stopColor={shade(ground, -0.12)} />
        </radialGradient>
        <clipPath id={`${uid}c`}><circle cx="24" cy="24" r="22.200" /></clipPath>
        <clipPath id={`${uid}b`}><path d={`${BODY}${SLEEVES}`} /></clipPath>
        <clipPath id={`${uid}w`}><path d={BODY} /></clipPath>
        <clipPath id={`${uid}h`}><path d={HEAD} /></clipPath>
      </defs>
      <circle cx="24" cy="24" r="23" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.500" />
      <g clipPath={`url(#${uid}c)`}>
        <Clothes v={v} uid={uid} />
        {/* (the head's shade on the chest) */}
        <path d="M14 33c5 2.600 15 2.600 20 0l-1-3H15z" fill={INK} opacity=".16" clipPath={`url(#${uid}b)`} />

        {/* her bun, up behind the crown, the lacquered comb across it */}
        {head === 'bun' && <>
          <ellipse cx="24" cy="7.200" rx="5.800" ry="4.200" fill={hair} {...line} />
          <path d="M20.600 6.400q3.400-2.700 6.800 0M21.400 8.200q2.600-1.700 5.200 0" stroke={shade(hair, -0.42)} strokeWidth=".6" fill="none" strokeLinecap="round" />
        </>}

        {/* ears, their bowls rosier */}
        {[-1, 1].map((sd) => (
          <g key={sd} transform={`translate(${24 + sd * 12.700} 22.400) scale(${sd} 1)`}>
            <path d="M-1.400-2.600C.4-3.400 2.300-2.200 2.200-.2 2.100 1.400 1.100 3 0 3c-.8 0-1.300-.5-1.400-1.200z" fill={skin} {...line} strokeWidth="1" />
            <path d="M-.2-1.400C.8-1.600 1.300-.8 1.100.2.900 1 .5 1.500 0 1.500z" fill={owner ? '#c97f55' : shade(skin, -0.16)} />
          </g>
        ))}

        <path d={HEAD} fill={skin} {...line} strokeWidth="1.250" />
        <g clipPath={`url(#${uid}h)`}>
          <path d={HEAD_SHADE} fill={INK} opacity=".1" />
          {/* (the shade of what's on the head, along the brow) */}
          <path d="M10 12h28v6.300c-8-2.300-20-2.300-28 0z" fill={INK} opacity=".13" />
        </g>

        {/* cheeks */}
        <ellipse cx="17.200" cy="25" rx={face?.rosy ? 2.100 : 1.800} ry="1.200" fill="#ea7f6c" opacity={owner ? 0.35 : 0.42} />
        <ellipse cx="30.800" cy="25" rx={face?.rosy ? 2.100 : 1.800} ry="1.200" fill="#ea7f6c" opacity={owner ? 0.35 : 0.42} />
        {face?.freckles && <g fill={shade(skin, -0.34)}>{[[16, 24.700], [17.300, 24.200], [18.500, 24.900], [29.500, 24.900], [30.700, 24.200], [32, 24.700]].map(([x, y]) => <circle key={x} cx={x} cy={y} r=".38" />)}</g>}
        {face?.stubble && !look.female && (
          <path d="M19.300 27.200l.4.400M20.400 28.600l.4.400M22 29.600l.4.400M24 30l.3.500M26 29.500l.3.500M27.600 28.500l.3.500M28.600 27.200l.3.400M23 28.500l.3.400M25 28.500l.3.400" stroke="#5f5048" strokeWidth=".6" strokeLinecap="round" opacity=".75" />
        )}

        {/* the sides' hair, then what's on the head over it */}
        {female ? <><path d={LOCKS} fill={hair} {...line} strokeWidth=".95" /><path d="M12.400 19.400c-.7 2.400-.6 5 .1 7.400M35.600 19.400c.7 2.400.6 5-.1 7.400" stroke={shade(hair, -0.42)} strokeWidth=".6" fill="none" strokeLinecap="round" /></>
          : <path d={SIDES} fill={hair} {...line} strokeWidth=".9" />}
        {head === 'owner' ? <>
          {/* the owner's: an indigo tenugui over his crown, the white fish pressed on its front, its edge a band folded round his brow, wider
              than his head */}
          <path d="M12 17C11.600 11.400 16.600 7.600 24 7.600S36.400 11.400 36 17z" fill="#2d4592" {...line} />
          <path d="M14 14c.7-2.600 2.700-4.300 5.400-5.200" stroke="#6b82c8" strokeWidth="1" strokeLinecap="round" fill="none" />
          <path d={FISH} fill="#f4efe2" stroke="#26345f" strokeWidth=".5" strokeLinejoin="round" />
          <circle cx="27.800" cy="12" r=".5" fill="#26345f" />
          <path d="M26 11.200c-.5.900-.5 1.900 0 2.700" stroke="#26345f" strokeWidth=".45" fill="none" />
          <path d="M10.800 15.700c8.500-2.100 17.900-2.100 26.400 0 .7.900.7 2 .1 2.900-8.500-2.100-18.100-2.100-26.600 0-.6-.9-.6-2 .1-2.900z" fill="#263b7e" {...line} />
          <path d="M11.300 17.100c8.300-2 17.100-2 25.400 0" stroke="#5a70b4" strokeWidth=".6" fill="none" />
        </> : head === 'cap' ? <>
          {/* the cook's white tenugui cap, drawn down to the brows, its edge rolled */}
          <path d="M12 17.200C11.400 11.200 16.400 7.800 24 7.800s12.600 3.400 12 9.400c-7.600-1.900-16.400-1.900-24 0z" fill={TENUGUI} {...line} />
          <path d="M13.200 14.300c.8-2.500 2.700-4 5.300-4.900M27 9.400c2.500.5 4.700 1.700 6 3.600" stroke="#c9c0ac" strokeWidth=".7" strokeLinecap="round" fill="none" />
          <path d="M11.700 15.800c7.700-2 16.900-2 24.600 0 .4.700.4 1.500 0 2.200-7.700-2-16.900-2-24.600 0-.4-.7-.4-1.500 0-2.200z" fill="#fbf9f1" {...line} strokeWidth=".95" />
        </> : head === 'band' ? <>
          {/* the crown's hair, the white hachimaki round it over the brow, out past the head; a server's one lock standing up */}
          {v === 'server' && <path d="M23.400 8.600c-.6-2.300.2-4.300 2.300-5.400-.3 1.300 0 2.200.8 2.900-.9.500-1.400 1.300-1.300 2.500z" fill={hair} {...line} strokeWidth=".95" />}
          <Hair d={CROWN} hair={hair} />
          <path d="M10.600 15.300c8.700-2.200 18.100-2.200 26.800 0 .6.900.6 1.800.1 2.700-8.700-2.200-18.300-2.200-27 0-.5-.9-.5-1.800.1-2.700z" fill={TENUGUI} {...line} />
          <path d="M14.500 15.200l1.200 1.900M19 14.300l1.100 2M24 14l1 2.100M29 14.300l.9 2M33.500 15.100l.8 1.900" stroke={INK} strokeWidth=".5" opacity=".45" />
        </> : head === 'bun' ? <>
          <Hair d={CROWN_F} hair={hair} />
          <path d="M18.200 9.700q5.800-3 11.600 0l-.6 1.800q-5.200-2.500-10.400 0z" fill="#b8261c" {...fine} />
          <path d="M19.700 9.400q4.300-1.900 8.600 0" stroke="#e4806e" strokeWidth=".5" fill="none" />
        </> : <Hair d={CROWN} hair={hair} />}

        {/* brows, eyes, glasses */}
        {[19.300, 28.700].map((x) => (
          <path key={x} d={owner ? 'M-2.100 .6Q-.2-1 2.100 .1' : BROWS[face!.brow]} transform={`translate(${x} ${owner ? 18.900 : 18.700}) scale(${x < 24 ? -1 : 1} 1)`}
            stroke={browC} strokeWidth={owner ? 1.500 : face!.brow === 'thin' ? 0.75 : female ? 0.95 : 1.200} strokeLinecap="round" fill="none" />
        ))}
        <Eye x={19.400} kind={face?.eye ?? 'almond'} lash={female} />
        <Eye x={28.600} kind={face?.eye ?? 'almond'} lash={female} />
        {(owner || own.glasses) && <Glasses />}

        {owner ? <>
          {/* (the lines at his eyes' corners; his smile under a moustache of two wings, their tips curled up; the big round nose over it) */}
          <path d="M22 28.700q2 1.500 4 0" stroke={INK} strokeWidth="1.100" fill="none" strokeLinecap="round" />
          <path d="M24 26.200c-1.400-.9-2.900-.4-3.900.1-1.100.5-2.200.3-2.900-.9-.4 2.100.8 3.500 2.700 3.500 1.800 0 3.300-.9 4.100-2 .8 1.100 2.300 2 4.100 2 1.900 0 3.100-1.400 2.700-3.500-.7 1.200-1.800 1.400-2.900.9-1-.5-2.500-1-3.900-.1z" fill="#5a3a2a" {...line} strokeWidth=".9" />
          <circle cx="24" cy="24.200" r="2.100" fill="#e0865a" {...line} strokeWidth=".95" />
          <circle cx="24.700" cy="23.500" r=".55" fill="#f6b993" />
        </> : <>
          {/* (a small round nose, a little rosy; at rest a light smile, a woman's lips red) */}
          <circle cx="24" cy="23.900" r="1.250" fill="#eda088" stroke="#c07a60" strokeWidth=".5" />
          {face!.lips ? <path d={`M${24 - face!.mouth} 27q${face!.mouth * 0.6}-.9 ${face!.mouth}-.3 ${face!.mouth * 0.4}-.6 ${face!.mouth} .3-${face!.mouth} 2.100-${face!.mouth * 2} 0z`} fill={face!.lips} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
            : <path d={`M${24 - face!.mouth} 27q${face!.mouth} 1.900 ${face!.mouth * 2} 0`} stroke={INK} strokeWidth="1.100" fill="none" strokeLinecap="round" />}
          {face!.mole && <circle cx="27.600" cy="28.300" r=".5" fill={INK} />}
        </>}
      </g>
    </svg>
  )
}
