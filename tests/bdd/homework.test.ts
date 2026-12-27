import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KINDS, type GuestKind } from '@/data/guests'
import { HOMEWORK_ASKS } from '@/data/homeworkLines'
import { roomBeside } from '@/game/service/placeSetting'
import { BEAT_S, PAGE_LINES, STAY_ON, WORK_AWAY_S, WORK_OUT_S, bringsHomework, linesOf, newHomework, pageSeen, staysOn, stepHomework, workDone, writesHere, type Homework, type WorkBeat } from '@/game/guests/homework'

/** one child's whole homework, 20 frames a second of the shop's, nothing to eat: every beat they were at, in order, and how long it all took */
function whole(id: number, alone = false) {
  const h = newHomework(id), beats: WorkBeat[] = []
  let t = 0, n = -1
  for (; t < 900 && !(workDone(h) && h.at === 'in'); t += 0.05) {
    stepHomework(h, id, 0.05, true, false, alone)
    if (h.at === 'on' && h.n !== n) { n = h.n; beats.push(h.beat) }
  }
  return { h, beats, t }
}

feature('小學生帶功課來店裡寫（第 1961 項，店主：「有的小學生還會帶功課來寫，會坐比較久一些」）', () => {
  scenario('平日多半的小學生帶著功課，假日少一點；大人不帶', ({ then, and }) => {
    const share = (kind: GuestKind, day: number) => { let n = 0; for (let id = 1; id <= 1000; id++) if (bringsHomework(kind, id, day)) n++; return n / 1000 }
    then('星期三大約四分之三的小學男生、女生帶著', () => { for (const k of ['kid', 'kidGirl'] as const) { expect(share(k, 3)).toBeGreaterThan(0.68); expect(share(k, 3)).toBeLessThan(0.82) } })
    and('星期天大約三分之一', () => { expect(share('kid', 0)).toBeGreaterThan(0.28); expect(share('kid', 0)).toBeLessThan(0.42) })
    and('其他客人都不帶', () => { for (const k of KINDS) if (k.kind !== 'kid' && k.kind !== 'kidGirl') expect(share(k.kind, 3)).toBe(0) })
    and('同一位小學生同一天問幾次都一樣', () => { for (let id = 1; id < 200; id++) expect(bringsHomework('kid', id, 3)).toBe(bringsHomework('kid', id, 3)) })
  })

  scenario('先從書包拿出來攤開才寫，一行一行寫，寫滿一頁翻頁，寫完收起來', ({ when, then, and }) => {
    when('六十位小學生各把功課寫完', (w) => { w.all = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, ...whole(i + 1) })) })
    then('拿出來的那兩秒多，本子上一個字都還沒有', () => {
      const h = newHomework(5)
      for (let t = 0; t < WORK_OUT_S - 0.1; t += 0.05) stepHomework(h, 5, 0.05, true)
      expect(h.at).toBe('out'); expect(pageSeen(h)).toBe(0)
    })
    and('每一位都寫完了，寫的行數就是那幾頁', (w) => { for (const x of w.all) { expect(workDone(x.h)).toBe(true); expect(x.h.lines).toBe(linesOf(x.id)) } })
    and('滿一頁才翻，翻的次數比頁數少一次', (w) => { for (const x of w.all) expect(x.beats.filter((b: WorkBeat) => b === 'turn').length).toBe(linesOf(x.id) / PAGE_LINES - 1) })
    and('停下來想、擦掉、抬頭問人、抬頭看看都有人做', (w) => { for (const b of ['think', 'rub', 'ask', 'up'] as const) expect(w.all.some((x: { beats: WorkBeat[] }) => x.beats.includes(b))).toBe(true) })
    and('寫字的時候最多，超過一半', (w) => { const all = w.all.flatMap((x: { beats: WorkBeat[] }) => x.beats); expect(all.filter((b: WorkBeat) => b === 'write').length / all.length).toBeGreaterThan(0.5) })
    and('沒有兩次「想」或「擦」連在一起：做完別的都回去寫', (w) => { for (const x of w.all) for (let i = 1; i < x.beats.length; i++) expect(x.beats[i] !== 'write' && x.beats[i - 1] !== 'write').toBe(false) })
    and('收回書包，手邊空了', (w) => { for (const x of w.all) expect(x.h.at).toBe('in') })
  })

  scenario('擦掉的字真的不見，再重寫一次', ({ given, when, then, and }) => {
    given('一位寫到第三行、正要擦掉的小學生', (w) => { w.h = { ...newHomework(3), at: 'on', beat: 'rub', k: 0, len: BEAT_S.rub[0], lines: 3, n: 4 } as Homework; w.was = pageSeen(w.h) })
    when('擦完', (w) => { while (w.h.beat === 'rub') stepHomework(w.h, 3, 0.05, true) })
    then('本子上少一行', (w) => { expect(w.was).toBe(3); expect(pageSeen(w.h)).toBeCloseTo(2, 1) })
    and('接著是重寫', (w) => { expect(w.h.beat).toBe('write') })
  })

  scenario('菜來了先收起來，寫到一半的還在；吃完再拿出來接著寫', ({ given, when, then, and }) => {
    given('寫了兩行多的小學生', (w) => { w.h = newHomework(9); while (w.h.lines < 2) stepHomework(w.h, 9, 0.05, true); w.lines = w.h.lines })
    when('菜放到面前', (w) => { for (let t = 0; t < WORK_AWAY_S + 0.3; t += 0.05) stepHomework(w.h, 9, 0.05, false) })
    then('本子收回書包了', (w) => { expect(w.h.at).toBe('in') })
    and('吃的時候一行也沒有多', (w) => { for (let t = 0; t < 30; t += 0.05) stepHomework(w.h, 9, 0.05, false); expect(w.h.lines).toBe(w.lines); expect(w.h.at).toBe('in') })
    when('吃完了', (w) => { for (let t = 0; t < WORK_OUT_S + 0.3; t += 0.05) stepHomework(w.h, 9, 0.05, true) })
    then('又攤開來，從那一行接著寫', (w) => { expect(w.h.at).toBe('on'); expect(w.h.lines).toBeGreaterThanOrEqual(w.lines); expect(['write', 'turn']).toContain(w.h.beat) })
  })

  scenario('吃完留下來寫完才走；客滿、有人等、要打烊就不留；最多留一陣子', ({ then, and }) => {
    const half = { ...newHomework(4), at: 'on', lines: 3 } as Homework
    then('還有功課、店裡有空位：留下來', () => { expect(staysOn(half, 2, true)).toBe(true) })
    and('沒有空位：不留', () => { expect(staysOn(half, 2, false)).toBe(false) })
    and(`留了 ${STAY_ON} 分鐘還沒寫完也該走了`, () => { expect(staysOn(half, STAY_ON, true)).toBe(false) })
    and('寫完、本子收好了就走', () => { expect(staysOn({ ...half, at: 'in', lines: half.all }, 2, true)).toBe(false) })
    and('沒帶功課的不留', () => { expect(staysOn(undefined, 0, true)).toBe(false) })
  })

  scenario('吃完時盤子還在面前：本子對折放在盤子旁邊空著的那一側寫', ({ then, and }) => {
    then('圓盤、沒有別的：放在右手邊', () => { expect(roomBeside('round', 1, false, false)).toBe(-1); expect(roomBeside('mame', 1, true, false)).toBe(-1); expect(roomBeside('long', 1, false, false)).toBe(-1) })
    and('右邊放了灶上的菜：放左邊；左邊也放了飯：沒有位子', () => { expect(roomBeside('round', 1, false, true)).toBe(1); expect(roomBeside('round', 1, true, true)).toBe(0) })
    and('醬油碟在另一邊的位子（飯在右、菜在左）：反過來', () => { expect(roomBeside('round', -1, true, false)).toBe(1); expect(roomBeside('round', -1, false, true)).toBe(-1) })
    and('大長盤兩頭都佔滿了：沒有位子', () => { expect(roomBeside('wide', 1, false, false)).toBe(0) })
  })

  scenario('寫到一半去上廁所：作業留在吧台上，人不會在馬桶上接著寫', ({ given, then, and, but }) => {
    given('寫到一半的小學生', (w) => { w.h = { ...newHomework(5), at: 'on', lines: 3 } as Homework })
    then('坐在自己的位子上才在寫', (w) => { expect(writesHere(w.h, true)).toBe(true) })
    but('離開位子就不寫了', (w) => { expect(writesHere(w.h, false)).toBe(false) })
    and('本子還沒拿出來時，坐著也不算在寫', () => { expect(writesHere(newHomework(5), true)).toBe(false) })
  })

  scenario('問大人的話三種語言都有，一樣多則', ({ then }) => {
    then('中、日、英的則數相同，每一則都有問有答', () => {
      expect(HOMEWORK_ASKS.ja.length).toBe(HOMEWORK_ASKS.zh.length)
      expect(HOMEWORK_ASKS.en.length).toBe(HOMEWORK_ASKS.zh.length)
      for (const l of Object.values(HOMEWORK_ASKS)) for (const q of l) { expect(q.a.length).toBeGreaterThan(0); expect(q.b.length).toBeGreaterThan(0) }
    })
  })

  scenario('問人的時候等對方說完才低頭；一個人來的不問', ({ given, when, then, and }) => {
    given('正抬頭問的小學生', (w) => { w.h = { ...newHomework(6), at: 'on', beat: 'ask', k: 0, len: 3.6, lines: 2, n: 3 } as Homework })
    when('兩個人還在說', (w) => { for (let t = 0; t < 9; t += 0.05) stepHomework(w.h, 6, 0.05, true, true) })
    then('還抬著頭', (w) => { expect(w.h.beat).toBe('ask') })
    when('說完了', (w) => { for (let t = 0; t < 1; t += 0.05) stepHomework(w.h, 6, 0.05, true) })
    then('低頭接著寫', (w) => { expect(w.h.beat).toBe('write') })
    and('一個人來的，整份功課一次也不問', () => { for (let id = 1; id <= 40; id++) expect(whole(id, true).beats).not.toContain('ask') })
  })
})
