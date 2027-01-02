import { feature, scenario } from './bdd'
import { expect } from 'vitest'
import { floorStep } from '@/game/world/floorMove'

feature('上二樓、下樓的換場', () => {
  scenario('二樓還在載入，就按了別的視角：黑幕收掉，去那個視角', ({ given, when, then, and }) => {
    given('在火烤灶台的視角，按了上二樓，房間還沒載入完', (w) => { w.at = 'grill'; w.first = floorStep('grill', 'upstairs', false) })
    when('這時候按別的視角', (w) => { w.next = floorStep('grill', 'till', true) })
    then('剛才是要上樓', (w) => expect(w.first).toBe('up'))
    and('上樓這一趟取消，不會一直黑著', (w) => expect(w.next).toBe('off'))
    and('按下樓也一樣是取消', () => expect(floorStep('grill', 'down', true)).toBe('off'))
  })
  scenario('載入時又按了一次上二樓：同一趟，不重來', ({ then }) => {
    then('照原來的等', () => expect(floorStep('grill', 'upstairs', true)).toBe('wait'))
  })
  scenario('已經在二樓：按店裡的視角是下樓，再按二樓只是把鏡頭擺正', ({ then, and }) => {
    then('按火烤灶台是下樓', () => expect(floorStep('upstairs', 'grill', false)).toBe('down'))
    and('按下樓是下樓', () => expect(floorStep('upstairs', 'down', false)).toBe('down'))
    and('再按二樓，留在二樓', () => expect(floorStep('upstairs', 'upstairs', false)).toBe('view'))
  })
  scenario('都在店裡：直接換視角', ({ then }) => {
    then('不蓋黑幕', () => expect(floorStep('grill', 'till', false)).toBe('view'))
  })
})
