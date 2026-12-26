import * as THREE from 'three'
import { FACE_FORMS, far, tense, type FaceForm } from '@/data/moodActs'
import { PAINTER } from './tension'

/**
 * Every face in the shop, painted (the owner's, 2026-11-09: Overcooked's simple cartoon way, not the big glossy anime eyes there were):
 * small solid dark bean eyes with one tiny white dot, closed into arcs ^ ^ when happy, a little lidded at work, rounder in a fright; thick
 * rounded brows that carry the mood (pressed in at work, lifted in a fright, drooped when sad); a mouth of a line or two (a short curve,
 * a small O, a little open D when it tastes good); a faint apricot blush; a nose and the owner's moustache left as shapes. Painted in degrees round the head (az across, el up from the eyes' line's
 * middle) so one painter draws them all: the owner's and the staff's face patch (blender/boss.py: a sheet of four by two, the patch's UVs
 * slid from one frame to the next) and the customers' strips of eight (blender/folk.py's order, slid by their material).
 */
// (item 368, the owner's 「人物表情實在很僵硬」: eight more, the in-betweens and the moods: eyes half shut (a blink's way down and up, so it
// closes and opens rather than jumping), the mouth open wide (a word's syllables between it, the small O and shut), the eyes to one side and
// the other (a glance, looking where the head's about to turn), tired, shy, cross, surprised; the customers' chewing's other half, a laugh)
// (item 1827, the owner's 「表情變化不太明顯，請做得活潑一點」: the feelings at their biggest, and the ones each side hadn't: the owner and the staff
// had no sad face, the customers none in a flurry; after the rest, so every frame stays where it was)
// (item 1855, the owner's 「有些人物眼睛連眨眼都沒眨」: the customers' cross and sad with the eyes shut, a blink of theirs: cross with the wait they stared
// for minutes on end. In two of the strip's empty places: no bigger a picture)
// (item 1868, the owner's 「嘴巴應要怎動、怎喝」: the customers drinking: the lips pursed round it, a mouthful in the cheeks, a breath out after; in the
// last three. The crew's sheet is full: theirs are 'drink', its lips pursed too, and the head's nod with each swallow)
export const FACES = ['idle', 'blink', 'happy', 'focused', 'panic', 'proud', 'drink', 'talk', 'half', 'talkWide', 'lookL', 'lookR', 'tired', 'shy', 'mad', 'surprised',
  'sad', 'laugh', 'rage', 'cry'] as const
/** a face the owner and the staff make (setExpression's states) */
export type CrewFace = (typeof FACES)[number]
/** the customers' strip, in its order (blender/folk.py's EXPR, the first eight; the second row item 368's; the third item 1827's) */
export const GUEST_FACES = ['idle', 'blink', 'happy', 'mad', 'sad', 'chew', 'talk', 'surprised', 'half', 'talkWide', 'lookL', 'lookR', 'tired', 'shy', 'chew2', 'laugh',
  'panic', 'rage', 'cry', 'madShut', 'sadShut', 'sip', 'gulp', 'ahh'] as const
export type GuestFace = (typeof GUEST_FACES)[number]
type Face = CrewFace | GuestFace
export type FaceKind = 'boss' | 'male' | 'female' | 'elder' | 'kid'

const INK = '#1c1410'
const EYE_AZ = 19.5
const EYE_EL = 3.2
const BROW_EL = 21
/** where each kind's mouth is (degrees down from the eyes' line): the owner's under his moustache */
const MOUTH_EL: Record<FaceKind, number> = { boss: -29, male: -20.6, female: -20.6, elder: -20, kid: -20 }
/** (item 1827) the room there is for a wide open mouth, up from its line and down (degrees): under the owner's moustache, under the staff's
 * big noses, under a customer's; and down to the chin */
const MOUTH_ROOM = { boss: [2.4, 14.5], staff: [4.2, 21.5], guest: [5.4, 26] } as const
const NO_FORM: FaceForm = {}
/** how big each kind's eyes are (the owner's under his glasses a little smaller) */
const BIG: Record<FaceKind, number> = { boss: 0.86, male: 0.95, female: 1, elder: 0.85, kid: 1.1 }

/**
 * A face's own design (item 466, the owner's, 2026-11-21: 「你的臉都豆子臉?? 看一下五官怎設計」: every face had the same bean eyes, a dot of a
 * nose and two blushes): its eyes' build (the bean as before; almond, a white, an iris and an upper lid that rests as low as the face is
 * heavy-lidded; round and white, wide-eyed; an old face's smiling arcs), its brows' (thick, bushy, thin and arched, short, stern), a line
 * by a customer's nose (a shadow under it, or its hook down its side), its mouth's width and its lips' colour, and its marks: lashes,
 * freckles, a mole, stubble, a forehead's lines, crow's feet, the folds by the mouth, bags under the eyes, rosy cheeks. A mood is made by
 * the brows, the lids and the mouth together on every design.
 */
export type Look = {
  eye: 'bean' | 'almond' | 'round' | 'smile'
  /** where its upper lid rests over the white, in the eye's heights (0 wide open; 0.35 heavy-lidded) */
  lid: number
  /** its eyes' size, over its kind's */
  size: number
  brow: 'thick' | 'bushy' | 'thin' | 'short' | 'stern'
  /** its brows' colour, else its kind's */
  browC?: string
  /** (a customer's) a shadow under the nose, or a hook down its side; the owner's and the staff's noses are big enough as they are */
  nose: 'plain' | 'shadow' | 'hook'
  /** its mouth's width, over its kind's */
  mouth: number
  /** its lips coloured, a fuller mouth at rest */
  lips?: string
  marks: ('lashes' | 'freckles' | 'mole' | 'stubble' | 'wrinkles' | 'crowsfeet' | 'folds' | 'bags' | 'rosy')[]
}
/**
 * The designs each kind has: the owner his own; the staff one by their place (the male cook's the first, the server's the second, the stock
 * keeper's the third; the women cooks' and servers' the first two of theirs); the customers one of their kind's, by who they are
 */
export const LOOKS: Record<FaceKind, Look[]> = {
  // (the master: almond eyes a little lidded under his glasses, bushy brows, the lines of his years at their corners; item 491 made them
  // round, and the owner had them back as they were (item 495: 「老闆的這眼睛不OK，換回上一個」), drawn as every almond is since item 486,
  // its corners level)
  boss: [{ eye: 'almond', lid: 0.2, size: 1, brow: 'bushy', nose: 'plain', mouth: 1, marks: ['crowsfeet'] }],
  male: [
    // (steady: almond eyes a little lidded, thick straight brows, a shadow under his nose)
    { eye: 'almond', lid: 0.14, size: 1, brow: 'thick', nose: 'shadow', mouth: 1, marks: [] },
    // (bright: big bean eyes, short brows, freckles, a wide mouth (item 697, the owner's 「不要有這種眼睛，有點猙獰」: the round white eyes, wide
    // open, a staring look, no face has them now))
    { eye: 'bean', lid: 0, size: 1.1, brow: 'short', nose: 'plain', mouth: 1.15, marks: ['freckles'] },
    // (weary: heavy lids, stern brows, his nose's hook, stubble, bags under his eyes)
    { eye: 'almond', lid: 0.24, size: 0.95, brow: 'stern', nose: 'hook', mouth: 0.9, marks: ['stubble', 'bags'] },
  ],
  female: [
    // (poised: almond eyes, lashes, thin arched brows, red lips, a mole by her mouth)
    { eye: 'almond', lid: 0.08, size: 1, brow: 'thin', nose: 'plain', mouth: 0.95, lips: '#c4524a', marks: ['lashes', 'mole'] },
    // (lively: big bean eyes and lashes, short brows, freckles (item 697: the round white eyes were hers))
    { eye: 'bean', lid: 0, size: 1.08, brow: 'short', nose: 'shadow', mouth: 0.85, marks: ['lashes', 'freckles'] },
    // (sweet: the bean eyes, lashes, thin brows, lips, rosy cheeks)
    { eye: 'bean', lid: 0, size: 1, brow: 'thin', nose: 'plain', mouth: 0.9, lips: '#b8483e', marks: ['lashes', 'rosy'] },
  ],
  elder: [
    // (kindly: eyes smiling shut, bushy grey brows, a forehead's lines, crow's feet, the folds by the mouth)
    { eye: 'smile', lid: 0, size: 1, brow: 'bushy', browC: '#a49e96', nose: 'shadow', mouth: 1, marks: ['wrinkles', 'crowsfeet', 'folds'] },
    // (shrewd: heavy almond eyes, thin grey brows, his nose's hook, bags, crow's feet, a mole)
    { eye: 'almond', lid: 0.22, size: 0.92, brow: 'thin', browC: '#8a8580', nose: 'hook', mouth: 0.9, marks: ['bags', 'crowsfeet', 'mole'] },
  ],
  kid: [
    { eye: 'bean', lid: 0, size: 1.12, brow: 'short', nose: 'plain', mouth: 1, marks: ['freckles', 'rosy'] },
    // (item 697: bean eyes, not the round white ones)
    { eye: 'bean', lid: 0, size: 1.18, brow: 'short', nose: 'plain', mouth: 1.05, marks: ['rosy'] },
    // (item 1946: a girl's, the last of them: her lashes, a finer brow (FolkFigure's folkSpec: the boys have the others))
    { eye: 'bean', lid: 0, size: 1.16, brow: 'thin', nose: 'plain', mouth: 0.92, marks: ['lashes', 'rosy'] },
  ],
}
/** a kind's design by its number (the first if there's no such) */
export const lookOf = (kind: FaceKind, n: number) => LOOKS[kind][n] ?? LOOKS[kind][0]

/** a frame on a sheet: where on it, and how degrees round the head land on it */
type Frame = { place: (az: number, el: number) => [number, number]; sx: number; sy: number }

/** the lines of age and the like, a warm brown a little darker than skin */
const LINE_C = '#b07a5a'
/** a customer's nose (blender/folk.py: a ball 7.4 degrees under the eyes' line, 4.7 round): its foot, in degrees */
const GUEST_NOSE_FOOT = -12.4

/** one face painted into `f`, as `look` has it designed; `crew`: a sheet of the owner's or the staff's (their noses big balls of their own);
 * `bare`: the owner with his glasses off (his open eyes a 3 each); `blinking`: a cross or a sad one's eyes shut for a moment, all the rest as it is */
function paintFace(g: CanvasRenderingContext2D, f: Frame, kind: FaceKind, face: Face, look: Look, crew: boolean, bare = false, blinking = false, sup?: 'sip' | 'gulp' | 'ahh') {
  // (item 1209: the staff's eyes a little bigger, still the beans the owner chose (2026-11-09), not the big glossy ones)
  const big = BIG[kind] * look.size * (crew && kind !== 'boss' ? 1.08 : 1)
  // (bean eyes: a little taller than wide, small in the face)
  const rx = 5.4 * big, ry = 6.8 * big
  const lip = kind === 'female' ? '#b8483e' : '#6a2a20'
  const browC = look.browC ?? (kind === 'elder' ? '#8a8580' : '#2e1c12')
  const browW = { boss: 3.4, male: 2.8, female: 1.9, elder: 2.4, kid: 2.4 }[kind]
  const marks = new Set(look.marks)
  const mouthEl = MOUTH_EL[kind]
  // (item 1209, the owner's 「員工樣子不討喜」 over a server's face at work: the staff (not the owner's face, nor the customers'): at work not a
  // frown (the eyes' tops cut flat by a lid, the brows pressed in, the mouth a straight line, all evening long) but a light smile; their lids
  // at rest half as low (a lidded design read sleepy, sullen); their mouths at rest a little more upturned; their cheeks a little rosier)
  const staff = crew && kind !== 'boss'
  const restLid = staff ? look.lid * 0.5 : look.lid
  // (item 1827: how far each part of this face goes from rest: data/moodActs, one table and one number over it for the whole shop)
  // (item 1918: and as strongly as this expression's set; `mark` what's drawn beside its shape, the tears, the sweat, the red in the cheeks, half of it
  // whatever it's set to)
  const form = FACE_FORMS[face] ?? NO_FORM, T = tense(face), G = far('face') * T, mark = 0.5 + 0.5 * T
  const ex = 1 + ((form.eye?.[0] ?? 1) - 1) * G, ey = 1 + ((form.eye?.[1] ?? 1) - 1) * G, thick = 1 + ((form.thick ?? 1) - 1) * G
  const [roomUp, roomDown] = MOUTH_ROOM[kind === 'boss' ? 'boss' : crew ? 'staff' : 'guest']
  const mw = 3.4 + ((form.mouth?.[0] ?? 3.4) - 3.4) * G, mh = Math.min(roomUp + roomDown, 1.6 + ((form.mouth?.[1] ?? 1.6) - 1.6) * G)
  // (drawn about a point (az, el) in degrees, x across and y down, a degree to the unit)
  const at = (az: number, el: number, draw: () => void) => {
    const [x, y] = f.place(az, el)
    g.save()
    g.translate(x, y)
    g.scale(f.sx, f.sy)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    draw()
    g.restore()
  }
  const strokeIt = (w: number, path: () => void, colour = INK) => { g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); path(); g.stroke() }
  const blush = (colour: string, w: number) => {
    for (const sd of [-1, 1]) at(sd * 30, -12, () => { g.fillStyle = colour; g.beginPath(); g.ellipse(0, 0, w, w * 0.6, 0, 0, Math.PI * 2); g.fill() })
  }
  // (faint, a soft apricot: solid all the same, the figures being hashed on their alpha (a see-through blush came out a scatter of dots), so
  // a pale tint near the skin's own rather than a see-through one; rosier on a rosy-cheeked design)
  const bw = (kind === 'boss' || kind === 'male' ? 4.6 : 5.4) * (marks.has('rosy') ? 1.22 : 1) * (staff ? 1.12 : 1)
  // (item 1868: a mouthful held: the cheeks out round and rosy, a line under each)
  if (sup === 'gulp') {
    blush('#f3a48f', bw * 1.5)
    for (const sd of [-1, 1]) at(sd * 27, -17, () => strokeIt(1.3, () => { g.moveTo(sd * 6.5, -5); g.quadraticCurveTo(sd * 6.8, 5.6, -sd * 4.5, 5.2) }, LINE_C))
  }
  else if (face === 'shy') {
    blush('#ee8672', bw * 1.5 * mark)
    // (and its hatching: three short strokes over each cheek)
    for (const sd of [-1, 1]) at(sd * 30, -12, () => {
      g.strokeStyle = '#c94f3c'; g.lineWidth = 1.2
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 2.8 - 1.2, 1.9); g.lineTo(i * 2.8 + 1.2, -1.9); g.stroke() }
    })
  }
  // (item 1827: glad, the cheeks up and rosy; cross, red; in a flurry, gone pale: none)
  else if (face === 'laugh') blush('#f0917c', bw * 1.3 * mark)
  else if (face === 'mad' || face === 'rage') blush('#ea7a62', bw * 1.15 * mark)
  else if (face !== 'panic') blush(face === 'proud' || face === 'happy' ? '#f3a48f' : marks.has('rosy') ? '#f3b3a1' : staff ? '#f4b6a6' : '#f6c3b2', face === 'happy' || face === 'proud' ? bw * 1.15 : bw)
  // ---- the marks under the features: freckles over the cheeks, the forehead's lines, the folds from the nose to the mouth, stubble
  if (marks.has('freckles')) for (const sd of [-1, 1]) at(sd * 27, -10.5, () => {
    g.fillStyle = '#c98a6a'
    for (const [x, y] of [[-2.6, 0.4], [0, -0.9], [2.6, 0.5], [1.2, 1.9]]) { g.beginPath(); g.arc(sd * x, y, 0.72, 0, Math.PI * 2); g.fill() }
  })
  if (marks.has('wrinkles')) at(0, 29, () => {
    strokeIt(0.9, () => { g.moveTo(-9, 0); g.quadraticCurveTo(0, -1.5, 9, 0) }, LINE_C)
    strokeIt(0.9, () => { g.moveTo(-6.5, 3.2); g.quadraticCurveTo(0, 2, 6.5, 3.2) }, LINE_C)
  })
  // (item 1827: round a wide mouth, not through it)
  const foldX = Math.max(9.4, mw + 2)
  if (marks.has('folds') && face !== 'surprised' && face !== 'panic') for (const sd of [-1, 1]) at(0, 0, () => {
    strokeIt(0.9, () => { g.moveTo(sd * 6.6, 10.5); g.quadraticCurveTo(sd * (foldX + 1.2), 15.5, sd * foldX, -mouthEl + 1.2) }, '#c08a6a')
  })
  if (marks.has('stubble')) at(0, mouthEl, () => {
    // (a scatter of short flecks round the mouth and down the chin and jaw)
    g.strokeStyle = '#7d6e66'; g.lineWidth = 0.75
    for (const [x, y] of [[-6.4, -2.2], [-7.6, 1.2], [-5.2, 3.8], [-2.4, 5.4], [0.6, 6.2], [3.2, 5.2], [5.8, 3.6], [7.4, 0.8], [6.2, -2.4],
      [-1.2, 8.4], [1.8, 8.8], [-4.2, 7.6], [4.6, 7.4], [-9.6, -1.4], [9.4, -1.8]]) { g.beginPath(); g.moveTo(x - 0.4, y - 0.3); g.lineTo(x + 0.4, y + 0.3); g.stroke() }
  })
  // ---- the nose (a customer's): a shadow under its ball, or its hook down one side of it and under (the owner's and the staff's big balls
  // of their own need none)
  if (!crew && look.nose === 'shadow') at(0, GUEST_NOSE_FOOT - 0.6, () => strokeIt(1.1, () => { g.moveTo(-2.4, -0.2); g.quadraticCurveTo(0, 1.6, 2.4, -0.2) }, '#c0806a'))
  if (!crew && look.nose === 'hook') at(0, 0, () => strokeIt(1.15, () => {
    g.moveTo(1.6, 1.2); g.quadraticCurveTo(5.9, 5.2, 4.9, 10.4); g.quadraticCurveTo(4.1, 13.4, 0.6, 13.2)
  }, LINE_C))
  for (const sd of [-1, 1]) {
    const cx = sd * EYE_AZ
    // ---- the eyes
    // (how wide each eye is to its corners, for the marks beside it)
    let wide = rx
    at(cx, EYE_EL, () => {
      // (one tiny white dot, up toward the outside: no more)
      const dot = (k = 1) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0.3 * rx * sd, -0.4 * ry, 0.26 * rx * k, 0, Math.PI * 2); g.fill() }
      const bean = (sx = 1, sy = 1) => { g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, rx * sx, ry * sy, 0, 0, Math.PI * 2); g.fill() }
      const stroke = (w: number, path: () => void, colour = INK) => strokeIt(w, path, colour)
      // (a lid come down to `lid` (in the bean's heights from its middle, down positive): the bean above it cut off, its edge drawn)
      const lidded = (lid: number, sx = 1, sy = 1, dx = 0, dy = 0) => {
        g.save(); g.translate(dx * rx, dy * ry)
        g.save(); g.beginPath(); g.rect(-2 * rx, lid * ry, 4 * rx, 2 * ry); g.clip(); bean(sx, sy); dot(0.85); g.restore()
        const half = Math.sqrt(Math.max(0, 1 - lid * lid / (sy * sy))) * rx * sx
        stroke(1.8, () => { g.moveTo(-half - 0.15 * rx, lid * ry); g.lineTo(half + 0.15 * rx, lid * ry) })
        g.restore()
      }
      const shut = face === 'happy' || face === 'proud' || face === 'chew' || face === 'chew2' || face === 'laugh'
      const arcs = (w: number, k = 1) => stroke(w, () => { g.moveTo(-rx * 1.2 * k * ex, 0.35 * ry * ey); g.quadraticCurveTo(0, -1.0 * ry * ey, rx * 1.2 * k * ex, 0.35 * ry * ey) })
      const arcW = face === 'laugh' ? 3.6 : face === 'happy' || face === 'proud' ? 3 : 2.6
      // (item 1827: wailing, the lids shut tight and turned down, the tears coming out from under them)
      const wail = (k = 1) => stroke(3, () => { g.moveTo(-rx * 1.1 * k * ex, -0.35 * ry); g.quadraticCurveTo(0, 0.95 * ry * ey, rx * 1.1 * k * ex, -0.35 * ry) })
      // (item 1827: in a flurry, the eyes going round (a manga's ぐるぐる): a line wound in to its middle, on the skin, no white (item 697))
      const whirl = (a: number, b: number) => stroke(1.75, () => {
        for (let i = 0; i <= 44; i++) {
          const u = i / 44, th = u * 2.15 * Math.PI * 2, r = 0.08 + 0.92 * u, x = sd * a * r * Math.cos(th), y = b * r * Math.sin(th)
          if (i) g.lineTo(x, y); else g.moveTo(x, y)
        }
      })
      // (item 1827: brimming: a second light low in the eye, a line of tears along its lower lid)
      const brim = (w: number, y: number, light = true) => {
        if (light) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-0.3 * w * sd, y - 0.42 * ry, 0.17 * w, 0, Math.PI * 2); g.fill() }
        stroke(1.7, () => { g.moveTo(-0.72 * w, y - 0.12 * ry); g.quadraticCurveTo(0, y + 0.3 * ry, 0.72 * w, y - 0.12 * ry) }, '#8ed4ff')
      }
      // (item 1827: cross, sad: the lid's edge a straight line slanting across the eye, `yi` at its inner end, `yo` at its outer (of the
      // bean's height, down positive), nothing of the eye above it)
      const slant = (yi: number, yo: number, w: number, inside: () => void) => {
        const X = 1.3 * rx * ex, a = yi * ry, b = yo * ry
        g.save(); g.beginPath(); g.moveTo(-sd * X, a); g.lineTo(sd * X, b); g.lineTo(sd * X, 4 * ry); g.lineTo(-sd * X, 4 * ry); g.closePath(); g.clip()
        inside()
        g.restore()
        stroke(w, () => { g.moveTo(-sd * X * 0.92, a + (b - a) * 0.04); g.lineTo(sd * X * 0.92, b - (b - a) * 0.04) })
      }
      const cross = face === 'mad' || face === 'rage'
      // (item 1110, the owner's 「很像睜眼睡」: the owner's was a curve well down, under his glasses the shallow line read as eyes narrowed and
      // open; item 1676, the owner's 「睡著時眼睛跟初版睡著的一樣」: his glasses by his pillow now, his the first one again, as wide as the bean's
      // and a little down in its middle)
      const blinkLine = (k = 1) => stroke(2.2, () => { g.moveTo(-rx * 1.1 * k, 0.5); g.quadraticCurveTo(0, 0.35 * ry, rx * 1.1 * k, 0.5) })
      const squeeze = () => stroke(2.4, () => { g.moveTo(sd * 1.1 * rx, -0.6 * ry); g.lineTo(-sd * 0.8 * rx, 0); g.lineTo(sd * 1.1 * rx, 0.6 * ry) })
      // (item 1675, the owner's 「老闆醒著的時候如果沒戴眼鏡眼睛就會變成"3"」: his glasses off, his eyes open: a 3 each (both as written), screwed
      // up to see without them; shut ones as ever)
      if (bare && !SHUT_EYES.has(face)) {
        stroke(2.2, () => {
          g.moveTo(-0.7 * rx, -0.8 * ry)
          g.bezierCurveTo(0.15 * rx, -1.22 * ry, 0.9 * rx, -0.45 * ry, -0.16 * rx, -0.03 * ry)
          g.bezierCurveTo(0.9 * rx, 0.38 * ry, 0.15 * rx, 1.22 * ry, -0.7 * rx, 0.8 * ry)
        })
        return
      }
      if (blinking) {
        // (as wide as it is open, the lid's line where it comes down to: slanting with a cross one's)
        const w = (look.eye === 'almond' ? 1.22 : look.eye === 'round' ? 1.08 : 1.1) * rx * ex, tilt = face === 'mad' ? 0.22 * ry : -0.16 * ry
        wide = w
        stroke(2.6, () => { g.moveTo(-sd * w, 0.2 * ry + tilt); g.quadraticCurveTo(0, 0.42 * ry, sd * w, 0.2 * ry - tilt) })
        return
      }
      if (face === 'panic' && !bare) {
        whirl(rx * 1.12 * ex, ry * 0.98 * ey)
        wide = rx * 1.12 * ex
        return
      }
      if (look.eye === 'almond' || look.eye === 'round') {
        // ---- (item 466) an eye with its white: the white's outline (an almond's soft corners, level, its outer a hair lower (item 486, the
        // owner's 「鳳眼不討喜，改掉」: its outer corner was up, a phoenix's eye); or round), its iris one dark round with its tiny light, all
        // below the upper lid's line; the lid's line thick, the lower one fine
        const almond = look.eye === 'almond'
        const W0 = almond ? rx * 1.22 : rx * 1.08, W = W0 * ex
        wide = W
        // (the face's lid, its tilt (its inner end down when cross, its outer when sad), the iris's look, how open)
        const lidAt = face === 'half' ? Math.max(look.lid, 0.5) : face === 'tired' ? Math.max(look.lid, 0.6) : face === 'focused' ? (staff ? restLid : Math.max(look.lid, 0.3))
          : face === 'sad' ? Math.max(look.lid, 0.2) : face === 'shy' ? look.lid + 0.1
          : cross || face === 'surprised' ? 0 : restLid
        const H = (almond ? ry * 0.9 : ry * 0.92) * (face === 'sad' ? 1 : ey)
        const inner = face === 'focused' && !staff ? 0.04 : 0, outer = face === 'sad' ? 0.3 : 0
        const lx = face === 'lookL' ? -0.5 : face === 'lookR' ? 0.5 : face === 'shy' ? -0.3 : 0, ly = face === 'shy' ? 0.45 : face === 'sad' ? 0.2 : 0
        // (item 1827: surprised, the eye taller, its iris no smaller to the face than ever: a small dot in a big white stares (item 697))
        const irisK = face === 'surprised' ? 0.84 : 1
        // (x's toward the outside of the face: `sd` across)
        const X = (x: number) => x * sd
        const whitePath = () => {
          g.beginPath()
          if (almond) {
            g.moveTo(X(-W), 0.04 * H)
            g.bezierCurveTo(X(-0.5 * W), -1.14 * H, X(0.5 * W), -1.14 * H, X(W), 0.08 * H)
            g.bezierCurveTo(X(0.55 * W), 1.0 * H, X(-0.55 * W), 1.0 * H, X(-W), 0.04 * H)
          } else g.ellipse(0, 0, W, H, 0, 0, Math.PI * 2)
          g.closePath()
        }
        // (the white's top at its middle and corners, the lid's line from the inner corner over to the outer, down by `lidAt`)
        const topMid = almond ? -0.86 * H : -H, cornerIn = almond ? 0.04 * H : -0.2 * H, cornerOut = almond ? 0.08 * H : -0.2 * H
        // (item 1827: cross, its line driven down at its inner end, up at its outer, the more the further faces go)
        const yIn = cross ? (0.3 + 0.06 * G) * H : cornerIn + (lidAt + inner) * 0.9 * H, yOut = cross ? Math.max(-0.8, 0.1 - 0.62 * G) * H : cornerOut + (lidAt + outer) * 0.9 * H
        const yMid = topMid + lidAt * 2.1 * H + (inner + outer) * 0.5 * H
        const flat = (face === 'focused' && !staff) || cross
        const lidPath = () => { g.moveTo(X(-W * 1.02), yIn); g.quadraticCurveTo(0, flat ? (yIn + yOut) / 2 - 0.05 * H : 2 * yMid - (yIn + yOut) / 2, X(W * 1.02), yOut) }
        if (shut) arcs(arcW, W0 / (rx * 1.2))
        else if (face === 'cry') wail(W0 / (rx * 1.1))
        else if (face === 'blink') blinkLine(kind === 'boss' ? 1 : W / (rx * 1.1))
        else if (face === 'drink') squeeze()
        else {
          g.save()
          whitePath(); g.clip()
          // (below the lid's line only)
          g.beginPath(); lidPath(); g.lineTo(X(W * 1.4), 3 * H); g.lineTo(X(-W * 1.4), 3 * H); g.closePath(); g.clip()
          g.fillStyle = '#ffffff'; g.fillRect(-W * 1.5, -2 * H, W * 3, 4 * H)
          const ir = (almond ? H * 0.74 : H * 0.6) * irisK, ix = lx * W * 0.42, iy = 0.14 * H + ly * H * 0.4
          g.fillStyle = INK; g.beginPath(); g.arc(ix, iy, ir, 0, Math.PI * 2); g.fill()
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ix + 0.34 * ir * sd, iy - 0.36 * ir, 0.3 * ir, 0, Math.PI * 2); g.fill()
          g.restore()
          // (the lower line fine (on an almond only its outer two thirds), the lid's line thick)
          if (almond) stroke(1.05, () => { g.moveTo(X(-0.35 * W), 0.76 * H); g.quadraticCurveTo(X(0.45 * W), 0.9 * H, X(W), 0.08 * H) })
          else stroke(1.05, () => { g.ellipse(0, 0, W, H, 0, 0.15 * Math.PI, 0.85 * Math.PI) })
          stroke(cross ? 3 : look.lid > 0.25 || lidAt > 0.25 ? 2.6 : 2.3, lidPath)
          if (face === 'sad') brim(W * 0.96, 0.62 * H)
        }
        if (marks.has('lashes') && face !== 'drink' && face !== 'cry') {
          // (two short lashes off the outer end of the upper lid)
          const closed = shut || face === 'blink'
          const y0 = shut ? 0.2 * ry : face === 'blink' ? 0.5 : yOut
          stroke(1.1, () => { g.moveTo(X(W * 0.98), y0); g.lineTo(X(W * 1.32), y0 - 1.9) })
          stroke(1.1, () => { g.moveTo(X(W * 0.72), y0 - (closed ? 0.9 : 0.55 * H)); g.lineTo(X(W * 0.92), y0 - (closed ? 2.6 : 0.55 * H + 1.9)) })
        }
        if ((marks.has('bags') || face === 'tired') && !shut && face !== 'cry') stroke(0.85, () => { g.moveTo(X(-0.7 * W), 1.28 * H); g.quadraticCurveTo(X(0.1 * W), 1.62 * H, X(0.8 * W), 1.18 * H) }, '#b88a7a')
        return
      }
      if (look.eye === 'smile') {
        // ---- (item 466) an old face's eyes smiling shut: soft arcs; open into small beans in a fright, a flat line at work or cross,
        // turned down when sad, low when tired
        if (face === 'surprised') { bean(0.84 * ex, 0.88 * ey); dot() }
        else if (face === 'drink') squeeze()
        else if (face === 'cry') wail()
        // (item 1827: cross, the two lines slanting down to the nose)
        else if (cross) stroke(3, () => { g.moveTo(-sd * rx * 1.15 * ex, (0.2 + 0.22 * G) * ry); g.lineTo(sd * rx * 1.15 * ex, (0.2 - 0.5 * G) * ry) })
        else if (face === 'focused') stroke(2.2, () => { g.moveTo(-rx * 1.05, 0.2 * ry); g.lineTo(rx * 1.05, 0.2 * ry) })
        else if (face === 'sad') { stroke(2.6, () => { g.moveTo(-sd * rx * 1.1 * ex, -0.3 * ry); g.quadraticCurveTo(0, 0.5 * ry, sd * rx * 1.1 * ex, 0.35 * ry) }); brim(rx * 0.9, 0.55 * ry, false) }
        else if (face === 'tired') stroke(2, () => { g.moveTo(-rx, 0.5 * ry); g.quadraticCurveTo(0, 0.2 * ry, rx, 0.5 * ry) })
        else arcs(shut ? arcW : 2.2, shut ? 1 : 0.9)
        wide = rx * 1.1 * ex
        return
      }
      if (face === 'blink') blinkLine()
      // (on the way shut or open: the lid half down over the bean)
      else if (face === 'half') lidded(0.15)
      // (happy, proud, a mouthful that's good, a laugh: closed into arcs, ^ ^)
      else if (shut) arcs(arcW)
      // (item 1827: wailing)
      else if (face === 'cry') wail()
      // (a glance: the bean and its dot to one side of where it sits, a little narrower as it turns)
      else if (face === 'lookL' || face === 'lookR') {
        g.save(); g.translate((face === 'lookL' ? -0.42 : 0.42) * rx, 0); bean(0.9, 1); dot(); g.restore()
      }
      // (tired: heavy lids most of the way down, a faint shadow under)
      else if (face === 'tired') {
        lidded(0.05, 0.95, 0.9)
        stroke(0.9, () => { g.moveTo(-0.9 * rx, 1.25 * ry); g.quadraticCurveTo(0, 1.55 * ry, 0.9 * rx, 1.25 * ry) }, '#b07a6a')
      }
      // (shy: smaller, looking down and away)
      else if (face === 'shy') { g.save(); g.translate(sd * -0.2 * rx, 0.3 * ry); bean(0.82, 0.8); dot(0.8); g.restore() }
      // (gulping it down: > <)
      else if (face === 'drink') squeeze()
      // (a fright: rounder and a touch bigger, the dot as ever)
      // (item 1827: taller the further faces go)
      else if (face === 'surprised') { bean(1.02 * ex, 0.98 * ey); dot(1.25) }
      // (at work, cross: the top of the bean cut flat by a lid, a little smaller)
      // (item 1209: the staff at work their beans whole, a touch smaller, intent but not cross)
      else if (face === 'focused' && staff) { bean(0.96, 0.96); dot(0.95) }
      // (item 1827: cross, cut on a slant, down to the nose)
      else if (cross) slant(-0.12 + 0.2 * G, -0.25 - 0.4 * G, 3, () => { bean(0.98 * ex, 0.98 * ey); dot(0.85) })
      else if (face === 'focused') {
        g.save(); g.beginPath(); g.rect(-2 * rx, -0.25 * ry, 4 * rx, 2 * ry); g.clip(); bean(0.95, 0.95); g.restore()
        stroke(1.8, () => { g.moveTo(-1.15 * rx, -0.25 * ry); g.lineTo(1.15 * rx, -0.25 * ry) })
        g.save(); g.beginPath(); g.rect(-2 * rx, -0.25 * ry, 4 * rx, 2 * ry); g.clip(); dot(0.85); g.restore()
      }
      // (item 1827: sad, its outer end drooping, two lights in it and the tears standing along its lower lid)
      else if (face === 'sad') { slant(-0.55 - 0.2 * G, -0.35 + 0.15 * G, 1.9, () => { bean(0.96 * ex, 0.94 * ey); dot(1) }); brim(rx * 0.95, 0.72 * ry) }
      else { bean(); dot() }
      // (lashes off a bean's outer top)
      if (marks.has('lashes') && face !== 'drink' && face !== 'cry') {
        const closed = shut || face === 'blink'
        const y0 = shut ? 0.1 * ry : face === 'blink' ? 0.5 : -0.62 * ry
        stroke(1.1, () => { g.moveTo(sd * rx * 0.78, y0); g.lineTo(sd * rx * 1.25, y0 - 1.7) })
        stroke(1.1, () => { g.moveTo(sd * rx * 0.4, y0 - (closed ? 0.6 : 0.3 * ry)); g.lineTo(sd * rx * 0.62, y0 - (closed ? 2.3 : 0.3 * ry + 1.8)) })
      }
      if (marks.has('bags') && face !== 'tired' && face !== 'cry' && !shut) stroke(0.85, () => { g.moveTo(-0.8 * rx, 1.25 * ry); g.quadraticCurveTo(0, 1.5 * ry, 0.8 * rx, 1.25 * ry) }, '#b88a7a')
    })
    // ---- crow's feet: three short lines fanning from the eye's outer corner (deeper when it smiles); none with the eyes shut in a blink or
    // asleep (item 1285, the owner's 「老闆貼圖怪怪的」: by the arcs of his shut eyes on his pillow, seen from the room, two brown specks)
    if (marks.has('crowsfeet') && face !== 'blink' && face !== 'cry' && face !== 'sad') at(cx + sd * (wide + 1.6), EYE_EL - 0.6, () => {
      const k = face === 'happy' || face === 'laugh' || face === 'proud' ? 1.25 : 1
      for (const [a, b] of [[-1.2, -2.4], [0, 0], [1.2, 2.4]]) strokeIt(0.8, () => { g.moveTo(0, a * 0.6); g.lineTo(sd * 2.7 * k, b * 0.75 * k) }, LINE_C)
    })
    // ---- the brows: their build, tilted and lifted by the mood (inner end down when focused or cross, up when worried)
    // (the inner end down when at work or cross, up and the whole brow sagging when sad, lifted high in a fright; a stern brow's inner end
    // down a little at rest too)
    // (item 1827: how far, FACE_FORMS'; a feeling's own tilt over a stern brow's: worried, its sternness goes)
    const lean = face === 'focused' && staff ? 1.2 * G : (form.tilt ?? 0) * G
    const tilt = lean + (look.brow === 'stern' && lean > -1 ? 2 : 0)
    const lift = (form.lift ?? 0) * G
    at(cx - sd * (form.close ?? 0) * G, BROW_EL - 3 + lift, () => {
      g.strokeStyle = browC; g.fillStyle = browC
      if (look.brow === 'bushy') {
        // (a thick brush, tapering out, its top tufted in three; its inner end down by the tilt)
        const yIn = tilt, yOut = -tilt * 0.3, L = 5.6
        const y = (u: number) => yIn + (yOut - yIn) * u - 1.4 * Math.sin(u * Math.PI)
        g.beginPath()
        g.moveTo(-sd * L, y(0) + 1.6)
        for (let k = 0; k < 3; k++) {
          const u1 = (k + 1) / 3, um = (k + 0.5) / 3
          g.quadraticCurveTo(sd * L * (2 * um - 1), y(um) - 3.6 * thick + k * 0.5, sd * L * (2 * u1 - 1), y(u1) - 1.6 * thick + (k === 2 ? 1.4 : 0))
        }
        g.quadraticCurveTo(sd * L * 0.2, y(0.5) + 2.2 * thick, -sd * L, y(0) + 1.6)
        g.closePath(); g.fill()
        return
      }
      if (look.brow === 'thin') {
        g.lineWidth = Math.max(1.2, browW * 0.62) * thick * (thick > 1.05 ? 1.2 : 1)
        g.beginPath(); g.moveTo(-sd * 4.9, tilt * 0.9 + 0.4); g.quadraticCurveTo(sd * 0.6, -2.4 - Math.abs(tilt) * 0.15, sd * 5.4, -tilt * 0.3 + 0.8); g.stroke()
        return
      }
      if (look.brow === 'short') {
        // (item 1827: a short one drawn out a little as it's pulled about, or its slant can't be seen)
        const L = 2.4 + Math.min(1.8, Math.abs(tilt) * 0.3)
        g.lineWidth = browW * 1.25 * thick
        g.beginPath(); g.moveTo(-sd * L, tilt * 0.7); g.quadraticCurveTo(0, -1 - Math.abs(tilt) * 0.12, sd * (L - 0.2), -tilt * 0.3); g.stroke()
        return
      }
      g.lineWidth = browW * (look.brow === 'stern' ? 1.4 : 1.25) * thick
      g.beginPath()
      g.moveTo(-sd * 4.6, tilt); g.quadraticCurveTo(0, -1.2 - Math.abs(tilt) * 0.15, sd * 4.6, -tilt * 0.3)
      g.stroke()
    })
  }
  // ---- (item 1827) sad, a tear at each eye's outer corner; wailing, the tears running down both cheeks to the chin
  const drop = (k: number) => {
    g.beginPath(); g.moveTo(0, -3.4 * k); g.quadraticCurveTo(2.8 * k, 0.8 * k, 0, 2.6 * k); g.quadraticCurveTo(-2.8 * k, 0.8 * k, 0, -3.4 * k)
    g.fillStyle = '#9ad8ff'; g.fill()
    g.strokeStyle = '#3a7bb0'; g.lineWidth = 0.7 * Math.sqrt(k); g.stroke()
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-0.7 * k, 0.6 * k, 0.7 * k, 0, Math.PI * 2); g.fill()
  }
  if (face === 'sad') for (const sd of [-1, 1]) at(sd * (EYE_AZ + rx * 0.9), EYE_EL - ry * 1.5, () => drop(1.25 * mark))
  if (face === 'cry') for (const sd of [-1, 1]) at(sd * EYE_AZ, EYE_EL, () => {
    const y0 = 0.4 * ry, y1 = (crew ? 41 : 45) + EYE_EL, w = rx * 0.62 * mark, lean = sd * 1.6
    const side = (k: number, back: boolean) => {
      // (its edges running a little in and out as it falls)
      for (let i = 1; i <= 6; i++) { const u = (back ? 6 - i : i) / 6; g.lineTo(lean * u + k * w * (1 + 0.34 * u + 0.12 * Math.sin(u * 9 + k)), y0 + (y1 - y0) * u) }
    }
    g.beginPath(); g.moveTo(-w * 0.8, y0); side(-1, false); g.quadraticCurveTo(lean, y1 + w * 1.1, lean + w * 1.34, y1); side(1, true); g.closePath()
    g.fillStyle = '#a4dbff'; g.fill()
    g.strokeStyle = '#4a93c8'; g.lineWidth = 0.9; g.stroke()
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.3
    g.beginPath(); g.moveTo(-w * 0.2, y0 + 2.4); g.quadraticCurveTo(lean * 0.4 - w * 0.4, (y0 + y1) / 2, lean - w * 0.3, y1 - 3); g.stroke()
  })
  // (gone pale: the shadow's lines down over the brow, a manga's 縦線)
  if (face === 'panic') for (let i = -4; i <= 4; i++) at(i * 6.2, 37 - Math.abs(i) * 0.4, () => strokeIt(1.15, () => { g.moveTo(0, 0); g.lineTo(0, (7.5 + ((i * 5) % 3) * 1.6) * mark) }, '#6277a6'))
  // (cross: the two lines between the brows)
  if (face === 'mad' || face === 'rage') for (const sd of [-1, 1]) at(sd * 2.2, BROW_EL - 6.5, () => strokeIt(1.2, () => { g.moveTo(0, -2.6); g.lineTo(-sd * 0.7, 2.2) }, '#a4553e'))
  // ---- the mouth
  at(0, mouthEl, () => {
    // (item 1827: an open mouth redder inside, its tongue brighter: seen from across the shop)
    const dark = '#6e1c14', tongue = '#ef8272', teeth = '#ffffff'
    const m = look.mouth
    const lipC = look.lips ?? lip
    const line = (w: number, path: () => void) => { g.strokeStyle = lipC; g.lineWidth = w; g.beginPath(); path(); g.stroke() }
    // (a mouth at rest: a short gentle curve; or, coloured lips, a fuller one: its two lips and the line between)
    const rest = () => {
      if (look.lips) {
        g.fillStyle = look.lips
        g.beginPath(); g.moveTo(-3.3 * m, 0.2); g.quadraticCurveTo(-1.2 * m, -1.3, 0, -0.5); g.quadraticCurveTo(1.2 * m, -1.3, 3.3 * m, 0.2)
        g.quadraticCurveTo(0, 2.8, -3.3 * m, 0.2); g.closePath(); g.fill()
        g.strokeStyle = '#7a2820'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-3 * m, 0.3); g.quadraticCurveTo(0, 1, 3 * m, 0.3); g.stroke()
      } else if (staff) line(1.7, () => { g.moveTo(-3.5 * m, -0.7); g.quadraticCurveTo(0, 2.5, 3.5 * m, -0.7) })
      else line(1.7, () => { g.moveTo(-3.4 * m, -0.2); g.quadraticCurveTo(0, 2, 3.4 * m, -0.2) })
    }
    // (item 1827) an open mouth: where its top and its foot are, `up` of it above its line, in the room there is; its shape filled, and what's in it
    const span = (up: number): [number, number] => { const y0 = -Math.min(roomUp, mh * up); return [y0, Math.min(roomDown, y0 + mh)] }
    const mouth = (shape: () => void, inside?: () => void) => {
      g.beginPath(); shape(); g.closePath()
      g.fillStyle = dark; g.fill()
      if (!inside) return
      g.save(); g.clip(); inside(); g.restore()
    }
    const lick = (y: number, w: number, h: number) => { g.fillStyle = tongue; g.beginPath(); g.ellipse(0, y, w, h, 0, 0, Math.PI * 2); g.fill() }
    // (a glad D: its top a little hung, its foot round, the tongue in it; a laugh's top teeth)
    const glad = (w: number, h: number, bright: boolean) => {
      const y0 = -Math.min(roomUp, h * 0.3), y1 = Math.min(roomDown, y0 + h), k = y1 - y0
      mouth(() => {
        g.moveTo(-w, y0); g.quadraticCurveTo(0, y0 + k * 0.14, w, y0)
        g.bezierCurveTo(w * 1.02, y0 + k * 0.66, w * 0.56, y1, 0, y1); g.bezierCurveTo(-w * 0.56, y1, -w * 1.02, y0 + k * 0.66, -w, y0)
      }, () => {
        lick(y1 - k * 0.04, w * 0.62, k * 0.3)
        if (bright) { g.fillStyle = teeth; g.beginPath(); g.moveTo(-w, y0 - 1); g.lineTo(w, y0 - 1); g.lineTo(w, y0 + k * 0.16); g.quadraticCurveTo(0, y0 + k * 0.34, -w, y0 + k * 0.16); g.closePath(); g.fill() }
      })
    }
    // (item 1868: the lips pushed out round a bottle's mouth or a cup's rim (small and drawn in, a mouthful behind them), a crease each side; and after
    // it a breath out, 「哈」)
    const purse = (k: number) => {
      g.fillStyle = look.lips ?? (kind === 'female' ? '#d0685c' : '#d98a76'); g.beginPath(); g.ellipse(0, 0, 3.1 * k, 2.6 * k, 0, 0, Math.PI * 2); g.fill()
      g.strokeStyle = lipC; g.lineWidth = 0.9; g.stroke()
      g.fillStyle = dark; g.beginPath(); g.ellipse(0, 0.1, 1.25 * k, 0.95 * k, 0, 0, Math.PI * 2); g.fill()
      for (const sd of [-1, 1]) strokeIt(0.9, () => { g.moveTo(sd * 4.5 * k, -1.5); g.quadraticCurveTo(sd * 5.4 * k, 0, sd * 4.5 * k, 1.5) }, LINE_C)
    }
    if (sup) { if (sup === 'ahh') mouth(() => g.ellipse(0, 1.6, 4.2 * m, 3.9, 0, 0, Math.PI * 2), () => lick(5, 3, 2)); else purse(sup === 'gulp' ? 0.78 : 1) }
    else if (face === 'idle' || face === 'blink' || face === 'half' || face === 'lookL' || face === 'lookR') rest()
    // (a word's open syllable: a D taller than the happy one, the tongue low in it)
    else if (face === 'talkWide') glad(mw * m, mh, false)
    // (tired: a flat line, sagging at its ends)
    else if (face === 'tired') line(1.8, () => { g.moveTo(-mw * m, mh * 0.5); g.quadraticCurveTo(0, -mh * 0.3, mw * m, mh * 0.5) })
    // (shy: a small wavering line)
    else if (face === 'shy') line(1.7, () => { const w = mw * m / 2.4, h = mh / 1.6
      g.moveTo(-2.4 * w, 0.4 * h); g.bezierCurveTo(-1.4 * w, -0.8 * h, -0.6 * w, 1.2 * h, 0, 0.3 * h); g.bezierCurveTo(0.6 * w, -0.6 * h, 1.4 * w, 1.2 * h, 2.4 * w, 0.2 * h) })
    // (the other half of chewing: shut, the cheek puffed to one side)
    else if (face === 'chew2') line(1.6, () => { g.moveTo(-3 * m, 0.6); g.quadraticCurveTo(-0.4 * m, 1.8, 1.4 * m, 0.2); g.quadraticCurveTo(2.6 * m, -0.6, 3.4 * m, 0.4) })
    else if (face === 'happy' || face === 'proud' || face === 'laugh') glad(mw * m, mh, face === 'laugh')
    else if (face === 'surprised' || face === 'talk') {
      // (an O: tall as they gasp (item 1827: as far down as there's chin for), wider and shallower as they talk)
      const [y0, y1] = span(face === 'talk' ? 0.35 : 0.3), w = mw * (face === 'talk' ? m : Math.sqrt(m))
      mouth(() => g.ellipse(0, (y0 + y1) / 2, w, (y1 - y0) / 2, 0, 0, Math.PI * 2), () => { if (face === 'surprised') lick(y1 + 0.6, w * 0.72, mh * 0.26) })
    }
    // (item 1827: in a flurry, a wide wavering あわわ)
    else if (face === 'panic') {
      const [y0, y1] = span(0.42), mid = (y0 + y1) / 2, half = (y1 - y0) / 2, w = mw * m
      // (its two edges each a wave of its own, the crests of the one over the troughs of the other's)
      const edge = (u: number, up: number) => mid + up * half * Math.min(1, 2.4 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))) * 0.62 + Math.sin(u * Math.PI * 4 + (up > 0 ? 0.5 : -0.3)) * half * 0.42
      mouth(() => {
        for (let i = 0; i <= 30; i++) { const u = i / 30; if (i) g.lineTo(-w + 2 * w * u, edge(u, -1)); else g.moveTo(-w, edge(0, -1)) }
        for (let i = 30; i >= 0; i--) { const u = i / 30; g.lineTo(-w + 2 * w * u, edge(u, 1)) }
      }, () => lick(y1 + 0.2, w * 0.46, half * 0.7))
    }
    // (item 1901, the owner's 「除非很嚴重才有大怒」: cross, held in: the lips pressed to a へ, its corners well down, the lower one pushed out under it. The
    // teeth are the rage's)
    else if (face === 'mad') {
      const w = mw * m
      line(2.7, () => { g.moveTo(-w * 0.8, mh * 0.6); g.quadraticCurveTo(-w * 0.42, -mh * 0.42, 0, -mh * 0.4); g.quadraticCurveTo(w * 0.42, -mh * 0.42, w * 0.8, mh * 0.6) })
      line(1.2, () => { g.moveTo(-w * 0.26, mh * 0.72); g.quadraticCurveTo(0, mh * 0.5, w * 0.26, mh * 0.72) })
    }
    // (item 1827: shouting: wide at its foot, the teeth above and a line of them below)
    else if (face === 'rage') {
      const [y0, y1] = span(0.34), h = y1 - y0, w = mw * m
      mouth(() => {
        g.moveTo(-w * 0.7, y0 + h * 0.04); g.quadraticCurveTo(0, y0 - h * 0.12, w * 0.7, y0 + h * 0.04)
        g.bezierCurveTo(w * 0.98, y0 + h * 0.2, w * 1.1, y1 - h * 0.2, w * 0.86, y1 - h * 0.02)
        g.quadraticCurveTo(0, y1 - h * 0.1, -w * 0.86, y1 - h * 0.02)
        g.bezierCurveTo(-w * 1.1, y1 - h * 0.2, -w * 0.98, y0 + h * 0.2, -w * 0.7, y0 + h * 0.04)
      }, () => {
        lick(y1 - h * 0.02, w * 0.6, h * 0.34)
        g.fillStyle = teeth
        // (the upper row, its two points longer)
        g.beginPath(); g.moveTo(-w, y0 - 2); g.lineTo(-w, y0 + h * 0.2); g.lineTo(-w * 0.62, y0 + h * 0.2); g.lineTo(-w * 0.5, y0 + h * 0.4); g.lineTo(-w * 0.36, y0 + h * 0.18)
        g.quadraticCurveTo(0, y0 + h * 0.12, w * 0.36, y0 + h * 0.18); g.lineTo(w * 0.5, y0 + h * 0.4); g.lineTo(w * 0.62, y0 + h * 0.2); g.lineTo(w, y0 + h * 0.2); g.lineTo(w, y0 - 2); g.closePath(); g.fill()
        g.fillRect(-w, y1 - h * 0.13, 2 * w, h * 0.2)
      })
    }
    // (item 1827: wailing: a laugh's mouth the other way up, its foot quavering)
    else if (face === 'cry') {
      const [y0, y1] = span(0.36), h = y1 - y0, w = mw * m
      mouth(() => {
        g.moveTo(-w, y1 - h * 0.06); g.bezierCurveTo(-w * 1.06, y0 + h * 0.2, -w * 0.5, y0, 0, y0); g.bezierCurveTo(w * 0.5, y0, w * 1.06, y0 + h * 0.2, w, y1 - h * 0.06)
        g.quadraticCurveTo(w * 0.72, y1 + h * 0.1, w * 0.36, y1 - h * 0.06); g.quadraticCurveTo(0, y1 - h * 0.22, -w * 0.36, y1 - h * 0.06); g.quadraticCurveTo(-w * 0.72, y1 + h * 0.1, -w, y1 - h * 0.06)
      }, () => lick(y1 - h * 0.02, w * 0.62, h * 0.32))
    }
    else if (face === 'focused') line(1.7, () => {
      // (item 1209: the staff's a small content smile at their work; the owner's still his straight line at his fire)
      if (staff) { g.moveTo(-3 * m, -0.4); g.quadraticCurveTo(0, 2, 3 * m, -0.4) } else { g.moveTo(-3 * m, 0.4); g.lineTo(3 * m, 0.2) }
    })
    else if (face === 'drink') purse(1)
    // (item 1827: sad, pulled well down, its middle trembling)
    else if (face === 'sad') line(2.3, () => { const w = mw * m
      g.moveTo(-w, mh * 0.62); g.bezierCurveTo(-w * 0.7, -mh * 0.5, -w * 0.3, -mh * 0.52, 0, -mh * 0.16); g.bezierCurveTo(w * 0.3, -mh * 0.52, w * 0.7, -mh * 0.5, w, mh * 0.62) })
    // (munching: a little wobbly line)
    else if (face === 'chew') line(1.6, () => { g.moveTo(-3.4 * m, 0); g.bezierCurveTo(-2 * m, -1.6, -1 * m, 1.6, 0, 0); g.bezierCurveTo(1 * m, -1.6, 2 * m, 1.6, 3.4 * m, 0) })
  })
  // ---- a mole by the mouth
  if (marks.has('mole')) at(Math.max(9.6, mw * look.mouth + 2.4), mouthEl - 3.2, () => { g.fillStyle = '#4a2a20'; g.beginPath(); g.arc(0, 0, 0.85, 0, Math.PI * 2); g.fill() })
  // ---- beads of cold sweat on the brow, in a panic only (item 510, the owner's 「有一些突發狀況的時候老闆或員工會一直冷汗直流」: one stood on the
  // brow of all focused at their work, the owner at his fire all evening)
  // (item 1827: bigger, and one more running down a cheek)
  if (face === 'panic') {
    for (const sd of [-1, 1]) at(sd * 32, 17, () => drop(1.7 * mark))
    at(34, -15, () => drop(1.45 * mark))
  }
}

/** (item 1976) how much there is (of 255) of what's clear on the owner's and the staff's sheets: next to nothing, their skin showing there as before (their material
 * takes a half and over for drawn), yet something to the shadows' pass, which leaves out what's wholly clear in a picture: a lamp behind the stock keeper's head
 * shone out through his face, and only its brows, eyes and mouth cast a shadow on the yard, a skull's. The customers' faces aren't in the picture that pass has */
const CREW_CLEAR = 3
/** every pixel of a painted sheet either there or not (its edges' soft alpha, under the figures' hashed alpha, was a scatter of dots): `clear` where it's not */
function solidify(c: HTMLCanvasElement, clear: number, x = 0, y = 0, w = c.width, h = c.height) {
  const g = c.getContext('2d')!
  const img = g.getImageData(x, y, w, h)
  const d = img.data
  // (and where nothing's drawn, white under the clear: a material that missed the face's own mode multiplies it by the skin and gets the
  // skin, never black (a page hot-swapped mid-play showed a black face))
  for (let i = 3; i < d.length; i += 4) {
    d[i] = d[i] >= 110 ? 255 : clear
    if (d[i] === clear) d[i - 3] = d[i - 2] = d[i - 1] = 255
  }
  g.putImageData(img, x, y)
}

/**
 * (Item 1918) the sheets there are, painted again as an expression's shown more or less strongly: `again` its frames of them (nothing else of the sheet
 * touched), `use` what's done with it then (the texture sent again, its patch in a figure's atlas drawn over). One sheet a frame, the one on the character
 * panel's stand first: all of them at once was some forty pictures sent to the card in the one frame.
 */
type Sheet = { again: (felts: ReadonlySet<string>) => void; use: Set<() => void> }
const SHEETS = new Map<HTMLCanvasElement, Sheet>()
/** the sheet of the one on the character panel's stand */
export const ON_STAND: { c: HTMLCanvasElement | null } = { c: null }
/** `use` done each time the sheet's painted again (the same one told twice: once) */
export function usesSheet(c: HTMLCanvasElement, use: () => void) { SHEETS.get(c)?.use.add(use) }
const dueAgain = new Map<HTMLCanvasElement, Set<string>>()
let painting = 0
function paintNext() {
  painting = 0
  const c = ON_STAND.c && dueAgain.has(ON_STAND.c) ? ON_STAND.c : dueAgain.keys().next().value
  if (!c) return
  const felts = dueAgain.get(c)!, s = SHEETS.get(c)
  dueAgain.delete(c)
  s?.again(felts)
  s?.use.forEach((f) => f())
  if (dueAgain.size) painting = requestAnimationFrame(paintNext)
}
PAINTER.again = (felts) => {
  for (const c of SHEETS.keys()) { const d = dueAgain.get(c) ?? new Set<string>(); felts.forEach((f) => d.add(f)); dueAgain.set(c, d) }
  if (!painting && dueAgain.size) painting = requestAnimationFrame(paintNext)
}
/** a sheet of frames `w` by `h`, `across` to a row, each painted by `paint` at its corner, which says what expression it is by `as`; `clear` where nothing's painted (solidify) */
function paintSheet<F extends string>(c: HTMLCanvasElement, clear: number, frames: readonly F[], w: number, h: number, across: number, as: (f: F) => string, paint: (g: CanvasRenderingContext2D, f: F, x: number, y: number) => void) {
  const g = c.getContext('2d')!
  frames.forEach((f, i) => paint(g, f, (i % across) * w, Math.floor(i / across) * h))
  solidify(c, clear)
  SHEETS.set(c, { use: new Set(), again: (felts) => frames.forEach((f, i) => {
    if (!felts.has(as(f))) return
    const x = (i % across) * w, y = Math.floor(i / across) * h
    g.save()
    g.beginPath(); g.rect(x, y, w, h); g.clip()
    g.clearRect(x, y, w, h)
    paint(g, f, x, y)
    g.restore()
    solidify(c, clear, x, y, w, h)
  }) })
}

/** a canvas whose see-through parts stay see-through when it's packed into an atlas (scene/atlasMerge) */
export type SeeThrough = HTMLCanvasElement & { seeThrough?: boolean }

// ---- the owner's and the staff's: a sheet of four by two frames, each the front of the head itself (blender/boss.py: the head's faces within
// 45 degrees of its middle are the face, their UVs by bearing and elevation, az -45..45 across a frame, el 45..-45 down it)
const SPAN = 45
/** a frame's pixels (sixteen of them now, four by four (item 368): 243 for eight) */
const CELL = 200
/** the frames' rows on the sheet (a fifth since item 1827), and on the sheet the model's face patch was made for (blender/boss.py: four by two) */
const ROWS = 5
const MODEL_ROWS = 2
const crewSheets = new Map<string, THREE.CanvasTexture>()
/** the sheet of faces for the owner (`boss`) or the staff (`male`, `female`), in their kind's design `look` (item 466); `bare`, the owner's
 * with his glasses off (item 1675: only its picture's used, drawn into his atlas over his own as they come off: staff/Boss's setBossBare) */
export function crewFaceSheet(kind: FaceKind, look = 0, bare = false) {
  const key = `${kind}:${look}${bare ? ':bare' : ''}`
  let t = crewSheets.get(key)
  if (t) return t
  const c = document.createElement('canvas') as SeeThrough
  c.width = CELL * 4
  c.height = CELL * ROWS
  c.seeThrough = true
  const k = CELL / (2 * SPAN)
  paintSheet(c, CREW_CLEAR, FACES, CELL, CELL, 4, (face) => face, (g, face, ox, oy) =>
    paintFace(g, { place: (az, el) => [ox + (az + SPAN) * k, oy + (SPAN - el) * k], sx: k, sy: k }, kind, face, lookOf(kind, look), true, bare))
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  crewSheets.set(key, t)
  return t
}

// ---- the customers': a strip of eight frames 256 square each, painted in degrees (az −62 to 62 across, el 42 down to −52; blender/folk.py);
// two rows of them since item 368, three since item 1827 (the face's UVs squeezed to a row's height and slid down to it in FolkFigure's shader)
export const GUEST_ROWS = 3
const guestStrips = new Map<string, HTMLCanvasElement>()
/** the customers' strip of faces for their face type, in its design `look` (item 466), painted as the owner's are */
export function guestFaceStrip(kind: FaceKind, look = 0) {
  const key = `${kind}:${look}`
  let c = guestStrips.get(key)
  if (c) return c
  c = document.createElement('canvas')
  c.width = 2048
  c.height = 256 * GUEST_ROWS
  const as = (face: GuestFace) => (face === 'madShut' ? 'mad' : face === 'sadShut' ? 'sad' : face === 'sip' ? 'idle' : face === 'gulp' ? 'blink' : face === 'ahh' ? 'chew2' : face)
  paintSheet(c, 0, GUEST_FACES, 256, 256, 8, as, (g, face, ox, oy) =>
    paintFace(g, { place: (az, el) => [ox + ((az + 62) / 124) * 256, oy + ((42 - el) / 94) * 256], sx: 256 / 124, sy: 256 / 94 }, kind, as(face), lookOf(kind, look), false, false,
      face === 'madShut' || face === 'sadShut', face === 'sip' || face === 'gulp' || face === 'ahh' ? face : undefined))
  guestStrips.set(key, c)
  return c
}

// ---- a figure's face, made and changed
/** where the face patch is in a figure's one mesh: its vertices (from `start`, `count`), their UVs on the first frame, and a frame's step */
export type FaceRange = { start: number; count: number; base: Float32Array; du: number; dv: number }
/** the face patch's place in the mesh, from the pieces it's built of (the patch's piece at `index`), once the atlas has placed its UVs */
export function faceRange(pieces: { geo: THREE.BufferGeometry }[], index: number): FaceRange | null {
  if (index < 0) return null
  let start = 0
  for (let i = 0; i < index; i++) start += pieces[i].geo.attributes.position.count
  const uv = pieces[index].geo.attributes.uv as THREE.BufferAttribute
  const base = new Float32Array(uv.array as ArrayLike<number>)
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)) }
  // (the model's patch spans a frame of a sheet two rows high; the sheet's five now (items 368, 1827): squeezed to one of them, from its top)
  const k = MODEL_ROWS / ROWS
  for (let i = 1; i < base.length; i += 2) base[i] = v0 + (base[i] - v0) * k
  return { start, count: uv.count, base, du: u1 - u0, dv: (v1 - v0) * k }
}
const RANGES = new WeakMap<THREE.BufferGeometry, FaceRange>()
/** the figure template's mesh's face (kept by its shape: the copies share it) */
export function markFace(mesh: THREE.Mesh, r: FaceRange | null) {
  if (!r) return
  const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute | undefined
  if (uv) { for (let i = 0; i < r.count; i++) uv.setXY(r.start + i, r.base[i * 2], r.base[i * 2 + 1]); uv.needsUpdate = true }
  RANGES.set(mesh.geometry, r)
  // (and on the template itself, for a figure drawn as its template (the owner in the room): its face changed in place)
  mesh.geometry.userData.face = r
}

/**
 * A copy's own shape over its template's: its UVs its own (so its face is its own), and its colours too when `colour` says how (the staff's
 * skin and hair); the rest shared. Undone by the function it gives back: the template's shape put back, only its own attributes let go.
 */
export function ownShape(root: THREE.Object3D, colour?: (m: THREE.Mesh, col: THREE.BufferAttribute) => boolean) {
  const swapped: [THREE.Mesh, THREE.BufferGeometry, THREE.BufferGeometry][] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.geometry
    const face = RANGES.get(src)
    const col = colour && src.attributes.color ? (src.attributes.color as THREE.BufferAttribute).clone() : null
    const coloured = !!col && colour!(m, col)
    if (!face && !coloured) return
    const g = new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, a)
    g.setIndex(src.index)
    if (coloured) g.setAttribute('color', col!)
    if (face) { g.setAttribute('uv', (src.attributes.uv as THREE.BufferAttribute).clone()); g.userData.face = face }
    src.computeBoundingSphere()
    g.boundingSphere = src.boundingSphere
    m.geometry = g
    swapped.push([m, src, g])
  })
  return () => {
    for (const [m, src, g] of swapped) {
      m.geometry = src
      for (const k of Object.keys(g.attributes)) if (g.attributes[k] === src.attributes[k]) g.deleteAttribute(k)
      g.setIndex(null)
      g.dispose()
    }
  }
}

/** setExpression: the face a figure (its copy, made its own by ownShape) shows; a no-op if it's showing it */
export function setFace(root: THREE.Object3D, face: CrewFace) {
  const k = FACES.indexOf(face)
  root.traverse((o) => {
    const m = o as THREE.Mesh
    const r = m.isMesh ? (m.geometry.userData.face as FaceRange | undefined) : undefined
    if (!r || m.geometry.userData.faceNow === k) return
    m.geometry.userData.faceNow = k
    const uv = m.geometry.attributes.uv as THREE.BufferAttribute
    const du = (k % 4) * r.du, dv = Math.floor(k / 4) * r.dv
    for (let i = 0; i < r.count; i++) uv.setXY(r.start + i, r.base[i * 2] + du, r.base[i * 2 + 1] + dv)
    uv.clearUpdateRanges()
    uv.addUpdateRange(r.start * 2, r.count * 2)
    uv.needsUpdate = true
  })
}

/** the faces whose eyes are shut already (a smile's arcs, a gulp's squeeze): no blink, no glance over them */
const SHUT_EYES = new Set<string>(['blink', 'happy', 'proud', 'drink', 'chew', 'chew2', 'laugh', 'cry'])
/** (item 1827) and the faces a blink isn't put over either: the blinking frames have their mouths and their brows at rest, and a wide open or a
 * gritted one would be gone for a moment at every blink. (Item 1855: cross and sad, on them for minutes, have a shut frame of their own: BLINKS_AS) */
const HELD = new Set<string>([...SHUT_EYES, 'mad', 'rage', 'sad', 'surprised', 'panic'])
/** the faces a word's syllables can be said over (the talking frames have their eyes and brows as these have them, near enough) */
const SAID_OVER = new Set<string>(['idle', 'focused', 'tired', 'shy'])
/** (item 1827) and the ones that say them with their own mouths: a word's wide syllable in the bigger face of the two */
const SAID_AS: Readonly<Record<string, string>> = { happy: 'laugh', proud: 'laugh', mad: 'rage' }
/** (item 1855) the held faces that blink all the same, and with what: the crew's cross one screws its eyes up (its sheet's full), the customers' own */
const CREW_BLINKS_AS: Readonly<Record<string, CrewFace>> = { mad: 'drink', sad: 'blink' }
const GUEST_BLINKS_AS: Readonly<Record<string, GuestFace>> = { mad: 'madShut', sad: 'sadShut' }
/** the faces at ease or at work the eyes may leave for a glance aside */
const GLANCES = new Set<string>(['idle', 'focused'])
/** a moment of a face's life (game/faceLife's faceNow) */
type Moment = { blink: 'open' | 'half' | 'shut'; look: -1 | 0 | 1; mouth: 0 | 1 | 2; said?: boolean }
/** (item 1918) an expression set to none of it isn't made: `or` instead */
const shown = <F extends string>(face: F, or: F): F => (tense(face) > 0 ? face : or)
/**
 * The frame for a moment of a face's life (item 368): its eyes half or all shut in a blink (a tired face's heavy lids straight to shut);
 * a word's syllables over a face that can say them, shut, a little open, wide; a glance aside from a face at ease; else the face itself
 */
export function crewFrame(face: CrewFace, m: Moment): CrewFace {
  face = shown(face, 'idle')
  if (m.blink === 'shut' && CREW_BLINKS_AS[face]) return CREW_BLINKS_AS[face]
  if (!HELD.has(face) && m.blink !== 'open') return m.blink === 'shut' || face === 'tired' ? 'blink' : 'half'
  if (m.mouth === 2 && SAID_AS[face]) return shown(SAID_AS[face] as CrewFace, face)
  if (m.mouth && SAID_OVER.has(face)) return shown(m.mouth === 2 ? 'talkWide' : 'talk', face)
  if (m.look && GLANCES.has(face)) return m.look > 0 ? 'lookR' : 'lookL'
  return face
}
/** the same for a customer's strip: chewing by turns (`jaw`), a laugh between a delighted face's words, its mouth shut between two syllables (a
 * mouthful's: the eyes as glad); (item 1933) `munch`, chewing on with their eyes open: the lips out a little between two chews */
export function guestFrame(face: GuestFace, m: Moment, jaw = false, munch = false): GuestFace {
  if (face === 'chew') return jaw ? 'chew' : 'chew2'
  if (munch && !jaw && face === 'idle' && m.blink === 'open' && !m.mouth) return 'sip'
  face = shown(face, 'idle')
  if (m.blink === 'shut' && GUEST_BLINKS_AS[face]) return GUEST_BLINKS_AS[face]
  if (m.said && !m.mouth && face === 'happy') return 'chew2'
  if (!HELD.has(face) && m.blink !== 'open') return m.blink === 'shut' || face === 'tired' ? 'blink' : 'half'
  if (m.mouth === 2 && SAID_AS[face]) return shown(SAID_AS[face] as GuestFace, face)
  if (m.mouth && (face === 'idle' || face === 'tired')) return shown(m.mouth === 2 ? 'talkWide' : 'talk', face)
  if (m.look && face === 'idle') return m.look > 0 ? 'lookR' : 'lookL'
  return face
}

/**
 * Overcooked's squash and stretch, `t` seconds after it's set off (a word said, something picked up): squashed (1.12, 0.88), sprung up
 * (0.95, 1.08) a tenth and a half of a second on, back to its size; [across, up] scales, 1 once it's over (SQUASH_S).
 */
export const SQUASH_S = 0.42
export function squash(t: number): [number, number] {
  if (t < 0 || t > SQUASH_S) return [1, 1]
  const ease = (a: number, b: number, u: number) => a + (b - a) * (1 - (1 - u) * (1 - u))
  if (t < 0.08) { const u = t / 0.08; return [ease(1, 1.12, u), ease(1, 0.88, u)] }
  if (t < 0.23) { const u = (t - 0.08) / 0.15; return [ease(1.12, 0.95, u), ease(0.88, 1.08, u)] }
  const u = (t - 0.23) / 0.19
  return [ease(0.95, 1, u), ease(1.08, 1, u)]
}
