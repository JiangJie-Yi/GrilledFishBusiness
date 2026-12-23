// The grilled food as the model has it, for the scenarios about how it's laid on its plate (served-size, off-skewer; item 1831): read straight
// off public/models/grilledFish.glb, as the game's own code gets it.
import { join } from 'node:path'
import { DISHES } from '@/data/menu'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { chunkLabels, layOff, laidPoint, scaleRoom, type Chunk, type FoodMesh, type Laid } from '@/game/service/offSkewer'
import { LOOSE_DISHES, OFF_PLATE, platePlan } from '@/game/service/plateSize'
import { readGlb } from '../../scripts/served-shapes.mjs'

export const MODEL = join(__dirname, '../../public/models/grilledFish.glb')
const SHOP = DISHES.find((d) => d.id === 'grilledfish')!
export const ROAST = SHOP.roast!
/** everything on the menu that's grilled and lies on a plate */
export const GRILLED = SHOP.items.map((x) => x.id).filter((id) => ROAST.times[id] && !OFF_PLATE.has(id))
/** whether it comes off its stick in pieces */
export const inPieces = (id: string) => SERVED_SHAPES[id].chunks > 1

const glb = readGlb(MODEL)
/** a food's body as it lies on its plate, in its model's units (twice the bar's metres): x along it, y up, z toward its customer (its stick and
 * a tuber's foil left out) */
export function bodyOf(id: string): FoodMesh[] {
  const node = glb.doc.nodes.find((n: { name: string }) => n.name === id), flat = LOOSE_DISHES.has(id)
  return glb.doc.meshes[node.mesh].primitives.filter((p: { material: number }) => !/^(BambooSkewer|Foil|Wrapper)/.test(glb.doc.materials[p.material].name))
    .map((p: { attributes: { POSITION: number }; indices: number }) => {
      const at = glb.read(p.attributes.POSITION), pos = new Float32Array(at.length)
      for (let i = 0; i < at.length; i += 3) { pos[i] = at[i]; pos[i + 1] = flat ? at[i + 1] : -at[i + 2]; pos[i + 2] = flat ? at[i + 2] : at[i + 1] }
      return { pos, index: glb.read(p.indices) }
    })
}
/** its pieces off its stick, and which each of its meshes' points is in */
export function piecesOf(meshes: FoodMesh[]) {
  const { n, labels } = chunkLabels(meshes, [1, 0, 0]), chunks: Chunk[] = Array.from({ length: n }, () => ({ pts: [] as number[], tris: [] as number[] }))
  meshes.forEach(({ pos, index }, mi) => {
    for (let v = 0; v < pos.length / 3; v++) (chunks[labels[mi][v]].pts as number[]).push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2])
    for (let t = 0; t < index!.length; t++) { const v = index![t]; (chunks[labels[mi][index![t - (t % 3)]]].tris as number[]).push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]) }
  })
  return { labels, chunks }
}
/** those pieces laid out on the plate of someone who ordered nothing else, `own` how big the portion came: their own corners as they lie, each
 * triangle's nine numbers, in the bar's metres from the plate's middle (x to its customer's right, y up from under the lowest, z toward them) */
export function servedPieces(id: string, seed: string, own = 1): { laid: Laid; pieces: Float32Array[] } {
  const plan = platePlan([id]), spot = plan.spots[0], unit = 0.5 * plan.size * own, { chunks } = piecesOf(bodyOf(id))
  const laid = layOff(chunks, seed, scaleRoom(spot.room!, 1 / unit), { kind: id, own })!
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  const pieces = chunks.map(({ tris }, i) => {
    const out = new Float32Array(tris.length)
    for (let k = 0; k < tris.length; k += 3) {
      const p = laidPoint(laid, i, tris[k], tris[k + 1], tris[k + 2])
      for (let c = 0; c < 3; c++) { out[k + c] = p[c]; lo[c] = Math.min(lo[c], p[c]); hi[c] = Math.max(hi[c], p[c]) }
    }
    return out
  })
  // (the lot's middle at its place, as Roasting puts it: its room's middle, and how far from that it was laid)
  const x0 = spot.along + (laid.mid[0] - (lo[0] + hi[0]) / 2) * unit, z0 = -spot.across + (laid.mid[1] - (lo[2] + hi[2]) / 2) * unit
  for (const p of pieces) for (let k = 0; k < p.length; k += 3) { p[k] = p[k] * unit + x0; p[k + 1] = (p[k + 1] - lo[1]) * unit; p[k + 2] = p[k + 2] * unit + z0 }
  return { laid, pieces }
}
