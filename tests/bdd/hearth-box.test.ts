import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SALT_TOP, surfaceY } from '@/game/kitchen/coalPile'
import { GUARD, HEARTH_BOX, offHearth, onSalt, PIPE, SALT } from '@/game/kitchen/hearthBox'
import { keepOut } from '@/game/kitchen/hearthGuard'
import { SALT_H, SALT_W } from '@/game/kitchen/saltField'
import { ALONG, FIRE_SHIFT, SOUS_NOTCH, SOUS_STAND_IN } from '@/shops/grill/bar'
import { COOK_TABLE, HEARTH_ZONES } from '@/shops/grill/roasting/kitchen'

// (item 2025, the owner's 「整個照影片改」「照他的擺法調整」: a whole table's worth of salt in a low black frame, a clear guard along the customers' side)
type Box = { min: number[]; max: number[] }
/** each part of the model, in its own frame, by the group it's under */
function groups(file: string) {
  const b = readFileSync(file)
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { nodes: { name?: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[]
    meshes: { primitives: { attributes: { POSITION: number } }[] }[]; accessors: { min: number[]; max: number[] }[] }
  const out: Record<string, Box> = {}
  const walk = (i: number, group: string, at: number[]) => {
    const n = j.nodes[i], here = at.map((v, k) => v + (n.translation?.[k] ?? 0))
    if (n.rotation || n.scale) throw new Error(`${n.name} 有轉或縮，量不準`)
    const g = /^Hearth[A-Z]/.test(n.name ?? '') ? n.name! : group
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION], x = (out[g] ??= { min: [9, 9, 9], max: [-9, -9, -9] })
      for (let k = 0; k < 3; k++) { x.min[k] = Math.min(x.min[k], a.min[k] + here[k]); x.max[k] = Math.max(x.max[k], a.max[k] + here[k]) }
    }
    for (const c of n.children ?? []) walk(c, g, here)
  }
  const kids = new Set(j.nodes.flatMap((n) => n.children ?? []))
  j.nodes.forEach((_, i) => { if (!kids.has(i)) walk(i, '', [0, 0, 0]) })
  return out
}

feature('爐子的鐵框與鹽床：照影片，整張桌子的一大床鹽（第 2025 項）', () => {
  scenario('模型跟遊戲裡算的尺寸一樣', ({ given, then, and }) => {
    given('public/models/hearth.glb', (w) => { w.g = groups('public/models/hearth.glb') })
    then('鐵框的外緣與高度', (w) => {
      const f = w.g.HearthFrame
      // (the corners' straps and their bolts' heads stand a centimetre proud of it)
      for (const [got, want] of [[f.min[0], HEARTH_BOX.u[0]], [f.max[0], HEARTH_BOX.u[1]], [f.min[2], HEARTH_BOX.v[0]], [f.max[2], HEARTH_BOX.v[1]]]) expect(Math.abs(got - want)).toBeLessThan(0.0105)
      expect(f.max[1]).toBeCloseTo(HEARTH_BOX.top, 3)
    })
    and('通風管的粗細與長度', (w) => { const p = w.g.HearthPipe; expect(p.max[0]).toBeCloseTo(PIPE.r, 3); expect(p.max[1] - p.min[1]).toBeCloseTo(PIPE.long, 3) })
    and('擋板整排在客人那一側，站在鐵框上', (w) => {
      const g = w.g.HearthGuard
      expect(Math.abs(g.max[1] - HEARTH_BOX.top - GUARD.up)).toBeLessThan(0.01)
      expect(g.min[1]).toBeGreaterThanOrEqual(HEARTH_BOX.top - 1e-4)
      expect((g.min[2] + g.max[2]) / 2).toBeCloseTo(GUARD.v, 3)
      expect(g.max[0] - g.min[0]).toBeGreaterThan(HEARTH_BOX.u[1] - HEARTH_BOX.u[0] - 0.08)
    })
  })
  scenario('鹽跟鐵框的口差不多齊，整床一樣平', ({ then, and }) => {
    then('比框口低一指', () => { expect(HEARTH_BOX.top - SALT.y).toBeGreaterThan(0.015); expect(HEARTH_BOX.top - SALT.y).toBeLessThan(0.04) })
    and('放在上面的東西（炭、烤網的腳、火星）都落在同一個高度', () => { for (const [x, z] of [[0, 0], [0.5, 0.2], [-1, -1.8]]) expect(surfaceY(x, z)).toBe(SALT_TOP); expect(SALT_TOP).toBe(SALT.y) })
    and('比原本的爐子大一倍以上', () => { expect((SALT.u[1] - SALT.u[0]) * (SALT.v[1] - SALT.v[0])).toBeGreaterThan(5) })
    and('鹽的圖一格 4 公釐左右，不超過 1024', () => { expect(SALT_W).toBeLessThanOrEqual(1024); expect(SALT_H).toBeLessThanOrEqual(1024) })
  })
  scenario('整個爐子在料理台上，沒有超出桌邊', ({ then }) => {
    then('四邊都在桌面裡', () => {
      const u = FIRE_SHIFT.dot(ALONG)
      expect(u + HEARTH_BOX.u[0]).toBeGreaterThan(COOK_TABLE.along[0]); expect(u + HEARTH_BOX.u[1]).toBeLessThan(SOUS_NOTCH.along[0])
      expect(HEARTH_BOX.v[0]).toBeGreaterThan(COOK_TABLE.lay[0]); expect(HEARTH_BOX.v[1]).toBeLessThan(COOK_TABLE.lay[1])
    })
  })
  scenario('東西放不到鹽床上：推到爐子旁邊，不會推到客人那邊去', ({ then, and }) => {
    then('在鹽床中間的盤子推到最近的一邊', () => { const [du, dv] = offHearth(0.2, 0.5, 0.15); expect(du).toBe(0); expect(0.5 + dv).toBeCloseTo(HEARTH_BOX.v[1] + 0.15, 6) })
    and('靠客人那一側的，往左右推', () => { const [du, dv] = offHearth(0.9, -1.9, 0.1); expect(dv).toBe(0); expect(0.9 + du).toBeCloseTo(HEARTH_BOX.u[1] + 0.1, 6) })
    and('在外面的不動', () => { expect(offHearth(-1.6, 0, 0.2)).toEqual([0, 0]); expect(onSalt(-1.6, 0)).toBe(false) })
  })
  scenario('爐子變大，老闆和三廚站的位置沒有變', ({ then, and }) => {
    then('三廚在自己的位置上，沒有被推開', () => { const at = SOUS_NOTCH.along[0] + SOUS_STAND_IN, mid = (SOUS_NOTCH.lay[0] + SOUS_NOTCH.lay[1]) / 2; const [a, l] = keepOut(at, mid, 'sous', HEARTH_ZONES); expect(a).toBeCloseTo(at, 6); expect(l).toBeCloseTo(mid, 6) })
    and('老闆在爐子前面的位置也一樣', () => { const [a, l] = keepOut(0.61, 1.6, 'owner', HEARTH_ZONES); expect(a).toBeCloseTo(0.61, 6); expect(l).toBeCloseTo(1.6, 6) })
  })
})
