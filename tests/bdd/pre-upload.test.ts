import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'

let now = 0
type Idle = (d: { timeRemaining: () => number }) => void
/** the page's idle time, given by hand: what's waiting for some, and the timers */
const page = { idle: [] as Idle[], every: null as (() => void) | null, later: [] as (() => void)[] }
vi.stubGlobal('window', {
  requestIdleCallback: (f: Idle) => page.idle.push(f), cancelIdleCallback: () => { page.idle.length = 0 },
  setInterval: (f: () => void) => { page.every = f; return 1 }, clearInterval: () => { page.every = null }, setTimeout: (f: () => void) => page.later.push(f),
})
vi.spyOn(performance, 'now').mockImplementation(() => now)
// (how large a picture may be on this machine: not what's looked at here)
vi.mock('@/scene/render/textureCap', () => ({ capTexture: () => {} }))
const { preUpload } = await import('@/scene/render/preUpload')

feature('圖在空檔裡先送上顯示卡，不佔忙的那一格（第 1833 項）', () => {
  /** `n` pieces, five to a material, each material's picture its own; a look at one takes a millisecond */
  const shop = (w: Record<string, any>, n: number) => {
    page.idle.length = 0; page.later.length = 0; now = 0
    w.scene = new THREE.Scene(); w.looked = []; w.sent = []; w.on = new Map()
    w.add = (count: number, size: number) => {
      let m: THREE.Material | null = null
      for (let i = 0; i < count; i++) {
        if (i % 5 === 0) {
          const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.image = { width: size + i, height: size + i } as never; t.needsUpdate = true
          m = new THREE.MeshToonMaterial({ map: t })
          const me = w.looked.length
          Object.defineProperty(m, 'aLook', { enumerable: true, configurable: true, get: () => { now += 1; w.looked[me] = (w.looked[me] ?? 0) + 1; return null } })
          w.looked[me] = 0
        }
        w.scene.add(new THREE.Mesh(new THREE.BufferGeometry(), m!))
      }
    }
    w.add(n, 64)
    const gl = { properties: { get: (t: THREE.Texture) => w.on.get(t) ?? {} }, initTexture: (t: THREE.Texture) => { w.sent.push((t.image as { width: number }).width); w.on.set(t, { __webglTexture: {} }) } }
    w.stop = preUpload(gl as unknown as THREE.WebGLRenderer, w.scene)
    /** one stretch of idle time, `ms` of it; how long it was used for */
    w.idle = (ms = 40) => { const f = page.idle.shift(); if (!f) return -1; const t0 = now; f({ timeRemaining: () => ms - (now - t0) }); return now - t0 }
    /** idle time till there's nothing more to do; the longest stretch used */
    w.rest = () => { let most = 0; for (let i = 0; i < 500; i++) { while (page.later.length) page.later.shift()!(); const d = w.idle(); if (d < 0) break; most = Math.max(most, d) } return most }
  }

  scenario('店裡一百件東西、二十種材質', ({ given, when, then, and }) => {
    given('剛載入好', (w) => { shop(w, 100) })
    then('還沒有空檔，什麼都不做', (w) => { expect(now).toBe(0); expect(w.sent).toEqual([]) })
    when('有了空檔', (w) => { w.most = w.rest() })
    then('每段空檔最多用幾毫秒', (w) => { expect(w.most).toBeLessThanOrEqual(5) })
    and('每種材質只看一次，不管有幾件東西用它', (w) => { expect(new Set(w.looked)).toEqual(new Set([1])) })
    and('圖一張不漏，小的先', (w) => { expect(w.sent).toHaveLength(20); expect(w.sent).toEqual([...w.sent].sort((a, b) => a - b)) })
  })

  scenario('十秒到了', ({ given, when, then, and }) => {
    given('都送完以後，又來了兩種新的', (w) => { shop(w, 100); w.rest(); w.add(10, 512); w.sent.length = 0; w.at = now })
    when('時間到，但這一格正忙', () => { page.every!() })
    then('不在忙的時候找', (w) => { expect(now).toBe(w.at) })
    when('有空檔了', (w) => { w.most = w.rest() })
    then('分成小段找完，只送新的', (w) => { expect(w.most).toBeLessThanOrEqual(5); expect(w.sent).toEqual([512, 517]) })
    and('空檔太短就等下一個', (w) => { page.every!(); w.sent.length = 0; w.at = now; expect(w.idle(1)).toBe(0); expect(page.idle).toHaveLength(1) })
  })
})
