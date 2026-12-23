import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { clearOf, looseOn, type Loose, type LooseAt } from '@/game/service/clearedTray'
import { OBON_IN, clearLay } from '@/game/service/obon'
import { offPlate, type PlateKind } from '@/game/service/plateSize'
import { SETTING_R } from '@/game/service/placeSetting'

const KINDS: PlateKind[] = ['wide', 'long', 'round', 'mame']
/** what one customer leaves by their plate: a beer's bottle, its glass, a paper cup of water, a ball of paper (dining/drinkKinds, guestbar/
 * paperBall); the `of`th place cleared */
const leaves = (of: number): Loose[] => [{ r: 0.034, of }, { r: 0.03, of }, { r: 0.029, of }, { r: 0.034, of, soft: true, into: [] }]
/** (item 1842) closing up, the places' soy dishes in a pile, each with its rest in it */
const pile: Loose = { r: SETTING_R.soy, of: 0 }
/** every round of so many plates, the biggest at the bottom, that goes on the tray at all, with bowls and without */
const rounds = (n: number) => {
  const all: PlateKind[][] = [[]]
  for (let k = 0; k < n; k++) for (const l of all.splice(0)) for (const kind of KINDS) if (!l.length || KINDS.indexOf(kind) >= KINDS.indexOf(l[l.length - 1])) all.push([...l, kind])
  return all.flatMap((kinds) => [false, true].filter((bowls) => clearLay(kinds, bowls)).map((bowls) => ({ kinds, bowls })))
}
/** how far two of them standing on the same thing are into each other (0: clear), leaving out the balls of paper */
const worst = (loose: Loose[], at: LooseAt[], soft = false) => {
  let deep = 0
  loose.forEach((a, i) => loose.forEach((b, j) => { if (j > i && at[i].on === at[j].on && (soft || (!a.soft && !b.soft))) deep = Math.max(deep, a.r + b.r - Math.hypot(at[i].s - at[j].s, at[i].fw - at[j].fw)) }))
  return deep
}

feature('收桌時，瓶子、杯子、紙杯和紙團在托盤上各有各的位置（第 1831 項：以前每一樣在盤子上只有一個位置，兩位客人的瓶子疊在一起）', () => {
  scenario('收一位客人的', ({ given, then, and }) => {
    given('四種盤子，有沒有碗都算', (w) => { w.rounds = rounds(1).map((r) => ({ ...r, loose: leaves(0), at: looseOn(r.kinds, r.bowls, leaves(0)) })); expect(w.rounds.length).toBeGreaterThan(6) })
    then('全都站得下，誰也不碰誰', (w) => { for (const r of w.rounds) expect(worst(r.loose, r.at, true), r.kinds.join()).toBeLessThanOrEqual(0) })
    and('站在托盤上的都在托盤的邊裡面，也不壓到盤子', (w) => {
      for (const r of w.rounds) {
        const { first } = clearLay(r.kinds, r.bowls)!
        r.at.forEach((a: LooseAt, i: number) => {
          if (a.on !== 'tray') return
          expect(OBON_IN.w / 2 - Math.abs(a.s) - r.loose[i].r).toBeGreaterThan(0)
          expect(OBON_IN.d / 2 - Math.abs(a.fw) - r.loose[i].r).toBeGreaterThan(0)
          expect(offPlate(r.kinds[0], a.s - first.s, first.fw - a.fw) - r.loose[i].r, r.kinds.join()).toBeGreaterThan(0)
        })
      }
    })
    and('放在盤子上的不伸出盤緣', (w) => {
      for (const r of w.rounds) {
        const { first } = clearLay(r.kinds, r.bowls)!
        r.at.forEach((a: LooseAt, i: number) => { if (typeof a.on === 'number') expect(-offPlate(r.kinds[a.on], a.s - first.s, first.fw - a.fw) - r.loose[i].r, r.kinds.join()).toBeGreaterThan(-0.006) })
      }
    })
  })
  scenario('一輪收兩位、三位的', ({ given, then, and }) => {
    given('每一種疊得上托盤的組合，每位都留一個瓶子、一個杯子、一個紙杯、一團紙', (w) => {
      w.of = (n: number) => rounds(n).map((r) => { const loose = r.kinds.flatMap((_, i) => leaves(i)); return { ...r, loose, at: looseOn(r.kinds, r.bowls, loose) } })
    })
    then('收兩位：瓶子、杯子之間最多碰到 1 公分出頭（兩個小盤子上留了八樣，又都有碗的時候）', (w) => { for (const r of w.of(2)) expect(worst(r.loose, r.at), r.kinds.join()).toBeLessThan(0.0105) })
    and('收三位：不到 2 公分', (w) => { for (const r of w.of(3)) expect(worst(r.loose, r.at), r.kinds.join()).toBeLessThan(0.02) })
  })
  scenario('收下一位的時候，已經放好的不會自己換位置', ({ given, when, then }) => {
    given('收了第一位的長盤和他的瓶子、杯子', (w) => { w.first = looseOn(['long', 'round'], true, leaves(0)) })
    when('再收第二位的', (w) => { w.both = looseOn(['long', 'round'], true, [...leaves(0), ...leaves(1)], w.first) })
    then('第一位的都在原位', (w) => { expect(w.both.slice(0, 4)).toEqual(w.first) })
  })
  scenario('收店時一起收的醬油碟：一個疊一個，筷架放在碟子裡，托盤上也有它們的位置（第 1842 項）', ({ given, then, and }) => {
    given('每一種疊得上托盤的組合，每位都留一個瓶子、一個杯子、一個紙杯、一團紙，再加那疊碟子', (w) => {
      w.of = (n: number) => rounds(n).map((r) => { const loose = [pile, ...r.kinds.flatMap((_, i) => leaves(i))]; return { ...r, loose, at: looseOn(r.kinds, r.bowls, loose) } })
    })
    then('收一位：碟子不碰瓶子、杯子和紙團', (w) => { for (const r of w.of(1)) expect(worst(r.loose, r.at, true), r.kinds.join()).toBeLessThanOrEqual(0) })
    and('收兩位：最多碰到 1 公分；收三位：不到 2 公分', (w) => {
      for (const r of w.of(2)) expect(worst(r.loose, r.at), r.kinds.join()).toBeLessThan(0.0105)
      for (const r of w.of(3)) expect(worst(r.loose, r.at), r.kinds.join()).toBeLessThan(0.02)
    })
    and('站在托盤上的，在托盤的邊裡面，盤子也沒有壓到它', (w) => {
      for (const n of [1, 2, 3]) for (const r of w.of(n)) {
        const a: LooseAt = r.at[0], lay = clearLay(r.kinds, r.bowls)!
        if (a.on !== 'tray') continue
        expect(OBON_IN.w / 2 - Math.abs(a.s) - pile.r).toBeGreaterThan(0)
        expect(OBON_IN.d / 2 - Math.abs(a.fw) - pile.r).toBeGreaterThan(0)
        r.kinds.forEach((kind: PlateKind, i: number) => { const at = i ? lay.rest : lay.first; expect(offPlate(kind, a.s - at.s, at.fw - a.fw) - pile.r, r.kinds.join()).toBeGreaterThan(0) })
      }
    })
  })
  scenario('收店：順路多收一位的盤子，不疊在已經站好的東西上', ({ given, then, but }) => {
    given('托盤上一個長盤，碟子站在角落；另一個托盤上是大拼盤，碟子站在盤子的平面上', (w) => {
      w.long = looseOn(['long'], false, [pile])[0]
      w.wide = looseOn(['wide'], false, [pile])[0]
      expect([w.long.on, w.wide.on]).toEqual(['tray', 0])
    })
    then('長盤上可以再疊一個小盤子', (w) => { expect(clearOf('mame', clearLay(['long', 'mame'], false)!.rest, w.long, pile.r)).toBe(true) })
    but('大拼盤上不行，先送回水槽', (w) => { expect(clearOf('mame', clearLay(['wide', 'mame'], false)!.rest, w.wide, pile.r)).toBe(false) })
  })
})
