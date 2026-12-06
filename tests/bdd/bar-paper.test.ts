import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OUT_HANDS, PAPER_BEAT, clothOn, paperAt, paperIn, paperLen, paperStackDelta, paperStart, paperWhere, paperWipe } from '@/game/service/barPaper'

// (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」; item 1237, the owner's 「外場在整理的時候是店一結束外場會把桌檯上的餐桌紙
// 都收光，等到要開業時才會擦過一遍再全部鋪上。」: as the shop shuts only taken up; in the getting ready wiped all along, then laid)
const times = (len: number) => Array.from({ length: Math.round(len / 0.01) + 1 }, (_, i) => i * 0.01)
const CASES = [
  { name: '收店（紙鋪著：收起來，不擦）', takeUp: true, layNew: false, wipe: false },
  { name: '開店前擦一遍（前一晚收掉了：只擦）', takeUp: false, layNew: false, wipe: true },
  { name: '開店前擦一遍（前一晚沒收到：先收起來再擦）', takeUp: true, layNew: false, wipe: true },
  { name: '開店前鋪紙（擦過了：只鋪新的）', takeUp: false, layNew: true, wipe: false },
]

feature('外場沿吧台收紙、擦桌、鋪紙：每一步都是手做的', () => {
  for (const c of CASES) {
    scenario(`${c.name}：先走到吧台邊，才動手`, ({ then, and }) => {
      then('紙離開檯面、手伸出去以前，人已經靠到吧台邊', () => {
        for (const t of times(paperLen(c.takeUp, c.layNew, c.wipe))) {
          const { step } = paperAt(t, c.takeUp, c.layNew, c.wipe)
          if (step !== 'in' && step !== 'out') expect(paperIn(t, c.takeUp, c.layNew, c.wipe)).toBe(1)
        }
      })
      and('整段做完才退回走道', () => { expect(paperIn(paperLen(c.takeUp, c.layNew, c.wipe), c.takeUp, c.layNew, c.wipe)).toBe(0) })
      and('右手先從位子上收回來，人才往後退（手還伸在檯面上就退，手會穿過吧台邊）', () => {
        const a = paperStart('out', c.takeUp, c.layNew, c.wipe)
        for (let t = a; t < a + PAPER_BEAT.out * OUT_HANDS; t += 0.01) expect(paperIn(t, c.takeUp, c.layNew, c.wipe)).toBe(1)
        expect(paperIn(a + PAPER_BEAT.out * (OUT_HANDS + 0.2), c.takeUp, c.layNew, c.wipe)).toBeLessThan(1)
      })
    })
    scenario(`${c.name}：紙只在手上時移動，不會自己縮小、飄走或滑進來`, ({ then }) => {
      then('紙從檯面上到別處（或從別處回到檯面）之間，一定經過手上', () => {
        let was = paperWhere(0, c.takeUp, c.layNew, c.wipe).at
        for (const t of times(paperLen(c.takeUp, c.layNew, c.wipe))) {
          const now = paperWhere(t, c.takeUp, c.layNew, c.wipe).at
          if (now !== was) expect(now === 'hand' || was === 'hand').toBe(true)
          was = now
        }
      })
    })
    scenario(`${c.name}：擦的時候檯面是空的，抹布在手下`, ({ then, and }) => {
      then('擦的每一刻，這個座位的紙都不在檯面上', () => {
        for (const t of times(paperLen(c.takeUp, c.layNew, c.wipe))) if (paperWipe(t, c.takeUp, c.layNew, c.wipe) !== null) expect(paperWhere(t, c.takeUp, c.layNew, c.wipe).at).not.toBe('down')
      })
      and('抹布擦的時候在檯面上，其他時候在右手，從不消失', () => {
        for (const t of times(paperLen(c.takeUp, c.layNew, c.wipe))) expect(clothOn(t, c.takeUp, c.layNew, c.wipe)).toBe(paperWipe(t, c.takeUp, c.layNew, c.wipe) !== null ? 'bar' : 'hand')
      })
      and('擦的長度跟收盤後擦桌一樣：來回兩次', () => { expect(PAPER_BEAT.wipe).toBe(1.6) })
    })
    scenario(`${c.name}：紙不會憑空出現或消失`, ({ then }) => {
      then('檯面上的、手上的、左手那疊多出來的，加起來一直一樣多', () => {
        const count = (t: number) => { const { at } = paperWhere(t, c.takeUp, c.layNew, c.wipe); return (at === 'gone' ? 0 : 1) + paperStackDelta(t, c.takeUp, c.layNew, c.wipe) }
        const first = count(0)
        for (const t of times(paperLen(c.takeUp, c.layNew, c.wipe))) expect(count(t), `${t.toFixed(2)} 秒`).toBe(first)
      })
    })
  }
  scenario('收店：紙收起來對折再對折，做完時在左手那疊裡，檯面空著，不擦', ({ then, and }) => {
    then('做完時紙不在檯面上，左手那疊多了一張', () => {
      expect(paperWhere(paperLen(true, false, false), true, false, false).at).toBe('gone')
      expect(paperStackDelta(paperLen(true, false, false), true, false, false)).toBe(1)
    })
    and('拿起來的途中對折，收到左手的途中再對折', () => {
      const a = paperStart('lift', true, false, false), b = paperStart('stow', true, false, false)
      expect(paperWhere(a + 0.01, true, false, false).fold).toBeLessThan(0.05)
      expect(paperWhere(b - 0.01, true, false, false).fold).toBeCloseTo(0.5, 1)
      expect(paperWhere(b + PAPER_BEAT.stow - 0.01, true, false, false).fold).toBeGreaterThan(0.95)
    })
    and('收店時不擦（擦留到開店前）：抹布一直在手上', () => {
      expect(paperStart('wipe', true, false, false)).toBe(-1)
      for (const t of times(paperLen(true, false, false))) expect(clothOn(t, true, false, false)).toBe('hand')
    })
    and('一個座位收完比以前收加擦快（以前 3.45 秒）', () => { expect(paperLen(true, false, false)).toBeCloseTo(1.85, 5) })
  })
  scenario('開店前擦一遍：前一晚收光的座位只擦，紙不會出現', ({ then, and }) => {
    then('擦的整段，這個座位一直沒有紙', () => {
      for (const t of times(paperLen(false, false, true))) expect(paperWhere(t, false, false, true).at).toBe('gone')
    })
    and('左手那疊不多也不少', () => {
      for (const t of times(paperLen(false, false, true))) expect(paperStackDelta(t, false, false, true)).toBe(0)
    })
    and('來回擦兩次', () => { expect(paperWipe(paperStart('wipe', false, false, true) + PAPER_BEAT.wipe / 2, false, false, true)).toBeCloseTo(0.5, 5) })
  })
  scenario('開店前鋪紙：擦過的座位只鋪，做完時平平地鋪在位子上', ({ then, and }) => {
    then('鋪紙這一趟不再擦', () => {
      expect(paperStart('wipe', false, true, false)).toBe(-1)
      for (const t of times(paperLen(false, true, false))) expect(clothOn(t, false, true, false)).toBe('hand')
    })
    and('拿到位子上方的途中打開，放下時是攤平的', () => {
      const a = paperStart('lay', false, true, false)
      expect(paperWhere(a, false, true, false).fold).toBe(0)
      expect(paperWhere(paperLen(false, true, false), false, true, false)).toEqual({ at: 'down', fold: 0 })
    })
    and('左手那疊少了一張', () => { expect(paperStackDelta(paperLen(false, true, false), false, true, false)).toBe(-1) })
  })
})
