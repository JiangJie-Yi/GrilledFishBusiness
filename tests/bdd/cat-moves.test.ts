// (item 1851, the owner's 「貓咪翻肚給人摸的時候動作太過僵硬，走路姿勢也可以再Optimization一下，都可以再更生動自然些。」) The stray cats' moves: over onto
// their back by way of their side, their shoulders before their hips, rubbed they answer the hand; each coat's own way of going
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_COATS } from '@/game/world/strayCats'
import { ROLL_BEATS, rollAt, rollLen } from '@/game/world/catPlay'
import { BACK, BACK_OVER, HUG, LAIN, MANNER, backWalk, hugAt, overPose, overTurn, stretchPose } from '@/shops/grill/guestbar/catMoves'
import type { Pose } from '@/shops/grill/guestbar/strayCat'
import * as THREE from 'three'
import { SLEEVE_ARM, addSleeves, armOf, reachArm } from '@/scene/people/sleeves'

const blank = () => new Proxy({} as Record<string, number>, { get: (t, k) => t[k as string] ?? 0 }) as unknown as Pose
const none = { k: 0, t: 0 }
const IN = ROLL_BEATS.down + ROLL_BEATS.flop + ROLL_BEATS.over

feature('貓的動作（翻肚、被摸、走路）', () => {
  scenario('翻肚：先趴下、側躺，再滾到背上；摸完照樣翻回來', ({ given, when, then, and }) => {
    given('一次翻肚，躺著 5 秒', (w) => { w.len = 5 })
    when('從頭看到尾', (w) => {
      const seen: number[] = []
      for (let t = 0; t < rollLen(w.len); t += 1 / 60) { const a = rollAt(t, w.len); seen.push(overTurn(a.beat, a.k, t - IN, w.len, none)) }
      w.turns = seen
    })
    then('中間有側躺的一刻，最後整個背著地', (w) => {
      const side = overTurn('flop', 1, -1, w.len, none)
      expect(side).toBeCloseTo(Math.PI / 2, 2)
      expect(Math.max(...w.turns)).toBeGreaterThan(0.85 * Math.PI)
      expect(BACK_OVER).toBeLessThan(Math.PI)
    })
    and('沒有哪一格突然跳一下（一格最多 9 度），最後回到站著', (w) => {
      for (let i = 1; i < w.turns.length; i++) expect(Math.abs(w.turns[i] - w.turns[i - 1])).toBeLessThan(0.16)
      expect(w.turns[w.turns.length - 1]).toBeCloseTo(0, 5)
    })
    and('肩膀先過去，屁股後面才跟上', () => {
      const p = blank(); overPose(p, 'over', 0.35, 0, 1, none)
      const done = (v: number, a: number, b: number) => (v - a) / (b - a)
      expect(done(p.fl2, LAIN.side.fl[1], LAIN.back.fl[1])).toBeGreaterThan(done(p.bl2, LAIN.side.bl[1], LAIN.back.bl[1]) + 0.2)
    })
  })
  scenario('躺著時前腳彎在胸前、後腳往外放鬆，左右不對稱；換一邊躺就左右對調', ({ then, and }) => {
    const at = (side: 1 | -1) => { const p = blank(); overPose(p, 'wriggle', 0.5, 0, side, none); return p }
    then('手肘往前彎（不是往後折），手腕垂著，後腳張開', () => {
      const p = at(1)
      expect(p.fl2).toBeLessThan(-0.8); expect(p.fr2).toBeLessThan(-0.8); expect(p.loose).toBe(1)
      expect(p.blz).toBeGreaterThan(0.3); expect(p.brz).toBeLessThan(-0.3)
      expect(p.bl2).not.toBeCloseTo(p.br2, 1)
    })
    and('脊椎有彎，頭歪一邊；換邊就反過來', () => {
      expect(Math.abs(at(1).sy)).toBeGreaterThan(0.1); expect(Math.abs(at(1).hz)).toBeGreaterThan(0.1)
      expect(Math.sign(at(-1).hz)).toBe(-Math.sign(at(1).hz))
    })
  })
  scenario('被摸肚子：先踩一踩，再抱住手，最後放開', ({ then, and }) => {
    const during = (t: number) => hugAt({ k: 1, t })
    then('抱住手只在中間那一段', () => {
      expect(during(HUG.from - 0.1)).toBe(0); expect(during((HUG.from + HUG.to) / 2)).toBeCloseTo(1, 5); expect(during(HUG.to + HUG.ease + 0.05)).toBe(0)
    })
    and('沒人摸就不抱', () => { expect(hugAt({ k: 0, t: 1.7 })).toBe(0) })
  })
  scenario('四種花色各有各的走法，差一點點', ({ then, and }) => {
    then('步伐、速度、尾巴沒有兩隻一樣，都在一成五以內', () => {
      const m = CAT_COATS.map((c) => MANNER[c])
      expect(new Set(m.map((x) => `${x.pace} ${x.stride}`)).size).toBe(4)
      expect(new Set(m.map((x) => x.tail[0])).size).toBe(4)
      for (const x of m) for (const v of [x.pace, x.stride]) expect(Math.abs(v - 1)).toBeLessThanOrEqual(0.15)
    })
    and('走路時肩胛一邊高一邊低，頭不跟著身體晃', () => {
      for (let ph = 0; ph < 1; ph += 0.05) {
        const p = blank(); backWalk(p, BACK.walk, ph, MANNER.chatora, 0)
        expect(p.shl).toBeCloseTo(-p.shr, 9)
        expect(p.bz + p.sz + p.hz).toBeCloseTo(0, 9)
        expect(p.by + p.sy + p.hy).toBeCloseTo(0, 9)
      }
    })
  })
  scenario('蹲下來摸貓的手連著手臂：袖子一路伸到手腕，收回來就照舊', ({ given, when, then, and }) => {
    given('一個人，右手伸到身前很遠的地方', (w) => {
      const at = new THREE.Group(), hand = new THREE.Group()
      hand.name = 'handR'; at.add(hand)
      const [, arm] = addSleeves(at, [], { name: (s) => `arm${s}`, hand: (s) => `hand${s}` })
      hand.position.set(0, -0.2, 0.6)
      Object.assign(w, { at, hand, arm })
      const a = armOf(1)
      w.wrist = new THREE.Vector3().fromArray(a.W).add(hand.position)
      w.gap = () => { at.updateMatrixWorld(true); return arm.children[0].localToWorld(new THREE.Vector3(0, -SLEEVE_ARM.len, 0)).distanceTo(w.wrist) }
    })
    when('平常：袖口離手一大截', (w) => { expect(w.gap()).toBeGreaterThan(0.4) })
    then('摸貓時：袖口就在手腕邊', (w) => { reachArm(w.hand, 1); expect(w.gap()).toBeLessThan(0.07) })
    and('伸長的是袖身，袖口那一圈照原樣放在末端，不會被拉成尖角', (w) => {
      reachArm(w.hand, 1); w.gap()
      const cuff = w.arm.children[0], p = (x: number, y: number) => cuff.localToWorld(new THREE.Vector3(x, y, 0))
      // (袖口斜的那一圈：高低差照原本的)
      const L = SLEEVE_ARM.len, across = p(0, -L).distanceTo(p(0, -L - 0.04))
      expect(across).toBeCloseTo(0.04, 5)
      // (第 1960 項：袖身靠袖口那一節往外移來伸長，自己不拉長，深色的袖子才不會整條發白)
      expect(w.arm.scale.y).toBe(1)
      expect(p(0, -L).distanceTo(w.arm.localToWorld(new THREE.Vector3(0, -L, 0)))).toBeGreaterThan(0.3)
    })
    and('摸完收回來，袖子跟原本一樣長', (w) => { reachArm(w.hand, 0); w.gap(); expect(w.arm.scale.y).toBe(1) })
  })
  scenario('伸懶腰從站著開始、回到站著', ({ then }) => {
    then('頭尾都沒有彎著的身體', () => {
      for (const k of [0, 1]) { const p = blank(); stretchPose(p, k, 0); expect(p.bx).toBeCloseTo(0, 6); expect(p.fl1).toBeCloseTo(0, 6); expect(p.bl1).toBeCloseTo(0, 6) }
      const p = blank(); stretchPose(p, 0.4, 0); expect(p.bx).toBeGreaterThan(0.2)
    })
  })
})
