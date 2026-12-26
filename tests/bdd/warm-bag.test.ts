import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BAG_GRIP } from '@/game/guests/bagGive'
import { LID, LID_S, WARM, WARM_SIDE, WARM_SLOTS, bagPutAt, flapHangs, lidGrip, lidOpens, lidShuts, newBagPut, putBeats, putLasts, type BagPut, type LidJob } from '@/game/guests/warmBag'
import { inLid, inWalls, paperBag } from './warmBox'

const RAD = Math.PI / 180
// 外場站的位置、紙袋端在身前的位置（保溫袋的座標；離身體 32.9 公分是 StaffFigure 的 TRAY_AT）
const ME = [WARM_SIDE[0], -0.33, WARM_SIDE[1]] as const, HELD = [WARM_SIDE[0] + 0.329, 0.008, WARM_SIDE[1]] as const
const FACES = Math.atan2(HELD[0] - ME[0], HELD[2] - ME[2])
function play(job: LidJob, slot: readonly [number, number]) {
  const rows: (BagPut & { t: number })[] = [], s = putLasts(job)
  for (let i = 0; i <= Math.ceil(s * 60); i++) { const t = Math.min(s, i / 60); rows.push({ ...structuredClone(bagPutAt(t, job, HELD, ME, slot, BAG_GRIP, newBagPut())), t }) }
  return rows
}
const JOBS: [string, LidJob][] = [['蓋著的', { opens: true, shuts: true }], ['開著、客人不在', { opens: false, shuts: true }], ['蓋著、客人在等', { opens: true, shuts: false }], ['開著的', { opens: false, shuts: false }]]

feature('保溫袋：打包好的外帶放進去保溫（第 1952 項）', () => {
  scenario('蓋子用手掀開、用手蓋回去', ({ then, and }) => {
    then('慢慢提起來，過了頭頂放手，自己往後倒，彈一下才停', () => {
      expect(lidOpens(0)).toBe(0); expect(lidOpens(LID_S.open)).toBeCloseTo(LID.lets, 5); expect(lidOpens(9)).toBeCloseTo(LID.back, 5)
      expect(lidOpens(0.05)).toBeLessThan(6 * RAD)
      const after = Array.from({ length: 13 }, (_, i) => lidOpens(LID_S.open + LID_S.flops + i / 60))
      expect(Math.min(...after)).toBeLessThan(LID.back - 6 * RAD)
    })
    and('蓋回去也是：手帶過頭頂，放手後落下，輕輕彈一下就蓋緊', () => {
      expect(lidShuts(0)).toBeCloseTo(LID.back, 5); expect(lidShuts(LID_S.shut)).toBeCloseTo(LID.drops, 5); expect(lidShuts(9)).toBe(0)
    })
    and('一格接一格，沒有跳過去的', () => { for (const f of [lidOpens, lidShuts]) for (let t = 0; t < 1.2; t += 1 / 60) expect(Math.abs(f(t + 1 / 60) - f(t))).toBeLessThan(13 * RAD) })
    and('前蓋蓋著時貼在前面，掀起來時垂著，翻過去以後垂在後面', () => {
      expect(flapHangs(0)).toBe(0); expect(flapHangs(60 * RAD)).toBeGreaterThan(40 * RAD); expect(flapHangs(LID.back)).toBeCloseTo(-118 * RAD, 5)
    })
  })
  scenario('外場把紙袋放進保溫袋', ({ then, and, but }) => {
    then('每一格的紙袋都沒有穿過保溫袋的四面和底，也沒有碰到蓋子', () => {
      for (const [name, job] of JOBS) for (const slot of WARM_SLOTS) for (const r of play(job, slot)) for (const p of paperBag(r.at, FACES * (1 - r.set))) {
        expect(inWalls(p), `${name}，${r.t.toFixed(2)} 秒，${p.map((x) => x.toFixed(2))}`).toBeLessThan(0.002)
        expect(inLid(p, r.lid), `${name}，${r.t.toFixed(2)} 秒，蓋子`).toBeLessThan(0.002)
      }
    })
    and('放好以後就站在格子裡，跟保溫袋同一個方向', () => {
      for (const [, job] of JOBS) for (const slot of WARM_SLOTS) { const e = play(job, slot).at(-1)!; [slot[0], WARM.floor, slot[1]].forEach((x, i) => expect(e.at[i]).toBeCloseTo(x, 6)); expect(e.set).toBe(1) }
    })
    and('蓋子動的時候有一隻手在它的邊上；放手以後它自己落下', () => {
      for (const r of play(JOBS[0][1], WARM_SLOTS[2])) {
        const by = r.beat === 'open' ? r.right : r.beat === 'shut' ? r.left : null, beats = putBeats(JOBS[0][1]), from = beats.find((b) => b[0] === r.beat)![1]
        if (!by || r.t - from > (r.beat === 'open' ? LID_S.open : LID_S.shut)) continue
        const g = lidGrip(r.lid, -1, [0, 0, 0])
        expect(Math.hypot(by[0] - g[0], by[1] - g[1], by[2] - g[2]), `${r.t.toFixed(2)} 秒`).toBeLessThan(0.001)
      }
    })
    and('紙袋一路提著：左手在提把上，直到放好', () => {
      for (const [, job] of JOBS) { const beats = putBeats(job), done = beats.find((b) => b[0] === 'down')![2]; for (const r of play(job, WARM_SLOTS[1])) if (r.t <= done) expect(Math.hypot(r.left[0] - r.at[0], r.left[1] - r.at[1] - BAG_GRIP, r.left[2] - r.at[2])).toBeLessThan(0.001) }
    })
    and('兩隻手也不穿過保溫袋（手半徑 5 公分，扶著蓋子邊時除外）', () => {
      for (const [name, job] of JOBS) for (const slot of WARM_SLOTS) for (const r of play(job, slot)) for (const [h, p] of [['左手', r.left], ['右手', r.right]] as const)
        expect(inWalls(p, 0.05), `${name}的${h}，${r.beat} ${r.t.toFixed(2)} 秒，${p.map((x) => x.toFixed(2))}`).toBeLessThan(0.05)
    })
    and('每一格都接得上：紙袋一格最多 4 公分，手一格最多 7 公分', () => {
      for (const [name, job] of JOBS) for (const slot of WARM_SLOTS) { const rs = play(job, slot); for (let i = 1; i < rs.length; i++) for (const [w, most] of [['at', 0.04], ['left', 0.07], ['right', 0.07]] as const)
        expect(Math.hypot(...rs[i][w].map((x, c) => x - rs[i - 1][w][c])), `${name} ${rs[i].beat} ${rs[i].t.toFixed(2)} 秒的 ${w}`).toBeLessThan(most) }
    })
    but('蓋著的才要先掀開；客人站著等的話開著留給收銀員，省下兩個人的時間', () => {
      expect(putBeats({ opens: false, shuts: false }).map((b) => b[0])).toEqual(['over', 'down', 'off'])
      expect(putLasts({ opens: true, shuts: true })).toBeLessThan(3); expect(putLasts({ opens: true, shuts: false })).toBeLessThan(2)
      expect(play({ opens: true, shuts: true }, WARM_SLOTS[2]).at(-1)!.lid).toBe(0); expect(play({ opens: true, shuts: false }, WARM_SLOTS[2]).at(-1)!.lid).toBeCloseTo(LID.back, 5)
    })
  })
})
