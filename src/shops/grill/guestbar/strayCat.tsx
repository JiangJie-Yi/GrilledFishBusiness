/**
 * Stray cats (item 1192, the owner's 「外面偶爾會有野貓經過」): game/world/strayCats' visits walked out on the street before the shop, in the
 * floor's frame (guestbar/floors mounts it with the street's lines). One cat at a time, now and then (catGap: a few times a game day, oftener
 * by night; the first within the game's first hour): in along a side of the building (faded in as a customer is shown in from the street),
 * round its corner and along the strip of earth past the curb, over the last stepping stone before the door, and round the other corner or
 * back the way it came; stopping to sniff at the dumpster, to sit by the door looking in (the fish on the grill), to groom, to look round;
 * giving way to the people out front (scene/people/FigureHit's boxes): waiting for one in its way, trotting off from one come close.
 * Its model blender/straycat.py, its parts the bones of one skinned mesh and one ink line (scene/people/rigidSkin, as the people are: two
 * draws while it's out, none while it isn't), its coat one of its picture's four, picked by the picture's offset; its eyes drawn flat (they
 * show in the dark); made as the shop loads (its program compiled then, not as the first comes), hidden while none's about. Pointed at, it's
 * named (nothing to do with it: no glow, the cursor as it is).
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAT_COATS, FIRST_CAT, catGap, catWay, catYield, planCatVisit, type CatCoat, type CatStop, type CatStreet, type CatVisit } from '@/game/world/strayCats'
import { paintable, rigidFigure, thinWithFade, type SkinPiece } from '@/scene/people/rigidSkin'
import { gradientMap } from '@/scene/people/Person3D'
import { FIGURE_BOXES } from '@/scene/people/FigureHit'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { nameOver } from '@/shops/grill/bar'

const URL = import.meta.env.BASE_URL + 'models/strayCat.glb'
useGLTF.preload(URL)

/** a metre of the cat in the floor's units (the shop's people are drawn large: at the props' 0.56 a cat was a mouse at their feet) */
const CAT_SCALE = 0.68
/** its pace (the floor's units a second): walking, trotting off, and the dash it's off at first, startled (DASH_S of it: a customer comes in
 * from the street straight at the strip, half a metre off it as they're first shown, and at a trot one came to 0.18 of it); how far a walk's
 * whole round of steps carries it, a trot's */
const WALK = 0.32 * CAT_SCALE, TROT = 0.85 * CAT_SCALE, DASH = 1.8 * CAT_SCALE, DASH_S = 0.6
const STRIDE = 0.19 * CAT_SCALE, TROT_STRIDE = 0.3 * CAT_SCALE
/** how far along its way it fades in from where it comes in, and out to where it goes */
const FADE_LEN = 0.35
/** the longest it waits for someone in its way before it turns back (s) */
const WAIT_MOST = 9
/** what it's called, by its coat */
const COAT_NAME: Record<CatCoat, string> = { chatora: '茶虎', kijitora: '虎斑', mike: '三花', hachiware: '黑白賓士' }
const CAT_TIP_TITLE = '野貓'
const catTipHint = (coat: CatCoat) => `附近的${COAT_NAME[coat]}貓，偶爾從店門口經過`

const BONES = ['Body', 'Head', 'Tail1', 'Tail2', 'Tail3', 'FL1', 'FL2', 'FR1', 'FR2', 'BL1', 'BL2', 'BR1', 'BR2'] as const
type BoneName = (typeof BONES)[number]
const PARENT: Record<BoneName, BoneName | null> = { Body: null, Head: 'Body', Tail1: 'Body', Tail2: 'Tail1', Tail3: 'Tail2', FL1: 'Body', FL2: 'FL1',
  FR1: 'Body', FR2: 'FR1', BL1: 'Body', BL2: 'BL1', BR1: 'Body', BR2: 'BR1' }
const BONE_OF: Record<string, BoneName> = { CatBody: 'Body', CatHead: 'Head', CatEyes: 'Head', CatTail1: 'Tail1', CatTail2: 'Tail2', CatTail3: 'Tail3',
  CatFL1: 'FL1', CatFL2: 'FL2', CatFR1: 'FR1', CatFR2: 'FR2', CatBL1: 'BL1', CatBL2: 'BL2', CatBR1: 'BR1', CatBR2: 'BR2' }

/** its pose: its hips' rise over standing (m, its body's pivot), its body's pitch (+ its front down) and roll, its head's pitch (+ down) and
 * turn (+ to its left), its tail's three (pitch + up, turn), its legs' upper and lower (+ back) */
type Pose = { lift: number; bx: number; bz: number; hx: number; hy: number; t1x: number; t1y: number; t2x: number; t2y: number; t3x: number; t3y: number
  fl1: number; fl2: number; fr1: number; fr2: number; bl1: number; bl2: number; br1: number; br2: number }
const KEYS = ['lift', 'bx', 'bz', 'hx', 'hy', 't1x', 't1y', 't2x', 't2y', 't3x', 't3y', 'fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2'] as const
/** the slow ones (sitting down and getting up: its hips, its body, its hind legs folding, its tail laid round): how fast each eases (/s) */
const SLOW = new Set<keyof Pose>(['lift', 'bx', 'bl1', 'bl2', 'br1', 'br2', 't1y', 't2y', 't3y'])
const zero = (): Pose => ({ lift: 0, bx: 0, bz: 0, hx: 0, hy: 0, t1x: 0, t1y: 0, t2x: 0, t2y: 0, t3x: 0, t3y: 0, fl1: 0, fl2: 0, fr1: 0, fr2: 0, bl1: 0, bl2: 0, br1: 0, br2: 0 })

/** a leg's upper turn through a round of steps (q 0..1 its own part of the round): planted from forward (-A) back (+A), then swung forward */
function legSwing(q: number, stance: number, A: number) {
  if (q < stance) return -A + (2 * A * q) / stance
  const u = (q - stance) / (1 - stance)
  return A - 2 * A * (0.5 - 0.5 * Math.cos(Math.PI * u))
}
/** its lower part's bend: a little while planted, lifted through the swing */
function legLift(q: number, stance: number, B: number) {
  if (q < stance) return 0.08
  return 0.08 + B * Math.sin((Math.PI * (q - stance)) / (1 - stance))
}
/** walking (a cat's walk: hind, fore, hind, fore down one side then the other) or trotting off (a trot: the diagonal pairs together): its legs
 * through the round of steps, its body's bob and roll, its head level, its tail up (walking: hooked at its tip) and swaying */
function gait(p: Pose, ph: number, trot: boolean, t: number) {
  const st = trot ? 0.45 : 0.6
  const Af = trot ? 0.55 : 0.38, Ab = trot ? 0.6 : 0.42, Bf = trot ? 1.0 : 0.8, Bb = trot ? 0.9 : 0.7
  const o = trot ? [0.5, 0, 0, 0.5] : [0.25, 0.75, 0, 0.5]   // (FL, FR, BL, BR)
  p.fl1 = legSwing((ph + o[0]) % 1, st, Af); p.fl2 = legLift((ph + o[0]) % 1, st, Bf)
  p.fr1 = legSwing((ph + o[1]) % 1, st, Af); p.fr2 = legLift((ph + o[1]) % 1, st, Bf)
  p.bl1 = legSwing((ph + o[2]) % 1, st, Ab); p.bl2 = legLift((ph + o[2]) % 1, st, Bb)
  p.br1 = legSwing((ph + o[3]) % 1, st, Ab); p.br2 = legLift((ph + o[3]) % 1, st, Bb)
  p.lift = 0.003 * Math.cos(4 * Math.PI * ph) - (trot ? 0.01 : 0)
  p.bx = trot ? 0.04 : 0
  p.bz = 0.03 * Math.sin(2 * Math.PI * ph)
  p.hx = (trot ? 0.06 : -0.05) + 0.02 * Math.sin(4 * Math.PI * ph + 1)
  p.hy = 0
  p.t1x = trot ? 0.3 : 0.95; p.t2x = trot ? 0 : -0.2; p.t3x = trot ? 0.1 : -0.5
  p.t1y = 0.12 * Math.sin(2 * Math.PI * ph); p.t2y = 0.18 * Math.sin(2 * Math.PI * ph - 0.6); p.t3y = 0.25 * Math.sin(2 * Math.PI * ph - 1.2) + 0.05 * Math.sin(t * 3)
}
/** standing (a look round, waiting): its legs straight, its head turned to `look` (radians from ahead), its tail half up, its tip twitching */
function stand(p: Pose, look: number, t: number) {
  Object.assign(p, zero())
  p.hy = look
  p.hx = -0.08
  p.t1x = 0.55; p.t2x = -0.1; p.t3x = -0.3
  p.t3y = 0.35 * Math.sin(t * 1.7) + 0.15 * Math.sin(t * 4.1)
  p.t2y = 0.12 * Math.sin(t * 1.7 - 0.5)
}
/** sniffing: its front a little down, its nose down at what it's after, a quick sniff now and then, its tail low */
function sniff(p: Pose, t: number) {
  Object.assign(p, zero())
  p.lift = -0.008
  p.bx = 0.1
  p.fl1 = p.fr1 = -0.12; p.fl2 = p.fr2 = 0.22
  const burst = Math.max(0, Math.sin(t * 1.3))
  p.hx = 0.62 + 0.05 * Math.sin(t * 11) * burst
  p.hy = 0.12 * Math.sin(t * 0.7)
  p.t1x = 0.22; p.t3y = 0.2 * Math.sin(t * 2.3)
}
/** sitting: its hips down on the ground, its front up on its straight forelegs, its hind legs folded under it, its head level (looking where
 * `look` says), its tail laid round its side */
function sit(p: Pose, look: number, t: number) {
  Object.assign(p, zero())
  p.lift = -0.11
  p.bx = -0.6
  p.fl1 = p.fr1 = 0.6
  p.bl1 = p.br1 = -0.55; p.bl2 = p.br2 = 1.55
  p.hx = 0.5 + 0.03 * Math.sin(t * 0.9)
  p.hy = look
  // (its tail's root down to the ground behind it, the rest along the ground (bent back up level) and round its side)
  p.t1x = -0.2; p.t1y = 0.9; p.t2x = 0.75; p.t2y = 0.8; p.t3x = 0.05; p.t3y = 0.7 + 0.12 * Math.sin(t * 1.1)
}
/** grooming: sat, its right forepaw up at its mouth, licked, its head bent to it */
function groom(p: Pose, t: number) {
  sit(p, 0, t)
  const lick = Math.sin(t * 8)
  // (its upper foreleg out level before it, the lower up to its chin)
  p.fr1 = 0.6 - 1.55 + 0.05 * Math.sin(t * 2)
  p.fr2 = -0.9
  p.hx = 1.0 + 0.1 * lick
  p.hy = -0.5
}

/** the cat's figure: its parts' bones under a root (its feet's middle at the origin, its nose along +z), one skinned mesh and its ink, its
 * own material (its coat's offset, its fade) */
type Figure = { root: THREE.Group; bones: Record<BoneName, THREE.Object3D>; rest: Record<BoneName, THREE.Vector3>; mat: THREE.MeshToonMaterial
  ink: THREE.Mesh | null; hit: THREE.Mesh; blob: THREE.Group }
function makeFigure(gltf: { scene: THREE.Group }): Figure {
  const src = gltf.scene
  src.updateMatrixWorld(true)
  const root = new THREE.Group()
  root.name = 'stray-cat'
  const at = (n: string) => src.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3()
  const rest = {} as Record<BoneName, THREE.Vector3>
  const bones = {} as Record<BoneName, THREE.Object3D>
  for (const b of BONES) {
    rest[b] = at(`Pivot${b}`)
    const o = new THREE.Object3D()
    o.name = `cat-${b}`
    bones[b] = o
  }
  for (const b of BONES) {
    const par = PARENT[b]
    ;(par ? bones[par] : root).add(bones[b])
    bones[b].position.copy(rest[b]).sub(par ? rest[par] : new THREE.Vector3())
  }
  root.updateMatrixWorld(true)
  let made: THREE.MeshStandardMaterial | null = null
  const pieces: SkinPiece[] = []
  src.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !BONE_OF[m.name]) return
    made ??= m.material as THREE.MeshStandardMaterial
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld).toNonIndexed()
    pieces.push({ geo, bone: BONES.indexOf(BONE_OF[m.name]), inked: m.name !== 'CatEyes', flat: m.name === 'CatEyes' })
  })
  const coat = (made as THREE.MeshStandardMaterial | null)?.map?.clone() ?? null
  if (coat) coat.needsUpdate = true
  // (dithered from the start (alphaHash), as the people are: a fade then only moves its opacity, no program made again)
  const mat = paintable(new THREE.MeshToonMaterial({ color: '#ffffff', map: coat, gradientMap, alphaHash: true }))
  mat.name = 'StrayCat'
  const { mesh, ink } = rigidFigure(root, pieces, mat, BONES.map((b) => bones[b]), 0.003)
  mesh.raycast = () => {}
  mesh.castShadow = false
  if (ink) thinWithFade(ink)
  for (const p of pieces) p.geo.dispose()
  // (the pointer's way onto it: an unseen box round it, never its skinned mesh (dear to test))
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.5), new THREE.MeshBasicMaterial())
  hit.visible = false
  hit.position.set(0, 0.17, 0.02)
  root.add(hit)
  const blob = new THREE.Group()
  root.add(blob)
  root.scale.setScalar(CAT_SCALE)
  root.visible = false
  return { root, bones, rest, mat, ink, hit, blob }
}

/** a visit under way: its plan and its way (each point, the length to it), how far along it is and which way it's going, what it's doing,
 * for how long, the stop it's at, what's next; how faded in; its heading; its round of steps */
type Run = { v: CatVisit; pts: THREE.Vector2[]; cum: number[]; total: number; stopAt: number[]; next: number; s: number; dir: 1 | -1
  doing: 'walk' | 'stop' | 'wait' | 'trot'; stop: CatStop | null; t: number; waited: number; trotT: number; yaw: number; ph: number; lookAt: THREE.Vector2 | null }

/** the last stepping stone before the door, on the earth past the curb (guestbar/ground's): its middle, half sizes, turn and top */
export type CatStone = { x: number; z: number; rx: number; rz: number; turn: number; top: number }

export const StrayCat = memo(function StrayCat({ street, ground, stone }: { street: CatStreet; ground: number; stone: CatStone }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const fig = useMemo(() => makeFigure(gltf), [gltf])
  // (made as the shop loads: its program then, not when the first one comes by)
  useEffect(() => { warmLater(fig.root) }, [fig])
  useEffect(() => () => { fig.mat.dispose(); fig.mat.map?.dispose(); fig.hit.geometry.dispose() }, [fig])
  const run = useRef<Run | null>(null)
  const nextAt = useRef<number | null>(null)
  const pose = useRef<Pose>(zero())
  const want = useRef<Pose>(zero())
  const people = useRef<{ x: number; z: number }[]>([])
  const looked = useRef(0)
  const tip = useRef(nameOver(CAT_TIP_TITLE, catTipHint('chatora')))
  const handlers = useMemo(() => ({
    onPointerOver: (e: Parameters<ReturnType<typeof nameOver>['onPointerOver']>[0]) => tip.current.onPointerOver(e),
    onPointerOut: () => tip.current.onPointerOut(),
  }), [])
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), inv: new THREE.Matrix4(), a: new THREE.Vector2(), d: new THREE.Vector2() }), [])

  /** the ground's height under a point (the floor's frame): the earth's, or up on the stepping stone */
  const groundAt = (x: number, z: number) => {
    const c = Math.cos(stone.turn), s = Math.sin(stone.turn), dx = x - stone.x, dz = z - stone.z
    const u = (dx * c + dz * s) / stone.rx, w = (-dx * s + dz * c) / stone.rz
    const r = Math.hypot(u, w)
    const k = r >= 1.02 ? 0 : r <= 0.9 ? 1 : (1.02 - r) / 0.12
    return ground + (stone.top - ground) * k
  }
  /** a visit begun: which cat, its way (in development, any of its plan given) */
  const begin = (over?: Partial<CatVisit>) => {
    const v = { ...planCatVisit(Math.random, street), ...over }
    const way = catWay(v, street)
    const pts = way.pts.map((p) => new THREE.Vector2(p.x, p.z))
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
    const k = CAT_COATS.indexOf(v.coat)
    fig.mat.map?.offset.set((k % 2) * 0.5, -Math.floor(k / 2) * 0.5)
    tip.current = nameOver(CAT_TIP_TITLE, catTipHint(v.coat))
    run.current = { v, pts, cum, total: cum[cum.length - 1], stopAt: way.stopAt, next: 0, s: 0, dir: 1, doing: 'walk', stop: null, t: 0, waited: 0, trotT: 0,
      yaw: Math.atan2(pts[1].x - pts[0].x, pts[1].y - pts[0].y), ph: 0, lookAt: null }
    Object.assign(pose.current, zero())
  }
  const end = (now: number, minute: number) => {
    run.current = null
    fig.root.visible = false
    fig.hit.raycast = () => {}
    nextAt.current = now + catGap(minute, Math.random)
  }
  // (in development: one called now, and how it's going, for the probes)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __cats?: unknown }
    w.__cats = { come: (over?: Partial<CatVisit>) => begin(over), get run() { return run.current }, get nextAt() { return nextAt.current }, root: fig.root,
      street, stone }
    return () => { delete w.__cats }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig])
  /** a point along the way and its heading there */
  const pointAt = (r: Run, s: number, out: THREE.Vector2, dir: THREE.Vector2) => {
    const { pts, cum } = r
    let i = 1
    while (i < pts.length - 1 && cum[i] < s) i++
    const len = cum[i] - cum[i - 1] || 1e-6
    const k = Math.min(1, Math.max(0, (s - cum[i - 1]) / len))
    out.copy(pts[i - 1]).lerp(pts[i], k)
    dir.copy(pts[i]).sub(pts[i - 1]).normalize()
  }

  useFrame((_, dt0) => {
    const dt = tick(Math.min(dt0, 0.1))
    const ck = getClock(), now = ck.day * 1440 + ck.minute
    if (nextAt.current === null) nextAt.current = now + FIRST_CAT[0] + Math.random() * (FIRST_CAT[1] - FIRST_CAT[0])
    if (!run.current) {
      if (now < nextAt.current) return
      begin()
    }
    const r = run.current!
    const root = fig.root
    if (!root.parent) return
    r.t += dt
    // (where the people out front are (every few frames): their boxes' middles in the floor's frame)
    looked.current -= dt0
    if (looked.current <= 0) {
      looked.current = 0.12
      tmp.inv.copy(root.parent.matrixWorld).invert()
      people.current.length = 0
      for (const b of FIGURE_BOXES) {
        if (!b.userData.on) continue
        b.getWorldPosition(tmp.v).applyMatrix4(tmp.inv)
        people.current.push({ x: tmp.v.x, z: tmp.v.z })
      }
    }
    pointAt(r, r.s, tmp.a, tmp.d)
    const heading = { x: tmp.d.x * r.dir, z: tmp.d.y * r.dir }
    const yieldTo = catYield({ x: tmp.a.x, z: tmp.a.y }, heading, people.current)
    // (someone close: off with a dash, on its way, or back the way it came if they're ahead of it (or level with it, crossing the strip);
    // trotting, someone close again turns it again (a second at least between))
    if (yieldTo === 'run' && (r.doing !== 'trot' || r.trotT < 1.0)) {
      const near = people.current.reduce((b, p) => (Math.hypot(p.x - tmp.a.x, p.z - tmp.a.y) < Math.hypot(b.x - tmp.a.x, b.z - tmp.a.y) ? p : b))
      if ((near.x - tmp.a.x) * heading.x + (near.z - tmp.a.y) * heading.z > -0.05) r.dir = r.dir === 1 ? -1 : 1
      if (r.doing === 'stop') r.next++
      r.doing = 'trot'; r.trotT = 2.0; r.stop = null
    }
    if (r.doing === 'trot') {
      r.trotT -= dt
      if (r.trotT <= 0) r.doing = 'walk'
    } else if (r.doing === 'walk' || r.doing === 'wait') {
      // (waiting for one in its way; walking on once they're past)
      if (yieldTo === 'wait') {
        if (r.doing !== 'wait') { r.doing = 'wait'; r.waited = 0 }
        r.waited += dt
        const p = people.current.find((q) => Math.hypot(q.x - tmp.a.x, q.z - tmp.a.y) < 1.2)
        r.lookAt = p ? new THREE.Vector2(p.x, p.z) : null
        // (waited long enough: back the way it came)
        if (r.waited > WAIT_MOST) { r.dir = r.dir === 1 ? -1 : 1; r.doing = 'walk' }
      } else if (r.doing === 'wait') r.doing = 'walk'
    }
    if (r.doing === 'stop') {
      if (r.t >= (r.stop?.secs ?? 0)) { r.doing = 'walk'; r.stop = null; r.next++ }
    }
    // (on along its way, at its pace; at a stop (going its first way), stopped there)
    if (r.doing === 'walk' || r.doing === 'trot') {
      const v = r.doing === 'trot' ? TROT + (DASH - TROT) * Math.min(1, Math.max(0, (r.trotT - (2.0 - DASH_S)) / 0.25)) : WALK
      let s = r.s + v * dt * r.dir
      if (r.doing === 'walk' && r.dir === 1 && r.next < r.stopAt.length && s >= r.stopAt[r.next]) {
        s = r.stopAt[r.next]
        r.doing = 'stop'; r.stop = r.v.stops[r.next]; r.t = 0
      }
      r.s = s
      r.ph = (r.ph + (v * dt) / (r.doing === 'trot' ? TROT_STRIDE : STRIDE)) % 1
    }
    if ((r.dir === 1 && r.s >= r.total) || (r.dir === -1 && r.s <= 0)) { end(now, ck.minute); return }
    pointAt(r, Math.min(r.total, Math.max(0, r.s)), tmp.a, tmp.d)
    // (its heading: along its way (the way it's going), or at a stop: sat by the door facing the shop, sniffing facing what it sniffs)
    let yawTo = Math.atan2(tmp.d.x * r.dir, tmp.d.y * r.dir)
    if (r.doing === 'stop' && r.stop?.kind === 'sit') yawTo = Math.PI
    let dy = yawTo - r.yaw
    while (dy > Math.PI) dy -= 2 * Math.PI
    while (dy < -Math.PI) dy += 2 * Math.PI
    r.yaw += dy * (1 - Math.exp(-dt * (r.doing === 'trot' ? 10 : 5)))
    root.position.set(tmp.a.x, groundAt(tmp.a.x, tmp.a.y), tmp.a.y)
    root.rotation.y = r.yaw
    // (faded in from where it comes in, out to where it goes)
    const f = Math.min(1, Math.max(0, Math.min(r.s, r.total - r.s) / FADE_LEN))
    fig.mat.opacity = f
    if (fig.ink) { fig.ink.userData.fade = f; fig.ink.visible = f > 0.04 }
    fig.blob.scale.setScalar(f)
    if (!root.visible) { root.visible = true; fig.hit.raycast = THREE.Mesh.prototype.raycast }
    // (its pose: what it's doing, eased into)
    const p = want.current
    const lookYaw = (to: THREE.Vector2 | null) => {
      if (!to) return 0.6 * Math.sin(r.t * 0.6)
      let a = Math.atan2(to.x - tmp.a.x, to.y - tmp.a.y) - r.yaw
      while (a > Math.PI) a -= 2 * Math.PI
      while (a < -Math.PI) a += 2 * Math.PI
      return Math.max(-1.1, Math.min(1.1, a))
    }
    if (r.doing === 'walk' || r.doing === 'trot') gait(p, r.ph, r.doing === 'trot', r.t)
    else if (r.doing === 'wait') stand(p, lookYaw(r.lookAt), r.t)
    else if (r.stop?.kind === 'sniff') sniff(p, r.t)
    else if (r.stop?.kind === 'groom') groom(p, r.t)
    else if (r.stop?.kind === 'sit') sit(p, 0.25 * Math.sin(r.t * 0.5), r.t)
    else stand(p, lookYaw(null), r.t)
    const cur = pose.current
    for (const k of KEYS) cur[k] += (p[k] - cur[k]) * (1 - Math.exp(-dt * (SLOW.has(k) ? 5 : 14)))
    const B = fig.bones
    B.Body.position.y = fig.rest.Body.y + cur.lift
    B.Body.rotation.set(cur.bx, 0, cur.bz)
    B.Head.rotation.set(cur.hx, cur.hy, 0)
    B.Tail1.rotation.set(cur.t1x, cur.t1y, 0)
    B.Tail2.rotation.set(cur.t2x, cur.t2y, 0)
    B.Tail3.rotation.set(cur.t3x, cur.t3y, 0)
    B.FL1.rotation.x = cur.fl1; B.FL2.rotation.x = cur.fl2
    B.FR1.rotation.x = cur.fr1; B.FR2.rotation.x = cur.fr2
    B.BL1.rotation.x = cur.bl1; B.BL2.rotation.x = cur.bl2
    B.BR1.rotation.x = cur.br1; B.BR2.rotation.x = cur.br2
  })
  return (
    <primitive object={fig.root}>
      <primitive object={fig.hit} {...handlers} />
      <primitive object={fig.blob}><BlobShadow r={0.17} /></primitive>
    </primitive>
  )
})
