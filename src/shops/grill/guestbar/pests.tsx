/**
 * Cockroaches and rats (item 1181, the owner's 「增加一些要素，如果環境太髒亂可以會有蟑螂+老鼠，會影響評價。」): game/world/pests' pressure
 * kept from the shop's mess a game minute at a time (the plates piled in the sink, the places left uncleared, the bins by the sink, the
 * toilets' dirt, the water on the floor: grimeOf), and the pests it brings (pestsOf) running about the floor in the bar's frame: out from
 * under the sink's cabinet by the bins, along its foot, stopping and running on; the third cockroach and the second rat out along the foot
 * of the first counter, among the customers' feet. As the mess is cleaned up they go back in where they came from. Where they are is kept
 * (PESTS.out) for the customers near one to see it (GuestBar3D: they mind it, 'pest', and say so; the chef says so as the first one shows).
 * Made of a few plain shapes, the colours on their points, one draw a cockroach and two a rat; all of them made as the shop's loaded (no
 * program to compile in the evening: warmLater), shrunk to nothing while they're away.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { grimeOf, pestsOf, pestStep } from '@/game/world/pests'
import { SEATS_UNCLEARED, SINK, SINK_BIN, SPILLS, TOILETS, seatsOf, type Counter } from '@/shops/grill/bar'
import { getClock } from '@/ui/kit/clockStore'
import { warmLater } from '@/scene/render/Prewarm'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'

export type PestKind = 'roach' | 'rat'
/** the pests' pressure (0..1), the shop's grime last worked out, and where each one out is just now (the bar's frame, on the floor; `shown`:
 * out in the open, not in its hole) */
export const PESTS = { p: 0, grime: 0, out: [] as { kind: PestKind; x: number; z: number }[], counts: { roaches: 0, rats: 0 } }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __pests?: typeof PESTS }).__pests = PESTS

/** a shape's points all one colour (for merging into one mesh of its colours) */
function tinted(g: THREE.BufferGeometry, hex: string) {
  const c = new THREE.Color(hex)
  const out = g.index ? g.toNonIndexed() : g
  if (out !== g) g.dispose()
  const n = out.attributes.position.count, col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
  out.setAttribute('color', new THREE.BufferAttribute(col, 3))
  out.deleteAttribute('uv')
  return out
}
/** a shape moved and turned into place */
const placed = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))
/** a cockroach (the bar's units, its head toward +z, its feet on y 0): its shell a flattened oval, dark glossy brown, a little lighter at its
 * head's shield; six legs splayed, two long feelers. 5 cm (as a big one is, a little more, to be seen at all from where the camera is) */
function roachGeometry() {
  const parts = [
    tinted(placed(new THREE.SphereGeometry(0.5, 8, 5), 0, 0.007, 0, 0, 0, 0, 0.024, 0.011, 0.05), '#3a1a0c'),
    tinted(placed(new THREE.SphereGeometry(0.5, 6, 4), 0, 0.007, 0.024, 0, 0, 0, 0.018, 0.008, 0.014), '#5a2c14'),
  ]
  // (the legs, three a side, each a thin bar out and back from under the shell, its foot on the floor)
  for (const s of [-1, 1]) for (const [z, a] of [[0.012, 0.6], [0, 0.05], [-0.012, -0.5]] as const) {
    parts.push(tinted(placed(new THREE.BoxGeometry(0.03, 0.0025, 0.0025), s * 0.018, 0.004, z + Math.sin(a) * 0.01, 0, -s * a, s * -0.25), '#2a1208'))
  }
  // (the feelers, long and swept back over its sides)
  for (const s of [-1, 1]) parts.push(tinted(placed(new THREE.BoxGeometry(0.0015, 0.0015, 0.045), s * 0.01, 0.01, 0.05, 0.25, s * 0.35, 0), '#2a1208'))
  const g = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return g
}
/** a rat (the bar's units, its nose toward +z, its feet on y 0): its body a long round lump, grey-brown; its head a cone to its pink nose,
 * two round pink ears, its eyes black beads; 17 cm its body and head. Its tail apart (it swings): a thin pink taper back from its rump */
function ratGeometry() {
  const parts = [
    tinted(placed(new THREE.SphereGeometry(0.5, 10, 7), 0, 0.032, 0, 0, 0, 0, 0.07, 0.06, 0.13), '#6f665d'),
    tinted(placed(new THREE.ConeGeometry(0.028, 0.065, 8), 0, 0.034, 0.088, Math.PI / 2, 0, 0), '#7a7067'),
    tinted(placed(new THREE.SphereGeometry(0.006, 6, 4), 0, 0.034, 0.121), '#c99a92'),
  ]
  for (const s of [-1, 1]) {
    parts.push(tinted(placed(new THREE.CylinderGeometry(0.014, 0.014, 0.003, 8), s * 0.02, 0.056, 0.07, Math.PI / 2 - 0.3, 0, s * 0.4), '#c99a92'))
    parts.push(tinted(placed(new THREE.SphereGeometry(0.0045, 6, 4), s * 0.016, 0.044, 0.098), '#0c0c0c'))
  }
  // (its four little feet under it)
  for (const [x, z] of [[-0.024, 0.04], [0.024, 0.04], [-0.026, -0.04], [0.026, -0.04]] as const) parts.push(tinted(placed(new THREE.BoxGeometry(0.012, 0.012, 0.02), x, 0.006, z), '#c99a92'))
  const g = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return g
}
function tailGeometry() {
  // (from its root at the origin back along -z, tapering, a little down to the floor)
  return tinted(placed(new THREE.CylinderGeometry(0.0025, 0.007, 0.16, 5, 1), 0, 0, -0.08, Math.PI / 2, 0, 0), '#c99a92')
}
const MAT = new THREE.MeshToonMaterial({ vertexColors: true })
MAT.name = 'PestColours'

/** a place they run: where they come out from and go back into (`hole`, hidden under something), and the way they run out there and back */
type Run = { hole: THREE.Vector3; way: THREE.Vector3[] }
type Pest = { kind: PestKind; run: number; obj: THREE.Group; tail: THREE.Object3D | null; on: boolean; leaving: boolean
  pos: THREE.Vector3; yaw: number; at: number; dir: number; pause: number; k: number; wig: number }
/** how fast each runs (the bar's units a second), how long it stops between runs (s, at least and at most more) */
const SPEED: Record<PestKind, number> = { roach: 0.55, rat: 0.85 }
const PAUSE: Record<PestKind, [number, number]> = { roach: [0.3, 1.6], rat: [0.6, 2.2] }
/** which of the runs each one out takes, in the order they come: the cockroaches the sink's two then the counter's; the rats the sink's then
 * the counter's */
const RUN_OF: Record<PestKind, number[]> = { roach: [0, 1, 2], rat: [1, 2] }

export const Pests = memo(function Pests({ counters }: { counters: Counter[] }) {
  const scene = useThree((s) => s.scene)
  const root = useRef<THREE.Group>(null)
  const pool = useMemo(() => {
    const roachG = roachGeometry(), ratG = ratGeometry(), tailG = tailGeometry()
    const make = (kind: PestKind): Pest => {
      const obj = new THREE.Group()
      const body = new THREE.Mesh(kind === 'roach' ? roachG : ratG, MAT)
      body.raycast = NO_RAY
      obj.add(body)
      let tail: THREE.Object3D | null = null
      if (kind === 'rat') {
        const t = new THREE.Mesh(tailG, MAT)
        t.raycast = NO_RAY
        const hold = new THREE.Group()
        hold.position.set(0, 0.03, -0.06)
        hold.add(t)
        obj.add(hold)
        tail = hold
      }
      obj.scale.setScalar(0)
      return { kind, run: 0, obj, tail, on: false, leaving: false, pos: new THREE.Vector3(), yaw: 0, at: 0, dir: 1, pause: 0, k: 0, wig: Math.random() * 10 }
    }
    return { list: [make('roach'), make('roach'), make('roach'), make('rat'), make('rat')], geos: [roachG, ratG, tailG] }
  }, [])
  useEffect(() => () => { for (const g of pool.geos) g.dispose() }, [pool])
  // (made as the shop's loaded: their program compiled then, not the evening the first one shows)
  useEffect(() => { for (const x of pool.list) warmLater(x.obj) }, [pool])
  const seats = useMemo(() => seatsOf(counters), [counters])
  /** the runs (the bar's frame), found once the sink and its bins are there (looked for again every few seconds till they are) */
  const runs = useRef<{ list: Run[]; y: number[]; looked: number } | null>(null)
  const findRuns = () => {
    const r = root.current, par = r?.parent
    if (!r || !par) return null
    let front: THREE.Object3D | null = null, mouth: THREE.Object3D | null = null, rec: THREE.Object3D | null = null, stool: THREE.Object3D | null = null
    scene.traverse((q) => {
      if (!front && q.name === 'SinkBinFront') front = q
      if (!mouth && q.name === 'SinkBinTop') mouth = q
      if (!rec && q.name === 'SinkBinRecTop') rec = q
      if (!stool && q.name === 'StepStoolTop') stool = q
    })
    if (!front || !mouth || !rec) return null
    r.updateWorldMatrix(true, false)
    const local = (q: THREE.Object3D) => r.worldToLocal(q.getWorldPosition(new THREE.Vector3()))
    const f = local(front), m = local(mouth), c = local(rec)
    // (the kitchen's floor there: the step stool's foot's height, or the bins' front's)
    const floorY = stool ? r.worldToLocal((stool as THREE.Object3D).parent!.getWorldPosition(new THREE.Vector3())).y : f.y
    const along = m.clone().sub(c).setY(0).normalize(), out = f.clone().sub(m.clone().add(c).multiplyScalar(0.5)).setY(0).normalize()
    const at = (a: number, o: number) => f.clone().setY(floorY).addScaledVector(along, a).addScaledVector(out, o)
    // (the sink's two: out from under its cabinet past the rubbish bin, along the bins' feet and back; and along the cabinet's foot the
    // other way, out toward the kitchen's floor)
    const sinkA: Run = { hole: at(0.45, -0.12), way: [at(0.4, 0.08), at(0.05, 0.12), at(-0.35, 0.1), at(-0.55, 0.16)] }
    const sinkB: Run = { hole: at(0.45, -0.12), way: [at(0.5, 0.1), at(0.75, 0.16), at(1.05, 0.12), at(1.25, 0.22)] }
    // (the first counter's: along the foot of its front, under the customers' places, out from under its end; its floor the room's)
    const c0 = counters[0], own = seats.filter((s) => s.counter === 0)
    let bar: Run | null = null
    if (own.length >= 2) {
      const foot = (s: (typeof own)[number]) => s.stool.clone().lerp(s.mid.clone().setY(s.stool.y), 0.55).setY(0)
      const first = foot(own[0]), last = foot(own[Math.min(own.length - 1, 4)])
      const edge = c0.along.clone().setY(0).normalize()
      bar = { hole: first.clone().addScaledVector(edge, -0.35 * Math.sign(last.clone().sub(first).dot(edge) || 1)), way: [first, first.clone().lerp(last, 0.35), first.clone().lerp(last, 0.7), last] }
    }
    const list = [sinkA, sinkB, bar ?? sinkB]
    return { list, y: [floorY, floorY, bar ? 0 : floorY], looked: performance.now() }
  }
  const last = useRef<number | null>(null)
  const sinceLook = useRef(0)
  useFrame((_, dt0) => {
    const dt = tick(Math.min(dt0, 0.1))
    sinceLook.current += dt0
    // (the pressure, a game minute at a time, from the shop's mess now; time skipped over (a night) taken as up to four hours of it)
    if (sinceLook.current > 1) {
      sinceLook.current = 0
      const ck = getClock(), now = ck.day * 1440 + ck.minute
      const mins = last.current === null ? 0 : Math.max(0, Math.min(240, now - last.current))
      last.current = now
      PESTS.grime = grimeOf({ sinkPlates: SINK.dirt.length, uncleared: SEATS_UNCLEARED.size, rubbish: SINK_BIN.b.rubbish, recycle: SINK_BIN.b.recycle,
        toiletDirt: (1 - TOILETS.m.room.clean) + (1 - TOILETS.f.room.clean), spills: SPILLS.list.length })
      PESTS.p = pestStep(PESTS.p, PESTS.grime, mins)
      PESTS.counts = pestsOf(PESTS.p)
      if (!runs.current) runs.current = findRuns()
    }
    const rs = runs.current
    if (!rs) return
    // (as many out as the pressure has, each kind: one more set off from its hole, or the last one out sent back into it)
    for (const kind of ['roach', 'rat'] as const) {
      const want = kind === 'roach' ? PESTS.counts.roaches : PESTS.counts.rats
      const mine = pool.list.filter((x) => x.kind === kind)
      const out = mine.filter((x) => x.on && !x.leaving).length
      if (out < want) {
        const x = mine.find((q) => !q.on)
        if (x) {
          const n = mine.indexOf(x)
          x.run = RUN_OF[kind][n] ?? 0
          const run = rs.list[x.run]
          x.on = true; x.leaving = false; x.at = 0; x.dir = 1; x.pause = 0; x.k = 0
          x.pos.copy(run.hole).setY(rs.y[x.run])
        }
      } else if (out > want) {
        const x = [...mine].reverse().find((q) => q.on && !q.leaving)
        if (x) x.leaving = true
      }
    }
    // (each one out: along its way, a stop now and then, back the other way at its ends; one going back, along its way back to its hole)
    PESTS.out.length = 0
    for (const x of pool.list) {
      if (!x.on) { x.obj.scale.setScalar(0); continue }
      const run = rs.list[x.run], y = rs.y[x.run]
      const target = x.leaving ? run.hole : x.at === 0 && x.k < 1 ? run.way[0] : run.way[x.at]
      if (x.pause > 0) x.pause -= dt
      else {
        const to = target.clone().setY(y), d = to.clone().sub(x.pos), len = d.length(), step = SPEED[x.kind] * dt
        if (len > 1e-4) x.yaw = Math.atan2(d.x, d.z)
        if (len <= step) {
          x.pos.copy(to)
          if (x.leaving) { x.on = false; x.obj.scale.setScalar(0); continue }
          if (x.k < 1) x.k = 1
          else {
            // (at a point on its way: on to the next, back at its ends; and a stop there now and then)
            if (x.at + x.dir < 0 || x.at + x.dir >= run.way.length) x.dir = -x.dir
            x.at += x.dir
            if (Math.random() < 0.6) { const [lo, hi] = PAUSE[x.kind]; x.pause = lo + Math.random() * (hi - lo) }
          }
        } else x.pos.addScaledVector(d, step / len)
      }
      x.wig += dt
      x.obj.position.copy(x.pos)
      // (a cockroach jitters as it runs; a rat's body bobs and its tail swings)
      const running = x.pause <= 0
      x.obj.rotation.set(0, x.yaw + (x.kind === 'roach' && running ? Math.sin(x.wig * 40) * 0.12 : 0), 0)
      x.obj.position.y += x.kind === 'rat' && running ? Math.abs(Math.sin(x.wig * 18)) * 0.006 : 0
      if (x.tail) x.tail.rotation.y = Math.sin(x.wig * (running ? 9 : 2)) * (running ? 0.45 : 0.2)
      x.obj.scale.setScalar(1)
      // (out in the open once it's past its hole's mouth)
      if (x.k >= 1 || x.pos.distanceTo(run.hole) > 0.12) PESTS.out.push({ kind: x.kind, x: x.pos.x, z: x.pos.z })
    }
  })
  return (
    <group ref={root} name="pests">
      {pool.list.map((x, i) => <primitive key={i} object={x.obj} />)}
    </group>
  )
})
