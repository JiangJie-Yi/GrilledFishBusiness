import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { UP_FUTONS, livingUpstairs, sleepsUpstairs, upFutonOf } from '@/game/staff/bossBedUp'

feature('老闆累了睡哪裡：二樓有空的棉被就上樓睡，二樓睡滿兩人才在一樓打地鋪（第 1557 項，店主說的）', () => {
  scenario('二樓沒有人住：老闆上樓，睡第一床', ({ given, then }) => {
    let living = -1
    given('二樓住了 0 人', () => { living = 0 })
    then('老闆上樓睡，睡第一床', () => {
      expect(sleepsUpstairs(living)).toBe(true)
      expect(upFutonOf(living)).toBe(0)
    })
  })

  scenario('二樓住了一人：老闆上樓，睡空著的第二床', ({ given, then }) => {
    let living = -1
    given('二樓住了 1 人（睡第一床）', () => { living = 1 })
    then('老闆上樓睡第二床', () => {
      expect(sleepsUpstairs(living)).toBe(true)
      expect(upFutonOf(living)).toBe(1)
    })
  })

  scenario('二樓睡滿兩人：老闆才下樓，在一樓打地鋪', ({ given, then }) => {
    let living = -1
    given('二樓住了 2 人，兩床都有人睡', () => { living = UP_FUTONS })
    then('老闆不上樓，沒有他的床', () => {
      expect(sleepsUpstairs(living)).toBe(false)
      expect(upFutonOf(living)).toBe(-1)
    })
  })

  scenario('沒有員工住二樓時，店裡自己的二廚住樓上：老闆睡第二床', ({ given, then }) => {
    let lodgers = -1
    given('雇的員工沒有人住二樓', () => { lodgers = 0 })
    then('樓上睡一人（店裡自己的二廚），老闆上樓睡第二床', () => {
      expect(livingUpstairs(lodgers)).toBe(1)
      expect(upFutonOf(livingUpstairs(lodgers))).toBe(1)
    })
  })

  scenario('住二樓的員工兩人以上：兩床都有人，老闆下樓睡', ({ given, then }) => {
    for (const n of [2, 3]) {
      let lodgers = -1
      given(`雇的員工 ${n} 人住二樓`, () => { lodgers = n })
      then('樓上睡滿兩人，老闆沒有床，下樓打地鋪', () => {
        expect(livingUpstairs(lodgers)).toBe(2)
        expect(sleepsUpstairs(livingUpstairs(lodgers))).toBe(false)
      })
    }
  })

  scenario('二樓只有兩床棉被', ({ then }) => {
    then('床數是 2，住的人再多也沒有第三床給老闆', () => {
      expect(UP_FUTONS).toBe(2)
      expect(upFutonOf(3)).toBe(-1)
    })
  })
})
