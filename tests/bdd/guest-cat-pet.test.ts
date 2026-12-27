import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GUEST_PET_GAP_S, GUEST_PET_NEAR, GUEST_PET_NIGHT_MOST, GUEST_PET_P, GUEST_PET_VISIT_MOST, guestMayPet, guestPetWanted, type GuestPetAsk } from '@/game/guests/catPet'
import { OPEN_AT, CLOSE_AT } from '@/game/world/hours'

// (item 1744, the owner's, 2026-12-20: 「其他客人看到看到貓咪有機率會去嚕貓」)
const OUT: GuestPetAsk = { way: 'leave', angry: false, hurry: false, queue: false, catOk: true, inWay: false, taken: false, dist: 1.2, night: 0, visit: 0, since: 999, roll: 0 }

/** a seeded random (the same nights every run) */
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A night's business as the shop has it (the game's seconds: a minute a second at x1): the cat that lives in the yard is round at the front as game/world/catHome has it
 * (five or six times a day and night: 190..300 minutes apart), each time out on the front's strip where it may be stroked for `okS` of its visit (item 1744's probe, a
 * first night: 27 s of the night in all, about 9 a visit, mostly walking through; one that stops there, sitting or grooming, 20 and more),
 * and near enough a customer's way `nearShare` of that; `guests` customers in, each passing it twice (in and out), at times through the night; of those coming
 * in, `queued` with others waiting for a seat; of those going, `angry` in a huff. Each pass while the cat's out there and near asks
 * guestPetWanted with its own draw; a stroke takes `petS`.
 */
function night(rnd: () => number, m = { guests: 48, okS: 20, nearShare: 0.9, queued: 0.4, angry: 0.1, petS: 12 }) {
  const open = OPEN_AT, len = ((CLOSE_AT - OPEN_AT + 1440) % 1440)
  const visits: { at: number; v: number }[] = []
  for (let t = open + 20 + rnd() * 40, v = 1; t < open + len; t += 190 + rnd() * 110, v++) visits.push({ at: t, v })
  const passes: { t: number; way: 'enter' | 'leave' }[] = []
  for (let i = 0; i < m.guests; i++) {
    const t = open + rnd() * (len - 60)
    passes.push({ t, way: 'enter' }, { t: t + 40 + rnd() * 50, way: 'leave' })
  }
  passes.sort((a, b) => a.t - b.t)
  let pets = 0, done = -1e9, busyTill = -1e9
  const per = new Map<number, number>()
  for (const p of passes) {
    const cat = visits.find((c) => p.t >= c.at && p.t < c.at + m.okS)
    if (!cat || rnd() >= m.nearShare) continue
    const ask: GuestPetAsk = { way: p.way, angry: p.way === 'leave' && rnd() < m.angry, hurry: false, queue: p.way === 'enter' && rnd() < m.queued,
      catOk: true, inWay: false, taken: p.t < busyTill, dist: GUEST_PET_NEAR[p.way] * rnd(), night: pets, visit: per.get(cat.v) ?? 0, since: p.t - done, roll: rnd() }
    if (!guestPetWanted(ask)) continue
    pets++
    per.set(cat.v, (per.get(cat.v) ?? 0) + 1)
    busyTill = p.t + m.petS
    done = p.t + m.petS
  }
  return pets
}

feature('客人看到店外的貓，有機會過去摸', () => {
  scenario('離店的客人經過附近有能摸的貓，抽中就過去', ({ then, and }) => {
    then(`抽到 ${GUEST_PET_P.leave} 以下就去，以上就走過去`, () => {
      expect(guestPetWanted({ ...OUT, roll: GUEST_PET_P.leave - 0.01 })).toBe(true)
      expect(guestPetWanted({ ...OUT, roll: GUEST_PET_P.leave })).toBe(false)
    })
    and('離店的比進店的容易', () => { expect(GUEST_PET_P.leave).toBeGreaterThan(GUEST_PET_P.enter) })
    and(`太遠的不特地繞過去（離店 ${GUEST_PET_NEAR.leave}、進店 ${GUEST_PET_NEAR.enter}，世界單位）`, () => {
      expect(guestMayPet({ ...OUT, dist: GUEST_PET_NEAR.leave + 0.01 })).toBe(false)
      expect(guestMayPet({ ...OUT, dist: GUEST_PET_NEAR.leave })).toBe(true)
      expect(guestMayPet({ ...OUT, way: 'enter', dist: GUEST_PET_NEAR.enter + 0.01 })).toBe(false)
    })
    and('進店的只摸離路近的（離店的有空，可以多走幾步）', () => { expect(GUEST_PET_NEAR.leave).toBeGreaterThan(GUEST_PET_NEAR.enter) })
    and('貓不能摸（在吃、躲雨、跑開、在垃圾桶上）時不去', () => { expect(guestMayPet({ ...OUT, catOk: false })).toBe(false) })
  })
  scenario('生氣的客人不摸，打烊趕人、帶著雨具的也不摸', ({ then, and }) => {
    then('氣沖沖離開的不摸', () => { expect(guestMayPet({ ...OUT, angry: true })).toBe(false) })
    and('趕時間的不摸', () => { expect(guestMayPet({ ...OUT, hurry: true })).toBe(false) })
  })
  scenario('有人在摸時不去', ({ then, and }) => {
    then('老闆或別的客人正在過去、正在摸，就不去', () => { expect(guestMayPet({ ...OUT, taken: true })).toBe(false) })
    and(`上一位摸完不到 ${GUEST_PET_GAP_S} 秒也不去（不排隊摸）`, () => {
      expect(guestMayPet({ ...OUT, since: GUEST_PET_GAP_S - 0.5 })).toBe(false)
      expect(guestMayPet({ ...OUT, since: GUEST_PET_GAP_S })).toBe(true)
    })
    and(`同一隻貓這次來最多給 ${GUEST_PET_VISIT_MOST} 位摸，一晚最多 ${GUEST_PET_NIGHT_MOST} 位`, () => {
      expect(guestMayPet({ ...OUT, visit: GUEST_PET_VISIT_MOST })).toBe(false)
      expect(guestMayPet({ ...OUT, night: GUEST_PET_NIGHT_MOST })).toBe(false)
    })
  })
  scenario('等位的客人不摸，不會因為摸貓錯過座位', ({ then, and }) => {
    then('從長凳叫進來的、或還有人在等位時進店的，不摸', () => { expect(guestMayPet({ ...OUT, way: 'enter', queue: true })).toBe(false) })
    and('進店時沒人排隊，可以摸（座位已經是他的）', () => { expect(guestMayPet({ ...OUT, way: 'enter' })).toBe(true) })
    and('離店時後面有沒有人排隊都不影響（座位已經空出來了）', () => { expect(guestMayPet({ ...OUT, queue: true })).toBe(true) })
    and('貓坐在門口通道上時，有人要進來就不蹲在那裡擋路（進店、離店都一樣）', () => {
      expect(guestMayPet({ ...OUT, inWay: true, queue: true })).toBe(false)
      expect(guestMayPet({ ...OUT, way: 'enter', inWay: true, queue: true })).toBe(false)
      expect(guestMayPet({ ...OUT, inWay: true })).toBe(true)
    })
  })
  scenario('一晚大約 2～5 次', ({ given, then, and }) => {
    given('照店裡平常的一晚（48 位客人進出、野貓照天色來，每次在店前能摸約 20 秒），模擬 400 晚', (w) => {
      const rnd = seeded(1744)
      w.n = Array.from({ length: 400 }, () => night(rnd))
    })
    then('平均落在 2～5 次之間', (w) => {
      const mean = w.n.reduce((a: number, b: number) => a + b, 0) / w.n.length
      expect(mean).toBeGreaterThanOrEqual(2)
      expect(mean).toBeLessThanOrEqual(5)
    })
    and(`沒有一晚超過 ${GUEST_PET_NIGHT_MOST} 次`, (w) => { expect(Math.max(...w.n)).toBeLessThanOrEqual(GUEST_PET_NIGHT_MOST) })
    and('人多的晚上（搶客，96 位）也不超過上限', () => {
      const rnd = seeded(17440)
      for (let i = 0; i < 100; i++) expect(night(rnd, { guests: 96, okS: 30, nearShare: 0.9, queued: 0.6, angry: 0.1, petS: 12 })).toBeLessThanOrEqual(GUEST_PET_NIGHT_MOST)
    })
    and('貓只是走過、能摸的時間很短（每次約 9 秒）的晚上，次數少一些，但不會是零', () => {
      const rnd = seeded(17441), n = Array.from({ length: 400 }, () => night(rnd, { guests: 48, okS: 9, nearShare: 0.9, queued: 0.4, angry: 0.1, petS: 12 }))
      const mean = n.reduce((a, b) => a + b, 0) / n.length
      expect(mean).toBeGreaterThanOrEqual(1)
      expect(mean).toBeLessThan(2)
    })
  })
})
