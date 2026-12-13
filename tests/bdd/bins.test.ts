import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bagGoes, bagOut, binOf, binToEmpty, EMPTY_AT, emptyBins, OVER, sortOut, TAKES, toss, wantsEmptying } from '@/game/service/bins'
import { stockerChore } from '@/game/stock/stocker'

// (item 208, the owner's, 2026-11-16: 「垃圾桶及資源回收桶不好看，然後它們也得運作」: the bins by the sink took only the sticks, never
// filled, and nobody ever emptied them; the recycling one took nothing at all)
feature('垃圾桶與資源回收桶（第 208 項）', () => {
  scenario('收下來的東西分類丟', ({ then, and }) => {
    then('竹籤、魚骨、衛生紙丟一般垃圾', () => {
      expect(binOf('stick')).toBe('rubbish')
      expect(binOf('bone')).toBe('rubbish')
      expect(binOf('tissue')).toBe('rubbish')
    })
    and('空瓶、空罐丟資源回收（寶特瓶、鐵鋁罐、玻璃瓶）', () => {
      expect(binOf('can')).toBe('recycle')
      expect(binOf('pet')).toBe('recycle')
      expect(binOf('glass')).toBe('recycle')
    })
  })
  scenario('丟進去就會滿', ({ given, when, then, and }) => {
    given('兩個桶都是空的', (w) => { w.b = emptyBins() })
    when('丟進 3 根竹籤、一副魚骨、一個空罐、一個玻璃瓶', (w) => {
      w.b = toss(toss(toss(toss(w.b, 'stick', 3), 'bone'), 'can'), 'glass')
    })
    then('一般垃圾多了竹籤與魚骨的量', (w) => { expect(w.b.rubbish).toBeCloseTo(TAKES.stick * 3 + TAKES.bone) })
    and('資源回收多了一罐一瓶，也記得是幾罐幾瓶', (w) => {
      expect(w.b.recycle).toBeCloseTo(TAKES.can + TAKES.glass)
      expect(w.b.cans).toBe(1)
      expect(w.b.glass).toBe(1)
    })
    and('一個玻璃瓶佔的位置比寶特瓶大，寶特瓶又比空罐大', () => { expect(TAKES.glass).toBeGreaterThan(TAKES.pet); expect(TAKES.pet).toBeGreaterThan(TAKES.can) })
  })
  scenario('滿了還是丟得進去，但壓到最滿就不再多', ({ given, when, then }) => {
    given('一般垃圾已經到最滿', (w) => { w.b = { ...emptyBins(), rubbish: OVER } })
    when('再丟一副魚骨', (w) => { w.b = toss(w.b, 'bone') })
    then(`還是 ${OVER}`, (w) => { expect(w.b.rubbish).toBe(OVER) })
  })
  scenario('快滿了就要倒，倒完換新袋', ({ given, then, and }) => {
    given(`一般垃圾 ${EMPTY_AT} 滿、資源回收快滿`, (w) => { w.b = { rubbish: EMPTY_AT, recycle: EMPTY_AT + 0.1, food: 0, cans: 10, pet: 3, glass: 6 } })
    then('兩個都要倒，先倒比較滿的資源回收', (w) => {
      expect(wantsEmptying(w.b, 'rubbish')).toBe(true)
      expect(binToEmpty(w.b)).toBe('recycle')
    })
    and('倒掉資源回收：空了、瓶罐數歸零，一般垃圾不動', (w) => {
      const b = bagOut(w.b, 'recycle')
      expect(b.recycle).toBe(0)
      expect(b.cans + b.pet + b.glass).toBe(0)
      expect(b.rubbish).toBe(EMPTY_AT)
    })
    and('都還沒到就不用倒', () => { expect(binToEmpty({ ...emptyBins(), rubbish: EMPTY_AT - 0.01 })).toBeNull() })
  })
  scenario('倉儲看到桶子快滿就去倒', ({ then, and }) => {
    const base = { rolls: { m: 1, f: 1 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [100], seatTaken: () => false, spares: 1 }
    then('一般垃圾快滿：去倒一般垃圾', () => {
      expect(stockerChore({ ...base, bin: 'rubbish' })).toEqual({ kind: 'bin', which: 'rubbish' })
    })
    and('廁所沒紙了先換紙，再倒垃圾', () => {
      expect(stockerChore({ ...base, rolls: { m: 0.1, f: 1 }, bin: 'rubbish' })).toEqual({ kind: 'roll', who: 'm' })
    })
    and('沒有要倒的就照舊', () => { expect(stockerChore({ ...base, bin: null })).toBeNull() })
  })
})

// (item 1178, the owner's, 2026-12-05: 「也要有服務員打掃完，收完桌面候，有垃圾的部份丟到場內垃圾桶。然後到快要滿或者滿了再由倉儲丟到外面。
// (記得分類)」; item 318's 「我發現營業時，有人跑去開員工專用門」 still holds: never by the staff door)
feature('倉儲把垃圾拿到外面，分類丟（第 1178 項）', () => {
  scenario('一般垃圾袋丟門口的子母垃圾桶，資源回收拿去回收桶', ({ then, and }) => {
    then('一般垃圾 → 子母垃圾桶', () => { expect(bagGoes('rubbish')).toBe('dumpster') })
    and('資源回收 → 門口的三個回收桶', () => { expect(bagGoes('recycle')).toBe('recycling') })
    and('哪一袋都不會從員工專用門拿出去，也不再收在水槽下', () => {
      for (const k of ['rubbish', 'recycle'] as const) expect(['dumpster', 'recycling']).toContain(bagGoes(k))
    })
  })
  scenario('資源回收袋到了外面照種類分：寶特瓶、鐵鋁罐、玻璃瓶各丟各的桶', ({ given, when, then, and }) => {
    given('資源回收桶裡丟了 2 個寶特瓶、5 個罐子、3 個玻璃瓶', (w) => {
      w.b = toss(toss(toss(emptyBins(), 'pet', 2), 'can', 5), 'glass', 3)
    })
    when('倉儲把袋子拿到外面分類', (w) => { w.sorted = sortOut(w.b) })
    then('寶特瓶 2 個進寶特瓶桶、罐子 5 個進鐵鋁罐桶、玻璃瓶 3 個進玻璃瓶桶', (w) => {
      expect(w.sorted).toEqual([{ into: 'pet', n: 2 }, { into: 'can', n: 5 }, { into: 'glass', n: 3 }])
    })
    and('沒有的那一種不用去開那個桶', () => {
      expect(sortOut(toss(emptyBins(), 'can', 4))).toEqual([{ into: 'can', n: 4 }])
    })
  })
  scenario('收桌收下來的紙（敷紙、紙盒飲料）丟一般垃圾', ({ then }) => {
    then('敷紙與紙盒是一般垃圾', () => {
      expect(binOf('paper')).toBe('rubbish')
      expect(binOf('pack')).toBe('rubbish')
    })
  })
})

// (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」: a third bin, for what's left on the plates; its bag out on its own)
feature('廚餘桶（第 1553 項）', () => {
  scenario('廚餘桶快滿了先倒它（會臭），再看另外兩個', ({ given, then, and }) => {
    given('三個桶都快滿了', (w) => { w.b = { ...emptyBins(), rubbish: OVER, recycle: OVER, food: EMPTY_AT } })
    then('先倒廚餘', (w) => { expect(binToEmpty(w.b)).toBe('food') })
    and('倒掉廚餘：只有廚餘桶空了', (w) => {
      const b = bagOut(w.b, 'food')
      expect(b.food).toBe(0)
      expect(b.rubbish).toBe(OVER)
      expect(b.recycle).toBe(OVER)
    })
    and('廚餘桶還沒滿就照舊比另外兩個', () => { expect(binToEmpty({ ...emptyBins(), food: EMPTY_AT - 0.01, rubbish: EMPTY_AT })).toBe('rubbish') })
  })
  scenario('廚餘袋另外拿到門口的廚餘回收桶，不跟一般垃圾一起丟', ({ then, and }) => {
    then('廚餘 → 廚餘回收桶', () => { expect(bagGoes('food')).toBe('foodDrum') })
    and('不會進子母垃圾桶', () => { expect(bagGoes('food')).not.toBe(bagGoes('rubbish')) })
  })
})
