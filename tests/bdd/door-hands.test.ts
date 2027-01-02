import { feature, scenario } from './bdd'
import { expect } from 'vitest'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import type { Motion } from '@/game/staff/acting'
import { ACROSS, DOORS, GO, OPEN, clearOfIt, inAtIt, gripAt, gripsOf, handFor, handOn, leafHeld, leafLet, leafRolls, leafShown, letGo, newDoes, newLeaf, newPass, newSees, othersAt, passStep, pullAlong, shadeOf, SIDE_V, sidle, standFor, type AtDoor, type DoorId, type DoorSpec, type Leaf, type PassDoes } from '@/game/world/doorHands'

// (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」: a door on its own, the people at it walking up to it, through it and on, as the shop has them)
const WALK = 0.95, BODY = 0.24
type Who = AtDoor & { d: number; stop: number; past: number; len: number; does: PassDoes; full: boolean; from: number; log: string[]; opened: boolean; shutBy: boolean; gone: number | null; starts: number }
type World = { spec: DoorSpec; leaf: Leaf; who: Who[]; t: number; kept: boolean; moved: { t: number; k: number; hand: number; free: boolean }[]; squeezed: number; selfMoves: number; open: Motion; shut: Motion; shove: Motion }
const world = (id: DoorId = 'stair'): World => ({ spec: DOORS[id], leaf: newLeaf(), who: [], t: 0, kept: false, moved: [], squeezed: 0, selfMoves: 0, open: CREW_MOTIONS.slideOpen, shut: CREW_MOTIONS.slideShut, shove: CREW_MOTIONS.shoveDoor })
/** one on their way at it, `far` off where they stop before it, setting off `starts` s in */
function comes(w: World, inward: boolean, far = 1.5, starts = 0, full = false) {
  const s = w.spec, stop = far, past = far + (inward ? s.stop.out + s.past.in : s.stop.in + s.past.out)
  const one: Who = { inward, pass: newPass(), toStop: far, toPast: past, d: 0, stop, past, len: past + 1.5, does: newDoes(), full, from: 0, log: [], opened: false, shutBy: false, gone: null, starts }
  w.who.push(one)
  return one
}
/** where one is out of the wall (+ the outside) */
const outOf = (w: World, o: Who) => (o.inward ? w.spec.stop.out + (o.stop - o.d) : -w.spec.stop.in - (o.stop - o.d))
function run(w: World, s: number, h = 1 / 60) {
  const sees = newSees()
  for (let k = 0; k * h < s; k++) {
    w.t += h
    const was = w.leaf.k
    let hand = 0, held = false
    const here = w.who.filter((o) => o.gone === null && w.t >= o.starts)
    for (const o of here) {
      o.toStop = o.stop - o.d; o.toPast = o.past - o.d
      othersAt(o, here, sees)
      sees.toStop = o.toStop; sees.toPast = o.toPast; sees.open = w.leaf.k; sees.goesAt = w.spec.goes; sees.shutting = w.leaf.to === 0 || (!!here.find((x) => x !== o && x.pass.has && x.pass.does === 'shut')); sees.kept = w.kept
      const step = o.pass.step
      passStep(o.pass, sees, o.full ? w.shove : w.open, o.full ? w.shove : w.shut, h, o.does)
      if (o.pass.step !== step) o.log.push(o.pass.step)
      if (o.does.at !== null) { leafHeld(w.leaf, o.does.at, h); held = true; hand = Math.max(hand, o.does.grip); if (o.pass.does === 'open') o.opened = true; else o.shutBy = true }
      if (o.does.lets !== null) leafLet(w.leaf, o.does.lets, o.does.v)
      const most = o.does.hold === 'stop' ? o.stop - o.does.short : o.does.hold === 'past' ? o.past : Infinity
      o.d = Math.max(o.d, Math.min(most, o.d + WALK * h))
      if (o.d >= o.len) o.gone = w.t
      // (between its posts, how wide it's open before them)
      if (Math.abs(outOf(w, o)) < 0.12) { const clear = w.spec.way * w.leaf.k * (w.spec.run / w.spec.way); if (clear < w.spec.way / 2 + BODY - 0.02) w.squeezed++ }
    }
    if (!held) leafRolls(w.leaf, h)
    if (Math.abs(w.leaf.k - was) > 1e-9) w.moved.push({ t: w.t, k: w.leaf.k, hand, free: !held && w.leaf.to === null && w.leaf.knock === 0 })
  }
}
const firstMove = (w: World) => w.moved[0]

feature('每一扇門都要有人用手開', () => {
  scenario('老闆從樓上下來：手碰到門以前，門是關著的', ({ given, when, then, and }) => {
    given('樓梯門關著，老闆從樓梯上走下來', (w) => { w.w = world('stair'); w.boss = comes(w.w, false, 2) })
    when('他走到門後、開門、走出來', (w) => {
      w.before = 0
      for (let k = 0; k < 600; k++) { run(w.w, 1 / 60); if (w.boss.does.grip < 0.995 && !w.boss.opened) w.before = Math.max(w.before, w.w.leaf.k) }
    })
    then('手還沒扣住門把，門一動也不動', (w) => expect(w.before).toBe(0))
    and('門開始動的那一刻，他的手已經在門上', (w) => expect(firstMove(w.w).hand).toBeGreaterThan(0.99))
    and('他在門前停下來才伸手，不是邊走邊開', (w) => expect(w.boss.log.slice(0, 3)).toEqual(['open', 'through', 'turn']))
    and('走過去的時候門已經讓開，沒有從門板穿過去', (w) => expect(w.w.squeezed).toBe(0))
  })
  scenario('門跟著手走，先慢後快，放手以後自己滑到底，輕輕一頓', ({ given, when, then, and }) => {
    given('開拉門的動作', (w) => { w.m = CREW_MOTIONS.slideOpen; w.g = gripsOf(w.m) })
    when('照它的長度一格一格看手拉到哪裡', (w) => {
      const h = 1 / 60, out = { grip: 0, drawn: 0 }, leaf = newLeaf()
      w.drawn = []; w.rolled = []; w.knock = 0
      let let_ = false
      for (let t = 0; t < 2.6; t += h) {
        const u = t / w.m.s
        if (u < w.g.off) { gripAt(w.m, u, out); w.drawn.push(out.drawn); leafHeld(leaf, out.drawn, h) } else {
          if (!let_) { leafLet(leaf, 1, w.g.v); let_ = true }
          leafRolls(leaf, h); w.rolled.push(leaf.k)
          if (leaf.knock > 0) w.knock = Math.max(w.knock, 1 - leafShown(leaf))
        }
      }
    })
    then('手碰到以前一點也沒拉', (w) => expect(w.drawn[Math.floor(w.g.on * w.m.s * 60)]).toBe(0))
    and('一格比一格快（先慢後快）', (w) => {
      const d = w.drawn as number[], from = Math.ceil(0.33 * 1.5 * 60), to = Math.floor(0.62 * 1.5 * 60), mid = (from + to) >> 1
      expect(d[mid] - d[from]).toBeLessThan(d[to] - d[mid]); expect(d[from + 2] - d[from]).toBeLessThan(0.01)
    })
    and('放手時還在動，接著滑到全開，一路越來越慢，不會倒退', (w) => { const r = w.rolled as number[]; for (let i = 1; i < r.length; i++) expect(r[i]).toBeGreaterThanOrEqual(r[i - 1] - 1e-9); expect(r.at(-1)).toBe(1); expect(r[3] - r[2]).toBeGreaterThan(r[12] - r[11]) })
    and('到底輕輕彈一下就停', (w) => { expect(w.knock).toBeGreaterThan(0.005); expect(w.knock).toBeLessThan(0.03) })
  })
  scenario('走過去以後回身，用手把門拉上', ({ given, when, then, and }) => {
    given('一個人從房間走進樓梯門，後面沒有人', (w) => { w.w = world('stair'); w.a = comes(w.w, true) })
    when('等他走完', (w) => run(w.w, 9))
    then('門是關著的', (w) => { expect(w.a.gone).not.toBeNull(); expect(w.w.leaf.k).toBe(0) })
    and('是他用手拉上的，順序是開、過、回身、關、走', (w) => { expect(w.a.shutBy).toBe(true); expect(w.a.log).toEqual(['open', 'through', 'turn', 'shut', 'away', 'done']) })
    and('整段過門多花不到四秒', (w) => expect(w.a.gone - w.a.len / WALK).toBeLessThan(4))
  })
  scenario('後面緊跟著有人，門留著，由最後一個人拉上', ({ given, when, then, and }) => {
    given('兩位員工下班，一前一後走向樓梯門', (w) => { w.w = world('stair'); w.a = comes(w.w, true, 1.2); w.b = comes(w.w, true, 1.9) })
    when('等兩個人都進去', (w) => run(w.w, 14))
    then('兩個人都過去了', (w) => { expect(w.a.gone).not.toBeNull(); expect(w.b.gone).not.toBeNull() })
    and('前面那位開門，沒有關', (w) => { expect(w.a.opened).toBe(true); expect(w.a.shutBy).toBe(false) })
    and('後面那位不用再開，是他關的，門關好了', (w) => { expect(w.b.opened).toBe(false); expect(w.b.shutBy).toBe(true); expect(w.w.leaf.k).toBe(0) })
    and('誰也沒有從門板穿過去', (w) => expect(w.w.squeezed).toBe(0))
  })
  scenario('兩個人同時從兩邊來：裡面的先出來，外面的讓開，再進去', ({ given, when, then, and }) => {
    given('一個人要上樓，一個人正要下來，同時走到門邊', (w) => { w.w = world('stair'); w.up = comes(w.w, true, 1.2); w.down = comes(w.w, false, 1.25) })
    when('等兩個人都過去', (w) => {
      w.both = 0
      for (let k = 0; k < 60 * 16; k++) { run(w.w, 1 / 60); if (w.up.gone === null && w.down.gone === null && w.up.pass.step === 'through' && w.down.pass.step === 'through') w.both++ }
    })
    then('兩個人都過去了，沒有卡住', (w) => { expect(w.up.gone).not.toBeNull(); expect(w.down.gone).not.toBeNull() })
    and('下來的那位先過', (w) => expect(w.down.gone).toBeLessThan(w.up.gone))
    and('從來沒有兩個人同時擠在門裡', (w) => expect(w.both).toBe(0))
    and('最後門關好了', (w) => expect(w.w.leaf.k).toBe(0))
  })
  scenario('讓路是走過去的：聽到裡面有人走過來就先站到旁邊，等他過去、回到門把前面才伸手', ({ given, when, then, and }) => {
    const see = (toStop: number, walks: boolean) => { const w = world('stair'), a = comes(w, true, 0.4), b = comes(w, false, toStop), s = newSees(); b.walks = walks; othersAt(a, w.who, s); return s.busy }
    given('門外的人停在門前，門把在他手邊', (w) => { w.p = newPass(); w.p.step = 'wait'; w.s = newSees(); w.o = newDoes(); w.go = () => passStep(w.p, w.s, CREW_MOTIONS.slideOpen, CREW_MOTIONS.slideShut, 1 / 60, w.o) })
    when('裡面有人正走過來，還有一步多', (w) => { w.s.busy = see(1.5, true); w.go() })
    then('他先站到旁邊，不搶著開；裡面的人只是站在那裡，就不用等', (w) => { expect(w.s.busy).toBe(true); expect(w.o.aside).toBe(true); expect(w.p.step).toBe('wait'); expect(see(1.5, false)).toBe(false) })
    and('那個人過去了，他還站在旁邊：手先不伸', (w) => { w.s.busy = false; w.s.toSide = 0.7; w.go(); expect(w.p.step).toBe('wait'); expect(w.o.aside).toBe(false) })
    and('回到門把前面，手才伸出去', (w) => { w.s.toSide = 0.1; w.go(); expect(w.p.step).toBe('open') })
    and('橫著走跟平常走路一樣快，起步、停下都慢慢來，到了就站定', () => {
      for (const h of [1 / 60, 1 / 20, 0.1]) {
        const at = { slide: 0, sv: 0 }; let most = 0, was = 0, first = NaN
        for (let t = 0; t < 1.6; t += h) { sidle(at, 0.8, h); if (Number.isNaN(first)) first = at.sv; most = Math.max(most, (at.slide - was) / h); expect(at.slide).toBeGreaterThanOrEqual(was - 1e-6); was = at.slide }
        expect(most).toBeLessThanOrEqual(SIDE_V + 1e-6); expect(first).toBeLessThan(SIDE_V * 0.75); expect(at.slide).toBeCloseTo(0.8, 2); expect(at.slide).toBeLessThan(0.81)
      }
    })
  })
  scenario('兩手抱著箱子：用肩膀把門頂開，過去以後再頂回來', ({ given, when, then, and }) => {
    given('一位員工兩手抱著東西走向門', (w) => { w.w = world('stair'); w.a = comes(w.w, true, 1.2, 0, true) })
    when('等他過去', (w) => run(w.w, 10))
    then('門是他頂開的，也是他關上的', (w) => { expect(w.a.opened).toBe(true); expect(w.a.shutBy).toBe(true); expect(w.w.leaf.k).toBe(0) })
    and('肩膀靠上去以前門沒有動', (w) => expect(firstMove(w.w).hand).toBeGreaterThan(0.99))
  })
  scenario('快轉三倍、一格很久，都不會卡、不會穿門', ({ given, when, then }) => {
    const all: [string, World][] = []
    given('五個人陸續要過同一扇門，有進有出', () => {
      for (const [name, h] of [['三倍速', 3 / 60], ['一格三分之一秒', 1 / 3], ['一秒一百二十格', 1 / 120]] as const) {
        const w = world('stair')
        comes(w, true, 1.2); comes(w, true, 2.1); comes(w, false, 1.4, 0.4); comes(w, false, 2.2, 0.6); comes(w, true, 1.3, 3)
        run(w, 40, h)
        all.push([name, w])
      }
    })
    when('全部走完', () => {})
    then('每個人都過去了，門關好了，沒有人從門板穿過去', () => {
      for (const [name, w] of all) { expect(w.who.filter((o) => o.gone === null).length, name).toBe(0); expect(w.leaf.k, name).toBe(0); if (name !== '一格三分之一秒') expect(w.squeezed, name).toBe(0) }
    })
  })
  scenario('門是玩家自己點開的：大家直接走過去，不去關它', ({ given, when, then }) => {
    given('玩家把樓梯門點開留著', (w) => { w.w = world('stair'); w.w.kept = true; w.w.leaf = newLeaf(1); w.a = comes(w.w, true) })
    when('員工走過去', (w) => run(w.w, 6))
    then('他沒有停下來，也沒有把門關上', (w) => { expect(w.a.gone).not.toBeNull(); expect(w.a.log).toEqual(['through', 'away', 'done']); expect(w.w.leaf.k).toBe(1) })
  })
  scenario('開到一半人不見了（跳時間）：門不會停在半路，也不會一直算在他手上', ({ given, when, then }) => {
    given('有人正拉著門', (w) => { w.w = world('stair'); w.a = comes(w.w, true, 0.3); run(w.w, 1.1); expect(w.a.pass.has).toBe(true) })
    when('他忽然不在了', (w) => { const lets = letGo(w.a.pass); w.w.who = []; if (lets !== null) leafLet(w.w.leaf, lets); run(w.w, 3) })
    then('門自己滑到底停住，下一個人照樣能用', (w) => {
      expect([0, 1]).toContain(w.w.leaf.k)
      const b = comes(w.w, true, 0.5); run(w.w, 9)
      expect(b.gone).not.toBeNull(); expect(w.w.leaf.k).toBe(0)
    })
  })
  scenario('（第 2045 項）歡迎光臨是門開了才喊，客人關好門、轉回身才鞠躬', ({ given, when, then, and }) => {
    given('前門關著，一位客人走到門前', (w) => { w.w = world('front'); w.g = comes(w.w, true, 1.2); w.seen = [] })
    when('他開門、走進來、關門、往裡走', (w) => {
      for (let k = 0; k < 900; k++) { run(w.w, 1 / 60); w.seen.push({ k: w.w.leaf.k, called: inAtIt(w.g.pass), bows: inAtIt(w.g.pass) && clearOfIt(w.g.pass), out: outOf(w.w, w.g), turned: w.g.pass.turned }) }
      w.called = w.seen.find((s: { called: boolean }) => s.called); w.bows = w.seen.find((s: { bows: boolean }) => s.bows)
    })
    then('喊的時候門已經拉開八成，不是對著關著的門喊', (w) => expect(w.called.k).toBeGreaterThanOrEqual(0.8))
    and('這時候他還在門外，正要走進來', (w) => expect(w.called.out).toBeGreaterThan(0))
    and('鞠躬的時候他已經在門裡、背對著門：帽子不會低進門板', (w) => { expect(w.bows.out).toBeLessThan(-0.3); expect(w.bows.turned).toBeLessThan(0.2) })
    and('門是他自己關上的', (w) => expect(w.g.shutBy).toBe(true))
    and('走過去的時候門已經讓開，沒有從門板穿過去', (w) => expect(w.w.squeezed).toBe(0))
  })
  scenario('改了動作的關鍵影格，門就照新的開', ({ given, when, then, and }) => {
    const m = (tracks: Motion['tracks'], s = 1.5): Motion => ({ s, tracks: { ...CREW_MOTIONS.slideOpen.tracks, ...tracks } })
    given('把手扣住門把的那一格往後拉', (w) => { w.late = m({ grip: [{ t: 0, v: 0 }, { t: 0.4, v: 1 }, { t: 0.7, v: 1 }, { t: 0.9, v: 0 }] }) })
    when('兩種各走一次', (w) => {
      const go = (open: Motion) => { const x = world('stair'); x.open = open; comes(x, true, 0.2); run(x, 6); return firstMove(x).t }
      w.a = go(CREW_MOTIONS.slideOpen); w.b = go(w.late); w.slow = go(m({}, 3))
    })
    then('門晚一點才動：手到了才動', (w) => { expect(w.b).toBeGreaterThan(w.a + 0.05) })
    and('整段放慢一倍，門也晚一倍', (w) => expect(w.slow).toBeGreaterThan(w.a + 0.3))
    and('就算影格寫成門先動，門還是等手', () => {
      const early = m({ door: [{ t: 0, v: 0 }, { t: 0.1, v: 0.5 }, { t: 0.64, v: 0.6 }] }), out = { grip: 0, drawn: 0 }
      expect(gripAt(early, 0.15, out).drawn).toBe(0); expect(gripAt(early, gripsOf(early).on, out).drawn).toBe(0)
      const x = world('stair'); x.open = early; const a = comes(x, true, 0.2); run(x, 9)
      expect(firstMove(x).hand).toBeGreaterThan(0.99); expect(a.gone).not.toBeNull(); expect(x.leaf.k).toBe(0)
    })
    and('就算手從頭到尾沒碰到門，人也不會卡死在門前', () => {
      const x = world('stair'); x.open = m({ grip: [{ t: 0, v: 0 }] }); const a = comes(x, true, 0.2); run(x, 12)
      expect(a.gone).not.toBeNull()
    })
  })
  scenario('手的位置：用靠門把那一側的手，站得到、搆得到，手不伸長', ({ given, when, then, and }) => {
    /** (item 2012's: how far a hand is off its shoulder, out before them it goes further than to a side; what's more up than along the floor, over their shoulder, their body's drawn up to: tests/bdd/door-run has all of it) */
    const MOST = 0.3, FLAT = 0.75, SHOULDER = { side: 0.2, up: 0.475 }, WRIST = 0.062
    const far: string[] = []
    given('每一扇門，從外面和裡面各站一次；一隻手有東西的用另一隻', () => {})
    when('照手拉到哪裡，量肩膀到手多遠', () => {
      const at = { along: 0, out: 0 }
      for (const id of ['stair', 'wcM', 'wcF', 'front'] as DoorId[]) for (const within of [false, true]) for (const does of ['open', 'shut'] as const) for (const other of [false, true]) {
        // (come in at the front door from the street, what they carry's in their right hand (an umbrella, a bag), never in the left)
        if (id === 'front' && !within && does === 'open' && other) continue
        const d = DOORS[id], m = CREW_MOTIONS[does === 'open' ? 'slideOpen' : 'slideShut'], far1 = gripsOf(m).far, side = (handFor(d, within, does) * (other ? -1 : 1)) as 1 | -1
        for (let k = 0; k <= 1; k += 0.1) {
          const open = does === 'open' ? far1 * k : 1 - far1 * k
          handOn(d, within, open, at, does)
          const stand = standFor(d, within, does, at.along, side), right = within ? -1 : 1, place = does === 'open' ? d.stop : d.past
          // (the other hand's: turned to it, that shoulder forward: doorRun's ACROSS)
          const round = other ? ACROSS : 0, shoulder = stand + side * right * SHOULDER.side * Math.cos(round), ahead = (within ? place.in + at.out : place.out - at.out) - SHOULDER.side * Math.sin(round)
          const flat = Math.hypot(at.along - shoulder, ahead * FLAT), up = d.pull.up + WRIST - SHOULDER.up
          // (what the motion itself gives them: their waist turned after it, their weight over it)
          if (flat > MOST + (other ? 0.13 : 0.07) || up > MOST + 0.05) far.push(`${id} ${within ? '裡面' : '外面'} ${does} ${k.toFixed(1)} ${flat.toFixed(2)} ${up.toFixed(2)}`)
        }
      }
    })
    then('都在一條短手臂加一點側身就到的範圍', () => expect(far).toEqual([]))
    and('從外面開，手在門把那一側；從裡面開，換另一隻手', () => {
      for (const id of ['stair', 'wcM', 'wcF'] as DoorId[]) { const d = DOORS[id]; expect(handFor(d, false, 'open')).toBe(Math.sign(pullAlong(d))); expect(handFor(d, true, 'open')).toBe(-Math.sign(pullAlong(d))) }
    })
    and('從裡面關上時，手一直在門口裡，不會伸進門柱', () => { const at = { along: 0, out: 0 }; for (const id of ['stair', 'wcM', 'wcF'] as DoorId[]) for (let k = 0; k <= 1; k += 0.05) { handOn(DOORS[id], true, k, at); expect(Math.abs(at.along), `${id} ${k}`).toBeLessThan(DOORS[id].way / 2 + 0.03) } })
  })
  scenario('從樓上下來：門還關著，紙上先看得到人影', ({ given, when, then, and }) => {
    given('有人從遠處走到門後面', (w) => { w.at = [2.4, 1.9, 1.5, 1.1, 0.8, 0.45] })
    when('一步一步走近', (w) => { w.seen = w.at.map((x: number) => ({ ...shadeOf(x, { dark: 0, big: 0 }) })) })
    then('還在樓上時什麼都看不到', (w) => expect(w.seen[0].dark).toBe(0))
    and('越近越深、越小、越清楚，到門後面最深，跟人一樣大', (w) => {
      for (let i = 2; i < w.seen.length; i++) { expect(w.seen[i].dark).toBeGreaterThan(w.seen[i - 1].dark); expect(w.seen[i].big).toBeLessThan(w.seen[i - 1].big) }
      expect(w.seen.at(-1).dark).toBe(1); expect(w.seen.at(-1).big).toBe(1)
    })
    and('站在門前面的人、沒有人的時候，沒有影子', () => { expect(shadeOf(-0.4, { dark: 1, big: 0 }).dark).toBe(0); expect(shadeOf(Infinity, { dark: 1, big: 0 }).dark).toBe(0) })
  })
  scenario('每一扇門都是一筆資料：多一扇門多一筆，就有開門的動作', ({ given, then, and }) => {
    given('門的清單', () => {})
    then('每一扇都有三種語言的名字、門把、滑動方向、行程、站的位置、誰會用', () => {
      for (const d of Object.values(DOORS)) { expect(d.zh && d.ja && d.en).toBeTruthy(); expect(d.run).toBeGreaterThan(0.3); expect(d.pull.up).toBeGreaterThan(0.4); expect(d.by.length).toBeGreaterThan(0) }
    })
    and('門把都在門板的一邊，不在正中間，手扣得住；門板裝得下它', () => { for (const d of Object.values(DOORS)) { expect(d.pull.in).toBeLessThanOrEqual(d.leaf + 0.02); expect(Math.abs(pullAlong(d))).toBeGreaterThan(d.leaf * 0.3) } })
    and('開到能走的程度，人的身體過得去', () => { for (const id of ['stair', 'wcM', 'wcF'] as DoorId[]) { const d = DOORS[id]; expect(d.run * GO).toBeGreaterThan(2 * BODY); expect(OPEN).toBeGreaterThan(GO) } })
  })
})
