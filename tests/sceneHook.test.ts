// item 1768 (from 1762): the scene's onBeforeRender / onAfterRender shared by several: one taken off out of turn (a hot update) keeps the
// ones hooked in after it (the genkan door's pass among them)
import { describe, expect, it } from 'vitest'
import type * as THREE from 'three'
import { hookRender } from '@/scene/kit/sceneHook'

const fakeScene = () => ({ onBeforeRender: () => {}, onAfterRender: () => {} }) as unknown as THREE.Object3D
const draw = (s: THREE.Object3D) => (s.onBeforeRender as unknown as () => void)()

describe('hookRender', () => {
  it('runs every hook, those hooked first first (or before the rest with `first`)', () => {
    const s = fakeScene(), ran: string[] = []
    hookRender(s, 'onBeforeRender', () => { ran.push('a') })
    hookRender(s, 'onBeforeRender', () => { ran.push('b') })
    hookRender(s, 'onBeforeRender', () => { ran.push('c') }, true)
    draw(s)
    expect(ran).toEqual(['c', 'a', 'b'])
  })
  it('one taken off out of turn leaves the ones hooked in after it', () => {
    const s = fakeScene(), ran: string[] = []
    const offA = hookRender(s, 'onBeforeRender', () => { ran.push('pacer') }, true)
    hookRender(s, 'onBeforeRender', () => { ran.push('door') })
    hookRender(s, 'onBeforeRender', () => { ran.push('boss') }, true)
    // (a hot update of the first: taken off, and a fresh one hooked in)
    offA()
    hookRender(s, 'onBeforeRender', () => { ran.push('pacer2') }, true)
    draw(s)
    expect(ran).toEqual(['pacer2', 'boss', 'door'])
  })
  it('taken off in turn, the scene is as it was', () => {
    const s = fakeScene(), base = s.onBeforeRender
    const off1 = hookRender(s, 'onBeforeRender', () => {})
    const off2 = hookRender(s, 'onBeforeRender', () => {})
    off2(); off1()
    expect(s.onBeforeRender).toBe(base)
  })
  it('taken off twice does nothing the second time', () => {
    const s = fakeScene(), ran: string[] = []
    const off1 = hookRender(s, 'onBeforeRender', () => { ran.push('a') })
    hookRender(s, 'onBeforeRender', () => { ran.push('b') })
    off1(); off1()
    draw(s)
    expect(ran).toEqual(['b'])
  })
})
