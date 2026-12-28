import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AT_IT, crewGo, floorBusy, GREETS_S, greetsSo, newCrewNow, SCRUB_ROUNDS, TAKEN, timedTo, WALK_OFF, WALK_ON, walksNow, type CrewNow, type Said } from '@/game/staff/crewActs'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { trackAt } from '@/game/staff/acting'
import { newGo } from '@/game/staff/player'

/** what goes over someone who's like this, and whether they've nothing to do */
function over(how: Partial<CrewNow>, walking = false, amp = 1) {
  const go = newGo()
  go.amp = amp
  const idle = crewGo({ ...newCrewNow(), off: false, ...how }, go, walking)
  return { ...go, idle }
}

feature('店員的動作：手上在做什麼，身體就跟著做什麼', () => {
  scenario('工作指定的動作最優先', ({ given, when, then, and }) => {
    const said: Said = { id: 'stir', t: 3.4, amp: 0.8, free: 0 }
    given('一位正在攪湯的三廚，工作說他攪到第三圈', () => {})
    when('同時在走路、手也被工作拿著', () => {})
    then('身體跟著攪湯的那一圈走，不是走路', () => { const g = over({ said, walk: 1, hands: true }, true); expect(g.id).toBe('stir'); expect(g.t).toBe(3.4) })
    and('手一點都不加，照工作放的位置', () => { const g = over({ said }); expect([g.free, g.freeL]).toEqual([0, 0]) })
    and('一隻手拿刀、一隻手按著料的，只有拿刀的那隻加', () => { const g = over({ said: { id: 'chop', t: 1, free: 0, freeL: 1 } }); expect([g.free, g.freeL]).toEqual([0, 1]) })
    and('忙的時候大一點，照工作說的比例', () => { expect(over({ said }, false, 1.2).amp).toBeCloseTo(0.96, 6) })
    and('自己有節奏的（夾炭）整個交給它，不再疊別的', () => { expect(over({ said: { id: 'coal', t: 0.2, plain: true }, walk: 1 }, true).id).toBeNull() })
  })
  scenario('沒有指定的時候看他在做什麼', ({ given, when, then, and }) => {
    given('走路、洗碗、捏飯糰、整理檯面、端著東西、坐著、站著', () => {})
    when('各看一格', () => {})
    then('走路照腳步的節拍', () => { const g = over({ walk: 0.9, step: 7.25 }, true); expect([g.id, g.t]).toEqual(['walk', 7.25]); expect(g.amp).toBeCloseTo(0.9, 6) })
    and('手上端著東西走，是「端盤走」那一個動作，手不動（第 2026 項；以前是走路的動作小一點）', () => { const g = over({ walk: 1, holds: true, step: 3.5 }, true); expect([g.id, g.t, g.amp]).toEqual(['carry', 3.5, 1]); expect([g.free, g.freeL]).toEqual([0, 0]) })
    and('洗一個盤子刷五圈，身體也跟五圈', () => { const g = over({ scrub: 0.4 }); expect(g.id).toBe('wash'); expect(g.t).toBeCloseTo(0.4 * SCRUB_ROUNDS, 6) })
    and('捏飯糰照第幾顆的第幾下', () => { const g = over({ shape: 1.5 }); expect([g.id, g.t]).toEqual(['shape', 1.5]) })
    and('整理檯面，身體跟著手', () => { expect(over({ prep: true }).id).toBe('wipe') })
    and('坐在收銀台前，只有腰以上在動，手留在檯面上', () => {
      const g = over({ sat: true }), did = Object.keys(CREW_MOTIONS.sit.tracks)
      expect(g.id).toBe('sit'); expect([g.free, g.freeL]).toEqual([0, 0]); expect(g.idle).toBe(false)
      expect(did.length).toBeGreaterThan(3)
      expect(did.filter((c) => !['bend', 'twist', 'hn', 'ht', 'hs'].includes(c))).toEqual([])
    })
    and('擠在窄的地方，身體不搖', () => { expect(over({ walk: 1, room: 0 }, true).amp).toBe(0); expect(over({ room: 0.3 }).amp).toBeCloseTo(0.3, 6); expect(over({ room: 0.3 }).idle).toBe(false) })
    and('手停在東西上的時候不是完全不動', () => { const g = over({ hands: true }); expect(g.id).toBe('stand'); expect(g.amp).toBeCloseTo(AT_IT, 6); expect(g.idle).toBe(false) })
  })
  scenario('只有真的閒著的人才會做小動作', ({ given, when, then, and }) => {
    given('站著沒事的、跟人講話的、端著東西的、在睡覺的', () => {})
    when('問他是不是閒著', () => {})
    then('站著沒事的才算', () => { expect(over({}).idle).toBe(true) })
    and('講話、點頭、有情緒的時候不算，身體也讓給它', () => { const g = over({ taken: true }); expect(g.idle).toBe(false); expect(g.amp).toBeLessThan(0.5) })
    and('端著東西的可以轉轉脖子，手不放開', () => { const g = over({ holds: true }); expect(g.idle).toBe(true); expect([g.free, g.freeL]).toEqual([0, 0]) })
    and('在走路、在做事的不算', () => { expect(over({ walk: 1 }, true).idle).toBe(false); expect(over({ said: { id: 'pour', t: 0.2 } }).idle).toBe(false) })
    and('睡覺、下樓梯、彎到地上的時候什麼都不加', () => { const g = over({ off: true, walk: 1 }, true); expect(g.id).toBeNull(); expect(g.idle).toBe(false) })
  })
  scenario('跟同事點頭，是整個人在點', ({ given, when, then, and }) => {
    const free = { ...newCrewNow(), off: false }
    given('站著的、坐在收銀台的、端著東西的、在走路的、在切菜的，都有同事從旁邊過來', () => {})
    when('各看他這一下能不能整個人來', () => {})
    then('站著、坐著、端著東西的可以：抬頭、點下去、肩膀跟著', () => {
      for (const how of [{}, { sat: true }, { holds: true }]) expect(greetsSo({ ...free, ...how }, false)).toBe(true)
      const g = over({ greet: GREETS_S / 2 }); expect(g.id).toBe('greet'); expect(g.t).toBeCloseTo(0.5, 6)
      expect(Object.keys(CREW_MOTIONS.greet.tracks)).toEqual(expect.arrayContaining(['nod', 'hn']))
    })
    and('手沒空的只動身體，手留在東西上；揮手、拍肩的那隻手也不搶', () => {
      expect([over({ greet: 0.3 }).free, over({ greet: 0.3 }).freeL]).toEqual([1, 1])
      for (const how of [{ sat: true }, { holds: true }, { hands: true }, { waves: true }]) { const g = over({ greet: 0.3, ...how }); expect([g.free, g.freeL]).toEqual([0, 0]) }
    })
    and('在走路、在切菜、擠在窄的地方，就只點一下頭', () => {
      expect(greetsSo(free, true)).toBe(false)
      for (const how of [{ prep: true }, { scrub: 0.3 }, { shape: 0.3 }, { room: 0.3 }, { said: { id: 'chop', t: 0.2 } as Said }]) expect(greetsSo({ ...free, ...how }, false)).toBe(false)
    })
    and('點完就回到原來的樣子，點的時候不算閒著', () => { expect(over({ greet: GREETS_S }).id).toBe('stand'); expect(over({ greet: 0.3 }).idle).toBe(false); expect(over({ greet: GREETS_S }).idle).toBe(true) })
  })
  scenario('從冰箱、麻布袋拿東西：手碰到的那一刻，身體剛好彎到最低', ({ given, when, then, and }) => {
    const w = { low: 0, at: [] as number[] }
    given('拿東西的動作，頭最低的時刻', () => { let most = -1; for (let i = 0; i <= 200; i++) { const v = trackAt(CREW_MOTIONS.take.tracks.hn!, i / 200); if (v > most + 1e-9) { most = v; w.low = i / 200 } } })
    when('在冷凍櫃手伸進去要 0.82 秒、整趟 1.62 秒；在麻布袋 0.35 秒、整趟 0.7 秒', () => { w.at = [timedTo(TAKEN, 0.82, 0.82, 1.62), timedTo(TAKEN, 0.35, 0.35, 0.7)] })
    then('兩邊都在手到的那一刻走到動作的那一點', () => { for (const k of w.at) expect(k).toBeCloseTo(w.low, 1) })
    and('從頭走到尾，不跳、不倒退', () => {
      let was = -1e-9
      for (let i = 0; i <= 100; i++) { const k = timedTo(TAKEN, (1.62 * i) / 100, 0.82, 1.62); expect(k).toBeGreaterThanOrEqual(was); expect(k - was).toBeLessThan(0.05); was = k }
      expect(was).toBe(1)
    })
  })
  scenario('外場忙不忙，看吧台坐了幾位', ({ given, when, then, and }) => {
    given('坐了零到十四位', () => {})
    when('算外場多忙', () => {})
    then('三位以下是閒的，十二位以上是最忙', () => { expect(floorBusy(0)).toBe(0); expect(floorBusy(3)).toBe(0); expect(floorBusy(12)).toBe(1); expect(floorBusy(14)).toBe(1) })
    and('中間越坐越忙', () => { for (let n = 3; n < 12; n++) expect(floorBusy(n + 1)).toBeGreaterThan(floorBusy(n)) })
  })
  scenario('走走停停的時候不會一直切換', ({ given, when, then }) => {
    const w = { on: [] as boolean[] }
    given('腳步在走與不走的邊緣來回晃', () => {})
    when('看他算不算在走', () => { let was = false; for (const k of [0.1, 0.3, WALK_ON + 0.01, 0.3, WALK_OFF + 0.01, 0.3, WALK_OFF - 0.01, 0.3]) w.on.push((was = walksNow(was, k))) })
    then('走起來就算到真的停下來', () => { expect(w.on).toEqual([false, false, true, true, true, true, false, false]) })
  })
})
