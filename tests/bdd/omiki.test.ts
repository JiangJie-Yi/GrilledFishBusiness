import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BLESS_MS, offering, POUR_S } from '@/game/play/omiki'
import { AWAY_S, BOTTLE_H, FLASK_H, HOME_S, newPour, pourMoves, pourNow, type Held, type PourNow, type PourPlaces } from '@/shops/grill/dining/offeringPour'

const at = (s: number) => offering(s * 1000)

feature('神龕的祝福在金光跳出的那一瞬間才開始（第 2020 項）', () => {
  scenario('供上御神酒，酒還在倒的時候沒有祝福', ({ given, when, then, and }) => {
    given('還沒供酒', () => { expect(offering(null)).toEqual({ on: false, lit: false, left: 0 }) })
    when('點了神龕，三杯酒正在倒', (w) => { w.early = [0, 1, 2, POUR_S - 0.01].map(at) })
    then('酒已經供上了', (w) => { for (const o of w.early) expect(o.on).toBe(true) })
    and('祝福還沒開始：客人不會先變多，卡片也不會先跳出來', (w) => { for (const o of w.early) { expect(o.lit).toBe(false); expect(o.left).toBe(0) } })
  })
  scenario('金光跳出的那一瞬間，祝福開始，整整三分鐘', ({ given, when, then, and }) => {
    given('三杯酒剛倒完', (w) => { w.now = at(POUR_S) })
    when('金光跳出來', (w) => { w.lit = w.now.lit })
    then('祝福在同一刻開始', (w) => { expect(w.lit).toBe(true) })
    and('從那一刻起算整整三分鐘，倒酒的時間不算在裡面', (w) => { expect(w.now.left).toBe(BLESS_MS); expect(BLESS_MS).toBe(180000) })
    and('差一點點三分鐘還在，三分鐘一到就結束', () => {
      expect(offering(POUR_S * 1000 + BLESS_MS - 1).lit).toBe(true)
      expect(offering(POUR_S * 1000 + BLESS_MS)).toEqual({ on: false, lit: false, left: 0 })
    })
  })
})

// ── (item 2027) the offering as it's played: the shelf measured off its models, in its own frame (x out from the wall to the room below nought, z to the right, y up from its top) ──
const SHELF: PourPlaces = { flask: { x: 0.11, y: 0, z: 0.3425 }, bottle: { x: -0.018, y: 0, z: 0.334 }, cup: { x: 0.0152, y: 0.05, z: -0.001 }, apart: 0.0675 }
type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]
/** what stands on it (the little lantern in two: its body, its roof; the vase's leaves by the flask's own way in under them, two of its three sets), and the lip round its edge */
const ON_IT: Record<string, Box> = {
  燈籠的燈身: [0.009, 0.051, 0, 0.061, 0.239, 0.281], 燈籠的屋頂: [-0.0009, 0.0609, 0.061, 0.1327, 0.2291, 0.2909], 橘子: [-0.0105, 0.0655, 0, 0.12, 0.126, 0.202], 糰子: [-0.008, 0.068, 0, 0.077, -0.198, -0.122],
  琉璃台: [-0.0228, 0.0532, 0, 0.0297, -0.101, 0.099], 花瓶的葉子: [0.0957, 0.11, 0.139, 0.165, 0.365, 0.41], 另一組葉子: [0.11, 0.2, 0.169, 0.224, 0.303, 0.36], 前面的邊框: [-0.0724, -0.055, 0, 0.0194, -0.4209, 0.4209], 右邊的邊框: [-0.0724, 0.29, 0, 0.0194, 0.4045, 0.4209],
}
/** each of the two turned about its middle: how wide it is, by how high up it (its foot to its mouth) */
const FLASK: [number, number][] = [[0, 0.022], [0.005, 0.033], [0.026, 0.041], [0.05, 0.0395], [0.072, 0.029], [0.092, 0.017], [0.114, 0.012], [0.136, 0.0095], [0.145, 0.016], [FLASK_H, 0.013]]
const BOTTLE: [number, number][] = [[0, 0.0292], [0.005, 0.0331], [0.149, 0.0331], [0.187, 0.0304], [0.2215, 0.0194], [0.249, 0.0149], [BOTTLE_H, 0.0162]]
const wide = (p: [number, number][], h: number) => { for (let i = 1; i < p.length; i++) if (h <= p[i][0]) { const [a, r] = p[i - 1], [b, q] = p[i]; return r + ((q - r) * (h - a)) / (b - a) } return p[p.length - 1][1] }
/** points all over one of them, as it's held */
function* skin(o: Held, p: [number, number][]) {
  const H = p[p.length - 1][0], c = Math.cos(o.tip), s = Math.sin(o.tip)
  for (let a = 0; a <= 24; a++) for (let q = 0; q < 16; q++) {
    const h = ((a / 24) * H) * o.size, r = wide(p, (a / 24) * H) * o.size, v = r * Math.sin((q * Math.PI) / 8)
    yield [o.x + r * Math.cos((q * Math.PI) / 8), o.y + h * c - v * s, o.z + h * s + v * c] as const
  }
}
/** whether a place is inside one of them */
function inside([x, y, z]: readonly [number, number, number], o: Held, p: [number, number][]) {
  const c = Math.cos(o.tip), s = Math.sin(o.tip), dy = y - o.y, dz = z - o.z, h = (dy * c + dz * s) / o.size
  return h > 0 && h < p[p.length - 1][0] && Math.hypot(x - o.x, dz * c - dy * s) < wide(p, h) * o.size
}
/** every frame of it: from the click till the flask's home, then the blessing over (t -1) and the bottle taken away */
function* frames(fps: number): Generator<{ t: number; gone: number; p: PourNow }> {
  const p = newPour()
  for (let t = 0; t < HOME_S[2] + 0.1; t += 1 / fps) yield { t, gone: -1, p: pourNow(t, -1, SHELF, p) }
  for (let g = 0; g < AWAY_S + 0.05; g += 1 / fps) yield { t: -1, gone: g, p: pourNow(99, g, SHELF, p) }
}

feature('供酒：店裡的一瓶清酒倒進酒壺，酒壺再倒滿三杯（店主 12-28「取消扣掉1000，改成會扣掉店內的清酒1瓶」，第 2027 項）', () => {
  scenario('按下去就看得到那瓶清酒，倒滿的那一刻金光才跳出來', ({ given, when, then, and }) => {
    given('供桌上沒有酒瓶，三個杯子空著', (w) => { w.p = pourNow(0, -1, SHELF, newPour()); expect(w.p.cups).toEqual([0, 0, 0]) })
    when('點了酒壺', (w) => { w.see = (t: number) => { const p = pourNow(t, -1, SHELF, newPour()); return { ...p, cups: [...p.cups], bottle: { ...p.bottle }, flask: { ...p.flask } } } })
    then('半秒內酒瓶就到了，先倒進酒壺', (w) => { const p = w.see(0.5); expect(p.bottle.size).toBe(1); expect(p.into).toBe('flask') })
    and('酒壺再從左到右倒三杯', (w) => { expect([1.8, 2.6, 3.3].map((t) => w.see(t).into)).toEqual([0, 1, 2]) })
    and('第三杯倒滿的時候，就是金光跳出來的時候', (w) => {
      expect(w.see(POUR_S - 0.5).cups[2]).toBeLessThan(0.2)
      for (const c of w.see(POUR_S).cups) expect(c).toBe(1)
    })
    and('酒都落在杯子裡、酒壺口裡，沒有灑在外面', () => {
      for (const { p } of frames(120)) {
        if (p.flow <= 0.02 || p.into === null) continue
        const to = p.into === 'flask' ? { x: p.flask.x, z: p.flask.z + FLASK_H * Math.sin(p.flask.tip) } : { x: SHELF.cup.x, z: SHELF.cup.z + (p.into - 1) * SHELF.apart }
        expect(Math.hypot(p.stream.x - to.x, p.stream.z - to.z)).toBeLessThan(p.into === 'flask' ? 0.005 : 0.016)
        expect(p.stream.top - p.stream.foot).toBeGreaterThan(0.004)
      }
    })
  })
  scenario('加持的時候酒瓶留在供桌上，加持結束才收走', ({ then, and }) => {
    then('倒完三杯，酒壺回到自己的位置，酒瓶立在燈籠前面，杯子一直是滿的', () => {
      for (const t of [HOME_S[2], 30, POUR_S + BLESS_MS / 1000 - 0.1]) {
        const p = pourNow(t, -1, SHELF, newPour())
        expect({ x: p.flask.x, y: p.flask.y, z: p.flask.z, tip: p.flask.tip }).toEqual({ ...SHELF.flask, tip: 0 })
        expect({ x: p.bottle.x, y: p.bottle.y, z: p.bottle.z, size: p.bottle.size }).toEqual({ ...SHELF.bottle, size: 1 })
        expect(p.cups).toEqual([1, 1, 1])
      }
    })
    and('祝福一過，杯子空了，酒瓶半秒左右就收走，之後供桌上什麼都不會再動', () => {
      expect(pourNow(99, 0, SHELF, newPour()).cups).toEqual([0, 0, 0])
      expect(pourNow(99, AWAY_S, SHELF, newPour()).bottle.size).toBe(0)
      expect(AWAY_S).toBeLessThan(0.7)
      expect(pourMoves(99, AWAY_S + 0.2)).toBe(false)
      expect(pourMoves(60, -1)).toBe(false)
    })
  })
  scenario('倒酒的動作一格接一格，不會跳，也不會穿過供桌上的東西', ({ then, and }) => {
    then('每秒 60 格，前後兩格的位置和角度都接得上', () => {
      let was: { f: Held; b: Held } | null = null, far = 0, turn = 0
      for (const { p } of frames(60)) {
        if (was) for (const [a, b] of [[was.f, p.flask], [was.b, p.bottle]]) {
          far = Math.max(far, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z))
          turn = Math.max(turn, Math.abs(a.tip - b.tip))
        }
        was = { f: { ...p.flask }, b: { ...p.bottle } }
      }
      expect(far).toBeLessThan(0.05)
      expect(turn).toBeLessThan(0.14)
    })
    and('一路上碰不到燈籠、橘子、糰子、琉璃台、花瓶的葉子和邊框，也不會陷進桌面', () => {
      const hits = new Set<string>()
      for (const { t, gone, p } of frames(60)) for (const [who, o, shape] of [['酒壺', p.flask, FLASK], ['酒瓶', p.bottle, BOTTLE]] as const) {
        if (o.size <= 0) continue
        for (const [x, y, z] of skin(o, shape)) {
          for (const [k, b] of Object.entries(ON_IT)) if (x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5]) hits.add(`${who}碰到${k}（${t >= 0 ? `第 ${t.toFixed(1)} 秒` : `收走 ${gone.toFixed(1)} 秒`}）`)
          if (x > -0.0724 && y < -0.0005) hits.add(`${who}陷進桌面（第 ${t.toFixed(1)} 秒）`)
        }
      }
      expect([...hits]).toEqual([])
    })
    and('酒壺和酒瓶也不會穿過彼此', () => {
      for (const { t, p } of frames(60)) if (p.bottle.size > 0) for (const at of skin(p.flask, FLASK)) expect(inside(at, p.bottle, BOTTLE), `第 ${t.toFixed(2)} 秒`).toBe(false)
    })
  })
})
