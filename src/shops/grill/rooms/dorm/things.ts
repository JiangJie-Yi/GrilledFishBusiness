// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What the things of the room upstairs are like just now (what's out by the season, each one's own on their shelf, the lights beside the
// lamp, the clock's hands), and the room drawn so each frame (rooms/dorm/build's moving pieces and small lights). The rules are game/staff/dormThings'.
import * as THREE from 'three'
import type { Look, Role } from '@/data/staff'
import { natureBy } from '@/game/staff/nature'
import type { Cuts } from '@/game/staff/dormView'
import { roomSeason, shelfOf } from '@/game/staff/dormThings'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import type { Room } from './build'

/** what the room's own frame knows of who's in it: those living in (not those only here for an hour), whether it's dark out, anyone up and about, whose futon's laid and who's lain down in it,
 * and which of the little screens between their pillows stand */
export type RoomNow = { living: readonly { id: string; role: Role; look: Look }[]; dark: boolean; up: boolean; laid: readonly boolean[]; lain: readonly boolean[]; screens: readonly boolean[] }

/** which way the fan's head looks at the middle of the sweep it makes (to the table), how far to either side, how fast it goes round (rad a second at full) */
const FAN = { yaw: 1.083, sweep: 0.62, period: 9, spin: 26 }
/** a curtain gathered at its side: this much of its width, this much deeper in its folds */
const GATHERED = { w: 0.26, d: 2.2 }
const HUB = new THREE.Vector3(), UP_AXIS = new THREE.Vector3(0, 1, 0)

/** how the room's drawn, eased: of the room mounted now */
const DRAWN = { room: null as Room | null, curtain: 0, spin: 0, blades: 0, fanT: 0, whose: '', set: [] as string[] }

export function drawThings(room: Room, dt: number, away: Readonly<Cuts>, now: RoomNow) {
  const D = DRAWN, M = room.moving, G = room.glows, c = getClock(), P = (n: string) => M.get(n)
  const show = (n: string, on: boolean) => { const p = P(n); if (p) p.on = on }
  if (D.room !== room) { D.room = room; D.whose = '-' }

  // ---- by the season: the low table its quilted winter one, the stove; the fan
  const season = roomSeason(c.day, c.minute), cold = season === 'cold', hot = season === 'hot'
  show('DormTable', !cold); show('DormKotatsu', cold); show('DormHeater', cold)
  for (const n of ['DormFan', 'MvFanHead', 'MvFanBlades']) show(n, hot)
  if (hot) {
    // (its head from side to side, its blades about the hub as it goes with it)
    D.spin += ((now.up ? 1 : 0) - D.spin) * Math.min(1, dt * 0.9)
    D.fanT += dt * D.spin; D.blades = (D.blades + dt * FAN.spin * D.spin) % (Math.PI * 2)
    const yaw = FAN.yaw + FAN.sweep * Math.sin((D.fanT / FAN.period) * Math.PI * 2), head = P('MvFanHead'), blades = P('MvFanBlades')
    head?.turn.set(0, yaw, 0)
    if (head && blades) { HUB.copy(blades.home).sub(head.home); blades.at.copy(HUB).applyAxisAngle(UP_AXIS, yaw).sub(HUB); blades.turn.set(0, yaw, D.blades) }
  }

  // ---- each one's own things on the shelf at their bed's head, as they move in and out
  const whose = now.living.map((m) => m.id).join()
  if (whose !== D.whose) {
    for (const n of D.set) show(n, false)
    D.set = now.living.flatMap((m, k) => shelfOf({ id: m.id, role: m.role, female: m.look.female, nature: natureBy(m.id) }).map((n) => `Nk${n}${k}`))
    for (const p of M.pieces.keys()) if (p.startsWith('Nk')) show(p, false)
    for (const n of D.set) show(n, true)
    D.whose = whose
  }
  for (let k = 0; k < 2; k++) show(`DormPillowScreen${k}`, now.screens[k] !== false)
  // (their bedding rolled up in the closet but while it's laid: seen only with its doors gone (game/staff/dormView))
  for (let k = 0; k < 4; k++) show(`DormSet${k}`, away.closet && !now.laid[k])
  for (const [n, sd] of [['MvCurtainL', 1], ['MvCurtainR', 1]] as const) { const p = P(n); if (p) p.size.set(sd * (GATHERED.w + (1 - GATHERED.w) * D.curtain), 1, GATHERED.d + (1 - GATHERED.d) * D.curtain) }
  show('DormLedgerOpen', true); show('DormLedgerShut', false)
  for (const n of ['DormTapWater', 'DormSinkWater']) show(n, false)
  for (let k = 0; k < 3; k++) show(`MvPd${k}`, false)
  for (const p of M.pieces.keys()) if (p.startsWith('Pd')) show(p, false)

  // ---- the wall clock's two hands
  const m = minutesNow(), hh = P('MvClockH'), mm = P('MvClockM')
  if (hh) hh.turn.z = -((m % 720) / 720) * Math.PI * 2
  if (mm) mm.turn.z = -((m % 60) / 60) * Math.PI * 2

  // ---- the small lights: a lantern at each bed's head of those living here, low once they're asleep; the owner's desk lamp; the stove; the embers in the long brazier, breathing
  const lit = now.dark && now.up
  for (let k = 0; k < 3; k++) G.set(`GlowBed${k}`, !now.dark || k >= Math.max(1, now.living.length) ? 0 : now.lain[k] ? 0.14 : lit ? 0.8 : 0.14)
  G.set('GlowDesk', lit ? 0.85 : 0)
  G.set('GlowHeater', cold && now.up ? 0.85 : 0)
  G.set('GlowEmber', cold || now.dark ? (now.up ? 0.7 : 0.3) : 0.22)
  G.set('Led', 0.9)
  G.draw(dt)
  M.draw(away)
}
