import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FAMILIES, FRAME_MS, KEEP, PART, PARTS, SPELL_OF, addFrame, busyMs, familyMs, heldUpBy, lowFps, newRun, newTally, tallied, tally, waitOf, worstOf, zoneOf, type PartName } from '@/game/system/frameCost'
import { FRAME_TEXT } from '@/data/frameText'

/** a frame's parts, those given and nothing of the rest */
const parts = (of: Partial<Record<PartName, number>>) => PARTS.map((p) => of[p] ?? 0)

feature('按 F 看每一格的時間花在哪', () => {
  scenario('一格的時間分給它做的那幾樣，剩下的是在等', ({ given, then, and }) => {
    given('一格 20 毫秒，運算 4、挑選 2、影子 5、擺設 3、人物 1', (w) => { w.p = parts({ run: 4, pick: 2, shadow: 5, things: 3, people: 1 }) })
    then('忙了 15 毫秒，等了 5 毫秒', (w) => { expect(busyMs(w.p)).toBe(15); expect(waitOf(20, w.p)).toBe(5) })
    and('六大類加起來就是忙的那些，一樣也不漏、不重複', (w) => {
      expect(FAMILIES.reduce((n, _, k) => n + familyMs(w.p, k), 0)).toBe(15)
      expect(FAMILIES.flatMap((f) => [...f.of]).sort()).toEqual([...PARTS].sort())
    })
    and('會畫東西的才有顯示卡的時間', () => { expect(PARTS.filter((_, k) => SPELL_OF[k] < 0)).toEqual(['run', 'place', 'hooks', 'pick', 'paint', 'redraw']) })
  })

  scenario('平均看不出來的卡頓，最差的 1% 看得出來', ({ given, then }) => {
    given('一百格裡九十九格 16 毫秒，一格 100 毫秒', (w) => { w.ms = Array.from({ length: 100 }, (_, i) => (i === 40 ? 100 : 16)) })
    then('最差的 1% 只有每秒 10 格', (w) => { expect(lowFps(w.ms)).toBeCloseTo(10) })
  })

  scenario('說得出卡在哪裡', ({ then, and }) => {
    then('夠快就是順暢', () => { expect(heldUpBy({ fps: 60, cpu: 12, gpu: 8, held: false })).toBe('fine') })
    and('處理器一格做不完，就是卡在處理器', () => { expect(heldUpBy({ fps: 42, cpu: 22, gpu: 9, held: false })).toBe('cpu') })
    and('顯示卡比處理器久，就是卡在顯示卡', () => { expect(heldUpBy({ fps: 30, cpu: 16, gpu: 31, held: false })).toBe('gpu') })
    and('兩邊都有空還是慢，就是瀏覽器送圖來不及', () => { expect(heldUpBy({ fps: 45, cpu: 11, gpu: 7, held: false })).toBe('sending') })
    and('太慢而自動限速的，就說是限速', () => { expect(heldUpBy({ fps: 30, cpu: 11, gpu: 7, held: true })).toBe('held') })
    and('瀏覽器不肯說顯示卡的時間，也照樣判斷', () => { expect(heldUpBy({ fps: 42, cpu: 22, gpu: null, held: false })).toBe('cpu') })
  })

  scenario('最慢的那一格是誰造成的', ({ given, when, then, and }) => {
    given('一陣子都是 16 毫秒', (w) => { w.r = newRun(); for (let i = 0; i < 100; i++) addFrame(w.r, 16, i * 16, parts({ run: 5, things: 4 }), [0, 0, 0]) })
    when('有一格 60 毫秒，影子 31、擺設 12、描線 2，同時新編了 2 個著色程式', (w) => { addFrame(w.r, 60, 1660, parts({ shadow: 31, things: 12, thingInk: 2 }), [2, 0, 0]) })
    then('說得出是影子最多，再來是等待與本體，小的不提', (w) => { expect(worstOf(w.r, 2660)!.by.map((b) => b.id)).toEqual(['shadow', 'wait', 'solid']) })
    and('是一秒前的事，還新編了 2 個著色程式', (w) => { const q = worstOf(w.r, 2660)!; expect([q.ms, q.ago, q.news]).toEqual([60, 1000, [2, 0, 0]]) })
    and('十秒過去就不再提它', (w) => { for (let i = 0; i < 700; i++) addFrame(w.r, 16, 1700 + i * 16, parts({ run: 5 }), [0, 0, 0]); expect(worstOf(w.r, 1700 + 700 * 16)!.ms).toBe(16) })
    and('只留最近的那些格，不會越記越多', (w) => { expect(w.r.ms.length).toBe(KEEP) })
  })

  scenario('近看、遠看分開算', ({ given, then, and }) => {
    given('近看 40 毫秒一格、遠看 20 毫秒一格，各一百格', (w) => { w.z = [newTally(), newTally(), newTally()]; for (let i = 0; i < 100; i++) { tally(w.z[zoneOf(3)], 40); tally(w.z[zoneOf(27)], 20) } })
    then('近看每秒 25 格，遠看 50 格', (w) => { expect(tallied(w.z[0])!.fps).toBeCloseTo(25); expect(tallied(w.z[2])!.fps).toBeCloseTo(50) })
    and('偶爾一格 100 毫秒，平均差不多，最差的 1% 掉下來', (w) => { tally(w.z[2], 100); expect(tallied(w.z[2])!.fps).toBeGreaterThan(47); expect(tallied(w.z[2])!.low).toBeLessThan(11) })
    and('還沒看滿一秒的先不說', (w) => { expect(tallied(w.z[1])).toBeNull() })
  })

  scenario('每種語言都說得完整', ({ then }) => {
    then('中文、日文、英文都有每一類、每一樣的名字', () => {
      for (const T of Object.values(FRAME_TEXT)) {
        for (const f of FAMILIES) expect(T.family[f.id]).toBeTruthy()
        for (const p of PARTS) if (p !== 'shadow') expect(T.part[p]).toBeTruthy()
        expect(T.fine('9.1', (FRAME_MS - 9.1).toFixed(1))).toContain('9.1')
      }
      expect(PART.run).toBe(0)
    })
  })
})
