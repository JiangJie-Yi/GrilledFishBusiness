// (item 2032, the owner's 「拿來當高級料理賣(當日限定)」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KINDS, kindOf } from '@/data/guests'
import { MENU_MAX } from '@/data/recipes'
import { SPECIAL_FISH } from '@/data/specialFish'
import { counted, isSpecialEntry, putUp, readSpecial, sold, soldOut, SPECIAL_PULL, specialEntry, specialPull, takenDown, WOULD } from '@/game/kitchen/daySpecial'

const FISH = { id: 'Sakuradai', kg: 1.9 }

feature('當日限定：開店前寫上牆，賣完畫線，打烊撤下（第 2032 項）', () => {
  scenario('只能在開店前掛上去', ({ given, when, then, and }) => {
    given('冰盒裡一尾 1.9 公斤的櫻鯛', (w) => { w.fish = FISH })
    when('店還沒開，寫上短冊', (w) => { w.s = putUp(w.fish, 100, false) })
    then('限定四份，一份的價錢是櫻鯛的價錢', (w) => { expect(w.s).toEqual({ id: 'Sakuradai', kg: 1.9, day: 100, n: 4, left: 4, price: SPECIAL_FISH.Sakuradai.price }) })
    and('營業中掛不上去；沒有魚、普通的魚也掛不上去', (w) => {
      expect(putUp(w.fish, 100, true)).toBeNull()
      expect(putUp(null, 100, false)).toBeNull()
      expect(putUp({ id: 'Aji', kg: 1 }, 100, false)).toBeNull()
    })
  })

  scenario('它是菜單外的一道菜：不占四十道，一道一條魚，照牠最好的調味', ({ given, then, and }) => {
    given('掛著一尾天然鰻', (w) => { w.s = putUp({ id: 'Unagi', kg: 0.9 }, 100, false); w.e = specialEntry(w.s, 'grilledfish') })
    then('菜名是蒲燒天然鰻，刷醬', (w) => { expect(w.e.name).toBe('蒲燒天然鰻'); expect(w.e.ja).toBe('天然うなぎの蒲焼き'); expect(w.e.parts).toHaveLength(1); expect(w.e.parts[0]).toMatchObject({ id: 'Unagi', dabs: ['soy', 'soy'] }) })
    and('看得出不是平常的菜，菜單的四十道照樣有位子', (w) => { expect(isSpecialEntry(w.e)).toBe(true); expect(isSpecialEntry({ key: 'Aji:salt' })).toBe(false); expect(MENU_MAX).toBe(40) })
  })

  scenario('荷包深的客人才點，一人一份', ({ given, then, and }) => {
    given('來過的一萬個客人', (w) => { w.ids = Array.from({ length: 10000 }, (_, i) => i + 1) })
    then('大約一成上下的人會點；同一個人同一天問幾次都一樣', (w) => {
      const n = w.ids.filter((id: number) => specialPull(id, kindOf(id).kind, 100, false) > 0).length / w.ids.length
      expect(n).toBeGreaterThan(0.05); expect(n).toBeLessThan(0.14)
      expect(specialPull(7, 'salaryman', 100, false)).toBe(specialPull(7, 'salaryman', 100, false))
    })
    and('小孩、拿零用錢的學生、和尚不點', () => {
      for (const k of ['kid', 'kidGirl', 'schoolboy', 'schoolgirl', 'collegeStudent', 'monk'] as const) for (let id = 0; id < 300; id++) expect(specialPull(id, k, 100, false)).toBe(0)
    })
    and('想點的人一定先點它；點過一份就不再點', () => {
      const id = Array.from({ length: 200 }, (_, i) => i).find((i) => specialPull(i, 'foreignTourist', 100, false))!
      expect(specialPull(id, 'foreignTourist', 100, false)).toBe(SPECIAL_PULL)
      expect(specialPull(id, 'foreignTourist', 100, true)).toBe(0)
    })
    and('今天出來犒賞自己的（第 2024 項的荷包）更可能點', () => {
      const many = (occasion: boolean) => Array.from({ length: 4000 }, (_, i) => i).filter((i) => specialPull(i, 'salaryman', 100, false, occasion)).length
      expect(many(true)).toBeGreaterThan(many(false) * 1.6)
    })
    and('會點的都是遊戲裡真的有的客人', () => { for (const k of Object.keys(WOULD)) expect(KINDS.some((x) => x.kind === k), k).toBe(true) })
  })

  scenario('賣完畫線「完售」，不會賣出沒有的', ({ given, when, then, and }) => {
    given('限定四份', (w) => { w.s = putUp(FISH, 100, false) })
    when('賣出四份', (w) => { for (let i = 0; i < 4; i++) w.s = sold(w.s) })
    then('完售，再點也沒有了', (w) => { expect(soldOut(w.s)).toBe(true); expect(sold(w.s)).toBe(w.s); expect(w.s.left).toBe(0) })
    and('照庫存數：烤壞了、客人走了退回來的一份還能賣', (w) => {
      const back = counted(w.s, 1)
      expect(back.left).toBe(1); expect(soldOut(back)).toBe(false)
      expect(counted(back, 1)).toBe(back)
      expect(counted(back, 99).left).toBe(4)
    })
  })

  scenario('打烊就撤下，剩的當員工餐，不會留到明天', ({ given, then, and }) => {
    given('限定四份，賣了一份', (w) => { w.s = sold(putUp(FISH, 100, false)!) })
    then('撤下，三份給員工', (w) => { expect(takenDown(w.s)).toEqual({ special: null, crew: 3 }) })
    and('沒掛就沒有東西', () => { expect(takenDown(null)).toEqual({ special: null, crew: 0 }) })
    and('存檔讀回來：當天的還掛著；隔天的、看不懂的都撤下了', (w) => {
      const kept = JSON.parse(JSON.stringify(w.s))
      expect(readSpecial(kept, 100)).toEqual(w.s)
      for (const x of [readSpecial(kept, 101), readSpecial(null, 100), readSpecial({ ...kept, left: 'x' }, 100), readSpecial({ ...kept, id: 'Aji' }, 100)]) expect(x).toBeNull()
    })
  })
})
