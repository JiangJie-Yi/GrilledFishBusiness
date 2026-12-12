import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { kindOf } from '@/data/guests'
import { MOTIONS } from '@/data/motions'
import { AWAKE_AGAIN, BENCH_DOZE, dozeClip, dozesAfter, dozeShare, DOZE_SOONEST, napDue, wakeFirst, WAKE_HOLD_MS } from '@/game/guests/benchDoze'
import { BENCH_WAIT } from '@/shops/grill/bar'

/** customers 1..n, each's time to nod off on the bench (s; Infinity: never) */
const times = (n: number, late: boolean) => Array.from({ length: n }, (_, k) => ({ id: k + 1, s: dozesAfter(k + 1, late) }))
const shareOf = (l: { s: number }[]) => l.filter((x) => Number.isFinite(x.s)).length / l.length

feature('候位長凳上等太久的客人會打瞌睡（第 1550 項：「候位長凳有些客人等太久會打瞌睡。」）', () => {
  scenario('不是每個人都會睡，小孩不會', ({ given, then, and }) => {
    const w = { all: [] as { id: number; s: number }[] }
    given('兩千位客人坐上長凳（傍晚）', () => { w.all = times(2000, false) })
    then('會打瞌睡的不到一半', () => {
      expect(shareOf(w.all)).toBeGreaterThan(0.15)
      expect(shareOf(w.all)).toBeLessThan(0.5)
    })
    and('小孩一個都不會', () => {
      const kids = w.all.filter((x) => kindOf(x.id).kind === 'kid')
      expect(kids.length).toBeGreaterThan(10)
      for (const k of kids) expect(k.s).toBe(Infinity)
    })
  })

  scenario('要等夠久才會睡，而且在等不下去離開之前', ({ given, then, and }) => {
    const w = { dozers: [] as number[] }
    given('會打瞌睡的客人', () => { w.dozers = [...times(2000, false), ...times(2000, true)].map((x) => x.s).filter(Number.isFinite) })
    then(`最快也要坐 ${DOZE_SOONEST} 秒`, () => { for (const s of w.dozers) expect(s).toBeGreaterThanOrEqual(DOZE_SOONEST) })
    and(`都在 ${BENCH_WAIT} 秒等不下去之前`, () => { for (const s of w.dozers) expect(s).toBeLessThan(BENCH_WAIT) })
  })

  scenario('深夜比較容易睡，也睡得早', ({ given, then, and }) => {
    const w = { early: [] as { id: number; s: number }[], late: [] as { id: number; s: number }[] }
    given('同樣的客人，傍晚來一次、深夜來一次', () => { w.early = times(2000, false); w.late = times(2000, true) })
    then('深夜會睡的人比較多', () => { expect(shareOf(w.late)).toBeGreaterThan(shareOf(w.early) * 1.3) })
    and('傍晚就會睡的人，深夜睡得更早', () => {
      for (let k = 0; k < w.early.length; k++) if (Number.isFinite(w.early[k].s)) expect(w.late[k].s).toBeLessThan(w.early[k].s)
    })
  })

  scenario('喝過酒的、累了一天的上班族、跑夜車的比較容易睡；學生不太會', ({ then, and }) => {
    then('喝過酒的比沒喝的容易', () => { expect(dozeShare('uncle', true, true)).toBeGreaterThan(dozeShare('uncle', true, false)) })
    and('上班族比高中女生容易', () => { expect(dozeShare('salaryman', false, false)).toBeGreaterThan(dozeShare('schoolgirl', false, false) * 2) })
    and('計程車司機、市場的人也很容易', () => {
      expect(dozeShare('taxiDriver', false, false)).toBeGreaterThan(dozeShare('collegeStudent', false, false))
      expect(dozeShare('marketWorker', false, false)).toBeGreaterThan(dozeShare('collegeStudent', false, false))
    })
    and('小孩怎樣都不會', () => { expect(dozeShare('kid', true, true)).toBe(0) })
  })

  scenario('跟認識的人聊天中不會睡，剛醒來也不會馬上又睡', ({ then, and }) => {
    then('坐夠久、沒在聊天就會睡', () => { expect(napDue(60, 40, 60, false)).toBe(true) })
    and('還沒到時間不會', () => { expect(napDue(30, 40, 60, false)).toBe(false) })
    and('跟旁邊認識的人聊著天不會', () => { expect(napDue(60, 40, 60, true)).toBe(false) })
    and(`剛醒來（不到 ${AWAKE_AGAIN} 秒）不會`, () => { expect(napDue(60, 40, AWAKE_AGAIN - 1, false)).toBe(false) })
  })

  scenario('叫到睡著的人時，先把他叫醒，醒了才上座位；不會因此卡住', ({ given, when, then, and }) => {
    given('7 號客人在長凳上睡著了', () => { BENCH_DOZE.asleep.clear(); BENCH_DOZE.wake.clear(); BENCH_DOZE.asleep.add(7) })
    when('店裡要叫他上座位', () => { expect(wakeFirst(7, 0)).toBe(true) })
    then('先記下要叫醒他（長凳那邊會把他嚇醒）', () => { expect(BENCH_DOZE.wake.has(7)).toBe(true) })
    and('還在醒的時候先不叫', () => { expect(wakeFirst(7, 1000)).toBe(true) })
    and('醒了就叫上座位', () => {
      BENCH_DOZE.asleep.delete(7)
      expect(wakeFirst(7, 1600)).toBe(false)
      expect(BENCH_DOZE.wake.has(7)).toBe(false)
    })
    and(`怎樣都叫不醒，最多等 ${WAKE_HOLD_MS / 1000} 秒就直接叫`, () => {
      BENCH_DOZE.asleep.add(8)
      expect(wakeFirst(8, 0)).toBe(true)
      expect(wakeFirst(8, WAKE_HOLD_MS + 1)).toBe(false)
      expect(BENCH_DOZE.asleep.has(8)).toBe(false)
    })
    and('醒著的人直接叫', () => { expect(wakeFirst(9, 0)).toBe(false) })
  })

  scenario('打瞌睡的樣子：先點頭打盹兩次，之後睡沉；被叫到會嚇醒，自己醒會揉眼睛', ({ then, and }) => {
    then('一開始兩次是打盹（頭慢慢垂下、猛然抬起）', () => {
      expect(dozeClip(0, 5)).toBe('nodOff')
      expect(dozeClip(1, 5)).toBe('nodOff')
    })
    and('之後大多睡沉', () => {
      let deep = 0
      for (let n = 2; n < 102; n++) if (dozeClip(n, 5) === 'nodDeep') deep++
      expect(deep).toBeGreaterThan(50)
    })
    and('坐在長凳上也做得出來，眼睛是閉著的', () => {
      for (const id of ['nodOff', 'nodDeep', 'startle', 'comeTo', 'nudgeL', 'nudgeR'] as const) expect(MOTIONS[id].where).toBe('any')
      expect(MOTIONS.nodDeep.faces?.some((f) => f[2] === 'blink')).toBe(true)
    })
    and('嚇醒、自己醒過來的動作會蓋過打盹', () => {
      expect(MOTIONS.startle.prio).toBeGreaterThan(MOTIONS.nodDeep.prio)
      expect(MOTIONS.comeTo.prio).toBeGreaterThan(MOTIONS.nodDeep.prio)
    })
  })
})
