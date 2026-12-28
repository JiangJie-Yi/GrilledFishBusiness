import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CROWD_BASE_PCT, CROWD_BUFFS, capRange, crowdCap, crowdHas, crowdMask, crowdPct, mayComeIn, peakAt, type CrowdIn } from '@/game/guests/crowdCap'

/** (item 1084) 烤魚店：吧台 10 席（第 1965 項，原本 8 席）、長凳兩張各 3 人 */
const SEATS = 10, BENCH = 6
const none: CrowdIn = { stars: 3, streak: 0, blessed: false, music: false, crewFull: false, menu: 10, minute: 17 * 60, rain: true, flow: 'rainy' }
const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 9)

feature('人潮上限：爆滿要靠增益', () => {
  scenario('什麼增益都沒有：店裡最多坐到吧台的六成', ({ given, when, then }) => {
    given('評價普通、沒達標、沒供酒、沒音樂、人手不齊、菜單少、傍晚、下雨的平常日', (w) => { w.mask = crowdMask(none) })
    when('算人潮上限', (w) => { w.cap = crowdCap(SEATS, BENCH, w.mask) })
    then('沒有任何增益，上限是 10 席的六成：6 位', (w) => {
      expect(w.mask).toBe(0)
      expect(crowdPct(w.mask)).toBe(CROWD_BASE_PCT)
      near(w.cap, 6)
      expect(capRange(w.cap)).toEqual([6, 6])
    })
  })

  scenario('評價夠、尖峰時段、人手齊的一般好日子，約八、九成滿', ({ given, then }) => {
    given('四星評價、人手齊全、晚上七點半（其他都沒有，也在下雨）', (w) => {
      w.mask = crowdMask({ ...none, stars: 4.2, crewFull: true, minute: 19 * 60 + 30 })
    })
    then('上限是 85%：8.5 位', (w) => {
      expect(crowdPct(w.mask)).toBe(85)
      near(crowdCap(SEATS, BENCH, w.mask), 8.5)
    })
  })

  scenario('要疊到大約六個增益，吧台才會坐滿', ({ given, then, and }) => {
    given('玩家做得到的兩個（評價、人手）加天時三個（尖峰、沒下雨、祭典）', (w) => {
      w.five = crowdMask({ ...none, stars: 4.5, crewFull: true, minute: 20 * 60, rain: false, flow: 'festival' })
      w.six = crowdMask({ ...none, stars: 4.5, crewFull: true, minute: 20 * 60, rain: false, flow: 'festival', music: true })
    })
    then('五個（95%）還坐不滿：9.5 位，第 10 位看運氣', (w) => { near(crowdCap(SEATS, BENCH, w.five), 9.5) })
    and('再打開音樂，第六個增益：10.5 位，吧台坐得滿，長凳偶爾有人等', (w) => {
      const cap = crowdCap(SEATS, BENCH, w.six)
      near(cap, 10.5)
      expect(capRange(cap)).toEqual([10, 11])
    })
    and('全靠玩家自己做到的，四個就剛好坐滿（評價、人手、音樂、菜單）', () => {
      expect(crowdCap(SEATS, BENCH, crowdMask({ ...none, stars: 4.5, crewFull: true, music: true, menu: 36 }))).toBe(SEATS)
    })
    and('供酒只是微微多一點（第 2027 項，店主：「福度是微微的」）：多半位', () => {
      near(crowdCap(SEATS, BENCH, crowdMask({ ...none, blessed: true })), 6.5)
    })
  })

  scenario('全部增益都有，長凳也開始有人等', ({ given, then }) => {
    given('所有增益', (w) => {
      w.mask = crowdMask({ stars: 4.8, streak: 3, blessed: true, music: true, crewFull: true, menu: 36, minute: 19 * 60 + 15, rain: false, flow: 'festival' })
    })
    then('九個增益全開，130%：13 位，超過吧台、進到長凳，但不超過吧台加長凳', (w) => {
      for (const b of CROWD_BUFFS) expect(crowdHas(w.mask, b.id)).toBe(true)
      const cap = crowdCap(SEATS, BENCH, w.mask)
      near(cap, 13)
      expect(cap).toBeGreaterThan(SEATS)
      expect(cap).toBeLessThanOrEqual(SEATS + BENCH)
    })
  })

  scenario('天時（玩家控制不了的）加得比玩家做得到的少', ({ then }) => {
    then('尖峰、沒下雨、熱鬧日子各半成；玩家做到的各一成，供酒半成', () => {
      for (const b of CROWD_BUFFS) expect(b.pct).toBe(b.sky || b.id === 'blessed' ? 5 : 10)
      expect(CROWD_BUFFS.filter((b) => b.sky).map((b) => b.id).sort()).toEqual(['busyDay', 'dry', 'peak'])
    })
  })

  scenario('上限的小數是機率：每位走到門口的客人擲一次', ({ given, then, and }) => {
    given('上限 6.4 位', (w) => { w.cap = 6.4 })
    then('店裡不到 6 位：不管擲出多少都進', (w) => { expect(mayComeIn(5, w.cap, 0.99)).toBe(true) })
    and('剛好 6 位：擲出 0.39 進，0.41 不進（四成的機會）', (w) => {
      expect(mayComeIn(6, w.cap, 0.39)).toBe(true)
      expect(mayComeIn(6, w.cap, 0.41)).toBe(false)
    })
    and('7 位以上：不進；已經在的也不會被趕（上限不回頭算已經進來的人）', (w) => {
      expect(mayComeIn(7, w.cap, 0)).toBe(false)
      expect(mayComeIn(9, w.cap, 0)).toBe(false)
    })
  })

  scenario('上限剛好是整數就不擲：滿了就不進', ({ given, then }) => {
    given('上限 6 位', (w) => { w.cap = 6 })
    then('5 位時進，6 位時不管擲出多少都不進', (w) => {
      expect(mayComeIn(5, w.cap, 0.99)).toBe(true)
      expect(mayComeIn(6, w.cap, 0)).toBe(false)
      expect(capRange(w.cap)).toEqual([6, 6])
    })
  })

  scenario('尖峰時段是晚上七點到九點，以及午夜前後那一波', ({ then }) => {
    then('19:00、20:59、23:30、00:29 是；18:59、21:00、23:29、00:30 不是', () => {
      for (const m of [19 * 60, 20 * 60 + 59, 23 * 60 + 30, 29]) expect(peakAt(m)).toBe(true)
      for (const m of [18 * 60 + 59, 21 * 60, 23 * 60 + 29, 30]) expect(peakAt(m)).toBe(false)
    })
  })

  scenario('下雨時沒有「天氣好」；評價、菜單要到門檻才算', ({ then }) => {
    then('各自的門檻', () => {
      expect(crowdHas(crowdMask({ ...none, rain: true }), 'dry')).toBe(false)
      expect(crowdHas(crowdMask({ ...none, rain: false }), 'dry')).toBe(true)
      expect(crowdHas(crowdMask({ ...none, stars: 3.9 }), 'stars')).toBe(false)
      expect(crowdHas(crowdMask({ ...none, stars: 4 }), 'stars')).toBe(true)
      expect(crowdHas(crowdMask({ ...none, stars: null }), 'stars')).toBe(false)
      expect(crowdHas(crowdMask({ ...none, menu: 29 }), 'menu')).toBe(false)
      expect(crowdHas(crowdMask({ ...none, menu: 30 }), 'menu')).toBe(true)
    })
  })

  scenario('平均下來，店裡的人數就是上限算出的那個數', ({ given, when, then }) => {
    given('上限 6.4 位，店裡一直有 6 位、門口不斷有人來（固定的一串亂數）', (w) => {
      let seed = 7
      w.roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      w.cap = 6.4
    })
    when('來了一萬位，各擲一次', (w) => { let n = 0; for (let i = 0; i < 10000; i++) if (mayComeIn(6, w.cap, w.roll())) n++; w.share = n / 10000 })
    then('進得去的約四成', (w) => { expect(w.share).toBeGreaterThan(0.37); expect(w.share).toBeLessThan(0.43) })
  })
})
