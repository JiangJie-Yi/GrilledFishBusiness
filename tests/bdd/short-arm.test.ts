import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { armsLength, easeReach, facing, JUMP, movedBy, newReach, newReachEase, POSED, reachFor, REACHING, SAT, SHORT_ARM, topUnder, UPRIGHT, WORKING, type BodyReach, type Room } from '@/game/staff/shortArm'
import { applyReach, newFigureReach, undoReach } from '@/scene/people/bodyReach'

// 第 2012 項，店主：「人物手會伸長的BUG要修掉，手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」
type P = { x: number; y: number; z: number }
const p = (x: number, y: number, z: number): P => ({ x, y, z })
const SHOULDERS = [p(-0.21, 0.475, 0), p(0.21, 0.475, 0)]
/** 兩手（或一手）要到的地方：身體怎麼動、手離肩膀多遠、還差多少 */
function after(left: P | null, right: P | null, room: Room) {
  const q = newReach(), hands = [left, right], low = Math.min(...hands.map((h) => h?.y ?? 9)), top = topUnder(low)
  const short = reachFor(SHOULDERS, hands, UPRIGHT, 1, { ...room, top }, q), at = p(0, 0, 0), face = facing(q, UPRIGHT, p(0, 0, 0))
  const arms = hands.map((h, i) => { if (!h) return 0; movedBy(q, top, UPRIGHT, 1, SHOULDERS[i].x, SHOULDERS[i].y, SHOULDERS[i].z, at); return armsLength(face, h.x - at.x, h.y - at.y, h.z - at.z, p(Math.sin(q.turn), 0, Math.cos(q.turn))) })
  return { q, short, arm: Math.max(...arms), lean: Math.hypot(q.lx, q.lz) }
}
const still = (q: BodyReach) => Math.max(...Object.values(q).map(Math.abs))

feature('手臂短短的：搆不到就用身體去搆', () => {
  scenario('手垂著、端著托盤的時候，身體不用動', ({ given, when, then }) => {
    given('兩手垂在身邊，和兩手端著托盤', (w) => { w.poses = [[p(-0.31, 0.322, 0.05), p(0.31, 0.322, 0.05)], [p(-0.16, 0.38, 0.33), p(0.16, 0.38, 0.33)]] })
    when('照手的位置算身體', (w) => { w.got = w.poses.map(([l, r]: P[]) => after(l, r, REACHING)) })
    then('身體一點都沒有動', (w) => { for (const g of w.got) expect(still(g.q)).toBe(0) })
  })
  scenario('東西在前面一點，彎身去拿', ({ given, when, then, and }) => {
    given('桌上一只盤子，比手臂遠一點', (w) => { w.at = p(-0.1, 0.45, 0.55) })
    when('伸手去拿', (w) => { w.got = after(w.at, null, REACHING) })
    then('拿得到，手沒有比一條手臂長', (w) => { expect(w.got.short).toBe(0); expect(w.got.arm).toBeLessThanOrEqual(SHORT_ARM.most + 0.005) })
    and('是那邊的肩膀往前、往前彎，腳沒有離地', (w) => { expect(w.got.q.turn).toBeGreaterThan(0.3); expect(w.got.q.lz).toBeGreaterThan(0.1); expect(w.got.q.up).toBeLessThanOrEqual(REACHING.toes) })
  })
  scenario('東西高一點，踮腳把身子拉長；再高就跳起來', ({ given, when, then, and }) => {
    given('一樣在頭旁邊的架上，一樣在更高的地方', (w) => { w.shelf = p(0.32, 0.88, 0.2); w.high = p(0.3, 1.2, 0.2) })
    when('各去拿一次', (w) => { w.a = after(null, w.shelf, REACHING); w.b = after(null, w.high, REACHING) })
    then('架上的拿得到，身子拉長了，沒有跳', (w) => { expect(w.a.short).toBe(0); expect(w.a.q.tall).toBeGreaterThan(0.05); expect(w.a.q.up).toBeLessThanOrEqual(REACHING.toes) })
    and('更高的要離地才拿得到', (w) => { expect(w.b.short).toBe(0); expect(w.b.q.up).toBeGreaterThan(REACHING.toes + 0.05); expect(w.b.arm).toBeLessThanOrEqual(SHORT_ARM.most + 0.005) })
  })
  scenario('地上的東西，蹲低彎腰去撿', ({ given, when, then }) => {
    given('兩手要到地上', (w) => { w.l = p(-0.2, 0.05, 0.4); w.r = p(0.2, 0.05, 0.4) })
    when('去撿', (w) => { w.got = after(w.l, w.r, REACHING) })
    then('身子壓低、往前彎，兩手都到', (w) => { expect(w.got.short).toBe(0); expect(w.got.q.tall).toBeLessThan(0); expect(w.got.q.lz).toBeGreaterThan(0.2) })
  })
  scenario('兩手對稱的時候，不會歪一邊', ({ given, when, then }) => {
    given('兩手一起伸到檯面後面', (w) => { w.l = p(-0.12, 0.62, 0.5); w.r = p(0.12, 0.62, 0.5) })
    when('去拿', (w) => { w.got = after(w.l, w.r, REACHING) })
    then('只往前，左右不歪', (w) => { expect(Math.abs(w.got.q.lx)).toBeLessThan(0.02); expect(w.got.q.lz).toBeGreaterThan(0.2) })
  })
  scenario('坐著的、正在做事的不會跳，擺姿勢的身子不跟著跑', ({ given, when, then, and }) => {
    given('一樣很高的東西', (w) => { w.at = p(0.3, 1.2, 0.2) })
    when('坐著、兩手在做事、只是舉手的人', (w) => { w.sat = after(null, w.at, SAT); w.work = after(null, w.at, WORKING); w.pose = after(null, w.at, POSED) })
    then('坐著和做事的腳沒有離開', (w) => { expect(w.sat.q.up).toBeLessThanOrEqual(SAT.toes); expect(w.work.q.up).toBeLessThanOrEqual(WORKING.toes) })
    and('舉手的幾乎不動', (w) => { expect(w.pose.lean).toBeLessThanOrEqual(POSED.lean + 1e-6); expect(w.pose.q.tall).toBeLessThanOrEqual(POSED.tall + 1e-6) })
  })
  scenario('跳是一下一下的，不會浮在半空', ({ given, when, then, and }) => {
    given('一樣要離地 0.3 才搆得到的東西，一直在那裡', (w) => { w.to = { ...newReach(), up: REACHING.toes + 0.3 } })
    when('伸手四秒', (w) => {
      const e = newReachEase(), out = newReach(); w.up = []
      for (let i = 0; i < 240; i++) { easeReach(e, w.to, REACHING.toes, 1 / 60, out); w.up.push(out.up) }
    })
    then('跳得到那麼高', (w) => { expect(Math.max(...w.up)).toBeGreaterThan(REACHING.toes + 0.28) })
    and('每一下都落地，離地的時間不到一半', (w) => { expect(w.up.filter((u: number) => u > REACHING.toes + 0.02).length).toBeLessThan(120) })
    and(`連跳 ${JUMP.times} 下會停下來喘口氣`, (w) => {
      let longest = 0, n = 0
      for (const u of w.up as number[]) { n = u > REACHING.toes + 0.02 ? 0 : n + 1; longest = Math.max(longest, n) }
      expect(longest / 60).toBeGreaterThan(JUMP.rest * 0.9)
    })
  })
  scenario('手跟手上的東西留在原位，是身體過去；真的太遠，手停在一條手臂長，下一幀都還原', ({ given, when, then, and }) => {
    given('一個人，兩手和手上的托盤', (w) => {
      const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tray = new THREE.Group()
      root.position.set(3, 0.4, -2); root.rotation.y = 1.1; root.scale.setScalar(1.7)
      root.add(body); body.add(head, tray); body.rotation.x = 0.1; head.position.y = 0.6
      tray.matrixAutoUpdate = false
      const hands = [-1, 1].map(() => { const h = new THREE.Group(); body.add(h); return h })
      const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.userData.arm = { T: [0.21 * s, 0.475, 0], Wh: [0.31 * s, 0.322, 0.05], rest: [0.31 * s, 0.3, 0.05] }; body.add(a); return a })
      const at = (o: THREE.Object3D) => { o.matrixWorldNeedsUpdate = true; o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld) }
      const reach = newFigureReach(body, hands, arms, [[() => tray, 2]], [head])
      w.play = (l: number[], r: number[]) => {
        let moved = 0, held = 0, off = 0, back = 0
        const was = body.matrix.clone().compose(body.position, body.quaternion, body.scale)
        for (let i = 0; i < 120; i++) {
          undoReach(reach)
          back = Math.max(back, ...body.matrix.clone().compose(body.position, body.quaternion, body.scale).elements.map((v, k) => Math.abs(v - was.elements[k])))
          hands[0].position.fromArray(l); hands[1].position.fromArray(r); tray.matrix.makeTranslation(0, 0.4, 0.4)
          const [a, b, t] = [at(hands[0]), at(hands[1]), at(tray)]
          applyReach(reach, 1 / 60, WORKING)
          moved = Math.max(at(hands[0]).distanceTo(a), at(hands[1]).distanceTo(b)) / 1.7; held = at(tray).distanceTo(t) / 1.7
          body.updateWorldMatrix(true, false)
          off = Math.max(...hands.map((h, k) => at(h).distanceTo(new THREE.Vector3(...(arms[k].userData.arm.T as [number, number, number])).applyMatrix4(body.matrixWorld)) / 1.7))
        }
        undoReach(reach)
        return { moved, held, off, back }
      }
    })
    when('一次剛好搆得到，一次遠得離譜', (w) => { w.near = w.play([-0.2, 0.05, 0.4], [0.2, 0.05, 0.4]); w.wild = w.play([-0.2, 0.6, 1.4], [0.2, 0.6, 1.4]) })
    then('搆得到的：手和托盤都沒有離開原位', (w) => { expect(w.near.moved).toBeLessThan(0.01); expect(w.near.held).toBeLessThan(0.004) })
    and('離譜的：手停在一條手臂長，托盤跟著手回來', (w) => { expect(w.wild.off).toBeLessThan(SHORT_ARM.ahead + 0.06); expect(w.wild.held).toBeGreaterThan(0.3) })
    and('身體自己的姿勢每一幀都還原', (w) => { expect(Math.max(w.near.back, w.wild.back)).toBeLessThan(1e-9) })
  })
})
