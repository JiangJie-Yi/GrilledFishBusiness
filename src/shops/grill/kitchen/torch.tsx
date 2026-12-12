/**
 * The kitchen's cassette torch (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」): lying on the cook
 * table by the owner's notch (blender/torch.py: a charcoal lighter's long wand on a cassette can, as yakitori kitchens light their binchotan
 * with), taken up with the shop busy and the fire catching too slowly for it (game/kitchen/torch's
 * torchCall: 人多 or 單多, the heat under what a busy kitchen wants, fresh charcoal on the bed still to catch), by whoever's free: the owner
 * at his fire with his hands empty, or with him away from it, the second cook from his board (roasting/crewWalk walks him over to the
 * owner's place and back). Reached for, lifted, raised over the seasonings' rack (chin-high, between the cook and the coals: its wand over
 * the rack's two low dishes, the wasabi's and the shichimi's, TORCH_ALONG) and pointed down into the bed; the trigger squeezed
 * (its click, the gas catching), the flame held on them a few seconds, the nozzle drawn slowly over them, the body leant a little back from
 * the heat; let go, lowered, laid back in its place, rocking a moment on its round can. Under its flame the bed catches TORCH_CATCH times
 * as fast (app/domains/stage) and the coals glow up as fast (Roasting's fuel), where it plays a red-hot spot with a few sparks off it, the
 * hearth's own flames up a little (FIRE_FLARE) and its firelight with them: no light of its own.
 *
 * Its flame (a blue cone in an orange tongue, one geometry, its colours and their fading in its points; drawn over what's behind it, not
 * added to it: over the white salt an added flame was white on white) as long as it takes to meet the bed (FLAME_MAX at the most), and the
 * hot spot (a soft dot, added to the coals) are drawn from load (their
 * programs made then: warmLater), shown only while it burns; its sparks are the hearth's sparks' material over again (one program), their
 * points written in place. Nothing's made in a frame.
 */
import { memo, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { CLICK_AT, TORCH_COOL_S, TORCH_USE_S, beatAt, flameOf, torchBeat, torchBody, torchCall, torchHeats, torchPose, torchSweep, type TorchNow, easeInOut } from '@/game/kitchen/torch'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { SOFT_DOT } from '@/scene/effects/softDot'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { ALONG, COOK_NOTCH, FETCHER, FIRE_FLARE, FIRE_SHIFT, HELPER_OUT, LAY, OWNER_GRILL, PLATER_OUT, SEATS_TAKEN, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { CARRY_STEP, CHEF_CARRY, CHEF_TRIP } from '@/shops/grill/roasting/crew'
import { CHEF_AT, NOTCH_STEP } from '@/shops/grill/roasting/kitchen'
import { torchClick, torchRoar } from '@/shops/grill/sounds/torchSound'
import { TORCH, TORCH_ALONG, TORCH_KEY } from './torchJob'

const URL = import.meta.env.BASE_URL + 'models/torch.glb'
/** drawn K times its real size, as the cook table's things are (the fan's twice, the order printer 1.5): its wand's long already */
export const TORCH_K = 1.4
/** how it lies (the Roasting frame's turn about the upright): along the notch's side, its nozzle toward the hearth (-LAY; +x turned by y
 * is (cos, 0, -sin)) */
const REST_YAW = Math.atan2(LAY.z, -LAY.x)
/** (the Roasting frame) its user's place: the owner's in the notch, on its step (as Roasting's carry has it) */
const HOME = CHEF_AT.clone().setY(CHEF_AT.y + NOTCH_STEP.h)
/** (the Roasting frame) where its flame's played: the bed's near half, over the two low dishes on the rack (TORCH_ALONG), the coals' top
 * there (game/coalPile's salt, 0.2 at 0.32 out from the middle, and a stick on it) */
const AIM = new THREE.Vector3().addScaledVector(LAY, 0.32).addScaledVector(ALONG, TORCH_ALONG).setY(0.235)
/** his hands' height over the table's top as he holds it before him, and as he plays it into the bed: up over the rack (its dishes 0.25 to
 * 0.3 up, their spoons to 0.4, the tall brushes to 0.5), as his fan goes (Boss's BOSS_FAN_UP, 0.72) */
const HOLD_UP = 0.34, AIM_UP = 0.66
/** how near the notch's sides he steps along it to reach it or put it back, and to play it square on to where it's played (Roasting's
 * carry's: no nearer them than this; his hands out 0.5 to 0.6 before him as he reaches, it lying 0.55 from there) */
const NOTCH_IN = 0.32
/** the flame's longest (the world's units, from the nozzle's mouth: it's drawn as far as the bed, no further) and its tongue's girth (its
 * model's units, before TORCH_K) */
const FLAME_MAX = 0.62, FLAME_R = 0.022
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
  // (the tongue: from the nozzle's mouth, swelling as it goes, spread a little where it meets the bed; blue and thin where it leaves the
  // nozzle, the burning gas's yellow-orange through its body, a deeper orange thinning out at its end)
  lathe([[0, 0.45, 0.3, 0.45, 1, 0.35], [0.1, 0.62, 0.55, 0.62, 1, 0.45], [0.25, 0.8, 1, 0.78, 0.32, 0.8], [0.55, 0.95, 1, 0.55, 0.12, 0.72],
    [0.85, 1, 0.95, 0.36, 0.05, 0.45], [1, 0.85, 0.85, 0.22, 0.03, 0]])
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
const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion()
const M = new THREE.Matrix4()
const UP = new THREE.Vector3(0, 1, 0)
/** what's asked of game/kitchen/torch's torchCall, filled in each time */
const NOW: TorchNow = { open: false, out: false, since: Infinity, load: 0, guests: 0, heat: 0, bed: 0, ownerFree: false, ownerHere: false, secondFree: false }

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
/** how far down it's held before them, not yet pointed (radians) */
const HOLD_PITCH = -0.18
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
  const { model, grip, tipAt, along, rise, nx, ny } = useMemo(() => {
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
    inkModel(r, () => false, { width: 0.003, weld: true })
    const along = tip.clone().sub(neck).normalize()
    // (its wand's mouth from its grip, in the torch's own frame: the model's drawn with its grip at that frame's origin)
    const tipAt = tip.clone().sub(grip)
    return { model: r, grip, tipAt, along, rise: Math.atan2(along.y, along.x), nx: tipAt.x * TORCH_K, ny: tipAt.y * TORCH_K }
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

  /** done with it (or broken off): put back at once if it isn't, the owner's hands let go, the roar out */
  const end = () => {
    if (CHEF_CARRY.key === TORCH_KEY) CHEF_CARRY.key = null
    if (TORCH.who === 'owner') { OWNER_GRILL.on = false; OWNER_GRILL.handY = NaN; OWNER_GRILL.lean = 0; OWNER_GRILL.hold = false }
    // (the second cook's walk back is crewWalk's: he's left to it)
    if (TORCH.who === 'second' && TORCH.leg === 'use') { TORCH.leg = 'back'; TORCH.t = 0 }
    else if (TORCH.who === 'owner') TORCH.who = null
    TORCH.since = 0
    TORCH.heating = false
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
    TORCH.aim.copy(AIM).applyMatrix4(fr.matrixWorld)
    const top = V[0].set(0, 0, 0).applyMatrix4(fr.matrixWorld).y

    // ---- who's sent for it (game/kitchen/torch): the shop open and busy, the fire slow to catch, the torch in its place and rested
    const ownerHere = now - OWNER_GRILL.seenAt < 1000
    if (TORCH.who === null) {
      if (dt > 0 && Number.isFinite(TORCH.since)) TORCH.since += dt
      if (!edit && fire && heat && SHOP.open && !SHOP.leaving) {
        const sec = FETCHER.id
        NOW.open = true
        NOW.out = false
        NOW.since = TORCH.since
        NOW.load = TORCH.load
        NOW.guests = SEATS_TAKEN.size
        NOW.heat = heat.current ?? 0
        NOW.bed = fire.current ?? 0
        NOW.ownerHere = ownerHere
        NOW.ownerFree = ownerHere && CHEF_CARRY.key === null && !OWNER_GRILL.fanning && now > OWNER_GRILL.fanUntil && now > OWNER_GRILL.dabUntil && now > OWNER_GRILL.pierceUntil + 300
        NOW.secondFree = !!sec && now - CHEF_TRIP.seenAt < 1000 && CHEF_TRIP.phase === 'idle' && !FETCHER.busy && PLATER_OUT.id !== sec && HELPER_OUT.id !== sec
          && HELPER_OUT.queued === 0 && ON_DUTY.in.has(sec)
        const who = torchCall(NOW)
        if (who) {
          TORCH.who = who
          TORCH.t = 0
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
      if (now - CHEF_TRIP.seenAt > 1500) { TORCH.who = null; TORCH.leg = 'use'; TORCH.body = null; TORCH.heating = false; FETCHER.busy = CHEF_TRIP.phase !== 'idle' }
      else if (TORCH.leg === 'go' && now - TORCH.sentAt > 60000) { TORCH.leg = 'back'; TORCH.since = 0 }
    }
    // ---- in use: its time on (the shop's seconds), broken off if its user's gone (the owner away from his fire, edit mode, the shop shut)
    let using = false
    if (TORCH.who === 'owner') {
      if (edit || !ownerHere || !SHOP.open) end()
      else { TORCH.t += dt; if (TORCH.t >= TORCH_USE_S) end(); else using = true }
    } else if (TORCH.who === 'second' && TORCH.leg === 'use') {
      if (edit || !TORCH.body?.parent || !SHOP.open) end()
      else {
        // (the owner back at his fire, it's his: not taken up yet, left where it lies; lit, its flame put out where it's got to and it put
        // back; between, once it's lit)
        if (ownerHere && !TORCH.cut && TORCH.t < beatAt('lift')) { end(); TORCH.since = TORCH_COOL_S }
        else {
          if (ownerHere && !TORCH.cut && TORCH.t >= beatAt('click') && TORCH.t < beatAt('off')) { TORCH.cut = true; TORCH.t = beatAt('off') }
          TORCH.t += dt
          if (TORCH.t >= TORCH_USE_S) end(); else using = true
        }
      }
    }
    const t = TORCH.t
    const beat = using ? torchBeat(t) : null
    const pose = using ? torchPose(t) : null
    const bodyNow = using ? torchBody(t) : null
    // (turned to it where it lies as it's reached for and taken up, and as it's put down; to the coals between)
    const toIt = !!beat && (beat.phase === 'reach' || beat.phase === 'lift' || beat.phase === 'set' || (beat.phase === 'lower' && beat.k > 0.5))
    TORCH.face.copy(toIt ? TORCH.rest : TORCH.aim)
    // (and where its user stands just now: in the notch's side by it as it's reached for, taken up and put back (and for the next to come
    // to); square on to where it's played, a step in toward it, as it's played (Roasting's carry's `toward`: along the notch as far as it's
    // wide, hardly forward))
    {
      const byIt = toIt || !beat
      const fs = FIRE_SHIFT.dot(ALONG)
      const goal = fr.worldToLocal(V[1].copy(byIt ? TORCH.rest : TORCH.aim))
      const a = THREE.MathUtils.clamp(goal.dot(ALONG), COOK_NOTCH.along[0] + NOTCH_IN - fs, COOK_NOTCH.along[1] - NOTCH_IN - fs)
      const l = byIt ? THREE.MathUtils.clamp(goal.dot(LAY), HOME.dot(LAY) - CARRY_STEP, HOME.dot(LAY)) : HOME.dot(LAY) - CARRY_STEP * Math.min(1, Math.max(0, pose?.aim ?? 0))
      fr.localToWorld(TORCH.stand.copy(V[2].set(0, HOME.y, 0).addScaledVector(ALONG, a).addScaledVector(LAY, l)))
    }

    // ---- the owner, his hands and his feet as the beats have them (Boss stands and turns him; Roasting leaves him be meanwhile)
    let hands: THREE.Vector3 | null = null
    if (using && TORCH.who === 'owner' && beat && pose && bodyNow) {
      OWNER_GRILL.stand.copy(TORCH.stand)
      OWNER_GRILL.face.copy(TORCH.face)
      OWNER_GRILL.lean = bodyNow.lean
      OWNER_GRILL.hold = pose.held > 0.3
      const restY = THREE.MathUtils.clamp(TORCH.rest.y + 0.04, top + 0.1, top + 0.4)
      const upY = top + HOLD_UP + (AIM_UP - HOLD_UP) * Math.min(1, pose.aim)
      OWNER_GRILL.handY = beat.phase === 'reach' ? restY : beat.phase === 'lift' ? restY + (upY - restY) * easeInOut(beat.k)
        : beat.phase === 'set' ? restY : beat.phase === 'lower' ? upY + (restY - upY) * easeInOut(beat.k) : upY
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
      const upY = top + HOLD_UP + (AIM_UP - HOLD_UP) * Math.min(1, pose.aim)
      const y = beat.phase === 'lift' ? restY + (upY - restY) * easeInOut(beat.k) : beat.phase === 'lower' ? upY + (restY - upY) * easeInOut(beat.k)
        : beat.phase === 'reach' || beat.phase === 'set' ? restY : upY
      // (before him at his chest's reach, out further as he raises it over the rack (as far as the owner's are: 0.5))
      const out = 0.36 + 0.13 * Math.min(1, pose.aim)
      hands = V[0].copy(feet).addScaledVector(fwd, out).setY(y)
      TORCH.lean = bodyNow.lean
    }

    // ---- the torch: in its place, or in their hands (eased from one to the other as it's lifted and put down), pointed at the coals
    if (using && hands && pose) {
      const k = pose.held
      // (held: its can's way flat toward where it's played (turned with the sweep), tipped down so the flame out of its wand's mouth goes
      // there (aim 1: pitchTo), or a little down before them (aim 0), past it a moment as it's swung in (the aim's overshoot); its can's top up)
      const flat = V[2].set(TORCH.aim.x - hands.x, 0, TORCH.aim.z - hands.z)
      if (flat.lengthSq() < 1e-6) flat.set(TORCH.restAxis.x, 0, TORCH.restAxis.z)
      flat.normalize()
      const pitch = pitchTo(hands, TORCH.aim, flat, nx, ny, rise)
      const sweep = torchSweep(t)
      if (sweep) flat.applyAxisAngle(UP, sweep)
      const pa = HOLD_PITCH + (pitch - HOLD_PITCH) * Math.max(0, pose.aim)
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

    // ---- the flame, the hot spot, the sparks, its sounds
    const f = using ? flameOf(t) : 0
    TORCH.heating = using && torchHeats(t)
    // (where its wand's mouth is and which way the flame goes out of it, how far that is to the bed (the height it's played at), and whether
    // it gets there: the flame drawn that long and no longer, FLAME_MAX at the most)
    b.updateWorldMatrix(true, false)
    const tipW = V[1].copy(tipAt).applyMatrix4(b.matrixWorld)
    const dirW = V[2].copy(along).transformDirection(b.matrixWorld)
    const reach = dirW.y < -0.05 ? (TORCH.aim.y - tipW.y) / dirW.y : Infinity
    const hits = f > 0.3 && reach > 0 && reach <= FLAME_MAX
    const hitW = V[3].copy(tipW).addScaledVector(dirW, hits ? reach : 0)
    TORCH.tip.copy(tipW); TORCH.hits = hits
    if (hits) TORCH.hit.copy(hitW)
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
    } else if (roar.current) { roar.current.stop(); roar.current = null }
  })

  const words = { title: tl(lang, '噴燈', 'ガストーチ', 'Gas torch'),
    hint: tl(lang, '客人多、炭火起得慢時，老闆或二廚拿來噴炭', '混んで炭の火付きが遅いとき、店主か二番手が炭をあぶる', 'When the shop is busy and the charcoal is slow to catch, the owner or the second cook torches it') }
  return (
    <group ref={own}>
      <Movable id="torch" label="噴燈">
        <group ref={place} rotation-y={REST_YAW} name="torch" {...tipOver(words.title, words.hint)}>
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
