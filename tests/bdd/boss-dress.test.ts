import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRESS_S, TIE_BEATS, changeS, nightwearAt, tieBeat, tieS, type MorningBeat } from '@/game/staff/bossStamina'

// (item 1343, the owner's 「起床衣服都沒換直接變工作服?」; item 1364: the folded futon taken up in his arms after the fold)
const MORNING: MorningBeat[] = ['sit', 'stand', 'fold', 'lift', 'toDoor', 'change', 'out', 'tie']

feature('老闆早上起床先換衣服，才去拜拜、上工', () => {
  scenario('穿著睡衣睡的：坐起、站起、折被、走去員工門都還穿睡衣，進了門後才換成工作服', ({ given, then, and }) => {
    given('洗完澡穿睡衣睡在地舖上', (w) => { w.night = true })
    then('坐起、站起、折被、抱起被子、抱著走到員工門的路上，都還是睡衣', (w) => {
      for (const b of ['sit', 'stand', 'fold', 'lift', 'toDoor'] as const) expect(nightwearAt(b, w.night)).toBe(true)
    })
    and('在門後換好，出來、綁頭巾的時候已經是工作服', (w) => {
      for (const b of ['change', 'out', 'tie'] as const) expect(nightwearAt(b, w.night)).toBe(false)
    })
    and('一旦換好就不會又變回睡衣', (w) => {
      const worn = MORNING.map((b) => nightwearAt(b, w.night))
      expect(worn.indexOf(false)).toBe(MORNING.indexOf('change'))
      expect(worn.slice(worn.indexOf(false)).every((x) => !x)).toBe(true)
    })
  })

  scenario('沒洗澡、穿著工作服睡的晚上：起床每一刻都是工作服', ({ then }) => {
    then('哪一刻都不是睡衣', () => { for (const b of MORNING) expect(nightwearAt(b, false)).toBe(false) })
  })

  scenario('被叫醒（店要開了、有人要用火爐）：一樣先換衣服，只是換得比較快', ({ then, and }) => {
    then('換衣服、綁頭巾都比平常快，但不會省掉', () => {
      expect(changeS(true)).toBeLessThan(changeS(false))
      expect(tieS(true)).toBeLessThan(tieS(false))
      expect(changeS(true)).toBeGreaterThan(0)
      expect(tieS(true)).toBeGreaterThan(0)
    })
    and('平常在門後換幾秒，看得出他是去換衣服', () => { expect(DRESS_S.change).toBeGreaterThanOrEqual(3) })
  })

  scenario('出門綁頭巾：手舉到頭後的結、拉緊兩下、撫平圍裙、放下', ({ then, and }) => {
    then('依序是舉手、拉結、撫圍裙、放下', () => {
      expect(tieBeat(0.1).phase).toBe('up')
      expect(tieBeat(TIE_BEATS.up + TIE_BEATS.tug / 2).phase).toBe('tug')
      expect(tieBeat(TIE_BEATS.up + TIE_BEATS.tug + TIE_BEATS.smooth / 2).phase).toBe('smooth')
      expect(tieBeat(0.99).phase).toBe('down')
      expect(tieBeat(1)).toEqual({ phase: 'down', u: 1, apart: 0 })
    })
    and('拉結時兩手往外拉兩下，拉完回到結上', () => {
      let peaks = 0, was = 0, up = false
      for (let i = 0; i <= 400; i++) {
        const b = tieBeat(TIE_BEATS.up + (TIE_BEATS.tug * i) / 400)
        const a = b.phase === 'tug' ? b.apart : 0
        if (a > was) up = true
        else if (a < was && up) { if (was > 0.9) peaks++; up = false }
        was = a
      }
      expect(peaks).toBe(2)
      expect(tieBeat(TIE_BEATS.up).apart).toBeCloseTo(0, 5)
      expect(tieBeat(TIE_BEATS.up + TIE_BEATS.tug - 1e-9).apart).toBeCloseTo(0, 5)
    })
    and('不拉結的時候兩手不分開', () => {
      for (const k of [0, 0.15, 0.75, 0.9, 1]) if (tieBeat(k).phase !== 'tug') expect(tieBeat(k).apart).toBe(0)
    })
  })
})
