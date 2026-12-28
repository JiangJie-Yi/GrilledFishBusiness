import * as THREE from 'three'
import { type Counter } from '@/shops/grill/bar'

/** the pieces standing against the first counter's wall, behind its aisle: the waiting benches, the helmet's stand and the helmet on it; and
 * the cats' stand by the door with its cats (item 387: moved along the wall into the aisle (the owner's, item 96), the cat at its front
 * 0.42 from the stools' backs, those going by walked into it: aisleSqueeze) */
// (item 1462: and on along that side, the genkan's shoe cupboard and the bamboo out by the door: stepped aside and stood so, those in the genkan were up to 0.2 into the cupboard)
// (item 2025: and the sake stand's cabinet under the shrine)
const WALL_PIECES = ['bench', 'bench2', 'sakecabinet', 'kabutostand', 'kabuto', 'doorcats', 'owncat', 'koban', 'doorcat0', 'doorcat1', 'doorcat2', 'doorcat3', 'shoecab', 'doorbamboo']
/** one this far in behind a piece's front, by their own way, isn't before it (it's been moved by hand to the way's other side) */
export const WALL_PAST = 0.3
/** (item 1494) the pieces kept clear of all of one stepped aside by them, not only of their body: how far out from their middle the furthest of them comes (`reach`, the
 * bar's measure), their hands hanging at their sides as they stand (0.32 to 0.35), the head leant forward as they walk (to 0.34), a child's school bag (to 0.30). By the
 * shoe cupboard (and the flowers on it, in its group) people stand side on and back to it, in line for the till, waiting for the step, stepping aside for one at a cubby,
 * and there's room across the genkan for it: kept a body's width off it, those pushed over to it put their hands into it and its cubbies to 0.11 (their doors, 0.07),
 * their backs and bags to 0.11 (a cubby's door, 0.18), their heads into the flowers to 0.14 (tests/e2e/_reach1494.mjs, four runs). By the benches and the cats' stand
 * the stools' backs are 0.52 across from them: room for a body and no more */
const WALL_REACH: Record<string, number> = { shoecab: 0.35 }
const WALL_V = new THREE.Vector3(), WALL_INV = new THREE.Matrix4()
/** (and where they stood when last measured, `sig`; when that was, `full`; when those not found were last looked for, `looked`) */
// (item 1646: each with its piece's id, the owner's way through the genkan kept off the shoe cupboard alone; and how high up their pieces are
// measured, `top`, in the frame's y: a body's shoulders if not given, his under the cupboard's top, which is over his belly)
export type WallKeep = { at: number; boxes: { a0: number; a1: number; front: number; reach?: number; id?: string }[]; roots: Map<string, THREE.Object3D>; sig: number; full: number; looked: number; top?: number }
/** (item 1494) how far past a piece's ends what reaches further than a body is kept off it too: a hand's or a bag's breadth at their side (past that, their body's half,
 * round its corner, as by any of them: kept so a body's half past its ends, those coming in at the door or up to the genkan's step had no room to step its way there) */
const REACH_PAST = 0.1
/** (item 1494) one let up to it with only their body kept off it, their hands drawn in before them (stepAside's squeeze, stepping aside its way): its shoulders and
 * sleeves, 0.22 to 0.23 from their middle (stood side on by the shoe cupboard: tests/e2e/_reach1494.mjs), and a centimetre; their head, the widest of them (0.27 to 0.28),
 * is over the cupboard's top, but for its flowers: let up to 0.23 off its face, a head went 0.04 into the plum's card (pushed up to it before: 0.22 to 0.24, a head in
 * them 15 frames in 86; 0.24 to 0.26, 1 in 73; 0.26 to 0.28, none in 84) */
const SQUEEZE_HALF = 0.24
/** (item 1494) how far one's let up to a piece by the wall with only their body kept off it, as stepAside has it (its squeeze, 0 to 1): side on to it only, stood or
 * going along it, at most SIDE_ON of their pace toward it (`lay`: the counter's, from its wall out; going: over 0.12 a second, stepAside's STOOD). Their hands drawn in
 * before them come out toward it as far as they face it: one going out from the till to the door past the shoe cupboard's end, half facing it, let up to it put their
 * hands 5 cm into its cubbies */
const SIDE_ON = 0.2
export const squeezeOf = (lay: { x: number; z: number }, f: { vx?: number; vz?: number; v?: number }, squeeze = 0) =>
  squeeze > 0 && (f.v ?? 0) > 0.12 && -((f.vx ?? 0) * lay.x + (f.vz ?? 0) * lay.z) > SIDE_ON * (f.v ?? 0) ? 0 : squeeze
/** (item 1494) how far from a piece's front (lay, toward the aisle) the middle of one `half` across is kept, stepped aside by it or walking by it drawn in: just short of
 * touching it, 2 cm; their body's half width, or all of them by those that reach further (WALL_REACH), along it (`al`, the counter's) from REACH_PAST before its one end
 * to as far past its other; and as far as they're let up to it with their hands drawn in (`squeeze`, 0 to 1: eased as their hands are), only their body */
export function wallClear(b: WallKeep['boxes'][number], half: number, al = (b.a0 + b.a1) / 2, squeeze = 0) {
  const reach = b.reach ?? 0
  if (reach <= half || al < b.a0 - REACH_PAST || al > b.a1 + REACH_PAST) return b.front + half + 0.02
  const s = Math.min(1, Math.max(0, squeeze)), k = s * s * (3 - 2 * s), body = Math.min(reach, Math.max(half, SQUEEZE_HALF))
  return b.front + reach - (reach - body) * k + 0.02
}
/**
 * Each of WALL_PIECES' footprints in the first counter's frame (item 193), from its own meshes' vertices between the floor and a body's
 * shoulders: along the counter from its middle (`a0` to `a1`), and how far toward the aisle its front comes (`front`, lay). Measured now and
 * then, not laid down here, so it follows a piece moved by hand.
 */
export function measureWall(scene: THREE.Object3D, frame: THREE.Object3D, c: { at: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3 }, keep: WallKeep) {
  // (measured again only when one of them has moved (by hand in edit mode, the benches put back as the shop shuts), or a minute on (item 374:
  // every 3 s it was, its sums over thousands of vertices each time, run too seldom to be made quick: a number made for each, some 23 MB of
  // garbage every 30 s); and those not in the shop looked for at most every 10 s, a walk through the whole scene for each)
  const now = performance.now(), look = now - keep.looked > 10000
  if (look) keep.looked = now
  let sig = 0
  for (const id of WALL_PIECES) {
    let root = keep.roots.get(id)
    if ((!root || !root.parent) && look) {
      let found: THREE.Object3D | undefined
      scene.traverse((o) => { if (!found && o.userData?.editId === id) found = o })
      if (found) keep.roots.set(id, (root = found))
    }
    if (!root || !root.parent) continue
    const e = root.matrixWorld.elements
    sig = (Math.imul(sig, 31) + id.length) | 0
    for (let k = 0; k < 16; k++) sig = (Math.imul(sig, 31) + Math.round(e[k] * 1e4)) | 0
  }
  if (sig === keep.sig && now - keep.full < 60000) return
  keep.sig = sig; keep.full = now
  keep.boxes.length = 0
  WALL_INV.copy(frame.matrixWorld).invert()
  const top = keep.top ?? 0.75
  for (const id of WALL_PIECES) {
    const root = keep.roots.get(id)
    if (!root || !root.parent) continue
    let a0 = Infinity, a1 = -Infinity, front = -Infinity
    root.traverse((o) => {
      const m = o as THREE.Mesh
      const pos = m.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh ? m.geometry?.attributes.position : undefined
      // (item 1463: nor a door as it swings (the shoe cupboard's, measured shut in its copy of them all: genkan): one caught open, all were kept
      // out past where it stood open for a minute)
      if (!pos || !m.visible || m.userData?.editHandle || m.userData?.swings) return
      // (a big one sampled: its outline's there in every few thousandth vertex)
      const stride = Math.max(1, Math.floor(pos.count / 3000))
      for (let i = 0; i < pos.count; i += stride) {
        WALL_V.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(WALL_INV)
        if (WALL_V.y < 0.02 || WALL_V.y > top) continue
        const dx = WALL_V.x - c.at.x, dz = WALL_V.z - c.at.z
        const al = dx * c.along.x + dz * c.along.z, ly = dx * c.lay.x + dz * c.lay.z
        if (al < a0) a0 = al
        if (al > a1) a1 = al
        if (ly > front) front = ly
      }
    })
    if (front > -Infinity) keep.boxes.push({ a0, a1, front, reach: WALL_REACH[id] ?? 0, id })
  }
}
/** a server's half width (their round body; their hands hanging out past it as they walk): the bar's measure */
export const SERVER_HALF = 0.22
/** how far along the counter from a customer's middle a server stands beside them, at the least and the most (item 591: besideAlong) */
export const BESIDE_LEAST = 0.24, BESIDE_MOST = 0.45
/** ... and how far in from the aisle's line toward the stools' (0..1) */
export const BESIDE_IN = 0.25
/** (item 2023) where one stands to bow to a customer kept waiting: as far in (0..1), and as far along from the customer's middle. Bent to thirty degrees their head comes 0.2 forward: from beside
 * them (0.52 off their middle) it was 0.15 into the customer's side; from here (0.70) it's 4 cm clear of them, and of the next one along */
export const BOW_IN = 0.04, BOW_ALONG = 0.52
/** how far along the aisle one comes in toward the counter before what stands out from its wall, and goes back out after it */
const SQUEEZE_RAMP = 0.35
type Squeeze = { a0: number; a1: number; lay: number }
/**
 * (item 387, the owner's 「有個致命的問題動作都會深陷進模型去」) the stretches of the first counter's aisle where what stands against its wall
 * comes out into the way of those walking it (`half` across, keeping to its line `line`, the lay from the counter's middle, + toward it):
 * there they keep in toward the counter, just clear of its front if there's room; if there isn't, half way between it and the stools'
 * backs (`stools`): by the cats' stand there's 0.42 between them, a server's round body 0.44 across, and kept to the aisle's line they went
 * 0.14 to 0.2 into its lower tier and their heads through the cat on it (tests/e2e/sinkin.mjs). Each stretch with the line to keep to;
 * those that overlap one, kept to the nearer the counter
 */
export function aisleSqueeze(boxes: WallKeep['boxes'], line: number, stools: number, half: number): Squeeze[] {
  const out: Squeeze[] = []
  for (const b of boxes) {
    // (item 2012: out past the stools' backs it's nothing against the aisle's wall. The cats' stand's key, back on its ring by the till, was still measured as the stand's: from there to the till the
    // aisle was kept half way between it and the stools, which was in the bar, and once the chest had been looked into every server on the first counter's side went along inside it till closing)
    if (b.front > stools) continue
    const clear = wallClear(b, half)
    if (clear <= line + 0.01) continue
    const lay = Math.min(clear, (b.front + stools) / 2)
    if (lay > line + 0.01) out.push({ a0: b.a0 - half, a1: b.a1 + half, lay })
  }
  out.sort((p, q) => p.a0 - q.a0)
  const merged: Squeeze[] = []
  for (const z of out) {
    const m = merged.at(-1)
    if (m && z.a0 <= m.a1 + SQUEEZE_RAMP) { m.a1 = Math.max(m.a1, z.a1); m.lay = Math.max(m.lay, z.lay) } else merged.push({ ...z })
  }
  return merged
}
/** (item 1145) how much less room than a body (`half` either side, and `gap` more each side) the aisle has at a place along it (`a`, the
 * first counter's): between what stands against its wall and the stools' backs (`stools`, within their stretch `s0`..`s1`), 0 where there's
 * enough; eased in over SQUEEZE_RAMP before and after each piece, as the way's drawn in */
export function aisleShort(boxes: WallKeep['boxes'], stools: number, s0: number, s1: number, half: number, gap: number, a: number) {
  if (a < s0 - SQUEEZE_RAMP || a > s1 + SQUEEZE_RAMP) return 0
  let most = 0
  for (const b of boxes) {
    const short = 2 * (half + gap) - (stools - b.front)
    if (short <= 0) continue
    const lo = b.a0 - half, hi = b.a1 + half
    const k = a < lo ? 1 - (lo - a) / SQUEEZE_RAMP : a > hi ? 1 - (a - hi) / SQUEEZE_RAMP : 1
    if (k > 0) most = Math.max(most, short * Math.min(1, k))
  }
  return most
}
/** where in the aisle one keeps to at a place along it (`a`, the first counter's): its own line, or in toward the counter by a stretch
 * (over SQUEEZE_RAMP before and after it) */
export function squeezeLay(zones: Squeeze[], line: number, a: number) {
  let l = line
  for (const z of zones) {
    const k = a < z.a0 ? 1 - (z.a0 - a) / SQUEEZE_RAMP : a > z.a1 ? 1 - (a - z.a1) / SQUEEZE_RAMP : 1
    if (k > 0) l = Math.max(l, line + (z.lay - line) * Math.min(1, k))
  }
  return l
}
/** (item 1462) how much further in toward the counter one is to keep at a place along the aisle (`a`), `l` across it as they are: for those stretches, over SQUEEZE_RAMP
 * before and after each, and nothing anywhere else. (By squeezeLay, the aisle's own line where there's no stretch, everyone up to 0.3 to the wall's side of it was
 * drawn onto it, in the genkan and out in the street too: 0.23 off the way through the door, and put back on it by the door) */
export function squeezeBy(zones: Squeeze[], a: number, l: number) {
  let by = 0
  for (const z of zones) {
    const k = a < z.a0 ? 1 - (z.a0 - a) / SQUEEZE_RAMP : a > z.a1 ? 1 - (a - z.a1) / SQUEEZE_RAMP : 1
    if (k > 0) by = Math.max(by, (z.lay - l) * Math.min(1, k))
  }
  return by
}
/** (item 857) how far off the aisle's line a leg's ends may be and it still runs along the aisle, to be bent in (it was 0.06: a server's way
 * from their gate's outside, 0.07 off the line, ran straight on past the cats' stand at -1.035 to -1.053, kept to by nothing, their body
 * 13 cm in it; the stock keeper's, from the gate's outside 0.15 off, the same) */
const AISLE_BAND = 0.16
/** a way (the bar's frame) bent in round those stretches where it runs along the first counter's aisle (`c`): its corners where each
 * stretch's ramps begin and end, and its own points in a stretch drawn in; its first point (where they are now) as it is, and if that's in
 * a stretch, a step on from it drawn in already (set off from a stool by the cats' stand, they'd have come in across the whole of it, and
 * gone into its end). A leg along the aisle (both its ends within AISLE_BAND of its line) is kept where it runs or in to the stretch's line,
 * whichever's nearer the counter, so a leg running in toward the counter (to a seat, to the gate's outside) isn't drawn back out */
export function squeezePath(path: THREE.Vector3[], c: Counter, line: number, zones: Squeeze[]) {
  if (!zones.length || path.length < 2) return path
  const A = (v: THREE.Vector3) => (v.x - c.at.x) * c.along.x + (v.z - c.at.z) * c.along.z
  const L = (v: THREE.Vector3) => (v.x - c.at.x) * c.lay.x + (v.z - c.at.z) * c.lay.z
  const inAisle = (v: THREE.Vector3) => Math.abs(L(v) - line) < AISLE_BAND
  const drawn = (a: number, l: number) => squeezeLay(zones, line, a) > l + 1e-3
  const put = (a: number, l: number, y: number) => c.at.clone().addScaledVector(c.along, a).addScaledVector(c.lay, Math.max(l, squeezeLay(zones, line, a))).setY(y)
  const out = [path[0]]
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i]
    if (!inAisle(p) || !inAisle(q)) { out.push(inAisle(q) && drawn(A(q), L(q)) ? put(A(q), L(q), q.y) : q); continue }
    const ap = A(p), aq = A(q), lp = L(p), lq = L(q), dir = Math.sign(aq - ap) || 1
    // (where the leg itself runs at a place along it)
    const layAt = (a: number) => (Math.abs(aq - ap) < 1e-6 ? lq : lp + ((lq - lp) * (a - ap)) / (aq - ap))
    const first = i === 1 && drawn(ap, lp) && Math.abs(aq - ap) > 0.2
    if (first) out.push(put(ap + dir * 0.12, layAt(ap + dir * 0.12), p.y))
    for (const a of zones.flatMap((z) => [z.a0 - SQUEEZE_RAMP, z.a0, z.a1, z.a1 + SQUEEZE_RAMP]).filter((x) => (x - ap) * dir > (first ? 0.13 : 0.01) && (aq - x) * dir > 0.01)
      .sort((x, y) => (x - y) * dir)) out.push(put(a, layAt(a), q.y))
    out.push(drawn(aq, lq) ? put(aq, lq, q.y) : q)
  }
  return out
}
