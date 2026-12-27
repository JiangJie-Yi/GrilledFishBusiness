import fs from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FOLIAGE, ROW } from '@/scene/props/foliage'
import { TUFTS, TUFT_FOOT, TUFT_KINDS, TUFT_SIZE, grassGeometry } from '@/shops/grill/guestbar/grass'

/** (item 2006) a model's meshes: the name, its material's, whether that's seen through, its triangles, whether its points have colours */
type Part = { name: string; material: string; cut: boolean; faces: number; coloured: boolean }
function partsOf(file: string): Part[] {
  const b = fs.readFileSync(`public/models/${file}.glb`)
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  return (j.nodes as { name: string; mesh?: number }[]).filter((n) => n.mesh !== undefined).flatMap((n) => j.meshes[n.mesh!].primitives.map((p: { material: number; indices: number; attributes: Record<string, number> }) => ({
    name: n.name, material: j.materials[p.material].name, cut: !!j.materials[p.material].alphaMode, faces: j.accessors[p.indices].count / 3, coloured: 'COLOR_0' in p.attributes })))
}
/** each plant: its model's file, its leaves' node, how many faces of them at the most */
const PLANTS: [string, string, string, number][] = [
  ['門口的南天竹', 'backyard', 'GardenNandina', 1000], ['門口的綠竹', 'bamboo', 'BambooLeaves', 850], ['店裡的竹盆栽', 'bambooPot', 'BambooLeaves', 400],
  ['柳樹', 'willow', 'WillowLeaves', 1300], ['招財樹', 'tillDesk', 'TreeLeaves', 400], ['神棚的榊與小菊', 'shrineVase', 'VaseCards', 550],
  ['神棚的白金菊', 'shrineVase0', 'VaseCards', 1000], ['神棚的紅粉花', 'shrineVase1', 'VaseCards', 1000], ['男廁的苔玉', 'wcDecor', 'KokedamaFern', 160], ['女廁的山茶', 'wcDecor', 'CamelliaBloom', 130],
]

feature('葉子、花、草都是同一種做法（店主 12-27，第 2006 項）', () => {
  scenario('每一種盆栽的葉子都是一片一片的實際葉片，用同一份材質', ({ given, then, and }) => {
    given('門口、後院、店裡、神棚、廁所的每一種植物', (w) => { w.plants = PLANTS.map(([zh, file, node, most]) => ({ zh, most, part: partsOf(file).find((p) => p.name === node), all: partsOf(file) })) })
    then('每一種的葉子都是共用的葉子材質，顏色寫在葉片上', (w) => { for (const p of w.plants) expect([p.zh, p.part?.material, p.part?.coloured]).toEqual([p.zh, 'Foliage', true]) })
    and('沒有一種是把圖貼在薄片上、挖洞做出來的', (w) => { for (const p of w.plants) expect([p.zh, p.part?.cut]).toEqual([p.zh, false]) })
    and('面數不超過說好的', (w) => { for (const p of w.plants) expect(p.part!.faces, p.zh).toBeLessThanOrEqual(p.most) })
  })
  scenario('地上的草一根一根', ({ given, then, and }) => {
    given('四種草，每種兩叢', (w) => { w.tufts = TUFTS; expect(TUFTS.length).toBe(TUFT_KINDS) })
    then('每一叢 9～20 面', (w) => { for (const kind of w.tufts) for (const t of kind) { expect(t.pos.length / 9).toBeGreaterThanOrEqual(9); expect(t.pos.length / 9).toBeLessThanOrEqual(20) } })
    and('草根都在那一叢的腳裡（給貓放盤子時讓得開）', (w) => {
      w.tufts.forEach((kind: typeof TUFTS[number], k: number) => { for (const t of kind) for (let i = 0; i < t.pos.length; i += 3) if (t.pos[i + 1] < 1e-6) expect(Math.hypot(t.pos[i], t.pos[i + 2])).toBeLessThanOrEqual(TUFT_SIZE[k][0] * TUFT_FOOT + 0.005) })
    })
    and('不比那種草該有的高', (w) => { w.tufts.forEach((kind: typeof TUFTS[number], k: number) => { for (const t of kind) for (let i = 1; i < t.pos.length; i += 3) expect(t.pos[i]).toBeLessThanOrEqual(TUFT_SIZE[k][1] * 1.06) }) })
  })
  scenario('同一叢草放到地上，還是在店主看過的位置', ({ given, when, then, and }) => {
    given('一叢放在 (2, 3)、放大 1.2 倍的狗尾草', (w) => { w.g = grassGeometry([[2, 3, 0.7, 1.2, 3]], -0.46, [['#fff'], ['#fff'], ['#fff'], ['#fff']]) })
    when('量它的範圍', (w) => { w.g.computeBoundingBox() })
    then('腳在地面上、中間在那裡', (w) => { const b = w.g.boundingBox; expect(b.min.y).toBeCloseTo(-0.46, 5); expect(Math.abs((b.min.x + b.max.x) / 2 - 2)).toBeLessThan(0.05); expect(Math.abs((b.min.z + b.max.z) / 2 - 3)).toBeLessThan(0.05) })
    and('用的是那份共用的材質，兩面都畫、不挖洞', () => { expect(FOLIAGE.alphaTest).toBe(0); expect(FOLIAGE.vertexColors).toBe(true); expect(Object.keys(ROW)).toHaveLength(4) })
  })
})
