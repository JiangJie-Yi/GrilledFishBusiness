// The stone lantern on the gravel left of the way in's steps (item 1260, the owner's 「我在 public/models 有新增
// japanese_stone_lantern.glb，幫我放置在紅圈這，然後把文字「春日社」拿掉，記得重新拓鋪後改檔名。」): blender/stonelantern.py's, the owner's model
// (Sahir Virmani's "Japanese Stone Lantern", CC BY 4.0) made again low, 558 triangles, its colours baked from it and the writing cut down
// its post painted out. Its window's paper lit from within, as the door's lanterns' is: its own picture its glow, so the lattice over it
// stays dark; no light of its own. (Item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」, a shot of it lit at night: it came on by itself
// with the door's lanterns (the `door` circuit), or after dark whatever that switch (item 1318)) what lights it now is a candle in its fire
// box, lit by hand: each evening the owner walks out to it (lanternRound.tsx), swings open the little door its street window is, strikes a
// long match and lights the candle, and shuts the door again; it burns through the night and is out by daybreak (game/world/stoneCandle).
// Its window's door hung on its side away from the steps (he stands off its other corner, on the gravel before the lower step); inside,
// seen only with it open, the fire box's walls (lit by the flame), the candle and its flame. (Item 1383, the owner's 「白天會自己熄滅，然後
// 燈籠顏色要有變化」, a shot of it by day, its paper yellow as if lit) out, its paper's the white-grey of washi by day, a dim grey by night
// (its paper's own picture was the yellow of a lit paper); lit (from dusk now), its glow's a pale gold, deepening to an amber as the dark
// comes, an orange-red as it gutters at daybreak. (Item 1388, the owner's 「門口石燈籠，也可手動打開，自己點蠟燭，會慢慢燒完(比照真實生活)」)
// its candle burns down as the clock goes, shorter all night (game/world/stoneCandle's Candle: a new one lit at dusk is burnt down at
// daybreak); a click at it is the player's own hand at it, as the research's grilling is: out, its little door swung open, a burnt-down
// candle changed for a new one, a match struck at its window and carried in to the wick, the door shut again; lit, the door opened and the
// flame blown out, a thread of smoke going up off the wick, what's left kept for the next time. Its label says what a click does and how
// long the candle has left.
// (Item 1652, the owner's 「這解說有點攏長，講重點即可，然後初次打開蠟燭會突然現行?! 應該是本來就有，然後老闆去點。如果手動的話就是打開後，旁邊有
// 火柴盒可以點，細節要做到。」 and 「火柴盒與蠟燭也是耗材之一」) nothing in it comes out of nowhere now: a burnt-down candle's changed with the door
// open (the stub lifted out and stood in the back corner, the spare lying at the back stood up in its place; it was shrunk away and a new one
// grown from nothing), and lit with the door shut it's seen through the paper (its flame a brighter patch, its body a soft shadow under it). A
// click opens the little door and leaves it open a while; the matchbox kept on the fire box's floor beside the candle is what lights it (taken
// up to the window, its drawer pushed open, a match taken out and struck along its side, the box set down, the wick lit, the match shaken out
// and laid down, the door shut), or the door shuts by itself. Each lighting takes a match from stock and a new candle a candle; with none, the
// labels say so. Its label's two lines: lit or out and how long it has left, and what a click does.
// (Item 1811, the owner's 「蠟燭僅需一根除非有換掉，要換記得要去儲藏室拿，然後蠟燭要大根點、有點黃白，燃燒時會滴，且會呈現燃燒度幾%，打開石燈籠時會渲染，
// 關閉時就關掉，他要有小燭台。要熄滅必須用手去點一下，要點燃就必須拖曳火柴盒放上去。」, a shot of its open door with the matchbox at the front, the candle
// in the middle and the spare lying at the back, ringed) one candle in it, half as big again, a yellowish ivory, stood in a small brass
// candlestick (blender/matchbox.py's CandleDish); its wax runs down it and drips as it burns (candleWax.ts). A click at the lantern only
// opens its little door, or shuts it. In there the candle's its own thing to click: burning, its flame's pinched out; burnt down, the owner's
// asked to bring a new one from the stock room (STONE_CANDLE.ask: lanternRound.tsx), the old one gone in his hand. The matchbox is dragged
// onto the candle to light it (boxHand.ts); let go of short of it, it goes back to its place. The door stays open after, the candle seen
// burning, till it's clicked shut or left alone a while (stoneCandle's HAND_WAIT, begun again with whatever's done in there). The labels
// say how much of it's burnt, a share of a new one.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { skyAt, type Sky } from '@/game/world/clock'
import { candleFlick } from '@/game/world/candleFlick'
import {
  HAND_LIGHT, HAND_OPEN, HAND_SNUFF, LIGHT_CHANGE, SWAP_NEW, absMin, beatFrom, beatsS, boxUpAt, burningAt, burntPct, caughtAt, clickTurn, doorOpenAt,
  drawerAt, flameLeft, glowWarmth, handPlan, hasBeat, leftAt, lightBeat, lightCandle, matchAt, minsLeft, snuffAt, snuffCandle, swapAt, swapParts,
  waitingAt, wispAt, type Beats,
} from '@/game/world/stoneCandle'
import { CANDLE as CANDLE_ID, MATCH as MATCH_ID, inBox } from '@/game/stock/candleStock'
import { SUPPLIES, handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { NO_RAY } from '@/scene/interact/pickable'
import { TIP_AIM, dropTip, figureCursorOn, setTip } from '@/scene/interact/hoverTip'
import { HOVER, dropGlow, glowLeave, glowOnly } from '@/scene/interact/hoverGlow'
import { GRABBING } from '@/scene/people/FigureHit'
import { boxSetSound, drawerSound, lanternDoorSound, matchRattleSound, matchStrikeSound, pinchSound } from '@/shops/grill/sounds/candleSound'
import { EARTH_Y, GRAVEL_Y } from './fixedSizes'
import { FLAME_CORE_MAT, FLAME_GEO, FLAME_MAT, STONE_CANDLE, WISP_MAT, flicker, letGoIfGone, roundNow, setCandle } from './candleParts'
import { CANDLE, SEAT, WAX_SHAPES, WICK_MAT, candleH, candleShape, makeWax, poolAt, sizeCandle, waxGlow } from './candleWax'
import { CURSOR_GRAB, boxHand } from './boxHand'

const URL = import.meta.env.BASE_URL + 'models/stoneLantern.glb'
useGLTF.preload(URL)
/** (item 1652) the matchbox kept in its fire box (blender/matchbox.py: its sleeve, its drawer and the match heads in it, a match, a spent one;
 * item 1811: and the candle's brass stand) */
const BOX_URL = import.meta.env.BASE_URL + 'models/matchbox.glb'
useGLTF.preload(BOX_URL)
const TITLE = '【門口】石燈籠', BOX_TITLE = '【石燈籠】火柴盒', CANDLE_TITLE = '【石燈籠】蠟燭'
/** (item 1652) how many of a thing there are in stock (the shop's: bar's SUPPLIES); none running (the editor's page), as many as wanted */
const stockOf = (id: string) => { const n = SUPPLIES.has(id); return n < 0 ? Infinity : n }
/** (item 1652) matches left in the box kept in it (as many as wanted: some) */
const boxMatches = () => { const n = stockOf(MATCH_ID); return n === Infinity ? 1 : inBox(n) }
const nowMin = () => { const c = getClock(); return absMin(c.day, c.minute) }
/** (item 1811) what the matchbox does to the candle now: lights it, or what keeps it from it (stoneCandle's handPlan); 'lit': it burns */
const planNow = () => { const now = nowMin(), c = STONE_CANDLE.candle; return burningAt(c, now) ? 'lit' as const : handPlan(c, now, stockOf(MATCH_ID)) }
/** (item 1652) whether its little door's open waiting for something to be done in there (the hand's HAND_OPEN, its 'wait') */
const waiting = () => { const h = STONE_CANDLE.hand; return h.t >= 0 && h.beats === HAND_OPEN && waitingAt(h.t, h.beats) }
/** (item 1652) whether the player's hand is at it otherwise (opening its door, lighting it, putting it out, shutting the door): nothing more
 * to be done with it till it's done */
const handBusy = () => STONE_CANDLE.hand.t >= 0 && !waiting()
/** (item 1652) what's missing, as the labels say it */
const NO_MATCH = '沒有火柴了：到庫存補貨', NO_CANDLE = '沒有蠟燭了：到庫存補貨'
/** (item 1811) how it stands: burning or out, and how much of it's burnt; or burnt down */
function stateNow(short = false) {
  const now = nowMin(), c = STONE_CANDLE.candle, pct = burntPct(c, now)
  return pct >= 100 ? '蠟燭燒完了' : short ? `已燒 ${pct}%` : `${burningAt(c, now) ? '點著' : '熄著'}・已燒 ${pct}%`
}
/** (item 1811) him on his way with a new candle, or asked for one; none (the candle's not burnt down, or he isn't) */
const fetching = () => minsLeft(STONE_CANDLE.candle, nowMin()) <= 0 && (STONE_CANDLE.ask || roundNow() === 'way')
/**
 * (item 1388; item 1652, the owner's 「這解說有點攏長，講重點即可」: what it is and how it's lit dropped; item 1811: how much of it's burnt, for how
 * long it had left) what its label says, two lines: lit or out and how much of its candle's burnt; what a click does now (lines between ｜,
 * pieces between ・: data/tipText's in Japanese and English). (Item 1782) the owner at its window: his, a click does nothing; on his way out
 * to it: it says so
 */
function hintNow() {
  const state = stateNow(), round = roundNow()
  if (round === 'at') return `${state}｜${STONE_CANDLE.beats === LIGHT_CHANGE ? '老闆正在換蠟燭' : '老闆正在點'}`
  if (waiting()) return `${state}｜點一下：關上`
  if (handBusy()) return state
  if (fetching()) return `${state}｜老闆去倉庫拿新的・點一下：打開`
  return `${state}｜${round === 'way' ? '老闆正要去點・' : ''}點一下：打開`
}
/** (item 1811) the candle's label, with the door open: how much of it's burnt, and what's to be done with it now */
function candleHint() {
  const state = stateNow(true), p = planNow()
  if (roundNow() === 'at' || !waiting()) return state
  if (p === 'lit') return `${state}｜點一下：捏熄`
  if (p === 'light') return `${state}｜拖火柴盒過來：點燃`
  if (p === 'match') return `${state}｜${NO_MATCH}`
  if (fetching()) return `${state}｜已請老闆去倉庫拿`
  return `${state}｜${stockOf(CANDLE_ID) > 0 ? '點一下：請老闆換新的' : NO_CANDLE}`
}
/** (item 1652) the matchbox's label: how many matches are left in it; with the door waiting, what it's for, or what's missing */
function boxHint() {
  const n = stockOf(MATCH_ID), left = n === Infinity ? '' : inBox(n) > 0 ? `這盒剩 ${inBox(n)} 根` : '這盒空了', p = planNow()
  const next = !waiting() || roundNow() === 'at' || p === 'lit' ? '' : p === 'light' ? '拖到蠟燭上：點燃' : p === 'match' ? NO_MATCH : '蠟燭燒完了'
  return [left, next].filter(Boolean).join('｜')
}
/** (item 1811) the hand's beats begun: `beats` from the first */
function handOn(beats: Beats) {
  const h = STONE_CANDLE.hand
  h.beats = beats
  h.t = 0
  h.heard = 0
  h.done = false
  h.snuff = beats === HAND_SNUFF
  h.flame = h.snuff ? flameLeft(STONE_CANDLE.candle, nowMin()) : 1
}
/** (item 1811) the door left open again, waiting from now: something's been done in there, or is being */
function waitOn() {
  const h = STONE_CANDLE.hand
  h.beats = HAND_OPEN
  h.t = beatFrom(HAND_OPEN, 'wait')
  h.heard = 1
  h.snuff = false
}
/** (item 1388; item 1652; item 1811: lit or not, only its little door) the player's hand set to it (a click at the lantern): its little door
 * opened and left open a while (HAND_OPEN), or, open and waiting so, shut now; not while the hand's at anything else in there. (Item 1782, the
 * owner's 「我現在沒法手動點燃他」) not while the owner's at its window (stoneCandle's clickTurn), only; something of a round left holding it with
 * none going, let go of first (candleParts' letGoIfGone) */
function handTo() {
  const h = STONE_CANDLE.hand
  letGoIfGone(performance.now())
  if (clickTurn(roundNow()) === 'his') return false
  if (waiting()) { h.t = beatFrom(HAND_OPEN, 'close'); return true }
  if (h.t >= 0) return false
  handOn(HAND_OPEN)
  return true
}
/** (item 1811) the matchbox let go of on the candle, the door waiting: it's lit; on his way out to it, he's to turn back (item 1782: the hand's
 * at it) */
function boxTo() {
  if (!waiting() || planNow() !== 'light' || clickTurn(roundNow()) === 'his') return false
  if (clickTurn(roundNow()) === 'recall') STONE_CANDLE.recall = true
  handOn(HAND_LIGHT)
  STONE_CANDLE.took = 0
  return true
}
/** (item 1811) the candle clicked, the door waiting: burning, its flame pinched out; burnt down, the owner asked for a new one (there's one in
 * stock, he's not on his way with it already); nothing else */
function candleTo(): 'snuff' | 'ask' | null {
  if (!waiting() || clickTurn(roundNow()) === 'his') return null
  const p = planNow()
  if (p === 'lit') { handOn(HAND_SNUFF); return 'snuff' }
  if (p !== 'burnt' || fetching() || stockOf(CANDLE_ID) < 1) return null
  STONE_CANDLE.ask = true
  STONE_CANDLE.restUntil = 0
  return 'ask'
}
/** (item 1316, the owner's 「並把它顏色調亮」) its stone and frame lighter than the baked picture: the picture's colour times this (its paper as
 * it was: its own glow) */
const BODY_LIFT = 2.8
/** (item 1365) how far its window's little door swings open (radians: square to the window, clear of the post beside its hinge) */
const DOOR_SWING = Math.PI / 2
/** (the model's own units) the fire box inside: how far in from the paper its walls are drawn, how far under the paper's foot its floor
 * (the platform's top, under the sill's bars) is. (The candle's own sizes: candleWax.ts) */
const INSIDE = { inset: 0.005, floor: 0.025 }
/** (item 1811) the flame's light on the fire box's walls: bright round it, falling off to the corners (a round patch, its middle kept at the flame's
 * height: WALL_LIT's `y`). With the door left open they're looked at a while now; one flat colour they went from orange to lemon as it flickered */
const WALL_LIT = (() => {
  const N = 48, d = new Uint8Array(N * N * 4)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = Math.min(1, Math.hypot((i + 0.5) / N - 0.5, ((j + 0.5) / N - 0.5) * 0.9) * 2), v = Math.round(255 * (0.13 + 0.87 * (1 - r) ** 1.7))
    d.set([v, v, v, 255], (j * N + i) * 4)
  }
  const t = new THREE.DataTexture(d, N, N)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
})()
/** the fire box's walls (soot-dark, warmed by the flame): made once (one lantern), its program with the rest's */
const WALL_MAT = new THREE.MeshToonMaterial({ color: '#2f241c', emissiveMap: WALL_LIT })
const WALL_GLOW = new THREE.Color('#f07f2a')
/** (item 1811) a pinched-out wick's ember */
const EMBER = new THREE.Color('#ff4a12')
/** (item 1388, the model's own units, as the candle's) how far a blown-out wick's smoke goes up, how thick and how tall it is */
const WISP = { rise: 0.06, w: 0.008, h: 0.05 }
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const FL = { h: 1, w: 1, lean: 0 }
/**
 * (item 1652, the model's own units, from the fire box's axis on its floor: +x along the window toward the steps, +z out to the street, y up)
 * where things are kept in it: the matchbox on the floor before the candle, away from the steps, its long side along the window, its label
 * up, its drawer to slide out toward the candle's side; a spent match laid on the floor before the candle on the steps' side (`turn`: its
 * stick's way about the up). Clear of the candle's stand (0.045 round), the walls (0.108 out) and each other by 4 mm and more. (Item 1811: no
 * spare candle lying at the back, nor a stub stood in the corner)
 */
const KEPT = { box: { x: -0.066, z: 0.078 }, spent: { x: 0.035, z: 0.066, turn: -0.35 } }
/**
 * (item 1652) the matchbox taken up to the window for a match: its middle along the window and out from the axis (its front half out of the
 * window, where the hand that holds it is), its foot over the floor (clear over the window's sill, 0.025 high); its drawer slid out this far
 * toward the candle's side. The match taken out near the drawer's end, struck along the box's front (the street's side) from `from` to `to`
 * (along it from its middle), brought up and out as it flares (`up` over the box's foot, `out` before its face)
 */
const LIFT = { x: -0.04, z: 0.1, y: 0.045, drawer: 0.034 }
const STRIKE = { from: 0.026, to: -0.024, up: 0.05, out: 0.04 }
/** (item 1652) the match's head held to the wick (toward the window from it, up it a little); drawn back toward the window and up to be
 * shaken out; how far its head's shaken from side to side */
const WICK_HOLD = { out: 0.006, up: 0.002 }, SHAKE = { out: 0.065, up: 0.03, wag: 0.008 }
/** (item 1652) a match's flame (the model's units: how tall, how wide a share of FLAME_GEO's); how long an empty box is shaken (seconds) */
const MATCH_FLAME = { h: 0.048, w: 0.034 }, RATTLE_S = 0.45
/** (item 1811) how high a candle's lifted as it's changed before it's taken out (its foot over the fire box's floor: over its stand's lip and
 * the window's sill, 0.025) */
const SWAP_LIFT = 0.038
/**
 * (item 1811) The matchbox carried: before the window at `z` (out past the open door's hinge side no further than `x0`: the door's leaf stands
 * out there), its foot never under `sill` out there (the window's sill, 0.025 high); how quick it follows the pointer (`follow`, a second),
 * how much it leans with its speed; near the candle (`near`: how far to a side of it, how far over its top), held at the window (LIFT) and
 * let go of there, lit. Back to its place in `back` (as `follow`)
 */
const CARRY = { x0: -0.07, x1: 0.2, y1: 0.3, z: 0.15, sill: 0.032, follow: 20, back: 13, lean: 0.55, tip: 0.45, near: { x: 0.055, up: 0.07 } }
/** (item 1652) which way a match's stick goes from its head (the model's -x): lying in the drawer; struck along the box (trailing toward
 * the drawer's side, up and out); held up as it flares (its head a little down: the flame takes); held in at the wick (out to the window,
 * up a little); shaken out; laid down on the floor */
const DIR = {
  drawer: new THREE.Vector3(-1, 0, 0), strike: new THREE.Vector3(0.45, 0.35, 0.82).normalize(), up: new THREE.Vector3(0.25, 0.8, 0.55).normalize(),
  in: new THREE.Vector3(0.1, 0.35, 0.93).normalize(), shake: new THREE.Vector3(0.3, 0.6, 0.74).normalize(),
  laid: new THREE.Vector3(Math.cos(KEPT.spent.turn), 0, Math.sin(KEPT.spent.turn)),
}
const NEG_X = new THREE.Vector3(-1, 0, 0), M_HEAD = new THREE.Vector3(), M_A = new THREE.Vector3(), M_B = new THREE.Vector3(), M_DIR = new THREE.Vector3()
const WISP_AT = new THREE.Vector3(), Q_M = new THREE.Quaternion()
/** (item 1652) how long a beat of `beats` lasts (0 if it's not one of them) */
const beatLen = (beats: Beats, beat: string) => { for (let i = 0; i < beats.length; i++) if (beats[i][0] === beat) return beats[i][1]; return 0 }
/** (item 1652) a place in the fire box (from its axis on its floor) as the lantern's frame has it */
const inBoxAt = (w: { axis: THREE.Vector3; floor: number }, x: number, y: number, z: number, out: THREE.Vector3) => out.set(w.axis.x + x, w.floor + y, w.axis.z + z)
/** (item 1652) the matchbox warmed by the flame, as the candle's wax is */
const BOX_GLOW = new THREE.Color('#ffb066')

/**
 * (item 1652, the owner's 「應該是本來就有」: the candle's there all along) lit with its door shut, the candle's seen through its paper: its flame
 * a brighter patch on each window at its height, its body a soft shadow under that (the light off the fire box's far walls, cut by it). A
 * picture laid over each window's paper a hair out from it, drawn as a gain on what's there (its colour brings it up, its alpha takes it
 * down: the paper's own picture, its lattice dark, kept), its middle the flame's height, moved up and down the window as the candle burns down
 * (repeat 0.5: twice the window's height). Its values as wanted on the screen: the colour as light (three writes the screen's sRGB)
 */
function shadeTex(w: number, h: number) {
  const W = 32, H = 128, d = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    // (from the flame: across the window, up it; its rows from the foot (a data picture isn't turned))
    const x = ((i + 0.5) / W - 0.5) * w, y = ((j + 0.5) / H - 0.5) * 2 * h
    const glow = SHADE.glow * Math.exp(-(x * x) / (2 * SHADE.across ** 2) - (y * y) / (2 * SHADE.tall ** 2))
    const below = Math.min(1, Math.max(0, (-y - SHADE.gap) / SHADE.soft)), side = Math.min(1, Math.max(0, (SHADE.half + SHADE.blur - Math.abs(x)) / (2 * SHADE.blur)))
    const dark = SHADE.dark * below * side * side * (3 - 2 * side)
    const k = (j * W + i) * 4, g = LIN[Math.round(255 * Math.min(1, glow))]
    d[k] = d[k + 1] = d[k + 2] = Math.round(255 * g)
    // (never quite nothing where there's a glow: a pixel that's all but invisible is dropped (scene/render/materialNormalize's alphaTest))
    d[k + 3] = Math.max(Math.round(255 * dark), glow > 0.004 ? 1 : 0)
  }
  const t = new THREE.DataTexture(d, W, H)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  t.repeat.set(1, 0.5)
  t.needsUpdate = true
  return t
}
/** (item 1652, the model's units) the flame's patch: how much brighter at its middle, how wide and tall (its spread); the candle's shadow:
 * how much darker, its half width and how soft its sides, how far under the flame it starts and over how much it comes in */
const SHADE = { glow: 0.55, across: 0.045, tall: 0.06, dark: 0.32, half: 0.028, blur: 0.012, gap: 0.02, soft: 0.015 }
/** (item 1652) how far out from the paper it's laid; its colour at full (a warm white) */
const SHADE_OUT = 0.0015, SHADE_TINT = new THREE.Color(1, 0.95, 0.85)
/** (item 1652) quads facing out, each at `c` (its middle) with `r` its right as seen from outside (its up the world's): the window's size */
function shadeQuads(list: [THREE.Vector3, THREE.Vector3][], hw: number, hh: number) {
  const p: number[] = [], u: number[] = [], idx: number[] = []
  list.forEach(([c, r], q) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      p.push(c.x + r.x * hw * a, c.y + hh * b, c.z + r.z * hw * a)
      u.push((a + 1) / 2, (b + 1) / 2)
    }
    idx.push(4 * q, 4 * q + 1, 4 * q + 2, 4 * q, 4 * q + 2, 4 * q + 3)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}
/** (item 1652) a window's shade as bright as the flame is (`k`), on the material it has now (under the pointer, the glow's copy of it) */
function shadeTo(m: THREE.Mesh, k: number) {
  const mat = m.material as THREE.MeshBasicMaterial
  mat.color.copy(SHADE_TINT).multiplyScalar(k)
  mat.opacity = k
}

/**
 * (item 1383) its paper's own picture (baked off the original's) is a warm yellow, the yellow of a lit paper: out, by day, its paper was drawn
 * (195, 179, 93) at noon, and lit by night (216, 206, 133), the one as yellow as the other. Its colour's off a picture of its own: its
 * paper's texels (the light ones) turned from that yellow to washi (each channel's light times these, the more the lighter the texel: its
 * fibres and shading kept), its lattice (the dark ones) as it was. The day's sun is warm (on the paper its light's blue was under half its
 * red), so the washi's a cool white, drawn a white-grey by day (196, 191, 174). Its glow's still off the loaded picture: its warm yellow
 * under the glow's colour (GLOW_*)
 */
const WASHI: readonly [number, number, number] = [1.035, 1.22, 4.4]
/** the texels' lightness (0..255) under which they're the lattice (left as they are) and over which the paper (made washi): a blend between */
const LATTICE_LUM = 45, PAPER_LUM = 105
/** (item 1383) its paper's colour over its washi in each part of the day: as it is by day; its blue down a little at dusk and dawn, and more
 * by night (the moon's light is bluer than the sun's: the day's cool white went a cold blue by night, (84, 92, 120)), a dim grey */
const PAPER_SKY: Record<Sky, THREE.Color> = {
  day: new THREE.Color(1, 1, 1), dusk: new THREE.Color(1, 0.98, 0.9), night: new THREE.Color(0.97, 0.93, 0.61), dawn: new THREE.Color(1, 0.98, 0.85),
}
/** (item 1383) its glow's colour (in light, over the loaded picture's warm paper): a pale gold just lit at dusk, a deep amber in the dark, a
 * guttering orange-red (game/world/stoneCandle's glowWarmth 0, 1, 2) */
const GLOW_PALE = new THREE.Color('#fff1cc'), GLOW_AMBER = new THREE.Color().setRGB(1.4, 0.55, 0.035), GLOW_EMBER = new THREE.Color().setRGB(1.2, 0.2, 0)
const GLOW = new THREE.Color()
/**
 * (item 1401, the owner's 「應該要有光暈一閃一閃」, a shot of it lit at night: its paper glowed, evenly, and nothing round it) once it's lit, a
 * soft glow in the air round its fire box (HALO) and its light on the ground at its foot (POOL), both its glow's colour (the pale gold, the
 * amber, the guttering orange) and both flickering with its paper, as the candle does (candleFlick). Laid over what's drawn, no light of the
 * scene's; each made once (one lantern), its program made at load (warmLater), not drawn while it's out
 */
const glowTex = (a: (r: number) => number, solid = false) => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 63)
  for (let i = 0; i <= 24; i++) {
    const v = Math.min(1, Math.max(0, a(i / 24))), b = Math.round(v * 255)
    grad.addColorStop(i / 24, solid ? `rgb(${b},${b},${b})` : `rgba(255,255,255,${v.toFixed(4)})`)
  }
  // (a round of it: past its edge, nothing at all, not even black (the ground's is cut off there, drawn and kept in the depth no further))
  g.fillStyle = grad
  g.beginPath()
  g.arc(64, 64, 63, 0, Math.PI * 2)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  if (solid) t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** its halo: close round the fire box and a wide faint skirt, a little less over the paper itself (bright as it is: its flicker's seen) */
const HALO_MAT = new THREE.SpriteMaterial({
  map: glowTex((r) => (0.6 * Math.exp(-((r / 0.33) ** 2)) + 0.24 * Math.exp(-((r / 0.58) ** 2))) * (1 - 0.35 * Math.exp(-((r / 0.16) ** 2))) * (1 - r * r) ** 2),
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 })
/** (the lantern's own units) how bright, how far it reaches and how much taller than wide; how far before the fire box's middle it's drawn,
 * toward the eye (clear of the roof's corners, so it's over the whole lantern: at its middle, nearly all of it was behind the stone); how far
 * behind that middle the building's wall is (it's never so wide that it goes into it) */
const HALO = { k: 0.9, half: 0.95, tall: 1.06, out: 0.47, wall: 0.5 }
/**
 * Its light on the ground: how bright by how far out from under the flame (over the flame's height), dim under its platform, brightest a step
 * out. Not a film of light over the stones but a gain on them (each pixel there brought up by its own colour times the light, and that once
 * more: POOL_GEO's faces are drawn twice): the pebbles go bright and warm, the dark between them stays dark, as in light. Its faces keep their
 * depth, so no place is lit twice over (a face's a few mm off its stone: seen at a slant, its edge is over what's behind it: along the curb
 * the pebbles went white)
 */
const POOL_S = 1.75
const POOL_MAT = new THREE.MeshBasicMaterial({
  map: glowTex((r) => { const s = r * POOL_S, e = Math.min(1, Math.max(0, (s - 0.3) / 0.55)); return 1.85 * (1 + s * s) ** -0.625 * (1 - r * r) ** 1.5 * (0.35 + 0.65 * e * e * (3 - 2 * e)) }, true),
  transparent: true, depthWrite: true, alphaTest: 0.002, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, toneMapped: false,
  polygonOffset: true, polygonOffsetFactor: -2 })
/** how much it brings them up (each time over), by its red, green and blue */
const POOL_K = [0.82, 0.62, 0.34] as const
/**
 * What it falls on, in the way in's frame (its edges measured to the millimetre: tests/e2e/_steps1401.mjs, outside git): [x from, x to], its
 * back edge and its front edge ([y, z] each), 3 mm off each surface, the higher before the lower (POOL_MAT): the two stone steps' treads; the
 * building's timber foot, the ledge and the slope of the stones under it, their light at a slant (`dim`: taken as from that much further
 * out); the curb's top, the gravel (over the stepping stones in it), the earth past the curb. The flame's place over them is the lantern's
 * own, wherever it's been moved (layPool)
 */
const POOL_ON: { x: [number, number]; a: [number, number]; b: [number, number]; dim?: number }[] = [
  { x: [-0.7305, 0.5], a: [-0.2253, 0.4725], b: [-0.2253, 0.6685] },
  { x: [-0.7285, 0.5], a: [-0.3377, 0.6685], b: [-0.3377, 0.8785] },
  { x: [-3, -0.7305], a: [0.019, 0.462], b: [-0.18, 0.462], dim: 1.05 },
  { x: [-3, -0.7305], a: [-0.18, 0.462], b: [-0.1865, 0.481], dim: 0.95 },
  { x: [-3, -0.7305], a: [-0.1865, 0.481], b: [GRAVEL_Y + 0.014, 0.5505], dim: 0.95 },
  { x: [-3, 0.5], a: [-0.4135, 1.2885], b: [-0.4135, 1.3385] },
  { x: [-3, 0.5], a: [GRAVEL_Y + 0.014, 0.5505], b: [GRAVEL_Y + 0.014, 1.2885] },
  { x: [-3, 0.5], a: [EARTH_Y + 0.005, 1.34], b: [EARTH_Y + 0.005, 1.69] },
]
const POOL_GEO = (() => {
  const g = new THREE.BufferGeometry(), p: number[] = [], k: number[] = []
  POOL_ON.forEach(({ x, a, b }, i) => {
    p.push(x[0], a[0], a[1], x[1], a[0], a[1], x[1], b[0], b[1], x[0], b[0], b[1])
    k.push(4 * i, 4 * i + 3, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 1)
  })
  k.push(...k)
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(POOL_ON.length * 8), 2))
  g.setIndex(k)
  g.computeBoundingSphere()
  return g
})()
const POOL = new THREE.Mesh(POOL_GEO, POOL_MAT)
POOL.name = 'StoneLanternLight'
POOL.visible = false
// (after the ground, its soft shadows, its puddles and their rings (ground.tsx, up to 2), before the rain (doorRain.tsx, 3), whose splashes
// lie over it; its halo after them all, light in the air)
POOL.renderOrder = 2.5
POOL.raycast = NO_RAY
/** where the flame was as the light was last laid (the way in's frame) */
const POOL_FROM = new THREE.Vector3(NaN, 0, 0)
/** the light laid on the ground from a flame at `f` (the way in's frame): each place's share of the picture, by how far out it is from under
 * the flame over how far under it it is */
function layPool(f: THREE.Vector3) {
  if (POOL_FROM.distanceToSquared(f) < 1e-6) return
  POOL_FROM.copy(f)
  const uv = POOL_GEO.attributes.uv as THREE.BufferAttribute
  POOL_ON.forEach(({ x, a, b, dim }, i) => {
    const up = Math.max(0.1, f.y - (a[0] + b[0]) / 2) * 2 * POOL_S
    const v = (e: [number, number]) => 0.5 + (dim === undefined ? (e[1] - f.z) / up : dim / (2 * POOL_S))
    const u0 = 0.5 + (x[0] - f.x) / up, u1 = 0.5 + (x[1] - f.x) / up
    uv.setXY(4 * i, u0, v(a)); uv.setXY(4 * i + 1, u1, v(a)); uv.setXY(4 * i + 2, u1, v(b)); uv.setXY(4 * i + 3, u0, v(b))
  })
  uv.needsUpdate = true
}
/** (item 1401) its light on the ground, put in the way in's frame (entrance.tsx): the ground's where it is, wherever the lantern's moved to in
 * the editor; lit by the lantern's own beat (StoneLantern) */
export const StoneLanternLight = () => <primitive object={POOL} />
const EYE = new THREE.Vector3(), TINT = new THREE.Color()
/** an sRGB byte's light (0..1), and the byte back from it */
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
const toByte = (l: number) => Math.max(0, Math.min(255, Math.round((l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055) * 255)))

/**
 * (item 1383) its paper's washi picture: of the loaded picture (the stone's and the paper's, one), only the part its paper's drawn from (its
 * UVs' box and a few texels round it), its paper made washi (WASHI); set so its paper's UVs fall where they did in the whole (its repeat and
 * offset). Null if the picture can't be read: its paper as it was
 */
function washiOf(src: THREE.Texture, uv: THREE.BufferAttribute): THREE.Texture | null {
  const img = src.image as (CanvasImageSource & { width: number; height: number }) | null
  if (!img?.width || !img.height || typeof document === 'undefined') return null
  let u0 = 1, u1 = 0, v0 = 1, v1 = 0
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v)
  }
  const W = img.width, H = img.height, PAD = 4
  // (its rows from the picture's top: a v down from it as the loader's pictures are (not flipped), up from its foot if flipped)
  const ya = (src.flipY ? 1 - v1 : v0) * H, yb = (src.flipY ? 1 - v0 : v1) * H
  const x0 = Math.max(0, Math.floor(u0 * W) - PAD), x1 = Math.min(W, Math.ceil(u1 * W) + PAD)
  const y0 = Math.max(0, Math.floor(ya) - PAD), y1 = Math.min(H, Math.ceil(yb) + PAD)
  const w = x1 - x0, h = y1 - y0
  if (w <= 0 || h <= 0) return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  try { g.drawImage(img, x0, y0, w, h, 0, 0, w, h) } catch { return null }
  const px = g.getImageData(0, 0, w, h), d = px.data
  for (let i = 0; i < d.length; i += 4) {
    const t = Math.min(1, ((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) - LATTICE_LUM) / (PAPER_LUM - LATTICE_LUM))
    if (t <= 0) continue
    const k = t * t * (3 - 2 * t)
    for (let j = 0; j < 3; j++) d[i + j] = toByte(LIN[d[i + j]] * (1 + (WASHI[j] - 1) * k))
  }
  g.putImageData(px, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.flipY = src.flipY
  tex.colorSpace = src.colorSpace
  tex.magFilter = src.magFilter
  tex.minFilter = src.minFilter
  tex.anisotropy = src.anisotropy
  tex.channel = src.channel
  tex.repeat.set(W / w, H / h)
  tex.offset.set(-x0 / w, src.flipY ? (h - H + y0) / h : -y0 / h)
  return tex
}

/**
 * (item 1365) its street window's paper (the triangles of its paper facing +z, its own frame) taken out of the paper's shape to be a door of
 * its own: what's left of the paper (a new shape, the loaded one shared), and the door's paper both ways (front and back, so it's seen swung
 * open and from inside), set about its hinge (its edge away from the steps, -x: the door's own frame's origin, at its foot), its front alone
 * for its ink line; where its hinge is, its free edge's middle (the door's frame), the window's middle and size (the lantern's frame), and
 * the middle of all its paper (the fire box's: its axis)
 */
function doorOf(mesh: THREE.Mesh, toL: THREE.Matrix4) {
  const src = mesh.geometry, pos = src.attributes.position, nor = src.attributes.normal, uv = src.attributes.uv, idx = src.index
  const n = (idx ? idx.count : pos.count) / 3
  const nm = new THREE.Matrix3().getNormalMatrix(toL)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const rest: number[] = [], tris: number[][] = [], all = new THREE.Box3()
  for (let t = 0; t < n; t++) {
    const i = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k))
    a.fromBufferAttribute(pos, i[0]).applyMatrix4(toL); b.fromBufferAttribute(pos, i[1]).applyMatrix4(toL); c.fromBufferAttribute(pos, i[2]).applyMatrix4(toL)
    all.expandByPoint(a).expandByPoint(b).expandByPoint(c)
    const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (f.z > 0.9) tris.push(i); else rest.push(...i)
  }
  if (!tris.length) return null
  const left = src.clone()
  left.setIndex(rest)
  const P: THREE.Vector3[] = [], N: THREE.Vector3[] = [], U: number[] = []
  for (const tri of tris) for (const i of tri) {
    P.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(toL))
    N.push(nor ? new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize() : new THREE.Vector3(0, 0, 1))
    U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
  }
  const box = new THREE.Box3().setFromPoints(P)
  const hinge = new THREE.Vector3(box.min.x, box.min.y, (box.min.z + box.max.z) / 2)
  const face = (back: boolean) => {
    const g = new THREE.BufferGeometry(), p: number[] = [], q: number[] = [], u: number[] = []
    const one = (k: number, flip: boolean) => {
      for (const j of flip ? [k, k + 2, k + 1] : [k, k + 1, k + 2]) {
        p.push(P[j].x - hinge.x, P[j].y - hinge.y, P[j].z - hinge.z)
        q.push(flip ? -N[j].x : N[j].x, flip ? -N[j].y : N[j].y, flip ? -N[j].z : N[j].z)
        u.push(U[j * 2], U[j * 2 + 1])
      }
    }
    for (let k = 0; k < P.length; k += 3) one(k, false)
    if (back) for (let k = 0; k < P.length; k += 3) one(k, true)
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.computeBoundingSphere()
    return g
  }
  const size = box.getSize(new THREE.Vector3())
  return { left, front: face(false), both: face(true), hinge, edge: new THREE.Vector3(size.x, size.y / 2, 0), mid: box.getCenter(new THREE.Vector3()), size,
    axis: all.getCenter(new THREE.Vector3()) }
}

/** (item 1365) the fire box's three walls and its roof inside (the street's side its door), facing in, `inset` in from the paper: a shape
 * in the lantern's frame, about its axis, from the window's middle and size (the box as wide as it's deep) */
function insideOf(mid: THREE.Vector3, size: THREE.Vector3, axis: THREE.Vector3) {
  const d = mid.z - axis.z - INSIDE.inset, y0 = mid.y - size.y / 2 - INSIDE.floor + 0.0005, y1 = mid.y + size.y / 2 - 0.001
  const x0 = axis.x - d, x1 = axis.x + d, z0 = axis.z - d, z1 = axis.z + d
  const p: number[] = [], q: number[] = [], uv: number[] = []
  // (its picture's middle at the box's axis, WALL_LIT's `y` moving it up and down with the flame; on the roof, round over it)
  const quad = (v: number[][], nrm: number[]) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z] = v[k]
      p.push(x, y, z); q.push(...nrm)
      uv.push(0.5 + (nrm[0] ? z - axis.z : x - axis.x) / (3 * d), nrm[1] ? 0.86 + Math.abs(z - axis.z) / (12 * d) : 0.5 + (y - y0) / (3 * d))
    }
  }
  // (the far wall, across from the door (the building's side); the side away from the steps; the steps' side; the roof)
  quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, 1])
  quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], [1, 0, 0])
  quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [-1, 0, 0])
  quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, -1, 0])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeBoundingSphere()
  return { geo: g, floor: y0 - 0.0005, wide: 3 * d }
}

/** (item 1811) where the pointer's ray crosses the upright plane `z` before the fire box's axis (the lantern's frame), from the axis on its
 * floor, in AIM; and how near it goes by the candle's own line, `top` high (the lantern's units), in the result; null off the canvas */
const RAY = new THREE.Raycaster(), NDC = new THREE.Vector2(), PLANE = new THREE.Plane(), AIM = new THREE.Vector3(), AIM_A = new THREE.Vector3(), AIM_B = new THREE.Vector3()
function aimOf(now: { x: number; y: number; rect: DOMRect | null; camera: THREE.Camera | null }, g: THREE.Object3D, w: { axis: THREE.Vector3; floor: number }, z: number, top: number) {
  const r = now.rect
  if (!r?.width || !r.height || !now.camera) return null
  RAY.setFromCamera(NDC.set(((now.x - r.left) / r.width) * 2 - 1, 1 - ((now.y - r.top) / r.height) * 2), now.camera)
  g.localToWorld(inBoxAt(w, 0, 0, 0, AIM_A)); g.localToWorld(inBoxAt(w, 0, top, 0, AIM_B))
  const by = Math.sqrt(RAY.ray.distanceSqToSegment(AIM_A, AIM_B)) / Math.max(1e-6, g.getWorldScale(AIM).x)
  PLANE.setFromNormalAndCoplanarPoint(AIM_B.set(0, 0, 1).transformDirection(g.matrixWorld), g.localToWorld(inBoxAt(w, 0, 0, z, AIM_A)))
  if (!RAY.ray.intersectPlane(PLANE, AIM)) return null
  g.worldToLocal(AIM).sub(w.axis)
  AIM.y += w.axis.y - w.floor
  return by
}
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
/** (item 1811) held, not yet at the candle; at it */
const HELD_TIP = { title: BOX_TITLE, hint: '拖到蠟燭上：點燃' }, NEAR_TIP = { title: BOX_TITLE, hint: '放開：點燃' }

export function StoneLantern() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const boxGltf = useGLTF(BOX_URL) as unknown as { scene: THREE.Group }
  const ref = useRef<THREE.Group>(null)
  // (its stone and frame toon-shaded on their baked picture, as the door's lanterns' caps are; its paper as their paper is, and it alone
  // takes no shadow (the door lanterns' items 120, 125): lit, its glow isn't cut by the eave's)
  const { model, body, paper, washi, door, inside, win, halo, shades } = useMemo(() => {
    const r = gltf.scene.getObjectByName('StoneLantern')!.clone(true)
    r.position.set(0, 0, 0)
    r.updateMatrixWorld(true)
    let body: THREE.MeshToonMaterial | null = null, paper: THREE.MeshToonMaterial | null = null, washi: THREE.Texture | null = null
    let cut: ReturnType<typeof doorOf> = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'StoneLanternPaper') {
        // (item 1383: its colour off its washi picture, its glow off the loaded one)
        if (!paper) {
          washi = src.map ? washiOf(src.map, m.geometry.attributes.uv as THREE.BufferAttribute) : null
          paper = new THREE.MeshToonMaterial({ map: washi ?? src.map, emissiveMap: src.map, emissive: 0x000000 })
        }
        m.material = paper
        m.receiveShadow = false
        // (item 1365: its street window cut out of it, a door of its own)
        if (!cut) { cut = doorOf(m, m.matrixWorld); if (cut) m.geometry = cut.left }
      } else {
        // (its normals baked from the original's, the granite's bumps and the wood's grain, as the stone steps' beside it are (floors.tsx):
        // the loader's own scale kept with them, which turns their green the way three wants it)
        if (!body) {
          body = new THREE.MeshToonMaterial({ map: src.map, normalMap: src.normalMap ?? null })
          body.color.setScalar(BODY_LIFT)
          if (src.normalMap) body.normalScale.copy(src.normalScale)
        }
        m.material = body
        m.receiveShadow = true
      }
      m.castShadow = false
    })
    inkModel(r, () => false, { width: 0.0015, weld: true })
    // (its two ink lines, the stone's and the paper's, one draw)
    mergeByMaterial(r)
    // (item 1365: the door on its hinge, its ink line round its front; turned open about it as he swings it)
    const door = new THREE.Group(), inside = new THREE.Group()
    let win: { hinge: THREE.Vector3; edge: THREE.Vector3; mid: THREE.Vector3; wick: THREE.Vector3; axis: THREE.Vector3; flame: THREE.Group; walls: THREE.Mesh
      wisp: THREE.Mesh; floor: number; wide: number } | null = null
    let halo: THREE.Sprite | null = null
    let shades: { door: THREE.Mesh; fixed: THREE.Mesh; tex: THREE.DataTexture; mat: THREE.MeshBasicMaterial; y0: number; h: number } | null = null
    const c = cut as ReturnType<typeof doorOf>
    if (c && paper) {
      const leaf = new THREE.Mesh(c.front, paper)
      leaf.receiveShadow = false
      door.add(leaf)
      door.position.copy(c.hinge)
      inkModel(door, () => false, { width: 0.0015, weld: true })
      leaf.geometry = c.both
      c.front.dispose()
      // (inside: its walls and roof, and at its wick the candle's flame (hidden till it's lit) and the thread of smoke off it once it's put
      // out; the candle itself, on its stand, its own thing to point at: item 1811)
      const box = insideOf(c.mid, c.size, c.axis)
      const walls = new THREE.Mesh(box.geo, WALL_MAT)
      const flame = new THREE.Group(), core = new THREE.Mesh(FLAME_GEO, FLAME_CORE_MAT)
      core.scale.setScalar(0.55)
      core.position.y = 0.04
      flame.add(new THREE.Mesh(FLAME_GEO, FLAME_MAT), core)
      flame.visible = false
      const wisp = new THREE.Mesh(FLAME_GEO, WISP_MAT)
      wisp.visible = false
      wisp.renderOrder = 3
      inside.add(walls, flame, wisp)
      inside.visible = false
      inside.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false } })
      wisp.raycast = NO_RAY
      win = { hinge: c.hinge, edge: c.edge, mid: c.mid, wick: new THREE.Vector3(c.axis.x, box.floor + SEAT + CANDLE.h + CANDLE.wick, c.axis.z), axis: c.axis, flame,
        walls, wisp, floor: box.floor, wide: box.wide }
      // (item 1652: the candle seen through the paper while it's lit with the door shut: over the door's window (swung with it) and the other three)
      const tex = shadeTex(c.size.x, c.size.y), hw = c.size.x / 2, hh = c.size.y / 2, L = c.mid.z - c.axis.z + SHADE_OUT
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, blending: THREE.CustomBlending,
        blendSrc: THREE.DstColorFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2 })
      const doorShade = new THREE.Mesh(shadeQuads([[new THREE.Vector3(hw, hh, SHADE_OUT), new THREE.Vector3(1, 0, 0)]], hw, hh), mat)
      const fixedShade = new THREE.Mesh(shadeQuads([
        [new THREE.Vector3(c.axis.x + L, c.mid.y, c.axis.z), new THREE.Vector3(0, 0, -1)],
        [new THREE.Vector3(c.axis.x - L, c.mid.y, c.axis.z), new THREE.Vector3(0, 0, 1)],
        [new THREE.Vector3(c.axis.x, c.mid.y, c.axis.z - L), new THREE.Vector3(-1, 0, 0)],
      ], hw, hh), mat)
      for (const m of [doorShade, fixedShade]) { m.visible = false; m.castShadow = false; m.receiveShadow = false; m.raycast = NO_RAY; m.renderOrder = 1 }
      door.add(doorShade)
      r.add(fixedShade)
      shades = { door: doorShade, fixed: fixedShade, tex, mat, y0: c.mid.y - hh, h: c.size.y }
      // (item 1401: its halo about the fire box's middle)
      halo = new THREE.Sprite(HALO_MAT)
      halo.name = 'StoneLanternHalo'
      halo.renderOrder = 4
      halo.raycast = NO_RAY
      halo.visible = false
    }
    return { model: r, body: body as THREE.MeshToonMaterial | null, paper: paper as THREE.MeshToonMaterial | null,
      washi: washi as THREE.Texture | null, door, inside, win, halo: halo as THREE.Sprite | null,
      shades: shades as { door: THREE.Mesh; fixed: THREE.Mesh; tex: THREE.DataTexture; mat: THREE.MeshBasicMaterial; y0: number; h: number } | null }
  }, [gltf])
  // (item 1652: the matchbox kept on the fire box's floor (its sleeve, its drawer and the match heads in it: blender/matchbox.py's), a
  // generous box round it to point at and click through the open window; the player's hand's match (item 1388's was a long one struck out of
  // nowhere at the window) out of it, lit and spent, and its flame. One picture, toon-shaded as the lantern's stone is, its material its own
  // (warmed by the flame); hidden while the door's shut, made at load. (Item 1811) and the candle on its brass stand (standG: the stand of the
  // same picture, the candle and the wax set on it, the drop on its way, a box round it to point at and click); each with its ink line)
  const { boxG, drawerG, bed, boxMat, proxy, heldAt, hand, fresh, spentM, laid, spark, dims, standG, candle, wax, hit } = useMemo(() => {
    const src = boxGltf.scene
    const mesh = (n: string) => src.getObjectByName(n) as THREE.Mesh | undefined
    const sleeveSrc = mesh('MatchboxSleeve')
    const boxMat = new THREE.MeshToonMaterial({ map: (sleeveSrc?.material as THREE.MeshStandardMaterial | undefined)?.map ?? null })
    const none = new THREE.BufferGeometry()
    const part = (n: string) => {
      const k = new THREE.Mesh(mesh(n)?.geometry ?? none, boxMat)
      k.castShadow = false
      k.receiveShadow = false
      k.raycast = NO_RAY
      return k
    }
    const sleeve = part('MatchboxSleeve'), drawer = part('MatchboxDrawer'), bed = part('MatchboxBed')
    const drawerG = new THREE.Group(), boxG = new THREE.Group()
    drawerG.add(drawer, bed)
    const sb = (sleeve.geometry.boundingBox ?? (sleeve.geometry.computeBoundingBox(), sleeve.geometry.boundingBox))
    const dims = sb && !sb.isEmpty() ? { l: sb.max.x - sb.min.x, w: sb.max.z - sb.min.z, h: sb.max.y - sb.min.y } : { l: 0.07, w: 0.044, h: 0.021 }
    // (its hit box a size bigger than it, and standing over it: on the fire box's floor it sits a little under the window's sill, and from a
    // low look in only its top shows over it; item 1811: no higher than that, the candle's own box beside it)
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(dims.l + 0.012, dims.h + 0.034, dims.w + 0.012).translate(0, dims.h / 2 + 0.014, 0),
      new THREE.MeshBasicMaterial({ visible: false }))
    inkModel(sleeve, () => false, { width: 0.0012, weld: true })
    inkModel(drawer, () => false, { width: 0.0012, weld: true })
    boxG.add(sleeve, drawerG, proxy)
    boxG.name = 'StoneLanternMatchbox'
    // (where the label stands while the box is carried: a speck over the window (placed below, once), never drawn)
    const heldAt = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), proxy.material)
    heldAt.raycast = NO_RAY
    boxG.visible = false
    // (item 1811: the candle on its stand)
    const standG = new THREE.Group(), dish = part('CandleDish'), candle = candleShape(), wax = makeWax()
    inkModel(dish, () => false, { width: 0.0012, weld: true })
    candle.g.position.y = SEAT
    wax.pool.position.y = -SEAT
    candle.g.add(wax.runs, wax.pool)
    inkModel(candle.g, (m) => m.material === WICK_MAT, { width: 0.0013 })
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ visible: false }))
    hit.scale.setScalar(0.06)
    // (each only with the door open: shut, what's pointed at is the lantern, whatever's behind its paper)
    for (const [m, of] of [[proxy, boxG], [hit, standG]] as const) m.raycast = (rc, hits) => { if (of.visible) THREE.Mesh.prototype.raycast.call(m, rc, hits) }
    standG.add(dish, candle.g, wax.drop, hit)
    standG.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; if (m !== hit) m.raycast = NO_RAY } })
    standG.name = 'StoneLanternCandle'
    standG.visible = false
    const laid = part('MatchSpent')
    laid.visible = false
    const hand = new THREE.Group(), fresh = part('Match'), spentM = part('MatchSpent'), spark = new THREE.Group(), sparkCore = new THREE.Mesh(FLAME_GEO, FLAME_CORE_MAT)
    sparkCore.scale.setScalar(0.55)
    sparkCore.position.y = 0.04
    spark.add(new THREE.Mesh(FLAME_GEO, FLAME_MAT), sparkCore)
    hand.add(fresh, spentM, spark)
    hand.visible = false
    hand.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.raycast = NO_RAY } })
    return { boxG, drawerG, bed, boxMat, proxy, heldAt, hand, fresh, spentM, laid, spark, dims, standG, candle, wax, hit }
  }, [boxGltf])
  // (what's its own, made here, let go with it: the merged ink line and its two materials, its paper's washi picture, the door's shapes and
  // the inside's walls; the loaded model's shapes and picture are shared, and the ink's material is all the ink lines' of that width; the
  // candle and the flame are made once for good)
  // (item 1401: its halo's and its light's programs made at load, as the inside's: they show first at dusk)
  useEffect(() => { if (halo) warmLater(halo); warmLater(POOL); return () => { POOL.visible = false } }, [halo])
  useEffect(() => {
    warmLater(inside)
    // (item 1652: the shades' program with the rest at load: they show first as it's lit at dusk)
    if (shades) { warmLater(shades.door); warmLater(shades.fixed) }
    return () => {
      const shared = new Set<THREE.BufferGeometry>([FLAME_GEO])
      gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
      for (const root of [model, door, inside]) root.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.Mesh).isMesh && !shared.has(g)) g.dispose() })
      body?.dispose()
      paper?.dispose()
      washi?.dispose()
      shades?.tex.dispose()
      shades?.mat.dispose()
    }
  }, [gltf, model, body, paper, washi, door, inside, shades])
  // (item 1652: the matchbox's and the match's programs made at load; its material, its box to point at and its ink's shapes let go with it, the
  // loaded shapes and the candle's shared; item 1811: the candle's and its wax's likewise)
  useEffect(() => {
    warmLater(boxG)
    warmLater(hand)
    warmLater(standG)
    return () => {
      const shared = new Set<THREE.BufferGeometry>([FLAME_GEO, ...WAX_SHAPES])
      boxGltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
      for (const root of [boxG, hand, standG]) root.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.Mesh).isMesh && !shared.has(g)) g.dispose() })
      boxMat.dispose()
      ;(proxy.material as THREE.Material).dispose()
      heldAt.geometry.dispose()
      ;(hit.material as THREE.Material).dispose()
    }
  }, [boxGltf, boxG, hand, standG, boxMat, proxy, heldAt, hit])
  /** how lit it is (0 out .. 1 lit), going to the candle's over some 0.4 s */
  const lit = useRef(0)
  /** (item 1401) how dark it is out (0 by day, at dusk and daybreak, 1 by night), eased */
  const dark = useRef(skyAt(getClock().minute) === 'night' ? 1 : 0)
  /** (item 1388) whether the pointer's on it, and how long since its label was put up again (as the candle burns and what a click does
   * changes; and after anyone passing before it put up their own name and took it down: scene/interact/hoverTip's whoOver) */
  const over = useRef(false), tipT = useRef(0)
  /** (item 1652) whether the pointer's on the matchbox, how long since its label was put up again; (item 1811) on the candle, likewise; whether
   * the new candle's set-down sound's been made; how long the candle's been burning with the door open (seconds: its drips) */
  const boxOver = useRef(false), boxT = useRef(0), candleOver = useRef(false), candleT = useRef(0), swapHeard = useRef(false), dripT = useRef(-0.6)
  /** (item 1811) how far open its little door stood as he came to it (the player's hand's: he finds it open, not shut and swung open again) */
  const found = useRef({ his: false, k: 0, open: 0 })
  /** (item 1811) where the matchbox is (from the fire box's axis on its floor): at rest there, in the player's hand, or on its way back to its
   * place; how far it leans (with its speed to a side, and up toward the eye), whether it's at the candle; where it was let go of at it */
  const box = useMemo(() => ({ mode: 'rest' as 'rest' | 'held' | 'back', p: new THREE.Vector3(KEPT.box.x, 0, KEPT.box.z), from: new THREE.Vector3(), lean: 0, tip: 0, near: false }), [])
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null
  const ctl = useRef(controls)
  ctl.current = controls
  const canTake = () => waiting() && !getEdit().on && !HOVER.paused && !GRABBING.on && planNow() === 'light' && roundNow() !== 'at'
  const grab = useMemo(() => boxHand({
    controls: () => ctl.current,
    can: canTake,
    took: () => {
      glowLeave(boxG)
      box.mode = 'held'
      box.near = false
      TIP_AIM.obj = heldAt
      dropTip(HELD_TIP)
      boxSetSound(STONE_CANDLE.win.mid)
    },
    let: () => {
      // (let go of at the candle: lit from where it is; short of it, back to its place)
      box.mode = 'back'
      if (box.near && boxTo()) { box.from.copy(box.p); box.mode = 'rest' }
      box.near = false
    },
  }), [box, boxG, heldAt])
  useEffect(() => {
    // (pressed over it: the view's own turning kept from starting (its controls take the press before the room's pointer does))
    const early = (e: PointerEvent) => { if (e.button === 0 && boxOver.current && canTake()) grab.stopView() }
    window.addEventListener('pointerdown', early, true)
    return () => { window.removeEventListener('pointerdown', early, true); grab.up() }
  }, [grab])
  const handlers = useMemo(() => {
    const tell = () => setTip({ title: TITLE, hint: hintNow() })
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        handOver.onPointerOver(e)
        if (getEdit().on) return
        over.current = true
        // (come onto it while the hand's at it: no glow, no label, till it's done; item 1652: but for its door waiting open; item 1811: only its
        // little door lit up then, the candle and the matchbox in there things of their own)
        if (handBusy()) { glowLeave(e.eventObject); return }
        if (found.current.open > 0) glowOnly(door)
        tell()
      },
      onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); glowLeave(door); over.current = false; setTip(null) },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (getEdit().on || !handTo()) return
        // (its glow under the pointer and its label let go while the hand's at it: the fire box, the candle and its flame seen as they
        // are, not lit up orange nor under the label (stood over the window, it hid the match at the wick); both back as it's done, if the
        // pointer's still on it; item 1652: as its door waits open, again, as soon as it's open: the label's next step, the matchbox)
        glowLeave(e.eventObject)
        glowLeave(door)
        setTip(null)
        tipT.current = 0.5
      },
    }
  }, [door])
  /** (item 1652) the matchbox's: lit up and named while its door waits open (what it's for), only named otherwise (how many are left); nothing
   * while the hand's at it. Over it, the lantern behind it isn't (its own label). (Item 1811) taken up by a press and dragged (boxHand), the open
   * hand over it; a click alone only rattles the matches in it: its label says where to */
  const boxHandlers = useMemo(() => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      handOver.onPointerOver(e)
      if (getEdit().on || grab.now.on) return
      boxOver.current = true
      boxT.current = 1
      if (!waiting()) glowLeave(e.eventObject)
      const el = e.nativeEvent.target as HTMLElement | null
      if (el?.style && canTake() && !figureCursorOn(el)) el.style.cursor = CURSOR_GRAB
      setTip(handBusy() ? null : { title: BOX_TITLE, hint: boxHint() })
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); boxOver.current = false; setTip(null) },
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      if (e.button !== 0 || !canTake()) return
      e.stopPropagation()
      grab.down(e.nativeEvent.clientX, e.nativeEvent.clientY, (e.nativeEvent.target as HTMLElement | null) ?? null, e.camera)
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (getEdit().on || !waiting() || grab.now.on) return
      STONE_CANDLE.rattle = RATTLE_S
      matchRattleSound(STONE_CANDLE.win.mid, boxMatches() > 0)
      setTip({ title: BOX_TITLE, hint: boxHint() })
    },
  }), [grab])
  /** (item 1811) the candle's: lit up while a click does something (burning: pinched out; burnt down: a new one asked for), named always */
  const candleHandlers = useMemo(() => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      handOver.onPointerOver(e)
      if (getEdit().on || grab.now.on) return
      candleOver.current = true
      candleT.current = 1
      if (!waiting()) glowLeave(e.eventObject)
      setTip(handBusy() ? null : { title: CANDLE_TITLE, hint: candleHint() })
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); candleOver.current = false; setTip(null) },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (getEdit().on || grab.now.on) return
      const did = candleTo()
      if (did === 'snuff') { glowLeave(e.eventObject); setTip(null) }
      else if (did === 'ask') setTip({ title: CANDLE_TITLE, hint: candleHint() })
      // (out, with some of it left: the matchbox shakes a moment, it's what lights it)
      else if (waiting() && planNow() === 'light') STONE_CANDLE.rattle = RATTLE_S
    },
  }), [grab])
  useFrame(({ clock, camera }, dt) => {
    // (item 1782: its frames counted, the owner's round heard of in them (lanternRound.tsx); something of his round left holding it with none
    // going, let go of: never kept from it by what isn't there)
    STONE_CANDLE.frames++
    letGoIfGone(performance.now())
    const g = ref.current, c = getClock(), beat = STONE_CANDLE.beatT, t = clock.elapsedTime, h = STONE_CANDLE.hand, now = absMin(c.day, c.minute)
    const st = STONE_CANDLE, his = st.beats
    // (item 1388: the player's hand at it, beat by beat on the wall's clock (not the game's: paused or sped up, a hand's a hand): its sounds;
    // the candle lit as the wick catches, put out as the fingers get to it. Item 1652: the matchbox's drawer slid out and pushed back, the box
    // set down; a match taken from stock as it's taken out. Item 1811: lit or put out, the door's left open again, waiting; that wait held up
    // while the matchbox is in hand, or the pointer's on it or the candle)
    grab.hold()
    if (grab.now.on && (getEdit().on || !waiting())) grab.up()
    if (waiting() && (grab.now.on || box.mode === 'back' || boxOver.current || candleOver.current)) h.t = beatFrom(HAND_OPEN, 'wait')
    if (h.t >= 0) {
      h.t += Math.min(dt, 0.1)
      const hb = lightBeat(h.t, h.beats), w = st.win
      if (hb && w.ok) {
        const ev = hb.beat === 'open' ? 1 : hb.beat === 'strike' && hb.k >= 0.5 ? 2 : hb.beat === 'close' && hb.k >= 0.85 ? 4
          : hb.beat === 'snuff' && hb.k >= 0.1 ? 8 : hb.beat === 'drawer' && hb.k >= 0.15 ? 16 : hb.beat === 'pick' && hb.k >= 0.62 ? 32
          : hb.beat === 'set' && hb.k >= 0.85 ? 64 : 0
        if (ev && !(h.heard & ev)) {
          h.heard |= ev
          if (ev === 2) matchStrikeSound(w.wick)
          else if (ev === 8) pinchSound(w.wick)
          else if (ev === 16 || ev === 32) drawerSound(w.mid, ev === 16)
          else if (ev === 64) boxSetSound(w.mid)
          else lanternDoorSound(w.mid, ev === 1)
        }
        if (hb.beat === 'pick' && !(st.took & 1)) { st.took |= 1; SUPPLIES.take(MATCH_ID, 1) }
      }
      if (!h.done && h.beats !== HAND_OPEN && (h.snuff ? snuffAt(h.t, h.beats) < 1 : caughtAt(h.t, h.beats) > 0)) {
        h.done = true
        const was = st.candle
        setCandle(h.snuff ? snuffCandle(was, c.day, c.minute) : lightCandle(was, c.day, c.minute, false))
      }
      if (h.t >= beatsS(h.beats)) {
        if (h.beats === HAND_OPEN) h.t = -1
        else waitOn()
      }
    }
    const cand = st.candle, atIt = h.t >= 0
    /** (item 1652) the hand's lighting's beats (from the matchbox), none while it's only opening the door or putting it out */
    const lighting: Beats | null = atIt && h.beats === HAND_LIGHT ? h.beats : null
    // (its flame: caught from his match, or the player's, while they're at it; pinched out by the player; burning as long as the candle has
    // any left, guttering at its last (item 1388: it burnt down at daybreak whatever was left of it); item 1811: and with the door open)
    const fl = atIt && h.snuff ? h.flame : flameLeft(cand, now)
    const k = beat >= 0 ? caughtAt(beat, his) * flameLeft(cand, now)
      : atIt && h.snuff ? snuffAt(h.t, h.beats) * h.flame : lighting ? caughtAt(h.t, lighting) * flameLeft(cand, now) : fl
    lit.current += (k - lit.current) * Math.min(1, (atIt ? dt : tick(dt)) * (atIt && h.snuff ? 14 : 7))
    // (its flame breathing on its own beat, not the hanging lanterns'; guttering as it burns down)
    // (item 1401: flickering as a candle does behind paper, a draught's flutter now and then: it was 0.9 +- 0.1, a slow breath, and read as a lamp)
    let flame = candleFlick(t)
    if (fl > 0 && fl < 1) flame *= 0.8 + 0.2 * Math.sin(t * 17 + 3 * Math.sin(t * 5))
    const shine = lit.current * flame
    // (item 1383: its glow's colour going with the night, a pale gold to an amber to an orange-red; its paper's own colour with the sky's)
    if (paper) {
      const w = glowWarmth(c.minute, fl)
      if (w <= 1) GLOW.copy(GLOW_PALE).lerp(GLOW_AMBER, w)
      else GLOW.copy(GLOW_AMBER).lerp(GLOW_EMBER, Math.min(1, w - 1))
      paper.emissive.copy(GLOW).multiplyScalar(shine)
      // (item 1401: its halo (its glow's hue, paler) and its light on the ground, as bright as it's lit, flaring with it; less while there's
      // daylight left, at dusk and daybreak, the ground's hardly any)
      dark.current += ((skyAt(c.minute) === 'night' ? 1 : 0) - dark.current) * Math.min(1, tick(dt) * 1.2)
      const a = shine, air = a * (0.5 + 0.5 * dark.current), ground = a * (0.2 + 0.8 * dark.current)
      const on = a > 0.003 && !!g && !!win
      POOL.visible = on
      if (halo) halo.visible = on
      if (on && halo) {
        TINT.copy(GLOW).multiplyScalar(1 / Math.max(GLOW.r, GLOW.g, GLOW.b)).lerp(GLOW_PALE, 0.3)
        POOL_MAT.color.setRGB(Math.min(1, POOL_K[0] * ground), Math.min(1, POOL_K[1] * ground), Math.min(1, POOL_K[2] * ground), THREE.SRGBColorSpace)
        layPool(POOL.worldToLocal(g.localToWorld(EYE.copy(win.axis))))
        HALO_MAT.color.copy(TINT)
        // (item 1811: with its door open, less of it: it's drawn over what's in there, and washed the candle and the walls out to a lemon)
        HALO_MAT.opacity = Math.min(1, HALO.k * air * flame * (1 - 0.6 * found.current.open))
        // (drawn before the lantern as the eye has it: out toward the eye, at its middle's size from there; from the building's side, at its
        // middle; as wide as clears the wall behind it, however the eye's round to the side; bigger as it flares, smaller as it gutters)
        g.worldToLocal(EYE.copy(camera.position)).sub(win.axis)
        const far = Math.max(0.01, EYE.length()), side = EYE.z / far
        const out = Math.min(far * 0.5, HALO.out * Math.min(1, Math.max(0, (side + 0.1) / 0.35)))
        const wide = Math.min(HALO.half * (0.8 + 0.2 * flame) * (fl < 1 ? 0.75 + 0.25 * fl : 1), (HALO.wall + out * side) / Math.sqrt(Math.max(1e-4, 1 - side * side)))
        const k = 2 * wide * (far - out) / far
        halo.position.copy(win.axis).addScaledVector(EYE, out / far)
        halo.scale.set(k, k * HALO.tall, 1)
      }
      paper.color.copy(PAPER_SKY[skyAt(c.minute)])
    }
    // (its door: swung open by him, or the player's hand, shut otherwise; the inside drawn only while it's open. Item 1811: found open by him
    // (the player's asked him for a candle and left it so): open till his own beats have it so)
    const f = found.current
    // (item 1811: and the player's hand let go of whatever it was at in there: from now it's his)
    if (beat >= 0 && !f.his) { f.his = true; f.k = f.open; h.t = -1; grab.up() }
    if (beat < 0) { f.his = false; f.k = 0 }
    let open = beat >= 0 ? doorOpenAt(beat, his) : atIt ? doorOpenAt(h.t, h.beats) : 0
    if (beat >= 0 && f.k > 0 && beat < beatFrom(his, 'open') + beatLen(his, 'open')) open = Math.max(open, f.k)
    f.open = open
    door.rotation.y = -DOOR_SWING * open
    inside.visible = open > 0.001
    boxG.visible = standG.visible = inside.visible
    // (item 1652: tidied while it's shut, unseen: the spent match taken away)
    if (!inside.visible) st.spent = false
    laid.visible = inside.visible && st.spent
    if (st.rattle > 0) st.rattle = Math.max(0, st.rattle - dt)
    if (win && g) {
      st.palm.k = g.getWorldScale(EYE).x
      // (item 1388: the candle as tall as what's left of it. Item 1652: a burnt-down one's changed with the door open, in his 'swap'. Item 1811: by
      // his hands: the stub lifted off its stand and out through the window to his left, gone with it; then the new one he's brought, from his
      // right in through the window and down onto the stand (what he holds is drawn in his hands: lanternRound.tsx))
      const sw = beat >= 0 && hasBeat(his, 'swap') ? swapAt(beat, his) : -1, old = sw < SWAP_NEW
      const burnt = sw >= 0 && !old ? 0 : 1 - leftAt(cand, now), hc = sw >= 0 && !old ? CANDLE.h : candleH(1 - burnt)
      standG.position.set(win.axis.x, win.floor, win.axis.z)
      heldAt.position.set(win.mid.x, win.mid.y + 0.16, win.mid.z + 0.03)
      candle.g.position.set(0, SEAT, 0)
      candle.g.visible = true
      if (sw >= 0) {
        if (old) st.palm.stubH = hc
        const p = swapParts(sw), away = old ? p.stub : 1 - p.spare
        candle.g.visible = !(old && away >= 1)
        if (away > 0) {
          // (straight up off its stand, over its lip and the sill, then out to the hand; the new one the same way in)
          standG.worldToLocal(EYE.copy(old ? st.palm.stub : st.palm.spare))
          const up = ease(away / 0.35), out = ease((away - 0.25) / 0.75)
          candle.g.position.set(EYE.x * out, SEAT + (SWAP_LIFT - SEAT) * up * (1 - out) + (EYE.y - SEAT) * out, EYE.z * out)
        }
        // (set down on its stand with a soft knock)
        if (p.spare >= 0.97 && !swapHeard.current) { swapHeard.current = true; boxSetSound(st.win.mid) }
      } else swapHeard.current = false
      win.wick.y = win.floor + SEAT + hc + CANDLE.wick
      if (inside.visible) {
        sizeCandle(candle, hc)
        wax.lay(burnt, hc, poolAt(burnt))
        const tall = hc + CANDLE.wick + (lit.current > 0.05 ? CANDLE.flame : 0.012)
        // (no smaller than its stand is wide and a little over it: burnt down to a pool, a click just over that shut the door on the player, who was
        // asking for a new one)
        hit.scale.set(0.092, Math.max(0.085, tall + SEAT + 0.012), 0.092)
      }
      // (item 1811: the wax dripping while it burns, seen with the door open: one drop at a time down one ridge or another; none off a stub)
      dripT.current = lit.current > 0.3 && inside.visible && hc > 0.04 && sw < 0 ? dripT.current + tick(dt) : -0.6
      wax.drip(dripT.current, hc)
      // (item 1652: the candle seen through the paper while it's lit: its flame's patch at its height, its shadow under it; the door's fading as
      // it's swung open (the candle's itself seen then))
      if (shades) {
        const on = shine > 0.003
        shades.fixed.visible = on
        shades.door.visible = on && open < 0.3
        if (on) {
          shades.tex.offset.y = 0.5 - 0.5 * ((win.floor + SEAT + hc + 0.032 - shades.y0) / shades.h)
          shadeTo(shades.fixed, shine)
          if (shades.door.visible) shadeTo(shades.door, shine * (1 - open / 0.3))
        }
      }
      // (item 1652: the matchbox: held up at the window (item 1811: from where it was let go of at the candle), its drawer pushed open and shut
      // again, held as a match is struck along it (leaning a little with the stroke), set back down; shaken a moment, clicked. Item 1811: carried
      // by the pointer: up and out over the sill, then after it before the window, leaning with its speed and turned up a little to the eye; at
      // the candle, held at the window; let go of short of it, back in over the sill and down in its place)
      const up = lighting ? boxUpAt(h.t, lighting) : 0, dr = lighting ? drawerAt(h.t, lighting) : 0
      const lu = Math.max(0, up), xk = ease(lu), yk = ease(Math.min(1, lu * 1.25))
      const sb = lighting ? lightBeat(h.t, lighting) : null, P = box.p, x0 = P.x
      let toTip = 0
      if (lighting) {
        const a = sb?.beat === 'lift' ? box.from : null
        if (a) P.set(a.x + (LIFT.x - a.x) * xk, a.y + (LIFT.y - a.y) * xk, a.z + (LIFT.z - a.z) * xk)
        else P.set(KEPT.box.x + (LIFT.x - KEPT.box.x) * xk, LIFT.y * yk, KEPT.box.z + (LIFT.z - KEPT.box.z) * xk)
      } else if (box.mode === 'held') {
        const by = aimOf(grab.now, g, win, CARRY.z, hc + CARRY.near.up), at = by !== null && by < CARRY.near.x * (box.near ? 1.3 : 1)
        if (at !== box.near) {
          box.near = at
          dropGlow(at ? [standG] : [])
        }
        // (its label over the lantern's roof (HELD_AT): by the pointer it lay over the box in hand and the candle it's going to)
        TIP_AIM.obj = heldAt
        dropTip(at ? NEAR_TIP : HELD_TIP)
        const q = 1 - Math.exp(-CARRY.follow * Math.min(dt, 0.05)), over = P.y > CARRY.sill - 0.004
        const y = by === null ? P.y : clamp(AIM.y - dims.h / 2, CARRY.sill, CARRY.y1)
        P.y += ((at ? Math.max(CARRY.sill, LIFT.y) : y) - P.y) * q
        if (over) {
          P.x += ((at ? LIFT.x : by === null ? P.x : clamp(AIM.x, CARRY.x0, CARRY.x1)) - P.x) * q
          P.z += ((at ? LIFT.z + 0.012 : CARRY.z) - P.z) * q
          toTip = at ? 0.12 : CARRY.tip
        }
      } else if (box.mode === 'back') {
        const q = 1 - Math.exp(-CARRY.back * Math.min(dt, 0.05)), off = Math.hypot(P.x - KEPT.box.x, P.z - KEPT.box.z)
        if (off > 0.004) {
          P.y += (Math.max(CARRY.sill, Math.min(P.y, 0.06)) - P.y) * q
          P.x += (KEPT.box.x - P.x) * q
          P.z += (KEPT.box.z - P.z) * q
        } else {
          P.x = KEPT.box.x; P.z = KEPT.box.z
          P.y = Math.max(0, P.y - 0.35 * Math.min(dt, 0.05))
          if (P.y <= 0) { box.mode = 'rest'; boxSetSound(st.win.mid) }
        }
      } else P.set(KEPT.box.x, 0, KEPT.box.z)
      const e6 = Math.min(1, dt * 12), sp = dt > 1e-4 && !lighting && box.mode !== 'rest' ? clamp(((P.x - x0) / dt) * CARRY.lean, -0.32, 0.32) : 0
      box.lean += (-sp - box.lean) * e6
      box.tip += (toTip - box.tip) * e6
      const tilt = Math.min(0, up) * 3 + box.lean + (st.rattle > 0 ? 0.09 * Math.sin(t * 46) * (st.rattle / RATTLE_S) : 0)
      boxG.position.set(win.axis.x + P.x, win.floor + P.y + (P.y < 0.02 ? (dims.l / 2) * Math.abs(Math.sin(tilt)) : 0), win.axis.z + P.z)
      boxG.rotation.set(box.tip, sb?.beat === 'strike' ? 0.1 * Math.sin(Math.min(1, sb.k / 0.6) * Math.PI) : 0, tilt)
      drawerG.position.x = dr * LIFT.drawer
      bed.visible = boxMatches() > 0
      if (inside.visible) boxMat.emissive.copy(BOX_GLOW).multiplyScalar(0.3 * shine)
      // (item 1652: the match: taken out of the drawer (slid clear of the sleeve, raised), struck along the box's front, held up as it flares,
      // carried in to the wick and held there till it's caught, drawn back and shaken out (spent), laid down on the floor; left there till
      // the door's shut. Its flame upright on its head)
      // (item 1811: the one laid down a match of its own there (`laid`): with the door left open, another can be struck)
      const mb = sb
      if (mb?.beat === 'stow' && mb.k >= 0.95) st.spent = true
      const held = !!mb && mb.beat !== 'lift' && mb.beat !== 'drawer' && !(mb.beat === 'stow' && mb.k >= 0.95)
      hand.visible = inside.visible && held
      if (laid.visible) {
        inBoxAt(win, KEPT.spent.x, 0.0021, KEPT.spent.z, laid.position)
        laid.quaternion.setFromUnitVectors(NEG_X, DIR.laid)
      }
      let mf = 0, out = false
      if (hand.visible && mb) {
        const bx = LIFT.x, by = LIFT.y, bz = LIFT.z, front = bz + dims.w / 2 + 0.0021, wy = SEAT + hc + CANDLE.wick
        if (mb.beat === 'pick') {
          const inX = bx + LIFT.drawer + 0.026, bedY = by + 0.0129 + 0.0021
          if (mb.k < 0.22) {
            inBoxAt(win, inX, bedY, bz - 0.006, M_A); inBoxAt(win, inX + 0.036, bedY, bz - 0.006, M_B)
            M_HEAD.copy(M_A).lerp(M_B, ease(mb.k / 0.22)); M_DIR.copy(DIR.drawer)
          } else if (mb.k < 0.55) {
            inBoxAt(win, inX + 0.036, bedY, bz - 0.006, M_A); inBoxAt(win, bx + LIFT.drawer + 0.04, by + 0.065, bz + 0.03, M_B)
            const e = ease((mb.k - 0.22) / 0.33)
            M_HEAD.copy(M_A).lerp(M_B, e); M_DIR.copy(DIR.drawer).lerp(DIR.strike, e).normalize()
          } else {
            inBoxAt(win, bx + LIFT.drawer + 0.04, by + 0.065, bz + 0.03, M_A); inBoxAt(win, bx + STRIKE.from, by + dims.h / 2, front, M_B)
            M_HEAD.copy(M_A).lerp(M_B, ease((mb.k - 0.55) / 0.45)); M_DIR.copy(DIR.strike)
          }
        } else if (mb.beat === 'strike') {
          inBoxAt(win, bx + STRIKE.from, by + dims.h / 2, front, M_A); inBoxAt(win, bx + STRIKE.to, by + dims.h / 2, front, M_B)
          if (mb.k < 0.6) { M_HEAD.copy(M_A).lerp(M_B, ease(mb.k / 0.6)); M_DIR.copy(DIR.strike) }
          else {
            inBoxAt(win, bx + STRIKE.to - 0.008, by + STRIKE.up, bz + dims.w / 2 + STRIKE.out, M_A)
            const e = ease((mb.k - 0.6) / 0.4)
            M_HEAD.copy(M_B).lerp(M_A, e); M_DIR.copy(DIR.strike).lerp(DIR.up, e).normalize()
          }
        } else if (mb.beat === 'set') {
          inBoxAt(win, bx + STRIKE.to - 0.008, by + STRIKE.up + 0.003 * Math.sin(mb.k * Math.PI), bz + dims.w / 2 + STRIKE.out, M_HEAD); M_DIR.copy(DIR.up)
        } else if (mb.beat === 'carry') {
          inBoxAt(win, bx + STRIKE.to - 0.008, by + STRIKE.up, bz + dims.w / 2 + STRIKE.out, M_A)
          inBoxAt(win, 0.01, wy + WICK_HOLD.up + 0.03, WICK_HOLD.out + 0.04, M_B)
          if (mb.k < 0.65) { const e = ease(mb.k / 0.65); M_HEAD.copy(M_A).lerp(M_B, e); M_DIR.copy(DIR.up).lerp(DIR.in, e).normalize() }
          else { inBoxAt(win, 0, wy + WICK_HOLD.up, WICK_HOLD.out, M_A); M_HEAD.copy(M_B).lerp(M_A, ease((mb.k - 0.65) / 0.35)); M_DIR.copy(DIR.in) }
        } else if (mb.beat === 'catch') {
          inBoxAt(win, 0, wy + WICK_HOLD.up + 0.0012 * Math.sin(t * 40), WICK_HOLD.out, M_HEAD); M_DIR.copy(DIR.in)
        } else if (mb.beat === 'shake') {
          inBoxAt(win, 0, wy + WICK_HOLD.up, WICK_HOLD.out, M_A); inBoxAt(win, 0.012, wy + SHAKE.up, SHAKE.out, M_B)
          const e = ease(mb.k / 0.3)
          M_HEAD.copy(M_A).lerp(M_B, e)
          if (mb.k > 0.3) M_HEAD.x += SHAKE.wag * Math.sin((mb.k - 0.3) * 30) * (1 - mb.k) / 0.7
          M_DIR.copy(DIR.in).lerp(DIR.shake, e).normalize()
          out = mb.k >= 0.55
        } else {
          // ('stow': from where it was shaken out, up a little and over, down onto the floor, laid flat)
          inBoxAt(win, 0.012, wy + SHAKE.up, SHAKE.out, M_A); inBoxAt(win, KEPT.spent.x, 0.0021, KEPT.spent.z, M_B)
          const e = ease(mb.k)
          M_HEAD.copy(M_A).lerp(M_B, e)
          M_HEAD.y += 0.012 * Math.sin(Math.min(1, mb.k / 0.6) * Math.PI)
          M_DIR.copy(DIR.shake).lerp(DIR.laid, ease((mb.k - 0.2) / 0.7)).normalize()
          out = true
        }
        fresh.visible = !out
        spentM.visible = out
        Q_M.setFromUnitVectors(NEG_X, M_DIR)
        fresh.quaternion.copy(Q_M)
        spentM.quaternion.copy(Q_M)
        fresh.position.copy(M_HEAD)
        spentM.position.copy(M_HEAD)
        mf = matchAt(h.t, lighting!)
      }
      spark.visible = hand.visible && mf > 0.01
      if (spark.visible) {
        flicker(t, 0.7, FL)
        // (at the tip of its head, upright whatever way the stick points)
        spark.position.copy(M_HEAD).addScaledVector(M_DIR, -0.004)
        spark.rotation.set(0, 0, FL.lean)
        spark.scale.set(MATCH_FLAME.w * mf * FL.w, MATCH_FLAME.h * mf * FL.h, MATCH_FLAME.w * mf * FL.w)
      }
      // (item 1388: the thread of smoke off the blown-out wick, going up and thinning, swaying a little; item 1652: and off the match's head
      // as it's shaken out)
      let wk: number | null = null
      if (inside.visible && atIt && h.snuff) { wk = wispAt(h.t, h.beats); WISP_AT.copy(win.wick) }
      else if (inside.visible && lighting) {
        const from = beatFrom(lighting, 'shake')
        const k2 = from < 0 ? -1 : (h.t - from - 0.55 * beatLen(lighting, 'shake')) / 1.2
        if (k2 >= 0 && k2 < 1) { wk = k2; inBoxAt(win, 0.012, SEAT + hc + CANDLE.wick + SHAKE.up, SHAKE.out, WISP_AT).addScaledVector(DIR.shake, -0.004) }
      }
      // (item 1811: the pinched wick's ember, going out)
      if (inside.visible) WICK_MAT.emissive.copy(EMBER).multiplyScalar(atIt && h.snuff && wk !== null ? 1.2 * (1 - wk) ** 2 : 0.9 * Math.min(1, lit.current))
      win.wisp.visible = wk !== null
      if (wk !== null) {
        // (on the material it has now: under the pointer (it's blown out with a click) it has the glow's copy of it (scene/interact/hoverGlow))
        (win.wisp.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.min(1, wk * 6) * (1 - wk) ** 1.5
        win.wisp.position.set(WISP_AT.x + 0.004 * Math.sin(t * 6 + wk * 5), WISP_AT.y + WISP.rise * wk, WISP_AT.z)
        win.wisp.scale.set(WISP.w * (1 + wk), WISP.h * (0.6 + 0.8 * wk), WISP.w * (1 + wk))
      }
    }
    if (win && inside.visible) {
      WALL_MAT.emissive.copy(WALL_GLOW).multiplyScalar(0.82 * shine)
      WALL_LIT.offset.y = -(win.wick.y + CANDLE.flame * 0.5 - win.floor) / win.wide
      waxGlow(shine)
      win.flame.visible = lit.current > 0.01
      if (win.flame.visible) {
        flicker(t, 2.1, FL)
        // (item 1811: pinched out: drawn in to the wick, thinner first (item 1388 had it blown out, bent away from the window as it went))
        const s = CANDLE.flame * lit.current, w = atIt && h.snuff ? s * lit.current : s
        win.flame.position.set(win.axis.x, win.wick.y - 0.004, win.axis.z)
        win.flame.scale.set(w * FL.w, s * FL.h, w * FL.w)
        win.flame.rotation.z = FL.lean
      }
    }
    // (item 1388: its label kept up while the pointer's on it, twice a second (the same one isn't put up again: hoverTip's showTip); item
    // 1652: and as its door waits open, lit up again)
    if (over.current && !handBusy() && !grab.now.on) {
      tipT.current += dt
      if (tipT.current > 0.5 && !getEdit().on) {
        tipT.current = 0
        if (g) glowOnly(open > 0 ? door : g)
        setTip({ title: TITLE, hint: hintNow() })
      }
    }
    // (item 1652: the matchbox's, likewise: lit up only while the door waits for it; item 1811: and the candle's, while a click does something)
    if (boxOver.current && !grab.now.on) {
      boxT.current += dt
      if (boxT.current > 0.3 && !getEdit().on) {
        boxT.current = 0
        if (waiting()) glowOnly(boxG); else glowLeave(boxG)
        setTip(handBusy() ? null : { title: BOX_TITLE, hint: boxHint() })
      }
    }
    if (candleOver.current && !grab.now.on) {
      candleT.current += dt
      if (candleT.current > 0.3 && !getEdit().on) {
        candleT.current = 0
        if (waiting()) glowOnly(standG); else glowLeave(standG)
        setTip(handBusy() ? null : { title: CANDLE_TITLE, hint: candleHint() })
      }
    }
    // (its window in the world, for the owner's round: its middle, which way it looks out (+z, to the street) and along it to the door's
    // free edge (+x, the steps' side), the free edge as the door's swung, the wick)
    if (g && win) {
      const w = STONE_CANDLE.win, m = g.matrixWorld
      g.localToWorld(w.mid.copy(win.mid))
      w.out.set(0, 0, 1).transformDirection(m).setY(0).normalize()
      w.side.set(1, 0, 0).transformDirection(m).setY(0).normalize()
      door.updateWorldMatrix(true, false)
      door.localToWorld(w.edge.copy(win.edge))
      g.localToWorld(w.wick.copy(win.wick))
      w.ok = true
    }
  })
  return (
    <group ref={ref} name="look-stonelantern" {...handlers}>
      <primitive object={model} />
      <primitive object={door} />
      <primitive object={inside} />
      <primitive object={standG} {...candleHandlers} />
      <primitive object={boxG} {...boxHandlers} />
      <primitive object={hand} />
      <primitive object={laid} />
      <primitive object={heldAt} />
      {halo && <primitive object={halo} />}
    </group>
  )
}
