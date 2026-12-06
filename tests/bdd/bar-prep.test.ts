import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { barReady, closeJob, papersToLay, prepJob, type BarRound, type PrepJob } from '@/game/service/barPrep'

// (item 1237, the owner's 「這邊需要注意一下，外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」)
// A bar of places in a row, one unit apart; the floor's servers off one list (game/service/barPrep), a step of 0.05 s at a time: walking
// a unit a second to the place they've taken, then the beats there (game/service/barPaper's: taking up 1.85 s, wiping 2.45 s, laying 1.75 s)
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
        const beats = w.kind === 'take' ? 1.85 : w.kind === 'lay' ? 1.75 : 2.45 + (away.has(w.seat) ? 0 : 1)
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
})
