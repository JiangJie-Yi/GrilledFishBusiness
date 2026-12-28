import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { aisleSqueeze, measureWall, squeezeBy, squeezeOf, squeezePath, SERVER_HALF, type WallKeep, wallClear } from '@/shops/grill/guestbar/aisle'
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

feature('招財貓台的鑰匙掛回收銀台後，走道還是走道（第 2012 項量到的）', () => {
  scenario('貓台量起來一直連到收銀台、比椅背還外面，外場還是走在走道上，不走進吧台裡', ({ given, when, then }) => {
    given('看過藏寶箱以後，鑰匙掛回收銀台的鑰匙圈，貓台連著它一起量：從 −1.09 到 2.63，正面 0.461', (w) => {
      w.boxes = [...WALL.slice(0, 3), { a0: -1.09, a1: 2.63, front: 0.461, id: 'doorcats' }, ...WALL.slice(4)]
    })
    when('從轉角走到貓台那段的座位旁', (w) => {
      w.way = [at(2.0, LINE), at(-0.9, LINE), at(-0.9, -0.947)]
      w.bent = squeezePath(w.way as THREE.Vector3[], C, LINE, aisleSqueeze(w.boxes as WallKeep['boxes'], LINE, STOOLS, SERVER_HALF))
    })
    then('整段路都在椅背靠牆的那一邊', (w) => { for (const p of w.bent as THREE.Vector3[]) expect(p.z).toBeLessThan(STOOLS) })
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

// (item 1494: the genkan's shoe cupboard, on along the wall from the waiting bench (tests/e2e/_reach1494.mjs, the bar's frame): its face at -1.384, 2.445 to 3.303
// along, its top 0.432 up; the genkan's way 0.31 off its face, on the aisle's line. A piece as measureWall finds it: a box in a group named for it in edit mode)
const piece = (id: string, a0: number, a1: number, back: number, front: number, y0: number, y1: number) => {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, y1 - y0, front - back))
  m.position.set((a0 + a1) / 2, (y0 + y1) / 2, (back + front) / 2)
  g.userData.editId = id
  g.add(m)
  return g
}
const measured = () => {
  const scene = new THREE.Scene(), frame = new THREE.Object3D()
  scene.add(frame, piece('shoecab', 2.445, 3.303, -1.607, -1.384, -0.093, 0.432), piece('bench', 1.08, 2.2, -1.62, -1.308, 0, 0.38))
  scene.updateMatrixWorld(true)
  const keep: WallKeep = { at: 0, boxes: [], roots: new Map(), sig: NaN, full: 0, looked: -1e9 }
  measureWall(scene, frame, C, keep)
  return keep.boxes
}
/** a customer's half width (GuestBar3D's CROWD_R / 2) */
const CROWD_HALF = 0.19
const cabOf = (boxes: WallKeep['boxes']) => boxes.find((b) => b.a0 > 2.4)!

feature('讓路時離鞋櫃的距離把手、頭、書包都算進去（第 1494 項）', () => {
  scenario('量牆邊的東西時，鞋櫃記下要讓開整個人，長凳只讓開身體', ({ given, then, and }) => {
    given('玄關的鞋櫃（含上面的花）與候位長凳', (w) => { w.boxes = measured() })
    then('鞋櫃：被推過去的客人，身體中心離櫃門面至少 0.37（垂著的手、前傾的頭、書包最遠離中心 0.35，再留 2 公分）', (w) => {
      const cab = cabOf(w.boxes as WallKeep['boxes'])
      expect(cab.front).toBeCloseTo(-1.384, 3)
      expect(wallClear(cab, CROWD_HALF) - cab.front).toBeCloseTo(0.37, 6)
    })
    and('長凳那段對面就是椅背（只隔 0.52），照舊只讓開身體：0.21', (w) => {
      const bench = (w.boxes as WallKeep['boxes']).find((b) => b.a1 < 2.3)!
      expect(bench.front).toBeCloseTo(-1.308, 3)
      expect(wallClear(bench, CROWD_HALF) - bench.front).toBeCloseTo(0.21, 6)
    })
    and('外場的半寬（0.22，已含走路時垂在外面的手）在鞋櫃前也是 0.37，手不算兩次', (w) => {
      expect(wallClear(cabOf(w.boxes as WallKeep['boxes']), SERVER_HALF) - cabOf(w.boxes as WallKeep['boxes']).front).toBeCloseTo(0.37, 6)
    })
  })
  scenario('玄關走道上走路的人不會因此被拉離自己的路（鞋櫃那段不收窄）', ({ given, then }) => {
    given('貓台、長凳與鞋櫃都量進去', (w) => { w.zones = aisleSqueeze([...WALL, cabOf(measured())], LINE, STOOLS, CROWD_HALF) })
    then('走在玄關的走道中線上（離櫃門 0.31）的人不往吧台側拉', (w) => {
      for (const a of [2.5, 2.9, 3.3]) expect(squeezeBy(w.zones as ReturnType<typeof aisleSqueeze>, a, LINE)).toBe(0)
    })
  })
  scenario('手和頭只在鞋櫃本身那一段（兩端再多一個手掌寬）算進去，過了只算身體', ({ given, then, and }) => {
    given('玄關的鞋櫃（沿牆 2.445 到 3.303）', (w) => { w.cab = cabOf(measured()) })
    then('鞋櫃前和兩端外 5 公分內：0.37', (w) => {
      const cab = w.cab as WallKeep['boxes'][number]
      for (const a of [2.9, cab.a0 - 0.05, cab.a1 + 0.05]) expect(wallClear(cab, CROWD_HALF, a) - cab.front).toBeCloseTo(0.37, 6)
    })
    and('兩端外超過 10 公分（門口那端進門的人、台階那端上下台階的人）：只讓開身體 0.21，和以前一樣（以前多算半個身體，那裡的人往鞋櫃那邊一步都不能讓）', (w) => {
      const cab = w.cab as WallKeep['boxes'][number]
      for (const a of [cab.a0 - 0.15, cab.a1 + 0.15]) expect(wallClear(cab, CROWD_HALF, a) - cab.front).toBeCloseTo(0.21, 6)
    })
  })
  scenario('往鞋櫃那邊讓的人收手貼近：手收到身前，只算身體', ({ given, then, and }) => {
    given('玄關的鞋櫃與候位長凳', (w) => { w.boxes = measured() })
    then('手完全收進來：離櫃門 0.26（肩膀和袖子離中心 0.22～0.23，留 1 公分；頭最寬 0.27～0.28，在櫃頂之上，只有櫃上的花那段可能擦到，0.26 時幾乎碰不到），再留 2 公分', (w) => {
      const cab = cabOf(w.boxes as WallKeep['boxes'])
      expect(wallClear(cab, CROWD_HALF, 2.9, 1) - cab.front).toBeCloseTo(0.26, 6)
    })
    and('收到一半：照手收進來的快慢，介於兩者之間；還沒收：0.37', (w) => {
      const cab = cabOf(w.boxes as WallKeep['boxes'])
      expect(wallClear(cab, CROWD_HALF, 2.9, 0.5) - cab.front).toBeCloseTo(0.315, 6)
      expect(wallClear(cab, CROWD_HALF, 2.9, 0) - cab.front).toBeCloseTo(0.37, 6)
    })
    and('長凳沒有算手，貼不貼近都是 0.21', (w) => {
      const bench = (w.boxes as WallKeep['boxes']).find((b) => b.a1 < 2.3)!
      expect(wallClear(bench, CROWD_HALF, 1.6, 1) - bench.front).toBeCloseTo(0.21, 6)
    })
  })
  scenario('只有站著或沿著鞋櫃側身走的人可以貼近：朝著鞋櫃斜著走的人，收到身前的手會往鞋櫃伸', ({ given, then, and }) => {
    given('玄關的鞋櫃（從牆往走道是 +z）', (w) => { w.cab = cabOf(measured()) })
    const at = (w: Record<string, unknown>, f: { vx: number; vz: number; v: number }) => { const cab = w.cab as WallKeep['boxes'][number]; return wallClear(cab, CROWD_HALF, 2.9, squeezeOf(C.lay, f, 1)) - cab.front }
    then('站著的人、沿著鞋櫃走的人、走離鞋櫃的人：貼近到 0.26', (w) => {
      expect(at(w, { vx: 0, vz: 0, v: 0 })).toBeCloseTo(0.26, 6)
      expect(at(w, { vx: 1.2, vz: 0, v: 1.2 })).toBeCloseTo(0.26, 6)
      expect(at(w, { vx: 1.1, vz: 0.5, v: Math.hypot(1.1, 0.5) })).toBeCloseTo(0.26, 6)
    })
    and('稍微朝著鞋櫃走（不到步速的兩成）：也可以', (w) => expect(at(w, { vx: 1.18, vz: -0.2, v: Math.hypot(1.18, 0.2) })).toBeCloseTo(0.26, 6))
    and('朝著鞋櫃斜著走（例如從收銀台走向門口，經過鞋櫃靠門那一端，臉一半朝著它）：不貼近，0.37', (w) => {
      expect(at(w, { vx: 0.95, vz: -0.75, v: Math.hypot(0.95, 0.75) })).toBeCloseTo(0.37, 6)
    })
  })
})