import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BEAT_S, BOX, BOX_IN, BOX_REST, BOX_SHARE, BOX_SPOT, BOX_STAY, BOX_TURN, CAT_REACH, PAT_S, PERCH_S, REJOIN_ON, ROLL_MIN, SWAY, boxBeatAt,
  boxGoes, boxHop, boxHopAt, boxLeave, boxLine, boxOk, boxRejoin, boxSheltered, boxStay, boxToFront, boxTurnOff, duckDown, duckStep, patDown, patsBy, perchStep, planBoxBeats,
  rockTilt, rollMay, springStep, type BoxHop, type BoxPerch, type BoxWhen, type PerchStage, type RollNow } from '@/game/world/catBox'

// (item 1786, the owner's 「C:\...\cardboard_box__psx_style.glb，幫我放門口旁，偶爾小貓會進去玩耍。」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** a fine evening: nothing in the way */
const CLEAR: BoxWhen = { beg: false, wet: false, sheltered: false, shutting: false, plate: false, petting: false, since: 1e9, near: false }
/** the eave over the door as the shop has it (the street's frame: guestbar/floors), and the box where it stands by the steps */
const EAVE = { x: [0.24, 1.83] as const, z: 4.37 }, AT = { x: 1.88, z: 4.26 }
/** the cat as a few points (ahead of its root along its heading, up from its lowest): its nose, chest, forepaws, hind paws, belly, rump, hocks,
 * crown, back and its tail's root (as tests/bdd/cat-play has them; its tail's root where its skin is as it lands, CAT_REACH) */
const BODY: [number, number][] = [[0.19, 0.12], [0.1, 0.03], [0.15, 0], [-0.15, 0], [0, 0.04], [-0.09, 0.07], [-0.12, 0.03], [0.16, 0.2], [0, 0.15],
  [-CAT_REACH.tail, 0.1]]
/** its forepaws through the first half of its hop out (`u`, ahead, up), folded up at its chest from before it springs till its front's over the
 * rim (strayCat's gather and boxLeapOut: the middle of its right forepaw, measured on its skin in its own frame, before the hop's pitch
 * turns it (below), item 1786); from halfway, reaching down to land as in any leap */
const OUT_PAWS: [number, number, number][] = [[0, 0.168, 0.108], [0.06, 0.164, 0.121], [0.12, 0.16, 0.12], [0.18, 0.158, 0.12], [0.24, 0.156, 0.126],
  [0.29, 0.159, 0.136], [0.35, 0.178, 0.133], [0.41, 0.2, 0.111], [0.47, 0.209, 0.086]]
const outPaws = (u: number): [number, number] => {
  let i = 1
  while (i < OUT_PAWS.length - 1 && OUT_PAWS[i][0] < u) i++
  const [u0, f0, h0] = OUT_PAWS[i - 1], [u1, f1, h1] = OUT_PAWS[i], k = Math.min(1, Math.max(0, (u - u0) / (u1 - u0)))
  return [f0 + (f1 - f0) * k, h0 + (h1 - h0) * k]
}
/** the ground just past the curb, from the box's foot (the earth under the gravel's top, the box 2 mm over the gravel) */
const EARTH = -0.0105
/** what's under a point of the box's frame: its walls' rims, its floor inside, the ground round it */
function under(x: number, z: number) {
  const ox = BOX.L / 2, oz = BOX.D / 2
  if (Math.abs(x) > ox || Math.abs(z) > oz) return EARTH
  if (Math.abs(x) < BOX_IN.x && Math.abs(z) < BOX_IN.z) return BOX.T
  return BOX.H
}
const ease = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c) }
/** its paws as strayCat's leapPose has them through a leap up (`u` 0..1): its forepaws reaching up ahead of it at first, down again by 0.9 of
 * it (hopping out, tucked up at its chest first: OUT_PAWS); its hind legs drawn up under it from 0.3 to 0.7 of it (their paws and hocks so far
 * forward and up, near enough) */
const posedBody = (u: number, out = false): [number, number][] => {
  const tuck = ease((u - 0.3) / 0.4), reach = 1 - ease((u - 0.5) / 0.4)
  return BODY.map(([f, h], k) => (k === 3 || k === 6 ? [f + 0.05 * tuck, h + 0.07 * tuck] : k === 2 ? (out && u < 0.47 ? outPaws(u)
    : [f + 0.06 * reach, h + 0.08 * reach]) : [f, h]))
}
/** the least any of it is over what's under it through a hop (leaving out its first and last 3%: on the ground or the floor there) */
function hopClear(h: BoxHop, out = false) {
  const d = { x: h.b.x - h.a.x, z: h.b.z - h.a.z }, n = Math.hypot(d.x, d.z), dir = { x: d.x / n, z: d.z / n }
  let worst = Infinity
  for (let i = 18; i <= 582; i++) {
    const a = boxHopAt(h, (h.T * i) / 600), body = posedBody(a.u, out)
    const low = Math.min(...body.map(([f, u]) => f * Math.sin(a.th) + u * Math.cos(a.th)))
    for (const [f, u] of body) {
      const along = f * Math.cos(a.th) - u * Math.sin(a.th)
      worst = Math.min(worst, a.y - low + f * Math.sin(a.th) + u * Math.cos(a.th) - under(a.x + dir.x * along, a.z + dir.z * along))
    }
  }
  return worst
}
/** whether the cat stood at `p` heading `dir` has its nose and its tail's root inside the box's walls, by `m` at least */
function inside(p: { x: number; z: number }, dir: { x: number; z: number }, m: number) {
  const ends = [CAT_REACH.nose, -CAT_REACH.tail].map((f) => ({ x: p.x + dir.x * f, z: p.z + dir.z * f }))
  return ends.every((e) => Math.abs(e.x) <= BOX_IN.x - m && Math.abs(e.z) <= BOX_IN.z - m)
}
const unit = (a: { x: number; z: number }, b: { x: number; z: number }) => {
  const n = Math.hypot(b.x - a.x, b.z - a.z)
  return { x: (b.x - a.x) / n, z: (b.z - a.z) / n }
}

feature('紙箱，偶爾有小貓進去玩（第 1786 項；第 2011 項起放在後院的紙箱回收區）', () => {
  scenario('路過的貓大約三成會去紙箱玩', ({ given, then }) => {
    given('天氣好、附近沒人、好一陣子沒有貓玩過', (w) => { w.o = CLEAR })
    then(`抽到 ${BOX_SHARE} 以下的會去，以上的不去`, (w) => {
      expect(boxGoes(w.o, 0)).toBe(true)
      expect(boxGoes(w.o, BOX_SHARE - 0.001)).toBe(true)
      expect(boxGoes(w.o, BOX_SHARE)).toBe(false)
      expect(boxGoes(w.o, 0.9)).toBe(false)
    })
  })
  scenario('來討魚的那一趟，一心想著門口，不去紙箱', ({ then }) => {
    then('不去', () => { expect(boxOk({ ...CLEAR, beg: true })).toBe(false) })
  })
  scenario('下雨：紙箱在屋簷外不去；挪到屋簷下就照樣去', ({ given, then, and }) => {
    given('紙箱在門口階梯右邊的碎石上（屋簷外）', (w) => { w.sh = boxSheltered(AT.x, AT.z, EAVE) })
    then('不算在屋簷下，下雨就不去', (w) => {
      expect(w.sh).toBe(false)
      expect(boxOk({ ...CLEAR, wet: true, sheltered: w.sh })).toBe(false)
    })
    and('挪到屋簷下（在店面編輯器裡）：下雨也去', () => {
      expect(boxSheltered(1.2, 4.2, EAVE)).toBe(true)
      expect(boxOk({ ...CLEAR, wet: true, sheltered: true })).toBe(true)
    })
  })
  scenario('收店、盤子還在外面、老闆正要出來摸牠、有人在箱子旁：都不去', ({ then }) => {
    then('都不去', () => {
      for (const k of ['shutting', 'plate', 'petting', 'near'] as const) expect(boxOk({ ...CLEAR, [k]: true }), k).toBe(false)
    })
  })
  scenario(`才有貓玩過，${BOX_REST} 分鐘（遊戲時間）內不再去：「偶爾」`, ({ then }) => {
    then('之內不去，之後才去', () => {
      expect(boxOk({ ...CLEAR, since: BOX_REST - 1 })).toBe(false)
      expect(boxOk({ ...CLEAR, since: BOX_REST })).toBe(true)
    })
  })
  scenario('在箱子裡玩二十秒到兩分鐘，短的多、長的少', ({ given, then }) => {
    given('一千隻貓', (w) => { const r = seeded(1786); w.stays = Array.from({ length: 1000 }, () => boxStay(r())) })
    then('都在二十秒到兩分鐘之間，一半以上不到一分鐘', (w) => {
      for (const s of w.stays) { expect(s).toBeGreaterThanOrEqual(BOX_STAY[0]); expect(s).toBeLessThanOrEqual(BOX_STAY[1]) }
      expect(boxStay(0)).toBe(20)
      expect(boxStay(1)).toBe(120)
      expect(w.stays.filter((s: number) => s < 60).length).toBeGreaterThan(500)
    })
  })
  scenario('在箱子裡的節拍：先安頓，最後坐起來看外面再出來，中間不連著做同一件事，加起來剛好是停留的時間', ({ given, then, and }) => {
    given('各種停留時間的玩法', (w) => {
      const r = seeded(17)
      w.plans = Array.from({ length: 400 }, (_, i) => { const stay = 20 + (100 * i) / 399; return { stay, plan: planBoxBeats(r, stay) } })
    })
    then('第一個是安頓、最後一個是看外面', (w) => {
      for (const { plan } of w.plans) { expect(plan[0].beat).toBe('settle'); expect(plan[plan.length - 1].beat).toBe('look') }
    })
    and('中間不連著重複，每一段都不短於它最短的長度的一半', (w) => {
      for (const { plan } of w.plans) {
        for (let i = 1; i < plan.length; i++) expect(plan[i].beat).not.toBe(plan[i - 1].beat)
        for (const b of plan) expect(b.secs).toBeGreaterThan(BEAT_S[b.beat as keyof typeof BEAT_S][0] * 0.5)
      }
    })
    and('加起來等於停留時間；照時間查得到正在做的那一段', (w) => {
      for (const { stay, plan } of w.plans) {
        expect(plan.reduce((a: number, b: { secs: number }) => a + b.secs, 0)).toBeCloseTo(stay, 6)
        expect(boxBeatAt(plan, 0).beat).toBe('settle')
        expect(boxBeatAt(plan, stay - 0.01).beat).toBe('look')
        expect(boxBeatAt(plan, stay + 5).beat).toBe('look')
      }
    })
  })
  scenario('在箱子裡玩的時候：有人靠近或打雷，縮進箱子裡，不逃走', ({ then }) => {
    then('縮進去', () => {
      const o = { t: 10, stay: 60, wet: false, sheltered: false, near: true, fright: false, free: false, freeBefore: false }
      expect(boxLeave(o)).toBe('duck')
      expect(boxLeave({ ...o, near: false, fright: true })).toBe('duck')
      expect(boxLeave({ ...o, near: false })).toBe('play')
    })
  })
  scenario('有人只從旁邊閃過一下，牠不理；停下來牠才整隻縮下去，人走了過一下再抬起頭（姿勢、位置、打滾都照同一個「縮著」）', ({ given, when, then, and }) => {
    given('坐著看外面', (w) => { w.duck = 0 })
    when('有人在旁邊不到十五分之一秒', (w) => { for (let i = 0; i < 4; i++) w.duck = duckStep(w.duck, true, 1 / 60) })
    then('還是坐著', (w) => { expect(duckDown(w.duck)).toBe(false) })
    and('那個人停在旁邊：不到十分之一秒就縮下去', (w) => {
      for (let i = 0; i < 6; i++) w.duck = duckStep(w.duck, true, 1 / 60)
      expect(duckDown(w.duck)).toBe(true)
      for (let i = 0; i < 60; i++) w.duck = duckStep(w.duck, true, 1 / 60)
    })
    and('走了以後三分之一秒還縮著，不到一秒就再抬起頭', (w) => {
      for (let i = 0; i < 20; i++) w.duck = duckStep(w.duck, false, 1 / 60)
      expect(duckDown(w.duck)).toBe(true)
      for (let i = 0; i < 38; i++) w.duck = duckStep(w.duck, false, 1 / 60)
      expect(duckDown(w.duck)).toBe(false)
    })
  })
  scenario('在箱子裡玩的時候下雨：箱子在屋簷外就出來去躲雨，在屋簷下就待著', ({ then }) => {
    then('屋簷外出來、屋簷下照玩', () => {
      const o = { t: 10, stay: 60, wet: true, sheltered: false, near: false, fright: false, free: false, freeBefore: false }
      expect(boxLeave(o)).toBe('out')
      expect(boxLeave({ ...o, sheltered: true })).toBe('play')
    })
  })
  scenario('玩到一半老闆有空了（打烊、忙完）：出來到門口討魚；一進去老闆就有空的，照樣玩', ({ then }) => {
    then('有空的那一刻出來討魚', () => {
      const o = { t: 10, stay: 60, wet: false, sheltered: false, near: false, fright: false, free: true, freeBefore: false }
      expect(boxLeave(o)).toBe('beg')
      expect(boxLeave({ ...o, freeBefore: true })).toBe('play')
    })
  })
  scenario('玩夠了就出來', ({ then }) => {
    then('時間到出來', () => {
      const o = { t: 60, stay: 60, wet: false, sheltered: false, near: false, fright: false, free: false, freeBefore: false }
      expect(boxLeave(o)).toBe('out')
      expect(boxLeave({ ...o, t: 59.9 })).toBe('play')
    })
  })
  scenario('跳進箱子：從前面斜斜地跳過前緣，整隻在空中都不碰到箱子，落進去時鼻子和尾巴根都在箱壁裡面', ({ given, then, and }) => {
    given('從箱子右前方的地上跳到箱子中間', (w) => { w.h = boxHop(BOX_SPOT.from, BOX_SPOT.land, EARTH, BOX.T) })
    then('在空中整隻都離箱緣、箱底與地面 5 毫米以上（街的單位 0.004）', (w) => { expect(hopClear(w.h)).toBeGreaterThan(0.004) })
    and('落地時鼻子和尾巴根離箱壁 3 毫米以上', () => { expect(inside(BOX_SPOT.land, unit(BOX_SPOT.from, BOX_SPOT.land), 0.003)).toBe(true) })
    and('起跳時整隻在箱子外面（鼻子在垂下的前蓋外）', () => {
      const dir = unit(BOX_SPOT.from, BOX_SPOT.land)
      expect(BOX_SPOT.from.z + dir.z * CAT_REACH.nose).toBeGreaterThan(BOX.D / 2 + BOX.flapOut)
    })
    and('跳一次半秒多，像貓那樣一下就進去', (w) => { expect(w.h.T).toBeGreaterThan(0.45); expect(w.h.T).toBeLessThan(0.75) })
  })
  scenario('跳出箱子：從原路斜斜地跳出去，蹲著準備時整隻在箱子裡，在空中不碰到箱子', ({ given, then, and }) => {
    given('從箱子裡蹲好的地方跳到前面的地上', (w) => { w.h = boxHop(BOX_SPOT.gather, BOX_SPOT.out, BOX.T, EARTH) })
    then('蹲好時鼻子和尾巴根在箱壁裡面', () => { expect(inside(BOX_SPOT.gather, unit(BOX_SPOT.gather, BOX_SPOT.out), 0.003)).toBe(true) })
    and('在空中整隻都離箱緣與地面 5 毫米以上（起跳前前腳先收到胸前，過了前緣才往前伸）', (w) => { expect(hopClear(w.h, true)).toBeGreaterThan(0.004) })
    and('躺著時（沿著箱子長邊）鼻子和尾巴根在箱壁裡面', () => {
      expect(inside({ x: -BOX_SPOT.lie.x, z: BOX_SPOT.lie.z }, { x: 1, z: 0 }, 0.002)).toBe(true)
      expect(inside({ x: BOX_SPOT.lie.x, z: BOX_SPOT.lie.z }, { x: -1, z: 0 }, 0.002)).toBe(true)
    })
  })
  scenario('拍蓋片：先站起來兩手搭上箱緣，拍到快結束放下手、坐回去，整段在這一拍裡做完', ({ given, when, then, and }) => {
    given(`一段 ${BEAT_S.paw[0]} 秒的拍蓋片`, (w) => { w.secs = BEAT_S.paw[0] })
    when('一格一格（每秒六十格）做下去', (w) => {
      const p: BoxPerch = { st: 'no', t: 0 }, seen: PerchStage[] = []
      for (let tt = 0; tt < w.secs; tt += 1 / 60) { perchStep(p, true, tt, w.secs, 1 / 60); if (seen[seen.length - 1] !== p.st) seen.push(p.st) }
      w.seen = seen; w.last = p.st
    })
    then('依序：站起來、手搭上去、拍、放下手、坐回去，再沒站起來', (w) => {
      expect(w.seen).toEqual(['rise', 'reach', 'pat', 'letgo', 'back', 'no'])
    })
    and('這一拍結束時已經坐回去', (w) => { expect(w.last).toBe('no') })
  })
  scenario('拍蓋片的時間不夠站起來又坐回去，就不站起來', ({ then }) => {
    then('剩下的時間不夠就一直坐著', () => {
      const S = PERCH_S, need = S.rise + S.reach + S.letgo + S.back
      const p: BoxPerch = { st: 'no', t: 0 }
      for (let tt = 0; tt < need; tt += 1 / 60) { perchStep(p, true, tt, need, 1 / 60); expect(p.st).toBe('no') }
    })
  })
  scenario('拍到一半有人靠近：先放下手、坐回去，才縮下去，手不會停在半空', ({ given, when, then }) => {
    given('正在拍蓋片', (w) => {
      w.p = { st: 'no', t: 0 } as BoxPerch
      for (let tt = 0; tt < 1.2; tt += 1 / 60) perchStep(w.p, true, tt, 4, 1 / 60)
      expect(w.p.st).toBe('pat')
    })
    when('有人靠近（不再拍）', (w) => {
      w.seen = [] as PerchStage[]
      for (let k = 0; k < 120; k++) { perchStep(w.p, false, 1.2, 4, 1 / 60); if (w.seen[w.seen.length - 1] !== w.p.st) w.seen.push(w.p.st) }
    })
    then('放下手、坐回去，之後才算坐下', (w) => { expect(w.seen).toEqual(['letgo', 'back', 'no']) })
  })
  scenario('每拍一下，手掌落在箱緣上停一下再抬起來，一秒拍不到兩下', ({ then, and }) => {
    then('落下、停在箱緣上、抬起、停在上面', () => {
      expect(patDown(0)).toBe(0)
      expect(patDown(PAT_S.down)).toBe(1)
      expect(patDown((PAT_S.down + PAT_S.on) / 2)).toBe(1)
      expect(patDown(PAT_S.up)).toBeCloseTo(0, 6)
      expect(patDown(PAT_S.every + PAT_S.down)).toBe(1)
    })
    and('三秒拍五下：每落下一次算一下', () => {
      expect(patsBy(0)).toBe(0)
      expect(patsBy(PAT_S.down)).toBe(1)
      expect(patsBy(3)).toBe(5)
      expect(1 / PAT_S.every).toBeLessThan(2)
    })
  })
  scenario('打滾：先躺好、轉好方向才開始；有人靠近、被點、還在坐著或轉身時不開始；被打斷後這一段不再滾', ({ given, then, and }) => {
    given('躺好在打滾的那一段，時間還夠', (w) => {
      w.o = { beat: 'roll', duck: false, poke: false, perched: false, turning: false, there: true, over: false, rolled: false, left: 4 } as RollNow
    })
    then('開始滾', (w) => { expect(rollMay(w.o)).toBe(true) })
    and('還沒躺到位置、還在轉身、剛被打斷還沒翻回來、這一段滾過了、剩下的時間不夠：不滾', (w) => {
      for (const k of ['duck', 'poke', 'perched', 'turning', 'over', 'rolled'] as const) expect(rollMay({ ...w.o, [k]: true }), k).toBe(false)
      expect(rollMay({ ...w.o, there: false })).toBe(false)
      expect(rollMay({ ...w.o, left: ROLL_MIN - 0.01 })).toBe(false)
      expect(rollMay({ ...w.o, beat: 'hide' })).toBe(false)
    })
  })
  scenario('箱子被踢一下會晃，晃幾下就停，不會晃過頭', ({ given, when, then }) => {
    given('一個靜止的箱子', (w) => { w.s = { a: 0, v: 0 } })
    when('貓跳進去（往旁邊一推）', (w) => { w.s.v = 0.5; w.most = 0; for (let i = 0; i < 300; i++) { springStep(w.s, 1 / 60, SWAY.rock.w, SWAY.rock.zeta); w.most = Math.max(w.most, Math.abs(w.s.a)) } })
    then('最多晃到上限以內，五秒後幾乎停住', (w) => {
      expect(w.most).toBeLessThan(SWAY.rock.most)
      expect(Math.abs(w.s.a)).toBeLessThan(0.001)
      expect(Math.abs(w.s.v)).toBeLessThan(0.01)
    })
  })
  // (its way along the front as strayCats makes it, near enough: in round the +x corner, along the front's line, out round the other)
  const LANE = 4.806, WAY = [{ x: 2.6, z: 5.6 }, { x: 2.6, z: LANE }, { x: -0.9, z: LANE }, { x: -0.9, z: 5.6 }]
  const SNIFF = { x: AT.x + BOX_SPOT.sniff.x, z: AT.z + BOX_SPOT.sniff.z }
  scenario('沿著店門口走的貓，在離紙箱最近的地方前一點轉過去；離太遠、太靠近進出的地方、或那裡有自己要停的點，就不去', ({ given, then, and }) => {
    given('從右邊轉角進來、沿著店門口往左走的一趟', (w) => { w.at = boxTurnOff(WAY, SNIFF, LANE, [], 0.35) })
    then('轉過去的地方在門口的線上、紙箱前那一點的右邊一點（斜著走過去）', (w) => {
      // (0.794 down the side, then along the front to the spot's x, less its lead)
      const s = 0.794 + (2.6 - SNIFF.x)
      expect(w.at).toBeCloseTo(s - BOX_TURN.lead, 3)
    })
    and('門口的線離紙箱前太遠（超過伸手可及的範圍），不去', () => {
      expect(boxTurnOff(WAY.map((p) => ({ x: p.x, z: p.z + 0.8 })), SNIFF, LANE + 0.8, [], 0.35)).toBeNull()
    })
    and('那附近有牠自己要停下來的點（坐下、聞東西），不去', (w) => {
      expect(boxTurnOff(WAY, SNIFF, LANE, [w.at + 0.3], 0.35)).toBeNull()
      expect(boxTurnOff(WAY, SNIFF, LANE, [w.at + 0.3 + BOX_TURN.clear + 0.2], 0.35)).not.toBeNull()
    })
    and('紙箱就在牠剛走進來的地方（還沒完全出現），不去', () => {
      // (in round the corner from just off the front: the box's spot 0.3 along its way, faded in by 0.35)
      const near = [{ x: 2.6, z: LANE + 0.2 }, ...WAY.slice(1)]
      expect(boxTurnOff(near, { x: 2.5, z: 4.66 }, LANE, [], 0.35)).toBeNull()
    })
  })
  scenario('紙箱靠在側牆腳邊（第 1816 項，店主：「紙箱移到這位置」）：貓從側邊那條土地走過來，轉過去玩；被叫去門口吃飯時沿著側邊、繞過轉角過去', ({ given, then, and }) => {
    // (as the shop has it: the side strip's line, a cat in from 1.3 back along it, round the corner, along the front)
    const SIDE = 2.422, IN = 2.616, ROUND = 0.2, BOX_AT = { x: 1.95, z: 3.64 }, POT = { x: [1.775, 2.022], z: [3.966, 4.259] }
    const at = (p: { x: number; z: number }) => ({ x: BOX_AT.x + p.z, z: BOX_AT.z - p.x })
    const way = [{ x: SIDE, z: IN }, { x: SIDE, z: LANE - ROUND }, { x: SIDE - ROUND, z: LANE }, { x: -4.7, z: LANE }, { x: -4.9, z: IN }]
    given('紙箱正面朝外（轉了 90 度），貓走的是側邊那條線', (w) => { w.line = boxLine(Math.PI / 2, LANE, [-4.909, SIDE]); expect(w.line).toEqual({ x: SIDE }); expect(boxLine(0, LANE, [-4.909, SIDE])).toBe(LANE) })
    then('從側邊走進來的，在紙箱前轉過去', (w) => { w.at = boxTurnOff(way, at(BOX_SPOT.sniff), w.line, [], 0.35); expect(w.at).toBeCloseTo(at(BOX_SPOT.sniff).z - IN - BOX_TURN.lead, 3) })
    and('從另一頭走過來、要從這邊離開的，也會轉過去', (w) => { expect(boxTurnOff([...way].reverse(), at(BOX_SPOT.sniff), w.line, [], 0.35)).not.toBeNull() })
    and('只在店門口走動、不經過側邊的，不去', (w) => { expect(boxTurnOff([{ x: 1.5, z: LANE }, { x: -4.7, z: LANE }], at(BOX_SPOT.sniff), w.line, [], 0.35)).toBeNull() })
    and('從紙箱去門口吃飯的路沒有穿過竹子盆，最後走到門口的線上', (w) => {
      const pts = boxToFront(at(BOX_SPOT.out), { x: 1.4, z: LANE }, w.line, LANE, ROUND)
      expect(pts[pts.length - 1]).toEqual({ x: 1.4, z: LANE })
      for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 20; k++) {
        const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / 20, z = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k / 20
        expect(x > POT.x[0] - 0.08 && x < POT.x[1] + 0.08 && z > POT.z[0] - 0.08 && z < POT.z[1] + 0.08).toBe(false)
      }
    })
    and('紙箱在門口前面的時候照舊直接走過去', () => { expect(boxToFront({ x: 1, z: 4.6 }, { x: 0.5, z: LANE }, LANE, LANE, ROUND)).toEqual([{ x: 1, z: 4.6 }, { x: 0.5, z: LANE }]) })
  })
  scenario('跳出來以後回到原來的路上，接著往前走，不往回走', ({ given, then, and }) => {
    given('在紙箱前跳出來的地方，原來從門口的線上轉出去的那一點', (w) => {
      w.s0 = boxTurnOff(WAY, SNIFF, LANE, [], 0.35)
      w.out = { x: AT.x + BOX_SPOT.out.x, z: AT.z + BOX_SPOT.out.z }
      w.s1 = boxRejoin(WAY, w.s0, w.out)
    })
    then('接回去的地方在轉出去的地方之後', (w) => { expect(w.s1).toBeGreaterThan(w.s0) })
    and('是離跳出來的地方最近的那一點再往前一點', (w) => {
      const s = 0.794 + (2.6 - w.out.x)
      expect(w.s1).toBeCloseTo(Math.max(s, w.s0) + REJOIN_ON, 3)
    })
  })
  scenario('箱子晃的時候，裡面的貓跟著箱底傾斜', ({ then, and }) => {
    // (the box's floor's height at a point of its frame, rocked about x by a and about z by b (small angles): b x - a z)
    const slope = (a: number, b: number, dx: number, dz: number) => b * dx - a * dz
    then('箱子往前倒（往街那邊），面向街的貓頭朝下、不側傾', () => {
      const t = rockTilt(0.1, 0, 0)
      expect(t.th).toBeCloseTo(-0.1, 6)
      expect(t.tz).toBeCloseTo(0, 6)
    })
    and('箱子右端翹起，面向右的貓頭朝上，面向街的貓左邊（右手邊是右端）往下', () => {
      expect(rockTilt(0, 0.1, Math.PI / 2).th).toBeCloseTo(0.1, 6)
      expect(rockTilt(0, 0.1, 0).tz).toBeCloseTo(0.1, 6)
    })
    and('不管貓面向哪裡，頭的高低與身體的側傾都等於箱底在那個方向上的坡度', () => {
      for (const psi of [0, 0.7, 1.9, -2.4]) {
        const a = 0.07, b = -0.05, t = rockTilt(a, b, psi)
        // (its front: along its heading; its left: its heading turned a quarter to its left, (cos psi, -sin psi) in the box's frame)
        expect(t.th).toBeCloseTo(slope(a, b, Math.sin(psi), Math.cos(psi)), 6)
        expect(t.tz).toBeCloseTo(slope(a, b, Math.cos(psi), -Math.sin(psi)), 6)
      }
    })
  })
})
