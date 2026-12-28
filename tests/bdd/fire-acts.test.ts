import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { beatsIn, BOUT, busyOf, CARRY_S, carryAt, carryFree, DAB_BEATS, flankLead, FLIP_S, flipAt, flipFree, handPace, handsFull, LIFTED, liftAt, OFF_FIRST, offFirst, paced, roundAt, SALT_FALL, saltFor, saltUp, searS, sprung, strokeSize, TURN_FIRST, TURN_LATE, turnS, turnsItself, type CarryPhase, type FlipPhase } from '@/game/staff/fireActs'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { trackAt } from '@/game/staff/acting'
import { newGo } from '@/game/staff/player'
import { DISHES } from '@/data/menu'
import { roastRate } from '@/game/kitchen/fireTend'

const CARRY: CarryPhase[] = ['reach', 'carry', 'place', 'back'], FLIP: FlipPhase[] = ['reach', 'twist', 'back']

feature('爐台前的動作怎麼疊在工作上', () => {
  scenario('上火、取下、翻面：整套動作的進度一路往前，等夾子的時候停在那一格', ({ given, when, then, and }) => {
    const w = { at: [] as number[], flips: [] as number[] }
    given('一支串從架上夾到火上，再一支原地翻面', () => {})
    when('一步一步走完', () => {
      for (const p of CARRY) for (let i = 0; i <= 10; i++) w.at.push(carryAt(p, (CARRY_S[p] * i) / 10))
      for (const p of FLIP) for (let i = 0; i <= 10; i++) w.flips.push(flipAt(p, (FLIP_S[p] * i) / 10))
    })
    then('進度只會往前，頭是 0、尾是 1', () => {
      for (const l of [w.at, w.flips]) { expect(l[0]).toBe(0); expect(l[l.length - 1]).toBeCloseTo(1); for (let i = 1; i < l.length; i++) expect(l[i]).toBeGreaterThanOrEqual(l[i - 1] - 1e-9) }
    })
    and('夾子還沒夾穩時多等一秒，姿勢停在快夾到的那一刻', () => { expect(carryAt('reach', 1.3)).toBe(carryAt('reach', CARRY_S.reach)); expect(flipAt('reach', 1.3)).toBe(flipAt('reach', FLIP_S.reach)) })
  })
  scenario('夾子碰到鐵籤和放下的那一刻，手的加成是 0，身體也停住', ({ given, when, then, and }) => {
    given('夾起一支串、放下、翻面', () => {})
    when('看碰到東西的那幾刻', () => {})
    then('拿夾子的手一點都不加', () => {
      expect(carryFree('reach', 0.75)).toBe(0); expect(carryFree('reach', 1)).toBe(0); expect(carryFree('carry', 0)).toBe(0); expect(carryFree('carry', 1)).toBe(0)
      for (let i = 0; i <= 10; i++) { expect(carryFree('place', i / 10)).toBe(0); expect(flipFree('twist', i / 10)).toBe(0) }
      expect(flipFree('reach', 1)).toBe(0); expect(carryFree('back', 0)).toBe(0); expect(flipFree('back', 0)).toBe(0)
    })
    and('中間拿著走的時候手有自己的弧線，放開之後慢慢放鬆', () => { expect(carryFree('carry', 0.45)).toBeGreaterThan(0.9); expect(carryFree('back', 0.6)).toBe(1) })
    and('身體在夾起與放下的那一刻幾乎沒有在動（動得快，夾子會對不準）', () => {
      for (const id of ['lay', 'lift'] as const) for (const t of [carryAt('reach', CARRY_S.reach), carryAt('place', CARRY_S.place)])
        for (const c of ['nod', 'sway', 'turn', 'squash'] as const) { const tr = CREW_MOTIONS[id].tracks[c]!; const v = Math.abs(trackAt(tr, t) - trackAt(tr, t - 0.012)) / (0.012 * CREW_MOTIONS[id].s); expect(v, `${id} ${c} at ${t}`).toBeLessThan(0.45) }
    })
  })
  scenario('手伸出去、人轉過去：先慢、中間快、最後慢下來，不會第一格就到一大半', ({ given, when, then, and }) => {
    const w = { slow: [] as number[], big: [] as number[], moved: [] as number[] }
    const go = (dt: number, s: number, to: (t: number) => number) => { const l = [0]; let x = 0, v = 0; for (let t = dt; t <= s; t += dt) { const n = sprung(x, v, to(t), dt, 8); x = n.x; v = n.v; l.push(x) } return l }
    given('要轉 150 度（2.62 弧度）', () => {})
    when('一格 1/60 秒；再試二倍速、一格 1/30 秒；再試轉到一半改要去別的地方', () => { w.slow = go(1 / 60, 1.2, () => 2.62); w.big = go(2 / 30, 1.2, () => 2.62); w.moved = go(1 / 60, 1.6, (t) => (t < 0.2 ? 2.62 : 1.4)) })
    then('一秒內轉到，沒有轉過頭', () => { for (const l of [w.slow, w.big]) { expect(2.62 - l[l.length - 1]).toBeLessThan(0.01); for (let i = 1; i < l.length; i++) { expect(l[i]).toBeGreaterThanOrEqual(l[i - 1]); expect(l[i]).toBeLessThanOrEqual(2.62) } } })
    and('頭一格轉不到百分之一，最快的時候也不比別人轉身快多少（每秒 8 弧度）', () => { expect(w.slow[1]).toBeLessThan(0.0262 * 1.0); for (const [l, dt] of [[w.slow, 1 / 60], [w.big, 2 / 30]] as const) for (let i = 1; i < l.length; i++) expect((l[i] - l[i - 1]) / dt).toBeLessThan(8) })
    and('一格的長短不影響走到哪裡', () => { expect(w.big[6]).toBeCloseTo(w.slow[24], 6) })
    and('中途改去別的地方，是慢慢彎過去的，沒有哪一格突然跳', () => { for (let i = 2; i < w.moved.length; i++) expect(Math.abs(w.moved[i] - 2 * w.moved[i - 1] + w.moved[i - 2])).toBeLessThan(0.05); expect(w.moved[w.moved.length - 1]).toBeCloseTo(1.4, 1) })
  })
  scenario('忙的時候動作大、俐落，閒的時候小、鬆；不是整體加速', ({ given, when, then, and }) => {
    const w = { slack: newGo(), busy: newGo(), fast: newGo() }
    given('火上兩支的早場，和九支的尖峰', () => {})
    when('各自上火', () => { paced(w.slack, busyOf(2)); paced(w.busy, busyOf(9)); paced(w.fast, busyOf(9), 2) })
    then('忙的幅度大兩成以上，也比較俐落', () => { expect(w.busy.amp / w.slack.amp).toBeGreaterThan(1.2); expect(w.slack.crisp).toBeLessThan(0); expect(w.busy.crisp).toBeGreaterThan(0.5) })
    and('二倍速時不再加一次', () => { expect(w.fast.crisp).toBeLessThan(w.busy.crisp); expect(w.fast.amp).toBe(w.busy.amp) })
  })
  scenario('烤到一半要翻面：老闆在就等他的夾子來翻，太久沒空才自己翻', ({ given, when, then, and, but }) => {
    given('一支串烤到一半', () => {})
    when('老闆在爐台前', () => {})
    then('輪到他翻，不會自己先轉', () => { expect(turnsItself(0.5, true)).toBe(false); expect(turnsItself(0.6, true)).toBe(false) })
    and('一過五成五還沒翻，他先翻這支，再去夾下一支', () => { expect(TURN_FIRST).toBeGreaterThan(0.5); expect(TURN_FIRST).toBeLessThan(0.6) })
    but('烤到八成他還沒空，就自己翻，不讓一面烤焦', () => { expect(turnsItself(TURN_LATE, true)).toBe(true); expect(TURN_LATE).toBeLessThan(0.85) })
    and('沒有人在爐台前，一到一半就自己翻', () => { expect(turnsItself(0.5, false)).toBe(true) })
  })
  scenario('火上好了一陣子的先取下，托盤上等盤子的讓它先：那邊不會再熟', ({ given, when, then, and }) => {
    const w = { left: 0, trip: 0 }
    given('火最旺的時候，菜單上最快熟的一串', () => {
      w.left = ((2.2 - OFF_FIRST) * Math.min(...DISHES.flatMap((d) => Object.values(d.roast?.times ?? {})))) / roastRate(1)
      w.trip = CARRY_S.reach + CARRY_S.carry + CARRY_S.place + CARRY_S.back + FLIP_S.reach + FLIP_S.twist + FLIP_S.back
    })
    when('老闆的手空下來，火上有好了的，托盤上也有要上盤的', () => {})
    then('剛好的時候照平常的順序，過了一點就先取下它', () => { expect(offFirst(1)).toBe(false); expect(offFirst(1.29)).toBe(false); expect(offFirst(1.3)).toBe(true); expect(offFirst(2)).toBe(true) })
    and('從那時候到烤焦，還夠他做完手上這一趟、再翻完一支', () => { expect(w.left).toBeGreaterThan(w.trip) })
  })
  // (item 2025, the owner's 「整個照影片改」「老闆的烤法…感覺變得很優雅」)
  scenario('翻面：捏著籤尾從鹽裡拔起來，看一眼、翻過去，再插回原位（第 2025 項）', ({ given, when, then, and, but }) => {
    const w = { up: [] as number[], round: [] as number[] }
    given('一條魚一面烤好了，老闆有空', () => { expect(turnS(0)).toBeGreaterThan(1) })
    when('看完整個動作', () => { for (let i = 0; i <= 100; i++) { w.up.push(liftAt(i / 100)); w.round.push(roundAt(i / 100)) } })
    then('一開始和最後都插在鹽裡，中間拔到最高', () => { expect(w.up[0]).toBe(0); expect(w.up[100]).toBe(0); expect(Math.max(...w.up)).toBeCloseTo(LIFTED.turn) })
    and('翻的時候籤在上面：轉到一半時是最高的，轉動的前一成和後一成以外都離開鹽了', () => { expect(w.up[50]).toBeCloseTo(LIFTED.turn); w.round.forEach((r, i) => { if (r > 0.1 && r < 0.9) expect(w.up[i]).toBeGreaterThan(LIFTED.turn * 0.6) }) })
    and('剛好翻半圈，只往一個方向', () => { expect(w.round[0]).toBe(0); expect(w.round[100]).toBe(1); for (let i = 1; i <= 100; i++) expect(w.round[i]).toBeGreaterThanOrEqual(w.round[i - 1]) })
    but('單子多的時候跟以前一樣快', () => { expect(turnS(1)).toBeCloseTo(FLIP_S.twist) })
  })
  // (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」)
  scenario('撒鹽：手舉在自己臉旁邊，鹽往上拋一道弧，再像雪一樣落下（第 2025 項）', ({ given, then, and }) => {
    const HAND = 0.72, ALL = [0.2, 0.35, 0.5, 0.65]
    const at = (to: number, t: number) => HAND + saltUp(HAND, to) * t - (SALT_FALL * t * t) / 2, top = (to: number) => HAND + saltUp(HAND, to) ** 2 / (2 * SALT_FALL)
    given('短短的手舉在臉旁邊，料插在爐子裡，有高有低', () => undefined)
    then('不管多高，都剛好落在料上', () => { for (const to of ALL) expect(at(to, saltFor(HAND, to))).toBeCloseTo(to, 6) })
    and('先往上飛過料的上方，再落下來', () => { for (const to of ALL) { expect(top(to)).toBeGreaterThan(HAND); expect(top(to) - to).toBeGreaterThan(0.55) } })
    and('看得清楚（在空中快一秒），也不會撒進排煙管裡（最高不到 1.37）', () => { for (const to of ALL) { expect(saltFor(HAND, to)).toBeGreaterThan(0.6); expect(saltFor(HAND, to)).toBeLessThan(1.3); expect(top(to)).toBeLessThan(1.37) } })
  })
  scenario('慢慢做還是快手做，看的是他自己手上有沒有事等著，不是店裡有多少人在等（第 2025 項）', ({ given, when, then, but }) => {
    given('一個平常的晚上：外面排著十幾張單，二廚還在取料穿串', () => {})
    when('火上四五串，頂多兩樣事在等他的手', () => {})
    then('他沒有事要趕：慢慢撒、慢慢刷', () => { expect(handsFull(3, 0)).toBe(0); expect(handsFull(5, 2)).toBe(0) })
    but('等著的事越積越多，或火上站滿了，就快起來', () => { expect(handsFull(3, 3)).toBeGreaterThan(0.2); expect(handsFull(3, 4)).toBeGreaterThan(0.6); expect(handsFull(3, 5)).toBe(1); expect(handsFull(8, 0)).toBe(1) })
  })
  scenario('上桌前在塔頂的火上燎一下，皮才脆：有空、火夠高才做（第 2025 項）', ({ given, when, then, but, and }) => {
    given('一條魚烤好了，要離開爐子', () => {})
    when('看店裡忙不忙、火有多高', () => {})
    then('有空、火從塔頂冒出來：燎一秒左右', () => { expect(searS(0, 0.7)).toBeGreaterThan(1); expect(searS(0, 0.7)).toBeLessThan(1.5) })
    and('越忙燎得越短', () => { expect(searS(0.5, 0.7)).toBeLessThan(searS(0.2, 0.7)); expect(searS(0.5, 0.7)).toBeGreaterThan(0.5) })
    and('忙的時候每三串燎一串，短短一下', () => { expect(searS(0.9, 0.7, 0)).toBe(0); expect(searS(0.9, 0.7, 1)).toBe(0); expect(searS(0.9, 0.7, 2)).toBeGreaterThan(0.5); expect(searS(0.9, 0.7, 2)).toBeLessThan(1) })
    but('火小、塔矮的時候不燎', () => { expect(searS(0, 0.2)).toBe(0); expect(searS(1, 0.2, 9)).toBe(0) })
  })
  scenario('單子多的時候老闆手腳變快，清閒的時候照平常（第 1858 項）', ({ given, when, then, and }) => {
    const w = { calm: 0, rush: 0, all: [] as number[] }
    given('火上和砧板上一共兩份，與一共八份', () => { w.calm = handPace(busyOf(2)); w.rush = handPace(busyOf(8)) })
    when('從兩份一份一份加到十份', () => { for (let n = 2; n <= 10; n++) w.all.push(handPace(busyOf(n))) })
    then('兩份照平常的手腳，八份一趟快四成', () => { expect(w.calm).toBe(1); expect(w.rush).toBeCloseTo(0.6, 5) })
    and('越多越快，沒有一下子跳快，也不會再更快', () => { for (let i = 1; i < w.all.length; i++) { expect(w.all[i]).toBeLessThanOrEqual(w.all[i - 1]); expect(w.all[i - 1] - w.all[i]).toBeLessThan(0.11) } expect(Math.min(...w.all)).toBeCloseTo(0.6, 5) })
  })
  scenario('早翻、晚翻，烤好的時候兩面都差不多熟，烤上色的那一面不會變淡', ({ given, when, then, and }) => {
    const w = { ends: [] as number[], worst: 0 }
    given('先烤的那一面快、後烤的那一面慢，差 0.38', () => {})
    when('在五成、六成、七成、八成翻面，各烤到剛好', () => {
      for (const at of [0.5, 0.6, 0.7, 0.8]) {
        let lead = 0, shown = 0
        for (let i = 0; i < 1000; i++) { const r = i / 1000; lead = flankLead(lead, r, 0.001, 0.38, r >= at); const a = r + 0.001 + lead; w.worst = Math.max(w.worst, shown - a); shown = a }
        w.ends.push(lead)
      }
    })
    then('七成以前翻的，兩面一樣熟；八成才翻的，差不到一成二', () => { for (const l of w.ends.slice(0, 3)) expect(Math.abs(l)).toBeLessThan(0.01); expect(Math.abs(w.ends[3])).toBeLessThan(0.12) })
    and('先烤的那一面一路只會更熟，不會退回去', () => { expect(w.worst).toBeLessThan(1e-9) })
  })
  scenario('撒鹽撒三下、刷醬刷兩筆：料落下的時刻跟手同一拍', ({ given, when, then, and }) => {
    given('撒鹽和刷醬的動作', () => {})
    when('照三十分之一秒一格走完', () => {})
    then('每一下都數到一次，不多不少', () => { for (const k of ['pinch', 'brush', 'spoon'] as const) { let n = 0; for (let i = 0; i < 27; i++) n += beatsIn(DAB_BEATS[k], i / 27, (i + 1) / 27); expect(n).toBe(DAB_BEATS[k].length) } })
    and('撒的那一刻，手剛好甩到底', () => { const ry = CREW_MOTIONS.season.tracks.ry!; for (const b of DAB_BEATS.pinch) { expect(trackAt(ry, b)).toBeLessThan(trackAt(ry, b - 0.05)); expect(trackAt(ry, b)).toBeLessThan(trackAt(ry, b + 0.05)) } })
  })
  scenario('搧風是一陣一陣的：越搧越大，停下來看一眼火，再補兩下', ({ given, when, then, and }) => {
    given('一陣搧風', () => {})
    when('看每一刻搧多大', () => {})
    then('開頭和結尾都是 0', () => { expect(strokeSize(0)).toBe(0); expect(strokeSize(BOUT.s)).toBe(0) })
    and('越來越大，看火的時候停住', () => { expect(strokeSize(1.2)).toBeGreaterThan(strokeSize(0.4)); expect(strokeSize((BOUT.look[0] + BOUT.look[1]) / 2)).toBe(0); expect(strokeSize(1.98)).toBeGreaterThan(1) })
    and('一格之間不會忽大忽小', () => { for (let u = 0; u < BOUT.s; u += 1 / 60) expect(Math.abs(strokeSize(u + 1 / 60) - strokeSize(u))).toBeLessThan(0.2) })
  })
})
