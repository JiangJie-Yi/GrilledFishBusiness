// One of the owner at a time (items 216 and 1836): his own figure at his fire is put away, and shown again, by the job that takes him and lets
// him go, in that same moment (shops/grill/bar's ownerAway, ownerBack, OWNER_OUT).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OWNER_OUT, ownerAway, ownerBack, ownerFree, type OwnerJob } from '@/shops/grill/bar'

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
  scenario('他在外面點石燈籠、或在水槽洗碗時，店裡請了人、辭了人、或打烊了：那一趟照樣走完，爐前不會多一個', ({ then }) => {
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
  scenario('其他的工作（送餐、三廚的事…）那時就收掉了：他當場回到爐前，不會整個人不見', ({ then, and }) => {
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
