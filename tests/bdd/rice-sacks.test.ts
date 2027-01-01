import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { RICE_KINDS } from '@/data/rice'
import { emptyKama, takeRice, warmKama } from '@/game/kitchen/rice'
import { LYING_MOST, RICE_SACK } from '@/game/kitchen/riceBin'
import { bagsHold, gramsOf, mainRice, pure, RICE_LEAST, riceGood, riceIn, suits } from '@/game/kitchen/riceKinds'
import { newSackOpen, OPEN_AT, OPEN_CREW_S, OPEN_HEARD, OPEN_S, sackOpenAt, type SackOpen } from '@/game/kitchen/sackOpen'
import { boxesLeft, carryIn, coming, place, withComing, type Orders } from '@/game/stock/deliveries'
import { ONIGIRI_TRAY, RICE, SUPPLIES } from '@/shops/grill/bar'
import { heightOn, lowOf, riceDown, SACK } from '@/shops/grill/dining/riceSackShape'
import { ballInCase, ballsFromCase, dishUp, riceDoes, riceWord } from '@/shops/grill/kitchen/riceServed'
import { bagHas, binMix, claimsSack, leavesBin, nextBag, opensSack, potIn, potOn, measured, pourRuns, RICE_BIN, riceInBin, riceNow, riceTick, riceWhere, sackBusy, sackDown, sackIn, sacksIn, sackToOpen, setUsual, sackNext, slidesSack, takesBin, takesSack, bringsSack, laysSack, sackWaits } from '@/shops/grill/kitchen/riceStore'

const at = (day: number, h: number, m = 0) => day * 1440 + h * 60 + m
const through = (f: (k: number, o: SackOpen) => void, n = 400) => { for (let i = 0; i <= n; i++) f(i / n, sackOpenAt(i / n)) }

feature('打開一袋米（第 2021 項，店主：「可以通過觸發來打開米袋」）', () => {
  scenario('抽線、撐開、捲邊：一秒半，有預備、有餘勢', ({ then, and }) => {
    then('一開始是橫放、縫著的；最後是站著、袋口捲下來一圈、木升插在米裡', () => {
      expect(sackOpenAt(0)).toEqual(newSackOpen())
      const end = sackOpenAt(1)
      expect(end).toMatchObject({ to: 1, lift: 0, up: 1, pulled: 1, open: 1, rolled: 1, cup: 1 }); expect(end.squash).toBeCloseTo(0, 6)
    })
    and('先被壓一下才起來，落地再彈一下；捲邊先過頭一點再回來', () => {
      let give = 0, over = 0, land = 0
      through((k, o) => { if (k < OPEN_AT.up) { give = Math.max(give, o.squash); expect(o.to).toBe(0) } if (k > OPEN_AT.there) land = Math.max(land, Math.abs(o.squash)); over = Math.max(over, o.rolled) })
      expect(give).toBeGreaterThan(0.3); expect(land).toBeGreaterThan(0.1); expect(over).toBeGreaterThan(1.03); expect(over).toBeLessThan(1.25)
    })
    and('順序對：站好了才抽線，線抽掉才撐開，撐開才捲', () => {
      through((_, o) => { if (o.pulled > 0) expect(o.up).toBeGreaterThan(0.98); if (o.open > 0.05) expect(o.pulled).toBeGreaterThan(0.6); if (o.rolled > 0.2) expect(o.open).toBeGreaterThan(0.4); if (o.cup > 0) expect(o.rolled).toBeGreaterThan(0.8) })
    })
    and('一格一格看，沒有哪裡跳一下（60 格一秒）', () => {
      const b = newSackOpen()
      sackOpenAt(0, b)
      for (let t = 1 / 60; t <= OPEN_S + 1e-6; t += 1 / 60) {
        const a = sackOpenAt(Math.min(1, t / OPEN_S))
        for (const key of Object.keys(a) as (keyof SackOpen)[]) expect(Math.abs(a[key] - b[key]), `${key} ${t.toFixed(2)}`).toBeLessThan(0.3)
        Object.assign(b, a)
      }
    })
    and('員工用手開，慢一點，動作一樣；聲音按順序', () => { expect(OPEN_CREW_S).toBeGreaterThan(OPEN_S); expect(OPEN_HEARD.map(([, s]) => s)).toEqual(['heave', 'set', 'rip', 'roll']); expect(OPEN_HEARD.every(([k]) => k > 0 && k < 1)).toBe(true) })
  })
})

feature('開著的米袋看得出剩多少（第 2021 項，店主的圖 1：「袋緣往外捲、看得到米」）', () => {
  scenario('米少了，袋口跟著往下捲', ({ then, and }) => {
    const lip = (full: number) => heightOn(SACK.mouth, lowOf(full)), rice = (full: number) => SACK.heap - riceDown(full)
    then('不管剩多少，米面都在袋口下面一點點：看得到米，也不會滿出來', () => { for (let f = 0; f <= 1.0001; f += 0.05) { expect(lip(f) - rice(f)).toBeGreaterThan(0.03); expect(lip(f) - rice(f)).toBeLessThan(0.075) } })
    and('剩一半的矮了三成；快用完的矮一半以上；滿的跟剛開的一樣高', () => {
      const high = (f: number) => lip(f) + SACK.stands
      expect(high(1)).toBeCloseTo(SACK.mouth + SACK.stands, 6)
      expect(high(0.5) / high(1)).toBeGreaterThan(0.6); expect(high(0.5) / high(1)).toBeLessThan(0.75)
      expect(high(0.05) / high(1)).toBeLessThan(0.5)
    })
    and('往上愈來愈高，沒有哪一段疊回去', () => { for (const f of [0, 0.3, 0.7, 1]) for (let y = SACK.foot; y < SACK.mouth; y += 0.01) expect(heightOn(y + 0.01, lowOf(f))).toBeGreaterThan(heightOn(y, lowOf(f))) })
  })
})

/** the shop's stock as the store reads it (App's), and a corner with nothing in it but what's put there */
const shop = { stock: 0 }
function begin(kinds: Parameters<typeof sacksIn>[0], inBin: number) {
  SUPPLIES.has = (id: string) => (id === 'Onigiri' ? shop.stock : 0)
  shop.stock = inBin
  Object.assign(RICE_BIN, { held: null, usual: 'hino', mat: -1, pile: [], front: [], arms: null, claimed: null, wants: null, next: 1, out: 0, pouring: false, ran: 0, level: -1, by: '', bin: null })
  Object.assign(RICE, { rice: 0, kama: emptyKama(), batch: 0, mix: undefined, washing: false })
  ONIGIRI_TRAY.n = 0; ONIGIRI_TRAY.mix = undefined
  RICE_BIN.held = { sacks: 0, stock: inBin }
  comes(kinds)
}
const comes = (kinds: Parameters<typeof sacksIn>[0]) => { sacksIn(kinds, shop.stock); shop.stock += bagsHold(Object.fromEntries(kinds.map((k) => [riceGood(k), kinds.filter((x) => x === k).length]))); riceTick(0.016) }
const all = () => riceInBin() + RICE_BIN.pile.reduce((n, b) => n + RICE_KINDS[b.kind].kg * 12, 0) + RICE_BIN.front.reduce((n, b) => n + b.full * RICE_KINDS[b.kind].kg * 12, 0)

feature('草蓆上的每一袋（第 2021 項）', () => {
  scenario('後面疊三袋，點哪一袋就開哪一袋，最多開兩袋', ({ given, when, then, and }) => {
    given('桶裡剩 30 份，日之光、越光、水鏡各一袋', (w) => { begin(['hino', 'koshi', 'mizukagami'], 30); w.koshi = RICE_BIN.pile[1]; expect(RICE_BIN.pile.map((b) => b.kind)).toEqual(['hino', 'koshi', 'mizukagami']) })
    when('點越光', (w) => { expect(opensSack(w.koshi)).toBe(true); riceTick(0.016) })
    then('就是那一袋站到前面，其他兩袋還疊著，一克都沒少', (w) => { expect(RICE_BIN.front).toEqual([w.koshi]); expect(w.koshi.at).toBe('front'); expect(RICE_BIN.pile.map((b) => b.kind)).toEqual(['hino', 'mizukagami']); expect(all()).toBeCloseTo(shop.stock, 6) })
    and('同一袋不能再開一次', (w) => { expect(opensSack(w.koshi)).toBe(false) })
    when('再點水鏡', () => { expect(opensSack(RICE_BIN.pile[1])).toBe(true); riceTick(0.016) })
    then('前面兩袋了，第三袋不開', () => { expect(opensSack(RICE_BIN.pile[0])).toBe(false); expect(RICE_BIN.pile).toHaveLength(1); expect(RICE_BIN.front).toHaveLength(2) })
    and('剛打開的水鏡先用，站在靠米桶、拿得到的位置；越光留在外面', () => { expect(nextBag()!.kind).toBe('mizukagami'); expect(RICE_BIN.front.map((b) => b.place)).toEqual([1, 0]) })
    and('指定越光，兩袋就換位置', (w) => { expect(sackNext(w.koshi)).toBe(true); expect(nextBag()).toBe(w.koshi); expect(RICE_BIN.front.map((b) => b.place)).toEqual([0, 1]) })
  })
  scenario('倒進米桶：從前面那袋倒，倒完那袋才不見，剩下的站回去', ({ given, when, then, and }) => {
    given('桶裡剩 20 份，前面開著一袋 10 公斤的絹光', () => { begin(['kinukyo', 'hino'], 20); opensSack(RICE_BIN.pile[0]); riceTick(0.016) })
    when('倒到桶滿', (w) => { w.b = nextBag(); w.was = all(); RICE_BIN.arms = w.b; w.b.at = 'arms'; pourRuns(); RICE_BIN.ran = 1; sackIn(); sackDown(); riceTick(0.016) })
    then('桶裡 80 份，袋裡剩一半，站回原來的地方', (w) => { expect(riceInBin()).toBeCloseTo(80, 6); expect(w.b.full).toBeCloseTo(0.5, 6); expect(RICE_BIN.front).toEqual([w.b]); expect(w.b.at).toBe('front'); expect(all()).toBeCloseTo(w.was, 6) })
    and('桶裡四分之三是絹光', () => { expect(mainRice(binMix())).toBe('kinukyo'); expect(binMix()!.kinukyo).toBeCloseTo(0.75, 9) })
    when('用掉 60 份，再倒一次', (w) => { shop.stock -= 60; riceTick(0.016); RICE_BIN.arms = w.b; w.b.at = 'arms'; pourRuns(); RICE_BIN.ran = 1; sackIn(); w.empty = w.b.full; sackDown(); riceTick(0.016) })
    then('這袋空了，前面沒有袋子了，要開的是平常補的日之光', (w) => { expect(w.empty).toBe(0); expect(RICE_BIN.front).toEqual([]); expect(sackToOpen()?.kind).toBe('hino') })
    and('玩家特別買的米不會自己被打開', () => { setUsual('koshi'); expect(sackToOpen()).toBeNull(); setUsual('hino') })
  })
  scenario('正在倒的那兩秒，貨架上的數字加起來還是一樣多', ({ given, when, then }) => {
    given('桶裡剩 20 份，開著一袋 10 公斤的絹光，後面一袋日之光', () => { begin(['kinukyo', 'hino'], 20); opensSack(RICE_BIN.pile[0]); riceTick(0.016) })
    when('抱起來開始倒', (w) => { w.b = nextBag(); RICE_BIN.arms = w.b; w.b.at = 'arms'; pourRuns() })
    then('倒到一半，開著的少多少，桶裡就多多少；那一袋的小卡也是同一個數字', (w) => {
      let last = riceWhere().bin
      for (const ran of [0.2, 0.5, 0.8, 1]) { RICE_BIN.ran = ran; const at = riceWhere(); expect(at.sewn + at.open + at.bin).toBeCloseTo(shop.stock, 6); expect(at.bin).toBeGreaterThan(last); expect(bagHas(w.b)).toBeCloseTo(at.open, 6); last = at.bin }
      sackIn(); sackDown(); const at = riceWhere(); expect(at.sewn + at.open + at.bin).toBeCloseTo(shop.stock, 6); expect(at.bin).toBeCloseTo(last, 6)
    })
  })
  scenario('盛出去一碗，貨架與小卡上的公斤數馬上跟著改，不會慢一碗', ({ given, when, then, and }) => {
    /** what a screen that's drawn again whenever it's told so shows; how many times it was; how many times whoever draws the sacks themselves was */
    const seen = { sum: 0, times: 0, sacks: 0 }, one = 0.016, frames = (n: number) => { for (let i = 0; i < n; i++) riceTick(one) }
    const drawn = () => { const at = riceWhere(); seen.sum = at.sewn + at.open + at.bin; seen.times++ }, sacks = () => { seen.sacks++ }
    given('貨架開著，桶裡 40 份、一袋日之光', () => { begin(['hino'], 40); frames(30); RICE_BIN.readers.add(drawn); RICE_BIN.subs.add(sacks); drawn(); expect(seen.sum).toBeCloseTo(shop.stock, 6) })
    when('盛一碗白飯（80 公克）', () => { seen.times = 0; shop.stock -= riceIn('Rice'); frames(1) })
    then('下一格就改好，跟庫存一樣多', () => { expect(seen.times).toBe(1); expect(seen.sum).toBeCloseTo(shop.stock, 6) })
    and('沒有人用米的時候不重畫；袋子沒變，草蓆上的也不重畫', () => { frames(120); expect(seen.times).toBe(1); expect(seen.sacks).toBe(0) })
    when('一秒裡一直在變', () => { seen.times = 0; for (let i = 0; i < 60; i++) { shop.stock -= 0.05; riceTick(one) } })
    then('一秒改五次左右，不是每一格都改；停下來以後一克不差', () => { expect(seen.times).toBeGreaterThan(3); expect(seen.times).toBeLessThan(7); frames(20); expect(seen.sum).toBeCloseTo(shop.stock, 6); RICE_BIN.readers.delete(drawn); RICE_BIN.subs.delete(sacks) })
  })
  scenario('有人正要倒前面那一袋，這時點越光：不會開到他腳邊，倒完換它', ({ given, when, then, and }) => {
    given('前面開著一袋日之光，倉儲過來要倒它', (w) => {
      begin(['hino', 'koshi', 'hino'], 10); opensSack(RICE_BIN.pile[2]); riceTick(0.016)
      w.hino = RICE_BIN.front[0]; w.koshi = RICE_BIN.pile.find((b) => b.kind === 'koshi'); expect(takesBin('stock')).toBe(true); claimsSack(w.hino)
    })
    when('點越光', (w) => { expect(opensSack(w.koshi)).toBe(false); riceTick(0.016) })
    then('先記著；前面還是那一袋，也不能這時候換順序', (w) => { expect(RICE_BIN.wants).toBe(w.koshi); expect(RICE_BIN.front).toEqual([w.hino]); expect(sackBusy()).toBe(true); expect(sackNext(w.hino)).toBe(false) })
    when('那一袋倒完了', (w) => { takesSack(w.hino); pourRuns(); RICE_BIN.ran = 1; takesBin('stock'); sackIn(); expect(RICE_BIN.front).toEqual([]) })
    then('他接著開的是越光，不是平常補的日之光；先開在手邊，再推到看得到的地方', (w) => {
      expect(sackToOpen()).toBe(w.koshi); expect(opensSack(w.koshi, 'stock')).toBe(true); expect(RICE_BIN.wants).toBeNull(); expect(w.koshi.place).toBe(0)
      slidesSack(w.koshi, 1, 'stock'); riceTick(0.016); expect(w.koshi.place).toBe(1); expect(RICE_BIN.front).toEqual([w.koshi])
    })
    and('一克都沒少', () => { sackDown(); leavesBin('stock'); riceTick(0.016); expect(all()).toBeCloseTo(shop.stock, 6) })
  })
  scenario('有人在米桶旁邊時點了一袋，他沒有動手開就走了：那一袋自己打開', ({ given, when, then }) => {
    given('倉儲在倒前面那一袋，點了越光', (w) => {
      begin(['koshi', 'hino'], 10); opensSack(RICE_BIN.pile[1]); riceTick(0.016); takesBin('stock'); claimsSack(RICE_BIN.front[0])
      w.koshi = RICE_BIN.pile[0]; opensSack(w.koshi); expect(RICE_BIN.front).toHaveLength(1)
    })
    when('他走了', () => { leavesBin('stock'); riceTick(0.016) })
    then('越光打開，接著用它', (w) => { expect(RICE_BIN.front).toContain(w.koshi); expect(nextBag()).toBe(w.koshi); expect(w.koshi.place).toBe(0) })
  })
  scenario('剛開的店第一次送米來：等人從儲藏室一袋一袋抱過來疊上草蓆，不是憑空掉下來', ({ given, when, then, and, but }) => {
    const opens = () => { Object.assign(RICE_BIN, { mat: -1, pile: [], front: [], next: 1 }); riceTick(0.016) }
    given('一粒米都沒有的新店', () => { begin([], 0); opens(); RICE_BIN.bin = {} as never; expect(RICE_BIN.pile).toEqual([]) })
    when('第一批米搬進儲藏室，兩袋', () => { comes(['hino', 'koshi']); riceTick(0.016) })
    then('草蓆上還是空的', () => { expect(RICE_BIN.pile).toEqual([]); expect(sackWaits()).toBe(true) })
    when('老闆抱起一袋', (w) => { w.first = bringsSack(); riceTick(0.016) })
    then('這一袋在他手上，還不在草蓆上；沒有第二個人會抱到同一袋', (w) => { expect(w.first.kind).toBe('hino'); expect(w.first.at).toBe('arms'); expect(RICE_BIN.pile).toEqual([]); expect(bringsSack()).toBe(w.first) })
    when('他疊上去，再去抱第二袋', () => { laysSack(); riceTick(0.016); bringsSack(); laysSack(); riceTick(0.016) })
    then('草蓆上就是他抱來的那兩袋，照抱來的順序', (w) => { expect(RICE_BIN.pile.map((b) => b.kind)).toEqual(['hino', 'koshi']); expect(RICE_BIN.pile[0]).toBe(w.first); expect(sackWaits()).toBe(false) })
    but('走到一半被叫走：那一袋還在儲藏室，沒有不見', () => { begin([], 0); opens(); RICE_BIN.bin = {} as never; comes(['hino']); riceTick(0.016); bringsSack(); laysSack(false); riceTick(0.016); expect(RICE_BIN.pile).toEqual([]); expect(sackWaits()).toBe(true) })
    and('下次打開遊戲，米已經在草蓆上', () => { opens(); expect(RICE_BIN.pile.map((b) => [b.kind, b.comes])).toEqual([['hino', false]]) })
  })
  scenario('新送來的疊在後面，超過三袋的收進櫃子', ({ given, then }) => {
    given('四袋', () => { begin(['hino', 'hino', 'koshi', 'koshi'], 10) })
    then('草蓆上三袋', () => { expect(RICE_BIN.pile).toHaveLength(LYING_MOST); expect(new Set(RICE_BIN.pile.map((b) => b.id)).size).toBe(LYING_MOST) })
  })
})

feature('鍋裡是哪種米，吃到的就是那種（第 2021 項）', () => {
  scenario('量米、煮飯、盛飯都照公克', ({ given, when, then, and }) => {
    given('桶裡是越光', () => { begin([], 80); RICE_BIN.held = { sacks: 0, stock: 80, mix: pure('koshi') }; riceTick(0.016); measured(0); measured(1); expect(RICE_BIN.out).toBe(20) })
    when('一鍋煮好', () => { RICE.batch = potIn(); RICE.rice = RICE.batch; RICE.kama = warmKama() })
    then('是越光的飯', () => { expect(mainRice(riceNow())).toBe('koshi') })
    when('盛一碗、做一份蛋包飯', () => { dishUp('Rice', [7]); dishUp('Omurice', [8]) })
    then('鍋裡少 80 g 加 90 g 的生米', () => { expect(gramsOf(20 - RICE.rice)).toBeCloseTo(170, 6) })
    and('白飯加分，蛋包飯扣分', () => { expect(riceDoes('Rice', 7)).toBeGreaterThan(0); expect(riceDoes('Omurice', 8)).toBeLessThan(0); expect(riceDoes('Saury', 7)).toBe(0) })
    when('鍋裡換成日之光，那位客人才吃完', () => { RICE.mix = undefined })
    then('他說的還是越光，問了就答越光', () => { const w = riceWord('Rice', 7, 'zh', 0)!; expect(w.asked).toBe('koshi'); expect(w.text).toContain('哪裡的米'); expect(riceDoes('Rice', 99)).toBe(0) })
  })
  scenario('捏好放進保溫櫃的飯糰，記得是用什麼米捏的', ({ given, then }) => {
    given('越光捏一顆，日之光再捏一顆', () => { begin([], 80); RICE.rice = 20; RICE.kama = warmKama(); RICE.mix = pure('koshi'); ballInCase(); RICE.mix = undefined; ballInCase() })
    then('櫃裡兩顆，算一半是越光；拿出來的那顆也是', () => { expect(ONIGIRI_TRAY.n).toBe(2); expect(ONIGIRI_TRAY.mix!.koshi).toBeCloseTo(0.5, 9); ballsFromCase(['a']); expect(riceDoes('Onigiri', 'a')).toBeCloseTo(suits('Onigiri', 'koshi') / 2, 9); expect(gramsOf(20 - RICE.rice)).toBeCloseTo(100, 6) })
  })
  scenario('鍋底不夠一份了就算空的；沒人量米時直接從桶裡煮', ({ then, and }) => {
    then('剩不到最少的一份（35 g），鍋就空了', () => { const r = takeRice(riceIn('Rice') + RICE_LEAST / 2, warmKama(), riceIn('Rice'), RICE_LEAST); expect(r).toEqual({ rice: 0, kama: emptyKama() }) })
    and('玩家自己按電鍋：煮桶裡有的，最多一鍋', () => { begin([], 12); RICE.kama = potOn(); expect(RICE.batch).toBe(12); expect(RICE.kama.state).toBe('cooking'); expect(riceInBin()).toBe(0) })
  })
})

feature('米袋也是等車送來（第 2021 項）', () => {
  scenario('叫一袋越光、一袋龍之瞳：路上算得到公克，搬進來才有袋子', ({ given, then, when, and }) => {
    given('下午叫兩袋，付了 1,407', (w) => { w.o = place({ next: 5, list: [] }, { 'rice:koshi': 1, 'rice:inochi': 1 }, 1407, at(3, 14)).orders as Orders })
    then('路上有兩袋，合起來 7 公斤的米', (w) => { const c = coming(w.o); expect(c['rice:koshi']).toBe(1); expect(c['rice:inochi']).toBe(1); expect(gramsOf(c.Onigiri)).toBeCloseTo(7000, 6); expect(withComing({ Onigiri: 10 }, w.o).Onigiri).toBe(10 + 84) })
    when('一箱一箱搬進來', (w) => { w.got = {}; w.k = w.o; const list = w.o.list[0]; expect(boxesLeft(list)).toBeGreaterThan(0); list.boxes.forEach((_: unknown, i: number) => { const c = carryIn(w.k, list.id, i); w.k = c.orders; for (const [g, n] of Object.entries(c.goods)) w.got[g] = (w.got[g] ?? 0) + (n as number) }) })
    then('就是那兩袋，不多不少', (w) => { expect(w.got).toEqual({ 'rice:koshi': 1, 'rice:inochi': 1 }) })
    and('一袋 5 公斤還是 60 份', () => { expect(bagsHold({ 'rice:hino': 1 })).toBe(RICE_SACK) })
  })
})
