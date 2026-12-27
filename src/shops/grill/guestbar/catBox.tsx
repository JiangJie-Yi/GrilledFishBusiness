// The cardboard box (item 1786, in the yard among the cardboard to be collected since item 2011; the owner's 「cardboard_box__psx_style.glb，幫我放門口旁，偶爾小貓會進去玩耍。」): his model
// made again low (blender/cardboardbox.py → cardboardBox.glb: 76 triangles, its four flaps each its own to swing about its hinge, its
// picture painted again in the room's flat colours), on the gravel to the right of the steps before the door's bamboo, its flaps open: the
// front one hung down over its front, the back one stood up, the ends out. A stray kitten now and then plays in it (game/world/catBox has
// when and how; guestbar/strayCat walks it through it): it hops in and the box squashes down and rocks, its flaps shaken; it pats the front
// flap out from inside; it rolls about and the box rocks side to side; each settling on its spring (rocked on whichever bottom edge it
// leans to, that edge staying where it is). In the room's toon material, its ink round it. The pointer over it says what it is (with a
// kitten in it, that, and that a click has it look out); a click pokes it: it rocks a little, and a kitten in it looks out at you.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { BOX, KICK, SWAY, springStep, within, type Eave, type Spring } from '@/game/world/catBox'
import { inkModel } from '@/scene/render/inkHull'
import { setTip } from '@/scene/interact/hoverTip'
import { lensOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'

const URL = import.meta.env.BASE_URL + 'models/cardboardBox.glb'
useGLTF.preload(URL)

/**
 * The box as the cat finds it (strayCat): its frame as it stands (`base`: its foot's middle, x along it, z out of its front, y up; the
 * editor's moving it moves it) and as it's swinging (`sway`: rocked and squashed, what's in it going with it); the eave over the door
 * (the street's frame: guestbar/floors), whether a kitten's at it (from coming off the front's line to going back onto it) and in it, when
 * one was last (the game's minutes); what the kitten's done to it since the box last took it up (each a push to its springs, rad/s: rocked
 * about its x (+ its top out toward its front) and about its z (+ its +x end up), squashed, its flaps shaken, its front flap swung out); when
 * the player last poked it with one in it (performance.now(), ms)
 */
export const CAT_BOX = keep(import.meta.hot, 'CAT_BOX', {
  base: null as THREE.Object3D | null, sway: null as THREE.Object3D | null, eave: null as Eave | null, cat: false, inside: false, last: -1e9,
  kick: { rockX: 0, rockZ: 0, squash: 0, flaps: 0, front: 0 }, poke: -1e9,
})

/** the model's material as the room's toon one (its picture kept), for as long as the page is open */
let TOON: THREE.MeshToonMaterial | null = null
function toon(made: THREE.Material) {
  const m = made as THREE.MeshStandardMaterial
  TOON ??= Object.assign(new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color }), { name: 'Cardboard' })
  return TOON
}

const NAME = '紙箱'
const IDLE = '後院的空紙箱，貓偶爾會鑽進來玩'
const WITH_CAT = '小貓在紙箱裡玩｜點一下，牠會探出頭來看你'

/** its flaps (blender/cardboardbox.py's), and which way about its hinge each opens further (its axis: x the front's and the back's, z the
 * ends'): the front one hung down, toward its wall; the back one stood up, back; the ends out */
const FLAPS = [
  { name: 'BoxFlapFront', axis: 'x', k: 1 }, { name: 'BoxFlapBack', axis: 'x', k: -1 },
  { name: 'BoxFlapLeft', axis: 'z', k: 1 }, { name: 'BoxFlapRight', axis: 'z', k: -1 },
] as const
/** how far (radians) each flap may swing from where it rests: the front one only a little toward its wall (it hangs 20° out from it), well
 * out; the rest either way */
const FLAP_RANGE: Record<string, readonly [number, number]> = { BoxFlapFront: [-0.6, 0.25], BoxFlapBack: [-0.35, 0.35], BoxFlapLeft: [-0.35, 0.35],
  BoxFlapRight: [-0.4, 0.4] }

export function CatBox({ eave }: { eave: Eave }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { model, flaps } = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = toon(m.material as THREE.Material)
      // (its body's shadow on the gravel; the flaps' too thin to tell)
      m.castShadow = m.name === 'BoxBody'
      m.receiveShadow = true
    })
    inkModel(r, () => false, { width: 0.0012, weld: true })
    const flaps = FLAPS.map((f) => {
      const o = r.getObjectByName(f.name) ?? null
      return o && { ...f, o, rest: o.rotation[f.axis], s: { a: 0, v: 0 } as Spring }
    }).filter((f) => !!f)
    return { model: r, flaps }
  }, [gltf])
  const base = useRef<THREE.Group>(null)
  const rock = useRef<THREE.Group>(null)
  const sp = useRef({ x: { a: 0, v: 0 } as Spring, z: { a: 0, v: 0 } as Spring, squash: { a: 0, v: 0 } as Spring, still: true,
    pivot: new THREE.Vector3(), turned: new THREE.Vector3() })
  useEffect(() => {
    CAT_BOX.base = base.current; CAT_BOX.sway = rock.current; CAT_BOX.eave = eave
    return () => { CAT_BOX.base = null; CAT_BOX.sway = null; CAT_BOX.eave = null }
  }, [eave])
  const shown = useRef<boolean | null>(null)
  const handlers = useMemo(() => {
    const tell = () => {
      if (getEdit().on) return
      const cat = CAT_BOX.inside
      if (cat === shown.current) return
      shown.current = cat
      setTip({ title: NAME, hint: cat ? WITH_CAT : IDLE })
    }
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => { lensOver.onPointerOver(e); shown.current = null; tell() },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); tell() },
      onPointerOut: (e: ThreeEvent<PointerEvent>) => { lensOver.onPointerOut(e); shown.current = null; setTip(null) },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (getEdit().on) return
        // (a poke: it rocks a little, the end poked pressed down and the other up, its flaps shaken; a kitten in it looks out at who poked it)
        const k = CAT_BOX.kick, side = model.worldToLocal(sp.current.turned.copy(e.point)).x < 0 ? 1 : -1
        k.rockZ += KICK.poke.rock * side; k.flaps += KICK.poke.flaps
        if (CAT_BOX.inside) CAT_BOX.poke = performance.now()
      },
    }
  }, [model])
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05), s = sp.current, k = CAT_BOX.kick
    const kicked = k.rockX !== 0 || k.rockZ !== 0 || k.squash !== 0 || k.flaps !== 0 || k.front !== 0
    // (nothing done to it and all of it at rest: nothing to do)
    if (!kicked && s.still) return
    s.x.v += k.rockX; s.z.v += k.rockZ; s.squash.v += k.squash
    for (const f of flaps) {
      // (each flap shaken its own way: the left and the back the other way from the rest, the front one out with a paw or a hop over it)
      const sign = f.name === 'BoxFlapLeft' || f.name === 'BoxFlapBack' ? -1 : 1
      f.s.v += k.flaps * sign * (f.name === 'BoxFlapFront' ? 0.6 : 1) - (f.name === 'BoxFlapFront' ? k.front : 0)
    }
    k.rockX = 0; k.rockZ = 0; k.squash = 0; k.flaps = 0; k.front = 0
    springStep(s.x, dt, SWAY.rock.w, SWAY.rock.zeta); springStep(s.z, dt, SWAY.rock.w, SWAY.rock.zeta)
    springStep(s.squash, dt, SWAY.squash.w, SWAY.squash.zeta)
    s.x.a = within(s.x.a, SWAY.rock.most); s.z.a = within(s.z.a, SWAY.rock.most); s.squash.a = within(s.squash.a, SWAY.squash.most)
    let moving = Math.abs(s.x.a) + Math.abs(s.x.v) + Math.abs(s.z.a) + Math.abs(s.z.v) + Math.abs(s.squash.a) + Math.abs(s.squash.v) > 1e-4
    for (const f of flaps) {
      springStep(f.s, dt, SWAY.flap.w, SWAY.flap.zeta)
      const [lo, hi] = FLAP_RANGE[f.name]
      // (stopped at the end of its swing, its speed gone)
      if (f.s.a < lo || f.s.a > hi) { f.s.a = Math.max(lo, Math.min(hi, f.s.a)); f.s.v *= -0.3 }
      f.o.rotation[f.axis] = f.rest + f.k * f.s.a
      moving ||= Math.abs(f.s.a) + Math.abs(f.s.v) > 1e-4
    }
    // (rocked on its bottom edges on the sides it leans to: that corner stays where it is on the ground; squashed down about its foot)
    const g = rock.current
    if (g) {
      const a = s.x.a, b = s.z.a
      g.rotation.set(a, 0, b)
      s.pivot.set(b > 0 ? -BOX.L / 2 : BOX.L / 2, 0, a > 0 ? BOX.D / 2 : -BOX.D / 2)
      g.position.copy(s.pivot).sub(s.turned.copy(s.pivot).applyEuler(g.rotation))
    }
    const q = s.squash.a
    model.scale.set(1 + q / 2, 1 - q, 1 + q / 2)
    s.still = !moving
    if (!moving) {
      for (const f of flaps) { f.s.a = f.s.v = 0; f.o.rotation[f.axis] = f.rest }
      s.x.a = s.x.v = s.z.a = s.z.v = s.squash.a = s.squash.v = 0
      if (g) { g.rotation.set(0, 0, 0); g.position.set(0, 0, 0) }
      model.scale.set(1, 1, 1)
    }
  })
  return (
    <group ref={base} name="look-catbox">
      <group ref={rock}>
        <primitive object={model} {...handlers} />
      </group>
    </group>
  )
}
