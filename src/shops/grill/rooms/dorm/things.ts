// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) The things of the room upstairs drawn as they are just now: what's out by the season, each one's own on their shelf, and all that's been
// pulled, slid, lit, filled or eaten (rooms/dorm/roomState has how each of them is, by game/staff/dormThings' rules), on rooms/dorm/build's moving pieces and small lights.
import * as THREE from 'three'
import type { Look, Role } from '@/data/staff'
import { natureBy } from '@/game/staff/nature'
import type { Cuts } from '@/game/staff/dormView'
import { NOODLES, SALTS, SNACKS, SPIN, roomSeason, shelfOf } from '@/game/staff/dormThings'
import { FLOOR } from '@/scene/props/floors'
import { langNow } from '@/shops/grill/staff/Boss'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import type { Room } from './build'
import { AT_HOME } from './homeNow'
import { ROOM } from './roomState'

/** what the room's own frame knows of who's in it: those living in (not those only here for an hour), whose futon's laid and who's lain down in it, and which of the little screens between their
 * pillows stand */
export type RoomNow = { living: readonly { id: string; role: Role; look: Look }[]; laid: readonly boolean[]; lain: readonly boolean[]; screens: readonly boolean[] }

/** which way the fan's head looks at the middle of the sweep it makes (to the table), how far to either side, how fast it goes round (rad a second at full) */
const FAN = { yaw: 1.083, sweep: 0.62, period: 9, spin: 26 }
/** a curtain gathered at its side: this much of its width, this much deeper in its folds */
const GATHERED = { w: 0.26, d: 2.2 }
/** how far the window's panes slide one behind the other, the closet's doors; how far round the fridge's door opens, the washing machine's */
const SLID = { pane: 0.557, closet: 0.885, fridge: 1.72, hatch: 2.75 }
/** the bath's water, from its bottom to full (the room's metres) */
const TUB_DEEP = 0.355
/** its panel's light: running, ready */
const RUNNING = new THREE.Color('#ffb04a'), READY = new THREE.Color('#8affb4')
/** how long the ledger lies open after it's been looked into (ms) */
const OPEN_BOOK = 14000
const HUB = new THREE.Vector3(), UP_AXIS = new THREE.Vector3(0, 1, 0)
/** the pieces there are a few of, by their place (their names made once, not each frame) */
const of = (n: string, many: number) => Array.from({ length: many }, (_, k) => `${n}${k}`)
const FANS = ['DormFan', 'MvFanHead', 'MvFanBlades'], CURTAINS = ['MvCurtainL', 'MvCurtainR'], SCREENS = of('DormPillowScreen', 2), SETS = of('DormSet', 4), PUDDINGS = of('Pd', 3), WASHED = of('Cp', 3),
  UNWASHED = of('Dc', 3), BAGS = of('Sn', SNACKS), NOODLE_CUPS = of('Nd', NOODLES), WATERS = ['DormTubWater', ...of('DormTubWater', SALTS).slice(1)], BED_GLOWS = of('GlowBed', 3)

/** how the room's drawn, eased: of the room mounted now */
const DRAWN = { room: null as Room | null, curtain: 0, spin: 0, blades: 0, fanT: 0, whose: [] as string[], set: [] as string[], paper: 0, sash: 0, closet: 0, fridge: 0, tap: 0, hatch: 0, drum: 0, droop: 0, dial: 0, wet: 0, bin: 0, draught: 0, readAt: 0 }
type Eased = 'curtain' | 'spin' | 'paper' | 'sash' | 'closet' | 'fridge' | 'tap' | 'hatch' | 'droop' | 'dial' | 'wet' | 'bin' | 'draught'

/** the lamp's cord, how many times as long as it's made (blender/dorm.py's PLL: from 1.62 up down to 0.85): its end where a hand has it from the floor, 0.66 (item 2040, the owner's 「跳躍的部份先取消」: they had hopped up to it) */
const CORD = 1.247
export function drawThings(room: Room, dt: number, away: Readonly<Cuts>, now: RoomNow) {
  const D = DRAWN, M = room.moving, G = room.glows, c = getClock(), P = (n: string) => M.get(n), t = ROOM.t, a = ROOM.a, up = a.up > 0, pf = performance.now()
  const show = (n: string, on: boolean) => { const p = P(n); if (p) p.on = on }
  // (only now looked at: as it's been left, nothing on its way there)
  const first = D.room !== room
  if (first) D.room = room
  const to = (k: Eased, v: number, quick = 9) => { const d = v - D[k]; return (D[k] = first || Math.abs(d) < 0.0015 ? v : D[k] + d * Math.min(1, dt * quick)) }

  // ---- by the season: the quilt out from under the low table's top (its kotatsu), the stove; the fan
  const season = roomSeason(c.day, c.minute), cold = season === 'cold', hot = season === 'hot'
  show('DormKotatsu', cold); show('DormHeater', cold)
  for (const n of FANS) show(n, hot)
  if (hot) {
    // (its head from side to side, its blades about the hub as it goes with it)
    const going = to('spin', t.air ? 1 : 0, 1.2)
    D.fanT += dt * going; D.blades = (D.blades + dt * FAN.spin * going) % (Math.PI * 2)
    const yaw = FAN.yaw + FAN.sweep * Math.sin((D.fanT / FAN.period) * Math.PI * 2), head = P('MvFanHead'), blades = P('MvFanBlades')
    head?.turn.set(0, yaw, 0)
    if (head && blades) { HUB.copy(blades.home).sub(head.home); blades.at.copy(HUB).applyAxisAngle(UP_AXIS, yaw).sub(HUB); blades.turn.set(0, yaw, D.blades) }
  }

  // ---- each one's own things on the shelf at their bed's head, as they move in and out
  let same = !first && D.whose.length === now.living.length
  for (let k = 0; same && k < now.living.length; k++) same = D.whose[k] === now.living[k].id
  if (!same) {
    for (const n of D.set) show(n, false)
    D.set = now.living.flatMap((m, k) => shelfOf({ id: m.id, role: m.role, female: m.look.female, nature: natureBy(m.id) }).map((n) => `Nk${n}${k}`))
    for (const p of M.pieces.keys()) if (p.startsWith('Nk')) show(p, false)
    for (const n of D.set) show(n, true)
    D.whose = now.living.map((m) => m.id)
  }
  for (let k = 0; k < 2; k++) show(SCREENS[k], now.screens[k] !== false)

  // ---- what's in somebody's hands just now isn't where it stands; the tap run by whoever's washing up
  let kettle = false, can = false, washing = false, reaching = false
  for (const p of AT_HOME.h.who.values()) {
    if (p.hold === 'kettle') kettle = true
    if (p.hold === 'can') can = true
    const b = p.way ? null : p.beats[p.n]
    if (b?.pose === 'fill' && p.t > 0.42 && p.t < b.s - 0.42) kettle = true
    if (b?.pose === 'rinse' && p.t > 0.5 && p.t < b.s - 1.3) washing = true
    if (b?.pose === 'unload' || b?.pose === 'stuff') reaching = p.t > 0.25 && p.t < b.s - 0.3
  }
  show('MvKettle', !kettle); show('MvKettleLid', !kettle); show('MvCan', !can)

  // ---- what slides and swings: the window's paper and its glass, the closet, the curtain (gathered at its two sides), the fridge, the washing machine
  const paper = to('paper', t.window ? 1 : 0) * SLID.pane, glass = to('sash', t.window === 2 ? 1 : 0) * SLID.pane, closet = to('closet', t.closet ? 1 : 0), drawn = to('curtain', t.curtain ? 1 : 0, 5)
  P('MvShoji0')?.at.setX(paper); P('MvSash0')?.at.setX(glass); P('MvFusumaA')?.at.setZ(closet * SLID.closet)
  // (their bedding rolled up in there but while it's laid: seen with its doors gone (game/staff/dormView), or one of them slid open)
  for (let k = 0; k < 4; k++) show(SETS[k], (away.closet || closet > 0.01) && !now.laid[k])
  // (stirring in the draught while the room's open to outside, its window or the balcony's door: in towards the beds, clear of what stands on the other side)
  const draught = to('draught', FLOOR.open, 1.6)
  for (let k = 0; k < 2; k++) {
    const p = P(CURTAINS[k])
    if (!p) continue
    p.size.set(GATHERED.w + (1 - GATHERED.w) * drawn, 1, GATHERED.d + (1 - GATHERED.d) * drawn)
    p.turn.set(draught * (0.04 + 0.034 * Math.sin(pf / 700 + k * 1.9)), 0, draught * 0.012 * Math.sin(pf / 520 + k * 2.4))
  }
  const cool = to('fridge', t.door ? 1 : 0, 8)
  P('MvFridgeDoor')?.turn.set(0, cool * SLID.fridge, 0)
  let lids = 0
  for (let k = 0; k < 3; k++) { const there = cool > 0.01 && k < now.living.length && t.puddings.includes(now.living[k].id); show(PUDDINGS[k], there); if (there) lids |= 1 << k }
  room.writing.show(away, lids)
  // (what's written: looked at a few times a second)
  if (first || pf > D.readAt) {
    D.readAt = pf + 300
    room.writing.write({ lang: langNow(), names: now.living.map((m) => AT_HOME.nameOf?.(m.id) ?? m.id), turn: now.living.findIndex((m) => m.id === t.duty), done: t.cleaned, day: c.day, minute: c.minute })
  }
  P('MvWasherDoor')?.turn.set(0, -to('hatch', t.hatch || reaching ? 1 : 0, 9) * SLID.hatch, 0)

  // ---- in the machine: turned over and over, the other way about every few seconds, fast for the last of it
  const drum = P('MvDrum'), spins = a.drum && t.spin > 0 && t.spin < SPIN
  if (drum) {
    drum.on = a.drum
    if (spins) { const w = pf / 1000 % 9; D.drum += dt * (t.spin > SPIN * 0.8 ? 17 : (w < 4.5 ? 1 : -1) * 3.4 * Math.min(1, (w % 4.5) * 2, (4.5 - (w % 4.5)) * 2)); drum.turn.z = D.drum % (Math.PI * 2) }
  }

  // ---- the kitchen: its cups to be washed, the noodles left, the tap; the kettle on the boil shaking its lid
  // (the mugs to be washed in the basin; those that have been upside down on the rack by it)
  for (let k = 0; k < 3; k++) { show(UNWASHED[k], k < t.cups); show(WASHED[k], k < 3 - t.cups) }
  for (let k = 0; k < SNACKS; k++) show(BAGS[k], k < t.snacks)
  for (let k = 0; k < NOODLES; k++) show(NOODLE_CUPS[k], k < t.noodles)
  show('DormSinkWater', t.tap || washing); P('MvSinkKnob')?.turn.set(0, to('tap', t.tap || washing ? 1 : 0, 12) * 1.5, 0)
  const boils = t.ring && t.heat >= 1, lid = P('MvKettleLid')
  if (lid) { lid.at.y = boils ? 0.0035 * Math.abs(Math.sin(pf / 27)) : 0; lid.turn.z = boils ? 0.05 * Math.sin(pf / 41) : 0 }

  // ---- the lamp's cord, let go: it swings to and fro and comes to rest
  const cord = P('MvLampPull'), since = (pf - ROOM.tugged) / 1000
  if (cord) {
    if (since < 6) { const k = Math.exp(-since * 0.95), tug = since < 0.16 ? Math.sin((since / 0.16) * Math.PI) : 0; cord.turn.set(0.1 * k * Math.sin(since * 5.2), 0, 0.17 * k * Math.sin(since * 6.1 + 0.4)); cord.size.y = CORD * (1 + 0.07 * tug) } else { cord.turn.set(0, 0, 0); cord.size.y = CORD }
  }

  // ---- the bath: its water as deep as it's run, whatever's been put in it; the tap's fall down to it
  const deep = -TUB_DEEP * (1 - t.tub), fall = P('DormTapWater')
  for (let k = 0; k < SALTS; k++) { const w = P(WATERS[k]); if (w) { w.on = t.tub > 0.02 && k === t.salts; w.at.y = deep } }
  if (fall) { fall.on = t.pour; fall.size.y = 1 - 0.58 * t.tub }

  // ---- and the rest: the wet on the mat, what's in the wastebasket, the plant hanging its leaves, the radio's needle, the owner's ledger
  const wet = to('wet', t.wet, 3), full = to('bin', t.bin, 7), drops = P('MvDrops'), trash = P('MvTrash'), needle = P('MvRadioDial')
  if (drops) { drops.on = wet > 0.04; drops.size.set(0.4 + 0.6 * wet, 1, 0.4 + 0.6 * wet) }
  if (trash) { trash.on = full > 0.04; trash.size.set(0.86 + 0.14 * full, 0.15 + 0.85 * full, 0.86 + 0.14 * full) }
  if (needle) needle.at.x = to('dial', (t.station - 1) * 0.03, 8)
  const droop = to('droop', THREE.MathUtils.smoothstep(t.dry, 0.55, 0.8), 1.6)
  P('TgPlantLeaves')?.size.set(1 + 0.1 * droop, 1 - 0.38 * droop, 1)
  show('TgPlantBloom', t.bloom >= 3)
  const reading = pf - ROOM.booksAt < OPEN_BOOK
  show('DormLedgerOpen', reading); show('DormLedgerShut', !reading)

  // ---- the wall clock's two hands
  const m = minutesNow(), hh = P('MvClockH'), mm = P('MvClockM')
  // (struck, they shake a moment)
  const rung = (pf - ROOM.chimed) / 1000, shake = rung < 1.8 ? 0.16 * Math.sin(rung * 46) * (1 - rung / 1.8) : 0
  if (hh) hh.turn.z = shake - ((m % 720) / 720) * Math.PI * 2
  if (mm) mm.turn.z = -shake - ((m % 60) / 60) * Math.PI * 2

  // ---- the small lights: a lantern at each bed's head of those living here, low once they're abed; the owner's desk lamp; the stove; the embers in the long brazier, breathing; the gas under the
  // kettle, the light in the fridge, the radio's dial, the bath's panel, the washing machine's (blinking once it's done)
  for (let k = 0; k < 3; k++) G.set(BED_GLOWS[k], !a.dark || k >= Math.max(1, now.living.length) ? 0 : now.lain[k] ? 0.14 : up && !a.bed ? 0.8 : 0.14)
  G.set('GlowDesk', t.desk ? 0.85 : 0)
  G.set('GlowHeater', cold && t.air ? 0.85 : 0)
  G.set('GlowEmber', t.embers * (cold || a.dark ? 1 : 0.7) * (1 + 0.06 * Math.sin(pf / 900)))
  G.set('GlowGas', t.ring ? 0.92 + 0.08 * Math.sin(pf / 60) : 0)
  G.set('GlowFridge', cool > 0.06 ? 0.85 : 0)
  G.set('GlowRadio', t.radio ? 0.85 : 0)
  // (on the wall by the bathroom's door: out of sight with it)
  G.set('GlowRemote', !away.back && (t.pour || t.tub >= 1) ? 0.9 : 0, t.pour ? RUNNING : READY)
  G.set('Led', a.drum && t.spin >= SPIN ? 0.5 + 0.5 * Math.sign(Math.sin(pf / 260)) : 0.9)
  G.draw(dt)
  M.draw(away)
}
