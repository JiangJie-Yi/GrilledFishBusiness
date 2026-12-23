import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { actAt, CHANNELS, ofHand, REACH, stillActing, type Acting, type Channel, type Motion } from '@/game/staff/acting'
import { CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'
import { CALLED_S, FREE_S, MIX_S, newGo, newPlayer, play } from '@/game/staff/player'

const DT = 1 / 30
const copy = (a: Acting) => ({ ...a })
const most = (a: Acting, b: Acting) => Math.max(...CHANNELS.map((c) => Math.abs(a[c] - b[c])))
/** the most a motion moves a joint in a frame, gone through by itself */
const quickest = (m: Motion) => { let v = 0; const a = stillActing(), b = stillActing(); for (let i = 0; i < m.s / DT; i++) v = Math.max(v, most(actAt(m, (i * DT) / m.s, a), actAt(m, ((i + 1) * DT) / m.s, b))); return v }
const chop: Motion = { s: 1, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.3, v: -0.1 }, { t: 0.6, v: 0.3, e: 'snap' }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.5, v: 0.2 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.5, v: 0.2 }, { t: 1, v: 0 }] } }
/** the most a joint may go in a sixtieth of a second, of a body a metre tall: a hand 5 cm (3 m/s), a wrist's flick a third of a radian, the trunk and
 * the head a tenth (more, and it's one frame here and the next there) */
const MOST = (c: Channel) => (c === 'rw' || c === 'lw' ? 0.33 : ofHand(c) ? 0.05 : c === 'up' || c === 'squash' ? 0.035 : 0.1)
const sway: Motion = { s: 2, loop: true, tracks: { sway: [{ t: 0.2, v: 0.12 }, { t: 0.7, v: -0.12 }], nod: [{ t: 0.1, v: 0.05 }, { t: 0.6, v: 0.1 }] } }

feature('一個人的動作播放器', () => {
  scenario('換一個動作時身體不會跳，從現在的樣子接過去', ({ given, when, then, and }) => {
    const w = { p: newPlayer(3), go: newGo(), jump: 0, usual: 0, first: 0 }
    given('一個人正左右換重心', () => { w.go.id = 'sway'; let was = copy(play(w.p, w.go, sway, DT)); for (let i = 0; i < 100; i++) { const a = copy(play(w.p, w.go, sway, DT)); w.usual = Math.max(w.usual, most(a, was)); was = a } })
    when('做到一半，被叫去做另一件事，才做一點又換回來', () => {
      let was = copy(w.p.out)
      const step = (id: string, m: Motion, t: number) => { const now = id !== w.go.id; w.go.id = id; w.go.t = t; const a = copy(play(w.p, w.go, m, DT)); w.jump = Math.max(w.jump, most(a, was)); if (now) w.first = Math.max(w.first, most(a, was)); was = a }
      for (let i = 0; i < 12; i++) step('chop', chop, i / 30)
      for (let i = 0; i < 40; i++) step('sway', sway, NaN)
    })
    then('換過去的那一格幾乎沒有動', () => { expect(w.first).toBeLessThan(0.02) })
    and('一路上沒有一格比動作本身快多少', () => { expect(w.jump).toBeLessThan(quickest(chop) * 1.2 + 0.03); expect(w.usual).toBeLessThan(0.03) })
  })
  scenario('同一個動作做兩次，不會一模一樣，但節拍沒有變', ({ given, when, then, and }) => {
    const w = { goes: [] as { nod: number[]; tip: number[] }[] }
    given('同一位師傅', () => {})
    when('連做二十次', () => {
      const p = newPlayer(5), go = newGo()
      go.id = 'chop'
      for (let n = 0; n < 20; n++) { const g = { nod: [] as number[], tip: [] as number[] }; for (let i = 0; i <= 60; i++) { go.t = i / 60; const a = play(p, go, chop, 1 / 60); g.nod.push(a.nod); g.tip.push(a.hs) } w.goes.push(g) }
    })
    then('每次的幅度、頭歪的方向都差一點', () => {
      const tops = w.goes.map((g) => Math.max(...g.nod)), tips = w.goes.map((g) => g.tip[30])
      expect(Math.max(...tops) / Math.min(...tops)).toBeGreaterThan(1.15)
      expect(Math.max(...tips)).toBeGreaterThan(0.02); expect(Math.min(...tips)).toBeLessThan(-0.02)
    })
    and('用力的那一下每次都在同一個時刻', () => { for (const g of w.goes) expect(g.nod.indexOf(Math.max(...g.nod))).toBe(36) })
  })
  scenario('手碰到東西的那一刻，手的加成是 0；另一隻手照樣動', ({ given, when, then, and }) => {
    const w = { p: newPlayer(8), go: newGo(), at: stillActing(), after: [] as number[] }
    given('動作做到一半，右手抬在空中', () => { w.go.id = 'chop'; for (let i = 0; i <= 15; i++) { w.go.t = i / 30; play(w.p, w.go, chop, DT) } expect(w.p.out.ry).toBeGreaterThan(0.1) })
    when('右手碰到鐵籤，同時換了一個動作', () => { w.go.id = 'sway'; w.go.t = NaN; w.go.free = 0; w.at = copy(play(w.p, w.go, sway, DT)); w.go.id = 'chop'; w.go.t = 0.5; for (let i = 0; i < 10; i++) w.at = copy(play(w.p, w.go, chop, DT)) })
    then('右手一點都不加', () => { for (const c of CHANNELS) if (ofHand(c) && c[0] === 'r') expect(w.at[c]).toBe(0) })
    and('左手還在動', () => { expect(w.at.ly).toBeGreaterThan(0.1) })
    and('放開之後慢慢加回來，不是一格彈上去', () => {
      w.go.free = 1
      let was = w.at.ry
      for (let i = 0; i < 8; i++) { const a = play(w.p, w.go, chop, DT); w.after.push(a.ry - was); was = a.ry }
      expect(Math.max(...w.after)).toBeLessThanOrEqual(0.2 * 1.2 * (DT / FREE_S) + 1e-9); expect(was).toBeGreaterThan(0.15)
    })
  })
  scenario('手正抬在空中就被叫去拿東西：抬的那一份很快收掉，但不是一格就不見', ({ given, when, then, and }) => {
    const w = { p: newPlayer(8), go: newGo(), up: 0, was: [] as number[] }
    given('動作做到一半，兩隻手都抬在空中', () => { w.go.id = 'chop'; for (let i = 0; i <= 15; i++) { w.go.t = i / 30; play(w.p, w.go, chop, DT / 4) } w.up = w.p.out.ry; expect(w.up).toBeGreaterThan(0.1) })
    when('工作要用右手', () => { w.go.free = 0; for (let i = 0; i < 16; i++) w.was.push(play(w.p, w.go, chop, DT / 4).ry) })
    then('第一格還留著大半', () => { expect(w.was[0]).toBeGreaterThan(w.up * (1 - (DT / 4 / CALLED_S) * 1.3)) })
    and('十分之一秒內全部收掉，手才會剛好在要拿的東西上', () => { expect(w.was[Math.ceil(CALLED_S / (DT / 4))]).toBe(0) })
    and('另一隻手照舊', () => { expect(w.p.out.ly).toBeGreaterThan(0.1) })
  })
  scenario('一直重複的動作，一輪比一輪大一點或小一點，接得起來', ({ given, when, then, and }) => {
    const w = { rounds: [] as number[], jump: 0 }
    given('一個人一直左右換重心', () => {})
    when('看他二十輪', () => {
      const p = newPlayer(2), go = newGo()
      go.id = 'sway'
      let was = copy(play(p, go, sway, DT)), top = 0, r = 0
      for (let i = 0; i < 1300; i++) { const a = play(p, go, sway, DT); w.jump = Math.max(w.jump, most(a, was)); was = copy(a); if (Math.floor(p.t) !== r) { w.rounds.push(top); top = 0; r = Math.floor(p.t) } top = Math.max(top, Math.abs(a.sway)) }
    })
    then('沒有一格跳過去', () => { expect(w.jump).toBeLessThan(0.03) })
    and('每一輪的幅度都不一樣', () => { const l = w.rounds.slice(1); expect(l.length).toBeGreaterThan(15); expect(Math.max(...l) / Math.min(...l)).toBeGreaterThan(1.15) })
  })
  scenario('忙的時候比較早到位、停得久，不是整段加快；閒的時候慢慢來', ({ given, when, then, and }) => {
    const w = { busy: [] as number[], usual: [] as number[], slack: [] as number[] }
    given('同一個動作，花一樣的時間', () => {})
    when('忙、平常、閒各做一次', () => { const a = stillActing(); for (let i = 0; i <= 100; i++) { w.busy.push(actAt(chop, i / 100, a, 1, 1, 0.8).nod); w.usual.push(actAt(chop, i / 100, a).nod); w.slack.push(actAt(chop, i / 100, a, 1, 1, -0.5).nod) } })
    then('忙的時候先到九成的位置', () => { const first = (l: number[]) => l.findIndex((v) => v > 0.27); expect(first(w.busy)).toBeLessThan(first(w.usual)); expect(first(w.usual)).toBeLessThan(first(w.slack)) })
    and('最用力的時刻和結束的時刻都一樣', () => { for (const l of [w.busy, w.usual, w.slack]) { expect(l[60]).toBeCloseTo(0.3); expect(l[100]).toBeCloseTo(0) } })
  })
  scenario('沒事做就慢慢放鬆回原來的樣子', ({ given, when, then }) => {
    const w = { p: newPlayer(1), go: newGo(), at: stillActing() }
    given('動作做到一半', () => { w.go.id = 'chop'; for (let i = 0; i <= 18; i++) { w.go.t = i / 30; play(w.p, w.go, chop, DT) } })
    when('工作沒了', () => { w.go.id = null; for (let s = 0; s < MIX_S + 0.05; s += DT) w.at = play(w.p, w.go, null, DT) })
    then('加在身上的全部收回 0', () => { for (const c of CHANNELS) expect(Math.abs(w.at[c])).toBeLessThan(1e-9) })
  })
  scenario('表裡每一個動作都接得起來：頭尾不跳，數值都在關節的範圍裡', ({ given, when, then }) => {
    given('店員的動作表', () => {})
    when('每一個從頭到尾走一遍', () => {})
    then('一輪接一輪的，尾巴接得上開頭；每一小步都不會跳', () => {
      const a = stillActing(), b = stillActing(), over: string[] = []
      for (const id of Object.keys(CREW_MOTIONS) as CrewMotionId[]) {
        const m = CREW_MOTIONS[id], n = Math.max(60, Math.ceil(m.s * 60))
        for (const c of CHANNELS) m.tracks[c]?.forEach((k, i, l) => { if (i && k.t <= l[i - 1].t) over.push(`${id} ${c}: key ${i} out of order`); if (Math.abs(k.v) > REACH[c]) over.push(`${id} ${c}: ${k.v}, further than it goes`) })
        for (let i = 0; i < n; i++) {
          actAt(m, i / n, a); actAt(m, (i + 1) / n - 1e-6, b)
          for (const c of CHANNELS) if (Math.abs(a[c] - b[c]) > MOST(c) * (m.s * 60 / n)) over.push(`${id} ${c} at ${(i / n).toFixed(2)}: ${a[c].toFixed(3)} > ${b[c].toFixed(3)}`)
        }
        if (m.loop) { actAt(m, 0, a); actAt(m, 1 - 1e-6, b); for (const c of CHANNELS) expect(Math.abs(a[c] - b[c])).toBeLessThan(0.01) }
      }
      expect(over).toEqual([])
    })
  })
})
