// (item 2032, the owner's 「然後這邊新增一台摩托車(紅框)，好天氣時，老闆會騎著機車外出採買生鮮食」) The owner's scooter, parked on the gravel beside the menu board: a piece of the shop's like any
// other (moved in the developer mode, where it's always there to be seen), wet in the rain, gone round by those who walk by outside; pointed at, it says whether he'd go to the market today, and
// a click is the market's (scooterNow's `click`). While he's out on it its place is empty but for the marks of its tyres, and says when he's back; while he has it in hand before the shop,
// guestbar/marketRide moves it.
import { useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { scooterSays } from '@/data/scooterText'
import { boxGone, STAND_AT, STOOD, waysOf, type Pose, type Ways } from '@/game/stock/scooterRide'
import { hhmm, skyAt, type Sky } from '@/game/world/clock'
import { ROAD_FROM } from '@/game/world/yard'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { doorOf, doorOutOf, GRILL_COUNTERS, handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { langNow } from '@/shops/grill/staff/Boss'
import { MARKET } from '@/shops/grill/stock/marketNow'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { GRAVEL_Y } from './fixedSizes'
import { dropMarketRide } from './marketRide'
import { putAway } from './rideMoves'
import { besideIt, SCOOTER } from './scooterNow'
import { tyreMarks } from './scooterMarks'
import { scooterModel, SCOOTER_URL } from './scooterModel'
import { RAIN_NOW } from './shopFront'
import { layRoad } from './vanModel'
import { barToFloor, YARD_PLACE } from './yardPlace'

useGLTF.preload(SCOOTER_URL)

/** lit a little under the pointer: its white shield and its painted words still to be read */
const LIT = { glowK: 0.3 }
/** how it stands, turned (its nose to the shop's far end); the bed's curb's near side, short of its street side by so much; how long the marks in the gravel take to be smoothed over (s) */
const TURNED = -Math.PI / 2, CURB_W = 0.05, SMOOTHED = 2.5
/** what the street's light leaves of its colours: what it's painted with never goes darker by itself than people do (scene/people/rigidSkin's paintable), and nobody's to find a scooter shining
 * in the dark out there, brighter than the line on the road beside it */
const DARKER: Readonly<Record<Sky, THREE.Color>> = { day: new THREE.Color(1, 1, 1), dawn: new THREE.Color(0.78, 0.74, 0.8), dusk: new THREE.Color(0.74, 0.68, 0.76), night: new THREE.Color(0.3, 0.33, 0.46) }
/** the shop's front (the floor's z): this far in from it, all of it's between who's listening in there and the street */
const FRONT = 3.9, INSIDE = 1.4
/** where the pointer finds it: all of its place, a little to spare (its own frame: its middle to its left and along it, how wide, how high, how long); empty, only the ground of it */
const PLACE = { left: (STOOD.left[0] + STOOD.left[1]) / 2, along: (STOOD.along[0] + STOOD.along[1]) / 2, w: STOOD.left[1] - STOOD.left[0] + 0.03, h: 0.8, l: STOOD.along[1] - STOOD.along[0] + 0.03, bare: 0.2 } as const
/** the minutes he takes from turning for home till he's at the door, for the time it says he's back */
const RIDE_HOME = 3
const V = new THREE.Vector3(), W = new THREE.Vector3()

/** the room floor's frame in the way in's: where the door stands in it */
const doorPlace = () => { const c0 = GRILL_COUNTERS[0]; return { at: barToFloor(c0, doorOf(GRILL_COUNTERS)), lane: barToFloor(c0, doorOutOf(GRILL_COUNTERS)[1])[0] } }

export const OwnerScooter = memo(function OwnerScooter() {
  const gltf = useGLTF(SCOOTER_URL) as unknown as { scene: THREE.Group }
  const bike = useMemo(() => scooterModel(gltf.scene), [gltf]), marks = useMemo(() => tyreMarks(), []), door = useMemo(doorPlace, [])
  const floor = useRef<THREE.Group>(null), stand = useRef<THREE.Group>(null), hit = useRef<THREE.Group>(null)
  const now = useRef({ road: false, looked: -1e9, told: 0, marks: 0, wall: 0, wallAt: -1e9, editing: false })
  /** pointed at: what the pointer went over, for its glow to go with it as he takes it out */
  const pointed = useRef<{ nativeEvent: Event; eventObject?: THREE.Object3D } | null>(null)

  /** what it says of itself just now */
  const words = () => {
    const lang = langNow(), t = scooterSays(lang), { phase, due } = MARKET.trip
    const own = phase === 'leaving' || phase === 'away' ? t.away(hhmm(due + RIDE_HOME)) : phase !== 'home' ? t.in : RAIN_NOW.k > 0 ? t.rain : t.go
    // (its name isn't said over again: the market's words for it begin with it)
    return { title: t.title, hint: (SCOOTER.tip?.(lang) ?? own).replace(/^(機車・|バイク・|Scooter: )/, '') }
  }
  const over = (e: ThreeEvent<PointerEvent>) => {
    handOver.onPointerOver(e)
    if (getEdit().on) return
    pointed.current = { nativeEvent: e.nativeEvent, eventObject: e.eventObject }
    setTip(words())
  }
  const leave = () => {
    const e = pointed.current
    if (!e) return
    pointed.current = null
    handOver.onPointerOut(e)
    setTip(null)
  }
  const out = (e: ThreeEvent<PointerEvent>) => { if (pointed.current) leave(); else handOver.onPointerOut(e) }
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (!getEdit().on) SCOOTER.click?.()
  }

  /** where it stands on the floor (moved in the developer mode: there), and every way it goes from there; null before the ground's laid */
  const waysNow = (): Ways | null => {
    const { ground, park } = YARD_PLACE, f = floor.current, st = stand.current
    if (!ground || !park || !f || !st) return null
    f.updateWorldMatrix(true, false); st.updateWorldMatrix(true, false)
    f.worldToLocal(st.getWorldPosition(V)); f.worldToLocal(st.localToWorld(W.set(0, 0, 1)))
    const at: Pose = { x: V.x, z: V.z, yaw: Math.atan2(W.x - V.x, W.z - V.z) }
    return waysOf(at, park.road - ROAD_FROM, [ground[0], ground[2]], door.lane)
  }
  const lay = () => { const w = waysNow(); if (w) marks.lay(w, YARD_PLACE.park!.road - ROAD_FROM - CURB_W) }
  useEffect(() => {
    bike.paint.color.copy(DARKER[skyAt(getClock().minute)])
    SCOOTER.own = { bike, floor: floor.current!, stand: stand.current!, marks, door: door.lane, ways: waysNow, lay, wall: () => now.current.wall }
    if (import.meta.env.DEV) Object.assign(window, { __scooter: { bike, now: SCOOTER, marks, ways: waysNow, floor, stand } })
    return () => { leave(); dropMarketRide(); SCOOTER.own = null; SCOOTER.stood = false; SCOOTER.at = SCOOTER.him = null; SCOOTER.coming = false; SCOOTER.by.length = 0 }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bike])

  useFrame(({ camera }, dt) => {
    const f = floor.current, st = stand.current, n = now.current, ms = performance.now(), g = YARD_PLACE.ground
    if (!f || !st) return
    // (what of it's past the ground's ends isn't drawn, as the suppliers' truck isn't: where they are, said once)
    if (!n.road && g) { layRoad(f, g[0], g[2]); n.road = true }
    if (ms - n.wallAt > 300) { n.wallAt = ms; n.wall = Math.min(1, Math.max(0, (FRONT - f.worldToLocal(V.copy(camera.position)).z) / INSIDE)) }
    // (nobody's out on it in the developer mode: stood there, to be moved; after it, he's taken up from the start of whatever part of it he's at)
    const editing = getEdit().on
    if (editing && !n.editing) { dropMarketRide(); putAway(bike); SCOOTER.boxAt = null }
    n.editing = editing
    bike.paint.color.lerp(DARKER[skyAt(getClock().minute)], Math.min(1, tick(dt) * 1.2))
    // (in his hands: where it is and how it's held is marketRide's)
    const { phase } = MARKET.trip, had = !!SCOOTER.at, home = !had && phase !== 'away' && phase !== 'coming', here = editing || home
    if (SCOOTER.stood !== home) {
      SCOOTER.stood = home
      n.looked = -1e9
      // (gone with nobody there to see him go: its marks all there at once)
      if (!home && !had) { lay(); marks.upTo(Infinity) }
    }
    if (!had && bike.root.visible !== here) { bike.root.visible = here; if (here) putAway(bike) }
    bike.wet.visible = here
    // (the developer mode picks it by its own shape, the game by its place)
    bike.wet.raycast = editing ? THREE.Mesh.prototype.raycast : NO_RAY
    hit.current!.scale.y = home ? 1 : PLACE.bare
    n.marks = home || editing ? Math.max(0, n.marks - dt / SMOOTHED) : 1
    marks.show(n.marks)
    if (pointed.current && ms - n.told > 400) { n.told = ms; if (editing) leave(); else setTip(words()) }
    // (its places for those walking by: moved, or taken out; the market's empty box still on the shop's floor, a night gone by: out with the rubbish)
    if (ms - n.looked > 1000) {
      n.looked = ms
      if (SCOOTER.boxAt !== null && boxGone(SCOOTER.boxAt, minutesNow())) { SCOOTER.boxAt = null; putAway(bike) }
      SCOOTER.by.length = 0
      const w = home ? waysNow() : null
      if (w) besideIt(w.stand, (x, z) => { f.localToWorld(V.set(x, 0, z)); SCOOTER.by.push(V.x, V.z) })
    }
  })
  return (
    <>
      <group ref={floor} position={[-door.at[0], 0, -door.at[1]]}><primitive object={marks.mesh} position-y={GRAVEL_Y + 0.004} /></group>
      <Movable id="scooter" label="機車" ground={GRAVEL_Y}>
        <group ref={stand} position={[STAND_AT[0], GRAVEL_Y, STAND_AT[1]]} rotation-y={TURNED}>
          <group userData={LIT} onPointerOver={over} onPointerOut={out} onClick={click}>
            <primitive object={bike.root}>
              <group position={[0.03, 0, 0.2]} scale={[0.4, 1, 1.12]}><BlobShadow r={0.5} /></group>
            </primitive>
            <group ref={hit} position={[PLACE.left, 0, PLACE.along]}><mesh visible={false} position-y={PLACE.h / 2}><boxGeometry args={[PLACE.w, PLACE.h, PLACE.l]} /></mesh></group>
          </group>
        </group>
      </Movable>
    </>
  )
})
