import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { OWNER_SIP, SERVE_THANKS } from '@/data/waterLines'
import { askMotion } from '@/game/guests/motion'
import { binRoom } from '@/game/service/paperCups'
import { GULPS, SERVE_S, bringPace, serveAt, serveBeat, serveFull, tossOwn, type ServeTap } from '@/game/service/waterServe'
import { drawCup } from '@/game/service/waterJug'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { GAZE, STAFF_SAY } from '@/game/world/shopState'
import { Steam } from '@/scene/effects/Steam'
import { BENCH_SEAT, folkSpec } from '@/scene/people/FolkFigure'
import { paused } from '@/scene/kit/speed'
import { BENCH, UTILITY, WATER_DISP } from '@/shops/grill/bar'
import { STAFF_SCALE, PEOPLE_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { benchGlad } from '@/shops/grill/guestbar/benchLife'
import { gulpSound } from '@/shops/grill/sounds/chewSound'
import { binBagSound } from '@/shops/grill/sounds/paperCupSound'
import { sipGulp } from '@/shops/grill/sounds/restroomSound'
import { tapDrySound, tapPourSound } from '@/shops/grill/sounds/waterJugSound'
import { CUP_H, PulledCup } from './cupTube'
import { PAPER_CUPS, setPaperCups } from './paperCupState'
import { DISP_SCALE, NOZZLE_Y, NOZZLE_Z, STREAM_GEO, STREAM_MAT, STREAM_LEN, TAPS, TRAY_Y } from './waterDispenser'
import { WATER_JUG, setJug } from './waterJugState'
import { DRY_EVERY, SERVES_MOST, WATER_SERVE, nextUp, tellServe, tonight, type Serve } from './waterServeState'

/**
 * (item 1807, the owner's 「桶裝水的型過於平整，然後我要能夠互動觸發。」) The cups the owner fills at the water dispenser (decor/waterServeState, a tap
 * pressed), moved and drawn: each out of the tube on the wall, over and under its tap, turned mouth up on the way; filled (the paddle in, the
 * water down into it, the bottle glugging); off in an arc to whoever on the bench it's for, who takes it out of the air, drinks and thanks
 * them for it (their wait put off, GuestBar3D's BenchSitter draws it in their hand); nobody there, the owner's: up toward the view, tipped and
 * drunk off in three swallows; then over into the bin. Hot, a wisp of steam goes with it.
 *
 * Mounted in the dispenser's own frame (DiningRoom), its measures the room's; every cup's there from the page's loading, hidden, so nothing's
 * made mid-business.
 */
const K = DISP_SCALE
/** under each tap (a cup's foot): the outer two set a hand's breadth further apart than their taps, so three stand side by side (a cup's 78 mm
 * across, the taps 70 apart), all of them 2.5 mm off the recess's back and 2 mm over the tray's grille */
const UNDER: Record<ServeTap, THREE.Vector3> = {
  hot: new THREE.Vector3(-0.0795 * K, (TRAY_Y + 0.0035) * K, 0.2085 * K),
  warm: new THREE.Vector3(0, (TRAY_Y + 0.0035) * K, 0.2085 * K),
  cold: new THREE.Vector3(0.0795 * K, (TRAY_Y + 0.0035) * K, 0.2085 * K),
}
/** out of the tube: its rim this far down from the lip before it's off (clear of the collar round it); how much of the pull that takes */
const SLID = 0.075, SLIDE_K = 0.2
/** the bin's mouth in this frame, should it not be there to ask */
const BIN_AT = new THREE.Vector3(-0.225, 0.315, 0.0487), LIP_AT = new THREE.Vector3(0.469, 0.752, -0.128)
/** the owner's own: this far out toward the view, this high (its foot), as he drinks it */
const OWN_OUT = 0.17, OWN_Y = 0.5
/** half a cup's height */
const MID = (CUP_H * K) / 2
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/** a cup's height, its inside's floor and lip (blender/cuptube.py), and how high in it the water stands (cupTube's CupWater): the stream ends there */
const WET = (full: number) => 0.007 + 0.0762 * (0.08 + 0.72 * full)

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), CAM = new THREE.Vector3(), W = new THREE.Vector3()
/** along a cubic from A to D by B and C, `k` 0..1 */
function along(out: THREE.Vector3, k: number) {
  const q = 1 - k
  return out.set(0, 0, 0).addScaledVector(A, q * q * q).addScaledVector(B, 3 * q * q * k).addScaledVector(C, 3 * q * k * k).addScaledVector(D, k * k * k)
}
/** where one sat on the bench takes it (its foot, the world): out over their knees, to their right hand's side */
export function handOf(o: THREE.Object3D, id: number, out: THREE.Vector3) {
  const k = STAFF_SCALE * folkSpec(id).size
  return o.localToWorld(out.set(-0.12 * k, BENCH_SEAT * PEOPLE_SCALE + 0.3 * k, 0.42 * k))
}
/** each cup's group (its foot's middle, its turn and tilt), and how far it's turned mouth up */
type Drawn = { at: THREE.Vector3; from: THREE.Vector3; turn: number }

export function ServedCups() {
  const root = useRef<THREE.Group>(null), wisp = useRef<THREE.Group>(null)
  const cups = useRef<(THREE.Group | null)[]>([]), streams = useRef<Record<string, THREE.Mesh | null>>({})
  const own = useRef<Drawn[]>(Array.from({ length: SERVES_MOST }, () => ({ at: new THREE.Vector3(), from: new THREE.Vector3(), turn: 0 })))
  const steam = useRef(0), dryAt = useRef(WATER_SERVE.dry.at)
  useFrame(({ camera }, dt) => {
    const R = root.current
    if (!R) return
    // (a tap pressed with nothing in it: clicked twice)
    const dry = WATER_SERVE.dry.at
    if (dry !== dryAt.current) {
      dryAt.current = dry
      R.getWorldPosition(W)
      tapDrySound(W)
      const at = W.clone()
      window.setTimeout(() => tapDrySound(at), DRY_EVERY)
    }
    const step = paused() ? 0 : Math.min(dt, 0.1)
    let hot = -1, hotFull = 0
    for (const m of Object.values(streams.current)) if (m?.visible) m.visible = false
    for (let i = 0; i < SERVES_MOST; i++) {
      const r = WATER_SERVE.runs[i], o = cups.current[i], d = own.current[i]
      if (!r || !o) { if (o?.visible) o.visible = false; continue }
      const was = r.t
      r.t += r.who !== null && serveBeat(r.t).beat === 'bring' ? step * bringPace(W.copy(UNDER[r.tap]).applyMatrix4(R.matrixWorld).distanceTo(r.hand)) : step
      if (was === 0) {
        const lip = PAPER_CUPS.tube?.getObjectByName('cup-lip')
        d.from.copy(lip ? R.worldToLocal(lip.getWorldPosition(W)) : LIP_AT)
        d.turn = 0
      }
      moments(r, was, R, d)
      const { beat, k } = serveBeat(r.t)
      if (beat === 'done') { finish(i, R, d); o.visible = false; continue }
      const under = UNDER[r.tap], full = r.dry ? 0 : serveFull(r.t)
      let tilt = 0, yaw = 0, spin = 0, inHand = false
      if (beat === 'pull') {
        // (down out of the tube first, straight; then out over the stand and round to its tap from the front, turned over on the way)
        if (k < SLIDE_K) d.at.copy(d.from).setY(d.from.y - SLID * (k / SLIDE_K) ** 2)
        else {
          const u = ease((k - SLIDE_K) / (1 - SLIDE_K))
          A.copy(d.from); A.y -= SLID
          B.set(A.x + 0.006, A.y + 0.012, 0.2); C.set(under.x + 0.07, under.y + 0.024, 0.36); D.copy(under)
          along(d.at, u)
          d.turn = ease((u - 0.12) / 0.6)
        }
      } else if (beat === 'pour') {
        d.at.copy(under); d.turn = 1
        const s = streams.current[r.tap]
        if (s && k > 0.02 && k < 0.96) {
          // (from the nozzle down to the water in the cup; as the paddle's let go, its top end falls after the rest)
          const foot = under.y / K + WET(full), top = NOZZLE_Y - (k > 0.9 ? (NOZZLE_Y - foot) * ((k - 0.9) / 0.06) ** 2 : 0)
          const head = k < 0.08 ? NOZZLE_Y - (NOZZLE_Y - foot) * ((k - 0.02) / 0.06) ** 2 : foot
          s.visible = top - head > 0.002
          s.position.y = top * K
          const w = 1 + 0.1 * Math.sin(r.t * 47)
          s.scale.set(K * w, (K * (top - head)) / STREAM_LEN, K * w)
        }
      } else if (beat === 'bring') {
        const u = ease(k)
        A.copy(under); d.turn = 1
        if (r.who !== null) {
          D.copy(r.hand); R.worldToLocal(D)
          B.set(A.x, A.y + 0.07, A.z + 0.27); C.set(D.x, D.y + 0.4, D.z)
        } else { ownAt(D, camera, R, under); B.set(A.x, A.y + 0.02, A.z + 0.14); C.set(D.x, D.y - 0.08, D.z + 0.03) }
        along(d.at, u)
      } else if (beat === 'drink') {
        if (r.who !== null) { inHand = true; d.at.copy(R.worldToLocal(W.copy(r.hand))) } else {
          // (the owner's: tipped to the view, further with each swallow, and back)
          ownAt(d.at, camera, R, under)
          const up = ease(k / 0.24), down = ease((k - 0.88) / 0.12)
          tilt = (0.4 * up + GULPS.reduce((n, g) => n + 0.26 * ease((k - g + 0.07) / 0.14), 0)) * (1 - down * 0.8)
          d.at.y += 0.03 * up * (1 - down) + 0.004 * Math.sin(k * 40) * up
          yaw = Math.atan2(CAM.x - d.at.x, CAM.z - d.at.z)
        }
        d.from.copy(d.at)
      } else {
        // (over into the bin, turning over once: from the hand that let it go, or from where he drank it)
        const u = k * k * 0.35 + k * 0.65, bin = PAPER_CUPS.bin?.getObjectByName('bin-mouth')
        A.copy(d.from); D.copy(bin ? R.worldToLocal(bin.getWorldPosition(W)) : BIN_AT)
        B.set(A.x - 0.03, A.y + 0.22, Math.max(A.z + 0.08, 0.3)); C.set(D.x - 0.01, D.y + 0.345, D.z + 0.15)
        along(d.at, u)
        spin = u * Math.PI * 2
      }
      // (in their hand: drawn there, BenchSitter's)
      if (o.visible === inHand) o.visible = !inHand
      o.position.copy(d.at)
      // (turned over about its middle, not its foot)
      if (spin) { o.position.x += Math.sin(spin) * MID; o.position.y += (1 - Math.cos(spin)) * MID }
      o.rotation.set(tilt, yaw, spin)
      if (r.tap === 'hot' && full > 0.15 && r.t > hot) { hot = r.t; hotFull = full; A.copy(d.at); wisp.current?.position.set(A.x, A.y + 0.05, A.z) }
    }
    steam.current += ((hot >= 0 ? 0.35 + 0.65 * hotFull : 0) - steam.current) * Math.min(1, dt * 5)
    if (steam.current < 0.004) steam.current = 0
  })
  return (
    <group ref={root} name="look-servedcups">
      {Array.from({ length: SERVES_MOST }, (_, i) => (
        <group key={i} ref={(o) => { cups.current[i] = o; if (o) o.rotation.order = 'YXZ' }} name={`served-cup-${i}`} visible={false}>
          <PulledCup turn={() => own.current[i].turn} full={() => { const r = WATER_SERVE.runs[i]; return r && !r.dry ? serveFull(r.t) : 0 }} />
        </group>
      ))}
      {(['hot', 'warm', 'cold'] as const).map((t) => (
        <mesh key={t} ref={(o) => { streams.current[t] = o }} name={`served-stream-${t}`} geometry={STREAM_GEO} material={STREAM_MAT} position={[TAPS[t] * K, NOZZLE_Y * K, NOZZLE_Z * K]} visible={false} raycast={() => {}} />
      ))}
      <group ref={wisp}><Steam width={0.06} height={0.15} opacity={0.5} layers={2} level={steam} face /></group>
    </group>
  )
}

/** where the owner drinks his own: out from the tap toward the view, never back into the dispenser (the view told in CAM, this frame's) */
function ownAt(out: THREE.Vector3, camera: THREE.Camera, R: THREE.Object3D, under: THREE.Vector3) {
  R.worldToLocal(CAM.setFromMatrixPosition(camera.matrixWorld))
  const x = CAM.x - under.x, z = CAM.z - under.z, d = Math.hypot(x, z) || 1
  return out.set(under.x + (x / d) * OWN_OUT, OWN_Y, under.z + Math.max(0.1, (z / d) * OWN_OUT))
}
/** what happens as it passes each moment of its way (`was` to `r.t`) */
function moments(r: Serve, was: number, R: THREE.Object3D, d: Drawn) {
  const at = (t: number) => was < t && r.t >= t
  if (at(serveAt('pour'))) {
    const c = drawCup(WATER_JUG.jug)
    R.localToWorld(W.copy(UNDER[r.tap]))
    if (c.poured) {
      setJug(c.jug)
      if (c.fed > 0) { WATER_JUG.glug = c.fed; WATER_JUG.glugAt = performance.now() }
      tapPourSound(W, r.tap, SERVE_S.pour * 0.94)
    } else {
      // (a customer had the last of it while the cup was on its way: a dry click, and off to the bin with it, empty)
      tapDrySound(W)
      r.dry = true; r.t = serveAt('toss')
      d.from.copy(UNDER[r.tap]); d.turn = 1
      tellServe()
      return
    }
    tellServe()
  }
  if (at(serveAt('bring'))) {
    UTILITY.uses.cup = (UTILITY.uses.cup ?? 0) + 1
    give(r, R)
  }
  // (gone from the bench while it was on its way to them, called to a stool: the next one's, or the owner's; while they drank, into the bin)
  if (r.who !== null) {
    const o = WATER_SERVE.sitters.get(r.who)
    if (o) handOf(o, r.who, r.hand)
    else if (r.t < serveAt('drink')) give(r, R)
    else if (r.t < serveAt('toss')) { r.who = null; r.t = serveAt('toss'); tellServe(); return }
  }
  for (const g of GULPS) if (!r.dry && at(serveAt('drink') + g * SERVE_S.drink)) { if (r.who !== null) sipGulp(r.hand); else gulpSound() }
  if (!r.dry && at(serveAt('toss'))) {
    WATER_DISP.drunk++
    if (r.who !== null) {
      // (a thank you, a nod, a note or a sparkle over them; their wait put off by it)
      WATER_SERVE.say(r.who, r.best ? SERVE_THANKS.best[r.tap] : SERVE_THANKS.any)
      askMotion(r.who, 'nod', performance.now() + 250, 1500)
      benchGlad(r.who, r.best)
      if (BENCH.ids.includes(r.who)) WATER_SERVE.credit.set(r.who, r.best)
    } else if (BOSS_BODY.bed === 'off') STAFF_SAY.say('owner', OWNER_SIP[r.tap])
  }
}
/** whose it is, now it's full: the one on the bench who's waited longest (they look round at it coming), or the owner's own */
function give(r: Serve, R: THREE.Object3D) {
  r.who = nextUp()
  r.best = r.who !== null && tonight().best === r.tap
  if (r.who !== null) {
    WATER_SERVE.had.add(r.who)
    R.getWorldPosition(W)
    GAZE.set(r.who, { x: W.x, z: W.z, until: performance.now() + 1500 })
  }
  tellServe()
}
/** at the bin: let go of into it (cupTube's CupBin has it fall in), a full one's bag out first */
function finish(i: number, R: THREE.Object3D, d: Drawn) {
  const bin = PAPER_CUPS.bin, mouth = bin?.getObjectByName('bin-mouth')
  if (mouth) mouth.getWorldPosition(PAPER_CUPS.fall.from)
  else R.localToWorld(PAPER_CUPS.fall.from.copy(d.at))
  PAPER_CUPS.fall.at = performance.now()
  if (!binRoom(PAPER_CUPS.cups) && bin) binBagSound(bin.getWorldPosition(W))
  setPaperCups(tossOwn(PAPER_CUPS.cups))
  WATER_SERVE.runs[i] = null
  tellServe()
}
