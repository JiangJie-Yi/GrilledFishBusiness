import * as THREE from 'three'
import { createElement, useEffect } from 'react'
import { createRoot } from '@react-three/fiber'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { useAtRest } from '@/scene/interact/atRest'

const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)) }
afterEach(() => { vi.useRealTimers() })

feature('視窗換了大小，等視窗和舞台都停下來才重新取景（第 1833 項：縮到手機大小再放大，鏡頭退到八百多公尺外，店只剩一個點）', () => {
  /** the 3D view in a window, the stage beside the menu in it: framed (`w.framed`) by the two as they are each time either changes, if at rest */
  const open = async (w: Record<string, any>) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    w.framed = []
    const View = ({ size, stage }: { size: number; stage: number }) => {
      const rest = useAtRest(`${size}`, `${stage}`)
      useEffect(() => { if (rest) w.framed.push([size, stage]) }, [size, stage, rest])
      return null
    }
    const root = createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
    const gl = { render: () => {}, setPixelRatio: () => {}, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
    await root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'never', size: { width: 4, height: 4, top: 0, left: 0 } })
    w.show = async (size: number, stage: number) => { root.render(createElement(View, { size, stage })); await settle() }
    w.later = async (ms: number) => { vi.advanceTimersByTime(ms); await settle() }
    await w.show(1920, 1152)
  }

  scenario('放大視窗，舞台慢一步才量到', ({ given, when, then, and }) => {
    given('店開在一般的視窗，馬上取景', async (w) => { await open(w); expect(w.framed).toEqual([[1920, 1152]]); w.framed.length = 0 })
    when('視窗換成 2560 寬', async (w) => { await w.show(2560, 1152) })
    then('舞台還是舊的，先不取景', (w) => { expect(w.framed).toEqual([]) })
    when('舞台也量到了', async (w) => { await w.later(16); await w.show(2560, 1536) })
    and('停下來一會兒', async (w) => { await w.later(150) })
    then('照新的視窗和新的舞台取景，只取一次', (w) => { expect(w.framed).toEqual([[2560, 1536]]) })
  })

  scenario('拖著視窗的邊慢慢拉', ({ given, when, then }) => {
    given('店開在一般的視窗', async (w) => { await open(w); w.framed.length = 0 })
    when('每 50 毫秒大一點，拉了一秒', async (w) => { for (let i = 1; i <= 20; i++) { await w.show(1920 + 10 * i, 1152 + 6 * i); await w.later(50) } })
    then('還在拉，不取景', (w) => { expect(w.framed).toEqual([]) })
    when('放手', async (w) => { await w.later(150) })
    then('照最後的大小取景，只取一次', (w) => { expect(w.framed).toEqual([[2120, 1272]]) })
  })

  scenario('視窗換了大小，舞台慢慢滑到新的位置', ({ given, when, then }) => {
    given('店開在一般的視窗', async (w) => { await open(w); w.framed.length = 0 })
    when('視窗換成 2560 寬，舞台花了 0.4 秒滑過去', async (w) => { await w.show(2560, 1152); for (let i = 1; i <= 8; i++) { await w.later(50); await w.show(2560, 1152 + 48 * i) } })
    then('還在滑，不取景', (w) => { expect(w.framed).toEqual([]) })
    when('停下來一會兒', async (w) => { await w.later(150) })
    then('照停下來的樣子取景，只取一次', (w) => { expect(w.framed).toEqual([[2560, 1536]]) })
  })

  scenario('視窗沒變，只有舞台變了（菜單收起來）', ({ given, when, then }) => {
    given('店開在一般的視窗', async (w) => { await open(w); w.framed.length = 0 })
    when('菜單收起來', async (w) => { await w.show(1920, 1920) })
    then('不用等', (w) => { expect(w.framed).toEqual([[1920, 1920]]) })
  })
})
