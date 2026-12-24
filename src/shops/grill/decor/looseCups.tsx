import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ServeTap } from '@/data/waterLines'
import { pullCup } from '@/game/service/paperCups'
import { LOOSE_MOST, PUDDLE_DRY_S, STANDS_FROM, cupClean, cupGood, cupPutAway, spillOf, tapNear } from '@/game/service/looseCups'
import { TAP_LPS, pourInto, runTap, streamFall, trayStep } from '@/game/service/tapRun'
import { CUP_LITRES } from '@/game/service/waterJug'
import { SERVE_TAPS } from '@/game/service/waterServe'
import { businessDay } from '@/game/world/weather'
import { Steam } from '@/scene/effects/Steam'
import { WET } from '@/scene/effects/WetFloor'
import { HOVER, glowLeave, glowOff, glowOn, glowOnly } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { paused } from '@/scene/kit/speed'
import { SPILLS, STRAY, UTILITY, WATER_DISP, tableHit } from '@/shops/grill/bar'
import { BOUNCE_KEEP, SLIDE_FRICTION, THROW_Z, floorAt } from '@/shops/grill/dining/drinkKinds'
import { getEdit } from '@/shops/grill/edit'
import { cupKnockSound, cupPullSound } from '@/shops/grill/sounds/paperCupSound'
import { throwWhoosh } from '@/shops/grill/sounds/restroomSound'
import { getClock } from '@/ui/kit/clockStore'
import { tapRunSound, waterSplatSound, type TapRun } from '@/shops/grill/sounds/waterJugSound'
import { CUP_H, HeldCup, wetAt } from './cupTube'
import { LOOSE, cupGone, cupUnder, putAway, tapsTaken, type LooseCup } from './looseCupState'
import { PAPER_CUPS, setPaperCups } from './paperCupState'
import { handOf } from './servedCups'
import { CUP_SCALE, DISP_BACK, DISP_SCALE, NOZZLE_Y, NOZZLE_Z, STREAM_GEO, STREAM_LEN, STREAM_MAT, TAPS, TRAY_FLOOR, TRAY_Y, UNDER, streamRun } from './waterDispenser'
import { BUBBLE_GEO, BUBBLE_MAT } from './waterJugLook'
import { WATER_JUG, setJug } from './waterJugState'
import { WATER_SERVE, mayHave, serveCup, tapNo, tellServe } from './waterServeState'

/**
 * (item 1877, the owner's 「壓水的時候水會直接流，除非我拖曳紙杯架的紙杯，它可以放到水台上，它跟飲料一樣會有物理丟到地上，但也可以放回去」) The water
 * dispenser's taps held in by the player, and the paper cups they've pulled out of the tube on the wall.
 *
 * A tap held in runs (game/service/tapRun): its stream falls from the spout to the drip tray, splashing off its bars, the tray filling and
 * draining after; or into a cup stood under it, up to its brim and over. The bottle glugs for it, a bubble for each quarter of a cup; the heard run
 * climbs in pitch as a cup fills. Let go, the stream's tail falls after it.
 *
 * A cup's dragged as a drink out of the fridges is (dining/fridgeStock: on the level it was taken up at, leaning the way it's carried, let go
 * moving it's thrown): near the tray it goes under the nearest free tap; over the bin, into it; a clean one back up into its tube; over a customer,
 * for them; over a table, stood on it; anywhere else it falls. A paper cup's a cone: on its side it rolls round in a circle, not away. What was in
 * it's on the floor, a puddle that's mopped or dries (bar's SPILLS). Those lying there are the floor's servers' to take up (GuestBar3D) or
 * the player's again. Clicked, one with water in it is drunk.
 *
 * Mounted in the dispenser's place's frame (DiningRoom), its measures the room's; every cup, stream and drop there from the page's loading, hidden:
 * nothing's made mid-business.
 */
const K = DISP_SCALE, HH = (CUP_H * CUP_SCALE) / 2
/** (blender/cuptube.py) its foot's and its rim's radii: its mean one, how much it widens (on its side its axis rises so), how far its middle is from the
 * point its slope runs to (what it rolls round) */
const R0 = 0.0262 * CUP_SCALE, R1 = 0.039 * CUP_SCALE, RM = (R0 + R1) / 2, TAPER = Math.atan((R1 - R0) / (HH * 2)), ROUND = (RM / Math.tan(TAPER)) * Math.cos(TAPER)
const UP = new THREE.Vector3(0, 1, 0), GRAVITY = 9.8
/** how close to a stool it may come (the fridges' own frame, its z: they can still be reached there, GuestBar3D's strays: 1.37) */
const FAR = Math.min(THROW_Z[1], 1.3)
/** along the wall either way from the dispenser: past both fridges, before the men's room */
const ALONG: [number, number] = [-2.3, 0.85]
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), AX = new THREE.Vector3()
const NDC = new THREE.Vector2(), UPRIGHT = new THREE.Quaternion(), RAY_O = new THREE.Vector3(), RAY_D = new THREE.Vector3()
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }

/** lying on its side: its mouth toward `a` round from +x, rolled `about` its own length */
function lying(out: THREE.Quaternion, a: number, about: number) {
  AX.set(Math.cos(a) * Math.cos(TAPER), Math.sin(TAPER), Math.sin(a) * Math.cos(TAPER))
  return out.setFromUnitVectors(UP, AX).multiply(QA.setFromAxisAngle(UP, about))
}
const LIES = RM * Math.cos(TAPER)

/** a drop of water in the air (`kind` 0), or a ring spreading on it (1) */
type Drop = { on: boolean; ring: boolean; p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; s: number; floor: number }
const DROPS = 48, RINGS = 12
/** a drop's look: pale water, a deeper edge, a light on it (the bubbles' program: one more picture, no more programs) */
const DROP_MAT = (() => {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })
  m.name = 'WaterDrop'
  if (typeof document === 'undefined') return m
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')!, r = g.createRadialGradient(16, 17, 1, 16, 16, 15)
  r.addColorStop(0, 'rgba(226,245,253,0.9)')
  r.addColorStop(0.6, 'rgba(172,220,241,0.9)')
  r.addColorStop(0.86, 'rgba(84,160,204,0.95)')
  r.addColorStop(1, 'rgba(84,160,204,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 32, 32)
  g.fillStyle = 'rgba(255,255,255,0.95)'
  g.beginPath(); g.ellipse(11.5, 10.5, 3.4, 2.6, -0.6, 0, Math.PI * 2); g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  m.map = t
  return m
})()
/** the water running down a brimming cup's sides: a skin round it, a hair off the paper (its foot at the origin) */
const FILM_GEO = new THREE.CylinderGeometry(R1 + 0.0012, R0 + 0.0012, HH * 2, 16, 1, true).translate(0, HH, 0)
type Stream = { mesh: THREE.Mesh | null; run: number; tail: number; head: number; on: boolean; spit: number }

/** where a cup in hand would go, let go of now */
type Aim = { kind: 'free' | 'tray' | 'bin' | 'tube' | 'bench' | 'seat' | 'table'; at: THREE.Vector3; tap?: ServeTap; who?: number }
const SAYS: Partial<Record<Aim['kind'], string>> = { tray: '放開：放到出水口下面', bench: '放開：給這位客人喝', seat: '放開：給這位客人喝', bin: '放開：丟進回收桶', tube: '放開：放回紙杯架' }
const cupTag = (c: LooseCup) => ({ title: '紙杯', hint: c.full > 0.1 ? '點一下喝掉｜拖給客人，或丟進回收桶' : cupClean(c) ? '拖到出水口下面接水，或放回紙杯架' : '用過了：拖進回收桶' })

const HIT_GEO = new THREE.CylinderGeometry(R1 * 1.25, R1 * 1.25, HH * 2.3, 8), HIT_MAT = new THREE.MeshBasicMaterial()
const noHit = () => {}
/** lit under the pointer less than most: white paper, its rim and the water in it still to be seen */
const SOFT = { glowK: 0.22 }

export function LooseCups() {
  const root = useRef<THREE.Group>(null), wisp = useRef<THREE.Group>(null), steam = useRef(0)
  const get = useThree((s) => s.get)
  const groups = useRef<(THREE.Group | null)[]>([])
  const streams = useRef<Record<ServeTap, Stream>>({
    hot: { mesh: null, run: 0, tail: 0, head: 0, on: false, spit: 0 }, warm: { mesh: null, run: 0, tail: 0, head: 0, on: false, spit: 0 }, cold: { mesh: null, run: 0, tail: 0, head: 0, on: false, spit: 0 },
  })
  const heardRun = useRef<Partial<Record<ServeTap, TapRun>>>({})
  const used = useRef(0)
  /** what the player has in hand: the cup, where it'd go, its way the last tenth of a second */
  const hand = useRef<{ c: LooseCup; aim: Aim; trail: { t: number; x: number; y: number; z: number }[]; lean: THREE.Vector2; end: () => void } | null>(null)
  const drops = useRef<Drop[]>(Array.from({ length: DROPS }, () => ({ on: false, ring: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, life: 1, s: 0, floor: 0 })))
  const [spray, rings] = useMemo(() => ([[DROP_MAT, DROPS, 'water-drops'], [BUBBLE_MAT, RINGS, 'water-rings']] as const).map(([mat, n, name]) => {
    const m = new THREE.InstancedMesh(BUBBLE_GEO, mat, n)
    m.name = name
    m.count = 0
    m.frustumCulled = false
    m.renderOrder = 6
    m.raycast = noHit
    return m
  }), [])
  useEffect(() => () => { spray.dispose(); rings.dispose() }, [spray, rings])
  const film = useRef<THREE.Mesh>(null), filmAt = useRef(-1e9)

  const cupIn = (slot: number) => LOOSE.list.find((c) => c.slot === slot)
  const drop = (x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, floor: number, ring = false, life = 0.6) => {
    let n = 0
    if (ring) for (const q of drops.current) if (q.on && q.ring) n++
    const d = n < RINGS ? drops.current.find((q) => !q.on) : undefined
    if (!d) return
    d.on = true; d.ring = ring; d.p.set(x, y, z); d.v.set(vx, vy, vz); d.t = 0; d.life = life; d.s = s; d.floor = floor
  }
  /** `n` drops thrown up round a point, `r` round it, up to `up` fast */
  const splash = (at: THREE.Vector3, n: number, r: number, up: number, floor: number, s = 0.006) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, o = 0.3 + Math.random() * 0.7
      drop(at.x + Math.cos(a) * r * o, at.y, at.z + Math.sin(a) * r * o, Math.cos(a) * up * 0.55 * o, up * (0.4 + Math.random() * 0.6), Math.sin(a) * up * 0.55 * o, s * (0.6 + Math.random() * 0.8), floor)
    }
  }

  /** a point of this frame's floor, found under it (its height, this frame's) */
  const floorUnder = (x: number, z: number) => {
    const R = root.current!
    const p = R.localToWorld(W.set(x, 0, z)).clone()
    return R.worldToLocal(p.setY(floorAt(get().scene, p))).y
  }
  /** what was in it on the floor at its middle: a puddle left for the mop (or to dry), or a few wet drops */
  const spilt = (c: LooseCup, hard: number) => {
    const what = spillOf(c.full), R = root.current!
    if (!what) return
    V.set(c.m.x, c.base + 0.004, c.m.z)
    splash(V, what === 'puddle' ? 16 : 5, 0.03, 0.7 + hard * 0.5, c.base, 0.006)
    const at = R.localToWorld(W.set(c.m.x, c.base, c.m.z))
    waterSplatSound(at, what === 'puddle' ? 1 : 0.4)
    if (what === 'puddle') SPILLS.list.push({ key: SPILLS.next++, at: [at.x, at.y, at.z], unit: R.getWorldScale(V2).x, drink: '#bfe3f2', clear: 1, glass: '#eef4f2', seed: Math.random() * 1000, t0: performance.now(), by: null, left: 0, wet: 1, kind: 'water' })
    else { WET.y = at.y; WET.leave(at.x, at.z, 0.07 * R.getWorldScale(V2).x) }
    c.full = 0; c.used = true
  }

  // ------------------------------------------------------------------------------------------------ in the player's hand
  const aimAt = (c: LooseCup, ray: THREE.Ray, level: number, aim: Aim) => {
    const R = root.current!, s = R.getWorldScale(V2).x
    aim.tap = undefined; aim.who = undefined
    // (somebody on the bench, or at the bar: a good cup of water, held out to them)
    if (cupGood(c.full)) {
      let best = 0.34 * s
      for (const [id, o] of WATER_SERVE.sitters) {
        if (!mayHave(id)) continue
        const d = ray.distanceToPoint(handOf(o, id, W))
        if (d < best) { best = d; aim.kind = 'bench'; aim.who = id; R.worldToLocal(aim.at.copy(W)); aim.at.y += HH }
      }
      if (aim.who !== undefined) return
      const id = LOOSE.seatAt(ray, W)
      if (id !== null) { aim.kind = 'seat'; aim.who = id; R.worldToLocal(aim.at.copy(W)); aim.at.y += HH + 0.02; return }
    }
    // (before the tray: the plane its cups stand in, straight up: from its foot to the hood, either side of it a little: under the nearest tap that's free)
    const o = R.worldToLocal(RAY_O.copy(ray.origin)), d = R.worldToLocal(RAY_D.copy(ray.origin).add(ray.direction)).sub(o)
    const k = Math.abs(d.z) > 1e-5 ? (UNDER.warm.z + 0.03 - o.z) / d.z : -1
    if (k > 0) {
      const x = o.x + d.x * k, y = o.y + d.y * k
      if (Math.abs(x) < 0.135 && y > TRAY_Y * K - 0.03 && y < NOZZLE_Y * K + 0.05) {
        const taken = new Set(tapsTaken())
        if (performance.now() < WATER_DISP.pourUntil) taken.add(WATER_DISP.tap)
        const t = tapNear(x, { hot: UNDER.hot.x, warm: 0, cold: UNDER.cold.x }, taken)
        if (t) { aim.kind = 'tray'; aim.tap = t; aim.at.copy(UNDER[t]); aim.at.y += HH; return }
      }
    }
    // (over the bin; a clean one by its tube)
    const bin = PAPER_CUPS.bin?.getObjectByName('bin-mouth'), tube = cupClean(c) ? PAPER_CUPS.tube : null
    if (bin && ray.distanceToPoint(bin.getWorldPosition(W)) < 0.12 * s) { aim.kind = 'bin'; R.worldToLocal(aim.at.copy(W)); aim.at.y += 0.05; return }
    if (tube) {
      const lip = tube.getObjectByName('cup-lip-out'), top = tube.getObjectByName('cup-top')
      if (lip && top) {
        const a = lip.getWorldPosition(W).clone(), b = top.getWorldPosition(V2)
        if (Math.sqrt(ray.distanceSqToSegment(a, b)) < 0.075 * s) { aim.kind = 'tube'; R.worldToLocal(aim.at.copy(a)); aim.at.y -= 0.01; return }
      }
    }
    // (out over a table: stood on it; else on the level it was taken up at)
    const table = tableHit(ray), l = Math.abs(d.y) > 1e-5 ? (level - o.y) / d.y : -1
    if (table && (l <= 0 || table.distanceTo(ray.origin) < l + 0.4 * s)) {
      table.y = floorAt(get().scene, table)
      aim.kind = 'table'; R.worldToLocal(aim.at.copy(table)); aim.at.y += HH
      return
    }
    aim.kind = 'free'
    if (l > 0) aim.at.copy(o).addScaledVector(d, l)
    // (not off through the walls, seen from low down)
    aim.at.x = Math.max(ALONG[0] - 0.4, Math.min(ALONG[1] + 0.4, aim.at.x)); aim.at.z = Math.max(-DISP_BACK + 0.06, Math.min(2.4, aim.at.z))
  }
  /** a cup in hand from now, the pointer at (x, y); `back`: where it goes back to, put down without having been moved (none: just pulled) */
  const take = (c: LooseCup, x: number, y: number, back?: () => void) => {
    const { gl, camera, controls: ctl } = get(), controls = ctl as unknown as { enabled: boolean } | null
    const g = groups.current[c.slot], born = performance.now(), rc = new THREE.Raycaster()
    c.at = 'hand'; c.by = undefined; c.tap = undefined; c.roll = null; c.v.set(0, 0, 0); c.spin = 0; c.still = 0
    if (controls) controls.enabled = false
    document.body.classList.add('is-carrying')
    if (g) { g.visible = true; glowOn(g) }
    // (carried a little over where it was; off the floor, up to the tray's height so it goes over what's there)
    const level = Math.max(c.m.y + 0.03, 0.42)
    const h = { c, aim: { kind: 'free', at: c.m.clone() } as Aim, trail: [] as { t: number; x: number; y: number; z: number }[], lean: new THREE.Vector2(), end: () => {} }
    hand.current = h
    let moved = false
    const x0 = x, y0 = y
    const point = (px: number, py: number) => {
      const r = gl.domElement.getBoundingClientRect()
      rc.setFromCamera(NDC.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), camera)
      aimAt(c, rc.ray, level, h.aim)
      const now = performance.now()
      h.trail.push({ t: now, x: h.aim.at.x, y: h.aim.at.y, z: h.aim.at.z })
      while (h.trail.length > 2 && now - h.trail[0].t > 110) h.trail.shift()
      aimTip({ eventObject: groups.current[c.slot] ?? undefined, camera, nativeEvent: { target: gl.domElement } as unknown as Event })
      const said = SAYS[h.aim.kind]
      setTip(said ? { title: '紙杯', hint: said } : cupTag(c))
    }
    if (!back) { moved = true; point(x, y) }
    const move = (e: PointerEvent) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return
      moved = true
      point(e.clientX, e.clientY)
    }
    const up = () => {
      h.end()
      if (g) glowOff(g)
      setTip(null)
      document.body.style.cursor = ''
      if (!moved) {
        // (clicked: water in it, drunk; held and let go where it was, put back)
        if (c.full > 0.1 && performance.now() - born < 450 && serveCup(c.water ?? 'cold', c.full, V.set(c.m.x, c.m.y - HH, c.m.z), null)) cupGone(c)
        else back?.()
        return
      }
      letGo(c, h.aim, h.trail)
    }
    h.end = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up)
      document.body.classList.remove('is-carrying')
      if (controls) controls.enabled = true
      hand.current = null
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
  }
  /** let go of: where it was over, or falling, thrown the way it was going (as a drink is: dining/fridgeStock) */
  const letGo = (c: LooseCup, aim: Aim, trail: { t: number; x: number; y: number; z: number }[]) => {
    const R = root.current!, world = () => R.localToWorld(W.copy(c.m))
    if (aim.kind === 'tray' && aim.tap && !cupUnder(aim.tap)) {
      c.at = 'tray'; c.tap = aim.tap; c.still = 0
      cupKnockSound(world(), 0.4)
      tellServe()
      return
    }
    if (aim.kind === 'bench' && aim.who !== undefined && mayHave(aim.who) && serveCup(c.water ?? 'cold', c.full, V.set(c.m.x, c.m.y - HH, c.m.z), aim.who)) { cupGone(c); return }
    if (aim.kind === 'seat' && aim.who !== undefined && LOOSE.giveSeat(aim.who)) { cupKnockSound(world(), 0.4); cupGone(c); return }
    if (aim.kind === 'bin') { putAway(c, 'bin', world()); return }
    if (aim.kind === 'tube') { cupPullSound(world()); putAway(c, 'tube', world()); return }
    if (aim.kind === 'table') { c.at = 'stand'; c.still = 0; c.day = businessDay(getClock().day, getClock().minute); c.m.copy(aim.at); c.q.copy(UPRIGHT); c.base = aim.at.y - HH; cupKnockSound(world(), 0.4); return }
    const a = trail[0], b = trail[trail.length - 1], s = a && b ? (b.t - a.t) / 1000 : 0
    c.at = 'air'; c.still = 0; c.v.set(0, 0, 0); c.spin = 0
    c.base = floorUnder(c.m.x, Math.max(c.m.z, 0.25))
    const fell = c.m.y - HH - c.base
    if (s > 0.016 && performance.now() - b.t < 90) {
      const vx = (b.x - a.x) / s, vz = (b.z - a.z) / s, sp = Math.hypot(vx, vz)
      if (sp > 0.6) {
        const k = Math.min(1, 6 / sp)
        c.v.set(vx * k, Math.min(2.2, sp * k * 0.3), vz * k)
        c.spin = Math.min(14, sp * k * 3.2)
        c.ax.set(vz / sp, 0, -vx / sp)
        if (sp > 2.2) throwWhoosh(world(), (sp - 2) / 4)
      }
    }
    // (just let go of from up there, it tips a little as it drops)
    if (!c.spin && fell > STANDS_FROM) { const q = Math.random() * Math.PI * 2; c.ax.set(Math.cos(q), 0, Math.sin(q)); c.spin = 1.5 + Math.random() * 2.5 }
  }
  /** the tube pressed: pulled at once it's drawn on a little, one out of it into the hand; let go of before that, a click (the tube's own) */
  const pull = (e: { clientX: number; clientY: number }) => {
    if (getEdit().on || HOVER.paused || hand.current || PAPER_CUPS.cups.tube <= 0 || PAPER_CUPS.doing || LOOSE.list.length >= LOOSE_MOST) return false
    const controls = get().controls as unknown as { enabled: boolean } | null
    if (controls) controls.enabled = false
    const off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
    const up = () => { off(); if (controls) controls.enabled = true }
    const move = (m: PointerEvent) => {
      if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 5) return
      off()
      const left = pullCup(PAPER_CUPS.cups), R = root.current, slot = Array.from({ length: LOOSE_MOST }, (_, i) => i).find((i) => !cupIn(i))
      if (!left || !R || slot === undefined) { if (controls) controls.enabled = true; return }
      setPaperCups(left)
      PAPER_CUPS.drops++
      const lip = PAPER_CUPS.tube?.getObjectByName('cup-lip-out')
      const at = lip ? R.worldToLocal(lip.getWorldPosition(new THREE.Vector3())) : new THREE.Vector3(-0.24, 0.72, -0.13)
      if (lip) cupPullSound(lip.getWorldPosition(W))
      const c: LooseCup = { uid: LOOSE.next++, luck: Math.random(), full: 0, water: null, used: false, at: 'hand', still: 0, m: at, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI),
        v: new THREE.Vector3(), spin: 0, ax: new THREE.Vector3(1, 0, 0), base: 0, roll: null, drawn: groups.current[slot] ?? null, slot }
      LOOSE.list.push(c)
      take(c, m.clientX, m.clientY)
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    return true
  }
  const pullNow = useRef(pull)
  pullNow.current = pull
  useEffect(() => {
    const g = root.current
    LOOSE.frame = g
    LOOSE.pull = (e) => pullNow.current(e)
    LOOSE.steady = (on) => { const c = get().controls as unknown as { enabled: boolean } | null; if (c) c.enabled = !on }
    // (after a hot update: those out drawn by this one's)
    for (const c of LOOSE.list) c.drawn = groups.current[c.slot] ?? null
    const heard = heardRun.current
    return () => {
      if (LOOSE.frame === g) { LOOSE.frame = null; LOOSE.pull = null }
      hand.current?.end()
      for (const t of SERVE_TAPS) { heard[t]?.stop(); heard[t] = undefined }
    }
  }, [get])

  // ------------------------------------------------------------------------------------------------ the taps
  const runTaps = (step: number) => {
    const R = root.current!
    let into = 0, on = false
    for (const t of SERVE_TAPS) {
      const h = LOOSE.taps[t], S = streams.current[t], was = S.on
      const runs = h.held && !WATER_JUG.off && tapNo(t) === null
      S.on = runs
      LOOSE.running[t] = runs
      const c = cupUnder(t), top = NOZZLE_Y * K
      // (what it falls onto: the water in the cup, or what stands in the tray, up to its bars)
      const onto = c ? c.m.y - HH + wetAt(c.full) * CUP_SCALE : (TRAY_FLOOR + (TRAY_Y - TRAY_FLOOR) * Math.min(1, LOOSE.tray)) * K, len = top - onto
      if (runs) {
        if (!was) { S.run = 0; S.tail = 0; S.head = 0; heardRun.current[t]?.stop(); heardRun.current[t] = tapRunSound(R.localToWorld(W.set(TAPS[t] * K, onto, NOZZLE_Z * K)), t) ?? undefined }
        S.run += step
        on = true
        LOOSE.worked[t] = performance.now()
      } else if (was) { S.tail = 1e-6; S.run = 0; heardRun.current[t]?.stop(); heardRun.current[t] = undefined; if (WATER_JUG.jug.bottle + WATER_JUG.jug.tank > 0) setJug(WATER_JUG.jug) }
      if (runs) S.head = Math.min(len, streamFall(S.run))
      else if (S.tail > 0) { S.run += step; S.tail = streamFall(S.run) + 1e-6; if (S.tail >= Math.min(len, S.head)) { S.tail = 0; S.head = 0 } }
      const m = S.mesh
      if (m) {
        const show = S.head - S.tail > 0.002 && (runs || S.tail > 0)
        if (m.visible !== show) m.visible = show
        if (show) {
          const h0 = Math.min(len, S.head), w = 1 + 0.07 * Math.sin(performance.now() * 0.043 + TAPS[t] * 90)
          m.position.y = top - S.tail
          m.scale.set(K * w, Math.max(1e-4, h0 - S.tail) / STREAM_LEN, K * w)
          on = true
        }
      }
      if (!runs) continue
      const r = runTap(WATER_JUG.jug, TAP_LPS * step)
      WATER_JUG.jug = r.jug
      if (r.fed > 0) { setJug(r.jug); WATER_JUG.glug = r.fed; WATER_JUG.glugAt = performance.now(); tellServe() }
      used.current += r.out / CUP_LITRES
      if (used.current >= 0.25) { UTILITY.uses.cup = (UTILITY.uses.cup ?? 0) + used.current; used.current = 0 }
      heardRun.current[t]?.into(c ? c.full : null)
      if (S.head < len - 1e-4) continue
      S.spit += step
      if (c) {
        const p = pourInto(c.full, r.out)
        c.full = p.full; c.water = t; c.used = true; c.still = 0
        into += p.over
        V.set(c.m.x, onto, c.m.z)
        if (S.spit > 0.09) { S.spit = 0; drop(V.x + 0.004, V.y + 0.001, V.z, 0, 0, 0, 0.011, V.y, true, 0.32); if (p.full < 0.95) splash(V, 1, 0.008, 0.45, V.y, 0.0035) }
        // (over its brim: down its sides, onto the bars)
        if (p.over > 0) { filmAt.current = performance.now(); film.current?.position.set(c.m.x, c.m.y - HH, c.m.z) }
        if (p.over > 0 && Math.random() < step * 50) {
          const a = Math.random() * Math.PI * 2, y = c.m.y + HH
          drop(c.m.x + Math.cos(a) * R1, y, c.m.z + Math.sin(a) * R1, Math.cos(a) * 0.07, 0.03, Math.sin(a) * 0.07, 0.0035 + Math.random() * 0.002, TRAY_Y * K)
        }
      } else {
        into += r.out
        V.set(TAPS[t] * K, Math.max(onto, TRAY_Y * K - 0.004), NOZZLE_Z * K)
        if (S.spit > 0.035) { S.spit = 0; splash(V, 2, 0.006, 0.75, TRAY_Y * K, 0.0055); if (Math.random() < 0.5) drop(V.x, V.y + 0.001, V.z, 0, 0, 0, 0.02, V.y, true, 0.35) }
      }
    }
    if (on) streamRun(step)
    if (into > 0 || LOOSE.tray > 0) LOOSE.tray = trayStep(LOOSE.tray, into, step)
  }

  // ------------------------------------------------------------------------------------------------ on their way down, and on the floor
  /** kept out of the dispenser, the bin and the fridges, before the wall and short of the stools; what it ran into turns it back a little */
  const fence = (c: LooseCup) => {
    const R = root.current!, m = c.m, e = R1
    const back = (nx: number, nz: number) => {
      const n = c.v.x * nx + c.v.z * nz
      if (n < 0) { c.v.x -= 1.25 * n * nx; c.v.z -= 1.25 * n * nz }
      if (c.roll) c.roll.w *= -0.3
    }
    const box = (x: number, z: number, hx: number, hz: number) => {
      const dx = m.x - x, dz = m.z - z, ox = hx + e - Math.abs(dx), oz = hz + e - Math.abs(dz)
      if (ox <= 0 || oz <= 0) return
      if (ox < oz && Math.sign(dx) !== 0) { m.x += ox * Math.sign(dx); back(Math.sign(dx), 0) } else { m.z += oz * (dz >= 0 ? 1 : -1); back(0, dz >= 0 ? 1 : -1) }
    }
    // (over the bin's mouth and coming down: in it)
    const bin = PAPER_CUPS.bin
    if (bin) {
      const at = R.worldToLocal(bin.getWorldPosition(W)), rim = at.y + 0.36 * CUP_SCALE
      if (c.at === 'air' && c.v.y < 0 && m.y < rim + 0.04 && m.y > rim - 0.12 && Math.hypot(m.x - at.x, m.z - at.z) < 0.062) { putAway(c, 'bin', R.localToWorld(W.copy(m))); return false }
      // (and nothing gets in behind it, nor behind the dispenser: no hand could get at it there)
      const front = at.z + 0.1 * CUP_SCALE, back0 = -DISP_BACK
      if (m.y - HH < rim) box(at.x, (front + back0) / 2, 0.1 * CUP_SCALE + 0.02, (front - back0) / 2)
    }
    const front = (0.33 / 2) * K
    if (m.y < 0.76) box(0, (front - DISP_BACK) / 2, (0.31 / 2) * K, (front + DISP_BACK) / 2)
    let far = 0.95
    for (const h of STRAY.hosts) {
      if (!h) continue
      const l = h.worldToLocal(R.localToWorld(W.copy(m)))
      far = R.worldToLocal(h.localToWorld(V2.set(0, 0, FAR))).z
      if (Math.abs(l.x) < 0.47 + e && l.z < 0.4 + e && l.y < 1.62) {
        const mid = R.worldToLocal(h.localToWorld(V2.set(0, 0, 0)))
        box(mid.x, mid.z, 0.47, 0.4)
      }
    }
    if (m.x < ALONG[0]) { m.x = ALONG[0]; back(1, 0) } else if (m.x > ALONG[1]) { m.x = ALONG[1]; back(-1, 0) }
    if (m.z < -DISP_BACK + e + 0.02) { m.z = -DISP_BACK + e + 0.02; back(0, 1) } else if (m.z > far) { m.z = far; back(0, -1) }
    return true
  }
  /** over onto its side where it is, rolling on with what's left of its speed */
  const over = (c: LooseCup) => {
    AX.set(0, 1, 0).applyQuaternion(c.q)
    const sp = Math.hypot(c.v.x, c.v.z)
    let a = Math.atan2(AX.z, AX.x)
    if (sp > 0.15) {
      // (its length across the way it's going: the nearer of the two ways round)
      const p = Math.atan2(c.v.z, c.v.x) + Math.PI / 2, turn = Math.atan2(Math.sin(p - a), Math.cos(p - a))
      a = Math.abs(turn) < Math.PI / 2 ? p : p + Math.PI
    }
    const dir = -Math.sin(a) * c.v.x + Math.cos(a) * c.v.z, s = sp > 0.15 ? Math.max(0.25, Math.min(1.6, sp * 0.7)) : 0.18 + Math.random() * 0.2
    c.roll = { x: c.m.x - Math.cos(a) * ROUND, z: c.m.z - Math.sin(a) * ROUND, a, w: ((dir >= 0 ? 1 : -1) * s) / ROUND, about: 0 }
  }
  const fall = (c: LooseCup, h: number) => {
    const R = root.current!
    if (!c.roll) {
      c.v.y -= GRAVITY * h
      c.m.addScaledVector(c.v, h)
      if (c.spin) c.q.premultiply(QB.setFromAxisAngle(c.ax, c.spin * h))
      if (c.full > 0.05 && c.spin > 3 && Math.random() < h * 40) { drop(c.m.x, c.m.y, c.m.z, c.v.x * 0.7, c.v.y + 0.4, c.v.z * 0.7, 0.007, c.base); c.full = Math.max(0, c.full - 0.03) }
      if (!fence(c)) return
      const ay = Math.abs(AX.set(0, 1, 0).applyQuaternion(c.q).y), low = ay * HH + Math.sqrt(Math.max(0, 1 - ay * ay)) * RM
      if (c.m.y - low > c.base) return
      c.m.y = c.base + low
      const hit = -c.v.y
      cupKnockSound(R.localToWorld(W.copy(c.m)), Math.min(1, hit / 3))
      if (hit > 0.7 || c.spin > 2) spilt(c, Math.min(1, hit / 3))
      if (hit > 0.75) {
        c.v.y = hit * 0.34; c.v.x *= BOUNCE_KEEP; c.v.z *= BOUNCE_KEEP
        c.spin = c.spin > 0.5 ? c.spin * 0.55 : 2 + Math.random() * 3
        return
      }
      if (AX.y > 0.93 && Math.hypot(c.v.x, c.v.z) < 0.3 && c.spin < 2) { c.at = 'floor'; c.still = 0; c.q.copy(UPRIGHT); c.m.y = c.base + HH; c.v.set(0, 0, 0); c.spin = 0; return }
      c.v.y = 0
      if (c.full > 0.02) spilt(c, 0.2)
      over(c)
      return
    }
    // (on its side: sliding on a little, rolling round, both dying away; its turn onto its side eased from how it came down)
    const r = c.roll, sp = Math.hypot(c.v.x, c.v.z), d = Math.max(0, sp - SLIDE_FRICTION * h)
    if (sp > 1e-4) { c.v.x *= d / sp; c.v.z *= d / sp }
    r.x += c.v.x * h; r.z += c.v.z * h
    const w = Math.max(0, Math.abs(r.w) - (1.15 / ROUND) * h) * Math.sign(r.w)
    r.w = w
    r.a += w * h
    r.about += ((w * ROUND) / RM) * h
    c.m.set(r.x + Math.cos(r.a) * ROUND, c.m.y, r.z + Math.sin(r.a) * ROUND)
    const x = c.m.x, z = c.m.z
    if (!fence(c)) return
    r.x += c.m.x - x; r.z += c.m.z - z
    const k = 1 - Math.exp(-h * 18)
    c.m.y += (c.base + LIES - c.m.y) * k
    c.q.slerp(lying(Q, r.a, r.about), k)
    if (Math.abs(r.w) * ROUND < 0.03 && d < 0.03 && Math.abs(c.m.y - c.base - LIES) < 0.0006) { lying(c.q, r.a, r.about); c.m.y = c.base + LIES; c.roll = null; c.v.set(0, 0, 0); c.at = 'floor'; c.still = 0 }
  }
  /** in the player's hand: to where it's aimed, leaning the way it's carried; turned mouth up out of the tube */
  const carried = (dt: number) => {
    const h = hand.current
    if (!h) return
    const c = h.c, k = 1 - Math.exp(-dt * (h.aim.kind === 'free' ? 45 : 20))
    c.m.lerp(h.aim.at, k)
    const a = h.trail[0], b = h.trail[h.trail.length - 1], s = a && b ? (b.t - a.t) / 1000 : 0, live = s > 0.016 && performance.now() - b.t < 90 && h.aim.kind === 'free'
    const vx = live ? (b.x - a.x) / s : 0, vz = live ? (b.z - a.z) / s : 0, e = 1 - Math.exp(-dt * 14)
    h.lean.x += (vx - h.lean.x) * e; h.lean.y += (vz - h.lean.y) * e
    const sp = Math.hypot(h.lean.x, h.lean.y)
    if (h.aim.kind === 'tube') Q.setFromAxisAngle(AX.set(1, 0, 0), Math.PI)
    else if (sp > 0.05) Q.setFromAxisAngle(AX.set(h.lean.y / sp, 0, -h.lean.x / sp), Math.min(c.full > 0.1 ? 0.28 : 0.5, sp * 0.09))
    else Q.identity()
    c.q.slerp(Q, 1 - Math.exp(-dt * 13))
    // (swung about full, some of it over its lip)
    if (c.full > 0.55 && sp > 1.6 && Math.random() < dt * 22) {
      c.full = Math.max(0.5, c.full - 0.035)
      drop(c.m.x + (h.lean.x / sp) * R1, c.m.y + HH, c.m.z + (h.lean.y / sp) * R1, h.lean.x * 0.5, 0.5, h.lean.y * 0.5, 0.007, c.m.y - 0.6)
    }
  }

  // ------------------------------------------------------------------------------------------------ the drops
  const runDrops = (cam: THREE.Camera, step: number) => {
    const sa = spray.instanceMatrix.array as Float32Array, ra = rings.instanceMatrix.array as Float32Array
    let sn = 0, rn = 0
    const any = drops.current.some((d) => d.on)
    if (any) {
      root.current!.getWorldQuaternion(Q).invert().multiply(cam.getWorldQuaternion(QB))
      V.set(1, 0, 0).applyQuaternion(Q); V2.set(0, 1, 0).applyQuaternion(Q); AX.set(0, 0, 1).applyQuaternion(Q)
    }
    for (const d of drops.current) {
      if (!d.on) continue
      d.t += step
      if (d.t >= d.life) { d.on = false; continue }
      const a = d.ring ? ra : sa, o = (d.ring ? rn : sn) * 16
      if (d.ring) {
        // (a ring on the water: spreading, thinning)
        const s = d.s * (0.35 + 1.5 * ease(d.t / d.life)) * 2
        a[o] = s; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0
        a[o + 4] = 0; a[o + 5] = 0; a[o + 6] = -s; a[o + 7] = 0
        a[o + 8] = 0; a[o + 9] = 1; a[o + 10] = 0; a[o + 11] = 0
      } else {
        d.v.y -= GRAVITY * step
        d.p.addScaledVector(d.v, step)
        if (d.p.y < d.floor && d.v.y < 0) { d.on = false; continue }
        const s = d.s * 2 * (1 - 0.4 * (d.t / d.life)), tall = 1 + Math.min(0.8, Math.abs(d.v.y) * 0.35)
        a[o] = V.x * s; a[o + 1] = V.y * s; a[o + 2] = V.z * s; a[o + 3] = 0
        a[o + 4] = V2.x * s * tall; a[o + 5] = V2.y * s * tall; a[o + 6] = V2.z * s * tall; a[o + 7] = 0
        a[o + 8] = AX.x; a[o + 9] = AX.y; a[o + 10] = AX.z; a[o + 11] = 0
      }
      a[o + 12] = d.p.x; a[o + 13] = d.p.y; a[o + 14] = d.p.z; a[o + 15] = 1
      if (d.ring) rn++
      else sn++
    }
    if (sn || spray.count) { spray.count = sn; spray.instanceMatrix.needsUpdate = true }
    if (rn || rings.count) { rings.count = rn; rings.instanceMatrix.needsUpdate = true }
    const wet = performance.now() - filmAt.current < 140
    if (film.current && film.current.visible !== wet) film.current.visible = wet
  }

  useFrame((state, dt) => {
    const R = root.current
    if (!R) return
    const step = paused() ? 0 : Math.min(dt, 0.05)
    runTaps(step)
    carried(Math.min(dt, 0.05))
    let hot: LooseCup | null = null
    const clock = getClock(), day = LOOSE.list.length ? businessDay(clock.day, clock.minute) : 0
    for (let i = LOOSE.list.length - 1; i >= 0; i--) {
      const c = LOOSE.list[i], g = groups.current[c.slot]
      if (!g) continue
      if (c.at === 'air') fall(c, step)
      else if (c.at === 'tray' && c.tap) {
        // (settling onto the bars from the hand)
        const k = 1 - Math.exp(-step * 24), u = UNDER[c.tap]
        c.m.lerp(V.set(u.x, u.y + HH, u.z), k); c.q.slerp(UPRIGHT, k)
        c.still += step
      } else if (c.at === 'floor') c.still += step
      // (left standing on a table: cleared away with the night's things by the next day)
      else if (c.at === 'stand' && day !== c.day) { setPaperCups(cupPutAway('bin', PAPER_CUPS.cups)); cupGone(c); continue }
      if (!LOOSE.list.includes(c)) continue
      if (!g.visible) g.visible = true
      // (in a server's hand: moved with it by GuestBar3D)
      if (c.at !== 'staff') { g.position.copy(c.m); g.quaternion.copy(c.q) }
      if (c.water === 'hot' && c.full > 0.12 && (c.at === 'tray' || c.at === 'hand') && (!hot || c.at === 'hand')) hot = c
    }
    // (water spilt and no one come to it: dried up)
    for (const s of SPILLS.list) if (s.kind === 'water' && s.by === null) s.wet -= step / PUDDLE_DRY_S
    if (SPILLS.list.some((s) => s.kind === 'water' && s.by === null && s.wet <= 0)) SPILLS.list = SPILLS.list.filter((s) => s.kind !== 'water' || s.by !== null || s.wet > 0)
    const running = LOOSE.running.hot
    if (wisp.current) {
      if (hot) wisp.current.position.set(hot.m.x, hot.m.y + HH - 0.005, hot.m.z)
      else if (running) wisp.current.position.set(TAPS.hot * K, TRAY_Y * K + 0.01, NOZZLE_Z * K + 0.02)
    }
    const want = hot ? 0.45 + 0.55 * Math.min(1, hot.full) : running ? 0.9 : 0
    steam.current += (want - steam.current) * Math.min(1, dt * 4)
    if (steam.current < 0.004) steam.current = 0
    runDrops(state.camera, step)
  })

  const over1 = (i: number) => ({
    onPointerDown: (e: { stopPropagation: () => void; clientX: number; clientY: number; button: number }) => {
      const c = cupIn(i)
      if (!c || e.button || getEdit().on || HOVER.paused || hand.current || c.by !== undefined || c.at === 'staff') return
      e.stopPropagation()
      const at = c.at, tap = c.tap, m = c.m.clone(), q = c.q.clone(), roll = c.roll
      take(c, e.clientX, e.clientY, () => { c.at = at === 'hand' ? 'floor' : at; c.tap = tap; c.m.copy(m); c.q.copy(q); c.roll = roll })
    },
    onPointerOver: (e: { stopPropagation: () => void; eventObject: THREE.Object3D; camera: THREE.Camera; nativeEvent: Event }) => {
      const c = cupIn(i)
      if (!c || HOVER.paused || hand.current) return
      e.stopPropagation()
      if (!getEdit().on) document.body.style.cursor = 'grab'
      glowOnly(e.eventObject)
      aimTip(e)
      setTip(cupTag(c))
    },
    onPointerOut: (e: { eventObject: THREE.Object3D }) => { if (HOVER.paused || hand.current) return; document.body.style.cursor = ''; glowLeave(e.eventObject); setTip(null) },
    onClick: (e: { stopPropagation: () => void }) => { if (cupIn(i)) e.stopPropagation() },
  })
  const pool = useMemo(() => Array.from({ length: LOOSE_MOST }, (_, i) => (
    // (named as the drinks out of the fridges are: the floor's height looked for past them (drinkKinds' floorAt))
    <group key={i} ref={(o) => { groups.current[i] = o }} name={`drink-papercup-${i}`} visible={false} userData={SOFT} {...over1(i)}>
      <group position-y={-HH}><HeldCup full={() => cupIn(i)?.full ?? 0} /></group>
      <mesh visible={false} geometry={HIT_GEO} material={HIT_MAT} raycast={function (this: THREE.Mesh, rc, hits) { if (cupIn(i)) THREE.Mesh.prototype.raycast.call(this, rc, hits) }} />
    </group>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  )), [])
  return (
    <group ref={root} name="look-loosecups">
      {pool}
      {SERVE_TAPS.map((t) => (
        <mesh key={t} ref={(o) => { streams.current[t].mesh = o }} name={`tap-stream-${t}`} geometry={STREAM_GEO} material={STREAM_MAT} position={[TAPS[t] * K, NOZZLE_Y * K, NOZZLE_Z * K]} renderOrder={5} visible={false} raycast={noHit} />
      ))}
      <mesh ref={film} name="cup-film" geometry={FILM_GEO} material={STREAM_MAT} renderOrder={4} visible={false} raycast={noHit} />
      <primitive object={spray} />
      <primitive object={rings} />
      {/* (made bigger and drawn as much smaller: its drift is so many centimetres whatever its size, a little wisp was blown a foot aside) */}
      <group ref={wisp} scale={0.3}><Steam width={0.24} height={0.62} opacity={0.5} layers={2} level={steam} face /></group>
    </group>
  )
}
