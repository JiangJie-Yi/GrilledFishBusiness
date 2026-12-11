import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { keepShoeWay, legAlong, legFirst, legLast, legSpeed, offCab, shoeLeg, shoeWalk, shoeWayOut, shoeWayS, turnOf, turnTime, WALK_RAMP, type ShoeLeg, type ShoeWay, type ShoeWays } from '@/game/guests/shoeWalk'

// (item 1496: over to their cubby in the shoe cupboard and back to the step they were drawn, stood still, turned to its door as they went,
// sideways or backwards; now they walk it)

/** how fast a grown-up walks (the shop's SPEED), an old one's (its WalkO), in a unit a second */
const PACE = 1.32, OLD = 1.32 * 0.55
/** the quickest they were drawn over before, a unit of the way: over 0.2 of 2.6 s, eased (half as quick again as its mean at its middle) */
const SLID = 1.5 / (0.2 * 2.6)
/** their time at the cupboard's door (seats' SHOE_DOOR_S): from coming up to it (0.2 of 2.6 s) till their hand's back off it (let go at 0.82 at
 * the latest, then 0.06 to draw it back) */
const DOOR = (0.82 + 0.06 - 0.2) * 2.6

/** the quickest they go anywhere along it (looked at every millisecond), and the furthest they're moved on in one frame of 60 a second */
function walked(l: ShoeLeg) {
  let fastest = 0, jump = 0
  for (let i = 0; i <= (l.end + 0.05) * 1000; i++) fastest = Math.max(fastest, legSpeed(l, i / 1000))
  for (let i = 1; i <= (l.end + 0.05) * 60; i++) jump = Math.max(jump, (legAlong(l, i / 60) - legAlong(l, (i - 1) / 60)) * l.dist)
  return { fastest, jump }
}

feature('客人在玄關走去自己那一格鞋櫃、再走回台階', () => {
  scenario('先轉身才邁步，走到了停下來才轉向櫃門', ({ given, when, then, and }) => {
    const w: { l: ShoeLeg | null } = { l: null }
    given('進門的客人站在台階，自己那一格在身後 0.65 遠（要轉半圈），到了要再轉四分之一圈對著把手', () => {})
    when('算這一趟', () => { w.l = shoeLeg(0.65, PACE, SLID * 0.65, Math.PI, Math.PI / 2) })
    then('邁步以前站在原地，邁步時已經差不多轉好（剩不到兩成）', () => {
      expect(legAlong(w.l!, w.l!.go - 0.01)).toBe(0)
      expect(legSpeed(w.l!, w.l!.go - 0.01)).toBe(0)
      expect(legFirst(w.l!, w.l!.go)).toBeGreaterThan(0.85)
    })
    and('停下來時剛好走到', () => {
      expect(legAlong(w.l!, w.l!.stop)).toBeCloseTo(1, 6)
      expect(legSpeed(w.l!, w.l!.stop)).toBe(0)
    })
    and('對著把手的那一轉，在最後一步才開始，那時已經慢下來', () => {
      expect(w.l!.last0).toBeGreaterThanOrEqual(w.l!.stop - 0.13)
      expect(legLast(w.l!, w.l!.last0)).toBe(0)
      expect(legSpeed(w.l!, w.l!.last0)).toBeLessThanOrEqual(w.l!.peak * 0.7)
    })
    and('轉好、停好才算到', () => {
      expect(w.l!.end).toBeGreaterThanOrEqual(w.l!.last1)
      expect(w.l!.end).toBeGreaterThanOrEqual(w.l!.stop)
      expect(legLast(w.l!, w.l!.end)).toBe(1)
    })
  })

  scenario('走得不比自己平常走路快，也不比以前滑過去快；每一格都接得上，不會跳', ({ given, when, then, and }) => {
    const w: { legs: { l: ShoeLeg; most: number }[] } = { legs: [] }
    given('遠近不同的格子（0.3 到 0.86），平常走路快慢不同的人', () => {})
    when('算每一趟', () => {
      for (const dist of [0.3, 0.46, 0.65, 0.86]) for (const pace of [PACE, OLD, 1.32 * 1.35]) {
        const most = SLID * dist
        w.legs.push({ l: shoeLeg(dist, pace, most, Math.PI * 0.8, Math.PI / 2), most: Math.min(pace, most) })
      }
    })
    then('最快的那一刻也不超過自己的步速，也不超過以前滑過去最快的', () => {
      for (const { l, most } of w.legs) expect(walked(l).fastest).toBeLessThanOrEqual(most + 1e-9)
    })
    and('每秒 60 格，一格最多走那時的速度那麼遠', () => {
      for (const { l } of w.legs) expect(walked(l).jump).toBeLessThanOrEqual(l.peak / 60 + 1e-9)
    })
    and('近的格子走得比平常慢（兩三步就到）', () => {
      const near = w.legs.find((x) => x.l.dist === 0.3 && x.most < PACE)!
      expect(near.l.peak).toBeLessThan(PACE)
    })
  })

  scenario('一步就到的距離，不先衝到平常的速度再急停', ({ given, when, then, and }) => {
    const w: { l: ShoeLeg | null } = { l: null }
    given('只差 0.1，照平常的步速走（不另外限速）', () => {})
    when('算這一趟', () => { w.l = shoeLeg(0.1, PACE, PACE, 0.3, 0.3) })
    then('最快也到不了平常的速度', () => expect(walked(w.l!).fastest).toBeLessThan(PACE * 0.9))
    and('起步、停下各不到一小步的時間', () => expect(w.l!.stop - w.l!.go).toBeLessThan(2 * WALK_RAMP))
    and('停下時剛好走到', () => expect(legAlong(w.l!, w.l!.stop)).toBeCloseTo(1, 6))
  })

  scenario('越遠、走得越慢、要轉越多，這一趟越久；開櫃門、放鞋那段時間不變', ({ given, when, then, and }) => {
    const trip = (dist: number, pace: number, turn: number) => shoeWalk(dist, pace, SLID * dist, DOOR, turn, Math.PI / 2, Math.PI / 2, turn, pace / PACE)
    given('同一個鞋櫃，開門放鞋的時間一樣', () => {})
    when('比遠近、快慢、轉多轉少', () => {})
    then('遠的比近的久', () => expect(trip(0.86, PACE, 1).total).toBeGreaterThan(trip(0.46, PACE, 1).total))
    and('走得慢的比快的久', () => expect(trip(0.65, OLD, 1).total).toBeGreaterThan(trip(0.65, PACE, 1).total))
    and('要轉半圈的比幾乎不用轉的久', () => expect(trip(0.65, PACE, Math.PI).total).toBeGreaterThan(trip(0.65, PACE, 0.1).total))
    and('開門放鞋那段不管遠近、快慢、轉多少都一樣長：整趟扣掉走過去、走回來剛好是它', () => {
      for (const t of [trip(0.86, OLD, Math.PI), trip(0.3, PACE, 0.1), trip(0.65, 1.32 * 1.35, 2)]) expect(t.total - t.over.end - t.back.end).toBeCloseTo(DOOR, 9)
    })
  })

  scenario('格子就在台階前（不用走），或時間還沒到、已經過了：位置在起點或終點，速度 0', ({ given, when, then, and }) => {
    const w: { zero: ShoeLeg | null; l: ShoeLeg | null } = { zero: null, l: null }
    given('一趟不用走（距離 0），一趟平常的', () => {})
    when('算這兩趟', () => { w.zero = shoeLeg(0, PACE, 0, 1, 0.5); w.l = shoeLeg(0.65, PACE, SLID * 0.65, 1, 0.5) })
    then('不用走的：沒有走路的時間，只原地轉身；任何時候都在起點或終點，速度 0', () => {
      const z = w.zero!
      expect(z.stop).toBe(z.go)
      expect(z.end).toBeGreaterThan(0)
      for (const t of [-1, 0, z.go / 2, z.stop, z.end, z.end + 1]) {
        expect([0, 1]).toContain(legAlong(z, t))
        expect(legSpeed(z, t)).toBe(0)
      }
    })
    and('還沒開始時在起點、還沒轉，結束以後在終點、轉好了，速度都是 0', () => {
      const l = w.l!
      expect(legAlong(l, -1)).toBe(0)
      expect(legSpeed(l, -1)).toBe(0)
      expect(legFirst(l, -1)).toBe(0)
      expect(legAlong(l, l.end + 1)).toBe(1)
      expect(legSpeed(l, l.end + 1)).toBe(0)
      expect(legLast(l, l.end + 1)).toBe(1)
    })
  })

  scenario('原地轉將近半圈時，往臉不朝鞋櫃的那一邊轉；轉得少就照近的那一邊', ({ given, when, then, and }) => {
    const w: { big: number; small: number } = { big: 0, small: 0 }
    // (three's turn about up: facing `y` is (sin y, cos y); the cupboard off to +x, the way they're to go +z, they face -z)
    given('人面向屋內，鞋櫃在右手邊，要往身後走', () => {})
    when('算轉身的方向', () => {
      w.big = offCab(Math.PI, turnOf(Math.PI, 0.05), Math.PI / 2)
      w.small = offCab(Math.PI / 2, turnOf(Math.PI / 2, 0.3), Math.PI / 2)
    })
    then('轉半圈時，轉到一半臉是朝鞋櫃的另一邊', () => {
      expect(Math.abs(w.big)).toBeGreaterThan(2.4)
      expect(Math.cos(Math.PI + w.big / 2 - Math.PI / 2)).toBeLessThan(0)
    })
    and('轉完面向要走的方向', () => expect(Math.cos(Math.PI + w.big - 0.05)).toBeCloseTo(1, 9))
    and('轉得少（不到 140 度）就照近的那一邊', () => expect(w.small).toBeCloseTo(0.3 - Math.PI / 2, 9))
  })

  scenario('轉將近半圈的途中，每一格都照一開始的方向轉，不會忽左忽右', ({ given, then, and }) => {
    given('一開始決定往左轉（正的方向），差一點點半圈', () => {})
    then('目標往同一邊多偏一點（短的路變成另一邊），還是照原本的方向', () => expect(turnOf(0, Math.PI + 0.1, 1)).toBeCloseTo(Math.PI + 0.1, 9))
    and('沒有指定方向時照近的那一邊', () => expect(turnOf(0, Math.PI + 0.1)).toBeCloseTo(-(Math.PI - 0.1), 9))
    and('轉得少時不受影響', () => expect(turnOf(0, -0.5, 1)).toBeCloseTo(-0.5, 9))
  })

  scenario('原地轉身：轉越多越久，不用轉不花時間，走路慢的人轉得也慢', ({ given, then, and }) => {
    given('站著原地轉身', () => {})
    then('不用轉就不花時間', () => expect(turnTime(0)).toBe(0))
    and('轉半圈比轉四分之一圈久，半圈不到 0.6 秒', () => {
      expect(turnTime(Math.PI)).toBeGreaterThan(turnTime(Math.PI / 2))
      expect(turnTime(Math.PI)).toBeLessThan(0.6)
    })
    and('走路慢的人轉得比較慢', () => expect(turnTime(Math.PI, 0.55)).toBeGreaterThan(turnTime(Math.PI, 1)))
  })
})

// (item 1495: the first in line for the till goes down for their shoes once the till will be free by the time they're on: how long theirs will
// take told before they're at the step; in off the bench they've no trip of their own yet, and SHOES_S had them a second and more short of it)
feature('還沒走到台階就要知道等一下換鞋要多久（排第一的人什麼時候下去穿鞋）', () => {
  scenario('照那一格鞋櫃上一趟的遠近與轉身、用自己的步速算，跟走到台階才算的一樣；比舊的 2.6 秒長，走得慢的人更久', ({ given, when, then, and }) => {
    const ways: ShoeWays = new Map(), w = { now: 0, old: 0 }
    given('有人剛從台階走去第 3 格再走回來（0.65 遠，轉半圈、四分之一圈、四分之一圈、半圈）', () =>
      keepShoeWay(ways, 3, false, { len: 0.65, turns: [Math.PI, Math.PI / 2, Math.PI / 2, Math.PI] }))
    when('第 3 格的客人還在屋內，用它估自己的', () => {
      const x = shoeWayOut(ways, 3)!
      w.now = shoeWayS(x, PACE, SLID, DOOR)
      w.old = shoeWayS(x, OLD, SLID, DOOR, OLD / PACE)
    })
    then('跟走到台階時算出來的一樣', () =>
      expect(w.now).toBeCloseTo(shoeWalk(0.65, PACE, SLID * 0.65, DOOR, Math.PI, Math.PI / 2, Math.PI / 2, Math.PI).total, 9))
    and('比舊的固定 2.6 秒長', () => expect(w.now).toBeGreaterThan(2.6))
    and('走得慢的人久一點', () => expect(w.old).toBeGreaterThan(w.now + 0.3))
  })

  scenario('出門那一趟優先；那一格只有人進門走過就用進門那一趟；沒人走過就不知道', ({ given, then, and }) => {
    const ways: ShoeWays = new Map()
    const inW: ShoeWay = { len: 0.5, turns: [3, 1.5, 1.5, 0.2] }, outW: ShoeWay = { len: 0.52, turns: [0.3, 1.5, 1.5, 3] }
    given('第 2 格只有人進門走過', () => keepShoeWay(ways, 2, true, inW))
    then('第 2 格用進門那一趟', () => expect(shoeWayOut(ways, 2)).toBe(inW))
    and('有人出門走過以後用出門那一趟', () => {
      keepShoeWay(ways, 2, false, outW)
      expect(shoeWayOut(ways, 2)).toBe(outW)
    })
    and('之後又有人進門走過，還是出門那一趟', () => {
      keepShoeWay(ways, 2, true, { len: 0.49, turns: [3, 1.5, 1.5, 0.2] })
      expect(shoeWayOut(ways, 2)).toBe(outW)
    })
    and('第 5 格還沒人走過：不知道（店裡照舊用 2.6 秒）', () => expect(shoeWayOut(ways, 5)).toBeUndefined())
  })
})
