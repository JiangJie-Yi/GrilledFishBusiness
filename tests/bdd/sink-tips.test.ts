import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { basinHintOf, doorSays, plugSays, rackSays, tapSays } from '@/game/service/sinkSays'
import { handSays, type HandStep } from '@/game/service/handWash'
import { DRAIN_CAP, DRYER_CAP, drainSays } from '@/game/service/plates'
import { tipIn } from '@/data/tipText'

// (item 1059, the owner's 「沒翻譯好，且文字太長」 over the sink's tag in the English game: six lines, the basin's water and plug, the next
// step, how the washing goes on and two pieces of advice, all in Chinese)
const CJK = /[぀-ヿ㐀-鿿]/
const STEPS: HandStep[] = ['none', 'basketFull', 'water', 'scrub']
const basin = (o: Partial<Parameters<typeof basinHintOf>[0]> = {}) =>
  basinHintOf({ water: 0, plug: false, dirty: 5, step: 'water', boss: false, asked: false, ware: '', ...o })
/** every line the sink and its washer can say, as many ways as it says them */
function everyLine() {
  const out: string[] = []
  for (const step of STEPS) for (const water of [0, 0.4, 1]) for (const plug of [false, true]) out.push(basin({ step, water, plug, dirty: step === 'none' ? 0 : 5 }))
  out.push(basin({ boss: true }), basin({ asked: true }), basin({ ware: '飯碗 3、筷子 2' }))
  for (const tap of [false, true]) for (const washing of [false, true]) out.push(tapSays(tap, washing))
  out.push(plugSays(true), plugSays(false))
  for (const manual of [false, true]) for (const [n, left] of [[0, null], [3, null], [3, 12], [3, 0]] as const) {
    out.push(doorSays({ n, left, manual }))
    for (const open of [0, 1]) for (const dirty of [0, 4]) out.push(rackSays(dirty, { n, left, manual, open }))
  }
  out.push(rackSays(0, { n: DRYER_CAP, left: null, manual: true, open: 1 }))
  for (const at of ['tap', 'water', null] as const) for (const dirt of [0, 0.5]) for (const sponge of [false, true]) for (const soap of [false, true])
    for (const basketFull of [false, true]) for (const held of [false, true]) out.push(handSays(at, dirt, { sponge, soap, basketFull, held }))
  out.push(drainSays({ n: 0, left: null }), drainSays({ n: 4, left: 30 }), drainSays({ n: 4, left: 0 }), drainSays({ n: DRAIN_CAP, left: 0 }))
  return [...new Set(out.flatMap((s) => s.split('｜')))]
}

feature('流理台的提示：短，中日英都有（第 1059 項）', () => {
  scenario('指著流理台：一行水、塞子與髒盤，一行下一步', ({ then, and }) => {
    then('平常兩行', () => { for (const step of STEPS) expect(basin({ step }).split('｜')).toHaveLength(2) })
    and('老闆在洗、等老闆來洗，也是兩行', () => { expect(basin({ boss: true }).split('｜')).toHaveLength(2); expect(basin({ asked: true }).split('｜')).toHaveLength(2) })
    and('水槽裡有碗筷等洗碗機，多一行', () => { expect(basin({ ware: '飯碗 3' }).split('｜')).toHaveLength(3) })
    and('第一行說水、塞子與髒盤幾個', () => { expect(basin({ water: 0.4, plug: true, dirty: 5 }).split('｜')[0]).toBe('水 40%・塞子塞著・髒盤 5') })
  })
  scenario('每一行都短', ({ then }) => {
    then('中文不超過 16 個字，英文不超過 40 個字母（等洗碗機的碗筷是一張清單，不算）', () => {
      for (const l of everyLine()) {
        if (l.startsWith('等洗碗機：')) continue
        for (const part of l.split('・')) expect(part.length, part).toBeLessThanOrEqual(16)
        expect(tipIn(l, 'en').length, l).toBeLessThanOrEqual(40)
      }
    })
  })
  scenario('英文介面看到的每一行都是英文、日文介面都是日文', ({ then, and }) => {
    then('英文沒有中文字', () => { for (const l of everyLine()) expect(tipIn(l, 'en'), l).not.toMatch(CJK) })
    and('日文都換過了', () => { for (const l of everyLine()) expect(tipIn(l, 'ja'), l).not.toBe(l) })
    and('名字也是', () => { for (const t of ['流理台', '洗碗機', '洗碗籃', '瀝水籃', '菜瓜布', '洗碗精']) expect(tipIn(t, 'en')).not.toMatch(CJK) })
  })
})
