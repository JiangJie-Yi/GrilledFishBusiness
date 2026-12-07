import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { barReady, layJob, papersToLay, prepStart, wipeJob, type BarRound } from '@/game/service/barPrep'
import { CLOTH_BEAT, CLOTH_S, CLOTH_SLOTS, clothOnRail, clothPick, clothReach } from '@/game/service/barCloth'

// (items 1273, 1291, the owner's 「抹布都從紅框這個區域拿」 and 「在擦桌子時，不必拿餐墊紙」) The getting ready as the floor's servers go about
// it, a step of 0.05 s at a time: a bar of places one unit apart, each server's place by their end of it, the sink's rail RAIL along from
// place 0 in the kitchen; walking a unit a second; at the rail CLOTH_S to take the cloth off or hang it up; wiping a place 2.45 s, laying
// 1.75 s (game/service/barPaper's beats)
const RAIL = -3
type Hold = 'none' | 'cloth' | 'papers'
type Stage = 'idle' | 'toRail' | 'take' | 'wipeGo' | 'wipe' | 'backRail' | 'hang' | 'home' | 'layGo' | 'lay' | 'back'
type Event = { t: number; who: number; kind: 'take' | 'wipe' | 'hang' | 'lay'; seat: number; hold: Hold }
type Who = { home: number; from: number; at: number; stage: Stage; left: number; seat: number; hold: Hold; papers: number; slot: number }

function prep(seats: number, who: { home: number; from?: number }[], down: number[] = []) {
  const away = new Set<number>(), wiped = new Set<number>()
  for (let s = 0; s < seats; s++) if (!down.includes(s)) away.add(s)
  const ws: Who[] = who.map((w) => ({ home: w.home, from: w.from ?? 0, at: w.home, stage: 'idle', left: 0, seat: -1, hold: 'none', papers: 0, slot: -1 }))
  const onRail = Array.from({ length: CLOTH_SLOTS }, () => true)
  const ev: Event[] = [], clash: string[] = []
  let me = 0
  const r: BarRound = { seats, away, wiped, claimed: (s) => ws.some((w, i) => i !== me && w.seat === s), far: (s) => Math.abs(ws[me].at - s) }
  const walkTo = (w: Who, to: number, stage: Stage) => { w.left = Math.abs(w.at - to); w.at = to; w.stage = stage }
  for (let t = 0; t < 900; t += 0.05) {
    ws.forEach((w, i) => {
      me = i
      if (t < w.from) return
      if (w.stage === 'idle') {
        const s = prepStart(r)
        if (s === 'cloth') walkTo(w, RAIL, 'toRail')
        else if (s === 'papers') {
          w.hold = 'papers'; w.papers = papersToLay(r)
          w.seat = layJob(r)
          walkTo(w, w.seat, 'layGo')
        }
        return
      }
      w.left -= 0.05
      if (w.left > 1e-9) return
      if (w.stage === 'toRail') {
        // (the first one along that's on the rail and no one else is taking)
        w.slot = clothPick((k) => !onRail[k] || ws.some((x, j) => j !== i && x.stage === 'take' && x.slot === k))
        w.stage = 'take'; w.left = CLOTH_S
        return
      }
      if (w.stage === 'backRail') { w.stage = 'hang'; w.left = CLOTH_S; return }
      if (w.stage === 'wipeGo') { w.stage = 'wipe'; w.left = 2.45 + (away.has(w.seat) ? 0 : 1); return }
      if (w.stage === 'layGo') { w.stage = 'lay'; w.left = 1.75; return }
      if (w.stage === 'home' || w.stage === 'back') { w.stage = 'idle'; w.hold = 'none'; return }
      if (w.stage === 'take') {
        if (w.slot >= 0) onRail[w.slot] = false
        w.hold = 'cloth'
        ev.push({ t, who: i, kind: 'take', seat: w.slot, hold: w.hold })
        const n = wipeJob(r)
        if (n >= 0) { w.seat = n; walkTo(w, n, 'wipeGo') } else { w.stage = 'hang'; w.left = CLOTH_S }
        return
      }
      if (w.stage === 'hang') {
        if (w.slot >= 0) onRail[w.slot] = true
        w.slot = -1
        ev.push({ t, who: i, kind: 'hang', seat: -1, hold: w.hold })
        w.hold = 'none'
        walkTo(w, w.home, 'home')
        return
      }
      if (w.stage === 'wipe') {
        away.add(w.seat); wiped.add(w.seat)
        ev.push({ t, who: i, kind: 'wipe', seat: w.seat, hold: w.hold })
        w.seat = -1
        const n = wipeJob(r)
        if (n >= 0) { w.seat = n; walkTo(w, n, 'wipeGo') } else walkTo(w, RAIL, 'backRail')
        return
      }
      if (w.stage === 'lay') {
        away.delete(w.seat); w.papers--
        ev.push({ t, who: i, kind: 'lay', seat: w.seat, hold: w.hold })
        w.seat = -1
        const n = layJob(r)
        if (n >= 0) { w.seat = n; walkTo(w, n, 'layGo') } else walkTo(w, w.home, 'back')
      }
    })
    const on = ws.filter((w) => w.seat >= 0).map((w) => w.seat)
    if (new Set(on).size !== on.length) clash.push(`${t.toFixed(2)}: ${on.join(',')}`)
  }
  return { r, away, wiped, ev, clash, onRail, ws }
}
const of = (ev: Event[], kind: Event['kind']) => ev.filter((e) => e.kind === kind)

feature('開店前擦吧台：抹布從水槽櫃側面的橫桿拿、擦的時候手上只拿抹布，擦完掛回去再拿紙去鋪', () => {
  scenario('外場要開始準備時，還有沒擦的位置，先去橫桿拿抹布（不帶紙）', ({ given, when, then }) => {
    given('吧台 8 個位置的紙昨晚都收了、都還沒擦', (w) => {
      w.r = { seats: 8, away: new Set([0, 1, 2, 3, 4, 5, 6, 7]), wiped: new Set<number>(), claimed: () => false, far: (s: number) => s } as BarRound
    })
    when('外場在自己的位置看下一步', (w) => { w.next = prepStart(w.r) })
    then('是去拿抹布', (w) => { expect(w.next).toBe('cloth') })
  })

  scenario('一位外場：拿抹布、一路擦完、掛回去，再拿紙一路鋪完', ({ when, then, and }) => {
    when('只有一位外場，從吧台這頭的位置開始', (w) => { w.p = prep(8, [{ home: -1 }]) })
    then('8 個位置都擦過、都鋪了新紙，吧台準備好了', (w) => {
      expect(w.p.wiped.size).toBe(8)
      expect(barReady(w.p.r)).toBe(true)
    })
    and('擦的時候手上只有抹布，鋪的時候手上只有紙', (w) => {
      expect(of(w.p.ev, 'wipe').every((e: Event) => e.hold === 'cloth')).toBe(true)
      expect(of(w.p.ev, 'lay').every((e: Event) => e.hold === 'papers')).toBe(true)
    })
    and('抹布只拿一次、掛回一次：先拿，8 個都擦完才掛回去，掛回去以後才開始鋪', (w) => {
      const take = of(w.p.ev, 'take'), hang = of(w.p.ev, 'hang'), wipe = of(w.p.ev, 'wipe'), lay = of(w.p.ev, 'lay')
      expect(take.length).toBe(1)
      expect(hang.length).toBe(1)
      expect(take[0].t).toBeLessThan(Math.min(...wipe.map((e: Event) => e.t)))
      expect(hang[0].t).toBeGreaterThan(Math.max(...wipe.map((e: Event) => e.t)))
      expect(Math.min(...lay.map((e: Event) => e.t))).toBeGreaterThan(hang[0].t)
    })
    and('抹布最後掛在橫桿上', (w) => { expect(w.p.onRail.every(Boolean)).toBe(true) })
  })

  scenario('兩位外場一起：各拿自己的抹布，擦過的位置才鋪紙，沒人同時在同一個位置', ({ when, then, and }) => {
    when('兩位外場，一位在吧台這頭、一位在另一頭，晚 6 秒進來', (w) => { w.p = prep(8, [{ home: -1 }, { home: 8, from: 6 }]) })
    then('吧台準備好了', (w) => { expect(barReady(w.p.r)).toBe(true) })
    and('兩人各拿一次抹布、各掛回一次，兩條抹布最後都在橫桿上', (w) => {
      for (const who of [0, 1]) {
        expect(of(w.p.ev, 'take').filter((e: Event) => e.who === who).length).toBe(1)
        expect(of(w.p.ev, 'hang').filter((e: Event) => e.who === who).length).toBe(1)
      }
      expect(w.p.onRail).toEqual([true, true])
    })
    and('每個位置都是先擦過，才鋪紙', (w) => {
      for (const e of of(w.p.ev, 'lay')) {
        const wiped = of(w.p.ev, 'wipe').find((x: Event) => x.seat === e.seat)
        expect(wiped && wiped.t < e.t).toBe(true)
      }
    })
    and('擦的時候手上只有抹布，鋪的時候手上只有紙', (w) => {
      expect(of(w.p.ev, 'wipe').every((e: Event) => e.hold === 'cloth')).toBe(true)
      expect(of(w.p.ev, 'lay').every((e: Event) => e.hold === 'papers')).toBe(true)
    })
    and('沒有兩個人同時在同一個位置', (w) => { expect(w.p.clash).toEqual([]) })
  })

  scenario('兩位外場同時要開始：各拿一條不同的抹布', ({ when, then, and }) => {
    when('兩位外場同一刻開始，都在吧台這頭', (w) => { w.p = prep(8, [{ home: -1 }, { home: -1 }]) })
    then('吧台準備好了，兩條抹布最後都在橫桿上', (w) => {
      expect(barReady(w.p.r)).toBe(true)
      expect(w.p.onRail).toEqual([true, true])
    })
    and('兩人拿的不是同一條（同一條不會被拿兩次）', (w) => {
      const takes = of(w.p.ev, 'take')
      expect(takes.length).toBe(2)
      expect(new Set(takes.map((e: Event) => e.seat)).size).toBe(2)
    })
  })

  scenario('拿著抹布的人只找還沒擦的位置，拿著紙的人只找擦過還沒鋪的位置', ({ given, then, and }) => {
    given('位置 0、1 擦過還沒鋪，位置 2、3 還沒擦', (w) => {
      w.r = { seats: 4, away: new Set([0, 1, 2, 3]), wiped: new Set([0, 1]), claimed: () => false, far: (s: number) => s } as BarRound
    })
    then('拿著抹布的人下一個去擦位置 2', (w) => { expect(wipeJob(w.r)).toBe(2) })
    and('拿著紙的人下一個去鋪位置 0（還沒擦的 2、3 不鋪）', (w) => { expect(layJob(w.r)).toBe(0) })
    and('位置 2、3 都有人在擦時，拿著抹布的人就去把抹布掛回去', (w) => {
      const r = { ...w.r, claimed: (s: number) => s >= 2 }
      expect(wipeJob(r)).toBe(-1)
      expect(prepStart(r)).toBe('papers')
    })
    and('都擦了、都鋪了，就沒事做', (w) => {
      const r = { ...w.r, away: new Set<number>(), wiped: new Set([0, 1, 2, 3]) }
      expect(prepStart(r)).toBeNull()
    })
  })

  scenario('在橫桿那裡：手伸過去，抓住那一刻抹布離開橫桿；掛回去時，放手那一刻抹布回到橫桿', ({ then, and }) => {
    then('拿：一開始抹布在橫桿上、手在胸前，手伸到橫桿時還在，抓住以後就不在了', () => {
      expect(clothOnRail(0, false)).toBe(true)
      expect(clothReach(0)).toBe(0)
      expect(clothReach(CLOTH_BEAT.reach)).toBe(1)
      expect(clothOnRail(CLOTH_BEAT.reach, false)).toBe(true)
      expect(clothOnRail(CLOTH_BEAT.reach + CLOTH_BEAT.hold, false)).toBe(false)
      expect(clothReach(CLOTH_S)).toBe(0)
    })
    and('掛：手拿著抹布伸到橫桿，放手以後抹布就在橫桿上', () => {
      expect(clothOnRail(0, true)).toBe(false)
      expect(clothOnRail(CLOTH_BEAT.reach, true)).toBe(false)
      expect(clothOnRail(CLOTH_BEAT.reach + CLOTH_BEAT.hold, true)).toBe(true)
      expect(clothOnRail(CLOTH_S, true)).toBe(true)
    })
    and('拿最靠近站的那一頭、還在橫桿上、沒人在拿的那條；都不在就沒得拿', () => {
      expect(clothPick(() => false)).toBe(0)
      expect(clothPick((k) => k === 0)).toBe(1)
      expect(clothPick(() => true)).toBe(-1)
      expect(CLOTH_SLOTS).toBe(2)
    })
  })
})
