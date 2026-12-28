import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { BODY_R, HANDS_R, ROOM, STAIR, STAIR_TOP, clearAt, onStair } from '@/game/staff/dormPlaces'
import { FIRST_DAY } from '@/game/world/clock'
import { NOOKS, roomSeason, shelfOf, type Nook } from '@/game/staff/dormThings'

const MODELS = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/models/')
/** 老闆戴著帽子最高，1.09 公尺（房間裡的公尺） */
const TALLEST = 1.09
type Node = { name?: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
type Doc = { nodes: Node[]; meshes: { primitives: { attributes: { POSITION: number }; indices: number }[] }[] }
/** 模型裡每個東西的三角形中心與各邊中點（房間座標），照它最上層的名字 */
function pointsOf(file: string): { name: string; x: number; y: number; z: number }[] {
  const { doc, read } = readGlb(MODELS + file) as { doc: Doc; read: (i: number) => Float32Array }, out: { name: string; x: number; y: number; z: number }[] = []
  const inner = new Set(doc.nodes.flatMap((n) => n.children ?? [])), root = doc.nodes.findIndex((n, i) => !inner.has(i) && (n.children?.length ?? 0) > 0)
  const walk = (i: number, at: number[], name: string) => {
    const n = doc.nodes[i], t = n.translation ?? [0, 0, 0], here = at.map((v, k) => v + t[k])
    if (n.rotation || n.scale) return
    if (n.mesh !== undefined) for (const p of doc.meshes[n.mesh].primitives) {
      const a = read(p.attributes.POSITION), idx = read(p.indices)
      for (let k = 0; k < idx.length; k += 3) {
        const c = [0, 1, 2].map((j) => [0, 1, 2].map((q) => a[idx[k + j] * 3 + q] + here[q]))
        for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
          const [x, y, z] = [0, 1, 2].map((q) => w.reduce((s, v, j) => s + v * c[j][q], 0))
          out.push({ name, x, y, z })
        }
      }
    }
    for (const c of n.children ?? []) walk(c, here, name || (doc.nodes[c].name ?? ''))
  }
  for (const c of doc.nodes[root].children!) walk(c, [0, 0, 0], doc.nodes[c].name ?? '')
  return out
}

feature('二樓的樓梯口（第 2031 項，店主：「紅空這節不要」）', () => {
  scenario('人走下樓梯，沒入樓板底下，從外面看不到腳', ({ given, when, then, and }) => {
    const w: { steps: { k: number; x: number; y: number; z: number }[]; shell: { lo: number[]; hi: number[] } } = { steps: [], shell: { lo: [9, 9, 9], hi: [-9, -9, -9] } }
    given('地板上的一個開口，樓板 20 公分厚，底下的梯道外面包著一層看不見、只會擋住東西的殼', () => {
      for (const p of pointsOf('dorm.glb')) if (p.name === 'DormWellShell') for (const [k, v] of [p.x, p.y, p.z].entries()) { w.shell.lo[k] = Math.min(w.shell.lo[k], v); w.shell.hi[k] = Math.max(w.shell.hi[k], v) }
      expect(w.shell.lo[0]).toBeLessThan(STAIR.x0)
      expect(w.shell.hi[0]).toBeGreaterThan(STAIR.x1)
    })
    when('一個人從樓梯口一階一階走下去', () => { for (let i = 0; i <= 400; i++) { const o = { x: 0, y: 0, z: 0 }; onStair(1 - i / 400, o); w.steps.push({ k: 1 - i / 400, ...o }) } })
    then('腳從地板開始，一路往下，沒有哪一步突然掉一大段', () => {
      expect(w.steps[0].x).toBeCloseTo(STAIR_TOP.x); expect(w.steps[0].z).toBeCloseTo(STAIR_TOP.z); expect(w.steps[0].y).toBeCloseTo(ROOM.floor)
      for (let i = 1; i < w.steps.length; i++) { const d = w.steps[i - 1].y - w.steps[i].y; expect(d).toBeGreaterThanOrEqual(-1e-6); expect(d).toBeLessThan(0.03) }
    })
    and('低過樓板的部分，手腳都在那層殼裡', () => {
      for (const s of w.steps) if (s.y < STAIR.slab) {
        expect(s.x - HANDS_R).toBeGreaterThan(w.shell.lo[0]); expect(s.x + HANDS_R).toBeLessThan(w.shell.hi[0])
        expect(s.z - BODY_R).toBeGreaterThan(w.shell.lo[2]); expect(s.z + BODY_R).toBeLessThan(w.shell.hi[2])
        expect(s.y).toBeGreaterThan(w.shell.lo[1])
      }
    })
    and('身體走到開口前緣以外時，頭頂已經低過地板，不會從地板冒出來', () => { for (const s of w.steps) if (s.z + BODY_R > STAIR.z1) expect(s.y + TALLEST).toBeLessThan(ROOM.floor) })
    and('走到底才算不見：那時整個人都在樓板底下', () => { expect(w.steps.at(-1)!.y + TALLEST).toBeLessThan(STAIR.slab) })
  })
})

feature('二樓的擺設站在哪裡，走路的人都知道（第 2031 項）', () => {
  scenario('站在地上的東西，繞路的地圖上都有', ({ given, then }) => {
    const w: { at: { name: string; x: number; y: number; z: number }[] } = { at: [] }
    given('三個模型裡離地 8 到 70 公分的每個面', () => {
      for (const f of ['dorm.glb', 'dormLife.glb', 'dormSafe.glb']) w.at.push(...pointsOf(f).filter((p) => p.y > ROOM.floor + 0.08 && p.y < ROOM.floor + 0.7))
      expect(w.at.length).toBeGreaterThan(1000)
    })
    then('沒有一個面在地圖說「這裡空著」的地方', () => {
      // （會動的門簾、陽台門、收在壁櫥的被子不算；手上拿的東西在模型裡放在原點。暖桌的被子垂到大家腿上，走路的人本來就離桌子 20 公分以上）
      const skip = /^(MvCurtain|DormBalconyDoor|DormZabuton|DormPrints|DormSet|Held|LifeMug|LifeVac|LifeTowel|LifePile|LifeWash|Dry|Life(?!Shelf|Rack|Console))/
      const bad = new Map<string, number>()
      for (const p of w.at) if (!skip.test(p.name)) { const d = clearAt(p.x, p.z); if (d > (p.name === 'DormKotatsu' ? BODY_R : 0.07)) bad.set(p.name, Math.max(bad.get(p.name) ?? 0, d)) }
      expect([...bad].map(([n, d]) => `${n} ${(d * 100).toFixed(0)} 公分`)).toEqual([])
    })
  })
})

feature('二樓照季節換擺設、每個人有自己的一格（第 2031 項）', () => {
  scenario('冬天有暖桌，夏天有電扇', ({ given, then, and }) => {
    const day = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(FIRST_DAY.year, FIRST_DAY.month - 1, FIRST_DAY.date)) / 86400000) + 1
    given(`遊戲從 ${FIRST_DAY.month} 月 ${FIRST_DAY.date} 日開始`, () => { expect(roomSeason(1)).toBe('cold') })
    then('十二月到三月是暖桌', () => { for (const [y, m] of [[2026, 12], [2027, 1], [2027, 2], [2027, 3]]) expect(roomSeason(day(y, m, 15))).toBe('cold') })
    and('六月到九月是電扇', () => { for (const m of [6, 7, 8, 9]) expect(roomSeason(day(2027, m, 15))).toBe('hot') })
    and('其他月份兩樣都收起來', () => { for (const m of [4, 5, 10, 11]) expect(roomSeason(day(2027, m, 15))).toBe('mild') })
  })
  scenario('每個人架上的東西照他的個性與職位，同一格不會疊兩樣', ({ given, then, and }) => {
    const w: { all: { id: string; has: Nook[] }[] } = { all: [] }
    given('幾個不同個性、職位的人', () => {
      const natures = ['cool', 'bold', 'sunny', 'gentle', 'shy', 'hasty', 'dreamy', 'sharp'] as const, roles = ['chef', 'sous', 'stock', 'server', 'cashier'] as const
      for (const nature of natures) for (const role of roles) for (const female of [false, true]) { const id = `${nature}-${role}-${female}`; w.all.push({ id, has: shelfOf({ id, role, female, nature }) }) }
    })
    then('每個位置最多一樣', () => {
      for (const { has } of w.all) for (const list of Object.values(NOOKS)) expect(has.filter((n) => (list as readonly string[]).includes(n)).length).toBeLessThanOrEqual(1)
    })
    and('都有書、架子上面也有一樣東西', () => { for (const { has } of w.all) { expect(has.some((n) => n.startsWith('Books'))).toBe(true); expect(has.some((n) => (NOOKS.topL as readonly string[]).includes(n))).toBe(true) } })
    and('同一個人每次看都一樣；不同個性的人不一樣', () => {
      expect(shelfOf({ id: 'a', role: 'chef', nature: 'cool' })).toEqual(shelfOf({ id: 'a', role: 'chef', nature: 'cool' }))
      expect(new Set(w.all.map((x) => x.has.join())).size).toBeGreaterThan(12)
    })
  })
})
