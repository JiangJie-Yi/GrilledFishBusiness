import { offShelf } from '@/game/guests/fridgeHands'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BACK_Z, FACE_Z, FLING_S, fridgeBeat, FRIDGE_T, fridgeStay, gripAt, HANDLE, HEAD, headAt, HINGE_X, HINGE_Z, inLeafsWay, LEAF_BY_HAND, LEAF_LET, LEAF_S, LEAF_W, LEAF_WAIT_S, leafFlung, leafHold, leafOf, leafSwung, newLeafHold,
  onLeaf, PAIR, PAIR_Z, pairBeat, STAND, standAt, type Leaf, type Who } from '@/game/guests/fridgeHands'

const LEAVES = [0, 1] as Leaf[], WHO = ['folk', 'owner'] as Who[]
/** how near a leaf (its panel's edges and its handle's bar, hinge to free edge), `k` of square out open, comes to a point */
const near = (leaf: Leaf, k: number, [px, pz]: [number, number]) => {
  let d = Infinity
  const on = (x: number, z: number) => { const [a, b] = onLeaf(leaf, k, [x, z]); d = Math.min(d, Math.hypot(a - px, b - pz)) }
  for (let i = 0; i <= 40; i++) { on((LEAF_W * i) / 40, BACK_Z); on((LEAF_W * i) / 40, FACE_Z) }
  for (let i = 0; i <= 8; i++) { on(LEAF_W, BACK_Z + ((FACE_Z - BACK_Z) * i) / 8); on(HANDLE.x, FACE_Z + ((HANDLE.z + 0.013 - FACE_Z) * i) / 8) }
  return d
}
feature('自己從飲料櫃拿飲料：用手拉開門（第 1931 項）', () => {
  const over = (f: (t: number, leaf: Leaf) => void) => { for (const leaf of LEAVES) for (let t = 0; t <= fridgeStay(leaf); t += 0.01) f(t, leaf) }
  scenario('門是手拉開的，不會自己開', ({ given, then, and, but }) => {
    given('客人走到飲料櫃前', () => {})
    then('手還沒握到把手以前，門關著', () => over((t, l) => { if (t < FRIDGE_T.on) expect(fridgeBeat(t, l).leaf ?? 0, `${t}`).toBe(0) }))
    and('門打開的時候，手一直在門上', () => over((t, l) => { const b = fridgeBeat(t, l); if ((b.leaf ?? 0) > 0) expect(b.pull, `${t}`).toBeCloseTo(1, 6) }))
    and('門拉開了，另一隻手才伸進去；手拿著飲料出了門口，才放開門', () => over((t, l) => {
      const b = fridgeBeat(t, l)
      if (b.take > 0.02 && t < FRIDGE_T.grab) expect(b.leaf ?? 0, `${t}`).toBeGreaterThan(0.95)
      // (the hand's way in and out goes by the cube of `take`: how deep it is)
      if (b.leaf === null && t > FRIDGE_T.on) expect(b.take ** 3, `${t}`).toBeLessThan(0.12)
    }))
    but('放手以後，門自己關上（不再由手帶著），手收回身邊', () => {
      expect(fridgeBeat(FRIDGE_T.back + LEAF_LET + 0.01, 0).leaf).toBeNull()
      expect(fridgeBeat(fridgeStay(0), 0).pull).toBeLessThan(0.01)
      expect(leafSwung(LEAF_BY_HAND, 0, LEAF_S)).toBeCloseTo(0, 9)
    })
  })
  scenario('拿哪一瓶，就開哪一扇', ({ then, and }) => {
    then('左半邊的開左門，右半邊的開右門', () => { expect(leafOf(-0.2)).toBe(0); expect(leafOf(0.2)).toBe(1) })
    and('飲料是手碰到的那一刻才離開架上', () => {
      expect(fridgeBeat(FRIDGE_T.grab - 0.01, 0).has).toBe(false)
      const b = fridgeBeat(FRIDGE_T.grab, 0); expect(b.has).toBe(true); expect(b.take).toBeCloseTo(1, 2)
    })
    and('開右門的用左手拿，走以前換到右手；開左門的右手拿，不用換', () => {
      expect(fridgeBeat(FRIDGE_T.off, 1).pass).toBe(0); expect(fridgeBeat(fridgeStay(1), 1).pass).toBeCloseTo(1, 6); expect(fridgeBeat(fridgeStay(0), 0).pass).toBe(0)
    })
  })
  scenario('站的地方讓得開門：門板掃過去碰不到頭', ({ given, then, and }) => {
    // (`stay`: how long they're before the opening; the staff's longer than a customer's)
    const all = (stay: number, f: (k: number, step: number, t: number) => void) => {
      const h = newLeafHold(), end = FRIDGE_T.inBy + stay
      for (let t = 0; t < end + 1; t += 0.01) {
        const u = t < end ? null : t - end
        leafHold(t, u, h)
        f(h.leaf ?? (u === null ? 0 : leafSwung(LEAF_BY_HAND, 0, u - LEAF_LET)), h.step, t)
      }
    }
    given('門從關到開、人跟著站到開口前，再退回來、放手讓門自己關上', () => {})
    for (const who of WHO) {
      then(`${who === 'folk' ? '客人和員工' : '老闆'}的頭一直離那扇門、和另一扇關著的門，都有空隙`, () => {
        for (const leaf of LEAVES) for (const stay of [0.48, 2]) all(stay, (k, step, t) => {
          const at = headAt(leaf, step, who)
          expect(near(leaf, k, at) - HEAD[who].r, `${who} ${leaf} ${t.toFixed(2)} (its leaf)`).toBeGreaterThan(0.005)
          expect(near((1 - leaf) as Leaf, 0, at) - HEAD[who].r, `${who} ${leaf} ${t.toFixed(2)} (the shut one)`).toBeGreaterThan(0.005)
        })
      })
    }
    // (0.69 out from the front: the backs of those sat at the bar; a grown-up's middle to their back 0.17, the owner's 0.2)
    and('站的地方碰不到坐在吧台的客人的背', () => { expect(0.69 - 0.17 - STAND.folk.z).toBeGreaterThan(0.1); expect(0.69 - 0.2 - STAND.owner.z).toBeGreaterThan(0.02) })
    and('兩扇門是左右對稱的', () => { const a = onLeaf(0, 0.5, gripAt(0)), b = onLeaf(1, 0.5, gripAt(0)); expect(a[0]).toBeCloseTo(-b[0], 9); expect(a[1]).toBeCloseTo(b[1], 9); expect(standAt(0)[0]).toBe(-standAt(1)[0]) })
  })
  scenario('有人正從門前走過去，手握著把手等他過了再拉', ({ then, and, but }) => {
    then('走到門會掃到的地方都算擋到：從關著到全開，門板離那裡的人都不到半個身體', () => {
      for (const leaf of LEAVES) for (let x = -0.9; x <= 0.9; x += 0.05) for (let z = 0.1; z <= 0.66; z += 0.05) {
        let d = Infinity
        for (let k = 0; k <= LEAF_BY_HAND; k += 0.04) d = Math.min(d, near(leaf, k, [x, z]))
        if (d < 0.15) expect(inLeafsWay(leaf, x, z), `${leaf} ${x.toFixed(2)} ${z.toFixed(2)}`).toBe(true)
      }
    })
    and('坐在吧台的人（背在 0.69 以外）不算，不然門永遠打不開', () => { for (const leaf of LEAVES) for (let x = -0.9; x <= 0.9; x += 0.05) expect(inLeafsWay(leaf, x, 0.69)).toBe(false) })
    and('另一扇門前的人不算', () => { expect(inLeafsWay(0, 0.42, 0.4)).toBe(false); expect(inLeafsWay(1, -0.42, 0.4)).toBe(false) })
    but('最多等兩秒多，不會一直卡在那裡', () => expect(LEAF_WAIT_S).toBeLessThan(3))
  })
  scenario('打烊後老闆和員工自己拿飲料：兩手把兩扇門一起拉開', ({ then, and, but }) => {
    then('兩手握到把手以前，門關著；門動的時候，兩手都在門上', () => {
      for (let t = 0; t < PAIR.let; t += 0.01) { const b = pairBeat(t); if (t < PAIR.on) expect(b.leaf ?? 0).toBe(0); if ((b.leaf ?? 0) > 0) expect(b.pull, `${t}`).toBeCloseTo(1, 6) }
    })
    and('放手的時候，門照手拉的速度自己開到底，不會頓一下', () => {
      const dt = 0.001, hand = ((pairBeat(PAIR.let - 1e-6).leaf ?? 0) - (pairBeat(PAIR.let - dt).leaf ?? 0)) / (dt - 1e-6), own = (leafFlung(PAIR.k, dt) - PAIR.k) / dt
      expect(own / hand).toBeGreaterThan(0.75); expect(own / hand).toBeLessThan(1.25)
      expect(leafFlung(PAIR.k, FLING_S)).toBeCloseTo(1, 9)
    })
    but('人先退開讓門過，門全開了才站進兩扇門中間：頭一直碰不到門', () => {
      for (const who of WHO) for (let t = 0; t < PAIR.in + PAIR.step + 0.2; t += 0.01) {
        const b = pairBeat(t), k = b.leaf ?? (t < PAIR.on ? 0 : leafFlung(PAIR.k, t - PAIR.let)), P = PAIR_Z[who]
        const z = P.near + (P.far - P.near) * b.back + (0.285 - P.far) * b.into
        for (const leaf of LEAVES) expect(near(leaf, k, [0, z - HEAD.on]) - HEAD[who].r, `${who} ${t.toFixed(2)}`).toBeGreaterThan(0.005)
      }
    })
  })
  scenario('手握的是把手', ({ then, and }) => {
    then('一開始手在把手上，離把手的桿子不到 4 公分', () => { const [x, z] = gripAt(0); expect(Math.hypot(x - HANDLE.x, z - HANDLE.z)).toBeLessThan(0.04) })
    and('關著的時候，把手在門的中間那一側', () => { const [x, z] = onLeaf(0, 0, [HANDLE.x, HANDLE.z]); expect(x).toBeCloseTo(-HINGE_X + HANDLE.x, 9); expect(z).toBeCloseTo(HINGE_Z + HANDLE.z, 9); expect(Math.abs(x)).toBeLessThan(0.03) })
    and('站到開口前以後，手繞過門邊扶著門的內側，不穿過門板', () => {
      for (let s = 0; s <= 1.0001; s += 0.02) {
        const [x, z] = gripAt(s)
        // (over the panel's width, never between its two faces; its handle's bar gone round from the front)
        if (x < LEAF_W) expect(z > FACE_Z + 0.02 || z < BACK_Z - 0.01, `${s.toFixed(2)} ${x} ${z}`).toBe(true)
        expect(x).toBeLessThan(LEAF_W + 0.09)
      }
      const [x, z] = gripAt(1); expect(x).toBeLessThan(LEAF_W - 0.1); expect(BACK_Z - z).toBeCloseTo(0.03, 6)
    })
  })
  scenario('太高的飲料：瓶子先滑出架子，再掉進手裡，越掉越快；手邊的緊跟著手出來（第 2040 項）', ({ given, when, then, and, but }) => {
    const w = { high: [] as { out: number; down: number }[], near: [] as { out: number; down: number }[] }
    given('一瓶離手半個身高、一瓶只差一點點', () => {})
    when('手從櫃子裡收回來', () => { for (let k = 0; k <= 50; k++) { w.high.push({ ...offShelf(0.5, 1 - k / 50, { out: 0, down: 0 }) }); w.near.push({ ...offShelf(0.1, 1 - k / 50, { out: 0, down: 0 }) }) } })
    then('一開始都還在架上，最後都在手裡', () => { for (const l of [w.high, w.near]) { expect(l[0].out).toBeCloseTo(1); expect(l[0].down).toBeCloseTo(1); expect(l[50].out).toBeCloseTo(0); expect(l[50].down).toBeCloseTo(0) } })
    and('高的那瓶出了架子才往下掉', () => { const k = w.high.findIndex((x) => x.out < 0.05); expect(w.high[k].down).toBeGreaterThan(0.8) })
    and('越掉越快，沒有往上彈', () => { const v = w.high.slice(6, 36).map((x, i, a) => (i ? a[i - 1].down - x.down : 0)); for (let i = 2; i < v.length; i++) expect(v[i]).toBeGreaterThanOrEqual(v[i - 1] - 1e-9) })
    but('手邊的那瓶，手才動兩成就在手裡了', () => { expect(w.near[10].out).toBeCloseTo(0); expect(w.near[10].down).toBeCloseTo(0) })
  })
})
