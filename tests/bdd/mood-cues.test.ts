import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bossCue, CHEER_GAP, crewCue, FLURRY_GAP, FUME_FROM, fuming, guestCue, noCue, SMALL, TOLD_CRY, WEEP_GAP } from '@/game/staff/moodCues'
import { BOSS_TELL, CROSS_MS, crossNow, HANG_AT, HANG_S, hangOf, SCOLD_NOW, SORE_S } from '@/game/staff/scold'
import { newAct, stepAct } from '@/game/staff/moodAct'
import { ACT_MOODS } from '@/data/moodActs'

const crew = (o: Partial<Parameters<typeof crewCue>[0]>) => ({ ...crewCue({ emote: 'none', jolted: false, told: -1, flurry: 1e9, raged: 1e9, ...o }, noCue()) })
const boss = (o: Partial<Parameters<typeof bossCue>[0]>) => ({ ...bossCue({ asked: null, fret: false, glad: false, rushed: false, jolted: false, liked: false, flurry: 1e9, wept: 1e9, cheered: 1e9, ...o }, noCue()) })
const guest = (o: Partial<Parameters<typeof guestCue>[0]>) => ({ ...guestCue({ fed: false, mood: null, leaving: false, fuming: false, fume: 0, jolted: false, crash: false, vermin: false, wept: 1e9, ...o }, noCue()) })

feature('有事發生才演，正常工作時安靜（第 1827 項）', () => {
  scenario('店員好好工作、哼歌、累了嘆氣：只有臉，不演', ({ given, then }) => {
    given('沒有事發生', (w) => { w.list = (['none', 'note', 'gloom', 'doze'] as const).map((emote) => crew({ emote }).mood) })
    then('都不演', (w) => { expect(w.list).toEqual([null, null, null, null]) })
  })
  scenario('客人抱怨：附近的店員先嚇一跳，再慌張一次；整晚很忙也不會每次冒汗都演', ({ given, when, then, and }) => {
    given('客人剛抱怨', (w) => { w.a = crew({ emote: 'alarm' }) })
    then('嚇一跳', (w) => { expect(w.a.mood).toBe('surprise') })
    when('接著冒冷汗', (w) => { w.b = crew({ emote: 'sweat' }) })
    then('慌張', (w) => { expect(w.b.mood).toBe('panic') })
    and(`不到 ${FLURRY_GAP} 秒又冒汗：只冒汗、換臉，不再演`, () => { expect(crew({ emote: 'sweat', flurry: 20 }).mood).toBe(null) })
    and('正在慌張的那一次不會被自己打斷', () => { expect(crew({ emote: 'sweat', flurry: 1.5 }).mood).toBe('panic') })
  })
  scenario('跟老闆處不來又忙翻的店員：氣一次，之後好一陣子只有頭上的怒筋', ({ given, then, and }) => {
    given('忙翻了，心裡有氣（沒有人惹他）', (w) => { w.a = crew({ emote: 'anger' }) })
    then('生氣一次', (w) => { expect(w.a.mood).toBe('anger') })
    and('正在氣的那一次不會被自己打斷', () => { expect(crew({ emote: 'anger', raged: 2 }).mood).toBe('anger') })
    and(`不到 ${FLURRY_GAP} 秒，忙碌程度忽高忽低：不再演`, () => { expect(crew({ emote: 'anger', raged: 20 }).mood).toBe(null) })
    and('真的有人惹他（吵架）：照演', () => { expect(crew({ emote: 'anger', raged: 20, feel: { face: 'mad' } }).mood).toBe('anger') })
  })
  scenario('稱讚、加薪、請吃飯：開心地跳起來；擦身而過的招呼只換臉', ({ given, then, and }) => {
    given('加薪', (w) => { w.a = crew({ emote: 'sparkle', feel: { face: 'happy' } }) })
    then('演開心', (w) => { expect(w.a).toEqual({ mood: 'joy', size: 1 }) })
    and('稱讚的臉是害羞，身體照樣開心', () => { expect(crew({ emote: 'shy', feel: { face: 'shy', act: 'joy' } }).mood).toBe('joy') })
    and('沒交代的害羞不演', () => { expect(crew({ emote: 'shy', feel: { face: 'shy' } }).mood).toBe(null) })
    and('擦身而過的招呼不演', () => { expect(crew({ emote: 'sparkle', feel: { face: 'happy', size: 0 } }).mood).toBe(null) })
    and('兩個人聊得開心：小小地演', () => { expect(crew({ emote: 'sparkle', feel: { face: 'happy', size: SMALL } })).toEqual({ mood: 'joy', size: SMALL }) })
  })
  scenario('被老闆念：先一驚，低著頭聽完，抬頭才哭出來；累壞了被關心的不哭', ({ given, then, and }) => {
    given('被念的那一刻', (w) => { w.at = (told: number, kind: 'scold' | 'chide' = 'scold') => crew({ emote: 'anger', feel: { face: 'mad' }, told, kind }).mood })
    then('一驚', (w) => { expect(w.at(0.3)).toBe('surprise') })
    and('低著頭的時候不演（不會低著頭又生氣揮拳）', (w) => { for (let t = HANG_AT; t < TOLD_CRY[0]; t += 0.1) expect(w.at(t)).toBe(null) })
    and('頭快抬起來時哭出來', (w) => { expect(w.at(TOLD_CRY[0] + 0.05)).toBe('sorrow'); expect(hangOf(TOLD_CRY[0] - HANG_AT, HANG_S)).toBeLessThan(0.85) })
    and('累壞了、老闆只是關心：不哭', (w) => { expect(w.at(TOLD_CRY[0] + 0.05, 'chide')).toBe(null) })
    and('從頭到尾只有一驚、一哭：臉上還在委屈的那幾秒，不會哭到一半變成生氣大罵', () => {
      // (app/domains/bossTell: startled till HANG_AT, then sore of face for SORE_S)
      const s = newAct(), seen: (string | null)[] = []
      for (let t = 0; t < 14; t += 1 / 60) {
        const feel = t < HANG_AT ? { face: 'surprised' as const } : t < HANG_AT + SORE_S ? { face: 'mad' as const } : null
        stepAct(s, crew({ emote: feel ? (feel.face === 'mad' ? 'anger' : 'alarm') : 'none', feel, told: t, kind: 'scold' }).mood, 100 + t)
        if (seen[seen.length - 1] !== s.mood) seen.push(s.mood)
      }
      expect(seen.filter(Boolean)).toEqual(['surprise', 'sorrow'])
    })
  })
  scenario('頭上打雷：不管在做什麼都先嚇一跳', ({ given, then }) => {
    given('雷在頭上', (w) => { w.list = [crew({ jolted: true, emote: 'sweat' }).mood, boss({ jolted: true, asked: 'mad' }).mood, guest({ jolted: true, mood: 'joy' }).mood] })
    then('店員、老闆、客人都嚇一跳', (w) => { expect(w.list).toEqual(['surprise', 'surprise', 'surprise']) })
  })
  scenario('老闆：錢進來開心、附近客人抱怨慌張、罵人生氣、愁錢難過', ({ given, then, and }) => {
    given('老闆站在店裡', () => {})
    then('平常沒事不演', () => { expect(boss({}).mood).toBe(null) })
    and('從收銀機拿錢出來、今天的目標達成：開心，演到最大', () => { expect(boss({ glad: true })).toEqual({ mood: 'joy', size: 1 }) })
    and('附近客人抱怨：慌張，不到 22 秒不再演', () => { expect(boss({ rushed: true }).mood).toBe('panic'); expect(boss({ rushed: true, flurry: 10 }).mood).toBe(null) })
    and('東西被打破：生氣', () => { expect(boss({ asked: 'mad' }).mood).toBe('anger') })
    and('念店員的那幾秒生氣；累壞了的店員、他只是關心：不生氣', () => {
      SCOLD_NOW.clear(); BOSS_TELL.last = 5000
      SCOLD_NOW.set('a', { at: 5000, why: 'pass', kind: 'scold' })
      expect(crossNow(5100)).toBe(true); expect(crossNow(5000 + CROSS_MS + 1)).toBe(false)
      SCOLD_NOW.set('a', { at: 5000, why: 'doze', kind: 'chide' })
      expect(crossNow(5100)).toBe(false)
      SCOLD_NOW.clear(); BOSS_TELL.last = -Infinity
    })
    and(`欠錢發愁：難過，不到 ${WEEP_GAP} 秒不再哭`, () => { expect(boss({ fret: true }).mood).toBe('sorrow'); expect(boss({ fret: true, wept: 30 }).mood).toBe(null) })
    and(`客人吃得很滿意，老闆看見了也得意一次，不到 ${CHEER_GAP} 秒不再演`, () => {
      expect(boss({ liked: true }).mood).toBe('joy'); expect(boss({ liked: true, cheered: 1.5 }).mood).toBe('joy'); expect(boss({ liked: true, cheered: CHEER_GAP - 5 }).mood).toBe(null)
    })
    and('正在罵人、附近有客人抱怨的時候，不會因為別的客人滿意就笑', () => { expect(boss({ liked: true, asked: 'mad' }).mood).toBe('anger'); expect(boss({ liked: true, rushed: true }).mood).toBe('panic') })
    and('發愁的時候臉上是累，照樣演難過', () => { expect(boss({ asked: 'tired', fret: true }).mood).toBe('sorrow') })
    and('累、專心、講話的臉不演', () => { for (const f of ['tired', 'focused', 'idle', 'talk', 'drink', 'shy']) expect(boss({ asked: f }).mood).toBe(null) })
  })
  scenario('客人：菜來了小小歡呼、吃得滿意才大大開心；等太久一陣一陣地發脾氣；吃得不滿意難過', ({ given, then, and }) => {
    given('菜剛放到面前；吃完覺得很滿意', (w) => { w.a = guest({ fed: true }); w.b = guest({ mood: 'joy' }) })
    then('都開心，滿意的那一下更大', (w) => { expect(w.a.mood).toBe('joy'); expect(w.b.mood).toBe('joy'); expect(w.b.size).toBeGreaterThan(w.a.size) })
    and('吃完很滿意開心、不滿意難過、氣到走人生氣', () => {
      expect(guest({ mood: 'joy' }).mood).toBe('joy'); expect(guest({ mood: 'sad' }).mood).toBe('sorrow'); expect(guest({ mood: 'mad', leaving: true }).mood).toBe('anger')
    })
    and('剛為上一盤難過哭過，下一盤端來不會馬上歡呼；過一陣子才會', () => { expect(guest({ fed: true, wept: 4 }).mood).toBe(null); expect(guest({ fed: true, wept: 30 }).mood).toBe('joy') })
    and('等得生氣，菜一來照樣歡呼（鬆一口氣）', () => { expect(guest({ fed: true, fuming: true, fume: 0.8 }).mood).toBe('joy') })
    and('看到蟑螂、老鼠：慌張；旁邊打破東西：嚇一跳', () => { expect(guest({ vermin: true }).mood).toBe('panic'); expect(guest({ crash: true }).mood).toBe('surprise') })
    and('坐著等、聊天、吃東西：不演', () => { expect(guest({}).mood).toBe(null) })
  })
  scenario('等到不耐煩：一陣一陣，不是從頭氣到尾；越接近極限越密', ({ given, then, and }) => {
    given('同一位客人，等的程度不同，各看 5 分鐘', (w) => {
      w.count = (fume: number, seed: number) => { let n = 0, on = 0, was = false; for (let t = 0; t < 300; t += 0.1) { const f = fuming(seed, t, fume); if (f && !was) n++; if (f) on++; was = f } return { n, share: on / 3000 } }
    })
    then('還不太急的不發脾氣', (w) => { for (let s = 1; s < 9; s++) expect(w.count(FUME_FROM - 0.01, s).n).toBe(0) })
    and('急了：每 8～19 秒一次，發的時間不到四成', (w) => { for (let s = 1; s < 9; s++) { const c = w.count(0.75, s); expect(c.n).toBeGreaterThan(300 / 20); expect(c.n).toBeLessThan(300 / 8); expect(c.share).toBeLessThan(0.4) } })
    and('快走人時更密', (w) => { for (let s = 1; s < 9; s++) expect(w.count(1, s).n).toBeGreaterThan(w.count(0.65, s).n) })
  })
  scenario('五種都有人演得到', ({ given, then }) => {
    given('店員、老闆、客人各種事', (w) => {
      w.crew = new Set([crew({ emote: 'sparkle', feel: { face: 'happy' } }).mood, crew({ emote: 'anger', feel: { face: 'mad' } }).mood, crew({ emote: 'alarm' }).mood, crew({ emote: 'sweat' }).mood, crew({ emote: 'anger', told: TOLD_CRY[0] + 0.1 }).mood])
      w.boss = new Set([boss({ glad: true }).mood, boss({ asked: 'mad' }).mood, boss({ asked: 'surprised' }).mood, boss({ rushed: true }).mood, boss({ fret: true }).mood])
      w.guest = new Set([guest({ fed: true }).mood, guest({ fuming: true, fume: 0.8 }).mood, guest({ crash: true }).mood, guest({ vermin: true }).mood, guest({ mood: 'sad' }).mood])
    })
    then('每一種人五種都有', (w) => { for (const s of [w.crew, w.boss, w.guest]) for (const m of ACT_MOODS) expect(s.has(m)).toBe(true) })
  })
})
