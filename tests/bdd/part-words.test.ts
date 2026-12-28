// (item 2029, the owner's 「因為是工讀生多半是打雜…一般會希望能供住」) What a part-timer says fits the day it is, who they are and where they live.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PART_EXAM, PART_OWN, PART_SOON, PART_UPSTAIRS, PART_WORK, PART_PRAISED, PART_SCOLDED } from '@/data/partLines'
import { PART_KINDS, type PartKindId } from '@/data/people'
import { linesFor, OPEN_HOME, SHIFT_IN, CLOSE_HOME } from '@/data/commuteLines'
import { HOME_TALK } from '@/data/homeTalk'
import { classDay, partKind, partOwn } from '@/game/staff/partWords'
import { dateOfDay } from '@/game/world/doorTv'
import { examsNear } from '@/game/guests/pastime'

const LANGS = ['zh', 'ja', 'en'] as const
const all = (kind: PartKindId, when?: 'today' | 'eve') => PART_OWN[kind].filter((w) => w.when === when).map((w) => w.zh)
/** the first business day from `from` on for which it's so */
const dayWhen = (ok: (day: number) => boolean, from = 1) => { for (let d = from; d < from + 800; d++) if (ok(d)) return d; throw new Error('none') }
const exam = (d: number) => { const { month, date } = dateOfDay(d); return examsNear(month + 1, date) }

feature('工讀生說的話（第 2029 項）', () => {
  scenario('學生平日才說上課的事，週六、寒暑假不說', ({ given, when, then, and }) => {
    given('一個沒有考試的平日（隔天也有課）、一個週六、一個七月天', (w) => {
      w.weekday = dayWhen((d) => classDay(d) && classDay(d + 1) && !exam(d))
      w.saturday = dayWhen((d) => dateOfDay(d).weekday === 6 && !exam(d))
      w.july = dayWhen((d) => dateOfDay(d).month === 6 && !exam(d) && dateOfDay(d).weekday === 3)
    })
    when('平日', (w) => { w.said = partOwn({ kind: 'student', upstairs: false, day: w.weekday, left: 200 }, 'zh') })
    then('會說下課直接過來、明天早八', (w) => { for (const t of [...all('student', 'today'), ...all('student', 'eve')]) expect(w.said).toContain(t) })
    and('週六、七月都不說下課直接過來', (w) => {
      for (const day of [w.saturday, w.july]) {
        const said = partOwn({ kind: 'student', upstairs: false, day, left: 200 }, 'zh')
        expect(said.length).toBeGreaterThan(0)
        for (const t of all('student', 'today')) expect(said).not.toContain(t)
      }
    })
  })
  scenario('考試週只有學生在念考試，研究生、打工度假的不會', ({ given, then, and }) => {
    let day = 0
    given('開店後第一個考試週', () => { day = dayWhen(exam) })
    then('學生說的都是考試的事', () => expect(partOwn({ kind: 'student', upstairs: false, day, left: 200 }, 'zh')).toEqual([...PART_EXAM.zh]))
    and('研究生、打工度假的說自己的', () => {
      for (const kind of ['grad', 'away'] as const) for (const t of partOwn({ kind, upstairs: false, day, left: 200 }, 'zh')) expect(PART_EXAM.zh).not.toContain(t)
    })
    and('第一個考試週在開店後兩週內，平常玩就聽得到', () => expect(day).toBeLessThanOrEqual(14))
  })
  scenario('快下班才說快下班了；住樓上的才說樓上', ({ then, and }) => {
    const life = { kind: 'away', upstairs: false, day: 3 } as const
    then('還有兩小時：不說', () => { for (const t of partOwn({ ...life, left: 120 }, 'zh')) expect(PART_SOON.zh).not.toContain(t) })
    and('剩二十分鐘：說的都是快下班', () => expect(partOwn({ ...life, left: 20 }, 'zh')).toEqual([...PART_SOON.zh]))
    and('通勤的不說樓上的棉被', () => { for (const t of partOwn({ ...life, left: 120 }, 'zh')) expect(PART_UPSTAIRS.zh).not.toContain(t) })
    and('住樓上的會說', () => expect(partOwn({ ...life, upstairs: true, left: 120 }, 'zh')).toEqual(expect.arrayContaining([...PART_UPSTAIRS.zh])))
  })
  scenario('應徵單上寫的，就是他說的身分', ({ then }) => {
    then('每一種開頭都認得出是學生、研究生還是打工度假', () => {
      for (const k of Object.keys(PART_KINDS) as PartKindId[]) for (const from of PART_KINDS[k].from) expect(partKind(`${from}，想存錢`)).toBe(k)
    })
  })
  scenario('來上班、下班說的是工讀生的話，不是外場的', ({ then, and }) => {
    then('進門、接班、回家都有自己的一套，跟外場的不同', () => {
      for (const pool of [OPEN_HOME, SHIFT_IN, CLOSE_HOME]) for (const heard of ['all', 'owner'] as const) {
        const part = linesFor(pool, heard, 'part').zh, server = linesFor(pool, heard, 'server').zh
        expect(part.length).toBeGreaterThan(1)
        expect(part).not.toEqual(server)
      }
    })
    and('只有老闆一個人在的時候，不說「大家」', () => {
      for (const pool of [OPEN_HOME, SHIFT_IN, CLOSE_HOME]) for (const t of linesFor(pool, 'owner', 'part').zh) expect(t).not.toContain('大家')
    })
  })
  scenario('三種語言都有，一句一句對得上', ({ then }) => {
    then('每一組三語的句數一樣，沒有空的', () => {
      for (const p of [...Object.values(PART_WORK), PART_EXAM, PART_SOON, PART_UPSTAIRS, PART_PRAISED, PART_SCOLDED]) for (const l of LANGS) { expect(p[l].length).toBe(p.zh.length); for (const t of p[l]) expect(t.trim()).not.toBe('') }
      for (const ws of Object.values(PART_OWN)) for (const w of ws) for (const l of LANGS) expect(w[l].trim()).not.toBe('')
      expect(HOME_TALK.idle.filter((l) => l.by === 'part').length).toBeGreaterThanOrEqual(4)
    })
  })
})
