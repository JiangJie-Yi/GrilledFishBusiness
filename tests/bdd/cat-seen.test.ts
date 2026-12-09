import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_RUB_LINES, CAT_SEEN_LINES, PHONE_LINES } from '@/data/bossLines'
import { SEEN_NEAR, catSeenDue } from '@/game/world/catFeed'

// (item 1354, the owner's, 2026-12-09: 「這句話要等老闆有外出餵食或看到貓咪時才說。」 over the owner at his place, on his phone, saying
// 「哈哈，這隻貓也太可愛了。」 with no cat anywhere)
const CUTE = '哈哈，這隻貓也太可愛了。'
const seen = (o: Partial<Parameters<typeof catSeenDue>[0]> = {}) =>
  catSeenDue({ free: true, sitting: true, fromDoor: 0.5, visit: 3, said: 2, ...o })

feature('老闆說貓可愛，要有貓在（第 1354 項）', () => {
  scenario('滑手機看到的東西裡沒有貓', ({ then }) => {
    then('手機的台詞沒有一句講到貓', () => { for (const l of PHONE_LINES) expect(l.zh).not.toMatch(/貓/) })
  })

  // (item 1367: said as he rubs its belly, rolled over on its back for him once it's eaten; it was among what he says watching it eat)
  scenario('出去餵貓、牠吃完翻肚給他摸的時候說', ({ then }) => {
    then('摸牠肚子時的台詞，第一句就是這句', () => { expect(CAT_RUB_LINES[0].zh).toBe(CUTE) })
  })

  scenario('野貓坐在門口往店裡看，老闆閒著，說一次', ({ given, then, and, but }) => {
    given('店沒開、老闆在自己的位置沒事做，一隻貓這次來坐在門口前', () => {})
    then('說一句看到貓的話（台詞裡有這句）', () => {
      expect(seen()).toBe(true)
      expect(CAT_SEEN_LINES.map((l) => l.zh)).toContain(CUTE)
    })
    and('同一次來訪說過就不再說', () => { expect(seen({ said: 3 })).toBe(false) })
    but('牠只是走過、沒坐下，或坐得離門太遠，不說', () => {
      expect(seen({ sitting: false })).toBe(false)
      expect(seen({ fromDoor: SEEN_NEAR + 0.3 })).toBe(false)
    })
    but('老闆有事（營業中、在忙、出去餵牠）時不說', () => { expect(seen({ free: false })).toBe(false) })
  })
})
