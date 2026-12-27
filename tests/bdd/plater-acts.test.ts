import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KITCHEN_DISHES } from '@/data/kitchenDishes'
import { BASKET_FINISH_S, batchSeconds, finishS, kitchenBatch, leftToCook, LOAD_S, prepSeconds } from '@/game/kitchen/station'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import type { Said } from '@/game/staff/crewActs'
import { trackAt } from '@/game/staff/acting'
import { SHAPE_EACH } from '@/game/kitchen/rice'
import { newPrep, partOf, planPrep, prepAt, PREP_OF } from '@/game/staff/prepWork'
import { BALL_AT } from '@/game/staff/riceBall'
import { AT_PAN, basketAt, boardOut, boardRound, DISH_DOWN_S, DISH_NEXT_S, DISH_OUT, dishUp, downWith, fryPanOn, handAt, HANDS, newBasket, newPan, newShift, newSticks, panAt, platerBends, platerBendsAt, PLATES, platerSays, roundShelf, SHIFT_S, sticksAt, TOSS_S, TURN_EARLY, tossSize,
  upWith, type BasketAt, type HandAt, type PanAt, type Ware } from '@/game/staff/platerActs'

/** every dish made off the fire, one of it by the slowest cook and as many as go in at once by the quickest: what it's made in, its whole time */
const MADE = KITCHEN_DISHES.flatMap((d) => [batchSeconds(d.id, 1, 0), batchSeconds(d.id, kitchenBatch(d.id), 100)].map((of) => ({ id: d.id, ware: d.ware, of })))
const PANS = MADE.filter((m): m is typeof m & { ware: 'fry' | 'square' | 'pot' } => m.ware !== 'basket' && m.ware !== 'board')
const BASKETS = MADE.filter((m) => m.ware === 'basket')
/** a frame at double speed, 60 of them a second (the game's seconds) */
const STEP = 1 / 30
/** the seconds of a dish he's stood at it for, a frame at a time: not while it's left to cook by itself */
const thereFor = (id: string, of: number, each: (t: number) => void) => {
  for (let t = 0; t <= of + 1e-9; t += STEP) if (!leftToCook(id) || t < LOAD_S || t >= of - finishS(id)) each(Math.min(t, of))
}
const PAN_KEYS = ['slide', 'up', 'tip', 'roll', 'fly', 'on'] as const
const BASKET_KEYS = ['down', 'up', 'over', 'off', 'jog'] as const

feature('三廚在爐子、油炸台、碗盤架前的動作', () => {
  scenario('盤子等手扶到了才離開架子，放到底了手才離開', ({ given, when, then, and }) => {
    given('走到架子前拿一疊盤子，再走到裝盤處放下（各站半秒）', () => {})
    when('看盤子離架子多遠、離他懷裡多遠', () => {})
    then('手到以前盤子還在架子上', () => { expect(upWith(0)).toBe(0); expect(upWith(PLATES.hold)).toBe(0) })
    and('他轉身走開以前已經整疊抱在懷裡', () => { expect(upWith(0.5)).toBe(1); expect(PLATES.up).toBeLessThanOrEqual(0.5) })
    and('放下的時候一路跟著手，到底了他才站直', () => { expect(downWith(-PLATES.early)).toBe(0); expect(downWith(PLATES.down)).toBe(1); expect(PLATES.down).toBeLessThan(0.45) })
    and('中間不會一格就飛過去', () => { for (let t = -0.2; t < 0.6; t += STEP) { expect(upWith(t + STEP) - upWith(t)).toBeLessThan(0.2); expect(downWith(t + STEP) - downWith(t)).toBeLessThan(0.2) } })
  })

  scenario('鍋子從頭到尾沒有一格是跳過去的', ({ given, when, then, and }) => {
    /** the most any of it goes in a frame (m, radians; its way to the burner 0..1) */
    const MOST: Record<(typeof PAN_KEYS)[number], number> = { slide: 0.03, up: 0.04, tip: 0.24, roll: 0.2, fly: 0.09, on: 0.12 }
    const w = { bad: [] as string[] }
    given('蛋包飯、玉子燒、蛋花湯，最慢的廚師做一份、最快的做一鍋', () => { expect(PANS.length).toBeGreaterThanOrEqual(6) })
    when('二倍速一秒六十格，量每一格跟前一格', () => {
      for (const { id, ware, of } of PANS) {
        const a = newPan(), b = newPan()
        let was: PanAt | null = null
        for (let t = 0, i = 0; t <= of; t += STEP, i++) {
          const p = panAt(ware, t, of, i % 2 ? a : b)
          for (const k of PAN_KEYS) if (was && Math.abs(p[k] - was[k]) > MOST[k]) w.bad.push(`${id} ${k} ${t.toFixed(2)} ${(p[k] - was[k]).toFixed(3)}`)
          was = p
        }
      }
    })
    then('推、提、傾、倒都在一格能動的範圍裡', () => { expect(w.bad).toEqual([]) })
    and('開始和結束的時候鍋子都是放好的', () => {
      for (const { id, ware, of } of PANS) for (const t of [0, of]) {
        const p = panAt(ware, t, of, newPan())
        for (const k of ['slide', 'up', 'tip', 'roll', 'fly'] as const) expect(Math.abs(p[k]), `${id} ${k} ${t}`).toBeLessThan(0.002)
        expect(p.on, id).toBe(ware === 'fry' ? 1 : 0)
      }
    })
    and('倒進盤子的那一刻鍋子正歪向右手的盤子，之後鍋裡就空了', () => {
      for (const { id, ware, of } of PANS) {
        const out = of - DISH_OUT[ware]
        expect(panAt(ware, out - 0.01, of, newPan()).full, id).toBe(true)
        expect(panAt(ware, out + 0.01, of, newPan()).full, id).toBe(false)
        expect(panAt(ware, out, of, newPan()).roll, id).toBeGreaterThan(0.9)
      }
    })
  })

  scenario('翻鍋：三次裡一次真的拋起來翻面，其他兩次只是顛一下', ({ given, when, then, and }) => {
    given('平底鍋做蛋包飯，連甩九次', () => {})
    when('看每一次拋多高', () => {})
    then('第二、五、八次最大，其他是一半', () => { for (let n = 0; n < 9; n++) expect(tossSize(n + 0.5)).toBe(n % 3 === 1 ? 1 : 0.5) })
    and('拋起來的又落回鍋裡，翻過去的剛好一整圈', () => {
      let high = 0
      for (let t = 5; t < 5 + 3 * TOSS_S; t += 1 / 60) { const p = panAt('fry', t, 35, newPan()); high = Math.max(high, p.fly); if (p.fly < 1e-4) expect(Math.min(p.over, 2 * Math.PI - p.over)).toBeLessThan(0.35) }
      expect(high).toBeGreaterThan(0.12)
      expect(high).toBeLessThan(0.25)
    })
    and('玉子燒不拋，用長筷一層一層往回捲', () => {
      let low = Infinity, far = -Infinity
      for (let t = 5; t < 5 + TOSS_S; t += 1 / 60) { expect(panAt('square', t, 30, newPan()).fly).toBe(0); const z = sticksAt('square', t, newSticks()).z; low = Math.min(low, z); far = Math.max(far, z) }
      expect(far - low).toBeGreaterThan(0.08)
    })
  })

  scenario('油炸籃跟鍋子只有手握著的時候才會動', ({ given, when, then, and }) => {
    /** whether one of his hands has hold of that handle, all the way there */
    const holds = (ware: Ware, what: HandAt, t: number, of: number) => (['left', 'right'] as const).some((side) => { const s = handAt(HANDS[ware][side], t, of, newShift()); return s.at === what && s.k >= 1 })
    const w = { loose: [] as string[] }
    given('三廚站在爐子和油炸台前的每一格', () => {})
    when('找出鍋子或籃子有動的那些格', () => {
      for (const { id, ware, of } of PANS) {
        for (const aside of [false, true]) {
          let was: PanAt | null = null
          thereFor(id, of, (t) => { const p = panAt(ware, t, of, newPan(), aside); if (was && PAN_KEYS.some((k) => k !== 'fly' && Math.abs(p[k] - was![k]) > 1e-4) && !holds(ware, 'grip', t, of) && !holds(ware, 'grip', t - STEP, of)) w.loose.push(`${id} ${t.toFixed(2)}`); was = p })
        }
        // (the frying pan drawn off the burner for another)
        let on = fryPanOn(ware, 0, false)
        if (ware !== 'fry') thereFor(id, of, (t) => { const n = fryPanOn(ware, t, false); if (Math.abs(n - on) > 1e-4 && !holds(ware, 'aside', t, of) && !holds(ware, 'aside', t - STEP, of)) w.loose.push(`${id} aside ${t.toFixed(2)}`); on = n })
      }
      for (const { id, of } of BASKETS) for (const side of [-1, 1] as const) {
        let was: BasketAt | null = null
        thereFor(id, of, (t) => { const b = basketAt(t, of, newBasket(side)); if (was && BASKET_KEYS.some((k) => Math.abs(b[k] - was![k]) > 1e-4) && !holds('basket', 'grip', t, of) && !holds('basket', 'grip', t - STEP, of)) w.loose.push(`${id} ${t.toFixed(2)}`); was = b })
      }
    })
    then('他的手都握在把手上', () => { expect(w.loose).toEqual([]) })
    and('走開去做別的時候，籃子一直泡在油裡不動', () => {
      for (const { of } of BASKETS) for (let t = LOAD_S; t < of - BASKET_FINISH_S; t += STEP) { const b = basketAt(t, of, newBasket()); expect([b.down, b.up, b.over, b.out, b.jog]).toEqual([1, 0, 0, 0, 0]) }
    })
    and('最後起鍋、甩兩下油、倒在架上，籃子掛回去才走', () => {
      for (const { of } of BASKETS) for (const side of [-1, 1] as const) { const b = basketAt(of, of, newBasket(side)); expect([b.down, b.up, b.over, b.off, b.jog, b.out]).toEqual([0, 0, 0, 0, 0, 1]) }
    })
  })

  // (item 1971, the owner's 「油炸台模型看起來太陽春簡陋，請重新做過。」: two baskets on a bar at the back of a gas fryer)
  scenario('炸籃起鍋以後掛在後面的橫桿上滴油，再倒到瀝油架', ({ given, when, then, and }) => {
    const of = BASKETS[0].of, at = (e: number, side: -1 | 1 = 1) => basketAt(of - BASKET_FINISH_S + e, of, newBasket(side)), hung = (b: BasketAt) => !b.down && !b.up && !b.over && !b.off
    const w = { hung: 0, before: true, free: 0 }
    given('一籃炸好了，三廚回到油炸機前', () => { expect(at(0).down).toBe(1) })
    when('他把籃子提出油面', () => {
      for (let e = 0; e < BASKET_FINISH_S; e += 0.02) {
        const b = at(e), hand = handAt(HANDS.basket.right, of - BASKET_FINISH_S + e, of, newShift())
        if (b.out > 0 && !w.hung) w.before = false
        if (hung(b) && b.out < 1) { w.hung += 0.02; if (hand.at === 'edge' || hand.k < 1) w.free += 0.02 }
      }
    })
    then('先掛上去滴油，半秒以上，手放開來', () => { expect(w.hung).toBeGreaterThan(0.7); expect(w.free).toBeGreaterThan(0.5) })
    and('滴過油才倒出來', () => { expect(w.before).toBe(true) })
    and('掛鉤離開橫桿以前籃子先提起來，不會穿過桿子', () => { for (const side of [-1, 1] as const) for (let t = 0; t <= of; t += 0.01) { const b = basketAt(t, of, newBasket(side)); if (b.off > 0.05 && b.off < 0.95) expect(b.up, `${side} ${t.toFixed(2)}`).toBeGreaterThan(0.012) } })
    and('左邊的籃子要先提得比右邊的把手高，才橫過去', () => { for (let e = 0; e < BASKET_FINISH_S; e += 0.01) { const b = at(e, -1); if (b.over > 0.2) expect(b.up, e.toFixed(2)).toBeGreaterThan(0.12) } })
  })

  scenario('爐口一次只有一個鍋子', ({ given, when, then, and }) => {
    given('平底鍋在爐口上，接著要做玉子燒或蛋花湯', () => {})
    when('他先把平底鍋挪到爐子前面', () => {})
    then('另一個鍋子放下去以前，平底鍋已經讓開了', () => { for (const { id, ware, of } of PANS) if (ware !== 'fry') for (let t = 0; t <= of; t += STEP) if (panAt(ware, t, of, newPan()).on > 0.6) expect(fryPanOn(ware, t, false), `${id} ${t}`).toBeLessThan(0.05) })
    and('下一道蛋包飯他再把平底鍋放回爐口，才開始甩鍋', () => { expect(fryPanOn('fry', 0, true)).toBe(0); expect(fryPanOn('fry', AT_PAN.fry.from, true)).toBe(1) })
    and('沒有人放鍋子的時候，平底鍋一直在爐口上', () => { expect(fryPanOn('fry', 0, false)).toBe(1); expect(fryPanOn('fry', 20, false)).toBe(1) })
  })

  scenario('兩隻手換地方來得及', ({ given, when, then, and }) => {
    const w = { near: [] as string[], left: [] as HandAt[] }
    given('每一道菜兩隻手的位置表', () => {})
    when('照順序看隔多久換一次', () => {
      for (const { id, ware, of } of MADE) {
        if (ware === 'board') continue
        for (const side of ['left', 'right'] as const) {
          const h = HANDS[ware][side], at = [...h.start.map(([s]) => s), ...h.end.map(([s]) => of + s)]
          for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] < SHIFT_S) w.near.push(`${id} ${side} ${at[i]}`)
          w.left.push(handAt(h, of + SHIFT_S, of, newShift()).at)
        }
      }
    })
    then('每次都比換手的時間長', () => { expect(w.near).toEqual([]) })
    and('最後兩隻手都在菜的底下，一起端走', () => { expect(new Set(w.left)).toEqual(new Set(['dish'])) })
    and('菜先離開鍋子，才到他懷裡', () => { for (const { id, ware, of } of MADE) { const out = of - DISH_OUT[ware]; expect(dishUp(ware, out - 0.01, of), id).toBe(-1); expect(dishUp(ware, out + 0.01, of), id).toBeGreaterThanOrEqual(0); expect(dishUp(ware, of, of), id).toBeCloseTo(1, 6) } })
  })

  scenario('每一件工作都有自己的動作，不是站著不動', ({ given, when, then, and }) => {
    const said: Said = { id: 'stand', t: 0 }
    const say = (phase: string, t = 0.3, ware: (typeof MADE)[number]['ware'] | null = null, of = 0, near = 0) => { const s = platerSays({ phase, t, of, near, ware, yaw: 2.2 }, said); return s ? { ...s } : null }
    given('三廚一個晚上會做的每一件事', () => {})
    when('問身體該怎麼動', () => {})
    then('拿盤子、放盤子、攪湯、洗米、磨蘿蔔泥、舀飯、倒酒、裝盒都有', () => {
      for (const p of ['take', 'takeLow', 'put', 'putLow', 'takeSk', 'putSk', 'bowlPut', 'dishPut', 'liftSack', 'fillCrate', 'scoopWater', 'sprinkle', 'scoopRaw', 'wash', 'load', 'grate', 'stir', 'riceBowl', 'soupBowl', 'pourSake', 'pulpPack', 'shape']) {
        const s = say(p)
        expect(s, p).not.toBeNull()
        expect(CREW_MOTIONS[s!.id], p).toBeDefined()
        expect(s!.free, p).toBe(0)
      }
    })
    and('每一道菜從頭到尾都有，中間不會斷', () => {
      for (const { id, ware, of } of MADE) for (let t = 0; t < of; t += 0.1) { const s = say('cookStation', t, ware, of); expect(s, `${id} ${t}`).not.toBeNull(); expect(Number.isFinite(s!.t)).toBe(true) }
    })
    and('不同的菜動作不一樣：炒、捲、炸、煮、捏各是各的', () => {
      const mid = (ware: (typeof MADE)[number]['ware'], t: number, of: number) => say('cookStation', t, ware, of)
      expect(mid('fry', 10, 35)!.id).toBe('toss')
      expect(mid('square', 10, 30)!.id).toBe('toss')
      expect(mid('square', 10, 30)!.amp!).toBeLessThan(0.6)
      expect(mid('basket', 23, 24)!.id).toBe('drain')
      expect(mid('pot', 14.4, 15)!.id).toBe('pour')
      expect(mid('board', 6, 12)!.id).toBe('gather')
    })
    and('在砧板前備料：跟著手上做的事換動作，切的時候刀的起落是身體自己的', () => {
      const o = newPrep()
      for (const [id, kind] of Object.entries(PREP_OF)) {
        const of = prepSeconds(id, 1), plan = planPrep(kind!, 1, of), did = new Set<string>()
        for (let t = 0; t < of; t += 0.05) {
          prepAt(kind!, 1, plan, t, o)
          const s = platerSays({ phase: 'prepCut', t, of, near: 0, ware: 'basket', yaw: 2.2, prep: o }, said)!
          const step = plan[partOf(plan, t)].step, cuts = ['peel', 'slab', 'stick', 'slice', 'nick'].includes(step)
          expect(s.id === 'chop', `${id} ${step}`).toBe(cuts)
          expect(s.freeL, `${id} ${step}`).toBe(cuts ? 1 : 0)
          expect(CREW_MOTIONS[s.id]).toBeDefined()
          did.add(s.id)
        }
        expect(did.size, id).toBeGreaterThanOrEqual(4)
      }
      // (the owner standing in: none of it on the board, their own old way of it)
      expect(say('prepCut')).toBeNull()
    })
    and('捏飯糰：手壓下去的時候，身體也正好沉下去', () => {
      const deep = CREW_MOTIONS.shape.tracks.squash!
      for (const u of BALL_AT.press) {
        const s = say('shape', u * SHAPE_EACH)!
        expect(s.id, `${u}`).toBe('shape')
        expect(trackAt(deep, s.t, true), `${u}`).toBeGreaterThan(0.75 * Math.max(...deep.map((k) => k.v)))
      }
      expect(say('shape', BALL_AT.down * SHAPE_EACH)).toMatchObject({ id: 'plate' })
      expect(say('shape', BALL_AT.down * SHAPE_EACH)!.t).toBeCloseTo(0.5, 1)
    })
    and('快走到架子前手就伸出去了，還遠的時候不會', () => { expect(say('toRack', 1, null, 0, 0.1)!.id).toBe('take'); expect(say('toRack', 1, null, 0, 0.5)).toBeNull(); expect(say('toPass', 1, null, 0, 0.1)!.id).toBe('plate') })
    and('單純走路、回到自己的位置、收銀的時候不插手', () => { for (const p of ['idle', 'home', 'settle', 'toStation', 'toDishPass', 'toBowlPass', 'atTill', 'toShape', 'washSk']) expect(say(p, 1, null, 0, 1), p).toBeNull() })
  })

  scenario('在台上做的小菜：兩手攏好了才上盤，兩份就一份接一份', ({ given, when, then, and }) => {
    const board = MADE.filter((m) => m.ware === 'board')
    given('手卷、毛豆、冷豆腐、漬物', () => { expect(board.length).toBeGreaterThanOrEqual(8) })
    when('看每一份什麼時候出現在他手上', () => {})
    then('都在兩隻手合攏的那一刻', () => { for (const { id, of } of board) for (const n of [0, 1]) { const r = boardRound(boardOut(n, of)); expect(r - Math.floor(r), id).toBeCloseTo(0.5) } })
    and('第一份過了一半才好，第二份隔至少一下，端走以前都來得及', () => {
      for (const { id, of } of board) {
        expect(boardOut(0, of), id).toBeGreaterThan(0.5 * of)
        expect(boardOut(1, of) - boardOut(0, of), id).toBeGreaterThan(0.6)
        expect(boardOut(1, of), id).toBeLessThan(of - DISH_OUT.board - 0.6)
      }
    })
  })

  scenario('兩手各端一盤，放到出菜台來得及', ({ given, when, then }) => {
    given('店裡讓他在出菜台站半秒', () => {})
    when('右手那盤先放、左手那盤隨後', () => {})
    then('半秒以內兩盤都放到底', () => { expect(DISH_NEXT_S + DISH_DOWN_S).toBeLessThan(0.5) })
  })

  scenario('矮架下層的盤子：先往外、再往上，不穿過上層', ({ given, when, then, and }) => {
    // (his own units: the plates on the bottom shelf, the top one over them and its front edge, his arms; the plates' radius there)
    const PILE = { y: 0.07, z: 0.43 }, SHELF = { under: 0.22, top: 0.24, edge: 0.3 }, ARMS = { y: 0.36, z: 0.3 }, HIGH = 0.045, r = 0.11
    const w = { way: [] as { y: number; z: number }[] }
    given('上層的層板就在盤子上面，抱回來要經過它的前緣', () => { expect(ARMS.y).toBeGreaterThan(SHELF.top) })
    when('從架上拿到懷裡', () => {
      const o = { out: 0, up: 0, on: 0 }, out = SHELF.edge - r - 0.005
      for (let k = 0; k <= 1.0001; k += 0.02) { roundShelf(k, o); w.way.push({ y: PILE.y + (ARMS.y - PILE.y) * o.up, z: PILE.z + (out - PILE.z) * o.out + (ARMS.z - out) * o.on }) }
    })
    then('在層板的高度時，整疊都在它前緣外面', () => { for (const p of w.way) if (p.y + HIGH > SHELF.under && p.y < SHELF.top) expect(p.z + r, `${p.y.toFixed(2)}`).toBeLessThan(SHELF.edge) })
    and('頭尾都正好，中間不跳', () => {
      const end = w.way[w.way.length - 1]
      expect(w.way[0]).toEqual(PILE); expect(end.y).toBeCloseTo(ARMS.y); expect(end.z).toBeCloseTo(ARMS.z)
      for (let i = 1; i < w.way.length; i++) expect(Math.hypot(w.way[i].y - w.way[i - 1].y, w.way[i].z - w.way[i - 1].z)).toBeLessThan(0.03)
    })
  })

  scenario('側著走過來，到的時候已經面向要做的事', ({ given, when, then, and }) => {
    /** the most he turns in a second (radians); how far off it he's come up to a station (the shop's own: a night's worth of them) */
    const RATE = 6, WORST = (120 * Math.PI) / 180, w = { left: 0 }
    given('從旁邊走到爐子、架子、出菜台，最多差 120 度', () => {})
    when('最後一小段路就開始轉身', () => { w.left = WORST - RATE * TURN_EARLY })
    then('站定的時候，東西已經在身體前面，手伸出去不會穿過自己', () => { expect(w.left).toBeLessThan(Math.PI / 3) })
    and('不會老遠就側著走', () => { expect(TURN_EARLY).toBeLessThan(0.4) })
  })

  scenario('彎腰拿矮架的盤子，快到的時候就開始彎', ({ given, then, and }) => {
    given('矮架只到他的腰', () => {})
    then('快走到才彎，還遠的時候站直', () => { for (const p of ['toRack', 'toLow']) { expect(platerBends(p, 0.1, 'low', false), p).toBeGreaterThan(0.2); expect(platerBends(p, 1, 'low', false), p).toBe(0) } })
    and('到了繼續彎著拿、彎著放', () => { expect(platerBends('take', 0, 'low', false)).toBeGreaterThan(0.2); expect(platerBends('putLow', 0, undefined, false)).toBeGreaterThan(0.2) })
    and('大架子的盤子站著拿', () => { expect(platerBends('toRack', 0.1, 'rack', false)).toBe(0); expect(platerBends('take', 0, 'rack', false)).toBe(0) })
    and('炸籃的把手就在面前，只微微往前', () => { expect(platerBends('cookStation', 0, undefined, true)).toBeLessThan(platerBends('cookStation', 0, undefined, false)) })
  })

  scenario('放乾淨盤子時背後就是矮架，往前傾，背不往後退進架子', ({ given, then, and }) => {
    // (the widest of him, of his height: his back)
    const BACK = 0.29
    given('他站在盤子堆前，矮架緊貼在背後', () => {})
    then('彎的地方比背低：背跟著往前', () => { expect((BACK - platerBendsAt('put')) * Math.sin(platerBends('put', 0, undefined, false))).toBeGreaterThan(0) })
    and('別的工作還是彎腰，肚子不往檯子裡頂', () => { for (const p of ['cookStation', 'prepCut', 'putLow', 'take', 'stir', 'home']) expect(platerBendsAt(p), p).toBeGreaterThan(BACK) })
  })
})
