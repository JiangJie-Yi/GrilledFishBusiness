import { expect } from 'vitest'
import { CHARM_ORDER, CHARM_THANKS, charmDoes, charmName, charmOrders } from '@/data/charmLines'
import { comesAlone, type GuestKind, isMinor, kindOf, KINDS, MINORS, sexOf } from '@/data/guests'
import type { Role, Worker } from '@/data/staff'
import {
  CHARM_ASKS, CHARM_DISH, CHARM_MORE, CHARMER, charmMore, charmOf, charmPay, charmSold, charmTonight, dishesWith, drawnBy, drawnTo, hasMore, heartTrouble, NO_PULL, OWNER_SOUL, passesBy, PULL, pullOf, SEEN,
  setCharmPull, setCharms, soulOf, type Pull,
} from '@/game/staff/charm'
import { DISH_CAP } from '@/game/guests/flow'
import { appetite, likes, TASTES } from '@/game/guests/tastes'
import { makeCandidates, pickHires, seeded, wageOf } from '@/game/staff/hiring'
import { ROLES } from '@/data/staff'
import { CLOSE_AT, OPEN_AT } from '@/game/world/hours'
import { feature, scenario } from './bdd'

// (item 1945, the owner's 「增加店員的特殊屬性"魅力"，能夠為店家帶來更多的客源，且願意點更多餐，如果在男生身上，女顧客就有機率變多，如果是女生身上，男顧客就有機率變多，小孩例外。」)
const many = () => Array.from({ length: 40 }, (_, s) => makeCandidates('grilledfish', seeded(s + 1))).flat()
const man = (charm: number, id = 'him') => ({ id, female: false, charm }), woman = (charm: number, id = 'her') => ({ id, female: true, charm })
/**
 * Whole nights of those who come on their own, the way the shop lets them in (Roasting: the next number who'd come at that minute, on their own, and not going by), the gaps between them
 * `gap` minutes over how much oftener they come: how many, what share of the grown ones are women, how many had a dish more
 */
function nights(p: Pull, n = 40, gap = 9) {
  const r = seeded(99), out = { all: 0, women: 0, men: 0, young: 0, more: { f: 0, m: 0, young: 0 } }
  let id = 0
  for (let d = 0; d < n; d++) for (let t = OPEN_AT; t < CLOSE_AT + 1440 - 60; t += gap / charmMore(p)) {
    id++
    while (!comesAlone(id, Math.floor(t) % 1440) || passesBy(id, p)) id++
    const s = sexOf(id), more = hasMore(id, p, r()) ? 1 : 0
    out.all++
    if (s === 'f') { out.women++; out.more.f += more } else if (s === 'm') { out.men++; out.more.m += more }
    if (isMinor(id)) { out.young++; out.more.young += more }
  }
  return { ...out, share: out.women / (out.women + out.men), perNight: out.all / n }
}

feature('每個員工有魅力', () => {
  scenario('照人固定：多數人 20 到 50，少數人 80 以上', ({ given, then, and }) => {
    given('一批應徵者（工讀生另有自己的一套，見 part-timer）', (w) => { w.all = many().filter((x) => x.role !== 'part'); w.c = (w.all as Worker[]).map(charmOf) })
    then('都在 0 到 100 之間', (w) => { for (const c of w.c as number[]) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(100) } })
    and('一半以上落在 20 到 50', (w) => { expect((w.c as number[]).filter((c) => c >= 20 && c <= 50).length / w.c.length).toBeGreaterThan(0.5) })
    and('80 以上的二十個裡大約一個', (w) => {
      const k = (w.c as number[]).filter((c) => c >= CHARMER).length / w.c.length
      expect(k).toBeGreaterThan(0.03)
      expect(k).toBeLessThan(0.08)
    })
    and('存檔再讀回來、換一個編號，還是一樣', (w) => { for (const x of (w.all as Worker[]).slice(0, 200)) expect(charmOf({ ...JSON.parse(JSON.stringify(x)), id: 'other' })).toBe(charmOf(x)) })
  })
  scenario('客人看得到的職位，魅力高的時薪貴一點', ({ given, then, and, but }) => {
    given('一位外場、一位二廚，各看魅力 40 與 95', () => {})
    then('外場的貴，最多一成', () => { expect(charmPay('server', 95)).toBeGreaterThan(charmPay('server', 40)); expect(charmPay('server', 100)).toBeLessThanOrEqual(1 + CHARM_ASKS) })
    and('應徵的外場裡，魅力 80 以上的比手藝一樣的人多要一點', () => {
      const stars = many().filter((x) => x.role === 'server' && charmOf(x) >= CHARMER)
      expect(stars.length).toBeGreaterThan(3)
      for (const x of stars) expect(wageOf('server', x)).toBeGreaterThanOrEqual(wageOf('server', { skill: x.skill, speed: x.speed, stamina: x.stamina }))
    })
    but('廚房的人不因為魅力變貴', () => { expect(charmPay('chef', 95)).toBe(1) })
    and('一鍵徵人不會因為貴一點就避開他們', () => {
      let stars = 0, picked = 0, plain = 0, plainPicked = 0
      for (let s = 1; s <= 300; s++) {
        const all = makeCandidates('grilledfish', seeded(s)), got = new Set(pickHires(all, ROLES.grilledfish, {}).map((x) => x.id))
        for (const x of all) if (x.role === 'server') { if (charmOf(x) >= CHARMER) { stars++; if (got.has(x.id)) picked++ } else { plain++; if (got.has(x.id)) plainPicked++ } }
      }
      expect(picked / stars).toBeGreaterThan(plainPicked / plain)
    })
  })
})

feature('魅力把客人帶進來', () => {
  scenario('只有當班、站在外場或收銀的人算數', ({ given, when, then, and, but }) => {
    given('一位魅力 80 以上的外場與一位二廚', (w) => {
      const all = many()
      w.server = all.find((x) => x.role === 'server' && !x.look.female && charmOf(x) >= CHARMER)
      w.chef = all.find((x) => x.role === 'chef' && !x.look.female && charmOf(x) >= CHARMER)
      setCharms([w.server, w.chef])
    })
    when('只有二廚當班', (w) => { setCharmPull([w.chef]) })
    then('沒有吸引力', () => { expect({ ...PULL }).toEqual({ ...NO_PULL }) })
    when('外場也上班了', (w) => { setCharmPull([w.chef, w.server]) })
    then('女客被他吸引，男客沒有', (w) => { expect(PULL.her).toBeGreaterThan(0.5); expect(PULL.herBy).toBe(w.server.id); expect(PULL.him).toBe(0) })
    but('他一下班就沒有了', () => { setCharmPull([]); expect(PULL.her).toBe(0) })
    and('看得到的職位只有外場、收銀、掌櫃、工讀生（第 2029 項）', () => { expect([...SEEN].sort()).toEqual((['cashier', 'manager', 'server', 'part'] as Role[]).sort()) })
  })
  scenario('男生讓女客變多，女生讓男客變多（抽樣四十個晚上）', ({ given, when, then, and }) => {
    given('沒有魅力高的人時的客人', (w) => { w.none = nights(NO_PULL) })
    when('有一位魅力 90 的男外場；或一位魅力 90 的女收銀', (w) => { w.him = nights(pullOf([man(90)])); w.her = nights(pullOf([woman(90)])) })
    then('他在的晚上，自己來的大人裡女客多一成的比例以上', (w) => { expect(w.him.share - w.none.share).toBeGreaterThan(0.08) })
    and('她在的晚上，男客多一成的比例以上', (w) => { expect(w.none.share - w.her.share).toBeGreaterThan(0.08) })
    and('一般的人（魅力 45）只差一點點', (w) => { expect(Math.abs(nights(pullOf([man(45)])).share - w.none.share)).toBeLessThan(0.04) })
  })
  scenario('上門的人最多多一成，被吸引的客人最多兩成多點一樣', ({ given, then, and }) => {
    given('最有魅力的一群人', (w) => { w.p = pullOf([man(100), man(100, 'b'), man(98, 'c'), woman(100, 'd'), woman(100, 'e')]) })
    then('上門最多一成', (w) => { expect(charmMore(w.p)).toBeLessThanOrEqual(1 + CHARM_MORE + 1e-9); expect(nights(w.p).perNight / nights(NO_PULL).perNight).toBeLessThan(1.11) })
    and('多點一樣的，兩成上下', (w) => { const n = nights(w.p); expect((n.more.f + n.more.m) / (n.women + n.men)).toBeLessThanOrEqual(CHARM_DISH + 0.02) })
    and('魅力 90 的人一個晚上真的多賣得出幾樣', () => { const n = nights(pullOf([man(90)])); expect(n.more.f / 40).toBeGreaterThan(2); expect(n.more.m).toBe(0) })
  })
  scenario('兩個人以上取最高再加一點，不疊加', ({ given, then, and }) => {
    given('一位魅力 85、一位魅力 80 的男生', (w) => { w.one = pullOf([man(85)]); w.two = pullOf([man(85), man(80, 'b')]) })
    then('兩個人比一個人多一點', (w) => { expect(w.two.her).toBeGreaterThan(w.one.her) })
    and('不到兩個人相加', (w) => { expect(w.two.her).toBeLessThan(w.one.her + 0.12); expect(w.two.herBy).toBe('him') })
  })
  scenario('小孩、學生、外國遊客照常來', ({ given, then, and }) => {
    given('最有魅力的一男一女', (w) => { w.p = { her: 1, him: 0.2, herBy: 'a', himBy: 'b' } as Pull })
    then('沒有一個因為魅力走掉或多點', (w) => {
      for (let id = 1; id < 6000; id++) if (sexOf(id) === null) { expect(passesBy(id, w.p)).toBe(false); expect(hasMore(id, w.p, 0)).toBe(null) }
    })
    and('每一種客人不是大人的男女就是不受影響的那幾種', () => {
      const none = new Set<string>()
      for (let id = 1; id < 6000; id++) if (sexOf(id) === null) none.add(kindOf(id).kind)
      expect([...none].sort()).toEqual([...MINORS, 'foreignTourist'].sort())
    })
  })
  // (item 1946's customers, merged in: each of the grown ones drawn as any man or woman is, the schoolgirl of eight not)
  scenario('街坊的新客人也會被吸引，小學女生是小孩、照常', ({ given, when, then, and, but }) => {
    const WOMEN_NEW: GuestKind[] = ['shrineMaiden', 'cabinCrew', 'florist'], MEN_NEW: GuestKind[] = ['policeOfficer', 'postman', 'fireCorps', 'monk', 'ballPlayer', 'wrestler']
    const of = (kind: GuestKind) => Array.from({ length: 6000 }, (_, i) => i + 1).filter((id) => kindOf(id).kind === kind)
    given('一位魅力 90 的男外場與一位魅力 90 的女收銀', (w) => { w.him = pullOf([man(90)]); w.her = pullOf([woman(90)]) })
    then('巫女、空服員、花店小姐被他吸引，有人多點一樣', (w) => {
      for (const k of WOMEN_NEW) { const ids = of(k); expect(ids.length, k).toBeGreaterThan(20); for (const id of ids) { expect(drawnBy(id, w.him)).toEqual({ k: w.him.her, by: 'him' }); expect(hasMore(id, w.him, 0)).toBe('him') } }
    })
    and('巡警、郵差、消防員、和尚、球員、力士被她吸引', (w) => {
      for (const k of MEN_NEW) { const ids = of(k); expect(ids.length, k).toBeGreaterThan(20); for (const id of ids) { expect(drawnBy(id, w.her)).toEqual({ k: w.her.him, by: 'her' }); expect(hasMore(id, w.her, 0)).toBe('her') } }
    })
    but('同性的店員吸引不到他們', (w) => { for (const k of WOMEN_NEW) expect(hasMore(of(k)[0], w.her, 0)).toBe(null); for (const k of MEN_NEW) expect(hasMore(of(k)[0], w.him, 0)).toBe(null) })
    when('來的是小學女生', (w) => { w.girls = of('kidGirl') })
    then('不多點，也不會因此不來', (w) => { for (const p of [w.him, w.her]) for (const id of w.girls) { expect(hasMore(id, p, 0)).toBe(null); expect(passesBy(id, p)).toBe(false) } })
  })
  scenario('口味與胃口照各人的，被吸引的那一道加在上面', ({ given, then, and }) => {
    const first = (kind: GuestKind) => { let id = 1; while (kindOf(id).kind !== kind) id++; return id }
    given('最有魅力的一男一女，每個人都想要三道', (w) => { w.p = { her: 1, him: 1, herBy: 'a', himBy: 'b' } as Pull; w.all = (id: number) => dishesWith(appetite(id, 3, DISH_CAP), hasMore(id, w.p, 0)) })
    then('每一種客人都是自己平常的份數，大人再多一道', (w) => { for (const { kind } of KINDS) { const id = first(kind); expect(w.all(id), kind).toBe(appetite(id, 3, DISH_CAP) + (sexOf(id) ? 1 : 0)) } })
    and('力士平常就多兩道，被吸引時是多三道，不會被上限蓋掉', (w) => { expect(w.all(first('wrestler'))).toBe(appetite(first('salaryman'), 3, DISH_CAP) + 3) })
    and('多的那一道也照他的口味：和尚點的還是青菜豆腐', () => { expect(TASTES.monk).toBeDefined(); expect(likes('monk', [{ id: 'Hiyayakko' }])).toBeGreaterThan(50 * likes('monk', [{ id: 'PorkBelly' }])) })
  })
})

feature('因為店員多點的一樣', () => {
  scenario('記在帶來的那個人名下，每天從頭算', ({ given, when, then, and }) => {
    given('兩個人各賣出一些', () => { setCharms([]); charmSold(7, 'a', 180); charmSold(7, 'b', 300); charmSold(7, 'a', 220) })
    then('賣最多的在前面', () => { expect(charmTonight(7).map((x) => [x.id, x.n, x.sum])).toEqual([['a', 2, 400], ['b', 1, 300]]) })
    when('換了一天', () => { charmSold(8, 'b', 100) })
    then('前一天的不算進來', () => { expect(charmTonight(8)).toHaveLength(1); expect(charmTonight(7)).toHaveLength(0) })
    and('沒有的話是空的', () => { expect(charmTonight(9)).toHaveLength(0) })
  })
  scenario('客人說的話三種語言都有菜名，店員都有回話', ({ given, then, and }) => {
    given('說的話', () => {})
    then('每一句都有一道菜的位置', () => { for (const k of ['her', 'him'] as const) for (const l of ['zh', 'ja', 'en'] as const) for (const s of CHARM_ORDER[k][l]) expect(s.split('{d}')).toHaveLength(2) })
    and('三種語言一樣多句', () => {
      for (const k of ['her', 'him'] as const) expect(new Set(['zh', 'ja', 'en'].map((l) => CHARM_ORDER[k][l as 'zh'].length)).size).toBe(1)
      expect(new Set(['zh', 'ja', 'en'].map((l) => CHARM_THANKS[l as 'zh'].length)).size).toBe(1)
    })
    and('和尚與巫女說的只是店好、菜好，不提笑容', () => {
      for (const k of ['her', 'him'] as const) for (const l of ['zh', 'ja', 'en'] as const) {
        const some = charmOrders(k, l, true)
        expect(some.length).toBeGreaterThanOrEqual(4)
        expect(some.filter((s) => /笑|smile/i.test(s))).toEqual([])
        expect(charmOrders(k, l, false)).toEqual(CHARM_ORDER[k][l])
      }
    })
    and('說明分男女、分看得到與看不到的職位', () => { expect(charmDoes(true, true).zh).not.toBe(charmDoes(false, true).zh); expect(charmDoes(true, false).zh).toBe(charmDoes(false, false).zh); expect(charmName(true).zh).not.toBe(charmName(false).zh) })
  })
})

feature('魅力與感情（給二樓的生活用）', () => {
  const soul = (female: boolean, charm: number, eq = 70, years = 28) => ({ female, years, charm, eq })
  scenario('越有魅力越讓異性心動，未成年的不算', ({ given, then, and, but }) => {
    given('一個人看兩個異性', () => {})
    then('對魅力高的比較心動', () => { expect(drawnTo(soul(true, 40), soul(false, 90))).toBeGreaterThan(drawnTo(soul(true, 40), soul(false, 40))) })
    and('對老闆也會', () => { expect(drawnTo(soul(true, 40), OWNER_SOUL)).toBeGreaterThan(0) })
    but('同性、未成年都是零', () => { expect(drawnTo(soul(true, 40), soul(true, 95))).toBe(0); expect(drawnTo(soul(true, 40, 70, 17), soul(false, 95))).toBe(0) })
  })
  scenario('魅力高、EQ 低的人容易惹出感情問題', ({ given, then, and }) => {
    given('四種人', () => {})
    then('魅力 90、EQ 45 的最容易', () => { expect(heartTrouble({ charm: 90, eq: 45 })).toBeGreaterThan(0.6) })
    and('EQ 90 的壓得住', () => { expect(heartTrouble({ charm: 90, eq: 90 })).toBeLessThan(0.15) })
    and('魅力普通的不太會', () => { expect(heartTrouble({ charm: 40, eq: 45 })).toBeLessThan(0.1) })
    and('應徵者裡這種人是少數', () => { const all = many(); expect(all.filter((x) => heartTrouble(soulOf(x)) > 0.5).length / all.length).toBeLessThan(0.05) })
  })
})
