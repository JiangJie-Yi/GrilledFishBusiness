import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HOUR_TOGETHER, afterActs, afterDone, hourCalls, hourOver, nightBond, nightOdds, praysNow, type AfterDone } from '@/game/staff/afterWork'
import { crewOf, hiredAmong, onDutyAmong, type Shift } from '@/game/staff/shifts'

const ids = (l: ReturnType<typeof afterActs>) => l.map((x) => x.act.id)

feature('下班後跟員工相處：住二樓的才有一起度過的時間，男女不同（第 770、796 項）', () => {
  scenario('沒住二樓的員工下班後，只能跟他道聲辛苦了，一天一次', ({ given, then, and }) => {
    let done: AfterDone = {}
    given('一位住外面的男員工，今天還沒道過辛苦', () => { expect(ids(afterActs({ female: false, lives: false, bond: 60 }, done, 5))).toEqual(['thanks']) })
    then('可以道聲辛苦了', () => { expect(afterActs({ female: false, lives: false, bond: 60 }, done, 5)[0].why).toBeNull() })
    and('道過之後今天就不行了，明天又可以', () => {
      done = afterDone(done, 'thanks', 5)
      expect(afterActs({ female: false, lives: false, bond: 60 }, done, 5)[0].why).toBe('done')
      expect(afterActs({ female: false, lives: false, bond: 60 }, done, 6)[0].why).toBeNull()
    })
  })
  scenario('住二樓的男員工跟女員工，能一起做的事不一樣', ({ then, and }) => {
    then('男的：喝一杯、下將棋、聽棒球', () => {
      expect(ids(afterActs({ female: false, lives: true, bond: 60 }, {}, 5))).toEqual(['thanks', 'beer', 'shogi', 'radio'])
    })
    and('女的：喝杯茶、請吃宵夜、聊家鄉', () => {
      expect(ids(afterActs({ female: true, lives: true, bond: 60 }, {}, 5))).toEqual(['thanks', 'tea', 'latebite', 'hometown'])
    })
  })
  scenario('一起度過的時間一晚一次，跟道辛苦分開算；感情還不夠的事要等熟一點', ({ given, then, and }) => {
    let done: AfterDone = {}
    given('一位住二樓、好感 40 的女員工', () => {
      const l = afterActs({ female: true, lives: true, bond: 40 }, done, 9)
      expect(l.find((x) => x.act.id === 'hometown')?.why).toBe('bond')
      expect(l.find((x) => x.act.id === 'tea')?.why).toBeNull()
    })
    then('陪她喝過茶，今晚其他一起的事都不行了，道辛苦還可以', () => {
      done = afterDone(done, 'tea', 9)
      const l = afterActs({ female: true, lives: true, bond: 40 }, done, 9)
      expect(l.filter((x) => x.act.dorm).every((x) => x.why === 'done')).toBe(true)
      expect(l.find((x) => x.act.id === 'thanks')?.why).toBeNull()
    })
    and('隔天晚上又可以', () => {
      expect(afterActs({ female: true, lives: true, bond: 40 }, done, 10).find((x) => x.act.id === 'tea')?.why).toBeNull()
    })
  })
  scenario('住二樓的人有時候晚上會自己來找老闆，越熟越常，住外面的不會', ({ then, and }) => {
    then('一百個晚上裡，好感 90 的比好感 20 的常來', () => {
      const n = (bond: number) => Array.from({ length: 400 }, (_, d) => nightBond({ id: 'staff-7', female: true, lives: true, bond }, d)).filter(Boolean).length
      expect(n(90)).toBeGreaterThan(n(20))
      expect(n(20) / 400).toBeGreaterThan(nightOdds(20) * 0.5)
    })
    and('來的時候加的好感是自己去找的一半，而且是自己會做的事', () => {
      for (let d = 0; d < 200; d++) {
        const b = nightBond({ id: 'staff-3', female: false, lives: true, bond: 80 }, d)
        if (!b) continue
        expect(['shogi', 'radio']).toContain(b.act.id)
        expect(b.bond).toBe(Math.max(1, Math.round(b.act.bond / 2)))
      }
    })
    and('住外面的從來不會', () => {
      expect(Array.from({ length: 200 }, (_, d) => nightBond({ id: 'staff-9', female: true, lives: false, bond: 100 }, d)).some(Boolean)).toBe(false)
    })
  })

  scenario('一起度過的時間是一小時，跨過午夜也算得對（第 770 項）', ({ then, and }) => {
    then('坐下後未滿一小時都還沒結束，滿一小時就結束', () => {
      expect(HOUR_TOGETHER).toBe(60)
      expect(hourOver(13 * 60, 13 * 60 + 59)).toBe(false)
      expect(hourOver(13 * 60, 14 * 60)).toBe(true)
    })
    and('半夜十一點半坐下，零點半結束，不會因為換日就算成很久以前', () => {
      expect(hourOver(23 * 60 + 30, 10)).toBe(false)
      expect(hourOver(23 * 60 + 30, 30)).toBe(true)
    })
    and('還沒坐下（沒有開始的時刻）就不算結束', () => { expect(hourOver(-1, 600)).toBe(false) })
  })
  scenario('老闆一晚只陪一個人：已經跟別人約了，其他住二樓的今晚就不能再約，道辛苦照樣可以（第 770 項）', ({ given, then, and }) => {
    let acts: ReturnType<typeof afterActs> = []
    given('老闆今晚已經約了另一位', () => { acts = afterActs({ female: true, lives: true, bond: 80 }, {}, 12, true) })
    then('喝茶、宵夜、聊家鄉都說「已經約了」', () => {
      for (const a of acts.filter((x) => x.act.dorm)) expect(a.why).toBe('busy')
    })
    and('道聲辛苦了照樣可以', () => { expect(acts.find((x) => x.act.id === 'thanks')?.why).toBeNull() })
  })
})

feature('住二樓、今天輪休的員工，老闆一樣叫得出名字、點了有下班後的選項（第 1164 項，店主「沒得選，有BUG」）', () => {
  scenario('輪休的那天她不在今天的班表上，但還是雇用的人：名字照樣有，下班後的事照樣能做', ({ given, when, then, and }) => {
    const people = [{ id: 'cook', role: 'chef' }, { id: 'hana', role: 'server' }, { id: 'till', role: 'cashier' }]
    const hired: Record<string, { shift: Shift; lives?: boolean }> = { cook: { shift: 'A' }, hana: { shift: 'B', lives: true }, till: { shift: 'both' } }
    const day = 7
    given('二廚上 A 班，住二樓的外場上 B 班，收銀兩班都上；還有一位沒雇用的應徵者', () => {
      people.push({ id: 'walkin', role: 'server' })
      expect(crewOf(day)).toBe('A')
    })
    when('今天是 A 班的營業日', () => { expect(onDutyAmong(people, hired, day).map((w) => w.id)).toEqual(['cook', 'till']) })
    then('雇用的三位都算（叫得出名字、點了找得到人），沒雇用的不算', () => {
      expect(hiredAmong(people, hired).map((w) => w.id)).toEqual(['cook', 'hana', 'till'])
    })
    and('住二樓的外場今天輪休，點她有辛苦了、喝杯茶、請吃宵夜，聊家鄉要再熟一點', () => {
      const acts = afterActs({ female: true, lives: !!hired.hana.lives, bond: 20 }, {}, day)
      expect(acts.filter((x) => x.why === null).map((x) => x.act.id)).toEqual(['thanks', 'tea', 'latebite'])
      expect(acts.find((x) => x.act.id === 'hometown')?.why).toBe('bond')
    })
    and('隔天輪到 B 班，她在今天的班表上了', () => { expect(onDutyAmong(people, hired, day + 1).map((w) => w.id)).toEqual(['hana', 'till']) })
  })
})

feature('按下喝一杯，老闆就來陪：不先去拜拜、不先去睡（第 1607 項，店主「怎我剛剛按下喝一杯，老闆下來卻是拜拜?」）', () => {
  scenario('約好的那一刻老闆不在火邊（在樓上洗澡、走去睡、去拜拜、睡著了），就跟玩家叫他一樣回火邊；本來就在火邊的不用叫', ({ given, when, then, and }) => {
    given('今晚還沒約，老闆在樓上洗澡：不叫他', () => { expect(hourCalls(false, false, false)).toBe(false) })
    when('剛按下喝一杯，老闆在樓上洗澡：叫他回火邊', () => { expect(hourCalls(true, false, false)).toBe(true) })
    then('叫過了，下一刻不再叫（回來的路上不會一直被叫住）', () => { expect(hourCalls(true, true, false)).toBe(false) })
    and('按下喝一杯時老闆本來就在火邊：不用叫，他就留在那裡等', () => { expect(hourCalls(true, false, true)).toBe(false) })
  })
  scenario('有人等著一起喝一杯時，早上起身與睡前的拜拜都先不去；喝完了還該拜，再去拜', ({ given, then, and }) => {
    given('早上該去拜了，可是約好的一小時還沒過：先不拜，先到火邊', () => { expect(praysNow(true, true)).toBe(false) })
    then('一小時過了，還該拜：去拜', () => { expect(praysNow(true, false)).toBe(true) })
    and('本來就不是該拜的時候：約不約都不拜', () => { expect(praysNow(false, false)).toBe(false); expect(praysNow(false, true)).toBe(false) })
  })
})
