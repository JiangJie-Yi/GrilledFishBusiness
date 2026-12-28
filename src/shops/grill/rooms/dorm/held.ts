// (item 1960) What each of those upstairs has in their hands, drawn where their pose has it (game/staff/dormPoses): shapes of the one model (rooms/dorm/life),
// each put in the scene the first time it's held, in the frame their figure stands in and in its units, carried with their body or (`on`) staying where it is on the table
// as they lean. Moved here right after their figure's own frame, so nothing trails behind the hands.
import * as THREE from 'three'
import { HANGS, HANG_S, FOLD_S } from '@/game/staff/dormActs'
import { HANG, VAC, type HomePose, type Lie } from '@/game/staff/dormPoses'
import { armful, type HomePerson } from '@/game/staff/dormHome'
import { WASH_ALL, dryShape } from '@/game/staff/dormPlaces'
import { toDorm } from '@/scene/props/floors'
import { AT_HOME } from './homeNow'
import type { Life } from './life'

/** (item 2015) the washing out on the balcony's as big as it hangs there: the room's metres, in a figure's own (DormRoom's FIG_SCALE) */
const HUNG = 1 / 0.823
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ')
const P2 = new THREE.Vector3(), Q2 = new THREE.Quaternion(), S2 = new THREE.Vector3(), M = new THREE.Matrix4(), LEAF = new THREE.Matrix4(), W = new THREE.Vector3()
/** where a thing is in the frame they stand in, as their body (`body`, its matrix in it) is now */
function lieAt(l: Lie, body: THREE.Matrix4, out: THREE.Matrix4): THREE.Matrix4 {
  out.compose(P.set(l.x, l.y, l.z), Q.setFromEuler(E.set(l.rx, l.ry, l.rz)), S.setScalar(1))
  if (l.on >= 1) return out
  const with_ = M.multiplyMatrices(body, out)
  if (l.on <= 0) return out.copy(with_)
  with_.decompose(P2, Q2, S2)
  return out.compose(P.lerpVectors(P2, P, l.on), Q.slerpQuaternions(Q2, Q, l.on), S.lerpVectors(S2, S, l.on))
}
/** a leaf turned over (`v` 0..1) about the book's fold: from the one page's slope to the other's (blender/dormlife.py: 14 degrees up to its outer edge) */
const LEAF_FROM = (14 * Math.PI) / 180, LEAF_Z = 0.0126
const leafTurn = (v: number) => LEAF_FROM + (Math.PI - 2 * LEAF_FROM) * v
/** where a mouth is on the figure, the noodles hanging from it (their own frame) */
const MOUTH = [-0.012, 0.632, 0.306] as const
/** (item 2031) where the water comes out of the kettle and out of the plant's can (from the top of their handles: blender/dormlife.py), and how far it falls (a mug under the one, the leaves under the
 * other) */
const SPOUT = { kettle: [0, -0.085, 0.146, 0.085], can: [0, -0.012, 0.162, 0.19] } as const

export type Held = { root: THREE.Group; draw: (p: HomePerson | null, pose: HomePose | null, body: THREE.Object3D | undefined, k: number) => void }
export function makeHeld(life: Life, mat: THREE.Material): Held {
  const root = new THREE.Group()
  root.name = 'dorm-held'
  const parts = new Map<string, THREE.Object3D | null>(), up = new Set<THREE.Object3D>()
  const part = (name: string) => {
    if (parts.has(name)) return parts.get(name)!
    const p = life.part(name)
    let o: THREE.Object3D | null = null
    if (p) {
      const m = new THREE.Mesh(p.geo, mat), line = p.ink.clone()
      m.castShadow = false; m.receiveShadow = true; m.raycast = () => {}
      m.name = name
      m.add(line)
      m.matrixAutoUpdate = false; line.matrixAutoUpdate = false
      m.visible = false
      root.add(m)
      toDorm(m)
      o = m
    }
    parts.set(name, o)
    return o
  }
  const at = new THREE.Matrix4(), other = new THREE.Matrix4()
  const show = (name: string, m: THREE.Matrix4, sx = 1, sy = sx, sz = sx) => {
    const o = part(name)
    if (!o) return
    o.matrix.copy(m)
    if (sx !== 1 || sy !== 1 || sz !== 1) o.matrix.scale(S2.set(sx, sy, sz))
    o.matrixWorldNeedsUpdate = true
    up.add(o)
  }
  /** the water out of the kettle or the can held as `m` says: straight down, whichever way that's tipped */
  const pours = (from: keyof typeof SPOUT, m: THREE.Matrix4) => {
    const [x, y, z, fall] = SPOUT[from]
    W.set(x, y, z).applyMatrix4(m)
    show(from === 'kettle' ? 'HeldStream' : 'HeldShower', other.makeTranslation(W.x, W.y, W.z), 1, fall, 1)
  }
  const draw: Held['draw'] = (p, pose, body, k) => {
    up.clear()
    if (p?.hold && pose && body && p.act !== 'handheld') {
      body.updateMatrix()
      const b = body.matrix, beat = p.beats[p.n], there = !p.way && p.low >= 1 && p.stance === beat?.stance ? beat.pose : null
      lieAt(pose.p, b, at)
      switch (p.hold) {
        case 'book': case 'manga': {
          const n = p.hold === 'book' ? 'HeldBook' : 'HeldManga'
          show(n, at)
          other.copy(at).multiply(LEAF.makeRotationY(leafTurn(pose.v)).setPosition(0, 0, LEAF_Z))
          show(`${n}Leaf`, other)
          break
        }
        case 'diary': show('HeldDiary', at); if (there === 'diary') show('HeldPen', lieAt(pose.q, b, other)); break
        case 'mug': show(`LifeMug${k % 3}`, at); break
        case 'cloth': show('HeldCloth', at); break
        case 'chips': show('HeldChips', at); break
        case 'fish': show('HeldFish', at); break
        // (item 2031: the room's own things)
        case 'kettle': show('HeldKettle', at); if (pose.w > 0.02) pours('kettle', at); break
        case 'can': show('HeldCan', at); if (pose.w > 0.02) pours('can', at); break
        case 'pudding': show(`HeldPudding${there !== 'spoon' || pose.v < 0.34 ? 0 : pose.v < 0.96 ? 1 : 2}`, at); if (there === 'spoon') show('HeldSpoon', lieAt(pose.q, b, other)); break
        case 'snack': if (there !== 'munch' || pose.v < 0.96) show(`HeldSnack${there === 'munch' ? Math.min(2, Math.floor(pose.v * 3)) : 0}`, at); break
        case 'bag': show('HeldBag', at); break
        case 'pad': show('HeldPad', at); break
        case 'dango': show(`HeldDango${Math.min(3, Math.floor(pose.v * 3 + 0.02))}`, at); break
        case 'towel': show('HeldTowel', at); break
        case 'dryer': show('HeldDryer', at); break
        case 'onigiri': show(`HeldOnigiri${Math.min(3, Math.floor(pose.v * 3.99))}`, at); break
        case 'noodle':
          show('HeldNoodle', at)
          // (item 2031: made up at the kettle first: it in the one hand, the cup in the other; no chopsticks till it's ready)
          if (there === 'fill') { if (pose.v > 0.5) { show('HeldKettle', lieAt(pose.q, b, at)); if (pose.w > 0.02) pours('kettle', at) } break }
          if (there !== 'steep' && there !== 'fetch' && there !== 'set') show('HeldSticks', lieAt(pose.q, b, other))
          if (pose.w > 0.02) {
            // (from the mouth down to the cup)
            other.makeTranslation(MOUTH[0], MOUTH[1], MOUTH[2]).premultiply(b)
            show('HeldSlurp', other, 1, Math.max(0.01, MOUTH[1] - pose.p.y - 0.09) * pose.w, 1)
          }
          break
        case 'vacuum': {
          show('LifeVac', at)
          // (its head flat on the mat at the stick's foot, whichever way that's tipped)
          W.set(0, -VAC.len, 0).applyMatrix4(at)
          at.decompose(P2, Q2, S2)
          E.setFromQuaternion(Q2, 'YXZ')
          other.makeRotationY(E.y).setPosition(W.x, there === 'vacuum' || beat?.round ? VAC.joint : W.y, W.z)
          show('LifeVacHead', other)
          break
        }
        case 'bundle': {
          // (item 2015: the washing on its way out to the balcony or in: what there is of it over their arm, and the piece in their hands, crumpled as it comes, or shaken out)
          if (p.act === 'air' || p.act === 'bringIn') {
            const n = beat?.piece ?? 0, piece = there === 'air' || there === 'bringIn' ? pose.v : 0, arms = armful(AT_HOME.h) - (piece > 0 ? 1 : 0)
            if (arms > 0) show('HeldHeap', at, 0.5 + (0.5 * arms) / WASH_ALL)
            if (piece > 0) { lieAt(pose.q, b, other); if (piece < 1) show('HeldHeap', other, 0.5); else show(dryShape(n, AT_HOME.h.line.plan?.own), other, HUNG) }
            break
          }
          const left = there === 'towels' ? pose.w : 1
          if (left > 0.02) show('HeldHeap', at, 0.55 + 0.45 * left)
          if (there === 'towels') {
            const n = Math.min(HANGS - 1, Math.floor(p.t / HANG_S)), u = p.t - n * HANG_S
            if (u >= HANG.taken && u < HANG.over) show(`LifeTowel${n}`, lieAt(pose.q, b, other))
          }
          break
        }
        case 'wash': {
          // (a piece of the washing: crumpled as it comes, held out between their hands, halved, halved again, folded)
          if (pose.w <= 0) break
          const n = Math.floor(p.t / FOLD_S) % 4, v = pose.v
          if (v < 0.35) show('HeldHeap', at, 0.6)
          else if (v < 2.9) show(`HeldSheet${n}`, at, Math.max(0.12, pose.r.x - pose.l.x + 0.03), 1 - 0.5 * THREE.MathUtils.clamp(v - 2, 0, 1), 1)
          else show(`HeldFolded${n}`, at)
          break
        }
      }
    }
    for (const o of parts.values()) if (o) { const v = up.has(o); if (o.visible !== v) o.visible = v }
  }
  return { root, draw }
}
