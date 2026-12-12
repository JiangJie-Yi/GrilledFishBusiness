import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { kindOf } from '@/data/guests'
import { BENCH_CHAT, BENCH_MEET } from '@/data/dozeLines'
import { circleOf, knowChance, knows, KNOW_MOST } from '@/game/guests/acquaint'
import { BENCH_REPLY_LATE, benchMet, benchReply, benchSaid, chatDue, chatting, CHAT_MOST, meetDue, MEET_AFTER, newBenchPair, pickBenchLine, sideBySide } from '@/game/guests/benchTalk'
import { BENCH_EACH } from '@/shops/grill/bar'

/** every pair of customers among the first `n` ids */
const pairs = (n: number) => {
  const out: [number, number][] = []
  for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) out.push([a, b])
  return out
}

feature('候位長凳上認識的客人會打招呼、聊天（第 1540 項：「在後位的客人，看能不能也有些互動，如果是認識的。」）', () => {
  scenario('同一類的人才會認識：不同圈子的人互不認識', ({ given, then, and }) => {
    const w = { all: [] as [number, number][] }
    given('三百位客人兩兩配對', () => { w.all = pairs(300) })
    then('認識的兩個人一定在同一個圈子（上班族、學生、街坊、夜裡工作的人……）', () => {
      for (const [a, b] of w.all) if (knows(a, b)) expect(circleOf(a)).toBe(circleOf(b))
    })
    and('觀光客在這裡不認識任何人', () => {
      expect(knowChance('foreignTourist', 'foreignTourist')).toBe(0)
      for (const [a, b] of w.all) if (kindOf(a).kind === 'foreignTourist') expect(knows(a, b)).toBe(false)
    })
    and('上班族跟國中生不認識', () => { expect(knowChance('salaryman', 'schoolboy')).toBe(0) })
  })

  scenario('同一個圈子裡也不是每一對都認識，身分一樣的比較容易認識', ({ given, then, and }) => {
    const w = { same: 0, known: 0 }
    given('三百位客人裡同一個圈子的每一對', () => {
      for (const [a, b] of pairs(300)) {
        if (!circleOf(a) || circleOf(a) !== circleOf(b)) continue
        w.same++
        if (knows(a, b)) w.known++
      }
    })
    then('認識的大約三到七成', () => {
      expect(w.known / w.same).toBeGreaterThan(0.3)
      expect(w.known / w.same).toBeLessThan(0.7)
    })
    and('兩個上班族比上班族跟粉領族更容易認識', () => { expect(knowChance('salaryman', 'salaryman')).toBeGreaterThan(knowChance('salaryman', 'officeLady')) })
  })

  scenario('熟客多的日子，認識的人多一些', ({ given, then, and }) => {
    const w = { plain: 0, regulars: 0 }
    given('同樣三百位客人，平常日與熟客日各算一次', () => {
      for (const [a, b] of pairs(300)) {
        if (knows(a, b)) w.plain++
        if (knows(a, b, true)) w.regulars++
      }
    })
    then('熟客日認識的對數比平常多', () => { expect(w.regulars).toBeGreaterThan(w.plain * 1.2) })
    and('但也不是每一對都認識', () => { expect(knowChance('salaryman', 'salaryman', true)).toBeLessThanOrEqual(KNOW_MOST) })
  })

  scenario('認不認識是兩個人之間的事：誰先坐下都一樣，自己不會跟自己打招呼', ({ then, and }) => {
    then('甲認識乙，乙就認識甲', () => { for (const [a, b] of pairs(120)) expect(knows(a, b)).toBe(knows(b, a)) })
    and('自己不算', () => { expect(knows(7, 7)).toBe(false) })
  })

  scenario('只有並排坐在同一條長凳上的才會互動', ({ then, and }) => {
    then('同一條長凳的相鄰兩位會', () => { expect(sideBySide(0, 1, BENCH_EACH)).toBe(true) })
    and('隔一個位子的不會', () => { expect(sideBySide(0, 2, BENCH_EACH)).toBe(false) })
    and('坐在兩條長凳交界的兩端也不會', () => { expect(sideBySide(BENCH_EACH - 1, BENCH_EACH, BENCH_EACH)).toBe(false) })
  })

  scenario('坐下一會兒才看到對方，先打招呼，對方聽完才回話', ({ given, when, then, and }) => {
    const p = newBenchPair(11, 12, 'office', 10, 0)
    given('乙在第 10 秒坐到甲旁邊', () => { expect(meetDue(p, 10)).toBe(false) })
    when('過了一下下', () => { expect(meetDue(p, 10 + MEET_AFTER[0])).toBe(true) })
    then('甲打招呼，乙要等甲說完才回', () => {
      benchMet(p, '咦，這不是課長嗎？', 12, '喔，你也來啦！', 12, 1000, 0)
      expect(benchReply(p, 1000, true)).toBe('wait')
      expect(benchReply(p, p.reply!.at, true)).toBe('say')
    })
    and('乙正在忙（睡著、被叫走）時先不回，太久就算了', () => {
      expect(benchReply(p, p.reply!.at, false)).toBe('wait')
      expect(benchReply(p, p.reply!.at + BENCH_REPLY_LATE + 1, true)).toBe('drop')
    })
  })

  scenario('聊幾句就聊完了，聊完之後才可能打瞌睡', ({ given, when, then, and }) => {
    const p = newBenchPair(21, 22, 'night', 0, 0.5)
    let t = 0, said = 0
    given('兩個人打過招呼', () => { benchMet(p, '辛苦了！', 22, '你也是！', 2, 0, 0.5); p.reply = undefined })
    when('一直坐著聊', () => {
      for (t = 2; t < 300; t += 0.5) {
        if (!chatDue(p, t)) continue
        benchSaid(p, said % BENCH_CHAT.length, '……', 21, '……', false, t, t * 1000, 0.3)
        p.reply = undefined
        said++
      }
    })
    then(`說了 ${CHAT_MOST} 句就停`, () => { expect(said).toBe(CHAT_MOST) })
    and('聊天中不打瞌睡，聊完了才會', () => {
      const q = newBenchPair(1, 2, 'night', 0, 0)
      expect(chatting(q)).toBe(true)
      expect(chatting(p)).toBe(false)
    })
  })

  scenario('說的話是自己圈子的或誰都會說的，不會一直重複上一句', ({ then, and }) => {
    then('上班族之間的閒聊只挑上班族的或通用的，不挑上一句', () => {
      for (let k = 0; k < 20; k++) {
        const i = pickBenchLine(BENCH_CHAT, 'office', 0, k / 20)
        expect(i).not.toBe(0)
        expect([undefined, 'office']).toContain(BENCH_CHAT[i].circle)
      }
    })
    and('打招呼的話每個圈子都有自己的', () => {
      for (const c of ['office', 'school', 'kids', 'campus', 'neighbours', 'night', 'rough'] as const) {
        const i = pickBenchLine(BENCH_MEET, c, -1, 0.5, true)
        expect(i).toBeGreaterThanOrEqual(0)
        expect(BENCH_MEET[i].circle).toBe(c)
      }
    })
  })
})
