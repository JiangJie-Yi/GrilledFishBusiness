import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOSS_LINES, doesLineDue, nextBossLine, type BossNow } from '@/data/bossLines'
import { RICE_SAY_FROM, emptyKama, riceErrandDue, riceKeptAtOpen, riceSayNow, setOn, warmKama } from '@/game/kitchen/rice'
import { OPEN_AT } from '@/game/world/hours'

const at = (h: number, m = 0) => h * 60 + m

feature('老闆說了要洗米，就真的去洗（第 1580 項，店主說的：「那老闆真的要去洗」「就是說的話得對上行動」）', () => {
  // (an afternoon as it is when the rice is his to wash: the shop shut, the cooker empty, nobody washing, rice in the sack, not done today)
  const due = { open: false, kama: emptyKama(), washing: false, inStock: true, doneDay: 3, today: 4, said: false }

  scenario('閉店備料時，電鍋沒在煮、沒人在洗米、米袋有米、今天還沒煮過：輪到老闆去洗米', ({ given, then, and }) => {
    given('下午備料，電鍋空著，米袋有米', (w) => { w.s = due })
    then('是他該去洗米的時候', (w) => { expect(riceErrandDue(w.s as typeof due)).toBe(true) })
    and('昨晚剩下的飯還在保溫也一樣：倒掉，煮今晚的新米', () => { expect(riceErrandDue({ ...due, kama: warmKama() })).toBe(true) })
  })

  scenario('開了店、電鍋正在煮、有人在洗、米袋沒米、今天已經煮過、或已經說過了：不再說、不再去', ({ then }) => {
    then('每一種都不是他該去洗米的時候', () => {
      expect(riceErrandDue({ ...due, open: true })).toBe(false)
      expect(riceErrandDue({ ...due, kama: setOn() })).toBe(false)
      expect(riceErrandDue({ ...due, washing: true })).toBe(false)
      expect(riceErrandDue({ ...due, inStock: false })).toBe(false)
      expect(riceErrandDue({ ...due, doneDay: 4 })).toBe(false)
      expect(riceErrandDue({ ...due, said: true })).toBe(false)
    })
  })

  scenario('開店前一個半小時內才說要洗米：飯在開店前煮好、保溫，不是中午就煮好放著', ({ then, but }) => {
    then('15:00 到開店前都說得出口', () => {
      expect(RICE_SAY_FROM).toBe(OPEN_AT - 90)
      expect(riceSayNow(at(15))).toBe(true)
      expect(riceSayNow(at(16, 29))).toBe(true)
    })
    but('中午、14:59、開店時間到了以後都不說', () => {
      expect(riceSayNow(at(12))).toBe(false)
      expect(riceSayNow(at(14, 59))).toBe(false)
      expect(riceSayNow(OPEN_AT)).toBe(false)
    })
  })

  scenario('開店時，老闆今天下午自己煮的那一鍋留著；不是今天煮的，才倒掉讓三廚開店時重煮', ({ then, but }) => {
    then('今天煮的：留著', () => { expect(riceKeptAtOpen(4, 4)).toBe(true) })
    but('昨天煮的、或從沒煮過：倒掉重煮', () => {
      expect(riceKeptAtOpen(3, 4)).toBe(false)
      expect(riceKeptAtOpen(-1, 1)).toBe(false)
    })
  })

  scenario('「等一下來洗米。」只在輪到他洗米時說，而且一輪到就先說這句', ({ given, then, and, but }) => {
    given('下午備料時段的話裡的「等一下來洗米。」', (w) => { w.k = BOSS_LINES.closedPrep.findIndex((l) => l.zh === '等一下來洗米。') })
    then('這句帶著他說完要去做的事：洗米', (w) => {
      const l = BOSS_LINES.closedPrep[w.k as number]
      expect(l.does).toBe('rice')
      expect(l.when).toContain('riceDue')
    })
    and('還沒輪到他時，怎麼抽都不會說', (w) => {
      for (const now of [{}, { lit: true, food: true, crew: true, lanterns: true }] as BossNow[])
        for (let r = 0; r < 400; r++) expect(nextBossLine('closedPrep', null, r / 400, now)).not.toBe(w.k)
    })
    and('輪到他時，不管抽到什麼，下一句就是它', (w) => {
      for (let r = 0; r < 400; r++) expect(nextBossLine('closedPrep', null, r / 400, { riceDue: true })).toBe(w.k)
    })
    but('剛說過的那句不會馬上又說一次', (w) => {
      expect(nextBossLine('closedPrep', w.k as number, 0.5, { riceDue: true })).not.toBe(w.k)
    })
  })

  scenario('他在翻帳本、滑手機時，輪到洗米也會抬頭說，不等看完（瀏覽器實測：有員工在時他 29 秒裡約 24 秒在翻帳本，那句一直沒輪到）', ({ given, then, and, but }) => {
    given('下午備料時段，輪到他洗米', (w) => { w.now = { riceDue: true, crew: true } as BossNow })
    then('有一句說完要去做事的話等著說：帳本、手機擋不住它', (w) => { expect(doesLineDue('closedPrep', w.now as BossNow)).toBe(true) })
    and('說的就是「等一下來洗米。」', (w) => {
      const i = nextBossLine('closedPrep', null, 0.99, w.now as BossNow)
      expect(BOSS_LINES.closedPrep[i].zh).toBe('等一下來洗米。')
    })
    but('還沒輪到他、或不在備料時段：沒有這種話，照舊等他翻完帳本、放下手機才念', () => {
      expect(doesLineDue('closedPrep', { crew: true })).toBe(false)
      expect(doesLineDue('closedMorning', { riceDue: true })).toBe(false)
      expect(doesLineDue('openEarly', { riceDue: true })).toBe(false)
    })
  })

  scenario('他念的話裡，說自己等一下要去做什麼的，都會真的去做：做不到的改成他看到的、想到的', ({ given, then }) => {
    given('老闆每個時段念的每一句話', (w) => { w.lines = Object.values(BOSS_LINES).flat() })
    then('有「等一下來」「明天再」「記得關」「先喝」這類說要去做的，都帶著要做的事（does）', (w) => {
      const promise = /等一下來|等下來|明天再|再看一次|要拖|再熬|來一杯|來碗|記得關|先多烤|先試烤|先喝|先把手洗|泡一下/
      const said = (w.lines as { zh: string; does?: string }[]).filter((l) => promise.test(l.zh))
      expect(said.map((l) => l.zh)).toEqual(['等一下來洗米。'])
      for (const l of said) expect(l.does).toBeDefined()
    })
  })
})
