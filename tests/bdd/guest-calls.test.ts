import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { GuestKind } from '@/data/guests'
import { CALL_CUT, CALL_OFF, PHONE_CALLS } from '@/data/phoneCalls'
import { callFits, callLen, callOver, callShare, CALLS_GAP, GUEST_CALLS, lineFree, outRate, ringGuest, ringsAt } from '@/game/guests/guestCalls'
import { PASTIMES } from '@/game/guests/pastime'
import { callAt, newPhoneSpan } from '@/game/people/phoneActs'
import { BODY } from '@/game/guests/stepAside'
import { aisleOf, farOf, GRILL_COUNTERS, GRILL_SEATS, toiletsOf } from '@/shops/grill/bar'
import { callWay } from '@/shops/grill/guestbar/callTrip'

const KINDS = Object.keys(PASTIMES) as GuestKind[]
const fresh = () => { GUEST_CALLS.on.clear(); GUEST_CALLS.t = 100; GUEST_CALLS.free = 0 }

feature('客人也會講電話，但偶爾才有一個（第 1951 項）', () => {
  scenario('小學生不拿手機，值勤的人很少拿', ({ given, then, and }) => {
    given('每一種客人各兩千段滑手機的時間', (w) => { w.share = (k: GuestKind) => Array.from({ length: 2000 }, (_, i) => ringsAt(k, i * 3 + 1, i % 17)).filter(Boolean).length / 2000 })
    then('小學生一次都沒有，也不會起身去接', (w) => { for (const k of ['kid', 'kidGirl'] as const) { expect(w.share(k)).toBe(0); expect(outRate(k)).toBe(0); expect(PASTIMES[k].phone).toBe(0) } })
    and('警察、郵差、消防隊、和尚不到二十分之一', (w) => { for (const k of ['policeOfficer', 'postman', 'fireCorps', 'monk'] as const) expect(w.share(k)).toBeLessThan(0.05) })
    and('其他人滑手機的十段裡大約一段是電話', (w) => { for (const k of ['salaryman', 'gyaru', 'housewife'] as const) { expect(w.share(k)).toBeGreaterThan(0.06); expect(w.share(k)).toBeLessThan(0.15) } })
  })
  scenario('整間店同時只有一個人在講，講完要隔一陣子', ({ given, when, then, and }) => {
    given('店裡沒有人在講電話', () => { fresh(); expect(lineFree()).toBe(true) })
    when('一個上班族接了電話', (w) => { GUEST_CALLS.minute = 19 * 60; w.c = ringGuest(11, 'salaryman', false) })
    then('別人這時候不會再有電話', (w) => { expect(w.c).toBeTruthy(); expect(lineFree()).toBe(false) })
    and('講完二十八秒內也不會', () => { callOver(11); expect(GUEST_CALLS.on.size).toBe(0); GUEST_CALLS.t += CALLS_GAP[0] - 1; expect(lineFree()).toBe(false); GUEST_CALLS.t += CALLS_GAP[1]; expect(lineFree()).toBe(true) })
  })
  scenario('講的話要像這個人、這個時間會說的', ({ given, then, and }) => {
    given('每一種客人在每一個鐘頭各接二十通', (w) => {
      const got: { k: GuestKind; h: number; s: (typeof PHONE_CALLS.guest)[number] }[] = []
      for (const k of KINDS) if (callShare(k)) for (let h = 16; h <= 28; h++) for (let i = 0; i < 20; i++) { fresh(); GUEST_CALLS.minute = (h % 24) * 60 + 30; const c = ringGuest(i, k, false); if (c) got.push({ k, h: h + 0.5, s: c.script }) }
      w.got = got
    })
    then('每一種人每個鐘頭都有話可說', (w) => { for (const k of KINDS) if (callShare(k)) for (let h = 16; h <= 28; h++) expect((w.got as { k: GuestKind; h: number }[]).some((x) => x.k === k && x.h === h + 0.5), `${k} ${h}`).toBe(true) })
    and('問功課的是當爸媽的，阿嬤才叫乖孫，沒有人半夜叫小孩刷牙', (w) => {
      for (const { k, h, s } of w.got as { k: GuestKind; h: number; s: (typeof PHONE_CALLS.guest)[number] }[]) {
        const zh = [s.hello, ...s.says, s.bye].map((l) => l[0]).join('')
        if (zh.includes('作業')) { expect(['schoolboy', 'schoolgirl', 'collegeStudent', 'gyaru', 'foreignTourist', 'ama']).not.toContain(k); expect(h).toBeLessThan(22) }
        if (zh.includes('乖孫')) expect(k).toBe('ama')
        if (zh.includes('還沒睡')) expect(h).toBeGreaterThan(23)
      }
    })
    and('等菜的人不會說已經吃完了，也不會說有人要過來', () => { for (const s of PHONE_CALLS.guest) for (const l of [s.hello, ...s.says, s.bye]) { expect(l[0]).not.toMatch(/快吃完了|等你$|到哪了/) } })
    and('還在長凳上等位子、或等外帶的人，不會說在吃飯、在等菜上桌', () => {
      const own = PHONE_CALLS.guest.filter((c) => [c.hello, ...c.says, c.bye].some((l) => /我在吃飯|還在烤|等菜上桌/.test(l[0])))
      expect(own.length).toBeGreaterThan(1)
      for (const c of own) for (let h = 16; h <= 28; h++) expect(callFits(c, (h % 24) * 60, undefined, false)).toBe(false)
      for (const k of KINDS) if (callShare(k)) for (let h = 16; h <= 28; h++) { fresh(); GUEST_CALLS.minute = (h % 24) * 60 + 30; expect(ringGuest(1, k, false, false), `${k} ${h}`).toBeTruthy() }
    })
    and('同一個時間、同一種人，一輪講完以前不重複', () => {
      fresh(); GUEST_CALLS.minute = 18 * 60; GUEST_CALLS.pack.left = []
      const fits = PHONE_CALLS.guest.filter((c) => callFits(c, 18 * 60, 'salaryman')).length, seen = new Set<string>()
      for (let i = 0; i < fits; i++) { GUEST_CALLS.on.clear(); seen.add(ringGuest(i, 'salaryman', false)!.script.hello[0]) }
      expect(seen.size).toBe(fits)
    })
  })
  scenario('一通電話從接到掛，要講的話都講得完', ({ given, then }) => {
    given('每一段台詞各兩種打法', (w) => { w.all = PHONE_CALLS.guest.flatMap((c) => (['in', 'out'] as const).map((way) => ({ c, way }))) })
    then('開口的次數不比台詞多出兩句，也不比台詞少一句以上', (w) => {
      for (const { c, way } of w.all as { c: (typeof PHONE_CALLS.guest)[number]; way: 'in' | 'out' }[]) for (let seed = 1; seed < 12; seed++) {
        const len = callLen(c, way), at = new Set<number>(), s = newPhoneSpan()
        for (let t = 0; t <= len; t += 0.05) { callAt(seed, t, len, way, s); if (s.beat === 'talk') at.add(s.n) }
        expect(at.size, c.hello[0]).toBeGreaterThanOrEqual(c.says.length - 1); expect(at.size, c.hello[0]).toBeLessThanOrEqual(c.says.length + 2)
      }
    })
  })
  scenario('去接電話的人站在沒有人經過的那一段牆邊', ({ given, then, and }) => {
    const c = GRILL_COUNTERS[1], men = toiletsOf(GRILL_COUNTERS)!.m
    given('從每一個座位走過去', (w) => {
      w.ways = GRILL_SEATS.map((s) => callWay(GRILL_COUNTERS, s)!.map((p) => { const d = p.clone().sub(c.at); return { along: d.dot(c.along), lay: d.dot(c.lay) } }))
      w.at = w.ways[0].at(-1)
    })
    then('都停在同一個地方', (w) => { for (const p of w.ways) { expect(p.at(-1).along).toBeCloseTo(w.at.along, 5); expect(p.at(-1).lay).toBeCloseTo(w.at.lay, 5) } })
    and('離走道上來去的人、進出男廁的人都超過一個身體', (w) => { expect(-aisleOf(c) - w.at.lay).toBeGreaterThan(BODY + 0.2); expect(men.z - w.at.along).toBeGreaterThan(BODY + 0.1) })
    and('頭後面的廁所門滑開也碰不到', (w) => { expect(w.at.lay - farOf(c)).toBeGreaterThan(0.112 + 0.29) })
    and('先沿著走道走，最後才靠到牆邊', (w) => { for (const p of w.ways) expect(p.at(-2).lay).toBeCloseTo(-aisleOf(c), 2) })
  })
  scenario('起身去接與菜來了先掛，三種語言都有話說', ({ then }) => {
    then('各三句以上，不超過十二個字', () => { for (const l of [CALL_OFF, CALL_CUT]) { expect(l.length).toBeGreaterThanOrEqual(3); for (const s of l) { expect(s.length).toBe(3); expect(s[0].length).toBeLessThanOrEqual(12) } } })
  })
})
