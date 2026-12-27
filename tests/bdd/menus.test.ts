import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { kindOf, type GuestKind } from '@/data/guests'
import {
  cardInstead, fetchMenu, FETCH_FROM, FETCH_MOST, hurried, layMenu, menuAt, menuBeat, menuHeld, menuKept, MENUS, menusDue, newMenus, onPile, READ, returnMenu, stowMenu, takeMenu, TAKE_OUT, wantsMenu, type Menu,
} from '@/game/service/menus'

/** 一位那種客人 */
const one = (k: GuestKind) => { for (let id = 1; id < 20000; id++) if (kindOf(id).kind === k) return id; throw new Error(k) }

// (第 1964 項，店主：「圖3，元寶往左移，然後增加一疊menu，總共12份。」)
feature('收銀台旁那一疊菜單', () => {
  scenario('一共十二份，拿走幾份那一疊就少幾份', ({ given, when, then, and }) => {
    const w: { all: Menu[]; a: Menu | null; b: Menu | null } = { all: [], a: null, b: null }
    given('剛開店', () => { w.all = newMenus() })
    then('十二份都疊在收銀台上', () => { expect(MENUS).toBe(12); expect(onPile(w.all)).toHaveLength(12) })
    when('兩位外場各拿一份給剛坐下的客人', () => { w.a = takeMenu(w.all, 0, 3); w.b = takeMenu(w.all, 1, 7) })
    then('疊著的剩十份，拿走的是最上面兩份', () => { expect(onPile(w.all)).toHaveLength(10); expect([w.a!.n, w.b!.n]).toEqual([11, 10]) })
    and('全部加起來還是十二份', () => expect(w.all).toHaveLength(12))
  })

  scenario('拿、看、還：一份菜單走一圈回到最上面', ({ given, when, then, and }) => {
    const w: { all: Menu[]; m: Menu | null } = { all: [], m: null }
    given('外場從疊上拿了一份給 4 號座', () => { w.all = newMenus(); w.m = takeMenu(w.all, 0, 4) })
    when('放在客人面前', () => layMenu(w.m!, 100))
    then('那個位子有一份攤開的菜單', () => { expect(menuAt(w.all, 4)).toBe(w.m); expect(w.m!.at).toBe('open') })
    when('客人點完，收進桌下的抽屜', () => stowMenu(w.m!))
    then('菜單在抽屜裡，等人去收', () => { expect(w.m!.at).toBe('drawer'); expect(menusDue(w.all, 0, FETCH_MOST)).toEqual([w.m]) })
    when('外場收回來，放回疊上', () => { fetchMenu(w.m!, 1); returnMenu(w.all, w.m!) })
    then('又是十二份，剛還的在最上面', () => { expect(onPile(w.all)).toHaveLength(12); expect(onPile(w.all).at(-1)).toBe(w.m) })
    and('那個位子沒有菜單了', () => expect(menuAt(w.all, 4)).toBeNull())
  })

  scenario('十二份都在外面，就沒得拿', ({ given, when, then }) => {
    const w: { all: Menu[]; got: Menu | null } = { all: [], got: null }
    given('十二份都拿出去了', () => { w.all = newMenus(); for (let i = 0; i < MENUS; i++) takeMenu(w.all, 0, i % 10) })
    when('又有人要一份', () => { w.got = takeMenu(w.all, 1, 2) })
    then('拿不到', () => expect(w.got).toBeNull())
  })

  scenario('誰會要菜單', ({ given, then, and, but }) => {
    const w = { adult: 0, child: 0 }
    given('一位要開口點餐的大人剛坐下', () => { w.adult = one('uncle'); w.child = one('kid') })
    then('他要一份', () => expect(wantsMenu({ id: w.adult, phone: false, mateHas: false, last: false })).toBe(true))
    but('用手機掃碼點餐的人不用', () => expect(wantsMenu({ id: w.adult, phone: true, mateHas: false, last: false })).toBe(false))
    and('同伴已經有一份就一起看', () => expect(wantsMenu({ id: w.adult, phone: false, mateHas: true, last: false })).toBe(false))
    and('最後點餐以後不再送', () => expect(wantsMenu({ id: w.adult, phone: false, mateHas: false, last: true })).toBe(false))
    and('小孩看大人的', () => expect(wantsMenu({ id: w.child, phone: false, mateHas: false, last: false })).toBe(false))
  })

  scenario('沒拿到菜單的人改用桌上的 QR，長輩照樣開口點', ({ given, then, but }) => {
    const w = { salaryman: 0, grandpa: 0 }
    given('店裡忙，沒人有空拿菜單', () => { w.salaryman = one('salaryman'); w.grandpa = one('grandpa') })
    then('上班族拿手機掃桌上的碼', () => expect(cardInstead(w.salaryman)).toBe(true))
    but('阿公直接跟店員說', () => expect(cardInstead(w.grandpa)).toBe(false))
  })

  scenario('翻開、用手指一行一行看、點餐、闔上、收進抽屜，順著來', ({ given, then, and }) => {
    given('菜單剛放到客人面前', () => expect(menuBeat(0)).toMatchObject({ cover: 0, finger: null, stow: 0, out: 0 }))
    then('先翻開封面，再開始看', () => {
      expect(menuBeat(READ.lift[1]).cover).toBeCloseTo(1)
      expect(menuBeat(READ.lift[0]).finger).toBeNull()
      expect(menuBeat(READ.read[0] + 0.1).finger).not.toBeNull()
    })
    and('手指兩頁都看過，一直在紙上', () => {
      const xs: number[] = []
      for (let t = READ.read[0]; t <= READ.read[1]; t += 0.05) { const f = menuBeat(t).finger!; xs.push(f[0]); expect(f[0]).toBeGreaterThan(0.05); expect(f[0]).toBeLessThan(0.95); expect(f[1]).toBeGreaterThan(0.1); expect(f[1]).toBeLessThan(0.9) }
      expect(Math.min(...xs)).toBeLessThan(0.4)
      expect(Math.max(...xs)).toBeGreaterThan(0.6)
    })
    and('手指不會一下跳很遠', () => {
      let was = menuBeat(READ.read[0]).finger!
      for (let t = READ.read[0] + 0.05; t <= READ.read[1]; t += 0.05) { const f = menuBeat(t).finger!; expect(Math.hypot(f[0] - was[0], f[1] - was[1])).toBeLessThan(0.12); was = f }
    })
    and('點完才闔上，闔好才收進抽屜，抽屜先拉開、收好才推回去', () => {
      expect(READ.told).toBeGreaterThan(READ.read[1])
      expect(READ.shut[0]).toBeGreaterThan(READ.told)
      expect(menuBeat(READ.shut[1]).cover).toBeCloseTo(0)
      expect(READ.pull[0]).toBeGreaterThan(READ.shut[1])
      expect(menuBeat(READ.stow[0])).toMatchObject({ out: 1, stow: 0 })
      expect(menuBeat(READ.stow[1])).toMatchObject({ out: 1, stow: 1 })
      expect(menuBeat(READ.push[1])).toMatchObject({ out: 0, stow: 1 })
    })
    and('手先去拉抽屜，再回來拿菜單，最後推回去', () => {
      expect(menuBeat(READ.pull[1]).hand).toBe('pull')
      expect(menuBeat((READ.stow[0] + READ.stow[1]) / 2).hand).toBe('menu')
      expect(menuBeat(READ.push[0]).hand).toBe('pull')
      expect(menuBeat(READ.over).hand).toBeNull()
    })
  })

  scenario('看到一半菜來了，馬上點完、闔上收起來', ({ given, then, and }) => {
    given('手指還在紙上', () => expect(menuBeat(READ.read[0] + 2).finger).not.toBeNull())
    then('直接跳到闔上那一刻', () => expect(READ.read[0] + 2 + hurried(READ.read[0] + 2)).toBeCloseTo(READ.shut[0]))
    and('已經在收的照原來的速度收完', () => expect(hurried(READ.stow[0])).toBe(0))
  })

  scenario('抽屜裡還留著上一位的菜單，下一位自己拿出來看', ({ given, then, and }) => {
    given('下一位坐下，菜單還在關著的抽屜裡', () => expect(menuBeat(-TAKE_OUT)).toMatchObject({ out: 0, stow: 1, cover: 0 }))
    then('抽屜拉開了，才把菜單拿上桌', () => {
      expect(menuBeat(-2.75)).toMatchObject({ out: 1, stow: 1 })
      expect(menuBeat(-2).stow).toBeGreaterThan(0); expect(menuBeat(-2).stow).toBeLessThan(1)
      expect(menuBeat(-1.2)).toMatchObject({ out: 1, stow: 0 })
      expect(menuBeat(-0.05)).toMatchObject({ out: 0, stow: 0 })
    })
    and('接著翻開看，跟別人拿給他的一樣', () => expect(menuBeat(READ.lift[1]).cover).toBeCloseTo(1))
  })

  scenario('等餐時拿自己抽屜裡那份來翻，一樣算在十二份裡（第 1961 項跟第 1966 項同一個抽屜）', ({ given, when, then, and, but }) => {
    const w: { all: Menu[] } = { all: [] }
    given('3 號座的抽屜裡有一份，5 號座沒有', () => { w.all = newMenus(); const m = takeMenu(w.all, 0, 3)!; layMenu(m, 0); stowMenu(m) })
    then('3 號座的客人有得翻，5 號座沒有', () => { expect(menuKept(w.all, 3)).toBe(true); expect(menuKept(w.all, 5)).toBe(false) })
    when('他拿在手上', () => menuHeld(w.all, 3, true))
    then('抽屜裡就沒有了，那一疊還是十一份，總數沒變', () => { expect(menuAt(w.all, 3)).toBeNull(); expect(onPile(w.all)).toHaveLength(MENUS - 1); expect(w.all).toHaveLength(MENUS) })
    and('外場不會去收他手上這份', () => expect(menusDue(w.all, 3, FETCH_MOST)).toEqual([]))
    when('看完放回去', () => menuHeld(w.all, 3, false))
    then('回到同一個抽屜，等人來收', () => { expect(menuAt(w.all, 3)?.at).toBe('drawer'); expect(menusDue(w.all, 3, FETCH_MOST)).toHaveLength(1) })
    but('外場已經在走過來收的那份，就不再拿', () => { menuAt(w.all, 3)!.by = 0; expect(menuKept(w.all, 3)).toBe(false) })
  })

  scenario('抽屜裡積了幾份，有空的人才去收一趟，從近的開始', ({ given, then, and }) => {
    const w: { all: Menu[] } = { all: [] }
    given('2、5、9 號座的抽屜各有一份', () => { w.all = newMenus(); for (const s of [2, 5, 9]) { const m = takeMenu(w.all, 0, s)!; layMenu(m, 0); stowMenu(m) } })
    then('夠一趟了', () => expect(menusDue(w.all, 0, FETCH_MOST).length).toBeGreaterThanOrEqual(FETCH_FROM))
    and('從 8 號座出發，先收 9 號，再來 5 號、2 號', () => expect(menusDue(w.all, 8, FETCH_MOST).map((m) => m.seat)).toEqual([9, 5, 2]))
    and('有人坐著的座位先不去開他的抽屜', () => { expect(menusDue(w.all, 8, FETCH_MOST, (s) => s !== 9).map((m) => m.seat)).toEqual([5, 2]); expect(menusDue(w.all, 8, FETCH_MOST, () => false)).toEqual([]) })
  })
})
