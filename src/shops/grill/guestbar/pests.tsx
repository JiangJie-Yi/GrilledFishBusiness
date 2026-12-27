/**
 * Cockroaches and rats (item 1181, the owner's 「增加一些要素，如果環境太髒亂可以會有蟑螂+老鼠，會影響評價。」): game/world/pests' pressure
 * kept from the shop's mess a game minute at a time (the plates piled in the sink, the places left uncleared, the bins by the sink, the
 * toilets' dirt, the water on the floor: grimeOf), and the pests it brings (pestsOf) running about the floor in the bar's frame: out from
 * under the sink's cabinet by the bins, along its foot, stopping and running on; the third cockroach and the second rat out along the foot
 * of the first counter, among the customers' feet. As the mess is cleaned up they go back in where they came from. Where they are is kept
 * (PESTS.out) for the customers near one to see it (GuestBar3D: they mind it, 'pest', and say so; the chef says so as the first one shows).
 * The cockroaches (items 1390 and 1408, the owner's model of one and 「100面即可，然後看能不能一隻模型 多用，有點像是特效的用法，省資源」): the
 * owner's made again as 96 triangles (blender/roach.py), one model for them all, used as an effect's particles are: every one about written
 * into one mesh each frame, its legs and feelers where they are in its stride (roachSwarm), one draw for them all and none while none's about
 * (it was one draw each, 196 triangles of plain shapes, its legs stuck out still). The rats the same way since item 1997 (guestbar/rat, blender/rat.py). All made as the
 * shop's loaded (no program to compile in the evening: warmLater). (Item 1976, the owner's 「將垃圾桶往後院移動」) A third rat, the first sign of them, by the
 * bins in the yard behind by night (game/world/pests' yardRat): out from under the dumpster along the bins' feet to the pots and back, in again from a cat or
 * anyone at the bins; out there no customer sees it.
 */
import { memo, Suspense, useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { grimeOf, legLift, legSwing, pestsOf, pestStep, ratStop, yardRat } from '@/game/world/pests'
import { isNight } from '@/game/world/clock'
import { SLAB_Y } from '@/game/world/yard'
import { SEATS_DIRTY, SINK, SINK_BIN, SPILLS, TOILETS, seatsOf, type Counter } from '@/shops/grill/bar'
import { getClock } from '@/ui/kit/clockStore'
import { warmLater } from '@/scene/render/Prewarm'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { OnTread } from '@/scene/people/tread'
import { CATS_OUT } from './strayCat'
import { BACK_LEAF, YARD_PLACE, floorToBar } from './yardPlace'
import { ratPack, ratStill, type RatPack, type RatPose } from './rat'

export type PestKind = 'roach' | 'rat'
/** the pests' pressure (0..1), the shop's grime last worked out, and where each one out is just now (the bar's frame, on the floor; `shown`:
 * out in the open, not in its hole) */
export const PESTS = { p: 0, grime: 0, out: [] as { kind: PestKind; x: number; z: number }[], counts: { roaches: 0, rats: 0 } }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __pests?: typeof PESTS }).__pests = PESTS

const ROACH_URL = import.meta.env.BASE_URL + 'models/roach.glb'
useGLTF.preload(ROACH_URL)
const RAT_URL = import.meta.env.BASE_URL + 'models/rat.glb'
useGLTF.preload(RAT_URL)
/** the most cockroaches about at once (pestsOf's) */
const ROACHES = 3
/** and rats: the shop's two and the yard's */
const RATS = 3
/** a cockroach's legs swing this far forward and back about their hips and lift this far off the floor as they come forward (radians); how far
 * it runs in a stride of both its threes (the bar's units: some ten a second, the fastest still seen as steps) */
const LEG_SWING = 0.4, LEG_LIFT = 0.32, STRIDE = 0.055
/** which of its two threes each leg's in (roach.py's nodes: front, middle, back; left, right) */
const THREE_OF: Record<string, number> = { FL: 0, MR: 0, BL: 0, FR: 1, ML: 1, BR: 1 }
type RoachPart = { from: number; to: number; x: number; y: number; z: number; three: number; feeler: boolean; side: number }
/** the cockroach's model written over and over into one mesh, as an effect's particles are: `write` puts the k-th down at its place with its
 * legs where they are in its stride (`phase`, `run`: 1 running, 0 stood) and its feelers feeling about (`t`: its own time); `show` draws the first `n` */
type Swarm = { mesh: THREE.Mesh; write: (k: number, at: THREE.Vector3, yaw: number, phase: number, run: number, t: number) => void; show: (n: number) => void; dispose: () => void }
function roachSwarm(model: THREE.Object3D, most: number): Swarm {
  // (the one model: its parts' points one after another, each part's about its own root)
  const parts: RoachPart[] = [], P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = []
  let map: THREE.Texture | null = null
  model.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, from = P.length / 3
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)) }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) I.push(from + (g.index ? g.index.getX(i) : i))
    const leg = /^RoachLeg(\w\w)/.exec(m.name)?.[1]
    parts.push({ from, to: from + p.count, x: m.position.x, y: m.position.y, z: m.position.z, three: leg ? THREE_OF[leg] ?? 0 : -1, feeler: m.name.startsWith('RoachFeeler'), side: Math.sign(m.position.x) || 1 })
    map ??= (m.material as THREE.MeshStandardMaterial).map
  })
  const V = P.length / 3, pos = new Float32Array(most * V * 3), nrm = new Float32Array(most * V * 3), uv = new Float32Array(most * V * 2), index = new Uint16Array(most * I.length)
  for (let k = 0; k < most; k++) { uv.set(U, k * V * 2); for (let i = 0; i < I.length; i++) index[k * I.length + i] = k * V + I[i] }
  const geo = new THREE.BufferGeometry()
  const ap = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), an = new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('position', ap)
  geo.setAttribute('normal', an)
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  const ball = geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0)
  // (two-sided: its legs are flat)
  const mat = new THREE.MeshToonMaterial({ map, side: THREE.DoubleSide })
  mat.name = 'Roach'
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'roaches'
  mesh.raycast = NO_RAY
  mesh.visible = false
  const write: Swarm['write'] = (k, at, yaw, phase, run, t) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw)
    for (const q of parts) {
      // (a leg about its hip: round to the front and up; a feeler about its root: in and out, up and down, slow and wide stood still, quick
      // and small at a run; the rest as it is)
      let a = 0, b = 0
      if (q.three >= 0) { a = -q.side * LEG_SWING * run * legSwing(phase, q.three); b = q.side * LEG_LIFT * run * legLift(phase, q.three) }
      else if (q.feeler) { a = q.side * (run ? 0.1 * Math.sin(t * 23 + q.side) : 0.34 * Math.sin(t * 3.1 + q.side * 1.3)); b = q.side * (run ? 0 : 0.16 * Math.sin(t * 4.3 - q.side)) }
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
      for (let i = q.from, o = (k * V + q.from) * 3; i < q.to; i++, o += 3) {
        const j = i * 3
        let x = P[j] * cb - P[j + 1] * sb, y = P[j] * sb + P[j + 1] * cb, z = P[j + 2]
        let r = x * ca + z * sa + q.x
        z = z * ca - x * sa + q.z
        pos[o] = r * cy + z * sy + at.x; pos[o + 1] = y + q.y + at.y; pos[o + 2] = z * cy - r * sy + at.z
        x = N[j] * cb - N[j + 1] * sb; y = N[j] * sb + N[j + 1] * cb; z = N[j + 2]
        r = x * ca + z * sa
        z = z * ca - x * sa
        nrm[o] = r * cy + z * sy; nrm[o + 1] = y; nrm[o + 2] = z * cy - r * sy
      }
    }
    // (the ball they're all in, to be left out when none of them's in view)
    if (k === 0) { ball.center.copy(at); ball.radius = 0.07 }
    else { const d = ball.center.distanceTo(at) + 0.07; if (d > ball.radius) ball.radius = d }
  }
  return {
    mesh, write,
    show: (n) => {
      mesh.visible = n > 0
      if (!n) return
      geo.setDrawRange(0, n * I.length)
      ap.needsUpdate = an.needsUpdate = true
    },
    dispose: () => { geo.dispose(); mat.dispose() },
  }
}
/** the cockroaches' one mesh, handed to Pests (`to`) once the model's in */
const Roaches = memo(function Roaches({ to }: { to: { current: Swarm | null } }) {
  const gltf = useGLTF(ROACH_URL)
  const swarm = useMemo(() => roachSwarm(gltf.scene, ROACHES), [gltf])
  useEffect(() => {
    to.current = swarm
    warmLater(swarm.mesh)
    return () => { if (to.current === swarm) to.current = null; swarm.dispose() }
  }, [swarm, to])
  return <primitive object={swarm.mesh} />
})
/** the rats' one mesh, handed over the same way */
const Rats = memo(function Rats({ to }: { to: { current: RatPack | null } }) {
  const gltf = useGLTF(RAT_URL)
  const pack = useMemo(() => ratPack(gltf.scene, RATS), [gltf])
  useEffect(() => {
    to.current = pack
    warmLater(pack.mesh)
    return () => { if (to.current === pack) to.current = null; pack.dispose() }
  }, [pack, to])
  return <primitive object={pack.mesh} />
})
/** a rat's pose brought on a frame: running, or `stop` seconds stopped of which `t` are gone; `round` how fast it's turning (radians a second) */
function ratGoes(p: RatPose, went: number, running: boolean, t: number, stop: number, round: number, dt: number) {
  const at = running ? null : ratStop(t, stop), k = Math.min(1, dt * 14)
  p.t += dt
  p.went = went
  p.run += ((running ? 1 : 0) - p.run) * k
  p.sniff += ((at?.sniff ?? 0) - p.sniff) * k
  p.up += ((at?.up ?? 0) - p.up) * Math.min(1, dt * 20)
  p.turn += (Math.max(-1, Math.min(1, round / 9)) - p.turn) * Math.min(1, dt * 11)
}

const NOWHERE = new THREE.Vector3()
/** (item 1865) one of them on the character viewer's stand, as it's drawn in the shop: stood still, or running over its floor (item 1963, scene/people/tread) */
export function PestFigure({ kind, run }: { kind: PestKind; run: boolean }) {
  return kind === 'roach' ? <RoachAlone run={run} /> : <RatAlone run={run} />
}
function RoachAlone({ run }: { run: boolean }) {
  const gltf = useGLTF(ROACH_URL)
  const one = useMemo(() => roachSwarm(gltf.scene, 1), [gltf])
  useEffect(() => () => one.dispose(), [one])
  const s = useRef({ t: 0 }), tread = useContext(OnTread)
  useFrame((_, dt) => {
    s.current.t += dt
    one.write(0, NOWHERE, 0, (tread ? tread.gone / tread.size / STRIDE : 0) * Math.PI * 2, run ? 1 : 0, s.current.t)
    one.show(1)
  })
  return <primitive object={one.mesh} />
}
/** (on the stand it stops as long as it's shown: sniffing, up on its haunches, down again, over and over) */
const STAND_STOP = 4.2
function RatAlone({ run }: { run: boolean }) {
  const gltf = useGLTF(RAT_URL)
  const one = useMemo(() => ratPack(gltf.scene, 1), [gltf])
  useEffect(() => () => one.dispose(), [one])
  const s = useRef({ pose: ratStill(), t: 0 }), tread = useContext(OnTread)
  useFrame((_, dt) => {
    const q = s.current
    q.t = run ? 0 : (q.t + dt) % (STAND_STOP + 0.6)
    ratGoes(q.pose, tread ? tread.gone / tread.size : 0, run, q.t, STAND_STOP, 0, Math.min(dt, 0.1))
    one.write(0, NOWHERE, 0, q.pose)
    one.show(1)
  })
  return <primitive object={one.mesh} />
}

/** a place they run: where they come out from and go back into (`hole`, hidden under something), and the way they run out there and back */
type Run = { hole: THREE.Vector3; way: THREE.Vector3[] }
/** one of them: `rat` a rat's pose (a cockroach has none), `went`: how far it's run (its legs' stride), `stop`: how long the stop it's at (or the last) is */
type Pest = { kind: PestKind; run: number; rat: RatPose | null; on: boolean; leaving: boolean
  pos: THREE.Vector3; yaw: number; at: number; dir: number; pause: number; stop: number; k: number; wig: number; went: number }
/** how fast each runs (the bar's units a second), how long it stops between runs (s, at least and at most more) */
const SPEED: Record<PestKind, number> = { roach: 0.55, rat: 0.85 }
/** (item 1963) and on the viewer's stand, big as they're drawn there: the cockroach at a stroll, its legs quicker than the eye at that size else */
export const STAND_SPEED: Record<PestKind, number> = { roach: 0.2, rat: SPEED.rat }
const PAUSE: Record<PestKind, [number, number]> = { roach: [0.3, 1.6], rat: [0.6, 2.2] }
/** how fast each turns where its way does (radians a second): a half turn in a fifth of a second, not on the instant */
const TURN = 16
const STEP_TO = new THREE.Vector3()
/** which of the runs each one out takes, in the order they come: the cockroaches the sink's two then the counter's; the rats the sink's then
 * the counter's */
const RUN_OF: Record<PestKind, number[]> = { roach: [0, 1, 2], rat: [1, 2] }
/** (item 1976) the yard's run among them, once the yard's laid */
const YARD_RUN = 3
/** the yard's (the bar's frame): its hole under the dumpster, out at its end by the recycling bins, along the bins' feet to the cardboard (item 2011: along the front of its
 * pallet, outside the roof's post) */
function yardRun(c: Counter): Run | null {
  const p = YARD_PLACE.plan
  if (!p) return null
  const { dumpster: D, cart: C, drum: F } = p.boxes, at = (x: number, z: number) => floorToBar(c, x, z).setY(0)
  return { hole: at((D[0] + D[2]) / 2, D[1] + 0.2), way: [at(D[2] - 0.05, D[1] - 0.07), at((C[0] + C[2]) / 2, C[1] - 0.08), at((F[0] + F[2]) / 2, F[1] - 0.16), at(F[2] + 0.35, F[1] - 0.17)] }
}

export const Pests = memo(function Pests({ counters }: { counters: Counter[] }) {
  const scene = useThree((s) => s.scene)
  const root = useRef<THREE.Group>(null)
  const swarm = useRef<Swarm | null>(null), pack = useRef<RatPack | null>(null)
  const pool = useMemo(() => {
    const make = (kind: PestKind): Pest => ({ kind, run: 0, rat: kind === 'rat' ? ratStill() : null, on: false, leaving: false, pos: new THREE.Vector3(), yaw: 0, at: 0, dir: 1, pause: 0, stop: 0,
      k: 0, wig: Math.random() * 10, went: 0 })
    const of = { roach: Array.from({ length: ROACHES }, () => make('roach')), rat: [make('rat'), make('rat')] }, yard = make('rat')
    return { of, yard, list: [...of.roach, ...of.rat, yard] }
  }, [])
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
      PESTS.grime = grimeOf({ sinkPlates: SINK.dirt.length, uncleared: SEATS_DIRTY.size, rubbish: SINK_BIN.b.rubbish, recycle: SINK_BIN.b.recycle,
        toiletDirt: (1 - TOILETS.m.room.clean) + (1 - TOILETS.f.room.clean), spills: SPILLS.list.length })
      PESTS.p = pestStep(PESTS.p, PESTS.grime, mins)
      PESTS.counts = pestsOf(PESTS.p)
      if (!runs.current) runs.current = findRuns()
    }
    const rs = runs.current
    if (!rs) return
    if (!rs.list[YARD_RUN]) { const run = yardRun(counters[0]); if (run) { rs.list[YARD_RUN] = run; rs.y[YARD_RUN] = counters[0].at.y + SLAB_Y } }
    const setOff = (x: Pest, n: number) => {
      const run = rs.list[n]
      x.run = n
      x.on = true; x.leaving = false; x.at = 0; x.dir = 1; x.pause = 0; x.k = 0
      x.pos.copy(run.hole).setY(rs.y[n])
      x.yaw = Math.atan2(run.way[0].x - x.pos.x, run.way[0].z - x.pos.z)
      if (x.rat) Object.assign(x.rat, ratStill(), { t: x.wig })
    }
    // (as many out as the pressure has, each kind: one more set off from its hole, or the last one out sent back into it)
    for (let w = 0; w < 2; w++) {
      const kind: PestKind = w ? 'rat' : 'roach', want = w ? PESTS.counts.rats : PESTS.counts.roaches, mine = pool.of[kind]
      let out = 0, free = -1, last = -1
      for (let n = 0; n < mine.length; n++) {
        if (!mine[n].on) { if (free < 0) free = n } else if (!mine[n].leaving) { out++; last = n }
      }
      if (out < want && free >= 0) setOff(mine[free], RUN_OF[kind][free] ?? 0)
      else if (out > want && last >= 0) mine[last].leaving = true
    }
    // (item 1976: the yard's)
    if (rs.list[YARD_RUN]) {
      const x = pool.yard, want = yardRat(PESTS.p, isNight(getClock().minute), (CATS_OUT.visit && CATS_OUT.yard) || BACK_LEAF.busy)
      if (want && !x.on) setOff(x, YARD_RUN)
      else if (!want && x.on) x.leaving = true
    }
    // (each one out: along its way, a stop now and then, back the other way at its ends; one going back, along its way back to its hole)
    PESTS.out.length = 0
    let roaches = 0, rats = 0
    for (const x of pool.list) {
      if (!x.on) continue
      const run = rs.list[x.run], y = rs.y[x.run]
      const faced = x.yaw
      const target = x.leaving ? run.hole : x.at === 0 && x.k < 1 ? run.way[0] : run.way[x.at]
      if (x.pause > 0) x.pause -= dt
      else {
        const d = STEP_TO.copy(target).setY(y).sub(x.pos), len = d.length(), step = SPEED[x.kind] * dt
        if (len > 1e-4) {
          let turn = Math.atan2(d.x, d.z) - x.yaw
          turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2
          x.yaw += Math.sign(turn) * Math.min(Math.abs(turn), TURN * dt)
        }
        x.went += Math.min(step, len)
        if (len <= step) {
          x.pos.copy(target).setY(y)
          if (x.leaving) { x.on = false; continue }
          if (x.k < 1) x.k = 1
          else {
            // (at a point on its way: on to the next, back at its ends; and a stop there now and then)
            if (x.at + x.dir < 0 || x.at + x.dir >= run.way.length) x.dir = -x.dir
            x.at += x.dir
            if (Math.random() < 0.6) { const [lo, hi] = PAUSE[x.kind]; x.pause = x.stop = lo + Math.random() * (hi - lo) }
          }
        } else x.pos.addScaledVector(d, step / len)
      }
      x.wig += dt
      const running = x.pause <= 0
      // (a cockroach jitters as it runs, its legs going; stopped, only its feelers; a rat runs, sniffs about and sits up by its pose)
      if (!x.rat) swarm.current?.write(roaches++, x.pos, x.yaw + (running ? Math.sin(x.wig * 40) * 0.12 : 0), (x.went / STRIDE) * Math.PI * 2, running ? 1 : 0, x.wig)
      else {
        ratGoes(x.rat, x.went, running, x.stop - x.pause, x.stop, dt > 0 ? (x.yaw - faced) / dt : 0, dt)
        pack.current?.write(rats++, x.pos, x.yaw, x.rat)
      }
      // (out in the open once it's past its hole's mouth)
      if (x !== pool.yard && (x.k >= 1 || x.pos.distanceTo(run.hole) > 0.12)) PESTS.out.push({ kind: x.kind, x: x.pos.x, z: x.pos.z })
    }
    swarm.current?.show(roaches)
    pack.current?.show(rats)
  })
  return (
    <group ref={root} name="pests">
      <Suspense fallback={null}><Roaches to={swarm} /></Suspense>
      <Suspense fallback={null}><Rats to={pack} /></Suspense>
    </group>
  )
})
