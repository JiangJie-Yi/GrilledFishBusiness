import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dragStep, fenced, grown, indoors, outside, pushIn, type Rect } from '@/game/system/editFence'

// (item 1313, the owner's 「注意不讓家具超過外面，開發模式移動時須設置屏障」)
const ROOM: Rect[] = [[0, 0, 4, 3]]
// (an L: the room and a narrower wing off its end, as the stock room stands off the shop's back)
const WING: Rect[] = [[0, 0, 4, 3], [4, 0, 6, 1]]

feature('開發者模式移動擺設時，店的外牆是屏障', () => {
  scenario('擺設往店外拖，停在外牆邊', ({ given, when, then }) => {
    given('店裡一件擺設，右緣離外牆 0.5', (w) => { w.box = [3, 1, 3.5, 1.5] as Rect })
    when('往外拖 2', (w) => { w.got = fenced(ROOM, w.box, 2, 0) })
    then('只走 0.5，右緣貼著外牆', (w) => { expect(w.got[0]).toBeCloseTo(0.5, 3); expect(w.got[1]).toBe(0) })
  })

  scenario('斜著拖向外牆，會沿著牆滑過去', ({ given, when, then }) => {
    given('同一件擺設', (w) => { w.box = [3, 1, 3.5, 1.5] as Rect })
    when('往外 2、沿著牆 1 斜著拖', (w) => { w.got = fenced(ROOM, w.box, 2, 1) })
    then('往外停在牆邊，沿著牆的 1 照走', (w) => { expect(w.got[0]).toBeCloseTo(0.5, 3); expect(w.got[1]).toBeCloseTo(1, 6) })
  })

  scenario('店裡房間之間（內牆）可以拖過去', ({ given, when, then }) => {
    given('主屋靠側屋那頭的一件擺設', (w) => { w.box = [3, 0.2, 3.5, 0.7] as Rect })
    when('往側屋拖 2', (w) => { w.got = fenced(WING, w.box, 2, 0) })
    then('整段照走，進到側屋裡', (w) => { expect(w.got[0]).toBeCloseTo(2, 6) })
  })

  scenario('側屋比較窄，凹進去的外牆一樣擋得住', ({ given, when, then }) => {
    given('側屋裡的一件擺設，上緣離側屋的牆 0.3', (w) => { w.box = [4.5, 0.2, 5, 0.7] as Rect })
    when('往側屋的外牆拖 1', (w) => { w.got = fenced(WING, w.box, 0, 1) })
    then('只走 0.3，停在側屋的牆邊', (w) => { expect(w.got[1]).toBeCloseTo(0.3, 3) })
  })

  scenario('同一次拖曳裡可以繞過轉角，進到比較窄的側屋', ({ given, when, then, and }) => {
    given('主屋裡一件擺設，跟側屋的門口沒對齊', (w) => { w.hold = [{ b: [3, 1.5, 3.5, 2] as Rect, rects: WING, limit: 0 }] })
    when('先往側屋門口那邊拖 1.3，不放開再往側屋拖 2', (w) => {
      w.first = dragStep(w.hold, [0, 0], [0, -1.3])
      w.got = dragStep(w.hold, w.first, [2, -1.3])
    })
    then('先照走，對齊門口', (w) => { expect(w.first[1]).toBeCloseTo(-1.3, 6) })
    and('再整段進到側屋裡，不卡在主屋的牆角', (w) => { expect(w.got[0]).toBeCloseTo(2, 6); expect(w.got[1]).toBeCloseTo(-1.3, 6) })
  })

  scenario('一起選的幾件一起拖，最靠牆的那件碰到牆就全部停下', ({ given, when, then }) => {
    given('兩件一起選的擺設，一件離外牆 0.5、一件離 2.5', (w) => {
      w.hold = [{ b: [3, 1, 3.5, 1.5] as Rect, rects: ROOM, limit: 0 }, { b: [1, 1, 1.5, 1.5] as Rect, rects: ROOM, limit: 0 }]
    })
    when('往外拖 2', (w) => { w.got = dragStep(w.hold, [0, 0], [2, 0]) })
    then('兩件都只走 0.5', (w) => { expect(w.got[0]).toBeCloseTo(0.5, 3) })
  })

  scenario('以前就伸出去一點的，可以拉回來、沿著牆移，但不能再往外', ({ given, when, then, and }) => {
    given('一件右緣已經伸出外牆 0.2 的擺設', (w) => { w.box = [3.8, 1, 4.2, 1.5] as Rect })
    when('分別往外、往裡、沿著牆拖', (w) => {
      w.out = fenced(ROOM, w.box, 1, 0)
      w.back = fenced(ROOM, w.box, -1, 0)
      w.along = fenced(ROOM, w.box, 0, 0.5)
    })
    then('往外一步都不走', (w) => { expect(Math.abs(w.out[0])).toBeLessThan(1e-3) })
    and('往裡整段照走', (w) => { expect(w.back[0]).toBeCloseTo(-1, 6) })
    and('沿著牆整段照走', (w) => { expect(w.along[1]).toBeCloseTo(0.5, 6) })
  })

  scenario('店外的東西（垃圾車、門口燈籠）不受屏障', ({ given, then, and }) => {
    given('一件在店外、一件在店裡的擺設', (w) => { w.street = [5, 4, 6, 5] as Rect; w.inside = [1, 1, 2, 2] as Rect })
    then('店外那件不算在店裡', (w) => { expect(indoors(ROOM, w.street)).toBe(false) })
    and('店裡那件算在店裡', (w) => { expect(indoors(ROOM, w.inside)).toBe(true) })
  })

  scenario('伸出去多少用面積算', ({ given, then }) => {
    given('一件一半在牆外的 2×1 擺設', (w) => { w.box = [3, 1, 5, 2] as Rect })
    then('牆外的面積是 1', (w) => { expect(outside(ROOM, w.box)).toBeCloseTo(1, 9) })
  })

  scenario('轉向或放大後伸出牆外，推回來最短的距離', ({ given, when, then }) => {
    given('一件轉過以後右緣伸出外牆 0.3 的擺設', (w) => { w.box = [3.5, 1, 4.3, 2] as Rect })
    when('推回店裡', (w) => { w.got = pushIn(ROOM, w.box, 0) })
    then('往裡推 0.3，沿著牆不動', (w) => { expect(w.got[0]).toBeCloseTo(-0.3, 2); expect(Math.abs(w.got[1])).toBeLessThan(1e-3) })
  })

  scenario('比店還大、怎麼推都放不進去的，不推', ({ given, then }) => {
    given('一件比整間店還寬的擺設', (w) => { w.box = [-1, 0.5, 5, 1.5] as Rect })
    then('不推', (w) => { expect(pushIn(ROOM, w.box, 0)).toBeNull() })
  })

  scenario('地基的幾塊之間只差一兩公釐的縫，不會被當成牆', ({ given, when, then }) => {
    given('兩塊地基中間有 2 公釐的縫，各往外放寬 2.5 公釐', (w) => { w.shell = [[0, 0, 2, 3], [2.002, 0, 4, 3]].map((r) => grown(r as Rect, 0.0025)) })
    when('一件擺設從左邊那塊拖到右邊那塊', (w) => { w.got = fenced(w.shell, [1, 1, 1.5, 1.5], 1.5, 0) })
    then('整段照走', (w) => { expect(w.got[0]).toBeCloseTo(1.5, 6) })
  })
})
