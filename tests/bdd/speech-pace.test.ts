import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CJK_PER_S, LATIN_PER_S, OWNER_PACE, PAUSE, READ_MS, START_MS, WORN_PACE, crewWord, guestPace, holdFor, typeTimes, typedMs } from '@/game/world/speechPace'
import { STAFF_TIRED } from '@/game/world/shopState'

feature('話一個字一個字說出來，快慢照說話速度（第 1088 項）', () => {
  scenario('中文一個字約一個音節，逗號、句號停一下', ({ given, then, and }) => {
    let t: ReturnType<typeof typeTimes>
    given('「燒烤串泡一下，明天再刷。」照平常的速度說', () => { t = typeTimes('燒烤串泡一下，明天再刷。') })
    then('第一個字在泡泡冒出來之後一下就出來，之後每個字隔一個音節', () => {
      expect(t.at[0]).toBe(START_MS)
      expect(t.at[1] - t.at[0]).toBeCloseTo(1000 / CJK_PER_S, -1)
    })
    and('逗號不唸，只在它之後停一下才說下一個字', () => {
      const comma = 6
      expect(t.at[comma] - t.at[comma - 1]).toBeCloseTo(1000 / CJK_PER_S, -1)
      expect(t.at[comma + 1] - t.at[comma]).toBeCloseTo(PAUSE['，'], -1)
    })
    and('最後的句號在說完的那一刻出來，後面不再停', () => {
      expect(t.end).toBe(t.at[t.at.length - 1])
    })
  })

  scenario('英文字母比中文字快，每個字元都有自己的時間', ({ given, then }) => {
    let zh: number, en: number
    given('一句中文和一句一樣長的英文', () => { zh = typedMs('歡迎光臨歡迎光臨'); en = typedMs('Welcome!') })
    then('英文說得比較快', () => {
      expect(en).toBeLessThan(zh)
      // (seven letters said; the ! isn't, and it's the last)
      expect(en - START_MS).toBeCloseTo(7 * 1000 / LATIN_PER_S, -1)
    })
  })

  scenario('說得慢的人整句拉長，說得快的人縮短', ({ given, then }) => {
    const line = '欸欸，放不下去啦。'
    given('同一句，老闆的速度和累了的速度', () => {})
    then('速度越慢，每個字越晚出來', () => {
      expect(typedMs(line, OWNER_PACE)).toBeGreaterThan(typedMs(line))
      expect(typedMs(line, OWNER_PACE * WORN_PACE)).toBeGreaterThan(typedMs(line, OWNER_PACE))
      expect(typedMs(line, 1.2)).toBeLessThan(typedMs(line))
    })
  })

  scenario('一句話留在頭上，至少到說完再讓人看一下', ({ given, then, and }) => {
    const long = '今天的魚真新鮮，烤得剛剛好，外皮酥脆、裡面多汁，下次還要再來！'
    given('原本只給 2.4 秒的一句長話', () => {})
    then('留到說完再加讀一下的時間', () => { expect(holdFor(long, 2400)).toBe(typedMs(long) + READ_MS) })
    and('短短一句還是照原本給的時間', () => { expect(holdFor('好！', 2400)).toBe(2400) })
  })

  scenario('店員的話記下開始說、說完和收起來的時間', ({ given, when, then, and }) => {
    let w: ReturnType<typeof crewWord>
    given('一位累了的店員', () => { STAFF_TIRED.add('bdd-1088') })
    when('他在第 1000 毫秒說「好的，馬上來！」，原本給 2400 毫秒', () => { w = crewWord(1, 'bdd-1088', '好的，馬上來！', 2400, 1000) })
    then('照累了的速度說，說完的時間在開始之後', () => {
      expect(w.pace).toBeCloseTo(WORN_PACE)
      expect(w.at).toBe(1000)
      expect(w.out).toBe(1000 + typedMs('好的，馬上來！', WORN_PACE))
    })
    and('收起來的時間不早於說完再讀一下', () => {
      expect(w.until).toBe(Math.max(1000 + 2400, w.out + READ_MS))
      STAFF_TIRED.delete('bdd-1088')
    })
  })

  scenario('每位客人有自己的說話速度，每次都一樣', ({ given, then }) => {
    let paces: number[]
    given('一百位客人', () => { paces = Array.from({ length: 100 }, (_, i) => guestPace(i + 1)) })
    then('都在 0.85 到 1.15 之間，有快有慢，同一位每次一樣', () => {
      for (const p of paces) { expect(p).toBeGreaterThanOrEqual(0.85); expect(p).toBeLessThanOrEqual(1.15) }
      expect(Math.max(...paces) - Math.min(...paces)).toBeGreaterThan(0.2)
      expect(guestPace(42)).toBe(guestPace(42))
    })
  })
})
