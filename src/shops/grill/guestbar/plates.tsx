import { memo, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { type PlateKind } from '@/game/service/plateSize'
import { PLATE_MAT, platePiles, plateShape, tellPlates, usePlateWare } from '@/shops/grill/kitchen/plateWare'
import { DrinkBottle, DrinkCap } from '@/shops/grill/dining/bottles'
import { capIs } from '@/game/guests/uncap'
import { DrinkCup } from '@/shops/grill/dining/cups'
import { cupped } from '@/shops/grill/dining/drinkKinds'
import { CLEAN_AT, STACK_CAP } from '@/game/service/plates'
import { PLATE_KINDS } from '@/game/service/plateKinds'
import { plateGoes } from '@/game/service/tray'
import { PLATING, WHOLE_FISH, type DrinkId } from '@/shops/grill/bar'
import { BONES_GEO, BONE_MAT, headOn, spinesOf } from '@/shops/grill/kitchen/fishBones'
import type { Laid } from '@/shops/grill/roasting/morsel'
import { inkModel } from '@/scene/render/inkHull'
import { HeldCup } from '@/shops/grill/decor/cupTube'
import { PlateGarnish, useGarnish } from './garnish'
import { PASS_YAW, SMEAR_GEO, SMEAR_ON, FLOOR_LONG, FLOOR_ROUND, KIND_SCALE, cornered, smearOpacity, USED_STICK_GEO, STICKS_ON, BONES_ON, SMALL_BONES, CRUMPLE_GEO, CRUMPLE_MAT, CRUMPLE_INK, GARNISH_MAT, SCRAPS } from './service'

/** a customer's plate, of the shop's one set of painted ware (dirty: a smear of sauce and the sticks left on it, of what was eaten off it,
 * thrown away with it at the sink (the owner's)); drawn again only when it gets dirty */
export const Plate = memo(PlateImpl)
/** (item 1670, the owner's 「衛生紙球要有黑邊」) the crumpled tissue's ink line: given once as it's put down (its hull shares its shape) */
const inkTissue = (m: THREE.Mesh | null) => { if (m) inkModel(m, undefined, { width: CRUMPLE_INK }) }

/** (item 1947) the head left on a fish's bones: its own kind's */
function FishHead({ id }: { id?: string }) {
  const head = useMemo(() => headOn(id), [id])
  return <primitive object={head} />
}
/** (item 2024) its spine: two of them, or none, by its kind */
function Spines({ id }: { id: string }) {
  const bones = useMemo(() => spinesOf(id), [id])
  return <primitive object={bones} />
}
/** (item 1947) and the bones of what was eaten off it, where the chopsticks left them: the ones that lay there while it was being eaten gone as these come */
function LaidBones({ laid }: { laid: readonly Laid[] }) {
  useLayoutEffect(() => { for (const b of laid) b.from.removeFromParent() }, [laid])
  return laid.map((b, i) => (
    <group key={i} name="plate-bones" position={b.at} rotation-y={b.yaw} scale={b.size}>
      <Spines id={b.fish} />
      <FishHead id={b.fish} />
    </group>
  ))
}

function PlateImpl({ kind = 'round', dirty = false, dirt = 1, design = 0, sticks = 1, bones = 0, laid, glass, glassCup, glassCap, cleared = false, tissue, drink, level = 0, dishes, garnish, scraps = 0, water, wet = 0, cast = true }: { cast?: boolean; dirty?: boolean; dirt?: number; design?: number; sticks?: number; bones?: number
  /** (item 1947) those of them that lie where they were eaten (roasting/morsel's laidOn); the rest of them by its kind */
  laid?: readonly Laid[]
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
  /** (item 1947) its cap from it, laid by it on the bar (a bottle its customer opened); `cleared`: taken away with the plate, a screw cap back on it */
  glassCap?: readonly [number, number, number]
  cleared?: boolean
  drink?: DrinkId
  level?: number
  /** the crumpled tissue left by it, from its middle (on the bar, or on the plate being cleared) */
  tissue?: readonly [number, number, number] }) {
  usePlateWare()
  const garnishes = useGarnish()
  const corners = cornered(kind)
  // (what's left on it lies on its floor, not over it: the smear, the sticks and the bones were set for the plates before item 251's)
  const floor = corners ? FLOOR_LONG : FLOOR_ROUND, smear = SMEAR_ON[kind], most = Math.min(1.1, 0.7 + 0.4 * dirt)
  const little = !!dishes?.some((d) => SMALL_BONES.of.has(d)) && dishes.every((d) => SMALL_BONES.of.has(d) || !WHOLE_FISH.has(d))
  const fish = bones > 0 && !little ? dishes?.filter((d) => WHOLE_FISH.has(d) && !SMALL_BONES.of.has(d)) : undefined
  return (
    <group>
      <group scale={KIND_SCALE[kind]}>
      {/* (its ink line in its shape: kitchen/plateWare) */}
      <mesh name="plate-body" userData={{ kind }} geometry={plateShape(kind, design)} material={PLATE_MAT} castShadow={cast} receiveShadow />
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
          {BONES_ON[kind].slice(laid?.length ?? 0, Math.min(2, little ? bones * 2 : bones)).map(([x, z, yaw, size], i) => (
            <group key={`b${i}`} name="plate-bones" position={[x, floor + 0.005 + i * 0.005, z]} rotation-y={yaw} scale={little ? SMALL_BONES.size : size}>
              <mesh geometry={BONES_GEO} material={BONE_MAT} />
              <FishHead id={fish?.[i]} />
            </group>
          ))}
        </>
      )}
      </group>
      {dirty && laid && <LaidBones laid={laid} />}
      {garnish && dishes && dishes.length > 0 && <PlateGarnish scene={garnishes} kind={kind} dishes={dishes} left={garnish === 'left'} />}
      {dirty && (
        <>
          {/* (the tissue they wiped their mouth with, crumpled up) */}
          {tissue && <mesh name="plate-tissue" geometry={CRUMPLE_GEO} position={[tissue[0], tissue[1] + 0.016, tissue[2]]} material={CRUMPLE_MAT} ref={inkTissue} />}
          {water && <group name="plate-water" position={[water[0], water[1], water[2]]}><HeldCup full={() => wet} /></group>}
          {/* (what they drank, its bottle or can left, drunk down (and a sake's cup by it)) */}
          {glass && drink && (
            <group name="plate-glass" position={[glass[0], glass[1], glass[2]]}>
              <DrinkBottle id={drink} level={level} open={capIs(drink, cupped(drink), cleared ? 'cleared' : 'left', !!glassCap) !== 'on'} />
              {cupped(drink) && <group name="plate-cup" position={glassCup ?? [0.05, 0, -0.03]}><DrinkCup id={drink} level={0} /></group>}
              {glassCap && !cleared && <group position={glassCap}><DrinkCap id={drink} /></group>}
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
export const PlateKinds = memo(function PlateKinds({ design = 0, dirty = false, cast = true }: { design?: number; dirty?: boolean; cast?: boolean }) {
  return (
    <>
      <group name="kind-round"><Plate kind="round" design={design} dirty={dirty} sticks={0} cast={cast} /></group>
      <group name="kind-long" visible={false}><Plate kind="long" design={design} dirty={dirty} sticks={0} cast={cast} /></group>
      <group name="kind-wide" visible={false}><Plate kind="wide" design={design} dirty={dirty} sticks={0} cast={cast} /></group>
      <group name="kind-mame" visible={false}><Plate kind="mame" design={design} dirty={dirty} sticks={0} cast={cast} /></group>
    </>
  )
})
/** the plating place's stack of clean plates (item 1890): what's in it, the big ones under, lying as the plates there do; one draw, told as it changes */
export const PlatingStack = memo(function PlatingStack() {
  usePlateWare()
  const made = useMemo(() => {
    const root = new THREE.Group()
    root.name = 'plating-stack-plates'
    return { root, told: '', ...platePiles(root, 1, [{ at: [0, 0, 0], yaw: PASS_YAW, of: PLATE_KINDS.map((kind, i) => ({ kind, most: cornered(kind) ? STACK_CAP : STACK_CAP / 2, design: i })) }]) }
  }, [])
  useFrame(() => tellPlates(made, PLATING.clean.kinds))
  return <primitive object={made.root} />
})
/** every smear drawn on a plate (or a PlateKinds' four), found once, kept on it */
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
