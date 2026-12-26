import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BAG_HELD_IN, DUMP, DUMP_IN, dumpStep, dropBag, dropTime, HOLD_Y, holdAngle, hoistKnot, LET_DOWN, lidAngle, lipAt, sideKnot, TAKE_BACK, pullKnot, takeStep, EMPTY_MAX,
  LET_GO, PUT_IN, TAKE_OUT, bagSqueeze, beatAt, carrySwing, endOf, fitRound, ONE_AT, putBagIn, putLidUp, startOf, takeBagOut, takeLidUp, tieHands, tossBeats,
  tossLidUp, tossLid, tossFoot, tossPlan, tossTrayUp, onRim, SHUT_TAKE, TRAY_ASIDE, READY, SORT_LONG, SORT_QUICK, SORT_S, capOf, crushOf, oneOf, sortAt, sortBeats, sortPace, type Beats, type SortBeat,
  POUR, POUR_OVER, pourBack, pourFoot, pourLeft, pourLidUp, pourTurn } from '@/game/staff/binRound'
import type { Recyclable } from '@/game/service/bins'
import { OBON_FIG } from '@/game/service/obon'
import { TOSS_ALONG, TOSS_BIN_HALF, TOSS_OUT, TOSS_OVER } from '@/shops/grill/guestbar/binToss'

// (item 1381, the owner's, 2026-12-09: 「記得丟垃圾或做資源回收時，要有該動作」「及垃圾袋的模型」)
/** the bag as the sink's model has it (blender/sink.py's BAG: its knot 0.376 over its foot, its swell 0.152 round) in the stock keeper's own
 * measure (the sink's metres 1.438 of the world's, his 1.645); how far out his round body's front comes where the bag hangs before him
 * (tests/e2e/_bin1381dims.mjs: 0.21 to 0.26 from 0.1 to 0.3 up him); (item 1956) a bin by the sink's inside, across and from front to back, and the bag as wide as it's
 * made (all of the sink's metres) */
const OWN = 1.438 / 1.645, BAG_LEN = 0.376 * OWN, BAG_R = 0.152 * OWN, BODY_FRONT = 0.26, BIN_IN = { across: 0.155, deep: 0.26 }, BAG_SWELL = { across: 0.312, deep: 0.309 }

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
    then('整袋都在桶裡時，畫出來的袋子比桶子裡面窄，左右、前後都不會從桶壁穿出來', () => {
      expect(bagSqueeze(1)).toBeCloseTo(BAG_HELD_IN.across, 9)
      for (const way of ['across', 'deep'] as const) expect(BAG_SWELL[way] * bagSqueeze(1, BAG_HELD_IN[way])).toBeLessThan(BIN_IN[way])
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
    // (item 1956: the bins slim ones, a round of the hands no longer stays on a rim)
    and('桶口是長方形的：手繞到哪個角度都在桶緣上，不會懸在外面、也不會伸進桶裡', () => {
      const half = [0.082, 0.134] as const, p: [number, number] = [0, 0]
      expect(onRim(0, half, p)).toEqual([0, half[1]])
      expect(onRim(Math.PI / 2, half, p)[0]).toBeCloseTo(half[0], 9)
      for (let a = -1.6; a <= 1.6; a += 0.05) {
        onRim(a, half, p)
        expect(Math.max(Math.abs(p[0]) / half[0], Math.abs(p[1]) / half[1])).toBeCloseTo(1, 9)
      }
    })
  })
  scenario('服務生收回來的盤子：先踩開垃圾桶蓋，把剩下的刮進去，蓋上，再把空瓶罐從回收桶蓋上的洞投進去', ({ then, and }) => {
    then('有剩菜也有空瓶：開蓋、刮兩下、蓋上、投兩個空瓶，照這個順序', () => {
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
    and('只有空瓶：不開垃圾桶蓋，直接投', () => { expect(tossBeats(0, 1).map((b) => b[0])).toEqual(['empty', 'done']) })
    and(`空瓶再多，最多投 ${EMPTY_MAX} 次；整趟最多 4 秒`, () => {
      expect(tossBeats(2, 9).filter((b) => b[0] === 'empty')).toHaveLength(EMPTY_MAX)
      expect(endOf(tossBeats(2, 9))).toBeLessThan(4)
    })
    and('蓋子跟著踏板：腳伸過去時還蓋著，踩下去才一路打開，刮的時候全開，手離開桶口才往下關，投空瓶時已經蓋好', () => {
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
  // (item 1956, the owner's 「一般店家場內的垃圾桶會長這樣嗎? 可以做得好看一些，並符合實際樣貌」: a row of slim bins with pedals, as a kitchen has them: no
  // hand touches a lid, and the tray's held out to the side of them, not over the lids as they come up)
  scenario('腳踏式的桶子：蓋子是腳踩開的，兩隻手都不碰蓋子，托盤挪到旁邊', ({ given, then, and }) => {
    /** the servers' own size for the sink's; the row of the three, from the rubbish bin's middle on toward the tray's side (blender/sink.py) */
    const K = 0.71875 / 0.8227, STEP = 0.188 * K, LID = { half: 0.0925 * K, long: 0.3002 * K, y: 0.5055 * K, t: 0.031 * K }, MOUTH = 0.47 * K
    given('一趟有剩菜、有垃圾、有空瓶', (w) => { w.beats = tossBeats(1, 1, 1) })
    then('腳先踩到踏板上，蓋子才開；刮的時候一直踩著；蓋子關好的時候腳也收回來了', (w) => {
      for (let t = 0; t <= endOf(w.beats); t += 0.01) {
        const f = tossFoot(w.beats, t), lid = Math.max(tossLid(w.beats, t) ?? 0, tossLid(w.beats, t, 'food') ?? 0)
        if (lid > 0.001) expect(f.bin).not.toBeNull()
        if (lid > 0.5) expect(f.k).toBeGreaterThan(0.4)
      }
      const at = (name: string) => { const b = w.beats.find((x: { 0: string }) => x[0] === name)!; return (b[1] + b[2]) / 2 }
      expect(tossFoot(w.beats, at('lift')).k).toBe(1)
      expect(tossFoot(w.beats, at('scrape')).k).toBe(1)
    })
    and('踩的是正在用的那一桶：先廚餘、再一般垃圾；投空瓶時兩隻腳都站好', (w) => {
      const during = (name: string) => { const b = w.beats.find((x: { 0: string }) => x[0] === name)!; return tossFoot(w.beats, (b[1] + b[2]) / 2).bin }
      expect(['fscrape', 'scrape', 'empty'].map(during)).toEqual(['food', 'rubbish', null])
    })
    and('托盤挪到旁邊以後，哪一個蓋子從關到開都碰不到它', () => {
      const near = TRAY_ASIDE.side - OBON_FIG.w / 2
      for (const i of [0, 1, 2]) expect(-TOSS_ALONG + i * STEP + LID.half).toBeLessThan(near)
    })
    and('托盤在桶子正上方時抬高越過蓋子；挪到旁邊就放回腰的高度，不擋在嘴邊；要走之前再抬起來', (w) => {
      const end = endOf(w.beats)
      expect(tossTrayUp(0, null, 0)).toBe(1)
      expect(tossTrayUp(0.5, null, 0)).toBeCloseTo(0.5)
      for (let t = 0; t < end - 0.36; t += 0.05) expect(tossTrayUp(1, w.beats, t)).toBe(0)
      expect(tossTrayUp(1, w.beats, end)).toBe(1)
    })
    and('手在桶口上方才放開：比桶緣高，也不碰到後面立起來的蓋子', () => {
      const hand = MOUTH + TOSS_OVER / 0.8227, z = TOSS_OUT + TOSS_BIN_HALF * K
      expect(hand - 0.09).toBeGreaterThan(LID.y)
      expect(z + 0.09).toBeLessThan(TOSS_OUT + LID.long - LID.long * Math.cos(1.48))
    })
    and('掀開的蓋子最高也在他們的下巴以下、離臉遠遠的', () => {
      expect(LID.y + LID.long).toBeLessThan(0.75)
      expect(TOSS_OUT + LID.long * (1 - Math.cos(1.48))).toBeGreaterThan(0.26)
    })
  })
  // (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」: the food left on the plates and their garnish into the new food bin, first)
  scenario('有剩菜的盤子：先踩開廚餘桶把剩菜刮進去、蓋上，再丟一般垃圾，最後投空瓶', ({ then, and }) => {
    then('剩菜、垃圾、空瓶都有：廚餘 → 一般垃圾 → 空瓶，照這個順序', () => {
      expect(tossBeats(1, 1, 2).map((b) => b[0])).toEqual(['freach', 'flift', 'fscrape', 'fscrape', 'fshut', 'reach', 'lift', 'scrape', 'shut', 'empty', 'done'])
    })
    and('刮剩菜時廚餘桶蓋是開的、一般垃圾桶蓋是蓋著的；丟垃圾時反過來', () => {
      const beats = tossBeats(1, 0, 1)
      for (const [name, a, b] of beats) {
        const mid = (a + b) / 2
        if (name === 'fscrape') { expect(tossLidUp(beats, mid, 'food')).toBe(true); expect(tossLidUp(beats, mid)).toBe(false) }
        if (name === 'scrape') { expect(tossLidUp(beats, mid, 'food')).toBe(false); expect(tossLidUp(beats, mid)).toBe(true) }
      }
      const at = (name: string) => { const b = beats.find((x) => x[0] === name)!; return (b[1] + b[2]) / 2 }
      expect(tossLid(beats, at('fscrape'), 'food')).toBe(1)
      expect(tossLid(beats, at('scrape'), 'food')).toBeNull()
      expect(tossLid(beats, at('fscrape'))).toBeNull()
    })
    and('只有剩菜：只開廚餘桶', () => { expect(tossBeats(0, 0, 1).map((b) => b[0])).toEqual(['freach', 'flift', 'fscrape', 'fshut', 'done']) })
    and('整趟（剩菜、垃圾各刮兩下、空瓶投到最多）不超過 5.5 秒', () => { expect(endOf(tossBeats(2, 9, 2))).toBeLessThan(5.5) })
    and('三個盤子：兩個有剩菜、三個有垃圾、一個有空瓶', () => {
      const plan = tossPlan([{ key: 'a', scraps: true, empty: false, food: true }, { key: 'b', scraps: true, empty: true, food: false }, { key: 'c', scraps: true, empty: false, food: true }])!
      expect(plan.food).toEqual([['a'], ['c']])
      expect(plan.scrape).toEqual([['a', 'c'], ['b']])
      expect(plan.beats.filter((b) => b[0] === 'fscrape')).toHaveLength(2)
    })
  })
})

// (item 1542, the owner's, 2026-12-13: 「倒垃圾的細節分類動畫要做到」, again after items 1178 and 1381)
feature('資源回收一件一件分：拿出來、看一眼、準備好才放進它的桶（第 1542 項）', () => {
  const KINDS = ['pet', 'can', 'glass'] as const
  scenario('每一件都從袋子裡拿出來、看一眼、準備好，才放進它的桶；放進去的件數跟袋裡那一種的件數一樣', ({ then, and }) => {
    then('放進去的拍子跟件數一樣多', () => {
      for (const k of KINDS) for (const n of [1, 3, 8]) expect(sortBeats(k, n, true, true).filter((b) => b[0] === 'in' || b[0] === 'lower').length).toBe(n)
    })
    and('每一件照順序：伸進袋子、拿出來（看一眼）、準備、放進去', () => {
      for (const k of KINDS) {
        const beats = sortBeats(k, 3, true, true)
        for (let i = 0; i < 3; i++) {
          const mine = beats.filter((b) => b[3] === i).map((b) => b[0])
          expect(mine).toEqual(['dip', 'draw', ...READY[k].map((r) => r[0])])
        }
      }
    })
    and('一拍接一拍，中間不跳、不重疊', () => {
      for (const k of KINDS) {
        const beats = sortBeats(k, 5, false, false)
        for (let j = 1; j < beats.length; j++) { expect(beats[j][1]).toBeCloseTo(beats[j - 1][2], 9); expect(beats[j][2]).toBeGreaterThan(beats[j][1]) }
      }
    })
  })

  scenario('寶特瓶先轉開瓶蓋（蓋子另外收）再捏扁才放進去；鐵鋁罐先壓扁；玻璃瓶不壓，兩手拿著慢慢放進去，不用丟的', ({ then, and }) => {
    then('寶特瓶：轉開瓶蓋、捏扁、放進去', () => expect(READY.pet.map((b) => b[0])).toEqual(['cap', 'crush', 'in']))
    and('鐵鋁罐：壓扁、放進去', () => expect(READY.can.map((b) => b[0])).toEqual(['crush', 'in']))
    and('玻璃瓶：兩手拿好、慢慢放進去，放的時間比丟進去的長', () => {
      expect(READY.glass.map((b) => b[0])).toEqual(['hold', 'lower'])
      expect(SORT_S.lower).toBeGreaterThan(SORT_S.in)
    })
    and('瓶蓋先轉兩圈半，轉完才拿起來，拿起來以後才收進口袋', () => {
      expect(capOf(0.2).turn).toBe(0)
      expect(capOf(0.7).turn).toBeCloseTo(5 * Math.PI, 9)
      expect(capOf(0.7).off).toBe(0)
      expect(capOf(0.8).off).toBe(1)
      expect(capOf(0.8).away).toBe(0)
      expect(capOf(1).away).toBe(1)
    })
    and('壓扁：寶特瓶壓到原本高度的六成以下、罐子壓到一半以下，越壓越扁，不會彈回去；玻璃瓶不變', () => {
      const was = { pet: 1, can: 1 }
      for (let k = 0; k <= 1.0001; k += 0.05) {
        for (const x of ['pet', 'can'] as const) { const c = crushOf(x, k).tall; expect(c).toBeLessThanOrEqual(was[x] + 1e-12); was[x] = c }
        expect(crushOf('glass', k).tall).toBe(1)
      }
      expect(crushOf('pet', 1).tall).toBeLessThan(0.6)
      expect(crushOf('can', 1).tall).toBeLessThan(0.5)
    })
  })

  scenario('每個桶都先放下袋子、掀蓋，全部放完才蓋上；第一個桶先打開袋口；還有下一個桶就把袋子提起來，最後一個桶把空袋摺起來', ({ then, and }) => {
    const at = (b: Beats<SortBeat>, a: SortBeat) => b.findIndex((x) => x[0] === a)
    then('掀蓋在第一件之前，蓋上在最後一件放進去之後', () => {
      for (const k of KINDS) {
        const b = sortBeats(k, 4, false, false)
        const last = b.reduce((m, x, i) => (x[0] === 'in' || x[0] === 'lower' ? i : m), -1)
        expect(at(b, 'lift')).toBeLessThan(at(b, 'dip'))
        expect(at(b, 'shut')).toBeGreaterThan(last)
      }
    })
    and('袋子在掀蓋之前放下；只有第一個桶要打開袋口', () => {
      const a = sortBeats('pet', 2, true, false), b = sortBeats('can', 2, false, false)
      expect(at(a, 'down')).toBeLessThan(at(a, 'open'))
      expect(at(a, 'open')).toBeLessThan(at(a, 'reach'))
      expect(at(b, 'open')).toBe(-1)
    })
    and('還有下一個桶：蓋上以後把袋子提起來；最後一個桶：把空袋摺起來，不再提起來', () => {
      const mid = sortBeats('pet', 2, true, false), end = sortBeats('glass', 2, false, true)
      expect(at(mid, 'up')).toBeGreaterThan(at(mid, 'shut'))
      expect(at(mid, 'fold')).toBe(-1)
      expect(at(end, 'fold')).toBeGreaterThan(at(end, 'shut'))
      expect(at(end, 'up')).toBe(-1)
    })
  })

  scenario('東西多的時候手腳加快，整袋大約 40 秒內分完；但再多也不會快到看不清楚（每件至少 0.9 秒）', ({ then, and }) => {
    const total = (load: { into: Recyclable; n: number }[]) => {
      const p = sortPace(load)
      return { p, t: load.reduce((a, x, i) => a + endOf(sortBeats(x.into, x.n, i === 0, i === load.length - 1, p)), 0) }
    }
    then('一般的一袋（寶特瓶 8、罐子 6、玻璃瓶 3）照平常的速度，40 秒以內分完', () => {
      const r = total([{ into: 'pet', n: 8 }, { into: 'can', n: 6 }, { into: 'glass', n: 3 }])
      expect(r.p).toBe(1)
      expect(r.t).toBeLessThanOrEqual(SORT_LONG)
    })
    and('一整袋都是罐子（壓滿 31 個）：加快，剛好 40 秒分完', () => {
      const r = total([{ into: 'can', n: 31 }])
      expect(r.p).toBeLessThan(1)
      expect(r.t).toBeCloseTo(SORT_LONG, 6)
    })
    and('再多也不會快過 SORT_QUICK：每件至少 0.9 秒', () => {
      expect(total([{ into: 'can', n: 80 }]).p).toBe(SORT_QUICK)
      for (const k of KINDS) expect(oneOf(k) * SORT_QUICK).toBeGreaterThanOrEqual(0.9)
    })
  })

  scenario('分到一半時知道現在是哪一件的哪一拍；分完停在最後一拍', ({ then, and }) => {
    const b = sortBeats('pet', 2, true, true)
    then('第二件伸進袋子的那一拍的中間：是第二件（1）的 dip，走了一半', () => {
      const dip = b.find((x) => x[0] === 'dip' && x[3] === 1)!
      const now = sortAt(b, (dip[1] + dip[2]) / 2)
      expect(now.name).toBe('dip')
      expect(now.item).toBe(1)
      expect(now.k).toBeCloseTo(0.5, 9)
    })
    and('過了最後一拍：停在 done，不屬於哪一件', () => {
      const now = sortAt(b, 999)
      expect(now.name).toBe('done')
      expect(now.item).toBe(-1)
      expect(now.k).toBe(1)
    })
  })
})

feature('廚餘倒進門外的廚餘回收桶（第 1553 項）', () => {
  scenario('倉儲把廚餘袋倒空再把袋子折好收起來，桶子不吃塑膠袋', ({ given, when, then, and }) => {
    given('倒廚餘的節拍', (w) => { w.beats = POUR })
    then('依序：手到蓋子、掀蓋、袋子提到桶口、解開袋口、翻過來倒、甩乾淨、轉正收回身側、蓋上、折袋收進口袋', (w) => {
      expect((w.beats as typeof POUR).map((b) => b[0])).toEqual(['reach', 'lift', 'over', 'open', 'tip', 'shake', 'back', 'shut', 'fold', 'done'])
    })
    and('掀蓋、蓋上、解袋口、折袋跟資源回收分類（第 1542 項）一樣快', () => {
      const len = (n: string) => { const b = POUR.find((x) => x[0] === n)!; return +(b[2] - b[1]).toFixed(3) }
      expect(len('lift')).toBe(SORT_S.lift)
      expect(len('shut')).toBe(SORT_S.shut)
      expect(len('open')).toBe(SORT_S.open)
      expect(len('fold')).toBe(SORT_S.fold)
    })
    when('袋子還沒翻過來', () => {})
    then('一點都沒倒出來；翻到一半以後才開始滑出來，甩完全倒空', () => {
      expect(pourLeft(startOf(POUR, 'open') + 0.1)).toBe(1)
      expect(pourLeft(startOf(POUR, 'tip') + 0.1)).toBe(1)
      expect(pourLeft(startOf(POUR, 'shake'))).toBeCloseTo(0.2, 5)
      expect(pourLeft(startOf(POUR, 'shut'))).toBe(0)
    })
    and('倒的時候蓋子一直開著，蓋上之後才折袋子', () => {
      for (const n of ['over', 'open', 'tip', 'shake', 'back'] as const) expect(pourLidUp(startOf(POUR, n) + 0.05)).toBe(true)
      expect(pourLidUp(startOf(POUR, 'reach'))).toBe(false)
      expect(pourLidUp(startOf(POUR, 'fold'))).toBe(false)
    })
    and('袋子翻過來倒、甩的時候是倒著的，蓋上前轉回來', () => {
      expect(pourTurn(startOf(POUR, 'shake') + 0.1)).toBe(POUR_OVER)
      expect(pourTurn(startOf(POUR, 'fold'))).toBe(0)
      expect(POUR_OVER).toBeGreaterThan(Math.PI / 2)
    })
    and('蓋子放下時袋子已經轉正、收回身側，蓋子不會壓過袋子', () => {
      // (the first moment after it's lifted that the lid's let down: the side pour shots had it shut through the bag still turned over the mouth)
      let down = startOf(POUR, 'lift')
      while (pourLidUp(down + 0.001) || down < startOf(POUR, 'over')) down += 0.001
      expect(down).toBeGreaterThan(startOf(POUR, 'back'))
      expect(pourTurn(down)).toBe(0)
      expect(pourBack(down)).toBe(1)
      expect(pourBack(startOf(POUR, 'shake') + 0.1)).toBe(0)
    })
    and('整趟倒完不超過 4.5 秒', () => { expect(endOf(POUR)).toBeLessThanOrEqual(4.5) })
    and('（第 1704 項）腳先伸出去踩上踏板，蓋子才掀；踏板放開、蓋子開始落下以後，腳才收回來', () => {
      const lift = startOf(POUR, 'lift'), shut = startOf(POUR, 'shut')
      expect(pourFoot(startOf(POUR, 'reach'))).toBe(0)
      expect(pourFoot(lift)).toBeCloseTo(1, 6)
      for (let t = lift; t < shut; t += 0.05) { expect(pourFoot(t)).toBe(1); expect(pourLidUp(t)).toBe(true) }
      let off = shut
      while (pourLidUp(off)) off += 0.001
      expect(pourFoot(off)).toBe(1)
      expect(pourFoot(startOf(POUR, 'fold'))).toBe(0)
    })
  })
})
