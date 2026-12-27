import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CUT, DRIP, FIND_GAP, FIND_SIZE, PIPES, SHAFT, alongOf, cutColumns, cutEdge, cutFinds, cutLength, cutStones, dripAt, layersAt, type CutGround, type FindId, type Side } from '@/game/world/groundCut'

// (item 2017) the ground as it's laid at 54f92e1cb, in the floor's frame, off the page (tests/e2e/_2017.mjs outside git)
const G: CutGround = { all: [-5.039, -7.35, 2.552, 6.216], round: 0.4, road: 5.25, lane: -7.03, shop: [-5.58, 3.97], sewer: -0.52, gas: -5.075, water: 1.302, power: -6.95, bamboo: 1.92 }
/** how deep his red lines are under the ground's edge, on his own camera worked out again: at the near corner, the right end, the left one, and between them */
const OWNER = [0.12, 0.19, 0.36], OWNER_DEPTH = OWNER.reduce((a, b) => a + b, 0) / OWNER.length
const SIDES: Side[] = ['front', 'right', 'back', 'left']
/** the same ground made smaller, bigger, moved: whatever it becomes, it's cut the same way */
const OTHERS: CutGround[] = [G, { ...G, all: [G.all[0] - 1.2, G.all[1] - 0.6, G.all[2] + 0.8, G.all[3]] }, { ...G, all: [G.all[0], G.all[1], G.all[2] - 0.35, G.all[3] + 0.4] }]
/** the middle of a relief as the model has it: how far it reaches each way */
const model = (() => {
  const b = readFileSync('public/models/groundCut.glb'), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8'))
  const box = (name: string) => { const o = j.nodes.find((q: { name: string }) => q.name === name), a = j.accessors[j.meshes[o.mesh].primitives[0].attributes.POSITION]; return { lo: a.min as number[], hi: a.max as number[] } }
  return { box, extras: j.nodes.find((q: { name: string }) => q.name === 'GroundCut').extras as Record<string, number[]> & { deep: number; tile: number } }
})()

feature('店底下那塊地是一整塊切出來的，切面看得到管線與化石（第 2017 項，店主：「這邊厚度在均勻加深，甚至可以看到一些管線或是化石，增加趣味感」）', () => {
  scenario('整圈一樣深，沿著地的外框走一圈接得起來', ({ then, and }) => {
    then('深度是店主圖上紅線量出來的深度的 1 到 1.3 倍，地層的圖也照這個深度畫', () => {
      expect(CUT.depth / OWNER_DEPTH).toBeGreaterThanOrEqual(1)
      expect(CUT.depth / OWNER_DEPTH).toBeLessThanOrEqual(1.3)
      expect(model.extras.deep).toBeCloseTo(CUT.depth, 6)
      expect(model.extras.tile).toBeCloseTo(CUT.tile, 6)
    })
    and('外框上每一點都在圓角方框上，走完一圈回到原點，朝外的方向長度是 1', () => {
      for (const g of OTHERS) {
        const L = cutLength(g), a = cutEdge(g, 0), b = cutEdge(g, L)
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-9)
        let last = a, way = 0
        for (let i = 1; i <= 4000; i++) { const e = cutEdge(g, (L * i) / 4000); way += Math.hypot(e.x - last.x, e.z - last.z); expect(Math.hypot(e.nx, e.nz)).toBeCloseTo(1, 9); last = e }
        expect(way).toBeCloseTo(L, 2)
      }
    })
    and('切成一條一條的直片不會前後交錯，角落每片轉不超過 9 度', () => {
      for (const g of OTHERS) {
        const c = cutColumns(g), L = cutLength(g)
        for (let i = 0; i < c.length; i++) {
          const n = c[(i + 1) % c.length], o = i + 1 < c.length ? 0 : L
          expect(n.top + o - c[i].top).toBeGreaterThan(0.01)
          expect(n.foot + o - c[i].foot).toBeGreaterThan(0.01)
          const p = cutEdge(g, c[i].top), q = cutEdge(g, n.top)
          expect(p.nx * q.nx + p.nz * q.nz).toBeGreaterThan(Math.cos(0.5))
        }
      }
    })
  })

  scenario('看得出是哪裡的地：馬路底下、店底下、其他', ({ then, and }) => {
    then('門前整面與後巷是馬路的碎石層，側邊店的那一段是夯土與大石頭，中間是一般的土', () => {
      const kinds = (side: Side) => { const out: string[] = []; for (let k = 0; k <= 100; k++) { const e = cutEdge(G, alongOf(G, side, (side === 'front' || side === 'back' ? G.all[0] + 0.4 + ((G.all[2] - G.all[0] - 0.8) * k) / 100 : G.all[1] + 0.4 + ((G.all[3] - G.all[1] - 0.8) * k) / 100))); const q = layersAt(G, e.z); if (out[out.length - 1] !== q) out.push(q) } return out }
      expect(kinds('front')).toEqual(['road'])
      expect(kinds('back')).toEqual(['road'])
      for (const side of ['left', 'right'] as const) expect(kinds(side)).toEqual(expect.arrayContaining(['soil', 'shop', 'road']))
    })
    and('每一種的交界只斜一次，斜進一般的土裡', () => {
      const lean = cutColumns(G).filter((c) => c.top !== c.foot)
      expect(lean.length).toBe(8)
      for (const c of lean) expect(Math.abs(c.foot - c.top)).toBeCloseTo(CUT.slope, 6)
    })
  })

  scenario('切面上找得到東西：每一面 2 到 5 樣，不排隊、不重疊', ({ then, and }) => {
    then('四條管線與十樣東西全都放得下，地的大小變了也一樣', () => {
      for (const g of OTHERS) {
        const f = cutFinds(g)
        expect(f.map((q) => q.id).sort()).toEqual((Object.keys(FIND_SIZE) as FindId[]).sort())
        for (const s of SIDES) { const n = f.filter((q) => q.side === s).length; expect(n, s).toBeGreaterThanOrEqual(2); expect(n, s).toBeLessThanOrEqual(5) }
      }
    })
    and('同一面的兩樣之間至少隔一個空隙，不會跨過轉角', () => {
      for (const g of OTHERS) {
        const f = cutFinds(g)
        for (const a of f) {
          const lo = cutEdge(g, a.s - FIND_SIZE[a.id].w / 2), hi = cutEdge(g, a.s + FIND_SIZE[a.id].w / 2)
          expect(lo.nx * hi.nx + lo.nz * hi.nz, a.id).toBeCloseTo(1, 9)
          for (const b of f) if (a !== b && a.side === b.side) expect(Math.abs(a.s - b.s), `${a.id} ${b.id}`).toBeGreaterThanOrEqual((FIND_SIZE[a.id].w + FIND_SIZE[b.id].w) / 2 + FIND_GAP - 1e-9)
        }
      }
    })
    and('上下都在切面裡，不會凸出地面或掉出底下；同一面的東西高低不同', () => {
      const f = cutFinds(G)
      for (const a of f) { expect(a.down - FIND_SIZE[a.id].h / 2, a.id).toBeGreaterThan(0.004); expect(a.down + FIND_SIZE[a.id].h / 2, a.id).toBeLessThan(CUT.depth - 0.004) }
      for (const s of SIDES) expect(new Set(f.filter((q) => q.side === s).map((q) => q.down.toFixed(3))).size, s).toBeGreaterThan(1)
    })
    and('模型裡每樣浮雕都在它說的大小以內', () => {
      const NAMES: Partial<Record<FindId, string>> = { fish: 'Fish', skull: 'Skull', ammonite: 'Ammonite', trilobites: 'Trilobites', pot: 'Pot', coins: 'Coins', mole: 'Mole', ants: 'Ants', bottle: 'Bottle', rhizome: 'Rhizome' }
      for (const [id, name] of Object.entries(NAMES)) {
        const { lo, hi } = model.box(name), q = FIND_SIZE[id as FindId]
        expect(Math.max(-lo[0], hi[0]), name).toBeLessThanOrEqual(q.w / 2 + 0.002)
        expect(Math.max(-lo[1], hi[1]), name).toBeLessThanOrEqual(q.h / 2 + 0.002)
        expect(hi[2], name).toBeLessThan(0.04)
        expect(lo[2], name).toBeGreaterThan(0)
      }
    })
    and('零散的大石頭避開它們', () => {
      const f = cutFinds(G), st = cutStones(G, f)
      expect(st.length).toBeGreaterThan(5)
      for (const q of st) for (const a of f) if (a.side === q.side) expect(Math.abs(a.s - q.s)).toBeGreaterThan(FIND_SIZE[a.id].w / 2 + 0.05)
    })
  })

  scenario('管線接得到它們通往的東西', ({ then }) => {
    then('下水道對著人孔蓋、瓦斯管對著天然氣錶、自來水管對著水表、電纜管在電線桿那一角', () => {
      const f = cutFinds(G), at = (id: FindId) => cutEdge(G, f.find((q) => q.id === id)!.s)
      expect(at('sewer').x).toBeCloseTo(G.sewer, 6)
      expect(at('gas').x).toBeCloseTo(G.all[2], 6)
      expect(at('gas').z).toBeCloseTo(G.gas, 6)
      expect(at('water').x).toBeCloseTo(G.water, 6)
      expect(at('power').x).toBeCloseTo(G.all[0], 6)
      expect(Math.abs(at('power').z - G.power)).toBeLessThan(0.45)
      expect(PIPES.sewer.out).toBeLessThan(0.08)
    })
  })

  scenario('人孔蓋下面看得到豎管', ({ then, and }) => {
    const [top, foot] = [SHAFT.rings[0], SHAFT.rings[SHAFT.rings.length - 1]]
    then('豎管從柏油底下開始，不從路面冒出來', () => { expect(top[0]).toBeGreaterThan(0.022) })
    and('往下接進下水道的管子裡，中間不斷開', () => {
      expect(foot[0]).toBeGreaterThan(FIND_SIZE.sewer.down - PIPES.sewer.r)
      expect(foot[1]).toBeLessThanOrEqual(PIPES.sewer.r)
    })
    and('不比管口更往外突', () => { for (const [, r] of SHAFT.rings) expect(r * SHAFT.swell).toBeLessThan(PIPES.sewer.out) })
  })

  scenario('下水道慢慢滴水，雨天滴得快一點', ({ then, and }) => {
    then('一滴先在管口長大、再越掉越快，到切面底下就沒有了', () => {
      const fall = 0.09, end = Math.sqrt((2 * fall) / DRIP.g)
      expect(dripAt(0, 0, fall)).toEqual({ size: 1, drop: 0 })
      expect(dripAt(end * 0.5, 0, fall).drop).toBeGreaterThan(0)
      expect(dripAt(end * 0.5, 0, fall).drop).toBeLessThan(fall / 2)
      expect(dripAt(end + 0.01, 0, fall).size).toBe(0)
      expect(dripAt(DRIP.every - 0.01, 0, fall).size).toBeGreaterThan(0.95)
    })
    and('大多數時間沒有東西在動；下大雨時間隔短到三成以內', () => {
      let on = 0
      for (let i = 0; i < 1000; i++) if (dripAt((DRIP.every * i) / 1000, 0, 0.09).size > 0.02) on++
      expect(on / 1000).toBeLessThan(0.3)
      expect(DRIP.rain / DRIP.every).toBeLessThan(0.3)
    })
  })
})
