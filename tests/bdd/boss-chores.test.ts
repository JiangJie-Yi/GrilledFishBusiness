import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOARD_CLEAN_S, boardDirt, fireAct, shutAct, type ShutNow } from '@/game/staff/bossChores'

feature('老闆在爐前做的事跟著火（店主說的：「沒東西烤?」）', () => {
  scenario('沒開店、炭沒生、網上空的：不搧冷灶、不夾空網，改擦旁邊的大砧板', ({ then, and }) => {
    then('輪到夾、輪到搧，都改成擦砧板', () => {
      expect(fireAct('tongs', false, false, 0, true)).toBe('wipe')
      expect(fireAct('fan', false, false, 0, true)).toBe('wipe')
    })
    and('砧板不在身邊或上面有東西：站著休息，不對空氣比劃', () => {
      expect(fireAct('tongs', false, false, 0, false)).toBe('idle')
      expect(fireAct('fan', false, false, 0, false)).toBe('idle')
    })
  })

  scenario('沒開店但火生著：搧火照搧；網上有東西才夾', ({ then, and }) => {
    then('火生著就搧', () => { expect(fireAct('fan', false, true, 0, true)).toBe('fan') })
    and('火生著、網上有東西就夾；火生著網上空的就擦砧板', () => {
      expect(fireAct('tongs', false, true, 2, true)).toBe('tongs')
      expect(fireAct('tongs', false, true, 0, true)).toBe('wipe')
    })
    and('網上有東西但火沒生：不夾（不會在冷灶上翻）', () => { expect(fireAct('tongs', false, false, 3, true)).toBe('wipe') })
  })

  scenario('營業中：搧火照舊；網上空的就拿著夾子等，不夾空氣，也不去擦砧板', ({ then }) => {
    then('搧照搧、有東西才夾、空的就等', () => {
      expect(fireAct('fan', true, true, 0, true)).toBe('fan')
      expect(fireAct('tongs', true, true, 1, true)).toBe('tongs')
      expect(fireAct('tongs', true, true, 0, true)).toBe('idle')
    })
  })
})

// (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: the shop shut, him on his phone at his fire among his crew getting ready;
// and through the night's leaving stood still at it half a minute at a time)
feature('閉店時老闆一直有事做（店主說的：「閉店時，有人物在店內時，應該要找事做。」）', () => {
  const now = (o: Partial<ShutNow> = {}): ShutNow => ({ alone: false, closing: false, lit: false, onFire: 0, canWipe: true, dirty: true, round: 0, ...o })
  const beats = ['tongs', 'fan', 'wave', 'idle', 'phone'] as const
  scenario('員工在店裡準備時：不滑手機、不站著、不對沒人的地方揮手，擦砧板或翻進貨帳本', ({ then, and }) => {
    then('輪到揮手、休息、手機，都拿出帳本', () => {
      for (let round = 0; round < 6; round++) for (const b of ['wave', 'idle', 'phone'] as const) expect(shutAct(b, now({ round })), `第 ${round} 輪 ${b}`).toBe('book')
    })
    // (item 1347: the board not there by him, his fan's beat a look round the shop (a stretch every other round), not his book again)
    and('炭沒生：輪到夾、搧就擦（用過的）砧板；砧板不在身邊，輪到夾看帳本、輪到搧看看店裡', () => {
      expect(shutAct('tongs', now())).toBe('wipe')
      expect(shutAct('fan', now())).toBe('wipe')
      expect(shutAct('tongs', now({ canWipe: false }))).toBe('book')
      expect(shutAct('fan', now({ canWipe: false }))).toBe('look')
    })
    and('火生著照搧；網上有東西才夾', () => {
      expect(shutAct('fan', now({ lit: true }))).toBe('fan')
      expect(shutAct('tongs', now({ lit: true, onFire: 2 }))).toBe('tongs')
      expect(shutAct('tongs', now({ lit: true }))).toBe('wipe')
    })
  })
  scenario('店裡只剩他一個：手機只是偶爾休息，每兩輪一次', ({ then, and }) => {
    then('偶數輪輪到手機才滑，奇數輪改看帳本', () => {
      expect(shutAct('phone', now({ alone: true, round: 0 }))).toBe('phone')
      expect(shutAct('phone', now({ alone: true, round: 1 }))).toBe('book')
      expect(shutAct('phone', now({ alone: true, round: 2 }))).toBe('phone')
    })
    and('揮手、休息還是拿帳本', () => {
      expect(shutAct('wave', now({ alone: true }))).toBe('book')
      expect(shutAct('idle', now({ alone: true }))).toBe('book')
    })
  })
  scenario('收店時讓火慢慢熄：不搧火，網上還有東西才夾下來；不滑手機', ({ then, and }) => {
    then('火還生著也不搧，改擦砧板或看看店裡', () => {
      expect(shutAct('fan', now({ closing: true, lit: true }))).toBe('wipe')
      expect(shutAct('fan', now({ closing: true, lit: true, canWipe: false }))).toBe('look')
    })
    and('網上還有東西就夾', () => { expect(shutAct('tongs', now({ closing: true, lit: true, onFire: 1 }))).toBe('tongs') })
    and('只剩他一個也不滑手機', () => { expect(shutAct('phone', now({ closing: true, alone: true }))).toBe('book') })
  })
  scenario('不管什麼情況，閉店時的每一拍都在做事，不會站著發呆', ({ then }) => {
    then('所有組合都是夾、搧、擦、帳本或（獨自時的）手機', () => {
      for (const b of beats) for (const alone of [false, true]) for (const closing of [false, true]) for (const lit of [false, true])
        for (const onFire of [0, 3]) for (const canWipe of [false, true]) for (const dirty of [false, true]) for (let round = 0; round < 3; round++) {
          const a = shutAct(b, { alone, closing, lit, onFire, canWipe, dirty, round })
          expect(['tongs', 'fan', 'wipe', 'book', 'phone', 'look', 'stretch']).toContain(a)
          if (a === 'wipe') expect(canWipe && dirty).toBe(true)
          if (a === 'phone') expect(alone && !closing).toBe(true)
        }
    })
  })
})

// (item 1347, the owner's 「老闆在閒置時一直在擦桌子?」: shut, the board at his side wiped 12 seconds of every 29 of his round, all night)
feature('老闆不會一直擦砧板（店主說的：「老闆在閒置時一直在擦桌子?」）', () => {
  const now = (o: Partial<ShutNow> = {}): ShutNow => ({ alone: false, closing: false, lit: false, onFire: 0, canWipe: true, dirty: false, round: 0, ...o })
  scenario('砧板乾淨就不擦：輪到夾改看帳本，輪到搧輪流看看店裡、伸懶腰', ({ then, and }) => {
    then('輪到夾：看帳本', () => {
      for (let round = 0; round < 4; round++) expect(shutAct('tongs', now({ round })), `第 ${round} 輪`).toBe('book')
    })
    and('輪到搧：偶數輪看看店裡，奇數輪伸個懶腰', () => {
      expect(shutAct('fan', now({ round: 0 }))).toBe('look')
      expect(shutAct('fan', now({ round: 1 }))).toBe('stretch')
      expect(shutAct('fan', now({ round: 2 }))).toBe('look')
    })
    and('收店時也一樣，不會擦乾淨的砧板', () => {
      expect(shutAct('tongs', now({ closing: true }))).toBe('book')
      expect(['look', 'stretch']).toContain(shutAct('fan', now({ closing: true, lit: true })))
    })
  })
  scenario('砧板用過才擦，擦幾圈就乾淨', ({ given, when, then, and }) => {
    let dirt = 0
    given('營業中二廚用過砧板（或上面放過東西）', () => { dirt = boardDirt(0, true, 0) })
    then('要擦', () => {
      expect(dirt).toBe(1)
      expect(shutAct('tongs', now({ dirty: dirt > 0 }))).toBe('wipe')
    })
    when(`擦了 ${BOARD_CLEAN_S} 秒（布轉了三圈）`, () => { for (let t = 0; t < BOARD_CLEAN_S * 60; t++) dirt = boardDirt(dirt, false, 1 / 60) })
    then('乾淨了，不再擦，改做別的', () => {
      expect(dirt).toBeLessThan(1e-9)
      expect(shutAct('tongs', now({ dirty: dirt > 0 }))).toBe('book')
      expect(shutAct('fan', now({ dirty: dirt > 0 }))).toBe('look')
    })
    and('擦到一半被打斷，剩下的下次輪到再擦完', () => {
      let d = boardDirt(0, true, 0)
      d = boardDirt(d, false, BOARD_CLEAN_S * 0.4)
      expect(d).toBeCloseTo(0.6, 6)
      expect(shutAct('fan', now({ dirty: d > 0 }))).toBe('wipe')
      d = boardDirt(d, false, BOARD_CLEAN_S * 0.6)
      expect(d).toBe(0)
    })
    and('沒人用就一直乾淨，站著不動也不會變髒', () => {
      let d = 0
      for (let t = 0; t < 600; t++) d = boardDirt(d, false, 0)
      expect(d).toBe(0)
    })
  })
  scenario('一整晚：用過的砧板擦一次，之後一輪裡擦砧板的時間是 0', ({ given, then }) => {
    // (his round, as Boss's ROUND: tongs 7, fan 5, wave 4, idle 4, phone 9)
    const ROUND = [['tongs', 7], ['fan', 5], ['wave', 4], ['idle', 4], ['phone', 9]] as const
    const wiped: number[] = []
    given('收店後連續十輪，一開始砧板是營業中用過的', () => {
      let d = 1
      for (let round = 0; round < 10; round++) {
        let w = 0
        for (const [beat, len] of ROUND) for (let t = 0; t < len; t += 0.1) {
          const a = shutAct(beat, now({ dirty: d > 0, round }))
          if (a === 'wipe') { w += 0.1; d = boardDirt(d, false, 0.1) }
        }
        wiped.push(+w.toFixed(1))
      }
    })
    then(`第一輪擦約 ${BOARD_CLEAN_S} 秒，之後每輪 0 秒（以前每輪 12 秒）`, () => {
      expect(wiped[0]).toBeGreaterThanOrEqual(BOARD_CLEAN_S - 0.11)
      expect(wiped[0]).toBeLessThanOrEqual(BOARD_CLEAN_S + 0.11)
      for (const w of wiped.slice(1)) expect(w).toBe(0)
    })
  })
  // (item 1347: shut with 4.8 s of his tongs' beat left, he wiped till that beat was over, the board a little short of clean, and came back
  // to it 23 s on for a fifth of a second: tests/e2e/_chores1347.mjs, outside git)
  scenario('不管從哪一拍的哪裡開始收店，用過的砧板都一次擦乾淨，不會隔一輪再擦一下', ({ given, then, and }) => {
    const ROUND = [['tongs', 7], ['fan', 5], ['wave', 4], ['idle', 4], ['phone', 9]] as const
    const runs: { from: number; stints: number[]; left: number }[] = []
    given('收店落在一輪 29 秒裡的每一個十分之一秒，各接著看三輪', () => {
      const all: [(typeof ROUND)[number][0], number][] = []
      for (let r = 0; r < 4; r++) for (const [beat, len] of ROUND) for (let i = 0; i < len * 10; i++) all.push([beat, len - i / 10])
      for (let from = 0; from < 290; from++) {
        let d = 1, was = false, run = 0
        const stints: number[] = []
        for (let i = from; i < from + 3 * 290; i++) {
          const [beat, left] = all[i]
          const w = shutAct(beat, now({ dirty: d > 0, need: d * BOARD_CLEAN_S, left, wiping: was, round: Math.floor(i / 290) })) === 'wipe'
          if (w) { run += 0.1; d = boardDirt(d, false, 0.1) } else if (was) { stints.push(+run.toFixed(1)); run = 0 }
          was = w
        }
        if (was) stints.push(+run.toFixed(1))
        runs.push({ from, stints, left: d })
      }
    })
    then('每一種都只擦一次，擦完就乾淨', () => {
      for (const r of runs) {
        expect(r.stints.length, `從一輪的第 ${r.from / 10} 秒收店`).toBe(1)
        expect(r.left, `從一輪的第 ${r.from / 10} 秒收店`).toBe(0)
      }
    })
    and(`那一次擦滿約 ${BOARD_CLEAN_S} 秒，不會只擦一下`, () => {
      for (const r of runs) expect(r.stints[0], `從一輪的第 ${r.from / 10} 秒收店`).toBeGreaterThanOrEqual(BOARD_CLEAN_S - 0.2)
    })
  })
})
