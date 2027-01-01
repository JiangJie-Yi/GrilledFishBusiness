import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BIN_LOW, BIN_MOST, RICE_KEY, RICE_KEPT, RICE_SACK, SACKS_MOST, bareFor, goOf, heldNow, inBin, inBinPouring, onMat, onMore, pouredIn, readRice, riceText, tippedOut, wantsPour, type RiceHeld } from '@/game/kitchen/riceBin'
import { PACK, SIDE_LOW, SIDE_PAR, STOCK_CAP, capOf, inPacks, roomFor } from '@/game/money/economy'
import { RICE_FULL } from '@/game/kitchen/rice'
import { daySummary } from '@/game/money/daySummary'
import { DRINKS_KEY } from '@/shops/grill/bar'

feature('白米桶：米袋倒進米桶保存，煮飯從桶裡量米（第 1952 項）', () => {
  scenario('庫存、米袋、米桶對得上', ({ given, when, then, and }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('剛進兩袋米，桶子是空的', () => { h = heldNow({ sacks: 0, stock: 0 }, 2 * RICE_SACK, 0) })
    then('兩袋都站在米桶旁邊，桶裡沒有米', () => { expect(h.sacks).toBe(2); expect(inBin(h, 0)).toBe(0) })
    and('桶子空了，要倒一袋', () => { expect(wantsPour(h, 0)).toBe(true) })
    when('剪開一袋倒進去', () => { h = pouredIn(h) })
    then('少一袋，桶裡多一袋的米，庫存沒有變', () => { expect(h.sacks).toBe(1); expect(inBin(h, 0)).toBe(RICE_SACK); expect(h.stock).toBe(2 * RICE_SACK); expect(wantsPour(h, 0)).toBe(false) })
    when(`量一鍋 ${RICE_FULL} 份的米去煮`, () => {})
    then('桶裡少一鍋的米', () => { expect(inBin(h, RICE_FULL)).toBe(RICE_SACK - RICE_FULL) })
    and('那一鍋飯賣掉的時候，桶裡不會再少一次', () => {
      const sold = heldNow(h, h.stock - 5, RICE_FULL - 5)
      expect(inBin(sold, RICE_FULL - 5)).toBe(RICE_SACK - RICE_FULL)
    })
  })
  scenario('桶裡剩一鍋的份量才開下一袋', ({ then, but }) => {
    then(`桶裡剩 ${BIN_LOW} 份：開`, () => { expect(wantsPour({ sacks: 1, stock: RICE_SACK + BIN_LOW }, 0)).toBe(true) })
    but('還有更多、或旁邊沒有米袋：不開', () => {
      expect(wantsPour({ sacks: 1, stock: RICE_SACK + BIN_LOW + 1 }, 0)).toBe(false)
      expect(wantsPour({ sacks: 0, stock: 3 }, 0)).toBe(false)
    })
    then('開的時候倒得下，不會滿出來', () => { expect(BIN_LOW + RICE_SACK).toBeLessThanOrEqual(BIN_MOST) })
  })
  scenario('飯先點了、還沒煮好盛出來：米袋不會自己不見，等人來倒', ({ given, when, then, and, but }) => {
    let h: RiceHeld = { sacks: 0, stock: 0 }
    given('第一天：兩袋米站在旁邊，桶子是空的', () => { h = heldNow({ sacks: 0, stock: 0 }, 2 * RICE_SACK, 0) })
    when('客人先點了三顆飯糰（點的時候就從庫存扣）', () => { h = heldNow(h, h.stock - 3, 0) })
    then('兩袋都還在，桶裡還是空的，該有人來倒了', () => { expect(h.sacks).toBe(2); expect(inBin(h, 0)).toBe(0); expect(wantsPour(h, 0)).toBe(true) })
    when('倒到一半、倒完', () => { expect(inBinPouring(h, 0, 0.5)).toBe(RICE_SACK / 2 - 3) })
    then('倒完那一刻跟倒完以後一樣多，不會跳一下', () => { const all = inBinPouring(h, 0, 1); h = pouredIn(h); expect(inBin(h, 0)).toBe(all); expect(all).toBe(RICE_SACK - 3); expect(h.sacks).toBe(1) })
    and('最後一鍋量走以後，還有人點了飯：旁邊那袋也不會自己進桶', () => {
      const last = heldNow({ sacks: 1, stock: RICE_SACK + RICE_FULL }, RICE_SACK + RICE_FULL - 2, RICE_FULL)
      expect(last.sacks).toBe(1); expect(wantsPour(last, RICE_FULL)).toBe(true)
    })
    but('一整晚一下子過去，沒有人來倒：剩幾袋整的就是幾袋', () => { const n = heldNow({ sacks: 2, stock: 120 }, 95, 0); expect(n.sacks).toBe(1); expect(inBin(n, 0)).toBe(35) })
  })
  scenario('叫米', ({ given, when, then, and }) => {
    let have = 0
    given(`一袋 ${RICE_SACK} 份，跟庫存頁的一袋一樣`, () => { expect(PACK.Onigiri).toBe(RICE_SACK) })
    when('自動補貨，兩袋的量不到就叫一袋', () => { have = SIDE_LOW.Onigiri - 1; expect(SIDE_LOW.Onigiri).toBe(RICE_KEPT) })
    then('叫一袋，放得下', () => {
      const n = Math.min(inPacks('Onigiri', SIDE_PAR.Onigiri - have), roomFor('Onigiri', have))
      expect(n).toBe(RICE_SACK); expect(have + n).toBeLessThanOrEqual(capOf('Onigiri'))
    })
    and('送來的時候桶子旁邊多一袋（同時賣掉幾份也算得對）', () => {
      expect(heldNow({ sacks: 1, stock: 119 }, 119 + RICE_SACK - 3, 0).sacks).toBe(2)
      expect(heldNow({ sacks: 2, stock: 125 }, 125 + RICE_SACK, 0)).toEqual({ sacks: 3, stock: 185 })
    })
    and('別的食材的上限不變', () => { expect(capOf('Saury')).toBe(STOCK_CAP) })
  })
  scenario('第三袋：新到的米等人從儲藏室抱過來，不會自己跑到桶子旁邊，也不會自己進桶裡', ({ given, when, then, and, but }) => {
    let h: RiceHeld = { sacks: 2, stock: 2 * RICE_SACK - 1 }, mat = SACKS_MOST
    given('旁邊兩袋、桶子還是空的，又送來一袋', () => { const was = h; h = heldNow(h, h.stock + RICE_SACK, 0); mat = onMat(mat, was.sacks, h.sacks, false) })
    then('三袋都沒開，旁邊站兩袋，桶子還是空的', () => { expect(h.sacks).toBe(3); expect(mat).toBe(SACKS_MOST); expect(inBin(h, 0)).toBe(0); expect(wantsPour(h, 0)).toBe(true) })
    when('有人抱一袋去倒', () => { const was = h; h = pouredIn(h); mat = onMat(mat, was.sacks, h.sacks, false) })
    then('他拿走的位置空著，新到的那袋不會自己冒出來', () => { expect(h.sacks).toBe(2); expect(mat).toBe(1); expect(onMat(mat, h.sacks, h.sacks, false)).toBe(1); expect(onMat(mat, h.sacks, h.sacks + 1, false)).toBe(1) })
    when('有人從儲藏室抱一袋過來疊上去', () => { mat = onMore(mat, h.sacks) })
    then('旁邊多一袋；放滿了不再疊，沒有的也疊不出來', () => { expect(mat).toBe(2); expect(onMore(mat, 5)).toBe(SACKS_MOST); expect(onMore(1, 1)).toBe(1) })
    but('旁邊一袋都不剩、桶子又要米，一直沒人搬：還是有米可以倒，不會煮不了飯', () => {
      expect(onMat(1, 2, 1, false)).toBe(0); expect(onMat(0, 1, 1, false)).toBe(0); expect(onMat(0, 1, 1, true)).toBe(1); expect(onMat(1, 2, 2, true)).toBe(1)
      expect(bareFor(true, 20 * 60)).toBe(0); expect(bareFor(false, 16 * 60)).toBeLessThan(bareFor(false, 11 * 60))
    })
    and('沒有米袋就一袋都沒有', () => { expect(onMat(1, 1, 0, false)).toBe(0); expect(onMat(-1, 0, 0, false)).toBe(0) })
  })
  scenario('昨晚飯鍋裡沒賣完的飯：今天換煮新的才從庫存扣，不會變回桶裡的米', ({ given, when, then, and, but }) => {
    let h: RiceHeld = { sacks: 1, stock: RICE_SACK + 30 + 14 }, n = 0
    given('收店時桶裡 30 份、飯鍋裡還有 14 份', () => { expect(inBin(h, 14)).toBe(30) })
    when('隔天開店，把昨晚的倒掉', () => { n = tippedOut(14, 23, 24); h = heldNow(h, h.stock - n, 0) })
    then('庫存少 14 份，桶裡還是 30 份，米袋也沒少', () => { expect(n).toBe(14); expect(h).toEqual({ sacks: 1, stock: RICE_SACK + 30 }); expect(inBin(h, 0)).toBe(30) })
    and('倒掉的算進今天的結算單：開店時才倒的，或老闆下午自己先煮、開店前就倒的，都只算一次', () => {
      const none = { revenue: 0, food: 0, fuel: 0, wage: 0 }, threw = { food: 90, tossed: 90, tossedNight: 90 }
      for (const s of [daySummary(none, { ...none, ...threw }, [], {}), daySummary({ ...none, ...threw }, { ...none, ...threw }, [], {})]) { expect(s.food).toBe(90); expect(s.tossed).toBe(90) }
    })
    but('今天才煮的不算昨晚剩的，鍋子空的也沒有東西要倒', () => { expect(tippedOut(14, 24, 24)).toBe(0); expect(tippedOut(0, 23, 24)).toBe(0) })
  })
  scenario('舊的存檔、跳過一個晚上', ({ given, then, and }) => {
    given('舊存檔只記庫存幾份，沒有米桶', () => { expect(readRice(null)).toBeNull(); expect(readRice('{')).toBeNull(); expect(readRice('{"sacks":"a"}')).toBeNull() })
    then('整袋的算米袋，剩下的在桶裡', () => {
      const h = heldNow(null, 110, 0)
      expect(h.sacks).toBe(1); expect(inBin(h, 0)).toBe(50)
      expect(heldNow(null, 45, 0)).toEqual({ sacks: 0, stock: 45 })
      expect(heldNow(null, 0, 0)).toEqual({ sacks: 0, stock: 0 })
    })
    and('沒有人倒米、庫存一下少很多：不會有一袋米憑空還在', () => {
      const h = heldNow({ sacks: 2, stock: 150 }, 70, 10)
      expect(h.sacks).toBe(1); expect(inBin(h, 10)).toBe(0)
      expect(heldNow({ sacks: 2, stock: 150 }, 10, 20)).toEqual({ sacks: 0, stock: 10 })
    })
    and('存起來再讀是同一個樣子，用自己的鍵，不碰飲料庫存', () => {
      expect(readRice(riceText({ sacks: 1, stock: 87 }))).toEqual({ sacks: 1, stock: 87 })
      expect(RICE_KEY).toBe('jgs-rice-1'); expect(RICE_KEY).not.toBe(DRINKS_KEY)
    })
  })
  scenario('用合來說', ({ then }) => {
    then('一袋 5 公斤是 33 合，滿桶 44 合', () => { expect(goOf(RICE_SACK)).toBe(33); expect(goOf(BIN_MOST)).toBe(44); expect(goOf(-3)).toBe(0) })
  })
})
