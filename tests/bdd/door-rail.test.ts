import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { BACK_DOOR } from '@/game/world/yard'
import { feature, scenario } from './bdd'

// (item 1968, the owner's 「圖5，滑輪統一改在地板，廁所也是，不用做的太明顯。」: his red box round the thick dark rail out over the wall past the staff's door)
// (item 2018, the owner's 「目前的拉門滑軌不太像」, a photo of a real head from under beside a shot of ours: one timber with grooves cut down it and a ridge left
// between them, the door in its groove; the strip with a brass line down it, broken off at its end, gone)
// The staff's door and the two toilets' as they're made (blender/wcdoor.py's wcDoor.glb) and as the shop stands them (dining/wc.tsx, dining/staffDoor.tsx),
// and the way in's (blender/genkandoor.py's genkanDoor.glb)

type Box = { min: number[]; max: number[] }
/** every named part's box in the model's own frame, by the group it's under */
function partsOf(file: string) {
  const b = readFileSync(file)
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {
    nodes: { name?: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }[]
    meshes: { primitives: { attributes: { POSITION: number } }[] }[]; accessors: { min: number[]; max: number[] }[] }
  const out = new Map<string, Map<string, Box>>()
  const walk = (i: number, group: string | null, at: number[]) => {
    const n = j.nodes[i], t = n.translation ?? [0, 0, 0], here = at.map((v, k) => v + t[k])
    if (n.rotation || n.scale || n.matrix) throw new Error(`${n.name} 有轉或縮，量不準`)
    const g = group ?? (n.children && n.mesh === undefined && n.name !== 'WcDoor' ? n.name ?? null : null)
    if (n.mesh !== undefined && g) {
      const box: Box = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }
      for (const p of j.meshes[n.mesh].primitives) {
        const a = j.accessors[p.attributes.POSITION]
        for (let k = 0; k < 3; k++) { box.min[k] = Math.min(box.min[k], a.min[k] + here[k]); box.max[k] = Math.max(box.max[k], a.max[k] + here[k]) }
      }
      if (!out.has(g)) out.set(g, new Map())
      out.get(g)!.set(n.name!, box)
    }
    for (const c of n.children ?? []) walk(c, g, here)
  }
  const kids = new Set(j.nodes.flatMap((n) => n.children ?? []))
  j.nodes.forEach((_, i) => { if (!kids.has(i)) walk(i, null, [0, 0, 0]) })
  return out
}
/** a mesh's corners in the model's own frame */
function cornersOf(file: string, name: string) {
  const b = readFileSync(file), n = b.readUInt32LE(12)
  const j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')) as {
    nodes: { name?: string; mesh?: number; translation?: number[] }[]; meshes: { primitives: { attributes: { POSITION: number } }[] }[]
    accessors: { bufferView: number; byteOffset?: number; count: number }[]; bufferViews: { byteOffset?: number; byteStride?: number }[] }
  const node = j.nodes.find((q) => q.name === name && q.mesh !== undefined)
  if (!node) throw new Error(`沒有 ${name}`)
  const t = node.translation ?? [0, 0, 0]
  return j.meshes[node.mesh!].primitives.flatMap((p) => {
    const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], at = 28 + n + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? 12
    return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map((k) => b.readFloatLE(at + i * step + k * 4) + t[k]))
  })
}
/** the grooves cut in a timber: its corners at `floor` (up), taken in pairs across it (`axis`), from the outermost in */
function groovesAt(corners: number[][], floor: number, axis: number) {
  const xs = [...new Set(corners.filter((c) => Math.abs(c[1] - floor) < 2e-4).map((c) => c[axis].toFixed(4)))].map(Number).sort((p, q) => p - q)
  return Array.from({ length: xs.length / 2 }, (_, i) => [xs[2 * i], xs[2 * i + 1]])
}
const all = (m: Map<string, Box>, axis: number) => [Math.min(...[...m.values()].map((b) => b.min[axis])), Math.max(...[...m.values()].map((b) => b.max[axis]))]
const read = (f: string, r: RegExp) => Number(readFileSync(f, 'utf8').match(r)?.[1])
const WC = 'src/shops/grill/dining/wc.tsx', STAFF = 'src/shops/grill/dining/staffDoor.tsx'
/** the boards' top in the doorway's frame (guestbar/floors' FloorPiece) */
const BOARDS = 0.004

feature('拉門走木料裡刻出來的溝（第 1968、2018 項）', () => {
  scenario('員工門、男女廁的門走在敷居與鴨居的溝裡', ({ given, then, and, but }) => {
    given('做好的門、門框、敷居與鴨居，和店裡擺門的地方', (w) => {
      const file = 'public/models/wcDoor.glb'
      w.parts = partsOf(file)
      w.out = read(WC, /DOOR_OUT = ([\d.]+)/); w.lift = read(WC, /DOOR_LIFT = ([\d.]+)/)
      const staff = read(STAFF, /STAFF_SLIDE = ([\d.]+)/), wc = read(WC, /PANEL_SLIDE = ([\d.]+)/)
      w.doors = [['員工門', 'StaffDoorPanel', 'StaffDoorRail', staff, 1], ['女廁的門', 'WcDoorPanel', 'WcDoorRail', wc, 1], ['男廁的門', 'WcDoorPanel', 'WcDoorRailM', wc, -1]]
      for (const [, p, r] of w.doors) { expect(w.parts.get(p), p).toBeTruthy(); for (const n of ['Sill', 'Head', 'End']) expect(w.parts.get(r).get(r + n), r + n).toBeTruthy() }
      w.box = (r: string, n: string): Box => w.parts.get(r).get(r + n)
      w.cut = (r: string, n: string) => {
        const c = cornersOf(file, r + n), ys = c.map((q) => q[1]), y = n === 'Sill' ? [...new Set(ys.map((v) => v.toFixed(4)))].map(Number).sort((p, q) => p - q)[1] : w.box(r, n).min[1] + 0.018
        return { floor: y, grooves: groovesAt(c, y, 0) }
      }
    })
    then('敷居與鴨居各刻兩道溝，中間留一條細細的脊', (w) => {
      for (const [who, , rail] of w.doors) for (const n of ['Sill', 'Head']) {
        const { grooves } = w.cut(rail, n)
        expect(grooves, `${who} ${n}`).toHaveLength(2)
        const ridge = grooves[1][0] - grooves[0][1]
        expect(ridge, `${who} ${n} 的脊`).toBeGreaterThan(0.005); expect(ridge, `${who} ${n} 的脊`).toBeLessThan(0.014)
      }
    })
    and('敷居嵌在地板裡，只高出幾公釐，溝底不會被地板蓋過', (w) => {
      for (const [who, , rail] of w.doors) {
        const b = w.box(rail, 'Sill') as Box, over = b.max[1] - BOARDS
        expect(over, who).toBeGreaterThan(0.004); expect(over, who).toBeLessThan(0.01); expect(b.min[1], who).toBeLessThan(BOARDS)
        expect(w.cut(rail, 'Sill').floor - BOARDS, `${who} 溝底`).toBeGreaterThan(0.001)
      }
    })
    and('門的下緣在敷居的溝裡，上緣插進鴨居的溝裡，四面都不碰', (w) => {
      for (const [who, panel, rail] of w.doors) {
        const p = w.parts.get(panel) as Map<string, Box>, foot = w.lift + all(p, 1)[0], top = w.lift + all(p, 1)[1], [x0, x1] = all(new Map([...p].filter(([n]) => /Stile/.test(n))), 0).map((x) => x - w.out)
        const sill = w.cut(rail, 'Sill'), head = w.cut(rail, 'Head')
        expect(w.box(rail, 'Sill').max[1] - foot, `${who} 下緣在溝裡`).toBeGreaterThan(0.003); expect(foot - sill.floor, `${who} 不碰溝底`).toBeGreaterThan(0.0005)
        expect(top - w.box(rail, 'Head').min[1], `${who} 上緣插進去`).toBeGreaterThan(0.01); expect(head.floor - top, `${who} 不碰溝頂`).toBeGreaterThan(0.002)
        for (const { grooves } of [sill, head]) { expect(x0 - grooves[0][0], `${who} 前面`).toBeGreaterThan(0.001); expect(grooves[0][1] - x1, `${who} 後面`).toBeGreaterThan(0.001); expect(grooves[0][1] - grooves[0][0] - (x1 - x0), `${who} 溝剛好容得下`).toBeLessThan(0.006) }
      }
    })
    and('敷居跟門走的路一樣長，盡頭收在一塊橫木裡，不會突然斷掉', (w) => {
      for (const [who, panel, rail, slide, way] of w.doors) {
        const half = all(w.parts.get(panel), 2)[1], sill = w.box(rail, 'Sill') as Box, end = w.box(rail, 'End') as Box
        // (taken the way the door slides)
        const near = (b: Box) => Math.min(b.min[2] * way, b.max[2] * way), far = (b: Box) => Math.max(b.min[2] * way, b.max[2] * way)
        expect(near(end) - (slide + half), `${who} 拉到底離橫木`).toBeGreaterThan(0.002); expect(near(end) - (slide + half), `${who} 拉到底離橫木`).toBeLessThan(0.01)
        expect(far(sill), who).toBeGreaterThan(near(end) + 0.004); expect(far(sill), who).toBeLessThan(far(end)); expect(near(sill), `${who} 關著也在溝裡`).toBeLessThan(-half)
        expect(end.max[1], who).toBeGreaterThan(sill.max[1] + 0.002); expect(end.max[1] - BOARDS, `${who} 橫木不突出`).toBeLessThan(0.02); expect(end.min[0], who).toBeLessThan(sill.min[0] - 0.001)
      }
    })
    and('鴨居過了門洞再多一小段就收，拉到底時門的上緣還有兩成以上在溝裡', (w) => {
      for (const [who, panel, rail, slide, way] of w.doors) {
        const half = all(w.parts.get(panel), 2)[1], head = w.box(rail, 'Head') as Box, far = Math.max(head.min[2] * way, head.max[2] * way)
        // (the owner's red box (item 1968), the bar over the wall past the staff's door; and the koi print by the men's, 0.60 on from its middle)
        expect(far, who).toBeLessThan(0.59); expect((far - (slide - half)) / (2 * half), who).toBeGreaterThan(0.2)
      }
    })
    and('員工門關著時抵著一根柱子；兩間廁所的敷居、鴨居在中間接成一根', (w) => {
      const post = w.box('StaffDoorRail', 'Post') as Box, half = all(w.parts.get('StaffDoorPanel'), 2)[1]
      expect(-half - post.max[2]).toBeGreaterThan(0.002); expect(-half - post.max[2]).toBeLessThan(0.01); expect(post.max[1]).toBeGreaterThan((w.box('StaffDoorRail', 'Head') as Box).max[1])
      // (their middles 0.94 apart: DiningRoom's WC_W / 2 + 0.06 each side)
      for (const n of ['Sill', 'Head']) { const gap = 0.94 + (w.box('WcDoorRail', n) as Box).min[2] - (w.box('WcDoorRailM', n) as Box).max[2]; expect(gap, n).toBeGreaterThan(0); expect(gap, n).toBeLessThan(0.002) }
    })
    but('不突出一大塊：離牆不到 12 公分，門背面不碰門框的柱子', (w) => {
      const posts = [...(w.parts.get('WcDoorFrame') as Map<string, Box>)].map(([, b]) => b)
      for (const [who, panel, rail] of w.doors) {
        expect(all(w.parts.get(rail), 0)[0], who).toBeGreaterThan(-0.12); expect(w.box(rail, 'Head').max[1] - w.box(rail, 'Head').min[1], `${who} 鴨居的高`).toBeLessThan(0.05)
        const back = all(w.parts.get(panel), 0)[1] - w.out
        for (const q of posts) expect(q.min[0] - back, `${who} 離柱子`).toBeGreaterThan(0.004)
      }
    })
  })
  scenario('後門走在敷居與鴨居的溝裡，門檻跨過去的高度跟原來一樣', ({ given, then, and }) => {
    given('做好的後門，和店裡擺它的地方', (w) => {
      const file = 'public/models/backyard.glb', src = readFileSync('src/shops/grill/guestbar/backyard.tsx', 'utf8').match(/RAIL = \{ y: ([\d.]+), out: ([\d.]+) \}/)!
      w.y = Number(src[1]); w.z = -Number(src[2]); w.slide = BACK_DOOR.clear + BACK_DOOR.post
      w.frame = cornersOf(file, 'BackDoorFrame'); w.leaf = cornersOf(file, 'BackDoorLeaf').map(([x, y, z]) => [x, y + w.y, z + w.z])
      w.foot = Math.min(...w.leaf.map((c: number[]) => c[1])); w.top = Math.max(...w.leaf.map((c: number[]) => c[1]))
      w.sill = groovesAt(w.frame, w.foot - 0.0015, 2); w.head = groovesAt(w.frame, w.top + 0.003, 2)
      w.at = (y: number) => w.frame.filter((c: number[]) => Math.abs(c[1] - y) < 2e-4 && c[2] < -0.03)
    })
    then('敷居與鴨居各刻兩道溝，中間留一條細細的脊', (w) => { for (const g of [w.sill, w.head]) { expect(g).toHaveLength(2); expect(g[1][0] - g[0][1]).toBeGreaterThan(0.005); expect(g[1][0] - g[0][1]).toBeLessThan(0.014) } })
    and('門走裡面那道，不碰溝邊', (w) => {
      const wood = w.leaf.filter((c: number[]) => c[1] < 0.007 || c[1] > BACK_DOOR.head).map((c: number[]) => c[2])
      for (const g of [w.sill[1], w.head[1]]) { expect(Math.min(...wood) - g[0]).toBeGreaterThan(0.001); expect(g[1] - Math.max(...wood)).toBeGreaterThan(0.001) }
      expect(w.top - BACK_DOOR.head).toBeGreaterThan(0.01)
    })
    and('鴨居過了門洞再多一小段就收，敷居跟門走的路一樣長', (w) => {
      const half = Math.max(...w.leaf.map((c: number[]) => c[0])), far = Math.max(...w.at(w.top + 0.003).map((c: number[]) => c[0]))
      expect(far).toBeLessThan(BACK_DOOR.clear / 2 + BACK_DOOR.post + 0.12); expect((far - (w.slide - half)) / (2 * half)).toBeGreaterThan(0.2)
      expect(Math.max(...w.at(w.foot - 0.0015).map((c: number[]) => c[0]))).toBeGreaterThan(w.slide + half)
    })
    and('雨遮的斜撐撐在鴨居的正面，門走的路上沒有東西擋著', (w) => {
      expect(w.frame.filter((c: number[]) => c[1] > 0.02 && c[1] < BACK_DOOR.head - 0.002 && c[2] < -0.0325)).toEqual([])
    })
    and('門洞裡最高還是 1.2 公分的門檻', (w) => {
      const way = w.frame.filter((c: number[]) => Math.abs(c[0]) < BACK_DOOR.clear / 2 + 1e-4 && c[1] < 0.3).map((c: number[]) => c[1])
      expect(Math.max(...way)).toBeCloseTo(0.012, 4)
    })
  })
  scenario('大門的兩扇各走一道溝', ({ given, then, and }) => {
    given('做好的大門', (w) => {
      const file = 'public/models/genkanDoor.glb'
      w.frame = cornersOf(file, 'GenkanDoorFrame'); w.leaves = ['GenkanDoorN', 'GenkanDoorS'].map((n) => cornersOf(file, n))
      // (the sill's and the lintel's grooves: a millimetre under the leaves' feet, 3 over their tops)
      const y = w.leaves[0].map((c: number[]) => c[1])
      w.foot = Math.min(...y); w.top = Math.max(...y)
      w.sill = groovesAt(w.frame, w.foot - 0.001, 2); w.head = groovesAt(w.frame, w.top + 0.00325, 2)
    })
    then('敷居與鴨居都是兩道真的溝', (w) => { expect(w.sill).toHaveLength(2); expect(w.head).toHaveLength(2); expect(w.sill[1][0] - w.sill[0][1]).toBeGreaterThan(0.003) })
    and('裡面那扇走裡面那道，外面那扇走外面那道，不碰溝邊', (w) => {
      for (const [i, k] of [[1, 0], [0, 1]]) {
        // (its wood down in the groove: the corners at its foot)
        const z = w.leaves[i].filter((c: number[]) => c[1] < w.foot + 1e-4).map((c: number[]) => c[2])
        for (const g of [w.sill[k], w.head[k]]) { expect(Math.min(...z) - g[0]).toBeGreaterThan(0.0005); expect(g[1] - Math.max(...z)).toBeGreaterThan(0.0005) }
      }
    })
  })
})
