import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FILL_LATE, WITH_FOOD, bowlsAlone, bowlsBeforeFood, bowlsByServers } from '@/game/kitchen/kitchenCrew'

// (item 1098, the owner's 「我覺得打飯 + 味僧湯，可以交給服務員就好，動線規劃好即可。」)
feature('白飯、味噌湯交給外場：外場在保溫餐檯盛好直接端出去', () => {
  scenario('有外場在店裡時，白飯、味噌湯由外場盛、端，三廚不盛', ({ given, then }) => {
    given('雇了外場，有一位已經進店', (w) => { w.s = { crew: true, ownerServes: false, serversIn: 1 } })
    then('飯湯是外場的', (w) => { expect(bowlsByServers(w.s)).toBe(true) })
  })
  scenario('外場還沒進店（或都下班了）時，照舊由三廚盛', ({ given, then }) => {
    given('雇了外場，還沒有人進店', (w) => { w.s = { crew: true, ownerServes: false, serversIn: 0 } })
    then('飯湯是三廚的', (w) => { expect(bowlsByServers(w.s)).toBe(false) })
  })
  scenario('沒雇外場、老闆自己顧外場時，老闆盛', ({ then, and }) => {
    then('老闆顧外場：飯湯是端菜的人的', () => { expect(bowlsByServers({ crew: true, ownerServes: true, serversIn: 0 })).toBe(true) })
    and('一個員工都沒有：也是端菜的人的', () => { expect(bowlsByServers({ crew: false, ownerServes: false, serversIn: 0 })).toBe(true) })
  })
  scenario('白飯、味噌湯跟這位客人的第一盤一起端，同一個托盤，不先單獨跑一趟（第 1858 項）', ({ given, then, and, but }) => {
    given('客人一坐下就點了白飯和魚，魚還在火上', () => {})
    then('飯湯先不端，等他的魚好了一起端', () => { expect(bowlsAlone(0, true)).toBe(false); expect(bowlsAlone(WITH_FOOD - 1, true)).toBe(false) })
    and('他的魚已經上桌（那時候飯還沒煮好），或他沒點要烤的，就單獨端去', () => { expect(bowlsAlone(0, false)).toBe(true) })
    but(`魚等了 ${WITH_FOOD} 分還沒來，飯湯先端給他`, () => { expect(bowlsAlone(WITH_FOOD, true)).toBe(true); expect(bowlsAlone(-1, true)).toBe(false) })
  })
  scenario('出菜口沒有菜在等時，外場一閒下來就去盛', ({ then }) => {
    then('飯湯剛點就去盛', () => { expect(bowlsBeforeFood(0, -1)).toBe(true) })
  })
  scenario(`菜做好在等時先端菜；飯湯比菜多等 ${FILL_LATE} 分以上才先盛飯湯`, ({ then, and, but }) => {
    then('飯湯等 8 分、菜等 5 分：先端菜', () => { expect(bowlsBeforeFood(8, 5)).toBe(false) })
    and(`飯湯等 ${5 + FILL_LATE} 分、菜等 5 分：先盛飯湯`, () => { expect(bowlsBeforeFood(5 + FILL_LATE, 5)).toBe(true) })
    but('沒有能盛的飯湯時不去', () => { expect(bowlsBeforeFood(-1, 5)).toBe(false) })
  })
})
