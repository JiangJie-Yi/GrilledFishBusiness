import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BEG_OFF, BEG_SHARE, BEG_WAIT, EAT_S, FEED_BEAT, FEED_ORDER, FETCH_ORDER, LET_GO, LICK_S, MEOW_GAP, MEOW_GAP_SEEN, STROKES, TAKE_AT, WATCH_MOST,
  begNext, begSpot, begs, beatAt, crouchOf, feedBeat, feedLen, feedOn, feedTalkDue, fishDown, fishLeft, meowGap, plateUp, type BegStage } from '@/game/world/catFeed'
import { catWay, planCatVisit, type CatStreet } from '@/game/world/strayCats'

// (item 1204, the owner's, 2026-12-06: 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** the street as the shop has it (the floor's frame, tests/e2e/_catfeed1204geo.mjs): the door's way 0.42 to 1.66, the front's straight to the
 * building's corners rounded onto the side strips */
const ST: CatStreet = { laneZ: 4.81, curbZ: 4.6, sideX: [-4.76, 2.47], backZ: 2.72, round: 0.2, door: [0.42, 1.66], bins: [-4.51, -3.47], sniffZ: 4.7 }
const ENDS: [number, number] = [ST.sideX[0] + ST.round + 0.1, ST.sideX[1] - ST.round - 0.1]
/** a run of the cat's stages, a step of `dt` s at a time, as the world around it goes (`world(t)`), till it's done or `most` s */
function runCat(world: (t: number, st: BegStage) => { near: boolean; coming: boolean; down: boolean }, most = 200, dt = 0.1) {
  let st: BegStage = 'call', waited = 0, eaten = 0, licked = 0, t = 0, stepT = 0
  const seen: BegStage[] = ['call']
  while (st !== 'done' && t < most) {
    const w = world(t, st)
    if (st === 'call' || st === 'greet') waited += dt
    if (st === 'step') stepT += dt
    if (st === 'eat') eaten += dt / EAT_S
    if (st === 'lick') licked += dt
    const next = begNext(st, { waited, near: w.near, coming: w.coming, down: w.down, stepped: stepT >= 0.5, eaten, licked })
    if (next !== st) seen.push(next)
    st = next
    t += dt
  }
  return { seen, t, waited }
}

feature('貓咪在門口喵喵叫，老闆拿魚去餵（第 1204 項）', () => {
  scenario('老闆有空（收店後在爐前、沒人找他）才會有貓來門口討，大約一半', ({ given, when, then, and }) => {
    given('一個固定的亂數', (w) => { w.r = seeded(1204) })
    when('老闆有空時來了 1000 隻、沒空時也來了 1000 隻', (w) => {
      w.free = Array.from({ length: 1000 }, () => begs(true, w.r())).filter(Boolean).length
      w.busy = Array.from({ length: 1000 }, () => begs(false, w.r())).filter(Boolean).length
    })
    then('老闆沒空（營業中在顧火、在睡、被叫著）時一隻都不會來討', (w) => { expect(w.busy).toBe(0) })
    and('有空時大約一半是來討魚的', (w) => {
      expect(w.free / 1000).toBeGreaterThan(BEG_SHARE - 0.06)
      expect(w.free / 1000).toBeLessThan(BEG_SHARE + 0.06)
    })
  })

  scenario('討魚的貓坐在門邊、不擋門口的路；老闆蹲在牠靠門那邊，魚放在兩個中間', ({ given, then, and }) => {
    given('從兩邊來的貓各試幾個位置', (w) => {
      w.spots = [0, 1].flatMap((side) => [0, 0.5, 1].map((r) => ({ side, ...begSpot(ST.door, ST.laneZ, side as 0 | 1, r, ENDS) })))
    })
    then('貓都坐在門口那條路外面，在路緣石外那條泥土路的中線上', (w) => {
      for (const s of w.spots) {
        expect(s.cat.x < ST.door[0] || s.cat.x > ST.door[1]).toBe(true)
        expect(s.cat.z).toBe(ST.laneZ)
      }
      // (on the bins' side, all of its spot's way off the door's way; on the door's far side, short of the building's corner)
      for (const s of w.spots.filter((q: { side: number }) => q.side === 0)) expect(ST.door[0] - s.cat.x).toBeGreaterThanOrEqual(BEG_OFF[0] - 1e-9)
      for (const s of w.spots.filter((q: { side: number }) => q.side === 1)) expect(s.cat.x).toBeLessThanOrEqual(ENDS[1] + 1e-9)
    })
    and('老闆站的地方在貓與門口之間，魚在老闆與貓之間', (w) => {
      for (const s of w.spots) {
        const toDoor = s.side === 0 ? 1 : -1
        expect((s.stand.x - s.cat.x) * toDoor).toBeGreaterThan(0)
        expect((s.fish.x - s.cat.x) * toDoor).toBeGreaterThan(0)
        expect((s.stand.x - s.fish.x) * toDoor).toBeGreaterThan(0)
      }
    })
  })

  scenario('來討魚的貓走到自己那一側的門邊就停下來叫', ({ given, when, then, and }) => {
    given('一個固定的亂數', (w) => { w.r = seeded(41204) })
    when('排 40 隻來討魚的貓', (w) => { w.visits = Array.from({ length: 40 }, () => planCatVisit(w.r, ST, true)) })
    then('每一隻都只停一次，就是在門邊討魚', (w) => {
      for (const v of w.visits) {
        expect(v.beg).toBe(true)
        expect(v.stops.length).toBe(1)
        expect(v.stops[0].kind).toBe('beg')
        expect(v.stops[0].secs).toBe(BEG_WAIT)
      }
    })
    and('停的地方在牠來的那一側，路線在那裡停一次', (w) => {
      for (const v of w.visits) {
        const x = v.stops[0].x
        if (v.from === 0) expect(x).toBeLessThan(ST.door[0])
        else expect(x).toBeGreaterThan(ST.door[1])
        const way = catWay(v, ST)
        expect(way.stopAt.length).toBe(1)
      }
    })
  })

  scenario('牠每隔幾秒叫一聲，看到老闆出來叫得更急', ({ then, and }) => {
    then('坐著等時，兩聲之間 2.6 到 4.8 秒', () => {
      for (const r of [0, 0.3, 0.7, 1]) {
        expect(meowGap(false, r)).toBeGreaterThanOrEqual(MEOW_GAP[0])
        expect(meowGap(false, r)).toBeLessThanOrEqual(MEOW_GAP[1])
      }
    })
    and('看到老闆出來時，兩聲之間比較短', () => {
      for (const r of [0, 0.5, 1]) expect(meowGap(true, r)).toBeLessThan(meowGap(false, r))
      expect(meowGap(true, 1)).toBeLessThanOrEqual(MEOW_GAP_SEEN[1])
    })
  })

  scenario('老闆出去：蹲下、把盤子放下、等牠過來、摸頭三下、看牠吃、收盤子、再站起來', ({ then, and }) => {
    then('拍子照這個順序', () => {
      const seen: string[] = []
      for (let t = 0; t < feedLen(); t += 0.05) { const b = feedBeat(t).beat; if (seen[seen.length - 1] !== b) seen.push(b) }
      expect(seen).toEqual([...FEED_ORDER])
    })
    and('先蹲下、最後站起來，中間一直蹲著', () => {
      expect(crouchOf(0)).toBe(0)
      expect(crouchOf(beatAt('put'))).toBeCloseTo(1, 5)
      expect(crouchOf(beatAt('pet') + 1)).toBe(1)
      expect(crouchOf(feedLen())).toBe(0)
    })
    and('盤子是放下的那一拍途中才離手，之前一直在手上', () => {
      expect(fishDown(beatAt('put') + 0.1)).toBe(false)
      expect(fishDown(beatAt('put') + LET_GO * 0.9 + 0.01)).toBe(true)
      expect(fishDown(beatAt('kneel'))).toBe(false)
    })
    and('不算等牠吃完的時間，整趟在外面不到 9 秒，摸頭有三下', () => {
      expect(feedLen()).toBeLessThan(9)
      expect(STROKES).toBe(3)
    })
  })

  // (item 1225, the owner's 「超怪，盤子都沒有」)
  scenario('魚放在盤子上；老闆等牠吃完才收盤子，收了才站起來（第 1225 項）', ({ given, when, then, and }) => {
    given('老闆蹲著看牠吃', (w) => { w.t = beatAt('watch') })
    when('牠還沒吃完，過了 10 秒', (w) => { for (let i = 0; i < 100; i++) w.t = feedOn(w.t, 0.1, false) })
    then('他一直停在看牠吃的最後，不會去收盤子', (w) => {
      expect(w.t).toBeCloseTo(beatAt('take'), 6)
      expect(feedBeat(w.t)).toEqual({ beat: 'take', k: 0 })
      expect(plateUp(w.t)).toBe(false)
    })
    and('牠吃完了，他才往下：收盤子、站起來', (w) => {
      let t = w.t
      const seen: string[] = []
      while (t < feedLen()) { const b = feedBeat(t).beat; if (seen[seen.length - 1] !== b) seen.push(b); t = feedOn(t, 0.05, true) }
      expect(seen).toEqual(['take', 'rise'])
    })
    and('盤子是收的那一拍途中才回到手上，站起來的時候已經拿著', () => {
      expect(plateUp(beatAt('take') + 0.1)).toBe(false)
      expect(plateUp(beatAt('take') + TAKE_AT * FEED_BEAT.take + 0.01)).toBe(true)
      expect(plateUp(beatAt('rise'))).toBe(true)
      expect(TAKE_AT * FEED_BEAT.take).toBeLessThan(FEED_BEAT.take)
    })
    and('放下之前、收回之前，盤子不會同時在手上又在地上', () => {
      for (let t = 0; t < feedLen(); t += 0.05) expect(fishDown(t) && t < beatAt('take') && plateUp(t)).toBe(false)
    })
    and('等再久也有個限度，而且比牠吃完要的時間長', () => {
      expect(WATCH_MOST).toBeGreaterThan(EAT_S)
    })
  })

  scenario('被叫回去來不及收的盤子留在原地，有空時他再出去收（第 1225 項）', ({ then, and }) => {
    then('出去收盤子：蹲下、收、站起來', () => {
      const seen: string[] = []
      for (let t = 0; t < feedLen(FETCH_ORDER); t += 0.05) { const b = feedBeat(t, FETCH_ORDER).beat; if (seen[seen.length - 1] !== b) seen.push(b) }
      expect(seen).toEqual([...FETCH_ORDER])
      expect(FETCH_ORDER).toEqual(['kneel', 'take', 'rise'])
    })
    and('先蹲下、最後站起來；不用等，一下就好', () => {
      expect(crouchOf(0, FETCH_ORDER)).toBe(0)
      expect(crouchOf(beatAt('take', FETCH_ORDER), FETCH_ORDER)).toBeCloseTo(1, 5)
      expect(crouchOf(feedLen(FETCH_ORDER), FETCH_ORDER)).toBe(0)
      expect(feedOn(beatAt('take', FETCH_ORDER), 0.1, false, FETCH_ORDER)).toBeCloseTo(beatAt('take', FETCH_ORDER) + 0.1, 6)
      expect(feedLen(FETCH_ORDER)).toBeLessThan(3)
    })
  })

  scenario('魚放下以後貓才起來吃，吃完舔乾淨才走', ({ when, then, and }) => {
    when('老闆 20 秒後出現、22 秒把魚放下', (w) => {
      w.run = runCat((t) => ({ near: t >= 20, coming: t >= 12, down: t >= 22 }))
    })
    then('牠依序：叫、迎上去、走到魚前、吃、舔，最後才走', (w) => {
      expect(w.run.seen).toEqual(['call', 'greet', 'step', 'eat', 'lick', 'done'])
    })
    and('從魚放下到走掉，吃加舔的時間都有', (w) => {
      expect(w.run.t).toBeGreaterThan(22 + EAT_S + LICK_S)
    })
    and('魚吃到哪裡剩多少：一開始整條，吃完沒有', () => {
      expect(fishLeft(0)).toBe(1)
      expect(fishLeft(0.5)).toBeCloseTo(0.5)
      expect(fishLeft(1.2)).toBe(0)
    })
  })

  scenario('一直沒人出來，叫一陣子就不等了；老闆在路上時牠會繼續等', ({ when, then, and }) => {
    when('老闆一直沒空', (w) => { w.none = runCat(() => ({ near: false, coming: false, down: false })) })
    then('叫了 75 秒左右就走', (w) => {
      expect(w.none.seen).toEqual(['call', 'done'])
      expect(w.none.waited).toBeGreaterThanOrEqual(BEG_WAIT)
      expect(w.none.waited).toBeLessThan(BEG_WAIT + 0.5)
    })
    and('老闆在 70 秒時出發（走過來要一段時間），牠就繼續等到魚放下', () => {
      const r = runCat((t) => ({ near: t >= 84, coming: t >= 70, down: t >= 86 }))
      expect(r.seen).toEqual(['call', 'greet', 'step', 'eat', 'lick', 'done'])
    })
  })
  // (items 1226, 1306, the owner's, 2026-12-06/07: 「老闆也沒講甚麼話，不夠生動」「老闆會說貓咪好可愛之類的話，然後冒愛心」)
  scenario('老闆在外面整段都有話：放盤子、摸牠（說好可愛）、看牠吃、起身走，各一句（第 1226、1306 項）', ({ given, then, and }) => {
    given('照他的節奏一路走，牠照常吃', (w) => {
      w.said = []
      let n = 0
      for (let t = 0; t <= feedLen() + 0.05; t += 0.05) {
        const eaten = Math.max(0, Math.min(1, (t - (beatAt('wait') + 0.4)) / EAT_S))
        const d = feedTalkDue(t, n, eaten)
        if (d) { n = d.said; w.said.push({ kind: d.kind, t }) }
      }
    })
    then('依序說了放盤子、摸牠、看牠吃、起身走四句，每句一次', (w) => { expect(w.said.map((s: { kind: string }) => s.kind)).toEqual(['put', 'pet', 'watch', 'bye']) })
    and('摸牠的那一句在第一下摸的時候', (w) => {
      const p = w.said.find((s: { kind: string }) => s.kind === 'pet')
      expect(p.t).toBeGreaterThanOrEqual(beatAt('pet'))
      expect(p.t).toBeLessThan(beatAt('pet') + FEED_BEAT.pet / STROKES)
    })
    and('兩句之間至少隔一秒，不會一句蓋過一句', (w) => { for (let i = 1; i < w.said.length; i++) expect(w.said[i].t - w.said[i - 1].t).toBeGreaterThanOrEqual(1) })
  })
  scenario('跳過的幾句不補說；只出去收盤子時不說這些（第 1226、1306 項）', ({ then, and }) => {
    then('一下跳到要站起來，只說起身走那一句', () => { expect(feedTalkDue(beatAt('rise') + 0.1, 0, 0)).toEqual({ kind: 'bye', said: 4 }) })
    and('盤子還沒放下之前什麼都不說', () => { expect(feedTalkDue(beatAt('put'), 0, 0)).toBeNull() })
    and('只出去收盤子時不說', () => { expect(feedTalkDue(feedLen(FETCH_ORDER), 0, 0, FETCH_ORDER)).toBeNull() })
  })
})
