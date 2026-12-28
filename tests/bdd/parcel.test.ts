import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLOTH_OFF, draped, fallen, GIVE, GIVE_S, giveBeat, newGive, newOpen, OPEN, openBeat, parcelWay, PATIENCE, thanksFrom, type GiveBeat } from '@/game/guests/parcel'
import { GIFT_THANKS_CREW } from '@/data/treasures'

// (item 1979, the owner's 「有客人、好友贈與的一些小道具物件會放入」)
const run = () => Array.from({ length: 201 }, (_, i) => ({ k: i / 200, ...giveBeat(i / 200, newGive()) }))
/** the rail along the kitchen's side of the bar's top: its middle over from the bar's own, half as deep as it is, how high it stands (m); half the parcel's depth, the bar's */
const RAIL = { at: 0.28, half: 0.03, high: 0.3, round: 0.013 }, BOX = 0.029, BAR = 0.31

feature('客人把小禮物交給老闆', () => {
  scenario('兩手捧著遞過來', ({ given, when, then, and, but }) => {
    let all: ({ k: number } & GiveBeat)[] = []
    given('客人吃飽、擦完嘴，腿上放著用布巾包好的小包', () => { all = run(); expect(all[0]).toMatchObject({ hand: 0, held: false, up: 0, over: 0, down: 0 }) })
    when('他要送給老闆', () => { expect(all.some((b) => b.held)).toBe(true) })
    then('手先碰到小包，小包才離開腿上', () => { for (const b of all) if (b.up > 0) expect(b.k).toBeGreaterThan(GIVE.takes); expect(all.find((b) => b.held)!.hand).toBeCloseTo(1, 2) })
    and('先舉到胸前、欠身說一句話，才往吧台裡遞', () => { for (const b of all) if (b.over > 0) { expect(b.up).toBeCloseTo(1, 2); expect(b.k).toBeGreaterThan(GIVE.says) } })
    and('放穩在吧台上，手才放開', () => { const last = all.filter((b) => b.held).pop()!; expect([last.over, last.down, last.hand]).toEqual([1, 1, 1]) })
    but('手收回來以前不會起身', () => { expect(giveBeat(1, newGive()).hand).toBe(0); expect(GIVE_S).toBeLessThan(4) })
  })
  scenario('老闆不在火邊時，不會隔空冒出他的道謝', ({ given, when, then, and, but }) => {
    let by = ''
    given('外場的人在店裡', () => { by = 'mei' })
    when('老闆出去搬炭，客人把禮物放上橫檔', () => { expect(thanksFrom(false, by)).not.toBe('owner') })
    then('由外場的人道謝，話是替老闆說的', () => { expect(thanksFrom(false, by)).toBe('mei'); for (const l of [GIFT_THANKS_CREW.zh, GIFT_THANKS_CREW.ja, GIFT_THANKS_CREW.en]) for (const s of l) expect(s).not.toMatch(/給我|俺に|For me/) })
    and('老闆在火邊，就是他自己謝', () => { expect(thanksFrom(true, by)).toBe('owner') })
    but('店裡沒有別人，就沒人開口', () => { expect(thanksFrom(false, 'owner')).toBeNull() })
  })
  scenario('放在吧台裡側的橫檔上，老闆那邊看得到', ({ given, when, then, and, but }) => {
    let all: { over: number; z: number; y: number }[] = []
    const go = (to: [number, number]) => run().map((b) => { const [z, y] = parcelWay(b, to, [0, 0]); return { over: b.over, z, y } })
    given('座位前面有出菜的竹簾，上緣一根橫檔', () => { expect(RAIL.high).toBeGreaterThan(0) })
    when('他把小包遞過來', () => { all = go([RAIL.at, RAIL.high]) })
    then('放穩在橫檔正中間', () => { const last = all[all.length - 1]; expect(last.z).toBeCloseTo(RAIL.at, 6); expect(last.y).toBeCloseTo(RAIL.high, 6) })
    and('到橫檔邊上以前就舉得比它高，不會撞上去', () => { for (const p of all) if (p.z + BOX > RAIL.at - RAIL.half) expect(p.y).toBeGreaterThanOrEqual(RAIL.high - 1e-9) })
    and('從腿上拿起來也不會撞到檯面的邊', () => { for (const p of all) if (p.z + BOX > -BAR) expect(p.y).toBeGreaterThan(0) })
    but('前面沒有竹簾的位子，就放在檯面上：越過碗盤才放低', () => {
      const on = go([0.215, 0])
      expect(on[on.length - 1]).toMatchObject({ y: 0 })
      for (const p of on) if (p.z > -0.15 && p.z < 0.12) expect(p.y).toBeGreaterThan(0.1)
    })
  })
  scenario('每一段都接得起來，沒有跳', ({ given, then }) => {
    let all: ({ k: number } & GiveBeat)[] = []
    given('整段動作每二百分之一看一次', () => { all = run() })
    then('手、舉起、遞出、放下，一格不超過一成', () => { for (let i = 1; i < all.length; i++) for (const key of ['hand', 'up', 'over', 'down', 'bow'] as const) expect(Math.abs(all[i][key] - all[i - 1][key])).toBeLessThan(0.1) })
  })
})
feature('打開小包', () => {
  scenario('布巾一角一角攤開，東西才出來', ({ given, when, then, and }) => {
    given('小包放在吧台上', () => { expect(fallen(0, 1)).toBe(0); expect(openBeat(0, newOpen()).thing).toBeLessThanOrEqual(0) })
    when('點它', () => { expect(fallen(OPEN.stir, 1)).toBe(0) })
    then('先抖一下，結上的四個角先鬆開，再輪到四邊', () => { for (let t = OPEN.stir; t < OPEN.stir + OPEN.fall; t += 0.02) expect(fallen(t, 1)).toBeGreaterThanOrEqual(fallen(t, 0.3)) })
    and('布全攤平的時候，東西已經整個看得到', () => { const t = OPEN.stir + 0.16 + OPEN.fall; expect(fallen(t, 0)).toBe(1); expect(openBeat(t, newOpen()).thing).toBeGreaterThan(0.95) })
    and('給人看一秒以上才收走，布最後才收', () => { expect(openBeat(OPEN.look, newOpen()).thing).toBeCloseTo(1, 2); expect(OPEN.look - OPEN.stir - OPEN.rise).toBeGreaterThan(1); expect(openBeat(OPEN.off, newOpen()).thing).toBeCloseTo(0, 2); expect(openBeat(OPEN.off, newOpen()).cloth).toBeGreaterThan(0.2); expect(openBeat(OPEN.end, newOpen()).cloth).toBe(0) })
  })
  scenario('布巾搭在橫檔上，兩邊垂下來', ({ given, when, then, and, but }) => {
    const half = 0.0375, round = 0.01625, at = (s: number, off = CLOTH_OFF, h = half) => draped(s, off, h, round, [0, 0])
    let all: [number, number][] = []
    given('橫檔比攤開的布窄', () => { expect(half).toBeLessThan(0.098) })
    when('布攤開來', () => { all = Array.from({ length: 197 }, (_, i) => at((i - 98) / 1000)) })
    then('中間平平的，兩邊一樣往下垂', () => { expect(at(0)).toEqual([0, CLOTH_OFF]); expect(at(0.09)[1]).toBeLessThan(-0.03); expect(at(-0.09)).toEqual([-at(0.09)[0], at(0.09)[1]]) })
    and('沒有一處陷進橫檔裡', () => {
      for (const [z, y] of all) {
        const a = Math.abs(z), flat = half - round, d = a <= flat ? y : y > -round ? Math.hypot(a - flat, y + round) - round : a - half
        expect(d).toBeGreaterThan(CLOTH_OFF * 0.9)
      }
    })
    and('從這一邊到那一邊接得起來，沒有斷開', () => { for (let i = 1; i < all.length; i++) expect(Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1])).toBeLessThan(0.0013) })
    but('放在檯面上的，就整塊攤平', () => { expect(at(0.09, CLOTH_OFF, 0)).toEqual([0.09, CLOTH_OFF]) })
  })
  scenario('沒去點也不會一直擺著', ({ given, then }) => {
    given('玩家在忙別的', () => {})
    then('過一會兒自己打開；自動經營時更快', () => { expect(PATIENCE.player).toBeLessThanOrEqual(30); expect(PATIENCE.auto).toBeLessThan(PATIENCE.player) })
  })
})
