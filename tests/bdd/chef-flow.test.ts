import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { afterPhase, CARRY_MAX, inSight, LOOK_S, looksSoon, nextTrip, PREP_S, prepDone, PUSH_S, rodDue, seenStep, stillSeen, storeOf, tendOf } from '@/game/kitchen/chefFlow'
import { frameStep } from '@/game/system/framePace'

feature('主廚取料、備料、上火', () => {
  scenario('每樣食材都到它存放的地方拿', ({ then, and }) => {
    then('魚與海鮮到冷凍櫃', () => { for (const id of ['Mackerel', 'Nodoguro', 'Aji', 'Gindara', 'Iwashi', 'Buri', 'ShrimpSkewer', 'Scallop']) expect(storeOf(id)).toBe('freezer') })
    and('飯糰到飯桶', () => { expect(storeOf('Onigiri')).toBe('ricetub') })
    and('馬鈴薯、地瓜到地上的麻袋', () => { expect(storeOf('Potato')).toBe('sacks'); expect(storeOf('SweetPotato')).toBe('sacks') })
    and('其他冷藏的到灶台下的冷藏櫃', () => { expect(storeOf('GrilledShiitake')).toBe('cubby') })
    and('玉米常溫，帶皮放在常溫區的木箱（第 1193 項）', () => { expect(storeOf('GrilledCorn')).toBe('sacks') })
  })

  scenario('先點的先拿；同一處的順路一起拿，最多三份', ({ given, when, then, and, but }) => {
    given('冷凍的鯖魚最先點，接著常溫的玉米、冷凍的竹筴魚、紅喉、銀鱈、沙丁魚', (w) => {
      w.q = [{ key: 'b', id: 'GrilledCorn', at: 2 }, { key: 'a', id: 'Mackerel', at: 1 }, { key: 'c', id: 'Aji', at: 3 },
        { key: 'd', id: 'Nodoguro', at: 4 }, { key: 'e', id: 'Gindara', at: 5 }, { key: 'f', id: 'Iwashi', at: 6 }]
    })
    when('主廚決定下一趟', (w) => { w.trip = nextTrip(w.q) })
    then('去冷凍櫃', (w) => { expect(w.trip.store).toBe('freezer') })
    and('照點的順序拿鯖魚、竹筴魚、紅喉，不超過三份', (w) => { expect(w.trip.keys).toEqual(['a', 'c', 'd']); expect(w.trip.keys.length).toBeLessThanOrEqual(CARRY_MAX) })
    but('玉米在別處，下一趟才拿', (w) => { expect(w.trip.keys).not.toContain('b') })
  })

  scenario('沒有點單就不走', ({ then }) => {
    then('沒有下一趟', () => { expect(nextTrip([])).toBeNull() })
  })

  scenario('一趟的順序：走過去、拿出來、端回砧板、備料，然後才上火', ({ then }) => {
    then('一步接一步', () => {
      expect(afterPhase('toStore')).toBe('taking')
      expect(afterPhase('taking')).toBe('toBoard')
      expect(afterPhase('toBoard')).toBe('prepping')
      expect(afterPhase('prepping')).toBe('idle')
    })
  })

  // （第 1825 項，以前：客人一點，還沒去拿的料就生的、沒穿籤，立在爐邊，等二廚去拿了才不見）
  scenario('剛點的料，二廚拿到手上以前看不到，不會先出現在爐邊', ({ given, then, and, but }) => {
    given('一份剛點的，還在冷凍櫃裡等他去拿', (w) => { w.p = { eaten: false, fetching: true } })
    then('他還沒去、正在路上：看不到', (w) => { expect(inSight(w.p, false, false)).toBe(false) })
    and('他的手拿著它從櫃子裡出來、端回砧板：看得到', (w) => { expect(inSight(w.p, true, false)).toBe(true) })
    and('放上砧板以後一直看得到', () => { expect(inSight({ eaten: false, fetching: false }, false, false)).toBe(true); expect(inSight({ eaten: false }, false, false)).toBe(true) })
    but('砧板滿了、網上沒位子的，和吃完的：看不到', () => { expect(inSight({ eaten: false }, false, true)).toBe(false); expect(inSight({ eaten: true }, false, false)).toBe(false) })
  })

  // （第 1825 項，以前：備料照遊戲的時間走、穿籤照牆上的鐘，二倍速時二廚備完料就走了，籤才自己穿過去）
  scenario('備料的最後一步是穿籤：籤穿好以前，二廚不離開砧板', ({ given, then, and }) => {
    type Prep = { how: string; pushed: number; left: number }
    const preps: Prep[] = []
    given('一倍速、二倍速，手腳快的、慢的，順的時候與突然掉幀，各備一份料', () => {
      for (const speed of [1, 2]) for (const pace of [0.5, 1, 1.6]) for (const frame of [1 / 60, 1 / 30, 1 / 12, 1.5]) {
        // (each frame: his own time on by the frame's step; the rod set going as it's due; he's done or not by how long it's been going)
        let t = 0, real = 0, pushed = NaN, left = NaN
        while (Number.isNaN(left) && real < 60) {
          real += frame
          t += frameStep(frame * speed, speed) * pace
          if (prepDone(t, PREP_S, Number.isNaN(pushed) ? Infinity : real - pushed)) left = real
          else if (Number.isNaN(pushed) && rodDue(t, PREP_S)) pushed = real
        }
        preps.push({ how: `×${speed} 手腳 ${pace} 一格 ${(frame * 1000).toFixed(0)} ms`, pushed, left })
      }
    })
    then('每一份都是他在的時候穿的', () => { expect(preps.filter((p) => !(p.pushed < p.left)).map((p) => p.how)).toEqual([]) })
    and('籤整支穿好了，他才走', () => { expect(preps.filter((p) => p.left - p.pushed < PUSH_S - 1e-9).map((p) => p.how)).toEqual([]) })
    and('不會多耗：一倍速時照原本的時間備完', () => {
      const usual = preps.find((p) => p.how === '×1 手腳 1 一格 17 ms')!
      expect(usual.left).toBeLessThan(PREP_S + 0.05)
    })
  })

  // （第 1825 項，以前：照牆上的鐘看「一秒沒看到人」，畫面一停住，再動的第一格就當成廚房沒有人：料自己上了板子、籤自己穿過去，老闆手上的串也放掉了）
  scenario('畫面停住再動（電腦忙、切到別的分頁）：在火邊做事的人不會被當成不在', ({ given, then, but }) => {
    /** the frames, `gaps` ms after one another, in which one there till the `gone`th is taken for gone */
    const missed = (gaps: number[], gone = Infinity) => {
      let clock = 0, seen = 0
      return gaps.flatMap((ms, i) => {
        clock += seenStep(ms)
        const lost = !stillSeen(clock, seen)
        if (i < gone) seen = clock
        return lost ? [i] : []
      })
    }
    const smooth = (n: number) => Array<number>(n).fill(33)
    let gaps: number[] = []
    given('營業中停住 1.5 秒三次，又切到別的分頁一分鐘', () => { gaps = [...smooth(30), 1500, ...smooth(10), 1500, 1500, ...smooth(10), 60000, ...smooth(10)] })
    then('沒有一格把二廚或老闆當成不在', () => { expect(missed(gaps)).toEqual([]) })
    but('真的走開的，一秒左右就知道', () => {
      const after = (missed(smooth(100), 20)[0] - 20) * 33
      expect(after).toBeGreaterThan(900)
      expect(after).toBeLessThan(1200)
    })
  })

  // (item 1965)
  scenario('老闆手一空下來，馬上看下一件，不用等下一次巡火', ({ given, when, then, but }) => {
    const PACE = 0.8
    given('他每 0.8 秒看一次火跟料理板，這一次才剛看過', (w) => { w.clock = 0.05 })
    when('手上的東西放好了', (w) => { w.next = PACE - looksSoon(w.clock, PACE) })
    then('一下子就看下一件', (w) => { expect(w.next).toBeCloseTo(LOOK_S, 5); expect(LOOK_S).toBeLessThan(0.2) })
    but('本來就快到了的，不會因此變晚', () => { expect(PACE - looksSoon(0.78, PACE)).toBeCloseTo(0.02, 5) })
  })

  scenario('烤到一半：鹽烤的搧火，醬烤的刷醬', ({ then, and }) => {
    then('只撒鹽的搧火', () => { expect(tendOf(['salt'])).toBe('fan') })
    and('什麼都不加的也搧火', () => { expect(tendOf([])).toBe('fan') })
    and('醬油、味噌的刷醬', () => { expect(tendOf(['soy'])).toBe('brush'); expect(tendOf(['miso', 'shichimi'])).toBe('brush') })
  })
})
