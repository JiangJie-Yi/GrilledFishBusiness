import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { newPin } from '@/shops/grill/staff/doorRun'
import { newOwnerHands, ownerAtDoor, ownerLetsGo } from '@/shops/grill/staff/ownerDoor'

// (item 2026: the owner drawn with no walker of his own, upstairs and on the motion editor's stage. His model itself is a page's to load: a figure of the same parts here)
vi.mock('@/shops/grill/staff/Boss', async () => { const T = await import('three'); return { drawnCentre: () => new T.Vector3() } })

/** his parts as his model has them: two hands, two sleeves, on a body stood off the middle of the room */
function stands() {
  const root = new THREE.Group(), m = new THREE.Group(), part = (name: string, x: number, y: number) => { const o = new THREE.Group(); o.name = name; o.position.set(x, y, 0.05); m.add(o); return o }
  root.add(m); root.position.set(1, 0, 2)
  const l = part('BossHandL', -0.31, 0.26), r = part('BossHandR', 0.31, 0.26); part('BossUpperL', -0.21, 0.47); part('BossUpperR', 0.21, 0.47)
  root.updateMatrixWorld(true)
  return { root, m, l, r }
}
const armsOut = (w: { l: THREE.Object3D; r: THREE.Object3D }) => [w.l.userData.armOut ?? 0, w.r.userData.armOut ?? 0]

feature('老闆自己的手在門把上（二樓、編輯器的台上）', () => {
  scenario('手放到門把上，袖子跟著伸到手邊；放開就回到身邊', ({ given, when, then, and }) => {
    given('他站在門前，兩手垂著', (w) => { Object.assign(w, stands(), { s: newOwnerHands(), pin: newPin() }); w.pin.at.set(0.8, 0.6, 2.3); w.pin.into = new THREE.Vector3(0, 0, 1); w.pin.k = 1 })
    when('門把在他左手邊', (w) => { w.pin.side = -1; ownerAtDoor(w.s, w.m, w.pin, 1 / 60); w.root.updateMatrixWorld(true) })
    then('左手在門把上，左邊的袖子整條伸出去；右手、右袖沒有動', (w) => { expect(w.l.getWorldPosition(new THREE.Vector3()).distanceTo(w.pin.at)).toBeLessThan(0.02); expect(armsOut(w)).toEqual([1, 0]) })
    when('換右手（從裡面拉）', (w) => { w.pin.side = 1; ownerAtDoor(w.s, w.m, w.pin, 1 / 60) })
    then('左袖收回來，換右袖', (w) => expect(armsOut(w)).toEqual([0, 1]))
    and('手只搭上一半，袖子也只伸一半', (w) => { ownerLetsGo(w.s); w.pin.k = 0.5; ownerAtDoor(w.s, w.m, w.pin, 1 / 60); expect(armsOut(w)).toEqual([0, 0.5]) })
    when('放開', (w) => ownerAtDoor(w.s, w.m, null, 1 / 60))
    then('兩邊都回到身邊', (w) => expect(armsOut(w)).toEqual([0, 0]))
  })
})
