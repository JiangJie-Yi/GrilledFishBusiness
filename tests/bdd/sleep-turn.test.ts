import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SLEEP_TALK, TOSS, faceTurn, heaveAt, rollAt, talkOn, tossOn, tossStart } from '@/game/staff/sleepTurn'
import { SLEEP_TALK_LINES, sleepLineAfter } from '@/data/sleepTalk'

/** the most a value moves in one frame at 60 a second over `s` seconds */
const mostAFrame = (f: (t: number) => number, s: number) => {
  let most = 0, was = f(0)
  for (let i = 1; i <= Math.ceil(s * 60); i++) { const v = f(i / 60); most = Math.max(most, Math.abs(v - was)); was = v }
  return most
}

feature('老闆睡著時會翻身、說夢話（第 1569 項）', () => {
  scenario('隔一陣子翻身，翻過去躺一會兒再翻回來，下次翻另一邊', ({ given, when, then, and }) => {
    const n = tossStart(0, 0.5, 0.2)
    const turns: { at: number; to: number }[] = []
    given('他剛睡著，仰躺', () => { expect(n.to).toBe(0) })
    when('睡了 10 分鐘（每格 1/30 秒）', () => {
      for (let i = 0; i < 600 * 30; i++) if (tossOn(n, 1 / 30, true, (i % 7) / 7)) turns.push({ at: (i + 1) / 30, to: n.to })
    })
    then('第一次翻身在睡著 20 秒以後，不是一躺下就翻', () => { expect(turns[0].at).toBeGreaterThanOrEqual(TOSS.every[0] - 1e-9) })
    and('翻到側邊之後一定翻回仰躺，兩邊輪流', () => {
      expect(Math.abs(turns[0].to)).toBe(1)
      for (let i = 1; i < turns.length; i++) expect(turns[i].to).toBe(i % 2 === 1 ? 0 : -turns[i - 2].to)
    })
    and('不會一直翻：兩次翻身至少隔 14 秒，10 分鐘翻 10 到 30 次', () => {
      for (let i = 1; i < turns.length; i++) expect(turns[i].at - turns[i - 1].at).toBeGreaterThanOrEqual(TOSS.hold[0] - 1e-9)
      expect(turns.length).toBeGreaterThanOrEqual(10)
      expect(turns.length).toBeLessThanOrEqual(30)
    })
  })

  scenario('被搖或翻身到一半，不會又翻一次', ({ then }) => {
    then('被搖的時候不翻', () => {
      const n = tossStart(0, 0, 0)
      for (let i = 0; i < 120 * 30; i++) expect(tossOn(n, 1 / 30, false, 0.5)).toBe(false)
    })
  })

  scenario('翻身有預備動作：先往反方向一點，再翻過去，稍微超過再停好', ({ then, and }) => {
    then('一開始先往反方向（不超過 12%）', () => {
      let least = 0
      for (let i = 0; i <= 100; i++) least = Math.min(least, rollAt(0, 1, (i / 100) * TOSS.move))
      expect(least).toBeLessThan(0)
      expect(least).toBeGreaterThanOrEqual(-TOSS.push - 1e-9)
    })
    and('稍微翻過頭（不超過 10%），最後剛好停在側邊', () => {
      let most = 0
      for (let i = 0; i <= 100; i++) most = Math.max(most, rollAt(0, 1, (i / 100) * TOSS.move))
      expect(most).toBeGreaterThan(1)
      expect(most).toBeLessThanOrEqual(1 + TOSS.settle + 1e-9)
      expect(rollAt(0, 1, TOSS.move)).toBe(1)
    })
    and('整個翻身不跳格（每格不超過 5%）', () => {
      expect(mostAFrame((t) => rollAt(0, 1, t), TOSS.move + 0.2)).toBeLessThan(0.05)
      expect(mostAFrame((t) => rollAt(-1, 0, t), TOSS.move + 0.2)).toBeLessThan(0.05)
    })
    and('翻過去的時候身體與棉被抬起一點再落下', () => {
      expect(heaveAt(0)).toBe(0)
      expect(heaveAt(TOSS.move / 2)).toBeCloseTo(1, 9)
      expect(heaveAt(TOSS.move)).toBe(0)
    })
  })

  scenario('臉跟著翻到那一邊的枕頭上', ({ then, and }) => {
    const back = 0.55
    then('仰躺時跟原本一樣朝外', () => { expect(faceTurn(0, back)).toBe(back) })
    and('翻向外側更朝外，翻向牆時臉轉向牆', () => {
      expect(faceTurn(1, back)).toBeGreaterThan(back)
      expect(faceTurn(-1, back)).toBeLessThan(0)
    })
    and('一路連續轉過去', () => {
      expect(mostAFrame((t) => faceTurn(rollAt(0, -1, t), back), TOSS.move + 0.2)).toBeLessThan(0.08)
    })
  })

  scenario('說夢話：偶爾說一句，不會連續兩次說同一句', ({ then, and }) => {
    then('三種語言都有，每句不長（中文 14 字以內）', () => {
      for (const l of SLEEP_TALK_LINES) {
        expect(l.zh.length).toBeGreaterThan(0); expect(l.ja.length).toBeGreaterThan(0); expect(l.en.length).toBeGreaterThan(0)
        expect([...l.zh].length).toBeLessThanOrEqual(14)
      }
    })
    and('不用表情符號或特殊符號', () => {
      for (const l of SLEEP_TALK_LINES) for (const s of [l.zh, l.ja, l.en]) expect(s).toMatch(/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}A-Za-z ー〜…、。，！？'.,!?-]+$/u)
    })
    and('換下一句時不會是同一句，每一句都說得到', () => {
      const seen = new Set<number>()
      for (let was = -1; was < SLEEP_TALK_LINES.length; was++) for (let r = 0; r <= 1; r += 0.01) {
        const i = sleepLineAfter(was, r)
        expect(i).not.toBe(was)
        seen.add(i)
      }
      expect(seen.size).toBe(SLEEP_TALK_LINES.length)
    })
    and('不會一直說：至少隔 24 秒', () => {
      const n = tossStart(0.5, 0, 0.5)
      const at: number[] = []
      for (let i = 0; i < 600 * 30; i++) if (talkOn(n, 1 / 30, true, (i % 11) / 11, (i % 5) / 5, 'zh')) at.push((i + 1) / 30)
      expect(at.length).toBeGreaterThan(5)
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(SLEEP_TALK.every[0] - 1e-9)
    })
  })
})
