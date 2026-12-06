import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OUT_HANDS, PAPER_BEAT, clothOn, paperAt, paperIn, paperLen, paperStackDelta, paperStart, paperWhere, paperWipe } from '@/game/service/barPaper'

// (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」)
const times = (len: number) => Array.from({ length: Math.round(len / 0.01) + 1 }, (_, i) => i * 0.01)
const CASES = [
  { name: '收店（紙鋪著：收起來、擦）', takeUp: true, layNew: false },
  { name: '開店前（前一晚收掉了：擦、鋪新的）', takeUp: false, layNew: true },
  { name: '開店前（前一晚沒收到：收起來、擦、鋪新的）', takeUp: true, layNew: true },
]

feature('外場沿吧台收紙、擦桌、鋪紙：每一步都是手做的', () => {
  for (const c of CASES) {
    scenario(`${c.name}：先走到吧台邊，才動手`, ({ then, and }) => {
      then('紙離開檯面、手伸出去以前，人已經靠到吧台邊', () => {
        for (const t of times(paperLen(c.takeUp, c.layNew))) {
          const { step } = paperAt(t, c.takeUp, c.layNew)
          if (step !== 'in' && step !== 'out') expect(paperIn(t, c.takeUp, c.layNew)).toBe(1)
        }
      })
      and('整段做完才退回走道', () => { expect(paperIn(paperLen(c.takeUp, c.layNew), c.takeUp, c.layNew)).toBe(0) })
      and('右手先從位子上收回來，人才往後退（手還伸在檯面上就退，手會穿過吧台邊）', () => {
        const a = paperStart('out', c.takeUp, c.layNew)
        for (let t = a; t < a + PAPER_BEAT.out * OUT_HANDS; t += 0.01) expect(paperIn(t, c.takeUp, c.layNew)).toBe(1)
        expect(paperIn(a + PAPER_BEAT.out * (OUT_HANDS + 0.2), c.takeUp, c.layNew)).toBeLessThan(1)
      })
    })
    scenario(`${c.name}：紙只在手上時移動，不會自己縮小、飄走或滑進來`, ({ then }) => {
      then('紙從檯面上到別處（或從別處回到檯面）之間，一定經過手上', () => {
        let was = paperWhere(0, c.takeUp, c.layNew).at
        for (const t of times(paperLen(c.takeUp, c.layNew))) {
          const now = paperWhere(t, c.takeUp, c.layNew).at
          if (now !== was) expect(now === 'hand' || was === 'hand').toBe(true)
          was = now
        }
      })
    })
    scenario(`${c.name}：擦的時候檯面是空的，抹布在手下`, ({ then, and }) => {
      then('擦的每一刻，這個座位的紙都不在檯面上', () => {
        for (const t of times(paperLen(c.takeUp, c.layNew))) if (paperWipe(t, c.takeUp, c.layNew) !== null) expect(paperWhere(t, c.takeUp, c.layNew).at).not.toBe('down')
      })
      and('抹布擦的時候在檯面上，其他時候在右手，從不消失', () => {
        for (const t of times(paperLen(c.takeUp, c.layNew))) expect(clothOn(t, c.takeUp, c.layNew)).toBe(paperWipe(t, c.takeUp, c.layNew) !== null ? 'bar' : 'hand')
      })
      and('擦的長度跟收盤後擦桌一樣：來回兩次', () => { expect(PAPER_BEAT.wipe).toBe(1.6) })
    })
    scenario(`${c.name}：紙不會憑空出現或消失`, ({ then }) => {
      then('檯面上的、手上的、左手那疊多出來的，加起來一直一樣多', () => {
        const count = (t: number) => { const { at } = paperWhere(t, c.takeUp, c.layNew); return (at === 'gone' ? 0 : 1) + paperStackDelta(t, c.takeUp, c.layNew) }
        const first = count(0)
        for (const t of times(paperLen(c.takeUp, c.layNew))) expect(count(t), `${t.toFixed(2)} 秒`).toBe(first)
      })
    })
  }
  scenario('收店：紙收起來對折再對折，做完時在左手那疊裡，檯面空著', ({ then, and }) => {
    then('做完時紙不在檯面上，左手那疊多了一張', () => {
      expect(paperWhere(paperLen(true, false), true, false).at).toBe('gone')
      expect(paperStackDelta(paperLen(true, false), true, false)).toBe(1)
    })
    and('拿起來的途中對折，收到左手的途中再對折', () => {
      const a = paperStart('lift', true, false), b = paperStart('stow', true, false)
      expect(paperWhere(a + 0.01, true, false).fold).toBeLessThan(0.05)
      expect(paperWhere(b - 0.01, true, false).fold).toBeCloseTo(0.5, 1)
      expect(paperWhere(b + PAPER_BEAT.stow - 0.01, true, false).fold).toBeGreaterThan(0.95)
    })
  })
  scenario('開店前：擦完才鋪新的，做完時平平地鋪在位子上', ({ then, and }) => {
    then('鋪新紙在擦完以後', () => { expect(paperStart('take', false, true)).toBeGreaterThanOrEqual(paperStart('wipe', false, true) + PAPER_BEAT.wipe) })
    and('拿到位子上方的途中打開，放下時是攤平的', () => {
      const a = paperStart('lay', false, true)
      expect(paperWhere(a, false, true).fold).toBe(0)
      expect(paperWhere(paperLen(false, true), false, true)).toEqual({ at: 'down', fold: 0 })
    })
    and('左手那疊少了一張', () => { expect(paperStackDelta(paperLen(false, true), false, true)).toBe(-1) })
  })
})
