import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FAN_MOVES, FAN_WANTED, canFan, fanBeat, fanHome, fanStart, fanStep, type FanMoveKind, type FanNow, type FanState } from '@/game/staff/bossFan'

/** at his place at the fire through business, nothing in his hands */
const atFire: FanNow = { fanning: false, business: true, bothHands: false, atHolder: true, free: true, dressed: true, seen: true }
/** a frame at 60 a second, `secs` of them */
const run = (s: FanState, n: FanNow, secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) fanStep(s, n, 1 / 60); return s }
/** till the move under way is done (and what's so starts no other) */
const finish = (s: FanState, n: FanNow) => run(s, n, (s.move ? FAN_MOVES[s.move].s : 0) + 0.05)

feature('老闆的扇子插在腰間，有時放在桌上（第 1561 項）', () => {
  scenario('營業中第一次搧火：從桌上的扇架拿起來，搧完插回腰間', ({ given, when, then, and }) => {
    let s = fanStart()
    given('開店時扇子在扇架上', () => { expect(fanHome(s)).toBe(true) })
    when('他開始搧火', () => { fanStep(s, { ...atFire, fanning: true }, 1 / 60) })
    then('伸手到扇架拿起扇子', () => { expect(s.move).toBe('take') })
    and('拿到手上', () => { s = finish(s, { ...atFire, fanning: true }); expect(s.at).toBe('hand'); expect(s.move).toBe(null) })
    and('搧完插回腰間', () => {
      fanStep(s, atFire, 1 / 60)
      expect(s.move).toBe('tuck')
      s = finish(s, atFire)
      expect(s.at).toBe('waist')
    })
  })

  scenario('之後每次搧火都從腰間抽出來，抽出不到一秒', ({ given, when, then, and }) => {
    const s: FanState = { at: 'waist', move: null, t: 0 }
    given('扇子插在腰間', () => {})
    when('又要搧火', () => { fanStep(s, { ...atFire, fanning: true }, 1 / 60) })
    then('從腰間抽出來', () => { expect(s.move).toBe('draw') })
    and('抽出來不到一秒（一次搧火 2.2 秒，大半是在搧）', () => { expect(FAN_MOVES.draw.s).toBeLessThan(1); expect(FAN_MOVES.draw.s).toBeLessThan(2.2 / 2) })
    and('抽完在手上搧', () => { finish(s, { ...atFire, fanning: true }); expect(s.at).toBe('hand') })
  })

  scenario('搧到一半要用兩手（端火上的東西、穿串）時，扇子放回桌上；下一次搧火從桌上拿，搧完又插回腰間', ({ given, when, then, and }) => {
    const s: FanState = { at: 'hand', move: null, t: 0 }
    given('他正拿著扇子搧火', () => {})
    when('要用兩手端東西', () => { fanStep(s, { ...atFire, bothHands: true }, 1 / 60) })
    then('扇子放回扇架', () => { expect(s.move).toBe('put'); finish(s, { ...atFire, bothHands: true }); expect(fanHome(s)).toBe(true) })
    and('放在桌上時不會自己跑回腰間', () => { run(s, atFire, 5); expect(fanHome(s)).toBe(true) })
    and('下一次搧火從扇架拿起來', () => { fanStep(s, { ...atFire, fanning: true }, 1 / 60); expect(s.move).toBe('take'); finish(s, { ...atFire, fanning: true }) })
    and('搧完插回腰間', () => { fanStep(s, atFire, 1 / 60); expect(s.move).toBe('tuck'); finish(s, atFire); expect(s.at).toBe('waist') })
  })

  scenario('插在腰間時用兩手做事，扇子留在腰間', ({ then }) => {
    then('不動', () => { const s: FanState = { at: 'waist', move: null, t: 0 }; run(s, { ...atFire, bothHands: true }, 3); expect(s.at).toBe('waist'); expect(s.move).toBe(null) })
  })

  scenario('抽出或拿起到一半就不搧了（要用兩手端東西、被叫走），扇子照原路收回去，不拿到手上', ({ given, when, then, and }) => {
    const s: FanState = { at: 'waist', move: null, t: 0 }
    const carrying: FanNow = { ...atFire, bothHands: true }
    given('扇子插在腰間，他開始搧火，抽到一半', () => {
      fanStep(s, { ...atFire, fanning: true }, 1 / 60)
      run(s, { ...atFire, fanning: true }, 0.5)
      expect(s.move).toBe('draw')
    })
    when('要用兩手端火上的東西，不搧了', () => { fanStep(s, carrying, 1 / 60) })
    then('扇子往回走，不再往手上去', () => {
      expect(s.back).toBe(true)
      expect(s.move).toBe('draw')
      const t = s.t
      fanStep(s, carrying, 1 / 60)
      expect(s.t).toBeLessThan(t)
    })
    and('走了多遠就回多遠，插回腰間，不放到扇架', () => { run(s, carrying, 0.6); expect(s.at).toBe('waist'); expect(s.move).toBe(null) })
    and('還沒插回去又要搧：再往手上去', () => {
      const r: FanState = { at: 'waist', move: null, t: 0 }
      fanStep(r, { ...atFire, fanning: true }, 1 / 60)
      run(r, { ...atFire, fanning: true }, 0.5)
      run(r, carrying, 0.08)
      expect(r.move).toBe('draw')
      const t = r.t
      fanStep(r, { ...atFire, fanning: true }, 1 / 60)
      expect(r.back).toBe(false)
      expect(r.t).toBeGreaterThan(t)
      finish(r, { ...atFire, fanning: true })
      expect(r.at).toBe('hand')
    })
    and('從扇架拿到一半就不搧了：放回扇架', () => {
      const r = fanStart()
      fanStep(r, { ...atFire, fanning: true }, 1 / 60)
      run(r, { ...atFire, fanning: true }, 0.4)
      expect(r.move).toBe('take')
      run(r, carrying, 0.5)
      expect(fanHome(r)).toBe(true)
    })
  })

  scenario('兩手有事要做時（夾火上的串），扇子一離手，手就去做事，不先收回來（第 1829 項）', ({ given, when, then, and }) => {
    const wanted: FanNow = { ...atFire, bothHands: true }
    /** the fan in his hand on its move just now */
    const inHand = (s: FanState) => !!s.move && fanBeat(s.move, s.t).held
    /** frames till his hand's free of it, and whether it was still in it the frame before */
    const till = (s: FanState) => { let n = 0, held = true; while (s.move && n < 200) { held = inHand(s); fanStep(s, wanted, 1 / 60); n++ } return { n, held } }
    let s: FanState = { at: 'hand', move: null, t: 0 }
    given('他正拿著扇子搧火', () => {})
    when('火上的串好了，要用夾子夾', () => { fanStep(s, wanted, 1 / 60) })
    then('扇子放回扇架，一放好手就空出來，不到半秒', () => {
      const { n, held } = till(s)
      expect(fanHome(s)).toBe(true)
      expect(held).toBe(true)
      expect(n / 60).toBeLessThan(0.5)
    })
    and('正要插回腰間時也一樣，插好就空出來', () => {
      s = { at: 'hand', move: null, t: 0 }
      fanStep(s, atFire, 1 / 60)
      expect(s.move).toBe('tuck')
      const { n, held } = till(s)
      expect(s.at).toBe('waist'); expect(held).toBe(true)
      expect(n / 60).toBeLessThan(0.6)
    })
    and('抽到一半收回去：回到腰間就空出來，手不用再走回原來的地方', () => {
      s = { at: 'waist', move: null, t: 0 }
      run(s, { ...atFire, fanning: true }, 0.6)
      expect(inHand(s)).toBe(true)
      const { n, held } = till(s)
      expect(s.at).toBe('waist'); expect(held).toBe(true)
      expect(n / 60).toBeLessThan(0.4)
    })
    and('手還沒碰到扇子：直接去做事', () => {
      s = { at: 'waist', move: null, t: 0 }
      run(s, { ...atFire, fanning: true }, 0.2)
      expect(inHand(s)).toBe(false)
      fanStep(s, wanted, 1 / 60)
      expect(s.move).toBe(null); expect(s.at).toBe('waist')
    })
    and('收得比平常俐落一點，不會快到像用甩的', () => { expect(FAN_WANTED).toBeGreaterThan(1); expect(FAN_WANTED).toBeLessThanOrEqual(1.35) })
    and('沒有別的事時，手照樣好好收回來', () => {
      s = { at: 'hand', move: null, t: 0 }
      fanStep(s, atFire, 1 / 60)
      let let0 = 0
      while (s.move) { if (!inHand(s)) let0++; fanStep(s, atFire, 1 / 60) }
      expect(let0 / 60).toBeGreaterThan(0.3)
    })
  })

  scenario('收店時，扇子放回桌上的扇架；晚上離開位子前一定在扇架上', ({ given, when, then, and }) => {
    const s: FanState = { at: 'waist', move: null, t: 0 }
    const shut: FanNow = { ...atFire, business: false }
    given('營業時扇子插在腰間', () => {})
    when('收店（客人走了、關店）時他不在位子上', () => { run(s, { ...shut, atHolder: false }, 2) })
    then('先帶在身上', () => { expect(s.at).toBe('waist') })
    and('回到位子上就從腰間抽出來、放回扇架', () => {
      fanStep(s, shut, 1 / 60)
      expect(s.move).toBe('stash')
      finish(s, shut)
      expect(fanHome(s)).toBe(true)
    })
    and('關店後搧火：從扇架拿起，搧完放回扇架，不插在腰間', () => {
      fanStep(s, { ...shut, fanning: true }, 1 / 60)
      expect(s.move).toBe('take')
      finish(s, { ...shut, fanning: true })
      fanStep(s, shut, 1 / 60)
      expect(s.move).toBe('put')
      finish(s, shut)
      expect(fanHome(s)).toBe(true)
    })
  })

  scenario('換上睡衣時，扇子不在身上', ({ then }) => {
    then('在扇架上', () => {
      for (const at of ['waist', 'hand'] as const) {
        const s: FanState = { at, move: null, t: 0 }
        fanStep(s, { ...atFire, dressed: false }, 1 / 60)
        expect(fanHome(s)).toBe(true)
      }
    })
  })

  scenario('看不到他時（在外場、上樓、在門後），動作一下子做完', ({ then, and }) => {
    then('搧到一半被叫出去：扇子直接在腰間', () => {
      const s: FanState = { at: 'hand', move: null, t: 0 }
      fanStep(s, { ...atFire, seen: false }, 1 / 60)
      expect(s.at).toBe('waist'); expect(s.move).toBe(null)
    })
    and('插回腰間做到一半：直接插好', () => {
      const s: FanState = { at: 'hand', move: 'tuck', t: 0.1 }
      fanStep(s, { ...atFire, seen: false }, 1 / 60)
      expect(s.at).toBe('waist'); expect(s.move).toBe(null)
    })
  })

  scenario('扇子在玩家手上時，老闆拿不到，不搧', ({ then, and }) => {
    then('扇架上沒有扇子時不能搧', () => { expect(canFan(fanStart(), { atHolder: true, free: false, dressed: true })).toBe(false) })
    and('也不會伸手去拿', () => { const s = fanStart(); fanStep(s, { ...atFire, fanning: true, free: false }, 1 / 60); expect(s.move).toBe(null) })
    and('插在腰間時照樣能搧', () => { expect(canFan({ at: 'waist', move: null, t: 0 }, { atHolder: false, free: false, dressed: true })).toBe(true) })
  })

  scenario('抽出、插回、拿起、放下都有預備動作與餘勢，中間不跳', ({ then, and }) => {
    // (240 a second, its last at its end)
    const beats = (k: FanMoveKind) => { const n = Math.round(FAN_MOVES[k].s * 240); return Array.from({ length: n + 1 }, (_, i) => fanBeat(k, (i / n) * FAN_MOVES[k].s)) }
    then('抽出時手先回到腰間，碰到扇子才拿起來', () => {
      for (const b of beats('draw')) if (b.reach < 1) { expect(b.held).toBe(false); expect(b.out).toBe(0) }
      expect(beats('draw').some((b) => b.held)).toBe(true)
    })
    and('抽出後揮過頭一點再回到搧火的位置（餘勢）', () => {
      const bs = beats('draw')
      expect(Math.max(...bs.map((b) => b.carry))).toBeGreaterThan(1.03)
      expect(bs[bs.length - 1].carry).toBeCloseTo(1, 6)
    })
    and('插回腰間時往下壓一點再回來，手按一下才放開', () => {
      const bs = beats('tuck')
      expect(Math.max(...bs.map((b) => b.in))).toBeGreaterThan(1.03)
      const held = bs.filter((b) => !b.held && b.in >= 0.999 && b.back === 0)
      expect(held.length / 240).toBeGreaterThanOrEqual(0.05)
      expect(bs[bs.length - 1].back).toBeCloseTo(1, 6)
    })
    and('放回扇架：放好了才放手', () => {
      for (const b of beats('put')) if (b.held) expect(b.back).toBe(0)
      for (const b of beats('put')) if (b.back > 0) expect(b.in).toBeGreaterThanOrEqual(0.999)
    })
    and('扇子不是在扇架上就是在他身上，不會兩邊都有或都沒有', () => {
      for (const k of ['take', 'put', 'stash'] as const) {
        for (const b of beats(k)) expect(b.inHolder && b.held, `${k}`).toBe(false)
        // (taken: in its holder till his hand's on it; put: in his hand till it's in)
        if (k === 'take') for (const b of beats(k)) expect(b.inHolder).toBe(b.reach < 1)
        if (k !== 'take') { const bs = beats(k); expect(bs[0].inHolder).toBe(false); expect(bs[bs.length - 1].inHolder).toBe(true) }
      }
    })
    and('每一格的變化都不大（不跳），每一段都是慢慢開始、慢慢停（沒有突然起步）', () => {
      for (const k of Object.keys(FAN_MOVES) as FanMoveKind[]) {
        const s = FAN_MOVES[k].s, n = Math.round(s * 60)
        // (each beat that moves something four frames at least)
        for (const [key, b] of Object.entries(FAN_MOVES[k].beats)) if (key !== 'hold') expect((b[1] - b[0]) * s * 60, `${k} ${key}`).toBeGreaterThanOrEqual(4)
        let was = fanBeat(k, 0)
        for (let i = 1; i <= n; i++) {
          const b = fanBeat(k, (i / n) * s)
          for (const key of ['reach', 'out', 'carry', 'in', 'back'] as const) {
            const d = Math.abs(b[key] - was[key])
            expect(d, `${k} ${key} @${i}`).toBeLessThan(0.45)
          }
          was = b
        }
        // (the frame a beat starts in: barely moved yet)
        const beats = FAN_MOVES[k].beats
        for (const [key, b] of [['reach', beats.reach], ['out', beats.out], ['carry', beats.carry], ['in', beats.in], ['back', beats.back]] as const) {
          if (!b) continue
          const a = fanBeat(k, b[0] * s), z = fanBeat(k, b[0] * s + 1 / 60)
          expect(Math.abs(z[key] - a[key]), `${k} ${key} start`).toBeLessThan(0.15)
        }
      }
    })
  })
})
