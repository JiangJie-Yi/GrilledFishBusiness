import { memo, useEffect, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { cordBack, cordSwing, HOOD_DUTY, hoodByHand, PULL_D } from '@/game/kitchen/hoodDuty'
import { keep } from '@/game/system/hotKeep'
import { AIR } from '@/game/world/air'
import { NO_RAY } from '@/scene/interact/pickable'
import { setTip } from '@/scene/interact/hoverTip'
import { inkTogether } from '@/scene/render/inkHull'
import { ALONG, LAY, tipOver } from '@/shops/grill/bar'
import { GLOW } from '@/shops/grill/dining/shrine'
import { getEdit } from '@/shops/grill/edit'
import { hoodSays, saysKey, switchHood } from './hearthLamp'

/**
 * The hood's pull cord (item 1836, the owner's, 2026-12-22: 「每當營業的時候，老闆會自己去開抽油煙機。」): the hood's rim is out of his reach from his
 * place at the fire, so its switch hangs by him, as a workshop's ceiling pull switch does (天井プルスイッチ): a round ivory one on the room's top,
 * its wires in the ceiling, a cotton cord down from it to a turned wooden bead a little over his head's height, forward and to his right: clear
 * of his head and of the hood, between the bottles and the charcoal's basket as the grill's view has it; a red pilot lamp in its foot, as an
 * extractor fan's pull switch has its neon, lit while the hood runs. He draws it down each time the
 * shop opens and once more as the night's over (game/kitchen/hoodDuty; staff/Boss, his palm at it: HOOD_CORD); the player can too (clicked,
 * its bead or the end of its cord: drawn down and sprung back as the stock room's lamp's is), as well as clicking the hood itself.
 * In the kitchen's frame, as the hood is (decor/hearthLamp: its origin over the fire's middle, y 0 the cook table's top; world units).
 */
/** where it hangs, and the room's top there (2 mm under where the pendants' cords start, as the duct's plate is) */
const AT = new THREE.Vector3().addScaledVector(LAY, 1.4).addScaledVector(ALONG, 0.6).setY(2.508)
/** the switch's height, its cord's length to its bead's top, and how far down from the switch his palm takes it: the bead's middle, in his
 * mitten (1.13 over the cook table's top, his head's top at 0.99: up on his toes for it) */
const BOX_H = 0.038, GRIP_L = AT.y - BOX_H - 1.13, CORD_L = GRIP_L - 0.033
const lathe = (pts: [number, number][], n: number) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n)
/** the switch, its foot at 0; the bead, a turned acorn, its top at 0; the cord a unit long, its middle at 0 (drawn as long as it is). Their
 * profiles from the foot up, so their faces are out; no fans to a middle point */
const BOX = lathe([[0.005, 0], [0.012, 0.001], [0.0135, 0.01], [0.034, 0.013], [0.048, 0.022], [0.051, 0.034], [0.051, BOX_H]], 16)
const BEAD = lathe([[0.002, -0.066], [0.012, -0.063], [0.022, -0.049], [0.0245, -0.034], [0.018, -0.014], [0.009, -0.004], [0.0045, 0]], 10)
const CORD = new THREE.CylinderGeometry(0.0042, 0.0042, 1, 6, 1, true)
/** the pilot lamp: a small dome let into the switch's foot (22 mm across, a panel's pilot lamp), on the side of it the room and the grill's
 * view see it from; its middle, where its glow is */
const LAMP_AT = new THREE.Vector3().addScaledVector(LAY, 0.0285).setY(-0.001)
const LAMP = lathe([[0.002, -0.0065], [0.0075, -0.0045], [0.0108, 0.002], [0.0108, 0.018]], 10).translate(LAMP_AT.x, 0, LAMP_AT.z)
const IVORY = new THREE.MeshToonMaterial({ color: '#f1ebdc' })
const COTTON = new THREE.MeshToonMaterial({ color: '#efe6d0' })
const WOOD = new THREE.MeshToonMaterial({ color: '#a4652f' })
/** the lamp's red glass, dark till it's lit; its glow (the hood's mouth's program); how bright each is, lit */
const RED = new THREE.MeshToonMaterial({ color: '#8a2416', emissive: '#ff4326', emissiveIntensity: 0 })
const RED_GLOW = new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ff4a2c', opacity: 0 })
const LIT = { glass: 1.9, glow: 0.75, wide: 0.1 }
/** the shop's ink line round each (what can be clicked has one: the owner's, 2026-12-22) */
const inkOf = (...g: THREE.BufferGeometry[]) => inkTogether(g.map((x) => new THREE.Mesh(x)), { width: 0.0035, weld: true })!
const BOX_INK = inkOf(BOX, LAMP), BEAD_INK = inkOf(BEAD), CORD_INK = inkOf(CORD)
const INKED = { inked: true }
/** what the pointer finds of it: the bead and the end of its cord, a little larger than they're drawn (not the whole cord: it hangs before
 * the bar and the customers in the grill's view) */
const HIT = new THREE.BoxGeometry(0.075, 0.27, 0.075)
const HIT_MAT = new THREE.MeshBasicMaterial()
const TITLE = '抽油煙機的拉繩'
/** the player's own pull: how far it's drawn down (a tug of the wrist: a share of his), how long that takes and how long it's held (s) */
const TUG = 0.6, TUG_DOWN = 0.1, TUG_HOLD = 0.05
/** how long it swings on after it's let go (s; cordSwing's died away by then) */
const SWING_FOR = 7

/** the cord as he takes it (staff/Boss): what marks where his palm goes for it as it hangs (null: not up); in his hand, and his palm's
 * place in the world */
export const HOOD_CORD = keep(import.meta.hot, 'HOOD_CORD', { mark: null as THREE.Object3D | null, held: false, hand: new THREE.Vector3() })
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __hoodCord: HOOD_CORD })
const V = new THREE.Vector3()

function HoodCordImpl() {
  const hang = useRef<THREE.Group>(null)
  const cord = useRef<THREE.Mesh>(null)
  const bead = useRef<THREE.Mesh>(null)
  const mark = useRef<THREE.Object3D>(null)
  const glow = useRef<THREE.Sprite>(null)
  /** how lit the pilot lamp is (0..1) */
  const lit = useRef(-1)
  /** the player's pull under way: its time, whether the switch has clicked yet */
  const pull = useRef<{ t: number; clicked: boolean } | null>(null)
  /** let go: since when (s), how far down and how far aside (its turns about x and z) it was then */
  const free = useRef({ t: SWING_FOR, d: 0, rx: 0, rz: 0 })
  /** as it was last put (its draw, its turns, its bead's size): set again only as any of them changes */
  const put = useRef({ d: -1, rx: 0, rz: 0, k: 0 })
  const last = useRef(0)
  const over = useRef(false)
  const said = useRef(-1)
  useEffect(() => { HOOD_CORD.mark = mark.current; return () => { HOOD_CORD.mark = null; HOOD_CORD.held = false } }, [])
  useFrame(({ clock }) => {
    const T = clock.elapsedTime, dt = Math.min(Math.max(0, T - last.current), 0.1)
    last.current = T
    // (its pilot lamp up as the hood's switched on, in a blink, and out a little slower)
    const want = AIR.hood ? 1 : 0
    if (lit.current !== want) {
      const n = lit.current < 0 ? want : lit.current + (want - lit.current) * Math.min(1, dt * (want ? 26 : 11)), v = Math.abs(n - want) < 0.01 ? want : n
      lit.current = v
      RED.emissiveIntensity = LIT.glass * v
      RED_GLOW.opacity = LIT.glow * v
      if (glow.current) glow.current.visible = v > 0
    }
    const g = hang.current, c = cord.current, b = bead.current
    if (!g?.parent || !c || !b) return
    const f = free.current, p = pull.current
    let d = 0, rx = 0, rz = 0
    if (HOOD_CORD.held) {
      // (in his hand: from the switch's foot straight to his palm)
      pull.current = null
      g.parent.worldToLocal(V.copy(HOOD_CORD.hand)).sub(g.position)
      const len = V.length() || 1
      d = len - GRIP_L
      rz = Math.asin(V.x / len)
      rx = Math.asin(Math.max(-1, Math.min(1, -V.z / len / Math.cos(rz))))
      f.t = 0; f.d = d; f.rx = rx; f.rz = rz
    } else if (p) {
      p.t += dt
      d = TUG * PULL_D * Math.min(1, p.t / TUG_DOWN) ** 2
      if (!p.clicked && p.t >= TUG_DOWN) {
        p.clicked = true
        switchHood()
        hoodByHand(HOOD_DUTY)
      }
      if (p.t >= TUG_DOWN + TUG_HOLD) { pull.current = null; f.t = 0; f.d = d; f.rx = 0; f.rz = 0 }
    } else if (f.t < SWING_FOR) {
      // (sprung back up a little past where it hangs, swinging on from where it was let go)
      f.t += dt
      const e = Math.exp(-f.t * 0.9) * Math.cos((2 * Math.PI * f.t) / 1.5), a = f.t < SWING_FOR ? cordSwing(f.t) : 0
      d = f.d * cordBack(f.t)
      if (f.t < SWING_FOR) { rx = f.rx * e + a; rz = f.rz * e + a * 0.35 }
    }
    const u = put.current, k = over.current ? 1.22 : 1
    if (d !== u.d || rx !== u.rx || rz !== u.rz || k !== u.k) {
      u.d = d; u.rx = rx; u.rz = rz; u.k = k
      g.rotation.set(rx, 0, rz)
      c.scale.y = CORD_L + d
      c.position.y = -(CORD_L + d) / 2
      b.position.y = -(CORD_L + d)
      b.scale.setScalar(k)
    }
    // (the tag, the pointer over it: said again as the switch or the air's word changes, as the hood's own is)
    if (over.current && saysKey() !== said.current) { said.current = saysKey(); setTip({ title: TITLE, hint: hoodSays() }) }
  })
  const onClick = (ev: ThreeEvent<MouseEvent>) => {
    if (getEdit().on) return
    ev.stopPropagation()
    if (!pull.current && !HOOD_CORD.held) pull.current = { t: 0, clicked: false }
  }
  const onPointerOver = (ev: ThreeEvent<PointerEvent>) => {
    if (getEdit().on) return
    over.current = true
    said.current = saysKey()
    tipOver(TITLE, hoodSays()).onPointerOver(ev)
  }
  const onPointerOut = (ev: ThreeEvent<PointerEvent>) => {
    if (!over.current) return
    over.current = false
    tipOver(TITLE, '').onPointerOut(ev)
  }
  return (
    <group position={AT}>
      {/* the switch on the room's top */}
      <mesh name="hoodcord-switch" geometry={BOX} material={IVORY} position-y={-BOX_H} raycast={NO_RAY} userData={INKED}>
        <mesh geometry={BOX_INK.geometry} material={BOX_INK.material} raycast={NO_RAY} userData={INKED} />
        <mesh name="hoodcord-lamp" geometry={LAMP} material={RED} raycast={NO_RAY} userData={INKED} />
        <sprite ref={glow} name="hoodcord-glow" scale={LIT.wide} position={LAMP_AT} material={RED_GLOW} raycast={NO_RAY} />
      </mesh>
      {/* what hangs from it, swinging about the switch's foot */}
      <group ref={hang} name="hoodcord-hang" position-y={-BOX_H} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
        <mesh ref={cord} name="hoodcord-line" geometry={CORD} material={COTTON} raycast={NO_RAY} userData={INKED}>
          <mesh geometry={CORD_INK.geometry} material={CORD_INK.material} raycast={NO_RAY} userData={INKED} />
        </mesh>
        <mesh ref={bead} name="hoodcord-bead" geometry={BEAD} material={WOOD} raycast={NO_RAY} userData={INKED}>
          <mesh geometry={BEAD_INK.geometry} material={BEAD_INK.material} raycast={NO_RAY} userData={INKED} />
        </mesh>
        {/* (unseen: the pointer's rays don't mind it) */}
        <mesh name="hoodcord-hit" visible={false} geometry={HIT} material={HIT_MAT} position-y={-CORD_L + 0.05} />
      </group>
      {/* (where his palm goes for it, as it hangs) */}
      <object3D ref={mark} position-y={-BOX_H - GRIP_L} />
    </group>
  )
}
/** (drawn again only as its own props change: none) */
export const HoodCord = memo(HoodCordImpl)
