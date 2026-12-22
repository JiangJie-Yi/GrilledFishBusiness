import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { crewActs, crewFollows, crewGives, crewLooks, crewStill, fromChest, newCrewActing } from '@/scene/people/crewActing'
import { stillActing } from '@/game/staff/acting'
import { CLEAR_OF_HEAD, HEAD_MID } from '@/game/staff/handWay'

describe('店員低頭看手上的事（第 1829 項）', () => {
  const NECK = 0.64, DT = 1 / 60
  /** a second of looking at `at` with the hands there, the work's own nod `nod` on top; how far the head's middle is from the nearer hand after, and how far it's nodded */
  const looking = (at: THREE.Vector3, left: THREE.Vector3 | null, right: THREE.Vector3 | null, nod = 0) => {
    const k = newCrewActing(1)
    let hn = 0, ht = 0
    for (let i = 0; i < 60; i++) {
      Object.assign(k.laid, stillActing())
      k.laid.hn = nod
      crewLooks(k, at.clone(), DT, NECK, left?.clone() ?? null, right?.clone() ?? null)
      hn = k.laid.hn; ht = k.laid.ht
    }
    const mid = new THREE.Vector3(0, HEAD_MID.up, HEAD_MID.on).applyEuler(new THREE.Euler(hn, ht, 0, 'YXZ')).add(new THREE.Vector3(0, NECK, 0))
    return { hn, ht, off: Math.min(...[left, right].filter((h) => !!h).map((h) => h.distanceTo(mid))) }
  }
  // (over the board: the knife's hand near in before his chin; the other on the food)
  const KNIFE = new THREE.Vector3(-0.07, 0.68, 0.365), FOOD = new THREE.Vector3(0.05, 0.7, 0.47), BOARD = new THREE.Vector3(0, 0.63, 0.45)

  it('手就在下巴前面的時候，頭只低到剛好不碰到手', () => {
    const free = looking(BOARD, null, null, 0.15), kept = looking(BOARD, FOOD, KNIFE, 0.15)
    expect(free.hn).toBeGreaterThan(0.3)
    expect(kept.hn).toBeLessThan(free.hn - 0.05)
    expect(kept.off).toBeGreaterThan(CLEAR_OF_HEAD - 0.004)
  })
  it('手離得遠，該低多少就低多少', () => {
    const far = new THREE.Vector3(0.1, 0.6, 0.7), a = looking(far, null, null, 0.1), b = looking(far, far, new THREE.Vector3(-0.1, 0.6, 0.7), 0.1)
    expect(b.hn).toBeCloseTo(a.hn, 6)
    expect(a.hn).toBeGreaterThan(0.2)
  })
  it('手在身側，不影響低頭', () => {
    const a = looking(BOARD, null, null, 0.1), b = looking(BOARD, new THREE.Vector3(0.31, 0.26, 0.05), new THREE.Vector3(-0.31, 0.26, 0.05), 0.1)
    expect(b.hn).toBeCloseTo(a.hn, 6)
  })
  it('手舉到臉上（擦汗）也不會把頭往後推過頭', () => {
    const k = looking(BOARD, new THREE.Vector3(0.05, 0.85, 0.28), new THREE.Vector3(-0.31, 0.26, 0.05))
    expect(k.hn).toBeGreaterThan(-0.13)
  })
  it('身體已經轉過去的那一段，頭不再多轉一次', () => {
    const at = new THREE.Vector3(Math.sin(0.5), 0.8, Math.cos(0.5)), k = newCrewActing(1)
    for (let i = 0; i < 90; i++) { Object.assign(k.laid, stillActing()); crewLooks(k, fromChest(at.clone(), 0, 0.3, 0.3), DT, NECK) }
    expect(k.laid.ht + 0.3).toBeCloseTo(0.5, 2)
  })
  it('腰彎下去、轉過去，臉離手比較近：頭跟著少低，還是不碰到手', () => {
    // (at the till's keys, bent down over them and round to them a little)
    const WAIST = 0.3, BEND = 0.2, TWIST = 0.12, KEYS = new THREE.Vector3(0.06, 0.6, 0.4), TRAY = new THREE.Vector3(-0.16, 0.58, 0.42), k = newCrewActing(1)
    const to = (v: THREE.Vector3) => fromChest(v.clone(), BEND, TWIST, WAIST)
    for (let i = 0; i < 90; i++) { Object.assign(k.laid, stillActing()); k.laid.hn = 0.2; crewLooks(k, to(KEYS), DT, NECK, to(TRAY), to(KEYS)) }
    // (the head's middle back in the body's frame: nodded about the neck, then over with the chest about the waist)
    const mid = new THREE.Vector3(0, HEAD_MID.up, HEAD_MID.on).applyEuler(new THREE.Euler(k.laid.hn, k.laid.ht, 0, 'YXZ')).add(new THREE.Vector3(0, NECK - WAIST, 0)).applyEuler(new THREE.Euler(BEND, TWIST, 0)).add(new THREE.Vector3(0, WAIST, 0))
    expect(Math.min(mid.distanceTo(KEYS), mid.distanceTo(TRAY))).toBeGreaterThan(CLEAR_OF_HEAD - 0.004)
    expect(k.laid.hn).toBeLessThan(0.2)
  })
})

describe('手舉到臉旁邊，臉自己讓開（第 1829 項）', () => {
  const DT = 1 / 60, HEAD = new THREE.Vector3(0, 0.8, 0.02)
  /** `s` seconds with a job's hands there (null: none); where the head is by the end, off its own place */
  const with_ = (k: ReturnType<typeof newCrewActing>, left: THREE.Vector3 | null, right: THREE.Vector3 | null, s: number) => { for (let t = 0; t < s; t += DT) crewGives(k, HEAD, left, right, DT); return new THREE.Vector3(HEAD.x + k.offX, HEAD.y, HEAD.z + k.offZ) }
  // (the ladle drawn up out of the soup by their right cheek; the bowl far off on the counter)
  const LADLE = new THREE.Vector3(-0.2, 0.9, 0.18), BOWL = new THREE.Vector3(0.34, 0.66, 0.53)

  it('舀湯的手經過臉頰，頭往另一邊讓到碰不到', () => {
    expect(HEAD.distanceTo(LADLE)).toBeLessThan(CLEAR_OF_HEAD - 0.04)
    const k = newCrewActing(1), at = with_(k, BOWL, LADLE, 0.4)
    expect(at.distanceTo(LADLE)).toBeGreaterThan(CLEAR_OF_HEAD - 0.01)
    expect(at.x).toBeGreaterThan(0.02); expect(at.z).toBeLessThan(HEAD.z)
  })
  it('手離得遠就不動；手拿開以後慢慢回來，不跳', () => {
    const k = newCrewActing(1)
    expect(with_(k, BOWL, new THREE.Vector3(-0.4, 0.7, 0.5), 0.5).distanceTo(HEAD)).toBe(0)
    with_(k, BOWL, LADLE, 0.4)
    const was = Math.hypot(k.offX, k.offZ); crewGives(k, HEAD, null, null, DT); const now = Math.hypot(k.offX, k.offZ)
    expect(was - now).toBeLessThan(0.006); expect(now).toBeLessThan(was)
    expect(with_(k, null, null, 3).distanceTo(HEAD)).toBe(0)
  })
  it('再怎麼近，身體也不會歪過頭', () => { const k = newCrewActing(1); with_(k, new THREE.Vector3(0, 0.8, 0.05), new THREE.Vector3(-0.05, 0.85, 0.05), 1); expect(Math.hypot(k.offX, k.offZ)).toBeLessThan(0.121) })
})

describe('外場、收銀、倉儲：身體跟著手和腳（第 1829 項）', () => {
  const DT = 1 / 60
  /** someone stood at `x`, `z` in the world facing `yaw`, as three keeps it */
  const place = (x: number, z: number, yaw: number) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z).elements
  /** a second and a half of a hand out to their left side, the other by them; what's laid on them at the end */
  const reaching = (feet: number) => {
    const k = newCrewActing(3), hand = new THREE.Vector3(0.35, 0.6, 0.4), by = new THREE.Vector3(-0.13, 0.36, 0.2)
    k.now.off = false; k.now.hands = true
    let on = 0
    for (let i = 0; i < 90; i++) { on = Math.min(1, on + DT / 0.3); crewFollows(k, by, hand, on, place(0, 0, 0.7), feet, 1, DT); crewActs(k, DT) }
    return { ...k.laid }
  }

  it('手伸到旁邊，胸口轉過去，重心也跟過去', () => {
    const a = reaching(1)
    expect(a.twist).toBeGreaterThan(0.12)
    expect(a.turn).toBeGreaterThan(0.03)
    expect(a.sway).toBeGreaterThan(0.02)
  })
  it('坐著的時候只有腰以上跟過去，屁股留在椅子上', () => {
    const a = newCrewActing(3), hand = new THREE.Vector3(0.35, 0.6, 0.4)
    a.now.off = false; a.now.rooted = a.now.sat = true; a.now.hands = true
    for (let i = 0; i < 90; i++) { crewFollows(a, null, hand, 1, place(0, 0, 0), 0, 1, DT); crewActs(a, DT) }
    expect(a.laid.twist).toBeGreaterThan(0.12)
    for (const c of ['turn', 'sway', 'squash', 'nod', 'up'] as const) expect(Math.abs(a.laid[c]), c).toBeLessThan(1e-9)
  })
  it('坐下、拿起掃把的時候，身體的搖擺慢慢收掉，不是一格就沒有', () => {
    const k = newCrewActing(3)
    k.now.off = false
    let was = 0, step = 0, most = 0
    for (let i = 0; i < 400; i++) {
      k.now.rooted = i > 200
      crewFollows(k, null, null, 0, place(0, 0, 0), 1, 1, DT); crewActs(k, DT)
      if (i > 60) { step = Math.max(step, Math.abs(k.laid.sway - was)); most = Math.max(most, Math.abs(k.laid.sway)) }
      was = k.laid.sway
    }
    expect(most).toBeGreaterThan(0.03)
    expect(step).toBeLessThan(0.01)
    expect(Math.abs(was)).toBeLessThan(1e-9)
  })
  it('往前起步身體先往前傾，不管面向哪一邊', () => {
    for (const yaw of [0, 1.2, -2.6]) {
      const k = newCrewActing(5)
      k.now.off = false; k.now.walk = 1
      let most = 0, side = 0, d = 0
      for (let i = 0; i < 30; i++) { d += Math.min(4.2, i * DT * 21) * DT; crewFollows(k, null, null, 0, place(Math.sin(yaw) * d, Math.cos(yaw) * d, yaw), 1, 1, DT); most = Math.max(most, k.follow.nod); side = Math.max(side, Math.abs(k.follow.sway)) }
      expect(most, `面向 ${yaw}`).toBeGreaterThan(0.05)
      expect(side, `面向 ${yaw}`).toBeLessThan(1e-3)
    }
  })
  it('停下來、手也放下以後，什麼都不剩', () => {
    const k = newCrewActing(7), hand = new THREE.Vector3(-0.3, 0.6, 0.4)
    for (let i = 0; i < 40; i++) crewFollows(k, hand, null, 1, place(i * 0.05, 0, 1), 1, 1, DT)
    expect(crewStill(k)).toBe(false)
    for (let i = 0; i < 150; i++) { crewFollows(k, null, null, 0, place(2, 0, 1), 1, 1, DT); k.now.off = true; crewActs(k, DT) }
    expect(crewStill(k)).toBe(true)
  })
})
