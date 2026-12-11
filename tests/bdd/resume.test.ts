import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { RESUME_MAX_AGE, RESUME_VERSION, SAVE_VERSION, keptForResume, keptForSave, resumeFrom, savedFrom } from '@/game/system/resume'

feature('3D 畫面中斷後重新載入，接著原本的進度', () => {
  scenario('畫面中斷那一刻存下的進度，重新載入後接回來', ({ given, when, then }) => {
    given('中斷時的錢、庫存、員工', (w) => {
      w.raw = keptForResume({ ledger: { revenue: 1200 }, stock: { saury: 4 }, hired: { grilledfish: { a: { fatigue: 30 } } } }, 1_000_000)
    })
    when('幾秒後重新載入', (w) => { w.back = resumeFrom(w.raw, 1_000_000 + 5_000) })
    then('進度一樣', (w) => {
      expect(w.back.ledger.revenue).toBe(1200)
      expect(w.back.stock.saury).toBe(4)
      expect(w.back.hired.grilledfish.a.fatigue).toBe(30)
    })
  })

  scenario('一般重新整理（沒有中斷）從頭開始', ({ when, then }) => {
    when('沒有存下任何東西', (w) => { w.back = resumeFrom(null, 1_000_000) })
    then('不接任何進度', (w) => { expect(w.back).toBeNull() })
  })

  scenario('太久以前的中斷不再接回', ({ given, when, then }) => {
    given('十分鐘以前存下的進度', (w) => { w.raw = keptForResume({ stock: { saury: 4 } }, 0) })
    when('現在才重新載入', (w) => { w.back = resumeFrom(w.raw, RESUME_MAX_AGE + 1) })
    then('從頭開始', (w) => { expect(w.back).toBeNull() })
  })

  scenario('舊版本存的或壞掉的資料不接', ({ then, and }) => {
    then('版本不同的不接', () => {
      expect(resumeFrom(JSON.stringify({ v: RESUME_VERSION + 1, at: 0, stock: {} }), 1)).toBeNull()
    })
    and('不是 JSON 的不接', () => { expect(resumeFrom('{oops', 1)).toBeNull() })
  })
})

feature('重新整理不會清掉進度，按「重起爐灶」才從頭開始（第 1480 項）', () => {
  scenario('邊玩邊存的進度，重新整理後照樣接回來', ({ given, when, then }) => {
    given('第 3 天的錢、庫存、員工、時鐘與自動營運', (w) => {
      w.raw = keptForSave({ ledger: { revenue: 25_547 }, stock: { saury: 4 }, hired: { grilledfish: { a: { fatigue: 30 } } }, clock: { day: 3, minute: 21 * 60 + 35 },
        auto: true, served: { today: 12, total: 40 } }, 1_000_000)
    })
    when('重新整理', (w) => { w.back = savedFrom(w.raw) })
    then('進度一樣，連客人數與自動營運都在', (w) => {
      expect(w.back.ledger.revenue).toBe(25_547)
      expect(w.back.stock.saury).toBe(4)
      expect(w.back.hired.grilledfish.a.fatigue).toBe(30)
      expect(w.back.clock).toEqual({ day: 3, minute: 21 * 60 + 35 })
      expect(w.back.auto).toBe(true)
      expect(w.back.served).toEqual({ today: 12, total: 40 })
    })
  })

  scenario('關掉分頁、隔幾天再開，也接著玩（存下的進度沒有期限）', ({ given, when, then }) => {
    given('一週前存下的進度', (w) => { w.raw = keptForSave({ stock: { saury: 4 } }, 0) })
    when('現在才打開', (w) => { w.back = savedFrom(w.raw) })
    then('照樣接回來', (w) => { expect(w.back.stock.saury).toBe(4) })
  })

  scenario('沒有存過（第一次玩，或按了重起爐灶）就是新的一局', ({ when, then }) => {
    when('什麼都沒存', (w) => { w.back = savedFrom(null) })
    then('從第 1 天開始', (w) => { expect(w.back).toBeNull() })
  })

  scenario('形狀不同版本存的、或壞掉的進度不接，從新的一局開始', ({ then, and }) => {
    then('版本不同的不接', () => { expect(savedFrom(JSON.stringify({ v: SAVE_VERSION + 1, at: 0, stock: {} }))).toBeNull() })
    and('沒有存的時間的不接', () => { expect(savedFrom(JSON.stringify({ v: SAVE_VERSION, stock: {} }))).toBeNull() })
    and('不是 JSON 的不接', () => { expect(savedFrom('{oops')).toBeNull() })
  })
})
