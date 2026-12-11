import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { aisleSqueeze, squeezeBy, squeezePath, SERVER_HALF } from '@/shops/grill/guestbar/aisle'
import type { Counter } from '@/shops/grill/bar'

// (item 857: the first counter's aisle by the cats' stand, as it stands (tests/e2e/_wall856.mjs, the bar's frame, the first counter's terms):
// its line at -1.07, the stools' backs at -0.792; along it, what stands against its wall and how far toward the aisle its front comes)
const C = { at: new THREE.Vector3(0, 0, 0), along: new THREE.Vector3(1, 0, 0), lay: new THREE.Vector3(0, 0, 1), length: 4.4, seats: 4 } as unknown as Counter
const LINE = -1.07, STOOLS = -0.792
const WALL = [
  { a0: 1.08, a1: 2.2, front: -1.308 }, // the waiting bench
  { a0: -0.16, a1: 0.96, front: -1.308 }, // the other bench
  { a0: -1.62, a1: -1.3, front: -1.328 }, // the helmet's stand
  { a0: -1.29, a1: -0.44, front: -1.203 }, // the cats' stand
  { a0: -0.65, a1: -0.5, front: -1.173 }, // its front cat
]
const at = (a: number, l: number) => new THREE.Vector3(a, 0, l)
/** where a way runs at a place along the counter: the lay of its leg there */
const layAt = (path: THREE.Vector3[], a: number) => {
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i]
    if ((a - p.x) * (a - q.x) <= 0 && p.x !== q.x) return p.z + ((q.z - p.z) * (a - p.x)) / (q.x - p.x)
  }
  return NaN
}

feature('走過第一張吧台的走道時，經過招財貓台往吧台側收', () => {
  scenario('從閘門外（離走道中線 0.07）走到轉角，經過貓台那段也收到貓台與椅背的正中間', ({ given, when, then, and }) => {
    given('貓台與最前面那隻貓的正面在 −1.203、−1.173，椅背在 −0.792；外場從閘門外（−1.00）走到轉角（走道中線 −1.07）', (w) => {
      w.zones = aisleSqueeze(WALL, LINE, STOOLS, SERVER_HALF)
      w.way = [at(2.0, -1.0), at(-2.4, LINE)]
    })
    when('照貓台彎路', (w) => { w.bent = squeezePath(w.way as THREE.Vector3[], C, LINE, w.zones as ReturnType<typeof aisleSqueeze>) })
    then('在貓台那段走在正中間（−0.9825），離貓與椅背一樣遠', (w) => {
      const bent = w.bent as THREE.Vector3[]
      for (const a of [-1.2, -0.9, -0.6]) expect(layAt(bent, a)).toBeCloseTo((-1.173 + STOOLS) / 2, 3)
    })
    and('貓台前後以外照原本的直線走，兩端不動', (w) => {
      const bent = w.bent as THREE.Vector3[], way = w.way as THREE.Vector3[]
      expect(bent[0]).toEqual(way[0])
      expect(bent.at(-1)).toEqual(way.at(-1))
      expect(layAt(bent, 1.5)).toBeCloseTo(-1.0 + ((LINE + 1.0) * (2.0 - 1.5)) / 4.4, 3)
    })
  })
  scenario('本來就比正中間更靠吧台的一段（走向座位旁），不會被拉回走道', ({ given, when, then }) => {
    given('從走道中線走到貓台那段一張椅子旁（−0.85）', (w) => {
      w.zones = aisleSqueeze(WALL, LINE, STOOLS, SERVER_HALF)
      w.way = [at(1.0, LINE), at(-0.9, -0.85)]
    })
    when('照貓台彎路', (w) => { w.bent = squeezePath(w.way as THREE.Vector3[], C, LINE, w.zones as ReturnType<typeof aisleSqueeze>) })
    then('終點還在椅子旁，貓台那段不比正中間靠牆', (w) => {
      const bent = w.bent as THREE.Vector3[]
      expect(bent.at(-1)!.z).toBeCloseTo(-0.85, 6)
      expect(layAt(bent, -0.3)).toBeGreaterThanOrEqual((-1.173 + STOOLS) / 2 - 1e-6)
    })
  })
  scenario('離走道太遠的一段（從廚房走出來）不動', ({ given, then }) => {
    given('從廚房裡（0.5）直接到轉角', (w) => {
      w.way = [at(-0.9, 0.5), at(-2.4, LINE)]
      w.bent = squeezePath(w.way as THREE.Vector3[], C, LINE, aisleSqueeze(WALL, LINE, STOOLS, SERVER_HALF))
    })
    then('路線照舊', (w) => { expect(w.bent).toEqual(w.way) })
  })
})

// (item 1462: the same keep-in for those who walk their own way with a step aside off it (customers, takeaways, the bench's))
feature('走道的收窄只在貓台那一段（第 1462 項）', () => {
  scenario('站在門口、街上的人不會被拉到走道中線上', ({ given, when, then, and }) => {
    given('貓台那段要往吧台側收', (w) => { w.zones = aisleSqueeze(WALL, LINE, STOOLS, SERVER_HALF) })
    when('看離貓台很遠的地方、比走道中線靠牆 0.23 的人', (w) => { w.by = squeezeBy(w.zones as ReturnType<typeof aisleSqueeze>, 3.2, LINE - 0.23) })
    then('一點都不拉（以前一律拉到走道中線，玄關和街上也是）', (w) => expect(w.by).toBe(0))
    and('走在貓台旁的人照樣收到正中間', (w) => expect(LINE + squeezeBy(w.zones as ReturnType<typeof aisleSqueeze>, -0.9, LINE)).toBeCloseTo((-1.173 + STOOLS) / 2, 3))
    and('已經比正中間更靠吧台的人不動', (w) => expect(squeezeBy(w.zones as ReturnType<typeof aisleSqueeze>, -0.9, -0.85)).toBe(0))
  })
  scenario('快走到貓台時慢慢收進來，不是一步跳過去', ({ given, then }) => {
    given('貓台那段要往吧台側收', (w) => { w.zones = aisleSqueeze(WALL, LINE, STOOLS, SERVER_HALF) })
    then('沿著走道每走 2 公分，最多多收 1 公分', (w) => {
      let was = 0
      for (let a = 2; a > -3; a -= 0.02) { const by = squeezeBy(w.zones as ReturnType<typeof aisleSqueeze>, a, LINE); expect(Math.abs(by - was)).toBeLessThan(0.01); was = by }
    })
  })
})
