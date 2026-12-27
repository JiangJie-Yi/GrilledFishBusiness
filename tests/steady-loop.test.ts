import { expect, test, vi } from 'vitest'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { newMeal } from '@/game/guests/meal'
import { nowAndThen, steadied, steadyRef, steadySubscribe, TOLD_EVERY } from '@/scene/render/steadyLoop'
import { newBites } from '@/shops/grill/roasting/foodLook'
import { beginMeal, eatPiece } from '@/shops/grill/roasting/morsel'
import { laidOut, planLay, stepLay } from '@/shops/grill/roasting/plateLay'
import type { Piece } from '@/shops/grill/roasting/piece'

// A frame callback that throws took every one after it with it, and the picture (R3F runs them one after another and draws last): the whole shop stood still for one bad bite (item 1990).
type Fn = Parameters<typeof steadied>[0]['current']
/** the canvas's own list, as R3F keeps it (fiber 9's internal.subscribe and update) */
const canvas = () => {
  let subs: { ref: { current: Fn }; priority: number }[] = []
  const subscribe = ((ref: { current: Fn }, priority: number) => {
    subs.push({ ref, priority }); subs = subs.sort((a, b) => a.priority - b.priority)
    return () => { subs = subs.filter((s) => s.ref !== ref) }
  }) as Parameters<typeof steadySubscribe>[0]
  return { subscribe, frame: () => { for (let i = 0; i < subs.length; i++) subs[i].ref.current({} as never, 0.016) }, get size() { return subs.length } }
}

test('一樣東西每一格都出錯，排在它後面的照常走，畫面照常畫', () => {
  const c = canvas(), told: unknown[] = [], on = steadySubscribe(c.subscribe, () => nowAndThen((e) => told.push(e), () => 0)), n = { before: 0, after: 0, drawn: 0 }
  on({ current: () => { n.drawn++ } }, 1, undefined as never)
  on({ current: () => { n.before++ } }, 0, undefined as never)
  on({ current: () => { throw new Error('a bad bite') } }, 0, undefined as never)
  on({ current: () => { n.after++ } }, 0, undefined as never)
  for (let i = 0; i < 60; i++) c.frame()
  expect(n).toEqual({ before: 60, after: 60, drawn: 60 })
  expect(told).toHaveLength(1)
})

test('一直出錯的，隔一陣子才再說一次', () => {
  let t = 0
  const told: number[] = [], own = steadied({ current: () => { throw new Error('again') } }, nowAndThen(() => told.push(t), () => t))
  for (; t <= 2 * TOLD_EVERY; t += 500) own.current({} as never, 0.016)
  expect(told).toEqual([0, TOLD_EVERY, 2 * TOLD_EVERY])
})

test('元件重畫後用新的那一個，拿掉了就不再跑，也只包一次', () => {
  const c = canvas(), on = steadySubscribe(c.subscribe), said: string[] = [], ref = { current: (() => said.push('old')) as unknown as Fn }
  expect(steadySubscribe(on)).toBe(on)
  const off = on(ref, 0, undefined as never)
  c.frame()
  ref.current = (() => said.push('new')) as unknown as Fn
  c.frame()
  expect(steadyRef(ref)?.raw).toBe(ref)
  off()
  c.frame()
  expect(said).toEqual(['old', 'new'])
  expect(c.size).toBe(0)
})

test('一份串的塊數記錯了：那位客人當作吃完，不會每一格都出錯', () => {
  vi.useFakeTimers()
  const N = 5, node = new THREE.Group(), stick = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.01))
  const food = new THREE.Mesh(mergeGeometries(Array.from({ length: N }, (_, i) => new THREE.BoxGeometry(0.06, 0.05, 0.04, 3, 3, 3).translate((i - (N - 1) / 2) * 0.075, 0, 0))))
  node.add(food, stick)
  const p = { key: 'a', id: 'Yakitori', node, food: [food], sticks: [stick], puffs: [], loose: false, mats: [{ mat: food.material, foil: false }], bites: newBites(), eat: 0.0001, guest: 7 } as unknown as Piece
  planLay(p, new THREE.Quaternion(), undefined, new THREE.Vector3(1, 0, 0), 1, 'one', { along: 0.5, across: 0.4, power: 2 })
  stepLay(p, true, 1)
  expect(laidOut(p)!.chunks).toHaveLength(N);
  (laidOut(p)!.chunks as unknown[]).length = 2
  const m = newMeal()
  expect(beginMeal(p, m)).toBe(true)
  expect(eatPiece(p, 7, m)).toBe(1)
  expect(m.piece).toBe('')
  expect(vi.getTimerCount()).toBe(1)
  vi.useRealTimers()
})
