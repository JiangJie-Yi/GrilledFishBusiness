import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FULL_LAST, planHearth, PREP_FROM, type HearthPlan } from '@/game/kitchen/hearthPrep'
import { hearthPose, HOMES, newHearthPose, POLES, type HearthPose, type PoleId, type ThingId } from '@/game/staff/hearthRound'

// (item 2025, the owner's 「然後最重要的是前置作業」「感覺變得很優雅」: his hands and the tools in them, looked at thirty times a second all the way through)
const DT = 1 / 30
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** a point `s` along the way something's own up points, from its origin */
const along = (o: { p: readonly number[]; q: readonly number[] }, s: number) => { const [x, y, z, w] = o.q; return [o.p[0] + 2 * (x * y - w * z) * s, o.p[1] + (1 - 2 * (x * x + z * z)) * s, o.p[2] + 2 * (y * z + w * x) * s] }
/** his head's middle (its ball 0.47 across half), bent as he is */
const headOf = (o: HearthPose) => { const h = 0.94 * Math.sin(o.bend) - 0.27 * o.bend; return [o.x + Math.sin(o.yaw) * h, 0.6 - 0.12 * o.bend - 0.3 * o.squat, o.z + Math.cos(o.yaw) * h] }
const IDS = Object.keys(POLES) as PoleId[]
const every = (p: HearthPlan, see: (now: HearthPose, was: HearthPose, t: number) => void) => {
  let was = newHearthPose(), now = newHearthPose()
  hearthPose(p, 0, was)
  for (let t = DT; t < p.s; t += DT) { hearthPose(p, t, now); see(now, was, t); [was, now] = [now, was] }
}
const PLANS = { 倒一袋: () => planHearth(PREP_FROM, 1), 倒兩袋: () => planHearth(PREP_FROM, 2), 沒有鹽: () => planHearth(PREP_FROM, 0, 1), 晚開始: () => planHearth(FULL_LAST - 1, 1), 只夾炭頭重梳: () => planHearth(FULL_LAST + 5, 1) }

feature('老闆整理爐子的手與工具（第 2025 項）', () => {
  for (const [name, plan] of Object.entries(PLANS)) scenario(`${name}：從頭到尾不急、不跳、不穿過自己的臉`, ({ given, then, and }) => {
    given('他的每一個動作', (w) => { w.p = plan() })
    then('手、人、工具都是慢慢移過去的，沒有一格跳開', (w) => {
      every(w.p, (o, a, t) => {
        const at = `${o.step} ${t.toFixed(2)}`
        expect(Math.hypot(o.x - a.x, o.z - a.z) / DT, `人 ${at}`).toBeLessThan(3)
        for (const h of ['right', 'left'] as const) if (o[h] && a[h]) expect(far(o[h]!, a[h]!) / DT, `${h} ${at}`).toBeLessThan(5)
        for (const k of Object.keys(o.things) as ThingId[]) expect(far(o.things[k].p, a.things[k].p) / DT, `${k} ${at}`).toBeLessThan(5.5)
      })
    })
    and('每樣工具不是在他手上，就是在它自己的位置', (w) => {
      every(w.p, (o, _a, t) => {
        for (const k of Object.keys(o.things) as ThingId[]) if (!o.things[k].out) expect(far(o.things[k].p, HOMES[k].p), `${k} ${t.toFixed(2)}`).toBeLessThan(0.02)
        expect(IDS.filter((k) => o.things[k].out).length, `長桿 ${t.toFixed(2)}`).toBeLessThanOrEqual(1)
      })
      const end = newHearthPose()
      hearthPose(w.p, w.p.s, end)
      for (const k of Object.keys(end.things) as ThingId[]) expect(end.things[k].out, k).toBe(false)
    })
    and('手和長桿不穿過他的頭，手伸得到的地方才伸', (w) => {
      every(w.p, (o, _a, t) => {
        const head = headOf(o), at = `${o.step} ${t.toFixed(2)}`
        for (const h of [o.right, o.left]) if (h) { expect(0.54 - far(h, head), `手 ${at}`).toBeLessThan(0.07); expect(Math.hypot(h[0] - o.x, h[2] - o.z), `伸手 ${at}`).toBeLessThan(1.45) }
        const id = IDS.find((k) => o.things[k].out)
        if (id) for (let s = 0; s <= POLES[id].long; s += 0.05) expect(0.494 - far(along(o.pole, s), head), `${id} ${at}`).toBeLessThan(0.03)
      })
    })
  })
})
