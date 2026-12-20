import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CHAT_NEEDS, CREW_CHAT, CREW_SELF, CREW_SELF_TIME, SELF_NEEDS, SELF_TIME_NEEDS, type TalkPart } from '@/data/crewLines'
import type { Lang } from '@/data/i18n'
import type { Role } from '@/data/staff'
import { fitting, type TalkNow } from '@/game/staff/quietTalk'

const LANGS: Lang[] = ['zh', 'ja', 'en']
const ROLES = Object.keys(CREW_SELF) as Role[]
const PARTS = Object.keys(CREW_SELF_TIME) as TalkPart[]
const TONES = ['warm', 'usual', 'cold'] as const
/** every line that may be said now, in Chinese: each one's own, the part of the night's, the first of each quiet word between two */
function sayable(now: TalkNow) {
  const out: string[] = []
  for (const r of ROLES) out.push(...fitting(CREW_SELF[r].zh, SELF_NEEDS[r], now))
  for (const p of PARTS) out.push(...fitting(CREW_SELF_TIME[p].zh, SELF_TIME_NEEDS[p], now))
  for (const t of TONES) out.push(...fitting(CREW_CHAT[t].zh, CHAT_NEEDS[t], now).map((l) => l[0]))
  return out
}
const ALL = sayable({ guests: 3, orders: 0 })

feature('沒有客人時，員工說的話對得上店裡的樣子（第 1654 項：「測到這邊明明沒有客人，有點像在瞎忙，不像真人」）', () => {
  scenario('一個客人都沒有、也沒有外帶：不說客人的事，也不說手上的活', ({ given, then, and, but }) => {
    given('店裡沒有客人，也沒有外帶單', (w) => { w.lines = sayable({ guests: 0, orders: 0 }) })
    then('沒有人說客人多、桌子要加茶、幾號的魚快好了、喝酒的客人變多了', (w) => {
      for (const l of ['今天客人好多喔。', '那桌的茶要加了。', '三號的魚快好了。', '喝酒的客人變多了。', '好忙好忙！', '第一桌客人來囉。', '那桌客人好有趣。'])
        expect(w.lines).not.toContain(l)
    })
    and('也沒有人說串好了下一批、外送的單又來了', (w) => {
      for (const l of ['串好了，下一批。', '外送的單又來了。', '這盤擺得漂亮。']) expect(w.lines).not.toContain(l)
    })
    but('還是有話可說：深夜好安靜、好睏、零錢要補了、收工去吃拉麵', (w) => {
      for (const l of ['深夜了，外面好安靜。', '好睏……再撐一下。', '零錢要補了。', '收工去吃拉麵？']) expect(w.lines).toContain(l)
    })
  })

  scenario('每個職位、每個時段、每種交情，冷清的時候都還有一句可說', ({ then, and }) => {
    const now = { guests: 0, orders: 0 }
    then('每個職位自言自語至少兩句', () => { for (const r of ROLES) for (const g of LANGS) expect(fitting(CREW_SELF[r][g], SELF_NEEDS[r], now).length).toBeGreaterThanOrEqual(2) })
    and('尖峰以外的時段至少兩句（尖峰說的全是客人多，沒客人時改說自己的事）', () => {
      for (const p of PARTS) if (p !== 'peak') for (const g of LANGS) expect(fitting(CREW_SELF_TIME[p][g], SELF_TIME_NEEDS[p], now).length).toBeGreaterThanOrEqual(2)
    })
    and('兩個人閒聊，不管交情好壞都至少三句', () => { for (const t of TONES) for (const g of LANGS) expect(fitting(CREW_CHAT[t][g], CHAT_NEEDS[t], now).length).toBeGreaterThanOrEqual(3) })
  })

  scenario('只有外帶單在做：手上的活可以說，客人的事不說', ({ given, then, but }) => {
    given('店裡沒有客人，有一張外帶單', (w) => { w.lines = sayable({ guests: 0, orders: 1 }) })
    then('串好了下一批、外送的單又來了，可以說', (w) => { for (const l of ['串好了，下一批。', '外送的單又來了。', '剛那串烤得真漂亮。']) expect(w.lines).toContain(l) })
    but('今天客人好多、三號的魚快好了，不說', (w) => { for (const l of ['今天客人好多喔。', '三號的魚快好了。']) expect(w.lines).not.toContain(l) })
  })

  scenario('有客人時照舊，每一句都可能說', ({ then, and }) => {
    then('三位客人在：每一句都在', () => {
      for (const r of ROLES) expect(fitting(CREW_SELF[r].zh, SELF_NEEDS[r], { guests: 3, orders: 0 })).toBe(CREW_SELF[r].zh)
      for (const t of TONES) expect(fitting(CREW_CHAT[t].ja, CHAT_NEEDS[t], { guests: 1, orders: 0 })).toBe(CREW_CHAT[t].ja)
    })
    and('一共說得出所有的話', () => { expect(ALL.length).toBe(ROLES.reduce((a, r) => a + CREW_SELF[r].zh.length, 0) + PARTS.reduce((a, p) => a + CREW_SELF_TIME[p].zh.length, 0) + TONES.reduce((a, t) => a + CREW_CHAT[t].zh.length, 0)) })
  })

  scenario('標記的位置在三種語言裡是同一句', ({ then }) => {
    then('中文、日文、英文每個清單一樣長（標記照位置算）', () => {
      for (const r of ROLES) for (const g of LANGS) expect(CREW_SELF[r][g].length).toBe(CREW_SELF[r].zh.length)
      for (const p of PARTS) for (const g of LANGS) expect(CREW_SELF_TIME[p][g].length).toBe(CREW_SELF_TIME[p].zh.length)
      for (const t of TONES) for (const g of LANGS) expect(CREW_CHAT[t][g].length).toBe(CREW_CHAT[t].zh.length)
      expect(CREW_SELF.server.en[0]).toBe('Busy today.')
      expect(CREW_CHAT.usual.ja[2][0]).toBe('三番の魚、もうすぐです。')
      expect(CREW_SELF_TIME.night.en[1]).toBe('More drinkers now.')
    })
  })
})
