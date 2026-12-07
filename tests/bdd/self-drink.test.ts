import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLOSE_AT } from '@/game/world/hours'
import { SIP_AFTER_WORK, SIP_APART, SIP_HOLD, SIP_MOST, SIP_UP, ownerLate, sipAfterWork, sipBeat, sipChoice, sipDue, sipHad, sipLength, sipNight, sipPlanAt, sipTip,
  type SipBeat, type SipPlan } from '@/game/service/selfDrink'
import { daySummary, type DaySummary } from '@/game/money/daySummary'

const DAY = 1440
/** the game's minutes on day `d` at hh:mm */
const at = (d: number, hh: number, mm = 0) => d * DAY + hh * 60 + mm
const all = () => true
const only = (...ids: string[]) => (id: string) => ids.includes(id)

feature('閉店時店裡的人偶爾自己去冰箱拿飲料喝（第 1300 項）', () => {
  scenario('一晚老闆最多喝兩次、員工一次；新的一晚重新算', ({ given, when, then, and }) => {
    let plan: SipPlan
    given('收店後老闆第一次看冰箱：今晚還沒喝過，要等一陣子才會想喝', () => {
      plan = sipPlanAt(undefined, at(3, 5), 0.5)
      expect(plan.had).toBe(0)
      expect(plan.next).toBeGreaterThan(at(3, 5))
      expect(sipDue(plan, 'owner', at(3, 5), -1e9)).toBe(false)
    })
    when('時間到了，喝了一次、又喝了一次', () => {
      expect(sipDue(plan, 'owner', plan.next, -1e9)).toBe(true)
      plan = sipHad(plan, plan.next, 0.5)
      expect(sipDue(plan, 'owner', plan.next, -1e9)).toBe(true)
      plan = sipHad(plan, plan.next, 0.5)
    })
    then('今晚就不會再去了', () => {
      expect(plan.had).toBe(SIP_MOST.owner)
      expect(sipDue(plan, 'owner', plan.next + 600, -1e9)).toBe(false)
    })
    and('員工一晚只一次', () => {
      const p = sipHad(sipPlanAt(undefined, at(3, 14), 0), at(3, 15), 0)
      expect(sipDue(p, 'staff', at(3, 16, 20), -1e9)).toBe(false)
    })
    and('過了收店的 04:30 是新的一晚，又能喝', () => {
      const next = sipPlanAt(plan, at(4, 5), 0)
      expect(next.night).toBe(plan.night + 1)
      expect(next.had).toBe(0)
    })
  })
  scenario('不會一群人同時去：剛有人拿過，別人要隔一段時間', ({ given, then, and }) => {
    let plan: SipPlan
    given('一位員工時間到了', () => { plan = { night: sipNight(at(2, 14)), had: 0, next: at(2, 14), roll: 0 } })
    then('另一個人才剛拿過，先不去', () => { expect(sipDue(plan, 'staff', at(2, 14, 10), at(2, 14))).toBe(false) })
    and(`隔了 ${SIP_APART} 分鐘以上才去`, () => { expect(sipDue(plan, 'staff', at(2, 14) + SIP_APART, at(2, 14))).toBe(true) })
  })
  scenario('一晚從收店（04:30）算到下一次收店', ({ then }) => {
    then('04:29 還是前一晚，04:30 起是新的一晚', () => {
      expect(sipNight(at(5, 4, 29))).toBe(sipNight(at(5, 4, 30)) - 1)
      expect(sipNight(at(5, 4, 30))).toBe(sipNight(at(6, 4, 29)))
      expect(CLOSE_AT).toBe(270)
    })
  })
  scenario('喝什麼：老闆收店後想喝罐裝啤酒，搆不到就喝彈珠汽水，白天喝茶；員工照各人喜歡的', ({ then, and }) => {
    then('收店後到早上十點，老闆最想拿罐裝啤酒；啤酒沒了拿 highball', () => {
      expect(ownerLate(5 * 60)).toBe(true)
      expect(sipChoice('owner', null, true, all)).toBe('beerCan')
      expect(sipChoice('owner', null, true, (id) => id !== 'beerCan')).toBe('highball')
    })
    and('罐裝啤酒與 highball 都在酒櫃最上層、手搆不到：拿彈珠汽水，再沒有就烏龍茶', () => {
      const reach = (id: string) => id !== 'beerCan' && id !== 'highball' && id !== 'chuhai'
      expect(sipChoice('owner', null, true, reach)).toBe('ramune')
      expect(sipChoice('owner', null, true, (id) => reach(id) && id !== 'ramune')).toBe('oolong')
    })
    and('白天老闆喝綠茶', () => {
      expect(ownerLate(13 * 60)).toBe(false)
      expect(sipChoice('owner', null, false, all)).toBe('greenTea')
    })
    and('年輕男生喝可樂、年輕女生喝乳酸蘇打、中年的喝咖啡、老的喝茶', () => {
      expect(sipChoice('staff', { female: false, age: 'young' }, false, all)).toBe('cola')
      expect(sipChoice('staff', { female: true, age: 'young' }, false, all)).toBe('lacticSoda')
      expect(sipChoice('staff', { female: false, age: 'middle' }, false, all)).toBe('blackCoffee')
      expect(sipChoice('staff', { female: true, age: 'middle' }, false, all)).toBe('cafeAuLait')
      expect(sipChoice('staff', { female: true, age: 'old' }, false, all)).toBe('greenTea')
    })
  })
  scenario('員工不喝酒，也不拿要倒進杯子的；冰箱裡什麼都沒有就不去', ({ then, and }) => {
    then('喜歡的都沒了，拿冰箱裡別的不含酒的', () => {
      expect(sipChoice('staff', { female: false, age: 'young' }, false, only('beerCan', 'milk'))).toBe('milk')
    })
    and('只剩酒（罐裝啤酒、清酒、燒酒），員工不拿', () => {
      expect(sipChoice('staff', { female: false, age: 'young' }, true, only('beerCan', 'sake', 'shochu'))).toBeNull()
    })
    and('老闆也不站著對瓶喝清酒、大瓶啤酒', () => {
      expect(sipChoice('owner', null, true, only('sake', 'beer', 'darkBeer'))).toBeNull()
    })
    and('冰箱是空的：誰都不去', () => {
      expect(sipChoice('owner', null, false, () => false)).toBeNull()
    })
  })
  scenario('員工收店做完、下班前才喝，有的晚上喝、有的晚上不喝；一晚只一個員工去', ({ given, then, and }) => {
    let lucky: SipPlan, not: SipPlan
    given('收店後兩位員工各擲一次今晚的骰子', () => {
      lucky = sipPlanAt(undefined, at(4, 4, 40), SIP_AFTER_WORK - 0.01)
      not = sipPlanAt(undefined, at(4, 4, 40), SIP_AFTER_WORK + 0.01)
    })
    then(`擲到 ${SIP_AFTER_WORK} 以下的去拿一瓶，其他的直接回家`, () => {
      expect(sipAfterWork(lucky, -1)).toBe(true)
      expect(sipAfterWork(not, -1)).toBe(false)
    })
    and('今晚已經有員工喝過，其他人就不去了', () => {
      expect(sipAfterWork(lucky, lucky.night)).toBe(false)
    })
    and('喝過的人今晚不會再去', () => {
      expect(sipAfterWork(sipHad(lucky, at(4, 4, 41), 0), -1)).toBe(false)
    })
  })
  scenario('喝的節奏：舉到嘴邊、仰起來喝、放下、歇一下，一口比一口仰得高，最後一口喝乾', ({ given, then, and }) => {
    const b: SipBeat = { i: 0, beat: 'up', k: 0, last: false }
    let n = 0
    given('三口喝完', () => { n = 3 })
    then('一開始是舉到嘴邊，接著仰起來喝', () => {
      expect(sipBeat(0.1, n, b)?.beat).toBe('up')
      expect(sipBeat(SIP_UP + 0.1, n, b)?.beat).toBe('hold')
      expect(b.i).toBe(0)
    })
    and('喝完三口就沒有下一拍了', () => {
      expect(sipBeat(sipLength(n) - 0.01, n, b)?.last).toBe(true)
      expect(sipBeat(sipLength(n) + 0.01, n, b)).toBeNull()
    })
    and('第二口在第一口放下、歇過之後', () => {
      const r = sipBeat(SIP_UP + SIP_HOLD + 0.6 + 2.2 + 0.1, n, b)
      expect(r?.i).toBe(1)
      expect(r?.beat).toBe('up')
    })
    and('一口比一口仰得高，最後一口超過水平（喝乾）', () => {
      expect(sipTip(1, n)).toBeGreaterThan(sipTip(0, n))
      expect(sipTip(2, n)).toBeGreaterThan(Math.PI / 2)
    })
  })
  scenario('自己喝掉的飲料以成本算進食材；店關著、開店前喝的算進當天，不會漏掉', ({ given, then, and }) => {
    let s: DaySummary
    given('開店前老闆喝了一罐（成本 60），開店後收店前員工又喝了一瓶（成本 25）', () => {
      const open = { revenue: 0, food: 60, fuel: 0, wage: 0, selfUse: 60, selfNight: 60 }
      const shut = { revenue: 1000, food: 360, fuel: 0, wage: 0, selfUse: 85, selfNight: 85 }
      s = daySummary(open, shut, [], {})
    })
    then('當天的食材：營業中的 300（含員工那瓶）再加開店前那罐', () => { expect(s.food).toBe(360) })
    and('結算單的「其中店內自用的飲料」兩瓶都算', () => { expect(s.selfUse).toBe(85) })
    and('利潤扣掉了它們', () => { expect(s.profit).toBe(1000 - 360) })
  })
})
