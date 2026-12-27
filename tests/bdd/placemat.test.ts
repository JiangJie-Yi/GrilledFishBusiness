import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LAY_MAT, MAT_OUT, PALM, PRINTS, firstPrint, matAt, newMatNow, newOutNow, newPalmNow, nextPrint, outAt, palmAt } from '@/game/service/placemat'
import { CLEAR_BEAT, CLOTH_IN, CRUMPLE_AT, CRUMPLE_S, MAT_AT, clearSkip, clearStart } from '@/game/service/barWipe'
import { PAPER_BEAT, paperSteps } from '@/game/service/barPaper'
import { inPlay, PLACEMAT, PACKS } from '@/game/stock/consumables'
import { supplyRow, supplyRows } from '@/game/stock/supplyTable'

// (item 1957, the owner's 「墊紙也是圖案可以再更豐富、生動，然後墊紙也得算在耗材內，店員再鋪或收墊紙的時候，樣子可以再更流暢。」)

/** ten places round the corner, each one's neighbours */
const beside = (i: number) => [i - 1, i + 1].filter((n) => n >= 0 && n < 10)

feature('墊紙：四款輪著換，鋪的時候從圍裙口袋拿、兩手往外抹平，每張都算耗材（第 1957 項）', () => {
  scenario('四款圖案：旁邊的不會一樣，同一桌換新的一定換一款', ({ given, when, then, and }) => {
    given('十個座位剛開店', (w) => { w.now = Array.from({ length: 10 }, (_, i) => firstPrint(i)) })
    then('隔壁兩位的圖案都不同，四款都看得到', (w) => {
      for (let i = 1; i < 10; i++) expect(w.now[i]).not.toBe(w.now[i - 1])
      expect(new Set(w.now).size).toBe(PRINTS)
    })
    when('好幾晚下來，照客人離開的先後換了兩百張', (w) => {
      w.same = 0; w.alike = 0; w.seen = Array.from({ length: 10 }, () => new Set<number>())
      let seed = 1957
      for (let k = 0; k < 200; k++) {
        seed = (seed * 16807) % 2147483647
        const at = seed % 10, was = w.now[at], next = nextPrint(w.now, at, beside(at))
        if (next === was) w.same++
        w.now[at] = next
        w.seen[at].add(next)
        if (beside(at).some((n) => w.now[n] === next)) w.alike++
      }
    })
    then('沒有一次換到同一款，也沒有一次跟旁邊的一樣', (w) => { expect(w.same).toBe(0); expect(w.alike).toBe(0) })
    and('每一桌都輪得到三款以上', (w) => { for (const s of w.seen as Set<number>[]) expect(s.size).toBeGreaterThanOrEqual(3) })
  })

  scenario('鋪一張：從口袋抽出來、攤開帶到桌上、遠的那邊先放下、兩手從中間往外抹平', ({ when, then, and }) => {
    when('照時間走一遍', (w) => { w.at = Array.from({ length: 201 }, (_, i) => ({ q: i / 200, ...matAt(i / 200, newMatNow()) })) })
    then('一個動作接一個動作，沒有一格跳著走', (w) => {
      for (let i = 1; i < w.at.length; i++) for (const k of ['over', 'fold', 'up', 'air', 'mid', 'smooth', 'off'] as const) expect(Math.abs(w.at[i][k] - w.at[i - 1][k]), `${k} ${w.at[i].q}`).toBeLessThan(0.1)
    })
    and('放到桌上以前已經整張攤開；放平了才開始抹', (w) => {
      for (const a of w.at) {
        if (a.up < 1) expect(a.fold).toBeCloseTo(0, 6)
        if (a.air < 1 && a.fold < 0.5) expect(a.up).toBeLessThanOrEqual(1)
        if (a.mid > 0) { expect(a.up).toBeCloseTo(0, 6); expect(a.air).toBeCloseTo(0, 6) }
        if (a.smooth > 0) expect(a.mid).toBeCloseTo(1, 6)
      }
    })
    and('抹布塞回腰上以後，右手才過來一起抹，路上有三分之一秒', () => { expect((LAY_MAT.mid[1] - CLOTH_IN) * CLEAR_BEAT.paper).toBeGreaterThan(0.31) })
    and('抹平看得清楚：至少三分之一秒', () => { expect((LAY_MAT.smooth[1] - LAY_MAT.smooth[0]) * CLEAR_BEAT.paper).toBeGreaterThan(0.33) })
  })

  scenario('擦桌子的最後一下，左手已經往圍裙口袋拿新的', ({ when, then, and }) => {
    when('照時間走一遍', (w) => { w.at = Array.from({ length: 101 }, (_, i) => ({ u: i / 100, ...outAt(i / 100, newOutNow()) })) })
    then('手到了口袋才抽得出來，抽出來先立著、再往前倒平', (w) => {
      for (const a of w.at) { if (a.up > 0) expect(a.reach).toBeCloseTo(1, 6); if (a.stood < 1) expect(a.up).toBeGreaterThan(0) }
      expect(w.at.at(-1)).toMatchObject({ reach: 1, up: 1, stood: 0 })
    })
    and('抽出來的時候右手還在擦，舊的那張早就揉好了', () => {
      expect(MAT_AT).toBeGreaterThan(clearStart('wipe')); expect(MAT_AT).toBeLessThan(clearStart('paper'))
      expect(clearStart('paper') - MAT_OUT.s).toBeGreaterThan(clearStart('wipe')); expect(CRUMPLE_AT + CRUMPLE_S).toBeLessThan(MAT_AT)
    })
  })

  scenario('開店前鋪整排：左手托著一疊，右手拿一張放下，手掌先往右、再往左抹平', ({ when, then, and }) => {
    when('照時間走一遍', (w) => { w.at = Array.from({ length: 201 }, (_, i) => ({ k: i / 200, ...palmAt(i / 200, newPalmNow()) })) })
    then('鋪下去以後才抹', () => { const s = paperSteps(false, true, false); expect(s.indexOf('smooth')).toBe(s.indexOf('lay') + 1); expect(PAPER_BEAT.smooth).toBeGreaterThan(0.45) })
    and('手掌一路連著走，沒有跳', (w) => { for (let i = 1; i < w.at.length; i++) expect(Math.abs(w.at[i].along - w.at[i - 1].along), `${w.at[i].k}`).toBeLessThan(0.07) })
    and('先抹完右半張，才換左半張；最後兩邊都平了', (w) => {
      for (const a of w.at) if (a.left > 0) expect(a.right).toBeCloseTo(1, 6)
      expect(w.at.at(-1).left).toBeCloseTo(1, 6)
      expect(Math.max(...w.at.map((a: { along: number }) => a.along))).toBeCloseTo(PALM.to, 6)
      expect(Math.min(...w.at.map((a: { along: number }) => a.along))).toBeCloseTo(-PALM.to, 6)
    })
  })

  scenario('墊紙用完了：擦完就直接擺筷子，不會對著空氣鋪', ({ when, then, and }) => {
    /** what's gone through of a clearing, a hundredth of a second at a time */
    const through = (dish: boolean, paper: boolean, mat: boolean) => { const at: number[] = []; let t = 0; while (t < 20) { t = clearSkip(t + 0.01, dish, paper, 'full', mat); at.push(t); if (t >= clearStart('lay')) break } return at }
    when('庫存一張都不剩，收一個用過的位子', (w) => { w.dish = through(true, true, false); w.plain = through(false, true, false) })
    then('用過的紙照樣揉掉，抹布照樣擦完', (w) => { for (const at of [w.dish, w.plain]) { expect(at.some((t: number) => t > CRUMPLE_AT && t < CRUMPLE_AT + CRUMPLE_S)).toBe(true); expect(at.some((t: number) => t > clearStart('wipe') && t < clearStart('paper'))).toBe(true) } })
    and('抹布塞回腰上就跳過鋪紙；有醬油碟的還是放回去', (w) => {
      const lays = (at: number[]) => at.some((t) => t > clearStart('paper') + CLEAR_BEAT.paper * (CLOTH_IN + 0.02) && t < clearStart('back'))
      expect(lays(w.dish)).toBe(false); expect(lays(w.plain)).toBe(false)
      expect(w.dish.some((t: number) => t > clearStart('back') + 0.1 && t < clearStart('lay'))).toBe(true)
    })
    and('原本沒有紙的位子補到貨了：先把醬油碟移開，鋪新的，不揉紙', () => {
      const at = through(true, false, true)
      expect(at.some((t) => t > CRUMPLE_AT + 0.02 && t < clearStart('cloth') - 0.02)).toBe(false)
      expect(at.some((t) => t > clearStart('paper') + 0.4 && t < clearStart('back'))).toBe(true)
    })
  })

  scenario('墊紙是耗材：列在表上、會自動補，夠用好幾晚', ({ then, and }) => {
    then('庫存的耗材表看得到', () => { expect(inPlay(PLACEMAT)).toBe(true); expect(supplyRows().some((r) => r.id === PLACEMAT)).toBe(true) })
    and('一晚約 45 張：開店前鋪 10 張，每走一位換一張', () => { expect(supplyRow(PLACEMAT)!.night).toBeGreaterThanOrEqual(40); expect(supplyRow(PLACEMAT)!.night).toBeLessThanOrEqual(50) })
    and('低於一晚的量就自動訂一包', () => { expect(PACKS[PLACEMAT].low).toBeGreaterThanOrEqual(supplyRow(PLACEMAT)!.night) })
  })
})
