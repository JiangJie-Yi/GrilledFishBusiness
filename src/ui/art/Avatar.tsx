import type { Look, Role } from '@/data/staff'
import { featuresOf, TENUGUI, variantOf, WEAR, type CrewVariant, type Wear } from '@/data/crewLook'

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
 *
 * A woman's is drawn apart (Woman, item 1908, the owner's: 「我需要強化女性的特徵及美感…這樣比較好區分，男生不用動」): the first ones off the
 * figures had a man's brows, a red ball of a nose and a bowl-cut fringe, two thin locks all that told them. Shapes first, as they're seen at
 * 38 px and greyed when she's off; a man's isn't touched by any of it.
 *
 * The part-timers' (item 2029) the same heads in the shop's T-shirt, their green bandana spotted: a man's hair stands up at the crown where he slept on it, a woman's is up in a high tail,
 * seen past the side of her head (the cooks' and the stock keeper's is low, over the shoulder).
 */

// (item 1549: the manager's wisteria, a deputy's colour; item 2029: the part-timers' young leaves, 嫩葉綠)
const GROUND: Record<Role | 'owner', string> = { owner: '#c4442f', chef: '#e8b04a', sous: '#d9c27a', server: '#5a7a9a', cashier: '#7aa070', stock: '#a08a5c', manager: '#8a6aa0', part: '#9cc63f' }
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
type Face = { eye: 'bean' | 'almond'; brow: 'thick' | 'short' | 'stern'; mouth: number; freckles?: boolean; stubble?: boolean }
type ManVariant = 'chef' | 'manager' | 'server' | 'stock' | 'part'
const FACES: Record<ManVariant, Face> = {
  chef: { eye: 'almond', brow: 'thick', mouth: 1.9 },
  manager: { eye: 'almond', brow: 'thick', mouth: 1.9 },
  server: { eye: 'bean', brow: 'short', mouth: 2.2, freckles: true },
  stock: { eye: 'almond', brow: 'stern', mouth: 1.7, stubble: true },
  part: { eye: 'bean', brow: 'short', mouth: 2.2, freckles: true },
}
const BROWS: Record<Face['brow'], string> = { thick: 'M-1.8 .1Q-.2-.8 1.9 .3', short: 'M-1.3 .2Q0-.7 1.4 .3', stern: 'M-1.9-.3Q0-.5 1.9 .7' }

/** the crown's hair down to the brow, its fringe in shallow locks, up over the middle of the brow and down to the temples */
const CROWN = 'M11.7 20.2C10.7 12.6 15.8 8 24 8S37.3 12.6 36.3 20.2L35.2 18.8L34.2 19.4L32.5 17.6L31.1 18.2L29 16.9L27.4 17.5L25.5 16.4L24 17.1L22.5 16.4L20.6 17.5L19 16.9L16.9 18.2L15.5 17.6L13.8 19.4L12.8 18.8z'
/** the locks' partings over the crown, from the parting's top down to between the fringe's points */
const STRANDS = 'M24 9.200v6.600M21.600 9.400c-1.300 1.700-1.800 4-1.700 6.400M26.400 9.400c1.300 1.700 1.800 4 1.700 6.400M19 10.200c-2 2-2.800 4.200-2.800 6.800M29 10.200c2 2 2.800 4.200 2.800 6.800M16.400 11.800c-1.900 2-2.700 4.200-2.800 6.600M31.600 11.800c1.900 2 2.700 4.200 2.800 6.600'
/** short hair at the sides, down in front of the ears in two points */
const SIDES = 'M11.600 16.400c-.7 2.400-.7 4.600-.2 6.800l1.300-1.100.7 2 1-7.700zM36.400 16.400c.7 2.400.7 4.600.2 6.800l-1.300-1.100-.7 2-1-7.700z'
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

/**
 * (item 2029) A part-timer's: the shop's T-shirt, its short sleeves turned up once over bare arms, a towel round the neck with its ends down the front, the shop's fish on one side of the
 * chest and the beginner's card on the other (若葉, a young leaf in two halves), the short apron
 */
const Tee = ({ wear, skin, uid }: { wear: Wear; skin: string; uid: string }) => (
  <>
    <path d={SLEEVES} fill={skin} {...line} />
    <path d="M16.600 32.600C13.200 33.500 10.600 35 8.600 37.300l4.600 4.300 1.600-2.600zM31.400 32.600c3.400.9 6 2.400 8 4.700l-4.600 4.300-1.600-2.600z" fill={wear.coat} {...line} />
    <path d="M9.300 37.300l4 3.700M38.700 37.300l-4 3.700" stroke={shade(wear.coat, 0.5)} strokeWidth="1.300" strokeLinecap="round" fill="none" />
    <path d={BODY} fill={wear.coat} {...line} />
    <path d="M19 30.200c.2 3.300 2.200 5.100 5 5.100s4.800-1.800 5-5.100z" fill={skin} stroke={wear.collar} strokeWidth="1.500" />
    <g clipPath={`url(#${uid}w)`}><path d="M10 44.300h28V50H10z" fill="#1e3069" {...fine} /><path d="M11 44.500h26" stroke="#efe6d2" strokeWidth=".9" /></g>
    <path d="M31.900 38.300c1-1.200 2.500-1.300 3.300-.2l1.100-.9v2.200l-1.100-.8c-.8 1-2.300.9-3.300-.3z" fill="#fbf9f1" />
    <path d="M12.500 36.600h4.200v4.900h-4.200z" fill="#fbf9f1" {...fine} strokeWidth=".6" />
    <path d="M13.200 37.300l1.400 1v2.600l-1.400-1.100z" fill="#f0b429" /><path d="M16 37.300l-1.400 1v2.600l1.400-1.100z" fill="#2f9a54" />
    <path d="M17 30.800l3.300-.4.700 8.700-3.500.3zM31 30.800l-3.300-.4-.7 8.700 3.500.3z" fill={TENUGUI} {...fine} />
  </>
)
/** what each wears, on the body's shape */
function Clothes({ v, uid, skin }: { v: CrewVariant | 'owner'; uid: string; skin: string }) {
  const wear = v === 'owner' ? null : WEAR[v]
  if (wear?.tee) return <Tee wear={wear} skin={skin} uid={uid} />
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
      ) : wear?.clip ? (
        // (the stock keeper's towel round the neck, its ends down the front, and the clipboard held up between them)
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

/** (item 2029) the spots on a part-timer's bandana, along the band `y` down at its middle */
const Spots = ({ y }: { y: number }) => <g fill="#f4f0e2">{[-11.400, -8.200, -4.900, -1.650, 1.650, 4.900, 8.200, 11.400].map((x) => <circle key={x} cx={24 + x} cy={y + x * x * 0.0105} r=".62" />)}</g>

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
function Eye({ x, kind }: { x: number; kind: 'bean' | 'almond' }) {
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
    </g>
  )
}

/*
 * ---- a woman's (item 1908)
 * What tells her, from the furthest off: her hair round her face, wider than a man's and down past her jaw (a long lock curving in to the chin
 * at each side; the cooks' and the stock keeper's gathered low, its tail laid forward over a shoulder; the floor's, the till's and the
 * manager's up in a full bun under the red comb), narrow sloping shoulders; then the eyes, large, the lid's line thick and drawn out to a
 * wing, thin arched brows clear of them; full red lips with their bow; her chin drawn in, a hint of a nose, colour in her cheeks.
 */
const FACE_F = 'M24 9.600c7.300 0 12 4.800 12 11.100 0 4.200-2.300 7.300-5.700 9.500-2 1.300-4.300 2.200-6.300 2.200s-4.300-.9-6.300-2.200c-3.400-2.200-5.700-5.300-5.700-9.500 0-6.300 4.700-11.100 12-11.100z'
/** her hair behind her face, down to the nape at each side of it, none of it under her chin (it read as a beard, an older one's grey most); its
 * tail over the shoulder at the picture's right, and the cord round it */
const BACK_F = 'M11.600 17c-2.600 5.200-2.900 11-.7 15.800 1.900.9 3.900.8 5.500-.2 1.400-1.100 3.900-4 7.600-4s6.200 2.900 7.600 4c1.600 1 3.600 1.100 5.500.2 2.200-4.800 1.900-10.600-.7-15.800z'
const TAIL = 'M33.400 30.800c3.600-.4 6.300 2 6.800 5.700.5 3.600-.7 7.300-3.200 9.700-.2-1.200-.6-2-1.200-2.700-.4 1.300-1.200 2.400-2.300 3.200.5-3.600.1-6.300-1.100-9-1.100-2.500-1.200-5.300 1-6.900z'
/** (item 2029) a part-timer's tail, high: from its tie at the crown up and over, down past the side of her head */
const HIGH_TAIL = 'M27.500 8.600C28 4.700 31.700 2.500 35.400 4.300 40.600 6.800 43.200 13 41.900 19.600 41.400 22 40.300 24 38.700 25.400 39 23.300 38.700 21.700 38 20.400 37.800 22 37.200 23.200 36.100 24.200 36.900 18.700 35.600 13.700 32.400 11.400z'
/** the locks down each side of her face, curving in to the chin */
const LOCK_F = 'M13.400 15.200c-3.300 4.300-4.300 10.200-2.700 15.500.6 2 1.900 3.200 3.800 3.500-.9-1.400-1.200-2.800-1-4.300.4.900 1 1.500 1.900 1.800-1.300-4.900-.900-10.300 1.200-14.900z'
/** the crown: full, its fringe soft and swept to the picture's right, clear of the brows' outer ends */
const CROWN_W = 'M11.300 22.400C9.600 12.800 15 7.400 24 7.400S38.400 12.800 36.700 22.400C36 20.200 35 18.700 33.600 17.700 33.100 18.300 32.400 18.700 31.600 18.900 31.300 18 30.700 17.200 29.900 16.500 27.800 18 24.900 18.700 21.900 18.400 22.300 17.900 22.500 17.400 22.500 16.800 20.200 18.200 17.500 18.800 14.900 18.500 13.200 19.500 12 20.800 11.300 22.400z'
const STRANDS_W = 'M22.500 16.800c1.600-1.900 2.500-4.300 2.600-7.200M29.900 16.500c-.6-2.700-1.900-4.900-3.900-6.700M14.900 18.500c2.300-2.200 3.900-5 4.700-8.400M33.600 17.700c-.4-2.500-1.500-4.700-3.300-6.500'
/** her eye, its outer corner to the right: the white, the iris, the lid's line out to its wing */
const EYE_WHITE = 'M-2.350 .35C-1.700-2 1.200-2.450 2.350-.35 2.150 1.700 1.100 2.350-.05 2.350-1.250 2.350-2.050 1.600-2.350 .35z'
const LID = 'M-2.650 .5C-2-2.300 1-3.250 2.500-1.250 3.100-1.350 3.700-1.750 4.150-2.450 4.300-1 3.500 .15 2.450 .1 1.300-1.950-1.300-1.750-2.650 .5z'

function EyeF({ x, iris, calm }: { x: number; iris: string; calm: boolean }) {
  return (
    <g transform={`translate(${x} 22.200) scale(${x < 24 ? -1 : 1} 1)`}>
      <path d={EYE_WHITE} fill="#fff" />
      <ellipse cx="0" cy=".2" rx="1.650" ry="2" fill="#24140e" />
      <path d="M-1.250 1.100Q0 2.700 1.250 1.100 .9 2.200 0 2.200-.9 2.200-1.250 1.100z" fill={iris} />
      <circle cx={x < 24 ? -0.55 : 0.55} cy="-.55" r=".62" fill="#fff" />
      <circle cx={x < 24 ? 0.6 : -0.6} cy="1" r=".28" fill="#fff" opacity=".85" />
      {/* (a calm one's lid lower over it) */}
      <path d={LID} fill={INK} stroke={INK} strokeWidth=".3" strokeLinejoin="round" transform={calm ? 'translate(0 .45)' : undefined} />
      <path d="M1.900 1.750l.9.450" stroke={INK} strokeWidth=".5" strokeLinecap="round" />
    </g>
  )
}

function Woman({ v, own, old, uid }: { v: CrewVariant; own: ReturnType<typeof featuresOf>; old: boolean; uid: string }) {
  const { skin, hair, h } = own
  const head = WEAR[v].head, up = head === 'bun', calm = v === 'managerF', bandana = WEAR[v].bandana
  const dark = shade(hair, -0.42), sheen = shade(hair, 0.4), deep = shade(hair, -0.16)
  // (the red of her lips, by who she is; an older one's softer)
  const lips = old ? '#b8525a' : ['#d2404c', '#c8434a', '#d9525a'][h % 3]
  return (
    <>
      {/* (her shoulders narrower than a man's, sloping) */}
      <g transform="translate(2.900 1.200) scale(.88 .98)">
        <Clothes v={v} uid={uid} skin={skin} />
        <path d="M14 33c5 2.600 15 2.600 20 0l-1-3H15z" fill={INK} opacity=".16" clipPath={`url(#${uid}b)`} />
      </g>
      {!up && <>
        <path d={BACK_F} fill={deep} {...line} />
      </>}
      {!up && bandana && <>
        <path d={HIGH_TAIL} fill={hair} {...line} />
        <path d="M33.600 6.900c3.900 2.400 6 7 5.900 12.200M36.200 6.500c2.900 2.300 4.400 5.900 4.500 9.900" stroke={dark} strokeWidth=".6" fill="none" strokeLinecap="round" />
        <path d="M32.600 5.200q2.600-.1 4.500 1.900" stroke={sheen} strokeWidth=".9" fill="none" strokeLinecap="round" />
      </>}
      {!up && !bandana && <>
        <path d={TAIL} fill={hair} {...line} />
        <path d="M35.400 33.600c1.900 2.900 2.200 6.200 1.200 9.700M34 34.800c1.100 2.500 1.500 5 1.100 7.700" stroke={dark} strokeWidth=".6" fill="none" strokeLinecap="round" />
        <path d="M37.600 34.600c.8 1.300 1.100 2.700 1 4.200" stroke={sheen} strokeWidth=".9" fill="none" strokeLinecap="round" />
        <path d="M33.900 33.800l4-1.400 .9 2-4.100 1.500z" fill="#d23a2c" {...fine} />
      </>}
      {/* (up: a full bun behind the crown, a coil turned in it, the hair full at the nape) */}
      {up && <>
        <path d="M12 18c-1.900 4-2 8.400-.3 12.400h24.600c1.700-4 1.600-8.400-.3-12.400z" fill={deep} {...line} />
        <ellipse cx="24" cy="6.900" rx="7" ry="4.900" fill={hair} {...line} />
        <path d="M19.300 7.400c.6-2.300 3-3.500 5.500-3 2.200.4 3.500 1.900 3.100 3.500" stroke={dark} strokeWidth=".7" fill="none" strokeLinecap="round" />
        <path d="M19.200 4.700q1.400-1.200 3.200-1.500" stroke={sheen} strokeWidth=".9" fill="none" strokeLinecap="round" />
      </>}
      {/* (small ears, half under her hair) */}
      {[-1, 1].map((sd) => <path key={sd} d="M-1.200-2.200C.4-2.900 1.900-1.900 1.800-.2 1.700 1.200.9 2.500 0 2.500c-.7 0-1.100-.4-1.200-1z" transform={`translate(${24 + sd * 12.500} 23.200) scale(${sd} 1)`} fill={skin} {...line} strokeWidth=".9" />)}

      <path d={FACE_F} fill={skin} {...line} strokeWidth="1.150" />
      <g clipPath={`url(#${uid}h)`}>
        <path d="M14.600 13.200c-1.800 2-2.600 4.600-2.600 7.500 0 4.200 2.300 7.300 5.700 9.500 2 1.300 4.300 2.200 6.300 2.200.9 0 1.800-.2 2.700-.5-5.600-.4-10.200-3.800-11.700-9.400-.9-3.300-.8-6.400-.4-9.300z" fill={INK} opacity=".08" />
        <path d="M10 12h28v7.400c-8-2-20-2-28 0z" fill={INK} opacity=".12" />
      </g>
      {/* (the colour in her cheeks, soft-edged by a paler one round it) */}
      {[17, 31].map((x) => <g key={x} fill="#f0716e"><ellipse cx={x} cy="26" rx="2.700" ry="1.700" opacity=".22" /><ellipse cx={x} cy="26" rx="1.900" ry="1.150" opacity=".38" /></g>)}

      {/* her hair: the crown, then the locks over it at the sides, then what's on it */}
      {head === 'cap' ? <>
        <path d={LOCK_F} fill={hair} {...line} strokeWidth=".95" />
        <path d={LOCK_F} transform="matrix(-1 0 0 1 48 0)" fill={hair} {...line} strokeWidth=".95" />
        {/* (a little of her fringe from under the cap, swept aside) */}
        <path d="M14.600 17.200c3.200 1.900 7.300 2.100 10.600.6 2.400 1.400 5.500 1.500 8.200.1l-.3-2.300H14.900z" fill={hair} {...line} strokeWidth=".85" />
        <path d="M12 16.400C11.400 10.600 16.400 7.400 24 7.400s12.600 3.200 12 9c-7.600-1.900-16.400-1.900-24 0z" fill={TENUGUI} {...line} />
        <path d="M13.200 13.600c.8-2.400 2.700-3.900 5.300-4.800M27 9c2.500.5 4.700 1.700 6 3.500" stroke="#c9c0ac" strokeWidth=".7" strokeLinecap="round" fill="none" />
        <path d="M11.700 15c7.700-2 16.900-2 24.600 0 .4.700.4 1.400 0 2.100-7.700-2-16.900-2-24.600 0-.4-.7-.4-1.400 0-2.100z" fill="#fbf9f1" {...line} strokeWidth=".95" />
      </> : <>
        <path d={CROWN_W} fill={hair} {...line} />
        <path d={STRANDS_W} stroke={dark} strokeWidth=".6" fill="none" strokeLinecap="round" />
        <path d="M14.300 14.200q1.300-2.200 3.500-3.500M27.800 10.200q3.500.9 5.400 3.700" stroke={sheen} strokeWidth="1.100" strokeLinecap="round" fill="none" />
        <path d={LOCK_F} fill={hair} {...line} strokeWidth=".95" />
        <path d={LOCK_F} transform="matrix(-1 0 0 1 48 0)" fill={hair} {...line} strokeWidth=".95" />
        {up ? <>
          <path d="M16.900 10q7.100-3.900 14.200 0l-.9 2.300q-6.200-3.200-12.400 0z" fill="#c4281e" {...fine} />
          <path d="M18.800 9.900q5.200-2.500 10.400 0" stroke="#f0917e" strokeWidth=".6" fill="none" strokeLinecap="round" />
        </> : <>
          <path d="M10.800 13.700c8.600-2.200 17.800-2.200 26.400 0 .6.900.6 1.700.1 2.500-8.600-2.200-18-2.200-26.600 0-.5-.800-.5-1.600.1-2.500z" fill={bandana ?? TENUGUI} {...line} />
          {bandana ? <>
            <Spots y={13.350} />
            {/* (and the tie at the root of her tail) */}
            <g transform="translate(30 7.300) rotate(30)"><ellipse rx="3.200" ry="1.550" fill="#f0be32" {...fine} /><path d="M-1.100-1.300q.5 1.300 0 2.600M1.100-1.300q-.5 1.300 0 2.600" stroke="#b5851c" strokeWidth=".55" strokeLinecap="round" fill="none" /></g>
          </> : <path d="M14.500 13.600l1.200 1.800M19 12.700l1.100 1.900M24 12.400l1 2M29 12.700l.9 1.900M33.500 13.500l.8 1.800" stroke={INK} strokeWidth=".5" opacity=".45" />}
        </>}
      </>}
      <path d="M12.300 19.200c-1.100 3.600-1.200 7.300-.3 10.900M35.700 19.200c1.100 3.600 1.200 7.300.3 10.900" stroke={dark} strokeWidth=".6" fill="none" strokeLinecap="round" />
      <path d="M13.800 17.800c-.6 1.500-1 3.100-1.200 4.700M34.200 17.800c.6 1.500 1 3.100 1.200 4.700" stroke={sheen} strokeWidth=".7" fill="none" strokeLinecap="round" />

      {[19.100, 28.900].map((x) => <path key={x} d="M-1.900 .5Q.2-1.200 2.500 .3" transform={`translate(${x} 19) scale(${x < 24 ? -1 : 1} 1)`} stroke={old ? shade(hair, -0.4) : deep} strokeWidth=".8" strokeLinecap="round" fill="none" />)}
      <EyeF x={19.100} iris="#a5663c" calm={calm} />
      <EyeF x={28.900} iris="#a5663c" calm={calm} />
      {old && <path d="M14.700 24.300l-.9.500M33.300 24.300l.9.500M20.300 30.300l-.500-.6M27.700 30.300l.500-.6" stroke={INK} strokeWidth=".5" strokeLinecap="round" opacity=".55" />}
      {own.glasses && (
        // (hers rounder and finer than a man's, the lashes past the rim)
        <g fill="none" stroke="#5a2a26" strokeWidth=".8">
          <circle cx="19.100" cy="22.500" r="3.700" fill="#fff" fillOpacity=".12" /><circle cx="28.900" cy="22.500" r="3.700" fill="#fff" fillOpacity=".12" />
          <path d="M22.800 22q1.200-.7 2.400 0M15.400 21.900l-2-.4M32.600 21.900l2-.4" />
        </g>
      )}
      <path d="M23.500 25.700q.55.45 1.100 0" stroke={shade(skin, -0.38)} strokeWidth=".75" strokeLinecap="round" fill="none" />
      {/* (her lips: the bow over, the fuller one under and its light) */}
      <path d="M21.900 28.300C22.600 27.650 23.300 27.350 24 27.800 24.700 27.350 25.400 27.650 26.100 28.300 25.500 29.500 24.800 29.950 24 29.950 23.200 29.950 22.500 29.500 21.900 28.300z" fill={lips} stroke={shade(lips, -0.45)} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M22 28.350q1.050.35 2 .1.950.25 2-.1" stroke={shade(lips, -0.5)} strokeWidth=".45" fill="none" strokeLinecap="round" />
      <path d="M23.350 29.200q.65.3 1.300 0" stroke="#ffd0c8" strokeWidth=".5" fill="none" strokeLinecap="round" />
      {v === 'chefF' && <circle cx="27.700" cy="29.400" r=".42" fill={INK} />}
    </>
  )
}

export function Avatar({ id, look, role, size = 44 }: { id: string; look: Look; role: Role | 'owner'; size?: number }) {
  const own = featuresOf(id, look)
  const uid = `av${own.h.toString(36)}${role}`
  const owner = role === 'owner'
  const v: CrewVariant | 'owner' = owner ? 'owner' : variantOf(role, look.female)
  const head = v === 'owner' ? 'owner' : WEAR[v].head, bandana = v === 'owner' ? undefined : WEAR[v].bandana
  const woman = !owner && look.female
  const face = v === 'owner' || woman ? null : FACES[v as ManVariant]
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
        <clipPath id={`${uid}h`}><path d={woman ? FACE_F : HEAD} /></clipPath>
      </defs>
      <circle cx="24" cy="24" r="23" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.500" />
      <g clipPath={`url(#${uid}c)`}>
        {woman ? <Woman v={v as CrewVariant} own={own} old={old} uid={uid} /> : <>
        <Clothes v={v} uid={uid} skin={skin} />
        {/* (the head's shade on the chest) */}
        <path d="M14 33c5 2.600 15 2.600 20 0l-1-3H15z" fill={INK} opacity=".16" clipPath={`url(#${uid}b)`} />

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
        <ellipse cx="17.200" cy="25" rx={1.800} ry="1.200" fill="#ea7f6c" opacity={owner ? 0.35 : 0.42} />
        <ellipse cx="30.800" cy="25" rx={1.800} ry="1.200" fill="#ea7f6c" opacity={owner ? 0.35 : 0.42} />
        {face?.freckles && <g fill={shade(skin, -0.34)}>{[[16, 24.700], [17.300, 24.200], [18.500, 24.900], [29.500, 24.900], [30.700, 24.200], [32, 24.700]].map(([x, y]) => <circle key={x} cx={x} cy={y} r=".38" />)}</g>}
        {face?.stubble && (
          <path d="M19.300 27.200l.4.400M20.400 28.600l.4.400M22 29.600l.4.400M24 30l.3.500M26 29.500l.3.500M27.600 28.500l.3.500M28.600 27.200l.3.400M23 28.500l.3.400M25 28.500l.3.400" stroke="#5f5048" strokeWidth=".6" strokeLinecap="round" opacity=".75" />
        )}

        {/* the sides' hair, then what's on the head over it */}
        <path d={SIDES} fill={hair} {...line} strokeWidth=".9" />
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
          {/* (item 2029: a part-timer's stands up where he slept on it) */}
          {bandana && <path d="M22.300 8.800c-1.100-1.800-1.200-3.600-.3-5.300.5 1.100 1.200 1.700 2 2 .3-1.700 1.500-3 3.400-3.500-.6 1.300-.5 2.300.1 3 1.100-.5 2.200-.5 3.300.1-1.700.7-2.800 2-3.100 3.900z" fill={hair} {...line} strokeWidth=".95" />}
          <Hair d={CROWN} hair={hair} />
          <path d="M10.600 15.300c8.700-2.200 18.100-2.200 26.800 0 .6.900.6 1.800.1 2.700-8.700-2.200-18.300-2.200-27 0-.5-.9-.5-1.800.1-2.700z" fill={bandana ?? TENUGUI} {...line} />
          {bandana ? <Spots y={14.950} /> : <path d="M14.500 15.200l1.200 1.900M19 14.300l1.100 2M24 14l1 2.100M29 14.300l.9 2M33.500 15.100l.8 1.900" stroke={INK} strokeWidth=".5" opacity=".45" />}
        </> : <Hair d={CROWN} hair={hair} />}

        {/* brows, eyes, glasses */}
        {[19.300, 28.700].map((x) => (
          <path key={x} d={owner ? 'M-2.100 .6Q-.2-1 2.100 .1' : BROWS[face!.brow]} transform={`translate(${x} ${owner ? 18.900 : 18.700}) scale(${x < 24 ? -1 : 1} 1)`}
            stroke={browC} strokeWidth={owner ? 1.500 : 1.200} strokeLinecap="round" fill="none" />
        ))}
        <Eye x={19.400} kind={face?.eye ?? 'almond'} />
        <Eye x={28.600} kind={face?.eye ?? 'almond'} />
        {(owner || own.glasses) && <Glasses />}

        {owner ? <>
          {/* (the lines at his eyes' corners; his smile under a moustache of two wings, their tips curled up; the big round nose over it) */}
          <path d="M22 28.700q2 1.500 4 0" stroke={INK} strokeWidth="1.100" fill="none" strokeLinecap="round" />
          <path d="M24 26.200c-1.400-.9-2.900-.4-3.900.1-1.100.5-2.200.3-2.900-.9-.4 2.100.8 3.500 2.700 3.500 1.800 0 3.300-.9 4.100-2 .8 1.100 2.300 2 4.100 2 1.900 0 3.100-1.400 2.700-3.500-.7 1.200-1.800 1.400-2.900.9-1-.5-2.500-1-3.900-.1z" fill="#5a3a2a" {...line} strokeWidth=".9" />
          <circle cx="24" cy="24.200" r="2.100" fill="#e0865a" {...line} strokeWidth=".95" />
          <circle cx="24.700" cy="23.500" r=".55" fill="#f6b993" />
        </> : <>
          {/* (a small round nose, a little rosy; at rest a light smile) */}
          <circle cx="24" cy="23.900" r="1.250" fill="#eda088" stroke="#c07a60" strokeWidth=".5" />
          <path d={`M${24 - face!.mouth} 27q${face!.mouth} 1.900 ${face!.mouth * 2} 0`} stroke={INK} strokeWidth="1.100" fill="none" strokeLinecap="round" />
        </>}
        </>}
      </g>
    </svg>
  )
}
