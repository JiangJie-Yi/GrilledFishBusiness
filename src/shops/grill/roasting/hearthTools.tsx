// (item 2025, the owner's 「照他的擺法調整……最重要的是前置作業」「還有鋪鹽床的用鹽」) What the owner gets the hearth ready with (blender/hearthtools.py's hearthTools.glb), and where it lives: a wooden
// stand at the table's end by the third cook's bay, his four long poles stood against it, the sacks of salt lying on its deck; the sieve on its peg on the table's side in the bay; a tray with
// the mallet, the cloth and the scissors; the pail what's burnt goes into. At rest all of it's one draw and its line (StaticBatch's homeCopy); of an afternoon each is where his hands have it
// (game/staff/hearthRound), put there in the very frame they are (the store's showHearth). And the salt as it falls, out of the sieve or a sack's mouth.
import { memo, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SALT } from '@/game/kitchen/hearthBox'
import { STUBS, type Lying } from '@/game/kitchen/hearthPrep'
import { PAIL } from '@/game/kitchen/hearthWork'
import { heightNear } from '@/game/kitchen/saltField'
import { foldHome, HOMES, lumpBinned, PICKS, pileNow, POLES, RACK, sackHome, SIEVE_HOME, stubBinned, stubLies, TRAY, type HearthPose, type PoleId, type Put } from '@/game/staff/hearthRound'
import type { V3 } from '@/game/staff/keyed'
import { SOFT_DOT } from '@/scene/effects/softDot'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { stir } from '@/scene/render/hiddenMatrices'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { homeCopy } from '@/scene/render/StaticBatch'
import { useStudio } from '@/scene/render/studio'
import { FIRE_TONGS, SUPPLIES, TONGS_SIZE } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { MODEL_LEN, MODEL_R, useBinchotan, type BinchotanKit } from '@/shops/grill/kitchen/binchotanModel'
import { bedField, bedSeenTo, DECK_MOST, HEARTH, stubsSeen } from '@/shops/grill/kitchen/hearthStore'
import { KINDLED } from '@/shops/grill/kitchen/kindled'
import { BED_SALT } from '@/game/stock/bedSalt'
import { EDIT_BLOCK, TABLE_YAW } from './hearthBed'

const TOOLS_URL = import.meta.env.BASE_URL + 'models/hearthTools.glb'
useGLTF.preload(TOOLS_URL)
/** all of it off one picture */
const TOOLS = new THREE.MeshToonMaterial({ name: 'HearthTools' })
/** last night's charcoal, burnt down: its coat of ash paler than a stick's bloom */
const BURNT = new THREE.MeshToonMaterial({ name: 'HearthStubs', color: new THREE.Color(1.9, 1.86, 1.8) })
/** its line's as fine as the pots' */
const INK = 0.0026

const POLE_IDS = Object.keys(POLES) as PoleId[]
const HEADS: Readonly<Record<PoleId, string>> = { shovel: 'HearthShovel', block: 'HearthBlock', rake: 'HearthRake', wiper: 'HearthWiper' }
const SMALL = { sieve: 'HearthSieve', mallet: 'HearthMallet', cloth: 'HearthCloth', shears: 'HearthShears' } as const
const SMALL_IDS = Object.keys(SMALL) as (keyof typeof SMALL)[]
/** the pole as modelled; each one's knots turned another way */
const POLE_LONG = 2.2, ROLLS: Readonly<Record<PoleId, number>> = { shovel: 0, block: 1.9, rake: 3.7, wiper: 5.2 }
/** the peg the sieve hangs on: its rim over it, just clear of the wall */
const PEG: V3 = [SIEVE_HOME.x, SIEVE_HOME.y + 0.266 - 0.0135, -0.98]
/** the ash in the pail: how high once it's all in; the pail's inside there, as wide as the ash is */
const ASH_UP = 0.125, ashR = (y: number) => 1.02 + 1.95 * y

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), V = new THREE.Vector3(), W = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), M = new THREE.Matrix4()
const put = (o: THREE.Object3D, at: Put) => { o.position.fromArray(at.p); o.quaternion.fromArray(at.q) }
/** a pole hung from its head: that at `p`, its other end down */
const POLE_HOME = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)

function toolsOf(scene: THREE.Group, bin: BinchotanKit) {
  const root = new THREE.Group(), shapes = new Map<string, THREE.BufferGeometry>()
  /** a part of the model as one shape (shared by all there are of it) */
  const shapeOf = (name: string) => {
    let g = shapes.get(name)
    if (g) return g
    const src = scene.getObjectByName(name)!, parts: THREE.BufferGeometry[] = []
    src.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(src.matrixWorld).invert()
    src.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      TOOLS.map ??= (m.material as THREE.MeshStandardMaterial).map
      const p = m.geometry.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld))
      for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') p.deleteAttribute(k)
      parts.push(p)
    })
    g = mergeGeometries(parts)!
    for (const p of parts) p.dispose()
    shapes.set(name, g)
    return g
  }
  const made = (name: string, at?: Put) => {
    const m = new THREE.Mesh(shapeOf(name), TOOLS)
    m.name = name
    m.castShadow = m.receiveShadow = true
    m.raycast = NO_RAY
    if (at) put(m, at)
    return m
  }
  /** one that may not be there: its group's the one that's at home or not, itself shown or not */
  const maybe = (name: string, at: Put) => { const g = new THREE.Group(); g.add(made(name, at)); return g }
  const flat = (p: V3): Put => ({ p, q: [0, 0, 0, 1] })

  // ---- what never moves; the poles and their heads; the small things; the sacks and the empties; what's in the pail
  const still = new THREE.Group()
  still.add(made('HearthRack', flat([RACK.x, RACK.y, RACK.z])), made('SieveHook', flat(PEG)), made('HearthTray', flat([TRAY.x, 0, TRAY.z])), made('HearthPail', flat([PAIL.x, 0, PAIL.z])))
  const heads = POLE_IDS.map((id) => made(HEADS[id], HOMES[id])), poles = POLE_IDS.map(() => made('HearthPole')), small = SMALL_IDS.map((id) => made(SMALL[id], HOMES[id]))
  const whole = Array.from({ length: DECK_MOST }, (_, i) => maybe('SaltSack', sackHome(i))), empty = Array.from({ length: DECK_MOST }, (_, i) => maybe('SaltSackFlat', foldHome(i)))
  const lumps = [0, 1].map((i) => maybe('HearthLump', lumpBinned(i))), ash = maybe('PailAsh', flat([PAIL.x, ASH_UP, PAIL.z]))
  const ashAt = (y: number) => { const a = ash.children[0]; a.position.y = y; a.scale.set(ashR(y), 1, ashR(y)) }
  ashAt(ASH_UP)
  /** the `i`th pole with its head's joint at `p`, along `d` from there */
  const pole = (i: number, p: Readonly<V3>, d: THREE.Vector3) => {
    const o = poles[i]
    o.position.fromArray(p as V3)
    o.quaternion.setFromUnitVectors(DOWN, d).multiply(POLE_HOME).multiply(R.setFromAxisAngle(UP, ROLLS[POLE_IDS[i]]))
  }
  POLE_IDS.forEach((id, i) => { poles[i].scale.y = POLES[id].long / POLE_LONG; pole(i, HOMES[id].p, DOWN) })
  const movers: THREE.Object3D[] = [still, ...heads, ...poles, ...small, ...whole, ...empty, ...lumps, ash]
  const of = (o: THREE.Object3D) => movers.indexOf(o), H0 = of(heads[0]), P0 = of(poles[0]), S0 = of(small[0]), W0 = of(whole[0]), E0 = of(empty[0]), L0 = of(lumps[0]), A0 = of(ash)
  for (const m of movers) root.add(m)
  // (out only as he's at it: a sack cut open, what's in the sieve)
  const open = made('SaltSackOpen'), salt = made('SieveSalt'), dross = made('SieveDross')
  root.add(open, salt, dross)
  inkModel(root, (m) => m === salt, { width: INK, weld: true })
  open.visible = salt.visible = dross.visible = false
  salt.castShadow = false
  const copy = homeCopy(root, movers)
  // (last night's charcoal, a stub or a real stick once it's in the pail)
  BURNT.map ??= bin.cold
  const stubs = new THREE.InstancedMesh(bin.stickShape(5), BURNT, PICKS)
  stubs.castShadow = stubs.receiveShadow = true
  stubs.raycast = NO_RAY
  stubs.frustumCulled = false
  root.add(stubs)

  const home = movers.map(() => true), ask = (i: number) => home[i]
  /** the `i`th of `g` there or not; and where it lives, or not */
  const there = (i: number, is: boolean, atHome: boolean) => { movers[i].children[0].visible = is; home[i] = is && atHome }
  const stubAt = (j: number, p: Put, l: Lying, size: number) => stubs.setMatrixAt(j, M.compose(V.fromArray(p.p), Q.fromArray(p.q), W.set((l.r / MODEL_R) * size, (l.long / MODEL_LEN) * size, (l.r / MODEL_R) * size)))
  /** the last he had of it: in the pail till the night (a page opened since: the stubs') */
  let lies: readonly Lying[] = STUBS
  const size = STUBS.map(() => 0), seen = { key: -1, mine: false }
  const lain = STUBS.map(stubLies)

  /** nobody at it: all of it where it lives */
  function rest(dt: number) {
    if (seen.mine) { FIRE_TONGS.hold?.(null, 0); seen.mine = false }
    const { deck, folded, pail } = HEARTH, key = Math.max(0, deck) + 4 * folded + 16 * pail, fresh = key !== seen.key
    if (fresh) {
      seen.key = key
      open.visible = salt.visible = dross.visible = false
      home.fill(true)
      for (let i = 0; i < DECK_MOST; i++) { there(W0 + i, i < deck, true); there(E0 + i, i >= deck && i < deck + folded, true) }
      for (let i = 0; i < 2; i++) there(L0 + i, pail > 0, true)
      there(A0, pail > 0, true)
      copy.homeEach(ask)
    }
    // (what's left of the night's charcoal on the bed, once none of the fire's own lies there; or in the pail)
    const n = pail ? 0 : KINDLED.laid ? 0 : stubsSeen()
    let moved = fresh
    STUBS.forEach((l, j) => {
      const to = j < n ? 1 : 0, was = size[j]
      size[j] = pail ? 1 : was < to ? Math.min(to, was + dt / 0.9) : Math.max(to, was - dt / 0.9)
      if (size[j] !== was || fresh) { moved = true; if (!pail) stubAt(j, lain[j], l, size[j]) }
    })
    if (!moved) return
    if (pail) lies.forEach((l, j) => stubAt(j, stubBinned(j, l), l, 1))
    stubs.count = pail ? lies.length : STUBS.length
    stubs.visible = pail > 0 || size.some((s) => s > 0)
    stubs.instanceMatrix.needsUpdate = true
  }
  /** him at it: each where his hands have it, the rest where it lives */
  function working(o: HearthPose, dt: number) {
    const r = HEARTH.run!, plan = r.plan, real = plan.lies.length - (plan.lies.length ? STUBS.length : 0)
    if (seen.key !== -2) { seen.key = -2; stir(root); lies = plan.lies }
    POLE_IDS.forEach((id, i) => {
      const t = o.things[id]
      home[H0 + i] = home[P0 + i] = !t.out
      if (!t.out) return
      put(heads[i], t)
      pole(i, o.pole.p, V.copy(UP).applyQuaternion(Q.fromArray(o.pole.q)))
    })
    SMALL_IDS.forEach((id, i) => { const t = o.things[id]; home[S0 + i] = !t.out; if (t.out) put(small[i], t) })
    // the sacks: whole on the deck, in his arms, cut open, folded up
    const s = o.sack, pile = Math.max(plan.bags, plan.pile ?? 0)
    open.visible = false
    for (let i = 0; i < DECK_MOST; i++) {
      const how = i < pile ? pileNow(plan, r.t, i) : 'none', his = how === 'his'
      there(W0 + i, how === 'whole' || (his && s.shape === 'full'), !(his && s.out))
      there(E0 + i, how === 'empty' || (his && s.shape === 'flat'), !(his && s.out))
      if (!his || !s.out) continue
      if (s.shape === 'full') put(whole[i].children[0], s)
      else if (s.shape === 'flat') put(empty[i].children[0], s)
      else { open.visible = true; put(open, s); open.scale.set(1.08 - 0.08 * s.fill, 1, 0.34 + 0.66 * s.fill) }
    }
    // the sieve's: the salt in it settling through, the lumps left on the net
    const sv = o.things.sieve
    salt.visible = sv.out && o.sifting > 0.02
    if (salt.visible) { put(salt, sv); salt.scale.set(0.7 + 0.3 * Math.min(1, o.sifting * 2), Math.max(0.12, o.sifting), 0.7 + 0.3 * Math.min(1, o.sifting * 2)) }
    dross.visible = sv.out && o.dross > 0.03
    if (dross.visible) { put(dross, sv); dross.scale.setScalar(0.35 + 0.65 * o.dross) }
    // the pail: the night's charcoal, then the lumps, then what wouldn't go through the sieve
    const step = plan.parts.findIndex((p) => p.id === 'sieve'), part = plan.parts[step]
    const full = !part || r.t >= part.to ? 1 : r.t > part.to - part.put ? 0.7 + 0.3 * (1 - o.dross) : Math.min(0.7, 0.14 * o.drops + (o.step === 'stubs' ? 0 : 0.5))
    there(A0, full > 0.02, false)
    ashAt(0.02 + (ASH_UP - 0.02) * full)
    o.lumps.forEach((l, i) => { there(L0 + i, l.size > 0.02, false); if (l.size > 0.02) { const m = lumps[i].children[0]; put(m, l); m.scale.setScalar(l.size) } })
    copy.homeEach(ask)
    // (a real stick of the fire's is Roasting's till it's in the pail)
    // (those of last night's not to be seen yet as he set out, the fire's own lying there: grown in on his way)
    plan.lies.forEach((l, j) => {
      if (!l.real) size[j - real] = Math.min(1, size[j - real] + dt / 0.9)
      stubAt(j, o.stubs[j], l, l.real ? (r.t < plan.parts[0].to && o.drops <= j ? 0 : 1) : size[j - real])
    })
    stubs.count = plan.lies.length
    stubs.visible = stubs.count > 0
    stubs.instanceMatrix.needsUpdate = true
    // the irons, the fire's own pair: their tips where they have hold of something (stood in their place, just their tips)
    const ir = o.things.irons, F = HEARTH.frame
    if (ir.out && F) {
      F.updateWorldMatrix(true, false)
      V.fromArray(ir.p); Q.fromArray(ir.q)
      W.copy(UP).applyQuaternion(Q)
      const near = Math.min(1, Math.hypot(ir.p[0] - HOMES.irons.p[0], ir.p[1] - HOMES.irons.p[1], ir.p[2] - HOMES.irons.p[2]) / 0.12)
      M.compose(V.addScaledVector(W, -TONGS_SIZE.bite * near), Q, ONE).premultiply(F.matrixWorld)
      FIRE_TONGS.hold?.(M, Math.asin(Math.min(0.5, Math.max(0, (o.open - TONGS_SIZE.half) / (TONGS_SIZE.arm - TONGS_SIZE.bite)))))
      seen.mine = true
    } else if (seen.mine) { FIRE_TONGS.hold?.(null, 0); seen.mine = false }
  }
  return {
    root,
    show: (dt: number) => { if (HEARTH.run) working(HEARTH.pose, dt); else rest(dt) },
    free: () => { if (seen.mine) FIRE_TONGS.hold?.(null, 0); for (const g of shapes.values()) g.dispose(); stubs.dispose() },
  }
}

// ---- the salt as it falls
/** how many grains can be in the air, how big one's drawn, how fast it falls (a flake's way, not a stone's); how many a second go through the sieve, and out of a sack's mouth */
const GRAINS = 900, GRAIN = 0.026, FALL = 6.4, RATE = { sieve: 420, sack: 1700 } as const, AWAY = -1e4
function saltFall() {
  const pos = new Float32Array(GRAINS * 3).fill(AWAY), vel = new Float32Array(GRAINS * 3), low = new Float32Array(GRAINS), geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(GRAINS * 3).fill(1), 3))
  const material = new THREE.PointsMaterial({ size: GRAIN, sizeAttenuation: true, vertexColors: true, map: SOFT_DOT, alphaTest: 0.5 }), points = new THREE.Points(geometry, material)
  points.visible = false
  points.frustumCulled = false
  points.renderOrder = 3
  points.raycast = NO_RAY
  const s = { next: 0, up: 0, owed: 0 }
  const letGo = (of: 'sieve' | 'sack', at: Readonly<V3>) => {
    const i = s.next, j = i * 3, a = 2 * Math.PI * Math.random(), r = 0.2 * Math.sqrt(Math.random()), rnd = () => Math.random() - 0.5
    s.next = (i + 1) % GRAINS
    if (pos[j + 1] === AWAY) s.up++
    if (of === 'sieve') { pos[j] = at[0] + r * Math.cos(a); pos[j + 1] = at[1] - 0.015; pos[j + 2] = at[2] + r * Math.sin(a); vel[j] = 0.1 * rnd(); vel[j + 1] = -0.2 * Math.random(); vel[j + 2] = 0.1 * rnd() } else {
      // (over its lip, a hand and a half across: thickest in the middle)
      pos[j] = at[0] + 0.05 * rnd(); pos[j + 1] = at[1] + 0.04 * rnd(); pos[j + 2] = at[2] + 0.13 * (rnd() + rnd())
      vel[j] = -0.35 + 0.3 * rnd(); vel[j + 1] = -0.55 - 0.3 * Math.random(); vel[j + 2] = 0.25 * rnd()
    }
    const h = Math.max(0.02, pos[j + 1] - SALT.y), v = -vel[j + 1], t = (Math.sqrt(v * v + 2 * FALL * h) - v) / FALL
    low[i] = SALT.y + heightNear(bedField(), pos[j] + vel[j] * t, pos[j + 2] + vel[j + 2] * t)
  }
  return {
    points,
    step(dt: number) {
      const f = HEARTH.run ? HEARTH.pose.fall : null
      if (f?.of && f.k > 0) { s.owed = Math.min(80, s.owed + RATE[f.of] * f.k * dt); while (s.owed >= 1) { s.owed--; letGo(f.of, f.at) } } else s.owed = 0
      if (!s.up) { points.visible = false; return }
      points.visible = true
      for (let i = 0; i < GRAINS; i++) {
        const j = i * 3
        if (pos[j + 1] === AWAY) continue
        vel[j + 1] -= FALL * dt
        for (let c = 0; c < 3; c++) pos[j + c] += vel[j + c] * dt
        if (pos[j + 1] < low[i]) { pos[j + 1] = AWAY; s.up-- }
      }
      geometry.attributes.position.needsUpdate = true
    },
    free: () => { geometry.dispose(); material.dispose() },
  }
}

/** what's said of the stand, pointed at */
const says = () => ({ title: '整理爐子的工具', hint: `${HEARTH.run ? '老闆正在整理爐子' : bedSeenTo() ? '今天的鹽床整理好了' : '老闆中午十二點半用它們整理爐子'}｜鋪鹽床的鹽還有 ${Math.max(0, SUPPLIES.has(BED_SALT))} 袋` })
const POINTED = {
  onPointerOver: (e: Parameters<typeof aimTip>[0] & { stopPropagation: () => void }) => { if (getEdit().on) return; e.stopPropagation(); aimTip(e); setTip(says()) },
  onPointerOut: () => setTip(null),
}

export const HearthTools = memo(function HearthTools() {
  useStudio()
  const { scene } = useGLTF(TOOLS_URL) as unknown as { scene: THREE.Group }
  const bin = useBinchotan()
  const model = useMemo(() => toolsOf(scene, bin), [scene, bin]), fall = useMemo(saltFall, [])
  useEffect(() => {
    const show = () => model.show(0)
    HEARTH.shows.add(show)
    return () => { HEARTH.shows.delete(show); model.free() }
  }, [model])
  useEffect(() => { warmLater(fall.points.clone()); return fall.free }, [fall])
  useFrame((_, delta) => {
    const dt = tick(delta)
    model.show(dt)
    fall.step(dt)
  })
  return (
    <group name="hearth-tools" rotation-y={TABLE_YAW} userData={EDIT_BLOCK}>
      <primitive object={model.root} />
      <primitive object={fall.points} />
      {/* (the stand's own room: what it's named by, and the kitchen's walks go round: guestbar/service's NAMED_BLOCKS) */}
      <mesh name="hearth-rack" visible={false} position={[RACK.x, RACK.y + 0.95, RACK.z]} {...POINTED}><boxGeometry args={[0.46, 1.9, 0.68]} /></mesh>
    </group>
  )
})
