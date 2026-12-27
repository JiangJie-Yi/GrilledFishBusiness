// The shop shut on the third cook in the middle of a job (item 1829, sent back by the review): the night's over by the clock with the window put away, his figure's
// taken off, and nobody plays another frame of him till the next day's getting ready. What he had in his hands, the cooker's lid, the counter's knife, and the dish
// he was at: guestbar/platerActing's platerStops and bar.ts's endKitchen, which GuestBar3D calls as the shop shuts and as his figure goes.
import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { batchSeconds, FINISH_S, finishS, LOAD_S, putBy } from '@/game/kitchen/station'
import { SHAPE_EACH } from '@/game/kitchen/rice'
import { basketAt, newBasket } from '@/game/staff/platerActs'
import { TIPPED } from '@/game/staff/prepWork'
import { POUR } from '@/game/staff/riceBowl'
import { cookingAt, endKitchen, KITCHEN, ONIGIRI_TRAY, RICE } from '@/shops/grill/bar'
import { platerActs, platerDishes, platerHas, platerStops, type HeldDish, type PlaterJob, type PlaterRun, type PlaterShop } from '@/shops/grill/guestbar/platerActing'
import { POT_LID } from '@/shops/grill/guestbar/riceBowl'

// (the toilets draw their paper on a canvas as they're loaded: no page here, and all that's wanted of them is how long hands are washed)
vi.mock('@/shops/grill/rooms/Restroom', () => ({ HAND_MS: 4000 }))

const FRAME = 1 / 60
/** a bare shop round him: he stands in the middle of the bar's frame, whatever he's at straight before him; the board's place and its tray, the stove, the fryer, the cooker */
function shopRound() {
  const bar = new THREE.Group(), o = new THREE.Group(), things = new Map<string, THREE.Object3D>()
  bar.add(o)
  const put = (name: string, x: number, y: number, z: number, on: THREE.Object3D = bar) => { const m = new THREE.Group(); m.name = name; m.position.set(x, y, z); on.add(m); things.set(name, m); return m }
  // (the place he stands at to the board: its +z out from the counter, toward him)
  put('prep-front', 0, 0, 0).rotation.y = Math.PI
  put('prep-knife', 0.3, 1, 0.9)
  for (let i = 0; i < 3; i++) put(`prep-tray${i}`, -0.6, 1.1, 0.7 + 0.12 * i)
  put('cooker-top', 0, 1.2, 0.9); put('DenkiLid', 0, 1.2, 0.9)
  const child = () => new THREE.Group()
  const stack = new THREE.Group(), ball = new THREE.Group(), bunch = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1), bowl = new THREE.Group()
  for (let i = 0; i < 8; i++) stack.add(child())
  const rolled = child(); rolled.add(child(), child()); ball.add(rolled)
  for (const x of [stack, ball, bunch, bowl]) { x.visible = false; bar.add(x) }
  bar.updateMatrixWorld(true)
  const shop: PlaterShop = { mark: (n) => things.get(n), stackAt: new THREE.Vector3(0.4, 1, 1), pass: (row, out) => out.set(0.3 * row, 1.4, 1.1), free: () => true, rows: 3, lies: () => 0,
    stack, ball, bunch, bowl, sinkTop: () => 1.2, board: true }
  return { bar, o, shop, knife: things.get('prep-knife')!, stack, ball, bunch, bowl }
}
type Round = ReturnType<typeof shopRound>
const job = (id: string, more: PlaterJob['more'] = []): PlaterJob => ({ guest: 7, seat: 2, id, of: 24, more })
const inHand = () => { const l: HeldDish[] = []; platerDishes(l); return l }
/** frames of him at `phase` till `there` (or `most` s of it): whether it came */
function till(r: Round, run: Partial<PlaterRun> & { phase: string }, j: PlaterJob | null, there: () => boolean, most = 6): boolean {
  const pl: PlaterRun = { t: 0, len: 0, yaw: 0, n: 0, ...run }
  for (; pl.t < most; pl.t += FRAME) { platerActs(r.o, r.bar, pl, j, FRAME, r.shop); if (there()) return true }
  return false
}

feature('三廚做到一半就收店了', () => {
  const doing: { what: string; does: (r: Round) => boolean; left: (r: Round) => boolean }[] = [
    { what: '端著兩份炸好的薯條去出菜口', does: (r) => till(r, { phase: 'toDishPass', len: 3 }, job('Fries', [{ guest: 8, seat: 3 }]), () => inHand().length === 2), left: () => inHand().length > 0 },
    { what: '菜正往出菜口放下去', does: (r) => till(r, { phase: 'dishPut' }, job('Tamagoyaki'), () => platerHas(0)), left: () => platerHas(0) || inHand().length > 0 },
    { what: '掀著電鍋的蓋子倒米', does: (r) => till(r, { phase: 'load' }, null, () => POT_LID.v > 0.9, POUR.s), left: (r) => POT_LID.v > 0 || r.bowl.visible },
    { what: '握著砧板的刀切薯條', does: (r) => till(r, { phase: 'prepCut' }, job('Fries'), () => !r.knife.visible, 20), left: (r) => !r.knife.visible },
    { what: '捧著一疊盤子去補', does: (r) => till(r, { phase: 'toPass', len: 3, n: 6 }, null, () => r.stack.visible), left: (r) => r.stack.visible },
    { what: '手裡捏著飯糰', does: (r) => { ONIGIRI_TRAY.n = 0; return till(r, { phase: 'shape' }, null, () => r.ball.visible, SHAPE_EACH) }, left: (r) => r.ball.visible },
  ]
  for (const d of doing) scenario(`${d.what}：收店以後手上空的，蓋子蓋著，刀在砧板上`, ({ given, when, then, and }) => {
    const r = shopRound()
    given(`他正${d.what}`, () => { expect(d.does(r)).toBe(true); expect(d.left(r)).toBe(true) })
    when('店在這時候收了，他的人也收走，之後沒有人再演他的下一格', () => { platerStops(r.shop) })
    then('東西沒有留在半空中', () => {
      expect(d.left(r)).toBe(false)
      expect(inHand()).toEqual([])
      expect(POT_LID.v).toBe(0)
      expect(r.knife.visible).toBe(true)
      for (const x of [r.stack, r.ball, r.bunch, r.bowl]) expect(x.visible).toBe(false)
    })
    and('隔天備料，他站在位子上，這些也不會自己跑回來', () => {
      expect(till(r, { phase: 'idle' }, null, () => d.left(r), 1)).toBe(false)
      expect(till(r, { phase: 'home', len: 2 }, null, () => d.left(r), 1)).toBe(false)
    })
  })

  scenario('他手上的那道菜、佔著的爐子和炸籃：收店就放掉，隔天才做得了廚房的菜', ({ given, when, then, and }) => {
    const mine = { current: null as unknown }, on = { seat: 2, row: 0, more: [] }
    given('一份蛋包飯在爐上，一籃薯條自己在炸，他正走回去看一鍋湯；有人在等下一道，桌上也還有一盤', () => {
      mine.current = { ...on, guest: 7, id: 'Omurice', station: 'stove', of: 35 }
      KITCHEN.cooking = { id: 'Omurice', station: 'stove', t: 9, of: 35 }
      KITCHEN.left = [{ ...on, guest: 8, id: 'Fries', station: 'fryer', of: 24, t: 6 }]
      KITCHEN.back = { id: 'EggDropSoup', station: 'stove', t: 12, of: 15 }
      KITCHEN.want = [{ guest: 9, id: 'Tempura' }]
      KITCHEN.asked.set(9, ['Tempura'])
      KITCHEN.got.set('Fries:8', 1)
      KITCHEN.seats.set(3, ['Fries'])
      expect(cookingAt('stove')).not.toBe(null); expect(cookingAt('fryer')).not.toBe(null)
    })
    when('店收了', () => { endKitchen(mine, true) })
    then('他手上沒有那道菜了（有的話，隔天整晚都不會開始做下一道）', () => { expect(mine.current).toBe(null) })
    and('爐子、炸籃都空著', () => { expect(cookingAt('stove')).toBe(null); expect(cookingAt('fryer')).toBe(null) })
    and('沒有人還在等，桌上也沒有昨天的菜', () => { expect(KITCHEN.want).toEqual([]); expect(KITCHEN.asked.size + KITCHEN.got.size + KITCHEN.seats.size).toBe(0) })
  })
  scenario('開店的時候再放掉一次，客人面前的菜不動', ({ given, when, then, and }) => {
    const mine = { current: { id: 'Tamagoyaki' } as unknown }
    given('以前的版本留下來的一道菜還在他手上，店裡有人已經拿到菜', () => { KITCHEN.cooking = { id: 'Tamagoyaki', station: 'stove', t: 3, of: 30 }; KITCHEN.seats.set(1, ['Edamame']); KITCHEN.got.set('Edamame:4', 1) })
    when('開店', () => { endKitchen(mine, false) })
    then('他手上空了，爐子空了', () => { expect(mine.current).toBe(null); expect(cookingAt('stove')).toBe(null) })
    and('客人面前的還在', () => { expect(KITCHEN.seats.get(1)).toEqual(['Edamame']); expect(KITCHEN.got.get('Edamame:4')).toBe(1); endKitchen(mine, true) })
  })
  scenario('電鍋的蓋子不會掀著過夜', ({ given, when, then }) => {
    const r = shopRound()
    given('他倒米倒到一半，蓋子在他手上', () => { expect(till(r, { phase: 'load' }, null, () => POT_LID.v > 0.9, POUR.s)).toBe(true) })
    when('收店，之後畫面照樣每格問蓋子要掀多高', () => { platerStops(r.shop); RICE.lid = Math.max(POT_LID.v, 0) })
    then('蓋著', () => { expect(RICE.lid).toBe(0) })
  })
})

feature('等菜的客人走了', () => {
  const of = batchSeconds('Fries', 1)
  /** each frame of a dish from `from` s in with nobody waiting for it, at 60 a second, till it's done */
  const goes = (id: string, whole: number, from: number) => { const at = [from]; for (let t = from; t < whole; ) { t = putBy(id, t + FRAME, whole); at.push(t) } return at }
  scenario('切好的料已經端到炸台：先倒進炸籃，再撈起來收掉', ({ given, when, then, and }) => {
    const w = { at: [] as number[] }
    given('他端著切好的薯條走到炸台，等的人剛走', () => { expect(of).toBeGreaterThan(LOAD_S + finishS('Fries')) })
    when('他做完這一份', () => { w.at = goes('Fries', of, 0) })
    then('倒料從頭到尾都看得到，一格都沒跳過', () => { const till = w.at.findIndex((t) => t >= TIPPED.rest); for (let i = 1; i <= till; i++) expect(w.at[i] - w.at[i - 1]).toBeCloseTo(FRAME, 6) })
    and('下鍋以後不等它炸完，直接撈', () => { expect(w.at.length * FRAME).toBeLessThan(LOAD_S + finishS('Fries') + 0.1) })
    and('炸籃沒有忽上忽下：跳過去的前後都在油裡同一個地方', () => { expect(basketAt(LOAD_S, of, newBasket())).toEqual(basketAt(of - finishS('Fries'), of, newBasket())) })
  })
  scenario('已經在爐上煎的、在砧板上做的：照樣直接收尾', ({ then, and }) => {
    then('玉子燒做到一半，馬上跳到盛盤', () => { expect(putBy('Tamagoyaki', 4, 30)).toBe(30 - FINISH_S) })
    and('已經在盛盤的不倒退', () => { expect(putBy('Tamagoyaki', 29.2, 30)).toBe(29.2) })
    and('炸籃裡已經在炸的也馬上撈', () => { expect(putBy('Fries', 6, 24)).toBe(24 - finishS('Fries')) })
  })
})
