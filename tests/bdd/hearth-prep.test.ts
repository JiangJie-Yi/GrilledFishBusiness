import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HEARTH_SAYS, hearthSays, type HearthStep } from '@/data/hearthText'
import { KINDLING, LIGHT_AT, LIT, lightStep, STICK_EACH_S } from '@/game/kitchen/fireTend'
import { BED_BY, bagsBy, bedAt, FILL_LEAST, firstBed, freshBed, FULL_LAST, hearthAt, hearthBy, hearthDue, LAST_S, lastDue, LEFT_S, LUMPS_FILL, planHearth, playersFire, POUR, PREP_FROM, QUICK_LAST, STEP_NO, STEPS, STICKS_MOST, TIP, usedBed, wearOf, WORK, wornBed, type Bed, type HearthPlan } from '@/game/kitchen/hearthPrep'
import { GRILL_LAST } from '@/game/kitchen/selfGrill'
import { OPEN_AT } from '@/game/world/hours'

// (item 2025, the owner's 「照他的擺法調整，烤法也改沒關係。然後最重要的是前置作業，由此可知營業前備料方法」)
const ids = (p: HearthPlan) => p.parts.map((x) => x.id)
const strokes = (p: HearthPlan, id: HearthStep) => p.parts.find((x) => x.id === id)?.strokes ?? 0
/** the plan looked at every twentieth of a second */
const through = (p: HearthPlan, from: Bed) => Array.from({ length: Math.ceil(p.s * 20) + 1 }, (_, i) => ({ t: i / 20, bed: bedAt(p, i / 20, from) }))
/** the moment just after a step's done */
const after = (p: HearthPlan, id: HearthStep, from: Bed) => bedAt(p, p.parts.find((x) => x.id === id)!.to, from)

feature('開店前整理爐子：老闆每天下午的九個步驟（第 2025 項）', () => {
  scenario('九個步驟照順序，一步接一步', ({ given, then, and }) => {
    given('平常的一天，中午十二點開始', (w) => { w.p = planHearth(PREP_FROM, 1) })
    then('夾炭頭、鏟鹽床、清風管、過篩、倒新鹽、壓平、梳圈、擦擋板', (w) => { expect(ids(w.p)).toEqual(['stubs', 'dig', 'tube', 'sieve', 'pour', 'press', 'comb', 'guard']) })
    and(`編號 1 到 ${STEPS}：第八步是擦擋板加疊炭塔，第九步是點火加撒鹽`, () => { expect(STEPS).toBe(9); expect(new Set(Object.values(STEP_NO)).size).toBe(9); expect([STEP_NO.guard, STEP_NO.tower, STEP_NO.light, STEP_NO.last]).toEqual([8, 8, 9, 9]) })
    and('中間沒有空檔，也不重疊', (w) => { let at = 0; for (const x of w.p.parts) { expect(x.from).toBeCloseTo(at, 6); expect(x.to).toBeGreaterThan(x.from); at = x.to } expect(at).toBeCloseTo(w.p.s, 6) })
    and('每一步有三種語言的名稱', () => { for (const id of Object.keys(HEARTH_SAYS) as HearthStep[]) for (const l of ['zh', 'ja', 'en'] as const) expect(hearthSays(id, l), `${id} ${l}`).toBeTruthy() })
  })
  scenario('平常的一天，趕得上疊炭塔、點火、撒鹽，四點半開店', ({ given, then, and }) => {
    given('十二點開始，倒 1 袋鹽', (w) => { w.p = planHearth(PREP_FROM, 1); w.end = PREP_FROM + w.p.s })
    then('十二點整開始', () => { expect(PREP_FROM).toBe(12 * 60) })
    and('那天早上去了市集：快轉到這一天，他騎回來、放好東西才開始，九步還是做得完', () => { expect(planHearth(PREP_FROM + 45, 2).kind).toBe('full') })
    and('收店後快轉到這一天，他還在被窩裡：起床、收被子、走過來要半個多小時（遊戲裡），九步還是做得完', () => { const p = planHearth(PREP_FROM + 36, 2); expect(p.kind).toBe('full'); expect(ids(p).filter((x, i, a) => x !== a[i - 1])).toHaveLength(8) })
    and('鹽床在疊炭塔的時間以前就好了', (w) => { expect(w.end).toBeLessThan(BED_BY); expect(BED_BY).toBe(LIGHT_AT) })
    and('疊好炭塔、點火、撒完鹽，離開店還有十分鐘以上', () => { expect(LIGHT_AT + KINDLING * STICK_EACH_S + 16 + LAST_S).toBeLessThan(OPEN_AT - 10) })
    and('每一下都慢條斯理（一秒以上），一步九到三十秒', (w) => { for (const x of w.p.parts) { expect(x.to - x.from, x.id).toBeGreaterThan(9); expect(x.to - x.from, x.id).toBeLessThan(30); expect((x.to - x.from - x.take - x.put) / x.strokes, x.id).toBeGreaterThan(0.99) } })
    and('拿工具、放工具都算在裡面：每一步開始與結束時，手上是空的', (w) => { for (const x of w.p.parts) { expect(x.take, x.id).toBeGreaterThan(1.5); expect(x.put, x.id).toBeGreaterThan(1.5) } })
    and('老闆自己的那條魚在這之前就開始烤', () => { expect(GRILL_LAST).toBeLessThan(PREP_FROM) })
  })
  scenario('忙的隔天倒兩袋：一袋一袋來，多搬一次、多剪一次、多倒一次', ({ given, then, and }) => {
    given('一袋與兩袋', (w) => { w.one = planHearth(PREP_FROM, 1); w.two = planHearth(PREP_FROM, 2) })
    then('倒鹽那一步做兩次，別的步驟順序一樣', (w) => { expect(ids(w.two).filter((x) => x === 'pour')).toHaveLength(2); expect(ids(w.two).filter((x, i, a) => x !== a[i - 1])).toEqual(ids(w.one)) })
    and('一袋一袋從庫存拿，剪開才算用掉', (w) => {
      const [a, b] = w.two.parts.filter((x: { id: string }) => x.id === 'pour'), cut = POUR.each * TIP[0]
      expect(bagsBy(w.two, a.from + a.take)).toBe(0)
      expect(bagsBy(w.two, a.from + a.take + cut + 0.1)).toBe(1)
      expect(bagsBy(w.two, b.from + b.take)).toBe(1)
      expect(bagsBy(w.two, b.from + b.take + cut + 0.1)).toBe(2)
      expect(bagsBy(w.two, 999)).toBe(2)
    })
    and('還是趕得上', (w) => { expect(PREP_FROM + w.two.s).toBeLessThanOrEqual(BED_BY) })
  })
  scenario('晚開始就少做幾下，每一下還是一樣慢條斯理', ({ given, then, and }) => {
    given('忙的隔天要倒兩袋，又拖到還來得及的最後一刻才有空', (w) => { w.full = planHearth(PREP_FROM, 2); w.late = planHearth(FULL_LAST, 2) })
    then('步驟一樣都沒少', (w) => { expect(ids(w.late)).toEqual(ids(w.full)) })
    and('每一下的時間不變，只是下數變少', (w) => {
      expect(w.late.s).toBeLessThan(w.full.s)
      for (const x of w.late.parts) { const k = WORK[x.id as keyof typeof WORK]; if (k) expect((x.to - x.from - x.take - x.put) / x.strokes, x.id).toBeCloseTo(k.each, 6) }
      const all = (p: HearthPlan) => p.parts.reduce((n, x) => n + x.strokes, 0)
      expect(all(w.late)).toBeLessThan(all(w.full))
    })
    and('不會少到看不出在做什麼；圈一定梳完', (w) => { for (const x of w.late.parts) { const k = WORK[x.id as keyof typeof WORK]; if (k) expect(x.strokes, x.id).toBeGreaterThanOrEqual(k.least) } expect(strokes(w.late, 'comb')).toBe(WORK.comb.full) })
  })
  scenario('再晚就來不及翻鹽床：只夾掉炭頭、重新梳過，不倒新鹽；更晚就不動它', ({ then, and }) => {
    then('過了最晚的時間：夾炭頭、梳圈', () => { const p = planHearth(FULL_LAST + 1, 2); expect(p.kind).toBe('quick'); expect(ids(p)).toEqual(['stubs', 'comb']); expect(p.bags).toBe(0); expect(bagsBy(p, 999)).toBe(0) })
    and('最晚開始的那一次，疊炭、點火都還來得及開店', () => { for (const m of [FULL_LAST, QUICK_LAST]) expect(m + planHearth(m, 2).s + KINDLING * STICK_EACH_S + 10).toBeLessThan(OPEN_AT) })
    and('更晚：什麼都不做', () => { const p = planHearth(QUICK_LAST + 1, 1); expect(p.parts).toEqual([]); expect(p.s).toBe(0); expect(hearthAt(p, 0).id).toBeNull() })
  })
  scenario('倉庫沒有鹽：少了倒新鹽那一步，舊鹽篩過再鋪', ({ given, then, and }) => {
    given('要 1 袋、一袋都沒有', (w) => { w.p = planHearth(PREP_FROM, 0, 1); w.worn = wornBed(freshBed(), 1) })
    then('其他步驟照做', (w) => { expect(ids(w.p)).toEqual(['stubs', 'dig', 'tube', 'sieve', 'press', 'comb', 'guard']) })
    and('鹽床淺一點，還是平的、梳好的', (w) => { const b = bedAt(w.p, w.p.s, w.worn); expect(b.fill).toBeCloseTo(1 - LUMPS_FILL, 6); expect(b.rings).toBeCloseTo(1, 6); expect(b.rough).toBeCloseTo(0, 6) })
    and('一直沒補也不會淺到見底', (w) => { let b = w.worn; for (let i = 0; i < 9; i++) b = wornBed(bedAt(w.p, w.p.s, b), 1); expect(bedAt(w.p, w.p.s, b).fill).toBeGreaterThanOrEqual(FILL_LEAST) })
  })
})

feature('鹽床的樣子跟著步驟變（第 2025 項）', () => {
  scenario('開了一晚的鹽床：炭頭、烤硬的油塊、花掉的圈、熏黑的風管', ({ given, then, and }) => {
    given('一晚客人很多', (w) => { w.b = wornBed(freshBed(), 1) })
    then('都看得到', (w) => { expect(w.b.stubs).toBe(1); expect(w.b.crust).toBe(1); expect(w.b.soot).toBe(1); expect(w.b.rings).toBeLessThan(0.5); expect(w.b.guard).toBeLessThan(0.5) })
    and('客人少的那晚，硬塊也少', () => { expect(wornBed(freshBed(), 0.4).crust).toBeCloseTo(0.4, 6) })
    and('沒開店就沒有變', () => { expect(wornBed(freshBed(), 0)).toEqual(freshBed()); expect(wearOf(0, 0)).toBe(0) })
    and('中午只烤了自己那條魚：用掉三成左右；開一晚店：整個都用髒了', () => { expect(wearOf(40, 1)).toBeGreaterThan(0.25); expect(wearOf(40, 1)).toBeLessThan(0.35); expect(wearOf(600, 60)).toBe(1) })
    and('用得越久越髒，不會往回變乾淨', () => { let was = 0; for (let m = 1; m <= 700; m += 7) { const k = wearOf(m, m / 12); expect(k).toBeGreaterThanOrEqual(was); was = k } })
  })
  scenario('昨天沒開店、火也沒點過：鹽床還是好的，只重梳一次、擦擋板', ({ given, then, and, but }) => {
    given('昨天整理好之後沒用過的鹽床', (w) => { w.b = freshBed(); w.p = planHearth(PREP_FROM, 1, 1, usedBed(w.b)) })
    then('兩步就好，不翻、不倒新鹽', (w) => { expect(ids(w.p)).toEqual(['comb', 'guard']); expect(w.p.bags).toBe(0); expect(bagsBy(w.p, 999)).toBe(0) })
    and('中間沒有哪一刻變亂', (w) => { for (const { bed } of through(w.p, w.b)) { expect(bed.rings).toBeCloseTo(1, 6); expect(bed.rough).toBe(0) } })
    but('新開的店前一晚試過火：第一天就看得到全部九個步驟', () => { const b = firstBed(); expect(usedBed(b)).toBe(true); expect(ids(planHearth(PREP_FROM, 1, 1, usedBed(b)))).toHaveLength(8); expect(b.rings).toBeGreaterThan(0.7) })
  })
  scenario('每一步做完，該變的都變了', ({ given, then, and }) => {
    given('開了一晚的鹽床，倒 1 袋鹽', (w) => { w.from = wornBed(freshBed(), 1); w.p = planHearth(PREP_FROM, 1) })
    then('夾完：炭頭都不在了', (w) => { expect(after(w.p, 'stubs', w.from).stubs).toBeCloseTo(0, 6) })
    and('鏟完：硬塊清掉、表面翻得高低不平、鹽少了三成', (w) => { const b = after(w.p, 'dig', w.from); expect(b.crust).toBeCloseTo(0, 6); expect(b.rough).toBeCloseTo(1, 6); expect(b.rings).toBeCloseTo(0, 6); expect(b.fill).toBeCloseTo(1 - LUMPS_FILL, 6) })
    and('清風管：拔出來敲、擦亮，插回正中央', (w) => {
      const p = w.p.parts.find((x: { id: string }) => x.id === 'tube'), mid = bedAt(w.p, (p.from + p.to) / 2, w.from), b = after(w.p, 'tube', w.from)
      expect(mid.tubeUp).toBeCloseTo(1, 6); expect(mid.soot).toBeGreaterThan(0); expect(mid.soot).toBeLessThan(1)
      expect(b.tubeUp).toBeCloseTo(0, 6); expect(b.soot).toBeCloseTo(0, 6)
    })
    and('過篩：鹽細了，風管一直立在中間', (w) => { const p = w.p.parts.find((x: { id: string }) => x.id === 'sieve'); expect(after(w.p, 'sieve', w.from).rough).toBeLessThan(0.6); for (const { t, bed } of through(w.p, w.from)) if (t >= p.from) expect(bed.tubeUp, String(t)).toBeCloseTo(0, 6) })
    and('倒鹽：先堆成一座小山，再推平，鹽床又滿了', (w) => {
      const p = w.p.parts.find((x: { id: string }) => x.id === 'pour'), heaps = through(w.p, w.from).filter((x) => x.t >= p.from && x.t <= p.to).map((x) => x.bed.heap)
      expect(Math.max(...heaps)).toBeGreaterThan(0.9)
      const b = after(w.p, 'press', w.from); expect(b.heap).toBeCloseTo(0, 6); expect(b.fill).toBeCloseTo(1, 6)
    })
    and('壓平、梳圈、擦擋板', (w) => { expect(after(w.p, 'press', w.from).rough).toBeCloseTo(0, 6); expect(after(w.p, 'press', w.from).rings).toBeCloseTo(0, 6); expect(after(w.p, 'comb', w.from).rings).toBeCloseTo(1, 6); expect(after(w.p, 'guard', w.from).guard).toBeCloseTo(1, 6) })
    and('全部做完跟新的一樣', (w) => { const b = bedAt(w.p, w.p.s, w.from), fresh = freshBed(); for (const k of Object.keys(fresh) as (keyof Bed)[]) expect(b[k], k).toBeCloseTo(fresh[k], 6) })
  })
  scenario('從頭到尾看一次，沒有一格突然跳', ({ given, then, and }) => {
    given('三種情況：平常、忙的隔天、沒有鹽', (w) => { w.from = wornBed(freshBed(), 1); w.all = [planHearth(PREP_FROM, 1), planHearth(PREP_FROM, 2), planHearth(PREP_FROM, 0, 1), planHearth(FULL_LAST - 1, 1), planHearth(FULL_LAST + 5, 1)] })
    then('每二十分之一秒的變化都很小', (w) => {
      for (const p of w.all as HearthPlan[]) { const s = through(p, w.from); for (let i = 1; i < s.length; i++) for (const k of Object.keys(s[i].bed) as (keyof Bed)[]) expect(Math.abs(s[i].bed[k] - s[i - 1].bed[k]), `${k} ${s[i].t}`).toBeLessThan(0.09) }
    })
    and('每個數字都在 0 到 1 之間', (w) => { for (const p of w.all as HearthPlan[]) for (const { bed } of through(p, w.from)) for (const [k, x] of Object.entries(bed)) { expect(x, k).toBeGreaterThanOrEqual(-1e-9); expect(x, k).toBeLessThanOrEqual(1 + 1e-9) } })
    and('一步一步往前走，不會倒退', (w) => { for (const p of w.all as HearthPlan[]) { let i = -1; for (let t = 0; t <= p.s; t += 0.05) { const n = hearthAt(p, t).i; expect(n).toBeGreaterThanOrEqual(i); i = n } } })
  })
})

feature('什麼時候整理爐子（第 2025 項）', () => {
  const s = { minute: PREP_FROM, done: false, open: false, free: true, cooking: false }
  scenario('每天中午十二點，一天一次', ({ then, and, but }) => {
    then('到了十二點、老闆有空：開始', () => { expect(hearthDue(s)).toBe('go'); expect(hearthDue({ ...s, minute: PREP_FROM - 1 })).toBe('no') })
    and('今天做過了就不再做', () => expect(hearthDue({ ...s, done: true })).toBe('no'))
    and('手上有別的事（自己的魚還在火上、去看門口的貓、還在睡）：等忙完', () => expect(hearthDue({ ...s, free: false })).toBe('wait'))
    and('玩家正在灶台試烤：讓給玩家，等他用完', () => expect(hearthDue({ ...s, cooking: true })).toBe('wait'))
    but('店已經開了，或太晚了，就不整理', () => { expect(hearthDue({ ...s, open: true })).toBe('no'); expect(hearthDue({ ...s, minute: QUICK_LAST + 1 })).toBe('no') })
  })
  scenario('中午自己生過火、走開了：他一樣整理；人還在爐邊，或還沒請員工，就不動那爐火', ({ then, and, but }) => {
    const fire = { laid: 20, crew: true, today: true }
    then('手剛離開爐子，火還是玩家的，他等著', () => expect(playersFire({ ...fire, left: 3 })).toBe(true))
    but('走開半分鐘，他就把那爐火收掉、開始整理', () => {
      expect(playersFire({ ...fire, left: LEFT_S })).toBe(false)
      expect(hearthDue({ minute: PREP_FROM + 20, done: false, open: false, free: true, cooking: playersFire({ ...fire, left: LEFT_S }) })).toBe('go')
    })
    and('還沒請員工，晚上沒有人會幫忙重新生火：那爐火他不動', () => expect(playersFire({ ...fire, crew: false, left: 3600 })).toBe(true))
    but('那是他自己中午烤魚的火（玩家今天沒碰過爐子）：請了人或沒請，他都收', () => {
      for (const crew of [true, false]) expect(playersFire({ laid: 13, crew, today: false, left: 1e6 })).toBe(false)
    })
    and('剩下幾根的，不管誰留的，他都收', () => {
      expect(playersFire({ laid: STICKS_MOST, crew: false, today: true, left: 0 })).toBe(false)
      expect(playersFire({ laid: 0, crew: true, today: true, left: 0 })).toBe(false)
    })
  })
  scenario('時間被跳過：照該做到的地方接著做', ({ given, then, and }) => {
    given('平常的一天', (w) => { w.p = planHearth(PREP_FROM, 1) })
    then('跳到一點：做到一半（過篩或倒鹽）', (w) => { const n = hearthAt(w.p, hearthBy(13 * 60)); expect(['sieve', 'pour']).toContain(n.id) })
    and('跳到四點：鹽床已經好了，鹽也用掉了', (w) => { const t = hearthBy(16 * 60); expect(t).toBeGreaterThan(w.p.s); expect(bagsBy(w.p, t)).toBe(1); expect(hearthAt(w.p, t).id).toBeNull() })
    and('還沒十二點：一步都沒做', () => { expect(hearthBy(10 * 60)).toBe(0) })
  })
  scenario('鹽床還沒好，不會有人往上面放炭', ({ given, then, but }) => {
    given('三點二十，該疊炭了', (w) => { w.s = { minute: LIGHT_AT, crew: true, to: LIT, laid: 0, red: 0, more: true } })
    then('還在整理：先不疊、不點', (w) => { expect(lightStep({ ...w.s, bed: false })).toBe('none'); expect(lightStep({ ...w.s, bed: false, laid: KINDLING })).toBe('none') })
    but('好了就開始疊', (w) => { expect(lightStep({ ...w.s, bed: true })).toBe('lay'); expect(lightStep(w.s)).toBe('lay') })
  })
  scenario('最後從高處撒一把鹽：火著了、還沒開店，一天一次', ({ given, then, and, but }) => {
    given('疊了 18 根、紅了 12 根', (w) => { w.s = { laid: 18, red: 12, open: false, done: false, food: false } })
    then('撒', (w) => { expect(lastDue(w.s)).toBe(true) })
    and('火還沒著：等', (w) => { expect(lastDue({ ...w.s, red: 3 })).toBe(false); expect(lastDue({ ...w.s, laid: 0, red: 0 })).toBe(false) })
    but('撒過了、開店了、火上有東西在烤：不撒', (w) => { expect(lastDue({ ...w.s, done: true })).toBe(false); expect(lastDue({ ...w.s, open: true })).toBe(false); expect(lastDue({ ...w.s, food: true })).toBe(false) })
  })
})
