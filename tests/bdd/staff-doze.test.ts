import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GAME_GUIDE } from '@/data/gameGuide'
import { crewMood, newCrewMood, type CrewMoodIn } from '@/game/staff/crewMood'
import {
  AGAIN_S, CAUGHT_AGAIN, crashNear, DOZE_SIGNALS, dozePaceOf, dozeStep, freshDoze, MATE_LINGER, nodDroop, SHEEPISH_PACE, SHEEPISH_S, STARTLE_PACE, STARTLE_S,
  tillCalls, unwatched, wakeOf, type DozeIn, type DozeState, type Watch,
} from '@/game/staff/doze'

/** no one about: the boss out, no colleague near, the player looking from afar */
const alone: Watch = { boss: Infinity, mate: Infinity, cam: 8 }
/** a member of staff worn out, stood at their post with nothing in hand, on duty, alone; `more` over it */
const at = (now: number, more: Partial<DozeIn> = {}): DozeIn => ({ now, dt: 0.1, tired: true, can: true, still: true, late: false, watch: alone, wake: null, ...more })
/** frames of 0.1 s from `s`'s clock `from` for `secs`: when they first nodded off (s), or -1 */
const until = (s: DozeState, from: number, secs: number, more: Partial<DozeIn> = {}, seed = 3) => {
  for (let t = from; t < from + secs; t += 0.1) {
    dozeStep(s, at(t, more), seed)
    if (s.phase === 'doze') return t
  }
  return -1
}
const calm = (now: number, more: Partial<CrewMoodIn> = {}): CrewMoodIn => ({ now, tired: true, load: 0, bond: 50, atmos: 50, rushAt: -1e9, ...more })

feature('員工很累又沒人看著時，會在崗位上打瞌睡（第 1551 項：「增加狀態打瞌睡，不僅是客人，員工在很疲勞且沒人監督的狀況下也有可能會。」）', () => {
  scenario('不累的員工不會打瞌睡', ({ given, then }) => {
    const s = freshDoze()
    given('精神還好的員工一個人站了十分鐘', () => {})
    then('一次都沒睡', () => { expect(until(s, 0, 600, { tired: false })).toBe(-1) })
  })

  scenario('很累、站著沒事、沒人看著，過一陣子就打起瞌睡，手上的工作停下來', ({ given, when, then, and }) => {
    const s = freshDoze()
    const w = { at: -1 }
    given('頭上烏雲的員工一個人站在崗位上', () => {})
    when('站了一陣子', () => { w.at = until(s, 0, 600) })
    then('打起瞌睡', () => { expect(w.at).toBeGreaterThan(0) })
    and('不是一站就睡（至少站了幾秒）', () => { expect(w.at).toBeGreaterThanOrEqual(4) })
    and('睡著時工作完全停下', () => { expect(dozePaceOf('doze')).toBe(0) })
  })

  scenario('有人看著就不會睡：老闆在附近、同事在旁邊、玩家把鏡頭拉近看他', ({ then, and }) => {
    then('老闆在兩公尺內', () => { expect(until(freshDoze(), 0, 600, { watch: { ...alone, boss: 2 } })).toBe(-1) })
    and('同事站在旁邊', () => { expect(until(freshDoze(), 0, 600, { watch: { ...alone, mate: 1.2 } })).toBe(-1) })
    and('玩家把鏡頭拉近看著他', () => { expect(until(freshDoze(), 0, 600, { watch: { ...alone, cam: 1.8 } })).toBe(-1) })
    and('老闆出門、在睡覺（不在店裡）就算沒人看', () => { expect(unwatched(alone)).toBe(true) })
  })

  scenario('走動、端東西、手上有工作、下班了都不會睡', ({ then, and }) => {
    then('在忙', () => { expect(until(freshDoze(), 0, 600, { still: false })).toBe(-1) })
    and('下班、在樓上', () => { expect(until(freshDoze(), 0, 600, { can: false })).toBe(-1) })
  })

  scenario('有客人站在收銀台前等著結帳，收銀員不會睡著；客人走了才可能', ({ given, when, then, and }) => {
    const s = freshDoze()
    const w = { at: -1 }
    given('頭上烏雲的收銀員一個人坐在收銀台', () => {})
    then('客人在等的十分鐘裡一次都沒睡（不會睡著了又馬上被叫醒）', () => { expect(until(s, 0, 600, { wake: 'call' })).toBe(-1) })
    and('旁邊剛摔破東西時也不會', () => { expect(until(freshDoze(), 0, 600, { wake: 'noise' })).toBe(-1) })
    when('客人結完帳走了', () => { w.at = until(s, 600, 600) })
    then('過一陣子又可能打起瞌睡', () => { expect(w.at).toBeGreaterThan(600) })
  })

  scenario('深夜比較容易睡著', ({ given, then }) => {
    const w = { early: 0, late: 0 }
    given('兩百位一樣累的員工，傍晚與深夜各站十分鐘', () => {
      for (let seed = 1; seed <= 200; seed++) {
        w.early += until(freshDoze(), 0, 600, {}, seed)
        w.late += until(freshDoze(), 0, 600, { late: true }, seed)
      }
    })
    then('深夜平均比較快睡著', () => { expect(w.late).toBeLessThan(w.early * 0.8) })
  })

  scenario('被老闆走近嚇醒：驚嘆號、有點不好意思，之後做事快一點，好一陣子不敢再睡', ({ given, when, then, and }) => {
    const s = freshDoze()
    const w = { t: 0 }
    given('員工睡著了', () => { w.t = until(s, 0, 600) })
    when('老闆走到旁邊', () => {
      const near: Watch = { ...alone, boss: 1.5 }
      expect(wakeOf(near, false, false, false)).toBe('boss')
      dozeStep(s, at(w.t + 1, { watch: near, wake: 'boss' }), 3)
    })
    then('嚇一跳醒來，動作先慢一下', () => {
      expect(s.phase).toBe('startle')
      expect(dozePaceOf('startle')).toBe(STARTLE_PACE)
    })
    and('接著不好意思，做事快一點', () => {
      dozeStep(s, at(w.t + 1 + STARTLE_S + 0.01), 3)
      expect(s.phase).toBe('sheepish')
      expect(dozePaceOf('sheepish', 'boss')).toBe(SHEEPISH_PACE)
      expect(SHEEPISH_PACE).toBeGreaterThan(1)
    })
    and('過一下就恢復，而且被抓到的話好一陣子不會再睡', () => {
      const back = w.t + 1 + STARTLE_S + 0.01 + SHEEPISH_S + 0.01
      dozeStep(s, at(back), 3)
      expect(s.phase).toBe('awake')
      expect(s.again).toBeCloseTo(back + AGAIN_S * CAUGHT_AGAIN, 5)
      expect(until(s, back + 0.1, AGAIN_S * CAUGHT_AGAIN - 1)).toBe(-1)
    })
  })

  scenario('玩家點他、客人叫、附近摔破東西、同事在旁邊都會叫醒他', ({ then, and }) => {
    then('玩家點一下最優先', () => { expect(wakeOf({ ...alone, boss: 1 }, true, true, true)).toBe('click') })
    and('客人叫', () => { expect(wakeOf(alone, false, true, false)).toBe('call') })
    and('很大的聲音', () => { expect(wakeOf(alone, false, false, true)).toBe('noise') })
    and('同事在身邊推他一下（停一下才算，見下一個情境）', () => { expect(wakeOf({ ...alone, mate: 0.8 }, false, false, false)).toBe('mate') })
    and('都沒有就繼續睡', () => { expect(wakeOf(alone, false, false, false)).toBe(null) })
    and('有人來結帳會叫醒收銀員，不會叫醒外場', () => {
      DOZE_SIGNALS.till = 10000
      expect(tillCalls('cashier', 10500)).toBe(true)
      expect(tillCalls('server', 10500)).toBe(false)
      expect(tillCalls('cashier', 20000)).toBe(false)
    })
    and('附近摔破東西會吵醒，離得遠就不會', () => {
      DOZE_SIGNALS.crash = { at: 5000, x: 1, z: 1 }
      expect(crashNear(2, 2, 5300)).toBe(true)
      expect(crashNear(9, 9, 5300)).toBe(false)
      expect(crashNear(2, 2, 9000)).toBe(false)
    })
  })

  scenario('同事匆匆走過不會叫醒他，停在他旁邊一下才會推醒他', ({ given, then, and }) => {
    const s = freshDoze()
    const w = { t: 0 }
    given('員工睡著了', () => { w.t = until(s, 0, 600) })
    then('同事端著盤子從身邊走過（一秒在一公尺內），他繼續睡', () => {
      for (let k = 1; k <= 10; k++) dozeStep(s, at(w.t + k * 0.1, { wake: 'mate' }), 3)
      for (let k = 11; k <= 20; k++) dozeStep(s, at(w.t + k * 0.1), 3)
      expect(s.phase).toBe('doze')
    })
    and('同事停在他旁邊，一下子就推醒他', () => {
      let k = 21
      for (; s.phase === 'doze' && k < 60; k++) dozeStep(s, at(w.t + k * 0.1, { wake: 'mate' }), 3)
      expect(s.phase).toBe('startle')
      expect(s.by).toBe('mate')
      expect((k - 21) * 0.1).toBeGreaterThanOrEqual(MATE_LINGER - 0.05)
      expect((k - 21) * 0.1).toBeLessThan(MATE_LINGER + 0.25)
    })
  })

  scenario('沒人叫也會自己醒來，不會嚇一跳；下班或不累了也會醒', ({ given, then, and }) => {
    const s = freshDoze()
    const w = { t: 0 }
    given('員工睡著了，沒人吵他', () => { w.t = until(s, 0, 600) })
    then('睡一陣子自己醒來，不是嚇醒', () => {
      for (let t = w.t; t < w.t + 60 && s.phase === 'doze'; t += 0.1) dozeStep(s, at(t), 3)
      expect(s.phase).toBe('sheepish')
      expect(s.by).toBe('self')
      expect(dozePaceOf('sheepish', 'self')).toBe(1)
    })
    and('睡著時下班了也會醒', () => {
      const q = freshDoze()
      const t = until(q, 0, 600)
      dozeStep(q, at(t + 0.1, { can: false }), 3)
      expect(q.phase).toBe('sheepish')
    })
  })

  scenario('打瞌睡時頭慢慢垂下、猛然抬起，點了幾次之後睡沉', ({ then, and }) => {
    const seen = Array.from({ length: 300 }, (_, k) => nodDroop(k * 0.1, 3))
    then('一開始頭是抬著的', () => { expect(seen[0]).toBe(0) })
    and('頭垂到很低之後又猛然抬起（點頭打盹）', () => {
      const low = seen.findIndex((d) => d > 0.8)
      expect(low).toBeGreaterThan(0)
      expect(seen.slice(low, low + 12).some((d) => d < 0.35)).toBe(true)
    })
    and('後來一直垂著睡', () => { for (const d of seen.slice(220)) expect(d).toBeGreaterThan(0.8) })
  })

  scenario('頭上的符號：睡著是 Zz，嚇醒是驚嘆號，接著害羞', ({ then, and }) => {
    then('睡著時是 Zz，也垂頭', () => {
      const m = crewMood(newCrewMood(0, 3), calm(100, { doze: 'doze' }), 3)
      expect(m.emote).toBe('doze')
      expect(m.slump).toBe(1)
    })
    and('嚇醒時是驚嘆號', () => { expect(crewMood(newCrewMood(0, 3), calm(100, { doze: 'startle' }), 3).emote).toBe('alarm') })
    and('被抓到時害羞', () => { expect(crewMood(newCrewMood(0, 3), calm(100, { doze: 'sheepish' }), 3).emote).toBe('shy') })
  })

  scenario('說明頁的員工與客人頁都寫了打瞌睡', ({ then }) => {
    then('三種語言都有', () => {
      for (const page of ['staff', 'guests'] as const) {
        const line = GAME_GUIDE.find((p) => p.id === page)!.lines.find((l) => l.icon === 'doze')
        expect(line).toBeTruthy()
        for (const lang of ['zh', 'ja', 'en'] as const) { expect(line!.head[lang].length).toBeGreaterThan(0); expect(line!.text[lang].length).toBeGreaterThan(0) }
      }
    })
  })
})
