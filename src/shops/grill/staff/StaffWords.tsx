// What the staff (and the owner) say as the day ends and begins, over their heads (game/shopState's STAFF_TALK, App says them): a bubble
// that follows whoever said it as they walk, gone after a few seconds. Only those speaking just now are drawn (each one its own little
// page root, so none are kept about between times).
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@/scene/interact/Html'
import { FOLLOW_STAND_IN, OWNER_VIEW, VIEW_NOW, ownEyes } from '@/scene/kit/viewNow'
import * as THREE from 'three'
import { SPEAKERS, STAFF_IDLE, STAFF_TALK, STAFF_TIRED, type StaffWord } from '@/game/world/shopState'
import { Typed } from '@/ui/kit/Typed'
import { liveList, type LiveList } from '@/ui/kit/liveList'
import { activityOf } from '@/data/staff'
import { Glyph } from '@/ui/art/GameIcons'
import { setTip } from '@/scene/interact/hoverTip'
import { MARK_SHARE, OVERHEAD_MARKS } from '@/scene/people/overheadMarks'
import { anyGone, chainShown, figuresOf, shownOf } from './staffFigures'
import { DORM_MASK } from '@/scene/props/floors'
import { HANG, PLACED, edgeOf, fitShift, noRoomOver, placeBy, type Side } from '@/game/world/speechEdge'
import { edgeAnchor, hangNow, offScreen, stayShown } from '@/scene/interact/edgeAnchor'
import { AWAY } from '@/scene/kit/away'

const STYLE = { pointerEvents: 'none' } as const
const Z = [21, 11]
/**
 * drei's Html goes on drawing its page bit whether or not its group's shown: with the one it follows out of sight (off on a round, gone out
 * of the door), the badge or bubble stayed where it last was (the owner's: a green badge left standing in the aisle). Shown or hidden here,
 * on the page bit itself
 */
const showEl = (el: HTMLElement | null, on: boolean) => { if (el && (el.style.visibility === 'hidden') === on) el.style.visibility = on ? '' : 'hidden' }
const AT = new THREE.Vector3()
/** how many lines may be up over heads at once */
const MAX_LINES = 6

/** (item 1221) the room's camera and the canvas it draws on (StaffWords keeps them here), for the marks over heads drawn in the 3D; (item
 * 1833) and the page's things over the room, kept as they come and go (OVER_ROOM and LOG) */
const SAY_VIEW: { cam: THREE.Camera | null; canvas: HTMLCanvasElement | null; over: LiveList | null } = { cam: null, canvas: null, over: null }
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
/** (item 1797) the room's frame on the page, GAP in from the canvas's edges: every bubble kept wholly in it (one over a head near an edge
 * was cut off by it); the room's own edges (the canvas's), where the owner's words hang as he's off the screen (scene/interact/edgeAnchor) */
const FRAME = { l: 0, t: 0, r: 0, b: 0 }, ROOM = { l: 0, t: 0, r: 0, b: 0 }
/**
 * (item 1797) The page's things over the room a bubble's kept clear of, as the rest over heads (the 1782 shot: the owner's bubble under the
 * shop's sign): the sign, the round buttons and the cash (top right), the clock and the next-day button, the day's target and crowd, the
 * view's eye, its menu and the guide's fish, the fire and the fullness, the dishes' switcher, the cards and the keys at the foot of the
 * screen, a notice, the red card, the review's pop, the pause and save tags; and the log's lines (LOG: each where the log shows it, not the
 * log's whole height). Measured where they are each time (they come and go, and move)
 */
const OVER_ROOM = '.brand, .tools-toggle, .ai-toggle, .lang-toggle, .speed-toggle, .fridge-toggle, .office-toggle, .auto-toggle, .menu-fold, .money-chip, .till-chip, .game-clock, .game-clock-next, .day-goal, .crowd-chip, .view-reset, .view-menu, .guide-fish, .fire-control, .fullness, .switcher, .guide-card, .boss-keys-row, .unopened-hint, .notice.is-shown, .dorm-down, .ooiri-card, .review-pop, .pause-tag, .autosave-tag', LOG = '.ai-chat'
/** (item 1797) whose bubble's speaker is off the screen this time: the owner's, by the edge his words hang on (put there: putEdge); anyone
 * else's, not shown (out of earshot: what they say to the shop is in the day's log too); the boxes of the page's things over the room
 * (OVER_ROOM), four numbers each, read before anything's moved */
const EDGES = new Map<HTMLElement, Side>(), OFF = new Set<HTMLElement>(), HUD: number[] = []
/** what's been put this time, five numbers each (left, top, right, bottom on the page, and 1 for a bubble or its tail, 2 for a badge or the
 * chip, 3 for the page's things over the room (item 1797: OVER_ROOM), 0 for the rest), and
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
/** (item 2024) a customer's line seldom said (ui/kit/speechStore's `rare`): among the staff's six at once it was put away every time, and the one night in three it's said it was never seen */
const rare = (el: HTMLElement) => el.classList.contains('is-rare')
/** the owner's own (his muttering, his words as the day ends and begins, the till's when it's him at it): never put away */
const kept = (el: HTMLElement) => el.classList.contains('boss-say') || whoOf(el) === 'owner'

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
    if ((NEAR[i + 4] === 2 && SKIP.who !== '' && NEAR_WHO[i / 5] === SKIP.who) || (NEAR[i + 4] === 3 && SKIP.hud)) continue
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
/** (item 1221) whose badges and chip are taken as given way while a bubble of theirs is put ('' none); (item 1797) whether the page's things
 * over the room are let be (a bubble with no place clear of them: put where it'd be without them, as it ever was) */
const SKIP = { who: '', hud: false }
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
    if (ownAt(i) || (NEAR[i + 4] === 3 && SKIP.hud)) continue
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
 * near either side or over it); the one it has taken as HOLD nearer. None clear (CHOSE.clear false): the least over them. (Item 1797) A
 * bubble kept wholly in the room's frame across (FRAME): none of its moves take it over an edge, and one over a head near an edge is moved
 * in off it, as far as that takes (its tail's root slides along its bottom as far as it goes: putBubble)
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
  const fit = tail ? Math.round(fitShift(l, r, FRAME.l, FRAME.r)) : 0
  if (fit) {
    DXS.push(fit)
    aside = Math.max(aside, Math.abs(fit))
  }
  let clear = Infinity, least = Infinity
  CHOSE.dx = 0
  CHOSE.dy = 0
  CHOSE.clear = false
  for (const dx of DXS) {
    if (Math.abs(dx) > aside || (tail && (l + dx < FRAME.l - 0.5 || r + dx > FRAME.r + 0.5))) continue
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
/** (item 1797) the tail's turn for each side it comes out of (its root's place on that side: the CSS's --say-tx and --say-ty; 'b' the
 * bubble's own, at its bottom) */
const TURN: Record<Side, string> = { b: '', t: '180deg', l: '90deg', r: '-90deg' }
/** (item 1797) a bubble's tail put out of its side `side` ('' over its speaker as ever, or put by placeBy: 'b' its bottom too): its root's
 * place on that side and its turn (the CSS's), set only as it changes sides (the bubble eased over to its new place, its tail turned at
 * once) */
function sideTail(el: HTMLElement, side: Side | '') {
  if ((el.dataset.side ?? '') === side) return
  el.dataset.side = side
  // (its moves from the other side's let go of: put afresh)
  el.dataset.dx = el.dataset.dy = el.dataset.mx = el.dataset.my = el.dataset.root = '0'
  delete el.dataset.tail
  const s = el.style
  s.translate = ''
  s.removeProperty('--say-dx')
  s.removeProperty('--say-tail')
  if (side === '' || side === 'b') {
    s.removeProperty('--say-tx')
    s.removeProperty('--say-ty')
    s.removeProperty('--say-turn')
    return
  }
  s.setProperty('--say-turn', TURN[side])
  if (side === 't') {
    s.removeProperty('--say-tx')
    s.setProperty('--say-ty', '1px')
  } else {
    s.setProperty('--say-tx', side === 'l' ? '1px' : 'calc(100% - 1px)')
    s.setProperty('--say-ty', '50%')
  }
}
/** (item 1797) a bubble put by placeBy (game/world/speechEdge) with its tail out of its side `side` (PLACED): the bubble and its tail put,
 * moved there, the tail turned that way, as long as PLACED has it and its root where PLACED has it */
function putPlaced(x: Home, side: Side) {
  const el = x.el, p = PLACED, len = Math.round(p.tail)
  const dx = Math.round(p.l - (x.cx - x.w / 2)), dy = Math.round(x.b - x.h - p.t)
  // (its tail's root, px left of its bottom's (or top's) middle: --say-dx)
  const root = side === 't' || side === 'b' ? Math.round(x.w / 2 - p.root) : 0
  putBox(p.l, p.t, p.l + x.w, p.t + x.h, 1, x.who)
  if (side === 'b') putBox(p.l + p.root - 3, p.t + x.h, p.l + p.root + 3, p.t + x.h + len - 2, 1, x.who)
  else if (side === 't') putBox(p.l + p.root - 3, p.t - len + 2, p.l + p.root + 3, p.t, 1, x.who)
  else if (side === 'l') putBox(p.l - len + 2, p.t + p.root - 3, p.l, p.t + p.root + 3, 1, x.who)
  else putBox(p.l + x.w, p.t + p.root - 3, p.l + x.w + len - 2, p.t + p.root + 3, 1, x.who)
  sideTail(el, side)
  if (!el.dataset.put) { el.dataset.put = '1'; el.style.transition = 'none' } else if (el.style.transition) el.style.transition = ''
  el.dataset.mx = String(p.mx)
  el.dataset.my = String(p.my)
  if (Math.abs(dx - +(el.dataset.dx ?? 0)) >= 1 || Math.abs(dy - +(el.dataset.dy ?? 0)) >= 1 || Math.abs(root - +(el.dataset.root ?? 0)) >= 1
    || Math.abs(len - +(el.dataset.tail ?? TAIL)) >= 1) {
    el.dataset.dx = String(dx)
    el.dataset.dy = String(dy)
    el.dataset.root = String(root)
    el.dataset.tail = String(len)
    el.style.translate = dx || dy ? `${dx}px ${-dy}px` : ''
    el.style.setProperty('--say-dx', `${root}px`)
    el.style.setProperty('--say-tail', `${len}px`)
  }
}
/**
 * (item 1797) The owner's words while he's off the screen (out past an edge, or behind the camera): the point they hang from on the screen's
 * edge his way (scene/interact/edgeAnchor), his bubble in from it, wholly on the screen, its tail out of its side to that edge (a comic's
 * balloon from off the panel), slid along the edge (or in from it) as little as clears the page's things over the room and the bubbles put
 * before it; kept up (his own), the least over them if none's clear
 */
function putEdge(x: Home, side: Side) {
  const px = side === 'l' ? FRAME.l : side === 'r' ? FRAME.r : x.cx, py = side === 't' ? FRAME.t : side === 'b' ? FRAME.b : x.b
  const held = (x.el.dataset.side ?? '') === side
  placeBy(side, px, py, x.w, x.h, TAIL, TAIL_EDGE, FRAME.l, FRAME.t, FRAME.r, FRAME.b, PUT, GAP, held ? +(x.el.dataset.mx ?? 0) : 0, held ? +(x.el.dataset.my ?? 0) : 0, HOLD)
  putPlaced(x, side)
}
const BESIDE = { l: 0, t: 0, mx: 0, my: 0, root: 0, tail: 0, clear: false, ok: false }, BESIDE_SIDES: Side[] = ['l', 'r', 't']
/** (item 1950: the owner from close behind him, his head a good part of the screen: a bubble beside the point over it lay across it) half as wide as his
 * head is, and how far its middle's under the point his words hang from (world) */
const HEAD_HALF = 0.5, HEAD_UNDER = 0.5
/** how many px a unit of the world is on the page at his head, seen from behind him (his own words; anyone else's, any other view: 0) */
function closeUp(x: Home) {
  const cam = SAY_VIEW.cam as THREE.PerspectiveCamera | null
  if (!cam?.isPerspectiveCamera || VIEW_NOW.id !== 'boss' || !(OWNER_VIEW.off > 0) || !kept(x.el)) return 0
  return (ROOM.b - ROOM.t) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.max(0.6, OWNER_VIEW.off))
}
/**
 * (item 1797) One whose head's on the screen but so near its top that their bubble won't go over it (cut off by the top): beside their
 * head instead, level with it, on the side toward the middle of the screen, else the other, else under it (it over their body only as a
 * last choice), its tail out of its side to them, drawn longer as it's moved away (as a lifted one's is, as far as MAX_LIFT), as little
 * moved as clears the rest. None clear: not put (false), unless it's `kept` (the owner's own: the least over the rest on the first side
 * there was a place on)
 */
function putBeside(x: Home, kept: boolean) {
  const px = x.cx, py = x.b + TAIL - 1, had = x.el.dataset.side ?? '', close = closeUp(x), half = close * HEAD_HALF, level = py + close * HEAD_UNDER
  // (item 1950: the side it's on already first: the owner's at the middle of the screen in his own view, his words hopped from one side of him to the
  // other as he was walked)
  BESIDE_SIDES[0] = had === 'l' || had === 'r' ? had : px < (FRAME.l + FRAME.r) / 2 ? 'l' : 'r'
  BESIDE_SIDES[1] = BESIDE_SIDES[0] === 'l' ? 'r' : 'l'
  let side: Side | '' = '', least: Side | '' = ''
  for (const s of BESIDE_SIDES) {
    const held = had === s
    placeBy(s, s === 'l' ? px + half : s === 'r' ? px - half : px, s === 't' ? py : level, x.w, x.h, TAIL, TAIL_EDGE, FRAME.l, FRAME.t, FRAME.r, FRAME.b, PUT, GAP,
      held ? +(x.el.dataset.mx ?? 0) : 0, held ? +(x.el.dataset.my ?? 0) : 0, HOLD, MAX_LIFT)
    if (PLACED.clear) { side = s; break }
    if (kept && PLACED.ok && least === '') { least = s; Object.assign(BESIDE, PLACED) }
  }
  if (side === '') {
    if (least === '') return false
    side = least
    Object.assign(PLACED, BESIDE)
  }
  putPlaced(x, side)
  return true
}
/** (item 1221) the move for a bubble (choose), with no place clear with their own badge or chip in the way: those give way while it's up
 * (hidden: the owner's answer at the time, 同一人說話時狀態牌讓位), it put where it would be without them. Once given way, kept so while it's up:
 * tried that way first (they blinked as an emote's pulse let it just fit over them and then not) */
function chooseFor(x: Home, l: number, t: number, r: number, aside: number, lift: number, dx0: number, dy0: number) {
  if (x.who !== '' && YIELDED.has(x.who)) SKIP.who = x.who
  const c = choose(l, t, r, x.b, aside, lift, dx0, dy0)
  if (!c.clear && x.who !== '') {
    SKIP.who = SKIP.who === '' ? x.who : ''
    choose(l, t, r, x.b, aside, lift, dx0, dy0)
    if (!c.clear) SKIP.who = ''
  }
  return c
}
/** (item 1983) where each bubble's own place was as it was last looked at (its bottom, px down the page), and when (ms); and (item 1950) when
 * it last had no room over its speaker's head */
const LAST = new WeakMap<HTMLElement, { b: number; at: number; short: number }>()
/** whether it's to go beside its speaker's head (noRoomOver), by how fast they're going up the page since (px a second; none known: 0) */
function noRoom(x: Home) {
  const now = performance.now()
  let was = LAST.get(x.el)
  if (!was) LAST.set(x.el, was = { b: x.b, at: now, short: -1e9 })
  const s = (now - was.at) / 1000, up = s > 0.02 && s < 0.5 ? (was.b - x.b) / s : 0
  was.b = x.b
  was.at = now
  const none = noRoomOver(x.b - x.h, up, FRAME.t, !!x.el.dataset.side, (now - was.short) / 1000)
  if (none === 'cut' || none === 'soon') was.short = now
  return none
}
/** (item 1221) a bubble put (see spreadBubbles), its tail to its speaker; the bubble and its tail put. With no place clear of the rest, not
 * put (false: left as it was), unless it's to be `kept` up (the owner's own: looked for up to twice as high, then the least over the rest).
 * (Item 1797) The owner's while he's off the screen, at its edge his way (putEdge); one over a head too near the screen's top, beside it
 * (putBeside); the rest kept wholly on the screen across, their tail's root slid along their bottom over their speaker as far as it goes */
function putBubble(x: Home, kept: boolean) {
  const side = EDGES.get(x.el)
  if (side) { putEdge(x, side); return true }
  // (item 1983: or is about to be, as they walk up the screen: it went out over the top between two looks. No place beside while there's room
  // yet: over their head as ever; the owner's with none beside so too, never put away)
  const none = noRoom(x)
  if (none) {
    if (putBeside(x, kept)) return true
    if (none === 'cut' && !kept) return false
  }
  sideTail(x.el, '')
  const l = x.cx - x.w / 2, r = x.cx + x.w / 2, t = x.b - x.h, el = x.el
  const aside = Math.max(0, Math.floor(x.w / 2 - TAIL_EDGE)), dx0 = +(el.dataset.dx ?? 0), dy0 = +(el.dataset.dy ?? 0)
  const lift = kept ? MAX_LIFT * 2 : MAX_LIFT
  TAIL_AT.x = x.cx
  TAIL_AT.tip = x.b + TAIL - 1
  TAIL_AT.who = x.who
  // (item 1797: as far as it's to be moved in off an edge of the screen too (choose's fitShift))
  const fit = Math.round(fitShift(l, r, FRAME.l, FRAME.r))
  near(Math.min(l - aside, l + fit), t - lift, Math.max(r + aside, r + fit), x.b + TAIL)
  const c = chooseFor(x, l, t, r, aside, lift, dx0, dy0)
  // (item 1797: none clear of the page's things over the room as well (the sign, the buttons, the log): where it'd be without them, partly
  // under them as it ever was, rather than put away (the owner's own: the least over them all))
  if (!c.clear && !kept) {
    SKIP.hud = true
    chooseFor(x, l, t, r, aside, lift, dx0, dy0)
    SKIP.hud = false
  }
  if (!c.clear && !kept) return false
  const dx = c.dx, dy = c.dy, bottom = x.b - dy
  // (its tail down from its bottom over its speaker: to the first thing of theirs on the way (their badge, chip, emote, face), else to where
  // it pointed unmoved)
  const tail = Math.max(TAIL_MIN, Math.round(tailEnd(bottom) - bottom + 2))
  // (item 1797: its tail's root kept over its speaker, as far along its bottom as it goes (off its round corners); a bubble moved in off an
  // edge further than that, its tail where it stops)
  const root = Math.max(-aside, Math.min(aside, dx))
  if (SKIP.who !== '') { YIELDING.add(SKIP.who); SKIP.who = '' }
  putBox(l + dx, t - dy, r + dx, bottom, 1, x.who)
  putBox(x.cx + dx - root - 3, bottom, x.cx + dx - root + 3, bottom + tail - 2, 1, x.who)
  // (a new one put there at once, as it pops up, and one back from being put away; one already up eased there)
  if (!el.dataset.put) { el.dataset.put = '1'; el.style.transition = 'none' } else if (el.style.transition) el.style.transition = ''
  if (Math.abs(dx - dx0) >= 1 || Math.abs(dy - dy0) >= 1 || Math.abs(tail - +(el.dataset.tail ?? TAIL)) >= 1) {
    el.dataset.dx = String(dx)
    el.dataset.dy = String(dy)
    el.dataset.tail = String(tail)
    el.style.translate = dx || dy ? `${dx}px ${-dy}px` : ''
    el.style.setProperty('--say-dx', `${root}px`)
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
 * a time). Item 1797: all kept wholly in the room's frame and clear of the page's things over the room (OVER_ROOM: the sign, the buttons,
 * the log); one whose speaker's off the screen not shown (nor counted among the lines up), but the owner's, brought in to the edge his way
 */
function spreadBubbles() {
  // (item 1872: put away, nobody to see them: not laid out, the page's own layout not asked for)
  if (AWAY.on) return
  // (at most so many lines up at once, the newest: the oldest put away (not the dots of those waiting to order); a shop full of talk
  // was a wall of bubbles. The staff's and the owner's first (item 180): among a full shop's talk theirs were the ones put away)
  // (item 1833: looked for in the canvas's layer, where every label is, not the whole page; nothing up over anyone's head, nothing to do)
  const labels = SAY_VIEW.canvas?.closest('.canvas-layer') ?? document
  const lines = [...labels.querySelectorAll<HTMLElement>('.g3-say')], bubbles = labels.querySelectorAll<HTMLElement>('.g3-bubble')
  const badges = labels.querySelectorAll<HTMLElement>(RAISED)
  if (!bubbles.length && !badges.length) return
  const now = performance.now()
  for (const el of bubbles) if (!el.dataset.born) el.dataset.born = String(now)
  // (item 1797: the room on the page (the canvas's) and the frame kept in it; whose speaker's off it, by where their label hangs (its
  // bottom's middle, the point over their head): the owner's to the edge his words hang on (edgeAnchor's); anyone else's not shown if it'd
  // be cut off by the frame (shown as ever while it's wholly in it: one just under the screen's foot, their words over them on it))
  const room = SAY_VIEW.canvas?.getBoundingClientRect()
  ROOM.l = room ? room.left : 0
  ROOM.t = room ? room.top : 0
  ROOM.r = room ? room.right : innerWidth
  ROOM.b = room ? room.bottom : innerHeight
  FRAME.l = ROOM.l + GAP
  FRAME.t = ROOM.t + GAP
  FRAME.r = ROOM.r - GAP
  FRAME.b = ROOM.b - GAP
  EDGES.clear()
  OFF.clear()
  for (const el of bubbles) {
    const r = el.parentElement?.getBoundingClientRect()
    if (!r || r.width === 0) continue
    const ax = (r.left + r.right) / 2, ay = r.bottom, side = edgeOf(ax, ay, ROOM.l, ROOM.t, ROOM.r, ROOM.b)
    if (side === '') continue
    // (the owner's hung on the edge (edgeAnchor's, not past it: his words asleep hang where his Zz rise, as they ever did))
    if (kept(el) && ax >= ROOM.l - 1 && ax <= ROOM.r + 1 && ay >= ROOM.t - 1 && ay <= ROOM.b + 1) { EDGES.set(el, side); continue }
    const x = homeOf(el)
    if (x.w > 0 && (x.cx - x.w / 2 < FRAME.l || x.cx + x.w / 2 > FRAME.r || x.b - x.h < FRAME.t || x.b > FRAME.b)) OFF.add(el)
  }
  const said = OFF.size ? lines.filter((el) => !OFF.has(el)) : lines
  said.sort((a, b) => Number(rare(b)) - Number(rare(a)) || Number(ours(b)) - Number(ours(a)) || +b.dataset.born! - +a.dataset.born!)
  const over = said.length > MAX_LINES ? new Set(said.splice(MAX_LINES)) : null
  // (what's put this time: the marks in the 3D, the faces and buttons, where they are; all of the page's read before any is moved)
  PUT.length = 0
  PUT_WHO.length = 0
  marksOnPage()
  for (const el of labels.querySelectorAll<HTMLElement>(FIXED)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 2 && isShown(el)) putBox(r.left, r.top, r.right, r.bottom, 0, whoOf(el))
  }
  // (item 1797: the page's things over the room, where they are: kept clear by the bubbles (put after the badges and the chip, which
  // keep to their own heads as ever); item 1833: only with a bubble up to keep clear of them)
  HUD.length = 0
  let log: HTMLElement | null = null
  for (const el of bubbles.length ? SAY_VIEW.over?.all() ?? [] : []) {
    if (el.matches(LOG)) { log ??= el; continue }
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0 && r.right > ROOM.l && r.left < ROOM.r && r.bottom > ROOM.t && r.top < ROOM.b && getComputedStyle(el).visibility !== 'hidden') HUD.push(r.left, r.top, r.right, r.bottom)
  }
  // (the log's lines where the log shows them: those scrolled up out of it not)
  if (log && log.childElementCount) {
    const c = log.getBoundingClientRect()
    for (const li of log.children) {
      const r = li.getBoundingClientRect(), t = Math.max(r.top, c.top), b = Math.min(r.bottom, c.bottom)
      if (r.width > 0 && b > t) HUD.push(r.left, t, r.right, b)
    }
  }
  const raised = [...badges].filter(isShown).map(homeOf).filter((x) => x.w > 0)
  TOP.at = FRAME.t
  YIELDED.clear()
  for (const x of raised) if (x.el.classList.contains('is-yielding')) YIELDED.add(x.who)
  YIELDING.clear()
  // (the bubbles to put: the lines in that order, then the dots of those waiting, the oldest first (a place kept while they wait); not one
  // put away a moment ago)
  const dots = [...bubbles].filter((el) => !el.classList.contains('g3-say')).sort((a, b) => +a.dataset.born! - +b.dataset.born!)
  const homes = [...said, ...dots].filter((el) => !(+(el.dataset.away ?? 0) > now) && !OFF.has(el) && isShown(el)).map(homeOf).filter((x) => x.w > 0)
  raise(raised)
  for (let i = 0; i < HUD.length; i += 4) putBox(HUD[i], HUD[i + 1], HUD[i + 2], HUD[i + 3], 3, '')
  // (the owner's own (his muttering, his words as the day ends and begins) never put away)
  for (const x of homes) if (!putBubble(x, kept(x.el))) x.el.dataset.away = String(now + AWAY_MS)
  // (the badges and the chip of those whose line has no room over their head otherwise: given way while it's up)
  for (const x of raised) x.el.classList.toggle('is-yielding', YIELDING.has(x.who))
  for (const el of bubbles) {
    const off = !!over?.has(el) || +(el.dataset.away ?? 0) > now || OFF.has(el)
    el.classList.toggle('is-crowded', off)
    // (put where it's to be at once as it's back)
    if (off && el.dataset.put) el.dataset.put = ''
  }
}

export const StaffWords = memo(function StaffWords() {
  // (item 1221: the room's camera and its canvas, for the marks over heads in the 3D)
  const cam = useThree((s) => s.camera), canvas = useThree((s) => s.gl.domElement)
  useEffect(() => { SAY_VIEW.cam = cam; SAY_VIEW.canvas = canvas }, [cam, canvas])
  useEffect(() => {
    const over = SAY_VIEW.over = liveList(`${OVER_ROOM}, ${LOG}`, document.body), t = window.setInterval(spreadBubbles, 150)
    return () => { window.clearInterval(t); over.stop(); if (SAY_VIEW.over === over) SAY_VIEW.over = null }
  }, [])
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
  const scene = useThree((s) => s.scene), camera = useThree((s) => s.camera)
  /** (item 1797) the owner's words, or the till's (his while it's him at it): kept on the screen while he's off it */
  const edge = word.id === 'owner' || word.id === 'role:cashier'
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
        // (item 1960: and up in the room with those living in)
        scene.traverse((q) => { if (q.name === 'owner-floor' || q.name === 'owner-visit') all.current.push(q) })
      }
      // (whoever's at the till: the cashier, (item 1549) the manager where there's none, the owner where there's neither)
      else if (word.id === 'role:cashier') {
        let at: THREE.Object3D | null = null, who = 'owner'
        for (const role of ['cashier', 'manager']) if (!at) scene.traverse((q) => { if (!at && q.userData.staffRole === role) { at = q.parent; who = q.userData.staffId ?? who } })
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
    // (item 1386: nor over a figure of him out on the floor's jobs while the view's through its eyes)
    if (t && (t.name === 'BossFollow' || t === FOLLOW_STAND_IN.obj) && ownEyes()) shown = false
    // (item 1797: the till's words hang on the screen's edge as the owner's do (whoever's at it is known only here, a moment on): one of
    // the staff at it off the screen (out past an edge, behind the camera), theirs not shown, as anyone else's off it (spreadBubbles))
    // (over the head, in the figure's own frame (the staff and the owner are one model's size); a little higher than the badges, which sit right over
    // the head)
    if (t) t.localToWorld(AT.set(0, hangNow(t, HANG.usual, camera), 0))
    if (shown && edge && el.current?.dataset.who !== 'owner' && offScreen(AT, camera)) shown = false
    o.visible = shown
    showEl(el.current, o.visible)
    if (!t) return
    // (item 1684: over one in the room upstairs (two living in talking there): shown while it's the floor drawn, not while the shop is; the
    // page's rule hides every other label upstairs, styles/stage.css. Item 1833: told on the label's own box beside the canvas (drei's), the
    // one the rule hides: a rule that asked each box what was in it was worked out anew for every label that moved, every frame)
    const up = t.layers.mask === DORM_MASK, box = el.current?.closest('.canvas-layer > div > div')
    if (box && box.classList.contains('is-up') !== up) box.classList.toggle('is-up', up)
    o.position.copy(o.parent.worldToLocal(AT))
  })
  return (
    <group ref={g} visible={false}>
      {/* (item 1797: the owner's (and the till's, his while he's at it) hang on the screen's edge while he's off it (scene/interact/
          edgeAnchor), behind the camera too (drei hid them there), to be brought in from it (spreadBubbles' putEdge)) */}
      <Html center zIndexRange={Z} style={STYLE} calculatePosition={edge ? edgeAnchor : undefined} onOcclude={edge ? stayShown : undefined}>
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
