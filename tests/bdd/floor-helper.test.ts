import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOWL_RUN, HELP_AFTER, HELP_FILL, HELPER_AFTER, RUNNER_AFTER, SAKE_FIRST, bowlRunGoes, helperJobs, helperOf, sakeOverdue } from '@/game/kitchen/kitchenCrew'

const HOUSE = { id: 'house-chef', role: 'chef' }
const calm = { free: true, serversBusy: true, foodWait: -1, bowlsWait: -1, swampedBowls: false, swampedSake: false, pouredWait: -1 }
feature('廚房有人在空檔幫外場端菜、收盤子（第 845 項是二廚；第 1525 項是三廚；第 1902 項起又是二廚，沒有單等他取料才去）', () => {
  scenario('幫忙的是二廚：有三廚擺盤時隨時出去，自己擺盤時（沒有三廚）收店才出去', ({ given, then, and }) => {
    given('雇了二廚與三廚', (w) => { w.crew = [{ id: 'a', role: 'chef' }, { id: 'b', role: 'sous' }, { id: 'c', role: 'server' }] })
    then('幫忙的是二廚', (w) => { expect(helperOf(w.crew)?.id).toBe('a') })
    and('只雇了三廚時是店裡自己的二廚', () => { expect(helperOf([{ id: 'b', role: 'sous' }, HOUSE])?.id).toBe(HOUSE.id) })
    and('沒有三廚時也是他', () => { expect(helperOf([{ id: 'a', role: 'chef' }])?.id).toBe('a') })
    and('沒有二廚在砧板時沒有人幫忙', () => { expect(helperOf([{ id: 'c', role: 'server' }])).toBeNull() })
  })
  scenario('菜在出餐口等太久、兩位外場都在忙時，幫忙的人把菜端出去', ({ given, when, then, but }) => {
    given('兩位外場都在忙', (w) => { w.s = { ...calm } })
    when(`一盤菜在出餐口等了 ${HELPER_AFTER} 分`, (w) => { w.s.foodWait = HELPER_AFTER })
    then('幫忙的人先去端菜', (w) => { expect(helperJobs(w.s)[0]).toBe('food') })
    but('才等了一下的菜留給外場', (w) => { expect(helperJobs({ ...w.s, foodWait: HELPER_AFTER - 1 })).not.toContain('food') })
  })
  scenario('有外場閒著時，幫忙的人不搶外場的工作', ({ given, then }) => {
    given('一位外場閒著，菜與碗都等很久了', (w) => { w.s = { ...calm, serversBusy: false, foodWait: 30, bowlsWait: 30, pouredWait: 30 } })
    then('幫忙的人留在自己的位子', (w) => { expect(helperJobs(w.s)).toEqual([]) })
  })
  scenario('自己的工作優先：還有自己的事要做時，不出去', ({ given, then }) => {
    given('他還有自己的事，菜也等很久了', (w) => { w.s = { ...calm, free: false, foodWait: 30, swampedBowls: true } })
    then('哪裡都不去', (w) => { expect(helperJobs(w.s)).toEqual([]) })
  })
  scenario('盛飯湯、倒清酒的人忙不過來時，幫忙的人盛飯湯、倒清酒', ({ given, then, and }) => {
    given(`飯湯等了 ${HELP_FILL} 分、清酒超過 ${HELP_AFTER} 分`, (w) => { w.s = { ...calm, serversBusy: false, swampedBowls: true, swampedSake: true, fillWait: HELP_FILL } })
    then('就算外場有空，幫忙的人也盛飯湯', (w) => { expect(helperJobs(w.s)).toContain('fill') })
    and('也倒清酒', (w) => { expect(helperJobs(w.s)).toContain('pour') })
    and('端菜排在最前面，倒清酒排在盛飯湯前面（第 1005 項）', (w) => { expect(helperJobs({ ...w.s, serversBusy: true, foodWait: HELPER_AFTER })).toEqual(['food', 'pour', 'fill']) })
  })
})
feature('收店後做好的外帶有人交出去（第 1004 項，Tester 第 874 列：兩份外帶從 04:37 等到關店）', () => {
  scenario('外帶做好、客人在等，兩位外場都在忙：幫忙的人先拿去交', ({ given, when, then, but }) => {
    given('兩位外場都在忙，出餐口也有菜等著', (w) => { w.s = { ...calm, foodWait: HELPER_AFTER } })
    when(`一份外帶做好等了 ${HELPER_AFTER} 分`, (w) => { w.s.boxWait = HELPER_AFTER })
    then('幫忙的人先去拿外帶（客人站在玄關等）', (w) => { expect(helperJobs(w.s)[0]).toBe('box') })
    but('剛做好的外帶留給外場', (w) => { expect(helperJobs({ ...w.s, boxWait: HELPER_AFTER - 1 })).not.toContain('box') })
  })
  scenario('有外場閒著時，外帶照舊由外場交', ({ then }) => {
    then('幫忙的人不去', () => { expect(helperJobs({ ...calm, serversBusy: false, boxWait: 30 })).not.toContain('box') })
  })
})
feature('清酒不再排在最後（第 1005 項，Tester 第 874 列：三天點 19 份，6 份一直沒人倒）', () => {
  scenario(`清酒等超過 ${SAKE_FIRST} 分就先倒`, ({ given, then, but }) => {
    given(`一壺清酒已經等了 ${SAKE_FIRST} 分`, (w) => { w.waits = [3, SAKE_FIRST] })
    then('算是過久了，三廚先去倒（排在煮飯、盛飯湯、廚房菜前面）', (w) => { expect(sakeOverdue(w.waits)).toBe(true) })
    but('剛點的清酒照原本的先後', () => { expect(sakeOverdue([0, SAKE_FIRST - 1])).toBe(false) })
  })
  scenario('不在座位上的客人的清酒不算', ({ then }) => {
    then('等的時間記成 -1，不會讓三廚跑去倒', () => { expect(sakeOverdue([-1])).toBe(false) })
  })
  scenario('幫忙的人出去時，倒好的清酒等著外場也先端', ({ given, then }) => {
    given('兩位外場都在忙，一壺倒好的清酒等了很久，飯湯也在等', (w) => {
      w.s = { ...calm, pouredWait: HELP_AFTER, swampedBowls: true, swampedSake: true, fillWait: HELP_FILL }
    })
    then('先端倒好的那壺，再倒下一壺，最後盛飯湯', (w) => { expect(helperJobs(w.s)).toEqual(['tokkuri', 'pour', 'fill']) })
  })
})
feature('飯湯等很久時先有人盛（第 1029 項，Tester 第 883 列：等人開始盛 35～59 分，碗是夠的，是沒人有空）', () => {
  scenario('飯湯等得比菜久：幫忙的人先盛飯湯，再端菜', ({ given, when, then }) => {
    given('兩位外場都在忙，三廚忙不過來', (w) => { w.s = { ...calm, swampedBowls: true } })
    when(`一盤菜剛在出餐口等滿 ${HELPER_AFTER} 分，飯湯已經等了 ${HELP_AFTER + 20} 分`, (w) => { w.s.foodWait = HELPER_AFTER; w.s.fillWait = HELP_AFTER + 20 })
    then('先盛飯湯（菜外場遲早會端，飯湯沒有別人盛）', (w) => { expect(helperJobs(w.s)).toEqual(['fill', 'food']) })
  })
  scenario(`菜在出菜口等滿 ${HELP_AFTER} 分：先端菜，再盛飯湯（第 1033 項，Tester 第 886 列：當時幫忙的二廚在菜等 6～8 分時去盛碗，後面幾道烤物晚了）`, ({ given, then }) => {
    given(`菜等了 ${HELP_AFTER} 分，飯湯已經等了 ${HELP_AFTER + 30} 分`, (w) => { w.s = { ...calm, swampedBowls: true, foodWait: HELP_AFTER, fillWait: HELP_AFTER + 30 } })
    then('先端菜（做好的烤魚放著會涼，端出去也快）', (w) => { expect(helperJobs(w.s)).toEqual(['food', 'fill']) })
  })
  scenario('菜等得比飯湯久：照舊先端菜', ({ given, then }) => {
    given(`菜等了 ${HELPER_AFTER + 20} 分，飯湯等了 ${HELP_FILL + 5} 分`, (w) => { w.s = { ...calm, swampedBowls: true, foodWait: HELPER_AFTER + 20, fillWait: HELP_FILL + 5 } })
    then('先端菜', (w) => { expect(helperJobs(w.s)).toEqual(['food', 'fill']) })
  })
  scenario('做好的外帶照舊第一（客人站在玄關等）', ({ given, then }) => {
    given('外帶做好等滿了，飯湯等很久了', (w) => { w.s = { ...calm, boxWait: HELPER_AFTER, swampedBowls: true, fillWait: HELP_AFTER + 40 } })
    then('幫忙的人先拿外帶', (w) => { expect(helperJobs(w.s)[0]).toBe('box') })
  })
  scenario(`三廚盛完一位，還有人等飯湯：直接回電鍋盛下一位，一趟最多 ${BOWL_RUN} 位`, ({ given, then, and, but }) => {
    given('碗放上出菜口，還有人的飯湯盛得了，出菜口有空位，沒有更急的事', (w) => { w.s = { pressing: false, fillable: true, row: true } })
    then('接著盛下一位，不先回位子', (w) => { expect(bowlRunGoes(1, w.s)).toBe(true) })
    and(`盛滿 ${BOWL_RUN} 位就回去看別的事`, (w) => { expect(bowlRunGoes(BOWL_RUN, w.s)).toBe(false) })
    but('爐火要炭、盤子快沒了、廚房菜到時間、清酒等太久：先回去做那件', (w) => { expect(bowlRunGoes(1, { ...w.s, pressing: true })).toBe(false) })
    and('飯還在煮、沒有乾淨的碗，或出菜口沒有空位：回位子', (w) => {
      expect(bowlRunGoes(1, { ...w.s, fillable: false })).toBe(false)
      expect(bowlRunGoes(1, { ...w.s, row: false })).toBe(false)
    })
  })
})
feature('幫忙的人先顧自己的事，飯湯等久了才出去盛（第 1037 項，Tester 第 890 列：當時幫忙的二廚一天出去盛碗 34～47 趟，他的取料穿串等著，烤物晚約 3 分）', () => {
  scenario(`飯湯等不到 ${HELP_FILL} 分：幫忙的人不出去盛`, ({ given, then, but }) => {
    given(`盛飯湯的人忙不過來，飯湯已經等了 ${HELP_FILL - 1} 分`, (w) => { w.s = { ...calm, swampedBowls: true, fillWait: HELP_FILL - 1 } })
    then('還不出去盛', (w) => { expect(helperJobs(w.s)).not.toContain('fill') })
    but(`等滿 ${HELP_FILL} 分就去`, (w) => { expect(helperJobs({ ...w.s, fillWait: HELP_FILL })).toContain('fill') })
  })
})
feature('外場都在忙時，二廚出來收髒盤（第 1902 項：兩位外場忙九成，八個位子常有三到五個擺著髒盤、長凳上三到五人在等，二廚卻閒六成）', () => {
  scenario('吧台有髒盤沒人去收', ({ given, then, and, but }) => {
    given('兩位外場都在忙，兩個位子擺著髒盤，二廚沒有單要取', (w) => { w.s = { ...calm, dirty: 2, seatWait: false } })
    then('他去收', (w) => { expect(helperJobs(w.s)).toEqual(['clear']) })
    and('長凳上有人等位子時，收盤子排在端飯湯前面', (w) => { expect(helperJobs({ ...w.s, seatWait: true, bowlsWait: HELPER_AFTER })).toEqual(['clear', 'bowls']) })
    and('沒有人等位子時，先端飯湯再收', (w) => { expect(helperJobs({ ...w.s, bowlsWait: HELPER_AFTER })).toEqual(['bowls', 'clear']) })
    but('等人拿的外帶、放太久的菜還是最先', (w) => { expect(helperJobs({ ...w.s, seatWait: true, boxWait: HELPER_AFTER, foodWait: HELP_AFTER })).toEqual(['box', 'food', 'clear']) })
    and('有外場閒著，或有單等他取料時，他不去', (w) => {
      expect(helperJobs({ ...w.s, serversBusy: false })).toEqual([])
      expect(helperJobs({ ...w.s, free: false })).toEqual([])
    })
  })
})
feature('廚房手上沒事的人，自己把擺好的菜端出去（第 1525 項：尖峰時外場九成七在忙，三廚卻閒一半，客人起身到盤子收走平均 38 分）', () => {
  scenario(`三廚手上沒事、兩位外場都在忙：菜在出餐口等 ${RUNNER_AFTER} 分就自己端出去`, ({ given, when, then, but }) => {
    given('三廚手上沒事，兩位外場都在忙', (w) => { w.s = { ...calm, after: RUNNER_AFTER } })
    when(`一盤菜在出餐口等了 ${RUNNER_AFTER} 分`, (w) => { w.s.foodWait = RUNNER_AFTER })
    then('他端出去', (w) => { expect(helperJobs(w.s)).toEqual(['food']) })
    but('剛擺好的菜先留給外場', (w) => { expect(helperJobs({ ...w.s, foodWait: RUNNER_AFTER - 1 })).toEqual([]) })
  })
  scenario('出菜口上的飯湯、做好的外帶，外場都在忙時也一樣', ({ given, then, and }) => {
    given(`都等了 ${RUNNER_AFTER} 分，兩位外場都在忙`, (w) => { w.s = { ...calm, after: RUNNER_AFTER } })
    then('出菜口上的飯湯端出去', (w) => { expect(helperJobs({ ...w.s, bowlsWait: RUNNER_AFTER })).toEqual(['bowls']) })
    and('外帶先拿去交（客人站在玄關等）', (w) => { expect(helperJobs({ ...w.s, boxWait: RUNNER_AFTER, foodWait: RUNNER_AFTER })[0]).toBe('box') })
  })
  scenario('有外場閒著、或三廚自己還有事，就不出去', ({ then, and }) => {
    then('有外場閒著：留給外場', () => { expect(helperJobs({ ...calm, after: RUNNER_AFTER, serversBusy: false, foodWait: 30 })).toEqual([]) })
    and('自己還有事（爐火、盤子、煮飯煮湯、清酒、洗串）：先做自己的', () => { expect(helperJobs({ ...calm, after: RUNNER_AFTER, free: false, foodWait: 30 })).toEqual([]) })
  })
  scenario(`二廚當時等 ${HELPER_AFTER} 分才出去，三廚沒有自己的單要顧，等得短一點`, ({ then }) => {
    then('三廚等的時間比二廚短', () => { expect(RUNNER_AFTER).toBeLessThan(HELPER_AFTER) })
  })
})
