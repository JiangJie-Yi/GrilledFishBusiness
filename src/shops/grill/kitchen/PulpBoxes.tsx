import { memo, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { tick } from '@/scene/kit/speed'
import { warmLater } from '@/scene/render/Prewarm'
import { nameOver, PULP_PACK, TAKEOUT } from '@/shops/grill/bar'
import { pulpBoxSound } from '@/shops/grill/sounds/pulpSound'
import { PULP_SAYS, PULP_TIERS } from '@/game/guests/takeoutPack'
import type { TakeoutOrder } from '@/game/guests/takeout'
import { SERVE_TOP } from './SakeStation'

/**
 * The takeaways' pulp clamshells on the serving counter (item 1780, the owner's 「做為不同種類便當的樣式，比方說玉子燒、小菜類..」「一樣要
 * 需要減面重新拓譜」: his Compostable Burger Box made again low by blender/pulpbox.py, 232 triangles, its colour and relief baked): a takeaway's
 * dish from the stove, the fryer or the board packed in one of its own (game/guests/takeoutPack), the grilled food in the cedar box beside it
 * (roasting/takeout). On the counter's left of the cedar box (its own frame: the bowls' pass further left, the sake station on the right),
 * stacked as they wait, PULP_TIERS high at most; those over one taken away come down onto it. One being packed by the third cook
 * (GuestBar3D's `pulpPack`, PULP_PACK): set down open, the dish laid in, the lid swung down onto it and its tab pressed in with a click.
 * Gone (into the order's kraft bag with its cedar box) as a server takes the order out. Named when pointed at.
 * Each shown box two draws and their ink two; the dish only while the lid's up.
 */
const URL = import.meta.env.BASE_URL + 'models/pulpbox.glb'
const FOOD_URL = import.meta.env.BASE_URL + 'models/stoveFood.glb'
useGLTF.preload(URL)
/** its size in the bar's units (its model's metres): a little smaller than its 15 cm, about the size of a dish's plate at the counter */
export const PULP_SCALE = 0.96
/** where the bottom box's foot stands (the counter's frame): left of the cedar box (its rice end's on its right, toward the sake station),
 * clear of the soup bowls' row at the counter's left end; a little toward the front, in the servers' reach */
export const PULP_AT = new THREE.Vector3(-0.152, SERVE_TOP, 0.02)
/** where the third cook stands to pack one: before it, facing in (-z), as at the bowls' pass and the sake station */
export const PULP_STAND = new THREE.Vector3(-0.152, 0, 0.47)
/** a box's height over the one under it (its lid's top, 8 cm in the model, and a millimetre: no face on another) */
const PITCH = 0.081
/** how wide open the lid stands as the box is set down (rad about its hinge: -1.9, back past upright) */
const OPEN = -1.9
/** the packing's beats (s): the open box set down from his hands; the dish laid in from his right hand; his hand to the lid's edge; the lid
 * swung down onto the dish (quicker as it comes: let fall and pushed); its tab pressed in, the box giving under his hand; let go, settling */
const BEAT = { set: 0.42, lay: 1.02, reach: 1.2, shut: 1.58, press: 1.78, done: 2.25 }
export const PULP_PACK_S = BEAT.done
/** each dish as it lies in a box (its own frame: x across, y up, z toward the front; model metres): turned about its upright (`yaw`), laid
 * on its side if it stands (`lay`, about z: the cones), at a size to fit the box's floor (10 cm) under its lid's dome, its middle over the
 * box's */
const IN_BOX: Record<string, { yaw: number; lay?: boolean; size: number }> = {
  Tamagoyaki: { yaw: Math.PI / 4, size: 0.6 },
  Omurice: { yaw: Math.PI / 4, size: 0.55 },
  HandRoll: { yaw: Math.PI / 4, lay: true, size: 0.74 },
  Fries: { yaw: -Math.PI / 4, lay: true, size: 0.66 },
  Tempura: { yaw: 0, size: 0.52 },
  Edamame: { yaw: 0.3, size: 1.1 },
  Hiyayakko: { yaw: 0.2, size: 1.25 },
  Tsukemono: { yaw: -0.2, size: 1.15 },
}
/** the inside's floor over the box's foot (model metres) */
const FLOOR = 0.0036

const ease = { out: (x: number) => 1 - (1 - x) ** 3, inOut: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), in: (x: number) => x * x }
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))

/** the box's material, the shop's toon over its baked colour and relief, made once (the same however often the counter's put in again) */
let boxMat: THREE.MeshToonMaterial | null = null
const toonOf = (src: THREE.MeshStandardMaterial) => {
  if (boxMat) return boxMat
  boxMat = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null, normalMap: src.normalMap ?? null })
  if (src.normalMap) boxMat.normalScale.copy(src.normalScale)
  boxMat.name = 'PulpBox'
  // (shown only once a takeaway's packed, mid-evening: its program linked with the shop's as it loads (CLAUDE.md's rule 7))
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), boxMat)
  w.castShadow = true
  w.receiveShadow = true
  warmLater(w)
  return boxMat
}
/** the dishes' food as it is on the plates (kitchen/Stove's KitchenDishes): the shop's toon, each material once */
const FOOD_MATS = new Map<THREE.Material, THREE.Material>()
const foodToon = (src: THREE.MeshStandardMaterial) => {
  let t = FOOD_MATS.get(src)
  if (!t) {
    t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
    t.name = src.name
    FOOD_MATS.set(src, t)
  }
  return t
}
/** hit by the pointer's ray only while it's drawn (as the cedar boxes': three's ray goes through what's hidden) */
function raycastShown(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]) {
  for (let q: THREE.Object3D | null = this; q; q = q.parent) if (!q.visible) return
  THREE.Mesh.prototype.raycast.call(this, ray, hits)
}
const SAYS = nameOver(PULP_SAYS.title, PULP_SAYS.hint)

type Slot = { g: THREE.Group; lid: THREE.Object3D; id: number; y: number; v: number }
/** (each frame, nothing made: no closures) an order by its number */
function orderOf(id: number) {
  for (const o of TAKEOUT.orders) if (o.id === id) return o
  return undefined
}
/** whether an order's clamshell's on the counter: its tier given (as he begins packing it), its dish in or being packed now, not taken */
function shows(o: TakeoutOrder, packing: number) {
  return !!o.pulp && !o.taken && !o.gone && o.ptier !== undefined && (!!o.pulpIn || packing === o.id)
}
function slotOf(slots: readonly Slot[], id: number) {
  for (const s of slots) if (s.id === id) return s
  return undefined
}
const V = new THREE.Vector3(), W = new THREE.Vector3()

export const PulpBoxes = memo(function PulpBoxes() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const food = useGLTF(FOOD_URL) as unknown as { scene: THREE.Group }
  const root = useRef<THREE.Group>(null)
  const made = useMemo(() => {
    const base = gltf.scene.getObjectByName('dynamic_PulpBox') as THREE.Mesh | undefined
    if (!base) return null
    const mat = toonOf(base.material as THREE.MeshStandardMaterial)
    const slots: Slot[] = Array.from({ length: PULP_TIERS }, () => {
      const b = base.clone(true)
      b.position.set(0, 0, 0)
      b.rotation.set(0, 0, 0)
      b.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.material = mat
        m.castShadow = true
        m.receiveShadow = true
        m.raycast = raycastShown
      })
      const g = new THREE.Group()
      g.scale.setScalar(PULP_SCALE)
      g.visible = false
      g.add(b)
      // (the kitchen's counters' line (0.0008 in the bar's units), round each part)
      inkModel(g, () => false, { width: 0.0008, weld: true })
      return { g, lid: b.getObjectByName('dynamic_PulpLid')!, id: -1, y: 0, v: 0 }
    })
    // (the dish laid in as it's packed: each one's food, the one being packed shown, in the box's own frame)
    const dish = new THREE.Group()
    dish.visible = false
    const foods: { id: string; hold: THREE.Object3D }[] = []
    for (const [id, look] of Object.entries(IN_BOX)) {
      const src = food.scene.getObjectByName(id)
      if (!src) continue
      const f = src.clone(true)
      f.position.set(0, 0, 0)
      f.rotation.set(0, 0, 0)
      // (shaded as the plates' food is (kitchen/Stove): the shadows on it, the same programs)
      f.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = foodToon(m.material as THREE.MeshStandardMaterial); m.receiveShadow = true; m.raycast = () => {} } })
      // (turned and laid as it lies; its middle over the box's middle, on its floor)
      const hold = new THREE.Group()
      if (look.lay) f.rotation.z = -Math.PI / 2
      f.updateMatrix()
      const bb = new THREE.Box3().setFromObject(f)
      f.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2)
      hold.add(f)
      hold.rotation.y = look.yaw
      hold.scale.setScalar(look.size)
      hold.visible = false
      foods.push({ id, hold })
      dish.add(hold)
    }
    inkModel(dish, (m) => (m.material as THREE.Material).name === 'FoodKetchup', { width: 0.0012, weld: true })
    // (in the scene only from the first packing, mid-evening: its food's programs linked now, with the shop's or at once if that's done;
    // the counter's put in once the floor's measured, maybe after the page's compiling)
    warmLater(dish)
    return { slots, dish, foods }
  }, [gltf, food])
  /** (the click and the tap each once a packing) */
  const said = useRef({ id: -1, down: false, shut: false })
  useFrame((_, dt) => {
    const m = made, r = root.current
    if (!m || !r) return
    // (at the game's pace: standing still with it paused)
    const step = Math.min(0.05, tick(dt))
    const pk = PULP_PACK
    // (the boxes to show: each order's with its dish packed in it, and the one being packed; not once a server's taken the order)
    for (const s of m.slots) {
      if (s.id < 0) continue
      const o = orderOf(s.id)
      if (!o || !shows(o, pk.id)) { s.id = -1; s.g.visible = false }
    }
    for (const o of TAKEOUT.orders) {
      if (!shows(o, pk.id) || slotOf(m.slots, o.id)) continue
      const free = slotOf(m.slots, -1)
      if (!free) continue
      free.id = o.id
      free.y = PULP_AT.y + o.ptier! * PITCH * PULP_SCALE
      free.v = 0
    }
    let packing: Slot | null = null
    for (const s of m.slots) {
      if (s.id < 0) continue
      const at = PULP_AT.y + (orderOf(s.id)!.ptier ?? 0) * PITCH * PULP_SCALE
      // (one under it taken away: down onto the next, falling as a light box does, no bounce)
      if (s.y > at) { s.v += 2.5 * step; s.y = Math.max(at, s.y - s.v * step) } else { s.y = at; s.v = 0 }
      s.g.visible = true
      s.g.position.set(PULP_AT.x, s.y, PULP_AT.z)
      s.g.rotation.set(0, 0, 0)
      s.g.scale.setScalar(PULP_SCALE)
      s.lid.rotation.x = 0
      if (pk.id === s.id) packing = s
    }
    m.dish.visible = false
    pk.hands.on = false
    if (!packing) { said.current.id = -1; return }
    // (the one being packed, beat by beat)
    const s = packing, t = pk.t, g = s.g, b = g.children[0]
    if (said.current.id !== s.id) { said.current.id = s.id; said.current.down = false; said.current.shut = false }
    // (set down: carried in his left hand, a hand's breadth up and toward him, eased down; giving a little as it lands)
    const k = ease.out(span(t, 0, BEAT.set))
    g.position.y = s.y + 0.14 * (1 - k)
    g.position.z = PULP_AT.z + 0.07 * (1 - k)
    g.rotation.x = 0.25 * (1 - k)
    const land = t > BEAT.set - 0.04 && t < BEAT.set + 0.1 ? Math.sin(Math.PI * (t - BEAT.set + 0.04) / 0.14) : 0
    // (the tab pressed in: the box giving under his hand, and back, settling)
    const press = t > BEAT.shut && t < BEAT.press ? Math.sin(Math.PI * span(t, BEAT.shut, BEAT.press) * 0.5)
      : t >= BEAT.press ? Math.exp(-7 * (t - BEAT.press)) * Math.cos(16 * (t - BEAT.press)) : 0
    g.scale.set(PULP_SCALE, PULP_SCALE * (1 - 0.04 * land - 0.035 * press), PULP_SCALE)
    // (the lid: open as it's set down and the dish laid in; swung down onto it, quicker as it comes)
    const shut = ease.in(span(t, BEAT.reach, BEAT.shut))
    s.lid.rotation.x = OPEN * (1 - shut)
    if (!said.current.down && t >= BEAT.set - 0.03) {
      said.current.down = true
      pulpBoxSound(g.getWorldPosition(V), 'down')
    }
    if (!said.current.shut && t >= BEAT.shut) {
      said.current.shut = true
      pulpBoxSound(g.getWorldPosition(V), 'shut')
    }
    // (the dish: in his right hand, up and toward him, as the box comes down; then laid in along an arc; drawn till the lid's down over it)
    let hold: THREE.Object3D | null = null
    for (const f of m.foods) { f.hold.visible = f.id === pk.dish; if (f.hold.visible) hold = f.hold }
    if (hold && shut < 0.92) {
      m.dish.visible = true
      if (m.dish.parent !== b) b.add(m.dish)
      const e = ease.inOut(span(t, BEAT.set, BEAT.lay))
      m.dish.position.set(0.075 * (1 - e), FLOOR + 0.13 * (1 - e) + 0.045 * Math.sin(Math.PI * e), 0.14 * (1 - e))
      m.dish.rotation.set(0, 0.6 * (1 - e), 0)
    }
    // (his hands on it, the world's: the left at its side under it as it's carried down, on its rim after; the right with the dish till it's
    // in, then to the lid's front edge as it comes down and on it as the tab's pressed in; let go as it settles)
    if (t < BEAT.done - 0.25) {
      g.updateWorldMatrix(true, true)
      b.localToWorld(pk.hands.left.set(-0.083, t < BEAT.set ? 0.012 : 0.03, 0.03))
      if (t < BEAT.lay) {
        if (hold) m.dish.getWorldPosition(pk.hands.right).y += 0.02
        else b.localToWorld(pk.hands.right.set(0.083, 0.03, 0.03))
      } else {
        // (the lid's front edge, where its tab is: on the lid as it turns)
        s.lid.updateWorldMatrix(true, false)
        s.lid.localToWorld(W.set(0, 0.004, 0.162))
        if (t < BEAT.reach) {
          m.dish.getWorldPosition(V).y += 0.02
          pk.hands.right.copy(V).lerp(W, ease.inOut(span(t, BEAT.lay, BEAT.reach)))
        } else pk.hands.right.copy(W)
        if (t > BEAT.press) pk.hands.right.y += 0.03 * span(t, BEAT.press, BEAT.done - 0.25)
      }
      pk.hands.on = true
    }
  })
  if (!made) return null
  return (
    <group ref={root} name="pulp-boxes" {...SAYS}>
      {made.slots.map((s, i) => <primitive key={i} object={s.g} />)}
    </group>
  )
})
