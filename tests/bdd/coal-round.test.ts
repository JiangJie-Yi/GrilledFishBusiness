import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { gapBetween, NET_AT, NET_R, NET_Y, STICK_R, trivetGap, wayOver, type Lay } from '@/game/kitchen/coalPile'
import { bedStick } from '@/game/kitchen/coalTower'
import { RING_AZ } from '@/game/kitchen/fireSlots'
import type { CoalPace } from '@/game/kitchen/fireTend'
import {
  apart, beatAt, flickOf, GRIP_AT, HAND_L, newTongs, SLIDE_S, startRound, stepRound, STICK_S, stickTongs, SWING_D, takeTongs, wayIn, WAYS, type CoalTouch, type Drop,
} from '@/game/staff/coalRound'
import { COAL_ROUND, COAL_STICKS, FIRE_TONGS, TONGS_SIZE, type CarriedCoal } from '@/shops/grill/bar'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { beginCoal, coalYaw, endCoal, poseCoal, stepCoal } from '@/shops/grill/guestbar/coalAct'
import { MODEL_LEN, MODEL_R } from '@/shops/grill/kitchen/binchotanModel'
import { BED_TURN, PIT_LIFT, ringFootR } from '@/shops/grill/roasting/hearth'
import { SOUS_AT } from '@/shops/grill/roasting/kitchen'

/** a round played to its end, `frame` seconds a frame (told how many it's been): all that was touched or let go of on the way */
const play = (of: number, frame: (n: number) => number, s: (n: number, touched: CoalTouch[]) => { pace: CoalPace; stop?: boolean } = () => ({ pace: 'easy' }), poke?: number) => {
  const r = startRound(of, s(0, []).pace, poke), touched: CoalTouch[] = []
  let secs = 0
  for (let n = 0; r.beat !== 'done' && n < 1e5; n++) {
    const dt = frame(n), t = stepRound(r, dt, s(n, touched))
    secs += dt
    if (t) touched.push(t)
  }
  return { touched, secs }
}
const steady = () => 1 / 60
const sticks = (n: number): CoalTouch[] => Array.from({ length: n }, () => ['grip', 'drop'] as CoalTouch[]).flat()

feature('員工用火鋏加炭', () => {
  scenario('夾一根放一根，最後撥兩下、把火鋏放回去', ({ given, when, then }) => {
    given('一輪要加 6 根', (w) => { w.of = 6 })
    when('從頭演到尾', (w) => { w.done = play(w.of, steady).touched })
    then('拿起火鋏，每根都是夾起、放下，再撥兩下、放回去', (w) => { expect(w.done).toEqual(['taken', ...sticks(6), 'poke', 'poke', 'put']) })
  })
  scenario('二倍速、或畫面突然停了一下，也不會漏掉或跳過哪一根', ({ given, when, then }) => {
    given('每一格長短不一，有的一格就過了兩秒', (w) => { w.frame = (n: number) => (n % 7 === 0 ? 2 : n % 3 ? 0.03 : 0.2) })
    when('加 7 根', (w) => { w.done = play(7, w.frame).touched })
    then('還是一根一根夾起、放下，順序一樣', (w) => { expect(w.done).toEqual(['taken', ...sticks(7), 'poke', 'poke', 'put']) })
  })
  scenario('忙的時候動作更快，火弱的時候最快，但不會做到一半變速', ({ given, then, and }) => {
    given('一輪 6 根，一次閒、一次忙、一次火快沒了', (w) => { for (const p of ['easy', 'busy', 'low'] as const) w[p] = play(6, steady, () => ({ pace: p })).secs })
    then('忙的那一輪比較短，火弱的那一輪更短', (w) => {
      expect(w.busy).toBeLessThan(w.easy - 6 * (STICK_S.easy - STICK_S.busy) * 0.9)
      expect(w.low).toBeLessThan(w.busy - 6 * (STICK_S.busy - STICK_S.low) * 0.9)
    })
    and('夾著一根的時候才忙起來：這一根照原來的快慢放完，下一根才加快', () => {
      const r = startRound(3, 'easy')
      while (stepRound(r, 0.01, { pace: 'easy' }) !== 'grip') { /* (up to the first stick gripped) */ }
      stepRound(r, 0.01, { pace: 'busy' })
      expect(r.each).toBe(STICK_S.easy)
      while (stepRound(r, 0.01, { pace: 'busy' }) !== 'drop') { /* (and let go of) */ }
      expect(r.each).toBe(STICK_S.busy)
    })
  })
  scenario('做到一半被叫停（要打烊、換人），手上那根還是放進火裡', ({ given, when, then }) => {
    given('一輪 6 根', () => {})
    when('夾起第三根的時候叫停', (w) => { w.done = play(6, steady, (_, t) => ({ pace: 'easy', stop: t.filter((x) => x === 'grip').length >= 3 })).touched })
    then('放完第三根就把火鋏放回去，不再夾下一根', (w) => { expect(w.done).toEqual(['taken', ...sticks(3), 'put']) })
  })
  scenario('只整理炭火：不夾炭，撥幾下就放回去', ({ when, then }) => {
    when('整理 1.6 秒', (w) => { w.done = play(0, steady, undefined, 1.6).touched })
    then('沒有夾炭，撥了好幾下', (w) => { expect(w.done[0]).toBe('taken'); expect(w.done.at(-1)).toBe('put'); expect(w.done.slice(1, -1).every((t: CoalTouch) => t === 'poke')).toBe(true); expect(w.done.length).toBeGreaterThan(4) })
  })

  scenario('鋏尖繞過加炭的人，炭先提過炭箱邊才轉出去，再低低地送進網架底下', ({ given, when, then, and }) => {
    const grip = { a: -2.6, d: 1.2, y: 0.55 }, clear = 0.86
    given('炭箱在人的右後方，爐床在前方，要放的位置有近有遠、有左有右', (w) => {
      w.lays = [-1.4, -0.7, 0, 0.5].flatMap((a) => [1.1, 1.3, 1.45].flatMap((d) => [0, 2].map((flick): Drop => ({ a, d, y: 0.3, flick }))))
      w.from = [takeTongs(1, { ...newTongs(), yaw: -0.94 }, { a: -2.65, d: 0.73, y: 0.03 }, 0.49, newTongs()), { ...newTongs(), a: -0.5, d: 1.4, y: 0.32, flick: 2, yaw: -0.25, hand: 0.36, open: 0, roll: 1, over: 1, size: 1, lean: 0.24 }]
    })
    when('一根一根演完', (w) => {
      w.near = Infinity; w.low = Infinity; w.jump = 0; w.ends = []
      for (const lay of w.lays as Drop[]) for (const from of w.from) for (const each of Object.values(STICK_S)) {
        const t = newTongs(), was = { ...from }
        for (let k = 0; k <= 1.0001; k += 0.002) {
          stickTongs(Math.min(1, k), each, from, grip, lay, clear, t)
          w.near = Math.min(w.near, t.d)
          // (swung a hand's width off the crate, and on till it's well round)
          if (k > GRIP_AT && t.a - grip.a > 0.12 && t.a - grip.a < 0.6) w.low = Math.min(w.low, t.y)
          const p = (q: typeof t) => [Math.sin(q.a) * q.d, q.y, Math.cos(q.a) * q.d], a = p(was), b = p(t)
          w.jump = Math.max(w.jump, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))
          Object.assign(was, t)
        }
        w.ends.push([t.a - lay.a, t.d - lay.d, t.y - lay.y, t.over - 1])
      }
    })
    then('鋏尖離人的中心從來不比轉身時的半徑近', (w) => { expect(w.near).toBeGreaterThan(SWING_D - 0.001) })
    and('一轉離炭箱，就已經提到炭腳過得了箱邊的高度', (w) => { expect(w.low).toBeGreaterThan(clear - 0.005) })
    and('每根都剛好停在要放的地方，炭也放平了', (w) => { for (const e of w.ends) for (const x of e) expect(Math.abs(Math.atan2(Math.sin(x), Math.cos(x)))).toBeLessThan(1e-6) })
    and('一路接得起來，沒有哪裡跳一下', (w) => { expect(w.jump).toBeLessThan(0.05) })
  })
  scenario('要放的位置正前方被擋住：從兩邊找路，搆不到的最後一小段讓炭滑進去', ({ given, then, and }) => {
    given('一個比手搆得到的還遠的位置', (w) => { w.at = { a: 0.3, d: 1.7, y: 0.25 }; w.ways = Array.from({ length: WAYS }, (_, i) => { const out = { a: 0, d: 0, y: 0, flick: 0 }; return { left: wayIn(w.at, i, out), ...out } }) })
    then('先試正對著的，再往兩邊越找越開', (w) => { expect(w.ways[0].a).toBeCloseTo(0.3); expect(w.ways.slice(1, 5).map((x: Drop) => Math.sign(x.a - 0.3))).toEqual([1, -1, 1, -1]); expect(Math.abs(w.ways[80].a - 0.3)).toBeGreaterThan(0.7) })
    and('越偏的路，炭要自己滑的越遠', (w) => { expect(w.ways[80].left).toBeGreaterThan(w.ways[0].left) })
    and('滑進去要一點時間，不是一下子就在那裡；直接放下的不用滑', () => {
      expect(flickOf(0, 1.4, 2)).toMatchObject({ flick: 0 })
      const f = flickOf(0.4, 1.45, STICK_S.busy)
      expect(f.flick).toBeGreaterThan(0); expect(f.s).toBeGreaterThanOrEqual(SLIDE_S); expect(f.s).toBeLessThan(0.5)
    })
  })

  // ---- the same put on somebody, the tongs and the sticks in them (guestbar/coalAct), a stand-in shop round it: the crate, the bed, the skewers up
  scenario('整輪演在人身上：炭從頭到尾夾在鋏尖，手握著火鋏，不穿過人、串和三腳架', ({ given, when, then, and }) => {
    type Stick = CarriedCoal & { held?: boolean; laid?: boolean; n: number; l: Lay }
    const UP = new THREE.Vector3(0, 1, 0), SIZE = STAFF_SCALE * 2
    /** the crate as it stands in the shop, a stick of it stood up in the `n`-th place */
    const crate = new THREE.Matrix4().compose(new THREE.Vector3(0.526, 0.125, -2.269), new THREE.Quaternion().setFromAxisAngle(UP, 0.418), new THREE.Vector3(1.75, 1.75, 1.75))
    const intoCrate = crate.clone().invert()
    const irons = new THREE.Matrix4().compose(new THREE.Vector3(0.725, 0.01, -1.83), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.28, 0.63, 0.05, 'YXZ')), new THREE.Vector3(1, 1, 1))
    /** how the `n`-th stick of the crate stands: the last goes first, the front row's farthest from the fire (decor/Decor's Crate), its middle and length */
    const stood = (n: number) => { const len = 0.26 + 0.02 * (n % 3); return { len, p: new THREE.Vector3(((n % 6) - 2.5) * 0.0608, 0.02 + len / 2, (Math.floor(n / 6) - 2.5) * 0.0608) } }
    /** how much of a stick (`l`) is in the net or what's grilling on it: it's all of it over that, or all of it under */
    const netIn = (l: Lay) => {
      const f = Math.hypot(1, l.slope), plan = l.half! / f, x = l.x - NET_AT.x, z = l.z - NET_AT.z, b = x * Math.cos(l.yaw) + z * Math.sin(l.yaw), h = NET_R * NET_R - (x * x + z * z - b * b)
      if (h <= 0) return 0
      const t0 = Math.max(-plan, -b - Math.sqrt(h)), t1 = Math.min(plan, Math.sqrt(h) - b), y = [l.y + t0 * l.slope, l.y + t1 * l.slope]
      return t0 < t1 ? Math.max(0, Math.min(Math.max(...y) + l.r! * f - NET_Y, NET_Y - Math.min(...y) + l.r! * f)) : 0
    }
    given('爐床上已經有一些炭、站著幾串；二廚或三廚站在炭箱旁', (w) => {
      w.run = async (o: { bed: number; on: number; seed: number; frame: (n: number) => number; pace: CoalPace }) => {
        endCoal()
        let s = o.seed, left = 36
        const lying: Lay[] = []
        const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
        const place = () => {
          const got = bedStick(lying, rnd, PIT_LIFT, BED_TURN)
          if (got) lying.push(got.lay)
          return got?.lay
        }
        for (let k = 0; k < o.bed; k++) if (!place()) break
        const all: Stick[] = [], tongs = { m: new THREE.Matrix4(), open: 0 }, seen = { gripped: 0, dropped: 0, sparks: 0, off: 0, hand: 0, clip: Infinity, head: Infinity, rim: Infinity, others: Infinity, wood: Infinity, bed: Infinity, slid: Infinity, far: 0, net: 0, netHeld: 0, slidUnder: Infinity, rods: Infinity }
        COAL_ROUND.by = null; COAL_ROUND.pace = o.pace; COAL_ROUND.short = 0
        COAL_STICKS.frame = new THREE.Group()
        const there = lying.slice()
        COAL_STICKS.bed = () => there
        COAL_STICKS.keep = () => {
          const list: Stick[] = []
          for (let k = 0; k < 6 && k < left; k++) {
            const n = left - 1 - k, l = place()
            if (!l) break
            const wide = l.r / MODEL_R, long = (2 * l.half) / MODEL_LEN, { p, len } = stood(n), g = new THREE.Object3D()
            new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))
              .premultiply(crate).decompose(g.position, g.quaternion, g.scale)
            g.scale.set((0.026 * 1.75) / MODEL_R / wide, (len * 1.75) / MODEL_LEN / long, (0.026 * 1.75) / MODEL_R / wide)
            list.push({ g, wide, long, tx: l.x, tz: l.z, top: l.y, yaw: l.yaw, slope: l.slope, rim: 0.27, n, l })
          }
          all.push(...list)
          return list
        }
        COAL_STICKS.gripped = (c) => { (c as Stick).held = true; left--; seen.gripped++ }
        COAL_STICKS.moved = () => {}
        /** one in the irons, as it lies there now */
        const heldAs = (c: Stick): Lay => {
          v.copy(UP).applyQuaternion(c.g.quaternion)
          const half = (MODEL_LEN * c.long * c.g.scale.y) / 2
          return { ...lay(a.copy(c.g.position).addScaledVector(v, -half), b.copy(c.g.position).addScaledVector(v, half), MODEL_R * c.wide * c.g.scale.x) }
        }
        // (let go of, it goes on to its place as Roasting's layCoal has it: over the tower, not through it)
        COAL_STICKS.drop = (c, secs) => {
          const q = c as Stick, from = heldAs(q), to = q.back ? { ...q.l, yaw: q.l.yaw + Math.PI, slope: -q.l.slope } : q.l
          q.held = false; q.laid = true; seen.dropped++; expect(secs).toBeLessThan(0.7)
          seen.far = Math.max(seen.far, Math.hypot(from.x - to.x, from.z - to.z))
          // (the last few go close in under the net: a tight way)
          const under = Math.hypot(to.x - NET_AT.x, to.z - NET_AT.z) < NET_R
          for (const l of wayOver(from, to, there, PIT_LIFT).slice(1)) {
            for (const o of there) if (under) seen.slidUnder = Math.min(seen.slidUnder, gapBetween(l, o)); else seen.slid = Math.min(seen.slid, gapBetween(l, o))
            for (const o of rods) seen.rods = Math.min(seen.rods, gapBetween(l, o))
            seen.net = Math.max(seen.net, netIn(l))
          }
          there.push(q.l)
        }
        COAL_STICKS.leave = () => {}
        COAL_STICKS.spark = () => { seen.sparks++ }
        COAL_STICKS.stands = (k) => k < o.on
        FIRE_TONGS.held = false
        FIRE_TONGS.rest = (out) => { out.copy(irons); return true }
        FIRE_TONGS.hold = (at, open) => { FIRE_TONGS.held = !!at; tongs.m.copy(at ?? irons); tongs.open = at ? open : 0 }
        // whoever's at it: their figure's root, and the hand that has the irons
        const who = new THREE.Group(), hand = new THREE.Object3D()
        hand.name = 'handL'; hand.position.set(-0.31, 0.26, 0.05)
        who.add(hand); who.position.copy(SOUS_AT); who.scale.setScalar(SIZE); who.updateMatrixWorld(true)
        expect(beginCoal('plater', 'someone', SOUS_AT.clone(), -0.941)).toBe('on')
        const at = new THREE.Vector3(), up = new THREE.Vector3(), wide = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), h = new THREE.Vector3()
        const lay = (p: THREE.Vector3, q: THREE.Vector3, r: number): Lay => ({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, yaw: Math.atan2(q.z - p.z, q.x - p.x), y: (p.y + q.y) / 2,
          slope: (q.y - p.y) / Math.max(1e-6, Math.hypot(q.x - p.x, q.z - p.z)), half: p.distanceTo(q) / 2, r })
        const rods = RING_AZ.slice(0, o.on).map((az) => { const t = (az * Math.PI) / 180, x = Math.cos(t), z = Math.sin(t), r = ringFootR(x, z); return lay(new THREE.Vector3(x * r, 0.18, z * r), new THREE.Vector3(x * (r - 0.16), 1.14, z * (r - 0.16)), 0.009) })
        let done = false, secs = 0
        for (let n = 0; n < 1e5 && !done; n++) {
          const dt = o.frame(n)
          secs += dt
          done = stepCoal('plater', dt, 1, false) === 'done'
          who.rotation.y = coalYaw('plater') ?? who.rotation.y
          who.updateMatrixWorld(true)
          poseCoal('plater', who, dt)
          if (done || !FIRE_TONGS.held) continue
          who.updateMatrixWorld(true)
          tongs.m.extractBasis(wide, up, v)
          at.setFromMatrixPosition(tongs.m).addScaledVector(up, TONGS_SIZE.bite)
          h.setFromMatrixPosition(hand.matrixWorld)
          seen.hand = Math.max(seen.hand, h.distanceTo(v.copy(at).addScaledVector(up, HAND_L)))
          // (the hand over the hearth's frame, a bar 0.1 wide round it, its top 0.195 up)
          { const al = Math.abs(h.x * 0.81 - h.z * 0.59), la = Math.abs(h.x * 0.59 + h.z * 0.81), over = Math.max(al - 0.855, la - 0.744, Math.min(0.754 - al, 0.642 - la)), up2 = h.y - 0.195
            seen.wood = Math.min(seen.wood, (over > 0 || up2 > 0 ? Math.hypot(Math.max(0, over), Math.max(0, up2)) : Math.max(over, up2)) - 0.0675 * SIZE) }
          seen.head = Math.min(seen.head, h.distanceTo(v.set(0, 0.8, 0).applyMatrix4(who.matrixWorld)) - (0.27 + 0.05) * SIZE)
          const c = all.find((x) => x.held)
          if (!c) continue
          v.copy(UP).applyQuaternion(c.g.quaternion)
          const half = (MODEL_LEN * c.long * c.g.scale.y) / 2, r = MODEL_R * c.wide * c.g.scale.x
          a.copy(c.g.position).addScaledVector(v, r - half); b.copy(c.g.position).addScaledVector(v, half - r)
          // (how far the stick's own line passes from the middle of the jaws)
          h.subVectors(at, a); h.addScaledVector(v, -h.dot(v))
          seen.off = Math.max(seen.off, h.length())
          const stick = heldAs(c)
          for (const o of there) seen.bed = Math.min(seen.bed, gapBetween(stick, o))
          seen.netHeld = Math.max(seen.netHeld, netIn(stick))
          seen.clip = Math.min(seen.clip, trivetGap(stick, 0), ...rods.map((q) => gapBetween(stick, q)))
          // (and those still standing in the crate, as it's brought out past them)
          for (let n = 0; n < c.n; n++) {
            const { p, len } = stood(n), foot = v.set(p.x, p.y - len / 2 + 0.026, p.z).applyMatrix4(crate), x = foot.x, y = foot.y, z = foot.z
            v.set(p.x, p.y + len / 2 - 0.026, p.z).applyMatrix4(crate)
            seen.others = Math.min(seen.others, apart(a.x, a.y, a.z, b.x, b.y, b.z, x, y, z, v.x, v.y, v.z) - r - 0.026 * 1.75)
          }
          a.copy(c.g.position).addScaledVector(v.copy(UP).applyQuaternion(c.g.quaternion), r - half); b.copy(c.g.position).addScaledVector(v, half - r)
          // (its foot over the crate's wall: how far over the wall's top)
          h.copy(a.y < b.y ? a : b).applyMatrix4(intoCrate)
          const out = Math.max(Math.abs(h.x), Math.abs(h.z)), wide0 = r / 1.75
          if (out + wide0 > 0.18 && out - wide0 < 0.2) seen.rim = Math.min(seen.rim, (h.y - wide0 - 0.16) * 1.75)
        }
        endCoal()
        return { ...seen, secs, all, tongs, back: tongs.m.equals(irons) && !FIRE_TONGS.held && COAL_ROUND.by === null }
      }
    })
    when('從空爐一輪一輪加到滿，插串的地方空著、插一半、插滿，畫面順的與一卡一卡的都演', async (w) => {
      w.runs = []
      for (const [bed, on] of [[0, 0], [6, 0], [12, 4], [18, 8], [24, 8], [30, 8], [36, 8]]) for (const seed of [7, 108, 209]) for (const pace of ['easy', 'busy', 'low'] as const)
        w.runs.push(await w.run({ bed, on, seed, pace, frame: seed === 108 ? (n: number) => (n % 5 ? 0.034 : 0.2) : () => 1 / 60 }))
    })
    then('夾起幾根就放下幾根，每輪都有炭', (w) => { for (const r of w.runs) { expect(r.gripped).toBeGreaterThan(5); expect(r.dropped).toBe(r.gripped); expect(r.all.every((c: Stick) => c.laid)).toBe(true); expect(r.sparks).toBe(2) } })
    and('夾著的時候，炭和鋏尖沒有空隙', (w) => { for (const r of w.runs) expect(r.off).toBeLessThan(0.001) })
    and('手一直握在火鋏的把手上', (w) => { for (const r of w.runs) expect(r.hand).toBeLessThan(0.001) })
    and('手不會伸進頭裡，炭不會穿過箱邊、串或三腳架', (w) => { for (const r of w.runs) { expect(r.head).toBeGreaterThan(-0.01); expect(r.rim).toBeGreaterThan(-0.012); expect(r.clip).toBeGreaterThan(-0.012) } })
    // (item 2025: the tower's tall in the middle: laid on it from above, over the net and what's on it)
    and('夾著的炭不穿過塔上的炭，也不碰烤網；放開後滑進網子底下的，最多擦過網邊 3 公分', (w) => { for (const r of w.runs) { expect(r.bed).toBeGreaterThan(-STICK_R); expect(r.netHeld).toBeLessThan(0.005); expect(r.net).toBeLessThan(0.03) } })
    and('放開以後只滑一小段，翻過塔頂、不從塔裡面穿過去，也不碰站著的串', (w) => { for (const r of w.runs) { expect(r.far).toBeLessThan(0.7); expect(r.slid).toBeGreaterThan(-0.015); expect(r.slidUnder).toBeGreaterThan(-0.025); expect(r.rods).toBeGreaterThan(0) } })
    and('也不會從炭箱裡還站著的那些中間穿過去，手不會壓進爐框', (w) => { for (const r of w.runs) { expect(r.others).toBeGreaterThan(-0.005); expect(r.wood).toBeGreaterThan(-0.005) } })
    and('做完把火鋏放回原來的地方，桌上只有這一把', (w) => { for (const r of w.runs) expect(r.back).toBe(true) })
    and('不拖拖拉拉：一輪六根在半分鐘內', (w) => { for (const r of w.runs) expect(r.secs).toBeLessThan(20) })
  }, 60000)
})
