import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BEG_END, BEG_OFF, BEG_ROOM, BEG_SHARE, BEG_WAIT, BITE_MOUTH, BITE_PULL, BITE_REACH, BITE_TEAR, BITE_TUG, DOOR_IN, EAT_S, FEED_BEAT, FEED_ORDER, FEED_TALK,
  FETCH_ORDER, LET_GO, LICK_S, MEOW_BOUT, MEOW_GAP, MEOW_GAP_SEEN, MEOW_REST, PLATE_GAP, ROLL_FED, ROLL_FED_MOST, RUB, RUB_SAY, STROKES, TAKE_AT, WATCH_MOST, begNext, begSpot,
  BEG_ALONE, begs, beatAt, boutOf, biteDrawn, biteShown, biteSide, biteU, crouchOf, feedBeat, feedLen, feedOn, feedTalkDue, fishDown, fishLeft, meowGap, plateUp, rubHand, tugOf,
  tuftsClear, type BegStage, type FedRoll } from '@/game/world/catFeed'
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
/** the front's straight, its corners rounded onto the side strips (strayCats' planCatVisit gives begSpot these) */
const ENDS: [number, number] = [ST.sideX[0] + ST.round, ST.sideX[1] - ST.round]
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
      for (const s of w.spots.filter((q: { side: number }) => q.side === 1)) expect(s.cat.x).toBeLessThanOrEqual(ENDS[1] - BEG_END + 1e-9)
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

  // (item 1465, the owner's, 2026-12-11: 「沒見貓咪卻一直有喵喵叫的聲音」)
  scenario('牠叫兩三聲就靜下來看著門一陣，再叫；看到老闆出來叫得更急', ({ then, and }) => {
    then(`一陣裡兩聲之間 ${MEOW_GAP[0]} 到 ${MEOW_GAP[1]} 秒`, () => {
      for (const r of [0, 0.3, 0.7, 1]) {
        expect(meowGap(false, r, 1)).toBeGreaterThanOrEqual(MEOW_GAP[0])
        expect(meowGap(false, r, 1)).toBeLessThanOrEqual(MEOW_GAP[1])
      }
    })
    and(`一陣叫 ${MEOW_BOUT[0]} 到 ${MEOW_BOUT[1]} 聲，叫完靜 ${MEOW_REST[0]} 到 ${MEOW_REST[1]} 秒`, () => {
      expect([0, 0.4, 0.6, 0.99].map(boutOf)).toEqual([2, 2, 3, 3])
      for (const r of [0, 0.5, 1]) {
        expect(meowGap(false, r, 0)).toBeGreaterThanOrEqual(MEOW_REST[0])
        expect(meowGap(false, r, 0)).toBeLessThanOrEqual(MEOW_REST[1])
      }
    })
    and('看到老闆出來時，兩聲之間比較短，也不停下來', () => {
      for (const r of [0, 0.5, 1]) expect(meowGap(true, r, 0)).toBeLessThan(meowGap(false, r, 1))
      expect(meowGap(true, 1)).toBeLessThanOrEqual(MEOW_GAP_SEEN[1])
    })
    and('一直沒人出來的 75 秒裡，叫的聲數是以前（每 2.6 到 4.8 秒一聲）的一半左右', () => {
      const calls = (gap: (left: number) => number) => {
        let t = 1, n = 0, left = 0
        while (t < BEG_WAIT) { if (left <= 0) left = boutOf(0.5); n++; left--; t += gap(left) }
        return n
      }
      const before = calls(() => 2.6 + 0.5 * (4.8 - 2.6)), now = calls((left) => meowGap(false, 0.5, left))
      expect(before).toBeGreaterThanOrEqual(19)
      expect(now).toBeLessThanOrEqual(Math.ceil(before / 2))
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
    and('不算等牠吃完的時間，整趟在外面不到 9 秒（第 1367 項：牠翻肚給他摸的話再多 5 秒內），摸頭有三下', () => {
      expect(feedLen() - FEED_BEAT.rub).toBeLessThan(9)
      expect(FEED_BEAT.rub).toBeLessThanOrEqual(5)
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
      while (t < feedLen()) { t = feedOn(t, 0.05, true); const b = feedBeat(t).beat; if (seen[seen.length - 1] !== b) seen.push(b) }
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
    and(`老闆出不來（店開著、他在烤爐或躺著），叫 ${BEG_ALONE} 秒左右就走，不叫滿 ${BEG_WAIT} 秒`, () => {
      expect(begNext('call', { waited: BEG_ALONE - 0.1, near: false, coming: false, down: false, stepped: false, eaten: 0, licked: 0, free: false })).toBe('call')
      expect(begNext('call', { waited: BEG_ALONE, near: false, coming: false, down: false, stepped: false, eaten: 0, licked: 0, free: false })).toBe('done')
      expect(begNext('call', { waited: BEG_ALONE, near: false, coming: false, down: false, stepped: false, eaten: 0, licked: 0, free: true })).toBe('call')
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
    then('一下跳到要站起來，只說起身走那一句', () => { expect(feedTalkDue(beatAt('rise') + 0.1, 0, 0)).toEqual({ kind: 'bye', said: FEED_TALK.length }) })
    and('盤子還沒放下之前什麼都不說', () => { expect(feedTalkDue(beatAt('put'), 0, 0)).toBeNull() })
    and('只出去收盤子時不說', () => { expect(feedTalkDue(feedLen(FETCH_ORDER), 0, 0, FETCH_ORDER)).toBeNull() })
  })
})

// (item 1292, the owner's 2026-12-07 「魚好像被吸過去一樣，然後花草穿過盤子?」)
feature('餵貓的盤子放在空地上，貓一口一口吃（第 1292 項）', () => {
  /** the plate's rim (the floor's units: catPlate's PLATE_R_W 0.19 over the floor's scale 2) */
  const R = 0.095
  type Spot = ReturnType<typeof begSpot> & { side: 0 | 1; usual: ReturnType<typeof begSpot> }
  scenario('門邊的花草擋到原本放盤子的地方，就挪到旁邊沒有草的地上；貓還在自己那一側，老闆不擋門口', ({ given, when, then, and }) => {
    given('路緣石邊一叢叢的花草（各自的根與葉子冒出地面的範圍），有幾叢正好在兩邊原本放盤子的地方', (w) => {
      w.tufts = [{ x: 0.02, z: 4.72, r: 0.025 }, { x: 0.1, z: 4.74, r: 0.02 }, { x: -0.45, z: 4.7, r: 0.025 }, { x: 1.88, z: 4.72, r: 0.025 }]
      w.clear = (x: number) => tuftsClear(w.tufts, x, ST.laneZ, R)
    })
    when('兩邊的貓各試幾個位置', (w) => {
      w.spots = ([0, 1] as const).flatMap((side) => [0, 0.5, 1].map((r): Spot => ({ side, usual: begSpot(ST.door, ST.laneZ, side, r, ENDS),
        ...begSpot(ST.door, ST.laneZ, side, r, ENDS, w.clear) })))
    })
    then('原本的位置都被草擋到', (w) => { for (const s of w.spots as Spot[]) expect(tuftsClear(w.tufts, s.usual.fish.x, s.usual.fish.z, R)).toBe(false) })
    and('挪過以後，盤緣離每一叢草都有距離', (w) => { for (const s of w.spots as Spot[]) expect(tuftsClear(w.tufts, s.fish.x, s.fish.z, R)).toBe(true) })
    and('貓還是坐在自己那一側、門口的路外面、正面那段路上，離原本的位置不超過 BEG_ROOM', (w) => {
      for (const s of w.spots as Spot[]) {
        if (s.side === 0) expect(ST.door[0] - s.cat.x).toBeGreaterThanOrEqual(BEG_OFF[0] - 1e-9)
        else expect(s.cat.x).toBeGreaterThan(ST.door[1])
        expect(s.cat.x).toBeGreaterThanOrEqual(ENDS[0] - 1e-9)
        expect(s.cat.x).toBeLessThanOrEqual(ENDS[1] + 1e-9)
        expect(Math.abs(s.cat.x - s.usual.cat.x)).toBeLessThanOrEqual(BEG_ROOM + 1e-9)
        expect(s.cat.z).toBe(ST.laneZ)
      }
    })
    and('盤子離貓在 PLATE_GAP 之內；順序還是貓、盤子、老闆，老闆最多站進門口的路 DOOR_IN', (w) => {
      for (const s of w.spots as Spot[]) {
        const toDoor = s.side === 0 ? 1 : -1, edge = s.side === 0 ? ST.door[0] : ST.door[1]
        expect(Math.abs(s.fish.x - s.cat.x)).toBeGreaterThanOrEqual(PLATE_GAP[0] - 1e-9)
        expect(Math.abs(s.fish.x - s.cat.x)).toBeLessThanOrEqual(PLATE_GAP[1] + 1e-9)
        expect((s.fish.x - s.cat.x) * toDoor).toBeGreaterThan(0)
        expect((s.stand.x - s.fish.x) * toDoor).toBeGreaterThan(0)
        expect((s.stand.x - edge) * toDoor).toBeLessThanOrEqual(DOOR_IN + 1e-9)
      }
    })
  })

  scenario('沒有草擋到就放在原本的地方；附近都找不到空地也照原本的放', ({ then, and }) => {
    then('哪裡都空著：跟原本一樣', () => {
      for (const side of [0, 1] as const) for (const r of [0, 0.5, 1]) {
        const usual = begSpot(ST.door, ST.laneZ, side, r, ENDS), got = begSpot(ST.door, ST.laneZ, side, r, ENDS, () => true)
        expect(got).toEqual(usual)
      }
    })
    and('哪裡都有草：也跟原本一樣（不會跑到別處去）', () => {
      for (const side of [0, 1] as const) {
        const usual = begSpot(ST.door, ST.laneZ, side, 0.5, ENDS), got = begSpot(ST.door, ST.laneZ, side, 0.5, ENDS, () => false)
        expect(got).toEqual(usual)
      }
    })
  })

  scenario('一口一口吃：低頭咬住、收下巴往後一扯把魚拖過來（咬進嘴裡的那截跟著不見），抬頭撕下來魚才短滿一截；咬住與嚼的時候魚不動', ({ given, then, and }) => {
    given('一條魚分 6 口吃，從開始到吃完每千分之一看一次', (w) => {
      w.n = 6
      w.at = Array.from({ length: 1001 }, (_, i) => i / 1000)
    })
    then('一開始整條、吃完全沒了，中間只會越來越少', (w) => {
      expect(biteShown(0, w.n)).toBe(0)
      expect(biteShown(1, w.n)).toBe(1)
      for (let i = 1; i < w.at.length; i++) expect(biteShown(w.at[i], w.n)).toBeGreaterThanOrEqual(biteShown(w.at[i - 1], w.n) - 1e-12)
    })
    and('每一口在低頭、咬住的時候還是原本的長度；往後扯時只少咬進嘴裡的那截，抬頭撕下來才少滿六分之一，嚼的時候不變', (w) => {
      for (let k = 0; k < w.n; k++) {
        const at = (u: number) => (k + u) / w.n
        for (const u of [0, BITE_REACH / 2, BITE_REACH]) expect(biteShown(at(u), w.n)).toBeCloseTo(k / w.n, 9)
        expect(biteShown(at(BITE_REACH + BITE_TUG * BITE_PULL), w.n)).toBeCloseTo((k + BITE_MOUTH) / w.n, 9)
        expect(biteShown(at(BITE_REACH + BITE_TUG * BITE_TEAR), w.n)).toBeLessThan((k + BITE_MOUTH) / w.n)
        for (const u of [BITE_REACH + BITE_TUG, 0.8, 0.999]) expect(biteShown(at(u), w.n)).toBeCloseTo((k + 1) / w.n, 9)
      }
    })
    and('魚只在扯的時候被拖過來，先拖過來、才撕下來；咬住與嚼的時候不動', (w) => {
      for (const e of w.at) expect(biteDrawn(e, w.n)).toBeGreaterThanOrEqual(biteShown(e, w.n) - 1e-12)
      for (let k = 0; k < w.n; k++) {
        const at = (u: number) => (k + u) / w.n, pulled = at(BITE_REACH + BITE_TUG * BITE_PULL)
        for (const u of [0, BITE_REACH / 2, BITE_REACH]) expect(biteDrawn(at(u), w.n)).toBeCloseTo(k / w.n, 9)
        expect(biteDrawn(pulled, w.n)).toBeCloseTo((k + 1) / w.n, 9)
        expect(biteShown(pulled, w.n)).toBeLessThan((k + 1) / w.n - 0.05)
        for (const u of [BITE_REACH + BITE_TUG, 0.8, 0.999]) expect(biteDrawn(at(u), w.n)).toBeCloseTo((k + 1) / w.n, 9)
      }
    })
    and('拖過來還在嘴外的那截，不比下巴往後收的多（一口的 1 - BITE_MOUTH）：魚頭停在下巴，不會從喉嚨穿出去', (w) => {
      for (const e of w.at) expect((biteDrawn(e, w.n) - biteShown(e, w.n)) * w.n).toBeLessThanOrEqual(1 - BITE_MOUTH + 1e-9)
      const most = Math.max(...w.at.map((e: number) => biteDrawn(e, w.n) - biteShown(e, w.n))) * w.n
      expect(most).toBeGreaterThan(1 - BITE_MOUTH - 0.01)
      expect(tugOf(BITE_REACH)).toBe(0)
    })
    and('每一口頭偏向另一邊嚼', (w) => {
      for (let k = 0; k + 1 < w.n; k++) expect(biteSide((k + 0.5) / w.n, w.n)).toBe(-biteSide((k + 1.5) / w.n, w.n))
    })
    and('最後一口撕下來魚就沒了，但要嚼完（吃的時間 EAT_S 到）才算吃完、開始舔', (w) => {
      const torn = (w.n - 1 + BITE_REACH + BITE_TUG) / w.n, rest = { waited: 0, near: true, coming: true, down: true, stepped: true, licked: 0 }
      expect(biteShown(torn, w.n)).toBeCloseTo(1, 9)
      expect(begNext('eat', { ...rest, eaten: torn })).toBe('eat')
      expect(begNext('eat', { ...rest, eaten: 1 })).toBe('lick')
      expect(biteU(1, w.n)).toBe(1)
    })
  })
  // (item 1367, the owner's, 2026-12-08: 「玩耍或是在地上打滾給老闆摸」)
  scenario('吃完翻肚給老闆摸：他等牠翻過來、伸手摸肚子、說牠好可愛（第 1367 項；第 1851 項起先收盤子，靠過去摸）', ({ given, when, then, and }) => {
    given('牠吃完了，老闆蹲在看牠吃的最後', (w) => { w.t = beatAt('take') })
    when('牠還在翻身（還沒肚子朝上）', (w) => { for (let i = 0; i < 30; i++) w.t = feedOn(w.t, 0.1, true, FEED_ORDER, 'coming') })
    then('他先把中間的盤子收起來，再等牠翻好', (w) => { expect(plateUp(w.t)).toBe(true); expect(w.t).toBeCloseTo(beatAt('rub'), 9) })
    and('牠肚子朝上了，他伸手摸牠肚子，摸完才站起來', (w) => {
      const seen: string[] = []
      let t = w.t
      while (t < feedLen()) { const b = feedBeat(t).beat; if (seen[seen.length - 1] !== b) seen.push(b); t = feedOn(t, 0.05, true, FEED_ORDER, 'belly') }
      expect(seen).toEqual(['rub', 'rise'])
    })
    and('手先伸到肚子上、在上面小圈圈地摸，再收回膝蓋', () => {
      expect(rubHand(0).out).toBe(0)
      expect(rubHand(RUB.reach / FEED_BEAT.rub).out).toBeCloseTo(1, 9)
      expect(rubHand((RUB.reach + RUB.rub / 2) / FEED_BEAT.rub)).toMatchObject({ out: 1, on: true })
      expect(rubHand((RUB.reach + RUB.rub / 2) / FEED_BEAT.rub).round).toBeGreaterThan(0)
      expect(rubHand(1).out).toBeCloseTo(0, 9)
      expect(RUB.reach + RUB.rub + RUB.back).toBeCloseTo(FEED_BEAT.rub, 9)
    })
    and('手放到肚子上之後才說「好可愛」那句，一次；沒摸的話不說', () => {
      expect(RUB_SAY).toBeGreaterThan(RUB.reach)
      expect(feedTalkDue(beatAt('rub') + RUB_SAY + 0.01, 3, 1, FEED_ORDER, true)).toEqual({ kind: 'rub', said: 4 })
      expect(feedTalkDue(beatAt('rub') + RUB_SAY - 0.01, 3, 1, FEED_ORDER, true)).toBeNull()
      expect(feedTalkDue(beatAt('take') + 0.1, 3, 1, FEED_ORDER, false)).toBeNull()
      expect(feedTalkDue(beatAt('rise') + 0.1, 3, 1, FEED_ORDER, false)).toEqual({ kind: 'bye', said: FEED_TALK.length })
    })
  })
  scenario('不翻肚的貓：他照舊直接收盤子；摸到一半牠起來了，也就收手（第 1367 項）', ({ then, and }) => {
    then('牠不翻（或已經起身）：他收了盤子就站起來', () => {
      expect(feedOn(beatAt('rub'), 0.05, true, FEED_ORDER, 'no')).toBeCloseTo(beatAt('rise'), 9)
      // (手已經伸過去：從伸到的地方收回來，不是一下就不見)
      const out = (t: number) => rubHand((t - beatAt('rub')) / FEED_BEAT.rub).out
      expect(feedOn(beatAt('rub') + 2, 0.05, true, FEED_ORDER, 'no')).toBeCloseTo(beatAt('rub') + RUB.reach + RUB.rub, 9)
      const half = beatAt('rub') + RUB.reach / 2
      expect(out(feedOn(half, 0.05, true, FEED_ORDER, 'no'))).toBeCloseTo(out(half), 2)
      expect(feedOn(half, 0.05, true, FEED_ORDER, 'belly', true)).toBeGreaterThan(beatAt('rub') + RUB.reach + RUB.rub)
    })
    and('還沒吃完時不管牠怎樣，他都等', () => {
      for (const r of ['no', 'coming', 'belly'] as FedRoll[]) expect(feedOn(beatAt('take'), 0.1, false, FEED_ORDER, r)).toBeCloseTo(beatAt('take'), 9)
    })
    and('只出去收盤子時沒有這段', () => { expect(FETCH_ORDER).not.toContain('rub') })
    and('大多數吃完會翻肚；翻著等他的時間有上限（他被叫回去了，牠就起來）', () => {
      expect(ROLL_FED).toBeGreaterThan(0.5)
      expect(ROLL_FED).toBeLessThan(1)
      expect(ROLL_FED_MOST).toBeGreaterThan(FEED_BEAT.rub)
    })
    and('牠的步驟：吃完、翻肚（他在的話）、舔毛、走', () => {
      const rest = { waited: 0, near: true, coming: true, down: true, stepped: true, licked: 0 }
      expect(begNext('eat', { ...rest, eaten: 1, rolls: true })).toBe('roll')
      expect(begNext('roll', { ...rest, eaten: 1, rolls: true, rolled: false })).toBe('roll')
      expect(begNext('roll', { ...rest, eaten: 1, rolls: true, rolled: true })).toBe('lick')
      expect(begNext('eat', { ...rest, eaten: 1, rolls: false })).toBe('lick')
    })
  })
})
