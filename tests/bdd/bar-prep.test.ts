import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { barReady, closeJob, papersToLay, prepJob, sweepJob, TIDY_S, type BarRound, type PrepJob } from '@/game/service/barPrep'
import { paperLen } from '@/game/service/barPaper'

// (item 1237, the owner's 「這邊需要注意一下，外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」)
// A bar of places in a row, one unit apart; the floor's servers off one list (game/service/barPrep), a step of 0.05 s at a time: walking
// a unit a second to the place they've taken, then the beats there (game/service/barPaper's)
type Kind = 'take' | 'wipe' | 'lay'
type Done = { t: number; who: number; kind: Kind; seat: number }
type Who = { at: number; from: number; seat: number; kind: Kind; left: number }

function run(seats: number, who: { at: number; from?: number }[], shut: boolean, down: number[] = []) {
  const away = new Set<number>(), wiped = new Set<number>()
  for (let s = 0; s < seats; s++) if (shut ? !down.includes(s) : false) away.add(s)
  const ws: Who[] = who.map((w) => ({ at: w.at, from: w.from ?? 0, seat: -1, kind: 'wipe', left: 0 }))
  const done: Done[] = [], chosen: Done[] = [], clash: string[] = []
  const job: PrepJob = { seat: -1, lay: false }
  let me = 0
  const r: BarRound = { seats, away, wiped, claimed: (s) => ws.some((w, i) => i !== me && w.seat === s), far: (s) => Math.abs(ws[me].at - s) }
  for (let t = 0; t < 600; t += 0.05) {
    ws.forEach((w, i) => {
      me = i
      if (t < w.from) return
      if (w.seat < 0) {
        if (!shut) {
          const n = closeJob(r)
          if (n < 0) return
          w.seat = n; w.kind = 'take'
        } else {
          if (!prepJob(r, job)) return
          w.seat = job.seat; w.kind = job.lay ? 'lay' : 'wipe'
        }
        chosen.push({ t, who: i, kind: w.kind, seat: w.seat })
        const beats = w.kind === 'take' ? paperLen(true, false, false) : w.kind === 'lay' ? paperLen(false, true, false) : paperLen(!away.has(w.seat), false, true)
        w.left = Math.abs(w.at - w.seat) + beats
        w.at = w.seat
      }
      w.left -= 0.05
      if (w.left > 1e-9) return
      if (w.kind === 'take') away.add(w.seat)
      if (w.kind === 'wipe') { away.add(w.seat); wiped.add(w.seat) }
      if (w.kind === 'lay') away.delete(w.seat)
      done.push({ t, who: i, kind: w.kind, seat: w.seat })
      w.seat = -1
    })
    const on = ws.filter((w) => w.seat >= 0).map((w) => w.seat)
    if (new Set(on).size !== on.length) clash.push(`${t.toFixed(2)}: ${on.join(',')}`)
  }
  return { away, wiped, done, chosen, clash }
}

feature('外場收、擦、鋪餐桌紙：打烊收光，開店前先全部擦過再全部鋪上，大家一起做', () => {
  scenario('打烊：每個座位的紙都收走，檯面整晚是空的', ({ when, then, and }) => {
    when('兩位外場從吧台兩頭開始收', (w) => { w.r = run(8, [{ at: 0 }, { at: 7 }], false) })
    then('8 個座位都收了，各收一次', (w) => {
      expect(w.r.away.size).toBe(8)
      expect(w.r.done.map((d: Done) => d.seat).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    })
    and('收店時不擦（擦留到開店前）', (w) => { expect(w.r.done.every((d: Done) => d.kind === 'take')).toBe(true) })
    and('沒有兩個人同時去收同一個座位', (w) => { expect(w.r.clash).toEqual([]) })
    and('兩人各收自己那頭的一半', (w) => {
      expect(w.r.done.filter((d: Done) => d.who === 0).length).toBe(4)
      expect(w.r.done.filter((d: Done) => d.who === 0).every((d: Done) => d.seat < 4)).toBe(true)
    })
  })
  scenario('開店前：整條吧台先擦過一遍，才開始鋪紙', ({ when, then, and }) => {
    when('一位外場準備 8 個座位（前一晚都收光了）', (w) => { w.r = run(8, [{ at: 0 }], true) })
    then('8 個座位都擦過、都鋪上新的', (w) => {
      expect(barReady({ seats: 8, away: w.r.away, wiped: w.r.wiped })).toBe(true)
      expect(w.r.done.filter((d: Done) => d.kind === 'wipe').length).toBe(8)
      expect(w.r.done.filter((d: Done) => d.kind === 'lay').length).toBe(8)
    })
    and('第一張紙是在最後一個座位擦完以後才鋪的', (w) => {
      const lastWipe = Math.max(...w.r.done.filter((d: Done) => d.kind === 'wipe').map((d: Done) => d.t))
      const firstLay = Math.min(...w.r.done.filter((d: Done) => d.kind === 'lay').map((d: Done) => d.t))
      expect(firstLay).toBeGreaterThan(lastWipe)
    })
    and('沿著吧台一個接一個擦，再一個接一個鋪回來，不跳來跳去', (w) => {
      expect(w.r.done.filter((d: Done) => d.kind === 'wipe').map((d: Done) => d.seat)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
      expect(w.r.done.filter((d: Done) => d.kind === 'lay').map((d: Done) => d.seat)).toEqual([7, 6, 5, 4, 3, 2, 1, 0])
    })
  })
  scenario('開店前兩位外場一起做：不搶同一個座位，每個座位都是擦過才鋪', ({ when, then, and }) => {
    when('兩位外場從吧台兩頭開始', (w) => { w.r = run(8, [{ at: 0 }, { at: 7 }], true) })
    then('沒有兩個人同時在同一個座位', (w) => { expect(w.r.clash).toEqual([]) })
    and('每個座位擦一次、鋪一次，鋪在擦之後', (w) => {
      for (let s = 0; s < 8; s++) {
        const wipes = w.r.done.filter((d: Done) => d.seat === s && d.kind === 'wipe'), lays = w.r.done.filter((d: Done) => d.seat === s && d.kind === 'lay')
        expect(wipes.length, `座位 ${s}`).toBe(1)
        expect(lays.length, `座位 ${s}`).toBe(1)
        expect(lays[0].t, `座位 ${s}`).toBeGreaterThan(wipes[0].t)
      }
    })
    and('還有沒人擦的座位時，誰都不先去鋪', (w) => {
      const lastWipe = Math.max(...w.r.chosen.filter((d: Done) => d.kind === 'wipe').map((d: Done) => d.t))
      const firstLay = Math.min(...w.r.chosen.filter((d: Done) => d.kind === 'lay').map((d: Done) => d.t))
      expect(firstLay).toBeGreaterThanOrEqual(lastWipe)
    })
  })
  scenario('先進店的外場不站著等：另一位還沒到，就先做他那一段', ({ when, then, and }) => {
    when('一位 15:50 就到，另一位晚 20 秒（遊戲裡二十分鐘）才到', (w) => {
      w.r = run(8, [{ at: 0 }, { at: 7, from: 20 }], true)
      w.halves = run(8, [{ at: 0 }], true)
    })
    then('先到的那位做了一大半', (w) => {
      expect(w.r.done.filter((d: Done) => d.who === 0).length).toBeGreaterThan(8)
    })
    and('後到的那位接手剩下的，一起做完', (w) => {
      expect(w.r.done.filter((d: Done) => d.who === 1).length).toBeGreaterThan(0)
      expect(barReady({ seats: 8, away: w.r.away, wiped: w.r.wiped })).toBe(true)
    })
    and('比一個人做完快', (w) => {
      const end = (r: { done: Done[] }) => Math.max(...r.done.map((d) => d.t))
      expect(end(w.r)).toBeLessThan(end(w.halves))
    })
  })
  scenario('前一晚沒收到的紙：開店前先收起來再擦，不直接在紙上擦', ({ when, then, and }) => {
    when('座位 2 和 5 的紙前一晚還鋪著', (w) => { w.r = run(8, [{ at: 0 }], true, [2, 5]) })
    then('那兩個座位第一件事是擦（擦之前把紙收起來），不是鋪', (w) => {
      for (const s of [2, 5]) expect(w.r.done.find((d: Done) => d.seat === s)?.kind).toBe('wipe')
    })
    and('最後每個座位都是新鋪的紙', (w) => { expect(barReady({ seats: 8, away: w.r.away, wiped: w.r.wiped })).toBe(true) })
  })
  scenario('還要鋪幾張：每個座位擦過、鋪好才算好', ({ then, and }) => {
    then('前一晚收光、還沒擦：8 張', () => { expect(papersToLay({ seats: 8, away: new Set([0, 1, 2, 3, 4, 5, 6, 7]), wiped: new Set() })).toBe(8) })
    and('擦過 3 個、鋪好其中 1 個：還有 7 張', () => {
      expect(papersToLay({ seats: 8, away: new Set([0, 1, 3, 4, 5, 6, 7]), wiped: new Set([0, 1, 2]) })).toBe(7)
    })
    and('全部擦過、鋪好：準備好了', () => {
      expect(barReady({ seats: 8, away: new Set(), wiped: new Set([0, 1, 2, 3, 4, 5, 6, 7]) })).toBe(true)
    })
  })
  // (item 1406: they stand square behind a place to do it, where the one sat there is; the owner's companion sits by his fire till she's in)
  scenario('有人坐在吧台邊：那個座位先跳過，其他座位照樣擦、照樣鋪', ({ given, then, and }) => {
    given('座位 3 有人坐著，紙還沒鋪，其他七個都擦過、鋪好了', (w) => {
      w.r = { seats: 8, away: new Set([3]), wiped: new Set([0, 1, 2, 4, 5, 6, 7]) }
    })
    then('跳過那個座位，不用再多拿紙，吧台算準備好了（可以接著擺筷子和碟子）', (w) => {
      expect(papersToLay(w.r, (s) => s === 3)).toBe(0)
      expect(barReady(w.r, (s) => s === 3)).toBe(true)
    })
    and('那個人離開以後，還有一張要鋪', (w) => {
      expect(papersToLay(w.r)).toBe(1)
      expect(barReady(w.r)).toBe(false)
    })
  })

  // (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: the bar ready, the servers stood at their places till the doors opened)
  scenario('吧台鋪好後還沒開門：兩位外場沿著走道一段一段掃地，不掃同一段，每段都掃到', ({ when, then, and }) => {
    when('兩位外場從吧台兩端開始掃', (w) => {
      const swept = new Set<number>(), on = [-1, -1], at = [0, 7], order: number[][] = [[], []]
      let me = 0
      const r: BarRound = { seats: 8, away: new Set(), wiped: new Set(), claimed: (s) => on.some((x, i) => i !== me && x === s), far: (s) => Math.abs(at[me] - s) }
      // (each a stretch at a time: there, swept TIDY_S, on to the next; the two in turn, as the frames have them)
      for (let t = 0; t < 120; t += TIDY_S) {
        for (me = 0; me < 2; me++) {
          if (on[me] >= 0) { swept.add(on[me]); at[me] = on[me]; on[me] = -1 }
          const n = sweepJob(r, swept)
          if (n >= 0) { on[me] = n; order[me].push(n) }
        }
      }
      w.order = order; w.swept = swept
    })
    then('八段都掃過', (w) => { expect([...(w.swept as Set<number>)].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]) })
    and('兩人掃的段沒有重複', (w) => {
      const [a, b] = w.order as number[][]
      expect(a.filter((s) => b.includes(s))).toEqual([])
    })
    and('各自從自己那一端往中間掃', (w) => {
      const [a, b] = w.order as number[][]
      expect(a[0]).toBe(0)
      expect(b[0]).toBe(7)
      expect(a).toEqual([...a].sort((x, y) => x - y))
      expect(b).toEqual([...b].sort((x, y) => y - x))
    })
  })
  scenario('都掃過了：沒有可掃的，回自己的位置', ({ then }) => {
    then('沒有下一段', () => {
      const r: BarRound = { seats: 3, away: new Set(), wiped: new Set(), claimed: () => false, far: (s) => s }
      expect(sweepJob(r, new Set([0, 1, 2]))).toBe(-1)
    })
  })
})
