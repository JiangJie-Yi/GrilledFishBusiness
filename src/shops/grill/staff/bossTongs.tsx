import { memo, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { inkModel } from '@/scene/render/inkHull'
import { clearOfHim } from '@/game/staff/tongsWay'
import { ALONG, OWNER_GRILL, tipOver } from '@/shops/grill/bar'
import { Movable } from '@/shops/grill/editor/Movable'

/**
 * (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」) The boss's own tongs (blender/bbqtongs.py): long stainless steel, their tips
 * fine-toothed, their back half black walnut with a copper ferrule, and the walnut rest by his place at the fire they lie on when they're not
 * in his hand. One small picture of three colours for all of it (the steel's two, the walnut's grain, the copper), as the room's plain
 * toon (no new program): an arm a draw, the rest a draw, and their ink.
 *
 * In his hand Boss puts them each frame (holdTongs: where the old plain pair in his model was held, that pair never drawn now), opened and
 * shut by what he's doing (game/staff/tongsBeat); not in it, they lie on the rest (restTongs), shut, their tips up off the table.
 */
export const BBQ_TONGS_URL = import.meta.env.BASE_URL + 'models/bbqTongs.glb'
useGLTF.preload(BBQ_TONGS_URL)

/** the rest turned so the tongs on it lie along the table, their tips away from his notch (ALONG), their grips toward him */
const REST_YAW = Math.atan2(ALONG.x, ALONG.z)
/** the tongs lying on the rest, in its frame (blender/bbqtongs.py's 'onrest' line): where their grip is, and how far their tips are tipped
 * up (radians), their wood's back end on the table and their arms in its groove */
const ON_REST = { at: new THREE.Vector3(0, 0.0116, -0.0621), pitch: (6.23 * Math.PI) / 180 }
const X_AXIS = new THREE.Vector3(1, 0, 0), ONE = new THREE.Vector3(1, 1, 1)
/** how far each arm swings out from as it was modelled (radians): shut (the teeth touching) .. wide; (item 1965) with two in them, so many times that at the most */
const SHUT = -0.011, WIDE = 0.07, WIDER = 1.9

/** (Origin's, after item 1732's first go: 「看起來像拿著夾子卻用手拿串」) what the tongs are to do just now, Roasting's each frame as the owner
 * takes a skewer up off the fire or the board and sets it down: `aim`, their teeth to `at` (the world: where he's to take it by, or where
 * it's to go); `holding`, something in them (carried or being set down), `rod` thick there (the world), shut on it. Item 1829: `up`, what they're
 * at goes this way (the world: a skewer's rod), and lies between their two arms; `piece`, put with what it's held by at `tip` (the world: where
 * their teeth were as it was), goes on with them as they're drawn (holdTongs), whichever of the two is drawn first; `over`, his hand no lower than
 * this over the table's top there (what's on the seasonings' rack under it); `by`, turned in his hand to come at it by so long after he sets out (s). Item 1965: `two` of them in them,
 * opened as wide as that takes, `also` the other one, going on with the first */
export const TONGS_AIM = { aim: false, at: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), over: 0, by: 0.26, holding: false, rod: 0,
  piece: null as THREE.Object3D | null, tip: new THREE.Vector3(), two: false, also: null as THREE.Object3D | null }
/** where the teeth's middle is (the world), and the grip's, as drawn last; `on` while they're in his right hand, to be used; `reach` from grip to
 * teeth; `long`, that in their own frame (his hand's), as their model's made: where its hinge is from the grip, and the teeth on past it. (Item 1829:
 * put down as a number, from where the script builds the hinge before it moves the grip to the origin, it was 4.3 cm short, and he stopped with their
 * teeth 7 cm short of everything, waiting a second each time for them to come to it) */
export const TONGS_TIP = { on: false, at: new THREE.Vector3(), grip: new THREE.Vector3(), reach: 0, long: 0 }
/** the teeth's middle on each arm, in its own frame (its origin the hinge; blender/bbqtongs.py: the teeth 0.1755..0.1881 along, the hinge
 * at -0.078: their middle 0.26 from it), at the teeth's edge (the arm's middle 7.1 mm out there, the strip 2.6 mm thick, the teeth 1.9 mm proud) */
const TEETH = { z: 0.26, x: 0.0039 }
const TL = new THREE.Vector3(), TR = new THREE.Vector3()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tongsAim: TONGS_AIM, __tongsTip: TONGS_TIP })

/** where their grip is from the middle of the hand that has them (his model's frame) */
export const TONGS_OFF = new THREE.Vector3(-0.02, 0, 0.02)
/** (item 1732) out to something, their teeth to it, coming down onto it at this angle (radians under level) if his hand can stay this far over the table's
 * top (the world's) */
const DIP = 0.6, HIGH = 0.1
/** his right shoulder (his model's frame): his arm goes out from there */
const SHOULDER = new THREE.Vector3(0.2, 0.6, 0.08)
const UP = new THREE.Vector3(0, 1, 0), HALF_ROUND = new THREE.Quaternion(0, 0, 1, 0)
const AT = new THREE.Vector3(), GRIP = new THREE.Vector3(), OUT = new THREE.Vector3(), FROM = new THREE.Vector3(), TO = new THREE.Quaternion(), TURN = new THREE.Matrix4()
/** (item 1829) his tongs turned in his hand toward `to`, so much of what's left: half round about their own length they're the same, so never rolled that far */
export function turnTongs(q: THREE.Quaternion, to: THREE.Quaternion, k: number) {
  if (OUT.set(0, 1, 0).applyQuaternion(to).dot(FROM.set(0, 1, 0).applyQuaternion(q)) < 0) q.multiply(HALF_ROUND)
  q.slerp(to, k)
}
/**
 * (item 1829) Where the middle of his right hand is (into `hand`: `own`'s frame, his model's) for their teeth to be right on what they're aimed at (TONGS_AIM),
 * out from his shoulder to it and `wind` further round it; `q`, how they're turned in his hand, gone `by` (0..1) of what's left from how he had them to coming
 * at it so, their arms either side of it, however it lies (level whichever way it lay, a skewer brought down to lie went through the both of them). His hand
 * goes round himself, never through (tongsWay's clearOfHim), the tongs turned with it. (Worked out from where the grip was a frame ago and how he stood
 * then, the teeth were up to 5 cm off while he turned)
 */
export function handFor(own: THREE.Object3D, wind: number, q: THREE.Quaternion, by: number, hand: THREE.Vector3) {
  const a = TONGS_AIM.at, len = TONGS_TIP.reach
  own.updateWorldMatrix(true, false)
  own.localToWorld(GRIP.copy(SHOULDER))
  OUT.set(a.x - GRIP.x, 0, a.z - GRIP.z).normalize().applyAxisAngle(UP, wind)
  const dy = Math.min(len * 0.95, Math.max(len * Math.sin(DIP), OWNER_GRILL.top + Math.max(HIGH, TONGS_AIM.over) - a.y))
  GRIP.copy(a).addScaledVector(OUT, -Math.sqrt(Math.max(0, len * len - dy * dy))).setY(a.y + dy)
  own.worldToLocal(AT.copy(a)); own.worldToLocal(GRIP)
  FROM.copy(TONGS_AIM.up).transformDirection(TURN.copy(own.matrixWorld).invert())
  turnTongs(q, TO.setFromRotationMatrix(TURN.lookAt(AT, GRIP, FROM)), by)
  AT.sub(TONGS_OFF)
  hand.set(0, 0, -TONGS_TIP.long).applyQuaternion(q).add(AT)
  FROM.subVectors(AT, hand).normalize()
  clearOfHim(hand, AT)
  q.premultiply(TO.setFromUnitVectors(FROM, OUT.subVectors(AT, hand).normalize()))
  return hand
}

/** the tongs as drawn: set by the rest's component as it's made */
const NOW = {
  tongs: null as THREE.Object3D | null, armL: null as THREE.Object3D | null, armR: null as THREE.Object3D | null,
  /** where they lie on the rest, in its group's frame */
  onRest: new THREE.Matrix4(),
  held: false,
}
const M = new THREE.Matrix4(), INV = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), WAS = new THREE.Vector3()

function setOpen(k: number) {
  const g = SHUT + (WIDE - SHUT) * Math.min(TONGS_AIM.two ? WIDER : 1, Math.max(0, k))
  if (NOW.armL) NOW.armL.rotation.y = -g
  if (NOW.armR) NOW.armR.rotation.y = g
}

/** in his hand this frame: `local` where the old pair was held in `parent`'s frame (his model's), `open` 0 shut .. 1 wide; `able`, in his right hand,
 * to be used (not while his left has them) */
export function holdTongs(parent: THREE.Object3D, local: THREE.Matrix4, open: number, able = true) {
  const t = NOW.tongs
  if (!t?.parent) return
  parent.updateWorldMatrix(true, false)
  t.parent.updateWorldMatrix(true, false)
  t.matrix.copy(INV.copy(t.parent.matrixWorld).invert()).multiply(M.multiplyMatrices(parent.matrixWorld, local))
  t.matrixWorldNeedsUpdate = true
  NOW.held = true
  setOpen(open)
  // (where the teeth are now, for what's carried in them)
  t.updateMatrixWorld(true)
  if (NOW.armL && NOW.armR) {
    NOW.armL.localToWorld(TL.set(-TEETH.x, 0, TEETH.z)); NOW.armR.localToWorld(TR.set(TEETH.x, 0, TEETH.z))
    TONGS_TIP.at.copy(TL).add(TR).multiplyScalar(0.5)
    t.getWorldPosition(TONGS_TIP.grip)
    TONGS_TIP.reach = TONGS_TIP.at.distanceTo(TONGS_TIP.grip) / LONG.now
    TONGS_TIP.on = able
    // (what's in them gone on with them)
    const held = able && TONGS_AIM.holding ? TONGS_AIM.piece : null
    if (held?.parent) {
      held.position.add(held.parent.worldToLocal(P.copy(TONGS_TIP.at))).sub(held.parent.worldToLocal(WAS.copy(TONGS_AIM.tip)))
      TONGS_AIM.also?.position.add(P).sub(WAS)
      TONGS_AIM.tip.copy(TONGS_TIP.at)
    }
  }
}

/** (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」) how much longer than on their rest they're held out, by their very end, to what's past where his arm and his body get him: a griller's
 * long tongs; `now` just now, eased. The fire's as deep as he's tall. (Item 1965: 2.8 at the most left them 27 to 40 cm short of the three places across the fire from him: a second waited there
 * each time for his teeth to come to it, and off it went without them, a metre and more in the one frame. 1.45 m has them at the furthest) */
const LONG = { most: 3.9, rate: 9, now: 1 }
const TO_AT = new THREE.Vector3(), TO_WAY = new THREE.Vector3(), TO_WAS = new THREE.Vector3(), TO_Q = new THREE.Quaternion()
/** them in his hand at `pos`, turned `q` (his model's frame, `own`): their teeth right on what they're aimed at, or as near it as they go; not after anything (`at`), as long as they are; into `out` */
export function tongsTo(own: THREE.Object3D, pos: THREE.Vector3, q: THREE.Quaternion, dt: number, at: boolean, out: THREE.Matrix4) {
  const k = 1 - Math.exp(-LONG.rate * dt)
  if (!at) { LONG.now += (1 - LONG.now) * k; return out.compose(pos, q, TO_WAS.set(1, 1, LONG.now)) }
  own.updateWorldMatrix(true, false)
  own.worldToLocal(TO_AT.copy(TONGS_AIM.at)).sub(pos)
  const far = TO_AT.length(), want = Math.min(LONG.most, Math.max(1, far / (TONGS_TIP.long || 1)))
  LONG.now += (want - LONG.now) * k
  // (turned to it only as he comes to it: from how he has them)
  if (far > 1e-4) q.premultiply(TO_Q.setFromUnitVectors(TO_WAS.set(0, 0, 1).applyQuaternion(q), TO_WAY.copy(TO_AT).divideScalar(far)).slerp(NO_ROLL, 1 - Math.min(1, Math.max(0, (LONG.most * TONGS_TIP.long * 1.6 - far) / (0.3 * TONGS_TIP.long)))))
  return out.compose(pos, q, TO_WAS.set(1, 1, LONG.now))
}
const NO_ROLL = new THREE.Quaternion()

/** how open (0 shut .. 1 wide) for their teeth to close on something `w` thick (the world): each arm turned out till its teeth's edge is
 * half of it out from their middle (at their size as drawn) */
export function openOn(w: number) {
  const t = NOW.tongs
  if (!t) return 0
  t.matrixWorld.decompose(P, Q, S)
  const g = (w / 2 / (S.x || 1) - TEETH.x) / TEETH.z
  return Math.min(TONGS_AIM.two ? WIDER : 1, Math.max(0, (g - SHUT) / (WIDE - SHUT)))
}

/** (item 1843) how they lie on their rest just now, in `own`'s frame (his model's): where their grip is (`at`) and how they're turned (`q`); false, no rest */
export function lieAt(own: THREE.Object3D, at: THREE.Vector3, q: THREE.Quaternion) {
  const rest = NOW.tongs?.parent
  if (!rest) return false
  own.updateWorldMatrix(true, false)
  rest.updateWorldMatrix(true, false)
  M.copy(own.matrixWorld).invert().multiply(rest.matrixWorld).multiply(NOW.onRest).decompose(at, q, S)
  return true
}
/** (item 1843) his right hand has them, or is out at their rest with them or for them (Boss's, each frame): nothing else for it till they're down. `move`, `t`,
 * which of the two it's at there and how far into it (game/staff/tongsRest: the probes') */
export const TONGS_HAND = { busy: false, move: null as 'up' | 'down' | null, t: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tongsHand: TONGS_HAND })

/** put down: on their rest, shut */
export function restTongs() {
  const t = NOW.tongs
  if (!t || !NOW.held) return
  t.matrix.copy(NOW.onRest)
  t.matrixWorldNeedsUpdate = true
  NOW.held = false
  TONGS_TIP.on = false
  setOpen(0)
}

/** the rest by his place at the fire, and the tongs (lying on it till he takes them up) */
export const BossTongs = memo(function BossTongs({ lang }: { lang: Lang }) {
  const gltf = useGLTF(BBQ_TONGS_URL)
  const scene = useThree((s) => s.scene)
  const { rest, tongs, armL, armR, onRest } = useMemo(() => {
    const src = gltf.scene
    const map = (src.getObjectByName('BbqTongsRest') as THREE.Mesh).material as THREE.MeshStandardMaterial
    const mat = new THREE.MeshToonMaterial({ map: map.map })
    mat.name = 'BbqTongs'
    const rest = (src.getObjectByName('BbqTongsRest') as THREE.Mesh).clone()
    rest.position.set(0, 0, 0)
    rest.material = mat
    const tongs = new THREE.Group()
    tongs.name = 'boss-bbq-tongs'
    const arms = ['BbqTongsArmL', 'BbqTongsArmR'].map((n) => {
      const a = (src.getObjectByName(n) as THREE.Mesh).clone()
      a.material = mat
      tongs.add(a)
      return a
    })
    // (where they lie on it, in its frame: bbqtongs.py works it out and prints it (its empties aren't exported))
    const onRest = new THREE.Matrix4().compose(ON_REST.at, new THREE.Quaternion().setFromAxisAngle(X_AXIS, -ON_REST.pitch), ONE)
    for (const m of [rest, ...arms]) { m.castShadow = false; m.receiveShadow = true }
    inkModel(rest, undefined, { width: 0.0012, weld: true })
    inkModel(tongs, undefined, { width: 0.0009, weld: true })
    tongs.matrixAutoUpdate = false
    tongs.matrix.copy(onRest)
    return { rest, tongs, armL: arms[0], armR: arms[1], onRest }
  }, [gltf])
  useEffect(() => {
    NOW.tongs = tongs; NOW.armL = armL; NOW.armR = armR; NOW.onRest.copy(onRest); NOW.held = true
    TONGS_TIP.long = armL.position.z + TEETH.z
    restTongs()
    return () => { if (NOW.tongs === tongs) NOW.tongs = NOW.armL = NOW.armR = null }
  }, [tongs, armL, armR, onRest])
  // (the rest and the tongs at his size: their model in his model's units, as big in the world as the pair in his hand)
  const sized = useRef<THREE.Group>(null)
  const scaled = useRef(false)
  useFrame(() => {
    if (scaled.current || !sized.current?.parent) return
    const his = scene.getObjectByName('BossTongs')?.parent
    if (!his) return
    his.updateWorldMatrix(true, false); sized.current.parent.updateWorldMatrix(true, false)
    his.matrixWorld.decompose(P, Q, S)
    const k = S.x
    sized.current.parent.matrixWorld.decompose(P, Q, S)
    sized.current.scale.setScalar(k / S.x)
    scaled.current = true
  })
  const words = { title: tl(lang, '夾架', 'トングレスト', 'Tongs rest'),
    hint: tl(lang, '老闆的燒烤夾：不鏽鋼夾身、黑胡桃木柄、銅箍；不用時放在這裡', '店主のトング：ステンレスにウォルナットの柄と銅の口金、使わない時はここに', "The owner's grill tongs: steel, walnut and copper; they rest here when he's not using them") }
  return (
    <Movable id="tongsrest" label="夾架">
      <group ref={sized} name="tongsrest" rotation-y={REST_YAW} {...tipOver(words.title, words.hint)}>
        <primitive object={rest} />
        <primitive object={tongs} />
      </group>
    </Movable>
  )
}, (a, b) => a.lang === b.lang)
