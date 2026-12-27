import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ACT_FIRST_S, ACT_FIRST_SHOP_S, GRASP_K, LAY_K, PUT_S, TAKE_S, actFirst, chopStep, chopsMoving, chopsOut, chopsReady, chopsUp, newChopHold, wantsChops, type ChopHold, type ChopWant } from '@/game/guests/chopHold'

/** `s` seconds on at 60 frames a second, `want` the whole while: each frame's hold, copied */
function run(h: ChopHold, want: boolean | ((t: number) => boolean), s: number) {
  const out: ChopHold[] = []
  for (let t = 0; t < s; t += 1 / 60) out.push({ ...chopStep(h, typeof want === 'function' ? want(t) : want, 1 / 60) })
  return out
}
const SAT: ChopWant = { eating: true, sat: true, drinkDue: false, sipping: false, praying: false, wiping: false }

feature('客人吃東西先從筷架拿筷子，吃完或喝飲料前放回去（第 1565 項）', () => {
  scenario('菜來了，手先伸到筷架上拿起筷子，筷子在手碰到以前還擺在筷架上', ({ given, when, then, and }) => {
    given('筷子擺在筷架上', (w) => { w.h = newChopHold() })
    when('有菜可以吃', (w) => { w.frames = run(w.h, true, TAKE_S + 0.2) })
    then('伸手到一半，筷子還在筷架上', (w) => {
      const reaching = w.frames.filter((f: ChopHold) => f.beat === 'take' && f.k < GRASP_K)
      expect(reaching.length).toBeGreaterThan(10)
      for (const f of reaching) expect(chopsUp(f)).toBe(false)
    })
    and('手握住以後筷子才離開筷架，到拿好可以吃為止一直在手上', (w) => {
      const first = w.frames.findIndex((f: ChopHold) => chopsUp(f))
      expect(w.frames[first].beat).toBe('take')
      for (const f of w.frames.slice(first)) expect(chopsUp(f)).toBe(true)
    })
    and('整個拿起來的動作做完才開始吃', (w) => {
      const ready = w.frames.findIndex((f: ChopHold) => chopsReady(f))
      expect(ready / 60).toBeGreaterThanOrEqual(TAKE_S - 0.02)
    })
  })

  scenario('吃完了，筷子放回筷架上，放好以前手不做別的事', ({ given, when, then, and }) => {
    given('筷子拿在手上', (w) => { w.h = chopStep(chopStep(newChopHold(), true, 0), true, TAKE_S + 0.01) })
    when('沒有東西要吃了', (w) => { w.frames = run(w.h, false, PUT_S + 0.2) })
    then('手回到筷架上、放下以前，筷子還在手上', (w) => {
      const before = w.frames.filter((f: ChopHold) => f.beat === 'put' && f.k < LAY_K)
      expect(before.length).toBeGreaterThan(10)
      for (const f of before) expect(chopsUp(f)).toBe(true)
    })
    and('放下以後筷子在筷架上，手還在離開筷子的途中，也還沒空', (w) => {
      const after = w.frames.filter((f: ChopHold) => f.beat === 'put' && f.k >= LAY_K)
      expect(after.length).toBeGreaterThan(5)
      for (const f of after) { expect(chopsUp(f)).toBe(false); expect(chopsOut(f)).toBe(true) }
    })
    and('最後手空了，筷子在筷架上', (w) => {
      const last = w.frames[w.frames.length - 1]
      expect(last.beat).toBe('rest')
      expect(chopsOut(last)).toBe(false)
    })
  })

  scenario('吃到一半要喝飲料：先放下筷子，喝完再拿起來，不會拿著筷子喝', ({ given, when, then, and }) => {
    given('筷子拿在手上吃著', (w) => { w.h = chopStep(chopStep(newChopHold(), true, 0), true, TAKE_S + 0.01) })
    when('飲料該喝了（店裡等筷子放下才讓他喝），喝完又接著吃', (w) => {
      w.log = [] as { t: number; up: boolean; out: boolean; sip: boolean }[]
      let sipFrom = -1
      for (let t = 0; t < 8; t += 1 / 60) {
        // (the sip due at 0.5 s; begun only once the chopsticks are down, 2.4 s long)
        const due = t >= 0.5 && sipFrom < 0
        if (due && !chopsOut(w.h)) sipFrom = t
        const sipping = sipFrom >= 0 && t < sipFrom + 2.4
        chopStep(w.h, wantsChops({ ...SAT, drinkDue: due, sipping }), 1 / 60)
        w.log.push({ t, up: chopsUp(w.h), out: chopsOut(w.h), sip: sipping })
      }
      w.sipFrom = sipFrom
    })
    then('喝的時候筷子不在手上，手也沒在拿筷子', (w) => {
      for (const f of w.log.filter((x: { sip: boolean }) => x.sip)) { expect(f.up).toBe(false); expect(f.out).toBe(false) }
    })
    and('先花時間放下才喝', (w) => { expect(w.sipFrom).toBeGreaterThanOrEqual(0.5 + PUT_S - 0.02) })
    and('喝完又拿起筷子來吃', (w) => { expect(w.log[w.log.length - 1].up).toBe(true); expect(chopsReady(w.h)).toBe(true) })
  })

  scenario('手伸出去還沒拿到就不要了：筷子沒離開筷架', ({ given, when, then }) => {
    given('筷子擺在筷架上', (w) => { w.h = newChopHold() })
    when('伸手到一半又不吃了', (w) => { w.frames = [...run(w.h, true, GRASP_K * TAKE_S * 0.6), ...run(w.h, false, 0.5)] })
    then('筷子一直在筷架上，手也收回來了', (w) => {
      for (const f of w.frames) expect(chopsUp(f)).toBe(false)
      expect(w.frames[w.frames.length - 1].beat).toBe('rest')
    })
  })

  scenario('正要放下又要吃：筷子還在手上就直接拿回來，不先放下再拿', ({ given, when, then }) => {
    given('筷子拿在手上', (w) => { w.h = chopStep(chopStep(newChopHold(), true, 0), true, TAKE_S + 0.01) })
    when('才開始放下又想吃', (w) => { w.frames = [...run(w.h, false, LAY_K * PUT_S * 0.5), ...run(w.h, true, TAKE_S)] })
    then('筷子一直沒離開手，最後拿好可以吃', (w) => {
      for (const f of w.frames) expect(chopsUp(f)).toBe(true)
      expect(chopsReady(w.h)).toBe(true)
    })
  })

  scenario('雙手合十、擦嘴、離開座位時不拿筷子', ({ then }) => {
    then('這幾種時候都不要筷子', () => {
      expect(wantsChops(SAT)).toBe(true)
      expect(wantsChops({ ...SAT, praying: true })).toBe(false)
      expect(wantsChops({ ...SAT, wiping: true })).toBe(false)
      expect(wantsChops({ ...SAT, sat: false })).toBe(false)
      expect(wantsChops({ ...SAT, eating: false })).toBe(false)
    })
  })

  scenario('菜上桌高興（或不滿）的那一下，手先舉起來，但馬上就去拿筷子（第 1947 項）', ({ then, and }) => {
    then('剛開始的那一刻手在歡呼，還不拿筷子', () => { expect(actFirst(0, 0)).toBe(true); expect(actFirst(0.4, 0.4)).toBe(true) })
    and('不到一秒就換手去拿，表情還留在臉上', () => { expect(actFirst(ACT_FIRST_S, 0.9)).toBe(false) })
    and('五倍速時照店裡的時間算，不會讓菜在面前等', () => { expect(actFirst(0.4, 0.4 * 5)).toBe(false); expect(ACT_FIRST_SHOP_S).toBeLessThanOrEqual(2) })
    and('一直不高興的客人也一樣吃飯，不會整頓飯手都放在腿上', () => { for (let s = 1; s < 60; s++) expect(actFirst(s, s)).toBe(false) })
  })

  scenario('拿起或放下筷子的那一下，盤子上的菜不會少一口', ({ given, when, then, and }) => {
    given('筷子擺在筷架上，菜上桌了', (w) => { w.h = newChopHold() })
    when('拿起筷子、吃、再放回筷架', (w) => { w.frames = [...run(w.h, true, TAKE_S + 0.5), ...run(w.h, false, PUT_S + 0.2)] })
    then('只有拿起與放下的時候菜等著，拿在手上吃的時候照常一口一口少', (w) => {
      for (const f of w.frames) expect(chopsMoving(f)).toBe(f.beat === 'take' || f.beat === 'put')
      expect(w.frames.some((f: ChopHold) => f.beat === 'hold' && !chopsMoving(f))).toBe(true)
    })
    and('等的時間不超過拿起加放下的時間', (w) => {
      const waited = w.frames.filter((f: ChopHold) => chopsMoving(f)).length / 60
      expect(waited).toBeLessThanOrEqual(TAKE_S + PUT_S + 2 / 60)
    })
  })
})
