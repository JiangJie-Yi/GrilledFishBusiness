// (item 1960) What those living upstairs take up and put back, where it lies while nobody has it: the pads on the console's dock, their phones on the charger, their mugs on the table, the stick
// vacuum in its dock, the stuffed fish on its stool, the towels as they're hung out and the clothes as they're folded, what's left of the washing in its basket; a box
// half packed by the stair's head while two of them get on so badly that one's about to move out. All of
// it one draw, and its lines another, however much of it there is just now: the shapes put together once, the list of which are drawn written again as it changes.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SPOTS, seatOf } from '@/game/staff/dormPlaces'
import { MUG_AT, VAC, hungAt } from '@/game/staff/dormPoses'
import { pairKey } from '@/game/staff/affinity'
import { TIES_NOW } from '@/game/world/dormNow'
import { nameOver } from '@/shops/grill/bar'
import { AT_HOME } from './homeNow'
import type { Life } from './life'

/** a figure's own measure in the room's metres (DormRoom's FIG_SCALE): what's made to its hands is as big wherever it lies */
const FIG = 0.823, FLOOR = 0.055
const mat4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = FIG) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s))
/** something a figure stood (or sat, `up` off the floor) at a place would have at (x, y, z) of its own frame, in the room's */
const from = (at: { x: number; z: number; yaw: number }, up: number, x: number, y: number, z: number, ry = 0) => {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw)
  return mat4(at.x + FIG * (x * c + z * s), up + FIG * y, at.z + FIG * (z * c - x * s), 0, at.yaw + ry)
}
/** where each of it lies: put into the room's frame, none for what the model has in its place already */
function lying(): { name: string; at: THREE.Matrix4 | null }[] {
  const out: { name: string; at: THREE.Matrix4 | null }[] = [{ name: 'LifePad0', at: null }, { name: 'LifePad1', at: null }]
  for (let k = 0; k < 3; k++) out.push({ name: `LifePhone${k}`, at: null })
  // (sat on a cushion, 7 cm of it under them and 3 into it)
  for (let k = 0; k < 3; k++) out.push({ name: `LifeMug${k}`, at: from(seatOf(k), FLOOR + 0.04, MUG_AT[0], MUG_AT[1], MUG_AT[2]) })
  out.push({ name: 'LifeVac', at: from(SPOTS.dock, FLOOR, 0.02, VAC.up, 0.37) }, { name: 'LifeVacHead', at: from(SPOTS.dock, FLOOR, 0.02, VAC.up - VAC.len, 0.37) })
  // (on its side along the little stool by the shelf (item 2031: on the safe's top, before the safe went to the owner's desk), on its folded blanket)
  out.push({ name: 'HeldFish', at: mat4(-0.837, 0.432, -1.15, -Math.PI / 2, 0.1 + Math.PI / 2, Math.PI / 2, 0.75) })
  for (let n = 0; n < 4; n++) out.push({ name: `LifeTowel${n}`, at: from(SPOTS.rack, FLOOR, hungAt(n), 0.662, 0.46) })
  for (let n = 0; n < 5; n++) out.push({ name: `LifePile${n}`, at: null })
  for (let n = 0; n < 4; n++) out.push({ name: `LifeWash${n}`, at: null })
  out.push({ name: 'LifeWashSleeve', at: null }, { name: 'LifeBox', at: null })
  return out
}
/** (item 2031) the vacuum as it stands in its dock, for its lit copy (rooms/dorm/lit): its shapes and where they are in the room */
export const dockedVac = (life: Life) => lying().flatMap((t) => { const p = /^LifeVac/.test(t.name) ? life.part(t.name, true) : null; return p && t.at ? [{ geo: p.geo, at: t.at }] : [] })
/** the box half packed, named when it's pointed at: what it means, and that there's something to be done about it yet */
const BOX_TIP = nameOver('收到一半的私物箱', '有人在找房子了。點他們其中一個，找兩人談談')
/** the washing's basket this full (of nine) shows each of its lumps, the lowest first, and the sleeve over its rim */
const LUMPS = [1, 3, 5, 8, 6]
/** one of the lists drawn (the shapes or their lines): all of it, and where each thing's part of it is */
type Lot = { geo: THREE.BufferGeometry; all: Uint32Array; from: number[]; to: number[] }
function lotOf(geos: THREE.BufferGeometry[]): Lot {
  const from_: number[] = [], to: number[] = []
  let n = 0
  for (const g of geos) { from_.push(n); n += g.index ? g.index.count : g.attributes.position.count; to.push(n) }
  const geo = mergeGeometries(geos.map((g) => (g.index ? g : g.clone().setIndex([...Array(g.attributes.position.count).keys()]))))!
  const all = Uint32Array.from(geo.index!.array)
  geo.index!.setUsage(THREE.DynamicDrawUsage)
  return { geo, all, from: from_, to }
}
/** only those of `mask` drawn */
function show(l: Lot, mask: number) {
  const idx = l.geo.index!
  let n = 0
  for (let i = 0; i < l.from.length; i++) if (mask & (1 << i)) for (let k = l.from[i]; k < l.to[i]; k++) idx.array[n++] = l.all[k]
  l.geo.setDrawRange(0, n)
  idx.needsUpdate = true
}
const bare = (g: THREE.BufferGeometry, keep: readonly string[]) => {
  const out = new THREE.BufferGeometry()
  for (const a of keep) out.setAttribute(a, g.attributes[a])
  if (g.index) out.setIndex(g.index)
  return out
}

export function LooseThings({ life, mat, living }: { life: Life; mat: THREE.Material; living: readonly { id: string }[] }) {
  const made = useMemo(() => {
    const things = lying(), shapes: THREE.BufferGeometry[] = [], lines: THREE.BufferGeometry[] = []
    let ink: THREE.Material | null = null
    for (const t of things) {
      const p = life.part(t.name, true)!
      const put = (g: THREE.BufferGeometry, keep: readonly string[]) => { const c = bare(g, keep).clone(); return t.at ? c.applyMatrix4(t.at) : c }
      shapes.push(put(p.geo, ['position', 'normal', 'uv'])); lines.push(put(p.ink.geometry, ['position', 'normal']))
      ink = p.ink.material as THREE.Material
    }
    const bx = shapes.at(-1)!, box = { mid: new THREE.Vector3(), size: new THREE.Vector3() }
    bx.computeBoundingBox(); bx.boundingBox!.getCenter(box.mid); bx.boundingBox!.getSize(box.size)
    const body = lotOf(shapes), line = lotOf(lines)
    for (const g of [...shapes, ...lines]) g.dispose()
    const a = new THREE.Mesh(body.geo, mat), b = new THREE.Mesh(line.geo, ink!)
    a.name = 'dorm-loose'; b.name = 'dorm-loose-ink'
    a.castShadow = a.receiveShadow = true
    a.raycast = b.raycast = () => {}
    // (drawn whatever's in the list: its bounds the whole list's)
    body.geo.computeBoundingSphere(); line.geo.computeBoundingSphere()
    const g = new THREE.Group()
    g.add(a, b)
    return { g, body, line, box, at: new Map(things.map((t, i) => [t.name, i])) }
  }, [life, mat])
  useEffect(() => () => { made.body.geo.dispose(); made.line.geo.dispose() }, [made])
  const was = useRef(-1), packing = useRef(false)
  // (nothing there to point at while nobody's packing)
  const felt = useMemo(() => function (this: THREE.Mesh, r: THREE.Raycaster, hits: THREE.Intersection[]) { if (packing.current) THREE.Mesh.prototype.raycast.call(this, r, hits) }, [])
  // (another's shapes put in its place: the list written again for them)
  useEffect(() => { was.current = -1 }, [made])
  useFrame(() => {
    const h = AT_HOME.h, at = made.at
    let mask = 0, pads = 0, vac = false, fish = false
    const on = (name: string) => { const i = at.get(name); if (i !== undefined) mask |= 1 << i }
    for (const p of h.who.values()) { if (p.hold === 'pad') pads++; if (p.hold === 'vacuum') vac = true; if (p.hold === 'fish') fish = true }
    if (pads < 2) on('LifePad0')
    if (pads < 1) on('LifePad1')
    for (let k = 0; k < Math.min(3, living.length); k++) {
      const p = h.who.get(living[k].id)
      // (their phone on the charger while they're abed, in their pocket or their hand otherwise; their mug on the table while it's out)
      if (AT_HOME.abed[k]) on(`LifePhone${k}`)
      if (AT_HOME.table && p?.hold !== 'mug') on(`LifeMug${k}`)
    }
    if (!vac) { on('LifeVac'); on('LifeVacHead') }
    if (!fish) on('HeldFish')
    const w = h.wash, left = w.clothes + w.towels
    for (let n = 0; n < w.hung; n++) on(`LifeTowel${n}`)
    for (let n = 0; n < w.piled; n++) on(`LifePile${n}`)
    packing.current = false
    for (let i = 1; i < living.length; i++) for (let j = 0; j < i; j++) if (TIES_NOW.ties[pairKey(living[j].id, living[i].id)]?.omen) packing.current = true
    if (packing.current) on('LifeBox')
    LUMPS.forEach((least, n) => { if (left >= least) on(n < 4 ? `LifeWash${n}` : 'LifeWashSleeve') })
    if (mask === was.current) return
    was.current = mask
    show(made.body, mask); show(made.line, mask)
  })
  return (
    <group>
      <primitive object={made.g} />
      <mesh position={made.box.mid} visible={false} raycast={felt} {...BOX_TIP}><boxGeometry args={[made.box.size.x, made.box.size.y, made.box.size.z]} /></mesh>
    </group>
  )
}
