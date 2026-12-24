import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CANDIDATES } from '@/game/staff/hiring'
import { careGot, careOf, FACED_S, facedBy, facing, nerveOf, newStrain, RATTLED_PACE, restNerves, rushOn, servedBy, STRAIN, strainPace, strainStep, type Strain, type Weighs } from '@/game/staff/nerve'
import { rateShop, remarkOf, satisfaction, visitStars, type Visit } from '@/game/guests/reputation'

const QUIET: Weighs = { load: 0, tired: false, urged: false, heard: false, told: false, mate: false }
const RUSH: Weighs = { ...QUIET, load: 0.8 }
/** so many seconds of it, at thirty frames a second: how many times they were rattled */
const go = (s: Strain, w: Weighs, nerve: number, secs: number) => { let n = 0; for (let t = 0; t < secs; t += 1 / 30) if (strainStep(s, w, nerve, 1 / 30) === 'rattled') n++; return n }
const till = (s: Strain, w: Weighs, nerve: number, done: () => boolean) => { let t = 0; while (!done() && t < 600) { strainStep(s, w, nerve, 1 / 30); t += 1 / 30 } return t }
const visit = (care?: number, more: Partial<Visit> = {}): Visit => ({ id: 3, taste: 78, waited: 95, walkedOut: false, gripes: [], ...more, ...(care === undefined ? {} : { care }) })

feature('員工的 EQ：抗壓與情緒價值（第 1914 項）', () => {
  scenario('每個人有自己的 EQ', ({ given, when, then, and }) => {
    const people = Object.values(CANDIDATES).flat()
    let first: number[]
    given('一批應徵的人', () => { expect(people.length).toBeGreaterThan(5) })
    when('看他們的 EQ', () => { first = people.map(nerveOf) })
    then('都在 0 到 100 之間，不是每個人都一樣', () => { for (const n of first) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100) } expect(new Set(first).size).toBeGreaterThan(3) })
    and('同一個人再看一次還是同一個數字', () => { expect(people.map(nerveOf)).toEqual(first) })
    and('年紀大的平均比年輕的沉得住氣', () => {
      const mean = (age: 'young' | 'old') => { let sum = 0; for (let i = 0; i < 200; i++) sum += nerveOf({ zh: `某${i}`, years: 30, skill: 60, speed: 60, stamina: 60, look: { female: false, age } }); return sum / 200 }
      expect(mean('old')).toBeGreaterThan(mean('young') + 12)
    })
  })

  scenario('同樣的人潮，EQ 低的先急躁，EQ 高的還是穩', ({ given, when, then, and }) => {
    const low = newStrain(), high = newStrain()
    let l = 0, h = 0
    given('一個 EQ 38、一個 EQ 90，兩個人都累了', () => {})
    when('客人一直在催，忙了兩分鐘', () => { l = go(low, { ...RUSH, tired: true }, 38, 120); h = go(high, { ...RUSH, tired: true }, 90, 120) })
    then('低的急躁了，高的沒有', () => { expect(l).toBe(1); expect(h).toBe(0); expect(low.rattled).toBe(true); expect(high.rattled).toBe(false) })
    and('平常不忙的時候，低的也不會急躁', () => { expect(go(newStrain(), { ...QUIET, load: 0.3 }, 38, 300)).toBe(0) })
  })

  scenario('忙完以後，EQ 高的恢復得快，旁邊有沉得住氣的同事也恢復得快', ({ given, then, and }) => {
    const up = (): Strain => ({ p: 0.9, rattled: true, for: 0 })
    let low = 0, high = 0, withMate = 0
    given('都已經急躁了，店裡靜下來', () => {
      const a = up(), b = up(), c = up()
      low = till(a, QUIET, 38, () => !a.rattled); high = till(b, QUIET, 90, () => !b.rattled); withMate = till(c, { ...QUIET, mate: true }, 38, () => !c.rattled)
    })
    then('EQ 高的先平復', () => { expect(high).toBeLessThan(low * 0.7) })
    and('旁邊有人穩著，低的也快很多', () => { expect(withMate).toBeLessThan(low * 0.7); expect(low).toBeLessThan(60) })
  })

  scenario('急躁的人做事慢，端菜時客人也感覺得到', ({ given, when, then, and }) => {
    let curt: number | undefined, kind: number | undefined
    given('一個急躁的外場、一個沉得住氣的外場', () => { restNerves(); STRAIN.nerve.set('a', 40).set('b', 92); STRAIN.of.set('a', { p: 0.9, rattled: true, for: 0 }) })
    when('店裡正忙，各端一次菜給不同的客人', () => { servedBy(1, 'a', 0.7); servedBy(2, 'b', 0.7); curt = careGot(1); kind = careGot(2) })
    then('急躁的動作慢，另一個照常', () => { expect(strainPace('a')).toBe(RATTLED_PACE); expect(strainPace('b')).toBe(1) })
    and('客人一個覺得被兇，一個覺得貼心', () => { expect(curt).toBeLessThan(-0.4); expect(kind).toBeGreaterThan(0.7) })
    and('越忙的時候，那份貼心越值錢', () => { expect(careOf(92, undefined, 0.7)).toBeGreaterThan(careOf(92, undefined, 0)) })
    and('沒有員工端過菜的客人，沒有這一項', () => { expect(careGot(3)).toBeUndefined(); restNerves() })
  })

  scenario('客人要求退錢，站櫃台的人要面對他：EQ 低的會急躁，EQ 高的能安撫', ({ given, when, then, and }) => {
    let low: number | undefined, high: number | undefined
    const faced = (nerve: number) => go(newStrain(), { ...QUIET, load: rushOn('cashier', false, 0.5), faced: true }, nerve, FACED_S)
    given('一位 EQ 39 的收銀、一位 EQ 88 的收銀', () => { restNerves(); STRAIN.nerve.set('c', 39).set('d', 88) })
    when('各有一位客人來要求退錢', () => { facedBy(11, 'c', 0.5, 0); low = careGot(11); facedBy(12, 'd', 0.5, 0); high = careGot(12) })
    then('EQ 39 的急躁起來，EQ 88 的還是穩', () => { expect(faced(39)).toBe(1); expect(faced(88)).toBe(0) })
    and('遇到 EQ 高的，那位客人比較消氣', () => { expect(high).toBeGreaterThan(low! + 0.5) })
    and('只有面對的那個人有壓力，過一陣子就過去了', () => { expect(facing('c', 1000)).toBe(false); expect(facing('d', 1000)).toBe(true); expect(facing('d', FACED_S * 1000 + 1)).toBe(false) })
    and('店裡忙，櫃台和倉儲也感覺得到，但比廚房和外場輕', () => { expect(rushOn('server', false, 0.8)).toBe(0.8); expect(rushOn('cashier', false, 0.8)).toBeGreaterThan(0); expect(rushOn('stock', false, 0.8)).toBeLessThan(0.5) })
    and('沒有人在櫃台，就沒有人要面對', () => { restNerves(); facedBy(13, '', 0.5, 0); expect(careGot(13)).toBeUndefined() })
  })

  scenario('情緒價值讓店的評價更高', ({ given, then, and }) => {
    const rate = (care?: number) => rateShop(Array.from({ length: 20 }, (_, i) => visit(care, { id: i + 1 }))).stars!
    given('同樣的菜、同樣等了 95 秒', () => {})
    then('被貼心招呼的客人更滿意，被兇的比較不滿意', () => { expect(satisfaction(visit(0.9))).toBeGreaterThan(satisfaction(visit())); expect(satisfaction(visit(-0.8))).toBeLessThan(satisfaction(visit())) })
    and('店的星等跟著高、跟著低', () => { expect(rate(0.9)).toBeGreaterThan(rate() + 0.1); expect(rate(-0.8)).toBeLessThan(rate() - 0.1); expect(visitStars(visit(1))).toBeLessThanOrEqual(5) })
    and('評語也會提到店員', () => { expect(remarkOf(visit(0.9))).toBe('kind'); expect(remarkOf(visit(-0.8))).toBe('curt'); expect(remarkOf(visit(0.9, { gripes: ['toilet'] }))).toBe('toilet') })
    and('以前的評價不變', () => { expect(remarkOf(visit())).toBe('good') })
  })
})
