/**
 * Stray cats (item 1192, the owner's 「外面偶爾會有野貓經過」): game/world/strayCats' visits walked out on the street before the shop, in the
 * floor's frame (guestbar/floors mounts it with the street's lines). One cat at a time, now and then (catGap: a few times a game day, oftener
 * by night; the first within the game's first hour): in along a side of the building (faded in as a customer is shown in from the street),
 * round its corner and along the strip of earth past the curb, over the last stepping stone before the door, and round the other corner or
 * back the way it came; stopping to sniff at the dumpster, to sit by the door looking in (the fish on the grill), to groom, to look round;
 * giving way to the people out front (scene/people/FigureHit's boxes): waiting for one in its way, trotting off from one come close.
 * (Item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) While the owner's free (the shop shut, he at his
 * fire with nothing asked of him: CAT_FEED.free), half the visits are one come to be fed (game/world/catFeed): it walks to its spot by the
 * door's way on its own side, sits facing the shop and calls, every few seconds a meow (sounds/catSound), and gives up after a while if no
 * one comes. He comes out with a sardine (staff/Boss): it gets up to meet him, its tail up, turned to him; as he puts the fish down before
 * it, it steps up to it and eats it (bitten away from its head down: guestbar/catFish), licks itself clean and goes on its way.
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
import { EAT_S, begNext, begs, besideCat, meowGap, type BegStage } from '@/game/world/catFeed'
import { paintable, rigidFigure, thinWithFade, type SkinPiece } from '@/scene/people/rigidSkin'
import { gradientMap } from '@/scene/people/Person3D'
import { FIGURE_BOXES } from '@/scene/people/FigureHit'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { CAT_FEED, nameOver } from '@/shops/grill/bar'
import { chirpSound, meowSound } from '@/shops/grill/sounds/catSound'
import { FISH_HALF, FISH_K, FISH_SIDE, FISH_URL, biteFish, makeCatFish } from './catFish'

export const CAT_URL = import.meta.env.BASE_URL + 'models/strayCat.glb'
useGLTF.preload(CAT_URL)

/** a metre of the cat in the floor's units (the shop's people are drawn large: at the props' 0.56 a cat was a mouse at their feet) */
export const CAT_SCALE = 0.68
/** its pace (the floor's units a second): walking, trotting off, and the dash it's off at first, startled (DASH_S of it: a customer comes in
 * from the street straight at the strip, half a metre off it as they're first shown, and at a trot one came to 0.18 of it); how far a walk's
 * whole round of steps carries it, a trot's */
export const WALK = 0.32 * CAT_SCALE, TROT = 0.85 * CAT_SCALE, DASH = 1.8 * CAT_SCALE, DASH_S = 0.6
export const STRIDE = 0.19 * CAT_SCALE, TROT_STRIDE = 0.3 * CAT_SCALE
/** how far along its way it fades in from where it comes in, and out to where it goes */
export const FADE_LEN = 0.35
/** the longest it waits for someone in its way before it turns back (s) */
const WAIT_MOST = 9
/** what it's called, by its coat */
export const COAT_NAME: Record<CatCoat, string> = { chatora: '茶虎', kijitora: '虎斑', mike: '三花', hachiware: '黑白賓士' }
export const CAT_TIP_TITLE = '野貓'
const catTipHint = (coat: CatCoat, beg = false) => (beg ? `附近的${COAT_NAME[coat]}貓，在門口討魚吃` : `附近的${COAT_NAME[coat]}貓，偶爾從店門口經過`)
/** (item 1204) come to be fed: within this of him (the world's) as he comes out to it, it's up to meet him; how far from its spot to the fish
 * it steps once it's down (the street's units a second), and how far its mouth reaches before its feet as it eats (the fish's head end
 * there: measured, tests/e2e/_catfeed1204.mjs) */
const MEET_W = 2.6, STEP_V = 0.16, EAT_REACH = 0.16
/** how long its head's up for a meow (s) */
const MEOW_UP = 0.75
/** (item 1204) the top of its head along its middle, between its ears, in its head's bone's frame, and its back's top between its shoulders in
 * its body's (its model's metres, on its fur: measured, tests/e2e/_catcrown.mjs; its ears' tips 0.02 over its crown, out either side) */
const CROWN_AT = new THREE.Vector3(0, 0.067, 0.03), BACK_AT = new THREE.Vector3(0, 0.074, 0.06)

const BONES = ['Body', 'Head', 'Tail1', 'Tail2', 'Tail3', 'FL1', 'FL2', 'FR1', 'FR2', 'BL1', 'BL2', 'BR1', 'BR2'] as const
export type BoneName = (typeof BONES)[number]
const PARENT: Record<BoneName, BoneName | null> = { Body: null, Head: 'Body', Tail1: 'Body', Tail2: 'Tail1', Tail3: 'Tail2', FL1: 'Body', FL2: 'FL1',
  FR1: 'Body', FR2: 'FR1', BL1: 'Body', BL2: 'BL1', BR1: 'Body', BR2: 'BR1' }
const BONE_OF: Record<string, BoneName> = { CatBody: 'Body', CatHead: 'Head', CatEyes: 'Head', CatTail1: 'Tail1', CatTail2: 'Tail2', CatTail3: 'Tail3',
  CatFL1: 'FL1', CatFL2: 'FL2', CatFR1: 'FR1', CatFR2: 'FR2', CatBL1: 'BL1', CatBL2: 'BL2', CatBR1: 'BR1', CatBR2: 'BR2' }

/** its pose: its hips' rise over standing (m, its body's pivot), its body's pitch (+ its front down) and roll, its head's pitch (+ down) and
 * turn (+ to its left), its tail's three (pitch + up, turn), its legs' upper and lower (+ back); (item 1208) its fur on end (0..1: its body
 * and its tail puffed up, squaring up to another) */
export type Pose = { lift: number; bx: number; bz: number; hx: number; hy: number; t1x: number; t1y: number; t2x: number; t2y: number; t3x: number; t3y: number
  fl1: number; fl2: number; fr1: number; fr2: number; bl1: number; bl2: number; br1: number; br2: number; puff: number }
export const KEYS = ['lift', 'bx', 'bz', 'hx', 'hy', 't1x', 't1y', 't2x', 't2y', 't3x', 't3y', 'fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2', 'puff'] as const
/** the slow ones (sitting down and getting up: its hips, its body, its hind legs folding, its tail laid round): how fast each eases (/s) */
export const SLOW = new Set<keyof Pose>(['lift', 'bx', 'bl1', 'bl2', 'br1', 'br2', 't1y', 't2y', 't3y', 'puff'])
export const zero = (): Pose => ({ lift: 0, bx: 0, bz: 0, hx: 0, hy: 0, t1x: 0, t1y: 0, t2x: 0, t2y: 0, t3x: 0, t3y: 0, fl1: 0, fl2: 0, fr1: 0, fr2: 0, bl1: 0, bl2: 0, br1: 0, br2: 0, puff: 0 })
/** (item 1208) how much bigger its fur on end makes its body (all of it), and how much thicker its tail (a bottle-brush: no longer) */
const PUFF_BODY = 0.1, PUFF_TAIL = 0.8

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
export function gait(p: Pose, ph: number, trot: boolean, t: number) {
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
export function stand(p: Pose, look: number, t: number) {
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
export function sit(p: Pose, look: number, t: number) {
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
export function groom(p: Pose, t: number) {
  sit(p, 0, t)
  const lick = Math.sin(t * 8)
  // (its upper foreleg out level before it, the lower up to its chin)
  p.fr1 = 0.6 - 1.55 + 0.05 * Math.sin(t * 2)
  p.fr2 = -0.9
  p.hx = 1.0 + 0.1 * lick
  p.hy = -0.5
}

/** (item 1204) eating what's before its feet: crouched, its front down, its head down at it, chewing (its head bobbing and turned a little to
 * the side as it works at it), its tail low and still but for its tip */
function eat(p: Pose, t: number) {
  Object.assign(p, zero())
  p.lift = -0.03
  p.bx = 0.2
  p.fl1 = p.fr1 = -0.32; p.fl2 = p.fr2 = 0.6
  p.bl1 = p.br1 = -0.42; p.bl2 = p.br2 = 1.0
  const chew = Math.max(0, Math.sin(t * 9))
  p.hx = 0.95 + 0.08 * chew + 0.04 * Math.sin(t * 1.3)
  p.hy = 0.18 * Math.sin(t * 0.9)
  p.t1x = 0.12; p.t2x = 0.05; p.t3x = -0.1
  p.t3y = 0.25 * Math.sin(t * 2.1); p.t1y = 0.15
}
/** (item 1204) up to meet him: stood, its tail straight up and hooked over at its tip, its head up to him */
function greet(p: Pose, look: number, t: number) {
  stand(p, look, t)
  p.hx = -0.2
  p.t1x = 1.3; p.t2x = 0.1; p.t3x = -0.7
  p.t1y = 0.05 * Math.sin(t * 2.3); p.t2y = 0.06 * Math.sin(t * 2.3 - 0.4); p.t3y = 0.3 * Math.sin(t * 3.1)
}
/** (item 1204) a meow over its pose: its head up and its mouth's way open (`k` 0..1 through the call), its front a little up */
function meowUp(p: Pose, k: number) {
  const u = Math.sin(Math.PI * Math.min(1, Math.max(0, k)))
  p.hx -= 0.55 * u
  p.bx -= 0.05 * u
  p.lift += 0.004 * u
}

/** the cat's figure: its parts' bones under a root (its feet's middle at the origin, its nose along +z), one skinned mesh and its ink, its
 * own material (its coat's offset, its fade) */
export type Figure = { root: THREE.Group; bones: Record<BoneName, THREE.Object3D>; rest: Record<BoneName, THREE.Vector3>; mat: THREE.MeshToonMaterial
  ink: THREE.Mesh | null; hit: THREE.Mesh; blob: THREE.Group }
export function makeFigure(gltf: { scene: THREE.Group }): Figure {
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
  // (no pointer on it till it's out: hidden at its parent's middle, it'd catch the pointer there; shown, it's given back its raycast)
  hit.raycast = () => {}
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
  doing: 'walk' | 'stop' | 'wait' | 'trot'; stop: CatStop | null; t: number; waited: number; trotT: number; yaw: number; ph: number; lookAt: THREE.Vector2 | null
  /** (item 1204) come to be fed: how it's going (null till it's sat at the door, and after) */
  beg: Beg | null
  /** (item 1204) how far it is off its way (the street's units, along the front): stepped up to the fish, taken back as it walks on */
  off: number }
/** (item 1204) one come to be fed, sat at the door: what it's at (game/world/catFeed's stages) and that stage's clock; how long it's called;
 * when its next meow is and how far through the last one it is; how far it's stepped toward the fish and how far it steps (the street's
 * units, `k` the way: toward the door's way); its legs' round as it steps; how much of the fish is gone, how long it's licked itself; its
 * voice's pitch */
type Beg = { stage: BegStage; t: number; waited: number; nextMeow: number; meowT: number; step: number; stepTo: number; k: 1 | -1; ph: number
  eaten: number; licked: number; pitch: number
  /** the fish as it lies on the street (the street's frame), and how big it's drawn in it */
  fishP: THREE.Vector3; fishQ: THREE.Quaternion; fishS: number }

/** the last stepping stone before the door, on the earth past the curb (guestbar/ground's): its middle, half sizes, turn and top */
export type CatStone = { x: number; z: number; rx: number; rz: number; turn: number; top: number }
/** the ground's height under a point (the floor's frame): the earth's (`ground`), or up on the stepping stone */
export function groundUnder(stone: CatStone, ground: number, x: number, z: number) {
  const c = Math.cos(stone.turn), s = Math.sin(stone.turn), dx = x - stone.x, dz = z - stone.z
  const u = (dx * c + dz * s) / stone.rx, w = (-dx * s + dz * c) / stone.rz
  const r = Math.hypot(u, w)
  const k = r >= 1.02 ? 0 : r <= 0.9 ? 1 : (1.02 - r) / 0.12
  return ground + (stone.top - ground) * k
}
/** its pose put on its bones; (item 1208) its fur on end: its body a size up (about its hips, raised by as much as its legs grow: its feet
 * where they were) and its tail thicker */
export function posed(fig: Figure, cur: Pose) {
  const B = fig.bones, sb = 1 + PUFF_BODY * cur.puff
  B.Body.position.y = fig.rest.Body.y * sb + cur.lift
  B.Body.scale.setScalar(sb)
  // (thicker, not longer: its length its own; the two further on take it from it, a little more bent with it)
  const pt = 1 + PUFF_TAIL * cur.puff
  B.Tail1.scale.set(pt, pt, 1)
  B.Body.rotation.set(cur.bx, 0, cur.bz)
  B.Head.rotation.set(cur.hx, cur.hy, 0)
  B.Tail1.rotation.set(cur.t1x, cur.t1y, 0)
  B.Tail2.rotation.set(cur.t2x, cur.t2y, 0)
  B.Tail3.rotation.set(cur.t3x, cur.t3y, 0)
  B.FL1.rotation.x = cur.fl1; B.FL2.rotation.x = cur.fl2
  B.FR1.rotation.x = cur.fr1; B.FR2.rotation.x = cur.fr2
  B.BL1.rotation.x = cur.bl1; B.BL2.rotation.x = cur.bl2
  B.BR1.rotation.x = cur.br1; B.BR2.rotation.x = cur.br2
}
/** (item 1208) one thing at a time on the street: a cat passing or come to be fed (`visit`), or two fighting (`fight`: guestbar/catFight); none
 * come by till `quiet` (the game's minutes: a while after a fight) */
export const CATS_OUT = { visit: false, fight: false, quiet: 0 }

export const StrayCat = memo(function StrayCat({ street, ground, stone }: { street: CatStreet; ground: number; stone: CatStone }) {
  const gltf = useGLTF(CAT_URL) as unknown as { scene: THREE.Group }
  const fig = useMemo(() => makeFigure(gltf), [gltf])
  // (item 1204: the sardine it's given, on the street before it (the dish's model, shared with his copy in his hand: guestbar/catFish))
  const fishGltf = useGLTF(FISH_URL) as unknown as { scene: THREE.Group }
  const fish = useMemo(() => makeCatFish(fishGltf.scene), [fishGltf])
  // (made as the shop loads: its program then, not when the first one comes by)
  useEffect(() => { warmLater(fig.root) }, [fig])
  useEffect(() => () => { fig.mat.dispose(); fig.mat.map?.dispose(); fig.hit.geometry.dispose(); CATS_OUT.visit = false }, [fig])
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
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), inv: new THREE.Matrix4(), a: new THREE.Vector2(), d: new THREE.Vector2(), w: new THREE.Vector3(),
    m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(),
    boss: new THREE.Vector3() }), [])
  // (item 1204: the earth's height under a point of the world's, for his way out over it (the stepping stone's where it's on it))
  useEffect(() => {
    const at = new THREE.Vector3()
    CAT_FEED.groundW = (w) => {
      const par = fig.root.parent
      if (!par) return w.y
      par.updateWorldMatrix(true, false)
      par.worldToLocal(at.copy(w))
      at.y = groundAt(at.x, at.z)
      return par.localToWorld(at).y
    }
    return () => { CAT_FEED.groundW = null; CAT_FEED.call = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig])

  /** the ground's height under a point (the floor's frame): the earth's, or up on the stepping stone */
  const groundAt = (x: number, z: number) => groundUnder(stone, ground, x, z)
  /** a visit begun: which cat, its way (in development, any of its plan given) */
  const begin = (over?: Partial<CatVisit>) => {
    // (item 1204: come to be fed only while he's free to come out to it, half of those (in development, asked for: `come({ beg: true })`,
    // from a side if asked)
    const beg = over?.beg ?? begs(CAT_FEED.free, Math.random())
    let plan = planCatVisit(Math.random, street, beg)
    for (let i = 0; i < 40 && over?.from !== undefined && plan.from !== over.from; i++) plan = planCatVisit(Math.random, street, beg)
    const v = { ...plan, ...over }
    const way = catWay(v, street)
    const pts = way.pts.map((p) => new THREE.Vector2(p.x, p.z))
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
    const k = CAT_COATS.indexOf(v.coat)
    fig.mat.map?.offset.set((k % 2) * 0.5, -Math.floor(k / 2) * 0.5)
    tip.current = nameOver(CAT_TIP_TITLE, catTipHint(v.coat, !!v.beg))
    CATS_OUT.visit = true
    run.current = { v, pts, cum, total: cum[cum.length - 1], stopAt: way.stopAt, next: 0, s: 0, dir: 1, doing: 'walk', stop: null, t: 0, waited: 0, trotT: 0,
      yaw: Math.atan2(pts[1].x - pts[0].x, pts[1].y - pts[0].y), ph: 0, lookAt: null, beg: null, off: 0 }
    Object.assign(pose.current, zero())
  }
  const end = (now: number, minute: number) => {
    if (run.current?.beg) begOver(run.current)
    run.current = null
    CATS_OUT.visit = false
    fig.root.visible = false
    fig.hit.raycast = () => {}
    nextAt.current = now + catGap(minute, Math.random)
  }
  // (in development: one called now, and how it's going, for the probes)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __cats?: unknown }
    w.__cats = { come: (over?: Partial<CatVisit>) => begin(over), get run() { return run.current }, get nextAt() { return nextAt.current }, root: fig.root,
      street, stone, fish, bones: fig.bones }
    return () => { delete w.__cats }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig])
  /** (item 1204) sat down at the door to be fed: where it sits, where he's to crouch and the fish to go (the world's, CAT_FEED), the fish as it's
   * to lie there (its head toward the cat, on its side), how it's to call */
  const begStart = (r: Run, x: number) => {
    const par = fig.root.parent
    if (!par) return
    par.updateWorldMatrix(true, false)
    const side = r.v.from, k: 1 | -1 = side === 0 ? 1 : -1
    const { stand, fish: f } = besideCat(x, street.laneZ, side)
    const W = (px: number, pz: number, out: THREE.Vector3) => par.localToWorld(out.set(px, groundAt(px, pz), pz))
    W(x, street.laneZ, CAT_FEED.at); W(stand.x, stand.z, CAT_FEED.stand); W(f.x, f.z, CAT_FEED.fish)
    CAT_FEED.toCat.copy(CAT_FEED.at).sub(CAT_FEED.stand).setY(0).normalize()
    // (the fish in the street's frame: its head (+x) toward the cat, its side (+z) up, its back along the strip's line out or in; its middle
    // its side's height over the ground, at the street's scale)
    const fs = FISH_K / (par.getWorldScale(tmp.s).x || 1)
    tmp.x.set(-k, 0, 0); tmp.z.set(0, 1, 0); tmp.y.crossVectors(tmp.z, tmp.x)
    tmp.m.makeBasis(tmp.x, tmp.y, tmp.z)
    tmp.q.setFromRotationMatrix(tmp.m)
    tmp.m.compose(tmp.v.set(f.x, groundAt(f.x, f.z) + FISH_SIDE * fs, f.z), tmp.q, tmp.s.setScalar(fs))
    CAT_FEED.fishAt.multiplyMatrices(par.matrixWorld, tmp.m)
    CAT_FEED.call = true; CAT_FEED.since = performance.now(); CAT_FEED.gone = false; CAT_FEED.eaten = 0
    biteFish(fishGltf.scene, 0)
    // (stepped up to the fish once it's down: its mouth (EAT_REACH before its feet) to the fish's head end)
    const stepTo = Math.max(0, Math.abs(f.x - x) - FISH_HALF * fs - EAT_REACH)
    r.beg = { stage: 'call', t: 0, waited: 0, nextMeow: 0.6 + Math.random() * 0.8, meowT: 9, step: 0, stepTo, k, ph: 0, eaten: 0, licked: 0,
      pitch: 0.9 + Math.random() * 0.22, fishP: new THREE.Vector3(f.x, groundAt(f.x, f.z) + FISH_SIDE * fs, f.z), fishQ: tmp.q.clone(), fishS: fs }
  }
  /** (item 1204) its being fed over (fed, given up, gone off): the fish gone with it, he's free of it */
  const begOver = (r: Run) => {
    CAT_FEED.call = false
    CAT_FEED.gone = true
    if (fish) fish.visible = false
    r.beg = null
  }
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
      // (item 1208: none while two are fighting out there, nor for a while after)
      if (now < nextAt.current || CATS_OUT.fight || now < CATS_OUT.quiet) return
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
      // (item 1204: not the owner out to feed it: it waits for him, and he comes right up to it)
      const him = r.beg && CAT_FEED.coming ? tmp.boss.copy(CAT_FEED.boss).applyMatrix4(tmp.inv) : null
      for (const b of FIGURE_BOXES) {
        if (!b.userData.on) continue
        b.getWorldPosition(tmp.v).applyMatrix4(tmp.inv)
        if (him && Math.hypot(tmp.v.x - him.x, tmp.v.z - him.z) < 0.35) continue
        people.current.push({ x: tmp.v.x, z: tmp.v.z })
      }
    }
    pointAt(r, r.s, tmp.a, tmp.d)
    const heading = { x: tmp.d.x * r.dir, z: tmp.d.y * r.dir }
    const yieldTo0 = catYield({ x: tmp.a.x, z: tmp.a.y }, heading, people.current)
    // (item 1204: up to him and at the fish, it minds no one else)
    const yieldTo = r.beg && r.beg.stage !== 'call' ? 'go' : yieldTo0
    // (someone close: off with a dash, on its way, or back the way it came if they're ahead of it (or level with it, crossing the strip);
    // trotting, someone close again turns it again (a second at least between))
    if (yieldTo === 'run' && (r.doing !== 'trot' || r.trotT < 1.0)) {
      const near = people.current.reduce((b, p) => (Math.hypot(p.x - tmp.a.x, p.z - tmp.a.y) < Math.hypot(b.x - tmp.a.x, b.z - tmp.a.y) ? p : b))
      if ((near.x - tmp.a.x) * heading.x + (near.z - tmp.a.y) * heading.z > -0.05) r.dir = r.dir === 1 ? -1 : 1
      if (r.doing === 'stop') r.next++
      if (r.beg) begOver(r)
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
    if (r.doing === 'stop' && r.beg) {
      // (item 1204: called to be fed: calling till he's near, up to meet him, stepped up to the fish once it's down, eating, licking itself;
      // done, or given up, on its way (from where it's stepped to))
      const b = r.beg
      b.t += dt
      b.meowT += dt
      const near = CAT_FEED.coming && CAT_FEED.boss.distanceTo(CAT_FEED.at) < MEET_W
      if (b.stage === 'call' || b.stage === 'greet') b.waited += dt
      if (b.stage === 'step') { const was = b.step; b.step = Math.min(b.stepTo, b.step + STEP_V * dt); b.ph = (b.ph + (b.step - was) / STRIDE) % 1 }
      if (b.stage === 'eat') b.eaten = Math.min(1, b.eaten + dt / EAT_S)
      if (b.stage === 'lick') b.licked += dt
      const next = begNext(b.stage, { waited: b.waited, near, coming: CAT_FEED.coming, down: CAT_FEED.down, stepped: b.step >= b.stepTo - 1e-4 && b.t > 0.35,
        eaten: b.eaten, licked: b.licked })
      if (next !== b.stage) {
        if (next === 'greet') { chirpSound(CAT_FEED.at, b.pitch); b.nextMeow = 1.2 + Math.random() * 0.6 }
        if (next === 'eat') { b.eaten = 0 }
        b.stage = next; b.t = 0
      }
      CAT_FEED.eaten = b.eaten
      biteFish(fishGltf.scene, b.eaten)
      // (a meow every few seconds sat calling; quicker once it sees him coming (catFeed's meowGap))
      if (b.stage === 'call' || b.stage === 'greet') {
        b.nextMeow -= dt
        if (b.nextMeow <= 0) {
          meowSound(CAT_FEED.head, b.pitch, Math.random(), CAT_FEED.coming)
          b.meowT = 0
          b.nextMeow = meowGap(CAT_FEED.coming, Math.random())
        }
      }
      if (b.stage === 'done') {
        // (on its way from where it's stepped to: along it, if its way goes on that way (on past the door's way); else back onto it first, at
        // its pace (turning back the way it came))
        r.off = b.k * b.step
        begOver(r)
        r.doing = 'walk'; r.stop = null; r.next++
        pointAt(r, Math.min(r.total, r.s + 0.01), tmp.a, tmp.d)
        if (tmp.d.x * Math.sign(r.off) > 0.95) { r.s = Math.min(r.total, r.s + Math.abs(r.off)); r.off = 0 }
      }
    } else if (r.doing === 'stop') {
      if (r.t >= (r.stop?.secs ?? 0)) { r.doing = 'walk'; r.stop = null; r.next++ }
    }
    // (on along its way, at its pace; at a stop (going its first way), stopped there)
    if ((r.doing === 'walk' || r.doing === 'trot') && Math.abs(r.off) > 1e-5) {
      // (item 1204: stepped off its way up to the fish, turning back: back onto its way first, at its pace)
      const v = r.doing === 'trot' ? TROT : WALK, back = Math.min(Math.abs(r.off), v * dt)
      r.off -= Math.sign(r.off) * back
      r.ph = (r.ph + back / (r.doing === 'trot' ? TROT_STRIDE : STRIDE)) % 1
    } else if (r.doing === 'walk' || r.doing === 'trot') {
      const v = r.doing === 'trot' ? TROT + (DASH - TROT) * Math.min(1, Math.max(0, (r.trotT - (2.0 - DASH_S)) / 0.25)) : WALK
      let s = r.s + v * dt * r.dir
      if (r.doing === 'walk' && r.dir === 1 && r.next < r.stopAt.length && s >= r.stopAt[r.next]) {
        s = r.stopAt[r.next]
        r.doing = 'stop'; r.stop = r.v.stops[r.next]; r.t = 0
        if (r.stop?.kind === 'beg') begStart(r, r.stop.x)
      }
      r.s = s
      r.ph = (r.ph + (v * dt) / (r.doing === 'trot' ? TROT_STRIDE : STRIDE)) % 1
    }
    if ((r.dir === 1 && r.s >= r.total) || (r.dir === -1 && r.s <= 0)) { end(now, ck.minute); return }
    pointAt(r, Math.min(r.total, Math.max(0, r.s)), tmp.a, tmp.d)
    // (its heading: along its way (the way it's going), or at a stop: sat by the door facing the shop, sniffing facing what it sniffs)
    let yawTo = Math.atan2(tmp.d.x * r.dir, tmp.d.y * r.dir)
    if (r.doing === 'stop' && r.stop?.kind === 'sit') yawTo = Math.PI
    // (item 1204: called to be fed: facing the shop as it calls; turned along the strip to him once he's out, and to the fish; walked back
    // onto its way, facing the way it's going)
    const bg = r.doing === 'stop' ? r.beg : null
    if (bg) yawTo = bg.stage === 'call' ? Math.PI : Math.atan2(bg.k, 0)
    else if (Math.abs(r.off) > 1e-5) yawTo = Math.atan2(-Math.sign(r.off), 0)
    let dy = yawTo - r.yaw
    while (dy > Math.PI) dy -= 2 * Math.PI
    while (dy < -Math.PI) dy += 2 * Math.PI
    r.yaw += dy * (1 - Math.exp(-dt * (r.doing === 'trot' ? 10 : 5)))
    const offX = bg ? bg.k * bg.step : r.off
    root.position.set(tmp.a.x + offX, groundAt(tmp.a.x + offX, tmp.a.y), tmp.a.y)
    root.rotation.y = r.yaw
    // (item 1204: the fish before it once he's put it down, drawn in to its mouth as it's eaten (bitten away from its head end: catFish))
    if (fish) {
      const show = !!bg && CAT_FEED.down && bg.eaten < 0.999 && (bg.stage === 'call' || bg.stage === 'greet' || bg.stage === 'step' || bg.stage === 'eat')
      if (show && bg) {
        fish.position.copy(bg.fishP)
        fish.position.x -= bg.k * bg.eaten * 2 * FISH_HALF * bg.fishS
        fish.quaternion.copy(bg.fishQ)
        fish.scale.setScalar(bg.fishS)
      }
      fish.visible = show
    }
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
    if (bg) {
      // (item 1204: sat calling, a meow now and then (its head up); up to meet him, its tail up; stepping up to the fish; eating; licking itself)
      if (bg.stage === 'call') sit(p, 0.15 * Math.sin(r.t * 0.5), r.t)
      else if (bg.stage === 'greet') greet(p, 0, r.t)
      else if (bg.stage === 'step') gait(p, bg.ph, false, r.t)
      else if (bg.stage === 'eat') eat(p, r.t)
      else groom(p, r.t)
      if (bg.stage === 'call' || bg.stage === 'greet') meowUp(p, bg.meowT / MEOW_UP)
    } else if (r.doing === 'walk' || r.doing === 'trot') gait(p, r.ph, r.doing === 'trot', r.t)
    else if (r.doing === 'wait') stand(p, lookYaw(r.lookAt), r.t)
    else if (r.stop?.kind === 'sniff') sniff(p, r.t)
    else if (r.stop?.kind === 'groom') groom(p, r.t)
    else if (r.stop?.kind === 'sit') sit(p, 0.25 * Math.sin(r.t * 0.5), r.t)
    else stand(p, lookYaw(null), r.t)
    const cur = pose.current
    for (const k of KEYS) cur[k] += (p[k] - cur[k]) * (1 - Math.exp(-dt * (SLOW.has(k) ? 5 : 14)))
    posed(fig, cur)
    const B = fig.bones
    // (item 1204: the top of its head and of its back, the world's, for his hand stroking it (staff/Boss): its crown as it moves its head over
    // the fish, its back between its shoulders)
    if (r.beg) {
      root.updateMatrixWorld(true)
      B.Head.localToWorld(CAT_FEED.head.copy(CROWN_AT))
      B.Body.localToWorld(CAT_FEED.back.copy(BACK_AT))
    }
  })
  return (
    <>
      <primitive object={fig.root}>
        <primitive object={fig.hit} {...handlers} />
        <primitive object={fig.blob}><BlobShadow r={0.17} /></primitive>
      </primitive>
      {fish && <primitive object={fish} />}
    </>
  )
})
