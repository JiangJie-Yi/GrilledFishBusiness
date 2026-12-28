import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OPEN_AT } from '@/game/world/hours'
import { needOf, takeNeed, type Entry, type Stock } from '@/game/money/economy'
import { riceIn } from '@/game/kitchen/riceKinds'
import { coldOil, coversIn, fryerOn, OIL_COVERS, OIL_READY, oilStep } from '@/game/kitchen/gas'
import { soupDay, soupIn, soupOver, soupTipped } from '@/game/kitchen/soup'
import { CARE_OWNER, CARE_WAITS, careByItself, careFirst, careWho, counterWants, endsFor, oilCovered, OWNER_SETS, potShut, tapWanted, type CareCook, type CounterSeen } from '@/game/service/counterCare'
import { careAct, careBack, careHand, careMan, carePlan, careSoupRuns, careThing, careWater, COUNTER, ELSEWHERE, endBy, endPlan, GAS_DOOR, GAS_TAP, onThing, PAIL, POT, restOf, tapPlan, THINGS, type CarePlan, type Ends } from '@/game/staff/counterRound'
import { PREP_TRAY } from '@/shops/grill/bar'

const shut: CounterSeen = { open: false, closing: false, leaving: false, done: false, cooks: 0, minute: 9 * 60 + 24 }, night: CounterSeen = { ...shut, open: true, cooks: 2, minute: 23 * 60 }
const second = (free = true): CareCook => ({ id: 'second', third: false, free }), third = (free = true): CareCook => ({ id: 'third', third: true, free })
const plans = () => [0, 1, 2, 3].map((n) => carePlan(true, n, PREP_TRAY)).concat(carePlan(false, 0, PREP_TRAY))
const apart = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const row = () => [0, 0, 0, 0, 0, 0, 0, 1]
const through = (p: CarePlan, go: (t: number) => void, dt = 1 / 60) => { for (let t = 0; t <= p.lasts; t += dt) go(t) }

feature('收店後飯糰台不留食材，開店前再擺出來（第 1972 項）', () => {
  scenario('什麼時候收、什麼時候擺', ({ given, then, and, but }) => {
    given('早上九點半，店關著、沒有人在', () => {})
    then('要是收好的', () => { expect(counterWants(shut)).toBe('away') })
    and('開店前廚師一到班，就要擺出來', () => { expect(counterWants({ ...shut, cooks: 1, minute: OPEN_AT - 60 })).toBe('out') })
    and('沒請廚師時，老闆在開店前四十分鐘才擺', () => {
      expect(counterWants({ ...shut, minute: OPEN_AT - OWNER_SETS.before - 1 })).toBe('away')
      expect(counterWants({ ...shut, minute: OPEN_AT - OWNER_SETS.before })).toBe('out')
    })
    and('營業中一直擺著', () => { expect(counterWants(night)).toBe('out') })
    but('最後點餐後，還有菜要出就先不收', () => { expect(counterWants({ ...night, closing: true })).toBeNull() })
    and('菜都出完才收；大家要下班了也要收好', () => {
      expect(counterWants({ ...night, closing: true, done: true })).toBe('away')
      expect(counterWants({ ...night, closing: true, leaving: true })).toBe('away')
    })
  })
  scenario('誰去做', ({ then, and, but }) => {
    then('收的是三廚，擺的是二廚', () => { expect(careWho('away', [second(), third()])).toBe('third'); expect(careWho('out', [second(), third()])).toBe('second') })
    and('那一位在忙或沒來，另一位去', () => { expect(careWho('away', [second(), third(false)])).toBe('second'); expect(careWho('out', [third()])).toBe('third') })
    and('兩位都在忙就等一下', () => { expect(careWho('away', [second(false), third(false)])).toBe('') })
    and('一位廚師都沒請，老闆自己來', () => { expect(careWho('away', [])).toBe(CARE_OWNER); expect(careWho('out', [])).toBe(CARE_OWNER) })
    // (item 1965, a whole night: the only cook in stood half an hour at it from half past four on, the one server at the till, every place dirty, the owner with his fire out and nothing to do)
    and('打烊後廚房只剩一位：老闆的火收了，他來收，廚師去外場幫忙', () => { expect(careWho('away', [second()], true)).toBe(CARE_OWNER); expect(careWho('away', [second()])).toBe('second') })
    but('廚房有兩位、或是開店前要擺出來，照舊', () => { expect(careWho('away', [second(), third()], true)).toBe('third'); expect(careWho('out', [second()], true)).toBe('second') })
  })
  scenario('跳時間、重新整理進來，也是收好的樣子', ({ then, and, but }) => {
    const s = { to: 'away' as const, open: false, skipped: false, hadCooks: false, waited: 0 }
    then('跳過的那幾小時裡算收好了', () => { expect(careByItself({ ...s, skipped: true })).toBe(true) })
    and('廚師都下班了，不會叫老闆補收', () => { expect(careByItself({ ...s, hadCooks: true })).toBe(true) })
    but('只有老闆時，等他自己走過去收', () => { expect(careByItself({ ...s, waited: CARE_WAITS.shut - 1 })).toBe(false); expect(careByItself({ ...s, waited: CARE_WAITS.shut + 1 })).toBe(true) })
    and('跳到開店前，還是看得到有人把它擺出來', () => { expect(careByItself({ ...s, to: 'out', skipped: true })).toBe(false) })
    and('跳到營業中，已經擺好了', () => { expect(careByItself({ ...s, to: 'out', open: true, skipped: true })).toBe(true) })
  })
  scenario('每樣東西都從原來的地方拿起，最後在該在的地方', ({ then, and }) => {
    then('收：從擺好的樣子開始，到收好的樣子結束；擺出來剛好相反', () => plans().forEach((p) => {
      for (const th of THINGS) {
        // (the rice balls and what they're tied up in go off on his back)
        if (/ball|bundle|spread/.test(th)) continue
        const from = careThing(p, 0, th, row()), to = careThing(p, p.lasts, th, row()), a = restOf(th, !p.away, PREP_TRAY), b = restOf(th, p.away, PREP_TRAY)
        for (let c = 1; c < 8; c++) { expect(from[c], `${th} ${c}`).toBeCloseTo(a[c], 5); expect(to[c], `${th} ${c}`).toBeCloseTo(b[c], 5) }
      }
    }))
    and('剩下的飯糰一顆不少地包起來，背在背上帶走；沒剩就不包', () => plans().forEach((p) => {
      expect(careThing(p, p.lasts, 'bundle', row())[7] > 0.5).toBe(p.n > 0)
      expect(careBack(p, p.lasts)).toBe(p.n > 0 ? 1 : 0)
      for (let i = 0; i < p.n; i++) { expect(careThing(p, 0, `ball${i}` as 'ball0', row())[7]).toBe(1); expect(careThing(p, p.lasts, `ball${i}` as 'ball0', row())[7]).toBe(0) }
    }))
    and('手水倒掉，擺出來時換新的', () => plans().forEach((p) => { expect(careWater(p, 0)).toBe(p.away ? 1 : 0); expect(careWater(p, p.lasts)).toBe(p.away ? 0 : 1) }))
  })
  scenario('是人一件一件動手做的', ({ then, and }) => {
    then('東西在動的時候，手一定在它上面（海苔盒的蓋子用推的）', () => plans().forEach((p) => {
      const was = row(), now = row(), R = [0, 0, 0], L = [0, 0, 0]
      for (const th of THINGS) {
        careThing(p, 0, th, was)
        through(p, (t) => {
          careThing(p, t, th, now)
          const goes = apart(now.slice(1), was.slice(1)) * 60
          if (goes > 0.35 && now[7] > 0.3 && was[7] > 0.3 && !(th === 'bundle' && careBack(p, t) > 0) && th !== 'door') {
            careHand(p, t, true, R); careHand(p, t, false, L)
            expect(Math.min(apart(R, now.slice(1)), apart(L, now.slice(1))), `${p.away ? '收' : '擺'} ${th} ${t.toFixed(2)}`).toBeLessThan(0.42)
          }
          for (let c = 0; c < 8; c++) was[c] = now[c]
        })
      }
    }))
    and('手不跳、人不瞬移', () => plans().forEach((p) => {
      const a = [0, 0, 0], b = [0, 0, 0], m = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0]
      for (const right of [true, false]) { careHand(p, 0, right, a); through(p, (t) => { careHand(p, t, right, b); expect(apart(a, b) * 60, `${right} ${t.toFixed(2)}`).toBeLessThan(6 * COUNTER.his); for (let c = 0; c < 3; c++) a[c] = b[c] }) }
      careMan(p, 0, m)
      through(p, (t) => { careMan(p, t, n); expect(Math.hypot(n[1] - m[1], n[2] - m[2]) * 60).toBeLessThan(3); for (let c = 1; c < 5; c++) m[c] = n[c] })
    }))
    and('收一趟不超過半分鐘，擺一趟不超過一刻', () => { for (const p of plans()) expect(p.lasts).toBeLessThan(p.away ? 28 : 15) })
  })
  scenario('帶走的飯糰從庫存裡扣，不會憑空消失', ({ given, then }) => {
    given('庫存裡有 20 份飯糰、10 張海苔', () => {})
    then('帶走三顆，剛好少三份的料', () => {
      const one: Entry = { key: '', shop: 'grilledfish', name: '', ja: '', price: 0, parts: Array.from({ length: 3 }, () => ({ id: 'Onigiri', dabs: [], name: '', ja: '' })) } as Entry
      const need = needOf(one), had: Stock = Object.fromEntries(Object.entries(need).map(([k, q]) => [k, q + 7])), left = takeNeed(had, need)!
      // (item 2021: by the weight of its rice, 50 g each: 0.6 of the stock's portions)
      expect(need.Onigiri).toBeCloseTo(3 * riceIn('Onigiri'), 9)
      for (const k of Object.keys(need)) expect(left[k], k).toBe(7)
    })
  })
})

feature('收店後油鍋、湯鍋也蓋起來（第 1989 項）', () => {
  const all: Ends = { soup: 10, pot: true, fryer: true, rests: 0, tap: true }
  /** the whole round with both of them in it: a pot of soup left, none left with the oil hot yet, set out; and each by itself */
  const rounds = () => [carePlan(true, 0, PREP_TRAY, all), carePlan(true, 3, PREP_TRAY, { ...all, soup: 0, rests: 40 }), carePlan(false, 0, PREP_TRAY, all)], alone = () => [true, false].flatMap((fryer) => [endPlan(fryer, true), endPlan(fryer, false)])
  /** the first moment a thing's off its place */
  const leaves = (p: CarePlan, th: (typeof ELSEWHERE)[number]) => { const a = careThing(p, 0, th, row()); let at = p.lasts; for (let t = p.lasts; t >= 0; t -= 1 / 60) if (apart(careThing(p, t, th, row()).slice(1), a.slice(1)) > 0.01) at = t; return at }
  scenario('收店後蓋著，開店前打開', ({ given, then, and }) => {
    given('料理台收好了，沒有人在炸東西，鍋裡沒有湯', () => {})
    then('油鍋的蓋子蓋著，湯鍋的蓋子也蓋滿', () => { expect(oilCovered({ out: false, frying: false, lifted: false })).toBe(true); expect(potShut({ out: false, soup: 0, lidOff: false })).toBe(true) })
    and('開店前把料理台擺出來，兩個都打開', () => { expect(oilCovered({ out: true, frying: false, lifted: false })).toBe(false); expect(potShut({ out: true, soup: 0, lidOff: false })).toBe(false) })
    and('收的那一輪做完，籃子在滴油架上、兩個蓋子都在鍋上、湯杓在鍋蓋上；擺出來剛好相反', () => rounds().concat(alone()).forEach((p) => {
      for (const th of ELSEWHERE) {
        const seen = /basket|cover/.test(th) ? p.ends.fryer : /gas/.test(th) ? p.ends.tap : p.ends.pot
        const from = careThing(p, 0, th, row()), to = careThing(p, p.lasts, th, row()), a = restOf(th, !p.away, PREP_TRAY), b = seen ? restOf(th, p.away, PREP_TRAY) : a
        // (the pot come round a whole turn with him is as it was)
        const round = (x: number, c: number) => (c >= 4 && c <= 6 ? Math.atan2(Math.sin(x), Math.cos(x)) : x)
        if (seen) for (let c = 1; c < 8; c++) { expect(round(from[c] - a[c], c), `${th} ${c}`).toBeCloseTo(0, 5); expect(round(to[c] - b[c], c), `${th} ${c}`).toBeCloseTo(0, 5) }
      }
    }))
    and('開店前最先做的就是把油鍋打開，收店時它是最後一個', () => { const [away, , out] = rounds(); expect(away.acts[away.acts.length - 1][0]).toBe('cover'); expect(leaves(out, 'cover')).toBeLessThan(0.5) })
  })
  scenario('開門的時候還在擺，油鍋和湯鍋已經能用', ({ then, and }) => {
    const out = rounds()[2], opened = (which: 'pot' | 'fryer') => { let t = 0; while (endBy(out, t, which) !== 0) t += 1 / 60; return t }
    then('油鍋先打開，不到五分鐘就能炸', () => { expect(opened('fryer')).toBeLessThan(5) })
    and('接著是湯鍋，別的東西還在擺', () => { expect(opened('pot')).toBeGreaterThan(opened('fryer')); expect(opened('pot')).toBeLessThan(out.lasts / 2) })
  })
  scenario('只剩一位廚師收店，先收料理台，再去幫外場', ({ given, then, and, but }) => {
    const s = { out: true, taken: false, soupAsked: false, leaving: false, kept: true }
    given('菜都出完了，外場在收位子，廚房只剩他一個', () => { expect(careWho('away', [second()])).toBe('second') })
    then('料理台還擺著，就先收它', () => { expect(careFirst(s)).toBe(true) })
    and('收好了才去外場', () => { expect(careFirst({ ...s, out: false })).toBe(false) })
    but('有人正在收，或還有客人在等湯，就照常幫忙', () => { expect(careFirst({ ...s, taken: true })).toBe(false); expect(careFirst({ ...s, soupAsked: true })).toBe(false) })
    and('大家都要下班了只多留他一下，不會整晚關不了門', () => { expect(careFirst({ ...s, leaving: true })).toBe(true); expect(careFirst({ ...s, leaving: true, kept: false })).toBe(false) })
  })
  scenario('炸東西的時候絕對不是蓋著的', ({ then, and, but }) => {
    then('有東西在炸，就不蓋', () => { for (const out of [true, false]) expect(oilCovered({ out, frying: true, lifted: false })).toBe(false) })
    and('蓋著的時候爐火不會點著', () => { for (const open of [true, false]) for (let minute = 0; minute < 24 * 60; minute += 30) expect(fryerOn({ open, closing: false, minute, crew: true, covered: true })).toBe(false) })
    but('關店後按一下油炸鍋，蓋子先拿開', () => { expect(oilCovered({ out: false, frying: false, lifted: true })).toBe(false) })
  })
  scenario('油還燙就先收別的', ({ given, when, then, and }) => {
    let oil = { ...coldOil(), at: OIL_READY }, waits = 0
    given('剛炸完最後一份，油還是燙的', () => { waits = coversIn(oil.at); expect(waits).toBeGreaterThan(20) })
    when('關了火等這麼久', () => { for (let t = 0; t < waits; t++) oil = oilStep(oil, 1, false, false).oil })
    then('油就涼到可以蓋了', () => { expect(oil.at).toBeLessThan(OIL_COVERS + 1); expect(coversIn(OIL_COVERS)).toBe(0) })
    and('那一輪裡，不到那個時候不會去拿蓋子', () => { const p = carePlan(true, 0, PREP_TRAY, { ...all, rests: 60 }); expect(leaves(p, 'cover')).toBeGreaterThan(60); expect(leaves(p, 'basketL')).toBeLessThan(60) })
  })
  scenario('當晚的剩湯倒掉，老闆下午先煮的留著', ({ given, then, and, but }) => {
    // (business days: past midnight, still the evening's)
    const tonight = soupDay({ open: true, day: 6, evening: 5, last: 5 }), forNext = soupDay({ open: false, day: 6, evening: 6, last: 5 }), atNight = soupDay({ open: false, day: 6, evening: 5, last: 5 })
    given('第 5 天晚上煮的湯，過了午夜收店', () => { expect(tonight).toBe(5) })
    then('今晚的已經賣完一輪，要倒掉，鍋子蓋起來', () => { expect(soupOver(tonight, { evening: 5, last: 5 })).toBe(true); expect(endsFor(true, { soup: 7, over: true, oil: 40, covered: false, shut: false, tap: true, fire: false })).toEqual({ soup: 7, pot: true, fryer: true, rests: 0, tap: true }) })
    but('老闆隔天下午先煮的是當天晚上要用的，不倒、不蓋', () => {
      for (const pot of [forNext, atNight]) { expect(pot).toBe(6); expect(soupOver(pot, { evening: 5, last: 5 })).toBe(false); expect(soupOver(pot, { evening: 6, last: 5 })).toBe(false) }
      expect(endsFor(true, { soup: 12, over: false, oil: 40, covered: false, shut: false, tap: true, fire: false })).toMatchObject({ soup: 0, pot: false })
      expect(potShut({ out: false, soup: 12, lidOff: false })).toBe(false)
    })
    and('那天沒開店，隔天就不能用了', () => { expect(soupOver(forNext, { evening: 7, last: 5 })).toBe(true) })
    and('還在加熱的也算一鍋，空鍋是零', () => { expect(soupIn({ state: 'hot', left: 0 }, 7, 12)).toBe(7); expect(soupIn({ state: 'heating', left: 9 }, 0, 12)).toBe(12); expect(soupIn({ state: 'empty', left: 0 }, 3, 12)).toBe(0) })
  })
  scenario('湯是端去水桶倒的，不是憑空不見', ({ then, and }) => {
    then('先關瓦斯，才把鍋子端起來', () => { const p = rounds()[0]; expect(p.gas).toBeLessThan(leaves(p, 'pot')) })
    and('端著走的時候鍋蓋是蓋滿的，斜著倒才推開一道縫，倒完又蓋上', () => {
      const p = rounds()[0], a = { name: '', k: 0 }, pot = row(), lid = row()
      let open = 0
      through(p, (t) => {
        if (careAct(p, t, a).name !== 'soup') return
        careThing(p, t, 'pot', pot); careThing(p, t, 'potLid', lid)
        const gap = POT.x - lid[1], tips = -pot[6]
        if (tips < 0.4) expect(gap, t.toFixed(2)).toBeLessThan(0.02)
        if (careSoupRuns(p, t) > 0.2) { open++; expect(gap, t.toFixed(2)).toBeGreaterThan(0.05) }
      })
      expect(open).toBeGreaterThan(20)
    })
    and('鍋子端得夠遠，不會碰到他的臉和身體，也不會撞到旁邊的電子鍋', () => {
      const p = rounds()[0], a = { name: '', k: 0 }, pot = row(), man = [0, 0, 0, 0, 0]
      through(p, (t) => {
        if (careAct(p, t, a).name !== 'soup') return
        careThing(p, t, 'pot', pot); careMan(p, t, man)
        // (its side .336 from its middle, his nose .53 before him; the rice cooker .27 round, beside the burner)
        if (pot[2] > POT.y + 0.005) { expect(Math.hypot(pot[1] - man[1], pot[3] - man[2]), t.toFixed(2)).toBeGreaterThan(0.336 + 0.47); expect(Math.hypot(pot[1] + 1.5332, pot[3]), t.toFixed(2)).toBeGreaterThan(0.336 + 0.27) }
      })
    })
    and('湯流出來的時候，鍋口在水桶上面', () => [1, 5, 12].forEach((n) => {
      const p = carePlan(true, 0, PREP_TRAY, { ...all, soup: n }), lip = [0, 0, 0]
      let runs = 0
      through(p, (t) => {
        if (careSoupRuns(p, t) <= 0) return
        runs++
        onThing(careThing(p, t, 'pot', row()), 0.326, 0.084, 0, lip)
        expect(Math.hypot(lip[0] - PAIL.x, lip[2] - PAIL.z), t.toFixed(2)).toBeLessThan(PAIL.r)
        expect(lip[1]).toBeGreaterThan(PAIL.rim)
      })
      expect(runs).toBeGreaterThan(20)
    }))
    and('鍋子斜著時湯面還是平的，不高過鍋口，也不低過鍋底', () => {
      const f = { to: 0, up: 0, long: 1, wide: 1 }
      for (const left of [1, 0.4, 0.05]) for (const h of [0.05, 0.12, 0.31]) for (let tips = 0; tips < 1.5; tips += 0.04) {
        soupTipped(h, tips, f, left)
        const half = (0.2885 - f.to) * Math.tan(tips)
        expect(f.up + half).toBeLessThan(0.4001)
        if (f.to > 0) expect(f.up - half).toBeGreaterThan(0.0119)
        expect(f.wide).toBeLessThanOrEqual(1)
      }
      expect(soupTipped(0.2, 0, f)).toEqual({ to: 0, up: 0.2, long: 1, wide: 1 })
    })
    and('倒完端回來，鍋子又在爐子上', () => { const p = rounds()[0], a = careThing(p, p.lasts, 'pot', row()); expect(apart(a.slice(1), [POT.x, POT.y, POT.z])).toBeLessThan(1e-5) })
  })
  scenario('跳時間過去，直接就是蓋好的', ({ then, and }) => {
    then('跳過的那幾小時裡算收好了，兩個蓋子跟料理台一起到位', () => { expect(careByItself({ to: 'away', open: false, skipped: true, hadCooks: false, waited: 0 })).toBe(true); expect(oilCovered({ out: false, frying: false, lifted: false })).toBe(true) })
    and('一輪的開頭是開的，結尾是蓋的', () => rounds().concat(alone()).forEach((p) => { for (const which of ['pot', 'fryer'] as const) if (p.ends[which]) { expect(endBy(p, 0, which)).toBe(p.away ? 0 : 1); expect(endBy(p, p.lasts, which)).toBe(p.away ? 1 : 0) } }))
  })
  scenario('是人一件一件動手做的', ({ then, and }) => {
    then('籃子、蓋子、鍋子、湯杓在動的時候，手一定在它上面', () => rounds().forEach((p) => {
      const was = row(), now = row(), pot = row(), act = { name: '', k: 0 }, R = [0, 0, 0], L = [0, 0, 0]
      for (const th of ELSEWHERE) {
        careThing(p, 0, th, was)
        through(p, (t) => {
          careThing(p, t, th, now)
          if (apart(now.slice(1), was.slice(1)) * 60 > 0.35) {
            careHand(p, t, true, R); careHand(p, t, false, L)
            // (the pot's lid pushed back with his thumbs as he pours: his hands are on the pot's ears)
            const on = th === 'potLid' && careAct(p, t, act).name === 'soup' ? careThing(p, t, 'pot', pot) : now
            expect(Math.min(apart(R, on.slice(1)), apart(L, on.slice(1))), `${p.away ? '收' : '擺'} ${th} ${t.toFixed(2)}`).toBeLessThan(0.43)
          }
          for (let c = 0; c < 8; c++) was[c] = now[c]
        })
      }
    }))
    and('手不跳、人不瞬移', () => rounds().forEach((p) => {
      const a = [0, 0, 0], b = [0, 0, 0], m = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0]
      for (const right of [true, false]) { careHand(p, 0, right, a); through(p, (t) => { careHand(p, t, right, b); expect(apart(a, b) * 60, `${right} ${t.toFixed(2)}`).toBeLessThan(6 * COUNTER.his); for (let c = 0; c < 3; c++) a[c] = b[c] }) }
      careMan(p, 0, m)
      through(p, (t) => { careMan(p, t, n); expect(Math.hypot(n[1] - m[1], n[2] - m[2]) * 60).toBeLessThan(3); for (let c = 1; c < 5; c++) m[c] = n[c] })
    }))
    and('多這兩件和瓦斯栓（第 2003 項），收一趟不超過五十秒，擺一趟不超過二十八秒', () => { const [a, , out] = rounds(); expect(a.lasts).toBeLessThan(50); expect(out.lasts).toBeLessThan(28) })
  })
})

// (item 2003, the owner's 「瓦斯開關要牽線移到櫃子下面，且能手動開關。」)
feature('湯鍋的瓦斯栓在下面的櫃子裡：收店關上，開店前打開（第 2003 項）', () => {
  const only: Ends = { soup: 0, pot: false, fryer: false, rests: 0, tap: true }, trips = () => [carePlan(true, 0, PREP_TRAY, only), carePlan(false, 0, PREP_TRAY, only), tapPlan(false), tapPlan(true)]
  const doorAt = (p: CarePlan, t: number) => -careThing(p, t, 'gasDoor', row())[5], handle = (p: CarePlan, t: number) => careThing(p, t, 'gasTap', row())
  scenario('什麼時候要轉它', ({ then, and, but }) => {
    const s = { soup: 0, over: false, oil: 24, covered: true, shut: true, tap: true, fire: false }
    then('收店時關上，開店前擺料理台的時候打開', () => { expect(endsFor(true, s).tap).toBe(true); expect(endsFor(false, { ...s, tap: false }).tap).toBe(true) })
    but('已經是那樣了，就不用再彎腰去轉', () => { expect(endsFor(true, { ...s, tap: false }).tap).toBe(false); expect(endsFor(false, s).tap).toBe(false) })
    and('老闆先煮的湯還要加熱，就先不關', () => { expect(endsFor(true, { ...s, soup: 12, fire: true }).tap).toBe(false) })
  })
  scenario('營業中被關掉了，湯又要用火', ({ given, then, and, but }) => {
    const s = { open: true, leaving: false, out: true, tap: false, fire: true }
    given('料理台擺好了，鍋裡有湯', () => {})
    then('就有人過去把它打開，不會卡著出不了湯', () => { expect(tapWanted(s)).toBe(true) })
    but('爐子自己的旋鈕關著、鍋子空的、要打烊走人，或店沒開，就隨它', () => { for (const w of [{ fire: false }, { leaving: true }, { open: false }, { out: false }, { tap: true }]) expect(tapWanted({ ...s, ...w })).toBe(false) })
    and('去開的那一趟只碰櫃門和瓦斯栓，檯面上的東西一樣都不動，五秒內做完', () => [tapPlan(false), tapPlan(true)].forEach((p) => {
      expect(p.aside).toBe(true); expect(p.away).toBe(false); expect(p.lasts).toBeLessThan(5)
      for (const th of [...THINGS, ...ELSEWHERE]) if (!/gas/.test(th)) through(p, (t) => { expect(careThing(p, t, th, row()).slice(1), th).toEqual(restOf(th, false, { x: 0, up: 0, z: [0, 0, 0], turn: [0, 0, 0] }).slice(1)) }, 0.25)
    }))
    and('櫃門本來就開著，就直接轉，轉完順手關上', () => { const p = tapPlan(true); expect(doorAt(p, 0)).toBeCloseTo(GAS_DOOR.open, 5); expect(doorAt(p, p.lasts)).toBeCloseTo(0, 5); expect(p.lasts).toBeLessThan(tapPlan(false).lasts) })
  })
  scenario('是人打開櫃門、伸手下去轉的', ({ then, and }) => {
    then('一開始是關的，做完就開了；收店剛好相反', () => trips().forEach((p) => { expect(handle(p, 0)[6]).toBeCloseTo(p.away ? 0 : GAS_TAP.shut, 5); expect(handle(p, p.lasts)[6]).toBeCloseTo(p.away ? GAS_TAP.shut : 0, 5) }))
    and('把手轉到一半的那一刻，瓦斯才開或關', () => trips().forEach((p) => { expect(handle(p, p.cock)[6]).toBeCloseTo(GAS_TAP.shut / 2, 1) }))
    and('櫃門全開了才轉，轉好了才關門', () => trips().forEach((p) => { through(p, (t) => { const k = handle(p, t)[6]; if (k > 0.001 && k < GAS_TAP.shut - 0.001) expect(doorAt(p, t), t.toFixed(2)).toBeCloseTo(GAS_DOOR.open, 2) }) }))
    and('門在動的時候左手拉著它的把手，栓在轉的時候右手握著它', () => trips().forEach((p) => {
      const at = [0, 0, 0], hand = [0, 0, 0], a = row(), b = row()
      for (const [th, right, x, y, z] of [['gasDoor', false, 0.607, 0.622, 0.065], ['gasTap', true, 0, -0.075, 0.02]] as const) {
        careThing(p, 0, th, a)
        through(p, (t) => {
          careThing(p, t, th, b)
          if (Math.abs(b[5] - a[5]) + Math.abs(b[6] - a[6]) > 0.004) { careHand(p, t, right, hand); onThing(b, x, y, z, at); expect(apart(hand, at), `${p.away ? '關' : '開'} ${th} ${t.toFixed(2)}`).toBeLessThan(0.02) }
          for (let c = 0; c < 8; c++) a[c] = b[c]
        })
      }
    }))
    and('手不穿過檯面：低於檯面的時候，不是在櫃子前面就是在開著的櫃子裡', () => trips().concat(carePlan(true, 0, PREP_TRAY, { soup: 6, pot: true, fryer: true, rests: 0, tap: true })).forEach((p) => {
      const hand = [0, 0, 0]
      through(p, (t) => { for (const right of [true, false]) { careHand(p, t, right, hand); const [, y, z] = hand; if (y < COUNTER.top - 0.01 && y > 0.78 && careAct(p, t, { name: '', k: 0 }).name.startsWith('gas')) expect(z, `${right} ${t.toFixed(2)}`).toBeGreaterThan(COUNTER.front) } })
    }))
  })
})
