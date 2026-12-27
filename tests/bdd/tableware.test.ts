import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PER_CABINET, TABLEWARE, TRAYS, enoughFor, tablewareList, traysAt } from '@/game/service/tableware'
import { ROLES } from '@/data/staff'
import { SOUP_BOWLS } from '@/game/kitchen/soup'
import { GRILL_SEATS } from '@/shops/grill/bar'

feature('碗盤櫃裡的碗、筷子、湯匙：數量成比例', () => {
  scenario('吧台 10 個座位，每位三套（使用中、在洗、備用；第 1965 項）', ({ then, and }) => {
    then('飯碗、湯碗各 30 個，湯匙跟湯碗一樣多', () => {
      expect(TABLEWARE.riceBowls).toBe(30)
      expect(TABLEWARE.soupBowls).toBe(30)
      expect(TABLEWARE.spoons).toBe(TABLEWARE.soupBowls)
    })
    and(`湯碗夠裝兩鍋味噌湯（每鍋 ${SOUP_BOWLS} 碗）`, () => { expect(TABLEWARE.soupBowls).toBeGreaterThanOrEqual(SOUP_BOWLS * 2) })
    and('筷子是碗的 2.5 倍以上（外帶也要附）', () => { expect(TABLEWARE.chopsticks).toBeGreaterThanOrEqual(TABLEWARE.soupBowls * 2.5) })
    and('店裡的座位夠用', () => { expect(GRILL_SEATS).toHaveLength(10); expect(enoughFor(GRILL_SEATS.length)).toBe(true) })
    and('座位多到 11 個就不夠了', () => { expect(enoughFor(11)).toBe(false) })
  })
  scenario('兩個碗盤櫃各放一半', ({ then }) => {
    then('每櫃：飯碗 15、湯碗 15、湯匙 15、筷子 40 雙', () => {
      expect(PER_CABINET).toEqual({ riceBowls: 15, soupBowls: 15, spoons: 15, chopsticks: 40 })
    })
  })
  scenario('外場用托盤端菜、收盤，托盤也算在餐具裡', ({ then, and }) => {
    then(`店裡有 ${TRAYS} 個托盤`, () => { expect(TRAYS).toBe(4) })
    and('兩位外場上班時各拿一個，出餐口剩兩個', () => { expect(traysAt(2)).toEqual({ hands: 2, pass: 2 }) })
    and('沒人上班時都放在出餐口', () => { expect(traysAt(0)).toEqual({ hands: 0, pass: TRAYS }) })
    and('外場最多兩位，托盤一定夠，沒有人要等托盤', () => {
      const most = ROLES.grilledfish.find((r) => r.role === 'server')!.max
      expect(traysAt(most).pass).toBeGreaterThan(0)
    })
    and('餐具清單裡有托盤、方形鐵盤與夾子', () => {
      expect(tablewareList(GRILL_SEATS.length).map((w) => w.id)).toEqual(expect.arrayContaining(['trays', 'kakubat', 'tongs']))
    })
  })
})
