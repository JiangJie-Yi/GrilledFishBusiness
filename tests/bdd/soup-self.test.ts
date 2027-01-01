import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SOUP_BOWLS, SOUP_LOW, emptyPot, setSoup, takeBowl, topUpGoes, type SoupPot } from '@/game/kitchen/soup'
import { LADLE, WARM_MIN, bowlHeat, bowlState, bowlsSaid, dipLadle, freshBowl, giveTo, lidBetween, lidCrest, overLid, pourBack, pourInto, ranLow, takesMore, type Pot } from '@/game/kitchen/soupSelf'

const hot: SoupPot = { state: 'hot', left: 0 }

feature('自己裝味噌湯：舀兩杓一碗，鍋裡的份量真的變少', () => {
  scenario('一鍋滿的，舀兩杓倒進碗裡', ({ given, when, then, and }) => {
    given(`鍋裡 ${SOUP_BOWLS} 碗，一個空碗`, (w) => { w.p = { pot: hot, left: SOUP_BOWLS } as Pot; w.b = freshBowl() })
    when('舀第一杓倒進去', (w) => { const d = dipLadle(w.p); w.p = { pot: d.pot, left: d.left }; w.b = pourInto(w.b, d.got, 100).bowl })
    then('碗半滿，還不能端', (w) => { expect(w.b.fill).toBe(LADLE); expect(bowlState(w.b, 100)).toBe('part'); expect(giveTo(w.b, 100, true)).toBe('part') })
    when('再舀一杓', (w) => { const d = dipLadle(w.p); w.p = { pot: d.pot, left: d.left }; w.b = pourInto(w.b, d.got, 101).bowl })
    then('滿了，冒熱氣', (w) => { expect(bowlState(w.b, 101)).toBe('hot'); expect(bowlHeat(w.b, 101)).toBe(1) })
    and('鍋裡剛好少一碗，跟員工舀的一樣', (w) => { expect(w.p.left).toBe(takeBowl(hot, SOUP_BOWLS).left) })
  })
  scenario('滿了就倒不進去，湯留在杓裡', ({ then }) => {
    then('多的不會不見', () => { const r = pourInto({ fill: 1, at: 100 }, LADLE, 101); expect(r.bowl.fill).toBe(1); expect(r.over).toBe(LADLE) })
  })
  scenario('鍋子空的、還在加熱：舀不到', ({ then, and }) => {
    then('空鍋', () => { expect(dipLadle({ pot: emptyPot(), left: 0 }).got).toBe(0) })
    and('加熱中', () => { expect(dipLadle({ pot: setSoup(), left: 0 }).got).toBe(0) })
  })
  scenario('最後一杓舀完，鍋子空了，員工照舊再煮一鍋', ({ given, when, then, but }) => {
    given('只剩一杓', (w) => { w.p = { pot: hot, left: LADLE } as Pot })
    when('舀起來', (w) => { w.d = dipLadle(w.p) })
    then('鍋子空了', (w) => { expect(w.d.pot.state).toBe('empty'); expect(w.d.left).toBe(0) })
    but('倒回去，鍋裡又有那一杓', (w) => { expect(pourBack(w.d, w.d.got)).toEqual({ pot: hot, left: LADLE }) })
  })
  scenario('杓裡的湯倒回鍋子，份量不變', ({ then }) => {
    then('舀一杓再倒回去還是原本那麼多', () => { const d = dipLadle({ pot: hot, left: 8 }); expect(pourBack(d, d.got).left).toBe(8) })
  })
})

feature('湯快沒了會提醒', () => {
  scenario(`剩 ${SOUP_LOW} 碗的那一刻說一次`, ({ then, and, but }) => {
    then('舀到剩四碗：提醒，三廚也會去加', () => { expect(ranLow(SOUP_LOW + LADLE, SOUP_LOW)).toBe(true); expect(topUpGoes(hot, SOUP_LOW)).toBe(true) })
    but('之後不再重複說', () => { expect(ranLow(SOUP_LOW, SOUP_LOW - LADLE)).toBe(false) })
    and('標籤照整碗說，剩半碗說一碗', () => { expect(bowlsSaid(11.5)).toBe(12); expect(bowlsSaid(LADLE)).toBe(1); expect(bowlsSaid(0)).toBe(0) })
  })
})

feature('裝好的湯端給點了的客人；涼了要倒掉', () => {
  scenario('給誰', ({ given, then, and, but }) => {
    given('剛裝滿的一碗', (w) => { w.b = { fill: 1, at: 200 } })
    then('點了味噌湯、還沒人送的客人：給', (w) => { expect(giveTo(w.b, 205, true)).toBe('give') })
    but('沒點的客人：不給', (w) => { expect(giveTo(w.b, 205, false)).toBe('unasked') })
    and('沒人點也能放在檯面上', (w) => { expect(bowlState(w.b, 200 + WARM_MIN - 1)).toBe('hot') })
  })
  scenario(`放了 ${WARM_MIN} 分鐘（遊戲時間）就涼了`, ({ given, then, and }) => {
    given('200 分時裝滿的一碗', (w) => { w.b = { fill: 1, at: 200 } })
    then('熱氣越來越少，最後沒有', (w) => { expect(bowlHeat(w.b, 200 + WARM_MIN / 2)).toBeCloseTo(0.5); expect(bowlHeat(w.b, 200 + WARM_MIN)).toBe(0) })
    and('涼了的不能給客人，也不能再加熱湯進去', (w) => { expect(giveTo(w.b, 200 + WARM_MIN, true)).toBe('cold'); expect(takesMore(w.b, 200 + WARM_MIN)).toBe(false) })
  })
  // (item 2045: straight across, the ladle went in through the lid that leans between the two)
  scenario('鍋蓋掀開、斜靠在鍋子和湯碗中間：湯杓從蓋子上面越過去', ({ given, then, and, but }) => {
    given('斜靠著的鍋蓋，靠鍋子那邊高', (w) => { const t = 0.95; w.lid = { x: -0.15, y: 0.1, z: 0, nx: -Math.sin(t), ny: Math.cos(t), nz: 0, r: 0.17 }; w.at = (x: number, z = 0) => overLid(w.lid, x, z, 0, -1) })
    then('經過蓋子的每一處，都比蓋子的面高', (w) => {
      for (let x = -0.24; x <= -0.06; x += 0.01) expect(w.at(x)).toBeGreaterThan(0.1 + (x + 0.15) * Math.tan(0.95) + 0.05)
    })
    and('最高就是越過蓋子頂端那麼高', (w) => { expect(w.at(-0.04)).toBeCloseTo(lidCrest(w.lid)); expect(lidBetween(w.lid, 0.06, 0, -0.33, 0)).toBe(true) })
    but('在鍋子裡、在湯碗上，或從蓋子前面繞過去，不用抬高', (w) => {
      expect(w.at(0.06)).toBe(-Infinity); expect(w.at(-0.33)).toBe(-Infinity); expect(w.at(-0.15, -0.25)).toBe(-Infinity)
      expect(lidBetween(w.lid, 0.06, 0, 0.01, 0.05)).toBe(false)
    })
  })
})
