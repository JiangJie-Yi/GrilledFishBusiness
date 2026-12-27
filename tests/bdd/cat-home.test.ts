// 住在後院的貓（第 2010 項，店主 2026-12-27：「貓咪不會從側邊出現或消失，然後因為垃圾桶移到後方，所以有6成比例的活動地點都在後院，有時候會翻找廚餘桶，並窩在紙箱內or紙箱回收區。」）
import { expect } from 'vitest'
import type { Rect } from '@/game/world/groundLayout'
import { DEN_FLAP, DEN_REST, GO_AT, HOME_SECS, RIM_REACH, RUM, RUM_S, RUM_STAGES, YARD_PART, denFlap, dryPlace, errandTo, fleeTo, goesOut, hides, homeMap, homeOn, homeTop, homeWay, inTheYard, nextHome,
  rumAt, rumDeep, rumIn, rumLen, rumLid, rumOff, tallyOn, tripSide, underRoof,
  type Errand, type HomeAt, type HomePlace, type HomeTally, type HomeWay } from '@/game/world/catHome'
import { catWay, planCatVisit, wayLen, type CatStreet } from '@/game/world/strayCats'
import { BOX_SPOT, boxStay, boxTurnOff } from '@/game/world/catBox'
import { PAPER, SLAB_Y, YARD_WALL, paperRects } from '@/game/world/yard'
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
      expect(fleeTo(map, { x: 0.38, z: 5.8 }, { x: 1.2, z: 6.4 }, true)).toBe('den')
      expect(fleeTo(map, { x: 0.38, z: 5.8 }, { x: -0.5, z: 6.4 }, true)).toBe(1)
      expect(fleeTo(map, { x: 0.38, z: 5.8 }, { x: 1.2, z: 6.4 }, false)).toBe(0)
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

  scenario('有人要打架時先回大紙箱，換兩隻出來', ({ given, then }) => {
    given('後院沒有別人', () => { expect(HOME_SECS.den[0]).toBeGreaterThan(0.5) })
    then('下一件事就是進大紙箱', () => { expect(nextHome(rand(3), { day: false, wet: false, last: 'pile', since: () => 0, ok: () => true, den: true })).toBe('den') })
  })
})
