import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch, mergeByMaterial } from '@/scene/render/StaticBatch'
import { SIGN_FONT } from '@/scene/props/signFont'
import { STORE, STORE_STATE, WALL_OUT, FRIDGE_GAP, FRIDGE, handOver, nameOver, WC_ROOM, BACK_TOP, ROOM_K } from '@/shops/grill/bar'
import { EditBlock, Movable } from '@/shops/grill/editor/Movable'
import { PatternMat } from '@/scene/props/PatternMat'
import { BASES, getEdit } from '@/shops/grill/edit'
import { setTip } from '@/scene/interact/hoverTip'
import { canvasTex, WALL_H, BASE_DEPTH, FRIEZE_H } from './base'
import { WcWall, WC_T, WcMass, WC_CAP, HiddenFromBehind } from './wc'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkTogether } from '@/scene/render/inkHull'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { unlitShade, lightOn } from '@/game/world/roomLights'
import { BACK_DOOR } from '@/game/world/yard'
import { getLights, pressLightSwitch } from '@/scene/render/lightsStore'
import { useFlare } from '@/scene/effects/lightFlare'
import { FLARE } from '@/shops/grill/decor/lampFlares'
import { QUALITY } from '@/scene/render/quality'
import { tick } from '@/scene/kit/speed'
import { lightSwitchSound, slideDoorSound } from '@/shops/grill/sounds/restroomSound'
import { norenBreeze } from '@/shops/grill/guestbar/lanterns'
import { fanBlow } from '@/shops/grill/decor/wallFan'
import { getClock } from '@/ui/kit/clockStore'
import { skyAt } from '@/game/world/clock'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { windowSlant } from '@/shops/grill/guestbar/windNow'
import { cloudNow, rainPane } from '@/scene/effects/rainGlsl'
import { skyUnder } from '@/game/world/rainLook'
import { RAIN_NOW } from '@/shops/grill/guestbar/shopFront'
import { makeLaneView, pageSky } from '@/scene/props/alleyView'
import { warmLater } from '@/scene/render/Prewarm'
import { EARTH_Y } from '@/shops/grill/guestbar/fixedSizes'
import { pointsEach } from './shrine'
import { CoolPosters } from './coolPosters'
import { JugRack } from './jugRack'
import { GLOW } from './shrine'
import { SweepKit } from './sweepKit'
import { StoreTv } from './storeTv'
import { ClothHooks } from './clothHooks'
import { FLASH_NOW } from '@/scene/effects/lightning'

/** the stock room's doorway's frame (items 430): its posts' width in the wall's line, its head's height over the opening */
export const STORE_POST = STORE.post, STORE_HEAD = 0.07
/** the stock room's noren: as wide as the frame's posts' outer sides (the doorway's as laid out, item 467), and how long (item 781, the
 * owner's 「簾子長一些，最少要一半以上」: 0.6, a half-noren to the stocker's shoulders, a third of the doorway; 1.15 a mid-length one, its hem
 * 0.76 over the floor, six tenths of the opening behind it, the crates in there still seen under it) */
// (item 1022, the owner's 「這塊拿掉，倉庫布簾往上記得+桿子」, a red box round the plaster between the shop wall's dark rail under its frieze
// and the noren's top: hung 5 cm over the opening it left 7.75 cm of plaster under the rail. Up on a rod just under the rail now, its hem
// where it was: 1.2 long)
// (item 1052, the owner's 「倉庫的門簾再長一些」: 1.4, its hem 0.59 over the floor (0.76 before), the crates behind still seen under it)
// (item 1096: ROOM_K of that, with the room's walls: its hem as high over the floor to the people)
// (item 1120: the frieze's foot, the opening's top, as much lower as the frieze is taller: the noren as much shorter, its hem where it was)
const STORE_NOREN_L = (1.4 - (FRIEZE_H - 0.2)) * ROOM_K
/**
 * (item 1053, the owner's 「紅框區那一塊挖掉，讓門簾桿往內進去一些，記得另一面也得同步。」, a red box round the strip over the noren's top from
 * the shop: the dark rail under the frieze and the plaster down to the rod) the doorway open up to the frieze's foot (its top 1.85 before,
 * the shop's wall over it from 1.92, its rail over that): the shop's wall over it and its rail stop there (DiningRoom), the small wall in the
 * wall's thickness over the opening from there up, the lintel at its top, seen the same from the stock room; and the noren's rod in the
 * opening, ROD_IN back from the wall's face, as long as the opening is wide, the noren hung from it inside the doorway
 */
// (item 1120: the frieze taller, FRIEZE_H under its beam: still up to its foot)
export const STORE_OPEN_TOP = WALL_H - (0.1 + FRIEZE_H) * ROOM_K
const ROD_IN = 0.03
/** (item 1022) the shop wall's dark rail under its frieze (DiningRoom's, at WALL_H - (0.11 + FRIEZE_H), 2.5 cm high): its foot; the noren's rod just
 * under it (its top 2 mm under the rail's foot, in front of the wall as the rail is), and the noren's top round the rod */
// (item 1053: just under the opening's new top, in it)
const ROD_R = 0.011, ROD_Y = STORE_OPEN_TOP - 0.003 - ROD_R, NOREN_TOP = ROD_Y
/** (item 1301, the owner's 「這邊的梁要對齊，也要有深色那一塊木條」) the rod's top as it hangs, its piece (the noren's) where its base has it: 4 cm
 * lower since item 1235, and the doorway's dark head seen over it from the shop, a dark strip as tall under the frieze. The shop wall's rail
 * (its 長押) comes down to this along that wall, over the doorway too: the strip the one beam the whole way, the rod just under it */
export const STORE_ROD_TOP = ROD_Y + ROD_R + (BASES.storenoren?.[1] ?? 0)
/** (item 1022, 「褐色梁要上」) the lintel over the opening, in the wall's thickness: how high (its foot 2 mm under the opening's top, over the
 * small wall's foot) */
const LINTEL_H = 0.062 * ROOM_K
/**
 * (item 1220, the owner's 「應要對齊才是」, a shot from over the shop's back into the stock room: a red box round the doorway's dark lintel
 * there, an arrow down to the foot of the plaster band beside it) from the stock room the small wall over the fridges' openings comes down
 * to the doorway's old height (STORE.doorH; their backs under it), and the doorway's lintel stood 11 cm over that line, a dark strip
 * across the band. The doorway's stock room side now has its top at that line (INNER_TOP): its lintel under it, the plaster down to it
 * over the doorway as over the fridges, one level foot all along; behind them, in the wall's thickness from INNER_IN on, a block of
 * the frame's dark wood up to the opening's top (from the shop, over the rod, the opening's head dark as it was). From the shop the
 * opening's still open up to the frieze's foot (item 1053), the rod and the noren in it INNER_IN clear of the block (the noren pushed
 * in as the stocker goes through, its spring's overshoot and all, comes 10.7 cm in at the most over the lintel's height: 1.8 cm short)
 * (item 1302: that lintel taken away, the owner's 「這邊這一塊拿掉」: the line's the opening's top on the stock room's side)
 */
const INNER_TOP = STORE.doorH - 0.001, INNER_IN = 0.125
/**
 * The stock room's noren (item 430, the owner's 「這邊挖空並加上掛簾，後面是小儲藏室，倉儲員工專用」): indigo cotton, the shop's back rooms'
 * plain kind: its top band darker where it's sewn over the rod; across its middle, where its two panels part, a white ring round 倉 (the
 * store), and under it in small spaced capitals STAFF ONLY; a white line along its hem; the cotton's weave. One picture over both panels.
 */
/** (item 1810) the ink's colour, for a flat thing's line drawn with it: as it comes out on the screen. scene/render/inkHull's #3b2a20 is
 * written out by its shader as it is, neither tone mapped nor made sRGB; given to a material of three's it came out four times as light, a
 * brown edge round the window's black frame */
const INK_LINE = '#0b0604'
const storeNoren = (wide: number) => {
  // (as many pixels a metre as keep both its width and its length within 1024: a picture past that is halved as it's uploaded)
  const PX = Math.min(1024 / wide, 1024 / STORE_NOREN_L), W = Math.round(wide * PX), H = Math.round(STORE_NOREN_L * PX)
  return canvasTex(W, H, (g) => {
    const cloth = '#1f2f52'
    const band = Math.round(0.034 * PX)
    g.save()
    g.fillStyle = cloth; g.fillRect(0, 0, W, H)
    g.globalAlpha = 0.06
    g.fillStyle = '#ffffff'
    for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H)
    g.fillStyle = '#000000'
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1)
    g.globalAlpha = 1
    // (its top band over the rod a seam only (item 821, the owner's 「這個也拿除」, a red box round the dark bar over the noren and its own darker
    // top with a light line under it: a band a third darker, a lit line))
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, band, W, 1)
    // (the ring and the character in it, as large as they were (drawn for 1024 across 0.648), at a person's eyes: 0.34 under its top)
    const k = W / 1024
    g.translate(W / 2, Math.round(0.34 * PX)); g.scale(k, k)
    g.strokeStyle = '#efe9dc'; g.lineWidth = 16
    g.beginPath(); g.arc(0, 0, 150, 0, Math.PI * 2); g.stroke()
    g.fillStyle = '#efe9dc'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `700 200px ${SIGN_FONT}`
    g.fillText('倉', 0, 8)
    g.font = '700 46px "Arial Black", sans-serif'
    ;(g as unknown as { letterSpacing: string }).letterSpacing = '14px'
    g.fillText('STAFF ONLY', 0, 232)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillRect(0, H - Math.round(0.022 * PX), W, Math.max(3, Math.round(5 * k)))
    // (item 1810, the owner's 「只要是可以互動的物件，均有邊線」: its ink line, round each half of the cloth as they part (StoreNorenPanel's), in the
    // picture: a flat cloth has no far side to draw a hull's from)
    const half = Math.round((W * (wide - 0.008)) / 2 / wide), ln = Math.max(2, Math.round(0.0045 * PX))
    g.fillStyle = INK_LINE
    for (const x of [0, W - half]) { g.fillRect(x, 0, ln, H); g.fillRect(x + half - ln, 0, ln, H); g.fillRect(x, H - ln, half, ln) }
    g.restore()
  })
}
/** the noren's cloth for its width: both sides, its picture read from the room (the side toward the stock room mirrored, as a dyed cloth
 * is); made once for the doorway's width (it's laid out once, as the shop loads: no program made while it's open) */
const STORE_NOREN_MATS = new Map<number, THREE.MeshToonMaterial>()
function storeNorenMat(wide: number) {
  const k = Math.round(wide * 1000)
  let m = STORE_NOREN_MATS.get(k)
  if (!m) STORE_NOREN_MATS.set(k, (m = new THREE.MeshToonMaterial({ color: '#ffffff', map: storeNoren(wide), side: THREE.DoubleSide })))
  return m
}
/**
 * The stock room (items 430, 431, 437; the owner's, 2026-11-21: 「這邊挖空並加上掛簾，後面是小儲藏室，倉儲員工專用」「飲料可以從冷飲櫃後面直接
 * 補」): a narrow room behind the side wall, from the wall's start along behind the drinks fridges to the men's toilet's room, its way in a
 * doorway in the wall's stretch past the fridges, a noren over it; only the stocker goes in. Built as the toilets' rooms are (a wing of the
 * house: dark cedar to the waist outside, plaster over, a dark cap along the tops, open over (its slatted ceiling taken away, item 498); inside, cedar to the
 * waist and plaster, the floor's boards the toilets' hinoki), the fridges' backs in its front wall, the drinks' stock along its back wall
 * (ShopProps: the crates and the cartons, and the milk crates). In the wall's frame (x behind its face, y up, z along it).
 */
// (its walls and the stock in it took no shadow at all once (item 476, the owner's 「有不明陰影」: the sun's, through its walls, lay on its floor
// and walls in blots); the sun's light is taken off indoors since item 721 (scene/render/indoorSun), so none of its shadows can show in here,
// and the room's own bulb's hard shadows (item 729) are taken on its walls and its stock as on its floor)
/**
 * The stock room's lamp (item 713, the owner's 「然後這上面掛一盞簡易吊燈。」, a red ring at the top of its far end wall over the stock): a
 * plain enamel shade hung on a bracket from the top of that wall (the room's open over: nothing over it to hang from), as a store room's
 * lamp is. An iron arm out from a wooden block on the wall with a brace under it, the cord down from its end into the shade's socket, the
 * shade a dark green enamel cone white inside. Its bulb a bare tungsten one on its own pull switch, its shadows hard (item 729, the owner's
 * 「這邊是鎢絲燈泡，用拉的，陰影要硬」): clear glass round a zigzag filament between two leads, the filament glowing orange then white as
 * it's lit and dying back through orange as it's put out, the glass warm round it; a cotton pull cord out of the socket, down past the bulb's
 * side and out under the shade's mouth to a wooden bead, pulled when it's clicked (down, the switch's click at the bottom, back up past where
 * it hung and the bead swinging itself still); and its light, one spot down from the bulb through the shade's mouth, its shadows hard-edged,
 * there from the start (no light added after: rule 6) and lit or put out by its strength alone. Its frame: on the wall's face (z 0, the room
 * toward -z), x across the room, y down from the arm.
 */
// (item 1096: its cord ROOM_K as long, the room's top as much lower: the shade over the stocker's head)
const LAMP_ARM = 0.42, LAMP_CORD = 0.3 * ROOM_K
const LAMP_SHADE = new THREE.LatheGeometry([[0.104, -0.082], [0.098, -0.076], [0.06, -0.046], [0.024, -0.014], [0.017, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 12)
const LAMP_SOCKET = new THREE.CylinderGeometry(0.019, 0.021, 0.034, 8, 1, true)
const LAMP_CORD_GEO = new THREE.CylinderGeometry(0.0035, 0.0035, LAMP_CORD, 5, 1, true)
const LAMP_ARM_GEO = new THREE.BoxGeometry(0.014, 0.014, LAMP_ARM)
const LAMP_BRACE_GEO = new THREE.BoxGeometry(0.01, 0.01, Math.hypot(0.22, 0.2))
const LAMP_BLOCK_GEO = new THREE.BoxGeometry(0.07, 0.09, 0.027)
const LAMP_IRON = new THREE.MeshToonMaterial({ color: '#26231f' })
const LAMP_WOOD = new THREE.MeshToonMaterial({ color: '#4a2f1c' })
const LAMP_ENAMEL = new THREE.MeshToonMaterial({ color: '#2f5040' })
/** a thin rod from `a` to `b` (its own frame), `r` thick, three sided */
function rod(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 3, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
  const m = a.clone().add(b).multiplyScalar(0.5)
  g.translate(m.x, m.y, m.z)
  return g
}
// (the bulb, in the shade's frame (its top at 0, its mouth at -0.082): its neck up into the socket, its round glass (its foot 3 mm under the
// shade's mouth, as a bare bulb's shows under a shallow shade), the filament's zigzag across its middle, its two leads up to the neck)
const BULB_NECK = new THREE.CylinderGeometry(0.0105, 0.0125, 0.02, 8, 1, true)
const BULB_GLASS = (() => { const g = new THREE.IcosahedronGeometry(0.03, 1); g.scale(1, 1.08, 1); return g })()
const BULB_AT = -0.053
const FIL = [-0.0085, -0.0064, -0.0043, -0.0021, 0, 0.0021, 0.0043, 0.0064, 0.0085].map((x, i) => new THREE.Vector3(x, -0.044 - (i % 2) * 0.008, 0))
const BULB_FILAMENT = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(FIL, false, 'catmullrom', 0.2), 16, 0.0009, 3, false)
const BULB_LEADS = mergeGeometries([rod(new THREE.Vector3(-0.004, -0.014, 0), FIL[0], 0.0005), rod(new THREE.Vector3(0.004, -0.014, 0), FIL[8], 0.0005)])!
// (the pull cord: out of the socket's foot at its side, slanting out past the bulb's widest (4 mm clear of it) to where it hangs straight
// down, CORD_HANG to its bead under the shade's mouth; the bead a turned wooden acorn)
const CORD_TOP = new THREE.Vector3(0.019, -0.001, 0.004), CORD_BEND = new THREE.Vector3(0.0345, BULB_AT + 0.003, 0.006)
const CORD_HANG = 0.2
const PULL_TOP = rod(CORD_TOP, CORD_BEND, 0.0011)
const PULL_CORD = new THREE.CylinderGeometry(0.0011, 0.0011, 1, 4, 1, true)
const PULL_BEAD = new THREE.LatheGeometry([[0.0016, -0.0235], [0.0042, -0.022], [0.0076, -0.018], [0.0086, -0.011], [0.0066, -0.004], [0.0022, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 8)
const PULL_HIT = new THREE.BoxGeometry(0.05, CORD_HANG + 0.05, 0.05)
/** (item 1830) their ink lines, as anything a click works has: round the shade, and round the bead that's pulled */
const SHADE_INK = inkTogether([new THREE.Mesh(LAMP_SHADE)], { width: 0.0016, weld: true })!
const BEAD_INK = inkTogether([new THREE.Mesh(PULL_BEAD)], { width: 0.0012, weld: true })!
const LAMP_COTTON = new THREE.MeshToonMaterial({ color: '#e7dfcb' })
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
/** its shade's white inside (its back faces: the cone's own, seen from inside it), the glass, the filament, its glow: each this lamp's own,
 * set by how lit it is (its own pull switch, not the room's) */
const LAMP_INSIDE = new THREE.MeshBasicMaterial({ color: '#fff3dc', toneMapped: false, side: THREE.BackSide })
const BULB_GLASS_MAT = new THREE.MeshBasicMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false })
const BULB_FIL_MAT = new THREE.MeshBasicMaterial({ color: '#2c2420', toneMapped: false })
/**
 * The glow at its mouth (item 761, the owner's 「且光的方向要真實」: a round glow all about the bulb lit the wall over the shade too, which
 * a shade keeps dark): under the shade's rim only, brightest at the mouth and fading down and out, nothing over it (a sprite's up is the
 * screen's: the shade seen from the side or from a little over it, its glow under it)
 */
export const MOUTH_GLOW = (() => {
  if (typeof document === 'undefined') return null
  const N = 128, c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!
  const img = g.createImageData(N, N)
  // (its middle the mouth, a little up the picture: the light falls from there)
  const cx = N / 2, cy = N * 0.38
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (x - cx) / (N * 0.5), dy = (y - cy) / (N * 0.62)
    const r = Math.hypot(dx * 1.15, dy)
    // (over the mouth's line, cut off within a few pixels: the shade's own)
    const below = Math.min(1, Math.max(0, (y - cy + 3) / 9))
    const a = Math.max(0, 1 - r) ** 2.2 * below
    const i = (y * N + x) * 4
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255)
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const LAMP_GLOW = new THREE.SpriteMaterial({ map: MOUTH_GLOW ?? GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffd9a0', opacity: 0 })
const C_INSIDE_ON = new THREE.Color('#fff3dc'), C_INSIDE_OFF = new THREE.Color()
const C_GLASS_OFF = new THREE.Color('#f4f1ea'), C_GLASS_ON = new THREE.Color('#ffe0a4')
const C_FIL_OFF = new THREE.Color('#2c2420'), C_FIL_HOT = new THREE.Color('#ff7428'), C_FIL_ON = new THREE.Color('#fff2cc')
/** the bulb's light: its strength (candela) at full, how far it reaches (this frame's units: the floor 1.66 under it, the cone's far edge on
 * the floor 2.74 off), its cone's half angle (the shade's mouth: 0.104 out, 0.082 down) */
const BULB_CD = 13, BULB_REACH = 2.8, BULB_CONE = 0.92
/** how much of its cone's edge fades out (item 761, the owner's 「可以的話，再揉一些」: 0.18, a hard rim to its pool; 0.6 then) (item 775, the
 * owner's 「這邊不太真」 at that: with 0.6 of the cone fading in, the wall under the shade lay dark and the pool brightest far down it, white
 * and flat at 30 cd: as a bulb's glass (3 cm round, 10 cm in from the shade's rim) blurs the rim's cut, 0.28, and 13 cd: the wall brightest
 * just inside the pool's soft top, darker down it, as near a wall a lamp lights it) */
const BULB_SOFT = 0.28
/** the pull: how far down it's drawn and how long that takes, how long it's held there, how long it springs back; the bead's swing after */
const PULL_D = 0.028, PULL_DOWN = 0.09, PULL_HOLD = 0.04, PULL_BACK = 0.34, SWING = 0.24, SWING_T = 0.85, SWING_DIE = 2.2
const easeOutBack = (t: number) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 }
/**
 * (item 776, the owner's 「然後燈打開可以看到一些塵埃在燈那邊飄」) dust in the bulb's light: specks drifting slow in the air under it, seen only
 * where its light falls on them (its cone, brightest near the bulb, gone past its edge), each catching it now and then as it turns (a
 * twinkle); the warm air over the bulb lifting those near it a little, the rest settling slower than they drift. Gone with the light. One draw,
 * the shrine's motes' kind of points (its program: shrine's pointsEach, a size and a see-through of each speck's own), a soft speck for the
 * star; made with the room, never new while the shop's open
 */
const DUSTS = 84
/** how deep under the bulb they drift (this frame's units), and how far out from its axis (inside its cone, at most) */
const DUST_DEEP = [0.05, 0.78] as const, DUST_OUT = 0.34
/** each speck's size on the screen (CSS pixels, most of them the small end): a point of light whatever how far it is (as a speck in a beam
 * is to the eye, far smaller than it shows), up close no smaller than its own size (`Speck.size`) would draw it; and how far off (world)
 * they've faded to half, gone from the whole shop's view */
const DUST_PX = [3.4, 7] as const, DUST_FAR = 3.2
const DUST_DOT = (() => {
  if (typeof document === 'undefined') return null
  const N = 32, c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!
  const img = g.createImageData(N, N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot(x - 15.5, y - 15.5) / 16
    // (a round core half the dot across, a faint glow round it: drawn a few pixels wide, its middle still lit)
    const a = Math.min(1, Math.exp(-((r / 0.42) ** 2)) + Math.exp(-((r / 0.8) ** 2)) * 0.2) * Math.max(0, 1 - r ** 8)
    const i = (y * N + x) * 4
    img.data[i] = 255; img.data[i + 1] = 246; img.data[i + 2] = 226; img.data[i + 3] = Math.round(a * 255)
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  // (drawn a few pixels wide: a mip-map's the dot averaged with the dark round it, faint; read straight it keeps its lit core)
  t.generateMipmaps = false
  t.minFilter = THREE.LinearFilter
  return t
})()
type Speck = { x: number; y: number; z: number; age: number; seed: number; size: number; px: number; tw: number }
const DUST_V = new THREE.Vector3(), BLOWN_AT = new THREE.Vector3()
const dustRnd = (() => { let s = 7761; return () => ((s = (s * 16807) % 2147483647) / 2147483647) })()
/** a speck put somewhere in the light (more of them nearer the bulb), fresh */
function speckAt(p: Speck) {
  const h = DUST_DEEP[0] + (DUST_DEEP[1] - DUST_DEEP[0]) * dustRnd() ** 1.5
  const out = Math.min(DUST_OUT, Math.tan(BULB_CONE) * h * 0.92) * Math.sqrt(dustRnd()), a = dustRnd() * Math.PI * 2
  p.x = Math.cos(a) * out; p.y = BULB_AT - h; p.z = Math.sin(a) * out; p.age = 0
  return p
}
function StoreDust({ k }: { k: React.MutableRefObject<number> }) {
  const pts = useRef<THREE.Points>(null)
  const specks = useMemo(() => Array.from({ length: DUSTS }, (_, i) => {
    const p = speckAt({ x: 0, y: 0, z: 0, age: 0, seed: i * 1.37 + dustRnd() * 6, size: 0, px: 0, tw: 1.2 + dustRnd() * 3.5 })
    p.age = 2 + dustRnd() * 3
    p.size = 0.006 + dustRnd() ** 2 * 0.01
    p.px = DUST_PX[0] + (DUST_PX[1] - DUST_PX[0]) * dustRnd() ** 2.5
    return p
  }), [])
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUSTS * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(DUSTS), 1))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUSTS * 3).fill(1), 3))
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(DUSTS), 1))
    // (where they can be, fixed: culled with it while the stock room's out of the view, never measured again as they move)
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, BULB_AT - (DUST_DEEP[0] + DUST_DEEP[1]) / 2, 0), Math.hypot(DUST_OUT * 1.1, (DUST_DEEP[1] - DUST_DEEP[0]) / 2 + 0.03))
    return g
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  const tanCone = Math.tan(BULB_CONE)
  useFrame(({ clock, camera, size, viewport }, dt0) => {
    const o = pts.current
    if (!o) return
    const lit = k.current
    o.visible = lit > 0.01
    if (!o.visible) return
    const dt = Math.min(0.05, tick(dt0)), t = clock.elapsedTime
    const pos = geo.attributes.position as THREE.BufferAttribute, al = geo.attributes.alpha as THREE.BufferAttribute, sz = geo.attributes.size as THREE.BufferAttribute
    // (a speck's size is the world's, drawn size * (half the view's CSS height) / depth device pixels: a pixel size back to the world's)
    const perPx = (viewport.dpr * 2) / Math.max(1, size.height)
    for (let i = 0; i < DUSTS; i++) {
      const p = specks[i], h = BULB_AT - p.y
      // (drifting each its own slow way, a few millimetres a second; lifted over the bulb, settling elsewhere)
      const lift = h < 0.2 ? 0.006 * (1 - h / 0.2) : -0.0025
      p.x += (Math.sin(t * 0.37 + p.seed) * 0.011 + Math.sin(t * 0.91 + p.seed * 2.3) * 0.004) * dt
      p.z += (Math.cos(t * 0.43 + p.seed * 1.7) * 0.011 + Math.cos(t * 0.77 + p.seed * 0.6) * 0.004) * dt
      p.y += (lift + Math.sin(t * 0.29 + p.seed * 3.1) * 0.005) * dt
      p.age += dt
      const r = Math.hypot(p.x, p.z), edge = Math.min(DUST_OUT, tanCone * Math.max(0, h))
      if (h < DUST_DEEP[0] * 0.6 || h > DUST_DEEP[1] || r > edge * 1.08) speckAt(p)
      // (seen as the light falls on it: inside the cone, fading at its edge; the nearer the bulb the brighter; a glint as it turns; in
      // over a second when it's put somewhere new)
      const inCone = 1 - Math.min(1, Math.max(0, (r / Math.max(1e-3, edge) - 0.72) / 0.36))
      const near = 1 / (1 + (Math.max(0, h) / 0.6) ** 2)
      const glint = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * p.tw + p.seed * 5)) ** 3
      const depth = Math.max(0.05, -DUST_V.set(p.x, p.y, p.z).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z)
      al.setX(i, lit * inCone * near * glint * Math.min(1, p.age / 1.2) / (1 + (depth / DUST_FAR) ** 2))
      pos.setXYZ(i, p.x, p.y, p.z)
      sz.setX(i, Math.max(p.size, p.px * perPx * depth))
    }
    pos.needsUpdate = true; al.needsUpdate = true; sz.needsUpdate = true
  })
  return (
    <points ref={pts} geometry={geo} renderOrder={4} raycast={NO_RAY}>
      <pointsMaterial map={DUST_DOT} vertexColors color="#ffe7c2" size={1} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} onBeforeCompile={pointsEach} />
    </points>
  )
}
const storeSays = () => ({ title: '儲藏室電燈', hint: lightOn(getLights(), 'store') ? '點一下拉線關燈' : '點一下拉線開燈' })
function StoreLamp({ at }: { at: [number, number, number] }) {
  const shadeY = -LAMP_CORD - 0.034
  /** the filament's height over the stock room's floor */
  const bulbY = at[1] + shadeY + BULB_AT + 0.004
  const light = useRef<THREE.SpotLight>(null)
  const aim = useRef<THREE.Object3D>(null)
  const swing = useRef<THREE.Group>(null)
  const cord = useRef<THREE.Mesh>(null)
  const bead = useRef<THREE.Mesh>(null)
  const glow = useRef<THREE.Sprite>(null)
  /** how lit it is (0 out .. 1 lit): a filament's quick to light, a little slower to die */
  const k = useRef(lightOn(getLights(), 'store') ? 1 : 0)
  /** the pull under way: its time, whether the switch has clicked yet; its bead under the pointer */
  const pull = useRef<{ t: number; clicked: boolean } | null>(null)
  const hover = useRef(false)
  // (its reach and its shadow's camera in the world's units: this frame's scale to the world's taken where it hangs)
  useLayoutEffect(() => {
    const l = light.current, a = aim.current
    if (!l || !a) return
    l.target = a
    const s = new THREE.Vector3()
    l.parent?.getWorldScale(s)
    const u = s.x || 1
    l.distance = BULB_REACH * u
    l.shadow.camera.near = 0.03 * u
    l.shadow.camera.far = BULB_REACH * u
    l.shadow.camera.updateProjectionMatrix()
    // (item 730) where it can light, in its own frame (the room's units, its cone straight down): its cone's widest within its reach, and
    // down to the earth round the shop (0.46 under the floor), out through the doorway and the stock room's open back and near end: while
    // none of this is in the view ShadowPacer leaves its map as it was (about 30 draws every third frame)
    const R = BULB_REACH * Math.sin(BULB_CONE), H = Math.min(BULB_REACH, bulbY - EARTH_Y)
    l.userData.litBox = new THREE.Box3(new THREE.Vector3(-R, -H, -R), new THREE.Vector3(R, 0.05, R))
  }, [bulbY])
  const shown = useRef(-1)
  // (item 1712: its bare bulb's glow and sharp star to the eye)
  useFlare(glow, FLARE.bulb, () => k.current)
  useFrame((_, dt) => {
    const want = lightOn(getLights(), 'store') ? 1 : 0
    const was = k.current
    k.current += (want - k.current) * Math.min(1, tick(dt) * (want > k.current ? 24 : 9))
    if (Math.abs(k.current - want) < 0.002) k.current = want
    const night = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
    const v = k.current, key = v + (night ? 10 : 0)
    if (key !== shown.current || was !== v) {
      shown.current = key
      // (the filament dark, through orange as it heats, to white; the glass warm round it; the shade's inside its own white lit, the room's
      // unlit grey out (a little under it); the glow round it by night more than by day)
      if (v < 0.35) BULB_FIL_MAT.color.copy(C_FIL_OFF).lerp(C_FIL_HOT, v / 0.35)
      else BULB_FIL_MAT.color.copy(C_FIL_HOT).lerp(C_FIL_ON, (v - 0.35) / 0.65)
      BULB_GLASS_MAT.color.copy(C_GLASS_OFF).lerp(C_GLASS_ON, v)
      BULB_GLASS_MAT.opacity = 0.2 + 0.32 * v
      C_INSIDE_OFF.set(unlitShade(night)).multiplyScalar(0.9)
      LAMP_INSIDE.color.copy(C_INSIDE_OFF).lerp(C_INSIDE_ON, v)
      LAMP_GLOW.opacity = v * (night ? 0.7 : 0.3)
      if (light.current) light.current.intensity = BULB_CD * v ** 1.6
    }
    // (the pull: drawn down, the click at the bottom, held a moment, sprung back past where it hung; the bead swinging after it, dying away)
    const p = pull.current
    let d = 0, ang = 0
    if (p) {
      p.t += tick(dt)
      const t = p.t
      if (t < PULL_DOWN) d = PULL_D * (t / PULL_DOWN) ** 2
      else if (t < PULL_DOWN + PULL_HOLD) d = PULL_D
      else if (t < PULL_DOWN + PULL_HOLD + PULL_BACK) d = PULL_D * (1 - easeOutBack((t - PULL_DOWN - PULL_HOLD) / PULL_BACK))
      if (!p.clicked && t >= PULL_DOWN) {
        p.clicked = true
        pressLightSwitch('store')
        lightSwitchSound(lightOn(getLights(), 'store'))
        if (hover.current) setTip(storeSays())
      }
      const ts = t - PULL_DOWN - PULL_HOLD
      if (ts > 0) ang = SWING * Math.exp(-ts * SWING_DIE) * Math.sin((2 * Math.PI * ts) / SWING_T)
      if (ts > 2.2) pull.current = null
    }
    if (cord.current) { cord.current.scale.y = CORD_HANG + d; cord.current.position.y = -(CORD_HANG + d) / 2 }
    if (bead.current) { bead.current.position.y = -(CORD_HANG + d); bead.current.scale.setScalar(hover.current ? 1.25 : 1) }
    if (swing.current) { swing.current.rotation.x = ang; swing.current.rotation.z = ang * 0.35 }
    if (glow.current) glow.current.visible = LAMP_GLOW.opacity > 0.002
  })
  const onPull = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on || pull.current) return; pull.current = { t: 0, clicked: false } }
  return (
    <group position={at}>
      <StaticBatch plain>
        {/* (its block on the wall, 2 mm into it (not in one plane with its face); the arm out from it; the brace from the wall under it up to
            the arm's middle) */}
        <mesh geometry={LAMP_BLOCK_GEO} material={LAMP_WOOD} position={[0, 0, -0.027 / 2 + 0.002]} />
        <mesh geometry={LAMP_ARM_GEO} material={LAMP_IRON} position={[0, 0, -0.025 - LAMP_ARM / 2]} />
        <mesh geometry={LAMP_BRACE_GEO} material={LAMP_IRON} position={[0, -0.1, -0.11]} rotation-x={Math.atan2(0.2, 0.22)} />
        {/* (the cord down from the arm's end, into the socket over the shade) */}
        <mesh geometry={LAMP_CORD_GEO} material={LAMP_IRON} position={[0, -LAMP_CORD / 2, -0.025 - LAMP_ARM + 0.012]} />
        <mesh geometry={LAMP_SOCKET} material={LAMP_IRON} position={[0, -LAMP_CORD - 0.017 + 0.004, -0.025 - LAMP_ARM + 0.012]} />
        <mesh geometry={LAMP_SHADE} material={LAMP_ENAMEL} position={[0, shadeY, -0.025 - LAMP_ARM + 0.012]} />
        <mesh geometry={SHADE_INK.geometry} material={SHADE_INK.material} position={[0, shadeY, -0.025 - LAMP_ARM + 0.012]} raycast={NO_RAY} userData={SHADE_INK.userData} />
      </StaticBatch>
      <group position={[0, shadeY, -0.025 - LAMP_ARM + 0.012]}>
        <mesh geometry={LAMP_SHADE} material={LAMP_INSIDE} raycast={NO_RAY} />
        {/* the bulb: its neck, its filament and leads, its glass over them */}
        <mesh geometry={BULB_NECK} material={LAMP_IRON} position-y={-0.008} raycast={NO_RAY} />
        <mesh geometry={BULB_LEADS} material={LAMP_IRON} raycast={NO_RAY} />
        <mesh geometry={BULB_FILAMENT} material={BULB_FIL_MAT} raycast={NO_RAY} />
        <mesh geometry={BULB_GLASS} material={BULB_GLASS_MAT} position-y={BULB_AT} raycast={NO_RAY} />
        {/* (its centre (the picture's mouth, 38% down it) at the shade's mouth, a little under the bulb) */}
        <sprite ref={glow} scale={0.5} position-y={BULB_AT - 0.012 - 0.5 * (0.5 - 0.38)} material={LAMP_GLOW} raycast={NO_RAY} />
        {/* its pull cord: the slant out past the bulb, then what hangs from there, swinging there (its bead and the box that's clicked) */}
        <mesh geometry={PULL_TOP} material={LAMP_COTTON} raycast={NO_RAY} />
        <group ref={swing} position={CORD_BEND.toArray()}>
          <mesh ref={cord} geometry={PULL_CORD} material={LAMP_COTTON} raycast={NO_RAY} />
          <mesh ref={bead} geometry={PULL_BEAD} material={LAMP_WOOD} raycast={NO_RAY}>
            <mesh geometry={BEAD_INK.geometry} material={BEAD_INK.material} raycast={NO_RAY} userData={BEAD_INK.userData} />
          </mesh>
          <mesh geometry={PULL_HIT} material={HIT_MAT} position-y={-(CORD_HANG + 0.05) / 2 + 0.01} onClick={onPull}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (getEdit().on) return; hover.current = true; handOver.onPointerOver(e as never); setTip(storeSays()) }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => { hover.current = false; handOver.onPointerOut(e as never); setTip(null) }} />
        </group>
        {/* (item 776) the dust drifting in its light */}
        <StoreDust k={k} />
        {/* its light: down through the shade's mouth from the filament, its shadows hard (a tungsten filament's as good as a point) */}
        <spotLight ref={light} position-y={BULB_AT + 0.004} angle={BULB_CONE} penumbra={BULB_SOFT} decay={2} color="#ffc98e" intensity={lightOn(getLights(), 'store') ? BULB_CD : 0}
          castShadow={QUALITY.shadows} shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-radius={1} shadow-bias={0.0003} shadow-normalBias={0.05} />
        <object3D ref={aim} position-y={-1} />
      </group>
    </group>
  )
}
/**
 * The stock room's floor (item 739, the owner's 「儲藏室的地板要稍微鋪個材質，你覺得甚麼好?」: a mortar floor, cement; item 785, the owner's
 * 「倉庫地板如果不用水泥地，還有什麼更合適？」: tamped earth, 三和土; item 786, the owner's 「倉庫地板改用檜木呢？」): hinoki boards. Pale honey,
 * the fine straight grain of edge-sawn cypress, a small knot here and there, each board a shade of its own; 10.5 cm boards (三寸五分) laid
 * along the room's length, 1.82 m long (six feet) with their ends' joints staggered; and a store's wear on them: darker where the crates
 * stand by the back wall, fine scratches where they're dragged along the lane near the wall on the shop's side (the doorway to the fridges'
 * backs) and its sheen, darker along the walls' feet. Laid on the shop's boards that run on into it (item 710: no step up), from the wall's
 * line on the shop's side to the back wall, so the shop's own darker wood stops at the doorway. Across its width (u) from the wall to the
 * back wall (1.142, 512 px: 448 a unit), along its length (v) from the far end to the wall's start (2.513, 1,024 px: 407 a unit).
 */
const STORE_FLOOR = canvasTex(512, 1024, (g) => {
  let s = 7331
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const W = 512, H = 1024, PU = W / 1.142, PV = H / 2.513
  const BOARD = 0.105 * PU, PIECE = 1.82 * PV
  // (each board a shade of its own: honey, a few years' warmth on the new wood's cream (fresh it read white in the dim room), a little pinker
  // or yellower or paler)
  const shades = ['#d2b88e', '#d6ba94', '#ceb685', '#d9c39d', '#cfb289', '#d5bd95']
  const n = Math.ceil(W / BOARD)
  for (let k = 0; k < n; k++) {
    const x0 = Math.round(k * BOARD), x1 = Math.round((k + 1) * BOARD)
    // (its pieces along the room, the ends' joints staggered board to board)
    const start = -rnd() * PIECE
    for (let y = start; y < H; y += PIECE) {
      const ya = Math.max(0, Math.round(y)), yb = Math.min(H, Math.round(y + PIECE))
      g.fillStyle = shades[Math.floor(rnd() * shades.length)]; g.fillRect(x0, ya, x1 - x0, yb - ya)
      // (its grain: fine straight lines along it, a little wavy, darker and lighter)
      for (let i = 0; i < 9 + rnd() * 6; i++) {
        const gx = x0 + 2 + rnd() * (x1 - x0 - 4), wob = 0.6 + rnd() * 1.4, f = 0.004 + rnd() * 0.01, ph = rnd() * 6
        g.strokeStyle = rnd() < 0.7 ? `rgba(150,112,64,${0.10 + 0.12 * rnd()})` : `rgba(246,232,204,${0.12 + 0.1 * rnd()})`
        g.lineWidth = 0.8 + rnd() * 0.9
        g.beginPath(); g.moveTo(gx + Math.sin(ph + ya * f) * wob, ya)
        for (let yy = ya; yy <= yb; yy += 16) g.lineTo(gx + Math.sin(ph + yy * f) * wob, yy)
        g.stroke()
      }
      // (now and then a small knot)
      if (rnd() < 0.16) {
        const kx = x0 + (x1 - x0) * (0.3 + 0.4 * rnd()), ky = ya + (yb - ya) * (0.15 + 0.7 * rnd()), r = 2 + rnd() * 3
        g.fillStyle = 'rgba(122,82,44,0.55)'; g.beginPath(); g.ellipse(kx, ky, r, r * 1.5, 0, 0, Math.PI * 2); g.fill()
        g.strokeStyle = 'rgba(150,108,62,0.35)'; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, r + 2, r * 1.5 + 4, 0, 0, Math.PI * 2); g.stroke()
      }
      // (the end's joint: a dark line across, a lit lip)
      if (ya > 0) { g.fillStyle = 'rgba(96,70,42,0.6)'; g.fillRect(x0, ya, x1 - x0, 1); g.fillStyle = 'rgba(246,232,206,0.35)'; g.fillRect(x0, ya + 1, x1 - x0, 1) }
    }
    // (the long joint to the next board)
    g.fillStyle = 'rgba(92,66,40,0.62)'; g.fillRect(x1 - 1, 0, 1, H)
    g.fillStyle = 'rgba(246,232,206,0.3)'; g.fillRect(x1, 0, 1, H)
  }
  // (the lane: the crates dragged along it, fine scratches along the boards, light and dark; a little sheen, a shade darker with the wear)
  // (inside the room: the wall's inner face is 0.212 in (bar.ts's WALL_OUT); the lane from the doorway along to the fridges' backs beside it)
  const IN = 0.212 * PU, L0 = 0.24 * PU, L1 = 0.58 * PU
  {
    const gr = g.createLinearGradient(L0, 0, L1, 0)
    gr.addColorStop(0, 'rgba(110,80,46,0)'); gr.addColorStop(0.3, 'rgba(110,80,46,0.12)'); gr.addColorStop(0.7, 'rgba(110,80,46,0.12)'); gr.addColorStop(1, 'rgba(110,80,46,0)')
    g.fillStyle = gr; g.fillRect(L0, 0, L1 - L0, H)
  }
  for (let i = 0; i < 140; i++) {
    const x = L0 + rnd() * (L1 - L0), y = rnd() * H, len = 14 + rnd() * 60
    g.strokeStyle = rnd() < 0.5 ? `rgba(248,238,214,${0.18 + 0.2 * rnd()})` : `rgba(104,74,44,${0.14 + 0.16 * rnd()})`
    g.lineWidth = 0.7
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + len); g.stroke()
  }
  // (darker where the crates stand, along the back wall toward the far end: soft edged, a ring or two where a wet crate stood)
  for (const [vx, vy, r] of [[0.93, 0.74, 0.16], [0.88, 0.88, 0.13], [0.96, 0.59, 0.1], [0.85, 0.46, 0.08]]) {
    const x = vx * W, y = vy * H, rr = r * W
    const gr = g.createRadialGradient(x, y, rr * 0.2, x, y, rr)
    gr.addColorStop(0, 'rgba(92,66,40,0.24)'); gr.addColorStop(0.7, 'rgba(92,66,40,0.11)'); gr.addColorStop(1, 'rgba(92,66,40,0)')
    g.fillStyle = gr; g.fillRect(x - rr, y - rr * 1.2, 2 * rr, 2.4 * rr)
    if (rnd() < 0.7) { g.strokeStyle = 'rgba(98,70,42,0.22)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + (rnd() - 0.5) * rr, y + (rnd() - 0.5) * rr, rr * 0.35, rr * 0.35 * PV / PU, 0, 0, Math.PI * 2); g.stroke() }
  }
  // (darker along the walls' feet, both long sides (the near one at the wall's inner face))
  for (const [x0, x1] of [[IN, IN + 40], [W, W - 40]]) {
    const gr = g.createLinearGradient(x0, 0, x1, 0)
    gr.addColorStop(0, 'rgba(90,62,36,0.3)'); gr.addColorStop(1, 'rgba(90,62,36,0)')
    g.fillStyle = gr; g.fillRect(Math.min(x0, x1), 0, 40, H)
  }
})
/** an unseen sheet over the wall's face on the shop's side that takes the pointer and stops it there (item 735: the goods behind the wall,
 * pointed at now, aren't pointed at through it; as the toilets' walls do, WcBlock) */
const STORE_BLOCK_MAT = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
/**
 * (item 754, the owner's 「注意光影不透出來」, a red ring round the earth lit out behind the stock room at night) its lamp kept in it: its back
 * cut open to be seen into from outside, and its near end taken away (item 488), one-sided faces that stop no light (a shadow's map is
 * drawn from the backs of what's one-sided), the bulb lit the earth out behind it and its plinth through where its walls stand. A closed
 * slab where each stands, from the earth up to its walls' tops, drawn into the shadows' maps only (no colour, no depth: unseen, never in
 * the way of the view in); the bulb's map only (`userData.sunless`: left out of the sun's, app/sceneParts' ShadowPacer: the near end has
 * no wall to cast the sun's shadow by day)
 */
const STORE_SHADE_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
/** how far the mat before its doorway reaches out into the shop (item 756) */
const STORE_MAT_D = 0.42
/** the doormat's polygonOffset: the mortar floor's slant factor and 2 units more (item 1070) */
const STORE_MAT_LIFT = [-1, -4] as const
/** where its far end wall begins, out from the shop's wall's face (item 762): just behind the fridges' backs */
const END_IN = -FRIDGE_GAP + 0.006
/** (item 1042) where its far end's face and body past the men's room begin: that room's end wall's body's end (its back, D) and the wall's
 * thickness, 2 mm on (the short end's body began there) */
const END_SPLIT = WC_ROOM.D + WC_T + 0.002
/** where the short end's cap begins (item 1069): over the men's room's far corner post, 5 mm over the men's end wall's cap's end (D + 0.01) */
const END_CAP_FROM = WC_ROOM.D + 0.005
/** (item 1497) the band along the top of its far end wall on the stock room's side, under the cap: how thick (its face 4 mm proud of the
 * wall's face, as the head over the fridges is of the shop's wall's outer face; its back a millimetre behind that face, not in its plane),
 * how far its top goes up into the caps over it (the men's room's end wall's, its foot `top`; the short end's, 3 mm higher) */
const BAND_T = 0.005, BAND_INTO = 0.005
/** (item 1497) how far the short end's cap runs past the wall's end at the room's open back: 3 mm (1 cm before, a lip over the end) */
const END_CAP_PAST = 0.003
const stopHere = (e: { stopPropagation: () => void }) => e.stopPropagation()
export function StoreRoom({ door, room, deep, fridges, backDoor }: { door: [number, number]; room: [number, number]; deep: number; fridges: [number, number][]
  /** (item 1976) the back door's middle along its back wall (guestbar/backyard's, out to the yard) */
  backDoor?: number }) {
  // (its walls' tops: their caps level with the head over the fridges (item 745): 0.3 over its doorway's height before, 10 cm under it)
  const h = STORE.doorH, top = BACK_TOP - WC_CAP
  // (the fridges' openings framed as the doorway is (item 535, the owner's 「梁柱要留」: from the stock room the wall's hidden, and the fridges
  // stood in nothing, black boxes with no frame round them): a post at either side of each, a head over them all (its foot 3 mm under the
  // openings' tops, behind the fridges), each through the wall's thickness out of its back; the posts proud of its face on the shop's side as
  // the doorway's is, the head flush with it there (behind the plaster over the openings: the frieze over the fridges as it was); the doorway's
  // post against the first fridge's side is theirs too, carried up to their head)
  // (item 554, the owner's 「中間這塊拿掉」: no post between two fridges side by side (closer than a post's width): their backs one opening;
  // between two further apart, a post as before)
  // (item 562, the owner's 「高度沒對齊，要注意」: the head over the fridges stopped at the doorway's post, 33 cm over the doorway's own head
  // beside it, the two side by side at two heights: carried on over the doorway to the wall's end now, one head at one height and one
  // depth the whole stretch, the doorway's own head under it in its bay as its lintel)
  const frame = useMemo(() => {
    const ops = [...fridges].sort((p, q) => p[0] - q[0])
    if (!ops.length) return null
    // (its top a millimetre under BACK_TOP (item 1497): at the far end it runs on under the men's room's end wall's cap, whose top is
    // BACK_TOP, the two tops in one plane there)
    const headY = FRIDGE.H + 0.012 - 0.003, headTop = BACK_TOP - 0.001
    const posts: [number, number][] = []
    // (and where two stand side by side, the gap between their cabinets (3 cm) filled at their backs with a strip of their own black, as
    // built-in coolers are: open, the shop's light showed through it from the stock room in a bright line, and the stock room from the shop)
    const fillers: [number, number][] = []
    for (let i = 0; i < ops.length; i++) {
      // (before the first, unless the doorway's post is there already)
      if (i === 0 && Math.abs(ops[0][0] - (door[1] + STORE_POST)) > 0.02) posts.push([ops[0][0] - STORE_POST, ops[0][0]])
      const next = ops[i + 1]
      if (next && next[0] - ops[i][1] < STORE_POST) { fillers.push([ops[i][1] - 0.002, next[0] + 0.002]); continue }
      posts.push(next ? [(ops[i][1] + next[0]) / 2 - Math.max(STORE_POST, next[0] - ops[i][1]) / 2, (ops[i][1] + next[0]) / 2 + Math.max(STORE_POST, next[0] - ops[i][1]) / 2]
        : [ops[i][1], ops[i][1] + STORE_POST])
    }
    return { posts, fillers, headY, headTop, z0: Math.min(ops[0][0], door[0] - STORE_POST), z1: ops[ops.length - 1][1] + STORE_POST, ops }
  }, [fridges, door])
  const [z0, z1] = room
  // (its far end the men's toilet's room's end wall (its outside, 4 mm on), as deep as that room; past it a short wall of its own on to the
  // back)
  const zE = z1 + 0.004
  const mid = (z0 + zE) / 2, len = zE - z0
  // (the doorway's whole stretch (item 467), its frame's posts against the wall's end and the fridge's side: the noren, its rod and their
  // brackets within the posts' outer sides (they reached 1 to 2 cm past them, into the fridge now it's beside), the head 2 mm in from them
  // (its ends not in one plane with the posts' sides))
  // (item 1053: the noren within the opening now, between its sides, not over the posts' outer sides on the wall's face)
  // (item 1402, the owner's 「紅色區塊應該切齊冷藏櫃」「倉庫門簾也應對整齊」, a red box round the plaster hanging in the doorway's far end by
  // the fridge: since item 709 took the post against the fridge's side away the opening ran on to the fridge (the shop's wall cut to the
  // post's outer side, DiningRoom's hole, the first fridge's opening on from there), but its head, the rod, the noren, the sill and the mat
  // stopped where the post had been, 5 cm short of it, and the small wall's step hung down to the stock room's line over the rest. The
  // doorway's far side the fridge's cabinet's side now, all of them on to it: 2 mm on from the opening's end (its opening 4 mm clear of
  // FRIDGE.W each side, the cabinet as drawn 2 mm of that: tests/e2e/_side1402.mjs))
  // (and the noren 2 mm clear of either side, as its rod is: 6 mm clear, a line of the room in there showed down the fridge's side)
  const doorEnd = door[1] + STORE_POST + 0.002
  const outerW = door[1] - door[0] + 2 * STORE_POST, innerW = doorEnd - door[0], norenW = innerW - 0.004
  const noren = useRef<THREE.Group>(null)
  const whole = useRef<THREE.Group>(null)
  useFrame((_, dt0) => {
    // (swung aside as the stocker goes through, back into the room the way he's going, and settling back after him: a spring, a little
    // overshoot, each panel a little behind the other)
    const dt = Math.min(dt0, 0.05)
    const st = STORE_STATE as typeof STORE_STATE & { v?: number; a?: number; draft?: number; dv?: number; air?: number[]; av?: number[] }
    // (item 1028: the way they're going through: into the room, or out to the shop (its push the other way round, the cloth bent toward the shop))
    // (item 1304: or one of the floor's staff going through for the sweeping things)
    // (item 1811: or the owner, for a candle)
    const want = st.passing > 0 ? st.dir : st.walk > 0 ? st.walkDir : performance.now() - st.owner < 120 ? st.ownerDir : 0
    st.v = ((st.v ?? 0) + ((want - st.push) * 60 - (st.v ?? 0) * 9) * dt)
    st.push += st.v * dt
    // (item 1052: the window open, the air through the room and out at the doorway: the noren stirred toward the shop by the street's gusts
    // (the door's noren's). Item 1283, the owner's 「窗一打開，門簾就有反應，不太真實」: it followed how far the window was slid open, so it
    // stirred the moment the window moved, leant over all the while it was open (half the way on the average, never upright) and hung straight again
    // the moment it was shut. Now the draught through the room builds up after the window's opened and dies away after it's shut (`draft`,
    // eased after it: next to nothing the first half second, most of the way in three); in it the noren hangs mostly still and the gusts
    // stir it (the swells' pushes only, squared: lulls, now and then a breath), each panel on a spring of its own (it swings out, a little
    // past, and back, as cloth does), the second a moment behind the first)
    st.dv = (st.dv ?? 0) + ((st.winK - (st.draft ?? 0)) * DRAFT_W * DRAFT_W - (st.dv ?? 0) * 2 * DRAFT_W) * dt
    st.draft = (st.draft ?? 0) + st.dv * dt
    const air = (st.air ??= [0, 0]), av = (st.av ??= [0, 0])
    const now = performance.now() / 1000, blown = noren.current ? fanBlow(noren.current.getWorldPosition(BLOWN_AT)) : 0
    for (let k = 0; k < 2; k++) {
      const gust = Math.min(1, Math.max(0, norenBreeze(now - k * AIR_LAG, 3)))
      // (item 1884: and the wall fan's wind as it swings round to it: in, away from the shop, fluttering)
      const to = (st.draft > 1e-3 ? -st.draft * WIN_AIR * (AIR_STEADY + (1 - AIR_STEADY) * gust * gust) : 0) + blown * WIN_AIR * (0.8 + 0.4 * Math.sin(now * 5.1 - k))
      av[k] += ((to - air[k]) * AIR_K - av[k] * AIR_C) * dt
      air[k] += av[k] * dt
    }
    const g = noren.current
    if (!g) return
    // (item 781: bent, not swung stiff as a board: over his shoulder tilted aside, under it hanging down over him)
    for (let i = 0; i < g.children.length; i++) {
      const m = g.children[i].children[0] as THREE.Mesh | undefined
      if (m) bendNoren(m.geometry, st.push * (0.62 - i * 0.08) + air[Math.min(i, 1)] * (1 - i * 0.12))
    }
  })
  // (the small wall over the doorway and the fridges (item 762): across them both from the doorway's height (their lintel gone, and the
  // doorway's too: item 821, the owner's 「這個也拿除」, red boxes round the dark bar over the noren, from the shop and from above), up to the
  // head; through the wall's thickness, 4 mm in from either face)
  const smallWall = useMemo(() => {
    if (!frame) return null
    const za = door[0] - STORE_POST + 0.004, zc = frame.z1 - 0.004
    const yb = h - 0.001, yt = frame.headY + 0.001
    const x0 = Math.max(0.004, -FRIDGE_GAP + 0.002), x1 = WALL_OUT - 0.004
    // (item 1053: over the doorway from the opening's new top, over the fridges from the doorway's old height as before: a step at the
    // doorway's far side)
    // (item 1402: the step at the fridge's side, in one plane with it: not hung down in the doorway's end)
    const yd = STORE_OPEN_TOP - 0.001, zd = Math.min(zc, doorEnd)
    const sh = new THREE.Shape([new THREE.Vector2(za, yd), new THREE.Vector2(zd, yd), new THREE.Vector2(zd, yb), new THREE.Vector2(zc, yb),
      new THREE.Vector2(zc, yt), new THREE.Vector2(za, yt)])
    // (drawn in its z-y plane, carried through the wall along its x: turned a quarter so the shape's x is the room's z, its depth the room's x)
    const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false })
    g.rotateY(-Math.PI / 2).translate(x1, 0, 0)
    return g
  }, [frame, door, doorEnd, h])
  useEffect(() => () => smallWall?.dispose(), [smallWall])
  // (its noren only named now, nothing to do with it (item 735, the owner's 「應該是點擊貨物而非門簾」): the goods in there open the drinks'
  // stock, pointed at themselves (ShopProps' StockHit); it lit and opened the stock, the doorway as one thing to point at (item 430))
  const hit = useMemo(() => nameOver('儲藏室', '只有倉儲員工進出｜點裡面的貨看飲料庫存'), [])
  // (the unseen slabs (item 754), the back's and the near end's, one mesh: one draw in the view (nothing written there) and one in the bulb's
  // shadow map; its userData kept from one redraw to the next)
  // (item 1976: the back's open at the back door: its own leaf, casting, keeps the light in while it's shut)
  const shadeGeo = useMemo(() => {
    const slab = (z0: number, z1: number, y0: number, y1: number) => new THREE.BoxGeometry(0.06, y1 - y0, z1 - z0).translate(deep + 0.031, (y0 + y1) / 2, (z0 + z1) / 2)
    const za = mid - len / 2 - 0.03, zb = mid + len / 2 + 0.03, dz = BACK_DOOR.clear / 2
    const backs = backDoor === undefined ? [slab(za, zb, -BASE_DEPTH, top)]
      : [slab(za, backDoor - dz, -BASE_DEPTH, top), slab(backDoor + dz, zb, -BASE_DEPTH, top), slab(backDoor - dz, backDoor + dz, BACK_DOOR.head, top), slab(backDoor - dz, backDoor + dz, -BASE_DEPTH, 0)]
    const end = new THREE.BoxGeometry(deep + 0.061 - WALL_OUT, top + BASE_DEPTH, 0.06).translate((WALL_OUT + deep + 0.061) / 2, (top - BASE_DEPTH) / 2, z0 - 0.064)
    const g = mergeGeometries([...backs, end])
    for (const b of backs) b.dispose()
    end.dispose()
    return g
  }, [top, len, deep, mid, z0, backDoor])
  /** (item 1976) the back wall either side of the back door, to 5 mm in behind its frame's posts */
  const doorSide = BACK_DOOR.clear / 2 + BACK_DOOR.post - 0.005
  useEffect(() => () => shadeGeo.dispose(), [shadeGeo])
  const shadeData = useMemo(() => ({ noWorld: true, sunless: true }), [])
  // (the plinths at the fridges' foot (items 952, 960) in one shape (the floor's hinoki on them until item 1017, the doorway sill's dark wood
  // now; their texture coordinates the floor's own where they stand, kept should a picture go on them again)
  const sills = useMemo(() => {
    if (!frame) return null
    const uw = deep - 0.008, zw = z1 - z0
    const boxes = [
      ...frame.ops.map(([a, b]) => [-FRIDGE_GAP + 0.002, a + 0.002, b - 0.002]),
      ...frame.fillers.map(([a, b]) => [-FRIDGE_GAP + 0.005, a, b]),
    ].map(([x0, za, zb]) => {
      const x1 = WALL_OUT + 0.004, y0 = 0.004, y1 = FRIDGE_FOOT
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, zb - za).translate((x0 + x1) / 2, (y0 + y1) / 2, (za + zb) / 2)
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), v = (z1 - P.getZ(i)) / zw
        // (the face toward the room: its height across the boards; the top as the floor; the ends as the floor across, their height along)
        if (Math.abs(N.getX(i)) > 0.5) U.setXY(i, y / uw, v)
        else if (Math.abs(N.getY(i)) > 0.5) U.setXY(i, (x - 0.006) / uw, v)
        else U.setXY(i, (x - 0.006) / uw, y / zw)
      }
      return g
    })
    const g = mergeGeometries(boxes)
    for (const b of boxes) b.dispose()
    return g
  }, [frame, deep, z0, z1])
  useEffect(() => () => sills?.dispose(), [sills])
  return (
    <group ref={whole}>
      <EditBlock>
      <StaticBatch plain>
        {/* (its own floor, the toilets' hinoki boards a hair over the shop's own floor run out behind the wall, taken away (item 710, the
            owner's 「地板有斷層」: from the shop's boards over the sill onto paler ones 3 mm up): the shop's floor runs on into it) */}
        {/* inside: its back wall; its far end in front of the men's room's end wall (6 mm off it) */}
        {/* (its back cut open as the toilets' rooms' are, seen through from outside (item 482, the owner's 「這邊要通透」: a solid back made it a
            blank grey box from behind the shop, the stocker and the stock out of sight): one face, turned in, nothing behind it) */}
        {/* (item 1976, the owner's 「將垃圾桶往後院移動」: broken by the back door out to the yard (guestbar/backyard: its frame, its leaf), its plaster
            over it) */}
        {backDoor === undefined ? <WcWall len={len} at={[deep, 0, mid]} yaw={-Math.PI / 2} top={top} cut soft /> : <>
          <WcWall len={backDoor - doorSide - z0} at={[deep, 0, (backDoor - doorSide + z0) / 2]} yaw={-Math.PI / 2} top={top} cut soft />
          <WcWall len={zE - backDoor - doorSide} at={[deep, 0, (zE + backDoor + doorSide) / 2]} yaw={-Math.PI / 2} top={top} cut soft />
          <WcWall len={2 * doorSide} at={[deep, 0, backDoor]} yaw={-Math.PI / 2} top={top} foot={BACK_DOOR.top - 0.005} soft />
        </>}
        {/* (its near end, by the wall's start, taken away (item 488, the owner's 「這面牆拿掉」: past the side wall's end it stood alone, a panel
            of cedar and plaster beside the doorway, from the room and from outside); the far end, in front of the men's room's end wall) */}
        {/* (6 mm in front of that wall's plaster, 4 mm clear of its corner post's face (item 503, the owner's 「紅圈處理」: 2 mm off it stood
            in one plane with the men's room's dark corner post, itself 2 mm proud of that plaster (item 425), and the post showed through the
            stock room's plaster as a dark strip up its far corner)) */}
        {/* (and from the fridges' backs, through the shop's wall's thickness (item 762, the owner's 「這邊要補齊」: it began at the wall's outer
            face, and with that wall hidden (seen from outside) a slot 20 cm wide stood open between it and the fridges, the men's room seen
            through it, a dark strip from the floor up); 1.6 cm clear of the last fridge's side) */}
        {/* (its face as far as the men's room's end goes (its body's end, D and the wall's thickness); past it, with the short end's body, hidden
            from behind the shop (item 1042), below) */}
        <WcWall len={END_SPLIT - END_IN} at={[(END_IN + END_SPLIT) / 2, 0, zE - 0.006]} yaw={Math.PI} top={top} soft />
        {/* (no slatted ceiling on its caps (item 498, the owner's 「倉庫不用這個」): it's open over, the stock seen from above) */}
        {/* (no dark post at its far back corner (item 760, the owner's 「注意這條線」, a shot from over the back: beside the men's room's own
            corner post, a second dark line from the top to the floor with a sliver of the end's outside between them): the end's body's own
            corner there, cream over its cedar; the near one went with the near end (item 488)) */}
        {/* the doorway's frame: the head over the doorway out to the wall's end, the wall over it carrying it. Its posts taken away (item 709,
            the owner's 「紅圈與紅框部份的柱子拿掉」: the one against the fridge's side, up to the fridges' head, and its sill across the foot,
            the one at the wall's end before it (item 503)); and the fridges' openings' posts (item 535), the one past the last fridge by the
            koi's wall with them: the head over all of it as it was */}
        {/* (the doorway's post at the wall's start (item 738, the owner's 「上方的梁柱跟旁邊的柱也得補上」: the head and the lintel ended in
            the air there, nothing under them, since item 503 took the post that was (from the shop it stood proud of the wall's face, and
            the owner had it out)): from the floor up into the head, in the wall's thickness, its shop's face 2 mm behind the wall's line
            (not proud now), its stock room's face 2 mm proud of the lintel's; the lintel's and the small wall's ends in it) */}
        <mesh position={[(0.002 + WALL_OUT + 0.006) / 2, ((frame ? frame.headY : h + STORE_HEAD) + 0.001) / 2, door[0] - STORE_POST / 2 + 0.001]}>
          <boxGeometry args={[WALL_OUT + 0.004, (frame ? frame.headY : h + STORE_HEAD) + 0.001, STORE_POST - 0.002]} /><meshToonMaterial color="#35200f" />
        </mesh>
        {/* (and the lintel carried on over the fridges' backs to the head's end (item 738, the owner's red box over their tops): one lintel at
            the doorway's height the whole stretch, as the head is one (item 562); in the wall's thickness only, behind the fridges (their
            backs in front of the wall's face), its stock room's face flush with the doorway's lintel's; the restock hatches' tops (1.875)
            go 2.5 cm up behind it) */}
        {/* (its shop's face behind the fridges' back doors since they stand back in the opening (item 746: their backs 6 mm behind the
            wall's face, the outer door 2 cm proud of the back, the hatches' tops 2.5 cm up behind the lintel): a centimetre clear of them) */}
        {/* (taken away (item 762, the owner's 「梁柱那要拿掉」: from the stock room a black beam across the fridges' backs): the small wall's
            plaster down to its foot over them instead (below)) */}
        {/* the fridges' openings' head (item 535) */}
        {frame && (
          <mesh position={[(WALL_OUT + 0.004 + 0.002) / 2, (frame.headY + frame.headTop) / 2, (frame.z0 + frame.z1) / 2]}>
            <boxGeometry args={[WALL_OUT + 0.004 - 0.002, frame.headTop - frame.headY, frame.z1 - frame.z0 - 0.004]} /><meshToonMaterial color="#35200f" />
          </mesh>
        )}
        {/* (item 1497, the owner's 「這邊要接好」, two red rings along the far end wall's top from over the stock room's open back, the wall
            TV under them: in the corner by the fridges the wall's cap (the men's room's end wall's, 3 cm) ran into the side of the head
            over the fridges, 5.5 cm, its foot 2.6 cm under the cap's, the head's side showing down past the cap's front to the plaster: two
            beams of two depths butted in the corner. The far end's top as deep as the head now on the stock room's side: a band of the
            head's wood under the cap, its foot the head's (a millimetre up, its foot not in one plane with the head's where it starts 2 mm
            into the head's side), its face 4 mm proud of the wall's as the head's is, the cap's front 2 mm proud of it as the caps are of
            the plaster; along to the short end, and on along that (with it, below: hidden with it from past the men's room's end)) */}
        {frame && (
          <mesh position={[(WALL_OUT + 0.002 + END_SPLIT) / 2, (frame.headY + 0.001 + top + BAND_INTO) / 2, zE - 0.005 - BAND_T / 2]}>
            <boxGeometry args={[END_SPLIT - WALL_OUT - 0.002, top + BAND_INTO - frame.headY - 0.001, BAND_T]} /><meshToonMaterial color="#35200f" />
          </mesh>
        )}
        {/* (the doorway's lintel taken away (item 821, the owner's 「這個也拿除」: a dark bar 7 cm high over the opening, 3.5 cm proud of the wall
            into the shop, seen as a strip over the noren and as a ledge from above): the small wall's plaster down to the opening instead) */}
        {/* (and over it, up to the head over the whole stretch (item 562), a small wall (小壁) of the room's plaster, as a framed wall has (on
            over the fridges' lintel too, item 738, to the head's end): the
            shop's wall over the doorway is drawn from the shop's side only, and from the stock room the head and the lintel were two bars
            across nothing, the shop seen between them; in the wall's thickness, 4 mm in from either face, a millimetre into the lintel,
            the head and the post) */}
        {/* (its shop's face 2 mm behind the fridges' backs (item 746: 4 mm in from the wall's face before, the fridges standing out in front
            of it)) */}
        {/* (and over the fridges from the doorway's height (item 762: the lintel that was across their backs there taken away): one shape,
            an L, so no faces back to back where the two heights meet (item 753)) */}
        {smallWall && <mesh geometry={smallWall}><meshToonMaterial color="#ece0c6" /></mesh>}
        {/* (the strip between two fridges side by side (item 554), 3 mm proud of their backs toward the stock room, 4.5 cm into the gap) */}
        {frame?.fillers.map(([a, b]) => (
          <mesh key={`ff${a}`} position={[-FRIDGE_GAP + 0.003 - 0.024, FRIDGE.H / 2, (a + b) / 2]}><boxGeometry args={[0.048, FRIDGE.H, b - a]} /><meshToonMaterial color="#1d1e21" /></mesh>
        ))}
        {/* (item 1402: and at the doorway's far side the first fridge's side carried on through the wall's thickness in that black, as a
            built-in cooler's trim is: the noren on to the fridge's side, from the shop at a slant the room in there still showed in a line
            down beside it, between the fridge's back and the noren 3 cm in. From the plinth's top in its opening's foot to the small
            wall's step's foot, its face in one plane with the cabinet's side, the plinth's end and the step's side (none of them over
            another); 4 mm thick, 1.5 mm off the cabinet's back (its back trim and its sliding doors 3.5 and 9 cm along from its side,
            tests/e2e/_rear1402.mjs)) */}
        {frame && (
          <mesh position={[(-FRIDGE_GAP + 0.002 + WALL_OUT - 0.004) / 2, (FRIDGE_FOOT + h - 0.001) / 2, doorEnd + 0.002]}>
            <boxGeometry args={[WALL_OUT - 0.004 - (-FRIDGE_GAP + 0.002), h - 0.001 - FRIDGE_FOOT, 0.004]} /><meshToonMaterial color="#1d1e21" />
          </mesh>
        )}
        {/* (the foot of the fridges' openings filled (item 952, the owner's 「這邊需填滿」, a red box along their foot from over the stock
            room): their backs stand 6 mm in from the wall's face on the shop's side (item 746), the wall 21 cm thick, so a slot as deep ran
            along their foot from the stock room, its floor seen down it from above. A plinth of the frame's dark wood in each, from 2.5 mm
            into the floor to 7 mm under the restock doors' foot (0.193), from 2 mm off the fridge's back (and off the strip between two
            side by side, 3 mm proud of it, the plinth between them meeting theirs end to end) to 4 mm proud of the wall's inner face: the doors slide over it as they did, the stocker's reach
            from the lowest shelf up as it was) */}
        {/* (item 960, the owner's 「沒填滿」, a red box round the same strip from over the stock room at night: in the frame's dark wood it read
            as the slot still open, a black strip at the fridges' foot. The floor's own hinoki on it now, its grain running on from the
            boards round it (sills): the floor stepping up into the opening, filled) */}
        {/* (item 1017, the owner's 「拿掉，統一用深褐色門檻去接」, a red box round it from over the stock room: the pale hinoki block along the
            fridges' foot taken for the doorway's sill's dark wood, one dark sill along the wall's foot from the doorway on under the fridges) */}
        {sills && <mesh geometry={sills}><meshToonMaterial color="#35200f" /></mesh>}
        {/* (item 1022, 「褐色梁要上」, a red box along the opening's top from in the stock room: the plaster ran down to the opening there, no frame
            over it since the lintel went (item 821, the dark bar 3.5 cm proud into the shop). A lintel of the frame's dark wood in the wall's
            thickness only: from 2 mm in front of the wall's line (behind the noren) to 2 mm proud of its stock room face (the post 2 mm more),
            its foot 2 mm under the opening's top, over the small wall's foot; from 1 mm into the post at the wall's start across the opening) */}
        {/* (item 1053: at the opening's new top, the small wall's foot there; its shop's face 2 mm behind the wall's line, under the frieze
            (1 mm off its plane it'd fight it), its stock room's face as before) */}
        {/* (item 1220: the shop's side of it only now, to a millimetre into the block behind the stock room's side (INNER_IN on)) */}
        <mesh position={[(0.002 + INNER_IN + 0.001) / 2, STORE_OPEN_TOP - 0.002 + LINTEL_H / 2, (door[0] - 0.001 + doorEnd) / 2]}>
          <boxGeometry args={[INNER_IN - 0.001, LINTEL_H, doorEnd - door[0] + 0.001]} /><meshToonMaterial color="#35200f" />
        </mesh>
        {/* (item 1220) the doorway's stock room side: the block of dark wood from INNER_IN back to 8 mm short of the wall's inner face, from
            the line up to a millimetre into the small wall (its far end 2 mm into the small wall over the fridges, its near end in the
            post); the plaster over it in the small wall's plane, its foot on the line; the lintel under that line, its stock room's face
            as the old lintel's was, 2 mm proud of the wall's */}
        {/* (item 1402, the owner's 「箭頭部份的牆壁應為白色」, an arrow from the posters in there up to it: from the shop, under the rail and
            behind the rod, the band of the block's dark wood over the opening. The block the plaster's now, the doorway's head white
            over the rod as the walls round it are) */}
        <mesh position={[(INNER_IN + WALL_OUT - 0.008) / 2, (INNER_TOP + STORE_OPEN_TOP) / 2, (door[0] - 0.001 + doorEnd + 0.002) / 2]}>
          <boxGeometry args={[WALL_OUT - 0.008 - INNER_IN, STORE_OPEN_TOP - INNER_TOP, doorEnd - door[0] + 0.003]} /><meshToonMaterial color="#ece0c6" />
        </mesh>
        <mesh position={[WALL_OUT - 0.006, (INNER_TOP + STORE_OPEN_TOP) / 2, (door[0] - 0.001 + doorEnd) / 2]}>
          <boxGeometry args={[0.004, STORE_OPEN_TOP - INNER_TOP, doorEnd - door[0] + 0.001]} /><meshToonMaterial color="#ece0c6" />
        </mesh>
        {/* (the lintel under that line taken away (item 1302, the owner's 「這邊這一塊拿掉」, a red box round it from the stock room: a black
            strip 4.65 cm high between the plaster's foot and the noren's top): the plaster's foot the opening's top on this side, the noren
            straight under it, as the fridges' backs are under the plaster beside it. And the block's underside there, the opening's head
            seen from under it, the small wall's plaster as it is beside the doorway (over the strip on to the fridge): from the stock
            room's floor a dark strip still, the block's dark wood; 2 mm of plaster under it (1.5 mm under the line, half a millimetre into
            the block), from a millimetre behind the block's face to half a millimetre in from the plaster's, a millimetre into the post) */}
        <mesh position={[(INNER_IN + 0.001 + WALL_OUT - 0.0045) / 2, INNER_TOP - 0.0005, (door[0] - 0.001 + doorEnd) / 2]}>
          <boxGeometry args={[WALL_OUT - 0.0045 - INNER_IN - 0.001, 0.002, doorEnd - door[0] + 0.001]} /><meshToonMaterial color="#ece0c6" />
        </mesh>
      </StaticBatch>
      {/* (item 1042, the owner's 「這一區塊在這視角時，拿掉。」: its far end past the men's room's back line, its face and outside it the short
          end's body (its back open, item 482; casting with the men's room's end, the bulb's light stopped at the far end, item 730), stood up
          alone seen from over the shop's back, the toilets and the stock room open behind: hidden from there; the men's room's own end, its
          lamp on it, ends at the back line as the toilets' middle wall does) */}
      {/* (item 1067: hidden only from out past it, beyond the wall's middle; from behind on the stock room's own side, its wall, standing) */}
      <HiddenFromBehind beyond={zE + WC_T / 2}>
        <StaticBatch plain>
          <WcWall len={deep - END_SPLIT} at={[(END_SPLIT + deep) / 2, 0, zE - 0.006]} yaw={Math.PI} top={top} soft />
          <WcMass x={[END_SPLIT, deep]} y={[0, top]} z={[zE, zE + WC_T]} cast cap={false} />
          {/* (its cap (item 1069, the owner's 「這邊要連貫」, a shot straight down over the stock room, a red box round this corner: the cap
              began at its own body (WcMass's, 1 cm before it), 5 mm short of the men's room's far corner post, whose top is only 3.7 cm
              across where the caps either side are 8.4, a pale line of plaster between): from over that post, 5 mm over the men's end
              wall's cap's end, so the dark line along the walls' tops runs on unbroken; 3 mm up, so its top isn't in one plane with theirs
              (as the wing's cap over the rooms', WcWing)) */}
          {/* (item 1497, the owner's 「這邊要接好」, a red ring round its end at the room's open back: the cap ran 1 cm on past the wall's end, a
              lip over it; 3 mm past it now, the band under it 1 mm) */}
          <mesh position={[(END_CAP_FROM + deep + END_CAP_PAST) / 2, top + 0.003 + WC_CAP / 2, zE + WC_T / 2]}>
            <boxGeometry args={[deep + END_CAP_PAST - END_CAP_FROM, WC_CAP, WC_T + 0.024]} /><meshToonMaterial color="#2e1c10" />
          </mesh>
          {frame && (
            <mesh position={[(END_SPLIT + deep + 0.001) / 2, (frame.headY + 0.001 + top + BAND_INTO) / 2, zE - 0.005 - BAND_T / 2]}>
              <boxGeometry args={[deep + 0.001 - END_SPLIT, top + BAND_INTO - frame.headY - 0.001, BAND_T]} /><meshToonMaterial color="#35200f" />
            </mesh>
          )}
        </StaticBatch>
      </HiddenFromBehind>
      </EditBlock>
      {/* the noren: its two panels hung from the rod, each its half of the one picture, a slit between; swung aside as the stocker goes
          through (not merged: it moves) */}
      {/* (hung at the wall's face (item 821): 5 cm out it hung under the lintel's front; with that gone it stood off the wall from nothing) */}
      {/* (item 1022: up on its rod under the shop wall's rail, its top band round the rod) */}
      {/* (item 1053: in the doorway, on its rod there) */}
      {/* (item 1068, the owner's 「這個也請做成物件，男廁女廁也要。」: the noren a piece of its own in the editor (a hanging one, its pivot at its
          middle), its rod and the plane it's pointed at by with it) */}
      <Movable id="storenoren" label="倉庫門簾">
        {/* (the noren's rod on its two brackets taken away (item 709, the owner's red box): the noren hangs where it did, from the rod in its
            top band's sleeve, out of sight) */}
        {/* (item 1022, the owner's 「倉庫布簾往上記得+桿子」: a rod again, no brackets: round, just under the shop wall's rail and in front of the
            wall as the rail is, within the posts' outer sides (2 mm in), the noren's top band round it. Pale wood (item 1045, the owner's
            「倉庫的上方門桿請用淡褐色」: the frame's dark wood it was, a dark bar over the noren): the door's noren's pole's peeled cedar's
            (guestbar/lanterns' POLE_WOOD, its ground #c99f6e), a plain colour of it, so the shop's two noren rods are one wood) */}
        {/* (item 1053: in the opening, ROD_IN back from the wall's face, from side to side of it, 2 mm clear of each; item 1068: with the noren,
            out of the doorway's batch) */}
        {/* (item 1402: from the post at the wall's start to the fridge's side, the doorway's whole opening) */}
        <mesh position={[ROD_IN, ROD_Y, (door[0] + doorEnd) / 2]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[ROD_R, ROD_R, innerW - 0.004, 12, 1]} /><meshToonMaterial color="#c49a68" />
        </mesh>
        <group ref={noren} name="look-store" position={[ROD_IN + 0.002, NOREN_TOP - 0.012, (door[0] + doorEnd) / 2]}>
          {[-1, 1].map((sd) => <StoreNorenPanel key={sd} sd={sd} wide={norenW} />)}
        </group>
        {/* the noren, named when pointed at (item 735): over its cloth only, so the goods seen under it through the doorway are pointed at
            themselves; a click on it stopped there (it went through to them). (Item 1068: in the editor its stand-in, `proxy`: chosen as the
            noren, pressed there; it took the pointer first and the editor saw nothing solid under it, and let it go again at the release) */}
        <mesh position={[ROD_IN - 0.012, NOREN_TOP - STORE_NOREN_L / 2, (door[0] + doorEnd) / 2]} rotation-y={-Math.PI / 2} material={STORE_BLOCK_MAT} {...hit} onClick={stopHere}
          userData={{ proxy: true }}>
          <planeGeometry args={[innerW, STORE_NOREN_L]} />
        </mesh>
      </Movable>
      {/* (item 1052: its window, up in the back wall by the far end; out of sight from behind the shop, where the back's open) */}
      <HiddenFromBehind back={deep - 0.004}>
        {/* (item 1096: ROOM_K the size, as far under the top and from the end wall as it was in its measure) */}
        <Suspense fallback={null}><StoreWindow x={deep} y0={top - (0.24 + WIN_H) * ROOM_K} zc={zE - (0.06 + WIN_W / 2) * ROOM_K} /></Suspense>
        {/* (item 1199: the summer posters beside it, and the 氷 flag's notice under it) */}
        <CoolPosters x={deep} zEnd={zE} />
        {/* (item 1810: the water dispenser's spare bottles on their rack under them, over the milk crates, its front to the room) */}
        <Suspense fallback={null}>
          <Movable id="jugrack" label="水桶架"><group position={[deep, 0, zE - RACK_IN]} rotation-y={-Math.PI / 2}><JugRack /></group></Movable>
        </Suspense>
      </HiddenFromBehind>
      {/* (its lamp's light kept in it (item 754): unseen slabs where its open back and near end are, casting) */}
      <mesh castShadow geometry={shadeGeo} material={STORE_SHADE_MAT} raycast={NO_RAY} userData={shadeData} />
      {/* (its lamp, on a bracket from the top of its far end wall, over the stock (item 713)) */}
      <StoreLamp at={[(WALL_OUT + deep) / 2, top - 0.1 * ROOM_K, zE - 0.006]} />
      {/* (the wall's face on the shop's side over the doorway, and on past it to the far end, the fridges' with it: the pointer stopped there,
          the goods behind not pointed at through it; the fridges' own in front of it) */}
      <mesh position={[-0.004, (STORE_OPEN_TOP + WALL_H) / 2, (door[0] + door[1]) / 2]} rotation-y={-Math.PI / 2} material={STORE_BLOCK_MAT}
        onPointerOver={stopHere} onPointerMove={stopHere} onClick={stopHere}>
        <planeGeometry args={[outerW, WALL_H - STORE_OPEN_TOP]} />
      </mesh>
      <mesh position={[-0.004, WALL_H / 2, (door[1] + STORE_POST + zE) / 2]} rotation-y={-Math.PI / 2} material={STORE_BLOCK_MAT}
        onPointerOver={stopHere} onPointerMove={stopHere} onClick={stopHere}>
        <planeGeometry args={[zE - door[1] - STORE_POST, WALL_H]} />
      </mesh>
      {/* (a mat at its doorway (item 756, the owner's 「倉庫玄關口要有地墊。」; item 763: the owner's navy 青海波 with blossoms, the dirt of
          the back's coming and going not seen on it); inside the room (item 782, the owner's 「腳踏墊放倉庫室內」: it lay on the shop's boards
          before the doorway): on the mortar floor 2 cm in from the wall's inner face, 42 cm on into the room, as wide as the doorway's frame
          less 3 cm each side, square to the doorway (nothing stands there: no vertex of anything else in it, `_mat782.mjs`); 4 mm thick, half a
          millimetre over the mortar (its top 6.5 mm up), a dark rubber border; the stock keeper walks over it, the noren's hem over it) */}
      {/* (item 1012, the owner's 「地毯往外移」, an arrow from it out to the shop: out to the doorway's sill (StoreSill, its inner edge 6.2 cm
          in from the wall's line), its front a centimetre behind it, in the doorway's depth and on into the room; as wide as the doorway
          between its posts less a centimetre each side (as wide as the frame, it went 2 cm into each post where it runs through the wall)) */}
      {/* (item 1070, the owner's 「遠看地板會消失」「是地毯才對」: from afar it was gone, the mortar under it drawn over it: the mortar's pulled
          toward the eye to stay over the shop's boards (factor -1, units -2), and its pull grows with the slant, from 15 m on more than the
          mat's 4.5 mm over it (the Optimization window's count: 0% of the mat seen at 15, 20, 27 m). The mat pulled by the same slant and 2
          units more: always over the mortar, and no nearer the eye than the mortar against anything standing on it) */}
      <Movable id="storemat" label="倉庫門口地墊" ground={0.007}>
        {/* (item 1402: the opening on to the fridge's side, the mat with it) */}
        <group position={[STORE_SILL_IN + 0.01 + STORE_MAT_D / 2, 0.007, (door[0] + doorEnd) / 2]} rotation-y={Math.PI / 2}>
          <PatternMat art="navyWaves" w={doorEnd - door[0] - 0.02} d={STORE_MAT_D} t={0.004} edge={0.03} rim="#1b1e26" lift={STORE_MAT_LIFT} />
        </group>
      </Movable>
      {/* (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」: the sweeping things in its far corner against its end wall, under its
          lamp: a stand with two sets of a dustpan and a hand broom, and a tin can for what's swept up) */}
      <Movable id="sweepkit" label="掃地用具" ground={0.0065}><SweepKit zw={zE - 0.006} /></Movable>
      {/* (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」: the cloths' hooks on the end wall over them) */}
      <Movable id="clothhooks" label="抹布掛勾"><ClothHooks zw={zE - 0.006} /></Movable>
      {/* (item 1395, the owner's 「增加一台掛壁電視，可以看門口監控。」, his red circle round the corner of its far end wall and the small wall over the
          fridges' backs: a wall TV there on a swivel arm, the front door's security camera's picture on it, its top 5 cm under the walls' rail; its
          cable's cover down to the panelling's rail made for this height, blender/storetv.py's DUCT_TO) */}
      <Movable id="storetv" label="倉庫電視"><group position={[WALL_OUT, 1.47, zE - 0.006]} rotation-y={Math.PI}><StoreTv /></group></Movable>
      {/* its mortar floor (item 739), over the shop's boards (their top 4 mm up here: at a millimetre it was under them, never seen), 2.5 mm
          over them and drawn in front of them; the crates' feet a few millimetres into it, as they were into the boards */}
      {/* (from the wall's line on the shop's side: the wall's thickness behind the fridges and the doorway's sill were a strip of the shop's
          boards along the room) */}
      <mesh position={[(0.006 + deep - 0.002) / 2, 0.0065, (z0 + z1) / 2]} rotation-x={-Math.PI / 2} receiveShadow raycast={NO_RAY}>
        <planeGeometry args={[deep - 0.008, z1 - z0]} />
        <meshToonMaterial color="#ffffff" map={STORE_FLOOR} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
      </mesh>
      <StoreSill door={door} end={doorEnd} />
    </group>
  )
}
/** the plinth's top in the fridges' openings' foot (item 952): 7 mm under their restock doors' foot (blender/drinkfridge.py's HY0 + HG) */
const FRIDGE_FOOT = 0.193 - 0.007
/** how high the doorway's sill stands over the shop's boards (item 803: low enough for the stocker to walk over, his feet on the floor) */
const SILL_H = 0.013
/** where the sill's inner edge is, in from the wall's line on the shop's side (StoreSill's x1; item 1012: the mat's front a centimetre behind it) */
const STORE_SILL_IN = 0.062
/**
 * The stock room doorway's sill (敷居, item 803, the owner's 「倉庫與門須要有個橫條木做為坎。」): a bar of the frame's dark wood across the
 * doorway's foot over the line where the shop's boards meet the stock room's hinoki (its start, 6 mm in from the wall's line), 7 cm across,
 * a little proud of that line on the shop's side (as wide as the whole wall's thickness, the first try, it read as a dark board laid there,
 * not the bar the owner drew along the line); between the post at the wall's start and the doorway's far side, a millimetre clear of each;
 * its foot a millimetre into the shop's boards (not in one plane with them). Its own piece, not in the frame's batch (the room's merge takes
 * it). Item 709 took the sill there was away with the posts the owner had out; he's asked for one again.
 */
// (item 1402: its far side `end`, the fridge's side, where the doorway's opening ends now)
function StoreSill({ door, end }: { door: [number, number]; end: number }) {
  const x0 = -0.008, x1 = STORE_SILL_IN, z0 = door[0] + 0.001, z1 = end - 0.001
  return (
    <mesh name="store-sill" position={[(x0 + x1) / 2, 0.003 + SILL_H / 2, (z0 + z1) / 2]} receiveShadow>
      <boxGeometry args={[x1 - x0, SILL_H, z1 - z0]} />
      <meshToonMaterial color="#35200f" />
    </mesh>
  )
}
/** (item 781) how far under the rod the stocker's shoulder meets the noren as he goes through (over it the cloth tilted aside, under it
 * hanging down again, draped over him), how much of the tilt the cloth under it keeps, half the length of the turn between; its rows across
 * (how finely it bends) */
// (item 1022: the rod 5 cm higher, the shoulder as low as it was: 0.48 under it before)
const NOREN_PUSH_AT = 0.53, NOREN_HANG = 0.22, NOREN_BEND = 0.12, NOREN_ROWS = 12
/** one of the noren's panels pushed `a` (radians) aside: from the rod down to where it's pushed tilted a, under that hanging again (a
 * little of a kept), the turn between eased; each row put along the cloth (its length kept, not moved straight); flat as it hangs at 0. Only
 * when it's moved */
/**
 * (item 1052, the owner's 「且有開窗時，倉庫門簾會被吹動。」, a red ring on the plain plaster up at the stock room's end) a window up in its
 * back wall, by the far end (the end wall past the men's room is 19 cm wide, the rest of it the men's room behind); a click opens it or shuts
 * it, what's outside seen through it (item 1254, the owner's 「這邊也要能看到窗外的景色」: it was a plain colour of the sky as the day
 * went, grey in a shot; now the lane behind the shop in depth, as the upstairs window's town is (scene/props/alleyView's makeLaneView:
 * the neighbour's fence across the lane, their house over it, the sky, the rain), on a pane in the window, looked through in perspective;
 * the back wall's one face, nothing cut through it), the
 * air in through it: the noren in the doorway stirred toward the shop (WIN_AIR at the most, rad). Items 1065 to 1109 made it a shoji window
 * four times over, item 1176 a tea room's 下地窓 with a shoji hung on bent nails; item 1198, the owner's 「窗這樣設計真的很怪，類似廁所那樣就
 * 行了」: as the toilets' windows are (wc.tsx, by the toilet): a dark frame flat on the wall, washi lit from outside behind a dark lattice of
 * near-square panes, and nothing more; two panels of it here (引き違い), the left one slid behind the right to open it, the sky in the half
 * it leaves. The washi as the light outside is: the toilets' warm white by day, rose at dawn, amber at dusk, a moonlit grey by night (its lattice still plain against it).
 */
// (its place on the wall: the old frame's, 0.76 by 0.36, its middle where it was; the frame now 0.62 by 0.4 (the toilets' 0.5 by 0.4, wide
// enough for two panels), its top 0.22 under the wall's top)
const WIN_W = 0.76, WIN_H = 0.36, WIN_AIR = 0.2
/** (item 1810) the water bottles' rack's middle, this far along from the room's far end: (item 1820) on the floor in the near corner, by the
 * doorway they're carried in through, 1.6 cm off the room's end and 7.7 short of the beer crates */
const RACK_IN = 2.232
/** (item 1283) the draught through the room after the window: how quickly it follows the window (rad/s, eased both ways: a tenth of the way
 * in half a second, two thirds in two, nearly all in four); of the most it pushes the noren, how much it leans it all the while (the rest
 * the gusts'); each panel's spring in it (its stiffness and damping: a swing of about 1.7 s that goes a third past); the second panel's
 * gusts that much (s) after the first's */
const DRAFT_W = 1.1, AIR_STEADY = 0.1, AIR_K = 14, AIR_C = 2.4, AIR_LAG = 0.3
/** (item 1198) the frame (outer, its members' width), the washi inside it, each panel (two, overlapping a stile's width at the middle), its
 * stiles and its bars (the toilets': 1.2 cm, panes about 11 cm square), how far the left one slides to open */
const WIN_FW = 0.62, WIN_FH = 0.4, WIN_FB = 0.03
const WIN_IW = WIN_FW - 2 * WIN_FB, WIN_IH = WIN_FH - 2 * WIN_FB
const WIN_PW = WIN_IW / 2 + 0.01, WIN_ST = 0.014, WIN_BAR = 0.012
const WIN_SLIDE = WIN_IW / 2 - 0.01
/** (item 1810) how wide its ink line is, round its frame (as wide as the ink hulls' on things its size) */
const WIN_LINE = 0.003
const WIN_MOVE_S = 0.6
const winEase = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }
/** (item 1254) what's seen out of it: the lane (its pictures painted as the part of the day turns); its program the upstairs window's
 * view's, made as the shop loads all the same (fixed rule 7: it's opened mid-business); the camera in its pane's frame */
const OUTSIDE = makeLaneView()
const OUT_MAT = OUTSIDE?.mat ?? null
if (OUT_MAT) warmLater(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), OUT_MAT))
const OUT_EYE = new THREE.Vector3()
/** (item 1198) the washi lit from outside, in each part of the day (the toilets' window's warm white by day) */
const WIN_WASHI = { day: new THREE.Color('#fff8ea'), dawn: new THREE.Color('#f8eadc'), dusk: new THREE.Color('#f5d9ae'), night: new THREE.Color('#8e939c') }
const WASHI_NOW = new THREE.Color()
const WIN_SAYS = { title: '窗', open: '點一下關窗', shut: '點一下開窗（開著時，風會吹動倉庫的門簾）' }
function StoreWindow({ x, y0, zc }: { x: number; y0: number; zc: number }) {
  const slide = useRef<THREE.Group>(null)
  const view = useRef<THREE.Mesh>(null)
  // (item 1096: all of it ROOM_K the size about its middle on the wall's face)
  const yc = y0 + WIN_H * ROOM_K / 2
  // (flat on the wall as the toilets' is, each a plane facing out of it: the view out just off the wall, the left panel, the right panel
  // over it, the frame over all; each part's pieces folded together by material: the right panel's washi and bars and the frame still
  // (three draws), the left panel's washi and bars sliding (two), the view out its own (one, drawn only while it's open))
  const made = useMemo(() => {
    const paper = new THREE.MeshBasicMaterial({ color: WIN_WASHI.day, toneMapped: false })
    paper.name = 'StoreWinWashi'
    const bar = new THREE.MeshToonMaterial({ color: '#3a2416' })
    bar.name = 'StoreWinBar'
    const rim = new THREE.MeshToonMaterial({ color: '#2e1d12' })
    rim.name = 'StoreWinFrame'
    const line = new THREE.MeshBasicMaterial({ color: INK_LINE, toneMapped: false })
    line.name = 'StoreWinLine'
    const plane = (w: number, h: number, px: number, py: number, pz: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
      m.position.set(px, py, pz)
      m.raycast = NO_RAY
      return m
    }
    /** one panel, its middle at `cx`, its washi `z` off the wall and its stiles and bars a little further out */
    const panel = (cx: number, z: number) => {
      const g = new THREE.Group()
      g.add(plane(WIN_PW, WIN_IH, cx, 0, z, paper))
      for (const dx of [-WIN_PW / 2 + WIN_ST / 2, WIN_PW / 2 - WIN_ST / 2]) g.add(plane(WIN_ST, WIN_IH, cx + dx, 0, z + 0.0015, bar))
      for (const dx of [-WIN_PW / 6, WIN_PW / 6]) g.add(plane(WIN_BAR, WIN_IH, cx + dx, 0, z + 0.0015, bar))
      for (const dy of [-WIN_IH / 6, WIN_IH / 6]) g.add(plane(WIN_PW, WIN_BAR, cx, dy, z + 0.0015, bar))
      return g
    }
    const still = new THREE.Group()
    still.add(panel(WIN_IW / 2 - WIN_PW / 2, 0.006))
    for (const [w, h, px, py] of [[WIN_FW, WIN_FB, 0, WIN_FH / 2 - WIN_FB / 2], [WIN_FW, WIN_FB, 0, -WIN_FH / 2 + WIN_FB / 2],
      [WIN_FB, WIN_FH, -WIN_FW / 2 + WIN_FB / 2, 0], [WIN_FB, WIN_FH, WIN_FW / 2 - WIN_FB / 2, 0]]) still.add(plane(w, h, px, py, 0.009, rim))
    // (item 1810: its ink line, a hair's strip all round the frame's outside, in the frame's plane)
    const e = WIN_LINE
    for (const s of [-1, 1]) still.add(plane(WIN_FW + 2 * e, e, 0, s * (WIN_FH + e) / 2, 0.009, line), plane(e, WIN_FH, s * (WIN_FW + e) / 2, 0, 0.009, line))
    const moving = panel(-WIN_IW / 2 + WIN_PW / 2, 0.003)
    mergeByMaterial(still)
    mergeByMaterial(moving)
    return { paper, bar, rim, line, still, moving }
  }, [])
  useEffect(() => () => {
    made.paper.dispose(); made.bar.dispose(); made.rim.dispose(); made.line.dispose()
    for (const g of [made.still, made.moving]) g.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
  }, [made])
  useFrame(({ camera }, dt) => {
    const st = STORE_STATE, step = tick(dt) / WIN_MOVE_S
    st.winK += Math.max(-step, Math.min(step, (st.win ? 1 : 0) - st.winK))
    if (slide.current) slide.current.position.x = winEase(st.winK) * WIN_SLIDE
    // (the washi as the light outside is, eased over a few seconds)
    const sky = (skyAt(getClock().minute) as keyof typeof WIN_WASHI) ?? 'night'
    // (item 1821: a little duller under the rain's cloud, a storm's)
    made.paper.color.lerp(WASHI_NOW.copy(WIN_WASHI[sky] ?? WIN_WASHI.night).multiplyScalar(skyUnder(cloudNow(RAIN_NOW.k))), Math.min(1, dt * 1.5))
    // (item 1254: the view out, while it's open: the camera in its pane's frame, for the depth through it; its pictures to the part of the
    // day (painted again only as that turns); the rain out there by the day's weather, eased on and off, its streaks on their own time (the
    // upstairs window's way))
    const v = view.current
    if (!v || !OUT_MAT) return
    v.visible = st.winK > 0
    if (!v.visible) return
    OUT_MAT.uniforms.uCam.value.copy(v.worldToLocal(OUT_EYE.copy(camera.position)))
    OUTSIDE?.paint(pageSky())
    const c = getClock(), u = OUT_MAT.uniforms
    rainPane(u, rainAt(weatherOf(businessDay(c.day, c.minute)), c.minute), windowSlant(), dt)
    // (item 1707: a lightning strike's flash on its sky)
    u.uFlash.value = FLASH_NOW.sky
  })
  const says = () => ({ title: WIN_SAYS.title, hint: STORE_STATE.win ? WIN_SAYS.open : WIN_SAYS.shut })
  const hits = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (getEdit().on) return
      STORE_STATE.win = !STORE_STATE.win
      slideDoorSound(STORE_STATE.win, 0.45, WIN_MOVE_S * 0.8)
      setTip(says())
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (getEdit().on) return; handOver.onPointerOver(e as never); setTip(says()) },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e as never); setTip(null) },
  }
  // (in the stock room's frame: along the wall z, up y, out of the wall's face toward the room -x; its own planes face +z, turned to it)
  return (
    <group position={[x, yc, zc]} rotation-y={-Math.PI / 2} scale={ROOM_K}>
      {OUT_MAT && <mesh ref={view} name="store-window-view" position={[0, 0, 0.001]} material={OUT_MAT} raycast={NO_RAY} visible={false}>
        <planeGeometry args={[WIN_IW, WIN_IH]} />
      </mesh>}
      <primitive object={made.still} />
      <group ref={slide}><primitive object={made.moving} /></group>
      {/* (pointed at, named; clicked, opened or shut) */}
      <mesh name="store-window-hit" position={[0, 0, 0.012]} material={STORE_BLOCK_MAT} {...hits}>
        <boxGeometry args={[WIN_FW + 0.04, WIN_FH + 0.04, 0.024]} />
      </mesh>
    </group>
  )
}
function bendNoren(g: THREE.BufferGeometry, a: number) {
  const ud = g.userData as { rest?: Float32Array; a?: number }
  const rest = ud.rest
  if (!rest || Math.abs((ud.a ?? 0) - a) < 1e-4) return
  ud.a = a
  const pos = g.attributes.position as THREE.BufferAttribute
  const lo = NOREN_PUSH_AT - NOREN_BEND, hi = NOREN_PUSH_AT + NOREN_BEND
  // (down the rows, top first, two to a row (the plane's own order): walked along the cloth in 2 cm steps)
  let x = 0, y = 0, sAt = 0
  for (let r = 0; r * 2 < pos.count; r++) {
    const y0 = rest[r * 6 + 1], s = Math.max(0, -y0)
    const n = Math.max(1, Math.ceil((s - sAt) / 0.02)), ds = (s - sAt) / n
    for (let j = 0; j < n; j++) {
      const t = a * (1 - THREE.MathUtils.smoothstep(sAt + (j + 0.5) * ds, lo, hi) * (1 - NOREN_HANG))
      x += Math.sin(t) * ds; y += Math.cos(t) * ds
    }
    sAt = s
    // (its own frame's -z is into the stock room, the way it's pushed)
    for (let c = 0; c < 2; c++) { const i = r * 2 + c; pos.setXYZ(i, rest[i * 3], y0 > 0 ? y0 : -y, -x) }
  }
  pos.needsUpdate = true
  g.computeVertexNormals()
}
/** one of the stock room noren's two panels: its half of the picture, hung from the rod (its top), a slit between the two */
function StoreNorenPanel({ sd, wide }: { sd: number; wide: number }) {
  const geo = useMemo(() => {
    const w = (wide - 0.008) / 2
    const g = new THREE.PlaneGeometry(w, STORE_NOREN_L, 1, NOREN_ROWS)
    const u0 = sd < 0 ? 0 : 1 - w / wide, u1 = u0 + w / wide
    const uv = g.attributes.uv as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setX(k, u0 + uv.getX(k) * (u1 - u0))
    // (hung from its top: the cloth below the rod; as it hangs kept to bend from, its bounds as wide as it's ever pushed)
    g.translate(0, -STORE_NOREN_L / 2 + 0.012, 0)
    g.userData.rest = (g.attributes.position.array as Float32Array).slice()
    g.computeBoundingSphere()
    g.boundingSphere!.radius += STORE_NOREN_L * 0.4
    return { g, z: sd * (0.008 + w) / 2 }
  }, [sd, wide])
  useEffect(() => () => geo.g.dispose(), [geo])
  // (in the doorway's plane, its face to the room: seen from the room the picture reads right)
  return (
    <group position-z={geo.z}>
      <mesh geometry={geo.g} rotation-y={-Math.PI / 2} material={storeNorenMat(wide)} />
    </group>
  )
}
