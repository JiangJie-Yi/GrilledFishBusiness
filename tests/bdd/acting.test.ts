import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { actAt, CHANNELS, EASES, easeOf, REACH, readMotion, sizeOf, stillActing, tidyTrack, trackAt, type Motion } from '@/game/staff/acting'

const flip: Motion = { s: 1, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.3, v: -0.1 }, { t: 0.6, v: 0.3, e: 'snap' }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.5, v: 0.2 }, { t: 1, v: 0 }] } }
const breathe: Motion = { s: 3, loop: true, tracks: { up: [{ t: 0.25, v: 0.02 }, { t: 0.75, v: -0.02 }] } }

feature('角色動作的表演層', () => {
  scenario('動作照關鍵格走，頭尾回到原來的樣子', ({ given, when, then, and }) => {
    const w = { a: stillActing(), at: [] as number[] }
    given('一個翻面的動作：先往後預備，再往前用力，最後收回', () => {})
    when('從頭播到尾', () => { w.at = [0, 0.3, 0.6, 1].map((t) => actAt(flip, t, w.a).nod) })
    then('每個關鍵格的時刻，身體剛好在那個角度', () => { expect(w.at).toEqual([0, -0.1, 0.3, 0]) })
    and('沒有編的關節完全不動', () => { expect(actAt(flip, 0.5, w.a).twist).toBe(0) })
  })
  scenario('手碰到東西的時候，表演不會把手拉開', ({ given, when, then, and }) => {
    const w = { touching: stillActing(), between: stillActing() }
    given('同一個動作的正中間，手抬高 0.2', () => {})
    when('一次手正碰著鐵籤、一次手是空的', () => { actAt(flip, 0.5, w.touching, 1, 0); actAt(flip, 0.5, w.between, 1, 1) })
    then('碰著的那次，手的位置一點都不加', () => { expect(w.touching.ry).toBe(0) })
    and('空著的那次照樣抬高，身體兩次都一樣在動', () => { expect(w.between.ry).toBeCloseTo(0.2); expect(w.touching.nod).toBe(w.between.nod) })
  })
  scenario('重複的動作接得起來，不會跳一下', ({ given, when, then }) => {
    const w = { most: 0 }
    given('一個一直重複的呼吸', () => {})
    when('從一輪的結尾走到下一輪的開頭', () => { const a = stillActing(); let was = actAt(breathe, 0.9, a).up; for (let t = 0.9; t < 1.4; t += 0.01) { const v = actAt(breathe, t, a).up; w.most = Math.max(w.most, Math.abs(v - was)); was = v } })
    then('每一小步的變化都很小', () => { expect(w.most).toBeLessThan(0.002) })
  })
  scenario('同一個人每次做都差一點，但不會失控', ({ given, when, then, and }) => {
    const w = { sizes: [] as { amp: number; slow: number }[] }
    given('同一位師傅翻一百次', () => {})
    when('看每一次的大小和快慢', () => { w.sizes = Array.from({ length: 100 }, (_, n) => sizeOf(3, n)) })
    then('大小在八成五到一成二之間、快慢差不到一成', () => { for (const s of w.sizes) { expect(s.amp).toBeGreaterThanOrEqual(0.85); expect(s.amp).toBeLessThanOrEqual(1.2); expect(s.slow).toBeGreaterThanOrEqual(0.92); expect(s.slow).toBeLessThanOrEqual(1.1) } })
    and('同一次問兩遍是一樣的，不同次不一樣', () => { expect(sizeOf(3, 7)).toEqual(sizeOf(3, 7)); expect(new Set(w.sizes.map((s) => s.amp.toFixed(3))).size).toBeGreaterThan(50) })
  })
  scenario('編輯器裡亂拖也不會把人弄壞', ({ given, when, then, and }) => {
    const w = { keys: [] as ReturnType<typeof tidyTrack>, m: null as Motion | null, bad: 0 as unknown }
    given('關鍵格拖到順序顛倒、數值超過關節能動的範圍', () => {})
    when('整理這條軌，再把存起來的整份動作讀回來', () => {
      w.keys = tidyTrack('nod', [{ t: 0.8, v: 9 }, { t: 0.2, v: -9 }, { t: 0.2, v: 0.1 }, { t: 1.4, v: 0 }])
      w.m = readMotion(JSON.parse(JSON.stringify({ s: 1.2, tracks: { nod: w.keys, nope: [{ t: 0, v: 1 }], ry: [{ t: 'x', v: 1 }] } }))); w.bad = readMotion({ s: -1, tracks: {} })
    })
    then('照時間排好、每個都在範圍內', () => { expect(w.keys.map((k) => k.t)).toEqual([0.2, 0.8, 1]); for (const k of w.keys) expect(Math.abs(k.v)).toBeLessThanOrEqual(REACH.nod) })
    and('看不懂的部分丟掉，壞掉的整份不收', () => { expect(Object.keys(w.m!.tracks)).toEqual(['nod']); expect(w.bad).toBeNull() })
  })
  scenario('每種緩動都從頭走到尾', ({ given, when, then, and }) => {
    given('六種緩動', () => {})
    when('看起點和終點', () => {})
    then('起點是 0、終點是 1；彈過頭的那種中間會超過 1', () => {
      for (const e of EASES) { expect(easeOf(e, 0)).toBe(0); expect(easeOf(e, 1)).toBe(1) }
      expect(Math.max(...Array.from({ length: 50 }, (_, i) => easeOf('over', i / 50)))).toBeGreaterThan(1.03)
      expect(trackAt([], 0.5)).toBe(0); expect(CHANNELS.length).toBe(18)
    })
    and('除了等速，每一種都從靜止開始動，第一格不會彈出去', () => { for (const e of EASES) if (e !== 'even') expect(easeOf(e, 0.05)).toBeLessThan(0.05) })
    and('俐落的先快後慢，使勁的愈來愈快、到底才停', () => { expect(easeOf('snap', 0.5)).toBeGreaterThan(0.75); expect(easeOf('hit', 0.5)).toBeLessThan(0.3) })
  })
})
