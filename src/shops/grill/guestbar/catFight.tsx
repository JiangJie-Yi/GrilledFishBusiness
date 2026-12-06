/**
 * (item 1208, the owner's 「貓咪偶爾會在外面打架」) Two of the neighbourhood's cats fighting over the street before the shop, now and then by
 * night (game/world/catFight's plan and beats), drawn as guestbar/strayCat's cat is: two more of its figure, each its own coat, each walking
 * its way along the strip of earth past the curb as any cat does (game/world/strayCats' catWay; waiting for anyone in its way): in from
 * either end, slowing to a stalk once they see each other, the first there waiting for the other low and still; face to face on the bins' side
 * of the door's way, turned side-on, up on stiff legs with their fur on end (body and tail puffed), yowling at each other turn about and
 * inching in; a swat or two (a forepaw up and lashed at the other with a spit, the other flinching back with a hiss); up on their hind legs at
 * each other, forepaws batting, a scream; then the loser off at a dash back the way it came, the winner after it a way, stood glaring after it,
 * and back the way it came (some never come to blows: after the stare one backs off and slinks away). Anyone coming near either of them and
 * it's off: each bolts away from them, out round the nearer corner that way. Never into the shop, never onto its gravel, never into each other.
 * One thing at a time on the street (strayCat's CATS_OUT): never while a cat's passing or come to be fed, and none of those till a while after.
 * Their voices sounds/catSound's (a growl as they see each other, the yowls, the spits and hisses, the scream), heard from where they are; the
 * owner hears them if he's at his fire (CAT_FIGHT: staff/Boss says something). Made as the shop loads (their program the stray's), hidden
 * while there's no fight.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAT_COATS, catWay, catYield, sideWay, type CatCoat, type CatPoint, type CatStreet, type CatVisit } from '@/game/world/strayCats'
import { CREEP, FIRST_FIGHT, SEE, fightBeat, fightBroken, fightGap, fightsNow, planCatFight, striker, type FightBeat, type FightPlan } from '@/game/world/catFight'
import { FIGURE_BOXES } from '@/scene/people/FigureHit'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { CAT_FIGHT, nameOver } from '@/shops/grill/bar'
import { growlSound, hissSound, screechSound, yowlSound } from '@/shops/grill/sounds/catSound'
import { CATS_OUT, CAT_TIP_TITLE, CAT_URL, COAT_NAME, DASH, DASH_S, FADE_LEN, KEYS, SLOW, STRIDE, TROT, TROT_STRIDE, WALK, gait, groundUnder, makeFigure,
  posed, stand, zero, type CatStone, type Figure, type Pose } from './strayCat'

/** its pace stalking the other (the street's units a second), and how far a stalk's whole round of steps carries it */
const STALK = WALK * 0.55, STALK_STRIDE = STRIDE * 0.8
/** how far side-on it turns from the other as they square up (radians: its nose round toward the street, its flank to the other) */
const SIDE_ON = 0.7
/** how far a swat lunges it in (the street's units); how near they come up on their hind legs (their middles: their forepaws all but
 * meeting; measured, tests/e2e/_catfight1208.mjs) */
const LUNGE = 0.05, SCUFFLE_GAP = 0.24
/** how far it backs off before it turns to go, backing down (the street's units, over BACK_S s) */
const BACK_OFF = 0.12, BACK_S = 1.1
/** how long the winner waits before it's off after the loser (s) */
const CHASE_AFTER = 0.3
/** the longest either waits for someone in its way on its way in before it gives it up (s) */
const WAIT_MOST = 9
/** game minutes after a fight before any cat comes by again */
const QUIET = 25
/** how long before the other the first comes to its place (s of walking: the one with the shorter way in sets off that much later than
 * their ways' lengths would have it; the last stretch stalked at about half the pace, it's there 2 to 4.5 s before the other, waiting low) */
const LEAD: [number, number] = [1, 2.5]
const easeIO = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const fightHint = (coat: CatCoat) => `附近的${COAT_NAME[coat]}貓，正在跟別的貓搶地盤`

/** squaring up: up on its straight legs, its fur on end (bigger all over, its tail a bottle-brush), its head low and turned to the other
 * (`look`), its tail up and stiff, its tip lashing */
function threat(p: Pose, look: number, t: number) {
  Object.assign(p, zero())
  p.bl1 = p.br1 = 0.05; p.bl2 = p.br2 = -0.05
  p.hx = 0.3; p.hy = look
  p.t1x = 1.25; p.t2x = -0.1; p.t3x = -0.2
  p.t2y = 0.08 * Math.sin(t * 3.1 - 0.5); p.t3y = 0.3 * Math.sin(t * 3.1)
  p.puff = 1
}
/** yowling: its head up and its mouth's way open (`k` 0..1 through the yowl) */
function yowling(p: Pose, k: number) {
  const u = Math.sin(Math.PI * Math.min(1, Math.max(0, k)))
  p.hx -= 0.4 * u
}
/** a swat (`k` 0..1 through it): a forepaw (`left`, its left) raised high (to 0.3 through it), held there a moment, and lashed down at
 * the other (0.4 to 0.5), its front lunging in, its head pulled back */
function swat(p: Pose, look: number, t: number, k: number, left: boolean) {
  threat(p, look, t)
  const up = k < 0.3 ? easeIO(k / 0.3) : k < 0.4 ? 1 : k < 0.5 ? 1 - easeIO((k - 0.4) / 0.1) : 0
  const a = -1.8 * up, b = 0.6 * up
  if (left) { p.fl1 = a; p.fl2 = b } else { p.fr1 = a; p.fr2 = b }
  // (its weight over the other forepaw: rolled a little off the one it strikes with)
  p.bz = (left ? 1 : -1) * 0.05 * up
  p.hx -= 0.18 * up
}
/** flinching from a swat (`k` 0..1 through the other's swat): its head and front pulled back and up, its weight back on its hind legs */
function flinch(p: Pose, look: number, t: number, k: number) {
  threat(p, look, t)
  const u = Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.36) / 0.5)))
  p.bx -= 0.24 * u
  p.hx -= 0.3 * u
  p.bl1 -= 0.2 * u; p.bl2 += 0.35 * u; p.br1 -= 0.2 * u; p.br2 += 0.35 * u
}
/** up on its hind legs at the other: its body reared up, its hind legs straight under it, its forepaws batting at the other turn about, its
 * head forward at it, its tail out behind and lashing, a shake through it; `i` which of the two (they're out of step) */
function box(p: Pose, t: number, i: number) {
  Object.assign(p, zero())
  p.bx = -1.0
  p.bl1 = p.br1 = 1.0; p.bl2 = p.br2 = 0.05
  const w = t * 15 + i * 1.3
  p.fl1 = -1.15 + 0.55 * Math.sin(w); p.fr1 = -1.15 + 0.55 * Math.sin(w + Math.PI)
  p.fl2 = 0.75 + 0.2 * Math.sin(w + 0.6); p.fr2 = 0.75 + 0.2 * Math.sin(w + Math.PI + 0.6)
  p.hx = 0.85 + 0.08 * Math.sin(t * 9 + i)
  p.t1x = 1.15; p.t2x = -0.2; p.t3x = -0.25; p.t1y = 0.25 * Math.sin(t * 5 + i); p.t3y = 0.45 * Math.sin(t * 7 + i)
  p.bz = 0.1 * Math.sin(t * 11 + i * 2)
  p.puff = 1
}
/** stalking the other: the slow stiff-legged walk of one cat up to another, its head low and forward, its tail low and stiff, its fur half up */
function stalk(p: Pose, ph: number, t: number) {
  gait(p, ph, false, t)
  p.hx = 0.25
  p.t1x = 0.15; p.t2x = 0.05; p.t3x = 0.3
  p.puff = 0.4
}
/** waiting for the other at its place: low (its legs bent under it) and still, its head on the other, its tail low, its tip twitching */
function crouchWait(p: Pose, look: number, t: number) {
  stand(p, look, t)
  p.fl1 = p.fr1 = -0.8; p.fl2 = p.fr2 = 0.8
  p.bl1 = p.br1 = -0.8; p.bl2 = p.br2 = 0.8
  p.hx = 0.15
  p.t1x = 0.1; p.t2x = 0.05; p.t3x = 0.25
  p.puff = 0.5
}

const LEGS = [['FL1', 'FL2'], ['FR1', 'FR2'], ['BL1', 'BL2'], ['BR1', 'BR2']] as const
/** each lower leg's lowest point standing (its sole: from the model's parts, from that leg's lower pivot; the cat's own metres) */
function solesOf(gltf: { scene: THREE.Group }, fig: Figure) {
  gltf.scene.updateMatrixWorld(true)
  return LEGS.map(([, lo]) => {
    const m = gltf.scene.getObjectByName(`Cat${lo}`) as THREE.Mesh | undefined
    const v = new THREE.Vector3(), best = new THREE.Vector3(0, 1e9, 0)
    const pos = m?.geometry.attributes.position
    if (m && pos) for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (v.y < best.y) best.copy(v) }
    return best.y < 1e8 ? best.sub(fig.rest[lo]) : new THREE.Vector3()
  })
}
/** its feet on the ground: its body raised or lowered as much as its lowest sole is off it, the pose as it is (its legs bent under it, its
 * front up off its forepaws, a paw up: whatever's lowest is on the ground; no foot in the earth, none of them all in the air) */
function grounded(fig: Figure, soles: THREE.Vector3[], at: THREE.Vector3) {
  const B = fig.bones
  B.Body.updateMatrix()
  let low = Infinity
  for (let k = 0; k < 4; k++) {
    const up = B[LEGS[k][0]], lo = B[LEGS[k][1]]
    up.updateMatrix(); lo.updateMatrix()
    at.copy(soles[k]).applyMatrix4(lo.matrix).applyMatrix4(up.matrix).applyMatrix4(B.Body.matrix)
    if (at.y < low) low = at.y
  }
  if (Number.isFinite(low)) B.Body.position.y -= low
}

/** one of the two: its figure and its pose; its way (each point, the length to it, its stops' lengths) and how far along it is, which way; what
 * it's doing and for how long; its heading, its round of steps; how far it's stepped off its place toward the other (the street's units:
 * the stare's creep, a swat's lunge, the scuffle); whether its way fades it in as it comes (a bolt's way, from where it was, doesn't); its
 * voice; how long it's waited for someone; out of sight */
type Doing = 'walk' | 'stalk' | 'wait' | 'hold' | 'fight' | 'back' | 'flee' | 'chase' | 'glare' | 'leave'
type Cat = { fig: Figure; pose: Pose; want: Pose; pts: THREE.Vector2[]; cum: number[]; total: number; stopAt: number[]; s: number; dir: 1 | -1
  doing: Doing; t: number; trotT: number; yaw: number; ph: number; off: number; fadeIn: boolean; pitch: number; waited: number; gone: boolean; seen: boolean
  late: number; tip: ReturnType<typeof nameOver> }
/** a fight under way: its plan, the two, how long since both came to their places (-1 till then); whose yowl's next and when, how far through
 * the yowling one is; the last swat's sounds made; the scream made; whether they've parted, it's off */
type Fight = { plan: FightPlan; cats: [Cat, Cat]; t: number; yowl: { who: 0 | 1; at: number; len: number; on: number }; swatHeard: number
  screamed: boolean; parted: number; broken: boolean }

export const CatFight = memo(function CatFight({ street, ground, stone }: { street: CatStreet; ground: number; stone: CatStone }) {
  const gltf = useGLTF(CAT_URL) as unknown as { scene: THREE.Group }
  const figs = useMemo(() => [makeFigure(gltf), makeFigure(gltf)] as const, [gltf])
  const soles = useMemo(() => solesOf(gltf, figs[0]), [gltf, figs])
  useEffect(() => { for (const f of figs) warmLater(f.root) }, [figs])
  useEffect(() => () => { for (const f of figs) { f.mat.dispose(); f.mat.map?.dispose(); f.hit.geometry.dispose() } CATS_OUT.fight = false; CAT_FIGHT.on = false }, [figs])
  const fight = useRef<Fight | null>(null)
  const nextAt = useRef<number | null>(null)
  const people = useRef<CatPoint[]>([])
  const looked = useRef(0)
  const tips = useRef([nameOver(CAT_TIP_TITLE, fightHint('chatora')), nameOver(CAT_TIP_TITLE, fightHint('kijitora'))])
  const handlers = useMemo(() => [0, 1].map((i) => ({
    onPointerOver: (e: Parameters<ReturnType<typeof nameOver>['onPointerOver']>[0]) => tips.current[i].onPointerOver(e),
    onPointerOut: () => tips.current[i].onPointerOut(),
  })), [])
  // (kept from frame to frame: nothing new made each frame)
  const tmp = useMemo(() => ({ a: new THREE.Vector2(), d: new THREE.Vector2(), b: new THREE.Vector2(), o: new THREE.Vector2(), v: new THREE.Vector3(),
    inv: new THREE.Matrix4(), h: new THREE.Vector3(), mid: new THREE.Vector3(), at: [{ x: 0, z: 0 }, { x: 0, z: 0 }] as CatPoint[], live: [] as CatPoint[],
    beat: { stage: 'stare', k: 0, swat: -1 } as FightBeat, p: { x: 0, z: 0 } as CatPoint, q: { x: 0, z: 0 } as CatPoint, pool: [] as CatPoint[],
    sole: new THREE.Vector3() }), [])
  const groundAt = (x: number, z: number) => groundUnder(stone, ground, x, z)

  /** its way set: its points, the lengths to them, its stops' lengths */
  const setWay = (c: Cat, pts: CatPoint[], stopAt: number[], fadeIn: boolean) => {
    c.pts = pts.map((p) => new THREE.Vector2(p.x, p.z))
    c.cum = [0]
    for (let i = 1; i < c.pts.length; i++) c.cum.push(c.cum[i - 1] + c.pts[i].distanceTo(c.pts[i - 1]))
    c.total = c.cum[c.cum.length - 1]
    c.stopAt = stopAt
    c.s = 0; c.dir = 1; c.fadeIn = fadeIn
  }
  /** a point along its way and its heading there */
  const pointAt = (c: Cat, s: number, out: THREE.Vector2, dir: THREE.Vector2) => {
    let i = 1
    while (i < c.pts.length - 1 && c.cum[i] < s) i++
    const len = c.cum[i] - c.cum[i - 1] || 1e-6
    out.copy(c.pts[i - 1]).lerp(c.pts[i], Math.min(1, Math.max(0, (s - c.cum[i - 1]) / len)))
    dir.copy(c.pts[i]).sub(c.pts[i - 1]).normalize()
  }
  /** where it stands: along its way, stepped off it toward the other (cat 0 toward the door's end, 1 toward the bins') */
  const where = (c: Cat, i: number, out: THREE.Vector2) => {
    pointAt(c, Math.min(c.total, Math.max(0, c.s)), out, tmp.d)
    out.x += c.off * (i === 0 ? 1 : -1)
    return out
  }
  /** a fight begun: its plan, the two set on their ways in, their coats */
  const start = () => {
    const plan = planCatFight(Math.random, street)
    const cats = [0, 1].map((i) => {
      const fig = figs[i], v: CatVisit = plan.visits[i]
      const way = catWay(v, street)
      const k = CAT_COATS.indexOf(v.coat)
      fig.mat.map?.offset.set((k % 2) * 0.5, -Math.floor(k / 2) * 0.5)
      tips.current[i] = nameOver(CAT_TIP_TITLE, fightHint(v.coat))
      const c: Cat = { fig, pose: zero(), want: zero(), pts: [], cum: [], total: 0, stopAt: [], s: 0, dir: 1, doing: 'walk', t: 0, trotT: 0, yaw: 0, ph: Math.random(),
        off: 0, fadeIn: true, pitch: 0.85 + Math.random() * 0.25, waited: 0, gone: false, seen: false, late: 0, tip: tips.current[i] }
      setWay(c, way.pts, way.stopAt, true)
      c.yaw = Math.atan2(c.pts[1].x - c.pts[0].x, c.pts[1].y - c.pts[0].y)
      return c
    }) as [Cat, Cat]
    // (the one with the shorter way in there a few seconds before the other (`LEAD`), waiting low, never stood waiting half a minute: it sets
    // off later by as much as its way's the shorter, less that; their ways all but as long, it's the other that sets off a moment after it)
    const near = cats[0].stopAt[0] <= cats[1].stopAt[0] ? 0 : 1
    const ahead = (cats[1 - near].stopAt[0] - cats[near].stopAt[0]) / WALK - (LEAD[0] + Math.random() * (LEAD[1] - LEAD[0]))
    if (ahead >= 0) cats[near].late = ahead
    else cats[1 - near].late = -ahead
    fight.current = { plan, cats, t: -1, yowl: { who: plan.first, at: 0.25, len: 1.6, on: -1 }, swatHeard: -1, screamed: false, parted: -1, broken: false }
    CATS_OUT.fight = true
    return fight.current
  }
  const end = (now: number) => {
    fight.current = null
    CAT_FIGHT.on = false
    for (const f of figs) { f.root.visible = false; f.hit.raycast = () => {} }
    CATS_OUT.fight = false
    CATS_OUT.quiet = now + QUIET
    nextAt.current = now + fightGap(Math.random)
  }
  // (in development: one begun now (by day too), and how it's going, for the probes)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __catFight?: unknown }
    w.__catFight = { start: () => { if (fight.current) return null; return start() }, get fight() { return fight.current }, get nextAt() { return nextAt.current },
      figs, street, people }
    return () => { delete w.__catFight }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figs])

  /** it's off (someone near, or one gave up waiting for them): each bolts at a dash: out on the front, away from the nearest of them (or out
   * its own end if there's no one) straight along it and round that corner; off it (coming in round its corner or along its side, or going
   * out), back the way it came, or on out */
  const breakUp = (f: Fight) => {
    f.broken = true
    for (let i = 0; i < 2; i++) {
      const c = f.cats[i]
      if (c.gone) continue
      // (not set off yet: it never comes)
      if (c.s <= 0) { c.gone = true; c.fig.root.visible = false; c.fig.hit.raycast = () => {}; continue }
      pointAt(c, Math.min(c.total, Math.max(0, c.s)), tmp.a, tmp.d)
      const x = tmp.a.x + c.off * (i === 0 ? 1 : -1), z = tmp.a.y
      if (Math.abs(z - street.laneZ) > 1e-3) {
        if (c.doing !== 'flee' && c.doing !== 'leave') c.dir = -1
      } else {
        let near: CatPoint | null = null
        for (const q of people.current) if (!near || Math.hypot(q.x - x, q.z - z) < Math.hypot(near.x - x, near.z - z)) near = q
        const to: 0 | 1 = near ? (near.x > x ? 0 : 1) : (i as 0 | 1)
        const pts: CatPoint[] = [{ x, z: street.laneZ }, ...sideWay(street, to, true)]
        setWay(c, pts.filter((p, j) => j === 0 || Math.hypot(p.x - pts[j - 1].x, p.z - pts[j - 1].z) > 1e-4), [], false)
        c.off = 0
      }
      c.doing = 'flee'; c.trotT = 2.0; c.t = 0
      c.fig.bones.Head.getWorldPosition(tmp.h)
      hissSound(tmp.h, true, i)
    }
  }

  useFrame((_, dt0) => {
    const dt = tick(Math.min(dt0, 0.1))
    const ck = getClock(), now = ck.day * 1440 + ck.minute
    if (nextAt.current === null) nextAt.current = now + FIRST_FIGHT[0] + Math.random() * (FIRST_FIGHT[1] - FIRST_FIGHT[0])
    let f = fight.current
    if (!f) {
      if (now < nextAt.current || !fightsNow(ck.minute) || CATS_OUT.visit) return
      f = start()
    }
    const par = figs[0].root.parent
    if (!par) return
    // (where the people out front are (every few frames): their boxes' middles in the floor's frame)
    looked.current -= dt0
    if (looked.current <= 0) {
      looked.current = 0.12
      tmp.inv.copy(par.matrixWorld).invert()
      people.current.length = 0
      for (const b of FIGURE_BOXES) {
        if (!b.userData.on) continue
        b.getWorldPosition(tmp.v).applyMatrix4(tmp.inv)
        const q = (tmp.pool[people.current.length] ??= { x: 0, z: 0 })
        q.x = tmp.v.x; q.z = tmp.v.z
        people.current.push(q)
      }
    }
    const c0 = f.cats[0], c1 = f.cats[1]
    // (someone near either of them, out on the street: it's off)
    if (!f.broken) {
      tmp.live.length = 0
      for (let i = 0; i < 2; i++) if (!f.cats[i].gone && f.cats[i].s > 0) { where(f.cats[i], i, tmp.a); tmp.at[i].x = tmp.a.x; tmp.at[i].z = tmp.a.y; tmp.live.push(tmp.at[i]) }
      if (fightBroken(tmp.live, people.current)) breakUp(f)
    }
    // ---- their stand-off and fight, once both are at their places
    if (!f.broken && f.t < 0 && c0.doing === 'hold' && c1.doing === 'hold') {
      f.t = 0
      c0.doing = c1.doing = 'fight'
      // (the owner hears it from his fire)
      CAT_FIGHT.loudAt = performance.now(); CAT_FIGHT.on = true
    }
    const beat = f.t >= 0 ? fightBeat(f.plan, f.t, tmp.beat) : null
    if (f.t >= 0 && !f.broken) {
      f.t += dt
      // (yowling at each other turn about through the stare and the swats, a moment between)
      if (beat && (beat.stage === 'stare' || beat.stage === 'swat')) {
        const y = f.yowl
        if (y.on < 0 && f.t >= y.at) {
          y.on = 0
          y.len = 1.1 + Math.random() * 0.9
          const c = f.cats[y.who]
          c.fig.bones.Head.getWorldPosition(tmp.h)
          yowlSound(tmp.h, c.pitch, y.len, y.who)
        } else if (y.on >= 0) {
          y.on += dt
          if (y.on >= y.len) { y.on = -1; y.who = (1 - y.who) as 0 | 1; y.at = f.t + 0.15 + Math.random() * 0.55 }
        }
      }
      // (a swat: the striker's spit, the other's hiss)
      if (beat?.stage === 'swat' && beat.swat !== f.swatHeard && beat.k >= 0.42) {
        f.swatHeard = beat.swat
        const s = striker(f.plan, beat.swat), o = (1 - s) as 0 | 1
        f.cats[s].fig.bones.Head.getWorldPosition(tmp.h); hissSound(tmp.h, true, s)
        f.cats[o].fig.bones.Head.getWorldPosition(tmp.h); hissSound(tmp.h, false, o)
      }
      // (the scuffle's scream, both at once)
      if (beat?.stage === 'scuffle' && !f.screamed) {
        f.screamed = true
        c0.fig.root.getWorldPosition(tmp.mid).add(c1.fig.root.getWorldPosition(tmp.v)).multiplyScalar(0.5)
        screechSound(tmp.mid, f.plan.scuffle + 0.25)
      }
      // (parted: the loser off (backing off first if it never came to blows), the winner after it or stood glaring)
      if (beat?.stage === 'part' && f.parted < 0) {
        f.parted = f.t
        const lo = f.cats[f.plan.loser], wi = f.cats[1 - f.plan.loser]
        lo.t = 0; wi.t = 0
        if (f.plan.scuffle > 0) { lo.doing = 'flee'; lo.trotT = 2.0; lo.fig.bones.Head.getWorldPosition(tmp.h); hissSound(tmp.h, false, f.plan.loser) }
        else lo.doing = 'back'
        wi.doing = f.plan.chase > 0 ? 'chase' : 'glare'
        wi.fig.bones.Head.getWorldPosition(tmp.h)
        growlSound(tmp.h, wi.pitch, 1.1, 1 - f.plan.loser)
      }
    }
    // ---- each of them
    for (let i = 0; i < 2; i++) {
      const c = f.cats[i], o = f.cats[1 - i], root = c.fig.root
      if (c.gone) continue
      c.t += dt
      const toward = i === 0 ? 1 : -1
      where(c, i, tmp.a)
      where(o, 1 - i, tmp.b)
      const apart = o.gone || o.s <= 0 ? 99 : tmp.a.distanceTo(tmp.b)
      // (on its way in: waiting for anyone in its way, stalking once it's seen the other, stopped at its place)
      if (c.late > 0 && c.doing === 'walk' && !f.broken) { c.late -= dt; if (c.late > 0) continue }
      if (!f.broken && (c.doing === 'walk' || c.doing === 'stalk' || c.doing === 'wait')) {
        pointAt(c, c.s, tmp.a, tmp.d)
        tmp.p.x = tmp.a.x; tmp.p.z = tmp.a.y; tmp.q.x = tmp.d.x; tmp.q.z = tmp.d.y
        const y = catYield(tmp.p, tmp.q, people.current)
        if (y === 'wait') {
          if (c.doing !== 'wait') { c.doing = 'wait'; c.waited = 0 }
          c.waited += dt
          if (c.waited > WAIT_MOST) { breakUp(f); continue }
        } else {
          if (c.doing === 'wait') c.doing = c.seen ? 'stalk' : 'walk'
          if (!c.seen && apart < SEE) {
            c.seen = true; c.doing = 'stalk'
            c.fig.bones.Head.getWorldPosition(tmp.h)
            growlSound(tmp.h, c.pitch, 0.9 + Math.random() * 0.5, i)
          }
          const v = c.doing === 'stalk' ? STALK : WALK
          let s = c.s + v * dt
          if (s >= c.stopAt[0]) { s = c.stopAt[0]; c.doing = 'hold'; c.t = 0 }
          c.ph = (c.ph + (s - c.s) / (c.doing === 'stalk' ? STALK_STRIDE : STRIDE)) % 1
          c.s = s
        }
      }
      // (the fight: inching in through the stare, a swat's lunge, in close for the scuffle)
      if (c.doing === 'fight' && beat) {
        const want = beat.stage === 'stare' ? CREEP * easeIO(beat.k)
          : beat.stage === 'swat' ? CREEP + (striker(f.plan, beat.swat) === i ? LUNGE * Math.sin(Math.PI * Math.min(1, beat.k / 0.9)) : -0.015 * Math.sin(Math.PI * Math.min(1, Math.max(0, (beat.k - 0.36) / 0.5))))
          : beat.stage === 'scuffle' ? (f.plan.gap - SCUFFLE_GAP) / 2 + 0.015 * Math.sin(f.t * 17 + i * 2)
          : c.off
        c.off += (want - c.off) * (1 - Math.exp(-dt * (beat.stage === 'scuffle' ? 9 : 12)))
      }
      // (backing down: backed off a little still facing the other, then turned and away)
      if (c.doing === 'back') {
        c.off = Math.max(CREEP - BACK_OFF, c.off - (BACK_OFF / BACK_S) * dt)
        if (c.t >= BACK_S) { c.doing = 'leave'; c.t = 0 }
      }
      // (the winner after the loser a moment later, to its glaring place; stood glaring there; then back the way it came)
      if (c.doing === 'chase' && c.t >= CHASE_AFTER) {
        const s = Math.min(c.stopAt[1] ?? c.total, c.s + TROT * dt)
        c.ph = (c.ph + (s - c.s) / TROT_STRIDE) % 1
        c.s = s
        c.off += (0 - c.off) * (1 - Math.exp(-dt * 6))
        if (c.s >= (c.stopAt[1] ?? c.total) - 1e-6) { c.doing = 'glare'; c.t = 0 }
      }
      if (c.doing === 'glare') {
        c.off += (0 - c.off) * (1 - Math.exp(-dt * 3))
        if (c.t >= f.plan.glare) { c.doing = 'leave'; c.t = 0 }
      }
      // (away: off at a dash and on at a trot (bolted, or the loser), or walking (the winner, one that backed down), along its way out; its step
      // off its place taken back as it goes)
      if (c.doing === 'flee' || c.doing === 'leave') {
        const trot = c.doing === 'flee' || (f.broken && c.doing === 'leave')
        c.trotT -= dt
        const v = trot ? TROT + (DASH - TROT) * Math.min(1, Math.max(0, (c.trotT - (2.0 - DASH_S)) / 0.25)) : WALK
        c.s += v * dt * c.dir
        c.ph = (c.ph + (v * dt) / (trot ? TROT_STRIDE : STRIDE)) % 1
        c.off += (0 - c.off) * (1 - Math.exp(-dt * 5))
        if ((c.dir === 1 && c.s >= c.total) || (c.dir === -1 && c.s <= 0)) { c.gone = true; root.visible = false; c.fig.hit.raycast = () => {}; continue }
      }
      // ---- where it is, its heading
      where(c, i, tmp.a)
      pointAt(c, Math.min(c.total, Math.max(0, c.s)), tmp.b, tmp.d)
      let yawTo = Math.atan2(tmp.d.x * c.dir, tmp.d.y * c.dir)
      const other = o.gone ? null : where(o, 1 - i, tmp.o)
      const face = other ? Math.atan2(other.x - tmp.a.x, other.y - tmp.a.y) : yawTo
      if (c.doing === 'hold' || c.doing === 'back') yawTo = face
      // (side-on to the other through the stare and as it's swatted at; square to it as it swats, and up on their hind legs)
      else if (c.doing === 'fight') yawTo = beat?.stage === 'scuffle' || (beat?.stage === 'swat' && striker(f.plan, beat.swat) === i) ? face : face - toward * SIDE_ON
      else if (c.doing === 'glare' || (c.doing === 'chase' && c.t < CHASE_AFTER)) yawTo = Math.atan2(toward, 0)
      let dy = yawTo - c.yaw
      while (dy > Math.PI) dy -= 2 * Math.PI
      while (dy < -Math.PI) dy += 2 * Math.PI
      c.yaw += dy * (1 - Math.exp(-dt * (c.doing === 'flee' ? 10 : c.doing === 'fight' ? 7 : 5)))
      // (shaken about in the scuffle)
      const shake = c.doing === 'fight' && beat?.stage === 'scuffle' ? 0.12 * Math.sin(f.t * 13 + i * 1.7) : 0
      root.position.set(tmp.a.x, groundAt(tmp.a.x, tmp.a.y), tmp.a.y)
      root.rotation.y = c.yaw + shake
      // (faded in from where it comes in, out to where it goes)
      const fade = Math.min(1, Math.max(0, Math.min(c.fadeIn ? c.s : 99, c.total - c.s) / FADE_LEN))
      c.fig.mat.opacity = fade
      if (c.fig.ink) { c.fig.ink.userData.fade = fade; c.fig.ink.visible = fade > 0.04 }
      c.fig.blob.scale.setScalar(fade)
      if (!root.visible) { root.visible = true; c.fig.hit.raycast = THREE.Mesh.prototype.raycast }
      // ---- its pose
      const p = c.want
      // (its head's turn to the other, from its heading)
      let look = (other ? face : c.yaw) - c.yaw
      while (look > Math.PI) look -= 2 * Math.PI
      while (look < -Math.PI) look += 2 * Math.PI
      look = Math.max(-1.0, Math.min(1.0, look))
      if (c.doing === 'walk' || c.doing === 'chase' && c.t >= CHASE_AFTER) gait(p, c.ph, c.doing === 'chase', c.t)
      else if (c.doing === 'stalk') stalk(p, c.ph, c.t)
      else if (c.doing === 'wait') stand(p, 0, c.t)
      else if (c.doing === 'hold') crouchWait(p, look, c.t)
      else if (c.doing === 'fight' && beat) {
        if (beat.stage === 'scuffle') box(p, f.t, i)
        // (the forepaw on its street side, the one seen from before the shop: 0 faces the door's end, its right that side; 1 the bins', its left)
        else if (beat.stage === 'swat' && striker(f.plan, beat.swat) === i) swat(p, look, f.t, beat.k, i === 1)
        else if (beat.stage === 'swat') flinch(p, look, f.t, beat.k)
        else threat(p, look, f.t)
        if (f.yowl.who === i && f.yowl.on >= 0) yowling(p, f.yowl.on / f.yowl.len)
      } else if (c.doing === 'back') {
        // (backing down: low, all four legs bent alike (their soles as high: none off the ground), its head low, its fur going down)
        threat(p, look, c.t); p.puff = 0.7; p.hx = 0.45
        p.fl1 = p.fr1 = p.bl1 = p.br1 = -0.6; p.fl2 = p.fr2 = p.bl2 = p.br2 = 0.6
      } else if (c.doing === 'glare' || c.doing === 'chase') { threat(p, 0, c.t); p.hx = 0.05; p.puff = 0.6 + 0.4 * Math.max(0, 1 - c.t / 3) }
      else gait(p, c.ph, c.doing === 'flee' || f.broken, c.t)
      // (its fur settling as it goes)
      if (c.doing === 'flee' || c.doing === 'leave' || (c.doing === 'chase' && c.t >= CHASE_AFTER)) p.puff = Math.max(0, 0.8 - c.t / 4)
      const cur = c.pose
      // (the slow ones quicker in the fight, and as it bolts: down off its hind legs at once as it turns to run, not swinging its rump round
      // low over the curb, still reared up)
      const slow = c.doing === 'fight' ? 9 : c.doing === 'flee' && c.t < 0.6 ? 16 : 5
      for (const k of KEYS) cur[k] += (p[k] - cur[k]) * (1 - Math.exp(-dt * (SLOW.has(k) ? slow : 14)))
      posed(c.fig, cur)
      grounded(c.fig, soles, tmp.sole)
    }
    if (c0.gone && c1.gone) end(now)
  })
  return (
    <>
      {figs.map((fig, i) => (
        <primitive key={i} object={fig.root}>
          <primitive object={fig.hit} {...handlers[i]} />
          <primitive object={fig.blob}><BlobShadow r={0.17} /></primitive>
        </primitive>
      ))}
    </>
  )
})
