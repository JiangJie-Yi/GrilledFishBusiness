import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CHANGE_STEPS, newTrayNow, NOTE_STEPS, payTimes, TRAY_BEATS, TRAY_K, trayAt, trayPays, type TrayBeat } from '@/game/money/till'

// (item 1356, the owner's 「如果有找零錢的話，記得員工要拿零錢盤並把錢放在上面給客人，以及與客人的互動，這個小細節希望能做到。」; item 1382, his
// 「不應該是L型拖曳，而是放在零錢盤上給彼此，請將零錢盤移至平板後方。」)
const span = (b: TrayBeat) => TRAY_BEATS.find(([n]) => n === b)!
const mid = (b: TrayBeat) => (span(b)[1] + span(b)[2]) / 2
/** (u at `f` of the way through a beat) */
const into = (b: TrayBeat, f: number) => span(b)[1] + f * (span(b)[2] - span(b)[1])
const at = (u: number) => ({ ...trayAt(u, newTrayNow()) })
/** (every 0.001 of u from `a` to `b`) */
const steps = (a: number, b: number) => Array.from({ length: Math.round((b - a) * 1000) + 1 }, (_, i) => a + i / 1000)
/** (the cashier's hand at the tray: over the note on it, taking it up; over it with the change, laying it on it) */
const herHandThere = (n: ReturnType<typeof at>) =>
  (n.work === 'note' && n.workT >= NOTE_STEPS.over && n.workT < NOTE_STEPS.pick) || (n.work === 'change' && n.workT >= CHANGE_STEPS.carried && n.workT < CHANGE_STEPS.laid)

feature('付現金時，錢放在平板後方的找零盤上給彼此，盤子不動（第 1356、1382 項）', () => {
  scenario('付現金都用找零盤；刷卡的不用', ({ then, and }) => {
    then('付現金的用', () => { expect(trayPays(false)).toBe(true) })
    and('刷卡的不用', () => { expect(trayPays(true)).toBe(false) })
  })

  scenario('用找零盤的結帳比較久；收銀員拿起鈔票坐回來時才按現金鍵', ({ given, then, and }) => {
    given('用找零盤與不用的時間表', (w) => { w.tray = payTimes(true); w.plain = payTimes(false) })
    then('用找零盤的整段比較長', (w) => { expect(w.tray.end).toBe(TRAY_K); expect(TRAY_K).toBeGreaterThan(1); expect(w.plain.end).toBe(1) })
    and('按現金鍵在收鈔票那一拍，她從盤上拿起鈔票以後；鈔票送到抽屜以前，留著抽屜彈出來的時間（0.12 秒，×2 是 0.043）', (w) => {
      expect(w.tray.payIn).toBeGreaterThan(into('note', NOTE_STEPS.pick))
      expect(w.tray.payIn).toBeLessThanOrEqual(into('note', NOTE_STEPS.carried) - 0.043)
    })
    and('收銀機在按現金鍵時從應付金額換成找零', (w) => { expect(w.tray.changeShown).toBe(w.tray.payIn) })
    and('刷卡的照舊：0.86 道謝，不說找多少', (w) => {
      expect(w.plain).toEqual({ end: 1, payIn: 0.44, drawerShut: 0.78, float: 0.62, changeShown: 0.62, handOver: -1, thanks: 0.86 })
    })
  })

  scenario('依序：客人放鈔票、收銀員拿走收進抽屜、拿零錢放上盤子、客人拿起零錢', ({ then, and }) => {
    then('四拍依序，不重疊', () => {
      expect(TRAY_BEATS.map(([b]) => b)).toEqual(['lay', 'note', 'change', 'take'])
      for (const [, a, b] of TRAY_BEATS) expect(b).toBeGreaterThan(a)
      for (let i = 1; i < TRAY_BEATS.length; i++) expect(TRAY_BEATS[i][1]).toBeGreaterThanOrEqual(TRAY_BEATS[i - 1][2])
    })
    and('客人的手伸到盤子上方才開始放', () => { expect(span('lay')[1]).toBeGreaterThanOrEqual(0.34) })
    and('最後一拍在道謝以前做完', () => { expect(span('take')[2]).toBeLessThan(payTimes(true).thanks) })
    and('每一拍的中間就是那一拍', () => { for (const [b] of TRAY_BEATS) expect(at(mid(b)).beat).toBe(b) })
    and('第一拍以前、最後一拍以後什麼都不做', () => { expect(at(0.3).beat).toBe(null); expect(at(TRAY_K - 0.01).beat).toBe(null) })
  })

  scenario('兩人輪流把手伸到盤上，不會同時', ({ then, and }) => {
    then('客人的手在盤上（放低了）時，收銀員的手沒在做事', () => {
      for (const u of steps(0.25, TRAY_K)) { const n = at(u); if (n.reach > 0.99 && n.lift < 0.999) expect(n.work).toBe(null) }
    })
    and('收銀員的手在盤上時，客人的手收著', () => {
      let seen = 0
      for (const u of steps(0.25, TRAY_K)) { const n = at(u); if (herHandThere(n)) { seen++; expect(n.reach).toBe(0) } }
      expect(seen).toBeGreaterThan(0)
    })
  })

  scenario('抽屜在她坐回來收鈔票、拿零錢時開著，零錢一拿起來就關上，她探身送去盤子時抽屜關著；收入在鈔票收進抽屜時跳出', ({ given, then, and }) => {
    given('用找零盤的時間表', (w) => { w.t = payTimes(true) })
    then('拿起鈔票、送進抽屜、放開，一步接一步；拿零錢、送到盤上、放下、收手，一步接一步', () => {
      expect(0 < NOTE_STEPS.over && NOTE_STEPS.over < NOTE_STEPS.pick && NOTE_STEPS.pick < NOTE_STEPS.carried && NOTE_STEPS.carried < 1).toBe(true)
      expect(0 < CHANGE_STEPS.reach && CHANGE_STEPS.reach < CHANGE_STEPS.pick && CHANGE_STEPS.pick < CHANGE_STEPS.carried && CHANGE_STEPS.carried < CHANGE_STEPS.laid && CHANGE_STEPS.laid < 1).toBe(true)
    })
    and('她放下零錢後沿原路收手，用的時間至少是拿著零錢過去的一半（太快，手會趕在身子前面甩起來）', () => {
      expect(1 - CHANGE_STEPS.laid).toBeGreaterThanOrEqual((CHANGE_STEPS.carried - CHANGE_STEPS.pick) / 2)
    })
    and('收入在鈔票放進抽屜時跳出', (w) => {
      expect(w.t.float).toBeGreaterThanOrEqual(into('note', NOTE_STEPS.carried))
      expect(w.t.float).toBeLessThan(span('note')[2])
    })
    and('零錢從抽屜拿起來以後才關，送往盤子的路走不到四分之一就關（她探身出去以前）', (w) => {
      expect(w.t.drawerShut).toBeGreaterThan(into('change', CHANGE_STEPS.pick))
      expect(w.t.drawerShut).toBeLessThan(into('change', CHANGE_STEPS.pick + (CHANGE_STEPS.carried - CHANGE_STEPS.pick) / 4))
    })
    and('收鈔票、放零錢時收銀員的手在做那件事', () => {
      expect(at(mid('note')).work).toBe('note')
      expect(at(mid('change')).work).toBe('change')
      expect(at(mid('note')).hands).toBe(true)
      expect(at(mid('change')).hands).toBe(true)
    })
  })

  scenario('零錢放上盤子時說找多少錢；客人拿到零錢才道謝點頭', ({ given, then, and }) => {
    given('用找零盤的時間表', (w) => { w.t = payTimes(true) })
    then('說找多少錢是在零錢放上盤子的時候', (w) => {
      expect(w.t.handOver).toBeGreaterThanOrEqual(into('change', CHANGE_STEPS.laid))
      expect(w.t.handOver).toBeLessThan(span('change')[2])
    })
    and('零錢放上盤子以後，客人才伸手去拿', (w) => {
      for (const u of steps(1, TRAY_K)) if (at(u).reach > 0) expect(u).toBeGreaterThan(w.t.handOver)
    })
    and('手伸到了零錢才到手上', () => {
      const [, a, b] = span('take')
      expect(at(a - 0.001).taken).toBe(0)
      const down = steps(a, b).find((u) => at(u).lift === 0)
      expect(down).toBeDefined()
      expect(at(down!).taken).toBe(0)
      expect(at(b).taken).toBe(1)
    })
    and('拿到零錢以後才道謝，道謝後點頭', (w) => {
      expect(at(w.t.thanks).taken).toBe(1)
      expect(at(w.t.thanks - 0.005).nod).toBe(0)
      expect(at(w.t.thanks + 0.05).nod).toBeGreaterThan(0)
      expect(w.t.thanks + 0.13).toBeLessThan(TRAY_K)
    })
    and('拿完手收回', () => { expect(at(TRAY_K - 0.01).reach).toBe(0) })
  })

  scenario('客人的手：抬高越過屏風，放低到盤上放鈔票，抬起收回；零錢放上去後再伸過去拿，抬起收回', ({ then, and }) => {
    then('伸出去、收回來的路上手都抬高（越過屏風）', () => {
      for (const u of steps(0.25, TRAY_K)) { const n = at(u); if (n.reach > 0 && n.reach < 0.999) expect(n.lift).toBeGreaterThan(0.999) }
    })
    and('伸到盤子上方以後才放低', () => { expect(at(0.34).reach).toBe(1); expect(at(0.34).lift).toBe(1); expect(at(0.38).lift).toBe(0) })
    and('第一趟拿著鈔票，第二趟去拿零錢', () => { expect(at(0.4).grip).toBe('note'); expect(at(mid('take')).grip).toBe('change') })
    and('放鈔票時手在盤上，放低了', () => { const n = at(0.42); expect(n.reach).toBe(1); expect(n.lift).toBe(0) })
    and('收銀員收鈔票、放零錢時客人的手收著', () => { expect(at(mid('note')).reach).toBe(0); expect(at(mid('change')).reach).toBe(0) })
    and('拿零錢時手在盤上，放低了', () => { const n = at(mid('take')); expect(n.reach).toBe(1); expect(n.lift).toBe(0) })
  })

  scenario('收銀員：伸手前先轉身前傾，手先在身邊準備；零錢放好、手收回來才坐正；客人道謝時小鞠躬', ({ then, and }) => {
    then('客人放鈔票時她還坐正，手沒伸', () => { const n = at(0.36); expect(n.engaged).toBe(0); expect(n.hands).toBe(false) })
    and('開始拿鈔票時，她已經轉過去，手在身邊準備好', () => { const n = at(span('note')[1] - 0.001); expect(n.engaged).toBe(1); expect(n.hands).toBe(true); expect(n.work).toBe(null) })
    and('收鈔票、放零錢的整段都轉著身、手伸著', () => {
      for (const u of steps(span('note')[1], span('change')[2] - 0.001)) { const n = at(u); expect(n.engaged).toBe(1); expect(n.hands).toBe(true) }
    })
    and('零錢放好、手回到身邊以後才收手', () => { const n = at(span('change')[2] + 0.01); expect(n.work).toBe(null); expect(n.hands).toBe(true) })
    and('之後轉正、坐正，手收回', () => { const n = at(span('change')[2] + 0.08); expect(n.engaged).toBe(0); expect(n.hands).toBe(false) })
    and('客人道謝時小鞠躬一下', () => { const t = payTimes(true).thanks; expect(at(t).bow).toBe(0); expect(at(t + 0.08).bow).toBeGreaterThan(0); expect(at(t + 0.16).bow).toBe(0) })
  })

  scenario('每一格算的時候不新建東西', ({ then }) => {
    then('填好給它的那一個再交回來', () => { const n = newTrayNow(); expect(trayAt(0.9, n)).toBe(n) })
  })
})
