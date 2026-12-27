// 住在後院的貓（第 2010 項，店主 2026-12-27：「貓咪不會從側邊出現或消失，然後因為垃圾桶移到後方，所以有6成比例的活動地點都在後院，有時候會翻找廚餘桶，並窩在紙箱內or紙箱回收區。」）
import { expect } from 'vitest'
import type { Rect } from '@/game/world/groundLayout'
import { BARRED, DEN_FLAP, DEN_REST, GO_AT, HOME_NEAR, HOME_SECS, RIM_REACH, RUM, RUM_S, RUM_STAGES, SHY_OFF, YARD_PART, asideAt, awayFrom, denFlap, dryAt, dryPlace, eatSecs, errandTo, fleeTo, goesOut,
  goneBy, headOn, hides, homeMap, homeOn, homeTop, homeWay, homeYield, inTheYard, nextHome, wayBarred,
  rumAt, rumDeep, rumIn, rumLen, rumLid, rumOff, tallyOn, tripSide, underRoof,
  type Errand, type HomeAt, type HomePlace, type HomeMap, type HomeTally, type HomeWay, type HomeYield } from '@/game/world/catHome'
import { RUN_NEAR, catWay, planCatVisit, wayLen, type CatPoint, type CatStreet } from '@/game/world/strayCats'
import { BOX_SPOT, boxStay, boxTurnOff } from '@/game/world/catBox'
import { PAPER, PAPER_PUT, SLAB_Y, YARD_WALL, movedPaper, paperRects, type PaperMove } from '@/game/world/yard'
import { yardStreet, type YardStreet } from '@/game/world/yardCats'
import { isNight } from '@/game/world/clock'
import { PLAY_RUN, leapUp, perchSpots } from '@/game/world/catPlay'
import { feature, scenario } from './bdd'
import { DUMPSTER, METER, backyard } from './backyard.plan'

const rand = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const LIDS = { x1: 0.935, zb: -0.535, zf: 0.63, yb: 1.295, yf: 1.245, t: 0.05, beads: [0.2106, -0.1855], beadHz: 0.03, beadH: 0.012, handleX: 0.4695, handleHx: 0.11,
  handleZ: [0.538, 0.562] as [number, number], handleH: 0.046 }
const ALL: Rect = [-5.039, -7.35, 2.552, 6.216], SIDES = [-4.909, 2.422] as const
/** the front's street as it stands (tests/bdd/stray-cats' SHOP) */
const FRONT: CatStreet = { laneZ: 4.8055, curbZ: 4.5955, sideX: [-4.909, 2.422], backZ: 2.7155, round: 0.2, door: [0.42, 1.657], bins: [-4.509, -3.465], sniffZ: 4.7855 }
const plan = backyard()
const street: YardStreet = yardStreet(plan, { sides: SIDES, all: ALL, meter: METER, lids: LIDS, scale: DUMPSTER.scale, earth: -0.462 })
const map = homeMap(plan, street, -FRONT.backZ)
/** home with the cardboard moved so in the shop's editor (null: it isn't there at all) */
const movedHome = (by: Partial<PaperMove> | null): HomeMap => {
  const m = by && { ...PAPER_PUT, ...by }
  return homeMap(plan, yardStreet(plan, { sides: SIDES, all: ALL, meter: METER, lids: LIDS, scale: DUMPSTER.scale, earth: -0.462, paper: m ?? undefined }), -FRONT.backZ, m)
}
/** a walk's and a jog's pace (guestbar/strayCat's WALK, its trot along the sides) */
const WALK = 0.198, JOG = 0.48
const secsOf = (w: HomeWay) => { const j = w.jogs.reduce((s, [a, b]) => s + b - a, 0); return (wayLen(w.pts) - j) / WALK + j / JOG + w.hops.length * 1.1 }

/** a day of it from noon, thing after thing: how long in the yard and out of it, what it did, how often it was out of sight; `wet` when it rains (the game's minutes) */
function live(seed: number, days: number, wet: (m: number) => boolean = () => false) {
  const rnd = rand(seed), t: HomeTally = { yard: 0, away: 0 }, spent = { yard: 0, away: 0, hid: 0 }, did: Partial<Record<HomePlace, number>> = {}, last: Partial<Record<HomePlace, number>> = {}
  let now = 12 * 60, trip = now, at: HomeAt = { x: map.den.x, z: map.den.deep, on: 'den', face: 1 }, was: HomePlace | null = null
  const end = now + days * 1440, on = (yard: boolean, s: number) => { tallyOn(t, yard, s); spent[yard ? 'yard' : 'away'] += s; now += s }
  while (now < end) {
    const rain = wet(now % 1440)
    const place: HomePlace = goesOut(t, { wet: rain, free: false, since: now - trip }) ? 'front'
      : nextHome(rnd, { day: !isNight(now % 1440), wet: rain, last: was, since: (p) => now - (last[p] ?? -1e9), ok: () => true })
    const e = errandTo(rnd, map, place, tripSide(rnd)), w = homeWay(map, at, e)
    did[place] = (did[place] ?? 0) + 1
    if (place === 'front') {
      // (round the house, a visit there as ever, and back: the sides and the front out of the yard, the lane in it)
      const lane = w.pts.filter((p) => inTheYard(street, p.z)), a = wayLen(lane) / WALK, b = secsOf(w) - a
      const v = planCatVisit(rnd, FRONT), way = catWay(v, FRONT)
      on(true, a); on(false, 2 * b + (wayLen(way.pts) / WALK + v.stops.reduce((s, q) => s + q.secs, 0)))
      trip = now; at = { x: map.sides[e.side!], z: street.front! + 0.1, on: 'ground' }
    } else {
      on(true, secsOf(w) + (place === 'box' ? 14 + boxStay(rnd()) : place === 'rummage' ? rumLen : place === 'lids' ? e.secs + 5 : e.secs))
      if (place === 'den') { const s = DEN_REST[0] + rnd() * (DEN_REST[1] - DEN_REST[0]); spent.hid += s; on(true, s) }
      at = { x: e.x, z: e.z, on: homeOn(map, e.x, e.z), face: 1 }
    }
    last[place] = now; was = place
  }
  return { part: spent.yard / (spent.yard + spent.away), hid: spent.hid / (days * 1440), did }
}

feature('住在後院的貓（第 2010 項）', () => {
  scenario('一天下來大約六成時間在後院，四成在門口與別處', ({ given, then, and }) => {
    let lives: ReturnType<typeof live>[] = []
    given('四十隻貓各過一天，都沒下雨', () => { lives = Array.from({ length: 40 }, (_, i) => live(i + 1, 1)) })
    then('每一天都在五成五到六成五之間', () => {
      for (const l of lives) { expect(l.part).toBeGreaterThan(0.55); expect(l.part).toBeLessThan(0.65) }
    })
    and('平均就是六成', () => { expect(Math.abs(lives.reduce((s, l) => s + l.part, 0) / lives.length - YARD_PART)).toBeLessThan(0.025) })
    and('一天翻一到六次廚餘桶，窩在紙箱或紙板堆上好幾次，也會走去門口三次以上', () => {
      for (const l of lives) {
        expect(l.did.rummage ?? 0).toBeLessThanOrEqual(6)
        expect((l.did.pile ?? 0) + (l.did.box ?? 0)).toBeGreaterThanOrEqual(2)
        expect(l.did.front ?? 0).toBeGreaterThanOrEqual(3)
      }
      const often = lives.reduce((s, l) => s + (l.did.rummage ?? 0), 0) / lives.length
      expect(often).toBeGreaterThan(1); expect(often).toBeLessThan(4.5)
    })
    and('躲在大紙箱裡看不到的時間不到一成', () => { for (const l of lives) expect(l.hid).toBeLessThan(0.1) })
  })

  scenario('下雨時只待在棚子底下淋不到的地方', ({ given, then, and }) => {
    given('雨遮的範圍', () => { expect(dryPlace('pile') && dryPlace('box') && dryPlace('den') && dryPlace('under') && dryPlace('rummage')).toBe(true) })
    then('挑的每一個地方都在棚子底下', () => {
      const rnd = rand(9)
      for (let i = 0; i < 400; i++) {
        const p = nextHome(rnd, { day: i % 2 === 0, wet: true, last: null, since: () => 1e9, ok: () => true })
        expect(dryPlace(p), p).toBe(true)
        const e = errandTo(rnd, map, p)
        if (p !== 'box') expect(underRoof(map, e.x, e.z), `${p} ${e.x} ${e.z}`).toBe(true)
      }
    })
    and('在後院待得夠久了，才會冒雨跑去門口的屋簷或看板下', () => {
      expect(goesOut({ yard: 70, away: 30 }, { wet: false, free: false, since: 99 })).toBe(true)
      expect(goesOut({ yard: 70, away: 30 }, { wet: true, free: false, since: 99 })).toBe(false)
      expect(goesOut({ yard: 85, away: 15 }, { wet: true, free: false, since: 99 })).toBe(true)
      expect(GO_AT.fed).toBeLessThan(GO_AT.usual)
    })
  })

  scenario('走到哪裡都一步接一步，看得到的地方不會憑空出現或消失', ({ given, then, and }) => {
    const places: HomePlace[] = ['pile', 'rummage', 'pile', 'box', 'den', 'under', 'wall', 'drum', 'lids', 'steps', 'slab', 'bins', 'front', 'wall', 'den', 'rummage', 'front', 'pile', 'under', 'den', 'lids', 'pile', 'wall', 'box', 'front', 'den']
    const legs: { e: Errand; w: HomeWay; from: HomeAt }[] = []
    given('連著做二十六件事，每件從上一件停下的地方開始', () => {
      const rnd = rand(4)
      let at: HomeAt = { x: map.den.x, z: map.den.deep, on: 'den', face: 1 }
      for (let k = 0; k < 6; k++) for (const p of places) {
        const e = errandTo(rnd, map, p, (k % 2) as 0 | 1), w = homeWay(map, at, e), l = w.pts[w.pts.length - 1]
        legs.push({ e, w, from: at })
        at = { x: l.x, z: l.z, on: homeOn(map, l.x, l.z), face: k % 2 ? 1 : -1 }
      }
    })
    then('每一段都從牠所在的地方起步，停在要去的地方', () => {
      for (const { e, w, from } of legs) {
        expect(Math.hypot(w.pts[0].x - from.x, w.pts[0].z - from.z)).toBeLessThan(1e-9)
        const l = w.pts[w.pts.length - 1]
        if (e.place !== 'box') expect(Math.hypot(l.x - e.x, l.z - e.z), e.place).toBeLessThan(1e-6)
        expect(w.stop).toBeLessThanOrEqual(wayLen(w.pts) + 1e-9)
      }
    })
    and('不穿過桶子、紙箱、柱子、矮牆與階梯：要上去的先跳', () => {
      const P = paperRects(plan), { dumpster, cart, drum } = plan.boxes, step = plan.steps
      const solid: [string, Rect][] = [['dumpster', dumpster], ['cart', cart], ['drum', drum], ['box', P.box], ...P.posts.map((r) => ['post', r] as [string, Rect]),
        ['steps', [step.x[0], step.edges[step.edges.length - 1], step.x[1], 0]]]
      for (const { e, w } of legs) {
        let s = 0
        for (let i = 1; i < w.pts.length; i++) {
          const a = w.pts[i - 1], b = w.pts[i], n = Math.hypot(b.x - a.x, b.z - a.z)
          for (let d = 0; d <= n; d += 0.01) {
            const x = a.x + ((b.x - a.x) * d) / n, z = a.z + ((b.z - a.z) * d) / n, on = s + d, up = w.hops.some((h) => on >= h.at - 1e-6 && on <= h.to + 1e-6)
            for (const [name, r] of solid) if (!(name === 'drum' && e.place === 'rummage')) expect(-x > r[0] - 0.03 && -x < r[2] + 0.03 && -z > r[1] - 0.03 && -z < r[3] + 0.03, `${e.place} through ${name} at ${x.toFixed(2)},${z.toFixed(2)}`).toBe(false)
            // (up on the stack or the wall only by a hop: its height never changes but in one)
            if (!up && d + 0.01 <= n) {
              const x2 = a.x + ((b.x - a.x) * (d + 0.01)) / n, z2 = a.z + ((b.z - a.z) * (d + 0.01)) / n
              if (!w.hops.some((h) => on + 0.01 >= h.at - 1e-6 && on + 0.01 <= h.to + 1e-6)) expect(homeTop(map, x, z), `${e.place} steps up at ${x.toFixed(2)},${z.toFixed(2)}`).toBe(homeTop(map, x2, z2))
            }
          }
          s += n
        }
        for (const h of w.hops) expect(Math.abs(h.y1 - h.y0)).toBeLessThanOrEqual(YARD_WALL.high + 1e-9)
      }
    })
    and('只有垂著蓋子的大紙箱裡能換一隻', () => { for (const p of [...places, 'bins'] as HomePlace[]) expect(hides(p)).toBe(p === 'den') })
    and('牠在箱子裡的時候，蓋子是闔上的，整隻都在裡面', () => {
      const inside = map.den.mouth - map.den.deep
      expect(denFlap(inside, 1)).toBe(0); expect(denFlap(inside, -1)).toBe(0)
      expect(inside + DEN_FLAP.nose).toBeLessThan(PAPER.den.z[1] - PAPER.den.z[0] - PAPER.den.t)
      expect(inside - DEN_FLAP.rump).toBeGreaterThan(0.1)
    })
  })

  scenario('進出大紙箱是牠把垂著的蓋子頂開，過了就闔回去', ({ given, then, and }) => {
    given('蓋子掛在箱口上緣', () => { expect(DEN_FLAP.len).toBeLessThan(DEN_FLAP.hinge) })
    then('鼻子還沒到不動，進去往裡掀、出來往外掀，掀得夠牠的背過去', () => {
      expect(denFlap(-0.3, 1)).toBe(0); expect(denFlap(0.3, -1)).toBe(0)
      expect(denFlap(0, 1)).toBeGreaterThan(1); expect(denFlap(0, -1)).toBeLessThan(-1)
      expect(DEN_FLAP.hinge - DEN_FLAP.len * Math.cos(DEN_FLAP.open)).toBeGreaterThan(DEN_FLAP.over - 0.002)
    })
    and('尾巴過了就放下', () => { expect(denFlap(0.16, 1)).toBe(0); expect(denFlap(-0.16, -1)).toBe(0) })
  })

  scenario('翻廚餘桶：站上旁邊的紙板堆、頂開蓋子，上半身埋進去翻，屁股翹在外面', ({ given, then, and }) => {
    const e = errandTo(rand(1), map, 'rummage'), at = e.x + rumOff('dig', 0)
    given('廚餘桶旁邊那疊紙板', () => { expect(homeOn(map, e.x, e.z)).toBe('pile') })
    then('搭著桶緣的時候，後腳還踩在紙板上', () => {
      expect(map.rim.x - at).toBeCloseTo(RIM_REACH)
      expect(homeTop(map, at - 0.08, e.z)).toBe(SLAB_Y + PAPER.pile.top)
    })
    and('先站起來、嗅一嗅、鑽進去、埋頭翻、叼出來、跳下來、轉身、吃掉、舔手', () => {
      const seen: string[] = []
      for (let t = 0; t < rumLen; t += 0.05) { const s = rumAt(t).stage; if (seen[seen.length - 1] !== s) seen.push(s) }
      expect(seen).toEqual([...RUM_STAGES])
    })
    and('整段動作一步接一步，位置、身體、蓋子都不會跳一下', () => {
      let was: { off: number; y: number; a: number; b: number; lid: number | null } | null = null
      for (let t = 0; t < rumLen; t += 1 / 60) {
        const s = rumAt(t), i = rumIn(s.stage, s.k), now = { off: rumOff(s.stage, s.k), ...i, lid: rumLid(s.stage, s.k, t) }
        if (was) {
          expect(Math.abs(now.off - was.off)).toBeLessThan(0.012)
          for (const k of ['y', 'a', 'b'] as const) expect(Math.abs(now[k] - was[k])).toBeLessThan(0.08)
          if (now.lid !== null && was.lid !== null) expect(Math.abs(now.lid - was.lid)).toBeLessThan(0.05)
        }
        was = now
      }
    })
    and('頭在桶子裡的時候蓋子一直架在背上，出來才放手讓它蓋回去', () => {
      for (let t = 0; t < rumLen; t += 1 / 30) {
        const s = rumAt(t), up = rumLid(s.stage, s.k, t)
        if (rumIn(s.stage, s.k).b > 0.6) expect(up ?? 0).toBeGreaterThan(0.55)
        if (!rumDeep(s.stage) && s.stage !== 'look') expect(up).toBeNull()
      }
    })
    and('吃的地方在紙板堆上，沒有超出邊緣', () => { expect(homeOn(map, e.x + rumOff('eat', 0), e.z)).toBe('pile'); expect(e.x + rumOff('eat', 0) + 0.15).toBeLessThan(map.pile.x[1]); expect(e.x + rumOff('eat', 0) - 0.13).toBeGreaterThan(map.pile.x[0]); expect(RUM_S.dig).toBeGreaterThan(4); expect(RUM.lid).toBeLessThan(1.2) })
    and('有人走近，往遠離那個人的方向跑：能躲進大紙箱就躲進去', () => {
      const from = (near: CatPoint, ok: boolean) => fleeTo(map, { x: 0.38, z: 5.8, on: homeOn(map, 0.38, 5.8) }, near, [near], ok)
      expect(from({ x: 1.2, z: 6.4 }, true)).toBe('den')
      expect(from({ x: -0.5, z: 6.4 }, true)).toBe(1)
      expect(from({ x: 1.2, z: 6.4 }, false)).toBe(0)
    })
    and('吃到一半被拎起來或被嚇跑，放下後從剩下的那一點接著吃，不會變回半條', () => {
      expect(eatSecs(RUM.fish)).toBeCloseTo(RUM_S.eat); expect(eatSecs(1)).toBe(0)
      for (const gone of [RUM.fish, 0.62, 0.8, 0.97]) {
        const secs = eatSecs(gone)
        expect(goneBy(secs)).toBeCloseTo(gone)
        let was = gone
        for (let t = 0; t <= secs; t += 1 / 30) { const g = goneBy(secs - t); expect(g).toBeGreaterThanOrEqual(was - 1e-9); expect(g).toBeLessThanOrEqual(1); was = g }
        expect(goneBy(0)).toBe(1)
      }
    })
  })

  scenario('從哪裡出發都走得到紙箱去玩，跳得上子母車的蓋子，桶子都嗅得到', ({ given, then, and }) => {
    const rnd = rand(12), from: HomePlace[] = ['pile', 'den', 'wall', 'steps', 'drum', 'lids', 'slab', 'under', 'rummage']
    given('牠待過的每一個地方', () => { expect(from.length).toBe(9) })
    then('去紙箱的路上都有轉過去的那一步', () => {
      for (const p of from) {
        const a = errandTo(rnd, map, p), w = homeWay(map, { x: a.x, z: a.z, on: homeOn(map, a.x, a.z), face: 1 }, errandTo(rnd, map, 'box'))
        expect(boxTurnOff(w.pts, { x: map.box + BOX_SPOT.sniff.x, z: map.lane - 0.4 }, map.lane, [], 0), p).not.toBeNull()
      }
    })
    and('蓋子上的四個位置都跳得上去，起跳的地方踩得到地', () => {
      const lid = street.lid!, spots = perchSpots(lid)
      expect(map.lids.length).toBe(4)
      for (const x of spots) { expect(street.walkable(x, map.lidZ)).toBe(true); expect(leapUp(lid, x, street.ground(x, map.lidZ)).T).toBeGreaterThan(0.2) }
    })
    and('三種桶子都嗅得到，鼻子就在桶子正面前', () => {
      const seen = new Set<string>()
      for (let i = 0; i < 200; i++) {
        const e = errandTo(rnd, map, i % 2 ? 'drum' : 'bins'), hit = Object.entries(plan.boxes).find(([, b]) => -e.x > b[0] && -e.x < b[2])
        expect(hit).toBeTruthy(); seen.add(hit![0]); expect(e.z).toBeGreaterThan(-hit![1][1]); expect(street.walkable(e.x, e.z)).toBe(true)
      }
      expect([...seen].sort()).toEqual(['cart', 'drum', 'dumpster'])
    })
    and('在水泥地上玩、打滾都不擋在後門的階梯前', () => {
      for (let i = 0; i < 300; i++) { const e = errandTo(rnd, map, 'slab'); expect(e.x).toBeLessThan(map.steps[0] - 0.4); expect(e.x).toBeGreaterThan(map.sides[0] + 0.4); expect(PLAY_RUN).toBeLessThan(1) }
    })
  })

  scenario('店主在開發者模式拖走紙箱回收區，牠的家跟著搬', ({ given, then, and }) => {
    const all: HomePlace[] = ['pile', 'rummage', 'den', 'under', 'wall', 'drum', 'slab', 'front', 'pile', 'den', 'steps']
    given('沒搬的時候，紙板堆、大紙箱、廚餘桶旁都去得了', () => { expect(map.there).toEqual({ den: true, pile: true, drum: true }) })
    then('往巷子拖出來一點，大紙箱的開口和紙板堆就在新的位置', () => {
      const m = movedHome({ x: 0.1, z: -0.2 })
      expect(m.there).toEqual({ den: true, pile: true, drum: false })
      expect(m.den.x).toBeCloseTo(map.den.x - 0.1); expect(m.den.mouth).toBeCloseTo(map.den.mouth + 0.2); expect(m.den.deep).toBeCloseTo(map.den.deep + 0.2)
      expect(m.pile.nest.z).toBeCloseTo(map.pile.nest.z + 0.2)
      expect(homeTop(m, m.pile.nest.x, m.pile.nest.z)).toBe(map.pile.top); expect(homeOn(m, m.den.x, m.den.deep)).toBe('den')
    })
    and('拖到哪裡，牠睡的地方都在紙板堆上，走進的都是大紙箱的開口，一路不穿過桶子、紙箱、階梯、矮牆', () => {
      const { dumpster, cart, drum } = plan.boxes, step = plan.steps, rnd = rand(21)
      let dens = 0
      for (let dx = -4.2; dx <= 1.6; dx += 0.15) for (let dz = -1.2; dz <= 0.1; dz += 0.1) {
        const by = { x: dx, z: dz }, m = movedHome(by), full = { ...PAPER_PUT, ...by }
        const own = paperRects(plan), den = movedPaper(plan, own.den, full), pile = movedPaper(plan, own.pile, full)
        const solid: Rect[] = [dumpster, cart, drum, own.box, [step.x[0], step.edges[step.edges.length - 1], step.x[1], 0], ...plan.wall.runs.map(([a, b]) => [a, plan.wall.z[0], b, plan.wall.z[1]] as Rect)]
        for (const p of ['den', 'pile'] as const) {
          if (!m.there[p]) continue
          if (p === 'den') dens++
          const e = errandTo(rnd, m, p), r = p === 'den' ? den : pile, w = homeWay(m, { x: m.sides[0], z: m.lane - 1, on: 'ground' }, e)
          // (put right into something else: that's where it's been put)
          if (solid.some((s) => r[0] < s[2] && r[2] > s[0] && r[1] < s[3] && r[3] > s[1])) continue
          expect(-e.x > r[0] && -e.x < r[2] && -e.z > r[1] && -e.z < r[3], `${p} at ${dx.toFixed(2)},${dz.toFixed(2)}`).toBe(true)
          // (from the lane in to it: the last of its way)
          for (let i = 1; i < w.pts.length; i++) {
            const a = w.pts[i - 1], b = w.pts[i]
            if (a.z < m.lane - 0.001 && i < w.pts.length - 3) continue
            for (let k = 0; k <= 12; k++) {
              const x = -(a.x + ((b.x - a.x) * k) / 12), z = -(a.z + ((b.z - a.z) * k) / 12)
              for (const s of solid) expect(x > s[0] && x < s[2] && z > s[1] && z < s[3], `${p} moved ${dx.toFixed(2)},${dz.toFixed(2)} through ${s}`).toBe(false)
            }
          }
        }
      }
      expect(dens).toBeGreaterThan(20)
    })
    and('搬到走不到的地方（轉了向、抬在半空、擋在矮牆外、整件不在）就當沒有大紙箱：不進去也不打架，其他地方照常去', () => {
      const day = { day: false, wet: false, last: null, since: () => 1e9 }
      for (const by of [{ turn: Math.PI / 2 }, { turn: 0.3 }, { up: 0.4 }, { size: 1.5 }, { z: -1.5 }, { z: -0.6 }, { x: 3 }, null]) {
        const m = movedHome(by), rnd = rand(5), seen = new Set<HomePlace>()
        expect(m.there.den, JSON.stringify(by)).toBe(false); expect(m.there.drum).toBe(false)
        const ok = (p: HomePlace) => (p === 'den' ? m.there.den : p === 'pile' ? m.there.pile : p === 'rummage' ? m.there.drum : true)
        for (let i = 0; i < 200; i++) seen.add(nextHome(rnd, { ...day, ok, den: true }))
        expect(seen.has('den')).toBe(false); expect(seen.has('rummage')).toBe(false); expect(seen.has('wall') && seen.has('slab') && seen.has('box')).toBe(true)
        expect(goesOut({ yard: 70, away: 30 }, { wet: false, free: false, since: 99 })).toBe(true)
        let at: HomeAt = { x: 0, z: m.lane, on: 'ground' }
        for (const p of all) if (ok(p)) { const e = errandTo(rnd, m, p), w = homeWay(m, at, e), l = w.pts[w.pts.length - 1]; expect(w.hops.length).toBeLessThanOrEqual(2); at = { x: l.x, z: l.z, on: homeOn(m, l.x, l.z) } }
      }
    })
    and('紙板堆被拖出棚子的話，下雨就不睡在上面', () => {
      expect(dryAt(map, 'pile')).toBe(true)
      expect(dryAt(movedHome({ x: 0.3, z: -0.3 }), 'pile')).toBe(true)
      const out = movedHome({ x: 1.5 })
      expect(dryAt(out, 'pile')).toBe(false); expect(dryAt(out, 'under')).toBe(true); expect(dryAt(out, 'wall')).toBe(false)
    })
  })

  scenario('倉儲擋在牠和大紙箱中間，不從他身上穿過去', ({ given, then, and }) => {
    const lane = map.lane, at: HomeAt = { x: 2.2, z: map.lane, on: 'ground' }
    const den = errandTo(rand(1), map, 'den'), way = homeWay(map, at, den).pts
    given('倉儲走的就是貓走的那條線', () => { expect(plan.lane).toBeCloseTo(-lane) })
    then('他在路上：算擋住；在貓背後、站在旁邊一步外，都不算', () => {
      expect(wayBarred(way, [{ x: 1.5, z: lane }])).toBe(true)
      expect(wayBarred(way, [{ x: -0.7, z: lane - 0.2 }])).toBe(true)
      expect(wayBarred(way, [{ x: at.x + 0.4, z: lane }])).toBe(false)
      expect(wayBarred(way, [{ x: 1.2, z: lane - BARRED - 0.05 }])).toBe(false)
      expect(wayBarred(way, [])).toBe(false)
    })
    and('嚇到的時候他擋著，就往反方向跑；沒擋著才衝進大紙箱', () => {
      const him = { x: 1.8, z: lane }
      expect(fleeTo(map, at, him, [him], true)).toBe(1); expect(awayFrom(map, at, him)).toBe(1)
      // (the one that scared it's behind it, another stood between it and the carton)
      const behind = { x: 2.6, z: lane }
      expect(fleeTo(map, at, behind, [behind], true)).toBe('den')
      expect(fleeTo(map, at, behind, [behind, { x: 0.6, z: lane }], true)).toBe(0)
    })
    and('跑到一半有人就在面前，停下來；人在旁邊、在背後就照跑', () => {
      const here = { x: 1, z: lane }, dir = { x: -1, z: 0 }
      expect(headOn(here, dir, [{ x: 0.7, z: lane }])).toBe(true); expect(headOn(here, dir, [{ x: 0.7, z: lane - 0.2 }])).toBe(true)
      expect(headOn(here, dir, [{ x: 0.7, z: lane - 0.35 }])).toBe(false); expect(headOn(here, dir, [{ x: 1.2, z: lane }])).toBe(false); expect(headOn(here, dir, [{ x: 0.5, z: lane }])).toBe(false)
    })
    and('在房子側邊遇到人：人在巷子那頭就退回門前，人在門前那頭就往後院跑', () => {
      for (const s of [0, 1] as const) {
        const here: HomeAt = { x: map.sides[s], z: 4, on: 'ground' }, out = s === 0 ? -1 : 1
        expect(awayFrom(map, here, { x: here.x + 0.05, z: 4.35 })).toBe(out); expect(awayFrom(map, here, { x: here.x - 0.05, z: 4.35 })).toBe(out)
        expect(awayFrom(map, here, { x: here.x + 0.05, z: 3.65 })).toBe(-out)
      }
    })
    and('沒地方跑就跳上矮牆讓他過：在離他遠的那一邊，而且他從旁邊走過時不再嚇到牠', () => {
      for (const [x, away] of [[-1.2, -1], [-0.4, -1], [3.6, 1], [2.9, 1]] as const) {
        const to = asideAt(map, { x, z: lane }, away)!
        expect((to - x) * away).toBeGreaterThan(0.1); expect(Math.abs(to - x)).toBeLessThan(1)
        expect(map.wall.x.some(([a, b]) => to > a + 0.05 && to < b - 0.05)).toBe(true)
      }
      for (const [x, away] of [[-1.9, -1], [4.55, 1]] as const) expect(Math.abs(asideAt(map, { x, z: lane }, away)! - x)).toBeLessThan(0.06)
      expect(asideAt(map, { x: -2.2, z: lane }, -1)).toBeNull()
      expect(map.wall.z - lane).toBeGreaterThan(HOME_NEAR.wall! + 0.05)
    })
    and('打完架回箱的路上前後都有人，站在中間不動', () => {
      const here = { x: 1, z: lane }, dir = { x: -1, z: 0 }, ahead = { x: 0.65, z: lane }
      expect(homeYield(here, dir, [ahead], 'go')).toBe('back')
      for (const was of ['go', 'back', 'wait'] as const) expect(homeYield(here, dir, [ahead, { x: 1.35, z: lane }], was)).toBe('wait')
    })
    and('打完架回箱的路上迎面遇到他：先停下，他再走近就回頭跑，等他過去才接著走，始終沒有碰到他', () => {
      for (const v of [0.35, 0.6]) {
        const back = homeWay(map, { x: map.sides[1], z: 2, on: 'ground' }, den).pts, cum = [0]
        for (let i = 1; i < back.length; i++) cum.push(cum[i - 1] + Math.hypot(back[i].x - back[i - 1].x, back[i].z - back[i - 1].z))
        const total = cum[cum.length - 1]
        const where = (s: number) => { let i = 1; while (i < back.length - 1 && cum[i] < s) i++; const n = cum[i] - cum[i - 1], k = (s - cum[i - 1]) / n
          return { x: back[i - 1].x + (back[i].x - back[i - 1].x) * k, z: back[i - 1].z + (back[i].z - back[i - 1].z) * k, dx: (back[i].x - back[i - 1].x) / n, dz: (back[i].z - back[i - 1].z) / n } }
        // (he comes along the lane from the bins as it comes round the corner onto it, to by the steps, stands a while there, and back in along them)
        const him = (t0: number): CatPoint => { const t = Math.max(0, t0 - 15.6 + 1.6 / v), x = 0.5 + v * t; return t * v < 3.6 ? { x, z: lane } : { x: Math.max(1.2, 4.1 - v * Math.max(0, t - 3.6 / v - 6)), z: lane - 0.42 } }
        let s = 0, was: HomeYield = 'go', least = 9, t = 0
        const did = new Set<HomeYield>()
        for (; t < 240 && s < total; t += 1 / 30) {
          const p = where(s), q = him(t)
          was = homeYield(p, { x: p.dx, z: p.dz }, [q], was); did.add(was)
          s = Math.max(0, s + (was === 'go' ? 0.42 : was === 'back' ? -0.7 : 0) / 30)
          const n = where(s); least = Math.min(least, Math.hypot(n.x - q.x, n.z - q.z))
        }
        expect(s, `${v}`).toBeGreaterThanOrEqual(total); expect(least, `${v}`).toBeGreaterThan(0.3)
        expect(did.has('wait') && did.has('back')).toBe(true); expect(SHY_OFF).toBeGreaterThan(RUN_NEAR)
      }
    })
  })

  scenario('有人要打架時先回大紙箱，換兩隻出來', ({ given, then }) => {
    given('後院沒有別人', () => { expect(HOME_SECS.den[0]).toBeGreaterThan(0.5) })
    then('下一件事就是進大紙箱', () => { expect(nextHome(rand(3), { day: false, wet: false, last: 'pile', since: () => 0, ok: () => true, den: true })).toBe('den') })
  })
})
