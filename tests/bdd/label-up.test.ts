import { Component, createElement as h, useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { createRoot, extend, useThree } from '@react-three/fiber'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { HeldStill, asPutUp } from '@/scene/interact/Html'

// (drei itself isn't needed here, and brings three's old CommonJS build in with it)
vi.mock('@react-three/drei', () => ({ Html: () => null }))

extend({ Group: THREE.Group })
/** what's in it gone, once anything in it fails */
class Catch extends Component<{ children?: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}
/** the shop's 3D put together with no page: a canvas that's only a name, a renderer that draws nothing */
const stage = async (children: ReactNode) => {
  const canvas = { style: {}, addEventListener() {}, removeEventListener() {} } as unknown as HTMLCanvasElement
  const gl = { render() {}, setSize() {}, setPixelRatio() {}, domElement: canvas, shadowMap: {}, xr: { addEventListener() {}, removeEventListener() {} } } as unknown as THREE.WebGLRenderer
  const root = createRoot(canvas)
  await root.configure({ gl: () => gl, frameloop: 'never', size: { width: 1920, height: 1080, top: 0, left: 0 } })
  root.render(children)
  await new Promise((r) => setTimeout(r, 50))
  return root
}

feature('有人開口說話，不用把整間店的位置都重算一次（第 1833 項）', () => {
  scenario('一塊字牌掛上去：只算它自己掛在哪', ({ given, when, then, and }) => {
    given('一間店，裡頭有人；字牌掛上去時會照 drei 的做法，叫整間店重算', (w) => {
      w.shop = 0; w.asked = 0
      /** drei's <Html>, as it goes up */
      w.Label = () => {
        const scene = useThree((s) => s.scene), at = useRef<THREE.Group>(null)
        useLayoutEffect(() => { w.asked++; scene.updateMatrixWorld(); w.where = w.place(at.current!, w.camera, { width: 1920, height: 1080 }) }, [scene])
        return h('group', { ref: at, position: [0, 0.5, 0] })
      }
      w.camera = new THREE.PerspectiveCamera(40, 1920 / 1080, 0.1, 100)
      w.camera.position.set(0, 1.5, 6); w.camera.updateMatrixWorld()
      w.place = asPutUp()
      w.count = vi.spyOn(THREE.Scene.prototype, 'updateMatrixWorld').mockImplementation(() => { w.shop++ })
    })
    when('他走到店裡某處說了一句話', async (w) => {
      const Who = () => { const scene = useThree((s) => s.scene); w.scene = scene; return h('group', { position: [1, 1, 0] }, h(HeldStill, null, h(w.Label))) }
      w.root = await stage(h(Who))
    })
    then('整間店沒有重算', (w) => { expect(w.asked).toBe(1); expect(w.shop).toBe(0) })
    and('字牌還是在他頭上：跟重算過的位置一樣', (w) => {
      const p = new THREE.Vector3(1, 1.5, 0).project(w.camera)
      expect(w.where[0]).toBeCloseTo((p.x * 1920) / 2 + 960, 6)
      expect(w.where[1]).toBeCloseTo((-p.y * 1080) / 2 + 540, 6)
    })
    and('掛好之後，整間店照樣能重算', (w) => { w.scene.updateMatrixWorld(); expect(w.shop).toBe(1); w.count.mockRestore(); w.root.unmount() })
  })

  scenario('字牌掛到一半出了錯：店裡其他東西的位置照樣算', ({ given, when, then }) => {
    given('一塊一掛就出錯的字牌', (w) => {
      w.shop = 0
      w.Label = () => { useLayoutEffect(() => { throw new Error('掛不上去') }); return null }
      w.count = vi.spyOn(THREE.Scene.prototype, 'updateMatrixWorld').mockImplementation(() => { w.shop++ })
      w.quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    })
    when('他一開口', async (w) => {
      const Who = () => { const scene = useThree((s) => s.scene); w.scene = scene; return h(Catch, null, h(HeldStill, null, h(w.Label))) }
      w.root = await stage(h(Who))
    })
    then('整間店照樣能重算', (w) => { w.scene.updateMatrixWorld(); expect(w.shop).toBe(1); w.count.mockRestore(); w.quiet.mockRestore(); w.root.unmount() })
  })
})
