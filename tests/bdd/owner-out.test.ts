// One of the owner at a time (items 216 and 1836): his own figure at his fire is put away, and shown again, by the job that takes him and lets
// him go, in that same moment (shops/grill/bar's ownerAway, ownerBack, OWNER_OUT); and a job with a round of its own says every frame whether it's
// under way (ownerRound), so he's neither at his fire as well as on it, nor put away for good by one that's gone.
import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { Vector3 } from 'three'
import { rightHome } from '@/shops/grill/guestbar/ownerTrip'
import { OWNER_OUT, backAlong, ownerAway, ownerBack, ownerFree, ownerRound, pathLength, rightTo, type OwnerJob } from '@/shops/grill/bar'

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
  scenario('打烊後去擦檯面、關風扇、搬紙箱：從自己的位置出發，也走到自己的位置才換人', ({ given, when, then, and }) => {
    // (item 2046: the kitchen's ways stop at the clear floor before his place, 0.37 short of it)
    given('廚房的路只到他位置前的空地，他的位置在木台上', (w) => { w.way = [new Vector3(4, 0, 3), new Vector3(1, 0, 2), new Vector3(0.37, 0, 0)]; w.place = new Vector3(0, 0.08, 0) })
    when('排好他回家的路', (w) => { w.home = rightHome((w.way as Vector3[]).map((p) => p.clone()), w.place) })
    then('最後一步就是他的位置，踩上木台', (w) => { expect(w.home.at(-1).distanceTo(w.place)).toBeLessThan(1e-9); expect(w.home).toHaveLength(4) })
    and('空地那一點還是地板的高度', (w) => { expect(w.home.at(-2).y).toBe(0) })
    when('路本來就到他的位置', (w) => { w.again = rightHome([new Vector3(1, 0, 2), new Vector3(0.01, 0, 0)], w.place) })
    then('不多走一步，只是站上木台的高度', (w) => { expect(w.again).toHaveLength(2); expect(w.again.at(-1).y).toBe(0.08) })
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
  // (item 1832, found by its review: the charcoal round had no such word each frame, and he'd not have been seen again till the shop shut)
  scenario('他拿火鋏去夾炭，夾到一半店面重新載入（熱更新、3D 畫面掉了再回來）、那一趟跟著沒了：他回到爐前', ({ given, when, then, and }) => {
    given('他在炭箱那邊夾炭', (w) => { w.own = atHisFire(); ownerAway('coal', true); for (let k = 0; k < 5; k++) ownerRound('coal', true); expect(w.own.visible).toBe(false) })
    when('重新載入後的第一格，說沒有人在夾炭', () => { ownerRound('coal', false) })
    then('他在爐前，沒有不見到打烊', (w) => { expect(w.own.visible).toBe(true); expect(OWNER_OUT.on).toBe(false); expect(OWNER_OUT.by).toBe(null) })
    and('別的事又找得到他', () => { expect(ownerFree('serve')).toBe(true); expect(ownerFree('lantern')).toBe(true) })
  })
  scenario('他自己跑一趟的事（洗碗、夾炭、去冷凍庫拿魚、第 2032 項去冰盒拿魚、第 2025 項開店前整理爐子）：店面每一格都說那一趟還在不在', ({ given, then }) => {
    given('店面的程式', (w) => { w.src = readFileSync('src/shops/grill/GuestBar3D.tsx', 'utf8') })
    then('一種都不漏', (w) => {
      const jobs = [...new Set([...(w.src as string).matchAll(/ownerAway\('(\w+)', true\)/g)].map((m) => m[1]))].sort()
      expect(jobs).toEqual(['box', 'coal', 'fish', 'hearth', 'wash'])
      for (const job of jobs) expect(w.src, job).toContain(`ownerRound('${job}', `)
    })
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
  scenario('他洗完碗、洗完米走回爐前：一路走到自己站的地方才換回爐前的他，不會最後一段用跳的', ({ given, when, then, and }) => {
    given('廚房的路只通到料理台的凹槽口，他站的地方還要再往裡 0.4 公尺', (w) => {
      w.way = [new Vector3(3, 0, 1), new Vector3(1, 0, 1), new Vector3(0, 0, 0.4)]
      w.place = new Vector3(0, 0, 0)
    })
    when('他走回去', (w) => { w.home = rightTo(w.way, w.place) })
    then('最後一步走進凹槽，站到自己的位置上', (w) => {
      expect(w.home).toHaveLength(4)
      expect(w.home[3].distanceTo(w.place)).toBe(0)
      expect(pathLength(w.home)).toBeCloseTo(pathLength(w.way) + 0.4)
    })
    and('原來那條路沒有被改到，他站的地方也沒有', (w) => { expect(w.way).toHaveLength(3); w.home[3].x = 9; expect(w.place.x).toBe(0) })
    and('路本來就通到他站的地方，不多走一步', (w) => { expect(rightTo([...w.way, w.place], w.place)).toHaveLength(4) })
    and('一步都不用走（人已經在那裡），也有個終點', (w) => { expect(rightTo([], w.place).map((p: Vector3) => [p.x, p.z])).toEqual([[0, 0]]) })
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
  scenario('他在外面點石燈籠、或在水槽洗碗時打烊了：那一趟照樣走完，爐前不會多一個', ({ then }) => {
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
  scenario('其他的工作（送餐、三廚的事…）打烊那一刻就收掉了：他當場回到爐前，不會整個人不見', ({ then, and }) => {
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
