import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DUE, LEFT, comesOff, dueLong, isDue, newDue, readyFor } from '@/game/staff/ownerDue'

const FRAME = 1000 / 60

feature('老闆被叫去做別的事：手上的先放好再走（第 1843 項）', () => {
  scenario('手上空的：一叫就走', ({ given, then }) => {
    const d = newDue<string>()
    given('他站在火邊，夾子在架上', () => { d.clear = true })
    then('馬上可以走', () => { expect(readyFor(d, 'wash', 1000)).toBe(true); expect(isDue(d, 1000)).toBe(false) })
  })

  scenario('手上夾著東西：先放好、夾子放回架上，才走', ({ given, when, then, and }) => {
    const d = newDue<string>()
    let now = 1000
    given('他手上有東西', () => { d.clear = false })
    when('要他去洗碗', () => { expect(readyFor(d, 'wash', now)).toBe(false) })
    then('他知道有人在等', () => { expect(isDue(d, now + FRAME)).toBe(true) })
    and('放好以前都不走', () => { for (let i = 0; i < 120; i++) { now += FRAME; expect(readyFor(d, 'wash', now)).toBe(false) } })
    and('一放好就走', () => { d.clear = true; now += FRAME; expect(readyFor(d, 'wash', now)).toBe(true) })
  })

  scenario('爐上一串接一串熟：先拿八秒，之後剛熟的留在爐上、烤太久的還是拿，最多十二秒一定走', ({ given, then, and }) => {
    const d = newDue<string>()
    let now = 1000
    given('他一直有東西要拿', () => { d.clear = false; readyFor(d, 'wash', now) })
    then('八秒內熟的照拿', () => { while (now < 1000 + DUE.off - 100) { now += FRAME; expect(readyFor(d, 'wash', now)).toBe(false); expect(dueLong(d, now)).toBe(false) } })
    and('八秒後不再拿剛熟的，烤太久的還是拿', () => {
      while (now < 1000 + DUE.off + 200) { now += FRAME; readyFor(d, 'wash', now) }
      expect(dueLong(d, now)).toBe(true)
      expect(comesOff(1.05, false)).toBe(true)
      expect(comesOff(1.05, true)).toBe(false)
      expect(comesOff(LEFT.late, true)).toBe(true)
    })
    and('十二秒一到就走', () => { let gone = false; while (now < 1000 + DUE.most + 200 && !gone) { now += FRAME; gone = readyFor(d, 'wash', now) } expect(gone).toBe(true) })
  })

  scenario('兩件事同時要他：先叫的先，叫的人不要了就算了', ({ given, then, and }) => {
    const d = newDue<string>()
    given('洗碗先叫了他，他手上還有東西', () => { d.clear = false; readyFor(d, 'wash', 1000) })
    then('搬炭的要等，手空了也是洗碗先', () => { d.clear = true; expect(readyFor(d, 'coal', 1010)).toBe(false); expect(readyFor(d, 'wash', 1020)).toBe(true) })
    and('叫了又不要的，過一下就不算', () => {
      d.clear = false
      readyFor(d, 'wash', 2000)
      expect(isDue(d, 2000 + DUE.kept + 1)).toBe(false)
      d.clear = true
      expect(readyFor(d, 'coal', 2000 + DUE.kept + 1)).toBe(true)
    })
    and('每 0.4 秒才問一次的（石燈籠）也接得上', () => { expect(DUE.kept).toBeGreaterThan(400 + 100) })
  })
})
