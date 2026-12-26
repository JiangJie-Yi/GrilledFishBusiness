/**
 * The kitchen's cassette torch (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」): lying on the cook
 * table's top to the left of the owner's notch, in the strip between the seasonings' rack and the big cutting board (blender/torch.py: a
 * charcoal lighter's long wand on a cassette can, as yakitori kitchens light their binchotan with), taken up with the shop busy and the
 * fire catching too slowly for it (game/kitchen/torch's torchCall: 人多 or 單多, the heat under what a busy kitchen wants, fresh charcoal on
 * the bed still to catch), by whoever's free: the owner at his fire with his hands empty, or with him away from it, the second cook from
 * his board (roasting/crewWalk walks him over to the owner's place and back). Reached for (a step to the notch's side; taken up only once
 * his hands are at it), lifted, carried a step back over with its nozzle tipped up, raised all the way first and only then stepped in over
 * the seasonings' rack (between the cook and the coals: his hands over the rack's two low dishes, the wasabi's and the shichimi's,
 * TORCH_ALONG), its nozzle tipped down at the sticks still black only as it goes over (game/kitchen/torch's coldSpot: on a stick, not the
 * salt beside it), his body turned a little off it (the can off to his right); the trigger squeezed (its click, the gas catching), the
 * flame held on them a few seconds, the nozzle drawn slowly over them, the body leant a little back from the heat; let go, the nozzle up, a
 * step back, only then lowered and turned the way it lay, laid back in its place (let go of only once it's over it), rocking a moment on
 * its round can. The sticks under its flame go red where it meets them (Roasting's coals, game/kitchen/kindle), a red-hot spot there with a few sparks off it, the
 * hearth's own flames up a little (FIRE_FLARE) and its firelight with them: no light of its own.
 *
 * (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」) and charcoal doesn't light but by it: laid on a cold hearth it's black till somebody plays this on it. The kitchen does that
 * too, whatever the crowd: the evening's fire before the doors open, the owner's own fish, a hearth gone out; from one black stick on to the next, till a few are red and the rest catch from
 * those.
 *
 * Its flame (a blue cone in an orange tongue, one geometry, its colours and their fading in its points; drawn over what's behind it, not
 * added to it: over the white salt an added flame was white on white) as long as it takes to meet the bed (FLAME_MAX at the most), and the
 * hot spot (a soft dot, added to the coals) are drawn from load (their programs made then: warmLater), shown only while it burns; its
 * sparks are the hearth's sparks' material over again (one program), their points written in place. Nothing's made in a frame.
 *
 * (item 1867, the owner's 「噴燈造型再優化且為可互動元件，要有黑線」) And the player's: a click stands it up on its can, alight, another puts it out; dragged, it's in the
 * hand, over the coals alight and played on what's under the pointer (they catch under it as under the cooks'); let go of, it's back in its place. While
 * a cook has it it's theirs, and while it's the player's no cook takes it up.
 */
import { memo, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { clickTorch, CLICK_AT, newPlayerTorch, nextSpot, playerHas, stepPlayerTorch, TORCH_COOL_S, TORCH_LIT, TORCH_USE_S, beatAt, coldSpot, flameOf, torchBeat, torchBody, torchCall, torchHeats, torchPose, torchSweep, torchTick, type TorchBeatNow,
  type TorchBodyNow, type TorchNow, type TorchPose } from '@/game/kitchen/torch'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { SOFT_DOT } from '@/scene/effects/softDot'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { atHisFire, ALONG, COOK_NOTCH, FETCHER, FIRE_FLARE, FIRE_SHIFT, HELPER_OUT, LAY, OWNER_DUE, OWNER_GRILL, PLATER_OUT, SEATS_TAKEN, SEEN, seenLately, tipOver } from '@/shops/grill/bar'
import { isDue } from '@/game/staff/ownerDue'
import { TONGS_HAND } from '@/shops/grill/staff/bossTongs'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { CHEF_CARRY, CHEF_TRIP } from '@/shops/grill/roasting/crew'
import { CHEF_TURN } from '@/shops/grill/roasting/turnOver'
import { CHEF_AT, NOTCH_STEP } from '@/shops/grill/roasting/kitchen'
import { torchClick, torchOut, torchRoar } from '@/shops/grill/sounds/torchSound'
import { RING_CLEAR } from '@/shops/grill/roasting/hearth'
import { KINDLED } from './kindled'
import { TORCH, TORCH_ALONG, TORCH_KEY } from './torchJob'

const URL = import.meta.env.BASE_URL + 'models/torch.glb'
/** drawn K times its real size, as the cook table's things are (the fan's twice, the order printer 1.5): its wand's long already, and the
 * strip it lies in (0.665 between the notch's edge and the basket's rim) takes it 0.61 long with 2.7 cm either end */
export const TORCH_K = 1.15
/** how it lies (the Roasting frame's turn about the upright): along the table, its nozzle away from the notch (-ALONG; +x turned by y is
 * (cos, 0, -sin)) */
const REST_YAW = Math.atan2(ALONG.z, -ALONG.x)
/** (the Roasting frame) its user's place: the owner's in the notch, on its step (as Roasting's carry has it) */
const HOME = CHEF_AT.clone().setY(CHEF_AT.y + NOTCH_STEP.h)
/** (the Roasting frame) where its flame's played with no stick still black in its reach (game/kitchen/torch's coldSpot finds none): the
 * bed's near half before the hands, a stick's top there (game/coalPile's salt, 0.22 at the middle, and a stick on it) */
const AIM = new THREE.Vector3().addScaledVector(LAY, 0.15).addScaledVector(ALONG, TORCH_ALONG).setY(0.26)
/** (the Roasting frame) where its user's hands are as it's played: over the seasonings' rack's back edge (0.97 out), over its two low dishes
 * (TORCH_ALONG): the can behind the rack, the wand over the dishes; and how far from there (flat) a stick's still in its flame's reach (the
 * wand 0.47 on, the flame FLAME_MAX) */
const HANDS_AT = new THREE.Vector3().addScaledVector(ALONG, TORCH_ALONG).addScaledVector(LAY, 0.95)
const HANDS_FLAT = { x: HANDS_AT.x, z: HANDS_AT.z }
const COLD_REACH = 1.1
/** his hands' height over the table's top as he holds it before him, and as he plays it into the bed: up over the rack's low dishes there
 * (0.25 to 0.3 up, their spoons to 0.4: the can's underside 4 cm over them), below his chin (his mouth 0.62 up, his eyes 0.7). (item 1625:
 * 0.52 put the can before his mouth and nose seen from across the hearth, the customers' side: 0.46, the can down at his chest, his wand
 * still over the spoons) */
const HOLD_UP = 0.3, AIM_UP = 0.46
/** how far from its user's feet his hands are, the owner's (Boss's hold act: reaching 0.66 out, holding 0.6) and the second cook's (his
 * arms' reach as StaffFigure bends them: 0.5, 0.49; at his chest 0.36) */
const OWNER_OUT = { reach: 0.66, hold: 0.6 }, SECOND_OUT = { reach: 0.5, hold: 0.49 }, SECOND_CHEST = 0.36
/** how far (radians) its user's turned right of the way it's pointed as he plays it: his hands' middle left of his own, the can past his
 * right shoulder and his face clear of it, seen from across the hearth (square on, the can was before his nose: tests/e2e/_torch1562b) */
const SIDE_TURN = 0.38
/** how near the notch's sides he stands (his shoulders clear of its edges, the hearth's guard's own room 0.12 inside that), and no nearer
 * its back than LAY_IN (his belly clear of the rack; the guard's 1.17) */
const NOTCH_IN = 0.26, LAY_IN = 1.3
/** the flame's longest (the world's units, from the nozzle's mouth: it's drawn as far as the bed, no further) and its tongue's girth (its
 * model's units, before TORCH_K) */
const FLAME_MAX = 0.75, FLAME_R = 0.022
/** the hot spot on the coals (the world's units across) and how fast it glows up under the flame and fades after it (per second) */
const SPOT_W = 0.34, SPOT_UP = 3, SPOT_DOWN = 0.45
/** sparks off the hot spot: how many at most in the air, how many a second while it's played on them */
const SPARK_N = 24, SPARK_RATE = 14

// ---- the flame: a lathe of rings along +x (0 at the nozzle, 1 where it meets the bed), a blue inner cone inside an orange tongue, one
// geometry, its colours and how much each covers what's behind in its points
function flameGeometry() {
  const SEG = 8
  const pos: number[] = [], col: number[] = [], idx: number[] = []
  const lathe = (rings: readonly (readonly [number, number, number, number, number, number])[]) => {
    const base = pos.length / 3
    for (const [x, r, cr, cg, cb, ca] of rings) {
      for (let i = 0; i < SEG; i++) {
        const a = (i / SEG) * Math.PI * 2
        pos.push(x, Math.cos(a) * r, Math.sin(a) * r)
        col.push(cr, cg, cb, ca)
      }
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < SEG; i++) {
        const a = base + j * SEG + i, b = base + j * SEG + ((i + 1) % SEG), c = a + SEG, d = b + SEG
        idx.push(a, c, b, b, c, d)
      }
    }
  }
  // (the tongue: from the nozzle's mouth, swelling as it goes, spread a little where it meets the bed; item 1867: a gas torch's own blue (it was orange from a
  // quarter on), violet toward its end, only the last of it, on the coals, orange)
  lathe([[0, 0.45, 0.2, 0.42, 1, 0.5], [0.1, 0.62, 0.24, 0.46, 1, 0.6], [0.25, 0.8, 0.26, 0.5, 1, 0.62], [0.55, 0.92, 0.42, 0.46, 1, 0.5],
    [0.85, 0.9, 0.95, 0.5, 0.42, 0.36], [1, 0.7, 1, 0.42, 0.12, 0]])
  // (the inner cone: bright blue-white at the mouth to a point a quarter along)
  lathe([[0, 0.36, 0.7, 0.85, 1, 0.95], [0.1, 0.26, 0.5, 0.7, 1, 0.9], [0.24, 0.03, 0.35, 0.55, 1, 0.5]])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4))
  g.setIndex(idx)
  // (its girth by its rings' radius: scaled to FLAME_R across, 1 along (the flame's length is its x scale))
  g.scale(1, FLAME_R, FLAME_R)
  g.computeBoundingSphere()
  return g
}
const FLAME_GEO = typeof document !== 'undefined' ? flameGeometry() : new THREE.BufferGeometry()
const FLAME_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
FLAME_MAT.name = 'TorchFlame'
// (both its sides in one draw, in its points' order: its tongue, then its blue cone over it)
FLAME_MAT.forceSinglePass = true
// ---- the hot spot on the coals: a soft dot, red-orange, added to them
const SPOT_GEO = new THREE.PlaneGeometry(1, 1)
const SPOT_MAT = new THREE.MeshBasicMaterial({ map: SOFT_DOT, color: new THREE.Color(1, 0.36, 0.08), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
SPOT_MAT.name = 'TorchSpot'
// ---- sparks: the hearth's own sparks' material (Roasting's: the same settings, so the same program)
const SPARK_MAT = new THREE.PointsMaterial({ map: SOFT_DOT, size: 0.02, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
// (their programs made with the room's, as it loads: never as the shop's open)
if (typeof document !== 'undefined') {
  const w = new THREE.Group()
  w.add(new THREE.Mesh(FLAME_GEO, FLAME_MAT), new THREE.Mesh(SPOT_GEO, SPOT_MAT))
  warmLater(w)
}

/** the model's materials as the room's toon ones, its picture kept: one for as long as the page is open */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
function toon(made: THREE.Material) {
  const m = made as THREE.MeshStandardMaterial
  let t = TOONS.get(m.uuid)
  if (!t) { t = new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color }); t.name = m.name; TOONS.set(m.uuid, t) }
  return t
}

// (scratch, never made in a frame)
const V = [0, 1, 2, 3, 4].map(() => new THREE.Vector3())
const HELD = new THREE.Vector3(), AIMED = new THREE.Vector3(), SIDE = new THREE.Vector3()
const GRIP_L = new THREE.Vector3(), REACH_S = new THREE.Vector3(), LIFT_S = new THREE.Vector3(), AIM_S = new THREE.Vector3(), FACE_L = new THREE.Vector3()
const PHI = new THREE.Vector3(), FLAT0 = new THREE.Vector3()
const POSE: TorchPose = { held: 0, rise: 0, high: 0, step: 0, face: 0, yaw: 0, up: 0, aim: 0, slide: 0, settle: 0 }
const BODY: TorchBodyNow = { lean: 0, jolt: 0, tremble: 0 }
const BEAT: TorchBeatNow = { phase: 'reach', k: 0, i: 0 }
/** how near its place (flat) its user's hands have to be before it's taken up, and before it's let go of (game/kitchen/torch's waits): the
 * owner's held before him are a few centimetres short of where they reach to */
const THERE_R = 0.12
/** (the Roasting frame) a place on the notch's step, `a` along and `l` out, brought into where its user can stand there (NOTCH_IN off its
 * sides, no nearer the fire than LAY_IN, no further back than his own place) */
function notchAt(out: THREE.Vector3, a: number, l: number) {
  const fs = FIRE_SHIFT.dot(ALONG)
  const al = THREE.MathUtils.clamp(a, COOK_NOTCH.along[0] + NOTCH_IN - fs, COOK_NOTCH.along[1] - NOTCH_IN - fs)
  return out.set(0, HOME.y, 0).addScaledVector(ALONG, al).addScaledVector(LAY, THREE.MathUtils.clamp(l, LAY_IN, HOME.dot(LAY)))
}
const inNotch = (out: THREE.Vector3, x: number, z: number) => notchAt(out, x * ALONG.x + z * ALONG.z, x * LAY.x + z * LAY.z)
/** how far back from the table its user steps with it as he takes it up, and as he brings it back down to lay it there (from his own place:
 * his hands, as far out before him, behind the rack's back) */
const BACK_FROM_HOME = 0.05
/** its nozzle's tilt (radians, up +) as it's held up ready: its wand turned over the rack that way, clear of what stands on it */
const READY_PITCH = 0.8
const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion()
const M = new THREE.Matrix4()
const UP = new THREE.Vector3(0, 1, 0)
/** what's asked of game/kitchen/torch's torchCall, filled in each time */
/** (item 1943) the next stick to light, and how fast the nozzle's moved over to it (the Roasting frame's units a second) */
const NEXT_AT = new THREE.Vector3(), NOZZLE_V = 0.28
const NOW: TorchNow = { open: false, out: false, since: Infinity, load: 0, guests: 0, heat: 0, bed: 0, ownerFree: false, ownerHere: false, secondFree: false }

/** (item 1867) the player's: how high over the table it's carried, how far off the coals its mouth's held, how long its flame is with nothing under it; how far
 * the pointer's to go before it's taken up and not clicked (px) */
const CARRY_UP = 0.62, OFF_COALS = 0.24, FREE_FLAME = 0.15, TAKEN = 6
/** ... which way it's pointed there (the Roasting frame): in at them from the cook's side, low enough to go in under the net; carried, its nozzle up a little */
const DOWN_AT = LAY.clone().multiplyScalar(-0.93).setY(-0.36).normalize(), CARRIED = LAY.clone().multiplyScalar(-0.95).setY(0.3).normalize()
const RAY = new THREE.Raycaster(), NDC = new THREE.Vector2(), PLANE = new THREE.Plane()
const HAND_P = new THREE.Vector3(), HAND_Q = new THREE.Quaternion()

/** a quaternion turning +x to `axis` and +y as near `up` as it goes (the torch's length, its can's top) */
const AX = new THREE.Vector3(), AY = new THREE.Vector3(), AZ = new THREE.Vector3()
function aimQuat(out: THREE.Quaternion, axis: THREE.Vector3, up: THREE.Vector3) {
  const x = AX.copy(axis).normalize()
  const z = AZ.crossVectors(x, up)
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1)
  z.normalize()
  const y = AY.crossVectors(z, x).normalize()
  M.makeBasis(x, y, z)
  return out.setFromRotationMatrix(M)
}
/**
 * The can's pitch (radians, up +) held by its grip at `g` for the flame out of its wand's mouth to go through `a`, `h` the flat way to it:
 * the mouth (nx along the can from the grip, ny over it, the world's units) and the flame's way (`rise` over the can's) turn together, so
 * the flame's line keeps the same offset from the grip however it's tipped (nx, ny across the flame's way: c); tipped to the way to `a`
 * less the angle that offset makes at `a`'s distance
 */
function pitchTo(g: THREE.Vector3, a: THREE.Vector3, h: THREE.Vector3, nx: number, ny: number, rise: number) {
  const D = (a.x - g.x) * h.x + (a.z - g.z) * h.z, Hy = a.y - g.y
  const c = ny * Math.cos(rise) - nx * Math.sin(rise)
  return Math.atan2(Hy, D) - rise - Math.asin(THREE.MathUtils.clamp(c / Math.max(1e-6, Math.hypot(D, Hy)), -1, 1))
}

export const Torch = memo(function Torch({ fire, heat, lang }: { fire?: RefObject<number>; heat?: RefObject<number>; lang: Lang }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { model, grip, tail, tipAt, along, rise, nx, ny } = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = toon(m.material as THREE.Material)
      m.castShadow = true
      m.receiveShadow = true
    })
    const at = (n: string, v: THREE.Vector3) => { const o = r.getObjectByName(n); return o ? o.position.clone() : v }
    const grip = at('TorchGrip', new THREE.Vector3(-0.08, 0.034, 0)), tip = at('TorchTip', new THREE.Vector3(0.326, 0.077, 0))
    const neck = at('TorchNeck', new THREE.Vector3(0.242, 0.074, 0))
    // (item 1867: 3 mm it was, lost a step away)
    inkModel(r, () => false, { width: 0.0062, weld: true })
    const along = tip.clone().sub(neck).normalize()
    // (its wand's mouth from its grip, in the torch's own frame: the model's drawn with its grip at that frame's origin)
    const tipAt = tip.clone().sub(grip)
    // (its can's back end, along it: what it stands on)
    const tail = new THREE.Box3().setFromObject(gltf.scene).min.x
    return { model: r, grip, tail, tipAt, along, rise: Math.atan2(along.y, along.x), nx: tipAt.x * TORCH_K, ny: tipAt.y * TORCH_K }
  }, [gltf])
  // (the flame turned from +x to the tube's way, out of its mouth)
  const flameQ = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), along), [along])
  /** its grip lying in its place, in the place's own frame (its foot 1.5 mm over the table's top) */
  const restGrip = useMemo(() => grip.clone().multiplyScalar(TORCH_K), [grip])
  const own = useRef<THREE.Group>(null)
  const place = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const flame = useRef<THREE.Mesh>(null)
  const spot = useRef<THREE.Mesh>(null)
  const sparkPts = useRef<THREE.Points>(null)
  const sparks = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARK_N * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARK_N * 3), 3))
    return { g, v: new Float32Array(SPARK_N * 3), life: new Float32Array(SPARK_N), owe: 0, hot: 0 }
  }, [])
  useEffect(() => () => sparks.g.dispose(), [sparks])
  /** the roar while it burns, and whether its click's been heard this use */
  const roar = useRef<ReturnType<typeof torchRoar> | null>(null)
  const clicked = useRef(false)
  const heardAt = useRef(0)
  useEffect(() => () => { roar.current?.stop(); roar.current = null; if (CHEF_CARRY.key === TORCH_KEY) CHEF_CARRY.key = null; TORCH.who = null; TORCH.heating = false }, [])
  // ---- (item 1867) the player's hand on it
  const camera = useThree((s) => s.camera), gl = useThree((s) => s.gl)
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null
  /** where the pointer has it (the Roasting frame, over the table), and how far it's come to that from its place, and over the coals */
  const mine = useRef({ to: new THREE.Vector3(), now: new THREE.Vector3(), k: 0, over: 0, letGo: null as null | (() => void) })
  const aimAt = (x: number, y: number) => {
    const fr = own.current?.parent
    if (!fr) return
    const rect = gl.domElement.getBoundingClientRect()
    RAY.setFromCamera(NDC.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), camera)
    // (where the pointer meets the coals' height)
    PLANE.setFromNormalAndCoplanarPoint(UP, V[0].set(0, AIM.y, 0).applyMatrix4(fr.matrixWorld))
    const hit = RAY.ray.intersectPlane(PLANE, V[0])
    if (hit) { fr.worldToLocal(hit); const d = Math.hypot(hit.x, hit.z), k = d > 2.4 ? 2.4 / d : 1; mine.current.to.set(hit.x * k, AIM.y, hit.z * k) }
  }
  const onDown = (e: { stopPropagation: () => void; nativeEvent: PointerEvent }) => {
    if (getEdit().on || TORCH.who !== null || e.nativeEvent.button !== 0 || mine.current.letGo) return
    e.stopPropagation()
    const P = TORCH.player, x0 = e.nativeEvent.clientX, y0 = e.nativeEvent.clientY
    if (controls) controls.enabled = false
    const move = (ev: PointerEvent) => {
      if (!P.held) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < TAKEN) return
        P.held = true
        mine.current.k = 0
        document.body.classList.add('is-carrying')
        document.body.style.cursor = 'grabbing'
      }
      aimAt(ev.clientX, ev.clientY)
    }
    const done = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', done)
      mine.current.letGo = null
      if (P.held) { P.held = false; P.lit = false; document.body.classList.remove('is-carrying'); document.body.style.cursor = '' }
      if (controls) controls.enabled = true
    }
    const up = () => { const took = P.held; done(); if (!took) clickTorch(P) }
    mine.current.letGo = done
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', done)
  }
  useEffect(() => { const m = mine.current; return () => { m.letGo?.(); Object.assign(TORCH.player, newPlayerTorch()) } }, [])
  // (where it's played till a use picks its stick: the bed's near half)
  useEffect(() => { TORCH.target.copy(AIM) }, [])

  /** done with it (or broken off): put back at once if it isn't, the owner's hands let go, the roar out */
  const end = () => {
    if (CHEF_CARRY.key === TORCH_KEY) CHEF_CARRY.key = null
    if (TORCH.who === 'owner') { OWNER_GRILL.on = false; OWNER_GRILL.handY = NaN; OWNER_GRILL.lean = 0; OWNER_GRILL.hold = false }
    // (the second cook's walk back is crewWalk's: he's left to it)
    if (TORCH.who === 'second' && TORCH.leg === 'use') { TORCH.leg = 'back'; TORCH.t = 0 }
    else if (TORCH.who === 'owner') TORCH.who = null
    TORCH.since = 0
    TORCH.heating = TORCH.kindling = false
    TORCH.cut = false
    roar.current?.stop(); roar.current = null
    clicked.current = false
  }

  useFrame((_, delta) => {
    const o = own.current, pl = place.current, b = body.current
    const fr = o?.parent
    if (!o || !pl || !b || !fr) return
    const dt = tick(delta), now = performance.now(), edit = getEdit().on
    // (where it lies and its user stands, and the coals it's played on: the world's, measured from where it's been put)
    pl.updateWorldMatrix(true, false)
    TORCH.rest.copy(restGrip).applyMatrix4(pl.matrixWorld)
    TORCH.restAxis.set(1, 0, 0).transformDirection(pl.matrixWorld)
    TORCH.restUp.set(0, 1, 0).transformDirection(pl.matrixWorld)
    const top = V[0].set(0, 0, 0).applyMatrix4(fr.matrixWorld).y

    // ---- who's sent for it (game/kitchen/torch): the shop open and busy, the fire slow to catch, the torch in its place and rested
    const ownerHere = atHisFire()
    const P = TORCH.player
    if (edit && playerHas(P)) { mine.current.letGo?.(); Object.assign(P, newPlayerTorch()) }
    if (TORCH.who === null) {
      if (dt > 0 && Number.isFinite(TORCH.since)) TORCH.since += dt
      const opened = SHOP.open && !SHOP.leaving
      if (!edit && fire && heat && (opened || TORCH.light) && !playerHas(P)) {
        const sec = FETCHER.id
        NOW.open = opened
        // (item 1943: charcoal lying there and none of it red: a few sticks of it, or no more coming)
        NOW.light = TORCH.light
        NOW.cold = KINDLED.laid > 0 && KINDLED.red === 0 && (KINDLED.laid >= TORCH_LIT || KINDLED.coldFor > 12 || TORCH.light)
        NOW.out = false
        NOW.since = TORCH.since
        NOW.load = TORCH.load
        NOW.guests = SEATS_TAKEN.size
        NOW.heat = heat.current ?? 0
        NOW.bed = fire.current ?? 0
        NOW.ownerHere = ownerHere
        NOW.ownerFree = ownerHere && CHEF_CARRY.key === null && CHEF_TURN.key === null && !OWNER_GRILL.fanning && now > OWNER_GRILL.fanUntil && now > OWNER_GRILL.dabUntil && now > OWNER_GRILL.pierceUntil + 300 && !isDue(OWNER_DUE, SEEN.ms)
        NOW.secondFree = opened && !!sec && seenLately(CHEF_TRIP.seenAt) && CHEF_TRIP.phase === 'idle' && !FETCHER.busy && PLATER_OUT.id !== sec && HELPER_OUT.id !== sec
          && HELPER_OUT.queued === 0 && ON_DUTY.in.has(sec)
        const who = torchCall(NOW)
        if (who) {
          TORCH.who = who
          TORCH.t = 0
          TORCH.waited = TORCH.more = 0
          TORCH.kindling = NOW.cold
          if (!coldSpot(TORCH.coals, HANDS_FLAT, COLD_REACH, TORCH.target)) TORCH.target.copy(AIM)
          TORCH.cut = false
          TORCH.uses[who]++
          clicked.current = false
          if (who === 'owner') { TORCH.leg = 'use'; CHEF_CARRY.key = TORCH_KEY }
          else {
            TORCH.leg = 'go'; FETCHER.busy = true; TORCH.sentAt = now
            // (his hands' first place once he's there: on it where it lies)
            TORCH.hands.left.copy(TORCH.rest); TORCH.hands.right.copy(TORCH.rest)
          }
        }
      }
    }
    // ---- the second cook sent for it, his round not walked any more (off home, his place gone): let go of; there and at it a minute on
    // (held up somewhere on the way): put back, him sent home with it (never left waiting on it, his board's work and the plates' held up)
    if (TORCH.who === 'second') {
      if (!seenLately(CHEF_TRIP.seenAt, 1500)) { TORCH.who = null; TORCH.leg = 'use'; TORCH.body = null; TORCH.heating = false; FETCHER.busy = CHEF_TRIP.phase !== 'idle' }
      else if (TORCH.leg === 'go' && now - TORCH.sentAt > 60000) { TORCH.leg = 'back'; TORCH.since = 0 }
    }
    // ---- in use: its time on (the shop's seconds), broken off if its user's gone (the owner away from his fire, edit mode, the shop shut);
    // waiting on him before it's taken up and before it's let go of till his hands are at its place (last frame's: the owner's drawn ones,
    // the second cook's reach the way he's turned; game/kitchen/torch's torchTick)
    let there = true
    // (item 1843: his tongs down on their rest first, and his hand back from it)
    if (TORCH.who === 'owner') there = !TONGS_HAND.busy && Math.hypot(OWNER_GRILL.hand.x - TORCH.rest.x, OWNER_GRILL.hand.z - TORCH.rest.z) < THERE_R
    else if (TORCH.who === 'second' && TORCH.body) {
      const e = TORCH.body.matrixWorld.elements, f = Math.hypot(e[8], e[10]) || 1
      there = Math.hypot(e[12] + (e[8] / f) * SECOND_OUT.reach - TORCH.rest.x, e[14] + (e[10] / f) * SECOND_OUT.reach - TORCH.rest.z) < THERE_R
    }
    // (item 1943: a cold hearth lit: played on till a few of its sticks are red)
    const hold = TORCH.kindling && KINDLED.red < Math.min(TORCH_LIT, KINDLED.laid)
    let using = false
    if (TORCH.who === 'owner') {
      if (edit || !ownerHere || !(SHOP.open || TORCH.kindling)) end()
      else { torchTick(TORCH, dt, there, hold); if (TORCH.t >= TORCH_USE_S) end(); else using = true }
    } else if (TORCH.who === 'second' && TORCH.leg === 'use') {
      if (edit || !TORCH.body?.parent || !SHOP.open) end()
      else {
        // (the owner back at his fire, it's his: not taken up yet, left where it lies; lit, its flame put out where it's got to and it put
        // back; between, once it's lit)
        if (ownerHere && !TORCH.cut && TORCH.t < beatAt('lift')) { end(); TORCH.since = TORCH_COOL_S }
        else {
          if (ownerHere && !TORCH.cut && TORCH.t >= beatAt('click') && TORCH.t < beatAt('off')) { TORCH.cut = true; TORCH.t = beatAt('off') }
          torchTick(TORCH, dt, there, hold)
          if (TORCH.t >= TORCH_USE_S) end(); else using = true
        }
      }
    }
    const t = TORCH.t
    const beat = using ? torchBeat(t, BEAT) : null
    const pose = using ? torchPose(t, POSE) : null
    const bodyNow = using ? torchBody(t, BODY) : null
    // ---- the stick it's played on (game/kitchen/torch's coldSpot: the still-black sticks' nearest one, in the flame's reach), looked for
    // again as it's reached for and taken up (the bed as it is then); from the aim on, kept: the flame held on it
    if (beat && beat.i <= 1 && !coldSpot(TORCH.coals, HANDS_FLAT, COLD_REACH, TORCH.target)) TORCH.target.copy(AIM)
    // (item 1943: lighting it, on to the next black stick as the one under it's caught: the nozzle moved over to it, not jumped)
    if (beat && TORCH.kindling && beat.phase === 'spray' && nextSpot(TORCH.coals, TORCH.target, HANDS_FLAT, COLD_REACH, NEXT_AT)) {
      const d = NEXT_AT.distanceTo(TORCH.target)
      if (d > 1e-4) TORCH.target.lerp(NEXT_AT, Math.min(1, (NOZZLE_V * dt) / d))
    }
    TORCH.aim.copy(TORCH.target).applyMatrix4(fr.matrixWorld)
    // ---- where its user stands and what he's turned to (the Roasting frame, then the world's): by it as it's reached for and put back (his
    // reach off its grip, back toward his own place; and for the next to come to); stepped back over to play it, his hands over the rack
    // (HANDS_AT), it pointed from them at its stick and his body turned SIDE_TURN right of that; from one to the other as it's lifted clear
    // of the table and as it's lowered, eased (Boss and crewWalk step them over at a step's pace)
    const out = TORCH.who === 'second' ? SECOND_OUT : OWNER_OUT
    {
      const g = fr.worldToLocal(GRIP_L.copy(TORCH.rest))
      const dx = g.x - HOME.x, dz = g.z - HOME.z, d = Math.hypot(dx, dz) || 1
      inNotch(REACH_S, g.x - (dx / d) * out.reach, g.z - (dz / d) * out.reach)
      PHI.set(TORCH.target.x - HANDS_AT.x, 0, TORCH.target.z - HANDS_AT.z)
      if (PHI.lengthSq() < 1e-6) PHI.copy(LAY).negate()
      PHI.normalize().applyAxisAngle(UP, -SIDE_TURN)
      inNotch(AIM_S, HANDS_AT.x - PHI.x * out.hold, HANDS_AT.z - PHI.z * out.hold)
      notchAt(LIFT_S, AIM_S.dot(ALONG), HOME.dot(LAY) - BACK_FROM_HOME)
      FACE_L.copy(HANDS_AT).add(PHI)
    }
    // (by it (step 0), back from the table with it (1), in over the rack (2): game/kitchen/torch's torchPose)
    const step = pose?.step ?? 0
    if (step <= 1) TORCH.stand.lerpVectors(REACH_S, LIFT_S, step)
    else TORCH.stand.lerpVectors(LIFT_S, AIM_S, step - 1)
    fr.localToWorld(TORCH.stand)
    // (turned to it where it lies (its grip) .. off the coals: eased between the two)
    fr.localToWorld(TORCH.face.copy(FACE_L))
    TORCH.face.lerpVectors(TORCH.rest, TORCH.face, pose?.face ?? 0)

    // ---- the owner, his hands and his feet as the beats have them (Boss stands and turns him; Roasting leaves him be meanwhile)
    let hands: THREE.Vector3 | null = null
    if (using && TORCH.who === 'owner' && beat && pose && bodyNow) {
      OWNER_GRILL.stand.copy(TORCH.stand)
      OWNER_GRILL.face.copy(TORCH.face)
      OWNER_GRILL.lean = bodyNow.lean
      OWNER_GRILL.hold = pose.held > 0.3
      // (down at it on the table, up before his chest, on up over the rack)
      const restY = THREE.MathUtils.clamp(TORCH.rest.y + 0.04, top + 0.1, top + 0.4)
      OWNER_GRILL.handY = restY + (top + HOLD_UP - restY) * pose.rise + (AIM_UP - HOLD_UP) * pose.high
      OWNER_GRILL.on = true
      hands = OWNER_GRILL.hand
    }
    // ---- the second cook's: his hands from where he stands, turned as he's turned (crewWalk stands him in the owner's place)
    const fig = TORCH.body
    if (using && TORCH.who === 'second' && fig?.parent && beat && pose && bodyNow) {
      fig.updateWorldMatrix(true, false)
      const e = fig.matrixWorld.elements
      // (his forward and his left, flat, in the world)
      const fwd = V[1].set(e[8], 0, e[10]).normalize()
      const feet = V[3].setFromMatrixPosition(fig.matrixWorld)
      const restY = THREE.MathUtils.clamp(TORCH.rest.y + 0.04, top + 0.1, top + 0.4)
      const y = restY + (top + HOLD_UP - restY) * pose.rise + (AIM_UP - HOLD_UP) * pose.high
      // (out to it where it lies, in to his chest as he takes it up, out over the rack as he raises it (his stand's HANDS_AT); and back)
      const outNow = out.reach + (SECOND_CHEST - out.reach) * pose.rise + (out.hold - SECOND_CHEST) * pose.high
      hands = V[0].copy(feet).addScaledVector(fwd, outNow).setY(y)
      TORCH.lean = bodyNow.lean
    }

    // ---- the torch: in its place, or in their hands (eased from one to the other as it's lifted and put down), pointed at the coals
    if (using && hands && pose) {
      const k = pose.held
      // (held: its can's way flat from the way it lay (yaw 0) round the short way to toward where it's played (yaw 1; turned with the sweep
      // through the spray); tipped from level (as it lay) up to ready (its nozzle up, as it's turned over the rack) and down so the flame out
      // of its wand's mouth goes there (aim 1: pitchTo), past it a moment as it's swung in (the aim's overshoot); its can's top up)
      const flat = V[2].set(TORCH.aim.x - hands.x, 0, TORCH.aim.z - hands.z)
      const lay0 = FLAT0.set(TORCH.restAxis.x, 0, TORCH.restAxis.z).normalize()
      if (flat.lengthSq() < 1e-6) flat.copy(lay0)
      flat.normalize()
      const pitch = pitchTo(hands, TORCH.aim, flat, nx, ny, rise)
      const turn = Math.atan2(lay0.z * flat.x - lay0.x * flat.z, lay0.x * flat.x + lay0.z * flat.z)
      flat.copy(lay0).applyAxisAngle(UP, turn * pose.yaw + torchSweep(t, TORCH.more))
      const ready = READY_PITCH * pose.up
      const pa = ready + (pitch - ready) * pose.aim
      const axis = AIMED.copy(flat).multiplyScalar(Math.cos(pa)).addScaledVector(UP, Math.sin(pa))
      aimQuat(Q1, axis, UP)
      // (the recoil: back along its length a hair as the flame pops on)
      const jolt = bodyNow?.jolt ?? 0
      HELD.copy(hands).addScaledVector(axis, -jolt)
      // (its place's: lying there, turned as it lies, rocking a moment on its can as it's put down)
      aimQuat(Q2, TORCH.restAxis, TORCH.restUp)
      if (pose.settle) Q2.multiply(Q0.setFromAxisAngle(V[2].set(1, 0, 0), 0.07 * pose.settle))
      if (pose.slide) V[2].copy(TORCH.rest).addScaledVector(TORCH.restAxis, -0.01 * pose.slide)
      else V[2].copy(TORCH.rest)
      // (world, eased between; then into its place's frame)
      HELD.lerpVectors(V[2], HELD, k)
      Q2.slerp(Q1, k)
      // (the second cook's hands on its can either side of its grip, wherever it is: on it as it's taken up, held and put back)
      if (TORCH.who === 'second') {
        const half = 0.034 * TORCH_K + 0.03
        SIDE.set(0, 0, 1).applyQuaternion(Q2)
        TORCH.hands.left.copy(HELD).addScaledVector(SIDE, half)
        TORCH.hands.right.copy(HELD).addScaledVector(SIDE, -half)
      }
      pl.worldToLocal(b.position.copy(HELD))
      pl.getWorldQuaternion(Q0).invert()
      b.quaternion.copy(Q0).multiply(Q2)
    } else {
      b.position.copy(restGrip)
      b.quaternion.identity()
    }
    // ---- (item 1867) the player's: stood up on its can in its place, alight; or in his hand, over the coals its mouth down at what's under the pointer
    const m = mine.current, real = Math.min(0.1, delta)
    if (playerHas(P) || m.k > 0) {
      const over = P.held && Math.hypot(m.to.x, m.to.z) < RING_CLEAR
      const says = stepPlayerTorch(P, real, over && m.k > 0.8 && m.over > 0.7)
      if (says === 'light') torchClick(TORCH.tip); else if (says === 'out') torchOut(TORCH.tip)
      // (stood up: over on its back end where its middle lay, a little past upright and back)
      const u = P.held ? Math.min(1, P.up) : P.up, s = u * u * (3 - 2 * u) + 0.12 * Math.sin(Math.PI * u) * u
      aimQuat(Q1, UP, V[2].copy(TORCH.restAxis).negate())
      aimQuat(Q2, TORCH.restAxis, TORCH.restUp)
      Q2.slerp(Q1, s)
      HELD.copy(TORCH.rest); HELD.y += ((grip.x - tail) * TORCH_K - (TORCH.rest.y - top)) * s + 0.02 * Math.sin(Math.PI * Math.min(1, u))
      // (in his hand: eased there from its place, and after the pointer)
      if (P.held && m.k === 0) m.now.copy(m.to)
      m.now.lerp(m.to, 1 - Math.exp(-14 * real))
      m.k = P.held ? Math.min(1, m.k + real / 0.22) : Math.max(0, m.k - real / 0.28)
      m.over = THREE.MathUtils.clamp(m.over + (over ? real : -real) / 0.2, 0, 1)
      if (m.k > 0) {
        const o_ = m.over * m.over * (3 - 2 * m.over), k = m.k * m.k * (3 - 2 * m.k)
        V[2].copy(CARRIED).lerp(DOWN_AT, o_).normalize()
        aimQuat(HAND_Q, V[2].transformDirection(fr.matrixWorld), UP)
        // (its mouth OFF_COALS short of what it's played on; carried, its grip over the pointer)
        HAND_P.copy(tipAt).multiplyScalar(TORCH_K).applyQuaternion(HAND_Q)
        V[3].copy(m.now).addScaledVector(DOWN_AT, -OFF_COALS)
        fr.localToWorld(V[3]).sub(HAND_P)
        V[4].copy(m.now).setY(CARRY_UP).addScaledVector(LAY, 0.12)
        fr.localToWorld(V[4])
        HELD.lerp(V[4].lerp(V[3], o_), k)
        Q2.slerp(HAND_Q, k)
      }
      TORCH.at.copy(m.now)
      if (P.held && over) fr.localToWorld(TORCH.aim.copy(m.now))
      pl.worldToLocal(b.position.copy(HELD))
      pl.getWorldQuaternion(Q0).invert()
      b.quaternion.copy(Q0).multiply(Q2)
    }
    const played = !using && P.held && P.f > 0

    // ---- the flame, the hot spot, the sparks, its sounds
    const f = using ? flameOf(t) : P.f
    // (where its wand's mouth is and which way the flame goes out of it, how far that is to the bed (the height it's played at), and whether
    // it gets there: the flame drawn that long and no longer, FLAME_MAX at the most)
    b.updateWorldMatrix(true, false)
    const tipW = V[1].copy(tipAt).applyMatrix4(b.matrixWorld)
    const dirW = V[2].copy(along).transformDirection(b.matrixWorld)
    const reach = !using && !played ? FREE_FLAME : dirW.y < -0.05 ? (TORCH.aim.y - tipW.y) / dirW.y : Infinity
    const hits = (using || played) && f > 0.3 && reach > 0 && reach <= FLAME_MAX
    const hitW = V[3].copy(tipW).addScaledVector(dirW, hits ? reach : 0)
    TORCH.tip.copy(tipW); TORCH.hits = hits
    if (hits) fr.worldToLocal(TORCH.hitL.copy(TORCH.hit.copy(hitW)))
    // (the bed under its flame, from half a flame on: only where it reaches it)
    TORCH.heating = hits && (using ? torchHeats(t) : f >= 0.5)
    TORCH.flame = TORCH.heating ? Math.min(1, f) : 0
    // (a fire just torched by the player isn't by a cook)
    if (played && TORCH.heating) TORCH.since = 0
    const fl = flame.current
    if (fl) {
      fl.visible = f > 0.01
      if (fl.visible) {
        const s = now / 1000
        const flick = 1 + 0.05 * Math.sin(s * 37) + 0.04 * Math.sin(s * 53 + 1.3)
        // (its length in its own frame (inside the torch's, TORCH_K times); shot out to it as it pops on, its girth puffing past its size)
        const len = (Math.max(0.05, Math.min(FLAME_MAX, reach)) / TORCH_K) * Math.min(1, f) * flick
        fl.scale.set(len, Math.sqrt(f) * (1 + 0.06 * Math.sin(s * 41)), Math.sqrt(f) * (1 + 0.06 * Math.sin(s * 47 + 0.7)))
      }
    }
    const sp = spot.current
    sparks.hot = Math.max(0, Math.min(1, sparks.hot + (hits ? SPOT_UP * delta : -SPOT_DOWN * delta)))
    if (sp) {
      sp.visible = sparks.hot > 0.01
      if (sp.visible) {
        if (hits) fr.worldToLocal(sp.position.copy(hitW)).y += 0.012
        const w = SPOT_W * (0.55 + 0.45 * sparks.hot) * (1 + 0.05 * Math.sin(now / 90))
        sp.scale.set(w, w, 1)
        SPOT_MAT.opacity = Math.min(1, sparks.hot * 1.15)
      }
    }
    // (the hearth's own flames up a little as it's played on them, its firelight with them)
    if (hits) FIRE_FLARE.catch = Math.max(FIRE_FLARE.catch, 0.16 * f)
    // (sparks: thrown up off the hot spot, falling back, dying)
    {
      const pa = sparks.g.attributes.position as THREE.BufferAttribute, ca = sparks.g.attributes.color as THREE.BufferAttribute
      const p = pa.array as Float32Array, c = ca.array as Float32Array, v = sparks.v, life = sparks.life
      if (hits && dt > 0) sparks.owe += SPARK_RATE * dt
      const hitL = hits ? fr.worldToLocal(V[4].copy(hitW)) : null
      let alive = 0
      for (let i = 0; i < SPARK_N; i++) {
        if (life[i] <= 0 && sparks.owe >= 1 && hitL) {
          sparks.owe -= 1
          const a = Math.random() * Math.PI * 2, s = 0.1 + Math.random() * 0.3
          p[i * 3] = hitL.x + (Math.random() - 0.5) * 0.12; p[i * 3 + 1] = hitL.y + 0.02; p[i * 3 + 2] = hitL.z + (Math.random() - 0.5) * 0.12
          v[i * 3] = Math.cos(a) * s; v[i * 3 + 1] = 0.5 + Math.random() * 0.8; v[i * 3 + 2] = Math.sin(a) * s
          life[i] = 0.35 + Math.random() * 0.45
        }
        if (life[i] > 0) {
          alive++
          life[i] -= dt
          v[i * 3 + 1] -= 3.2 * dt
          p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt
          const k = Math.max(0, Math.min(1, life[i] / 0.35))
          c[i * 3] = k; c[i * 3 + 1] = 0.5 * k * k; c[i * 3 + 2] = 0.1 * k ** 3
        } else { p[i * 3 + 1] = -9; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 0 }
      }
      if (sparks.owe > 3) sparks.owe = 3
      // (drawn only while some are up: none, no draw for them)
      const pts = sparkPts.current
      if (pts) pts.visible = alive > 0
      if (alive) pa.needsUpdate = ca.needsUpdate = true
    }
    // (the click as the trigger's squeezed, the roar from then till it's let go; kept to where the nozzle is)
    if (using && beat) {
      if (!clicked.current && beat.phase === 'click' && beat.k >= CLICK_AT) { clicked.current = true; torchClick(tipW) }
      const burning = beat.phase === 'click' ? beat.k >= CLICK_AT : beat.phase === 'spray'
      if (burning && dt > 0 && !roar.current) roar.current = torchRoar(tipW)
      if ((!burning || dt <= 0) && roar.current) { roar.current.stop(); roar.current = null }
      if (roar.current && now - heardAt.current > 120) { heardAt.current = now; roar.current.move(tipW) }
    } else if (P.f > 0.1) {
      roar.current ??= torchRoar(tipW)
      if (now - heardAt.current > 120) { heardAt.current = now; roar.current.move(tipW) }
    } else if (roar.current) { roar.current.stop(); roar.current = null }
  })

  const words = { title: tl(lang, '噴燈', 'ガストーチ', 'Gas torch'),
    hint: tl(lang, '冷的炭要靠它點著：拖到炭上，照哪裡先紅哪裡｜點一下點火，再點熄火｜開店前老闆會點；炭火慢時二廚也會來噴', '冷えた炭はこれで着火：当てた所から赤くなる｜クリックで点火・消火｜開店前は店主が点火。火が遅いと二番手も使う', 'Cold charcoal needs it: drag it over the bed｜Click to light it, again to put it out｜The owner lights the fire before opening') }
  return (
    <group ref={own}>
      <Movable id="torch" label="噴燈">
        <group ref={place} rotation-y={REST_YAW} name="torch" {...tipOver(words.title, words.hint)} onPointerDown={onDown}>
          <group ref={body} scale={TORCH_K} position={restGrip}>
            <primitive object={model} position={[-grip.x, -grip.y, -grip.z]} />
            <group position={tipAt} quaternion={flameQ}>
              <mesh ref={flame} geometry={FLAME_GEO} material={FLAME_MAT} visible={false} raycast={() => {}} frustumCulled={false} />
            </group>
          </group>
        </group>
      </Movable>
      <mesh ref={spot} geometry={SPOT_GEO} material={SPOT_MAT} rotation-x={-Math.PI / 2} visible={false} raycast={() => {}} renderOrder={2} />
      <points ref={sparkPts} geometry={sparks.g} material={SPARK_MAT} frustumCulled={false} visible={false} raycast={() => {}} />
    </group>
  )
}, (a, b) => a.fire === b.fire && a.heat === b.heat && a.lang === b.lang)

useGLTF.preload(URL)
