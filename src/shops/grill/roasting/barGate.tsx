import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { gateSound } from '@/shops/grill/sounds/restroomSound'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { GAME_SPEED } from '@/scene/kit/speed'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { AxisGizmo, focusCamera, useEditBox } from '@/shops/grill/editor/Movable'
import { beginChange, commitOffsets, getEdit, moveTo, offsetOf, positionOf, registerMovable, useEditSel } from '@/shops/grill/edit'
import { BAR_GATES, BOSS_BED, FIGURES, GATE_PULL, GATE_SHOVE, KITCHEN_FOLK, gateOf, type Gate, BAR_BASE_Z, type Counter } from '@/shops/grill/bar'
import { GATE_LEAF, LEAF_OUT, capSwing, inLeafWay, leafAt, leafTo, springShut, toLeaf } from '@/game/staff/gateSwing'
import { ARM, DRAW, HANDS_ON, NEARING, OFF_IT, SHOVE, comesUp, drawsOpen, goesOpen, handOnLeaf, howOn, keepsBy, keepsOn, letsGo, newDrawing, newHandOn, newNearing, newShoulder, newShoving, shoves, type HandOn, type Nearing, type ShovedBy, type Shoving } from '@/game/staff/gateShove'
import { openFor } from '@/game/staff/firstGate'
import type { Said } from '@/game/staff/crewActs'
import { motionOf } from '@/scene/people/crewMotionStore'
import { pinAgain, type Pin } from '@/scene/people/pinnedHand'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { drawnCentre } from '@/shops/grill/staff/Boss'
import { BAR_TOP } from './barPlaces'
import { TRAY_WOOD } from './common'

/** how far a gate opens (rad; it goes once whoever's going through it has touched it: game/staff/gateShove, item 2026), and its spring shutting again (a stiffness and damping: back past shut by some 12
 * degrees, then 2, settled in about a second). (Item 242: it was flung open from three quarters of a metre off, at 14 a frame's share, a slow frame or double speed all of it at once: 0.98 rad in one
 * frame, 83 times a minute; now it goes on with the way it was moving when they're by) */
const GATE_OPEN = 1.4
// (the spring a swing door's hinge has: shut again in a third of a second it was (14 rad/s, flicked back faster than it was pushed); now
// a little under a second's swing back, past shut and back, the same 12 degrees over and settled in about a second)
const GATE_K = 64
const GATE_C = 8
const GATE_AT = new THREE.Vector3()
const DRIVEN_AT = new THREE.Vector3(), HINGE_AT = new THREE.Vector3()
/** (item 1508) one that swings out only: called for this recently (ms), it's held open; and what's before its doorway, this much more to either side of it (the bar's units) */
const CALL_MS = 250, DRIVEN_SIDE = 0.15
/** (item 2026) who's going through a gate: how far into shoving it they are (game/staff/gateShove), which face of it they're at, where that has their hand (scene/people/pinnedHand) and their body
 * (crewMotions' pushDoor; openLid, drawing it); `hand`, which of theirs is where on it (`node`), so far `up` it, `out` from its middle and `nudge` along it, and `how` that's picked just then */
type Shove = { who: THREE.Object3D | null; at: Shoving; face: 1 | -1; hand: HandOn; node: THREE.Object3D | null; up: number; out: number; nudge: number; how: 'pick' | 'reach' | 'on'; pin: Pin; said: Said
  seen: WeakMap<THREE.Object3D, Nearing> }
const DRAWN = newDrawing(), BAR_INV = new THREE.Matrix4()
/** their two shoulders by a leaf as they're stood and turned (game/staff/gateShove's, in its own frame), the one at their +x first */
const SHOULDERS = [newShoulder(), newShoulder()], LEAF_INV = new THREE.Matrix4(), SHOULDER = new THREE.Vector3()
function shouldersBy(who: THREE.Object3D, leaf: THREE.Object3D, end: number, bar: THREE.Object3D) {
  who.updateWorldMatrix(true, false)
  LEAF_INV.copy(leaf.matrixWorld).invert()
  SHOULDER.set(0, 0, 1).transformDirection(who.matrixWorld).transformDirection(LEAF_INV)
  const fl = Math.hypot(SHOULDER.x, SHOULDER.z) || 1, fu = (SHOULDER.x * end) / fl, fv = SHOULDER.z / fl
  // (a figure's own measure is STAFF_SCALE of the bar's, whatever its frame's is)
  const own = (STAFF_SCALE * bar.matrixWorld.getMaxScaleOnAxis()) / (who.matrixWorld.getMaxScaleOnAxis() || 1)
  for (let i = 0; i < 2; i++) {
    const s = SHOULDERS[i]
    SHOULDER.set((i ? -1 : 1) * ARM.side * own, ARM.up * own, 0).applyMatrix4(who.matrixWorld).applyMatrix4(LEAF_INV)
    s.u = SHOULDER.x * end; s.y = SHOULDER.y; s.v = SHOULDER.z; s.fu = fu; s.fv = fv; s.unit = STAFF_SCALE
  }
}
/** (the owner's hands stay before him: his belly's at it first) */
const HANDED = new WeakMap<THREE.Object3D, boolean>()
function handed(o: THREE.Object3D) {
  const was = HANDED.get(o)
  if (was !== undefined) return was
  const has = !!o.getObjectByName('handR')
  if (has || o.getObjectByName('BossHandR')) HANDED.set(o, has)
  return has
}
/** what of theirs is at it first: a hand (off the tray, if there's one: it stays in the other), a hip with something in both arms */
const shovesWith = (o: THREE.Object3D): ShovedBy => (!handed(o) ? 'belly' : o.userData.carry || o.userData.holding || (o.userData.handsAt && !o.userData.rest) ? 'hip' : 'hand')
/** their hand on it where it goes with them stood as they are just now (`end`, `G` the leaf's; `bar` the bar's frame) */
function handHere(s: Shove, leaf: THREE.Object3D, end: number, G: number, bar: THREE.Object3D, how: Shove['how']) {
  if (!s.who) return
  shouldersBy(s.who, leaf, end, bar)
  const h = handOnLeaf(s.hand, SHOULDERS, G, s.up, s.out, s.nudge, how)
  leaf.localToWorld(s.pin.at.set(h.u * end, h.y, h.v))
}
/** let go of: their hand and their body their own again */
function letGoOf(s: Shove) {
  const u = s.who?.userData
  if (u) { if (u.pin === s.pin) u.pin = undefined; if (u.act === s.said) u.act = undefined; if (u.gateAct === s.said) u.gateAct = undefined }
  s.who = null; s.pin.k = 0; s.hand.gone = 0; s.at.t = 0; s.at.went = false; s.at.grip = 0; s.at.pushed = -1; s.at.was = Infinity
}
/** (item 1609) a leaf turned `ang` as its double-acting hinge turns it: about the barrel on the face it swings toward (gateSwing's leafAt) */
function turnLeaf(o: THREE.Object3D, ang: number, end: number) {
  const [x, z] = leafAt(ang, end)
  o.position.set(x, 0, z)
  o.rotation.y = ang
}
/**
 * The swing door across a counter's gate: a framed leaf of planed wood under the bar top, hung on a double-acting hinge on the
 * post at the base's end (item 1609: it turns about a barrel on the face it swings toward, game/staff/gateSwing's GATE_LEAF). It
 * stands shut, in line with the bar, and is shoved open by whoever of the staff comes up to it (item 2026: by their hand, or a hip or a belly to it, and not before), or
 * drawn open toward them from the floor's side, springing shut again behind them.
 */
function BarGateImpl({ c, gate }: { c: Counter; gate: Gate }) {
  const yaw = Math.atan2(-c.along.z, c.along.x)
  const end = gate.end
  // (the hinge: the inner edge of the gap, on the base's line; the leaf reaches from it across the doorway)
  const { hinge, mid: middle } = useMemo(() => gateOf(c, gate), [c, gate])
  const G = gate.leaf
  const leaf = useRef<THREE.Group>(null)
  const open = useRef(0)
  // (its swing: the angle, how fast it's turning, which way it was pushed, whether it's tapped shut yet this time)
  const swing = useRef({ ang: 0, vel: 0, side: 0, swinging: false, tapped: false })
  const shove = useRef<Shove>(null)
  /** (as their own figure puts it there, walked on since the leaf was last turned) */
  const handNow = () => { const s = shove.current, bar = frame.current?.parent; if (s && bar && leaf.current) handHere(s, leaf.current, end, G, bar, s.how === 'pick' ? 'reach' : s.how) }
  useEffect(() => () => { if (shove.current) letGoOf(shove.current) }, [])
  const frame = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const { camera, gl, raycaster } = useThree()
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean; target?: THREE.Vector3; update?: () => void } | null
  const editing = useEditSel((s) => s.on), selected = useEditSel((s) => s.selected), space = useEditSel((s) => s.space)
  const drag = useRef<{ at: THREE.Vector3; y: number; lift: boolean } | null>(null)
  const idx = BAR_GATES.indexOf(gate)
  // (in development: the leaf turned by hand as the game turns it, for the probes (tests/e2e/_leaf1609.mjs outside git))
  useEffect(() => {
    const o = leaf.current
    if (import.meta.env?.DEV && o) o.userData.turnTo = (a: number) => turnLeaf(o, a, end)
  }, [end])
  // (its handles hang in the gate's own turned frame: for the world's axes they're turned back by that frame's turn; for its own, not at all)
  const gizmoFrame = useRef<THREE.Group>(null)
  const [gateWorld, setGateWorld] = useState(0)
  useEffect(() => {
    if (!editing) return
    const t = window.setTimeout(() => {
      const f = gizmoFrame.current
      if (f) setGateWorld(-new THREE.Euler().setFromQuaternion(f.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y)
    }, 50)
    return () => window.clearTimeout(t)
  }, [editing, selected])
  // (while editing, the leaf is outlined like any other piece that can be moved: brighter pointed at, amber chosen)
  const [hover, setHover] = useState(false)
  useEditBox(leaf, editing, selected === `gate${idx}` ? 'chosen' : hover ? 'hover' : 'idle')
  // (in edit mode, key G with the shop shut: the swing door by itself is moved by hand, the post and doorway staying; on the list of what can be moved)
  useEffect(() => registerMovable(`gate${idx}`, idx === 1 ? '水槽旁閘門門板' : '櫃檯尾閘門門板', () => {
    if (leaf.current) focusCamera(camera, controls, leaf.current.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0)))
  }), [idx, camera, controls])
  const hit = (e: PointerEvent, y: number, lift: boolean) => {
    const r = gl.domElement.getBoundingClientRect()
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera)
    // (over the floor: the plane at the gate's height; lifted: a upright plane through it, facing the camera)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)
    if (lift) {
      plane.normal.copy(camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize().negate())
      plane.constant = -plane.normal.dot(body.current!.getWorldPosition(new THREE.Vector3()))
    }
    return raycaster.ray.intersectPlane(plane, new THREE.Vector3())
  }
  const down = (e: { stopPropagation: () => void; nativeEvent: PointerEvent; intersections?: { object: THREE.Object3D }[] }) => {
    if (!getEdit().on || !body.current) return
    // (an axis arrow under the pointer takes it: the box is only for the free move)
    if (e.intersections?.some((i) => i.object.userData.gizmo)) return
    e.stopPropagation()
    beginChange()
    moveTo(`gate${idx}`, offsetOf(`gate${idx}`))
    const wp = body.current.getWorldPosition(new THREE.Vector3())
    const lift = e.nativeEvent.shiftKey
    const p = hit(e.nativeEvent, wp.y, lift)
    if (!p) return
    drag.current = { at: p, y: wp.y, lift }
    if (controls) controls.enabled = false
    const move = (ev: PointerEvent) => {
      const d = drag.current
      if (!d) return
      const q = hit(ev, d.y, d.lift)
      if (!q) return
      // (the move in the world, taken into the bar's own frame and then the nudge's units: the bar is drawn GRILL_SCALE over its own size)
      const par = body.current!.parent!
      const a = par.worldToLocal(d.at.clone()), b = par.worldToLocal(q.clone())
      const dl = b.sub(a)
      const n = offsetOf(`gate${idx}`)
      // (the swing door's own offset, in the bar's units, its post and doorway staying where they are)
      moveTo(`gate${idx}`, [n[0] + dl.x, n[1] + dl.y, n[2] + dl.z])
      d.at.copy(q)
    }
    const up = () => {
      drag.current = null
      if (controls) controls.enabled = true
      commitOffsets()
      window.removeEventListener('pointermove', move)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05)
    const out = gate.out
    // (its doorway's axes, a unit long: across it to the kitchen's side, and along it)
    const ll = Math.hypot(c.lay.x, c.lay.z) || 1, al = Math.hypot(c.along.x, c.along.z) || 1
    const lx = c.lay.x / ll, lz = c.lay.z / ll, ax = c.along.x / al, az = c.along.z / al
    // (the owner walked by the player's keys (item 802, the owner's 「當我控制老闆時，過不了閘門」): it swung for the crew alone)
    const par = frame.current?.parent
    const driven = par && BOSS_BED.drivenAt ? par.worldToLocal(DRIVEN_AT.copy(BOSS_BED.drivenAt)) : null
    // (off where the leaf hangs, + the kitchen's side: the gate as it's been put, in toward the kitchen past its line. A hand was held out for it a third of a metre short of where it was)
    const put = positionOf(`gate${idx}`), hung = (GATE_SHOVE.hung[idx] = LEAF_OUT - put[2])
    const across = (w: THREE.Vector3) => (w.x - middle.x) * lx + (w.z - middle.z) * lz + hung
    const inWidth = (w: THREE.Vector3) => Math.abs((w.x - middle.x) * ax + (w.z - middle.z) * az) < gate.w / 2 + DRIVEN_SIDE
    const g = swing.current
    // (item 1508, one that swings out only: open for one coming in from the floor (staff/gateWay calls for it as it's been drawn open, item 2026, and they stand off its swing till it is); it flew open for
    // the owner from 1.3 off as he was walked at it, with nobody's hand on it)
    const pull = out !== undefined && performance.now() - GATE_PULL.call[idx] < CALL_MS
    // (item 1508, one that swings out only: held open while anyone's still in its way back, on the side it's open to (game/staff/gateSwing):
    // let go of as soon as they were half a metre past its middle, it sprang back shut through the owner on his way out to the fridges.
    // Item 1493: the first gate too, whichever way it's open: the owner drawn in past the till counter beside its leaf, it sprang back into him)
    let held = false
    // (item 1609: the hinge's line where the door's hung, not the leaf's own frame, which goes round with the barrel it turns about)
    const turned = !!par && !!body.current && Math.abs(g.ang) > 0.05, toFloor = g.ang * end > 0 ? -1 : 1
    if (turned) par.worldToLocal(body.current!.getWorldPosition(HINGE_AT))
    const inWay = (w: THREE.Vector3) => {
      const dx = w.x - HINGE_AT.x, dz = w.z - HINGE_AT.z
      return inLeafWay((dx * ax + dz * az) * end, (dx * lx + dz * lz) * toFloor, g.ang, G)
    }
    if (turned && driven) held = inWay(driven)
    // (item 1493: the first gate swung the wider (game/staff/firstGate's openFor), the owner drawn in through it: at 1.4 its tip was 3.4 cm into
    // his belly)
    const opens = openFor(GATE_OPEN, idx === 0)
    // (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」: whoever's coming up to it to go through: how far short of its line, from which side (+ the kitchen's). The servers (and the
    // owner serving) by the way they're on (GuestBar3D says); any other of the staff by where they are, coming on toward it: it had known only of the servers, those on their way out or in and the owner
    // walked by the keys, and the stocker went to and from the bins through it shut. It goes once a hand of theirs is on it, a hip or a belly: it swung open by itself half a body before them, and for
    // anyone only passing by it)
    const S = (shove.current ??= { who: null, at: newShoving(), face: 1, hand: newHandOn(), node: null, up: 0, out: 0, nudge: 0, how: 'pick', pin: { side: 1, at: new THREE.Vector3(), k: 0, palm: null, arm: true, now: handNow }, said: { id: 'pushDoor', t: 0, free: 0 }, seen: new WeakMap() })
    const now = performance.now(), came = GATE_SHOVE.comes[idx], dr = GATE_SHOVE.draws[idx], step = dt * GAME_SPEED.value
    let who: THREE.Object3D | null = null, to = Infinity, from = 0, inIt = false, inSide = 0
    if (par) BAR_INV.copy(par.matrixWorld).invert()
    // (how far from the leaf they are; straight before it, by where they're stood: on their way (a long frame's stride of it) they were counted nearer it than they'd been let come)
    if (now - came.at < CALL_MS && came.who) {
      who = came.who; to = toLeaf(came.to, came.side, hung); from = came.side
      const w = who.getWorldPosition(GATE_AT).applyMatrix4(BAR_INV)
      if (Math.abs((w.x - middle.x) * ax + (w.z - middle.z) * az) < gate.w / 2 + DRIVEN_SIDE) to = from * across(w)
    }
    const told = who
    if (par) for (const o of FIGURES.keys()) {
      if (!o.visible || !o.parent || (o.userData.staffId === undefined && !KITCHEN_FOLK.has(o))) continue
      const w = GATE_AT.setFromMatrixPosition(o.matrixWorld).applyMatrix4(BAR_INV), s = across(w), a = (w.x - middle.x) * ax + (w.z - middle.z) * az
      // (nor those upstairs)
      if (Math.abs(s) > NEARING.seen || Math.abs(a) > NEARING.seen || Math.abs(w.y) > 1) continue
      if (turned && !held) held = inWay(w)
      let n = S.seen.get(o)
      if (!n) S.seen.set(o, (n = newNearing(s, a)))
      const coming = comesUp(n, s, a, step)
      if (Math.abs(a) > gate.w / 2 + DRIVEN_SIDE) continue
      if (!inIt && Math.abs(s) < SHOVE.within) { inIt = true; inSide = s }
      if (o === told) continue
      const at = across(o.getWorldPosition(GATE_AT).applyMatrix4(BAR_INV)), way = coming ? Math.sign(s) : -Math.sign(s), short = way * at
      if (short > SHOVE.out || short >= to || (!coming && (o !== S.who || !S.at.went || short < -0.3))) continue
      who = o; to = short; from = way
    }
    // (a hand on it's off it again before the next one's on)
    if (S.who !== who && S.pin.k <= 0) { letGoOf(S); S.who = who }
    const at = S.who === who
    // (from the floor's side of one that swings out only it's drawn toward them)
    const draws = out !== undefined && from < 0 && now - dr.at < CALL_MS && dr.who === who && dr.t < DRAW.off, toward = out !== undefined && from < 0
    if (draws) drawsOpen(dr.t, dr.from, DRAWN)
    const by = who ? shovesWith(who) : 'hand'
    // (up to it with their hand not on it yet, come at it on the slant: a little nearer)
    if (who && at && !toward) {
      if (S.pin.k > 0 && !S.at.went && to < SHOVE.hand + HANDS_ON.nearer && par && leaf.current) handHere(S, leaf.current, end, G, par, S.how)
      shoves(S.at, motionOf('pushDoor'), by === 'hand' && !S.at.went ? to + Math.min(HANDS_ON.nearer, S.hand.gone) : to, by, GATE_SHOVE.k[idx], step)
    }
    // (in the line of it already, however they came there: out of their way; the owner's belly before the rest of him)
    if (driven && inWidth(driven) && Math.abs(across(driven)) < (out !== undefined && across(driven) < 0 ? SHOVE.within : SHOVE.belly)) { inIt = true; inSide = across(driven) }
    const side = S.at.went || !inIt ? from : inSide
    const pushed = draws ? DRAWN.drawn : S.at.went ? S.at.pushed : -1
    if (pushed >= 0 || S.at.went || inIt || pull || held) {
      // (pushed open away from them: in toward the kitchen from the floor, out toward the floor from the kitchen; the way it was going
      // kept while it's open (someone just behind them keeps it open); item 1508: one that swings out only, out whoever it's for; item 1493:
      // held open both ways (the first gate), with nobody coming up to it, the way it was going)
      if ((g.side === 0 || Math.abs(g.ang) < 0.08) && (pushed >= 0 || S.at.went || inIt || out !== undefined)) {
        if (g.side === 0 && par) gateSound(par.localToWorld(GATE_AT.copy(middle)), 'push')
        g.side = side > 0 ? -1 : 1
      }
      // (in their hand; let go of, swung on by itself: how fast it's swinging kept for the spring, it goes on the way it was moving)
      goesOpen(g, leafTo(-g.side, end, opens, out), pushed, dt, SHOVE.rate * GAME_SPEED.value)
      g.swinging = true; g.tapped = false
    } else if (g.swinging) {
      // (let go: sprung back shut, past it and back, and still; a tap as it first swings through shut. Item 1508: one that swings out only
      // bounces off the stop on its kitchen's side (sprung back past shut, it went into the plate rack's end), the tap as it first hits it)
      if (springShut(g, dt, GATE_K, GATE_C, out !== undefined ? end : 0) && !g.tapped) { g.tapped = true; if (par) gateSound(par.localToWorld(GATE_AT.copy(middle)), 'tap') }
      if (Math.abs(g.ang) < 0.002 && Math.abs(g.vel) < 0.02) { g.ang = 0; g.vel = 0; g.swinging = false; g.side = 0; g.tapped = false }
    }
    // (item 1609: never further round than it opens, let go still swinging that way: past a quarter turn it'd go into the post)
    capSwing(g, out ?? opens)
    GATE_PULL.out[idx] = Math.min(1, Math.max(0, (g.ang * end) / (out ?? GATE_OPEN)))
    open.current = GATE_SHOVE.k[idx] = Math.min(1, Math.abs(g.ang) / GATE_OPEN)
    if (leaf.current) turnLeaf(leaf.current, g.ang, end)
    if (import.meta.env?.DEV && leaf.current) leaf.current.userData.why = draws ? 'drawn' : S.at.went ? 'shoved' : inIt ? 'in it' : held ? 'held' : pull ? 'called' : ''
    if (import.meta.env?.DEV && leaf.current && who) leaf.current.userData.by = { at: now, who: who.name || (who.userData.staffId ?? '?'), to, from, by, pull, held, inIt, pushed, went: S.at.went, draws, side: S.hand.side, along: S.hand.along, arm: S.hand.arm, gone: S.hand.gone, hand: S.pin.k, u: (SHOULDERS[0].u + SHOULDERS[1].u) / 2, v: (SHOULDERS[0].v + SHOULDERS[1].v) / 2, fu: SHOULDERS[0].fu, fv: SHOULDERS[0].fv }
    // (item 2026: their hand on it, where it is now: shoving, the palm to its face; drawing, or keeping it open as they go in by it, over its top edge at its tip. Their body in it from as they reach for it)
    if (S.who && !at) {
      // (gone from it, or stood there, before their hand was off it)
      S.pin.k = Math.max(0, S.pin.k - step * HANDS_ON.quick)
      if (S.pin.k <= 0) letGoOf(S)
    } else if (who && par && leaf.current && body.current) {
      const u = who.userData, m = motionOf('pushDoor'), h = S.hand
      let want = draws ? DRAWN.hand : !handed(who) ? 0 : toward ? keepsOn(to, GATE_SHOVE.k[idx]) : S.at.grip
      if (want > 0 || S.pin.k > 0) {
        leaf.current.updateWorldMatrix(true, false)
        // (which face of it they're at, as they reach for it)
        if (S.pin.k <= 0) { shouldersBy(who, leaf.current, end, par); S.face = SHOULDERS[0].v + SHOULDERS[1].v >= 0 ? 1 : -1 }
        S.up = toward ? GATE_LEAF.top + 0.01 : SHOVE.up + (m.touch?.[1] ?? 0); S.nudge = toward ? 0 : m.touch?.[0] ?? 0
        S.out = toward ? 0 : S.face * (GATE_LEAF.thick / 2 + SHOVE.palm - (m.touch?.[2] ?? 0))
        // (drawing it, the hand by its far end, whichever way they came up to it: that one's before it once they're square to it)
        if (draws && S.pin.k <= 0) h.side = end > 0 ? 1 : -1
        S.how = howOn(S.pin.k, toward ? S.pin.k >= HANDS_ON.reaches : S.at.went, draws)
        handHere(S, leaf.current, end, G, par, S.how)
        if (toward && !draws) want *= keepsBy(h.arm)
      }
      const reach = Math.max(S.pin.k - step * HANDS_ON.quick, Math.min(S.pin.k + step * HANDS_ON.quick, want))
      if (reach > 0.001 && (u.pin === undefined || u.pin === S.pin)) {
        // (it's gone on further than an arm goes: let go of, on by itself)
        if (!toward && h.gone > OFF_IT) letsGo(S.at, m)
        if (S.pin.k <= 0 || S.pin.side !== h.side) {
          S.pin.side = h.side
          const his = who.getObjectByName(S.pin.side > 0 ? 'BossHandR' : 'BossHandL')
          S.pin.palm = his ? drawnCentre(who, his) : null
          S.node = who.getObjectByName(S.pin.side > 0 ? 'handR' : 'handL') ?? his ?? null
        }
        S.pin.k = reach
        u.pin = S.pin
        // (the leaf's gone on since their own figure had it there, if that came before this in the frame)
        pinAgain(S.node, S.pin)
      } else { S.pin.k = 0; if (u.pin === S.pin) u.pin = undefined }
      const t = draws ? dr.t / DRAW.off : toward ? 1 : S.at.t
      if (t > 0 && t < 1) {
        S.said.id = draws ? 'openLid' : 'pushDoor'; S.said.t = t; S.said.side = S.pin.side > 0 ? -1 : 1; S.said.amp = by === 'hip' ? 1.5 : 1
        u.gateAct = S.said
        if (u.act === undefined || u.act === S.said) u.act = S.said
      } else { if (u.act === S.said) u.act = undefined; if (u.gateAct === S.said) u.gateAct = undefined }
    }
    // (the whole gate where it's been put, the moment it's moved)
    if (body.current) body.current.position.set(put[0], put[1], put[2])
  })
  const H = BAR_TOP - 0.02
  return (
    <group ref={frame} position={c.at} rotation-y={yaw}>
      <group position={[hinge, 0, (BAR_BASE_Z[0] + BAR_BASE_Z[1]) / 2 - LEAF_OUT]}>
        {/* the swing door by itself: its own thing, apart from the post and the doorway, which stay where they are; it's this that's moved by hand */}
        <group ref={body} position={positionOf(`gate${idx}`)} onPointerDown={down}
          onPointerOver={editing ? (e: { stopPropagation: () => void }) => { e.stopPropagation(); setHover(true) } : undefined} onPointerOut={editing ? () => setHover(false) : undefined}>
        {editing && <group ref={gizmoFrame}><AxisGizmo id={`gate${idx}`} at={[end * G / 2, H / 2, 0]} theta={space === 'world' ? gateWorld : 0} /></group>}
        <group ref={leaf} name="gate-leaf">
          {/* (its frame, panels, joints and hinge leaves, some forty parts, drawn as a handful: they swing together, as one) */}
          <StaticBatch plain>
          <LeafOf end={end} G={G} />
          </StaticBatch>
        </group>
        {/* the hinges, top and bottom (they go with the door when it's moved by hand, so they're in its group): a brass knuckle on the hinge's line, a leaf screwed to the base's end and one to
            the door's stile (that one turns with it: GateHingeLeaf) */}
        {/* (some thirty parts, drawn as four: they never move apart) */}
        <StaticBatch plain>
        {/* (item 1609: the knuckles inside the post, its face 0.006 from the hinge's line: 0.009 across, at the line they were 4 mm into the
            leaf's edge) */}
        {[0.16, BAR_TOP - 0.16].map((y) => (
          <group key={y} position={[-end * 0.006, y, 0]}>
            <mesh geometry={HINGE_GEO.knuckle}><meshToonMaterial color="#c8a050" /></mesh>
            <mesh geometry={HINGE_GEO.knuckle} scale={[1.25, 1.03, 1.25]}><meshBasicMaterial color="#3b2a20" side={THREE.BackSide} /></mesh>
            {[1, -1].map((sd) => (
              <group key={sd}>
                <mesh geometry={HINGE_GEO.plate} position={[-end * 0.022, 0, sd * 0.024]}><meshToonMaterial color="#b89040" /></mesh>
                {[-1, 1].map((k) => (
                  <mesh key={k} geometry={HINGE_GEO.screw} position={[-end * 0.022, k * 0.02, sd * 0.0265]} rotation-x={Math.PI / 2}>
                    <meshToonMaterial color="#5a4220" />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        ))}
        </StaticBatch>
        </group>
        <PostOf end={end} />
      </group>
    </group>
  )
}
/** (item 2026: the leaf by itself, `G` long, hung toward `end`, and the post it hangs on: the shop's, and the motion editor's stage's (editor/doorOnStand)) */
export function LeafOf({ end, G }: { end: number; G: number }) {
  return (
    <>
      {/* (item 1609: its edge by the post GATE_LEAF.edge off the hinge's line, clear of the post's face shut; its tip where it was) */}
      <group position-x={end * (GATE_LEAF.edge + G - 0.015) / 2}>
        {/* a framed door of planed wood: two stiles and three rails with rounded edges, the grain running up the
            stiles and across the rails, and a recessed board panel of upright planks between them */}
        {/* (item 1609: its foot over the kitchen's raised floor as it swings in over it, its top under the bar top's underside, which runs
            on past the post: GATE_LEAF) */}
        <GateLeaf w={G - 0.015 - GATE_LEAF.edge} h={GATE_LEAF.top - GATE_LEAF.foot} y={GATE_LEAF.foot} t={GATE_LEAF.thick} />
        {[0.16, BAR_TOP - 0.16].map((y) => [1, -1].map((sd) => (
          <group key={`${y}${sd}`} position={[end * (0.024 - (GATE_LEAF.edge + G - 0.015) / 2), y, sd * (GATE_LEAF.thick / 2 + 0.0019)]}>
            <mesh geometry={HINGE_GEO.leafPlate}><meshToonMaterial color="#b89040" /></mesh>
            {[-1, 1].map((k) => (
              <mesh key={k} geometry={HINGE_GEO.screw} position={[0, k * 0.02, sd * 0.0025]} rotation-x={Math.PI / 2}>
                <meshToonMaterial color="#5a4220" />
              </mesh>
            ))}
          </group>
        )))}
      </group>
    </>
  )
}
export function PostOf({ end }: { end: number }) {
  return (
    <>
      {/* the door's post (柱): a jamb of pale planed wood standing up the base's end, its face rounded, the hinges on it,
          set apart from the dark base so the gate reads as a door hung on a post; and a thin dark shadow line down the
          gap between it and the door */}
      {/* (a hair wider, deeper and taller than the base it stands against, so its faces don't lie in the base's own planes and z-fight) */}
      <mesh position={[-end * 0.022, (BAR_TOP - 0.06) / 2 + 0.002, 0]} castShadow>
        <primitive object={gateGeo(0.056, BAR_TOP - 0.056, BAR_BASE_Z[1] - BAR_BASE_Z[0] + 0.036, 0.01, true)} attach="geometry" />
        <meshToonMaterial color="#d8b88a" map={TRAY_WOOD} />
      </mesh>
      <mesh position={[-end * 0.022, (BAR_TOP - 0.06) / 2 + 0.002, 0]} scale={[1.12, 1.01, 1.03]}>
        <primitive object={gateGeo(0.056, BAR_TOP - 0.056, BAR_BASE_Z[1] - BAR_BASE_Z[0] + 0.036, 0.01, true)} attach="geometry" />
        <meshBasicMaterial color="#3b2a20" side={THREE.BackSide} />
      </mesh>
    </>
  )
}
/** a gate's hinge: its knuckle (a brass barrel on the hinge's line), its leaves, their screw heads */
const HINGE_GEO = {
  knuckle: new THREE.CylinderGeometry(0.009, 0.009, 0.075, 10),
  plate: new THREE.BoxGeometry(0.036, 0.07, 0.004),
  /** (item 1609) the leaf's: short of its edge (it reached 1 mm past it, into the post's face, shut), on its face (it stood 2.5 mm off it) */
  leafPlate: new THREE.BoxGeometry(0.032, 0.07, 0.004),
  screw: new THREE.CylinderGeometry(0.004, 0.004, 0.003, 8),
}
/**
 * The bar's wood on the gate, its grain turned to run up (the stiles, the panel) or across (the rails, the cap): the tray's own picture
 * (TRAY_WOOD), the turn and the scale written into each part's UVs (items 574, 850, the owner's region 吧台). They were two copies of the
 * picture set to turn and scale it so (a 1024 square each to the GPU again, ~11 MB, and two more looks to draw apart): the same UVs as those
 * copies' settings gave (a tile 1 / 0.35 across, about the picture's middle, a quarter turn for `up`), less the tray picture's own tiling.
 */
const GATE_TILE = 0.35
const GATE_GRAIN = (() => {
  const of = (up: boolean) => {
    const copy = new THREE.Matrix3().setUvTransform(0, 0, GATE_TILE, GATE_TILE, up ? Math.PI / 2 : 0, 0.5, 0.5)
    if (!TRAY_WOOD) return copy
    TRAY_WOOD.updateMatrix()
    return TRAY_WOOD.matrix.clone().invert().multiply(copy)
  }
  return { up: of(true), across: of(false) }
})()
/** a shape's UVs given the gate's grain, `up` or across */
function grained<G extends THREE.BufferGeometry>(g: G, up: boolean): G {
  const uv = g.attributes.uv as THREE.BufferAttribute, v = new THREE.Vector2(), m = up ? GATE_GRAIN.up : GATE_GRAIN.across
  for (let i = 0; i < uv.count; i++) { v.fromBufferAttribute(uv, i).applyMatrix3(m); uv.setXY(i, v.x, v.y) }
  return g
}
/** rounded boxes for the gate's parts, made once per size and grain */
const GATE_GEO = new Map<string, THREE.BufferGeometry>()
function gateGeo(w: number, h: number, d: number, r: number, up: boolean) {
  const k = [w, h, d, r].map((v) => v.toFixed(3)).join() + (up ? 'u' : 'a')
  if (!GATE_GEO.has(k)) GATE_GEO.set(k, grained(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), up))
  return GATE_GEO.get(k)!
}
/** the panels' boards, made once per size, their grain up */
const PANEL_GEO = new Map<string, THREE.BufferGeometry>()
function panelGeo(w: number, h: number, d: number) {
  const k = [w, h, d].map((v) => v.toFixed(3)).join()
  if (!PANEL_GEO.has(k)) PANEL_GEO.set(k, grained(new THREE.BoxGeometry(w, h, d), true))
  return PANEL_GEO.get(k)!
}
/** the gate's door: a frame of stiles and rails, rounded, and a panel of planks set back in it, both sides alike */
function GateLeaf({ w, h, y, t }: { w: number; h: number; y: number; t: number }) {
  // (item 1609: as thick as GATE_LEAF has it (0.075 it was), its stiles and rails as wide for its height as they were, 0.07 of 0.39)
  const S = 0.07 * Math.min(1, h / 0.39), T = t
  const parts: { at: [number, number, number]; size: [number, number, number]; up: boolean }[] = [
    { at: [-(w - S) / 2, h / 2, 0], size: [S, h, T], up: true },
    { at: [(w - S) / 2, h / 2, 0], size: [S, h, T], up: true },
    ...[S / 2, h * 0.52, h - S / 2].map((ry) => ({ at: [0, ry, 0] as [number, number, number], size: [w - 2 * S + 0.004, S, T * 0.9] as [number, number, number], up: false })),
  ]
  return (
    <group position-y={y}>
      {parts.map((pt, i) => (
        <group key={i} position={pt.at}>
          <mesh castShadow>
            <primitive object={gateGeo(...pt.size, 0.012, pt.up)} attach="geometry" />
            <meshToonMaterial color="#e8cfa6" map={TRAY_WOOD} />
          </mesh>
          <mesh scale={[1 + 0.008 / pt.size[0], 1 + 0.008 / pt.size[1], 1.15]}>
            <primitive object={gateGeo(...pt.size, 0.012, pt.up)} attach="geometry" />
            <meshBasicMaterial color="#3b2a20" side={THREE.BackSide} />
          </mesh>
        </group>
      ))}
      {/* the panels, upper and lower, of upright boards with dark joints between, set back in the frame */}
      {[[S, h * 0.52 - S / 2], [h * 0.52 + S / 2, h - S]].map(([a, b], i) => (
        <group key={i} position-y={(a + b) / 2}>
          <mesh>
            <primitive object={panelGeo(w - 2 * S, b - a, T * 0.4)} attach="geometry" />
            <meshToonMaterial color="#d2b48a" map={TRAY_WOOD} />
          </mesh>
          {[-1, 0, 1].map((k) => [1, -1].map((sd) => (
            <mesh key={`${k}${sd}`} position={[k * (w - 2 * S) / 4, 0, sd * T * 0.21]} rotation-y={sd > 0 ? 0 : Math.PI}>
              <planeGeometry args={[0.006, b - a]} />
              <meshBasicMaterial color="#5a3a22" />
            </mesh>
          )))}
        </group>
      ))}
    </group>
  )
}
export const BarGate = memo(BarGateImpl)
