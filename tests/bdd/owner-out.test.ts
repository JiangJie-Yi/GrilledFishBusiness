// One of the owner at a time (items 216 and 1836): his own figure at his fire is put away, and shown again, by the job that takes him and lets
// him go, in that same moment (shops/grill/bar's ownerAway, ownerBack, OWNER_OUT); and a job with a round of its own says every frame whether it's
// under way (ownerRound), so he's neither at his fire as well as on it, nor put away for good by one that's gone.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { Vector3 } from 'three'
import { OWNER_OUT, backAlong, ownerAway, ownerBack, ownerFree, ownerRound, pathLength, type OwnerJob } from '@/shops/grill/bar'

/** nobody has him: his own figure at his fire, shown or not (`visible`) */
const atHisFire = (visible = true) => {
  OWNER_OUT.on = false
  OWNER_OUT.by = null
  return (OWNER_OUT.own = { visible })
}

feature('老闆一次只在一個地方（第 216、1836 項）', () => {
  scenario('他離開爐邊去做一件事：爐前的他在同一刻藏起來，回來的同一刻再出現', ({ given, when, then, and }) => {
    given('他在爐前', (w) => { w.own = atHisFire() })
    when('他出去點石燈籠', () => { ownerAway('lantern', true) })
    then('爐前的他馬上不見，沒有兩個', (w) => { expect(w.own.visible).toBe(false) })
    and('別的事這時找不到他', () => { expect(ownerFree('serve')).toBe(false); expect(ownerFree('wash')).toBe(false) })
    when('他回到爐前', () => { ownerAway('lantern', false) })
    then('馬上又在爐前，中間沒有一刻一個都沒有', (w) => { expect(w.own.visible).toBe(true); expect(OWNER_OUT.on).toBe(false) })
  })
  scenario('別的工作說「我沒有找他」，不會讓爐前多出一個他', ({ given, when, then, and }) => {
    given('他出去點石燈籠', (w) => { w.own = atHisFire(); ownerAway('lantern', true) })
    when('外場每一格都說沒有找他', () => { for (let k = 0; k < 5; k++) ownerAway('serve', false) })
    then('爐前還是沒有他', (w) => { expect(w.own.visible).toBe(false); expect(OWNER_OUT.by).toBe('lantern') })
    given('他上樓睡了，誰都沒找他', (w) => { w.own = atHisFire(false) })
    when('外場每一格都說沒有找他', () => { for (let k = 0; k < 5; k++) ownerAway('serve', false) })
    then('也不會把他叫出來', (w) => { expect(w.own.visible).toBe(false) })
  })
  scenario('下午他自己去洗米，走到一半外場的位置重排（熱更新）：他照樣走完那一趟，爐前不會多一個', ({ given, when, then, and }) => {
    given('他去洗米（走三廚的路線）', (w) => { w.own = atHisFire(); ownerAway('plate', true) })
    when('外場重排，外場說沒有找他', () => { ownerAway('serve', false) })
    and('洗米那一趟每一格都說還在走', () => { for (let k = 0; k < 5; k++) ownerRound('plate', true) })
    then('只有在洗米的那一個', (w) => { expect(w.own.visible).toBe(false); expect(OWNER_OUT.by).toBe('plate') })
    when('走完了', () => { ownerAway('plate', false); ownerRound('plate', false) })
    then('他回到爐前', (w) => { expect(w.own.visible).toBe(true); expect(OWNER_OUT.by).toBe(null) })
  })
  scenario('他洗碗洗到一半，店面重新載入、那一趟跟著沒了：他回到爐前，不會整個人不見', ({ given, when, then }) => {
    given('他在水槽洗碗', (w) => { w.own = atHisFire(); ownerAway('wash', true); expect(w.own.visible).toBe(false) })
    when('水槽那邊說沒有人在洗', () => { ownerRound('wash', false) })
    then('他在爐前', (w) => { expect(w.own.visible).toBe(true); expect(OWNER_OUT.on).toBe(false) })
  })
  scenario('他正要走去水槽，門開了：從站著的地方照原路走回去，不會跳', ({ given, when, then, and }) => {
    given('去水槽的路：往前 2 公尺，再左轉 3 公尺', (w) => { w.way = [new Vector3(0, 0, 0), new Vector3(2, 0, 0), new Vector3(2, 0, 3)] })
    when('走了 3 公尺，門開了', (w) => { w.back = backAlong(w.way, 3) })
    then('從那裡轉身，經過同一個彎，回到出發的地方', (w) => { expect(w.back.map((p: Vector3) => [p.x, p.z])).toEqual([[2, 1], [2, 0], [0, 0]]) })
    and('走回去的路跟走過的一樣長', (w) => { expect(pathLength(w.back)).toBeCloseTo(3) })
    and('才剛起步就只是轉個身，走到底也沿原路回來', (w) => {
      expect(pathLength(backAlong(w.way, 0))).toBe(0)
      expect(backAlong(w.way, 5).map((p: Vector3) => [p.x, p.z])).toEqual([[2, 3], [2, 0], [0, 0]])
    })
  })
  scenario('每一趟只認領沒人找的他，也只放掉自己找的他', ({ then, and }) => {
    then('他在外面點石燈籠：洗米說還在走也搶不走，水槽說沒人在洗也放不回來', () => {
      const own = atHisFire()
      ownerAway('lantern', true)
      ownerRound('plate', true)
      ownerRound('wash', false)
      expect(OWNER_OUT.by).toBe('lantern')
      expect(own.visible).toBe(false)
    })
    and('那一趟還在走，他卻被放開了：馬上收回去', () => {
      const own = atHisFire()
      ownerRound('plate', true)
      expect(OWNER_OUT.by).toBe('plate')
      expect(own.visible).toBe(false)
    })
    and('他上樓睡了，誰都沒在找他：不會把他叫出來', () => {
      const own = atHisFire(false)
      ownerRound('plate', false)
      ownerRound('wash', false)
      expect(own.visible).toBe(false)
    })
  })
  scenario('他在外面點石燈籠、或在水槽洗碗時，開店或打烊了：那一趟照樣走完，爐前不會多一個', ({ then }) => {
    then('點燈籠、洗碗都一樣，走完才回爐前', () => {
      for (const job of ['lantern', 'wash'] as const) {
        const own = atHisFire()
        ownerAway(job, true)
        ownerBack()
        expect(own.visible, job).toBe(false)
        expect(OWNER_OUT.by, job).toBe(job)
        ownerAway(job, false)
        expect(own.visible, job).toBe(true)
      }
    })
  })
  scenario('其他的工作（送餐、三廚的事…）開店、打烊那一刻就收掉了：他當場回到爐前，不會整個人不見', ({ then, and }) => {
    then('一個都不漏', () => {
      for (const job of ['serve', 'plate'] satisfies OwnerJob[]) {
        const own = atHisFire()
        ownerAway(job, true)
        ownerBack()
        expect(own.visible, job).toBe(true)
        expect(OWNER_OUT.on, job).toBe(false)
      }
    })
    and('誰都沒找他時，什麼都不變', () => { const own = atHisFire(false); ownerBack(); expect(own.visible).toBe(false) })
  })
})
