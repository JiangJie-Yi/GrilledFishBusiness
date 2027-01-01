// The soup's pot shut for the night and opened again (item 1989, the owner's 「而且都沒人在，食材就這樣裸露。」): the ladle out of it, what was left in it carried to the pail behind the counter and poured
// away, its lid drawn right over it and the ladle laid on that, as whoever's at the counter does it (game/staff/counterRound); by itself, once somebody's soup is put on in it with nobody in.
// Decor's MisoPot draws the pot; the ladle's the one GuestBar3D draws, where SOUP_HAND has it.
import * as THREE from 'three'
import { careSoupLeft, careThing, POT, restOf } from '@/game/staff/counterRound'
import { PREP_TRAY, SOUP_HAND, SOUP_LID } from '@/shops/grill/bar'
import { endNow, newEnd, potIsShut } from './counterStore'

/** what the pot, and its ladle, say while somebody's at it */
export const POT_HELD_SAYS = '正在整理湯鍋，等一下'
const ROW = [0, 0, 0, 0, 0, 0, 0, 1], AT = new THREE.Matrix4(), TO = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), S = new THREE.Vector3(), E = new THREE.Euler()
/** the ladle laid on the lid for the night */
const NIGHT = restOf('ladle', true, PREP_TRAY)
/** a row of the round's as a matrix, in the counter's frame */
const posed = (r: readonly number[]) => AT.compose(P.set(r[1], r[2], r[3]), Q.setFromEuler(E.set(r[4], r[5], r[6], 'YXZ')), ONE)

/** `root`: the pot as Decor draws it, in a group of its own on its burner, so big (`scale`), its ears so high up it (`ears`); its lid, slid back over its far side by day */
export function potEnd(root: THREE.Object3D, lid: THREE.Object3D | null, scale: number, ears: number) {
  const end = newEnd(), lidY = lid?.position.y ?? 0, lidZ = lid?.position.z ?? 0
  // (that group in the counter's frame: a quarter turn round, its ears fore and aft)
  const inC = new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3(scale, scale, scale)).setPosition(POT.x, POT.y - ears * scale, POT.z), back = inC.clone().invert()
  const home = new THREE.Matrix4().makeTranslation(-POT.x, -POT.y, -POT.z).multiply(inC), laid = { grip: new THREE.Vector3(), q: new THREE.Quaternion() }
  const disc = (lid && ((lid as THREE.Mesh).geometry ? lid : lid.children.find((c) => (c as THREE.Mesh).geometry))) as THREE.Mesh | null | undefined
  if (disc && !disc.geometry.boundingBox) disc.geometry.computeBoundingBox()
  const wide = disc?.geometry.boundingBox?.max.x ?? 0
  const it = {
    /** as by day (0), shut for the night (1), somebody at it (between) */
    how: 0 as 0 | 0.5 | 1,
    /** how far its lid's drawn over it (0 as by day); how far it's tipped over (rad), how much of the soup's in it yet as it runs out (1 .. 0) */
    shut: 0, tips: 0, left: 1,
    /** its lid lifted off by the player, so far (0..1: Decor's) */
    open: 0,
    lids() {
      if (!lid) return
      lid.position.y = lidY + it.open * 0.1
      lid.position.z = lidZ * (1 - it.shut) - it.open * 0.16
      lid.rotation.x = -it.open * 0.95
    },
    /** all of it where it is this frame: in the pot's own turn, and as whoever's at it has been put where they are (counterWork: CARE.poses), so that what's in their hands is in them */
    pose() {
      SOUP_LID.obj = lid; SOUP_LID.r = wide
      it.how = endNow(end, 'pot', potIsShut())
      const p = it.how === 0.5 ? end.plan : null, night = it.how === 1
      it.shut = night ? 1 : 0; it.tips = 0; it.left = 1
      if (p) {
        it.shut = 1 - (POT.x - careThing(p, end.t, 'potLid', ROW)[1]) / POT.slid
        TO.multiplyMatrices(back, posed(careThing(p, end.t, 'pot', ROW))).multiply(home).decompose(root.position, root.quaternion, S)
        it.tips = -ROW[6]
        if (p.ends.soup > 0) it.left = careSoupLeft(p, end.t)
      } else if (root.position.lengthSq() > 0 || root.quaternion.w !== 1) { root.position.set(0, 0, 0); root.quaternion.identity() }
      it.lids()
      // ---- the ladle, out of the soup: in a hand, on the counter's edge, on the lid
      const o = SOUP_HAND.obj, bar = o?.parent, own = root.parent
      if (!o || !bar || !own || (!p && !night)) { SOUP_HAND.laid = null; return }
      TO.copy(bar.matrixWorld).invert().multiply(own.matrixWorld).multiply(back).multiply(posed(p ? careThing(p, end.t, 'ladle', ROW) : NIGHT)).decompose(laid.grip, laid.q, S)
      SOUP_HAND.laid = laid
      if (!SOUP_HAND.ladle) { o.position.copy(laid.grip); o.quaternion.copy(laid.q); o.updateWorldMatrix(true, false) }
    },
    letGo() { SOUP_HAND.laid = null; SOUP_LID.obj = null },
  }
  return it
}
