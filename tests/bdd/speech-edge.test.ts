import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HANG, edgeOf, fitShift, hangOver, noRoomOver, placeBy, toEdge } from '@/game/world/speechEdge'

// (a 1280 by 800 screen; the frame bubbles stay in, 6 px in from its edges; a two-line bubble (name and words), its tail 13 long)
const W = 1280, H = 800, IN = 6, FL = IN, FT = IN, FR = W - IN, FB = H - IN
const BW = 200, BH = 41, TAIL = 13, EDGE = 22, GAP = 4, HOLD = 10
/** how much longer a bubble's tail is drawn to whoever's saying it, put beside or under them (StaffWords' MAX_LIFT, as a lifted one's) */
const REACH = 100
/** the shop's sign over the top left corner, and the log down the left side (as at 1280 by 800), kept as the page's things over the room */
const SIGN = [24, 0, 206, 75, 0], LOG = [22, 470, 382, 715, 0]
const P = { x: 0, y: 0 }
/** his point on the screen (the page's px) from where he is off its middle, kept on its edge */
const onEdge = (x: number, y: number, behind = false) => { toEdge(x, y, W, H, behind, P); return { x: P.x + W / 2, y: P.y + H / 2 } }
const inFrame = (l: number, t: number) => l >= FL - 0.5 && t >= FT - 0.5 && l + BW <= FR + 0.5 && t + BH <= FB + 0.5
const overlaps = (l: number, t: number, o: number[]) => l < o[2] && l + BW > o[0] && t < o[3] && t + BH > o[1]

feature('畫面外的人說話，泡泡整個收進畫面裡（第 1797 項）', () => {
  scenario('老闆在畫面左邊外面說話：泡泡貼著左邊、整個在畫面裡、尾巴從左邊朝他伸出去', ({ given, when, then, and }) => {
    let at: { x: number; y: number }, side: string
    given('老闆站在畫面左邊外面很遠的地方，比畫面中間高一點', () => { at = onEdge(-2400, -120) })
    when('他說一句話', () => { side = edgeOf(at.x, at.y, 0, 0, W, H) })
    then('他的話停在畫面左邊的邊上，高度照他那邊的方向', () => {
      expect(at.x).toBeCloseTo(0, 6)
      expect(at.y).toBeCloseTo(H / 2 - 120 * (W / 2 / 2400), 6)
      expect(side).toBe('l')
    })
    and('泡泡整個在畫面裡，尾巴從泡泡左邊伸到畫面的左邊', () => {
      const p = placeBy('l', FL, at.y, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [], GAP, 0, 0, HOLD)
      expect(inFrame(p.l, p.t)).toBe(true)
      expect(p.l).toBe(FL + TAIL)
      expect(p.t + BH / 2).toBeCloseTo(at.y, 6)
      expect(p.root).toBe(BH / 2)
      expect(p.clear).toBe(true)
    })
  })

  scenario('老闆在畫面上面、右邊外面：泡泡在那一邊的邊上，尾巴朝他', ({ then, and }) => {
    then('在上面外面：泡泡在上緣，尾巴從上面伸出去，尾巴的根跟著他左右', () => {
      const at = onEdge(150, -2000)
      expect(edgeOf(at.x, at.y, 0, 0, W, H)).toBe('t')
      const p = placeBy('t', at.x, FT, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [], GAP, 0, 0, HOLD)
      expect(inFrame(p.l, p.t)).toBe(true)
      expect(p.t).toBe(FT + TAIL)
      expect(p.l + p.root).toBeCloseTo(at.x, 6)
    })
    and('在右邊外面：泡泡貼著右邊，尾巴從右邊伸出去', () => {
      const at = onEdge(3000, 80)
      expect(edgeOf(at.x, at.y, 0, 0, W, H)).toBe('r')
      const p = placeBy('r', FR, at.y, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [], GAP, 0, 0, HOLD)
      expect(inFrame(p.l, p.t)).toBe(true)
      expect(p.l + BW).toBe(FR - TAIL)
    })
    and('在角落外面：泡泡收在角落裡，不出畫面', () => {
      const at = onEdge(-5000, -3000)
      const p = placeBy(edgeOf(at.x, at.y, 0, 0, W, H) as 'l', FL, at.y, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [], GAP, 0, 0, HOLD)
      expect(inFrame(p.l, p.t)).toBe(true)
    })
  })

  scenario('他越走越遠，泡泡停在邊上同一個地方；方向轉了，才沿著邊滑過去', ({ then, and }) => {
    then('往同一個方向走遠，停在同一點', () => {
      const a = onEdge(-1500, -90), b = onEdge(-6000, -360)
      expect(b.x).toBeCloseTo(a.x, 6)
      expect(b.y).toBeCloseTo(a.y, 6)
    })
    and('方向往下轉，點沿著左邊往下滑', () => {
      expect(onEdge(-1500, 200).y).toBeGreaterThan(onEdge(-1500, -90).y)
    })
  })

  scenario('他在鏡頭後面：照他在左右哪一邊放到那一邊，正後方放在下緣', ({ then, and }) => {
    then('在鏡頭後面偏左：泡泡在左邊', () => {
      const at = onEdge(-0.4, 0.05, true)
      expect(edgeOf(at.x, at.y, 0, 0, W, H)).toBe('l')
    })
    and('正後方：泡泡在下緣', () => {
      const at = onEdge(0, 0, true)
      expect(edgeOf(at.x, at.y, 0, 0, W, H)).toBe('b')
      expect(at.x).toBeCloseTo(W / 2, 6)
    })
  })

  scenario('泡泡不被左上角的招牌、左邊的對話紀錄蓋住', ({ given, when, then, and }) => {
    let p: ReturnType<typeof placeBy>
    given('老闆在畫面左上方外面，他的點停在左邊、招牌的高度', () => {})
    when('他的泡泡放在左邊', () => { p = { ...placeBy('l', FL, 40, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [...SIGN, ...LOG], GAP, 0, 0, HOLD) } })
    then('泡泡移到招牌下面，整個在畫面裡', () => {
      expect(p.clear).toBe(true)
      expect(inFrame(p.l, p.t)).toBe(true)
      expect(overlaps(p.l, p.t, SIGN)).toBe(false)
      expect(p.t).toBeGreaterThanOrEqual(SIGN[3] + GAP)
    })
    and('也沒有蓋到對話紀錄', () => { expect(overlaps(p.l, p.t, LOG)).toBe(false) })
    and('他的點在對話紀錄那個高度時，泡泡移到紀錄上面，不是蓋在紀錄上', () => {
      const q = placeBy('l', FL, 600, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [...SIGN, ...LOG], GAP, 0, 0, HOLD)
      expect(q.clear).toBe(true)
      expect(overlaps(q.l, q.t, LOG)).toBe(false)
      expect(overlaps(q.l, q.t, SIGN)).toBe(false)
    })
  })

  scenario('泡泡已經放好的地方，只要還避得開就不換（不會跳來跳去）', ({ given, then }) => {
    let first: { mx: number; my: number }
    given('他的泡泡避開了招牌，放在招牌下面', () => {
      const p = placeBy('l', FL, 40, BW, BH, TAIL, EDGE, FL, FT, FR, FB, SIGN, GAP, 0, 0, HOLD)
      first = { mx: p.mx, my: p.my }
    })
    then('他往上挪了一點，泡泡還在原來的地方', () => {
      const p = placeBy('l', FL, 36, BW, BH, TAIL, EDGE, FL, FT, FR, FB, SIGN, GAP, first.mx, first.my + 4, HOLD)
      expect(p.my).toBe(first.my + 4)
    })
  })

  scenario('畫面內靠邊說話的人：泡泡往內收，一個字都不切', ({ then, and }) => {
    then('泡泡左邊超出畫面：往右收進來', () => { expect(fitShift(-30, 170, FL, FR)).toBe(FL + 30) })
    and('右邊超出：往左收', () => { expect(fitShift(1200, 1300, FL, FR)).toBe(FR - 1300) })
    and('在畫面裡的泡泡不動', () => { expect(fitShift(500, 700, FL, FR)).toBe(0) })
  })

  scenario('畫面內的人頭靠近上緣、頭上放不下：泡泡放在頭的旁邊、跟頭一樣高，尾巴指著他', ({ then, and, but }) => {
    then('旁邊空著：泡泡在他旁邊，跟他的頭一樣高，尾巴從側邊伸到他', () => {
      const p = placeBy('l', 300, 30, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [], GAP, 0, 0, HOLD, REACH)
      expect(p.clear).toBe(true)
      expect(inFrame(p.l, p.t)).toBe(true)
      expect(p.l).toBe(300 + TAIL)
      expect(Math.abs(p.t + BH / 2 - 30)).toBeLessThanOrEqual(BH / 2 - 6)
      expect(p.tail).toBe(TAIL)
    })
    and('旁邊上方有東西：往下挪一點，還是跟他的頭差不多高', () => {
      const p = placeBy('l', 300, 30, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [320, 0, 420, 18, 0], GAP, 0, 0, HOLD, REACH)
      expect(p.clear).toBe(true)
      expect(p.t).toBeGreaterThanOrEqual(18 + GAP)
      expect(Math.abs(p.t + BH / 2 - 30)).toBeLessThanOrEqual(BH / 2 - 6)
      expect(p.tail).toBe(TAIL)
    })
    and('另一個泡泡擋在泡泡的位置（不在尾巴的路上）：往外移開，尾巴拉長到他', () => {
      const p = placeBy('l', 300, 30, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [330, 34, 360, 60, 1], GAP, 0, 0, HOLD, REACH)
      expect(p.clear).toBe(true)
      expect(p.l).toBe(360 + GAP)
      expect(p.l - 300).toBe(p.tail)
      expect(p.tail).toBeLessThanOrEqual(TAIL + REACH)
    })
    but('擋在他跟泡泡之間（尾巴會穿過去）：那一邊沒有乾淨的位置', () => {
      const p = placeBy('l', 300, 30, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [313, 10, 400, 60, 1], GAP, 0, 0, HOLD, REACH)
      expect(p.clear).toBe(false)
    })
    and('夾進畫面後會蓋在他身上的位置不算：他靠左邊時，左側沒有位置', () => {
      const p = placeBy('r', 30, 30, BW, BH, TAIL, EDGE, FL, FT, FR, FB, [], GAP, 0, 0, HOLD, REACH)
      expect(p.ok).toBe(false)
      expect(p.clear).toBe(false)
    })
    and('左上角被招牌擋住（第 1782 項的截圖）：旁邊移開就對不到他，改放在他下面、招牌下面，尾巴往上拉到他', () => {
      const x = 29, y = 58
      const beside = placeBy('l', x, y, BW, BH, TAIL, EDGE, FL, FT, FR, FB, SIGN, GAP, 0, 0, HOLD, REACH)
      expect(beside.clear).toBe(false)
      const under = { ...placeBy('t', x, y, BW, BH, TAIL, EDGE, FL, FT, FR, FB, SIGN, GAP, 0, 0, HOLD, REACH) }
      expect(under.clear).toBe(true)
      expect(inFrame(under.l, under.t)).toBe(true)
      expect(overlaps(under.l, under.t, SIGN)).toBe(false)
      expect(under.t - y).toBe(under.tail)
      expect(under.l + under.root).toBeGreaterThanOrEqual(x - 1)
    })
  })

  scenario('一邊說話一邊往畫面上方走（第 1983 項）：泡泡被畫面上緣切到之前就移到頭旁邊，名字不會被切成一半', ({ given, then, and, but }) => {
    // (how often its place is looked for (StaffWords' own), and how soon it's well on its way there, eased (the CSS's 0.2 s), s)
    const LOOK = 0.15, EASED = 0.08
    given('往上走得最快的樣子：兩倍速、鏡頭拉近，一秒 300 px', (w) => { w.up = 300 })
    then('不管輪到看的時候他走到哪裡，移開的時候上緣都還在畫面裡', (w) => {
      for (let first = 0; first < 60; first += 3) {
        let t = 260 - first
        while (noRoomOver(t, w.up, FT, false) === '') t -= w.up * LOOK
        expect(t - w.up * EASED).toBeGreaterThanOrEqual(0)
      }
    })
    and('真的已經放不下的（剛冒出來就在最上面）算切到了', () => {
      expect(noRoomOver(FT - 1, 0, FT, false)).toBe('cut')
    })
    but('站著不動、往下走的人，頭上放得下就照舊在頭上', () => {
      expect(noRoomOver(FT + 2, 0, FT, false)).toBe('')
      expect(noRoomOver(FT + 2, -200, FT, false)).toBe('')
    })
    and('已經在旁邊的，要空出一截、而且空了一陣子才回到頭上（第 1950 項）', () => {
      expect(noRoomOver(FT + 30, 0, FT, true)).toBe('soon')
      expect(noRoomOver(FT + 80, 0, FT, true, 0.5)).toBe('held')
      expect(noRoomOver(FT + 80, 0, FT, true, 2)).toBe('')
    })
    and('在上緣附近走走停停十二秒，不會在頭上、旁邊來回跳', () => {
      let beside = false, turns = 0, short = -9, was = NaN
      for (let t = 0; t < 12; t += LOOK) {
        const top = FT + 35 + 45 * Math.sin((t * Math.PI * 2) / 1.7), none = noRoomOver(top, (was - top) / LOOK || 0, FT, beside, t - short)
        was = top
        if (none === 'cut' || none === 'soon') short = t
        if ((none !== '') !== beside) { beside = !beside; turns++ }
      }
      expect(turns).toBeLessThanOrEqual(1)
    })
    and('轉鏡頭時大家在畫面上一起衝過去：離上緣遠的不動', () => {
      expect(noRoomOver(200, 5000, FT, false)).toBe('')
    })
  })

  scenario('從老闆背後貼近看（第 1950 項）：他說的話就掛在他頭頂上，三行字也放得下，不是遠遠飄在畫面最上緣', ({ given, then, and }) => {
    // (his figure's own measure into the world's; his neck, that the camera's round; how tall the screen is by how far off it's seen, the lens 48 degrees; three lines, name and all)
    const S = 1.68, NECK = 1.41, CAP = 1.9, LENS = Math.tan((24 * Math.PI) / 180), LINES = 75
    /** how far down the page a point `y` over his feet is, the camera `arm` off his neck and looking `down` */
    const page = (y: number, arm: number, down: number) => H / 2 - (((y - NECK) * Math.cos(down)) / (arm - (y - NECK) * Math.sin(down)) / LENS) * (H / 2)
    /** and how far off the camera the middle of him is */
    const off = (arm: number, down: number) => Math.hypot(arm * Math.cos(down), NECK + arm * Math.sin(down) - S)
    given('鏡頭從滾輪拉到最近到平常的距離、從略低於平視到往下看', (w) => { w.at = [1.9, 2.4, 3.2, 4.4].flatMap((arm) => [-0.1, 0.1, 0.3, 0.46].map((down) => [arm, down])) })
    then('三行字的泡泡整個在畫面裡', (w) => {
      for (const [arm, down] of w.at) expect(page(hangOver(off(arm, down), S) * S, arm, down) - TAIL - LINES, `${arm} ${down}`).toBeGreaterThanOrEqual(FT)
    })
    and('掛的地方就在他頭頂上，遠近都差不多高（照原本的高度會離一個頭以上，拉近時還在畫面外）', (w) => {
      for (const [arm, down] of w.at) {
        const gap = (y: number) => page(CAP, arm, down) - page(y * S, arm, down)
        expect(gap(hangOver(off(arm, down), S)), `${arm} ${down}`).toBeGreaterThan(12)
        expect(gap(hangOver(off(arm, down), S)), `${arm} ${down}`).toBeLessThan(32)
        expect(gap(HANG.usual), `${arm} ${down}`).toBeGreaterThan(140)
      }
      expect(page(HANG.usual * S, 1.9, 0.46)).toBeLessThan(0)
    })
    and('他出去做事時換一個大小不同的人偶，也一樣掛在頭頂上', () => { for (const s of [1.4, S, 2]) expect(hangOver(3, s) * s).toBeCloseTo(hangOver(3, 1.5) * 1.5, 6) })
    and('離得遠的時候照原本的高度', () => { expect(hangOver(20, S)).toBe(HANG.usual) })
  })

  scenario('畫面中間的人說話：照舊在頭上，不受影響', ({ then }) => {
    then('他的點就在他頭上，不在邊上', () => {
      const at = onEdge(120, -60)
      expect(at.x).toBe(W / 2 + 120)
      expect(at.y).toBe(H / 2 - 60)
      expect(edgeOf(at.x, at.y, 0, 0, W, H)).toBe('')
    })
  })
})
