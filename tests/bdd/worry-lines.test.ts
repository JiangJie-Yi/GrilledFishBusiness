import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DEEP_DEBT } from '@/game/money/debt'
import { ELBOWS, RESTLESS_TOSS, SIGH, WORRY, elbowsPose, restlessStart, sighBreath, worryNow } from '@/game/staff/bossWorry'
import { TOSS, tossOn, tossStart } from '@/game/staff/sleepTurn'
import { LYING_AWAKE, WORRY_LINES, nextWorry, owedWords, worryFits, worryText, type WorryNow } from '@/data/worryLines'

/** a seeded 0..1 (the same run every time) */
const rng = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const ALL: WorryNow = { crew: true, open: true, guests: true, empty: true, idle: true, lostLast: true, lostRun: true, deep: true, sunk: true }

feature('欠錢時老闆嘴上的煩惱與睡不著的嘆氣（第 1635 項）', () => {
  scenario('煩惱的話不會連著說同一句，最近說過的幾句也先不說（第 1645 項店主：「老闆還是再說一樣的話」）', ({ given, when, then, and }) => {
    given('他一直在擔心錢，什麼情況都對得上', (w) => { w.recent = [] as number[]; w.said = [] as number[]; w.r = rng(7) })
    when('連著說了三百次煩惱的話（記住最近四句）', (w) => {
      for (let n = 0; n < 300; n++) {
        const i = nextWorry(WORRY_LINES, ALL, w.r(), w.recent)
        w.said.push(i); w.recent.push(i); if (w.recent.length > 4) w.recent.shift()
      }
    })
    then('沒有一次說不出話', (w) => { expect(w.said.every((i: number) => i >= 0)).toBe(true) })
    and('連續五句裡沒有重複的', (w) => {
      for (let n = 4; n < w.said.length; n++) expect(new Set(w.said.slice(n - 4, n + 1)).size).toBe(5)
    })
    and('每一句都輪得到', (w) => { expect(new Set(w.said).size).toBe(WORRY_LINES.length) })
    and('只剩一句對得上時，寧可不說也不連說兩次；最近說過、但不是上一句的可以再說', () => {
      const only = WORRY_LINES.findIndex((l) => !l.when)
      const one = WORRY_LINES.map((l, i) => (i === only ? l : { ...l, when: ['sunk' as const] }))
      expect(nextWorry(one, {}, 0.5, [only])).toBe(-1)
      expect(nextWorry(one, {}, 0.5, [only, 3])).toBe(only)
    })
  })
  scenario('說的煩惱對得上當下的情況', ({ then, and }) => {
    then('沒有員工時不說欠薪水；有員工但現金還是正的也不說', () => {
      const pay = WORRY_LINES.filter((l) => l.when?.includes('crew'))
      expect(pay.length).toBeGreaterThan(0)
      const none = worryNow(-27922, 0, true, false, {}), paid = worryNow(500, 3, true, false, {})
      for (const l of pay) { expect(worryFits(l, none)).toBe(false); expect(worryFits(l, paid)).toBe(false) }
      expect(worryNow(-27922, 3, true, false, {}).crew).toBe(true)
    })
    and('「店門不開房租照付」只在營業時間沒開店時說；「客人怎麼還不來」只在開著沒客人時說', () => {
      expect(worryNow(-27922, 0, false, true, {}).idle).toBe(true)
      expect(worryNow(-27922, 0, true, true, {}).idle).toBe(false)
      expect(worryNow(-27922, 0, false, false, {}).idle).toBe(false)
      expect(worryNow(-27922, 0, true, false, { empty: true }).empty).toBe(true)
      expect(worryNow(-27922, 0, false, true, { empty: true }).empty).toBe(false)
    })
    and('欠到深紅才說「要烤多少串才補得回來」，欠到一半要倒（五萬）才說「撐不住了」，那時臉上冒冷汗', () => {
      expect(worryNow(-(DEEP_DEBT - 1), 0, true, false, {}).deep).toBe(false)
      expect(worryNow(-DEEP_DEBT, 0, true, false, {}).deep).toBe(true)
      expect(worryNow(-27922, 0, true, false, {}).sunk).toBe(false)
      expect(worryNow(-WORRY.full, 0, true, false, {}).sunk).toBe(true)
      for (const l of WORRY_LINES) if (l.when?.includes('sunk')) expect(l.face).toBe('panic')
    })
    and('昨天虧、連著虧的話只在結算表上真的虧了才說', () => {
      const n = worryNow(-27922, 0, true, false, {})
      for (const l of WORRY_LINES) if (l.when?.some((c) => c === 'lostLast' || c === 'lostRun')) expect(worryFits(l, n)).toBe(false)
    })
    and('什麼情況都沒有時也有話說（不會一直說不出來）', () => {
      expect(nextWorry(WORRY_LINES, {}, 0.3, [])).toBeGreaterThanOrEqual(0)
      expect(nextWorry(LYING_AWAKE, {}, 0.3, [])).toBeGreaterThanOrEqual(0)
    })
  })
  scenario('欠多少照右上角的數字說成口語', ({ then, and }) => {
    then('店主截圖的 -27,922：中文「2萬7千多」、日文「2万7千」、英文「27 thousand」', () => {
      expect(owedWords(27922, 'zh')).toBe('2萬7千多')
      expect(owedWords(27922, 'ja')).toBe('2万7千')
      expect(owedWords(27922, 'en')).toBe('27 thousand')
    })
    and('整數的不加「多」，不到一千照實說', () => {
      expect(owedWords(20000, 'zh')).toBe('2萬')
      expect(owedWords(9000, 'zh')).toBe('9千')
      expect(owedWords(9974, 'zh')).toBe('9千多')
      expect(owedWords(500, 'zh')).toBe('500塊')
      expect(owedWords(500, 'en')).toBe('500')
      expect(owedWords(105000, 'ja')).toBe('10万5千')
    })
    and('句子裡的 {n} 換成欠的數字，三種語言都換', () => {
      const l = WORRY_LINES.find((x) => x.zh.includes('{n}'))!
      for (const lang of ['zh', 'ja', 'en'] as const) {
        const t = worryText(l, lang, 27922)
        expect(t).not.toContain('{n}')
        expect(t).toContain(owedWords(27922, lang))
      }
    })
  })
  scenario('每一句都有中日英三種，躺著嘆的話很短', ({ then, and }) => {
    then('沒有空的句子；有 {n} 的三種語言都有', () => {
      for (const l of [...WORRY_LINES, ...LYING_AWAKE]) {
        for (const t of [l.zh, l.ja, l.en]) expect(t.trim().length).toBeGreaterThan(0)
        const n = [l.zh, l.ja, l.en].map((t) => t.includes('{n}'))
        expect(n.every((x) => x === n[0])).toBe(true)
      }
    })
    and('沒有兩句一樣的', () => {
      for (const ls of [WORRY_LINES, LYING_AWAKE]) for (const k of ['zh', 'ja', 'en'] as const) expect(new Set(ls.map((l) => l[k])).size).toBe(ls.length)
    })
    and('躺著嘆的話中文不超過 14 個字（在他頭上冒出來，不是一大段）', () => {
      for (const l of LYING_AWAKE) expect(worryText(l, 'zh', 27922).length).toBeLessThanOrEqual(14)
    })
  })
  scenario('對客人說的話照常，不會跟著結巴（他在客人面前撐住）', ({ then, and }) => {
    then('員工與老闆對客人的招呼、道謝（crewTalk）不經過緊張的改寫', () => {
      const src = readFileSync('src/shops/grill/staff/crewTalk.ts', 'utf8')
      expect(src).not.toMatch(/bossWorry|nervousLine/)
    })
    and('老闆讓位給等位的客人、招呼客人來結帳的話，用照原樣說的那一個', () => {
      const src = readFileSync('src/shops/grill/staff/Boss.tsx', 'utf8')
      expect(src).toMatch(/setSayAsIs\(\{ text: pick3\('來來，請坐請坐。'/)
      expect(src).toMatch(/\? setSayAsIs : setSay\)\(\{ text: tillAt\.till === 'cashier'/)
    })
  })
  scenario('睡不著時翻來覆去，比睡著時常翻身', ({ given, when, then }) => {
    given('一晚睡著、一晚睡不著，各躺五分鐘', (w) => { w.asleep = 0; w.awake = 0 })
    when('一格一格地過', (w) => {
      const r = rng(3), a = tossStart(r(), r(), r()), b = tossStart(r(), r(), r(), RESTLESS_TOSS)
      for (let t = 0; t < 300; t += 0.05) {
        if (tossOn(a, 0.05, true, r())) w.asleep++
        if (tossOn(b, 0.05, true, r(), RESTLESS_TOSS)) w.awake++
      }
    })
    then('睡不著的那晚翻身至少是睡著的三倍，而且每次都翻完才翻下一次', (w) => {
      expect(w.awake).toBeGreaterThanOrEqual(w.asleep * 3)
      expect(w.awake).toBeLessThanOrEqual(300 / (RESTLESS_TOSS.every[0] / 2 + RESTLESS_TOSS.move))
      expect(TOSS.every[0]).toBeGreaterThan(RESTLESS_TOSS.every[1])
    })
  })
  scenario('撐起上半身有預備、有餘勢：先吸一口氣縮一下，起來時超過一點再回來，躺回去時身體陷一下', ({ given, then, and }) => {
    given('他睡不著，第 0 秒開始撐起來，撐 5 秒', (w) => { w.s = restlessStart(1, 0.5, 0.5, 0.5); w.s.up = 0; w.s.upFor = 5 })
    then('一開始還沒起來，先縮一下（預備）', (w) => {
      w.s.up = WORRY.sitMove * ELBOWS.gather * 0.99
      const p = elbowsPose(w.s)
      expect(p.up).toBe(0)
      expect(p.gather).toBeGreaterThan(0.9)
    })
    and('起來時超過一點再回到撐好的高度', (w) => {
      let most = 0
      for (let t = 0; t <= WORRY.sitMove; t += 0.01) { w.s.up = t; most = Math.max(most, elbowsPose(w.s).up) }
      expect(most).toBeGreaterThan(1.05)
      expect(most).toBeLessThanOrEqual(1 + ELBOWS.over + 1e-9)
      w.s.up = WORRY.sitMove; expect(elbowsPose(w.s).up).toBe(1)
    })
    and('躺回去：先整個躺平，剩下的時間身體往床墊陷一下再回來（餘勢），最後一格什麼都沒有', (w) => {
      w.s.up = w.s.upFor - WORRY.sitMove * ELBOWS.land * 0.5
      const p = elbowsPose(w.s)
      expect(p.up).toBe(0)
      expect(p.land).toBeGreaterThan(0.9)
      w.s.up = w.s.upFor
      expect(elbowsPose(w.s).land).toBeCloseTo(0, 9)
    })
    and('整段一格一格看沒有跳動：撐起的高度每 1/60 秒最多變 0.08；縮一下、陷一下快一點（只有身高的 3%），每格也不到 0.25', (w) => {
      let was = elbowsPose(w.s, { up: 0, gather: 0, land: 0 }), up = 0, squash = 0
      const p = { up: 0, gather: 0, land: 0 }
      for (let t = 0; t <= w.s.upFor; t += 1 / 60) {
        w.s.up = t; elbowsPose(w.s, p)
        if (t > 0) { up = Math.max(up, Math.abs(p.up - was.up)); squash = Math.max(squash, Math.abs(p.gather - was.gather), Math.abs(p.land - was.land)) }
        was = { ...p }
      }
      expect(up).toBeLessThan(0.08)
      expect(squash).toBeLessThan(0.25)
    })
    and('躺著的時候、沒在擔心的時候都是平的', () => {
      expect(elbowsPose(null)).toEqual({ up: 0, gather: 0, land: 0 })
      expect(elbowsPose(restlessStart(1, 0.5, 0.5, 0.5))).toEqual({ up: 0, gather: 0, land: 0 })
    })
  })
  scenario('嘆氣時吸一口氣、慢慢吐出來', ({ then, and }) => {
    then('吸得快、吐得慢', () => {
      expect(SIGH.out).toBeGreaterThan(SIGH.in * 2)
      expect(sighBreath(SIGH.in)).toBeCloseTo(1, 9)
      expect(sighBreath(SIGH.in / 2)).toBeCloseTo(0.5, 9)
    })
    and('嘆氣前後、還沒嘆過都沒有', () => {
      expect(sighBreath(-1)).toBe(0)
      expect(sighBreath(SIGH.in + SIGH.out + 0.01)).toBe(0)
      expect(sighBreath(NaN)).toBe(0)
      expect(sighBreath((performance.now() - -1e9) / 1000)).toBe(0)
    })
  })
})
