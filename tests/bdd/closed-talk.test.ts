import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ASK_MOST, callName, cameTogether, chatTopic, COOL_BOND, FOND_BOND, gapMs, GROUP_MS, joinNames, LEAVE_GAP, leaveTimes, named, nextAsk, RAINY, replyKindIn,
  replyKindOut } from '@/game/staff/closedTalk'
import { IDLE_CHAT, IN_REPLY, IN_SAY, OUT_BOTH, OUT_REPLY, PREP_ASK, PREP_DONE } from '@/data/closedTalk'
import type { Role } from '@/data/staff'

feature('閉店時老闆與員工的交流（第 1264 項，店主：「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」）', () => {
  scenario('老闆叫員工的名字：日本名字叫名，台灣名字叫後兩個字，英文叫第一個字', ({ then, and }) => {
    then('「佐藤 美代子」叫「美代子」', () => { expect(callName('佐藤 美代子', 'zh')).toBe('美代子') })
    and('日文也一樣', () => { expect(callName('大野 誠一', 'ja')).toBe('誠一') })
    and('「陳美玲」叫「美玲」，兩個字的名字整個叫', () => { expect(callName('陳美玲', 'zh')).toBe('美玲'); expect(callName('林芬', 'zh')).toBe('林芬') })
    and('英文「Miyoko Sato」叫「Miyoko」', () => { expect(callName('Miyoko Sato', 'en')).toBe('Miyoko') })
    and('名只有一個字的，中文照台灣的叫法叫「阿亮」，日文照樣叫「亮」', () => { expect(callName('高橋 亮', 'zh')).toBe('阿亮'); expect(callName('高橋 亮', 'ja')).toBe('亮') })
    and('台詞裡的 {n} 換成名字', () => { expect(named('{n}，來啦！', '美玲')).toBe('美玲，來啦！') })
  })

  scenario('員工進門時老闆的回應看當下的情況：下雨先關心淋雨，再看交情', ({ then, and }) => {
    then('下雨：問有沒有淋濕', () => { expect(replyKindIn({ rain: RAINY, bond: 90 })).toBe('rain') })
    and(`交情好（${FOND_BOND} 以上）：說有他在就放心`, () => { expect(replyKindIn({ rain: 0, bond: FOND_BOND })).toBe('fond') })
    and(`交情冷（${COOL_BOND} 以下）：老闆說得小心一點`, () => { expect(replyKindIn({ rain: 0, bond: COOL_BOND })).toBe('cool') })
    and('其他：一般的招呼', () => { expect(replyKindIn({ rain: 0.1, bond: 50 })).toBe('plain') })
  })

  scenario('下班道別也看情況：下雨、累壞了、交情', ({ then, and }) => {
    then('下雨：問有沒有帶傘', () => { expect(replyKindOut({ rain: 0.8, bond: 50, tired: true })).toBe('rain') })
    and('累壞了：叫他早點睡', () => { expect(replyKindOut({ rain: 0, bond: 90, tired: true })).toBe('tired') })
    and('交情好：謝謝他', () => { expect(replyKindOut({ rain: 0, bond: 80, tired: false })).toBe('fond') })
    and('一般', () => { expect(replyKindOut({ rain: 0, bond: 50, tired: false })).toBe('plain') })
  })

  scenario('等開店時的閒聊題目：過了開店時間會提醒開店，累了會關心，下雨聊雨', ({ then, and }) => {
    then('過了開店時間：一半的機會聊開店', () => {
      expect(chatTopic({ late: true, rain: 0, tired: false, bond: 50, roll: 0.2 })).toBe('open')
      expect(chatTopic({ late: true, rain: 0, tired: false, bond: 50, roll: 0.8 })).toBe('plain')
    })
    and('累了：關心他', () => { expect(chatTopic({ late: false, rain: 1, tired: true, bond: 50, roll: 0.1 })).toBe('tired') })
    and('下雨：多半聊雨', () => { expect(chatTopic({ late: false, rain: 1, tired: false, bond: 50, roll: 0.5 })).toBe('rain') })
    and('其他看交情', () => {
      expect(chatTopic({ late: false, rain: 0, tired: false, bond: 85, roll: 0.5 })).toBe('fond')
      expect(chatTopic({ late: false, rain: 0, tired: false, bond: 10, roll: 0.5 })).toBe('cool')
    })
  })

  scenario('開店前老闆交代事情：每種工作一個人，最多三個，吧台準備好了就不再交代外場', ({ given, then, and }) => {
    given('店裡有兩個外場、二廚、三廚、倉儲、收銀', (w) => {
      w.crew = [{ id: 'a', role: 'server' }, { id: 'b', role: 'server' }, { id: 'c', role: 'chef' }, { id: 'd', role: 'sous' }, { id: 'e', role: 'stock' },
        { id: 'f', role: 'cashier' }] as { id: string; role: Role }[]
    })
    then('先交代外場（吧台還沒弄好）', (w) => { expect(nextAsk(w.crew, new Set(), false)).toBe('a') })
    and('交代過一個外場，另一個外場就不再交代，換二廚', (w) => { expect(nextAsk(w.crew, new Set(['a']), false)).toBe('c') })
    and('吧台已經擦好鋪好：不交代外場，從二廚開始', (w) => { expect(nextAsk(w.crew, new Set(), true)).toBe('c') })
    and(`交代滿 ${ASK_MOST} 個就不再交代`, (w) => { expect(nextAsk(w.crew, new Set(['a', 'c', 'd']), false)).toBe(null) })
    and('沒有人在：不交代', () => { expect(nextAsk([], new Set(), false)).toBe(null) })
  })

  scenario('幾個人一起進門時，老闆一句話招呼大家', ({ then, and }) => {
    then(`${GROUP_MS / 1000} 秒內進門的算一起`, () => {
      expect(cameTogether([{ at: 0 }, { at: GROUP_MS - 1 }, { at: GROUP_MS + 1 }]).length).toBe(2)
    })
    and('沒有人：空的', () => { expect(cameTogether([])).toEqual([]) })
    and('間隔落在範圍裡', () => { expect(gapMs([22, 40], 0)).toBe(22000); expect(gapMs([22, 40], 1)).toBe(40000) })
  })

  scenario('下班時每個人在自己出發的那一刻說再見，一句一句錯開，不會同時說', ({ then, and }) => {
    then(`照出發的先後，跟前一句至少隔 ${LEAVE_GAP / 1000} 秒；隔得夠遠的照原本的時間`, () => {
      const t = leaveTimes([1000, 1200, 5000], [])
      expect(t[0]).toBe(1000)
      expect(t[1] - t[0]).toBeGreaterThanOrEqual(LEAVE_GAP)
      expect(t[2]).toBe(5000)
    })
    and('也跟對大家說再見的那幾句錯開', () => {
      const [t] = leaveTimes([2000], [2100])
      expect(Math.abs(t - 2100)).toBeGreaterThanOrEqual(LEAVE_GAP)
    })
    and('兩三個人同時說，老闆把名字連起來一起回：中文、日文用頓號，英文用 and', () => {
      expect(joinNames(['阿健', '春昌'], 'zh')).toBe('阿健、春昌')
      expect(joinNames(['健', '春昌'], 'ja')).toBe('健、春昌')
      expect(joinNames(['Ken', 'Haruma'], 'en')).toBe('Ken and Haruma')
      expect(joinNames(['Ken', 'Yui', 'Haruma'], 'en')).toBe('Ken, Yui and Haruma')
    })
  })

  scenario('每一句都有中日英三種，老闆對人說的話都帶著名字', ({ then, and }) => {
    const roles: Role[] = ['server', 'chef', 'sous', 'cashier', 'stock']
    then('每種工作進門說的、被交代的，三種語言都有', () => {
      for (const r of roles) for (const pool of [IN_SAY[r], PREP_ASK[r]]) for (const l of ['zh', 'ja', 'en'] as const) expect(pool[l].length).toBeGreaterThan(0)
    })
    and('交代與回應進門、下班的句子都有 {n}', () => {
      for (const r of roles) for (const l of ['zh', 'ja', 'en'] as const) for (const s of PREP_ASK[r][l]) expect(s).toContain('{n}')
      for (const k of Object.values(IN_REPLY)) for (const l of ['zh', 'ja', 'en'] as const) for (const s of k[l]) expect(s).toContain('{n}')
      for (const k of Object.values(OUT_REPLY)) for (const l of ['zh', 'ja', 'en'] as const) for (const s of k[l]) expect(s).toContain('{n}')
      for (const l of ['zh', 'ja', 'en'] as const) for (const s of OUT_BOTH[l]) expect(s).toContain('{n}')
    })
    and('交代的事做完回報的那一句，跟交代的那一句一一對應（同樣多句）', () => {
      for (const r of ['chef', 'sous', 'cashier', 'stock'] as const) for (const l of ['zh', 'ja', 'en'] as const) expect(PREP_DONE[r][l].length).toBe(PREP_ASK[r][l].length)
    })
    and('閒聊三種語言一樣多句', () => {
      for (const t of Object.values(IDLE_CHAT)) { expect(t.ja.length).toBe(t.zh.length); expect(t.en.length).toBe(t.zh.length) }
    })
    and('員工說的話不帶 {n}（員工叫的是老闆）', () => {
      for (const r of roles) for (const l of ['zh', 'ja', 'en'] as const) for (const s of IN_SAY[r][l]) expect(s).not.toContain('{n}')
      for (const t of Object.values(IDLE_CHAT)) for (const l of ['zh', 'ja', 'en'] as const) for (const [who, a, b] of t[l]) expect(who === 's' ? a : b).not.toContain('{n}')
    })
  })
})
