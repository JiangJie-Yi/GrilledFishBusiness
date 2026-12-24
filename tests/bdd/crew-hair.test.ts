import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect } from 'vitest'
import { variantOf, WEAR, type CrewVariant } from '@/data/crewLook'
import type { Look, Role } from '@/data/staff'
import { Avatar } from '@/ui/art/Avatar'
import { feature, scenario } from './bdd'

const file = (v: CrewVariant) => join(process.cwd(), 'public', 'models', `crew${v[0].toUpperCase()}${v.slice(1)}.glb`)
/** a model's named pieces and how many triangles each is, read from its file's own list */
function pieces(v: CrewVariant): Record<string, number> {
  const b = readFileSync(file(v)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {
    nodes: { name: string; mesh?: number }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] }
  return Object.fromEntries(j.nodes.filter((n) => n.mesh !== undefined).map((n) => [n.name, j.meshes[n.mesh!].primitives.reduce((a, p) => a + j.accessors[p.indices].count / 3, 0)]))
}
const ROLES: Role[] = ['chef', 'sous', 'server', 'cashier', 'stock', 'manager']
const WOMEN = [...new Set(ROLES.map((r) => variantOf(r, true)))], MEN = [...new Set(ROLES.map((r) => variantOf(r, false)))]

feature('員工的 3D 模型有一片一片的髮片，跟頭像同一個人（第 1924 項，店主：「模型要有髮片符合SVG」）', () => {
  scenario('頭像是女生，店裡走動的也是女生', ({ given, then, and }) => {
    given('每一種工作的女員工和男員工', (w) => { w.pairs = ROLES.map((r) => [variantOf(r, true), variantOf(r, false)]) })
    then('穿的是不同的模型，倉儲也是', (w) => { for (const [f, m] of w.pairs as [CrewVariant, CrewVariant][]) expect(f).not.toBe(m) })
    and('每一種都有自己的模型檔', () => { for (const v of [...WOMEN, ...MEN]) expect(existsSync(file(v)), v).toBe(true) })
    and('同一種工作，男女的衣服顏色一樣，或各有各的（外場的作務衣和和服）', () => { expect(WEAR.stockF).toEqual(WEAR.stock); expect(WEAR.chefF).toEqual(WEAR.chef) })
    and('倉儲的女員工，頭像一樣有脖子上的毛巾和手上的夾板，不是圍裙', () => {
      const svg = renderToStaticMarkup(createElement(Avatar, { id: 'a', role: 'stock', look: { female: true } as Look }))
      expect(svg).toContain('#c9a066')
      expect(svg).not.toContain('#1e3069')
    })
  })
  scenario('女員工：長髮、兩側的長髮片；戴帽子、綁頭巾的有紅繩束起的馬尾，盤髮的有髮髻和紅梳子', ({ given, then, and }) => {
    given('四種女員工的模型', (w) => { w.of = Object.fromEntries(WOMEN.map((v) => [v, pieces(v)])) })
    then('每一種都有長髮和兩側的髮片', (w) => { for (const v of WOMEN) { expect(w.of[v].BossHair, v).toBeGreaterThan(200); expect(w.of[v].BossHairLocks, v).toBeGreaterThan(0) } })
    and('帽子、頭巾底下的是馬尾和紅繩', (w) => { for (const v of WOMEN) if (WEAR[v].head === 'cap' || WEAR[v].head === 'band') { expect(w.of[v].BossHairTail, v).toBeGreaterThan(0); expect(w.of[v].BossHairCord, v).toBeGreaterThan(0) } })
    and('盤起來的是髮髻和紅梳子，沒有馬尾', (w) => { for (const v of WOMEN) if (WEAR[v].head === 'bun') { expect(w.of[v].BossHairBun, v).toBeGreaterThan(0); expect(w.of[v].BossComb, v).toBeGreaterThan(0); expect(w.of[v].BossHairTail, v).toBeUndefined() } })
  })
  scenario('男員工：耳朵前面兩撮、沒戴帽子的有一片一片的瀏海', ({ given, then, and }) => {
    given('四種男員工的模型', (w) => { w.of = Object.fromEntries(MEN.map((v) => [v, pieces(v)])) })
    then('都有耳前的髮片和耳朵', (w) => { for (const v of MEN) { expect(w.of[v].BossHairLocks, v).toBeGreaterThan(0); expect(w.of[v].BossEar1, v).toBeGreaterThan(0) } })
    and('不戴帽子的頭頂有髮片', (w) => { for (const v of MEN) if (WEAR[v].head !== 'cap') expect(w.of[v].BossHairTop, v).toBeGreaterThan(0) })
  })
  scenario('頭上的東西跟頭像一樣：帽子有一圈摺邊，頭巾是一條寬布帶，後面都打結', ({ then, and }) => {
    then('戴帽子的有帽子、摺邊和結', () => { for (const v of ['chef', 'chefF'] as const) { const p = pieces(v); for (const n of ['BossTenugui', 'BossTenuguiBand', 'BossKnot']) expect(p[n], `${v} ${n}`).toBeGreaterThan(0) } })
    and('綁頭巾的有布帶和結', () => { for (const v of ['server', 'stock', 'stockF'] as const) { const p = pieces(v); expect(p.BossTenugui).toBeUndefined(); for (const n of ['BossTenuguiBand', 'BossKnot']) expect(p[n], `${v} ${n}`).toBeGreaterThan(0) } })
  })
  scenario('每一撮的光澤照著頭髮貼圖的撮數，不會亮在兩撮中間的溝上', ({ then }) => {
    then('模型的貼圖畫幾撮，遊戲裡就照幾撮上光', () => {
      const read = (f: string, r: RegExp) => Number(readFileSync(join(process.cwd(), f), 'utf8').match(r)?.[1])
      const locks = read('blender/crewhair.py', /^LOCKS = (\d+)/m)
      expect(locks).toBeGreaterThan(0)
      expect(read('src/scene/people/StaffFigure.tsx', /const HAIR_LOCKS = (\d+)/)).toBe(locks)
    })
  })
  scenario('面數照低模的規定：一個人不超過兩千面', ({ then }) => {
    then('每一種都在兩千以內', () => { for (const v of [...WOMEN, ...MEN]) expect(Object.values(pieces(v)).reduce((a, b) => a + b, 0), v).toBeLessThan(2000) })
  })
})
