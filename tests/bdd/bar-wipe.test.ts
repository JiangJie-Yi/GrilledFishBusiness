import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  BALL_UP_AT, BALL_UP_S, BAR_APART, BEHIND, BY_BAR, CLEAR_BEAT, CLEAR_LEN, CRUMPLE_AT, CRUMPLE_S, DISH_BACK, DISH_OFF, HAND_UP, PAIR_BY, PAIR_FROM, PAPER_BY, PAPER_FROM, PASS, PUT, ROUND_UP, SIDE_WALK, SQUARE_BACK, STROKE_BOW, STROKE_REACH, STROKES,
  CLOTH_IN, CLOTH_OUT, CRUMPLE_FLAT, clearAt, clearSkip, clearStart, clothInHand, crumpleAt, dishAway, newCrumple, handLow, holdBehind, newClothAt, pairOut, paperDown, passHand, passNext, passSpeed, passStart, passStroke, putAt, putFacing, putOver, putUp, roundUp, sidePace, slowIn,
  slowOut, strokeAt, trayFrom, type ClothAt, type WipePass,
} from '@/game/service/barWipe'
import type { BarRound } from '@/game/service/barPrep'

// (item 1406, the owner's 「員工在擦桌子時，不是平移，而是有種先進來再出去的感覺」)

/** the cloth as a place is wiped, a hundredth of it at a time */
const stroke = (right: number): ClothAt[] => Array.from({ length: 101 }, (_, i) => strokeAt(i / 100, right, newClothAt()))
/** how many times it turns round along the bar */
const turns = (at: ClothAt[]) => {
  let n = 0
  for (let i = 2; i < at.length; i++) if ((at[i].along - at[i - 1].along) * (at[i - 1].along - at[i - 2].along) < 0) n++
  return n
}

/** one going along the bar, as GuestBar3D moves them */
type Who = { at: number; from: number; seat: number; next: number; dir: 1 | -1; v: number; t: number; done: boolean; trail: { t: number; at: number }[] }
/**
 * A bar of two counters, each a row of places `gap` apart (the second's off past the first's end), the servers given with their cloths in
 * hand at `at`, from `from` s on: each takes a stretch (passStart), goes along it (passSpeed, the next place claimed one ahead: passNext) and
 * stops past its last one, then takes another; till `shutAt` (the doors opened: no further than the place they're at)
 */
function along(per: number[], who: { at: number; from?: number }[], o: { gap?: number; can?: (s: number) => boolean; openAt?: number; wiped?: number[] } = {}) {
  const gap = o.gap ?? 0.9, can = o.can ?? (() => true), seats = per.reduce((a, n) => a + n, 0)
  const x: number[] = []
  per.forEach((n, c) => { for (let i = 0; i < n; i++) x.push(c * 20 + i * gap) })
  const wiped = new Set<number>(o.wiped ?? [])
  const ws: Who[] = who.map((w) => ({ at: w.at, from: w.from ?? 0, seat: -1, next: -1, dir: 1, v: 0, t: 0, done: false, trail: [] }))
  let me = 0
  const order: { who: number; seat: number; t: number }[] = [], clash: string[] = [], cloth: { who: number; x: number; seat: number }[] = []
  const r: BarRound = {
    seats, away: new Set(), wiped,
    claimed: (s) => ws.some((w, i) => i !== me && (w.seat === s || w.next === s)),
    far: (s) => Math.abs(ws[me].at - x[s]),
  }
  const out: WipePass = { seat: -1, dir: 1 }, dt = 1 / 60, st = newClothAt()
  let end = 0
  for (let t = 0; t < 240; t += dt) {
    const open = o.openAt !== undefined && t >= o.openAt
    ws.forEach((w, i) => {
      me = i
      if (t < w.from) return
      if (w.seat < 0) {
        if (open || !passStart(r, per, can, out)) return
        w.seat = out.seat; w.dir = out.dir; w.next = -1; w.v = 0; w.t = 0
        // (walked to where it begins, 1 a second: not timed here)
        w.at = x[w.seat] - w.dir * PASS.lead
        w.trail.push({ t, at: w.at })
        w.next = passNext(r, per, can, w.seat, w.dir)
      }
      const last = x[w.seat] + w.dir * (w.next >= 0 ? Infinity : PASS.lead)
      w.v = passSpeed(w.v, (last - w.at) * w.dir, dt)
      w.at += w.dir * w.v * dt
      w.t += dt
      w.trail.push({ t, at: w.at })
      cloth.push({ who: i, x: w.at + passStroke(w.t, w.dir, st).along, seat: w.seat })
      const half = w.next >= 0 ? (x[w.seat] + x[w.next]) / 2 : x[w.seat] + w.dir * (PASS.lead - 0.004)
      if ((w.at - half) * w.dir < 0) return
      wiped.add(w.seat); order.push({ who: i, seat: w.seat, t }); end = t
      if (w.next >= 0) { w.seat = w.next; w.next = open ? -1 : passNext(r, per, can, w.seat, w.dir) } else { w.seat = -1; w.v = 0 }
    })
    const on = ws.flatMap((w) => [w.seat, w.next]).filter((s) => s >= 0)
    if (new Set(on).size !== on.length) clash.push(`${t.toFixed(2)}: ${on.join(',')}`)
  }
  return { wiped, order, clash, ws, x, cloth, end }
}

feature('擦吧台：抹布只左右平移，人不會湊進去又退出來', () => {
  scenario('收盤後擦一個座位：抹布左右來回，前後幾乎不動', ({ when, then, and }) => {
    when('右手拿抹布擦一遍（右手邊是吧台的這一頭，或另一頭）', (w) => { w.at = stroke(1); w.left = stroke(-1) })
    then('左右各擦到座位中間兩側 17 公分', (w) => {
      const along = (w.at as ClothAt[]).map((a) => a.along)
      expect(Math.min(...along)).toBeCloseTo(-STROKE_REACH, 3)
      expect(Math.max(...along)).toBeCloseTo(STROKE_REACH, 3)
    })
    and('前後的弧度不到左右的二十分之一（以前往自己這邊拉了 12 公分）', (w) => {
      const across = (w.at as ClothAt[]).map((a) => a.across)
      expect(Math.max(...across) - Math.min(...across)).toBeLessThanOrEqual(STROKE_BOW + 1e-9)
      expect(STROKE_BOW * 20).toBeLessThan(STROKE_REACH * 2)
    })
    and('每一趟的頭尾都在同一條線上，不會越擦越靠近自己', (w) => {
      for (let n = 0; n <= STROKES; n++) expect(strokeAt(n / STROKES, 1, newClothAt()).across).toBeCloseTo(0, 9)
      expect((w.at as ClothAt[])[0].across).toBeCloseTo((w.at as ClothAt[])[100].across, 9)
    })
    and('三趟，中間回頭兩次，不是快速抖動', (w) => { expect(turns(w.at)).toBe(STROKES - 1); expect(CLEAR_BEAT.wipe / STROKES).toBeGreaterThan(0.35) })
    // (item 1407: the cloth's kept at their waist on their right)
    and('從左手邊開始，擦到右手邊結束，右手順勢就把抹布塞回腰上', (w) => {
      expect((w.at as ClothAt[])[0].along).toBeLessThan(0)
      expect((w.at as ClothAt[])[100].along).toBeGreaterThan(0)
      expect((w.left as ClothAt[])[0].along).toBeGreaterThan(0)
      expect((w.left as ClothAt[])[100].along).toBeLessThan(0)
    })
  })
  scenario('收一個座位的順序：盤子先上托盤，擦完才鋪新紙，鋪好紙才擺筷子', ({ then, and }) => {
    // (item 1421: and the place's soy dish moved off the used paper, the paper crumpled up and its ball on the tray, between)
    then('盤子放上托盤、醬油碟移開、舊紙揉成團放上托盤以後，才把抹布拿過去', () => {
      expect(clearStart('cloth')).toBeCloseTo(CLEAR_BEAT.reach + CLEAR_BEAT.lift + CLEAR_BEAT.set + CLEAR_BEAT.dish, 9)
      expect(BALL_UP_AT + BALL_UP_S).toBeLessThanOrEqual(clearStart('cloth') + 1e-9)
    })
    and('新紙在抹布停下來之後才鋪（以前抹布還在擦，紙就鋪下去了）', () => {
      expect(clearStart('paper')).toBeGreaterThanOrEqual(clearStart('wipe') + CLEAR_BEAT.wipe - 1e-9)
    })
    and('筷子在紙鋪平以後才擺', () => { expect(clearStart('lay')).toBeGreaterThanOrEqual(clearStart('paper') + CLEAR_BEAT.paper - 1e-9) })
    // (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿」: it came out of the palm and went back into it)
    and('抹布從腰上拿出來、擦完塞回腰上：擦的時候一定在手上，鋪紙以前已經塞好', () => {
      expect(clothInHand(clearStart('cloth'))).toBe(false)
      expect(clothInHand(clearStart('cloth') + CLEAR_BEAT.cloth * CLOTH_OUT + 0.001)).toBe(true)
      for (let p = 0; p <= 1; p += 0.05) expect(clothInHand(clearStart('wipe') + CLEAR_BEAT.wipe * p)).toBe(true)
      expect(clothInHand(clearStart('paper') + CLEAR_BEAT.paper * CLOTH_IN + 0.001)).toBe(false)
      expect(CLOTH_IN).toBeLessThanOrEqual(PAPER_FROM)
    })
    and('手到腰上再伸到檯面，來得及、不會一閃就到（每一段至少 0.2 秒）', () => {
      expect(CLEAR_BEAT.cloth * CLOTH_OUT).toBeGreaterThanOrEqual(0.2)
      expect(CLEAR_BEAT.cloth * (1 - CLOTH_OUT)).toBeGreaterThanOrEqual(0.2)
      expect(CLEAR_BEAT.paper * CLOTH_IN).toBeGreaterThanOrEqual(0.2)
    })
    and('手空了才去鋪紙；紙鋪好、筷子擺好，手都有時間收回來', () => {
      expect(PAPER_FROM).toBeGreaterThan(0)
      expect(PAPER_FROM).toBeLessThan(PAPER_BY)
      expect(PAPER_BY).toBeLessThan(1)
      expect(PAIR_BY).toBeLessThan(1)
      expect(paperDown(clearStart('paper') + CLEAR_BEAT.paper * PAPER_FROM)).toBeCloseTo(0, 9)
      expect(paperDown(clearStart('paper') + CLEAR_BEAT.paper * PAPER_BY)).toBeCloseTo(1, 9)
    })
    and('手先到托盤上拿筷子，筷子才離開托盤；擺好以前一直在手裡', () => {
      expect(pairOut(CLEAR_BEAT.lay * PAIR_FROM)).toBeCloseTo(0, 9)
      expect(pairOut(CLEAR_BEAT.lay * PAIR_FROM * 0.5)).toBe(0)
      expect(pairOut(CLEAR_BEAT.lay * PAIR_BY)).toBeCloseTo(1, 9)
      expect(PAIR_FROM).toBeGreaterThan(0)
    })
    and('每一步一個接一個，整段 6.45 秒（抹布從腰上拿、塞回去，比憑空出現多 0.57 秒；醬油碟移開、放回，紙等碟子拿開才揉，多 2.05 秒；第 1957 項兩手揉紙、兩手抹平，再多 0.48 秒）', () => {
      expect(CLEAR_LEN).toBeCloseTo(6.45, 9)
      expect(clearAt(clearStart('wipe') - 0.01, 'wipe')).toBe(0)
      expect(clearAt(clearStart('wipe') + CLEAR_BEAT.wipe / 2, 'wipe')).toBeCloseTo(0.5, 9)
      expect(clearAt(CLEAR_LEN, 'lay')).toBeCloseTo(1, 9)
    })
  })
  // (item 1421: the place's soy dish stood on the used paper as that was crumpled up and the new one laid: each went through the dish, 1.8 to 1.9
  // cm of its 1.9, every time (tests/e2e/_lay1421.mjs: 7 of 7, both))
  scenario('客人走了換墊紙：醬油碟先移到面前，舊紙才揉；新紙鋪平了，碟子才放回原位，再擺筷子', ({ then, and }) => {
    then('盤子先上托盤，手才去拿醬油碟', () => { expect(clearStart('dish')).toBeGreaterThanOrEqual(clearStart('set') + CLEAR_BEAT.set - 1e-9) })
    and('手拿到碟子以前碟子不動；放到面前以後才開始揉紙', () => {
      for (let t = 0; t < clearStart('dish') + DISH_OFF.up; t += 0.01) expect(dishAway(t)).toBe(0)
      expect(dishAway(clearStart('dish') + DISH_OFF.down)).toBe(1)
      expect(CRUMPLE_AT).toBeGreaterThanOrEqual(clearStart('dish') + DISH_OFF.down - 1e-9)
    })
    and('揉紙、擦桌子、鋪新紙的整段時間，碟子都放在面前', () => {
      for (let t = CRUMPLE_AT; t <= clearStart('back') + DISH_BACK.up; t += 0.01) expect(dishAway(t)).toBe(1)
      expect(clearStart('back')).toBeGreaterThanOrEqual(clearStart('paper') + CLEAR_BEAT.paper * PAPER_BY - 1e-9)
    })
    and('碟子放回原位以後才擺筷子，擺筷子時碟子已經在原位', () => {
      expect(clearStart('lay')).toBeGreaterThanOrEqual(clearStart('back') + DISH_BACK.down - 1e-9)
      for (let t = clearStart('lay'); t <= CLEAR_LEN; t += 0.01) expect(dishAway(t)).toBe(0)
    })
    and('碟子在手上時是一路移過去、移回來，不會一格就跳到', () => {
      for (const [a, b] of [[clearStart('dish') + DISH_OFF.up, clearStart('dish') + DISH_OFF.down], [clearStart('back') + DISH_BACK.up, clearStart('back') + DISH_BACK.down]]) {
        let last = dishAway(a)
        for (let t = a; t <= b + 1e-9; t += 0.01) { const k = dishAway(t); expect(Math.abs(k - last)).toBeLessThan(0.05); last = k }
      }
    })
    and('手伸過去、移過去、收回來，每一段都看得到（至少 0.15 秒，移的那段至少 0.3 秒）', () => {
      expect(DISH_OFF.up).toBeGreaterThanOrEqual(0.15)
      expect(DISH_OFF.down - DISH_OFF.up).toBeGreaterThanOrEqual(0.3)
      expect(DISH_OFF.off - DISH_OFF.down).toBeGreaterThanOrEqual(0.15)
      expect(DISH_BACK.up).toBeGreaterThanOrEqual(0.15)
      expect(DISH_BACK.down - DISH_BACK.up).toBeGreaterThanOrEqual(0.3)
      expect(CLEAR_BEAT.back - DISH_BACK.down).toBeGreaterThanOrEqual(0.15)
    })
    and('拿碟子的手收回來以後才揉紙，紙團在抹布拿出來以前已經放上托盤', () => {
      expect(CRUMPLE_AT).toBeCloseTo(clearStart('dish') + DISH_OFF.off, 9)
      expect(BALL_UP_AT).toBeCloseTo(CRUMPLE_AT + CRUMPLE_S, 9)
      expect(BALL_UP_AT + BALL_UP_S).toBeLessThanOrEqual(clearStart('cloth') + 1e-9)
    })
  })
  scenario('座位上沒有醬油碟：移碟子、放回去那兩段直接跳過，不會空等', ({ then, and }) => {
    then('走到拿碟子那一刻，直接接到揉紙；揉紙的時間不變', () => {
      expect(clearSkip(clearStart('dish'), false, true)).toBeCloseTo(CRUMPLE_AT, 9)
      expect(clearSkip(clearStart('dish') + DISH_OFF.up, false, true)).toBeCloseTo(CRUMPLE_AT, 9)
      expect(clearSkip(CRUMPLE_AT + 0.1, false, true)).toBeCloseTo(CRUMPLE_AT + 0.1, 9)
    })
    and('新紙鋪好，直接接到擺筷子', () => {
      expect(clearSkip(clearStart('back'), false, true)).toBeCloseTo(clearStart('lay'), 9)
      expect(clearSkip(clearStart('back') + 0.3, false, true)).toBeCloseTo(clearStart('lay'), 9)
    })
    and('其他時候、或有碟子要移，時間照走', () => {
      for (let t = 0; t <= CLEAR_LEN; t += 0.01) {
        expect(clearSkip(t, true, true)).toBe(t)
        const skipped = (t >= clearStart('dish') && t < CRUMPLE_AT) || (t >= clearStart('back') && t < clearStart('lay'))
        if (!skipped) expect(clearSkip(t, false, true)).toBe(t)
      }
    })
  })
  scenario('這次不換紙（同一個位子的第二個盤子，紙剛換過）：連揉紙那段也跳過，盤子上托盤就拿抹布', ({ then, and }) => {
    then('走到拿碟子那一刻，直接接到拿抹布', () => {
      for (const t of [clearStart('dish'), clearStart('dish') + DISH_OFF.up, CRUMPLE_AT, BALL_UP_AT + 0.1]) expect(clearSkip(t, false, false)).toBeCloseTo(clearStart('cloth'), 9)
    })
    and('紙不換就不做鋪紙的動作：擦完、抹布塞回腰上，接著擺筷子，整段 3.48 秒', () => {
      const tucked = clearStart('paper') + CLEAR_BEAT.paper * CLOTH_IN
      expect(clearSkip(tucked + 0.001, false, false, 'full', false)).toBeCloseTo(clearStart('lay'), 9); expect(clearSkip(tucked - 0.01, false, false, 'full', false)).toBeCloseTo(tucked - 0.01, 9)
      expect(CLEAR_LEN - CLEAR_BEAT.dish - CLEAR_BEAT.back - CLEAR_BEAT.paper * (1 - CLOTH_IN)).toBeCloseTo(3.48, 2)
    })
  })
  scenario('走到吧台邊一次、離開一次：站的地方在椅子後面，托盤先舉過檯面再伸進去放下', ({ given, when, then, and }) => {
    given('托盤端在身前 33 公分，要放在座位右邊、離他 59 公分、偏 35 度的檯面上', (w) => { w.held = 0.329; w.far = 0.588; w.turn = 0.61 })
    when('從 1.2 外走到定點，再走開', (w) => {
      w.at = Array.from({ length: 121 }, (_, i) => {
        const d = 1.2 - i * 0.01, k = putAt(d), p = trayFrom(k, w.held, w.turn, w.far, [0, 0])
        return { d, k, up: putUp(d), over: putOver(k), x: p[0], z: p[1] }
      })
    })
    then('站的地方：收進吧台下的椅子離他還有空間（椅背 0.44、人 0.22）', () => { expect(SQUARE_BACK - 0.442 - 0.22).toBeGreaterThan(0) })
    and('托盤還沒往檯面上伸，就已經舉到檯面以上', (w) => {
      for (const a of w.at) if (a.k > 0) expect(a.up, `還差 ${a.d.toFixed(2)}`).toBe(1)
      expect(PUT.upBy).toBeGreaterThanOrEqual(PUT.from)
    })
    and('越走近托盤越高、越往外，不會來回', (w) => {
      for (let i = 1; i < w.at.length; i++) { expect(w.at[i].up).toBeGreaterThanOrEqual(w.at[i - 1].up); expect(w.at[i].k).toBeGreaterThanOrEqual(w.at[i - 1].k) }
    })
    and('伸過去的途中從來不比端著時更貼近身體', (w) => { for (const a of w.at) expect(Math.hypot(a.x, a.z)).toBeGreaterThanOrEqual(w.held - 1e-9) })
    and('站定時剛好在放的地方、貼在檯面上；途中離檯面一點點，最後才放下去', (w) => {
      const end = w.at[w.at.length - 1]
      expect(Math.hypot(end.x, end.z)).toBeCloseTo(w.far, 6)
      expect(Math.atan2(end.x, end.z)).toBeCloseTo(w.turn, 6)
      expect(end.over).toBeCloseTo(0, 9)
      expect(putOver(0)).toBe(0)
      expect(putOver(0.5)).toBeCloseTo(PUT.over, 9)
    })
    and('轉身走開時收回身前：不留在背後的吧台上，站著擦的時候不動', () => { expect(putFacing(0)).toBe(1); expect(putFacing(0.8)).toBe(1); expect(putFacing(-1.3)).toBe(1); expect(putFacing(1.7)).toBeLessThan(0.6); expect(putFacing(-2.2)).toBe(0); expect(putFacing(Math.PI)).toBe(0) })
    and('走開時照原路收回：只看離定點多遠，來回一樣', () => { expect(putAt(0.2)).toBe(putAt(0.2)); expect(putAt(PUT.from)).toBe(0); expect(putUp(PUT.upFrom)).toBe(0) })
  })
  scenario('手放在吧台上，不會陷進檯面', ({ then, and }) => {
    then('托盤到位時，手的中心離檯面半個手的高度（手高 9.6 公分），手底剛好在檯面上', () => { expect(handLow(1)).toBeCloseTo(HAND_UP, 6); expect(HAND_UP).toBeGreaterThanOrEqual(0.046) })
    and('托盤伸過吧台邊以前，手已經抬到那麼高', () => { expect(handLow(0.5)).toBeCloseTo(HAND_UP, 6) })
    and('從端著托盤的高度慢慢抬上去，不會一下子跳高', () => {
      expect(handLow(0)).toBeCloseTo(0.01, 6)
      for (let i = 1; i <= 100; i++) { const up = handLow(i / 100) - handLow((i - 1) / 100); expect(up).toBeGreaterThanOrEqual(0); expect(up).toBeLessThan(0.002) }
    })
  })
  scenario('有人站在吧台邊收桌，從背後走過的人離他夠遠', ({ then, and }) => {
    then('兩個人的身體（最寬處半徑 22 公分）中間還有空隙', () => { expect(BAR_APART).toBeGreaterThan(2 * 0.22 + 0.02) })
    and('第二段吧台的走道本來就夠寬，不用往外讓', () => { expect(1.155 - SQUARE_BACK).toBeGreaterThanOrEqual(BAR_APART) })
    and('第一段的走道往外讓不到 10 公分就夠', () => { expect(SQUARE_BACK + BAR_APART - 1.074).toBeLessThan(0.1) })
  })
  scenario('背後過不去的地方（門口貓咪架旁邊），走過來的人先停下來等', ({ given, when, then, and }) => {
    /** those coming along at `from` short of the one at the bar, who's there till `till`; how near each came while they were, and when each was by */
    const come = (from: number[], till: number, dt = 1 / 60) => {
      const ws = from.map((a) => ({ ahead: a, waited: 0, near: Infinity, by: -1 }))
      for (let s = 0; s < 30; s += dt) ws.forEach((x, i) => {
        const there = s < till, n = ws.filter((y, j) => j !== i && y.ahead > 0 && y.ahead < x.ahead).length
        const h = there && x.ahead > 0 ? holdBehind(x.ahead, n, x.waited) : 0
        if (h > 0.5) x.waited += dt
        x.ahead -= 2.1 * dt * (1 - h)
        if (there) x.near = Math.min(x.near, Math.abs(x.ahead))
        if (x.by < 0 && x.ahead <= 0) x.by = s
      })
      return ws
    }
    given('有人在收桌，還要 3.4 秒', (w) => { w.till = 3.4 })
    when('一個人從 2 公尺外走過來', (w) => { w.one = come([2], w.till) })
    then('停在他前面大約半公尺，不會貼上去', (w) => { expect(w.one[0].near).toBeGreaterThan(0.46); expect(w.one[0].near).toBeLessThan(0.56) })
    and('收完就接著走', (w) => { expect(w.one[0].by).toBeGreaterThan(w.till); expect(w.one[0].by).toBeLessThan(w.till + 1) })
    when('三個人前後走過來', (w) => { w.three = come([2, 2.7, 3.4], w.till) })
    then('一個排在一個後面，隔一個人的距離', (w) => {
      const near = w.three.map((x: { near: number }) => x.near)
      expect(near[1] - near[0]).toBeGreaterThan(0.45)
      expect(near[2] - near[1]).toBeGreaterThan(0.45)
    })
    when('有人站過來時，他已經走到旁邊了', (w) => { w.by = come([BEHIND.by - 0.02], 9) })
    then('就直接走過去，不會停在人家背後', (w) => { expect(w.by[0].by).toBeLessThan(0.5) })
    when('那個人一直不走', (w) => { w.long = come([2], 999) })
    then(`最多等 ${BEHIND.most} 秒就過去，不會一直卡著`, (w) => { expect(w.long[0].by).toBeGreaterThan(BEHIND.most); expect(w.long[0].by).toBeLessThan(BEHIND.most + 3) })
  })
  scenario('走近吧台自己慢下來，離開時慢慢加快，橫著走比平常慢', ({ then, and }) => {
    then('離定點還遠是正常走路，最後一段越近越慢，但不會停在半路', () => {
      expect(slowIn(BY_BAR + 0.1)).toBe(1)
      let last = 1
      for (let left = BY_BAR; left >= 0; left -= 0.02) { const k = slowIn(left); expect(k).toBeLessThanOrEqual(last + 1e-9); expect(k).toBeGreaterThanOrEqual(0.3); last = k }
    })
    and('離開時從半速起步，走出這一段就是正常走路', () => { expect(slowOut(0)).toBeCloseTo(0.55, 9); expect(slowOut(BY_BAR)).toBe(1) })
    and('沿著吧台走到下一個座位比走路慢，快到時再慢一點', () => { expect(sidePace(1)).toBe(SIDE_WALK); expect(sidePace(0.05)).toBeLessThan(SIDE_WALK); expect(sidePace(0)).toBeGreaterThan(0) })
    and('拿著紙的手在走道上是低的，走到吧台邊以前就舉過檯面', () => {
      expect(roundUp(ROUND_UP.from)).toBe(0)
      expect(roundUp(ROUND_UP.by)).toBe(1)
      expect(roundUp(SQUARE_BACK)).toBe(1)
    })
  })
  scenario('開店前一個人擦整段吧台：從一頭橫著擦到另一頭，不停、不退回走道', ({ when, then, and }) => {
    when('一位外場拿著抹布站在第一段吧台的左端', (w) => { w.r = along([4], [{ at: -0.5 }]) })
    then('四個座位照順序擦完', (w) => { expect(w.r.order.map((d: { seat: number }) => d.seat)).toEqual([0, 1, 2, 3]) })
    and('一路同一個方向往前，中途沒有停下來', (w) => {
      const tr = w.r.ws[0].trail as { t: number; at: number }[]
      const go = tr.filter((p) => p.at > w.r.x[0] && p.at < w.r.x[3])
      for (let i = 1; i < go.length; i++) expect((go[i].at - go[i - 1].at) * 60).toBeGreaterThan(PASS.v * 0.95)
    })
    and('檯面從第一個座位到最後一個座位，抹布每一處都擦到', (w) => {
      const xs = (w.r.cloth as { x: number }[]).map((c) => c.x), half = 0.055
      for (let at = w.r.x[0] - 0.25; at <= w.r.x[3] + 0.25; at += 0.02) expect(xs.some((x) => Math.abs(x - at) < half + 0.02), `${at.toFixed(2)}`).toBe(true)
    })
    and('每個座位前抹布都來回過（至少回頭兩次），不是拖著走過去', (w) => {
      const gap = w.r.x[1] - w.r.x[0]
      for (let s = 0; s < 4; s++) {
        const xs = (w.r.cloth as { x: number; seat: number }[]).filter((c) => c.seat === s).map((c) => c.x)
        let back = 0, far = 0
        for (let i = 1; i < xs.length; i++) {
          far += Math.abs(xs[i] - xs[i - 1])
          if (i > 1 && (xs[i] - xs[i - 1]) * (xs[i - 1] - xs[i - 2]) < 0) back++
        }
        expect(back, `座位 ${s}`).toBeGreaterThanOrEqual(2)
        if (s > 0 && s < 3) expect(far, `座位 ${s}`).toBeGreaterThan(gap * 1.5)
      }
    })
  })
  scenario('開店前兩個人：同一段從兩頭往中間擦，不會擠在同一個座位', ({ when, then, and }) => {
    when('兩位外場都到第一段吧台，一個在左一個在右', (w) => { w.r = along([4], [{ at: -0.5 }, { at: 3.2 }]) })
    then('沒有兩個人同時在同一個座位，也沒有要去同一個', (w) => { expect(w.r.clash).toEqual([]) })
    and('每個座位只擦一次', (w) => { expect(w.r.order.map((d: { seat: number }) => d.seat).sort()).toEqual([0, 1, 2, 3]) })
    and('左邊的往右擦，右邊的往左擦', (w) => {
      const of = (who: number) => w.r.order.filter((d: { who: number }) => d.who === who).map((d: { seat: number }) => d.seat)
      expect(of(0)).toEqual([0, 1])
      expect(of(1)).toEqual([3, 2])
    })
    when('後到的那位進來時，先到的已經在擦', (w) => { w.late = along([4], [{ at: -0.5 }, { at: -0.5, from: 1.5 }]) })
    then('後到的從另一頭開始，迎著擦過來，不跟在後面', (w) => {
      const second = w.late.order.filter((d: { who: number }) => d.who === 1).map((d: { seat: number }) => d.seat)
      expect(second[0]).toBe(3)
      expect(w.late.clash).toEqual([])
    })
  })
  scenario('兩段吧台各一位：各擦各的，擦完自己那段才去幫另一段', ({ when, then, and }) => {
    when('兩位外場各在自己那一段', (w) => { w.r = along([4, 4], [{ at: -0.5 }, { at: 23.2 }]) })
    then('八個座位都擦過，各一次', (w) => { expect(w.r.order.map((d: { seat: number }) => d.seat).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]) })
    and('一趟不會跨到另一段吧台（中間隔著轉角）', (w) => {
      for (const i of [0, 1]) expect(new Set(w.r.order.filter((d: { who: number }) => d.who === i).map((d: { seat: number }) => Math.floor(d.seat / 4))).size).toBe(1)
    })
  })
  scenario('有人坐著的位子不從他背後橫著擦過去', ({ when, then, and }) => {
    when('第二段的第二個位子有人坐著', (w) => { w.r = along([4, 4], [{ at: 20 }], { can: (s) => s !== 5, wiped: [0, 1, 2, 3] }) })
    then('其他三個座位照擦', (w) => { expect(w.r.order.map((d: { seat: number }) => d.seat).sort()).toEqual([4, 6, 7]) })
    and('那個位子沒有擦，也沒有人站到那裡', (w) => {
      expect(w.r.wiped.has(5)).toBe(false)
      for (const p of w.r.ws[0].trail as { at: number }[]) expect(Math.abs(p.at - w.r.x[5])).toBeGreaterThan(0.4)
    })
  })
  scenario('擦到一半開門了：擦完手邊這個就收手，不再往下擦', ({ when, then }) => {
    when('開始擦 3 秒後開門', (w) => { w.r = along([4], [{ at: -0.5 }], { openAt: 3 }) })
    then('停在當下那個（或已經要去的那一個），後面的不擦', (w) => {
      const done = w.r.order.map((d: { seat: number }) => d.seat)
      expect(done.length).toBeGreaterThan(0)
      expect(done.length).toBeLessThan(4)
      expect(done).toEqual([0, 1, 2, 3].slice(0, done.length))
    })
  })
  scenario('手伸出去與收回來：到吧台邊才伸出去，擦完先收回來再走', ({ then, and }) => {
    then('剛到時手在身前，之後伸到檯面上', () => { expect(passHand(0, -1)).toBe(0); expect(passHand(PASS.hand, -1)).toBe(1) })
    and('擦完手收回到身前', () => { expect(passHand(9, 0)).toBe(1); expect(passHand(9, PASS.hand)).toBe(0) })
  })
  scenario('起步與停下都是慢慢來，不會一格就衝出去或急停', ({ then, and }) => {
    then('從站著到走起來要花一點時間', () => {
      let v = 0, t = 0
      while (v < PASS.v - 1e-6 && t < 5) { const was = v; v = passSpeed(v, Infinity, 1 / 60); expect(v - was).toBeLessThanOrEqual(PASS.get / 60 + 1e-9); t += 1 / 60 }
      expect(t).toBeGreaterThan(0.2)
      expect(t).toBeLessThan(0.6)
    })
    and('到終點前自己慢下來，剛好停在那裡', () => {
      let v = PASS.v, left = 0.5
      for (let i = 0; i < 600; i++) { v = passSpeed(v, left, 1 / 60); left -= v / 60 }
      expect(left).toBeGreaterThanOrEqual(-1e-3)
      expect(left).toBeLessThan(0.01)
    })
  })
  // (item 1482: the used paper lifted and turned from the start of its crumpling, its customer's side rose into the chopstick rest that stands
  // on it, 3 times in 7 (item 1421's _lay1421; 6 in 7 before the dish was moved off it))
  scenario('揉舊紙時先在吧台上往中間收，收進一半以上才抬起來、在手裡轉成紙團（第 1482 項）', ({ given, then, and }) => {
    given('一張 60 × 34 的墊紙，從開始揉到揉成紙團，每 0.5% 看一次', (w) => {
      w.W = 0.6; w.D = 0.34
      w.at = Array.from({ length: 201 }, (_, i) => ({ k: i / 200, ...crumpleAt(i / 200, newCrumple()) }))
    })
    then('還沒收進一半（長、寬都還有一半以上）以前，紙貼著吧台，沒抬起來、也沒轉', (w) => {
      for (const c of w.at) if (c.sx > 0.5 || c.sz > 0.55) { expect(c.lift).toBe(0); expect(c.turn).toBe(0) }
      expect(CRUMPLE_FLAT).toBeGreaterThanOrEqual(0.5)
    })
    and('揉的時候四個角一直在原本那張紙的範圍裡，不往外掃到旁邊的醬油碟、筷架', (w) => {
      for (const c of w.at) for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const x = (cx * c.sx * w.W) / 2, z = (cz * c.sz * w.D) / 2
        expect(Math.abs(x * Math.cos(c.turn) - z * Math.sin(c.turn))).toBeLessThanOrEqual(w.W / 2 + 1e-9)
        expect(Math.abs(x * Math.sin(c.turn) + z * Math.cos(c.turn))).toBeLessThanOrEqual(w.D / 2 + 1e-9)
      }
    })
    and('一路越收越小，最後是一小團（跟紙球一樣大，七公分），抬起來、轉過去', (w) => {
      for (let i = 1; i < w.at.length; i++) expect(w.at[i].sx * w.at[i].sz).toBeLessThanOrEqual(w.at[i - 1].sx * w.at[i - 1].sz + 0.02)
      const end = w.at[w.at.length - 1]
      expect(end.sx * w.W).toBeCloseTo(0.07, 2); expect(end.sz * w.D).toBeCloseTo(0.07, 2)
      expect(end.lift).toBeGreaterThan(0.02); expect(end.turn).toBeGreaterThan(0.4)
    })
  })
})
