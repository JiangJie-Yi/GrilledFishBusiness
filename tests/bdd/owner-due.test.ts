import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DUE, LEFT, comesOff, dueLong, isDue, leftPace, newDue, outOfHeat, readyFor, stillDue, takenFrom } from '@/game/staff/ownerDue'
import { tongsDone, tongsStart, tongsStep } from '@/game/staff/tongsRest'
import { ROAST_STAGES } from '@/data/menu'

const FRAME = 1000 / 60
const stageOf = (r: number) => ROAST_STAGES.find((s) => r < s.until)!.key

feature('老闆被叫去做別的事：手上的先放好再走，爐上的等他回來（第 1843 項）', () => {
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
      expect(comesOff(1.05, false, true)).toBe(false)
      expect(comesOff(LEFT.late, false, true)).toBe(true)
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
    and('每 0.4 秒才問一次的（石燈籠）也接得上：手一放空，下一次問就走', () => {
      const e = newDue<string>()
      let asks = 0
      for (let at = 5000, went = false; !went; at += 416) {
        e.clear = at >= 5600
        went = readyFor(e, 'lantern', at)
        asks++
        expect(asks).toBeLessThan(4)
        if (!went) expect(isDue(e, at + 415)).toBe(true)
      }
      expect(asks).toBe(3)
    })
  })

  /** the lantern's round wanting him, his tongs in his hand and `turns` s of turning to their rest first, the game at `speed`: after how long (s, the wall's) he's off */
  const toLantern = (speed: number, turns: number) => {
    const d = newDue<string>(), tongs = tongsStart()
    tongs.at = 'hand'
    d.clear = tongsDone(tongs)
    let wall = 0, now = 0, tried = -1e9, waits = false, turned = 0
    while (wall < 20000) {
      wall += FRAME
      now += FRAME * speed
      if (wall - tried < 400) { if (waits) stillDue(d, 'lantern', now) } else {
        tried = wall
        if (readyFor(d, 'lantern', now)) return wall / 1000
        waits = true
      }
      const asked = isDue(d, now)
      turned = asked ? turned + (FRAME * speed) / 1000 : 0
      tongsStep(tongs, { want: !asked, near: true, seen: true, free: !asked || turned > turns }, (FRAME * speed) / 1000)
      d.clear = tongsDone(tongs)
    }
    return Infinity
  }

  scenario('石燈籠 0.4 秒才看一次：遊戲開兩倍、三倍速，夾子也是放下就走，不會放下又拿起', ({ then, and }) => {
    then('一倍速，轉過身、放好、手抬回來就走', () => { for (const turns of [0, 0.3, 0.6]) expect(toLantern(1, turns)).toBeLessThan(turns + 1.3) })
    and('兩倍、三倍速更快，不會等到不走', () => { for (const speed of [2, 3]) for (const turns of [0, 0.3, 0.6]) expect(toLantern(speed, turns), `×${speed}, ${turns}`).toBeLessThan(turns + 1.1) })
  })

  /** `s` seconds more on the fire for what grills in 11 s, the quickest there is, `r` of the way through and `up` out of the heat or not (`left`: with him out) */
  const cook = (p: { r: number; up: boolean }, s: number, left: boolean) => {
    for (let t = 0; t < s; t += 1 / 60) { p.up = outOfHeat(p.r, left, p.up); p.r += (1 / 60 / 11) * leftPace(p.up) }
    return p
  }

  scenario('他不在的時候：熟的留在爐上等他，快烤焦才自己起來，不會多烤焦', ({ then, and }) => {
    then('他在，熟了就拿', () => { expect(comesOff(1.05, false)).toBe(true) })
    and('他不在，熟的等他', () => { expect(comesOff(1.05, true)).toBe(false); expect(comesOff(LEFT.most - 0.01, true)).toBe(false) })
    and('快烤焦的先起來，那時候還沒焦', () => { expect(comesOff(LEFT.most, true)).toBe(true); expect(stageOf(LEFT.most + 0.1)).toBe('done') })
    and('沒熟的照常烤，熟了才離火慢慢保溫；他在的時候都照常烤', () => {
      expect(outOfHeat(0.5, true, false)).toBe(false)
      expect(outOfHeat(1.2, false, false)).toBe(false)
      expect(outOfHeat(1.2, true, false)).toBe(true)
      expect(leftPace(true)).toBeLessThan(leftPace(false))
    })
    and('烤得最快的那種（11 秒），他出去一分鐘回來還跟剛熟的一樣好吃', () => { expect(cook({ r: 1.02, up: false }, 60, true).r).toBeLessThan(LEFT.late) })
    and('他走的時候已經烤得有點久的，出去半分鐘也不會自己起來', () => { expect(comesOff(cook({ r: LEFT.late, up: false }, 30, true).r, true)).toBe(false) })
  })

  scenario('他回來時爐上熟了六串：一串一串拿，最後一串也沒有烤太久', ({ given, when, then, and }) => {
    const on = [0.95, 0.85, 0.75, 0.65, 0.55, 0.45].map((r) => ({ r, up: false }))
    given('他走的時候六串都還沒熟，出去半分鐘', () => { for (const p of on) cook(p, 30, true) })
    then('回來時都熟了，擠在一起', () => { for (const p of on) { expect(p.up).toBe(true); expect(p.r).toBeLessThan(1.35) } })
    when('他先拿起夾子，再每 2.4 秒拿一串', () => {
      for (const p of on) cook(p, 1.5, false)
      for (let n = 0; n < on.length; n++) for (let k = n; k < on.length; k++) cook(on[k], 2.4, false)
    })
    then('最後一串離火時沒有烤太久', () => { for (const p of on) expect(p.r).toBeLessThan(LEFT.late) })
    and('不必等到平常要的熟度才拿：已經熟了', () => { expect(takenFrom(1.3, true)).toBe(1); expect(takenFrom(1.3, false)).toBe(1.3) })
    and('要是他一回來就全部照常烤，最後一串會焦', () => { let r = 1.2; for (let t = 0; t < 1.5 + 2.4 * 6; t += 1 / 60) r += 1 / 60 / 11; expect(stageOf(r)).toBe('burnt') })
  })
})
