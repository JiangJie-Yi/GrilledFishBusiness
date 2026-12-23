import { memo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { type PlateKind } from '@/game/service/plateSize'
import { mameGlaze, oribeLong, roundGlaze, slipWide } from '@/shops/grill/kitchen/wareGlazes'
import { DrinkBottle } from '@/shops/grill/dining/bottles'
import { DrinkCup } from '@/shops/grill/dining/cups'
import { cupped } from '@/shops/grill/dining/drinkKinds'
import { CLEAN_AT } from '@/game/service/plates'
import { plateGoes } from '@/game/service/tray'
import { PLATING, WHOLE_FISH, type DrinkId } from '@/shops/grill/bar'
import { BONES_GEO, HEAD_GEO } from '@/shops/grill/kitchen/fishBones'
import { INK } from './part'
import { inkModel } from '@/scene/render/inkHull'
import { HeldCup } from '@/shops/grill/decor/cupTube'
import { PlateGarnish, useGarnish } from './garnish'
import { PLATE_R, PLATE_GEO, SMEAR_GEO, SMEAR_ON, FLOOR_LONG, FLOOR_ROUND, KIND_SCALE, cornered, smearOpacity, USED_STICK_GEO, STICKS_ON, BONES_ON, SMALL_BONES, CRUMPLE_GEO, CRUMPLE_MAT, CRUMPLE_INK, GARNISH_MAT, SCRAPS } from './service'

/** the long plate (長角皿, blender/longplate.py, item 228): made in the bar's units at the size it's drawn, its length along x; its lip a band
 * of thickness, a foot ring under it (item 251, the owner's: 「盤子造型再精美些有點太簡陋，厚度感要出來」「但模型要簡易」) */
const LONG_PLATE_URL = import.meta.env.BASE_URL + 'models/longPlate.glb'
useGLTF.preload(LONG_PLATE_URL)
export let LONG_GEO: THREE.BufferGeometry | null = null
/** (item 1831) and the platter (大皿), for the orders that take one: two whole fish, three dishes; in the same model */
export let WIDE_GEO: THREE.BufferGeometry | null = null
/** the round plate (blender/roundplate.py, item 251): the shop's round plate as PLATE_GEO was, 2 x PLATE_R across its rim, now with a lip of
 * some thickness and a foot ring, 20 round (it was a lathe in code, 384 triangles); its picture's UVs straight down, as wareGeometry's */
export const ROUND_PLATE_URL = import.meta.env.BASE_URL + 'models/roundPlate.glb'
useGLTF.preload(ROUND_PLATE_URL)
export let ROUND_GEO: THREE.BufferGeometry | null = null
/** the round plate's geometry as loaded, its picture's v the way wareGeometry has it (0.5 - z / 2R: through glTF it may come the other way;
 * once only: turned, it's left as it is); (item 1225) the cat's plate too (guestbar/catPlate) */
export const roundGeoOf = (scene: THREE.Object3D) => {
  const g = (scene.getObjectByName('RoundPlate') as THREE.Mesh | undefined)?.geometry
  if (!g) return null
  const pos = g.attributes.position, uv = g.attributes.uv
  if (uv) {
    let i = 0
    while (i < pos.count && Math.abs(pos.getZ(i)) < PLATE_R * 0.5) i++
    if (i < pos.count && Math.sign(uv.getY(i) - 0.5) === Math.sign(pos.getZ(i))) {
      for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - uv.getY(k))
      uv.needsUpdate = true
    }
  }
  return g
}

/** each kind's picture (item 278: each its own glaze: the long ones Oribe, the round ones white crackle with iron and green, the little ones
 * Kiseto; item 1831's platters brushed slip, 刷毛目) */
export const glazeOf = (kind: PlateKind, design: number) => (kind === 'long' ? oribeLong(design) : kind === 'wide' ? slipWide(design) : kind === 'mame' ? mameGlaze(design) : roundGlaze(design))
/** each kind's ink: its own shape this much bigger, 1.8 mm out all round */
const INK_OUT: Record<PlateKind, [number, number, number]> = { long: [1.009, 1.05, 1.024], wide: [1.009, 1.05, 1.015], round: [1.0175, 1.05, 1.0175], mame: [1.025, 1.05, 1.025] }

/** a customer's plate, of the shop's one set of painted ware (dirty: a smear of sauce and the sticks left on it, of what was eaten off it,
 * thrown away with it at the sink (the owner's)); drawn again only when it gets dirty */
export const Plate = memo(PlateImpl)
/** (item 1670, the owner's 「衛生紙球要有黑邊」) the crumpled tissue's ink line: given once as it's put down (its hull shares its shape) */
const inkTissue = (m: THREE.Mesh | null) => { if (m) inkModel(m, undefined, { width: CRUMPLE_INK }) }

function PlateImpl({ kind = 'round', dirty = false, dirt = 1, design = 0, sticks = 1, bones = 0, glass, glassCup, tissue, drink, level = 0, dishes, garnish, scraps = 0, water, wet = 0 }: { dirty?: boolean; dirt?: number; design?: number; sticks?: number; bones?: number
  /** (item 1717) a cup of water from the dispenser riding on it to the sink, from its middle; (item 1792) as much left in it (0..1) */
  water?: readonly [number, number, number]
  wet?: number
  /** (item 1553) what the customer left of their food on it, in quarters of a dish (game/guests/leftovers): drawn on it once it's done with */
  scraps?: number
  /** what's set with the food (item 272): all of it with the food on it, what's left of it once it's eaten, none on a plate with nothing; what
   * it is by what they ordered (item 1831, guestbar/garnish) */
  dishes?: readonly string[]
  garnish?: 'full' | 'left'
  /** which of the shop's plates it is (game/plateSize, item 228): the long one, a round one, a little one; it and what's left on it, not
   * what stands beside it */
  kind?: PlateKind
  /** where what they drank was left, from the plate's middle (on the bar where it was drunk, or on the plate being cleared): its own bottle or
   * can (the owner's, 2026-11-10: a glass from nowhere stood there), as much left in it as they left, and a sake's cup by it */
  glass?: readonly [number, number, number]
  /** (item 1689) its cup from it (a sake's, a beer's), as it stood at the place; on the tray, as it rides there */
  glassCup?: readonly [number, number, number]
  drink?: DrinkId
  level?: number
  /** the crumpled tissue left by it, from its middle (on the bar, or on the plate being cleared) */
  tissue?: readonly [number, number, number] }) {
  const gltf = useGLTF(LONG_PLATE_URL) as unknown as { scene: THREE.Group }
  const roundGltf = useGLTF(ROUND_PLATE_URL) as unknown as { scene: THREE.Group }
  const garnishes = useGarnish()
  if (!LONG_GEO) LONG_GEO = (gltf.scene.getObjectByName('LongPlate') as THREE.Mesh | undefined)?.geometry ?? null
  if (!WIDE_GEO) WIDE_GEO = (gltf.scene.getObjectByName('WidePlate') as THREE.Mesh | undefined)?.geometry ?? null
  if (!ROUND_GEO) ROUND_GEO = roundGeoOf(roundGltf.scene)
  const corners = cornered(kind), geo = (kind === 'long' ? LONG_GEO : kind === 'wide' ? WIDE_GEO : ROUND_GEO) ?? PLATE_GEO
  // (what's left on it lies on its floor, not over it: the smear, the sticks and the bones were set for the plates before item 251's)
  const floor = corners ? FLOOR_LONG : FLOOR_ROUND, smear = SMEAR_ON[kind], most = Math.min(1.1, 0.7 + 0.4 * dirt)
  const little = !!dishes?.some((d) => SMALL_BONES.of.has(d)) && dishes.every((d) => SMALL_BONES.of.has(d) || !WHOLE_FISH.has(d))
  return (
    <group>
      <group scale={KIND_SCALE[kind]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshToonMaterial color="#ffffff" map={glazeOf(kind, design)} />
      </mesh>
      <mesh geometry={geo} scale={INK_OUT[kind]}>
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      {dirty && scraps > 0 && SCRAPS && (
        <mesh name="plate-scraps" geometry={SCRAPS[kind][Math.min(3, Math.max(1, Math.round(scraps)))]!} material={GARNISH_MAT} raycast={() => {}} />
      )}
      {dirty && (
        <>
          {/* (its smear, as dirty as it was left (game/plates' plateDirt): the more eaten off it, the bigger and the darker; in the sink it
              fades as it soaks, GuestBar3D setting its opacity frame by frame; drawn out along the plate, by its kind) */}
          <mesh name="plate-smear" geometry={SMEAR_GEO} position={[smear.at[0], floor + 0.0015, smear.at[1]]} rotation-x={-Math.PI / 2}
            scale={[smear.size[0] * most, smear.size[1] * most, 1]} visible={dirt > CLEAN_AT}>
            <meshBasicMaterial color="#8a5a32" transparent opacity={smearOpacity(dirt)} depthWrite={false} />
          </mesh>
          {STICKS_ON.slice(0, Math.min(4, sticks)).map(([x, yaw], i) => (
            <mesh key={i} name="plate-stick" geometry={USED_STICK_GEO} position={[x, floor + 0.0042 + i * 0.006, 0.03 - i * 0.012]} rotation={[0, yaw, Math.PI / 2]}>
              <meshToonMaterial color="#c9a46a" />
            </mesh>
          ))}
          {/* (the bones of each fish eaten off it, picked clean, the head browned) */}
          {BONES_ON[kind].slice(0, Math.min(2, little ? bones * 2 : bones)).map(([x, z, yaw, size], i) => (
            <group key={`b${i}`} name="plate-bones" position={[x, floor + 0.005 + i * 0.005, z]} rotation-y={yaw} scale={little ? SMALL_BONES.size : size}>
              <mesh geometry={BONES_GEO}><meshToonMaterial color="#efe6cf" /></mesh>
              <mesh geometry={HEAD_GEO}><meshToonMaterial color="#8a5a30" /></mesh>
            </group>
          ))}
        </>
      )}
      </group>
      {garnish && dishes && dishes.length > 0 && <PlateGarnish scene={garnishes} kind={kind} dishes={dishes} left={garnish === 'left'} />}
      {dirty && (
        <>
          {/* (the tissue they wiped their mouth with, crumpled up) */}
          {tissue && <mesh name="plate-tissue" geometry={CRUMPLE_GEO} position={[tissue[0], tissue[1] + 0.016, tissue[2]]} material={CRUMPLE_MAT} ref={inkTissue} />}
          {water && <group name="plate-water" position={[water[0], water[1], water[2]]}><HeldCup full={() => wet} /></group>}
          {/* (what they drank, its bottle or can left, drunk down (and a sake's cup by it)) */}
          {glass && drink && (
            <group name="plate-glass" position={[glass[0], glass[1], glass[2]]}>
              <DrinkBottle id={drink} level={level} />
              {cupped(drink) && <group name="plate-cup" position={glassCup ?? [0.05, 0, -0.03]}><DrinkCup id={drink} level={0} /></group>}
            </group>
          )}
        </>
      )}
    </group>
  )
}

/** a plate of each kind drawn at one place (item 228), the one it is shown by showKind: for the plates whose kind changes as they're used
 * (the sink's stack, the basket's slots, the plates being washed in hand), so a change is a flag, not a redraw */
// (memo: its two numbers the same, it isn't drawn again with whatever holds it (item 374: 167 times a second while the shop was open))
export const PlateKinds = memo(function PlateKinds({ design = 0, dirty = false }: { design?: number; dirty?: boolean }) {
  return (
    <>
      <group name="kind-round"><Plate kind="round" design={design} dirty={dirty} sticks={0} /></group>
      <group name="kind-long" visible={false}><Plate kind="long" design={design} dirty={dirty} sticks={0} /></group>
      <group name="kind-wide" visible={false}><Plate kind="wide" design={design} dirty={dirty} sticks={0} /></group>
    </>
  )
})
const MAME_OF_ROUND = KIND_SCALE.mame / KIND_SCALE.round
/** show the kind of plate it is, of a PlateKinds' three (its parts found once, kept on it) */
export const showKind = (g: THREE.Object3D | null | undefined, kind: PlateKind) => {
  if (!g) return
  const k = (g.userData.kinds ??= [g.getObjectByName('kind-round'), g.getObjectByName('kind-long'), g.getObjectByName('kind-wide')]) as (THREE.Object3D | undefined)[]
  if (k[1]) k[1].visible = kind === 'long'
  if (k[2]) k[2].visible = kind === 'wide'
  if (k[0]) { k[0].visible = !cornered(kind); k[0].scale.setScalar(kind === 'mame' ? MAME_OF_ROUND : 1) }
}
/** every smear drawn on a plate (or a PlateKinds' three), found once, kept on it */
export const smearsOf = (g: THREE.Object3D | null | undefined): THREE.Mesh[] => {
  if (!g) return []
  if (!g.userData.smears) { const out: THREE.Mesh[] = []; g.traverse((q) => { if (q.name === 'plate-smear') out.push(q as THREE.Mesh) }); g.userData.smears = out }
  return g.userData.smears as THREE.Mesh[]
}

/**
 * A server at the plating place for a plate (item 317, the owner's): they take the tongs up, and what's for it on the tray by the fire is
 * lifted onto it a piece at a time (Roasting); they take the plate up once it's all on it and nothing's in the air on its way (and a moment
 * after they're there, as before)
 */
export function pickupReady(slot: number | undefined, t: number) {
  const sl = PLATING.slots[slot ?? -1]
  if (sl) sl.tongs = true
  return t > 0.4 && plateGoes(sl?.onTray ?? 0, sl?.flying ?? 0)
}
