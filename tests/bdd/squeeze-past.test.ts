import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BODY } from '@/game/guests/stepAside'
import { CELL, cellOf, crowdLevel, crowdNear, newTally, tallyAdd, tallyAt, tallyCell, tallyClear } from '@/game/guests/floorGrid'
import { CLOSE, LEAN, LOOK, PLAY, SACK_WAITS, SQUEEZE, TURN_MOST, TURN_STOOD, angleTo, closeOf, crowdHead, meetOf, newSqueezing, passOut, sackWaits, sideOf, sideOnTurn, squeezeStep, squeezeWant, turnClear, turnIn, type PassOut } from '@/game/guests/squeezePast'

type At = [number, number]
/** two walking past each other along x (a going +x, b going -x), `apart` across (z), each at `v` a second, starting `gap` apart along; `room` the room
 * across for their middles (Infinity: open floor); frames of `dt`. Each one's k frame by frame, and their turn, lean and how drawn in, at the most */
function pass({ apart = 0.36, v = 1, gap = 3, room = Infinity, dt = 1 / 60, others = 0, bStood = false, sa = newSqueezing() } = {}) {
  const a = { p: [-gap / 2, apart / 2] as At, v: [v, 0] as At, s: sa, ks: [] as number[], out: {} as PassOut, f: [1, 0] as At,
    /** (item 1691) frame by frame: the head to the other, the breath, the nod, and whether the other's on their left */
    looks: [] as number[], breaths: [] as number[], nods: [] as number[] }
  const b = { p: [gap / 2, -apart / 2] as At, v: (bStood ? [0, 0] : [-v, 0]) as At, s: newSqueezing(), ks: [] as number[], out: {} as PassOut, f: [-1, 0] as At }
  if (bStood) b.p = [0, -apart / 2]
  const meet = { along: 0, across: 0, rel: 0 }
  const most = { turnA: 0, turnB: 0, leanA: 0, holdA: 0, tuckA: 0, upA: 0, lookA: 0, nodA: 0 }
  for (let t = 0; t < (gap + 2) / v + 2; t += dt) {
    for (const [me, other, stood] of [[a, b, false], [b, a, bStood]] as const) {
      const ox = other.p[0] - me.p[0], oz = other.p[1] - me.p[1]
      meetOf(ox, oz, other.v[0] - me.v[0], other.v[1] - me.v[1], meet)
      const want = squeezeWant(meet.along, meet.across, meet.rel, room, others, bStood, me.s.phase > 0)
      const ux = (other.v[0] - me.v[0]) / (meet.rel || 1), uz = (other.v[1] - me.v[1]) / (meet.rel || 1)
      // (facing their way as a figure's yaw has it: +z ahead; here along x, so the turn's taken in that frame)
      const turn = sideOnTurn(me.f[0], me.f[1], ux, uz, ox, oz, stood)
      // (where the other is from the way they face, as the shop keeps it up while they're going by (guestbar/passSqueeze))
      if (want > 0) me.s.look = angleTo(me.f[0], me.f[1], ox, oz)
      squeezeStep(me.s, want, turn, sideOf(me.f[0], me.f[1], ox, oz), dt)
      me.ks.push(me.s.k)
      passOut(me.s, me.out)
    }
    most.turnA = Math.max(most.turnA, Math.abs(a.out.turn)); most.turnB = Math.max(most.turnB, Math.abs(b.out.turn))
    most.leanA = Math.max(most.leanA, Math.abs(a.out.lean)); most.holdA = Math.max(most.holdA, a.out.hold); most.tuckA = Math.max(most.tuckA, a.out.tuck)
    most.upA = Math.max(most.upA, a.out.up); most.lookA = Math.max(most.lookA, Math.abs(a.out.look)); most.nodA = Math.max(most.nodA, a.out.nod)
    a.looks.push(a.out.look); a.breaths.push(a.out.breath); a.nods.push(a.out.nod)
    for (const o of [a, b]) { o.p[0] += o.v[0] * dt; o.p[1] += o.v[1] * dt }
  }
  return { a, b, most }
}
/** the most k changes from one frame to the next */
const jump = (ks: number[]) => ks.reduce((m, k, i) => (i ? Math.max(m, Math.abs(k - ks[i - 1])) : m), 0)

feature('窄的地方兩人錯身會擠過去（第 1555 項）', () => {
  scenario('窄走道上迎面走來的兩人都側身、收腹、往牆那邊靠，過了才回來', ({ given, when, then, and }) => {
    given('兩個人在只容得下一人多一點的走道上迎面走，中心不到一個身寬', (w) => { w.r = pass({ apart: BODY - 0.06, room: BODY + 0.1 }) })
    then('兩個人都轉成側身（接近最大的轉身）', (w) => {
      expect(w.r.most.turnA).toBeGreaterThan(TURN_MOST * 0.9)
      expect(w.r.most.turnB).toBeGreaterThan(TURN_MOST * 0.9)
    })
    and('身體往牆那邊傾、收腹踮腳、手收到身前、托盤舉高', (w) => {
      expect(w.r.most.leanA).toBeGreaterThan(LEAN * 0.9)
      expect(w.r.most.holdA).toBeGreaterThan(0.9)
      expect(w.r.most.tuckA).toBeGreaterThan(0.9)
      expect(w.r.most.upA).toBeGreaterThan(0.9)
    })
    when('兩人走遠了', () => {})
    then('兩個人都回到原本的樣子', (w) => {
      expect(w.r.a.s.phase).toBe(0)
      expect(w.r.a.s.k).toBe(0)
      expect(w.r.b.s.k).toBe(0)
    })
  })

  scenario('寬的地方隔得遠就不必擠', ({ given, then }) => {
    given('兩人錯身時中心隔了兩個身寬', (w) => { w.r = pass({ apart: BODY * 2 }) })
    then('沒有人側身', (w) => {
      expect(w.r.most.turnA).toBe(0)
      expect(w.r.most.turnB).toBe(0)
    })
  })

  scenario('並肩走、或兩個人都站著，不算錯身', ({ then, and, but }) => {
    then('一起往同一個方向走的兩個人不擠', () => {
      const m = meetOf(0, 0.3, 0, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(m.along, m.across, m.rel, Infinity, 0)).toBe(0)
    })
    and('相對速度很慢（快要停下）也不擠', () => {
      const m = meetOf(1, 0.1, -SQUEEZE.slow * 0.9, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(m.along, m.across, m.rel, Infinity, 0)).toBe(0)
    })
    and('還很遠（要超過預先反應的時間才會碰到）不擠', () => {
      const m = meetOf(3, 0.1, -1, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(m.along, m.across, m.rel, Infinity, 0)).toBe(0)
    })
    and('排隊時旁邊的人往前挪一小步（很慢），站在旁邊的人不必側身，人再多也一樣', () => {
      const m = meetOf(0.05, BODY + 0.12, -0.3, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(m.along, m.across, m.rel, Infinity, 5, true)).toBe(0)
    })
    and('並排站著的人起步走開（平常的步速），站在旁邊的人也不側身：已經並排了，來不及預備，轉了只像抽一下', () => {
      const m = meetOf(0.02, BODY + 0.04, 1.32, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(m.along, m.across, m.rel, Infinity, 0, true, false)).toBe(0)
    })
    but('早就開始擠的，到並排、走過一點都還維持；還在走過來的（離並排還有一段），照樣開始', () => {
      const by = meetOf(0.02, BODY + 0.04, 1.32, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(by.along, by.across, by.rel, Infinity, 0, true, true)).toBeGreaterThan(0)
      const far = meetOf(0.5, BODY + 0.04, -1.32, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(far.along, far.across, far.rel, Infinity, 0, true, false)).toBeGreaterThan(0)
    })
  })

  scenario('演表情的人旁邊有人貼著（背後走過、並排站著）：頭不往那個人身上仰（第 1827 項）', ({ given, then, and }) => {
    // (吧台的單位：一顆頭半徑 0.27；仰到底頭往後 0.15；有人貼著時只剩四分之一)
    const HEAD = 0.27, BACK = 0.15, LEFT = 0.25
    const by = (d: number, round: number, was = { behind: 0, beside: 0, before: 0 }) => { crowdHead(was, d, round); return was }
    given('鄰座（椅子隔 0.98）不算貼近，照常演到底', () => { expect(closeOf(0.98)).toBe(0); expect(CLOSE.from).toBeLessThan(0.98) })
    then('兩顆頭本來沒碰到的，仰起來也碰不到（那個人在正後方、斜後方都一樣）', () => {
      for (let d = 2 * HEAD + 0.05; d < 1.2; d += 0.01) {
        for (let round = Math.PI / 2; round <= Math.PI; round += 0.1) {
          const go = BACK * (1 - (1 - LEFT) * by(d, round).behind), gap = Math.hypot(d * Math.sin(round), d * Math.cos(round) + go)
          expect(gap).toBeGreaterThan(2 * HEAD - 0.01)
        }
      }
    })
    and('那個人在前面就照常仰頭，在旁邊只是不往兩旁歪', () => {
      expect(by(0.6, 0)).toEqual({ behind: 0, beside: 0, before: 1 })
      expect(by(0.6, Math.PI / 2).behind).toBeCloseTo(0, 9)
      expect(by(0.6, Math.PI / 2).beside).toBeCloseTo(1, 9)
      expect(by(0.6, Math.PI).behind).toBeCloseTo(1, 9)
    })
    and('旁邊有好幾個人，每一邊照最近的那個算', () => {
      const all = by(0.6, Math.PI / 2, by(0.75, Math.PI, by(0.9, Math.PI)))
      expect(all.beside).toBeCloseTo(1, 9)
      expect(all.behind).toBeCloseTo(closeOf(0.75), 9)
    })
    and('越近收得越多，沒有一下子變', () => {
      let was = closeOf(1.2)
      for (let d = 1.2; d > 0; d -= 0.01) { const k = closeOf(d); expect(k).toBeGreaterThanOrEqual(was); expect(k - was).toBeLessThan(0.06); was = k }
      expect(was).toBe(1)
    })
  })

  scenario('走道越窄越早開始、隔得越近擠得越多', ({ then, and }) => {
    then('一樣的距離，窄走道比寬的地方先開始', () => {
      const m = meetOf(0.6, 0.3, -1, 0, { along: 0, across: 0, rel: 0 })
      expect(squeezeWant(m.along, m.across, m.rel, Infinity, 0)).toBe(0)
      expect(squeezeWant(m.along, m.across, m.rel, SQUEEZE.narrow - 0.1, 0)).toBeGreaterThan(0.5)
    })
    and('錯身時隔得越近，擠得越多', () => {
      const at = (across: number) => squeezeWant(0.2, across, 1, Infinity, 0)
      expect(at(BODY - 0.05)).toBeGreaterThan(at(BODY + 0.05))
      expect(at(BODY + 0.05)).toBeGreaterThan(at(BODY + 0.11))
    })
    and('兩人中間隔著東西（一個在廚房、一個在吧台外，中間的空間比兩人的距離還窄）不算錯身', () => {
      expect(squeezeWant(0.2, BODY - 0.02, 1, Infinity, 0)).toBeGreaterThan(0.5)
      expect(squeezeWant(0.2, BODY - 0.02, 1, 0.05, 0)).toBe(0)
    })
    and('附近人越多，越遠就開始擠', () => {
      expect(squeezeWant(0.2, SQUEEZE.comfort - 0.01, 1, Infinity, 3)).toBeGreaterThan(squeezeWant(0.2, SQUEEZE.comfort - 0.01, 1, Infinity, 0))
    })
  })

  scenario('有預備動作與餘勢，沒有一格就轉過去', ({ given, then, and }) => {
    given('兩人在窄走道上迎面錯身（每秒 60 格）', (w) => { w.r = pass({ apart: BODY - 0.06, room: BODY + 0.1 }) })
    then('開始時先往反方向轉一點（預備動作）', (w) => {
      const ks: number[] = w.r.a.ks
      const first = ks.findIndex((k) => k !== 0)
      expect(ks[first]).toBeLessThan(0)
      expect(Math.min(...ks.slice(0, ks.findIndex((k) => k > 0.5)))).toBeLessThan(-PLAY.antic * 0.8)
    })
    and('轉進去時會稍微過頭再回來（超過 1）', (w) => { expect(Math.max(...w.r.a.ks)).toBeGreaterThan(1.05) })
    and('回來時會稍微轉過頭（低於 0）再停住', (w) => {
      const ks: number[] = w.r.a.ks
      const top = ks.indexOf(Math.max(...ks))
      expect(Math.min(...ks.slice(top))).toBeLessThan(-0.05)
    })
    and('每一格的變化都很小，沒有一格就轉過去', (w) => { expect(jump(w.r.a.ks)).toBeLessThan(0.15) })
  })

  scenario('雙倍速、一格很長時也不會一格就轉到底', ({ given, then }) => {
    given('一格 1/15 秒（雙倍速又掉格）', (w) => { w.r = pass({ apart: BODY - 0.06, room: BODY + 0.1, dt: 1 / 15 }) })
    then('一格最多轉一半，從還沒轉到轉好至少分三格', (w) => {
      const ks: number[] = w.r.a.ks
      expect(jump(ks)).toBeLessThan(0.6)
      const from = ks.findIndex((k, i) => i > 0 && ks[i - 1] < 0.05 && k >= 0.05) - 1, to = ks.findIndex((k) => k > 0.95)
      expect(to - from).toBeGreaterThanOrEqual(3)
    })
  })

  scenario('站著的人：已經側身就只縮身、讓路；面朝走道就轉成側身', ({ then, and }) => {
    then('站著背對走道（側身於來人的方向）不轉', () => {
      // (facing +z; the other going by along x, behind them)
      expect(sideOnTurn(0, 1, -1, 0, 0.4, -0.3, true)).toBe(0)
    })
    and('站著面向來人走的方向，轉成側身', () => {
      // (facing +x, the other coming along x toward them on their left)
      const t = sideOnTurn(1, 0, -1, 0, 0.8, 0.3, true)
      expect(Math.abs(t)).toBeCloseTo(Math.min(Math.PI / 2, TURN_STOOD), 5)
    })
    and('走路的人轉身朝向對方（面對面），最多 TURN_MOST', () => {
      // (facing +x, the other coming the other way on their left: facing +x, their left is -z)
      const left = sideOf(1, 0, 0.5, -0.3)
      const t = sideOnTurn(1, 0, -1, 0, 0.5, -0.3, false)
      expect(left).toBe(1)
      expect(t).toBeCloseTo(TURN_MOST, 5)
    })
    and('（第 2021 項）抱著一大袋米的人背對對方，米袋在另一邊；對方從左邊、右邊來都一樣', () => {
      // (facing +x, turned t to their left they face cos t, -sin t; the other on their left at z -0.3, then on their right at +0.3)
      for (const z of [-0.3, 0.3]) for (const stood of [true, false]) {
        const t = sideOnTurn(1, 0, -1, 0, 0.5, z, stood, true)
        expect(Math.abs(t)).toBeCloseTo(Math.min(Math.PI / 2, stood ? TURN_STOOD : TURN_MOST), 5)
        expect(-Math.sin(t) * z).toBeLessThan(0)
      }
    })
    and('（第 2021 項）他抱著米走，前面有人迎面走來、或貼著前一個人，就先停一下；旁邊的、後面的、走遠了的不用等', () => {
      expect(sackWaits(0.7, 0.1, 0.5)).toBe(true); expect(sackWaits(0.4, 0.1, -0.3)).toBe(true); expect(sackWaits(0.4, 0.05, 0)).toBe(true)
      expect(sackWaits(0.7, 0.1, -0.3)).toBe(false); expect(sackWaits(0.7, 0.45, 0.5)).toBe(false); expect(sackWaits(-0.2, 0.1, 0.5)).toBe(false); expect(sackWaits(1.4, 0, 0.5)).toBe(false)
    })
    and('（第 2021 項）抱著米要讓人時馬上轉開，不先往反方向吸一口氣：對方走到跟前以前就轉好', () => {
      const a = newSqueezing(), b = newSqueezing(), DT = 1 / 60
      let least = 0, ready = 0, plain = 0
      for (let t = DT; t < 1.5; t += DT) {
        squeezeStep(a, 1, TURN_MOST, 1, DT, true); squeezeStep(b, 1, TURN_MOST, 1, DT)
        least = Math.min(least, a.k)
        if (!ready && a.k > 0.95) ready = t
        if (!plain && b.k > 0.95) plain = t
      }
      // (coming at a walk, 2.1 of the bar's units a second, from where he first waits for them to where the sack's end would be: 0.5 before him)
      expect(least).toBe(0); expect(ready).toBeLessThan(plain - 0.05); expect(ready).toBeLessThan((SACK_WAITS.meets - 0.5) / 2.1 + 0.1)
    })
    and('有人朝站著的人直直走過來（要排在後面）不算錯身', () => {
      expect(squeezeWant(0.3, 0.02, 1, Infinity, 0, true)).toBe(0)
    })
  })

  scenario('不縮放人物：錯身只給角度與手、托盤的位置（第 1691 項）', ({ given, then }) => {
    given('兩人在窄走道上迎面錯身', (w) => { w.r = pass({ apart: BODY - 0.06, room: BODY + 0.1 }) })
    then('交給人物的只有轉身、側傾、收腹、吸氣、手、托盤、頭與點頭，沒有任何大小的比例', (w) => {
      expect(Object.keys(w.r.a.out).sort()).toEqual(['breath', 'hold', 'k', 'lean', 'look', 'nod', 'tuck', 'turn', 'up'])
    })
  })

  scenario('先看對方一眼、吸一口氣，頭轉向對方，偶爾點頭，過了頭最後才轉回來（第 1691 項）', ({ given, when, then, and, but }) => {
    given('兩人在窄走道上迎面錯身（每秒 60 格）', (w) => { w.r = pass({ apart: BODY - 0.06, room: BODY + 0.1 }) })
    then('身體還沒轉到一半，頭已經轉向對方、先吸一口氣', (w) => {
      const half = w.r.a.ks.findIndex((k: number) => k > 0.5)
      const looked = w.r.a.looks.findIndex((l: number) => Math.abs(l) > 0.15)
      expect(looked).toBeGreaterThanOrEqual(0)
      expect(looked).toBeLessThan(half)
      expect(Math.max(...w.r.a.breaths.slice(0, half))).toBeGreaterThan(0.6)
    })
    and('頭轉向對方那一邊，最多轉到脖子轉得到的角度', (w) => {
      expect(w.r.most.lookA).toBeGreaterThan(0.25)
      expect(w.r.most.lookA).toBeLessThanOrEqual(LOOK.most + 1e-9)
    })
    and('對面來的人在自己左邊，頭往左轉（角度是正的）', (w) => {
      // (a goes +x, b comes the other way at -z: to a's left, a's facing turned to the other side on is toward b)
      const looks: number[] = w.r.a.looks
      const most = looks.reduce((m, l) => (Math.abs(l) > Math.abs(m) ? l : m), 0)
      expect(Math.sign(most)).toBe(sideOf(1, 0, 0.5, -(BODY - 0.06)))
    })
    and('第一次錯身點一下頭致意，點頭前後都是靜止的（沒有一格跳下去）', (w) => {
      const nods: number[] = w.r.a.nods
      expect(w.r.most.nodA).toBeGreaterThan(0.9)
      expect(nods[0]).toBe(0)
      expect(jump(nods)).toBeLessThan(0.15)
    })
    when('同一個人再跟下一個人錯身一次', (w) => { w.again = pass({ apart: BODY - 0.06, room: BODY + 0.1, sa: w.r.a.s }) })
    but('這次不點頭（每兩次點一次，不是每次都點）', (w) => { expect(w.again.most.nodA).toBe(0) })
    and('身體轉回來以後，頭還慢一點才回正（餘勢）', (w) => {
      const ks: number[] = w.r.a.ks, looks: number[] = w.r.a.looks
      const top = ks.indexOf(Math.max(...ks)), back = ks.findIndex((k, i) => i > top && Math.abs(k) < 0.02)
      expect(back).toBeGreaterThan(0)
      expect(Math.abs(looks[back])).toBeGreaterThan(0.05)
      expect(looks[looks.length - 1]).toBeCloseTo(0, 3)
    })
  })

  scenario('抱著米在白米桶旁邊讓人（第 2021 項）：往桶子那一側只轉到米袋碰不到桶子為止', ({ given, when, then, and }) => {
    const OUT = 0.35, APART = 0.53, left: [number, number, number][] = []
    given('桶子在他左前方、左邊、右邊、正後方，遠的近的都有', () => { for (let a = -Math.PI; a < Math.PI; a += 0.15) for (const d of [0.5, 0.6, 0.75, 0.9, 1.4]) left.push([Math.sin(a) * d, Math.cos(a) * d, d]) })
    when('往左、往右各轉到底', () => {})
    then('米袋不比原本更靠近桶子，也不進到桶子裡', () => {
      for (const [x, z] of left) for (const turn of [-TURN_MOST, TURN_MOST]) {
        const to = turnClear(turn, x, z, OUT, APART), gap = (t: number) => Math.hypot(x - OUT * Math.sin(t), z - OUT * Math.cos(t))
        expect(gap(to), `${x.toFixed(2)},${z.toFixed(2)} ${turn}`).toBeGreaterThanOrEqual(Math.min(APART, gap(0)) - 1e-6)
        expect(Math.sign(to) * Math.sign(turn)).toBeGreaterThanOrEqual(0)
      }
    })
    and('離桶子遠的時候照樣轉到底', () => { expect(turnClear(TURN_MOST, 1.4, 0, OUT, APART)).toBe(TURN_MOST) })
  })
  scenario('轉身的曲線：靜止開始、靜止結束', ({ then }) => {
    then('開頭與結尾的斜率都是 0，中途過頭一成左右', () => {
      const e = 1e-4
      expect((turnIn(e) - turnIn(0)) / e).toBeLessThan(0.01)
      expect(Math.abs((turnIn(1) - turnIn(1 - e)) / e)).toBeLessThan(0.01)
      const top = Math.max(...Array.from({ length: 101 }, (_, i) => turnIn(i / 100)))
      expect(top).toBeGreaterThan(1.07)
      expect(top).toBeLessThan(1.14)
    })
  })
})

feature('開發模式的地板格子（第 1555 項）', () => {
  scenario('格子一格一個身寬，數得出每格站了幾個人', ({ given, when, then, and }) => {
    given('一張空的格子表', (w) => { w.t = newTally() })
    when('三個人站在同一格、兩個人站在另一格、一個人站在第三格', (w) => {
      for (const [a, l] of [[0.05, 0.05], [0.1, 0.2], [0.3, 0.3], [1, 1], [1.1, 1.05], [-0.5, 2]]) tallyAdd(w.t, a, l)
    })
    then('每一格的人數對得上', (w) => {
      expect(tallyAt(w.t, 0, 0)).toBe(3)
      expect(tallyAt(w.t, cellOf(1), cellOf(1))).toBe(2)
      expect(tallyAt(w.t, cellOf(-0.5), cellOf(2))).toBe(1)
      expect(tallyAt(w.t, 5, 5)).toBe(0)
    })
    and('總人數、兩人的格、三人以上的格', (w) => {
      expect(w.t.people).toBe(6)
      expect(w.t.two).toBe(1)
      expect(w.t.more).toBe(1)
    })
    and('一格的大小就是讓路用的身寬', () => { expect(CELL).toBe(BODY) })
    and('兩個人一格是淡色、三個人以上是深色', () => {
      expect([crowdLevel(0), crowdLevel(1), crowdLevel(2), crowdLevel(3), crowdLevel(7)]).toEqual([0, 0, 1, 2, 2])
    })
    and('附近九格的人數', (w) => { expect(crowdNear(w.t, 0.2, 0.2)).toBe(3) })
    and('列出用到的格子', (w) => {
      const cells = Array.from({ length: w.t.n }, (_, u) => ({ ...tallyCell(w.t, u, { i: 0, j: 0, n: 0 }) }))
      expect(cells).toContainEqual({ i: 0, j: 0, n: 3 })
      expect(cells).toContainEqual({ i: cellOf(-0.5), j: cellOf(2), n: 1 })
    })
    when('下一格清空重數', (w) => { tallyClear(w.t); tallyAdd(w.t, 0.05, 0.05) })
    then('只剩新的那一個人', (w) => {
      expect(w.t.people).toBe(1)
      expect(tallyAt(w.t, 0, 0)).toBe(1)
      expect(tallyAt(w.t, cellOf(1), cellOf(1))).toBe(0)
      expect(w.t.n).toBe(1)
    })
  })

  scenario('很多人也數得完（不超出表）', ({ given, then }) => {
    given('150 個人各站一格', (w) => {
      w.t = newTally()
      for (let i = 0; i < 150; i++) tallyAdd(w.t, (i % 15) * CELL + 0.01, Math.floor(i / 15) * CELL + 0.01)
    })
    then('每一格都是 1，總共 150', (w) => {
      expect(w.t.people).toBe(150)
      for (let i = 0; i < 150; i++) expect(tallyAt(w.t, i % 15, Math.floor(i / 15))).toBe(1)
    })
  })
})
