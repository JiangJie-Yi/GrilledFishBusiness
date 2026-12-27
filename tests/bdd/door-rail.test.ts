import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'

// (item 1968, the owner's 「圖5，滑輪統一改在地板，廁所也是，不用做的太明顯。」: his red box round the thick dark rail out over the wall past the staff's door)
// The staff's door and the two toilets' as they're made (blender/wcdoor.py's wcDoor.glb) and as the shop stands them (dining/wc.tsx, dining/staffDoor.tsx)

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
const all = (m: Map<string, Box>, axis: number) => [Math.min(...[...m.values()].map((b) => b.min[axis])), Math.max(...[...m.values()].map((b) => b.max[axis]))]
const read = (f: string, r: RegExp) => Number(readFileSync(f, 'utf8').match(r)?.[1])
const WC = 'src/shops/grill/dining/wc.tsx', STAFF = 'src/shops/grill/dining/staffDoor.tsx'
/** the boards' top in the doorway's frame (guestbar/floors' FloorPiece) */
const BOARDS = 0.004

feature('拉門走地上的軌（第 1968 項）', () => {
  scenario('三扇門都站在地上的軌上，門上方沒有橫木', ({ given, then, and }) => {
    given('做好的門、框、軌，和店裡擺門的地方', (w) => {
      w.parts = partsOf('public/models/wcDoor.glb')
      w.out = read(WC, /DOOR_OUT = ([\d.]+)/); w.lift = read(WC, /DOOR_LIFT = ([\d.]+)/)
      w.doors = [['員工門', 'StaffDoorPanel', 'StaffDoorRail', read(STAFF, /STAFF_SLIDE = ([\d.]+)/)], ['廁所門', 'WcDoorPanel', 'WcDoorRail', read(WC, /PANEL_SLIDE = ([\d.]+)/)]]
      for (const [, p, r] of w.doors) { expect(w.parts.get(p), p).toBeTruthy(); expect(w.parts.get(r), r).toBeTruthy() }
    })
    then('軌只在地上：高出木地板不到半公分，只有盡頭的擋塊高兩公分', (w) => {
      for (const [who, , rail] of w.doors) for (const [name, b] of w.parts.get(rail) as Map<string, Box>) {
        expect(b.max[1] - BOARDS, `${who} ${name}`).toBeLessThan(name.endsWith('Stop') ? 0.021 : 0.005)
        // (nothing hanging over the boards: the strip let into them, the brass into the strip)
        expect(b.min[1], `${who} ${name}`).toBeLessThanOrEqual(BOARDS + 0.0015)
      }
    })
    and('門底的兩個輪子踩在黃銅軌上，門板離軌不碰', (w) => {
      for (const [who, panel, rail] of w.doors) {
        const p = w.parts.get(panel) as Map<string, Box>, wheels = [...p].filter(([n]) => /Wheel/.test(n)).map(([, b]) => b)
        const brass = [...(w.parts.get(rail) as Map<string, Box>)].find(([n]) => n.endsWith('Rail'))![1]
        expect(wheels, who).toHaveLength(2)
        for (const b of wheels) {
          const foot = w.lift + b.min[1]
          expect(foot, `${who} 輪子底`).toBeLessThan(brass.max[1]); expect(foot, `${who} 輪子底`).toBeGreaterThan(brass.max[1] - 0.003)
          expect((b.min[0] + b.max[0]) / 2 - w.out, `${who} 輪子在軌的正中間`).toBeCloseTo((brass.min[0] + brass.max[0]) / 2, 3)
          // (only a little of it to be seen under the door: 不用做的太明顯)
          expect(-b.min[1], `${who} 輪子露出來`).toBeLessThan(0.007)
        }
        const leaf = Math.min(...[...p].filter(([n]) => !/Wheel/.test(n)).map(([, b]) => b.min[1]))
        expect(w.lift + leaf - brass.max[1], `${who} 門板底`).toBeGreaterThan(0.002)
      }
    })
    and('門的上緣走在門楣底下的淺溝裡，不碰溝頂，也不露縫', (w) => {
      const head = (w.parts.get('WcDoorFrame') as Map<string, Box>).get('WcHead')!
      for (const [who, panel] of w.doors) {
        const p = w.parts.get(panel) as Map<string, Box>, top = w.lift + all(p, 1)[1], [x0, x1] = all(p, 0).map((x) => x - w.out)
        expect(top - head.min[1], `${who} 伸進溝裡`).toBeGreaterThan(0.003); expect(top - head.min[1], `${who} 不碰溝頂`).toBeLessThan(0.0075)
        // (the head out over the panel's two faces)
        expect(head.min[0], who).toBeLessThan(x0 - 0.005); expect(head.max[0], who).toBeGreaterThan(x1)
      }
    })
    and('門拉開沿著牆滑：背面不碰門框的柱子，拉到底還在軌上', (w) => {
      const posts = [...(w.parts.get('WcDoorFrame') as Map<string, Box>)].filter(([n]) => /Post/.test(n)).map(([, b]) => b)
      for (const [who, panel, rail, slide] of w.doors) {
        const p = w.parts.get(panel) as Map<string, Box>, back = all(p, 0)[1] - w.out, half = all(p, 2)[1]
        for (const q of posts) expect(q.min[0] - back, `${who} 離柱子`).toBeGreaterThan(0.004)
        const r = w.parts.get(rail) as Map<string, Box>, stop = [...r].find(([n]) => n.endsWith('Stop'))![1]
        expect(stop.min[2] - (slide + half), `${who} 離擋塊`).toBeGreaterThan(0.001); expect(stop.min[2] - (slide + half), `${who} 離擋塊`).toBeLessThan(0.02)
        expect(all(r, 2)[0], `${who} 關著也在軌上`).toBeLessThan(-half + 0.02)
      }
    })
  })
})
