import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOND_DELTA, bondAfter, givesNotice, dayBond, LOW_BOND } from '@/game/staff/affinity'
import {
  cheerOk, freshRush, hangOf, HANG_S, IDLE_S, onTheFloor, PASS_SLOW_S, passBlame, RUSH_HOLD_S, rushStep, SCOLD_GAP_MS, SCOLD_KEEP, SCOLD_PER_DAY, scoldGapOk,
  scoldKind, scoldedOften, scoldsAfter, STUNG_MS, STUNG_PACE, stungPace,
} from '@/game/staff/scold'
import { BOSS_SCOLD, STAFF_SCOLDED, BOSS_CHEER, STAFF_CHEERED } from '@/data/scoldLines'

feature('老闆念員工、也會稱讚', () => {
  scenario('打瞌睡被老闆抓到要挨念，累壞的只被說一句', ({ given, when, then, and }) => {
    given('今天還沒被念過的員工', (w) => { w.days = [] })
    when('被老闆抓到打瞌睡', (w) => { w.fresh = scoldKind('doze', false, 5, w.days); w.worn = scoldKind('doze', true, 5, w.days) })
    then('沒累壞的是一頓念', (w) => expect(w.fresh).toBe('scold'))
    and('累壞的只是說一句，好感扣得少', (w) => {
      expect(w.worn).toBe('chide')
      expect(BOND_DELTA.chide).toBeGreaterThan(BOND_DELTA.scold)
      expect(BOND_DELTA.scold).toBeLessThan(0)
    })
  })

  scenario('同一天被念第二次更難受，第三次老闆就算了', ({ given, when, then, and }) => {
    given('今天已經被念過一次', (w) => { w.days = scoldsAfter([], 5) })
    when('又出錯', (w) => { w.second = scoldKind('pass', false, 5, w.days); w.days = scoldsAfter(w.days, 5); w.third = scoldKind('pass', false, 5, w.days) })
    then('第二次是嘮叨，扣得比第一次多', (w) => { expect(w.second).toBe('nag'); expect(BOND_DELTA.nag).toBeLessThan(BOND_DELTA.scold) })
    and(`一天最多念 ${SCOLD_PER_DAY} 次`, (w) => expect(w.third).toBeNull())
    and('隔天又重新算', (w) => expect(scoldKind('pass', false, 6, w.days)).toBe('scold'))
  })

  scenario('兩次念人之間要隔一段時間', ({ then }) => {
    then('剛念完不會馬上又念別人', () => {
      expect(scoldGapOk(1000, 1000 + SCOLD_GAP_MS - 1)).toBe(false)
      expect(scoldGapOk(1000, 1000 + SCOLD_GAP_MS)).toBe(true)
      expect(scoldGapOk(-Infinity, 0)).toBe(true)
    })
  })

  scenario('菜在出餐口放涼了，念的是站著沒事的外場', ({ given, when, then, and }) => {
    given('兩位外場：一位站著 9 秒，一位站著 3 秒', (w) => { w.idle = [{ id: 'a', idleS: 9 }, { id: 'b', idleS: 3 }] })
    when(`菜已經放了 ${PASS_SLOW_S} 秒`, (w) => { w.who = passBlame(PASS_SLOW_S, w.idle) })
    then('念站最久的那位', (w) => expect(w.who).toBe('a'))
    and('菜剛放上去不念', (w) => expect(passBlame(PASS_SLOW_S - 1, w.idle)).toBeNull())
    and(`大家都在忙（站不到 ${IDLE_S} 秒）不念`, () => expect(passBlame(60, [{ id: 'a', idleS: IDLE_S - 0.5 }])).toBeNull())
  })
  // (item 1975: seen at 23:42 of an ordinary night: hers was the next break, she stood by the door till the cook was in from his, and was told off for the food)
  scenario('輪到休息、站在旁邊等路讓開的外場，不會因為菜沒端被念', ({ then, and, but }) => {
    const AT_WORK = { server: true, in: true, leaving: false, rests: false }
    then('要去休息的不算', () => expect(onTheFloor({ ...AT_WORK, rests: true })).toBe(false))
    and('下班往外走的、還沒進來的、別的職位也不算', () => expect([onTheFloor({ ...AT_WORK, leaving: true }), onTheFloor({ ...AT_WORK, in: false }), onTheFloor({ ...AT_WORK, server: false })]).toEqual([false, false, false]))
    but('在班上的照舊', () => expect(onTheFloor(AT_WORK)).toBe(true))
  })

  scenario('被念之後做事比較謹慎，但心情變差', ({ given, then, and }) => {
    given('剛被念', (w) => { w.at = 10000 })
    then('接下來一段時間手腳快一點', (w) => {
      expect(stungPace(w.at, w.at + 1000)).toBe(STUNG_PACE)
      expect(stungPace(w.at, w.at + STUNG_MS + 1)).toBe(1)
      expect(stungPace(undefined, w.at)).toBe(1)
    })
    and('低頭一下，然後抬起來', () => {
      expect(hangOf(0)).toBe(0)
      expect(hangOf(HANG_S / 2)).toBe(1)
      expect(hangOf(HANG_S)).toBe(0)
    })
    and('對老闆的好感下降', () => expect(bondAfter(50, 'scold')).toBe(50 + BOND_DELTA.scold))
  })

  scenario('常被念的關係會變差，太差會想辭職', ({ given, when, then, and }) => {
    given('好感 30 的員工', (w) => { w.bond = 30; w.days = [] as number[]; w.low = 0 })
    when('一連幾天每天被念兩次', (w) => {
      for (let d = 1; d <= 6; d++) {
        for (let k = 0; k < 2; k++) {
          const kind = scoldKind('pass', false, d, w.days)
          if (kind) { w.bond = bondAfter(w.bond, kind); w.days = scoldsAfter(w.days, d) }
        }
        const r = dayBond(w.bond, { hours: 8, fatigue: 40 }, w.low)
        w.bond = r.bond; w.low = r.low
      }
    })
    then(`好感掉到 ${LOW_BOND} 以下`, (w) => expect(w.bond).toBeLessThan(LOW_BOND))
    and('會遞辭呈', (w) => expect(givesNotice(w.low)).toBe(true))
    and(`這 ${SCOLD_KEEP} 天被念得多，關係圖看得出來`, (w) => expect(scoldedOften(w.days, 6)).toBe(true))
  })

  scenario('撐過一波尖峰、沒人抱怨，老闆會謝大家', ({ given, when, then, and }) => {
    given('一波尖峰', (w) => {
      w.r = freshRush()
      w.out = [] as (string | null)[]
      for (let t = 0; t <= RUSH_HOLD_S + 2; t++) w.out.push(rushStep(w.r, 0.7, 1, 1000 + t * 1000, -1e9))
    })
    when('客人都等到菜、忙完了', (w) => { w.end = rushStep(w.r, 0.1, 1, 60000, -1e9) })
    then('老闆謝大家', (w) => { expect(w.out.every((x: string | null) => x === null)).toBe(true); expect(w.end).toBe('through') })
    and('稱讚會加好感，一天一次', () => {
      expect(BOND_DELTA.cheer).toBeGreaterThan(0)
      expect(cheerOk(undefined, 3)).toBe(true)
      expect(cheerOk(3, 3)).toBe(false)
    })
  })

  scenario('尖峰中有人抱怨等太久，就不謝', ({ given, when, then }) => {
    given('一波尖峰', (w) => { w.r = freshRush(); for (let t = 0; t <= RUSH_HOLD_S + 2; t++) rushStep(w.r, 0.7, 1, 1000 + t * 1000, -1e9) })
    when('中間有客人抱怨，然後忙完', (w) => { w.end = rushStep(w.r, 0.1, 1, 60000, 9000) })
    then('不謝', (w) => expect(w.end).toBe('gripes'))
  })

  scenario('台詞中日英都有', ({ then }) => {
    then('每種念法、回話、稱讚都有三種語言，句數一樣', () => {
      const pools = [...Object.values(BOSS_SCOLD), ...Object.values(STAFF_SCOLDED), BOSS_CHEER, STAFF_CHEERED]
      for (const p of pools) {
        expect(p.zh.length).toBeGreaterThan(0)
        expect(p.ja.length).toBe(p.zh.length)
        expect(p.en.length).toBe(p.zh.length)
      }
    })
  })
})
