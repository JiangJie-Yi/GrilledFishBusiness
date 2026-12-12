// 備用金抽屜與它的鑰匙（第 1399 項，店主：「抽屜裡塞滿錢，作為備用金」「然後抽屜增加鎖孔」；第 1589 項，店主：「都集中在側邊，像掛鑰匙圈那樣，然後統一由這支開啟或鎖這兩個抽屜」）：
// 平板底下胡桃木台的兩個抽屜平常鎖著，鑰匙掛在台子側面的鑰匙圈上；點抽屜，鑰匙從圈上取下、插進它的鎖、轉開，抽屜才拉開；再點，推回去、轉回上鎖、掛回圈上
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { clickWant, doKeyStep, KEY_STEP_S, keyPathAt, keyWayPoints, LOCKS_START, newKeyRun, nextKeyStep, runKeys, type DrawerWant, type KeyRun, type KeyStep, type StandBox, type StandLocks } from '@/game/money/spareDrawer'

/** the steps, one after another, from `s` till there's none left to do toward `want` */
const stepsTo = (s: StandLocks, want: DrawerWant) => {
  const done: string[] = []
  for (let guard = 0; guard < 20; guard++) {
    const step = nextKeyStep(s, want)
    if (!step) break
    done.push(step.do === 'carry' ? `carry ${step.drawer}→${step.to}` : `${step.do} ${step.drawer}`)
    s = doKeyStep(s, step)
  }
  return { s, done }
}
/** a run played for `secs` s at 60 frames a second, each drawer right in whenever it's been pushed (it slides back by itself) */
const play = (r: KeyRun, secs: number, home: (k: 0 | 1) => boolean = (k) => !r.now.drawers[k].out) => {
  const began: KeyStep[] = []
  for (let f = 0; f < Math.round(secs * 60); f++) { const b = runKeys(r, 1 / 60, home); if (b) began.push(b) }
  return began.map((b) => (b.do === 'carry' ? `carry ${b.drawer}→${b.to}` : `${b.do} ${b.drawer}`))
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
  scenario('點左邊的抽屜：鑰匙從圈上取下、插進它的鎖、轉開，抽屜才拉開', ({ given, when, then }) => {
    const w = {} as { want: DrawerWant; r: ReturnType<typeof stepsTo> }
    given('兩個抽屜鎖著', () => { w.want = null })
    when('點左邊的抽屜', () => { w.want = clickWant(w.want, 0); w.r = stepsTo(LOCKS_START, w.want) })
    then('先拿鑰匙去插，再轉開，最後才拉開', () => {
      expect(w.r.done).toEqual(['fetch 0', 'unlock 0', 'pull 0'])
      expect(w.r.s).toEqual({ drawers: [{ out: true, locked: false }, { out: false, locked: true }], key: 0 })
    })
  })
  scenario('再點一下：抽屜推回去、鑰匙轉回上鎖、掛回圈上', ({ given, when, then }) => {
    const w = {} as { want: DrawerWant; s: StandLocks; done: string[] }
    given('左邊的抽屜開著', () => { w.want = clickWant(null, 0); w.s = stepsTo(LOCKS_START, w.want).s })
    when('再點左邊的抽屜', () => { w.want = clickWant(w.want, 0); const r = stepsTo(w.s, w.want); w.s = r.s; w.done = r.done })
    then('推回、上鎖、鑰匙掛回去，跟一開始一樣', () => {
      expect(w.want).toBe(null)
      expect(w.done).toEqual(['push 0', 'lock 0', 'hang 0'])
      expect(w.s).toEqual(LOCKS_START)
    })
  })
  scenario('左邊開著時點右邊：左邊先關好鎖上，鑰匙直接換到右邊的鎖，右邊才拉開', ({ given, when, then }) => {
    const w = {} as { want: DrawerWant; s: StandLocks; done: string[] }
    given('左邊的抽屜開著', () => { w.want = clickWant(null, 0); w.s = stepsTo(LOCKS_START, w.want).s })
    when('點右邊的抽屜', () => { w.want = clickWant(w.want, 1); const r = stepsTo(w.s, w.want); w.s = r.s; w.done = r.done })
    then('一支鑰匙一次只開一個', () => {
      expect(w.done).toEqual(['push 0', 'lock 0', 'carry 0→1', 'unlock 1', 'pull 1'])
      expect(w.s).toEqual({ drawers: [{ out: false, locked: true }, { out: true, locked: false }], key: 1 })
    })
  })
  scenario('抽屜還沒推到底，鎖不會轉，鑰匙也拔不出來', ({ given, when, then, and }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('左邊的抽屜開著', () => { w.r = newKeyRun(); w.r.want = 0; play(w.r, 2) })
    when('點它關上，可是抽屜卡在半路上', () => { w.r.want = null; w.began = play(w.r, 2, () => false) })
    then('只推了，還沒上鎖', () => { expect(w.began).toEqual(['push 0']); expect(w.r.now.drawers[0]).toEqual({ out: false, locked: false }); expect(w.r.now.key).toBe(0) })
    and('推到底了才上鎖、掛回去', () => { expect(play(w.r, 2)).toEqual(['lock 0', 'hang 0']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('點下去大約一秒抽屜就拉開了（取鑰匙、插、轉，各有各的時間）', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun() })
    when('點右邊的抽屜，過了一秒', () => { w.r.want = 1; w.began = play(w.r, 1) })
    then('鑰匙已經插好、轉開，抽屜正在拉出來', () => {
      expect(KEY_STEP_S.fetch + KEY_STEP_S.unlock).toBeLessThan(1)
      expect(w.began).toEqual(['fetch 1', 'unlock 1', 'pull 1'])
      expect(w.r.now.drawers[1].out).toBe(true)
    })
  })
  scenario('鑰匙飛到一半改主意：插好之後不轉開，直接拔出來掛回去', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; began: string[] }
    given('點了左邊的抽屜，鑰匙正在飛過去', () => { w.r = newKeyRun(); w.r.want = 0; play(w.r, 0.3); expect(w.r.step?.do).toBe('fetch') })
    when('又點一下左邊的抽屜', () => { w.r.want = clickWant(w.r.want, 0); w.began = play(w.r, 2) })
    then('抽屜沒打開過，鑰匙回到圈上', () => { expect(w.began).toEqual(['hang 0']); expect(w.r.now).toEqual(LOCKS_START) })
  })
  scenario('一支鑰匙：怎麼亂點，拉開的抽屜一定開了鎖、插著鑰匙；鑰匙只在上鎖時才拔得出來', ({ given, when, then }) => {
    const w = {} as { r: KeyRun; ok: boolean; open: number }
    given('兩個抽屜鎖著', () => { w.r = newKeyRun(); w.ok = true; w.open = 0 })
    when('亂點兩個抽屜三百次，每次之間隔一下下（最多兩秒半）', () => {
      let seed = 1589
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let n = 0; n < 300; n++) {
        w.r.want = clickWant(w.r.want, rnd() < 0.5 ? 0 : 1)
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
    then('跟點的一樣：鑰匙插在左邊、轉開、拉開', () => { expect(w.r.now).toEqual({ drawers: [{ out: true, locked: false }, { out: false, locked: true }], key: 0 }) })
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
