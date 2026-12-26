import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { Role } from '@/data/staff'
import { EARLY_AFTER, earlyOff } from '@/game/staff/earlyOff'

const FULL: { id: string; role: Role }[] = [{ id: '二廚', role: 'chef' }, { id: '三廚', role: 'sous' }, { id: '外場甲', role: 'server' }, { id: '外場乙', role: 'server' }, { id: '倉儲', role: 'stock' }, { id: '掌櫃', role: 'manager' }]

// (item 1858, the owner's 「精打細算一些」)
feature('自動經營：客人少的晚上，讓人提早下班', () => {
  scenario('冷清了一陣子就一位一位下班，最後留一位廚師、一位外場和顧櫃台的', ({ given, when, then }) => {
    const w = { crew: [...FULL], went: [] as string[] }
    given('晚上十點，六個人在班，店裡只有一兩位客人', () => { w.crew = [...FULL] })
    when('每冷清四十五分鐘看一次', () => { for (;;) { const id = earlyOff({ minute: 22 * 60, quiet: EARLY_AFTER, crew: w.crew }); if (!id) break; w.went.push(id); w.crew = w.crew.filter((x) => x.id !== id) } })
    then('倉儲、第二位外場、三廚先走，其他人留到打烊', () => { expect(w.went).toEqual(['倉儲', '外場乙', '三廚']); expect(w.crew.map((x) => x.id)).toEqual(['二廚', '外場甲', '掌櫃']) })
  })
  scenario('晚餐人潮來之前、才剛冷清下來、沒有二廚的時候不讓人走', ({ then, and }) => {
    then('傍晚六點再冷清也不讓人走', () => { expect(earlyOff({ minute: 18 * 60, quiet: 300, crew: FULL })).toBe(null) })
    and('剛冷清十分鐘不讓人走，過了午夜照樣算晚上', () => {
      expect(earlyOff({ minute: 23 * 60, quiet: 10, crew: FULL })).toBe(null)
      expect(earlyOff({ minute: 90, quiet: EARLY_AFTER, crew: FULL })).toBe('倉儲')
    })
    // (item 1975: shifts of eight hours, the kitchen's two each other's)
    and('兩個人裡先請快下班的那位走，排到收店的留下：不用再請臨時工', () => {
      const crew: { id: string; role: Role; to: number }[] = [{ id: '二廚', role: 'chef', to: 24 * 60 + 30 }, { id: '三廚', role: 'sous', to: 28 * 60 + 30 }, { id: '外場甲', role: 'server', to: 24 * 60 + 30 }, { id: '外場乙', role: 'server', to: 28 * 60 + 30 }]
      expect(earlyOff({ minute: 23 * 60, quiet: EARLY_AFTER, crew })).toBe('外場甲')
      expect(earlyOff({ minute: 23 * 60, quiet: EARLY_AFTER, crew: crew.filter((x) => x.id !== '外場甲') })).toBe('二廚')
    })
    and('廚房只有三廚的時候，三廚留著', () => { expect(earlyOff({ minute: 23 * 60, quiet: 200, crew: [{ id: '三廚', role: 'sous' }, { id: '外場甲', role: 'server' }] })).toBe(null) })
  })
})
