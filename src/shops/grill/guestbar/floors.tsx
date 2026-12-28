import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { StaticBatch, mergeByMaterial } from '@/scene/render/StaticBatch'
import { FloorPiece } from '@/scene/props/FloorPiece'
import { inkModel } from '@/scene/render/inkHull'
import { WC_W, WC_ROOM, roomEnd, kitchenOf, kitchenGatesOf, FLOOR_FAR, FLOOR_NEAR, GENKAN, storeOf, STORE, toiletsOf, roomOf, RICE_MAT, WALL_OUT, BACK_TOP, farOf, doorAt, DOOR_LANE, type Counter } from '@/shops/grill/bar'
import { WC_BACK_LINE, WC_CAP } from '@/shops/grill/dining/wc'
import { RiceScreen } from '@/shops/grill/dining/riceScreen'
import { Movable } from '@/shops/grill/editor/Movable'
import { setShell } from '@/shops/grill/edit'
import type { CutGround } from '@/game/world/groundCut'
import { drainSpot, outlineOf, plinthPlan, runAt, type PlinthPlan, type Rect, type Run } from '@/game/world/groundLayout'
import { normalFromHeight } from '@/scene/render/normalFromHeight'
import type { WallFace } from '@/game/world/stoneWall'
import { seigaiha } from '@/scene/props/edoPatterns'
import { GROUND_WET, STREET_PLAN, ShopGround, streetGround, type GroundMore } from './ground'
import { EARTH_Y, GRAVEL_Y } from './fixedSizes'
import { GroundCut } from './groundCut'
import { PAPER, ROAD_FROM, ROAD_Y, SIDE_PLOT, SLAB_Y, backWay, parking, roofOver, yardPlan, type YardPlan } from '@/game/world/yard'
import { BIKE, STAND_AT } from '@/game/stock/scooterRide'
import { YARD_PLACE } from './yardPlace'
import { Paving, ROAD_LID } from './paving'
import { Backyard, FrontGarden, SideGarden, yardFeet } from './backyard'
import { PaperArea, usePaperMove } from './paperArea'
import { YardLamp } from './yardLamp'
import { FloodPool } from './floodPool'
import { FOOD_DRUM } from './foodDrum'
import { GUTTER, GUTTER_CLEAR, ShopGutter } from './drain'
import { RECYCLE_CART, RecycleCart } from './recycleCart'
import { DUMPSTER, Dumpster } from './dumpster'
import { CatBox } from './catBox'
import type { Eave } from '@/game/world/catBox'
import { StrayCat, type CatBed, type CatStone } from './strayCat'
import { CatFight } from './catFight'
import { METER_K, WaterMeter } from '@/shops/grill/decor/meters'
import { boardUnder, boardWays, dryWays, type CatFront, type CatSteps, type CatStreet } from '@/game/world/strayCats'
import { yardStreet } from '@/game/world/yardCats'
import { homeMap } from '@/game/world/catHome'
import { plinthWall, type WallAtlas, type WallPiece } from './castleWall'

/**
 * The customers' side of the shop floored in wide old boards: one even rectangle under the whole bar, the row of
 * stools and the way along behind them to the noren, its boards running the length of the bar.
 */
function DiningFloorImpl({ c, from, to, near = FLOOR_NEAR, far = FLOOR_FAR, wall = true, bare = false }: { c: Counter; from: number; to: number; near?: number
  far?: number
  /** a dark edging board along its far side, where it meets the wall */
  wall?: boolean
  /** only the edging board (the floor itself laid as one, under the whole room) */
  bare?: boolean }) {
  const yaw = Math.atan2(c.along.x, c.along.z)
  // (in the floor's own frame: z along the bar, x away from the cook, so lay is -x; its boards are laid from the
  // world, so they run straight on into the next piece's and the kitchen's, no seam between)
  const w = near - far
  const l = to - from
  return (
    <group position={c.at} rotation-y={yaw}>
      {!bare && <FloorPiece w={w} l={l} position={[-(near + far) / 2, 0.004, (from + to) / 2]} />}
      {wall && (
        <mesh position={[-far, 0.01, (from + to) / 2]}>
          <boxGeometry args={[0.04, 0.02, l]} />
          <meshToonMaterial color="#3a2416" />
        </mesh>
      )}
    </group>
  )
}

/** the whole room's floor in one piece, a rectangle under the counters, the kitchen and the way in (roomOf) */
/** what's left of a rectangle (along, lay) when another is cut out of it */
function minus(al: [number, number], ly: [number, number], h: { along: [number, number]; lay: [number, number] }) {
  const ha0 = Math.max(al[0], h.along[0]), ha1 = Math.min(al[1], h.along[1])
  const hl0 = Math.max(ly[0], h.lay[0]), hl1 = Math.min(ly[1], h.lay[1])
  if (ha0 >= ha1 || hl0 >= hl1) return [[al, ly] as [[number, number], [number, number]]]
  const out: [[number, number], [number, number]][] = []
  if (ha0 > al[0]) out.push([[al[0], ha0], ly])
  if (ha1 < al[1]) out.push([[ha1, al[1]], ly])
  if (hl0 > ly[0]) out.push([[ha0, ha1], [ly[0], hl0]])
  if (hl1 < ly[1]) out.push([[ha0, ha1], [hl1, ly[1]]])
  return out
}
const RISER = '#3a2416'
/**
 * The genkan's footing in stone (item 287, the owner's, 2026-11-17: 「門口的厚度要改成石造」: seen from above, the edge of the genkan was a
 * dark board), in the genkan floor's crazy paving (item 395); every face of the way in's stone its own course of whole stones (item 404, the
 * owner's 「切得很怪」: one picture of the paving laid over them all at one scale, its stones cut off wherever a face ended): the steps, the
 * footing's band over them, the footing's sides and the genkan's side by the wall, each a part of blender/stonesteps.py's
 * made to its measure (STONE_MADE), scaled to it as it stands
 */
/** how far out each of the doorway's stone steps reaches (the bar's units: a tread a third of a metre deep, the dining room's metres); 0.17
 * until item 823's redo (the owner's 「石階往外推」, the stone plinth 6 cm proud beside them now): each 4 cm deeper, as far past the plinth's
 * face as before, the lower one 8 cm further out (blender/stonesteps.py's GO, 2 mm less) */
const STEP_GO = 0.21
/** the steps themselves (item 352, the owner's 「石階梯太假了吧」: they were boxes in the base's masonry picture, bricks stacked); now each
 * (and the band over them) stones of their own on each face that shows, as the genkan's floor is made, in a recessed pebble-wash, moss in
 * their shaded corners (item 424, the owner's 「這石階跟裡面比，不夠精緻，其次是可以加點青苔感。」: they were slabs with a picture of stones on
 * them): blender/stonesteps.py; made at the doorway's measure as it stood, each scaled to it as it stands (within a percent) */
const STEPS_URL = import.meta.env.BASE_URL + 'models/stoneSteps.glb'
useGLTF.preload(STEPS_URL)
/** each part's size as made (blender/stonesteps.py's SLABS): the footing's band over the upper step (item 404: a riser of its own, laid on the
 * footing's face), the upper step, the lower; the footing (the genkan's side's low curb over it, StoneSide, taken away: item 539) */
const STONE_MADE: Record<string, [number, number, number]> = { StoneStep0: [1.2369, 0.1123, 0.012], StoneStep1: [1.2329, 0.2247, 0.208],
  StoneStep2: [1.2289, 0.1123, 0.208], StoneFoot: [1.2369, 0.337, 1.3155] }
/** the way in's stone in the room's toon light, made once for each of the model's materials and shared by all its parts (the stones' tints
 * in their points' colour, item 424; the light from all round they can't have baked into it, item 774) */
const PAVING = new Map<THREE.Material, THREE.MeshToonMaterial>()
function pavingOf(sm: THREE.MeshStandardMaterial, tinted: boolean) {
  let t = PAVING.get(sm)
  if (!t) {
    t = new THREE.MeshToonMaterial({ color: '#ffffff', map: sm.map ?? null, normalMap: sm.normalMap ?? null, vertexColors: tinted })
    // (one page for the colour and one for the normals, 2048 square (item 774 packed the granite and the pebble-wash into one; item 1041
    // bakes them): twice the cap, kept at that, the stones as sharp as they were on each tier; the normals' strengths baked in as they were
    // here (the stones as smooth as the genkan's inside, item 485: the granite's at the floor's 0.8))
    for (const m of [t.map, t.normalMap]) if (m) m.userData.capScale = 2
    // (item 1041: each part one plain slab now, its stones' colour and normals baked onto it (blender/stonesteps.py's bake_slabs), one page
    // each in its one UV; the normals read as the loader set them up (its sign for UVs that run down, with no tangents of the model's own),
    // or every stone's rounded edge is lit from the wrong side)
    t.normalScale.copy(sm.normalScale)
    t.name = sm.name
    PAVING.set(sm, t)
  }
  return t
}
/** the way in's stone parts by name, each a copy of its own in the room's light (each piece of the scene its own object; a step its three
 * materials' meshes under it, item 424) */
function useStoneParts(names: string[]) {
  const gltf = useGLTF(STEPS_URL) as unknown as { scene: THREE.Group }
  const key = names.join()
  return useMemo(() => {
    const out: Record<string, THREE.Object3D> = {}
    for (const n of key.split(',')) {
      const m = gltf.scene.getObjectByName(n)!.clone(true)
      m.position.set(0, 0, 0)
      m.traverse((o) => {
        const me = o as THREE.Mesh
        if (!me.isMesh) return
        me.material = pavingOf(me.material as THREE.MeshStandardMaterial, !!me.geometry.attributes.color)
        me.receiveShadow = true
      })
      out[n] = m
    }
    return out
  }, [gltf, key])
}
/** a part laid in the box from (x0, y0, z0) to (x1, y1, z1) of its parent's frame: its middle there, scaled from its made size to fit */
function laid(part: THREE.Object3D, made: [number, number, number], [x0, y0, z0]: number[], [x1, y1, z1]: number[]) {
  return { object: part, position: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] as [number, number, number],
    scale: [Math.abs(x1 - x0) / made[0], Math.abs(y1 - y0) / made[1], Math.abs(z1 - z0) / made[2]] as [number, number, number] }
}
/** the stone plinth (石台, item 744, the owner's 「約五分之三的部份做成石台」 over the base's lower courses): how far it stands proud of the
 * base's faces; how far it goes down into the earth (none of it in the air over it). Its top the rim board's foot: of the base as it's seen,
 * from the floor's edge (the fill under the boards shows over the rim) down to the earth, 0.279 of 0.462, three fifths. Its stone a
 * castle's stone wall (item 751, guestbar/castleWall: it was granite cut and laid in two even courses)
 */
// (item 823, the owner's 「要有厚度」 and then, over the coping stone laid along its top for it, 「多了這一條不大對，是下面的厚度要加深，石階往外推、
// 然後要有點深度」: it stood 1.8 cm proud, its top a strip like a sheet of paper; 6 cm now, its top a ledge, the doorway's steps out with it)
// (item 1077, the owner's 「且傾斜度不夠」: its foot out 10 cm, its lean 8 cm (about 15 degrees; 6 out and 3 in, some 6, before))
const PLINTH_OUT = 0.1, PLINTH_SUNK = 0.015
/** (item 2017) where the gas meter hangs along the side wall (z; DiningRoom's gasmeter, measured in this frame): its pipe comes in under it */
const GAS_Z = -5.075
// (item 1001, the owner's 「石階上面也需要有貼材質，且石階應該是要斜的。」 with the face circled: its face battered back as a castle's stone wall's
// is (its picture's), its foot where it was (what stands on the ground by it laid out from there: the bamboo's planter, the toilets' drain
// and its basin, the gravel), its top PLINTH_LEAN in, some 6 degrees; its top a ledge of the face's own stones over the edge (it was the
// picture's plain patch, a bare strip), falling PLINTH_FALL outward from the base's face as a stone's top is cut to shed the rain)
const PLINTH_LEAN = 0.08, PLINTH_FALL = 0.006
/**
 * The plinth's mesh from its plan (game/world/groundLayout's plinthPlan): along each run its face, from `foot` (in the earth) to `top`,
 * turned out, in its bits of the stone wall's picture (item 751, guestbar/castleWall: each face its own strip of it, broken where the strip
 * goes on in the picture's next row); over each of its ledge's rects its top (the picture's patch for it); at each end where it stops at the
 * steps a face across it, back to the base's face, its end stone's side (its strip's first or last few centimetres)
 */
function plinthGeometry(plan: PlinthPlan, top: number, foot: number, out: number, faces: WallFace[], atlas: WallAtlas) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = []
  // (a quad, its four points round it and theirs uvs, the way it faces: its triangles turned to face that way; its normal its own plane's)
  const quad = (p: [number, number, number][], t: [number, number][], n: [number, number, number]) => {
    const [a, b, c] = p
    const cr = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
    const flip = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0
    const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]
    const k = Math.hypot(cr[0], cr[1], cr[2]) || 1
    const nn = flip ? [-cr[0] / k, -cr[1] / k, -cr[2] / k] : [cr[0] / k, cr[1] / k, cr[2] / k]
    for (const i of order) { pos.push(...p[i]); uv.push(...t[i]); nor.push(...nn) }
  }
  const H = top - foot
  const uvOf = (p: WallPiece, s: number, y: number): [number, number] => [(p.x + (s - p.s0) * atlas.K) / atlas.W, (p.y + y * atlas.K) / atlas.H]
  // (item 1001: its face's top edge in by `lean` from its foot's line, its top's outer edge there `fall` lower than at the base's face)
  const lean = Math.min(PLINTH_LEAN, out - 0.005), topOut = out - lean, low = top - PLINTH_FALL
  // (each run's ends: the other run met there (its outward normal), or none where it stops at the steps; a line `o` out from the base's face
  // meets the next one's at the base's corner plus o each way, as the two lines out cross, round a corner in or out)
  const near = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6
  const metOf = (ri: number, end: [number, number]) => {
    for (let k = 0; k < plan.runs.length; k++) if (k !== ri && (near(plan.runs[k].a, end) || near(plan.runs[k].b, end))) return plan.runs[k].out
    return null
  }
  /** where the line `o` out from the base's face ends at a run's end (`at` on its foot's line, `out` out), turned the next one's way */
  const endAt = (ri: number, at: [number, number], o: number): [number, number] => {
    const [nx, nz] = plan.runs[ri].out, m = metOf(ri, at)
    const cx = at[0] - nx * out - (m ? m[0] * out : 0), cz = at[1] - nz * out - (m ? m[1] * out : 0)
    return [cx + nx * o + (m ? m[0] * o : 0), cz + nz * o + (m ? m[1] * o : 0)]
  }
  for (const f of faces) {
    const ri = f.run, r = plan.runs[ri], [ox, oz] = r.out, [dx, dz] = f.along, [fx, fz] = f.from
    const ps = atlas.pieces[ri]
    if (!ps.length) continue
    // (the face's ends on its foot's line: which of the run's two it starts at)
    const aFirst = near(r.a, [fx, fz])
    const startAt: [number, number] = [fx, fz], endAtF: [number, number] = [fx + dx * f.len, fz + dz * f.len]
    // (along the face, where its top edge and the base's face end at each end: past or short of the foot's by the turn there)
    const sOf = (pt: [number, number]) => (pt[0] - fx) * dx + (pt[1] - fz) * dz
    const t0 = sOf(endAt(ri, startAt, topOut)), t1 = sOf(endAt(ri, endAtF, topOut))
    const i0 = sOf(endAt(ri, startAt, 0)), i1 = sOf(endAt(ri, endAtF, 0))
    const ptAt = (sv: number, o: number, y: number): [number, number, number] => [fx + dx * sv - ox * (out - o), y, fz + dz * sv - oz * (out - o)]
    for (let k = 0; k < ps.length; k++) {
      const p = ps[k], first = k === 0, last = k === ps.length - 1
      // (the face: its foot along the foot's line, its top in by the lean, at the run's ends turned to meet the next one's)
      const s0 = p.s0, s1 = p.s1
      const ts0 = first ? t0 : s0, ts1 = last ? t1 : s1
      quad([ptAt(s0, out, foot), ptAt(s1, out, foot), ptAt(ts1, topOut, low), ptAt(ts0, topOut, low)],
        [uvOf(p, s0, H), uvOf(p, s1, H), uvOf(p, Math.min(s1, Math.max(s0, ts1)), PLINTH_FALL), uvOf(p, Math.min(s1, Math.max(s0, ts0)), PLINTH_FALL)], [ox, 0, oz])
      // (its top: from its edge in to the base's face, the face's own stones over the edge (their picture's top strip, as deep as the
      // ledge, folded over), falling outward; at the run's ends cut on the line to the base's corner)
      const is0 = first ? i0 : s0, is1 = last ? i1 : s1
      const clampS = (sv: number) => Math.min(s1, Math.max(s0, sv))
      quad([ptAt(ts0, topOut, low), ptAt(ts1, topOut, low), ptAt(is1, 0, top), ptAt(is0, 0, top)],
        [uvOf(p, clampS(ts0), PLINTH_FALL), uvOf(p, clampS(ts1), PLINTH_FALL), uvOf(p, clampS(is1), PLINTH_FALL + topOut), uvOf(p, clampS(is0), PLINTH_FALL + topOut)],
        [0, 1, 0])
    }
    // (an end at the steps: across it, from the plinth's face back to the base's; its picture from its strip's end inward; its outer edge
    // battered as the face is, its top falling as the ledge does)
    for (const [cut, sv, dir] of [[aFirst ? r.cutA : r.cutB, 0, -1], [aFirst ? r.cutB : r.cutA, f.len, 1]] as const) {
      if (!cut) continue
      const p = dir < 0 ? ps[0] : ps[ps.length - 1]
      const s1 = Math.min(p.s1, Math.max(p.s0, sv - dir * out))
      const sT = Math.min(p.s1, Math.max(p.s0, sv - dir * lean))
      quad([ptAt(sv, out, foot), ptAt(sv, 0, foot), ptAt(sv, 0, top), ptAt(sv, topOut, low)],
        [uvOf(p, sv, H), uvOf(p, s1, H), uvOf(p, s1, 0), uvOf(p, sT, PLINTH_FALL)], [dx * dir, 0, dz * dir])
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}
/**
 * A shell of timber round an outline (item 753, the owner's 「這邊有重疊，要注意一下。」: drawn a box a rect, the base's rects' boxes met in
 * one plane back to back inside it, seen in the editor's wireframe as one board laid over another): along each of its runs a face from `y0`
 * to `y1`, turned out; over each of its cells (if given) a top at `y1`. Its boards by where they are (`along` a repeat along, `across` up),
 * so they run on round its corners and from one rect into the next
 */
function shellGeometry(runs: Run[], cells: Rect[] | null, y0: number, y1: number, along: number, across: number) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = []
  const quad = (p: [number, number, number][], t: [number, number][], n: [number, number, number]) => {
    const [a, b, c] = p
    const cr = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
    const order = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
    for (const i of order) { pos.push(...p[i]); uv.push(...t[i]); nor.push(...n) }
  }
  for (const r of runs) {
    const [ox, oz] = r.out, [ax, az] = r.a, [bx, bz] = r.b
    const u = (x: number, z: number) => (oz * x - ox * z) / along
    quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [[u(ax, az), 0], [u(bx, bz), 0], [u(bx, bz), (y1 - y0) / across], [u(ax, az), (y1 - y0) / across]], [ox, 0, oz])
  }
  for (const [x0, z0, x1, z1] of cells ?? []) {
    quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x0 / along, z0 / across], [x1 / along, z0 / across], [x1 / along, z1 / across], [x0 / along, z1 / across]], [0, 1, 0])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}
/** the base's rects ([along, lay] pairs, as RoomFloor keeps them) as the floor's frame's rects (x = -lay, z = along) */
const asRects = (rs: [[number, number], [number, number]][]) => rs.map(([al, ly]) => [-ly[1], al[0], -ly[0], al[1]] as Rect)
/**
 * The shop's base: a thick plinth under the whole room (the customers' floor on a solid fill, the kitchen's lower floor in a well in it), a
 * pale rim board round under the fill, on a plinth of stone (item 744: a dark body of boards and a toe board under the rim before, timber
 * down to the gravel), the stone proud of it and down into the earth (the gravel round it gone, item 741): so it all sits on something
 * solid, not on nothing.
 */
function ShopBase({ rects, genkan, drop, step, plinth }: { rects: [[number, number], [number, number]][]; genkan: [[number, number], [number, number]]
  /** how far down the genkan's stone lies */
  step: number; drop: number
  /** the stone plinth round it (plinthPlan's, in this frame) */
  plinth: PlinthPlan }) {
  const top = -drop - 0.003
  // (the plinth's top: the rim board's foot, the rim on it as a sill on its stone (土台))
  const stoneTop = top - 0.06
  // (cut exactly to the room's own outline: the floor's pieces and the genkan's corner, no more; its sides take no shadow: what stands by the
  // floor's edge threw its shadow out onto the plinth's face, hanging there below the floor)
  // (its rim board, the grain running along it, on the stone plinth (its dark body's boards and its toe board under it gone, item 744: the
  // plinth in their place; the fill over it, under the floor's boards, in the body's boards still): round the rects' outline taken
  // together (item 753: a box a rect before, their faces back to back where two met))
  const rimGeo = useMemo(() => shellGeometry(outlineOf(asRects(rects)).runs, null, top - 0.06, top, BASE_TILE.along, BASE_TILE.across), [rects, top])
  useEffect(() => () => rimGeo.dispose(), [rimGeo])
  const [gal, gly] = genkan
  // (under the genkan's stone, solid up to it, and in stone: granite courses from its stones down to the base's foot (item 287), where the
  // rest of the base is timber over its stone plinth)
  // (its street side in steps (item 342, the owner's: 「這邊做成石階」: it stood a sheer wall of three courses at the door): two treads of the
  // same granite down from the genkan's stone toward the street, each a third of the way down and STEP_GO further out, the doorway's width)
  const { gTop, gFoot, rise } = genkanLevels(step, drop)
  const stone = useStoneParts(['StoneStep0', 'StoneStep1', 'StoneStep2', 'StoneFoot'])
  // (the two steps and the band over them, each laid where it stands, then folded together by material (item 424: each is its stones, its
  // pebble-wash and its moss now, three draws for all of them, not nine); copies of the parts, so it can be done again if the room's changed)
  const [ga0, ga1, gy0, gy1] = [gal[0], gal[1], gly[0], gly[1]]
  const steps = useMemo(() => {
    const g = new THREE.Group()
    const add = (o: THREE.Object3D, made: [number, number, number], lo: number[], hi: number[]) => {
      const { position, scale } = laid(o, made, lo, hi)
      const c = o.clone(true)
      c.position.set(...position)
      c.scale.set(...scale)
      g.add(c)
    }
    for (const k of [1, 2]) {
      // (item 1041's follow-up, the Tester's row 897: the lower step's back 1 mm into the upper step, under its riser. It stood 2 mm off the
      // riser, kept apart when the steps were their stones, back faces and all; the baked slabs have none, and the 2 mm ran down past the
      // riser's foot (1 cm under the lower tread) into the slabs' hollow: from over the steps at a slant, along the seam (60 to 80 degrees
      // round from the way out), the white gravel under them seen through it, a pale line)
      const yTop = gTop - rise * k, z0 = ga1 + STEP_GO * (k - 1) + (k === 1 ? 0.002 : -0.001), z1 = ga1 + STEP_GO * k, xc = -(gy0 + gy1) / 2
      const w = (gy1 - gy0 - 0.004 * k) / 2
      add(stone[`StoneStep${k}`], STONE_MADE[`StoneStep${k}`], [xc - w, gFoot, z0], [xc + w, yTop, z1])
    }
    // (the footing's face over the upper step, one course of whole stones laid on it (item 404, the owner's 「切得很怪」: the paving's one
    // picture went on over it and the steps, its stones cut off wherever a face ended): from the upper step's tread up to the genkan's stone,
    // 1.5 mm proud of the footing's face, its foot a hair over the tread)
    add(stone.StoneStep0, STONE_MADE.StoneStep0, [-gy1, gTop - rise + 0.0005, ga1 + 0.0015], [-gy0, gTop, ga1 + 0.0135])
    // (and the footing under the genkan, its side by the steps in their stones now (item 496, the owner's 「這一片沒同步上」): folded in with
    // them, their three materials; it was a draw of its own in the courses' picture)
    add(stone.StoneFoot, STONE_MADE.StoneFoot, [-gy1, gFoot, ga0], [-gy0, gTop, ga1])
    const shared = new Set<THREE.BufferGeometry>()
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
    // (one UV now, the bake's (item 1041): nothing more kept through it (item 1009 kept a second, its baked normals' place))
    mergeByMaterial(g)
    g.userData.shared = shared
    return g
  }, [stone, gTop, rise, gFoot, ga0, ga1, gy0, gy1])
  // (the folded meshes are its own: let them go when it's done again or goes)
  useEffect(() => () => {
    const shared = steps.userData.shared as Set<THREE.BufferGeometry>
    steps.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !shared.has(m.geometry)) m.geometry.dispose() })
  }, [steps])
  // (the stone plinth: its picture (a castle's stone wall, item 751) and its mesh, one draw; made again only if the room's shape changes)
  const foot = EARTH_Y - PLINTH_SUNK
  const wall = useMemo(() => plinthWall(plinth, stoneTop - foot, stoneTop - EARTH_Y), [plinth, stoneTop, foot])
  useEffect(() => () => wall?.dispose(), [wall])
  const plinthGeo = useMemo(() => (wall ? plinthGeometry(plinth, stoneTop, foot, PLINTH_OUT, wall.faces, wall.atlas) : null), [plinth, stoneTop, foot, wall])
  useEffect(() => () => plinthGeo?.dispose(), [plinthGeo])
  // (item 834, the owner's 「下雨時，門口會有表現」: wet, the way in's stone steps and the plinth darker, as the earth and the gravel are
  // (ground.tsx's GROUND_WET: drying slowly after the rain); set only as it changes)
  const wetShown = useRef(-1)
  useFrame(() => {
    const k = GROUND_WET.k
    if (Math.abs(k - wetShown.current) < 0.004) return
    wetShown.current = k
    for (const t of PAVING.values()) t.color.setScalar(1 - 0.26 * k)
    wall?.material.color.setScalar(1 - 0.24 * k)
    // (and its rain streaks and damp patches with it, none dry: item 1018)
    if (wall) wall.wet.value = k
  })
  return (
    <>
      <mesh geometry={rimGeo} material={BASE_TIMBER[0]} />
      <primitive object={steps} />
      {wall && plinthGeo && <mesh name="shop-plinth" geometry={plinthGeo} material={wall.material} />}
    </>
  )
}
/** the floor's edging strip: how wide (in from the edge) and how high over the boards */
const EDGE_W = 0.04, EDGE_H = 0.02
/** the toilets' rooms out past the room's back edge (item 423, measured in the game, tests/e2e/_floorout423.mjs): their back wall's outer face
 * this far past WC_ROOM.D, and at the floor their end walls' outermost (the corner post, 2 mm proud of the plaster, item 425; it was the back
 * wall's cap overhead, 0.102, as it ran 3 cm past the end) this far past their rooms' ends */
const WC_BACK_PAST = 0.032, WC_SIDE_WALL = 0.062
/**
 * A strip laid along a run of points (x, z) on the floor, `w` wide inward (to the left of the way it runs) and `h` high, its corners
 * mitred (each piece's inner edge cut back where it turns, so the two meet on the diagonal) and its two ends square: each piece a
 * four-sided slab, the lot one geometry.
 */
function mitredRun(pts: [number, number][], w: number, h: number) {
  const n = pts.length - 1
  const nrm = (a: [number, number], b: [number, number]): [number, number] => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz)
    return [-dz / l, dx / l]
  }
  // (each point's inner point: in square at the two ends, where the two pieces' inner lines cross at a corner)
  const ins = pts.map(([x, z], i): [number, number] => {
    if (i === 0 || i === n) { const m = i === 0 ? nrm(pts[0], pts[1]) : nrm(pts[n - 1], pts[n]); return [x + m[0] * w, z + m[1] * w] }
    const m0 = nrm(pts[i - 1], pts[i]), m1 = nrm(pts[i], pts[i + 1])
    const bx = m0[0] + m1[0], bz = m0[1] + m1[1], dot = m0[0] * bx + m0[1] * bz
    return [x + (bx / dot) * w, z + (bz / dot) * w]
  })
  const pieces = pts.slice(0, n).map((a, i) => {
    // (the slab's plan, in the shape's own plane (x, -z), stood up h: an extrusion winds its own faces outward)
    const shape = new THREE.Shape([a, pts[i + 1], ins[i + 1], ins[i]].map(([x, z]) => new THREE.Vector2(x, -z)))
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    return g
  })
  const g = mergeGeometries(pieces)!
  pieces.forEach((q) => q.dispose())
  return g
}
const EDGING = new THREE.MeshToonMaterial({ color: '#3a2416' })
/** how much of the base's timber one repeat of its picture covers (BASE_TIMBER): four along, half across, a pixel as long as it's wide */
const BASE_TILE = { along: 4, across: 0.5 }
/**
 * The base's timber, dark: its rim board a shade lighter, its body boards laid the long way in courses, its toe board darkest. Real boards
 * (the owner's: it looked stretched, the same long streaks the whole way along): each course of boards of their own lengths (a metre or so
 * to nearly two), their butt joints staggered course to course, each board its own shade; the grain in each wavers and comes and goes
 * (lines start and stop along it, closer and wider), now and then a knot with its rings, a fine shine along some lines. Four along by half
 * across a repeat (BASE_TILE), 256 pixels a unit both ways; its ends meet (the boards and their grain wrap round), so it runs on unseamed.
 */
const BASE_TIMBER = (() => {
  const W = 1024, H = 128, PX = W / BASE_TILE.along
  const make = (base: string, courses: number, seed0: number) => {
    if (typeof document === 'undefined') return new THREE.MeshToonMaterial({ color: base })
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const g = c.getContext('2d')!
    let seed = seed0
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const ch = H / courses
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    for (let k = 0; k < courses; k++) {
      const y0 = k * ch
      // (the course's boards: lengths from 0.9 to 1.9 units, the first joint somewhere along, wrapping round the picture's ends)
      const joints: number[] = []
      let x = rnd() * PX
      while (joints.length === 0 || x < joints[0] + W - 0.9 * PX) { joints.push(x); x += (0.9 + rnd()) * PX }
      for (let b = 0; b < joints.length; b++) {
        const xa = joints[b], xb = b + 1 < joints.length ? joints[b + 1] : joints[0] + W
        // (the board's own: its shade, its grain's lines (each wavering, starting and stopping, some dark, a few with a shine), maybe a knot;
        // chosen once, drawn twice a picture's width apart, so a board over the right end comes back in at the left the same)
        const sh = (rnd() - 0.5) * 0.22
        const nl = Math.round(ch / 2.6)
        const lines = Array.from({ length: nl }, (_, i) => ({
          y: y0 + ((i + 0.3 + rnd() * 0.4) / nl) * ch, x0: xa - 20 + rnd() * (xb - xa) * 0.5, len: (0.35 + rnd() * 0.9) * (xb - xa),
          amp: 0.4 + rnd() * 1.8, f: (2 + rnd() * 5) / PX, ph: rnd() * 6.28, dark: rnd() < 0.78, a: rnd(), lw: 0.6 + rnd() * 1.2 }))
        const knot = rnd() < 0.35 ? { x: xa + (0.2 + rnd() * 0.6) * (xb - xa), y: y0 + (0.3 + rnd() * 0.4) * ch, r: Math.min(ch * 0.32, 4 + rnd() * 7),
          rings: Array.from({ length: 6 }, () => rnd()) } : null
        for (const off of [0, -W]) {
          g.save()
          g.beginPath(); g.rect(xa + off, y0, xb - xa, ch); g.clip()
          g.fillStyle = sh > 0 ? `rgba(255,220,180,${sh * 0.45})` : `rgba(0,0,0,${-sh * 0.8})`
          g.fillRect(xa + off, y0, xb - xa, ch)
          for (const ln of lines) {
            g.strokeStyle = ln.dark ? `rgba(12,6,2,${0.16 + ln.a * 0.24})` : `rgba(235,190,140,${0.07 + ln.a * 0.09})`
            g.lineWidth = ln.lw
            g.beginPath()
            for (let xx = ln.x0; xx <= ln.x0 + ln.len; xx += 6) {
              const yy = ln.y + ln.amp * Math.sin(xx * ln.f * 6.28 + ln.ph) + 0.6 * Math.sin(xx * ln.f * 17 + ln.ph * 2)
              if (xx === ln.x0) g.moveTo(xx + off, yy); else g.lineTo(xx + off, yy)
            }
            g.stroke()
          }
          // (a knot: a dark eye in a few rings)
          if (knot) {
            let n = 0
            for (let r = knot.r * 2.2; r > knot.r; r -= 2.2) {
              g.strokeStyle = `rgba(12,6,2,${0.12 + knot.rings[n++ % 6] * 0.1})`; g.lineWidth = 0.8
              g.beginPath(); g.ellipse(knot.x + off, knot.y, r * 1.9, r, 0, 0, 6.29); g.stroke()
            }
            g.fillStyle = 'rgba(10,5,2,0.55)'
            g.beginPath(); g.ellipse(knot.x + off, knot.y, knot.r * 1.5, knot.r * 0.75, 0, 0, 6.29); g.fill()
          }
          g.restore()
        }
        // (the butt joint: a dark line, a hair of light on one side of it)
        const jx = xa % W
        g.fillStyle = 'rgba(8,4,1,0.75)'; g.fillRect(jx - 1, y0, 2, ch)
        g.fillStyle = 'rgba(255,220,180,0.12)'; g.fillRect(jx + 1, y0, 1, ch)
      }
      // (the course's seam with the next: dark, a light edge under it)
      if (courses > 1) {
        g.fillStyle = 'rgba(8,4,1,0.7)'; g.fillRect(0, y0, W, 1.6)
        g.fillStyle = 'rgba(255,220,180,0.1)'; g.fillRect(0, y0 + 1.6, W, 1)
      }
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return new THREE.MeshToonMaterial({ color: '#ffffff', map: t })
  }
  // (the rim board a single board deep; the body six courses to the half unit (the toe board under them, darkest, gone with the stone plinth
  // in its place, item 744))
  return [make('#5c3a22', 1, 9157), make('#3d2414', 6, 4271)]
})()
/** raw timber for the steps: warm unplaned wood, its long grain wavering, a knot or two, and the dark rough of the cut */
const STEP_LOG = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const g = c.getContext('2d')!
  // (planed oak, as the floor's: a warm mid-brown, long straight fine grain with a few darker streaks, no knots)
  g.fillStyle = '#9a7650'
  g.fillRect(0, 0, 256, 64)
  for (let i = 0; i < 40; i++) {
    const y = (i * 1.6 + (i % 5) * 0.4) % 64
    g.strokeStyle = i % 3 ? 'rgba(60,36,18,0.16)' : 'rgba(190,140,90,0.16)'
    g.lineWidth = 0.7 + (i % 4) * 0.25
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(256, y + ((i % 7) - 3) * 0.25)
    g.stroke()
  }
  g.fillStyle = 'rgba(40,22,10,0.18)'
  for (const y of [9, 31, 52]) g.fillRect(0, y, 256, 2.2)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
})()
/**
 * A timber block w × h × d whose grain runs the long way on every face and is laid at one scale all over (a texture one metre
 * long, a quarter of a metre across), however the block is shaped: nothing stretched.
 */
const TIMBER_GEO = new Map<string, THREE.BufferGeometry>()
const TIMBER = new THREE.MeshToonMaterial({ color: '#ffffff', map: STEP_LOG })
function timberBox(w: number, h: number, d: number, along = 1, across = 0.25) {
  const key = [w, h, d, along, across].map((v) => v.toFixed(3)).join()
  const have = TIMBER_GEO.get(key)
  if (have) return have
  const g = new THREE.BoxGeometry(w, h, d)
  TIMBER_GEO.set(key, g)
  const uv = g.attributes.uv
  // (BoxGeometry's faces, four vertices each: +x, -x, +y, -y, +z, -z; the two sizes across each face along its u and v)
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) {
    const [du, dv] = dims[f]
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k
      const u = uv.getX(i), v = uv.getY(i)
      // (the longer side takes the grain, the texture's u; one repeat of the picture `along` long and `across` wide)
      if (du >= dv) uv.setXY(i, (u * du) / along, (v * dv) / across)
      else uv.setXY(i, (v * dv) / along, (u * du) / across)
    }
  }
  return g
}
/**
 * The kitchen raised a step above the customers' floor (a dais, as a robatayaki's cooks stand on: so the cook's table comes to their
 * waist): its boards laid on a solid timber platform, its edges faced in the bar's dark wood, a single step of raw timber at each gate
 * and right across its end, up from the customers' floor.
 */
function KitchenDais({ counters, rise }: { counters: Counter[]; rise: number }) {
  const k = useMemo(() => kitchenOf(counters), [counters])
  const [kx0, kx1] = k.along, [ky0, ky1] = k.lay
  // (in the floor's frame: x is minus lay, z is along)
  return (
    <>
      <mesh position={[-(ky0 + ky1) / 2, rise / 2, (kx0 + kx1) / 2]} geometry={timberBox(ky1 - ky0, rise, kx1 - kx0, BASE_TILE.along, BASE_TILE.across)} material={BASE_TIMBER[1]} receiveShadow />
      <FloorPiece w={ky1 - ky0} l={kx1 - kx0} tint="#d2c4b2" position={[-(ky0 + ky1) / 2, rise + 0.004, (kx0 + kx1) / 2]} />
      {/* (no step at the side counter's gate either (item 501, the owner's 「這塊拿掉」: a pale plank lying across the way by the swing door);
          the first counter's gate's and the one along its open end went before (the owner's: pale planks lying across the aisle by the
          stools' feet)) */}
    </>
  )
}
/**
 * The kitchen, sunk below the customers' floor: its own floor lower down, a riser of the bar's dark wood round its
 * edges (the counters' bases run on down into it), and at each gate two steps to tread on, down from the customers' floor.
 */
function KitchenPit({ counters, drop }: { counters: Counter[]; drop: number }) {
  const k = useMemo(() => kitchenOf(counters), [counters])
  const gates = useMemo(() => kitchenGatesOf(counters), [counters])
  const [kx0, kx1] = k.along, [ky0, ky1] = k.lay
  // (in the floor's frame: x is minus lay, z is along)
  const wall = (xa: number, xb: number, zl: number, zr: number, key: string) => (
    <mesh key={key} position={[-(xa + xb) / 2, -drop / 2, (zl + zr) / 2]}>
      <boxGeometry args={[xb - xa || 0.02, drop, zr - zl || 0.02]} />
      <meshToonMaterial color={RISER} />
    </mesh>
  )
  // (the steps are blocks stood in the kitchen against its edge, each a third lower than the last)
  const [g0, g1] = gates.first
  // (each step a block of raw timber, its grain along it at one scale; run a way on past the gate's way through along the kitchen's
  // edge, to fill the corner of the well beside it, but never past the kitchen's own bounds)
  const STEP_OVER = 0.1
  const stepAt = (a: number, b: number, edgeLay: number, key: string) => [1, 2].map((n) => {
    const h = drop * (3 - n) / 3
    const lo = Math.max(kx0, a - STEP_OVER), hi = Math.min(kx1, b + STEP_OVER)
    return (
      <mesh key={`${key}${n}`} position={[-(edgeLay + 0.17 * n - 0.085), -drop + h / 2, (lo + hi) / 2]} geometry={timberBox(0.17, h, hi - lo)} material={TIMBER} castShadow receiveShadow ref={(m) => { if (m) inkModel(m) }} />
    )
  })
  const stepSide = (a: number, b: number, edgeAlong: number, key: string) => [1, 2].map((n) => {
    const h = drop * (3 - n) / 3
    const lo = Math.max(ky0, a - STEP_OVER), hi = Math.min(ky1, b + STEP_OVER)
    return (
      <mesh key={`${key}${n}`} position={[-(lo + hi) / 2, -drop + h / 2, edgeAlong + 0.17 * n - 0.085]} geometry={timberBox(hi - lo, h, 0.17)} material={TIMBER} castShadow receiveShadow ref={(m) => { if (m) inkModel(m) }} />
    )
  })
  return (
    <>
      <FloorPiece w={ky1 - ky0} l={kx1 - kx0} tint="#d2c4b2" position={[-(ky0 + ky1) / 2, 0.004 - drop, (kx0 + kx1) / 2]} />
      {/* (down the cook's face of the first counter, but the gate's way through) */}
      {wall(ky0 - 0.01, ky0 + 0.01, kx0, g0, 'f1')}
      {wall(ky0 - 0.01, ky0 + 0.01, g1, kx1, 'f2')}
      {/* (down the kitchen's end past the first counter, steps across the whole of it: a way in from the door's side) */}
      {wall(ky0, ky1, kx1 - 0.01, kx1 + 0.01, 'e')}
      {/* (and down by the side counter, the gate's way through) */}
      {gates.side ? (
        <>
          {wall(ky0, gates.side[0], kx0 - 0.01, kx0 + 0.01, 's1')}
          {wall(gates.side[1], ky1, kx0 - 0.01, kx0 + 0.01, 's2')}
          {stepSide(gates.side[0], gates.side[1], kx0, 'sg')}
        </>
      ) : wall(ky0, ky1, kx0 - 0.01, kx0 + 0.01, 's')}
      {/* (the steps at the first counter's gate) */}
      {stepAt(g0, g1, ky0, 'g')}
    </>
  )
}

/** a soft dark shadow, a rounded oblong blurred out to nothing at its edges, for the shop to stand on: its dark to the base's edge, gone
 * a third of a unit out (items 725, 726: it spread 1.2 out, out past the earth round the shop now, a dark ring round it on nothing) */
const GROUND_SHADOW = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 512; c.height = 512
  const g = c.getContext('2d')!
  g.filter = 'blur(22px)'
  g.fillStyle = 'rgba(0,4,12,0.72)'
  g.beginPath(); g.roundRect(34, 34, 444, 444, 24); g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
function RoomFloorImpl({ counters, drop }: { counters: Counter[]; drop: number }) {
  const c = counters[0]
  const { along: [a0, a1], lay: [l0, l1] } = useMemo(() => roomOf(counters), [counters])
  const kitchen = useMemo(() => kitchenOf(counters), [counters])
  // (the genkan's corner, by the door, is left out of the boards: it's a step down, in stone)
  const g0 = roomEnd(c) + GENKAN.along[0], gl = GENKAN.lay[1], D = GENKAN.depth
  // (how far down the base's top lies: below the sunk kitchen's floor, or the genkan's stone, whichever's lower)
  const baseDrop = Math.max(drop, D + 0.02)
  // (and out behind the room's back edge (item 423, the owner's 「模型地板延伸到這邊」「廁所地板也得有」): the toilets' rooms stood out past it with
  // nothing under them, the base and the boards stopping at the back wall. A strip all along the back now, out to just past their back wall:
  // the base and its fill under all of it, the boards where their own floors aren't (beside them, behind the drinks fridges' wall), its own
  // edging round its three open sides. Along, from `al[0]` to the room's back edge; lay, `ly`; the toilets' rooms' own lay, `wc`)
  const back = useMemo(() => {
    const t = toiletsOf(counters)
    if (!t || counters.length < 2) return null
    const c1 = counters[1], half = WC_W + 0.06 + WC_ROOM.E + WC_SIDE_WALL
    // (on unit directions, as the toilets stand (their wall's group on its yaw): the counters' along and lay are a shade over unit length,
    // and reckoned with them the women's end came out 1.2 cm past where it stands)
    const ua = c1.along.clone().normalize(), ul = c.lay.clone().normalize()
    const ends = [t.door - half, t.door + half].map((z) => c1.at.clone().addScaledVector(ua, z).sub(c.at).dot(ul))
    const wc: [number, number] = [Math.min(...ends), Math.max(...ends)]
    // (each side: floor open between the toilets' end and the room's side, the strip runs on to the room's side, edged along it; their end
    // wall standing at the room's side (item 425, the owner's 「接縫修掉，要無縫接軌」: the women's, a few millimetres in from it), the strip
    // ends flush with the room's base, unedged (run on past it to take an edging, its base stood 9 cm out from the room's, a step under the
    // corner); their end past the room's side, just past it)
    const open: [boolean, boolean] = [wc[0] - l0 >= EDGE_W + 0.005, l1 - wc[1] >= EDGE_W + 0.005]
    const ly: [number, number] = [open[0] || wc[0] >= l0 ? l0 : wc[0] - 0.002, open[1] || wc[1] <= l1 ? l1 : wc[1] + 0.002]
    return { al: [a0 - (WC_ROOM.D + WC_BACK_PAST + EDGE_W + 0.003), a0] as [number, number], ly, wc, open }
  }, [counters, c, a0, l0, l1])
  // (and further out under the stock room (items 430, 431): deeper than the toilets' rooms, the base and its fill under its walls' outside;
  // its own floor in it (DiningRoom's StoreRoom), the strip's edging broken where it stands)
  const bump = useMemo(() => {
    const st = storeOf(counters)
    if (!st || !back) return null
    const c1 = counters[1], ua = c1.along.clone().normalize(), ul = c.lay.clone().normalize()
    const ends = [st.room[0] - 0.062, st.room[1] + 0.004 + 0.062].map((z) => c1.at.clone().addScaledVector(ua, z).sub(c.at).dot(ul))
    const ly: [number, number] = [Math.max(back.ly[0], Math.min(...ends)), Math.min(back.ly[1], Math.max(...ends))]
    return { al: [a0 - (STORE.deep + 0.062), back.al[0]] as [number, number], ly }
  }, [counters, c, a0, back])
  // (the edging's run, in the floor's frame (x = -lay, z = along): from the kamachi's end at the door round to the genkan's other side; with the
  // floor run on out behind the back edge (item 423), not along that edge (item 436, the owner's 「這條線拿掉」: a dark line across the floor,
  // seen from behind with the wall there hidden): two runs, the open end and side, and the side by the door; the wall's own skirting
  // (DiningWall's) along its foot instead, hidden with it)
  const edging = useMemo(() => {
    if (!back) return mitredRun([[-gl, a1], [-l1, a1], [-l1, a0], [-l0, a0], [-l0, g0]], EDGE_W, EDGE_H)
    const a = mitredRun([[-gl, a1], [-l1, a1], [-l1, a0]], EDGE_W, EDGE_H), b = mitredRun([[-l0, a0], [-l0, g0]], EDGE_W, EDGE_H)
    const g = mergeGeometries([a, b])!
    a.dispose(); b.dispose()
    return g
  }, [gl, a1, l1, a0, l0, g0, back])
  useEffect(() => () => edging.dispose(), [edging])
  const backEdging = useMemo(() => {
    if (!back) return null
    const head = back.open[1] ? [[-back.ly[1], back.al[1]] as [number, number]] : [], tail = back.open[0] ? [[-back.ly[0], back.al[1]] as [number, number]] : []
    // (broken where the stock room stands out past it (items 430, 431): up to its walls either side, not across its floor)
    const bm = (bump?.ly ?? null) as [number, number] | null
    const ly0 = back.ly[0], ly1 = back.ly[1], al0 = back.al[0]
    if (!bm) return mitredRun([...head, [-ly1, al0], [-ly0, al0], ...tail], EDGE_W, EDGE_H)
    // (a run's points that meet left as one (the stock room's from the room's side: its edge where the strip's starts), and a run with
    // nothing left of it dropped: a nothing-long piece made the edging's corner of nothing, NaN)
    const runs = [[...head, [-ly1, al0], [-bm[1], al0]], [[-bm[0], al0], [-ly0, al0], ...tail]]
      .map((r) => (r as [number, number][]).filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.005))
      .filter((r) => r.length > 1)
    const gs = runs.map((r) => mitredRun(r as [number, number][], EDGE_W, EDGE_H))
    if (gs.length === 1) return gs[0]
    const g = mergeGeometries(gs)!
    gs.forEach((x) => x.dispose())
    return g
  }, [back, bump])
  useEffect(() => () => backEdging?.dispose(), [backEdging])
  const A0 = bump?.al[0] ?? back?.al[0] ?? a0, L0 = back?.ly[0] ?? l0, L1 = back?.ly[1] ?? l1
  // (and under the wing of wall at the toilets' end, where they reach the room's side (item 747): from the shop's back wall's slab's outer
  // face (that wall's face along this frame, as the walls stand, less its WALL_OUT) back to the toilets' block's back line, out from the room's
  // side to the side wall's outer face (its face at FLOOR_FAR, its slab WALL_OUT behind it))
  // (item 1227, the owner's 「有點怪，調整一下」 at that corner: a thin black wedge down the plinth's corner, from the wall's foot to the earth. Its
  // back on the toilets' base's own back line (back.al's first), not the wall's (WC_BACK_LINE): that base runs on 4.3 cm past the wall behind
  // (its strip and edging), the wing's stopped at the wall, and the plinth round them took a 4.3 cm step at the corner, shorter than its
  // face's lean (PLINTH_LEAN 8 cm): that bit of face turned inside out and its ends didn't meet the runs either side (plinthGeometry's
  // metOf), the plinth's hollow seen through the gap. One line now, the corner a whole one)
  const wing = useMemo(() => {
    if (!back || back.open[0] || counters.length < 2) return null
    const c1 = counters[1]
    const face = c1.at.clone().addScaledVector(c1.lay.clone().normalize(), farOf(c1)).sub(c.at).dot(c.along.clone().normalize())
    return { al: [Math.min(face - WC_BACK_LINE, back.al[0]), face - WALL_OUT] as [number, number], ly: [FLOOR_FAR - WALL_OUT, l0] as [number, number] }
  }, [back, counters, c, l0])
  const bases = useMemo(() => [[[a0, g0], [l0, l1]], [[g0, a1], [gl, l1]], ...(back ? [[back.al, back.ly]] : []), ...(bump ? [[bump.al, bump.ly]] : []),
    ...(wing ? [[wing.al, wing.ly]] : [])] as [[number, number], [number, number]][],
    [a0, g0, l0, l1, a1, gl, back, bump, wing])
  // (the building's footprint on the ground, in this frame (x = -lay, z = along): the base's pieces and the genkan's corner in stone)
  const footprint = useMemo(() => [...bases.map(([al, ly]) => [-ly[1], al[0], -ly[0], al[1]] as Rect), [-gl, g0, -l0, a1] as Rect], [bases, gl, g0, l0, a1])
  // (and what the developer mode holds a piece in the building inside (item 1313, the owner's 「注意不讓家具超過外面，開發模式移動時須設置屏障」):
  // this footprint, in this group's frame as it stands in the world)
  const floorGroup = useRef<THREE.Group>(null)
  useEffect(() => setShell(footprint, () => {
    const g = floorGroup.current
    if (!g) return null
    g.updateWorldMatrix(true, false)
    return g.matrixWorld.elements.slice()
  }), [footprint])
  // (the fill under the boards: the base's rects (round the kitchen's well when it's sunk), one shell (item 753))
  const fillGeo = useMemo(() => {
    const fill = bases.flatMap(([al, ly]) => (drop > 0 ? minus(al, ly, kitchen) : [[al, ly] as [[number, number], [number, number]]]))
    const o = outlineOf(asRects(fill))
    return shellGeometry(o.runs, o.cells, 0.001 - (baseDrop + 0.004), 0.001, BASE_TILE.along, BASE_TILE.across)
  }, [bases, drop, kitchen, baseDrop])
  useEffect(() => () => fillGeo.dispose(), [fillGeo])
  // (the stone plinth round it (item 744), broken across the doorway, where the stone steps stand out from the genkan's footing)
  const plinth = useMemo(() => plinthPlan(footprint, PLINTH_OUT, [[-gl, a1 - 0.05, -l0, a1 + 2 * STEP_GO + 0.01]]), [footprint, gl, l0, a1])
  // (the gutter along the back (item 959, the owner's 「排水孔要拿掉，要做得像是日式格局那樣長長的一條。」: the toilets' drain of item 755 there
  // taken away): the whole of the plinth's run behind the toilets, from the building's corner to the stock room's base (found by a point
  // just along from that base's plinth); what it takes of the earth kept clear of the tufts and moss)
  const gutter = useMemo(() => {
    if (!back || !bump) return null
    const d = drainSpot(back.wc, bump.ly, back.al[0], PLINTH_OUT, 0.01)
    const run = runAt(plinth.runs, d.x, d.z)
    if (!run) return null
    const out = GUTTER.w + GUTTER.curb + GUTTER_CLEAR
    // (item 1716, the owner's 「水表放後院」: the water meter in the yard behind, out on the earth past the gutter's curb, 0.6 in from the
    // gutter's end by the stock room's base, its face away from the house and its lid propped back toward it (its box 0.32 across and 0.23
    // deep at METER_K, the lid's lean 5 cm more behind): 3 cm clear of the curb, the tufts kept off it)
    const along = run.b[0] > run.a[0] ? -1 : 1
    const meter: [number, number, number] = [run.b[0] + along * 0.6, EARTH_Y, run.a[1] - out - 0.03 - 0.17]
    return { run, meter, line: run.a[1] - out, keep: [[run.a[0] - 0.01, run.a[1] - out, run.b[0] + 0.01, run.a[1] + 0.01], [meter[0] - 0.22, meter[2] - 0.17, meter[0] + 0.22, meter[2] + 0.2]] as Rect[] }
  }, [back, bump, plinth])
  // (item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高，並在後院追加路燈，路燈電費不算本店，晚上會自動亮。」) the ground out to its
  // new edges, and the yard behind laid out from the building's own lines (game/world/yard): the stock room's back door and its steps, the slab, the
  // bins in a row with their backs to the house, the low wall along the lane, the street lamp
  const ground = useMemo(() => streetGround(footprint, PLINTH_OUT, [-gl, -l0], a1), [footprint, gl, l0, a1])
  const yard = useMemo(() => {
    if (!back || !bump || !gutter) return null
    const c1 = counters[1]
    const face = c1.at.clone().addScaledVector(c1.lay.clone().normalize(), farOf(c1)).sub(c.at).dot(c.along.clone().normalize())
    const plan = yardPlan({ stock: [-bump.ly[1], -bump.ly[0]], stockBack: bump.al[0], wall: face - STORE.deep, back: back.al[0], plinthOut: PLINTH_OUT, right: Math.max(gutter.run.a[0], gutter.run.b[0]) },
      { dumpster: DUMPSTER, cart: RECYCLE_CART, drum: FOOD_DRUM }, gutter.keep[1], gutter.line)
    return { plan, feet: yardFeet(plan) }
  }, [back, bump, gutter, counters, c])
  // (where the yard is, for the stock keeper's round, the rain, the cats)
  useLayoutEffect(() => {
    YARD_PLACE.plan = yard?.plan ?? null; YARD_PLACE.ground = ground.all
    // (item 1977: and where a delivery's truck and the owner's scooter stand before the shop; the menu board's middle as the street's cats have it, below)
    const curb = ground.bed[3] + STREET_PLAN.curbW
    YARD_PLACE.park = { ...parking({ left: ground.all[0], front: a1, curb, board: -gl - 0.8876 - 0.22 }), road: curb + ROAD_FROM }
    return () => { YARD_PLACE.plan = null; YARD_PLACE.ground = null; YARD_PLACE.park = null }
  }, [yard, ground, a1, gl])
  /** where the road before the shop starts */
  const roadFrom = ground.bed[3] + STREET_PLAN.curbW + ROAD_FROM
  /** (item 2017) the ground's cut side: its outline, where it's road, lane and the shop's own ground, and where the pipes in it come to */
  const cut = useMemo<CutGround>(() => {
    const slabBack = yard ? Math.min(...yard.plan.slab.map((r) => r[1])) : ground.all[1]
    return { all: ground.all, round: STREET_PLAN.earthRound, road: yard ? roadFrom : 1e9, lane: slabBack + 0.01, shop: [Math.min(...footprint.map((r) => r[1])) - PLINTH_OUT, a1 + PLINTH_OUT], sewer: ROAD_LID.x, gas: GAS_Z,
      water: gutter?.meter[0] ?? 0, power: yard?.plan.lamp.pole[1] ?? 0, bamboo: ground.pot[0] + 0.2 }
  }, [ground, yard, roadFrom, footprint, a1, gutter])
  // (what grows and where the rain stands out there: weeds about the lamp's pole, along the slab's end and by the stones at the front; puddles on the
  // slab before the bins, by the wall's foot and before the pots, and on the road by its gutter)
  const more = useMemo<GroundMore>(() => {
    const p = yard?.plan
    if (!p) return { tufts: [], puddles: [] }
    const [lx, lz] = p.lamp.pole, left = p.slab[0][0], right = Math.max(...p.slab.map((r) => r[2])), g = ground.bed
    return {
      tufts: [[lx - 0.1, lz + 0.08, 4, 1.15], [lx + 0.04, lz - 0.15, 3, 0.9], [left - 0.12, -6.3, 3, 1], [left - 0.09, -5.72, 4, 1.1], [right + 0.12, -6.85, 4, 1.05],
        [right + 0.16, -6.2, 3, 0.85], [right + 0.13, -5.62, 4, 1.1]],
      puddles: [{ x: -2.62, z: -6.6, r: 0.12, turn: 0.12, long: 1.9, y: SLAB_Y }, { x: 0.42, z: -6.52, r: 0.105, turn: 0.5, long: 1.7, y: SLAB_Y }, { x: -1.3, z: p.wall.z[1] + 0.13, r: 0.07, turn: 0.04, long: 2.1, y: SLAB_Y },
        { x: g[0] + 1.35, z: roadFrom + 0.17, r: 0.085, turn: 0.03, long: 2.4, y: ROAD_Y }, { x: 1.05, z: roadFrom + 0.52, r: 0.12, turn: -0.2, long: 1.8, y: ROAD_Y }],
    }
  }, [yard, ground, roadFrom])
  // (the recycling cart (item 853, the owner's 「這邊增加子母回收車」, a red box on the front gravel's end at the building's corner under the
  // sake; its three bins wheelie bins since item 1114, our own since item 1125) and the dumpster (item 1162) stood on the gravel there, their backs to the
  // plinth's foot; item 1976: in the yard behind, their backs to the house and their fronts to the lane, turned round. The editor's Movable sizes a
  // piece about the middle of its foot (DUMPSTER.mid), not its model's origin: it's put that much off for the origin to land where the plan has it)
  const { cartAt, dumpAt } = useMemo(() => {
    const p = yard?.plan, k = RECYCLE_CART, d = DUMPSTER
    if (!p) return { cartAt: null, dumpAt: null }
    const cartAt: [number, number, number] = [p.cart[0], SLAB_Y, p.cart[1] + (1 - k.scale) * (k.z[0] + k.z[1]) / 2]
    const dumpAt: [number, number, number] = [p.dumpster[0] + (1 - d.scale) * d.mid[0], SLAB_Y, p.dumpster[1] + (1 - d.scale) * d.mid[1]]
    return { cartAt, dumpAt }
  }, [yard])
  // (item 1192: the street as a stray cat walks it, from the ground's own lines (guestbar/ground's ShopGround): along the middle of the strip
  // of earth past the bed's curb, round the earth's rounded corners onto its strips along the building's sides (clear of its plinth, its
  // edge and the door's bamboo's pot), 1.3 back along them (a metre till item 1816's box stood by the door's end one: a cat's all there before it); the doorway it crosses; the dumpster's stretch, and where it stands to
  // sniff at its front (its nose there, its feet past the curb); the last stepping stone, on the earth before the door)
  // (item 1281, the owner's 「下雨時，貓咪會快速跑到屋內或是掩體處」: where it sits out the rain under the eave over the door. It sat on the
  // gravel before the steps' left end, the only dry gravel there (the steps' foot to the drip line); item 1615, the owner's 「貓咪躲雨應該是
  // 跑到階梯上，然後它應該是沿著邊邊走。」: up on the upper step at its ends now, and its way there along the building's foot (strayCats'
  // dryWays). Measured, tests/e2e/_steps1615m.mjs (outside git), in this frame: the eave over the doorway from x 0.24 to 1.83, its drip
  // line z 4.37; the upper step's tread from its riser's band (a1 + 0.0135) out to a1 + STEP_GO, 0.2 deep, 0.23 over the gravel, the
  // lower's on out to a1 + 2 STEP_GO, both from x 0.42 to 1.66; the plinth's foot a1 + PLINTH_OUT, on from the recycling cart's end (its
  // face leaning back from there, 2.7 cm in for every 10 up); the menu board an A-frame (its middle 0.888 short of the steps' end and 0.457
  // out from the front, turned 0.35, its feet 0.219 either side across it and 0.216 front to back, each some 4 cm square; its back foot 6.7
  // cm off the plinth's face, nothing a cat fits through behind it; between its boards under the iron stays (0.3 up) 0.27 across); the
  // stone lantern's base from 0.375 short of the steps' end to 4.6 cm short of it, 0.136 to 0.465 out (4 cm off the plinth: nothing behind
  // it either); the bamboo's pot from 0.118 past the steps' other end to 0.365, 0.05 to 0.343 out. Moved in the shop's editor, these want
  // measuring again). Only the end away from where the customers go up and down the steps (`doorWay`: the middle of the sliding door's open
  // way, bar's DOOR_LANE.x in the doorway's frame, taken into this one: 1.30 with the door slid open on its north side, the steps' right half
  // from the street; 0.72 on its south side, item 1664's)
  // (item 1548: the bed and the earth's square as the ground lays them (guestbar/ground's streetGround): the bed on past the door's bamboo's
  // pot, the pot on the gravel; the earth as far past the curb or the plinth on every side. The side strip's line on the pot's side kept
  // past the bed's curb at that end (it was past the pot, standing on the earth there))
  // (item 1976: the bins in the yard behind now: what a cat comes by to sniff at in this corner is the stones and the nandina there (`sniffZ`: its forepaws out past where
  // the ground's eased up to the curb's top (CURB_EASE): 0.1 out, one on that, the other three stood 2 cm up in the air); its lids to jump up onto are on the yard's own
  // street (catYard: game/world/yardCats))
  const { catStreet, catStone, catBed } = useMemo(() => {
    const P = STREET_PLAN
    const { bed: gravel, sq } = ground
    const curbZ = gravel[3] + P.curbW, edgeZ = sq[3]
    const x0 = sq[0], x1 = sq[2]
    /** how far along the front something in the way in's own frame is */
    const alongFront = (x: number) => doorAt(counters, x, 0).sub(c.at).dot(new THREE.Vector3(c.along.z, 0, -c.along.x).normalize())
    const street: CatStreet = { laneZ: (curbZ + edgeZ) / 2, curbZ, sideX: [x0 + 0.13, Math.max(x1 - 0.13, gravel[2] + P.curbW + 0.07)], backZ: a1 - 1.3, round: 0.2,
      door: [-gl, -l0], bins: [gravel[0] + 0.1, gravel[0] + 0.85], sniffZ: curbZ + 0.14,
      lid: null, front: a1, doorWay: alongFront(DOOR_LANE.x) }
    const { gTop, rise } = genkanLevels(D, baseDrop)
    const steps: CatSteps = { x: [-gl + 0.002, -l0 - 0.002], back: a1 + 0.0135, mid: a1 + STEP_GO, foot: a1 + 2 * STEP_GO,
      top: [gTop - rise, gTop - 2 * rise], ground: GRAVEL_Y }
    // (`from`: as far along as it was past the recycling bins' end when they stood there)
    const front: CatFront = { wall: a1 + PLINTH_OUT, from: -gl - 2.62,
      board: { x: -gl - 0.8876, z: a1 + 0.4565, turn: 0.35, feet: [0.219, 0.216], foot: 0.022 },
      lantern: { x: [-gl - 0.375, -gl - 0.046], z: [a1 + 0.1355, a1 + 0.4645] }, pot: { x: [-l0 + 0.118, -l0 + 0.365], z: [a1 + 0.05, a1 + 0.343] },
      // (item 2032: the owner's scooter on its stand before the board, its tail)
      bike: alongFront(STAND_AT[0] + BIKE.low) }
    street.steps = steps
    street.dry = dryWays(street, steps, front)
    // (item 1974, the owner's 「貓咪除了會在階梯以外也會在菜單勘板下避雨」: and under the menu board)
    street.board = boardUnder(front)
    street.boards = boardWays(street, steps, front)
    const stone: CatStone = { x: (-gl - l0) / 2 + 0.04, z: curbZ + 0.03 + P.step.rz, rx: P.step.rx, rz: P.step.rz, turn: -0.1, top: P.step.top }
    // (the bed: from the building's corner (the dumpster's end, 6 cm in from it) along the front to just past the way in; item 1548: on past
    // the bamboo's pot)
    const bed: CatBed = { x: [gravel[0], gravel[2]], z0: curbZ - P.curbW, z1: curbZ, curb: P.curbTop, gravel: GRAVEL_Y }
    return { catStreet: street, catStone: stone, catBed: bed }
  }, [ground, a1, gl, l0, D, baseDrop, counters, c])
  // (item 1786, the owner's 「放門口旁，偶爾小貓會進去玩耍」: the cardboard box; item 1816, his 「紙箱移到這位置」, round to the earth at the foot of the
  // building's side wall; item 2011, his 「把側邊的紙箱與種菜區對調」: in the yard among the cardboard to be collected, its front to the lane, under the roof
  // over it (`eave`, as the yard's street has it, turned half round with it: a cat goes to it in the rain as well: game/world/catBox), and the kitchen's pots
  // where it stood. Measured there (tests/e2e/_box1816.mjs): the side's plinth's foot at x 1.757, the earth's edge at 2.552, the cats' line along it at 2.422)
  const { catBoxAt, catEave } = useMemo<{ catBoxAt: [number, number, number] | null; catEave: Eave | null }>(() => {
    const p = yard?.plan
    if (!p) return { catBoxAt: null, catEave: null }
    const [x0, z0, x1] = roofOver(p)
    return { catBoxAt: [p.paper.x[0] + PAPER.box[0], SLAB_Y + 0.002, p.paper.back + PAPER.box[1]], catEave: { x: [-x1, -x0], z: -z0 } }
  }, [yard])
  const greenBare = useMemo<Rect>(() => [-l0 + PLINTH_OUT, a1 - 0.02 - SIDE_PLOT.back, -l0 + PLINTH_OUT + SIDE_PLOT.out, a1 - 0.02], [l0, a1])
  /** (item 1976) where no tuft grows: under the pots, the yard's concrete, the lamp's pole */
  const bare = useMemo<Rect[]>(() => [greenBare, ...(yard ? [...yard.plan.slab.map((r) => [r[0] - 0.03, r[1] - 0.03, r[2] + 0.03, r[3] + 0.03] as Rect),
    [yard.plan.lamp.pole[0] - 0.08, yard.plan.lamp.pole[1] - 0.08, yard.plan.lamp.pole[0] + 0.08, yard.plan.lamp.pole[1] + 0.08] as Rect] : [])], [greenBare, yard])
  /** (item 1976) the toilets' back wall's stretch along the house, for the lamp's light to be kept out of them */
  const lampShade = useMemo<[number, number]>(() => [bump ? -bump.ly[0] : -L1, -L0], [bump, L0, L1])
  // (the kitchen's cut out of the boards: it lies lower, KitchenPit)
  const piece = (al: [number, number], ly: [number, number], k: string) => minus(al, ly, kitchen).map(([a, l], i) => (
    <FloorPiece key={`${k}${i}`} w={l[1] - l[0]} l={a[1] - a[0]} position={[-(l[0] + l[1]) / 2, 0.004, (a[0] + a[1]) / 2]} />
  ))
  return (
    <group ref={floorGroup} name="room-floor" position={c.at} rotation-y={Math.atan2(c.along.x, c.along.z)}>
      {/* (none of it ever moves: folded together by material, it was some thirty-five draws; made again only if the room's shape changes) */}
      <StaticBatch key={`${a0}|${a1}|${l0}|${l1}|${drop}`}>
      {piece([a0, g0], [l0, l1], 'a')}
      {piece([g0, a1], [gl, l1], 'b')}
      {back && ([[back.ly[0], back.wc[0]], [back.wc[1], back.ly[1]]] as [number, number][]).filter(([p, q]) => q - p > 0.02).map(([p, q], i) => piece(back.al, [p, q], `k${i}`))}
      <ShopBase rects={bases} genkan={[[g0, a1], [l0, gl]]} step={D} drop={baseDrop} plinth={plinth} />
      {/* (the floor's edge, dark, all the way round but where the genkan's kamachi is: from the kamachi's end by the door, round the
          room's open end, along its open side, up the side wall and along the back wall to the genkan, each corner mitred (the owner's: the
          strip along the side wall stopped short of the corner, and the open edges had none)) */}
      <mesh geometry={edging} material={EDGING} />
      {backEdging && <mesh geometry={backEdging} material={EDGING} />}
      {/* (the whole shop's soft shadow on the ground it stands on, under its base and spreading out past it a little: on the earth (item 741:
          the gravel it lay on round the building gone), under the bed before the door) */}
      <mesh position={[-(L0 + L1) / 2 - 0.12, EARTH_Y + 0.0015, (A0 + a1) / 2 + 0.1]} rotation-x={-Math.PI / 2} renderOrder={-1}>
        <planeGeometry args={[(L1 - L0) + 0.9, (a1 - A0) + 0.9]} />
        <meshBasicMaterial map={GROUND_SHADOW} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* (and a solid fill under the boards right down to the base: round the kitchen's well when it's sunk, under the kitchen's dais as
          well when it's raised; nothing to see through between the floor and the base: its sides (the step down into the kitchen too) in
          the base's dark timber boards, its top under the floor's (item 753: one shell round them all, not a box a rect)) */}
      <mesh geometry={fillGeo} material={BASE_TIMBER[1]} />
      {drop > 0 ? <KitchenPit counters={counters} drop={drop} /> : <KitchenDais counters={counters} rise={-drop} />}
      {/* (the genkan's side's low curb of stone, from its stone up to the boards over the footing's side (StoneSide, item 287 and 496), is
          gone (item 539, the owner's 「這塊拿掉」)) */}
      {/* (the room's open end at the door, from the boards down to the footing, is gone (item 407, the owner's 「這片到底是甚麼? 拿掉」): the
          genkan's stone lies 10 cm under the boards, and at the door it stood up over the genkan's stone like a low wall) */}
      </StaticBatch>
      {/* (the ground it stands on: its gravel bed before the door, curb, stepping stones, tufts and the earth round it (items 708, 725, 726,
          741)) */}
      <ShopGround building={footprint} plinth={plinth} plinthOut={PLINTH_OUT} door={[-gl, -l0]} front={a1} stepsFoot={a1 + 2 * STEP_GO} keep={gutter?.keep} bare={bare} more={more} />
      {/* (item 1976: the road before the shop, the back lane and the yard's concrete; the yard's own things, its street lamp; the front's corner planted
          where the bins stood, and the floodlight's pool on the ground there) */}
      {/* (what the back yard's view looks at (data/views), its front out to the lane) */}
      {yard && <group name="look-yard" position={[-1.3, 0, -6.1]} rotation-y={Math.PI} />}
      {/* (the back door as a way out into the rain: game/world/yard's backWay, for the stock keeper's umbrella) */}
      {yard && <group name="look-back-door" position={[backWay(yard.plan).x, 0, backWay(yard.plan).z]} rotation-y={Math.PI} />}
      <Suspense fallback={null}><GroundCut ground={cut} /></Suspense>
      {yard && <Paving all={ground.all} round={STREET_PLAN.earthRound} from={roadFrom} plan={yard.plan} more={yard.feet} />}
      {yard && back && <Suspense fallback={null}>
        <Backyard plan={yard.plan} />
        <PaperArea plan={yard.plan} />
        <SideGarden foot={-l0 + PLINTH_OUT} front={a1 - 0.02} />
        <YardLamp plan={yard.plan} back={back.al[0]} ends={lampShade} top={BACK_TOP - WC_CAP} />
        <FrontGarden left={ground.bed[0]} foot={a1 + PLINTH_OUT} />
      </Suspense>}
      <FloodPool x={ground.bed[0]} road={roadFrom} edge={ground.all[3]} />
      {/* (the gutter along the back: its pebbles and its curb (item 959; the toilets' drain of item 755 there before)) */}
      {gutter && <Movable id="gutter" label="排水溝" ground={EARTH_Y}>
        <ShopGutter a={gutter.run.a[0]} b={gutter.run.b[0]} z={gutter.run.a[1]} capA={gutter.run.convexA} capB={gutter.run.convexB} />
      </Movable>}
      {gutter && <Movable id="watermeter" label="水表" ground={EARTH_Y}>
        <group position={gutter.meter} rotation-y={Math.PI} scale={METER_K}><Suspense fallback={null}><WaterMeter /></Suspense></group>
      </Movable>}
      {/* (the rush mat under the rice by the sake (item 717)) */}
      <Movable id="ricemat" label="草蓆" ground={0}><RiceMat slid={c.slid ?? 0} /></Movable>
      {/* (item 2019: and the low screen along it, the back of a little store) */}
      <Movable id="ricescreen" label="和式小隔板" ground={0}><Suspense fallback={null}><RiceScreen slid={c.slid ?? 0} /></Suspense></Movable>
      {/* (the recycling bins: item 853's cart, wheelie bins for it since item 1114 (ours since 1125); in the yard behind since item 1976) */}
      {cartAt && <Movable id="recyclecart" label="分類回收桶" ground={SLAB_Y} baseScale={RECYCLE_CART.scale}>
        <group position={cartAt} rotation-y={Math.PI}><RecycleCart /></group>
      </Movable>}
      {/* (item 1162: the dumpster; a 子母車's container since item 1182; in the yard behind since item 1976, the first from the back door's steps) */}
      {dumpAt && <Movable id="dumpster" label="子母垃圾桶" ground={SLAB_Y} baseScale={DUMPSTER.scale}>
        <group position={dumpAt} rotation-y={Math.PI}><Dumpster /></group>
      </Movable>}
      {/* (item 1786: the cardboard box, a stray kitten's to play in now and then; in the yard since item 2011) */}
      {catBoxAt && catEave && <Movable id="catbox" label="紙箱" ground={SLAB_Y}>
        <group position={catBoxAt} rotation-y={Math.PI}><CatBox eave={catEave} /></group>
      </Movable>}
      <Cats street={catStreet} stone={catStone} bed={catBed} plan={yard?.plan ?? null} all={ground.all} meter={gutter?.keep[1] ?? null} />
      {/* (item 1190's light over the bins, thrown from where item 1256 took its lamp away, is the floodlight's on the shop front's top since
          item 1368: entrance.tsx's binflood) */}
      {/* the genkan: its stones laid crazy-paving in pebble-wash, the shoe-off stone at the step, the threshold, the polished keyaki step
          (item 185: one flat picture of stones and two thin boards before) */}
      <GenkanFloor x={[-gl, -l0]} z={[g0, a1]} />
    </group>
  )
}
/** (item 1192: now and then a stray cat by on the street before the shop; item 2010: the one that lives in the yard behind, round to the front; item 1208: now and then by night two of them
 * fighting out there) and their yard, its home in it wherever the cardboard stands now (moved in the shop's editor) */
const Cats = memo(function Cats({ street, stone, bed, plan, all, meter }: { street: CatStreet; stone: CatStone; bed: CatBed; plan: YardPlan | null; all: Rect; meter: Rect | null }) {
  const floor = useRef<THREE.Group>(null)
  const paper = usePaperMove(plan, floor)
  /** (item 1976) the yard as the cats go through it: in by the same strips of earth along the building's two ends */
  const yard = useMemo(() => (plan ? yardStreet(plan, { sides: street.sideX, all, meter, lids: DUMPSTER.lid, scale: DUMPSTER.scale, earth: EARTH_Y, front: -street.backZ, paper: paper ?? undefined }) : null),
    [plan, street, all, meter, paper])
  /** (item 2010) and as the one that lives there has it: where it sleeps, plays, rummages and sits, and round to where its way along the front begins (null: not known yet) */
  const home = useMemo(() => (plan && yard && paper !== undefined ? homeMap(plan, yard, -street.backZ, paper) : null), [plan, yard, street, paper])
  return (
    <group ref={floor}>
      <StrayCat street={street} yard={yard} home={home} ground={EARTH_Y} stone={stone} bed={bed} />
      <CatFight street={street} yard={yard} home={home} ground={EARTH_Y} stone={stone} />
    </group>
  )
})
/**
 * The rush mat (茣蓙) under the rice sacks and the sake barrels (item 717, the owner's 「紅框地板鋪草蓆」, bar.ts's RICE_MAT), woven as a real
 * one is (item 766, the owner's 「草蓆要真實且好看些」: it was one flat straw colour ruled with lines, its rush running along it): its rush
 * (藺草) across it, strand by strand (3.5 mm each, each its own straw: a soft gold, some greener, now and then a darker or a paler one), the
 * cotton warp along it every 1.6 cm pinching them, so each strand swells between two warps (the weave's 目) and the warp's thread shows
 * where it crosses over a strand, every other one by turns; a little wear. Its height a picture too, made into its normal map (the strands
 * rounded, the grooves and the pinches sunk), so the light runs along the weave. One tile 30 cm square, repeated over it (seamless). Along
 * its two long sides a binding (縁) of navy cloth with a fine seigaiha in it, a gold line near each edge and the stitches along its inner
 * one, over the mat's edge and down its side, 1.5 mm proud of the rush (not in one plane with it). Two draws: the rush as the plinth's
 * stone is drawn (one program with it), the binding as the gravel (one program).
 */
const MAT_TILE = 0.3, MAT_BIND = { w: 0.055, up: 0.0015, out: 0.002, tile: 0.2 }
const RICE_MAT_LOOK = (() => {
  if (typeof document === 'undefined') return null
  const N = 512, STRANDS = 86, ROWS = 19, sw = N / STRANDS, rh = N / ROWS
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')!
  const hc = document.createElement('canvas'); hc.width = hc.height = N
  const hg = hc.getContext('2d')!
  let seed = 766
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  // (each strand's straw)
  const straws = Array.from({ length: STRANDS }, () => {
    const k = rnd(), j = (rnd() - 0.5) * 14
    const base = k < 0.06 ? [160, 138, 86] : k < 0.15 ? [216, 199, 146] : k < 0.4 ? [186, 178, 114] : [199, 180, 118]
    return base.map((v, i) => Math.max(0, Math.min(255, v + j * 0.7 + (i === 1 ? (rnd() - 0.5) * 6 : 0))))
  })
  const img = g.createImageData(N, N), hImg = hg.createImageData(N, N)
  for (let y = 0; y < N; y++) {
    // (between two warps the strand swells to its middle, pinched at them)
    const swell = Math.pow(Math.sin(Math.PI * ((y % rh) / rh)), 0.6)
    for (let x = 0; x < N; x++) {
      const st = Math.floor(x / sw), round = Math.pow(Math.sin(Math.PI * ((x - st * sw) / sw)), 0.8)
      const [r0, g0, b0] = straws[st]
      // (its grooves and the pinches darker, its crown catching a little of the light)
      const k = 0.78 + 0.22 * round * (0.6 + 0.4 * swell) + (round > 0.93 && swell > 0.85 ? 0.04 : 0)
      const i = (y * N + x) * 4
      img.data[i] = r0 * k; img.data[i + 1] = g0 * k; img.data[i + 2] = b0 * k; img.data[i + 3] = 255
      const h = Math.round(255 * (0.2 + 0.55 * round * (0.55 + 0.45 * swell)))
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = h; hImg.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0); hg.putImageData(hImg, 0, 0)
  // (the warp's thread where it crosses over a strand, every other one by turns: pale cotton, a little raised)
  for (let r = 0; r <= ROWS; r++) {
    const y = r * rh
    for (let st = 0; st < STRANDS; st++) {
      if ((st + r) % 2) continue
      g.fillStyle = 'rgba(234,226,202,0.6)'; g.fillRect(st * sw + 0.8, y - 0.9, sw - 1.6, 1.8)
      hg.fillStyle = 'rgb(140,140,140)'; hg.fillRect(st * sw + 0.8, y - 0.9, sw - 1.6, 1.8)
    }
  }
  // (a little wear: soft patches a shade darker or paler, drawn round the tile's edges so it repeats unseen)
  for (let i = 0; i < 14; i++) {
    const x = rnd() * N, y = rnd() * N, r = 40 + rnd() * 90, dark = rnd() < 0.6
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r)
      gr.addColorStop(0, dark ? 'rgba(96,74,40,0.1)' : 'rgba(240,226,180,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const n = new THREE.CanvasTexture(normalFromHeight(hc, 2.2))
  for (const x of [t, n]) { x.flipY = false; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8 }
  // (its colours in its points too: the folds' shading, item 1050)
  const rush = new THREE.MeshToonMaterial({ color: '#ffffff', map: t, normalMap: n, vertexColors: true })
  rush.name = 'RiceMatRush'
  // (the binding's cloth: along it u (a repeat every MAT_BIND.tile), across it v from its outer edge (0) to its inner (1))
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 64
  const bg = bc.getContext('2d')!
  bg.fillStyle = '#1c2843'; bg.fillRect(0, 0, 256, 64)
  seigaiha(bg, 0, 10, 256, 44, { bg: '#1c2843', line: '#b9c4da', lw: 1, unit: 16, rings: 3 })
  for (const y of [6, 56]) { bg.fillStyle = 'rgba(205,170,92,0.95)'; bg.fillRect(0, y, 256, 2) }
  // (its weave, faint; the stitches along its inner edge)
  for (let y = 0; y < 64; y += 2) { bg.fillStyle = 'rgba(0,0,0,0.08)'; bg.fillRect(0, y, 256, 1) }
  for (let x = 2; x < 256; x += 8) { bg.fillStyle = 'rgba(214,206,186,0.85)'; bg.fillRect(x, 60.5, 4, 1.5) }
  const bt = new THREE.CanvasTexture(bc)
  bt.colorSpace = THREE.SRGBColorSpace
  bt.flipY = false; bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.anisotropy = 8
  const bind = new THREE.MeshToonMaterial({ map: bt })
  bind.name = 'RiceMatBinding'
  return { rush, bind }
})()
/** a quad's two triangles wound to face `n`, its corners' uv given */
function matQuad(pos: number[], nor: number[], uv: number[], p: [number, number, number][], n: [number, number, number], t: [number, number][]) {
  const [a, b, c] = p
  const cr = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
  for (const i of cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...p[i]); nor.push(...n); uv.push(...t[i]) }
}
/**
 * (item 1050, the owner's 「竹蓆會有些皺褶的自然感」: it lay dead flat, a board) the mat's soft folds: only where nothing stands on it (the
 * strip before the sacks and the barrels, z up to FOLD.free: the sacks begin at 2.711, the barrels at 2.824, bar.ts's RICE_MAT), a few
 * folds across it as a mat pushed a little gets them: each a soft ridge (`h` high, `w` its half width) where it lies along the mat (`at`, of
 * its length), a little askew across it (`slant`), never under the floor (a mat doesn't sink); highest mid-strip and gone at its back (under
 * what stands on it), at its ends (its end sides flat) and less at its bound front edge (stiffer). FOLD.nx segments along it, FOLD.rows
 * across the strip. (4 mm of two sines first: under the toon light it didn't show)
 */
// (in the room floor's frame, twice the world's: 1 cm here 2 cm on the floor, each fold 16 to 28 cm across there; narrower, 6 to 9 here, and
// the binding lifted only at its outer edge, the bound front stepped up over each fold, the rush rising through it, broken looking)
const FOLD = { free: 2.68, nx: 30, rows: 3, edge: 0.3, end: 0.08 }
const FOLDS = [{ at: 0.2, h: 0.009, w: 0.12, slant: 0.18 }, { at: 0.47, h: 0.006, w: 0.1, slant: -0.12 }, { at: 0.63, h: 0.004, w: 0.08, slant: 0.3 },
  { at: 0.8, h: 0.01, w: 0.14, slant: 0.1 }]
function matFold(x: number, z: number, x0: number, x1: number, z0: number) {
  if (z >= FOLD.free) return 0
  const s = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
  const across = z <= z0 ? FOLD.edge : FOLD.edge + (1 - FOLD.edge) * Math.sin(Math.PI * Math.min(1, (z - z0) / (FOLD.free - z0)))
  const ends = s(x0, x0 + FOLD.end, x) * s(x1, x1 - FOLD.end, x)
  let h = 0
  for (const f of FOLDS) { const c = x0 + f.at * (x1 - x0) + f.slant * (z - z0); h += f.h * Math.exp(-(((x - c) / f.w) ** 2)) }
  return h * across * ends
}
function matGeo(pos: number[], nor: number[], uv: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}
/**
 * The mat's two shapes: its rush (its top and its four sides, from `y0` to `y1`, its picture laid by where it is: one tile MAT_TILE) and its
 * binding (along its two long sides, z0's and z1's: a top MAT_BIND.w in from the edge and up over the rush, its outer side down past the
 * mat's to `y0` (MAT_BIND.out out from it), the step down onto the rush along its inner edge, and its two ends past the mat's)
 */
function riceMatGeometry(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) {
  const P: number[] = [], N: number[] = [], U: number[] = []
  const u = (x: number) => x / MAT_TILE, v = (z: number) => z / MAT_TILE
  // (item 1050: its top behind the folds (under the sacks and the barrels) one flat quad as it was; the strip before them a grid, folded)
  const zf = Math.min(z1, Math.max(z0, FOLD.free))
  matQuad(P, N, U, [[x0, y1, zf], [x1, y1, zf], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], [[u(x0), v(zf)], [u(x1), v(zf)], [u(x1), v(z1)], [u(x0), v(z1)]])
  matQuad(P, N, U, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0], [[u(x0), v(z0)], [u(x0) + 0.02, v(z0)], [u(x0) + 0.02, v(z1)], [u(x0), v(z1)]])
  matQuad(P, N, U, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], [[u(x1), v(z0)], [u(x1) - 0.02, v(z0)], [u(x1) - 0.02, v(z1)], [u(x1), v(z1)]])
  // (its front side along the folds' foot: a strip a segment at a time, its top edge on the folded top)
  for (let i = 0; i < FOLD.nx; i++) {
    const xa = x0 + ((x1 - x0) * i) / FOLD.nx, xb = x0 + ((x1 - x0) * (i + 1)) / FOLD.nx
    matQuad(P, N, U, [[xa, y0, z0], [xb, y0, z0], [xb, y1 + matFold(xb, z0, x0, x1, z0), z0], [xa, y1 + matFold(xa, z0, x0, x1, z0), z0]], [0, 0, -1],
      [[u(xa), v(z0)], [u(xb), v(z0)], [u(xb), v(z0) + 0.02], [u(xa), v(z0) + 0.02]])
  }
  matQuad(P, N, U, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[u(x0), v(z1)], [u(x1), v(z1)], [u(x1), v(z1) - 0.02], [u(x0), v(z1) - 0.02]])
  const flat = matGeo(P, N, U)
  // (item 1050: the folds shaded in their colour too, as the light falls across them seen from above (the toon light's few steps hid
  // them there): a fold's sides a shade darker by how steep, its crest a touch paler; the rest of the rush as it is (white: its picture))
  flat.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(flat.attributes.position.count * 3).fill(1), 3))
  // (the folded strip: its points, indexed so its normals come out of the folds' slopes (the toon light picks them out), then laid in with the rest)
  const gp: number[] = [], gu: number[] = [], gi: number[] = [], gc: number[] = []
  for (let r = 0; r <= FOLD.rows; r++) {
    const z = z0 + ((zf - z0) * r) / FOLD.rows
    for (let i = 0; i <= FOLD.nx; i++) {
      const x = x0 + ((x1 - x0) * i) / FOLD.nx
      const h = matFold(x, z, x0, x1, z0), e = 0.01
      const slope = Math.abs(matFold(x + e, z, x0, x1, z0) - matFold(x - e, z, x0, x1, z0)) / (2 * e)
      const k = Math.max(0.62, Math.min(1.08, 1 - 6 * slope + 5 * h))
      gp.push(x, y1 + h, z)
      gu.push(u(x), v(z))
      gc.push(k, k, k)
    }
  }
  const wn = FOLD.nx + 1
  for (let r = 0; r < FOLD.rows; r++) for (let i = 0; i < FOLD.nx; i++) {
    const a = r * wn + i, b = a + 1, c = a + wn, d = c + 1
    gi.push(a, c, b, b, c, d)
  }
  const strip = new THREE.BufferGeometry()
  strip.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3))
  strip.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2))
  strip.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3))
  strip.setIndex(gi)
  strip.computeVertexNormals()
  const loose = strip.toNonIndexed()
  strip.dispose()
  const rush = mergeGeometries([flat, loose])!
  flat.dispose(); loose.dispose()
  const bP: number[] = [], bN: number[] = [], bU: number[] = []
  const { w, up, out, tile } = MAT_BIND, top = y1 + up, e0 = x0 - out, e1 = x1 + out, bu = (x: number) => x / tile
  for (const [edge, inn, sd] of [[z0 - out, z0 + w, -1], [z1 + out, z1 - w, 1]] as [number, number, number][]) {
    // (its top, from its outer edge (v 0) to its inner (v 1); its outer side, the cloth's outer band; the step onto the rush; its ends)
    // (item 1050: along the folds, a segment at a time, lifted with the rush under it (the back one, under the sacks and the barrels, flat))
    // (its outer edge lifted as the mat's bound edge is, its inner as the rush is under it there: lifted only at the edge, the rush rose
    // through it over a fold, a gap in the binding)
    const lift = (x: number, z: number) => (sd < 0 ? matFold(Math.min(x1, Math.max(x0, x)), z, x0, x1, z0) : 0)
    const segs = sd < 0 ? FOLD.nx : 1
    for (let i = 0; i < segs; i++) {
      const xa = e0 + ((e1 - e0) * i) / segs, xb = e0 + ((e1 - e0) * (i + 1)) / segs
      const oa = lift(xa, z0), ob = lift(xb, z0), ia = lift(xa, inn), ib = lift(xb, inn)
      matQuad(bP, bN, bU, [[xa, top + oa, edge], [xb, top + ob, edge], [xb, top + ib, inn], [xa, top + ia, inn]], [0, 1, 0], [[bu(xa), 0], [bu(xb), 0], [bu(xb), 1], [bu(xa), 1]])
      matQuad(bP, bN, bU, [[xa, y0, edge], [xb, y0, edge], [xb, top + ob, edge], [xa, top + oa, edge]], [0, 0, sd], [[bu(xa), 0.02], [bu(xb), 0.02], [bu(xb), 0], [bu(xa), 0]])
      matQuad(bP, bN, bU, [[xa, y1 + ia, inn], [xb, y1 + ib, inn], [xb, top + ib, inn], [xa, top + ia, inn]], [0, 0, -sd], [[bu(xa), 1], [bu(xb), 1], [bu(xb), 0.98], [bu(xa), 0.98]])
    }
    for (const [x, nx] of [[e0, -1], [e1, 1]] as [number, number][]) {
      matQuad(bP, bN, bU, [[x, y0, edge], [x, top, edge], [x, top, inn], [x, y0, inn]], [nx, 0, 0], [[0, 0], [0, 0.02], [0.02, 0.02], [0.02, 0]])
    }
  }
  return { rush, bind: matGeo(bP, bN, bU) }
}
const RiceMat = memo(function RiceMat({ slid }: { slid: number }) {
  // (item 1678: where it was laid, the counter's frame slid off it with the kitchen)
  const [x0, x1] = RICE_MAT.x, z0 = RICE_MAT.z[0] + slid, z1 = RICE_MAT.z[1] + slid
  // (its long sides along x; 1 mm over the floor's boards at its foot, its top RICE_MAT.t)
  const geo = useMemo(() => riceMatGeometry(x0, x1, z0, z1, 0.001, RICE_MAT.t), [x0, x1, z0, z1])
  useEffect(() => () => { geo.rush.dispose(); geo.bind.dispose() }, [geo])
  if (!RICE_MAT_LOOK) return null
  return (
    <group name="rice-mat">
      <mesh geometry={geo.rush} material={RICE_MAT_LOOK.rush} receiveShadow raycast={() => null} />
      <mesh geometry={geo.bind} material={RICE_MAT_LOOK.bind} receiveShadow raycast={() => null} />
    </group>
  )
})
/**
 * The genkan's floor and step (blender/genkanfloor.py, item 185, the owner's, 2026-11-15: "the genkan's doorway, its stone step and floor,
 * too plain"; it was one flat picture of a grid of grey slabs in thick pale joints, and the step two thin dark boards): natural stones laid
 * crazy-paving, each its own outline, tint (its points' colour) and chamfer, each a little domed (item 265), in a pebble-wash (洗い出し) seen in
 * the joints; a rush rug lying on it (item 264: the doormat and the shoe-off stone that stood at the step are gone; people stand on the rug:
 * bar.ts's GENKAN_RUG, genkanY); a dark granite threshold across the
 * doorway; and the step's edge (上框), a polished keyaki beam along both open sides, mitred at the corner. Modelled in RoomFloor's own frame,
 * the genkan as it is (x 0.42..1.6569, z 2.4..3.7155); fitted to it as it is now, if that's changed. Toon-shaded as the room is, its pictures'
 * relief in their normal maps; one draw for each of its three materials (stone, pebbles, wood)
 */
const GENKAN_FLOOR_URL = import.meta.env.BASE_URL + 'models/genkanFloor.glb'
useGLTF.preload(GENKAN_FLOOR_URL)
/** how far under the genkan's stone its pebble-wash lies (the model's), for the walls' foot and the base to reach down to */
export const GENKAN_SUNK = 0.012
/** the genkan's stone and the two steps down from it (ShopBase): its top, from how far down it lies (`step`); the base's foot under the
 * steps, from how far down the base's top lies (`drop`); each step's rise, a third of the way down (item 1615: the stray cats' too, up and
 * down them) */
const genkanLevels = (step: number, drop: number) => {
  const gTop = -step - GENKAN_SUNK - 0.004, gFoot = -drop - 0.003 - 0.33
  return { gTop, gFoot, rise: (gTop - gFoot) / 3 }
}
const GENKAN_MODELLED = { x: [0.42, 1.6569], z: [2.4, 3.7155] }
const GenkanFloor = memo(function GenkanFloor({ x, z }: { x: [number, number]; z: [number, number] }) {
  const gltf = useGLTF(GENKAN_FLOOR_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const r = (gltf.scene.getObjectByName('GenkanRoot') ?? gltf.scene).clone(true)
    // (the shoe-off stone and the threshold their own material (the same pictures), so they're drawn apart from the flat stones and take the
    // room's ink line round them as the step does: a raised stone the floor's colour, unlined, didn't show as one)
    const made = new Map<string, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      const raised = /Kutsunugi|Sill/.test(m.name)
      const key = `${src.uuid}|${raised}`
      let t = made.get(key)
      if (!t) {
        t = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map ?? null, normalMap: src.normalMap ?? null, vertexColors: !!m.geometry.attributes.color })
        if (src.normalMap) (t as THREE.MeshToonMaterial).normalScale.set(0.8, 0.8)
        t.name = src.name + (raised ? 'Raised' : '')
        made.set(key, t)
      }
      m.material = t
      m.receiveShadow = true
      // (what stands up off the floor throws its shadow: the shoe-off stone, the threshold and the step; the flat stones don't)
      m.castShadow = raised || /Kamachi/.test(m.name)
    })
    inkModel(r, (m) => !/Kutsunugi|Sill|Kamachi/.test(m.name), { width: 0.0008, weld: true })
    return mergeByMaterial(r)
  }, [gltf])
  // (fitted to the genkan as it is: the same as modelled, unless the room's been laid out otherwise)
  const sx = (x[1] - x[0]) / (GENKAN_MODELLED.x[1] - GENKAN_MODELLED.x[0]), sz = (z[1] - z[0]) / (GENKAN_MODELLED.z[1] - GENKAN_MODELLED.z[0])
  return (
    <group position={[x[0] - GENKAN_MODELLED.x[0] * sx, 0, z[0] - GENKAN_MODELLED.z[0] * sz]} scale={[sx, 1, sz]}>
      <primitive object={obj} />
    </group>
  )
})

// (drawn again only when their own props change, not each time the page above them redraws: while the shop's open that's many times a second)
export const DiningFloor = memo(DiningFloorImpl)
export const RoomFloor = memo(RoomFloorImpl)
