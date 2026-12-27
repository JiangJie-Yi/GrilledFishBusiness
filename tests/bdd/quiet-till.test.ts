import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { seeded } from '@/game/staff/hiring'
import { jobLen, jobsOf, lookK, newQuiet, QUIET, quietCount, quietStep, tillHour, squareAt, WIPE_EDGE, wipeAt, type QuietAct, type QuietState, type TillHour } from '@/game/staff/quietTill'
import { countLen } from '@/game/staff/tillPrep'
import { CURRENCIES } from '@/data/currency'

/** a seat's quiet watched `secs` of the game's seconds, a frame every `dt`, its till's hour as `hourAt(t)` says: what it was at each frame,
 * and each small job as it began (when, what) */
function watch(s: QuietState, secs: number, hourAt: (t: number) => TillHour, seat: 'chair' | 'stool' = 'chair', seed = 3, dt = 0.05) {
  const r = seeded(seed), acts: QuietAct[] = [], looks: (string | null)[] = [], began: { t: number; job: QuietAct }[] = []
  let seq = s.seq
  for (let t = 0; t < secs; t += dt) {
    quietStep(s, dt, hourAt(t), jobsOf(seat), r)
    acts.push(s.act)
    looks.push(s.look)
    if (s.seq !== seq) { seq = s.seq; began.push({ t, job: s.act }) }
  }
  return { acts, looks, began }
}
const share = (xs: readonly unknown[], f: (x: unknown) => boolean) => xs.filter(f).length / xs.length

feature('沒有客人時，櫃台的人不瞎忙（第 1654 項：「測到這邊明明沒有客人，有點像在瞎忙，不像真人」）', () => {
  scenario('有正事才是正事：結帳、等著結帳、電話、外帶袋、開店前準備收銀台', ({ then, and }) => {
    then('有人在結帳、遞袋子、講電話、開店前點零錢：在工作', () => { expect(tillHour({ job: true, calls: false, guests: 0 })).toBe('work') })
    and('有人排隊等結帳、電話在響：在工作', () => { expect(tillHour({ job: false, calls: true, guests: 3 })).toBe('work') })
    and('店裡有客人在吃、在等，櫃台沒事：營業中待命', () => { expect(tillHour({ job: false, calls: false, guests: 2 })).toBe('service') })
    and('一個客人都沒有、也沒有外帶：冷清', () => { expect(tillHour({ job: false, calls: false, guests: 0 })).toBe('quiet') })
  })

  scenario('冷清的時候大部分時間坐著不動，小事偶爾一件，不是每幾秒就來一次', ({ given, when, then, and }) => {
    given('一個客人都沒有的收銀台', (w) => { w.s = newQuiet(seeded(1)) })
    when('看兩分鐘（店裡的鐘走兩小時）', (w) => { w.seen = watch(w.s, 120, () => 'quiet') })
    then('八成以上的時間坐著（沒在做小事）', (w) => { expect(share(w.seen.acts, (a) => a === 'rest')).toBeGreaterThan(0.8) })
    and('小事只有一到三件', (w) => { expect(w.seen.began.length).toBeGreaterThanOrEqual(1); expect(w.seen.began.length).toBeLessThanOrEqual(3) })
    and('兩件小事之間至少隔半分鐘', (w) => {
      const b = w.seen.began as { t: number; job: QuietAct }[]
      for (let k = 1; k < b.length; k++) expect(b[k].t - (b[k - 1].t + jobLen(b[k - 1].job as 'wipe' | 'tray' | 'count', 0))).toBeGreaterThanOrEqual(QUIET.gap.quiet[0] - 0.1)
    })
    and('不會連著做同一件', (w) => {
      const b = w.seen.began as { t: number; job: QuietAct }[]
      for (let k = 1; k < b.length; k++) expect(b[k].job).not.toBe(b[k - 1].job)
    })
  })

  scenario('坐著的時候偶爾望一眼門口、時鐘或店裡，一眼一兩秒', ({ given, when, then, and }) => {
    given('冷清的收銀台', (w) => { w.s = newQuiet(seeded(2)) })
    when('看兩分鐘', (w) => { w.seen = watch(w.s, 120, () => 'quiet', 'chair', 7) })
    then('望了好幾眼', (w) => {
      const looks = w.seen.looks as (string | null)[]
      w.n = looks.filter((l, k) => l && looks[k - 1] !== l).length
      expect(w.n).toBeGreaterThanOrEqual(4)
    })
    and('沒人時多半望門口（有沒有人要進來）', (w) => {
      const looks = w.seen.looks as (string | null)[]
      expect(looks.filter((l) => l === 'door').length).toBeGreaterThan(looks.filter((l) => l === 'room').length)
    })
    and('每一眼不超過兩秒半', (w) => {
      let run = 0, most = 0
      for (const l of w.seen.looks as (string | null)[]) { run = l ? run + 1 : 0; most = Math.max(most, run) }
      expect(most * 0.05).toBeLessThanOrEqual(QUIET.lookLen[1] + 0.06)
    })
    and('做小事的時候不東張西望', (w) => { (w.seen.acts as QuietAct[]).forEach((a, k) => { if (a !== 'rest') expect(w.seen.looks[k]).toBeNull() }) })
    and('轉頭是慢慢轉過去、停一下、再轉回來', () => {
      expect(lookK(0, 2)).toBe(0)
      expect(lookK(1, 2)).toBe(1)
      expect(lookK(2, 2)).toBeCloseTo(0, 6)
      expect(lookK(0.1, 2)).toBeLessThan(0.3)
    })
  })

  scenario('有客人在店裡時比較勤快一點，但也不是一直在動', ({ given, when, then, and, but }) => {
    given('店裡有客人在吃', (w) => { w.s = newQuiet(seeded(4)) })
    when('看兩分鐘', (w) => { w.seen = watch(w.s, 120, () => 'service', 'stool', 5) })
    then('小事比冷清的時候多（三到七件）', (w) => { expect(w.seen.began.length).toBeGreaterThanOrEqual(3); expect(w.seen.began.length).toBeLessThanOrEqual(7) })
    and('兩件之間至少隔十五秒', (w) => {
      const b = w.seen.began as { t: number; job: QuietAct }[]
      for (let k = 1; k < b.length; k++) expect(b[k].t - b[k - 1].t).toBeGreaterThanOrEqual(QUIET.gap.service[0])
    })
    and('看平板時點三四下（看點單）', () => {
      const s = newQuiet(seeded(8))
      const r = seeded(8)
      for (let t = 0; t < 200 && s.act !== 'tablet'; t += 0.05) quietStep(s, 0.05, 'service', ['tablet'], r)
      expect(s.act).toBe('tablet')
      expect(s.n).toBeGreaterThanOrEqual(3)
    })
    but('沒客人時看平板只點一兩下就好', () => {
      const s = newQuiet(seeded(8))
      const r = seeded(8)
      for (let t = 0; t < 200 && s.act !== 'tablet'; t += 0.05) quietStep(s, 0.05, 'quiet', ['tablet'], r)
      expect(s.act).toBe('tablet')
      expect(s.n).toBeLessThanOrEqual(2)
    })
  })

  scenario('正在滑手機或跟人聊天時（第 1959 項），輪到的小事先等著；手機一收就先去做', ({ given, when, then, and }) => {
    given('坐在收銀台滑手機的掌櫃', (w) => { w.s = newQuiet(seeded(4)); w.r = seeded(5) })
    when('滑了一分鐘，中間早就輪到一件小事', (w) => { w.busy = false; for (let t = 0; t < 60; t += 0.05) { quietStep(w.s, 0.05, 'service', jobsOf('stool'), w.r, null, true); if (w.s.act !== 'rest') w.busy = true } })
    then('手機沒有被打斷', (w) => { expect(w.busy).toBe(false); expect(w.s.wait).toBeLessThan(0) })
    and('手機收起來，望一眼的時間裡就開始做那件小事', (w) => {
      let t = 0
      while (w.s.act === 'rest' && t < 9) { quietStep(w.s, 0.05, 'service', jobsOf('stool'), w.r); t += 0.05 }
      expect(w.s.act).not.toBe('rest')
      expect(t).toBeLessThanOrEqual(QUIET.lookLen[1] + 0.2)
    })
  })

  scenario('一有正事就放下小事；正事做完先坐定，不會馬上接著忙', ({ given, when, then, and }) => {
    given('正在擦檯面', (w) => {
      w.s = newQuiet(seeded(6))
      const r = seeded(6)
      for (let t = 0; t < 200 && w.s.act === 'rest'; t += 0.05) quietStep(w.s, 0.05, 'quiet', ['wipe'], r)
      expect(w.s.act).toBe('wipe')
    })
    when('客人來結帳', (w) => { quietStep(w.s, 0.05, 'work', ['wipe'], seeded(1)) })
    then('抹布放下，手去結帳', (w) => { expect(w.s.act).toBe('rest'); expect(w.s.look).toBeNull() })
    and('結完帳之後至少坐六秒才做下一件小事', (w) => {
      const seen = watch(w.s, 6, () => 'quiet')
      expect(seen.began.length).toBe(0)
    })
  })

  scenario('兩個人各有各的事：椅子那位擦檯面、數零錢，板凳那位看平板，零錢盤兩位都會擺', ({ then, and }) => {
    then('椅子那位：擦檯面、擺零錢盤、數零錢，不碰平板', () => { expect([...jobsOf('chair')].sort()).toEqual(['count', 'tray', 'wipe']) })
    and('板凳那位：看平板、擺零錢盤，不拿抹布', () => { expect([...jobsOf('stool')].sort()).toEqual(['tablet', 'tray']) })
    and('一位在擺零錢盤時，另一位不會同時去擺', () => {
      const s = newQuiet(seeded(3)), r = seeded(3)
      for (let t = 0; t < 300; t += 0.05) { quietStep(s, 0.05, 'quiet', ['tray', 'tablet'], r, 'tray'); expect(s.act).not.toBe('tray') }
    })
  })

  scenario('數一次零錢：沒有客人時才數，坐著的這段只數一次', ({ given, when, then, and, but }) => {
    given('一個客人都沒有的收銀台，椅子那位坐著', (w) => { w.s = newQuiet(seeded(5)) })
    when('看十分鐘', (w) => { w.seen = watch(w.s, 600, () => 'quiet', 'chair', 5) })
    then('零錢數了一次', (w) => { expect((w.seen.began as { job: QuietAct }[]).filter((b) => b.job === 'count').length).toBe(1) })
    and('數的是鈔票與大的硬幣：按鍵開抽屜、一格一格數、推回去，十秒上下', () => {
      expect(jobLen('count')).toBeGreaterThanOrEqual(8)
      expect(jobLen('count')).toBeLessThanOrEqual(12)
    })
    and('三種幣別數的都是那種錢的三格，都一樣久（第 1978 項）', () => { for (const c of CURRENCIES) expect(countLen(quietCount(c)), c).toBeCloseTo(jobLen('count'), 6) })
    but('店裡有客人時不開抽屜數錢', () => {
      const seen = watch(newQuiet(seeded(5)), 600, () => 'service', 'chair', 5)
      expect(seen.began.filter((b) => b.job === 'count').length).toBe(0)
    })
  })

  scenario('擺零錢盤：手伸過去、先往回帶一下再推正、收回來', ({ given, then, and }) => {
    given('一次擺零錢盤', (w) => { w.at = (t: number) => ({ ...squareAt(t, { reach: 0, nudge: 0 }) }) })
    then('一開始和最後手都在原處', (w) => { expect(w.at(0).reach).toBe(0); expect(w.at(QUIET.tray).reach).toBeCloseTo(0, 6) })
    and('中間手在零錢盤上', (w) => { expect(w.at(QUIET.tray / 2).reach).toBe(1) })
    and('推之前先往回帶一下（預備動作）', (w) => {
      let back = 0, push = 0
      for (let t = 0; t < QUIET.tray; t += 0.01) { const n = w.at(t).nudge; back = Math.min(back, n); push = Math.max(push, n); if (push > 0) expect(back).toBeLessThan(0) }
      expect(back).toBeLessThan(-0.2)
      expect(push).toBeGreaterThan(0.6)
    })
    and('一路都是平順的，沒有一格跳太遠', (w) => {
      let was = w.at(0)
      for (let t = 0.01; t < QUIET.tray; t += 0.01) { const n = w.at(t); expect(Math.abs(n.reach - was.reach)).toBeLessThan(0.05); expect(Math.abs(n.nudge - was.nudge)).toBeLessThan(0.05); was = n }
    })
  })

  scenario('擦一次檯面：抹布放下、擦收銀機前面、往右挪一格再擦、抹布收起來', ({ given, then, and }) => {
    given('擦一次檯面', (w) => { w.at = (t: number) => ({ ...wipeAt(t, { cloth: false, k: 0, along: 0, across: 0 }) }) })
    then('手放下去之前、收起來之後抹布不在檯面上', (w) => { expect(w.at(0.1).cloth).toBe(false); expect(w.at(QUIET.wipe - 0.1).cloth).toBe(false) })
    and('中間抹布都在手下', (w) => { for (let t = WIPE_EDGE + 0.01; t < QUIET.wipe - WIPE_EDGE; t += 0.1) expect(w.at(t).cloth).toBe(true) })
    and('先擦第一格，再平順地挪到第二格', (w) => {
      expect(w.at(WIPE_EDGE + 1).k).toBe(0)
      expect(w.at(QUIET.wipe - WIPE_EDGE - 1).k).toBe(1)
      let was = 0
      for (let t = 0; t < QUIET.wipe; t += 0.02) { const k = w.at(t).k; expect(k).toBeGreaterThanOrEqual(was); expect(k - was).toBeLessThan(0.05); was = k }
    })
    and('每一格左右來回擦', (w) => {
      let lo = 0, hi = 0
      for (let t = WIPE_EDGE; t < WIPE_EDGE + 3; t += 0.02) { const a = w.at(t).along; lo = Math.min(lo, a); hi = Math.max(hi, a) }
      expect(lo).toBeLessThan(-0.9)
      expect(hi).toBeGreaterThan(0.9)
    })
  })
})
