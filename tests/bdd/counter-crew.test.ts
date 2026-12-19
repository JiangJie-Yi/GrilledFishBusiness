import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { hireWant, ROLES } from '@/data/staff'
import { makeCandidates, pickHires, seeded } from '@/game/staff/hiring'
import { CHAIR_ON, CHAIR_SIDE, chairFirst, chairHop, chairOffYaw, chairOn, COUNTER_MAX, COUNTER_SEATS, COUNTER_WANT, manned, payPace, seatFor, sideOver, sideUp, spellOf, STOOL_PULL_S, STOOL_TUCK, stoolPullK, stoolTuck, TABLET, tabletAt, tabletEnd, type CounterJob } from '@/game/staff/counterCrew'
import { crewChange, PLACES, seatCrew, type Where } from '@/game/staff/handover'
import { arrange, perShift } from '@/game/staff/shifts'

// (item 1409, the owner's 「櫃台總共可以雇用兩位。」「收銀員還有任務就是接電話外帶及外送平台的訂單。」)
const JOBS: CounterJob[] = ['cash', 'card', 'phone', 'bag']
const cashier = ROLES.grilledfish.find((r) => r.role === 'cashier')!

feature('櫃台一班最多兩位：一位坐收銀機，一位坐平板（第 1409 項）', () => {
  scenario('一個人在櫃台時什麼都做', ({ then }) => {
    then('收現金、刷卡、接電話、遞外帶袋都是坐收銀椅的那位', () => { for (const j of JOBS) { expect(seatFor(j, false)).toBe('chair'); expect(manned(j, true, false)).toBe(true) } })
  })
  scenario('兩位在時各做各的', ({ then, and }) => {
    then('收現金找零是收銀機那位', () => { expect(seatFor('cash', true)).toBe('chair') })
    and('刷卡、接電話外帶與外送平台的單、遞外帶袋是平板那位', () => { for (const j of ['card', 'phone', 'bag'] as const) expect(seatFor(j, true)).toBe('stool') })
    and('結帳比一個人快', () => { expect(payPace(2)).toBeLessThan(payPace(1)); expect(payPace(1)).toBe(1) })
  })
  scenario('收銀椅暫時沒人、平板那位在：刷卡、外帶袋照做，付現要等人過來', ({ then, and }) => {
    then('刷卡、拿外帶袋不用等', () => { expect(manned('card', false, true)).toBe(true); expect(manned('bag', false, true)).toBe(true) })
    and('付現沒有人做，等叫來的人', () => { expect(manned('cash', false, true)).toBe(false) })
    and('兩張椅子都沒人，什麼都要等', () => { for (const j of JOBS) expect(manned(j, false, false)).toBe(false) })
  })
  scenario('一班可以請兩位，兩張椅子各坐一位', ({ then, and }) => {
    then('收銀一班最多兩位', () => { expect(cashier.max).toBe(COUNTER_MAX); expect(PLACES.cashier).toBe(COUNTER_SEATS.length) })
    and('先來的坐收銀機後面，第二位坐平板後面', () => {
      const p = seatCrew([{ id: 'a', role: 'cashier' }, { id: 'b', role: 'cashier' }, { id: 'c', role: 'cashier' }])
      expect(p.map((x) => [x.m.id, COUNTER_SEATS[x.place]])).toEqual([['a', 'chair'], ['b', 'stool']])
    })
  })
  scenario('一鍵雇用與自動經營每班只請一位收銀，第二位由店主自己決定', ({ given, when, then, and }) => {
    given('剛開的店與來應徵的人', (w) => { w.people = makeCandidates('grilledfish', seeded(5)) })
    when('照兩班的份量一次請滿', (w) => { w.hires = pickHires(w.people, ROLES.grilledfish.map((r) => ({ role: r.role, max: hireWant(r) })), {}) })
    then('收銀請了兩位，A、B 班各一位', (w) => {
      const mine = w.hires.filter((x: { role: string }) => x.role === 'cashier')
      expect(cashier.want).toBe(COUNTER_WANT)
      expect(mine.length).toBe(COUNTER_WANT * 2)
      expect(Object.values(arrange(mine, COUNTER_WANT)).sort()).toEqual(['A', 'B'])
    })
    and('其他工作照舊請滿兩班，掌櫃一位（第 1549 項；第 1666 項起自動經營也補他）', (w) => {
      for (const r of ROLES.grilledfish) if (r.role !== 'cashier') expect(w.hires.filter((x: { role: string }) => x.role === r.role).length).toBe(r.role === 'manager' ? 1 : r.max * 2)
    })
  })
})

feature('櫃台兩張椅子前後只容一個人走：坐收銀機的先進來，有人走了平板那位遞補（第 1409 項）', () => {
  const A = { id: 'a', role: 'cashier' as const }, B = { id: 'b', role: 'cashier' as const }, C = { id: 'c', role: 'cashier' as const }
  const seats = (crew: readonly { m: { id: string }; place: number }[]) => Object.fromEntries(crew.map((p) => [p.m.id, COUNTER_SEATS[p.place]]))
  scenario('開店前陸續進來', ({ given, when, then, and }) => {
    given('當天抽到的時間，坐平板的那位比較早', (w) => { w.at = new Map([['b', 950], ['x', 955], ['a', 960]]) })
    when('照座位排先後', (w) => { chairFirst(w.at, ['a', 'b']) })
    then('坐收銀機的先到', (w) => { expect(w.at.get('a')).toBe(950); expect(w.at.get('b')).toBe(960) })
    and('別人的時間不動', (w) => { expect(w.at.get('x')).toBe(955) })
  })
  scenario('營業中請走坐收銀機的那位', ({ given, when, then, and }) => {
    given('兩位都在座位上', (w) => { w.where = {} as Record<string, Where>; w.crew = seatCrew([A, B]); w.look = (want: { id: string; role: 'cashier' }[]) => { const r = crewChange(w.crew, want, (id) => w.where[id] ?? 'in'); w.crew = r.crew; return r } })
    when('名單上換成另一位', (w) => { w.look([B, C]) })
    then('她做完手上的事、平板那位下來讓路以前，座位不變，新來的先不進來', (w) => { expect(seats(w.crew)).toEqual({ a: 'chair', b: 'stool' }) })
    when('平板那位讓開了，她起身往外走', (w) => { w.where.a = 'going'; w.added = w.look([B, C]).added })
    then('平板那位接著坐收銀機，不用等她出門', (w) => { expect(seats(w.crew.filter((p: { going: boolean }) => !p.going))).toEqual({ b: 'chair', c: 'stool' }) })
    and('新來的這時才排進來', (w) => { expect(w.added.map((m: { id: string }) => m.id)).toEqual(['c']) })
    when('她出了門', (w) => { w.where.a = 'gone'; w.look([B, C]) })
    then('座位不再變', (w) => { expect(seats(w.crew)).toEqual({ b: 'chair', c: 'stool' }) })
  })
  scenario('從矮凳旁邊坐上去', ({ then, and }) => {
    then('先抬到凳面高，才移到凳子上面，身體不穿過凳邊', () => { for (let k = 0; k <= 1; k += 0.01) if (sideOver(k) > 0.22) expect(sideUp(k)).toBeGreaterThan(0.93) })
    and('從站著的地方開始，坐好時正好在凳上', () => { expect([sideUp(0), sideOver(0), sideUp(1), sideOver(1)]).toEqual([0, 0, 1, 1]) })
  })
  scenario('從高腳椅左邊坐上去（第 1546 項）', ({ given, then, and }) => {
    given('坐上去的每一刻', (w) => { w.at = (k: number) => ({ ...chairOn(k, { up: 0, fwd: 0, side: 0, over: 0, lift: 0, turn: 0 }) }) })
    then('先站在椅子旁邊往上，高過椅面才往前、往旁邊移，身體不穿過矮凳與椅邊', (w) => {
      for (let k = 0; k <= 1; k += 0.005) if (w.at(k).fwd > 0.01 || w.at(k).side > 0.01) expect(w.at(k).up).toBeGreaterThan(0.97)
    })
    and('先往前到椅面的深度，才橫移到椅子上，不從椅背的柱子穿過去', (w) => { for (let k = 0; k <= 1; k += 0.005) if (w.at(k).side > 0.02) expect(w.at(k).fwd).toBeGreaterThan(0.9) })
    and('從站著的地方開始，坐好時正好在椅面上，沒有抬起', (w) => {
      expect([w.at(0).up, w.at(0).fwd, w.at(0).side, w.at(0).lift]).toEqual([0, 0, 0, 0])
      expect([w.at(1).up, w.at(1).fwd, w.at(1).side]).toEqual([1, 1, 1])
      expect(w.at(1).lift).toBeCloseTo(0, 9)
    })
    and('往上是一開始快、到椅面高時慢下來，下椅子時反過來落地', (w) => {
      const a = w.at(CHAIR_ON.up[0] + 0.06).up, b = w.at(CHAIR_ON.up[1] - 0.05).up
      expect(a).toBeGreaterThan(0.3)
      expect(1 - b).toBeLessThan(0.03)
    })
    and('每一刻都不跳：相鄰兩刻差得很少', (w) => {
      for (let k = 0; k < 1; k += 0.01) {
        const p = w.at(k), q = w.at(k + 0.01)
        expect(Math.abs(q.up - p.up)).toBeLessThan(0.08)
        expect(Math.abs(q.fwd - p.fwd)).toBeLessThan(0.07)
        expect(Math.abs(q.side - p.side)).toBeLessThan(0.05)
      }
    })
    and('移到椅子上面以前已經轉向椅子朝的方向', (w) => { for (let k = 0; k <= 1; k += 0.01) if (w.at(k).fwd > 0.01) expect(w.at(k).turn).toBe(1) })
    and('腳離地以後才轉向櫃檯：在地上轉，身體前面會轉進矮凳的凳邊、手會甩進外帶的袋子', (w) => {
      for (let k = 0; k <= 1; k += 0.005) if (w.at(k).turn > 0.02) expect(w.at(k).up).toBeGreaterThan(0.3)
    })
    and('橫移上椅子時身體稍微往前一點，背離開椅背的柱子；坐下時回到椅面中間', (w) => {
      let most = 0
      for (let k = CHAIR_ON.side[0]; k <= 1; k += 0.005) most = Math.max(most, w.at(k).fwd)
      expect(most).toBeGreaterThan(1 + CHAIR_ON.ahead * 0.9)
      expect(most).toBeLessThanOrEqual(1 + CHAIR_ON.ahead)
      expect(w.at(1).fwd).toBeCloseTo(1, 9)
    })
    and('上去時：起跳前蹲一下、落在椅面上有緩衝；下來時：先撐一下、腳落地有緩衝；其他時候不會', () => {
      const hops = (from: number, to: number) => { const at: number[] = []; const n = 200; for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; if (chairHop(a, b)) at.push(+b.toFixed(3)) } return at }
      const on = hops(0, 1), off = hops(1, 0)
      expect(on.length).toBe(2)
      expect(on[0]).toBeLessThan(CHAIR_ON.up[0])
      expect(on[1]).toBeGreaterThanOrEqual(CHAIR_ON.side[1] - 0.03)
      expect(off.length).toBe(2)
      expect(off[0]).toBeGreaterThan(CHAIR_ON.side[1])
      expect(off[1]).toBeGreaterThan(CHAIR_ON.up[0])
      expect(off[1]).toBeLessThan(CHAIR_ON.up[0] + 0.05)
      expect(chairHop(0.5, 0.5)).toBe(false)
    })
  })
  scenario('從高腳椅下來時轉向出去的路，落地就面向要走的方向（第 1546 項）', ({ given, when, then, and, but }) => {
    given('椅面朝櫃檯（往 -z）', (w) => { w.seat = Math.PI })
    when('從椅子上下來', (w) => { w.off = chairOffYaw(w.seat) })
    then('落地時面向矮凳後面那條路往外（CHAIR_SIDE.lane 那一邊），不是面向椅子', (w) => {
      expect(Math.sin(w.off)).toBeCloseTo(Math.sign(CHAIR_SIDE.lane), 9)
      expect(Math.cos(w.off)).toBeCloseTo(0, 9)
    })
    and('跟上椅子時轉的方向一樣：沿著櫃檯走進來（往 +x）轉到櫃檯是四分之一圈，下來再往同一邊轉四分之一圈', (w) => {
      const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
      const cameIn = Math.atan2(-Math.sign(CHAIR_SIDE.lane), 0)
      expect(turn(cameIn, w.seat)).toBeCloseTo(turn(w.seat, w.off), 9)
      expect(Math.abs(turn(w.seat, w.off))).toBeCloseTo(Math.PI / 2, 9)
    })
    but('轉身是在下來的途中轉完，腳快落地時已經面向出去的路，不是落地後才在原地轉', () => {
      const at = { up: 0, fwd: 0, side: 0, over: 0, lift: 0, turn: 0 }
      for (let k = 0; k <= 1; k += 0.005) {
        const c = chairOn(k, at)
        if (c.turn > 0.02 && c.turn < 0.98) expect(c.up).toBeGreaterThan(0.3)
        if (c.up < 0.3) expect(c.turn).toBe(0)
      }
    })
  })
  scenario('沒人坐時矮凳收進櫃檯下，要坐的人自己拉出來、起身後推回去（第 1546 項）', ({ given, then, and }) => {
    given('矮凳收進去與拉出來的樣子', (w) => { w.at = (k: number) => ({ ...stoolTuck(k, { inward: 0, turn: 0 }) }) })
    then('收著時往櫃檯裡推、轉正；拉出來時在原本坐的位置', (w) => {
      expect(w.at(0)).toEqual({ inward: STOOL_TUCK.in, turn: STOOL_TUCK.turn })
      expect(w.at(1)).toEqual({ inward: 0, turn: 0 })
    })
    and('手先伸過去，碰到才開始動，拉完才算好', () => {
      expect(stoolPullK(0)).toBe(0)
      expect(stoolPullK(STOOL_TUCK.reach)).toBe(0)
      expect(stoolPullK(STOOL_PULL_S)).toBe(1)
      for (let t = 0; t < STOOL_PULL_S; t += 0.01) expect(stoolPullK(t + 0.01)).toBeGreaterThanOrEqual(stoolPullK(t))
    })
    and('拉、推都不跳：每 1/60 秒動不到全程的一成', () => { for (let t = 0; t < STOOL_PULL_S; t += 1 / 60) expect(stoolPullK(t + 1 / 60) - stoolPullK(t)).toBeLessThan(0.1) })
  })
  scenario('只有一位時換人照舊：前一位出發，下一位就進來', ({ given, when, then }) => {
    given('一位坐收銀機，正往外走', (w) => { w.crew = seatCrew([A]).map((p) => ({ ...p, off: true, going: true })) })
    when('名單上是另一位', (w) => { w.crew = crewChange(w.crew, [C], () => 'going').crew })
    then('新來的坐收銀機', (w) => { expect(w.crew.filter((p: { m: { id: string } }) => p.m.id === 'c').map((p: { place: number }) => COUNTER_SEATS[p.place])).toEqual(['chair']) })
  })
})

feature('坐平板的那位沒有客人時也有事做（第 1409 項）', () => {
  scenario('每隔一會兒在平板上點幾下', ({ given, then, and }) => {
    given('營業中與開店前各排一百次', (w) => { const r = seeded(9); w.open = Array.from({ length: 100 }, () => spellOf(r, false)); w.prep = Array.from({ length: 100 }, () => spellOf(r, true)) })
    then('每次點三到五下', (w) => { for (const s of [...w.open, ...w.prep]) { expect(s.n).toBeGreaterThanOrEqual(3); expect(s.n).toBeLessThanOrEqual(5) } })
    and('營業中歇六到十二秒，開店前設定菜單，歇不到三秒', (w) => {
      for (const s of w.open) { expect(s.rest).toBeGreaterThanOrEqual(6); expect(s.rest).toBeLessThanOrEqual(12) }
      for (const s of w.prep) expect(s.rest).toBeLessThan(3)
    })
  })
  scenario('手伸過去、點、收回來', ({ given, then, and }) => {
    given('一次點四下', (w) => { w.n = 4; w.now = { reach: 0, at: 0, down: 0 }; w.see = (t: number) => ({ ...tabletAt(t, w.n, w.now) }) })
    then('一開始與最後手都在身前', (w) => { expect(w.see(0).reach).toBe(0); expect(w.see(tabletEnd(4)).reach).toBeCloseTo(0, 6) })
    and('四下都碰到玻璃，碰著的時候手不移動', (w) => {
      const touched = new Set<number>()
      for (let t = 0; t < tabletEnd(4); t += 0.01) { const s = w.see(t); if (s.down > 0.95) { touched.add(s.at); expect(Number.isInteger(s.at)).toBe(true) } }
      expect([...touched]).toEqual([0, 1, 2, 3])
    })
    and('手在路上時沒有碰著玻璃', (w) => { for (let t = 0; t < TABLET.out; t += 0.05) expect(w.see(t).down).toBe(0) })
  })
})

feature('櫃台的班表照人數分：兩位時一班一位，三、四位時一班兩位（第 1409 項）', () => {
  scenario('自動排班', ({ then, and, but }) => {
    const rota = (n: number) => {
      const people = Array.from({ length: n }, (_, i) => ({ id: `c${i}` })), r = arrange(people, perShift(n, COUNTER_MAX, COUNTER_WANT))
      return (['A', 'B'] as const).map((k) => people.filter((p) => r[p.id] === k || r[p.id] === 'both').length)
    }
    then('一位：兩班都是他', () => { expect(rota(1)).toEqual([1, 1]) })
    and('兩位：A、B 班各一位，輪流休息', () => { expect(rota(2)).toEqual([1, 1]) })
    and('三位：兩班都湊得滿兩位', () => { expect(rota(3)).toEqual([2, 2]) })
    and('四位：A、B 班各兩位', () => { expect(rota(4)).toEqual([2, 2]) })
    but('其他工作照舊排滿', () => { expect(perShift(2, 2)).toBe(2); expect(perShift(1, 1)).toBe(1) })
  })
})
