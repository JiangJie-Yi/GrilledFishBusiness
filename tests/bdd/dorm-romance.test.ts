import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { pairKey } from '@/game/staff/affinity'
import {
  BREAK_UNDER, DATE_AFTER, DATE_AT, EX_WAIT, ROOF_DELTA, TIE_PACE, dayTies, greetOf, nodDip, NOD_S, partnerOf, tiePace, waveOf, type Mate, type Ties,
} from '@/game/staff/romance'
import { CHAT_GAP, dormTopic } from '@/game/staff/dormChat'
import { DORM_TALK } from '@/data/dormTalk'

const he: Mate = { id: 'kenji', female: false, years: 26, lives: true, on: true }
const she: Mate = { id: 'mei', female: true, years: 24, lives: true, on: true }
const him2: Mate = { id: 'taro', female: false, years: 30, lives: true, on: true }
const K = pairKey(he.id, she.id)

/** day after day of the same, from `from`, till something comes of it or `days` go by */
function live(pairs: Record<string, number>, ties: Ties, staff: Mate[], from: number, days: number, until?: (t: Ties) => boolean) {
  let p = pairs, t = ties, d = from
  for (; d < from + days; d++) {
    const r = dayTies(p, t, staff, d)
    p = r.pairs
    t = r.ties
    if (until?.(t)) break
  }
  return { pairs: p, ties: t, day: d }
}

feature('同住二樓的男女', () => {
  scenario('男女同住，好感每天加得比同性多', ({ given, when, then }) => {
    given('一男一女、兩個男生都住二樓，好感都是 50', (w) => { w.pairs = { [K]: 50, [pairKey(he.id, him2.id)]: 50 } })
    when('過了一晚（不管有沒有上班）', (w) => { w.r = dayTies(w.pairs, {}, [{ ...he, on: false }, { ...she, on: false }, { ...him2, on: false }], 1) })
    then('男女那對多了 mixed，同性那對只多 same', (w) => {
      expect(w.r.pairs[K]).toBe(50 + ROOF_DELTA.mixed)
      expect(w.r.pairs[pairKey(he.id, him2.id)]).toBe(50 + ROOF_DELTA.same)
      expect(ROOF_DELTA.mixed).toBeGreaterThan(ROOF_DELTA.same)
    })
  })

  scenario('好感不夠或相處不夠久，不會交往', ({ given, when, then }) => {
    given('男女同住、好感 79', (w) => { w.pairs = { [K]: DATE_AT - 1 - ROOF_DELTA.mixed } })
    when('只過一天（相處 1 天）', (w) => { w.r = dayTies(w.pairs, {}, [he, she], 1) })
    then('還沒有交往', (w) => { expect(w.r.ties[K]?.s).toBeUndefined() })
  })

  scenario('好感夠高又相處夠久，同住的男女遲早會交往', ({ given, when, then, and }) => {
    given(`男女同住、好感 ${DATE_AT} 以上、已經相處 ${DATE_AFTER} 天`, (w) => { w.pairs = { [K]: 85 }; w.ties = { [K]: { n: DATE_AFTER } } })
    when('一天一天過下去', (w) => { w.r = live(w.pairs, w.ties, [he, she], 10, 40, (t) => t[K]?.s === 'dating') })
    then('40 天內開始交往', (w) => { expect(w.r.ties[K].s).toBe('dating') })
    and('記下交往的那一天', (w) => { expect(w.r.ties[K].at).toBe(w.r.day) })
  })

  scenario('同性同住只是好朋友，不會交往', ({ given, when, then }) => {
    given('兩個男生同住、好感 95、相處很久', (w) => { w.k = pairKey(he.id, him2.id); w.pairs = { [w.k]: 95 }; w.ties = { [w.k]: { n: 99 } } })
    when('過 60 天', (w) => { w.r = live(w.pairs, w.ties, [he, him2], 1, 60) })
    then('一直沒有交往', (w) => { expect(w.r.ties[w.k].s).toBeUndefined() })
  })

  scenario('未成年、老闆的陪伴、已經在交往的人都不會再交往', ({ given, when, then }) => {
    given('一位 19 歲的女生、一位是老闆陪伴的女生，跟男生都很要好', (w) => {
      w.young = { ...she, id: 'yui', years: 19 }
      w.mate = { ...she, id: 'rin', companion: true }
      w.pairs = { [pairKey(he.id, 'yui')]: 95, [pairKey(he.id, 'rin')]: 95 }
      w.ties = { [pairKey(he.id, 'yui')]: { n: 99 }, [pairKey(he.id, 'rin')]: { n: 99 } }
    })
    when('過 60 天', (w) => { w.r = live(w.pairs, w.ties, [he, w.young, w.mate], 1, 60) })
    then('誰都沒有交往', (w) => { expect(partnerOf(he.id, w.r.ties)).toBeNull() })
  })

  scenario('交往中的兩人會吵架，吵架那幾天好感下降，之後和好或分手', ({ given, when, then, and }) => {
    given('一對交往中、好感 90', (w) => { w.pairs = { [K]: 90 }; w.ties = { [K]: { n: 30, s: 'dating', at: 1 } } })
    when('過到第一次吵架', (w) => { w.r = live(w.pairs, w.ties, [{ ...he, worn: true }, she], 2, 200, (t) => t[K].s === 'spat') })
    then('吵架了', (w) => { expect(w.r.ties[K].s).toBe('spat'); expect(w.r.ties[K].till).toBeGreaterThan(w.r.day) })
    and('吵架期間好感每天降，到時候好感還夠就和好', (w) => {
      const before = w.r.pairs[K]
      const next = dayTies(w.r.pairs, w.r.ties, [he, she], w.r.day + 1)
      expect(next.pairs[K]).toBeLessThan(before + ROOF_DELTA.mixed)
      const end = live(next.pairs, next.ties, [he, she], w.r.day + 2, 3, (t) => t[K].s !== 'spat')
      expect(end.ties[K].s).toBe('dating')
    })
  })

  scenario('吵架結束時好感太低就分手，之後一段時間不會再交往', ({ given, when, then, and }) => {
    given(`一對正在吵架、好感已經低於 ${BREAK_UNDER}`, (w) => { w.pairs = { [K]: BREAK_UNDER - 2 }; w.ties = { [K]: { n: 30, s: 'spat', at: 1, till: 5 } } })
    when('吵架的最後一天過完', (w) => { w.r = dayTies(w.pairs, w.ties, [he, she], 5) })
    then('分手了，日誌有一則', (w) => {
      expect(w.r.ties[K].s).toBeUndefined()
      expect(w.r.ties[K].ex).toBe(5)
      expect(w.r.news.map((n: { k: string }) => n.k)).toContain('break')
    })
    and(`就算之後又很要好，${EX_WAIT} 天內不會再交往`, (w) => {
      const again = live({ [K]: 95 }, w.r.ties, [he, she], 6, EX_WAIT - 1)
      expect(again.ties[K].s).toBeUndefined()
    })
  })

  scenario('交往中、同一天上班做事快一點，吵架時慢一點', ({ given, then, and }) => {
    given('一對交往中', (w) => { w.ties = { [K]: { n: 30, s: 'dating', at: 1 } } })
    then('兩人都上班：快', (w) => { expect(tiePace(he.id, w.ties, () => true)).toBe(TIE_PACE.dating) })
    and('只有一人上班：照舊', (w) => { expect(tiePace(he.id, w.ties, (id) => id === he.id)).toBe(1) })
    and('吵架中：慢', (w) => { expect(tiePace(she.id, { [K]: { n: 30, s: 'spat', till: 9 } }, () => true)).toBe(TIE_PACE.spat) })
  })

  scenario('舊存檔沒有交往紀錄時照舊', ({ when, then }) => {
    when('沒有任何 ties 的存檔過一天，兩人沒同住也沒同班', (w) => { w.r = dayTies({ [K]: 60 }, undefined, [{ ...he, lives: false, on: false }, { ...she, lives: false, on: false }], 1) })
    then('好感不變、沒有交往', (w) => { expect(w.r.pairs[K]).toBe(60); expect(w.r.ties[K]).toEqual({ n: 0 }) })
  })
})

feature('二樓私下聊天與一樓的互動', () => {
  scenario('聊天內容跟兩人的關係與今天的事有關', ({ then, and }) => {
    then('吵架中聊的是吵架', () => { expect(dormTopic({ n: 9, s: 'spat' }, 70, true, 5, {})).toBe('spat') })
    and('剛交往的第一句是新戀情', () => { expect(dormTopic({ n: 9, s: 'dating', at: 5 }, 85, true, 5, {})).toBe('newlove') })
    and('男女很要好但還沒交往：曖昧', () => { expect(dormTopic({ n: 9 }, 75, true, 5, {})).toBe('crush') })
    and('同性很要好：好朋友', () => { expect(dormTopic({ n: 9 }, 85, false, 5, {})).toBe('close') })
    and('不合：冷淡', () => { expect(dormTopic({ n: 9 }, 20, false, 5, {})).toBe('cold') })
    and('今天有事（累、被稱讚、很忙、下雨）時，有時會聊今天的事', () => {
      const seen = new Set<string>()
      for (let d = 0; d < 40; d++) seen.add(dormTopic({ n: 9 }, 55, false, d, { worn: true, busy: true }, 0, 'a|b'))
      expect(seen.has('tired') || seen.has('busy')).toBe(true)
      expect(seen.has('ok')).toBe(true)
    })
  })

  scenario('每種話題中日英都有，且一問一答數量相同', ({ then }) => {
    then('每個話題三種語言的句數一樣、每句都有內容', () => {
      for (const [k, v] of Object.entries(DORM_TALK)) {
        expect(v.zh.length, k).toBeGreaterThan(1)
        expect(v.ja.length, k).toBe(v.zh.length)
        expect(v.en.length, k).toBe(v.zh.length)
        for (const p of [...v.zh, ...v.ja, ...v.en]) { expect(p[0].length).toBeGreaterThan(0); expect(p[1].length).toBeGreaterThan(0) }
      }
      expect(CHAT_GAP[0]).toBeGreaterThan(10)
    })
  })

  scenario('一樓錯身時：交往的甜甜的、很要好的點頭、吵架的別過頭、其他人照舊', ({ then, and }) => {
    then('交往：sweet', () => { expect(greetOf({ n: 1, s: 'dating' }, 60)).toBe('sweet') })
    and('很要好：warm', () => { expect(greetOf(undefined, 85)).toBe('warm') })
    and('吵架：snub', () => { expect(greetOf({ n: 1, s: 'spat' }, 90)).toBe('snub') })
    and('普通：沒有動作', () => { expect(greetOf(undefined, 60)).toBeNull() })
    and('點頭與揮手都很短，結束時回到原位', () => {
      expect(nodDip(0)).toBe(0)
      expect(nodDip(NOD_S)).toBe(0)
      expect(nodDip(NOD_S / 2)).toBeGreaterThan(0.1)
      expect(waveOf(5).up).toBe(0)
    })
  })
})
