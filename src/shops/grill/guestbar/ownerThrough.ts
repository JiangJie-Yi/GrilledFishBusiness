// The owner on a round of his own through where what the vans have left is carried in (item 2029): out to the stone lantern as it gets dark, and home from it. A part-timer who came out of the bar's
// gate after him walked into his back. One waits for the other now (porter's carrying, portWanted); and where he can't wait (asked for a new candle, or it's got late), he lets whoever's on his way by
// there through first, and from then on the way's his
import * as THREE from 'three'
import type { RoundStage } from '@/game/world/stoneCandle'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { LANTERN_WALKER, STONE_CANDLE } from './candleParts'
import { DOOR, IN_BY, standMine, stepMine } from './doorBoxes'
import { comesOutBy, GATE, roomOut } from './porter'

const AT = new THREE.Vector3(), ON = new THREE.Vector3()
/** whether he's before one coming out of the bar's gate, from its mouth on till he's out of the front door (the floor's x and z) */
export function ownerAhead(): boolean {
  const c = COMMUTERS.get(LANTERN_WALKER), f = DOOR.scene?.frame
  if (!c || c.port || !f) return false
  const p = f.worldToLocal(AT.copy(c.p)), on = f.worldToLocal(ON.copy(c.p).add(c.go)).sub(p)
  return p.x > 0.2 && p.x < 2 && p.z > 1.3 && p.z < 4.9 && on.x > -1e-3 - Math.abs(on.z) * 0.3 && on.z > -1e-3 - Math.abs(on.x) * 0.3
}
/** how long he waits for them, all told, each way (game seconds): then he goes, whoever's there going round him */
const MOST = 12
const STOOD = { stage: 'none' as RoundStage, t: 0 }
/** whether he may walk on, `at` (the world's) on his way out to the lantern or home, `d` of that behind him, `dt` seconds of it. Out: at the gate's mouth till nobody's on his way by there or at the
 * stacks, and from there the way out's his, and the ground before them. Home: not off from beside the lantern while one's on his way out through the front door, and from then on that's his */
export function ownerMayGo(at: THREE.Vector3, d: number, dt: number): boolean {
  const f = DOOR.scene?.frame, stage = STONE_CANDLE.round
  if (STOOD.stage !== stage) { STOOD.stage = stage; STOOD.t = 0 }
  if (!f || (stage !== 'way' && stage !== 'back')) return true
  const p = f.worldToLocal(AT.copy(at)), now = performance.now()
  let may = true
  if (stage === 'back') {
    if (p.z > 2.5 && p.x > 0.3 && p.x < 2) may = stepMine(LANTERN_WALKER, false) || d > 0.05
  } else {
    // (not spoken for before he's through the gate itself: whoever's in its mouth before him would wait for him, and he for the gate)
    const left = Math.hypot(IN_BY.x - p.x, IN_BY.z - p.z), short = p.x < IN_BY.x && p.z < 2.7 && left > GATE.short - 0.05
    if (short) { if (left < GATE.short + 0.3) may = standMine(LANTERN_WALKER) && roomOut(now, 'owner') }
    else if (p.x > 0.2 && p.x < 2 && p.z > 1.3 && p.z < 4.75) { comesOutBy('owner', now); stepMine(LANTERN_WALKER, true); standMine(LANTERN_WALKER) }
  }
  if (!may) STOOD.t += dt
  return may || STOOD.t > MOST
}
