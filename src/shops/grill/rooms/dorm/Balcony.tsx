// (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」) The balcony off the landing upstairs (blender/dorm.py) as it's lived with: its glass door, slid open and shut by those going out through it or by a click; the town
// out past its rails, through the window's own pictures, rain and program (scene/props/alleyView); the washing on its pole (Airing); a click on the rail asks one of them out for some air, one on the washing has it
// taken in. When it's hung out and taken in, and who does: game/staff/dormHome.
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BALCONY, DOORWAY } from '@/game/staff/dormPlaces'
import { askIn, askOut, doorway } from '@/game/staff/dormHome'
import { WET } from '@/game/staff/dormWash'
import { heard } from '@/scene/interact/sfx'
import { setTip } from '@/scene/interact/hoverTip'
import { GAME_SPEED } from '@/scene/kit/speed'
import { doorAlong } from '@/shops/grill/kitchen/ServeCounter'
import { clothFlap, knockSound, slideDoorSound } from '@/shops/grill/sounds/restroomSound'
import { Airing } from './Airing'
import { AT_HOME, HOME_CTX } from './homeNow'
import { HOME_VISIT } from '@/shops/grill/bar'
import type { Life } from './life'
import type { LitId } from './lit'
import { WASH } from './washNow'

/** the glass door: how far its leaf runs back over the fixed one, how long it takes (s), how high the two of them are; open or not, on its way since when, from where, where it is; whether it was opened by
 * somebody on their way through (shut behind them, then) */
const DOOR = { slide: 0.6, s: 0.55, high: 1.8, from: -1.33 }
const GLASS = { open: false, t0: -1, s: DOOR.s, was: 0, cur: 0, theirs: false }
/** how far open it is (0..1), for what's heard of outside (item 2031) */
export const balconyOpen = () => Math.max(0, Math.min(1, GLASS.cur / DOOR.slide))
const DOOR_AT = new THREE.Vector3((DOORWAY.x0 + DOORWAY.x1) / 2, 1, (DOORWAY.z0 + DOORWAY.z1) / 2), DOOR_W = new THREE.Vector3(), EYE = new THREE.Vector3()
function slide(open: boolean, near: number, s: number) {
  GLASS.was = GLASS.cur
  GLASS.open = open
  GLASS.t0 = performance.now() / 1000
  GLASS.s = s
  slideDoorSound(open, near, s)
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __balcony: { door: (open: boolean) => slide(open, 0.6, DOOR.s), state: GLASS } })
/** how much of the light lies across its panes, by the part of the day (the page's data-sky) */
const SHEEN: Record<string, number> = { dawn: 0.26, day: 0.36, dusk: 0.26, night: 0.12 }

/** the town past it: off its front rail's side, and past its back end; each a pane just outside the rails, seen from inside only (its x, turn, z and width), its pictures' middle as high as the window's, the
 * pane itself from the balcony's floor to the beam over it (`h` tall, its middle `drop` down from there) */
const TOWN = { y: 1.22, h: 1.3, drop: 0.51, panes: [[3.04, -Math.PI / 2, 0, 2.6], [2.465, 0, -1.342, 1.07]] } as const
/** the rails, for the pointer: along the front and across the two ends */
const railBox = () => {
  const { x0, x1, z1 } = BALCONY, y = 0.295, h = 0.52
  const parts = [new THREE.BoxGeometry(0.08, h, z1 * 2 + 0.08).translate(x1 + 0.02, y, 0), ...[-1, 1].map((k) => new THREE.BoxGeometry(x1 - x0, h, 0.08).translate((x0 + x1) / 2, y, k * (z1 + 0.02)))]
  const g = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return g
}

type Tip = { title: string; hint: string }
const wet = () => (HOME_CTX.rain ?? 0) >= WET
const doorTip = (): Tip => ({ title: '陽台', hint: GLASS.open ? '點一下關上拉門' : '點一下拉開拉門' })
const railTip = (): Tip => ({ title: '陽台', hint: wet() ? '外面在下雨' : '點一下請人出來吹吹風' })
const washTip = (): Tip => ({ title: '曬著的衣服', hint: '點一下請人收進來' })

/** `thing`: one of the room's things for the pointer (DormRoom's roomThing); `door`: the glass door's leaf in the room's model; `glass`: its panes' material; `view`: the window's (its pictures as they're
 * painted, its rain and its flash set by the room each frame) */
export function Balcony({ life, mat, door, glass, view, thing }: { life: Life; mat: THREE.Material; door: THREE.Object3D | null; glass: THREE.Material | null; view: THREE.ShaderMaterial | null
  thing: (tip: () => Tip, go: () => void, alt?: () => void, lit?: LitId) => ThreeElements['mesh'] }) {
  const made = useMemo(() => ({
    doorZ: door?.position.z ?? 0, rail: railBox(),
    // (the same pictures, the same rain as the window's: its own uniforms, but for where the eye is from each)
    panes: view ? TOWN.panes.map(([, , , w]) => ({ geo: new THREE.PlaneGeometry(w, TOWN.h).translate(0, -TOWN.drop, 0),
      mat: new THREE.ShaderMaterial({ uniforms: { ...view.uniforms, uCam: { value: new THREE.Vector3(0, 0, 3) } }, vertexShader: view.vertexShader, fragmentShader: view.fragmentShader }) })) : [],
  }), [door, view])
  useEffect(() => () => { made.rail.dispose(); for (const p of made.panes) { p.geo.dispose(); p.mat.dispose() } }, [made])
  const root = useRef<THREE.Group>(null), panes = useRef<THREE.Group>(null), box = useRef<THREE.Mesh>(null)
  const things = useMemo(() => {
    const near = (ref: RefObject<THREE.Group | null>) => heard(ref.current ? ref.current.localToWorld(DOOR_W.copy(DOOR_AT)) : DOOR_W).near
    return {
      door: thing(doorTip, () => {
        // (not slid shut on somebody going through it, and said so: item 2031, a click that nothing came of)
        if (GLASS.open && doorway(AT_HOME.h, AT_HOME.walkers.values()) === 'through') { setTip({ title: '陽台', hint: '有人正要走過去，等一下' }); return }
        GLASS.theirs = false
        slide(!GLASS.open, 0.6, DOOR.s); setTip(doorTip())
      }, undefined, 'balcony'),
      rail: thing(railTip, () => {
        if (wet()) return
        knockSound(near(root) * 0.6)
        setTip({ title: '陽台', hint: askOut(AT_HOME.h, HOME_CTX) ? '有人要出來吹風了' : '現在沒有人有空出來' })
      }, undefined, 'rail'),
      washing: thing(washTip, () => { clothFlap(DOOR_W.copy(DOOR_AT).applyMatrix4(root.current!.matrixWorld), 0.4); setTip({ title: '曬著的衣服', hint: askIn(AT_HOME.h) ? '有人要去收了' : HOME_VISIT.on && HOME_VISIT.errand ? '老闆正在收' : WASH.free ? '老闆這就上來收' : '老闆一有空就上來收' }) }),
    }
  }, [thing])
  // (there to point at while the wall it's in is: three's ray goes through what's hidden)
  const felt = useMemo(() => function (this: THREE.Mesh, r: THREE.Raycaster, hits: THREE.Intersection[]) { if (door?.visible) THREE.Mesh.prototype.raycast.call(this, r, hits) }, [door])
  useFrame(({ camera }) => {
    // (the door: open for whoever's on their way through before they're at it, shut behind them once they're in again; the player's own left as it was put)
    const way = doorway(AT_HOME.h, AT_HOME.walkers.values()), s = Math.max(0.2, DOOR.s / Math.max(1, GAME_SPEED.value))
    const near = () => heard(root.current!.localToWorld(DOOR_W.copy(DOOR_AT))).near * 0.7
    if (way === 'through') { if (!GLASS.open) { GLASS.theirs = true; slide(true, near(), s) } }
    else if (!way && GLASS.theirs) { GLASS.theirs = false; if (GLASS.open) slide(false, near(), s) }
    if (GLASS.t0 >= 0) { const p = Math.min(1, (performance.now() / 1000 - GLASS.t0) / GLASS.s); GLASS.cur = doorAlong(p, GLASS.was, GLASS.open ? DOOR.slide : 0); if (p >= 1) GLASS.t0 = -1 }
    if (door) door.position.z = made.doorZ - GLASS.cur
    // (pointed at anywhere on its two leaves; not in the way of what's out there while it stands open)
    const b = box.current
    if (b) { const z1 = DOORWAY.z1 - Math.max(0, GLASS.cur); b.scale.set(0.06, DOOR.high, z1 - DOOR.from); b.position.set(DOORWAY.x0 + 0.03, DOOR.high / 2 + 0.06, (z1 + DOOR.from) / 2) }
    if (glass) glass.opacity = SHEEN[document.documentElement.dataset.sky ?? 'day'] ?? SHEEN.day
    panes.current?.children.forEach((o, i) => { made.panes[i].mat.uniforms.uCam.value.copy(o.worldToLocal(EYE.copy(camera.position))) })
  })
  return (
    <group ref={root}>
      <group ref={panes}>
        {made.panes.map((p, i) => { const [x, turn, z] = TOWN.panes[i]; return <mesh key={i} name="dorm-town" position={[x, TOWN.y, z]} rotation-y={turn} geometry={p.geo} material={p.mat} raycast={() => {}} /> })}
      </group>
      <mesh ref={box} visible={false} raycast={felt} {...things.door}><boxGeometry args={[1, 1, 1]} /></mesh>
      <mesh visible={false} geometry={made.rail} {...things.rail} />
      <Airing life={life} mat={mat} tip={things.washing} />
    </group>
  )
}
