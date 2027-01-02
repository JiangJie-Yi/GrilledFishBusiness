// (item 2021) A sack of rice that's come, brought to the bin by the stock keeper while the shop's open (shut, the owner does it: sackRound, whose numbers these are: how it's taken up, held before one,
// where one stands by the bin and how it's swung onto the others). stocker.tsx has his walk and his turn; this has the sack and his hands on it. Which one it is, and that it lies there from then on, is
// kitchen/riceStore's (`brought`).
import * as THREE from 'three'
import { RICE_KINDS } from '@/data/rice'
import { keep } from '@/game/system/hotKeep'
import { SHOP } from '@/game/world/shopState'
import { ease } from '@/game/staff/binRound'
import { riceSound } from '@/shops/grill/sounds/riceSound'
import { bringsSack, laysSack, leavesBin, RICE_BIN, sacksBy, sackWaits, type Bag } from '@/shops/grill/kitchen/riceStore'
import { turnEase } from '@/shops/grill/staff/commuteWalk'
import { corner, heldBefore, LAY, LAY_S, swung, TAKE_S, turnsOff, UP } from './sackRound'

/** how far he's bent to it on the floor, and to the pile (radians) */
const LEAN = { floor: 0.5, pile: 0.3 } as const
const RUN = keep(import.meta.hot, 'keeperSack', {
  bag: null as Bag | null, held: 0, tossed: 0, put: false, heard: false, turned: false, t: 0,
  from: new THREE.Vector3(), fromTurn: new THREE.Quaternion(), hands: { left: new THREE.Vector3(), right: new THREE.Vector3() }, ud: null as Record<string, unknown> | null,
})
const W = new THREE.Vector3()

/** one for him to bring: at once with none left by the bin, else when he's nothing else to see to (null: none come, no room for it there, or somebody has one in their arms already) */
export const sackDue = () => (SHOP.open && !RICE_BIN.brought && sackWaits() ? (sacksBy() === 0 ? 'now' : 'later') : null)

/** his way there with it: `way`, as he goes to the bin (pourRound's wayToBin), left for the corner by it */
export function wayWithSack(way: THREE.Vector3[] | null, par: THREE.Object3D | null | undefined): THREE.Vector3[] | null {
  const by = way && par ? corner(par) : null
  if (!way || !by) return null
  const i = turnsOff(way, by.on[0])
  RUN.held = by.held; RUN.tossed = by.tossed
  return [...way.slice(0, i + 1).map((p) => p.clone()), ...by.on.map((p) => p.setY(way[i].y))]
}

/** he's about to take one up */
export function sackTaken() { RUN.bag = bringsSack(); RUN.put = RUN.heard = RUN.turned = false; RUN.t = 0 }
/** how long he's at each: taking it up, and laying it (s) */
export const SACK_S = { take: TAKE_S, lay: LAY_S } as const
/** stood in the corner with it, `dt` on: turned to the pile, and as it's swung over to it; `yaw` which way he's turned now. True once it lies there and he's done */
export function sackLaid(s: { yaw: number }, dt: number): boolean {
  const to = RUN.t > LAY.back * LAY_S ? RUN.tossed : RUN.held
  s.yaw = turnEase(s.yaw, to, dt, 7)
  if (RUN.t > 0 || Math.abs(Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw))) < 0.1) RUN.t += dt
  if (RUN.t < LAY_S) return false
  // (a frame so long that it went by its landing: it lies there for all that)
  if (!RUN.put) { laysSack(); RUN.put = true }
  return true
}

/** a frame of it on his figure (`o`: his walker, placed), after whatever else poses it: `take` (`t` s into that), on his `way`, or `lay` */
export function sackPosed(o: THREE.Object3D, at: 'take' | 'way' | 'lay', t: number) {
  const b = RUN.bag, all = b?.parts?.all, ud = RUN.ud = o.userData
  RICE_BIN.brings = RICE_BIN.clock
  ud.carry = false
  if (!b || !all || RUN.put) { letGo(); return }
  let on = true
  if (at === 'take') {
    const k = Math.min(1, t / TAKE_S), up = Math.min(1, Math.max(0, (k - UP[0]) / (UP[1] - UP[0])))
    ud.lean = LEAN.floor * (k < UP[0] ? ease(k / UP[0]) : 1 - ease(up))
    heldBefore(b, o, up, 0, RUN.hands)
    if (!RUN.heard && up > 0.1) { RUN.heard = true; riceSound(o.getWorldPosition(W), 'heave', !!RICE_KINDS[b.kind].bag.jute) }
  } else if (at === 'way') { ud.lean = 0; heldBefore(b, o, 1, 0, RUN.hands) } else {
    const k = RUN.t / LAY_S, go = Math.min(1, Math.max(0, (k - LAY.back) / (LAY.there - LAY.back)))
    ud.lean = LEAN.pile * ease((k - LAY.back * 0.6) / 0.2) * (1 - ease((k - 0.74) / 0.24))
    if (go <= 0) { heldBefore(b, o, 1, ease(k / LAY.back), RUN.hands); RUN.from.copy(all.position); RUN.fromTurn.copy(all.quaternion) } else {
      swung(b, go, RUN.from, RUN.fromTurn, k < LAY.go ? RUN.hands : null)
      on = k < 0.74
      if (go >= 1) { laysSack(); RUN.put = true }
    }
  }
  ud.handsAt = on ? RUN.hands : undefined
  ud.handsKeep = on
  ud.armL = ud.armR = on ? 1 : undefined
}
function letGo() {
  const ud = RUN.ud
  if (ud && ud.handsAt === RUN.hands) { ud.handsAt = ud.armL = ud.armR = undefined; ud.handsKeep = false; ud.lean = 0 }
}
/** it's over (home again), or he's been taken off it part way: the one in his arms in the stock room as it was */
export function sackOver() {
  if (RUN.bag && !RUN.put && RUN.bag === RICE_BIN.brought) laysSack(false)
  if (RUN.bag) leavesBin('stock')
  letGo()
  RUN.bag = null; RUN.ud = null
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __keeperSack: RUN })
