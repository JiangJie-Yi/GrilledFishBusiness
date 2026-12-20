import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOUND, BRAWL, CLOUD_R, MARK_LIFE, POKE, PUFF_COUNT, brawlCloud, brawlReach, fadeFrom, markAt, planBrawl, pokeAt, puffAt, type BrawlPlan } from '@/game/world/catBrawl'
import { FIGHT_CLEAR, GAP, SCUFFLE_S } from '@/game/world/catFight'

/** a seeded random (the same plans every run) */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}
const plans = (n: number, seed: number) => {
  const rnd = seeded(seed)
  return Array.from({ length: n }, () => planBrawl(rnd, SCUFFLE_S[0] + rnd() * (SCUFFLE_S[1] - SCUFFLE_S[0])))
}

feature('貓打架扭打那段是卡通的煙霧團', () => {
  scenario('撲上去的那一下煙「砰」地炸開，中間翻滾，最後散開', ({ given, then, and }) => {
    given('一場 4 秒的扭打', (w) => { w.p = planBrawl(seeded(3), 4) })
    then('撲上去之前沒有煙，兩隻在半空碰到時才炸開', (w) => {
      expect(brawlCloud(w.p, BRAWL.burst - 0.01).on).toBe(false)
      expect(brawlCloud(w.p, BRAWL.burst + 0.01).on).toBe(true)
    })
    and('炸開時先脹得比原本大，再縮回原本的大小', (w) => {
      let most = 0
      for (let u = BRAWL.burst; u < BRAWL.burst + BRAWL.pop; u += 0.01) most = Math.max(most, brawlCloud(w.p, u).size)
      expect(most).toBeGreaterThan(1.2)
      const settled = brawlCloud(w.p, BRAWL.burst + BRAWL.pop + 0.3).size
      expect(settled).toBeGreaterThan(0.94); expect(settled).toBeLessThan(1.06)
    })
    and('扭打快結束時煙開始散，散完就沒了，兩隻從煙裡跑出來', (w) => {
      expect(brawlCloud(w.p, fadeFrom(4) - 0.05).broken).toBe(0)
      expect(brawlCloud(w.p, fadeFrom(4) + 0.1).broken).toBeGreaterThan(0)
      expect(brawlCloud(w.p, fadeFrom(4) + BRAWL.fade + 0.01).on).toBe(false)
    })
    and('散開時每一團煙往外飄、縮小到沒有', (w) => {
      const near = brawlCloud(w.p, fadeFrom(4) + BRAWL.fade - 0.01)
      for (let i = 0; i < PUFF_COUNT; i++) expect(puffAt(i, fadeFrom(4) + BRAWL.fade - 0.01, near).r).toBeLessThan(0.01)
    })
  })
  scenario('煙團把兩隻蓋住，在地上滾來滾去，偶爾整團跳一下', ({ given, then, and }) => {
    given('400 場扭打', (w) => { w.ps = plans(400, 7) })
    then('煙團中間那幾團把縮成一團的兩隻（0.16 寬）整個蓋住', () => {
      const c = brawlCloud(planBrawl(seeded(1), 4), 1.5)
      let reach = 0
      for (let i = 0; i < PUFF_COUNT; i++) { const q = puffAt(i, 1.5, c); reach = Math.max(reach, Math.hypot(q.x, q.y) + q.r) }
      expect(reach).toBeGreaterThan(0.16)
      // (its middle filled: no puff's further out than its own size from the next one in)
      for (let i = 0; i < 9; i++) { const q = puffAt(i, 1.5, c); expect(Math.hypot(q.x, q.y, q.z)).toBeLessThan(q.r * 1.6) }
    })
    and('滾的範圍有限：連同煙的大小、伸出來的東西、飛出去的毛，都不會滾進門口的路', (w) => {
      // (where they meet is FIGHT_CLEAR and half their gap from the door's way, at least)
      expect(brawlReach()).toBeLessThan(FIGHT_CLEAR - 0.25 + GAP[0] / 2)
      for (const p of w.ps as BrawlPlan[]) for (let u = 0; u < p.len + 1; u += 0.05) expect(Math.abs(brawlCloud(p, u).dx)).toBeLessThanOrEqual(p.roll.amp + 1e-9)
    })
    and('每場跳一到兩下，跳的時候先往下蹲、上去拉長、落地壓扁', (w) => {
      for (const p of w.ps as BrawlPlan[]) {
        expect(p.bounds.length).toBeGreaterThanOrEqual(1); expect(p.bounds.length).toBeLessThanOrEqual(2)
        for (const b of p.bounds) {
          expect(b).toBeGreaterThanOrEqual(p.full[0]); expect(b + BOUND.len).toBeLessThanOrEqual(p.full[1] + 1e-9)
          expect(brawlCloud(p, b - 0.01).squash).toBeLessThan(0.9)
          expect(brawlCloud(p, b + BOUND.len / 2).up).toBeGreaterThan(BOUND.high * 0.9)
          expect(brawlCloud(p, b + BOUND.len * 1.15).squash).toBeLessThan(0.9)
        }
        if (p.bounds.length === 2) expect(p.bounds[1] - p.bounds[0]).toBeGreaterThan(BOUND.len)
      }
    })
  })
  scenario('煙裡不時伸出爪子、尾巴、貓頭，一次一樣', ({ given, then, and }) => {
    given('400 場扭打', (w) => { w.ps = plans(400, 11) })
    then('只在煙最大的那段伸出來，一次只有一樣，不會兩樣疊在一起', (w) => {
      for (const p of w.ps as BrawlPlan[]) {
        expect(p.pokes.length).toBeGreaterThanOrEqual(3)
        for (let i = 0; i < p.pokes.length; i++) {
          const q = p.pokes[i]
          expect(q.at).toBeGreaterThanOrEqual(p.full[0]); expect(q.at + q.len).toBeLessThanOrEqual(p.full[1])
          if (i > 0) expect(q.at).toBeGreaterThanOrEqual(p.pokes[i - 1].at + p.pokes[i - 1].len + POKE.gap[0] - 1e-9)
        }
      }
    })
    and('不會空太久：伸出來的東西之間最多隔 0.3 秒', (w) => {
      for (const p of w.ps as BrawlPlan[]) for (let i = 1; i < p.pokes.length; i++) expect(p.pokes[i].at - (p.pokes[i - 1].at + p.pokes[i - 1].len)).toBeLessThanOrEqual(POKE.gap[1] + 1e-9)
    })
    and('伸出來的方向往兩旁或往上，從不往地上', (w) => {
      for (const p of w.ps as BrawlPlan[]) for (const q of p.pokes) expect(Math.abs(q.ang)).toBeLessThanOrEqual(POKE.tilt + 1e-9)
    })
    and('三樣都會出現，爪子最多；兩隻輪流，同一隻不會連著伸出同一樣', (w) => {
      const n = { paw: 0, tail: 0, head: 0 }
      let turns = 0, pairs = 0
      for (const p of w.ps as BrawlPlan[]) {
        const last: (string | null)[] = [null, null]
        p.pokes.forEach((q, i) => {
          n[q.kind]++
          if (i > 0) { pairs++; if (q.who !== p.pokes[i - 1].who) turns++ }
          if (i > 0 && q.who === p.pokes[i - 1].who && q.kind === 'tail') expect(last[q.who]).not.toBe('tail')
          last[q.who] = q.kind
        })
      }
      expect(n.paw).toBeGreaterThan(n.tail); expect(n.paw).toBeGreaterThan(n.head)
      expect(n.tail).toBeGreaterThan(0); expect(n.head).toBeGreaterThan(0)
      expect(turns / pairs).toBeGreaterThan(0.6)
    })
    and('伸出來時很快、停一下、再縮回去', () => {
      const p = planBrawl(seeded(5), 4), q = p.pokes[0]
      expect(pokeAt(p, q.at + 0.01).k).toBeLessThan(0.3)
      expect(pokeAt(p, q.at + q.len / 2).k).toBe(1)
      expect(pokeAt(p, q.at + q.len - 0.01).k).toBeLessThan(0.3)
      expect(pokeAt(p, q.at - 0.01).i).not.toBe(0)
    })
  })
  scenario('冒出星星、驚嘆號、一撮毛飛出去', ({ given, then, and }) => {
    given('400 場扭打', (w) => { w.ps = plans(400, 13) })
    then('炸開那一下有一個驚嘆號；爪子打到的時候冒星星；每場有兩三撮毛', (w) => {
      for (const p of w.ps as BrawlPlan[]) {
        const bang = p.marks.find((m) => m.kind === 'bang')!
        expect(bang.at - BRAWL.burst).toBeLessThan(0.1)
        const paws = p.pokes.filter((q) => q.kind === 'paw').length
        expect(p.marks.filter((m) => m.kind === 'star').length).toBeGreaterThanOrEqual(paws)
        const tufts = p.marks.filter((m) => m.kind === 'tuft').length
        expect(tufts).toBeGreaterThanOrEqual(2); expect(tufts).toBeLessThanOrEqual(3)
        for (const m of p.marks) expect(m.at + MARK_LIFE[m.kind]).toBeLessThan(p.len + BRAWL.fade)
      }
    })
    and('星星從煙的邊上冒出來、轉著、縮掉；毛往外飛、落下', () => {
      const star = { at: 0, kind: 'star' as const, ang: 0.8, spin: 1 as const }
      const a = markAt(star, 0.05, CLOUD_R), b = markAt(star, 0.3, CLOUD_R), c = markAt(star, MARK_LIFE.star - 0.01, CLOUD_R)
      expect(Math.hypot(a.x, a.y)).toBeGreaterThan(CLOUD_R)
      expect(b.s).toBeGreaterThan(0.9); expect(c.s).toBeLessThan(0.1)
      expect(Math.abs(b.turn)).toBeGreaterThan(Math.abs(a.turn))
      const tuft = { at: 0, kind: 'tuft' as const, ang: 1.0, spin: -1 as const }
      const t1 = markAt(tuft, 0.15, CLOUD_R), t2 = markAt(tuft, 0.6, CLOUD_R)
      expect(t2.x).toBeGreaterThan(t1.x)
      expect(t2.y).toBeLessThan(t1.y)
      expect(markAt(tuft, MARK_LIFE.tuft + 0.01, CLOUD_R).on).toBe(false)
    })
  })
})
