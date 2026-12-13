import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DEEP_DEBT } from '@/game/money/debt'
import {
  WORRY, awakeFor, byWorry, debtWorry, elbowsUp, nervousLine, restlessFace, restlessOn, restlessStart, sleeplessNight, worryDue,
} from '@/game/staff/bossWorry'

feature('負債時老闆會緊張、睡不著（第 1635 項；第 1645 項錢見底時也是）', () => {
  scenario('一欠錢就開始擔心，越欠越擔心，欠到五萬就擔心到底', ({ then, and }) => {
    then('沒有欠錢時不擔心', () => {
      for (const c of [200000, 0, -0.4]) expect(debtWorry(c)).toBe(0)
    })
    and('淡紅（欠不到一萬）時一點一點開始擔心（第 1645 項店主截圖的 -9,974 已經跟深紅差不多）', () => {
      expect(debtWorry(-1)).toBeGreaterThan(0)
      expect(debtWorry(-1)).toBeLessThan(0.001)
      expect(debtWorry(-5000)).toBeCloseTo(WORRY.from / 2)
      expect(debtWorry(-9974)).toBeGreaterThan(WORRY.from * 0.99)
      expect(debtWorry(-9974)).toBeLessThan(WORRY.from)
    })
    and('欠一萬（深紅那條線）時剛好接上深紅的擔心，不會突然跳一下', () => {
      expect(debtWorry(-DEEP_DEBT)).toBeCloseTo(WORRY.from)
    })
    and('欠得越多越擔心，欠五萬以上就是最擔心，不會再多', () => {
      expect(debtWorry(-30000)).toBeGreaterThan(debtWorry(-20000))
      expect(debtWorry(-WORRY.full)).toBeCloseTo(1)
      expect(debtWorry(-500000)).toBeCloseTo(debtWorry(-WORRY.full))
    })
    and('照畫面上顯示的整數算（店主截圖的 -27,922 在中間）', () => {
      expect(debtWorry(-9999.4)).toBeLessThan(WORRY.from)
      expect(debtWorry(-9999.6)).toBeCloseTo(WORRY.from)
      expect(debtWorry(-27922)).toBeGreaterThan(WORRY.from)
      expect(debtWorry(-27922)).toBeLessThan(1)
    })
  })
  scenario('擔心的程度決定多常結巴、拖長尾音、失眠', ({ then, and }) => {
    then('不擔心時一次都沒有', () => {
      expect(byWorry(WORRY.stammer, 0)).toBe(0)
      expect(sleeplessNight(0, 0)).toBe(false)
      expect(worryDue(0, 0)).toBe(false)
    })
    and('剛到深紅是範圍的下限，最擔心是上限', () => {
      expect(byWorry(WORRY.sleepless, WORRY.from)).toBeCloseTo(WORRY.sleepless[0])
      expect(byWorry(WORRY.sleepless, 1)).toBeCloseTo(WORRY.sleepless[1])
    })
    and('欠得還不多時比剛到深紅少，但不是零', () => {
      expect(byWorry(WORRY.sleepless, debtWorry(-3000))).toBeGreaterThan(0)
      expect(byWorry(WORRY.sleepless, debtWorry(-3000))).toBeLessThan(byWorry(WORRY.sleepless, WORRY.from))
    })
    and('越擔心，失眠的晚上越多、睡不著的時間越長', () => {
      expect(byWorry(WORRY.sleepless, 0.9)).toBeGreaterThan(byWorry(WORRY.sleepless, 0.5))
      expect(awakeFor(1, 0.5)).toBeGreaterThan(awakeFor(WORRY.from, 0.5))
    })
  })
  scenario('緊張時說的話：第一個字結巴、句尾拖長；不擔心時照舊', ({ then, and }) => {
    const line = '今天客人不少。'
    then('不擔心時一字不改', () => {
      expect(nervousLine(line, 'zh', 0, 0, 0)).toBe(line)
    })
    and('中文：第一個字重複一次，句號變成刪節號', () => {
      expect(nervousLine(line, 'zh', 1, 0, 0)).toBe('今、今天客人不少……')
    })
    and('日文：假名開頭重複，漢字開頭先說「え、えっと……」', () => {
      expect(nervousLine('そうだな。', 'ja', 1, 0, 1)).toBe('そ、そうだな。')
      expect(nervousLine('今日は忙しい。', 'ja', 1, 0, 1)).toBe('え、えっと……今日は忙しい。')
    })
    and('英文：第一個字母重複，句點變成 ...', () => {
      expect(nervousLine('This is fine.', 'en', 1, 0, 0)).toBe('T-This is fine...')
    })
    and('隨機數大於比例時不結巴、不拖長', () => {
      expect(nervousLine(line, 'zh', 1, 0.99, 0.99)).toBe(line)
    })
  })
  scenario('失眠時在床上翻來覆去：躺著才撐起身，撐起來先躺回去，時間到才睡著', ({ then, and }) => {
    then('撐起身只在仰躺、躺穩的時候；側躺時等一下再撐', () => {
      const s = restlessStart(1, 1, 1, 0)
      s.sit = 0.01
      expect(restlessOn(s, 0.02, 0.5, false)).toBe(null)
      expect(s.up).toBe(-1)
      s.sit = 0.01
      expect(restlessOn(s, 0.02, 0.5, true)).toBe('sit')
      expect(s.up).toBe(0)
    })
    and('撐起來的時候先躺回去，才會嘆氣或睡著', () => {
      const s = restlessStart(1, 0, 0, 0)
      s.sit = 0.01
      restlessOn(s, 0.02, 0.5, true)
      s.left = 0
      let beat = null
      for (let i = 0; i < 400 && beat !== 'lie'; i++) beat = restlessOn(s, 0.05, 0.5, true)
      expect(beat).toBe('lie')
      expect(restlessOn(s, 0.05, 0.5, true)).toBe('asleep')
    })
    and('撐起身的高度慢慢起、慢慢落，撐起的那一下眼睛睜大', () => {
      const s = restlessStart(1, 1, 1, 0)
      s.up = 0; s.upFor = 5
      expect(elbowsUp(s)).toBe(0)
      expect(restlessFace(s)).toBe('panic')
      s.up = 2.5
      expect(elbowsUp(s)).toBe(1)
      expect(restlessFace(s)).toBe('tired')
      expect(elbowsUp(null)).toBe(0)
    })
  })
})
