import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { lookAgain } from '@/scene/kit/lookAgain'

afterEach(() => { vi.useRealTimers() })

feature('載入時一直找還沒到的東西，找到新的才重畫（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  /** nine views' cameras, each on a thing that isn't there yet; looked for every 0.8 s */
  const begin = (w: Record<string, any>) => {
    vi.useFakeTimers()
    w.missing = 9; w.looks = 0; w.drawn = 0
    w.stop = lookAgain(() => { w.looks++; return w.missing }, () => { w.drawn++ }, 800, 60)
  }
  const later = (s: number) => vi.advanceTimersByTime(s * 1000)

  scenario('慢的筆電，店要做很久', ({ given, when, then, and }) => {
    given('九個視角要看的東西都還沒有', begin)
    when('過了六秒，店還在做', () => { later(6) })
    then('沒有新東西，一次都不重畫：重畫會讓做到一半的店丟掉重來', (w) => { expect(w.drawn).toBe(0) })
    when('店做好了，只剩最後才來的飲料櫃', (w) => { w.missing = 1; later(3) })
    then('重畫一次', (w) => { expect(w.drawn).toBe(1) })
    when('飲料櫃也來了', (w) => { w.missing = 0; later(0.8) })
    then('再重畫一次', (w) => { expect(w.drawn).toBe(2) })
    and('都找到了，不再找', (w) => { const n = w.looks; later(60); expect(w.looks).toBe(n); expect(w.drawn).toBe(2) })
  })

  scenario('有一個一直沒有來', ({ given, when, then }) => {
    given('九個都還沒有', begin)
    when('過了很久，只來了八個', (w) => { w.missing = 1; later(600) })
    then('找了 48 秒就不找了', (w) => { expect(w.looks).toBe(1 + 60); expect(w.drawn).toBe(1) })
  })

  scenario('還在找，3D 畫面就拿掉了', ({ given, when, then }) => {
    given('九個都還沒有', begin)
    when('拿掉', (w) => { w.stop(); later(60) })
    then('不找了', (w) => { expect(w.looks).toBe(1); expect(w.drawn).toBe(0) })
  })
})
