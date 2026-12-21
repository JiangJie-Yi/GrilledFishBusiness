// 備用金抽屜與它的鑰匙（第 1399 項，店主：「抽屜裡塞滿錢，作為備用金」「然後抽屜增加鎖孔」；第 1589 項，店主：「都集中在側邊，像掛鑰匙圈那樣，然後統一由這支開啟或鎖這兩個抽屜」）：
// 平板底下胡桃木台的兩個抽屜平常鎖著，鑰匙掛在台子側面的鑰匙圈上；要開一個抽屜（收銀員要），鑰匙從圈上取下、插進它的鎖、轉開，抽屜才拉開；不要了，推回去、轉回上鎖、掛回圈上。
// 第 1637 項，店主：「這個鑰匙的用法，應是用拖曳的方式。」「像是拖曳老闆或貓那樣」「接觸到物件在觸發」：玩家按住老闆的鑰匙圈拖著走，鑰匙碰到鎖才插進去開鎖；點鎖著的抽屜不再自己飛過去
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { clickDrawer, doKeyStep, feelLocks, grabFor, hangKey, holdKey, keepReady, KEY_GLIDE, KEY_NEAR, KEY_STEP_S, KEY_TOUCH, keyAim, keyPathAt, keyWayPoints, letGoKey, LOCKS_START, nearFor, newKeyFeel, newKeyRun,
  nextKeyStep, runKeys, touchLock, type DrawerWant, type FrontBox, type KeyRun, type KeyStep, type StandBox, type StandLocks } from '@/game/money/spareDrawer'

/** a step as it's written in the scenarios: what's done, and to which drawer (or from which to which) */
const named = (b: KeyStep) => (b.do === 'carry' ? `carry ${b.drawer}→${b.to}` : b.drawer === null ? b.do : `${b.do} ${b.drawer}`)
/** the drawer wanted open after it's asked for again (none, if it was it) */
const toggle = (want: DrawerWant, k: 0 | 1): DrawerWant => (want === k ? null : k)
/** the steps, one after another, from `s` till there's none left to do toward `want` */
const stepsTo = (s: StandLocks, want: DrawerWant) => {
  const done: string[] = []
  for (let guard = 0; guard < 20; guard++) {
    const step = nextKeyStep(s, want)
    if (!step) break
    done.push(named(step))
    s = doKeyStep(s, step)
  }
  return { s, done }
}
/** a run played for `secs` s at 60 frames a second, each drawer right in whenever it's been pushed (it slides back by itself) */
const play = (r: KeyRun, secs: number, home: (k: 0 | 1) => boolean = (k) => !r.now.drawers[k].out) => {
  const began: KeyStep[] = []
  for (let f = 0; f < Math.round(secs * 60); f++) { const b = runKeys(r, 1 / 60, home); if (b) began.push(b) }
  return began.map(named)
}
/** (item 1637) the same, every step begun written down (two begun in one frame, a push and the lock after it, and one begun between frames
 * by a touch, touchLock's insert, too) */
const watch = (r: KeyRun, secs: number, home: (k: 0 | 1) => boolean = (k) => !r.now.drawers[k].out) => {
  const began: KeyStep[] = []
  let last = r.step
  if (last) began.push(last)
  for (let f = 0; f < Math.round(secs * 60); f++) {
    const b = runKeys(r, 1 / 60, home)
    if (b && b !== last) began.push(b)
    if (r.step && r.step !== b && r.step !== last) began.push(r.step)
    last = r.step
  }
  return began.map(named)
}
/** whether it holds as a key and two locks must: a drawer out is unlocked and has the key in it; a drawer's unlocked only with the key in it */
const sound = (s: StandLocks) => [0, 1].every((k) => (!s.drawers[k].out || (!s.drawers[k].locked && s.key === k)) && (s.drawers[k].locked || s.key === k))

feature('備用金抽屜與它的鑰匙', () => {
  scenario('兩個抽屜平常鎖著，鑰匙掛在鑰匙圈上', ({ given, then }) => {
    const w = {} as { s: StandLocks }
    given('剛開的店', () => { w.s = LOCKS_START })
    then('兩個抽屜都關著、上了鎖，鑰匙在圈上', () => {
      expect(w.s.drawers.every((d) => !d.out && d.locked)).toBe(true)
      expect(w.s.key).toBe('ring')
    })
  })
  scenario('要開左邊的抽屜：鑰匙從圈上取下、插進它的鎖、轉開，抽屜才拉開', ({ given, when, then }) => {
    const w = {} as { want: DrawerWant; r: ReturnType<typeof stepsTo> }
    given('兩個抽屜鎖著', () => { w.want = null })
    when('要左邊的抽屜', () => { w.want = toggle(w.want, 0); w.r = stepsTo(LOCKS_START, w.want) })
    then('先拿鑰匙去插，再轉開，最後才拉開', () => {
      expect(w.r.done).toEqual(['fetch 0', 'unlock 0', 'pull 0'])
      expect(w.r.s).toEqual({ drawers: [{ out: true, locked: false }, { out: false, locked: true }], key: 0 })
    })
  })
  scenario('不要了：抽屜推回去、鑰匙轉回上鎖、掛回圈上', ({ given, when, then }) => {
    const w = {} as { want: DrawerWant; s: StandLocks; done: string[] }
    given('左邊的抽屜開著', () => { w.want = toggle(null, 0); w.s = stepsTo(LOCKS_START, w.want).s })
    when('左邊的不要了', () => { w.want = toggle(w.want, 0); const r = stepsTo(w.s, w.want); w.s = r.s; w.done = r.done })
    then('推回、上鎖、鑰匙掛回去，跟一開始一樣', () => {
      expect(w.want).toBe(null)
      expect(w.done).toEqual(['push 0', 'lock 0', 'hang 0'])
      expect(w.s).toEqual(LOCKS_START)
    })
  })
  scenario('左邊開著時要右邊：左邊先關好鎖上，鑰匙直接換到右邊的鎖，右邊才拉開', ({ given, when, then }) => {
    const w = {} as { want: DrawerWant; s: StandLocks; done: string[] }
    given('左邊的抽屜開著', () => { w.want = toggle(null, 0); w.s = stepsTo(LOCKS_START, w.want).s })
    when('要右邊的抽屜', () => { w.want = toggle(w.want, 1); const r = stepsTo(w.s, w.want); w.s = r.s; w.done = r.done })
    then('一支鑰匙一次只開一個', () => {
      expect(w.done).toEqual(['push 0', 'lock 0', 'carry 0→1', 'unlock 1', 'pull 1'])
      expect(w.s).toEqual({ drawers: [{ out: false, locked: true }, { out: true, locked: false }], key: 1 })
    })
  })
  scenario('抽屜還沒推到底，鎖不會轉，鑰匙也拔不出來', ({ given, when, then, and }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('左邊的抽屜開著', () => { w.r = newKeyRun(); w.r.want = 0; play(w.r, 2) })
    when('不要了，可是抽屜卡在半路上', () => { w.r.want = null; w.began = play(w.r, 2, () => false) })
    then('只推了，還沒上鎖', () => { expect(w.began).toEqual(['push 0']); expect(w.r.now.drawers[0]).toEqual({ out: false, locked: false }); expect(w.r.now.key).toBe(0) })
    and('推到底了才上鎖、掛回去', () => { expect(play(w.r, 2)).toEqual(['lock 0', 'hang 0']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('要了大約一秒抽屜就拉開了（取鑰匙、插、轉，各有各的時間）', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun() })
    when('要右邊的抽屜，過了一秒', () => { w.r.want = 1; w.began = play(w.r, 1) })
    then('鑰匙已經插好、轉開，抽屜正在拉出來', () => {
      expect(KEY_STEP_S.fetch + KEY_STEP_S.unlock).toBeLessThan(1)
      expect(w.began).toEqual(['fetch 1', 'unlock 1', 'pull 1'])
      expect(w.r.now.drawers[1].out).toBe(true)
    })
  })
  scenario('鑰匙飛到一半改主意：插好之後不轉開，直接拔出來掛回去', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('要了左邊的抽屜，鑰匙正在飛過去', () => { w.r = newKeyRun(); w.r.want = 0; play(w.r, 0.3); expect(w.r.step?.do).toBe('fetch') })
    when('又不要了', () => { w.r.want = toggle(w.r.want, 0); w.began = play(w.r, 2) })
    then('抽屜沒打開過，鑰匙回到圈上', () => { expect(w.began).toEqual(['hang 0']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('一支鑰匙：怎麼亂改要開哪個，拉開的抽屜一定開了鎖、插著鑰匙；鑰匙只在上鎖時才拔得出來', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; ok: boolean; open: number }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun(); w.ok = true; w.open = 0 })
    when('亂改三百次要開哪個，每次之間隔一下下（最多兩秒半）', () => {
      let seed = 1589
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let n = 0; n < 300; n++) {
        w.r.want = toggle(w.r.want, rnd() < 0.5 ? 0 : 1)
        const frames = 1 + Math.floor(rnd() * 150)
        for (let f = 0; f < frames; f++) {
          const was = w.r.now.drawers.map((d) => d.out)
          runKeys(w.r, 1 / 60, (k) => !w.r.now.drawers[k].out)
          w.ok &&= sound(w.r.now) && !(w.r.now.drawers[0].out && w.r.now.drawers[1].out)
          for (const k of [0, 1] as const) if (w.r.now.drawers[k].out && !was[k]) w.open++
        }
      }
    })
    then('從頭到尾都說得通，也真的打開過好幾十次', () => { expect(w.ok).toBe(true); expect(w.open).toBeGreaterThan(30) })
  })
  scenario('收銀員也照這個開鎖：要左邊的抽屜，就一步一步開好', ({ given, when, then }) => {
    const w = {} as { r: KeyRun }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun() })
    when('收銀員要左邊的抽屜（第 1503 項換零錢）', () => { w.r.want = 0; play(w.r, 1.5) })
    then('鑰匙插在左邊、轉開、拉開', () => { expect(w.r.now).toEqual({ drawers: [{ out: true, locked: false }, { out: false, locked: true }], key: 0 }) })
  })
})

feature('鑰匙飛去鎖孔的路', () => {
  // (the stand as it's made, blender/tilldesk.py: 50 cm across, 39 deep, 15 high, the pulls 1 cm proud of its front; the key ring on its left
  // side, the locks on its front, in its own frame)
  const box: StandBox = { x0: -0.25, x1: 0.25, y1: 0.15, z0: -0.195, z1: 0.205 }
  const ring = [-0.275, 0.07, 0.085], lock0 = [-0.114, 0.092, 0.232], lock1 = [0.114, 0.092, 0.232]
  const side = [-1, 0, 0], front = [0, 0, 1]
  const outside = (p: number[], m: number) => {
    const dx = Math.max(box.x0 - p[0], 0, p[0] - box.x1), dz = Math.max(box.z0 - p[2], 0, p[2] - box.z1)
    return p[1] > box.y1 + m || Math.hypot(dx, dz) >= m - 1e-9
  }
  scenario('從側面的鑰匙圈繞過抽屜櫃的角到正面的鎖，不會穿過抽屜櫃', ({ given, then, and }) => {
    const w = {} as { ways: number[][][] }
    given('鑰匙圈在左側面，兩個鎖在正面', () => {
      w.ways = [lock0, lock1].map((lock) => {
        const p1 = [0, 0, 0], p2 = [0, 0, 0]
        keyWayPoints(p1, p2, ring, side, lock, front, 0.14, 0.03)
        return Array.from({ length: 81 }, (_, i) => keyPathAt([0, 0, 0], i / 80, ring, p1, p2, lock, box, 0.045))
      })
    })
    then('中間一路都離抽屜櫃至少 4.5 公分', () => {
      for (const way of w.ways) for (let i = 20; i <= 60; i++) expect(outside(way[i], 0.045)).toBe(true)
    })
    and('頭尾正好在鑰匙圈與鎖孔前', () => {
      expect(w.ways[0][0]).toEqual(ring)
      for (const [k, lock] of [lock0, lock1].entries()) w.ways[k][80].forEach((v, i) => expect(v).toBeCloseTo(lock[i], 9))
    })
    and('一路平順，沒有一下跳太遠（分成 80 段，每段不到 2 公分）', () => {
      for (const way of w.ways) for (let i = 1; i < way.length; i++) expect(Math.hypot(...way[i].map((v, j) => v - way[i - 1][j]))).toBeLessThan(0.02)
    })
  })
  scenario('從一個鎖換到另一個鎖，也是從正面外頭繞過去', ({ given, then }) => {
    const w = {} as { way: number[][] }
    given('鑰匙從左邊的鎖拔出來，要去右邊的鎖', () => {
      const p1 = [0, 0, 0], p2 = [0, 0, 0]
      keyWayPoints(p1, p2, lock0, front, lock1, front, 0.14, 0.03)
      w.way = Array.from({ length: 81 }, (_, i) => keyPathAt([0, 0, 0], i / 80, lock0, p1, p2, lock1, box, 0.045))
    })
    then('中間一路都在抽屜櫃前面 4.5 公分以外', () => { for (let i = 20; i <= 60; i++) expect(outside(w.way[i], 0.045) && w.way[i][2] > box.z1).toBe(true) })
  })
})

feature('老闆的鑰匙圈用拖的（第 1637 項）', () => {
  // (the locks' mouths in the stand's frame (blender/tilldesk.py: the plugs' faces at z 0.1925, 9.22 cm up, 11.4 cm either side
  // of the middle); the left drawer's pull under its lock)
  const mouths = [[-0.114, 0.0922, 0.1925], [0.114, 0.0922, 0.1925]]
  const pull0: FrontBox = { x0: -0.155, x1: -0.073, y0: 0.0708, y1: 0.0772, z: 0.2052 }
  const held = () => { const r = newKeyRun(); holdKey(r); watch(r, 0.5); return r }
  scenario('點鎖著的抽屜，鑰匙不會自己飛過去：只喀一下，要把鑰匙圈拖過來', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; said: string; began: string[] }
    given('兩個抽屜鎖著，鑰匙圈掛在側面', () => { w.r = newKeyRun() })
    when('點左邊的抽屜，等兩秒', () => { w.said = clickDrawer(w.r, 0); w.began = watch(w.r, 2) })
    then('說它鎖著，什麼都沒動', () => { expect(w.said).toBe('locked'); expect(w.began).toEqual([]); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('按住鑰匙圈拖起來：離開掛鉤到手上，沒碰到鎖之前抽屜都不動', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun() })
    when('按住鑰匙圈拖著走一秒', () => { holdKey(w.r); w.began = watch(w.r, 1) })
    then('鑰匙圈在手上，兩個抽屜還鎖著', () => {
      expect(w.began).toEqual(['take'])
      expect(w.r.now).toEqual({ drawers: LOCKS_START.drawers, key: 'hand' })
      expect(KEY_STEP_S.take).toBeLessThan(0.3)
    })
  })
  scenario('拖著的鑰匙一碰到左邊的鎖，不用放開就插進去、轉開、抽屜拉開，鑰匙圈掛在鎖上', ({ given, when, then, and }) => {
    const w = {} as { r: KeyRun; took: boolean; began: string[] }
    given('鑰匙圈拿在手上', () => { w.r = held() })
    when('鑰匙碰到左邊的鎖', () => { w.took = touchLock(w.r, 0); w.began = watch(w.r, 1) })
    then('插進去、轉開、拉開', () => {
      expect(w.took).toBe(true)
      expect(w.began).toEqual(['insert 0', 'unlock 0', 'pull 0'])
      expect(w.r.now).toEqual({ drawers: [{ out: true, locked: false }, { out: false, locked: true }], key: 0 })
    })
    and('手放開了，鑰匙圈留在鎖上', () => { expect(w.r.hand).toBe(false); expect(watch(w.r, 2)).toEqual([]) })
    and('碰到到抽屜拉開不到半秒', () => { expect(KEY_STEP_S.insert + KEY_STEP_S.unlock).toBeLessThan(0.5) })
  })
  scenario('鑰匙還在掛鉤上飛過來的半路，碰到鎖不算', ({ given, then }) => {
    const w = {} as { r: KeyRun }
    given('剛按住鑰匙圈', () => { w.r = newKeyRun(); holdKey(w.r); watch(w.r, 0.05); expect(w.r.step?.do).toBe('take') })
    then('還沒到手上，不會插進去', () => { expect(touchLock(w.r, 0)).toBe(false); expect(w.r.hand).toBe(true) })
  })
  scenario('從開著的抽屜把鑰匙圈拖走：抽屜先推回去鎖好，鑰匙才拔出來回到手上', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('左邊的抽屜開著，鑰匙圈掛在它的鎖上', () => { w.r = held(); touchLock(w.r, 0); watch(w.r, 1) })
    when('按住鑰匙圈拖走', () => { holdKey(w.r); w.began = watch(w.r, 2) })
    then('推回、上鎖、拔出來到手上', () => {
      expect(w.began).toEqual(['push 0', 'lock 0', 'draw 0'])
      expect(w.r.now).toEqual({ drawers: LOCKS_START.drawers, key: 'hand' })
    })
  })
  scenario('拿著鑰匙從左邊的鎖換到右邊的鎖', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('左邊的抽屜開著，鑰匙圈掛在它的鎖上', () => { w.r = held(); touchLock(w.r, 0); watch(w.r, 1) })
    when('拖出來，碰到右邊的鎖', () => { holdKey(w.r); w.began = watch(w.r, 2); touchLock(w.r, 1); w.began.push(...watch(w.r, 1)) })
    then('左邊關好鎖上，右邊打開', () => {
      expect(w.began).toEqual(['push 0', 'lock 0', 'draw 0', 'insert 1', 'unlock 1', 'pull 1'])
      expect(w.r.now).toEqual({ drawers: [{ out: false, locked: true }, { out: true, locked: false }], key: 1 })
    })
  })
  scenario('在半空放開：鑰匙圈自己掛回掛鉤', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('鑰匙圈拿在手上', () => { w.r = held() })
    when('沒碰到鎖就放開', () => { letGoKey(w.r); w.began = watch(w.r, 1) })
    then('掛回去，跟一開始一樣', () => { expect(w.began).toEqual(['stow']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('鑰匙圈掛在開著的抽屜上時點一下抽屜：關上、上鎖、掛回掛鉤', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; said: string; began: string[] }
    given('左邊的抽屜開著，鑰匙圈掛在它的鎖上', () => { w.r = held(); touchLock(w.r, 0); watch(w.r, 1) })
    when('點左邊的抽屜', () => { w.said = clickDrawer(w.r, 0); w.began = watch(w.r, 2) })
    then('推回、上鎖、掛回去', () => { expect(w.said).toBe('shut'); expect(w.began).toEqual(['push 0', 'lock 0', 'hang 0']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  // (第 1813 項，店主：「key我拿不會去，檢查一下」：掌櫃值班時鑰匙插在右邊抽屜的鎖上，拖下來一放手又自己插回去)
  /** the cashier in her chair all through: asked every frame whether the coins' drawer's to be kept unlocked, as TillDesk does */
  const shift = (r: KeyRun, secs: number, on = true) => {
    const began: string[] = []
    let last = r.step
    for (let f = 0; f < Math.round(secs * 60); f++) {
      keepReady(r, on ? 1 : null)
      const b = runKeys(r, 1 / 60, (k) => !r.now.drawers[k].out)
      if (b && b !== last) began.push(named(b))
      if (r.step && r.step !== b && r.step !== last) began.push(named(r.step))
      last = r.step
    }
    return began
  }
  const onShift = () => { const r = newKeyRun(); shift(r, 2); return r }
  scenario('掌櫃值班、鑰匙插在右邊沒上鎖：把鑰匙圈拖下來放手，就掛回掛鉤，不會又自己插回去', ({ given, when, then, and }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('掌櫃坐著，右邊的抽屜沒上鎖、鑰匙插在上面', () => {
      w.r = onShift()
      expect(w.r.now).toEqual({ drawers: [{ out: false, locked: true }, { out: false, locked: false }], key: 1 })
    })
    when('按住鑰匙圈拖走，一秒後放手，等五秒', () => { holdKey(w.r); w.began = shift(w.r, 1); letGoKey(w.r); w.began.push(...shift(w.r, 5)) })
    then('上鎖、拔出來、掛回去，留在掛鉤上', () => { expect(w.began).toEqual(['lock 1', 'draw 1', 'stow']); expect(w.r.now).toEqual(LOCKS_START) })
    and('掌櫃要換零錢時自己拿去開，換完鎖好、掛回掛鉤', () => {
      w.r.want = 1
      expect(shift(w.r, 2)).toEqual(['fetch 1', 'unlock 1', 'pull 1'])
      w.r.want = null
      expect(shift(w.r, 3)).toEqual(['push 1', 'lock 1', 'hang 1'])
      expect(w.r.now).toEqual(LOCKS_START)
    })
    and('她下班、隔天再上班，照常把右邊打開、鑰匙插著', () => {
      expect(shift(w.r, 1, false)).toEqual([])
      expect(shift(w.r, 2)).toEqual(['fetch 1', 'unlock 1'])
    })
  })
  scenario('點一下插在鎖上的鑰匙圈：鎖好抽屜、掛回掛鉤，留在那裡', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('掌櫃值班，鑰匙插在右邊', () => { w.r = onShift() })
    when('點一下鑰匙圈，等五秒', () => { hangKey(w.r); w.began = shift(w.r, 5) })
    then('上鎖、掛回去', () => { expect(w.began).toEqual(['lock 1', 'hang 1']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('沒上鎖的右邊抽屜點一下就拉開，再點一下推回去，鑰匙留著給掌櫃用', ({ given, when, then, and }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('掌櫃值班，鑰匙插在右邊', () => { w.r = onShift() })
    when('點一下抽屜', () => { expect(clickDrawer(w.r, 1)).toBe('open'); w.began = shift(w.r, 1) })
    then('拉開', () => { expect(w.began).toEqual(['pull 1']); expect(w.r.now.drawers[1].out).toBe(true) })
    and('再點一下：推回去，沒上鎖', () => {
      expect(clickDrawer(w.r, 1)).toBe('shut')
      expect(shift(w.r, 2)).toEqual(['push 1'])
      expect(w.r.now).toEqual({ drawers: [{ out: false, locked: true }, { out: false, locked: false }], key: 1 })
    })
  })
  scenario('鑰匙圈拿在手上時收銀員要抽屜：等放開、掛回去，再照常拿去開', ({ given, when, then, and }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('鑰匙圈拿在手上', () => { w.r = held() })
    when('收銀員要右邊的抽屜', () => { w.r.want = 1; w.began = watch(w.r, 1) })
    then('手上拿著的時候什麼都不動', () => { expect(w.began).toEqual([]); expect(w.r.now.key).toBe('hand') })
    and('放開之後掛回去，再去開右邊的', () => {
      letGoKey(w.r)
      expect(watch(w.r, 3)).toEqual(['stow', 'fetch 1', 'unlock 1', 'pull 1'])
      expect(w.r.now.drawers[1].out).toBe(true)
    })
  })
  scenario('鑰匙尖真的碰到鎖孔才插進去；離得遠只會亮起來', ({ given, then, and }) => {
    const w = {} as { f: ReturnType<typeof newKeyFeel> }
    given('鑰匙拿在手上', () => { w.f = newKeyFeel() })
    then('鑰匙尖離左邊的鎖孔 3 公分：亮起來，不插', () => {
      expect(feelLocks(w.f, [-0.114, 0.0922 + 0.03, 0.1925], mouths)).toBe(-1)
      expect(w.f.near).toBe(0)
      expect(w.f.d).toBeCloseTo(0.03, 6)
    })
    and(`鑰匙尖離鎖孔不到 ${KEY_TOUCH * 1000} 毫米：插進去`, () => { expect(feelLocks(w.f, [-0.114 + 0.005, 0.0922, 0.1925 + 0.004], mouths)).toBe(0) })
    and(`離得比 ${KEY_NEAR * 100} 公分遠：哪個都不亮`, () => { expect(feelLocks(w.f, [0, 0.12, 0.25], mouths)).toBe(-1); expect(w.f.near).toBe(-1) })
  })
  scenario('剛拔出來的鑰匙停在鎖孔前不會馬上又插回去，要先拿開', ({ given, then, and }) => {
    const w = {} as { f: ReturnType<typeof newKeyFeel> }
    given('鑰匙剛從左邊的鎖拔出來', () => { w.f = newKeyFeel(); w.f.armed[0] = false })
    then('還在鎖孔前：不插', () => { expect(feelLocks(w.f, mouths[0], mouths)).toBe(-1) })
    and('拿開 6 公分再拿回來：插進去', () => {
      expect(feelLocks(w.f, [-0.114, 0.0922 + 0.06, 0.1925 + KEY_GLIDE], mouths)).toBe(-1)
      expect(feelLocks(w.f, mouths[0], mouths)).toBe(0)
    })
  })
  scenario('滑鼠靠近鎖孔時，鑰匙被吸過去一點、往鎖的方向伸；離得遠就在鎖前面的高度上平移', ({ given, then, and }) => {
    const w = {} as { out: number[] }
    given('鑰匙拿在手上', () => { w.out = [0, 0, 0] })
    then('滑鼠在左邊鎖孔右上方 1 公分：鑰匙尖被吸到鎖上，碰得到鎖孔', () => {
      const at = [-0.114 + 0.007, 0.0922 + 0.007, 0.1925 + KEY_GLIDE]
      expect(keyAim(w.out, at, mouths)).toBe(0)
      const far = (p: readonly number[]) => Math.hypot(p[0] - mouths[0][0], p[1] - mouths[0][1], p[2] - mouths[0][2])
      expect(far(w.out)).toBeLessThan(far(at))
      expect(w.out[2]).toBeLessThan(at[2])
      expect(far(w.out)).toBeLessThan(KEY_TOUCH)
    })
    and('滑鼠離鎖孔 2 公分：亮起來、吸過去一點，還碰不到', () => {
      const at = [-0.114 + 0.02, 0.0922, 0.1925 + KEY_GLIDE]
      expect(keyAim(w.out, at, mouths)).toBe(0)
      expect(Math.hypot(w.out[0] - mouths[0][0], w.out[1] - mouths[0][1], w.out[2] - mouths[0][2])).toBeGreaterThan(KEY_TOUCH)
    })
    and('滑鼠在兩個鎖中間：哪邊都不吸，照滑鼠走', () => {
      const at = [0, 0.1, 0.1925 + KEY_GLIDE]
      expect(keyAim(w.out, at, mouths)).toBe(-1)
      expect(w.out).toEqual(at)
    })
  })
  scenario('離得遠、鎖在畫面上只有幾個像素時：鎖亮起來的範圍與把鑰匙吸進鎖孔的範圍跟著放大', ({ given, then, and }) => {
    const w = {} as { near: number; grab: number; out: number[]; f: ReturnType<typeof newKeyFeel> }
    given('收銀台的視角：台子上一公分只有 4 個像素', () => { w.near = nearFor(400); w.grab = grabFor(400); w.out = [0, 0, 0]; w.f = newKeyFeel() })
    then('亮起來的範圍放大，但不超過兩個鎖中間', () => {
      expect(w.near).toBeGreaterThan(KEY_NEAR)
      expect(w.near).toBeLessThan(0.114)
    })
    and('滑鼠離鎖孔 3 公分（畫面上 12 個像素）：鑰匙尖被吸到鎖孔上，碰到就插進去', () => {
      const at = [-0.114 + 0.03, 0.0922, 0.1925 + KEY_GLIDE]
      expect(keyAim(w.out, at, mouths, [], w.near, w.grab)).toBe(0)
      expect(Math.hypot(w.out[0] - mouths[0][0], w.out[1] - mouths[0][1], w.out[2] - mouths[0][2])).toBeLessThan(KEY_TOUCH)
      expect(feelLocks(w.f, w.out, mouths, w.near)).toBe(0)
    })
    and('滑鼠離鎖孔 9 公分：只亮起來，不會插', () => {
      const at = [-0.114 + 0.09, 0.0922, 0.1925 + KEY_GLIDE]
      expect(keyAim(w.out, at, mouths, [], w.near, w.grab)).toBe(0)
      expect(feelLocks(newKeyFeel(), w.out, mouths, w.near)).toBe(-1)
    })
    and('近看（一公分 13 個像素）：照原本的距離', () => {
      expect(nearFor(1300)).toBe(KEY_NEAR)
      expect(grabFor(1300)).toBeGreaterThan(0.008)
      expect(grabFor(1300)).toBeLessThan(0.012)
    })
  })
  scenario('從斜前方看：滑鼠在畫面上對準鎖孔就插得進去，不用往旁邊多拖', ({ given, when, then, and }) => {
    // (the camera up and to the left of the stand's front, as the owner looks at it: the pointer's ray slants down and in to the right)
    const w = {} as { out: number[]; dir: number[]; seen: number[]; at: number[] }
    given('鏡頭在抽屜櫃左前上方，滑鼠在畫面上正對左邊的鎖孔', () => {
      w.out = [0, 0, 0]
      const d = [0.55, -0.32, -0.77], n = Math.hypot(d[0], d[1], d[2])
      w.dir = d.map((x) => x / n)
      w.seen = [mouths[0][0], mouths[0][1]]
    })
    when('那條射線碰到鑰匙滑行的高度（鎖面前 KEY_GLIDE）的地方', () => {
      const back = KEY_GLIDE / -w.dir[2]
      w.at = [mouths[0][0] - w.dir[0] * back, mouths[0][1] - w.dir[1] * back, mouths[0][2] + KEY_GLIDE]
    })
    then('滑行面上的點離鎖孔差了一公分多（以前要從那裡算遠近）', () => {
      expect(Math.hypot(w.at[0] - mouths[0][0], w.at[1] - mouths[0][1])).toBeGreaterThan(0.015)
    })
    and('照射線碰到鎖面的地方算：鑰匙尖送進鎖孔，碰到就插進去', () => {
      expect(keyAim(w.out, w.at, mouths, [], KEY_NEAR, grabFor(1270), w.seen)).toBe(0)
      expect(feelLocks(newKeyFeel(), w.out, mouths)).toBe(0)
    })
  })
  scenario('鑰匙尖不會穿過抽屜的拉手', ({ given, then }) => {
    const w = {} as { out: number[] }
    given('滑鼠在左邊抽屜的拉手前面，鎖孔正下方', () => { w.out = [0, 0, 0]; keyAim(w.out, [-0.114, 0.074, 0.1925 + KEY_GLIDE], mouths, [pull0]) })
    then('鑰匙尖停在拉手前面', () => { expect(w.out[2]).toBeGreaterThan(pull0.z) })
  })
  scenario('一支鑰匙：怎麼亂拖、亂碰、亂點、亂放，拉開的抽屜一定開了鎖、插著鑰匙；兩個抽屜不會同時開', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; ok: boolean; open: number }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun(); w.ok = true; w.open = 0 })
    when('亂做三百次（按住、放開、碰左右的鎖、點左右的抽屜、收銀員要哪個），每次之間隔一下下', () => {
      let seed = 1637
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let n = 0; n < 300; n++) {
        const x = rnd(), k = rnd() < 0.5 ? 0 : 1
        if (x < 0.2) holdKey(w.r)
        else if (x < 0.4) letGoKey(w.r)
        else if (x < 0.7) touchLock(w.r, k)
        else if (x < 0.9) clickDrawer(w.r, k)
        else w.r.want = toggle(w.r.want, k)
        const frames = 1 + Math.floor(rnd() * 120)
        for (let f = 0; f < frames; f++) {
          const was = w.r.now.drawers.map((d) => d.out)
          runKeys(w.r, 1 / 60, (j) => !w.r.now.drawers[j].out)
          w.ok &&= sound(w.r.now) && !(w.r.now.drawers[0].out && w.r.now.drawers[1].out)
          for (const j of [0, 1] as const) if (w.r.now.drawers[j].out && !was[j]) w.open++
        }
      }
    })
    then('從頭到尾都說得通，也真的打開過好幾次', () => { expect(w.ok).toBe(true); expect(w.open).toBeGreaterThan(10) })
  })
})
