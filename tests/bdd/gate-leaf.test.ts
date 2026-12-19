import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GATE_LEAF, capSwing, leafAt, leafPoint, leafTo, springShut } from '@/game/staff/gateSwing'
import { FIRST_GATE, openFor } from '@/game/staff/firstGate'
import { BAR_BASE_Z, BAR_GATES, GRILL_BAR_TOP, GRILL_SCALE, KITCHEN_DROP } from '@/shops/grill/bar'

// (item 1609) The bar gates' leaves, as they swing, against the bar's end (its post, its base, the bar top running on past the post) and the
// kitchen's raised floor: the bar's units, in each gate's own frame (along the counter from the hinge's line, + toward the leaf's tip; across
// it, + the kitchen's side), as roasting/barGate hangs them. tests/e2e/_leaf1609.mjs (outside git) measured the leaves before (12-13): the
// hinge's stile 8.9 cm (the world's) into the base, 5.6 into the post, the second's 9.6 into the base; their tops 6.0 into the bar top, shut
// or open; the first's foot 6.0 through the raised floor, swung in.
/** the post's face, from the hinge's line (barGate's post: 0.056 wide, its middle 0.022 behind the line), and how far either side of the
 * hinge it runs across the counter (as deep as the base and 0.036 more) */
const POST_FACE = -0.022 + 0.056 / 2, POST_HALF = (BAR_BASE_Z[1] - BAR_BASE_Z[0] + 0.036) / 2
/** the bar top's underside (its 6 cm slab), and the kitchen's raised floor over the doorway's (KITCHEN_DROP is the scene's units) */
const TOP_UNDER = GRILL_BAR_TOP - 0.06, RAISED = -KITCHEN_DROP / GRILL_SCALE
/** a gate's leaf's tip from the hinge's line (barGate: the leaf `leaf` long, its tip 0.015 short of it) */
const tipOf = (k: number) => BAR_GATES[k].leaf - 0.015
/** from `a` to `b` every `step`, `b` too */
function along(a: number, b: number, step: number) {
  const out: number[] = []
  for (let x = a; x < b; x += step) out.push(x)
  out.push(b)
  return out
}
/** the leaf's outline, at a gate's: its faces from its edge by the post to its tip, and its hinges' leaves and their screws' heads on both
 * faces (0.008 to 0.04 along it, GATE_LEAF.plate off them) */
function outline(tip: number, thick: number = GATE_LEAF.thick) {
  const pts: [number, number][] = []
  for (const u of along(GATE_LEAF.edge, tip, 0.005)) for (const v of [-thick / 2, 0, thick / 2]) pts.push([u, v])
  for (const u of along(0.008, 0.04, 0.004)) for (const v of [-thick / 2 - GATE_LEAF.plate, thick / 2 + GATE_LEAF.plate]) pts.push([u, v])
  return pts
}
/** how far behind the post's face a gate's leaf comes at the worst, swung from shut to `to` (rad) and back: 0 or less, never. Any of it, or
 * (`post`) only what's across the counter as far as the post runs */
function behindPost(k: number, to: number, post = false) {
  const end = BAR_GATES[k].end, pts = outline(tipOf(k))
  let worst = -Infinity
  for (let i = 0; i <= 200; i++) for (const [u, v] of pts) {
    const [x, z] = leafPoint(u, v, (to * i) / 200, end)
    if (!post || Math.abs(z) <= POST_HALF) worst = Math.max(worst, POST_FACE - end * x)
  }
  return worst
}
/** the nearest a gate's leaf (its hinges' leaves too) comes to its doorway's middle, swung `a`: how far off the hinge's line into the doorway */
function into(k: number, a: number) {
  const end = BAR_GATES[k].end
  return Math.max(...outline(tipOf(k)).map(([u, v]) => end * leafPoint(u, v, a, end)[0]))
}
/** the same for the leaves as they hung till item 1609: 0.075 thick, turned about the middle of their edge (from 0.005), their hinges' leaves
 * and screws to 0.046 off their middle, from 0.004 along them */
function oldInto(k: number, a: number, tip = tipOf(k)) {
  const c = Math.cos(Math.abs(a)), s = Math.sin(Math.abs(a))
  let most = -Infinity
  for (const u of along(0.005, tip, 0.005)) most = Math.max(most, u * c + 0.0375 * s)
  for (const u of along(0.004, 0.04, 0.004)) most = Math.max(most, u * c + 0.046 * s)
  return most
}

feature('閘門的門板轉到哪裡都不進吧台端柱', () => {
  scenario('門板關著時在原來的地方，連靠柱那一邊都在柱面外', ({ then, and }) => {
    then('兩道門關著時，門板沒有被移開', () => {
      for (const end of [1, -1]) expect(leafAt(0, end)).toEqual([0, 0])
    })
    and('靠柱那一邊在柱面外（以前在 0.005，貼進柱面 1 公釐）', () => { expect(GATE_LEAF.edge).toBeGreaterThan(POST_FACE) })
  })
  scenario('以前門板繞邊的正中間轉，一開就有一半的厚度轉進端柱', ({ given, then }) => {
    given('以前的門板：0.075 厚，繞靠柱那一邊的正中間轉', () => {})
    then('開到 1.5 弧度，靠鉸鏈那個角在柱面後面 3 公分以上（吧台的單位）', () => {
      const a = 1.5
      expect(POST_FACE - (0.005 * Math.cos(a) - 0.0375 * Math.sin(a))).toBeGreaterThan(0.03)
    })
  })
  scenario('櫃檯尾的門往外場、往廚房開，門板連鉸鏈片都不到柱面後面', ({ given, then, and }) => {
    given('櫃檯尾的閘門（兩邊都能開），開到它會開的角度', (w) => { w.open = openFor(1.4, true) })
    then('有人從廚房出來，往外場開：門板連鉸鏈片都在柱面外', (w) => {
      expect(behindPost(0, leafTo(1, BAR_GATES[0].end, w.open))).toBeLessThan(0)
    })
    and('有人從外場進來，往廚房開：也一樣', (w) => {
      expect(behindPost(0, leafTo(-1, BAR_GATES[0].end, w.open))).toBeLessThan(0)
    })
  })
  scenario('飲料櫃旁的門只往外場開，開到底也不到柱面後面', ({ then }) => {
    then('開到底，門板連鉸鏈片都在柱面外', () => {
      expect(behindPost(1, leafTo(1, BAR_GATES[1].end, 1.4, BAR_GATES[1].out))).toBeLessThan(0)
    })
  })
  scenario('兩道門都開到 90 度，再多就會轉進端柱', ({ then, and }) => {
    then('櫃檯尾的門往哪邊開都是 90 度；飲料櫃旁的門往外場 90 度', () => {
      expect(openFor(1.4, true)).toBeCloseTo(Math.PI / 2, 9)
      expect(BAR_GATES[1].out).toBeCloseTo(Math.PI / 2, 9)
    })
    and('再多轉 0.1 弧度，門板就轉進柱子凸出吧台底座的那一段', () => {
      expect(behindPost(0, Math.PI / 2 + 0.1, true)).toBeGreaterThan(0)
      expect(behindPost(1, -(Math.PI / 2 + 0.1), true)).toBeGreaterThan(0)
    })
  })
  scenario('放手時門板還往外甩，最多到它開的角度就停', ({ given, when, then }) => {
    given('櫃檯尾的門開到 1.2 弧度、還往外甩得很快（每秒 12 弧度）就放手', (w) => { w.s = { ang: 1.2, vel: 12 }; w.most = 0 })
    when('彈簧帶它回來，每一格都不准超過它開的角度', (w) => {
      for (let t = 0; t < 2; t += 1 / 60) { springShut(w.s, 1 / 60, 64, 8, 0); capSwing(w.s, FIRST_GATE.open); w.most = Math.max(w.most, Math.abs(w.s.ang)) }
    })
    then('從來沒有超過 90 度', (w) => { expect(w.most).toBeLessThanOrEqual(FIRST_GATE.open) })
  })
})

feature('開到底的門板不比以前多擋門口', () => {
  scenario('櫃檯尾的門：老闆縮著肚子過門時，跟門板之間留得比以前多', ({ given, then, and }) => {
    given('門口中線算起（世界的公尺）：以前鉸鏈 0.479 在吧台那一邊，老闆縮著的肚子邊在 0.289；第 1678 項門口加寬 0.4，鉸鏈 0.679，肚子不縮 0.433',
      (w) => { w.hinge = -0.479; w.belly = -0.289; w.hingeNow = -0.679; w.bellyNow = FIRST_GATE.aim - 0.45 })
    then('以前開到 1.5 弧度，門板（當時 0.47 長）尾端離他的肚子 5.3 公分', (w) => {
      expect(w.belly - (w.hinge + oldInto(0, 1.5, 0.47 - 0.015) * GRILL_SCALE)).toBeCloseTo(0.053, 2)
    })
    and('現在開到 90 度，門板連鉸鏈片離他（不縮）的肚子 8 公分以上', (w) => {
      expect(w.bellyNow - (w.hingeNow + into(0, FIRST_GATE.open) * GRILL_SCALE)).toBeGreaterThan(0.08)
    })
  })
  scenario('飲料櫃旁的門：靠鉸鏈那段比以前開到 1.65 弧度時近不到 1 公分', ({ then }) => {
    then('門板連鉸鏈片往門口中線多出來不到 1 公分（世界的）', () => {
      const out = BAR_GATES[1].out ?? 0
      expect((into(1, -out) - oldInto(1, 1.65)) * GRILL_SCALE).toBeLessThan(0.01)
    })
  })
})

feature('門板的頂在吧台面底下、底在廚房墊高的地板上面', () => {
  scenario('吧台面在柱外多伸出一段，門板關著、開著都在它底下', ({ then, and }) => {
    then('門板的頂比吧台面底低 1 公分以上（吧台的單位）', () => { expect(TOP_UNDER - GATE_LEAF.top).toBeGreaterThanOrEqual(0.01 - 1e-9) })
    and('以前門板的頂（0.44）比吧台面底高 3 公分', () => { expect(0.44 - TOP_UNDER).toBeGreaterThan(0.025) })
  })
  scenario('櫃檯尾的門往廚房開時掃過墊高的地板，門板的底比那層地板高', ({ then, and }) => {
    then('門板的底比墊高的地板高 1 公分以上（吧台的單位）', () => { expect(GATE_LEAF.foot - RAISED).toBeGreaterThanOrEqual(0.01 - 1e-9) })
    and('以前門板的底（0.05）比它低 3 公分，往廚房一開就掃進去', () => { expect(RAISED - 0.05).toBeGreaterThan(0.025) })
  })
})
