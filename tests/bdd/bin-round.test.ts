import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BAG_HELD_IN, DUMP, DUMP_IN, dumpStep, dropBag, dropTime, HOLD_Y, holdAngle, hoistKnot, LET_DOWN, lidAngle, lipAt, sideKnot, TAKE_BACK, pullKnot, takeStep, EMPTY_MAX,
  LET_GO, PUT_IN, SORT, TAKE_OUT, bagSqueeze, beatAt, carrySwing, endOf, fitRound, ONE_AT, putBagIn, putLidUp, shakeAt, startOf, takeBagOut, takeLidUp, tieHands, tipOf, tossBeats,
  tossLidUp, tossLid, tossPlan, SHUT_TAKE } from '@/game/staff/binRound'

// (item 1381, the owner's, 2026-12-09: 「記得丟垃圾或做資源回收時，要有該動作」「及垃圾袋的模型」)
/** the bag as the sink's model has it (blender/sink.py's BAG: its knot 0.376 over its foot, its swell 0.152 round) in the stock keeper's own
 * measure (the sink's metres 1.438 of the world's, his 1.645); how far out his round body's front comes where the bag hangs before him
 * (tests/e2e/_bin1381dims.mjs: 0.21 to 0.26 from 0.1 to 0.3 up him); a bin by the sink's inside, across (0.224 of its metres) */
const OWN = 1.438 / 1.645, BAG_LEN = 0.376 * OWN, BAG_R = 0.152 * OWN, BODY_FRONT = 0.26, BIN_IN = 0.224

feature('倒垃圾、做資源回收時看得到動作（第 1381 項）', () => {
  scenario('倉儲從水槽旁的桶子拿出整袋垃圾：先用手掀開蓋子，手才伸進去；在桶口綁好袋口才拉出來；拉出來以後才蓋上蓋子', ({ given, then, and }) => {
    given('拿出整袋的每一拍', (w) => { w.at = (name: (typeof TAKE_OUT)[number][0]) => startOf(TAKE_OUT, name) })
    then('手伸進桶口的時候，蓋子已經掀開', (w) => {
      expect(takeLidUp(w.at('reach'))).toBe(false)
      expect(takeLidUp(w.at('into'))).toBe(true)
      expect(beatAt(TAKE_OUT, w.at('into') + 0.01).name).toBe('into')
    })
    and('伸進去把袋口收起來綁的時候袋子才是他的（桶裡的袋子同時不見），綁好才拉出來', (w) => {
      expect(takeBagOut(w.at('tie') - 0.01)).toBe(false)
      expect(takeBagOut(w.at('tie'))).toBe(true)
      expect(w.at('tie')).toBeLessThan(w.at('pull'))
    })
    and('拉出來時往後退一步（他跟桶子之間放不下袋子），退的距離比他走進來的那段短', () => {
      expect(takeStep(startOf(TAKE_OUT, 'pull'))).toBe(0)
      expect(takeStep(startOf(TAKE_OUT, 'shut'))).toBe(1)
      expect(TAKE_BACK).toBeLessThan(0.3 / 0.8227)
    })
    and('拉出來以後蓋子才蓋上，提起來走的時候桶子是蓋好的', (w) => {
      expect(takeLidUp(w.at('pull') + 0.3)).toBe(true)
      expect(takeLidUp(w.at('up'))).toBe(false)
      expect(takeLidUp(endOf(TAKE_OUT))).toBe(false)
    })
    and('整個動作 3 到 4 秒，不會拖太久', () => {
      expect(endOf(TAKE_OUT)).toBeGreaterThanOrEqual(3)
      expect(endOf(TAKE_OUT)).toBeLessThanOrEqual(4)
    })
  })
  scenario('拉出來的路線：先直直往上，袋底越過桶緣，再往他那邊移，離開桶子以後才放低', ({ given, then }) => {
    given('桶口在他面前 0.5（退一步以後 0.68）、桶緣高 0.455，桶子半徑 0.11、袋子半徑 0.133', (w) => {
      w.rimY = 0.455; w.r = 0.11 + BAG_R
    })
    then('袋子離開桶子正中央往旁邊移的時候，袋底已經高過桶緣，直到整個袋子離開桶子的範圍（不會穿過桶壁）', (w) => {
      let moved = 0
      for (let i = 0; i <= 400; i++) {
        const k = i / 400, mz = 0.5 + TAKE_BACK * takeStep(startOf(TAKE_OUT, 'pull') + k * (startOf(TAKE_OUT, 'shut') - startOf(TAKE_OUT, 'pull')))
        const p = pullKnot(k, [0, 0.41, mz], w.rimY, BAG_LEN)
        const off = Math.hypot(p[0], p[2] - mz)
        if (off > 0.005 && off < w.r) { moved++; expect(p[1] - BAG_LEN).toBeGreaterThan(w.rimY - 0.001) }
      }
      expect(moved).toBeGreaterThan(10)
    })
  })
  scenario('袋子還在桶裡時被桶身收緊，拉出桶口才鼓起來', ({ then, and }) => {
    then('整袋都在桶裡時，畫出來的袋子比桶子內徑窄，不會從桶壁穿出來', () => {
      expect(bagSqueeze(1)).toBeCloseTo(BAG_HELD_IN, 9)
      expect(0.304 * bagSqueeze(1)).toBeLessThan(BIN_IN)
    })
    and('拉出來以後是原本鼓鼓的大小', () => { expect(bagSqueeze(0)).toBe(1) })
  })
  scenario('綁袋口：雙手在袋口繞兩圈，不會離開袋口', ({ then, and }) => {
    then('整段兩隻手都在袋口 8 公分（自己的尺寸）以內', () => {
      for (let i = 0; i <= 100; i++) {
        const { left, right } = tieHands(i / 100)
        expect(Math.hypot(...left)).toBeLessThan(0.08)
        expect(Math.hypot(...right)).toBeLessThan(0.08)
      }
    })
    and('右手真的繞了兩圈（左右來回四次以上）', () => {
      let flips = 0, was = Math.sign(tieHands(0).right[0] - 0.03)
      for (let i = 1; i <= 400; i++) { const s = Math.sign(tieHands(i / 400).right[0] - 0.03); if (s && s !== was) { flips++; was = s } }
      expect(flips).toBeGreaterThanOrEqual(4)
    })
  })
  scenario('雙手提著袋子走：袋底離地，鼓起來的袋身碰不到身體', ({ then, and }) => {
    then('走路的每一個時刻，袋底都離地 5 公分（自己的尺寸）以上', () => {
      for (let i = 0; i <= 64; i++) for (const walk of [0, 0.5, 1]) {
        const s = carrySwing((i / 64) * Math.PI * 2, walk)
        expect(s.knot[1] - BAG_LEN * Math.cos(s.turnZ) * Math.cos(s.turnX)).toBeGreaterThan(0.05)
      }
    })
    and('袋子最鼓的地方（袋底往上 0.11 到 0.2）都在身體前面（身體前緣 0.26）', () => {
      for (let i = 0; i <= 64; i++) for (const walk of [0, 1]) {
        const s = carrySwing((i / 64) * Math.PI * 2, walk)
        for (const up of [0.112, 0.2]) {
          const down = (0.376 - up) * OWN
          expect(s.knot[2] - down * Math.sin(Math.abs(s.turnX)) - BAG_R).toBeGreaterThan(BODY_FRONT)
        }
      }
    })
    and('一隻手去開蓋子時，另一隻手單獨拿著的袋子也離身體夠遠', () => {
      expect(Math.hypot(ONE_AT[0], ONE_AT[2]) - BAG_R).toBeGreaterThan(BODY_FRONT)
      expect(ONE_AT[1] - BAG_LEN).toBeGreaterThan(0.05)
    })
  })
  scenario('丟進子母垃圾桶：袋子先換到身側，往前一步，一手把蓋子掀起來撐在頭上方，另一手把袋子從身側提高、越過桶緣送進去放手，再把蓋子帶下來放開', ({ given, then, and }) => {
    given('子母垃圾桶在他面前（遊戲裡量的，他往前一步以後：蓋緣高 0.889、在前面 0.57，蓋子深 1.083、厚 0.067；桶身最前面比蓋緣再凸出 0.19；落點在蓋子中間下面）', (w) => {
      w.lip = [0, 0.889, 0.57] as const
      w.depth = 1.083
      w.thick = 0.067
      w.wallTop = 0.889 - 0.067
      w.front = 0.57 - 0.19
      w.land = [0, 0.77, 0.57 + 1.083 / 2] as const
      w.a = holdAngle(w.lip, w.depth)
      /** the lid's underside over z (its slope down to its hinge), the lid up `a`; none before its lip */
      w.under = (z: number, a: number) => {
        const l = lipAt(w.lip, w.depth, a), uy = l[1] - w.thick * Math.cos(a), uz = l[2] + w.thick * Math.sin(a)
        return z < uz ? Infinity : uy - (z - uz) * Math.tan(a)
      }
    })
    then('換手、往前、掀蓋、提袋、送進去、蓋子落下依序進行', () => {
      const names = DUMP.map((b) => b[0])
      expect(names).toEqual(['reach', 'lift', 'hoist', 'in', 'drop', 'done'])
    })
    and('袋子換到身側以後才往前一步：往前的每一刻，袋子都碰不到桶身的正面', (w) => {
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * startOf(DUMP, 'lift'), k = i / 60
        // (where the bin's front is from him: it comes nearer by the step)
        const front = w.front + DUMP_IN * (1 - dumpStep(t))
        expect(sideKnot(k)[2] + BAG_R).toBeLessThan(front)
      }
      expect(dumpStep(startOf(DUMP, 'lift'))).toBe(1)
    })
    and('蓋緣撐在他頭上方（1.45 高、他 1.15 高）；掀起、撐住、先撐著讓袋子落下，再帶下來一段才放手', (w) => {
      expect(lipAt(w.lip, w.depth, w.a)[1]).toBeCloseTo(HOLD_Y, 5)
      expect(HOLD_Y).toBeGreaterThan(1.15)
      expect(HOLD_Y - 1.15).toBeLessThan(0.35)
      expect(lidAngle(startOf(DUMP, 'reach') + 0.1, w.a)).toBe(0)
      expect(lidAngle(startOf(DUMP, 'hoist'), w.a)).toBeCloseTo(w.a, 5)
      expect(lidAngle(startOf(DUMP, 'in') + 0.3, w.a)).toBeCloseTo(w.a, 5)
      const drop = startOf(DUMP, 'drop'), len = startOf(DUMP, 'done') - drop
      expect(lidAngle(drop + 0.25 * len, w.a)).toBeCloseTo(w.a, 5)
      expect(lidAngle(drop + (LET_DOWN - 0.01) * len, w.a)!).toBeLessThan(w.a * 0.45)
      expect(lidAngle(drop + (LET_DOWN + 0.01) * len, w.a)).toBeNull()
    })
    and('在身側往上提：袋子不碰身體也不碰頭，袋底不碰地', () => {
      for (let i = 0; i <= 40; i++) {
        const p = hoistKnot('hoist', i / 40, [0, 0.889, 0.57], BAG_LEN)
        // (his round body 0.25 across up to 0.55; his head 0.3 round about 0.85 up his middle)
        if (p[1] - BAG_LEN < 0.55) expect(p[0] - BAG_R).toBeGreaterThan(0.25)
        const near = Math.max(p[1] - BAG_LEN, Math.min(p[1], 0.85))
        expect(Math.hypot(p[0] - BAG_R * 0.5, near - 0.85) - BAG_R * 0.5).toBeGreaterThan(0.3)
        expect(p[1] - BAG_LEN).toBeGreaterThan(0.05)
      }
    })
    and('送進去：袋子在桶身上方經過時，袋底都高過桶緣；手不碰撐著的蓋子', (w) => {
      for (let i = 0; i <= 80; i++) {
        const k = (i / 80) * LET_GO, p = hoistKnot('in', k, w.lip, BAG_LEN)
        // (over its wall, its front's bulge to just in past the lip)
        if (p[2] + BAG_R > w.front && p[2] - BAG_R < w.lip[2] + 0.03) expect(p[1] - BAG_LEN).toBeGreaterThan(w.wallTop + 0.03)
        // (his hand, 0.06 round, at the knot)
        expect(p[1] + 0.06).toBeLessThan(w.under(p[2], w.a) - 0.02)
      }
      const at = hoistKnot('in', LET_GO, w.lip, BAG_LEN)
      expect(at[2] - BAG_R).toBeGreaterThan(w.lip[2] + 0.03)
      // (his hand back out from under the lid before it's brought down)
      expect(hoistKnot('in', 1, w.lip, BAG_LEN)[2] + 0.06).toBeLessThan(lipAt(w.lip, w.depth, w.a)[2])
    })
    and('放手以後袋子往下落進桶裡，落下時碰不到正被帶下來的蓋子，落定時在桶緣以下', (w) => {
      const from = hoistKnot('in', LET_GO, w.lip, BAG_LEN), T = dropTime(from[1] - w.land[1])
      const t0 = startOf(DUMP, 'in') + LET_GO * (startOf(DUMP, 'drop') - startOf(DUMP, 'in'))
      for (let i = 0; i <= 40; i++) {
        const k = i / 40, p = dropBag(from, w.land, k), a = lidAngle(t0 + k * T, w.a)
        // (its knot's tuft 0.03 over the knot)
        if (a !== null) expect(p[1] + 0.03).toBeLessThan(w.under(p[2], a))
      }
      expect(dropBag(from, w.land, 1)[1]).toBeLessThan(w.wallTop)
      // (in before the lid's let go of)
      expect(t0 + T).toBeLessThan(startOf(DUMP, 'drop') + LET_DOWN * (startOf(DUMP, 'done') - startOf(DUMP, 'drop')))
    })
  })
  scenario('資源回收分類：每一個桶都先掀蓋再倒，倒出來的東西在袋子倒過來時一個一個掉出來，倒完蓋上', ({ then, and }) => {
    then('掀蓋在倒之前，蓋上在倒之後', () => {
      expect(startOf(SORT, 'lift')).toBeLessThan(startOf(SORT, 'tip'))
      expect(startOf(SORT, 'shut')).toBeGreaterThanOrEqual(startOf(SORT, 'tip') + 0.7)
    })
    and('袋子先倒過來、停住，最後放回來', () => {
      expect(tipOf(0)).toBe(0)
      expect(tipOf(0.5)).toBe(1)
      expect(tipOf(1)).toBe(0)
    })
    and('掉出來的時間都在袋子倒過來停住的時候，一個接一個', () => {
      for (const n of [1, 2, 3, 7]) {
        let was = 0
        for (let i = 0; i < Math.min(3, n); i++) {
          const k = shakeAt(i, n)
          expect(tipOf(k)).toBe(1)
          expect(k).toBeGreaterThan(was)
          was = k
        }
      }
    })
  })
  scenario('換新袋子：先掀蓋，從那捲撕下一個，套進桶口，手沿著桶口壓一圈，最後蓋上', ({ then, and }) => {
    then('撕下來以前蓋子已經掀開', () => { expect(putLidUp(startOf(PUT_IN, 'tear'))).toBe(true) })
    and('套進去以後桶裡才有新袋子', () => {
      expect(putBagIn(startOf(PUT_IN, 'fit') - 0.01)).toBe(false)
      expect(putBagIn(startOf(PUT_IN, 'fit') + 0.2)).toBe(true)
    })
    and('做完的時候蓋子是蓋好的', () => { expect(putLidUp(endOf(PUT_IN))).toBe(false) })
    and('兩隻手沿著桶口往兩邊各壓過去，再回到前面', () => {
      const mid = fitRound(0.5), end = fitRound(1)
      expect(mid.right).toBeGreaterThan(1.2)
      expect(mid.left).toBeLessThan(-1.2)
      expect(end.right).toBeCloseTo(0.35, 6)
    })
  })
  scenario('服務生收回來的盤子：先掀垃圾桶蓋，把剩下的刮進去，蓋上，再把空瓶罐從回收桶蓋上的洞投進去', ({ then, and }) => {
    then('有剩菜也有空瓶：掀蓋、刮兩下、蓋上、投兩個空瓶，照這個順序', () => {
      expect(tossBeats(2, 2).map((b) => b[0])).toEqual(['reach', 'lift', 'scrape', 'scrape', 'shut', 'empty', 'empty', 'done'])
    })
    and('刮的時候蓋子是開的，投空瓶的時候垃圾桶蓋已經蓋上', () => {
      const beats = tossBeats(2, 2)
      for (const [name, a, b] of beats) {
        const mid = (a + b) / 2
        if (name === 'scrape') expect(tossLidUp(beats, mid)).toBe(true)
        if (name === 'empty') expect(tossLidUp(beats, mid)).toBe(false)
      }
    })
    and('只有空瓶：不掀垃圾桶蓋，直接投', () => { expect(tossBeats(0, 1).map((b) => b[0])).toEqual(['empty', 'done']) })
    and(`空瓶再多，最多投 ${EMPTY_MAX} 次；整趟最多 4 秒`, () => {
      expect(tossBeats(2, 9).filter((b) => b[0] === 'empty')).toHaveLength(EMPTY_MAX)
      expect(endOf(tossBeats(2, 9))).toBeLessThan(4)
    })
    and('蓋子跟著手：伸手時還蓋著，掀的時候跟著手一路打開，刮的時候全開，放下時手先回到蓋緣才往下，投空瓶時已經蓋好', () => {
      const beats = tossBeats(2, 2)
      const lid = (name: string, k: number, n = 0) => {
        const b = beats.find((x) => x[0] === name && (x[3] ?? 0) === n)!
        return tossLid(beats, b[1] + (b[2] - b[1]) * k)
      }
      expect(lid('reach', 0.5)).toBe(0)
      expect(lid('lift', 0.25)!).toBeGreaterThan(0)
      expect(lid('lift', 0.25)!).toBeLessThan(lid('lift', 0.75)!)
      expect(lid('scrape', 0.5)).toBe(1)
      expect(lid('scrape', 0.5, 1)).toBe(1)
      expect(lid('shut', SHUT_TAKE * 0.9)).toBe(1)
      expect(lid('shut', 0.995)!).toBeLessThan(0.01)
      expect(lid('empty', 0.5)).toBeNull()
    })
    and('三個盤子有剩、兩個有空瓶：刮兩下（盤子輪流分給兩下），投兩個；什麼都沒有就直接去水槽', () => {
      const plan = tossPlan([{ key: 'a', scraps: true, empty: true }, { key: 'b', scraps: true, empty: false }, { key: 'c', scraps: true, empty: true }])!
      expect(plan.scrape).toEqual([['a', 'c'], ['b']])
      expect(plan.empty).toEqual(['a', 'c'])
      expect(plan.beats.map((b) => b[0])).toEqual(['reach', 'lift', 'scrape', 'scrape', 'shut', 'empty', 'empty', 'done'])
      expect(tossPlan([{ key: 'a', scraps: false, empty: false }])).toBeNull()
    })
  })
})
