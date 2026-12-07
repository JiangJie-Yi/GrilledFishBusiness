// What the staff (and the owner) say as the day ends and begins, over their heads (game/shopState's STAFF_TALK, App says them): a bubble
// that follows whoever said it as they walk, gone after a few seconds. Only those speaking just now are drawn (each one its own little
// page root, so none are kept about between times).
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@/scene/interact/Html'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import * as THREE from 'three'
import { SPEAKERS, STAFF_IDLE, STAFF_TALK, STAFF_TIRED, type StaffWord } from '@/game/world/shopState'
import { Typed } from '@/ui/kit/Typed'
import { activityOf } from '@/data/staff'
import { Glyph } from '@/ui/art/GameIcons'
import { setTip } from '@/scene/interact/hoverTip'
import { OVERHEAD_MARKS } from '@/scene/people/overheadMarks'

const STYLE = { pointerEvents: 'none' } as const
const Z = [21, 11]
/** over the head, in the figure's own frame (the staff and the owner are one model's size); a little higher than the badges, which sit
 * right over the head */
const HEAD = new THREE.Vector3(0, 1.62, 0)
/**
 * drei's Html goes on drawing its page bit whether or not its group's shown: with the one it follows out of sight (off on a round, gone out
 * of the door), the badge or bubble stayed where it last was (the owner's: a green badge left standing in the aisle). Shown or hidden here,
 * on the page bit itself
 */
const showEl = (el: HTMLElement | null, on: boolean) => { if (el && (el.style.visibility === 'hidden') === on) el.style.visibility = on ? '' : 'hidden' }
const AT = new THREE.Vector3()
/** how many lines may be up over heads at once */
const MAX_LINES = 6

/** (item 1221) the room's camera and the canvas it draws on (StaffWords keeps them here), for the marks over heads drawn in the 3D */
const SAY_VIEW: { cam: THREE.Camera | null; canvas: HTMLCanvasElement | null } = { cam: null, canvas: null }
/** (item 1221) on the page, besides the bubbles: what they keep clear of where it is (a customer's face and calm button, under their own
 * bubble in their label), and what's lifted clear of the rest first itself (the staff's badges, the stock keeper's chip) */
const FIXED = '.g3-label .mood-face, .g3-label .calm', RAISED = '.staff-badges, .staff-status'
/** (px) kept between them; the most a bubble's lifted, and a badge or the chip; how far in from a bubble's sides its tail's root stays (its
 * 20 wide on the flat of its bottom, clear of its corners' 12 round); a tail's own length, and its least; a place one already has taken as
 * that much nearer (so they don't swap about as people move) */
const GAP = 4, MAX_LIFT = 100, MAX_RAISE = 60, TAIL_EDGE = 22, TAIL = 13, TAIL_MIN = 6, HOLD = 10
/** (ms) how long a bubble with no place near its speaker clear of the rest is put away before it's tried again */
const AWAY_MS = 1500
/** (item 1221) how high on the page anything's lifted: the room's top (the canvas's), less GAP (a bubble lifted off the top of the screen
 * was cut off there); whose badges and chip give way this time (see putBubble), and whose gave way the time before */
const TOP = { at: 0 }, YIELDING = new Set<string>(), YIELDED = new Set<string>()
/** a sticker's share of its sprite (the canvas's empty margin round its white edge) */
const MARK_SHARE = 0.8
/** what's been put this time, five numbers each (left, top, right, bottom on the page, and 1 for a bubble or its tail, 2 for a badge or the
 * chip, 0 for the rest), and
 * whose each is (PUT_WHO, one a thing: the data-who of it or of the label it's in, a mark's userData.who; '' no one's): the marks, the faces
 * and buttons, the badges and the chip as they're lifted, then each bubble and its tail as it's put; those near the one being put (NEAR,
 * NEAR_WHO); the moves tried for it. Kept from one time to the next */
const PUT: number[] = [], PUT_WHO: string[] = [], NEAR: number[] = [], NEAR_WHO: string[] = [], DXS: number[] = [], DYS: number[] = []
const putBox = (l: number, t: number, r: number, b: number, k: number, who: string) => { PUT.push(l, t, r, b, k); PUT_WHO.push(who) }
const SPOT = new THREE.Vector3(), SIZE = new THREE.Vector3()
/** a `translate` as the page has it ('none', 'Xpx', 'Xpx Ypx'): its x and y */
const MOVE = { x: 0, y: 0 }
function moveOf(t: string) {
  const i = t.indexOf(' ')
  MOVE.x = parseFloat(t) || 0
  MOVE.y = i < 0 ? 0 : parseFloat(t.slice(i + 1)) || 0
  return MOVE
}
const isShown = (el: HTMLElement) => el.closest('[style*="visibility: hidden"]') === null
/** (item 1221) whose a thing on the page is: the data-who of it or of the label it's in (a customer's `g<id>`, one of the staff's id, the
 * owner's 'owner') */
const whoOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-who]')?.dataset.who ?? ''
/** a line of the staff's or the owner's (not a customer's) */
const ours = (el: HTMLElement) => el.classList.contains('staff-say') || el.classList.contains('boss-say')

/** (item 1221) the marks over heads in the 3D shown just now (scene/people/overheadMarks), carried onto the page with the room's camera: put,
 * each as whose it is (its userData.who) */
function marksOnPage() {
  const { cam, canvas } = SAY_VIEW
  if (!cam || !canvas || !OVERHEAD_MARKS.size) return
  const c = canvas.getBoundingClientRect()
  const p = cam as THREE.PerspectiveCamera, o = cam as THREE.OrthographicCamera
  // (the pixels a unit is at a depth of one, a perspective's; an orthographic's at any)
  const unit = p.isPerspectiveCamera ? (c.height * p.zoom) / (2 * Math.tan(THREE.MathUtils.degToRad(p.fov / 2))) : (c.height * o.zoom) / (o.top - o.bottom)
  for (const s of OVERHEAD_MARKS) {
    if (!s.parent || !chainShown(s)) continue
    SPOT.setFromMatrixPosition(s.matrixWorld)
    const depth = p.isPerspectiveCamera ? -SIZE.copy(SPOT).applyMatrix4(cam.matrixWorldInverse).z : 1
    if (depth < 0.05) continue
    SIZE.setFromMatrixScale(s.matrixWorld)
    const hw = (SIZE.x * unit * MARK_SHARE) / depth / 2, hh = (SIZE.y * unit * MARK_SHARE) / depth / 2
    SPOT.project(cam)
    const x = c.left + ((SPOT.x + 1) / 2) * c.width, y = c.top + ((1 - SPOT.y) / 2) * c.height
    putBox(x - hw, y - hh, x + hw, y + hh, 0, (s.userData.who as string | undefined) ?? '')
  }
}

type Home = { el: HTMLElement; cx: number; b: number; w: number; h: number; born: number; who: string }
/** where one stands unmoved on the page: its place now less the move it has just now, mid-ease (not the move it's easing to: that set it a
 * little higher each time while it eased, and a bubble crept up off its speaker onto the wall); its size as laid out (not as it pops up) */
function homeOf(el: HTMLElement): Home {
  const r = el.getBoundingClientRect(), m = moveOf(getComputedStyle(el).translate)
  return { el, cx: (r.left + r.right) / 2 - m.x, b: r.bottom - m.y, w: r.width > 0 ? el.offsetWidth : 0, h: el.offsetHeight, born: +(el.dataset.born ?? 0), who: whoOf(el) }
}
/** the things put so far within reach of [l, t, r, b]: into NEAR, and whose they are into NEAR_WHO */
function near(l: number, t: number, r: number, b: number) {
  NEAR.length = 0
  NEAR_WHO.length = 0
  for (let i = 0; i < PUT.length; i += 5) {
    if (PUT[i + 2] > l - GAP && PUT[i] < r + GAP && PUT[i + 3] > t - GAP && PUT[i + 1] < b + GAP) {
      NEAR.push(PUT[i], PUT[i + 1], PUT[i + 2], PUT[i + 3], PUT[i + 4])
      NEAR_WHO.push(PUT_WHO[i / 5])
    }
  }
}
/** how much of [l, t, r, b] lies over the things near (each kept GAP from it); not the badges and the chip of the one SKIP's for (giving
 * way to a line of theirs) */
function overOf(l: number, t: number, r: number, b: number) {
  let a = 0
  for (let i = 0; i < NEAR.length; i += 5) {
    if (NEAR[i + 4] === 2 && SKIP.who !== '' && NEAR_WHO[i / 5] === SKIP.who) continue
    const ox = Math.min(r, NEAR[i + 2] + GAP - 1) - Math.max(l, NEAR[i] - GAP + 1)
    if (ox <= 0) continue
    const oy = Math.min(b, NEAR[i + 3] + GAP - 1) - Math.max(t, NEAR[i + 1] - GAP + 1)
    if (oy > 0) a += ox * oy
  }
  return a
}
/** (item 1221) the tail of the bubble being put: the line it goes down (its speaker's middle, where it pointed unmoved), its tip's place
 * unmoved (just over their head), whose it is; x NaN while a badge or the chip is put (no tail) */
const TAIL_AT = { x: NaN, tip: 0, who: '' }
/** (item 1221) whose badges and chip are taken as given way while a bubble of theirs is put ('' none) */
const SKIP = { who: '' }
/** a thing near is the speaker's own: their badge, their chip, their emote, their face and button (not a bubble) */
const ownAt = (i: number) => NEAR[i + 4] !== 1 && TAIL_AT.who !== '' && NEAR_WHO[i / 5] === TAIL_AT.who
/** where the tail down from a bottom at `bottom` ends: on the first thing of its speaker's own across its line below it (not a badge or the
 * chip giving way), else where it pointed unmoved */
function tailEnd(bottom: number) {
  let end = TAIL_AT.tip
  for (let i = 0; i < NEAR.length; i += 5) {
    if (ownAt(i) && !(NEAR[i + 4] === 2 && SKIP.who !== '') && NEAR[i] < TAIL_AT.x + 3 && NEAR[i + 2] > TAIL_AT.x - 3 && NEAR[i + 1] >= bottom - 1 && NEAR[i + 1] < end) end = NEAR[i + 1]
  }
  return end
}
/** how much of the tail from `bottom` down to `end` (all but its tip's last 2 px, on them) lies over the things near that aren't its
 * speaker's own; across another bubble or its tail, four times as much */
function tailOver(bottom: number, end: number) {
  const x = TAIL_AT.x
  let a = 0
  for (let i = 0; i < NEAR.length; i += 5) {
    if (ownAt(i)) continue
    const ox = Math.min(x + 3, NEAR[i + 2]) - Math.max(x - 3, NEAR[i])
    if (ox <= 0) continue
    const oy = Math.min(end - 2, NEAR[i + 3]) - Math.max(bottom, NEAR[i + 1])
    if (oy > 0) a += ox * oy * (NEAR[i + 4] === 1 ? 4 : 1)
  }
  return a
}
const CHOSE = { dx: 0, dy: 0, clear: false }
/**
 * the move for one at [l, t, r, b] (aside up to `aside` either way, lifted up to `lift`) clear of the things near, and a bubble's tail
 * (TAIL_AT) of all but its speaker's own, as near its own place as there is (the moves tried: none, the one it has, just past each thing
 * near either side or over it); the one it has taken as HOLD nearer. None clear (CHOSE.clear false): the least over them
 */
function choose(l: number, t: number, r: number, b: number, aside: number, lift: number, dx0: number, dy0: number) {
  DXS.length = 0
  DYS.length = 0
  DXS.push(0, dx0)
  DYS.push(0, dy0)
  for (let i = 0; i < NEAR.length; i += 5) {
    if (aside > 0) DXS.push(Math.round(NEAR[i] - GAP - r), Math.round(NEAR[i + 2] + GAP - l))
    DYS.push(Math.round(b - NEAR[i + 1] + GAP))
  }
  const tail = TAIL_AT.x === TAIL_AT.x
  let clear = Infinity, least = Infinity
  CHOSE.dx = 0
  CHOSE.dy = 0
  CHOSE.clear = false
  for (const dx of DXS) {
    if (Math.abs(dx) > aside) continue
    for (const dy of DYS) {
      if (dy < 0 || dy > lift || (dy > 0 && t - dy < TOP.at)) continue
      let cost = Math.abs(dx) + dy
      if (Math.abs(dx - dx0) < 1.5 && Math.abs(dy - dy0) < 1.5) cost -= HOLD
      // (none further than a clear one found already)
      if (cost >= clear) continue
      let over = overOf(l + dx, t - dy, r + dx, b - dy)
      if (tail) over += tailOver(b - dy, tailEnd(b - dy))
      if (over === 0) { clear = cost; CHOSE.dx = dx; CHOSE.dy = dy; CHOSE.clear = true }
      else if (clear === Infinity && over * 4 + cost < least) { least = over * 4 + cost; CHOSE.dx = dx; CHOSE.dy = dy }
    }
  }
  return CHOSE
}
/** (item 1221) the badges and the chip, the lowest first, each moved as little as clears what's put: lifted (up only, and so far at most)
 * or aside (at most half its width: still over their own head, not a neighbour's); put */
function raise(list: Home[]) {
  list.sort((p, q) => q.b - p.b)
  TAIL_AT.x = NaN
  for (const x of list) {
    const l = x.cx - x.w / 2, r = x.cx + x.w / 2, t = x.b - x.h, aside = Math.floor(x.w / 2)
    const dx0 = +(x.el.dataset.dx ?? 0), dy0 = +(x.el.dataset.dy ?? 0)
    near(l - aside, t - MAX_RAISE, r + aside, x.b)
    const { dx, dy } = choose(l, t, r, x.b, aside, MAX_RAISE, dx0, dy0)
    putBox(l + dx, t - dy, r + dx, x.b - dy, 2, x.who)
    if (Math.abs(dx - dx0) >= 1 || Math.abs(dy - dy0) >= 1) {
      x.el.dataset.dx = String(dx)
      x.el.dataset.dy = String(dy)
      x.el.style.translate = dx || dy ? `${dx}px ${-dy}px` : ''
    }
  }
}
/** (item 1221) a bubble put (see spreadBubbles), its tail to its speaker; the bubble and its tail put. With no place clear of the rest, not
 * put (false: left as it was), unless it's to be `kept` up (the owner's own: looked for up to twice as high, then the least over the rest) */
function putBubble(x: Home, kept: boolean) {
  const l = x.cx - x.w / 2, r = x.cx + x.w / 2, t = x.b - x.h, el = x.el
  const aside = Math.max(0, Math.floor(x.w / 2 - TAIL_EDGE)), dx0 = +(el.dataset.dx ?? 0), dy0 = +(el.dataset.dy ?? 0)
  const lift = kept ? MAX_LIFT * 2 : MAX_LIFT
  TAIL_AT.x = x.cx
  TAIL_AT.tip = x.b + TAIL - 1
  TAIL_AT.who = x.who
  near(l - aside, t - lift, r + aside, x.b + TAIL)
  // (no place clear with their own badge or chip in the way: those give way while it's up (hidden: the owner's answer at the time,
  // 同一人說話時狀態牌讓位), it put where it would be without them. Once given way, kept so while it's up: tried that way first (they
  // blinked as an emote's pulse let it just fit over them and then not))
  if (x.who !== '' && YIELDED.has(x.who)) SKIP.who = x.who
  const c = choose(l, t, r, x.b, aside, lift, dx0, dy0)
  if (!c.clear && x.who !== '') {
    SKIP.who = SKIP.who === '' ? x.who : ''
    choose(l, t, r, x.b, aside, lift, dx0, dy0)
    if (!c.clear) SKIP.who = ''
  }
  if (!c.clear && !kept) return false
  const dx = c.dx, dy = c.dy, bottom = x.b - dy
  // (its tail down from its bottom over its speaker: to the first thing of theirs on the way (their badge, chip, emote, face), else to where
  // it pointed unmoved)
  const tail = Math.max(TAIL_MIN, Math.round(tailEnd(bottom) - bottom + 2))
  if (SKIP.who !== '') { YIELDING.add(SKIP.who); SKIP.who = '' }
  putBox(l + dx, t - dy, r + dx, bottom, 1, x.who)
  putBox(x.cx - 3, bottom, x.cx + 3, bottom + tail - 2, 1, x.who)
  // (a new one put there at once, as it pops up, and one back from being put away; one already up eased there)
  if (!el.dataset.put) { el.dataset.put = '1'; el.style.transition = 'none' } else if (el.style.transition) el.style.transition = ''
  if (Math.abs(dx - dx0) >= 1 || Math.abs(dy - dy0) >= 1 || Math.abs(tail - +(el.dataset.tail ?? TAIL)) >= 1) {
    el.dataset.dx = String(dx)
    el.dataset.dy = String(dy)
    el.dataset.tail = String(tail)
    el.style.translate = dx || dy ? `${dx}px ${-dy}px` : ''
    el.style.setProperty('--say-dx', `${dx}px`)
    el.style.setProperty('--say-tail', `${tail}px`)
  }
  return true
}

/**
 * The bubbles kept from lying over one another (the owner's: two heads near together, their words piled up unreadable), and (item 1221, the
 * owner's 「有辦法能讓表情跟"Speech Bubbles"不穿透嗎?」 over bubbles piled on one another, on the 疲勞中 badges and on the emotes) clear of
 * everything else over heads. A few times a second, on the page: the marks drawn over heads in the 3D (the staff's emotes, a customer's anger
 * mark, carried onto the page with the room's camera) and a customer's face and calm button, where they are; the staff's badges and the
 * stock keeper's chip, the lowest first, moved as little as clears those; then the bubbles shown: the lines (the staff's and the owner's,
 * then the customers', the newest first: what's being read now, an older one giving way), then the dots of those waiting (the oldest first),
 * each put as near its own place as is clear of all put before it, its tail too: moved aside (its tail's root kept over its speaker, on the
 * flat of its bottom) or lifted (its tail drawn down that much longer to them, ending on the first thing of theirs over their head: their
 * badge, their chip, their emote, their face; across nothing of anyone else's), none lifted off the top of the room's page. A place it has
 * is kept while it's still clear. With no place clear but for their own badge or chip, those give way while it's up (hidden); with none
 * even so, it's put away a moment (AWAY_MS) and tried again (the owner's own never: the least over the rest). Eased there (the CSS's
 * transitions) and back as the way clears; a new one, and one back, put there at once. All read before any is moved (one layout of the page
 * a time)
 */
function spreadBubbles() {
  // (at most so many lines up at once, the newest: the oldest put away (not the dots of those waiting to order); a shop full of talk
  // was a wall of bubbles. The staff's and the owner's first (item 180): among a full shop's talk theirs were the ones put away)
  const lines = [...document.querySelectorAll<HTMLElement>('.g3-say')], bubbles = document.querySelectorAll<HTMLElement>('.g3-bubble')
  const now = performance.now()
  for (const el of bubbles) if (!el.dataset.born) el.dataset.born = String(now)
  lines.sort((a, b) => Number(ours(b)) - Number(ours(a)) || +b.dataset.born! - +a.dataset.born!)
  const over = lines.length > MAX_LINES ? new Set(lines.splice(MAX_LINES)) : null
  // (what's put this time: the marks in the 3D, the faces and buttons, where they are; all of the page's read before any is moved)
  PUT.length = 0
  PUT_WHO.length = 0
  marksOnPage()
  for (const el of document.querySelectorAll<HTMLElement>(FIXED)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 2 && isShown(el)) putBox(r.left, r.top, r.right, r.bottom, 0, whoOf(el))
  }
  const raised = [...document.querySelectorAll<HTMLElement>(RAISED)].filter(isShown).map(homeOf).filter((x) => x.w > 0)
  const room = SAY_VIEW.canvas?.getBoundingClientRect()
  TOP.at = (room ? room.top : 0) + GAP
  YIELDED.clear()
  for (const x of raised) if (x.el.classList.contains('is-yielding')) YIELDED.add(x.who)
  YIELDING.clear()
  // (the bubbles to put: the lines in that order, then the dots of those waiting, the oldest first (a place kept while they wait); not one
  // put away a moment ago)
  const dots = [...bubbles].filter((el) => !el.classList.contains('g3-say')).sort((a, b) => +a.dataset.born! - +b.dataset.born!)
  const homes = [...lines, ...dots].filter((el) => !(+(el.dataset.away ?? 0) > now) && isShown(el)).map(homeOf).filter((x) => x.w > 0)
  raise(raised)
  // (the owner's own (his muttering, his words as the day ends and begins) never put away)
  for (const x of homes) if (!putBubble(x, x.el.classList.contains('boss-say') || x.who === 'owner')) x.el.dataset.away = String(now + AWAY_MS)
  // (the badges and the chip of those whose line has no room over their head otherwise: given way while it's up)
  for (const x of raised) x.el.classList.toggle('is-yielding', YIELDING.has(x.who))
  for (const el of bubbles) {
    const off = !!over?.has(el) || +(el.dataset.away ?? 0) > now
    el.classList.toggle('is-crowded', off)
    // (put where it's to be at once as it's back)
    if (off && el.dataset.put) el.dataset.put = ''
  }
}

/** (item 845) every figure the scene has for one of the staff: the second cook has two while he's out for the floor (his own at the board,
 * Roasting's, and the one GuestBar3D walks), the third cook as the plater too; into `into` */
function figuresOf(scene: THREE.Object3D, id: string, into: THREE.Object3D[]) {
  into.length = 0
  scene.traverse((q) => { if (q.userData.staffId === id) into.push(q) })
  return into
}
/** shown, it and all it's in, and not faded out of a doorway */
const chainShown = (o: THREE.Object3D) => {
  for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible || (q.userData.fade ?? 1) < 0.5) return false
  return true
}
/** of them the one shown just now (the stand-in out walking, item 845: the first found was the one at the board, hidden, and what he said out
 * on the floor never showed), else the first still in the scene */
function shownOf(list: THREE.Object3D[]) {
  for (const q of list) if (q.parent && chainShown(q)) return q
  for (const q of list) if (q.parent) return q
  return null
}
/** one of them gone from the scene (let go of at once, looked for again) */
const anyGone = (list: THREE.Object3D[]) => {
  for (const q of list) if (!q.parent) return true
  return false
}

export const StaffWords = memo(function StaffWords() {
  // (item 1221: the room's camera and its canvas, for the marks over heads in the 3D)
  const cam = useThree((s) => s.camera), canvas = useThree((s) => s.gl.domElement)
  useEffect(() => { SAY_VIEW.cam = cam; SAY_VIEW.canvas = canvas }, [cam, canvas])
  useEffect(() => { const t = window.setInterval(spreadBubbles, 150); return () => window.clearInterval(t) }, [])
  const [words, setWords] = useState<StaffWord[]>([])
  useEffect(() => {
    const t = window.setInterval(() => {
      const now = performance.now()
      for (let i = STAFF_TALK.length - 1; i >= 0; i--) if (STAFF_TALK[i].until < now) STAFF_TALK.splice(i, 1)
      // (one bubble a speaker: a newer word takes an older one's place, never two stacked over one head)
      // (the same person by who they are, not by the id the word was given: the till's words are the owner's when no cashier's hired)
      const who = (id: string) => SPEAKERS.get(id) ?? id
      for (let i = STAFF_TALK.length - 1; i >= 0; i--) if (STAFF_TALK.findIndex((w, k) => k > i && who(w.id) === who(STAFF_TALK[i].id)) >= 0) STAFF_TALK.splice(i, 1)
      setWords((was) => (was.length === STAFF_TALK.length && was.every((w, i) => w.key === STAFF_TALK[i].key) ? was : [...STAFF_TALK]))
    }, 250)
    return () => window.clearInterval(t)
  }, [])
  return <>{words.map((w) => <Word key={w.key} word={w} />)}</>
})

// (item 374: drawn again only as its own props change; every word over a head, and its Html, was drawn again as any one came or went, 5.2 a second)
const Word = memo(function Word({ word }: { word: StaffWord }) {
  // (faded out over its last 0.3 s, as it's taken away)
  const [fadeAt] = useState(() => ({ '--out': `${Math.max(0, word.until - performance.now() - 300)}ms` }) as CSSProperties)
  // (said a character at a time from when it was put up (item 1088): as far on as it already is, its bubble shown a moment after)
  const [since] = useState(() => performance.now() - word.at)
  const g = useRef<THREE.Group>(null)
  const el = useRef<HTMLDivElement>(null)
  const scene = useThree((s) => s.scene)
  /** (item 845) every figure of theirs (a stand-in walking for them as well, out on the floor), the one shown followed */
  const all = useRef<THREE.Object3D[]>([])
  /** (item 804) when the one it's over was last looked for through the scene: not found (gone home, not on tonight), looked for again no more
   * than twice a second, not every frame through all fourteen thousand of the shop's objects */
  const sought = useRef(-1e9)
  useFrame(() => {
    const o = g.current
    if (!o || !o.parent) return
    // (one gone from the scene let go of at once: not followed where it was)
    if (anyGone(all.current)) all.current.length = 0
    if (!all.current.length && performance.now() - sought.current > 500) {
      sought.current = performance.now()
      if (word.id === 'owner') {
        const b = scene.getObjectByName('BossFollow')
        if (b) all.current.push(b)
        // (item 1298: and his figures out on the floor (GuestBar3D's, in a server's stead, at the sink), named so: what he said out there, who
        // broke the glass, never showed, his own at his place hidden meanwhile)
        scene.traverse((q) => { if (q.name === 'owner-floor') all.current.push(q) })
      }
      // (whoever's at the till: the cashier, the owner where there's none)
      else if (word.id === 'role:cashier') {
        let at: THREE.Object3D | null = null, who = 'owner'
        scene.traverse((q) => { if (!at && q.userData.staffRole === 'cashier') { at = q.parent; who = q.userData.staffId ?? who } })
        at ??= scene.getObjectByName('BossFollow') ?? null
        if (at) all.current.push(at)
        // (item 1221: the bubble's theirs, the one at the till's: their badge and emote are what its tail ends on)
        if (el.current) el.current.dataset.who = at ? who : word.id
      } else figuresOf(scene, word.id, all.current)
    }
    const t = shownOf(all.current)
    // (shown only while they are: not while a stand-in walks for them, nor once they've faded out of a doorway)
    let shown = !!t && chainShown(t)
    // (the owner's own words not while the view is his eyes (item 769): they hung in front of the camera)
    if (t && t.name === 'BossFollow' && VIEW_NOW.id === 'boss') shown = false
    o.visible = shown
    showEl(el.current, o.visible)
    if (!t) return
    o.position.copy(o.parent.worldToLocal(t.localToWorld(AT.copy(HEAD))))
  })
  return (
    <group ref={g} visible={false}>
      <Html center zIndexRange={Z} style={STYLE}>
        <div className="g3-label" data-who={word.id} ref={el}><span className={`g3-bubble g3-say staff-say${word.soft ? ' is-mutter' : ''}`} style={fadeAt}><b className="say-who">{SPEAKERS.get(word.id) ?? ''}</b><Typed text={word.text} pace={word.pace} breath={word.breath} since={since} /></span></div>
      </Html>
    </group>
  )
})

/** right over the head, in its middle (the owner's: beside it, it hung behind the cap), in the figure's own frame; the bubble's over it */
const SIDE = new THREE.Vector3(0, 1.43, 0)
const BADGE_Z = [20, 10]
/** what a badge means, in the shop's paper label (the same as everything else pointed at in the room, the owner's), not the browser's own */
const tipOn = (title: string, hint: string) => ({ onPointerEnter: () => setTip({ title, hint }), onPointerLeave: () => setTip(null) })
/** the worn out's debuff, in the page's language */
const TIRED_SAYS: Record<string, [string, string, string]> = {
  zh: ['疲勞中', '疲勞', '能力減半、動作變慢・可安排休息或換班'], ja: ['疲労中', '疲労', '能力半減・動きが遅い・休憩かシフト交代を'],
  en: ['Tired', 'Worn out', 'Half as able, half as quick; give them a rest or a shift off'],
}
type Marks = { tired: boolean; slack: boolean }
const marksOf = (id: string): Marks => ({ tired: STAFF_TIRED.has(id), slack: activityOf(STAFF_IDLE.get(id)) === 'slack' })
/** slacking, in the page's language */
const SLACK_SAYS: Record<string, [string, string]> = {
  zh: ['偷閒中', '沒事做，拿出遊戲機玩一下・疲勞慢慢回復'], ja: ['サボり中', '暇なのでゲーム中・疲れが少し戻る'], en: ['Slacking', 'Nothing to do, so a game: getting a little rest back'],
}

/**
 * Beside each of the staff, what's on them (the owner's): worn out (data/staff's isTired: game/shopState's STAFF_TIRED, App keeps it), a
 * little see-through deep red badge, a bead of sweat and 疲勞中, saying what it means when pointed at; it follows them about, gone as it
 * passes. (No badge for a special skill working by the time of night: the owner's, 2026-11-09, a ▲ and its icon were up over them.)
 */
export const TiredBadges = memo(function TiredBadges() {
  const [on, setOn] = useState<{ id: string; m: Marks }[]>([])
  useEffect(() => {
    const t = window.setInterval(() => {
      const next = [...new Set([...STAFF_TIRED, ...STAFF_IDLE.keys()])].map((id) => ({ id, m: marksOf(id) })).filter((x) => x.m.tired || x.m.slack)
      setOn((was) => (was.length === next.length && was.every((x, i) => x.id === next[i].id && x.m.tired === next[i].m.tired && x.m.slack === next[i].m.slack) ? was : next))
    }, 500)
    return () => window.clearInterval(t)
  }, [])
  return <>{on.map(({ id, m }) => <TiredBadge key={id} id={id} marks={m} />)}</>
})

function TiredBadge({ id, marks }: { id: string; marks: Marks }) {
  const g = useRef<THREE.Group>(null)
  const el = useRef<HTMLSpanElement>(null)
  const scene = useThree((s) => s.scene)
  /** (item 845) every figure of theirs (a stand-in walking for them as well, out on the floor), the one shown followed */
  const all = useRef<THREE.Object3D[]>([])
  /** (item 804) when the one it's over was last looked for through the scene: not found (gone home, not on tonight), looked for again no more
   * than twice a second, not every frame through all fourteen thousand of the shop's objects */
  const sought = useRef(-1e9)
  useFrame(() => {
    const o = g.current
    if (!o || !o.parent) return
    // (one gone from the scene let go of at once: not followed where it was)
    if (anyGone(all.current)) all.current.length = 0
    if (!all.current.length && performance.now() - sought.current > 500) {
      sought.current = performance.now()
      figuresOf(scene, id, all.current)
    }
    const t = shownOf(all.current)
    // (with them: not while they're out of sight (off at the door, or stood in for by the one out on a round))
    // (nor as they fade out of a doorway going home: it went on hanging there, solid, after they'd gone)
    const shown = !!t && chainShown(t)
    o.visible = shown
    showEl(el.current, shown)
    if (!t || !shown) return
    o.position.copy(o.parent.worldToLocal(t.localToWorld(AT.copy(SIDE))))
  })
  const lang = typeof document !== 'undefined' ? document.documentElement.lang : 'zh'
  const tired = () => {
    const [mark, name, says] = TIRED_SAYS[lang] ?? TIRED_SAYS.zh
    return <span key="tired" className="staff-badge is-tired" aria-label={`${name}：${says}`} {...tipOn(name, says)}><Glyph id="drop" size={12} />{mark}</span>
  }
  const slack = () => {
    const [mark, says] = SLACK_SAYS[lang.slice(0, 2)] ?? SLACK_SAYS.zh
    return <span key="slack" className="staff-badge is-slack" aria-label={`${mark}：${says}`} {...tipOn(mark, says)}><Glyph id="gamepad" size={13} />{mark}</span>
  }
  return (
    <group ref={g} visible={false}>
      <Html center zIndexRange={BADGE_Z}>
        <span className="staff-badges" data-who={id} ref={el}>{marks.tired && tired()}{marks.slack && slack()}</span>
      </Html>
    </group>
  )
}
