import * as THREE from 'three'
import { createElement, useEffect } from 'react'
import { createRoot } from '@react-three/fiber'
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { VEIL_LOOK_MS, veilLook, type VeilNow } from '@/game/system/veilWait'

/** the loading screen's looks, one every VEIL_LOOK_MS, each told how the loading stands then; what each said */
const looks = (n: number, at: (ms: number) => Partial<VeilNow>, shop = true) => {
  const w = { held: 0, idle: 0 }
  return Array.from({ length: n }, (_, i) => veilLook(w, { total: 270, allIn: false, waiting: 1, shop, ...at((i + 1) * VEIL_LOOK_MS) }))
}
const IN = { allIn: true, waiting: 0 }
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.resetModules() })

feature('店全部就緒，載入畫面就掀開，不多等（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  scenario('最後一樣東西就緒之後', ({ given, when, then, and }) => {
    given('店在第 1 秒全部就緒', (w) => { w.at = (ms: number) => (ms > 1000 ? IN : {}) })
    when('載入畫面照它的節奏一直看', (w) => { w.said = looks(14, w.at) })
    then('就緒之前一直等', (w) => { expect(w.said.slice(0, 10)).toEqual(Array(10).fill('wait')) })
    and('就緒後第一次看到，先叫店裡趁畫面還蓋著把東西合併好', (w) => { expect(w.said[10]).toBe('ready') })
    and('再看一次就掀開：就緒後最多 0.2 秒（原本要 0.5 到 0.75 秒）', (w) => { expect(w.said[11]).toBe('lift') })
  })

  scenario('才說就緒，又有東西要載：從頭算', ({ when, then }) => {
    when('第 0.3 秒看起來就緒，第 0.4 秒又有檔案在載，第 0.5 秒起真的就緒', (w) => { w.said = looks(6, (ms) => (ms === 300 || ms >= 500 ? IN : {})) })
    then('不會在中間掀開', (w) => { expect(w.said).toEqual(['wait', 'wait', 'ready', 'wait', 'ready', 'lift']) })
  })

  /** the shop's stages for real (scene/render/Later), in a scene drawn a frame at a time; the browser never has an idle moment of its own */
  const stages = async (w: Record<string, any>) => {
    w.next = []; w.idle = []; w.in = []
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => w.next.push(f))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal('window', { requestIdleCallback: (f: () => void) => { w.idle.push(f) } })
    w.later = await import('@/scene/render/Later')
    const Part = ({ name }: { name: string }) => { useEffect(() => { w.in.push(name) }, [name]); return null }
    w.stage = (stage: 2 | 3, name: string) => createElement(w.later.Later, { stage, key: name }, createElement(Part, { name }))
    const gl = { render: () => {}, setPixelRatio: () => {}, setSize: () => {}, shadowMap: {}, xr: { addEventListener: () => {}, removeEventListener: () => {} }, domElement: {} }
    w.root = createRoot({ width: 4, height: 4, style: {} } as unknown as HTMLCanvasElement)
    await w.root.configure({ gl: () => gl as unknown as THREE.WebGLRenderer, frameloop: 'never', size: { width: 4, height: 4, top: 0, left: 0 } })
    w.settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)) }
    w.show = async (...parts: unknown[]) => { w.root.render(parts); await w.settle() }
    w.frame = async () => { for (const f of w.next.splice(0)) f(); await w.settle() }
  }

  scenario('店分批進來，瀏覽器一直忙著送圖、沒有空檔', ({ given, when, then, and }) => {
    given('店的主體進來了，冰箱那批和客人那批在後面排隊', async (w) => { await stages(w); await w.show(w.stage(3, '客人'), w.stage(2, '冰箱')) })
    then('還沒輪到誰', (w) => { expect(w.in).toEqual([]); expect(w.later.laterPending()).toBe(2); expect(w.later.shopIn()).toBe(false) })
    when('過一格', (w) => w.frame())
    then('冰箱那批進來', (w) => { expect(w.in).toEqual(['冰箱']); expect(w.later.lastStageIn()).toBe(false) })
    when('再過一格', (w) => w.frame())
    then('客人那批也進來，全程不等瀏覽器有空（原本兩批要多等將近兩秒）', (w) => { expect(w.in).toEqual(['冰箱', '客人']); expect(w.later.lastStageIn()).toBe(true); expect(w.idle).toHaveLength(0) })
    and('整間店到齊，可以準備開畫', (w) => { expect(w.later.shopIn()).toBe(true) })
  })

  scenario('店已經開著，才又進來的一批', ({ given, when, then }) => {
    given('一間到齊的店', async (w) => { await stages(w); await w.show(w.stage(3, '客人')); await w.frame(); expect(w.later.lastStageIn()).toBe(true) })
    when('多了一批，過了好幾格', async (w) => { await w.show(w.stage(3, '客人'), w.stage(2, '新櫃子')); await new Promise((r) => setTimeout(r, 200)); for (let i = 0; i < 4; i++) await w.frame() })
    then('等瀏覽器有空才放進來，不卡到正在看的人', (w) => { expect(w.in).toEqual(['客人']); expect(w.idle).toHaveLength(1) })
    when('有空了', async (w) => { w.idle[0](); await w.settle() })
    then('進來了', (w) => { expect(w.in).toEqual(['客人', '新櫃子']) })
  })

  scenario('到齊之後，還有擺設沒量好（還藏著，裡面的燈也不算數）', ({ given, when, then, and }) => {
    given('一間到齊的店，一件擺設還在量，店員的外觀還在暖', async (w) => { await stages(w); await w.show(w.stage(3, '客人')); await w.frame(); w.measured = w.later.holdVeil('piece 冰箱'); w.warmed = w.later.holdVeil('staff-warm') })
    then('著色程式還不能編：燈的數目可能會變', (w) => { expect(w.later.shopIn()).toBe(false) })
    when('量好了', (w) => { w.measured() })
    then('就可以編，不等店員的外觀', (w) => { expect(w.later.shopIn()).toBe(true) })
    and('載入畫面還是會等它', (w) => { expect(w.later.laterPending()).toBe(1) })
  })

  scenario('沒有立體店面的頁面照舊', ({ then, and }) => {
    then('檔案都到了，等 0.6 秒才掀開（一批檔案與下一批之間的空檔不算）', () => {
      expect(looks(6, () => IN, false)).toEqual(['ready', 'ready', 'ready', 'ready', 'ready', 'lift'])
    })
    and('什麼都不必載的頁面，3 秒後掀開', () => {
      const said = looks(30, () => ({ total: 0, allIn: false, waiting: 0 }), false)
      expect(said.indexOf('lift')).toBe(29)
    })
    and('有立體店面、檔案還沒開始載，不會自己掀開', () => { expect(looks(60, () => ({ total: 0, waiting: 0 }))).not.toContain('lift') })
  })
})
