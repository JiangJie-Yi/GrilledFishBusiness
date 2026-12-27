// The light over the bins (item 1190, the owner's 「晚上會有盞燈打再垃圾桶區域，注意是僅有外面」): from dusk to dawn, and only outside. It hung from a yard
// lamp of its own, then (item 1368) from the floodlight on the shop front's top; now (item 1976, the owner's 「將垃圾桶往後院移動…並在後院追加路燈，
// 路燈電費不算本店，晚上會自動亮。」) the bins are in the yard behind, and it's the town's street lamp's there (guestbar/yardLamp), thrown from its
// globe down over the back door's steps, the bins and the lane: the same one light, moved, not one more (the front's floodlight lights the gravel with
// a pool laid on it: guestbar/floodPool). It's in the scene from the first (a spot hung in the scene's root, following its lamp, as AnchoredLight's
// points are): only its intensity changes (no light added or taken away), by the lamp's own light cell (game/world/yard's streetLampAt: two flashes as it
// strikes, then up to its full light), never the shop's switches nor its electricity (game/money/utilities has none of it).
// Item 1477 (the owner's 「光線似乎不大對，修正一下」): as strong as reads as a lamp by night, not as day; its shadows cast (the bins', the steps', the
// stock keeper's on the slab). Item 1584 (his 「上面的燈可以再揉一點，散一些。」): soft all the way from its middle to its edge.
import { useEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { lampLit, streetLampAt } from '@/game/world/yard'
import { FAR_PLANE, LIT_SIDE } from '@/scene/render/cellRuns'
import { QUALITY } from '@/scene/render/quality'
import { skyNow } from '@/shops/grill/dining/ambient'

/** its beam (half its angle) and how soft its edge; its intensity (candela: what it lights is 5 to 9 of the scene's units from it), its reach (the
 * scene's units: past the yard's far end, gone by the street) and colour (a white street lamp's, a touch green). What's indoors behind the yard is kept
 * out of it by the unseen slabs along the house's back (dining/storeRoom's for the stock room, guestbar/yardLamp's for the toilets), drawn into its
 * shadows; where the page draws no shadows (QUALITY.shadows), a narrower one, aimed further out along the lane, that nothing indoors is in */
const BEAM = QUALITY.shadows ? { cone: 0.76, cd: 50 } : { cone: 0.44, cd: 64 }
const SOFT = 1, REACH = 14, LED = '#e4f2ea'
/** its shadows (item 1477; only where the page draws shadows at all, QUALITY.shadows): its map, its camera's near (past its own globe and shade, which
 * cast none on what's under them) and how far a surface is held off its own shadow (no stripes on the dumpster's lid or the slab) */
const MAP = 1024, NEAR = 0.6, BIAS = -0.0006, NORMAL_BIAS = 0.03
/** how far in from the house's back something's indoors, for its shadows (the room floor's units) */
const INDOORS = 0.12
/** lit from dusk to dawn (a light-sensing lamp's: on as the day goes, off as it comes) */
export const litNow = () => lampLit(skyNow())
/** how lit it is now, 0 out to 1 on: its lamp's globe, the glow round it and the moths go with it */
export const BIN_LIT = { k: 0 }

/** the light, thrown from `from` toward `to` (points in the frame it's put in: the room floor's); `lit` the box of what it can light, in that frame: while
 * none of it's in the view its shadows' map is left as it was (item 730: app/sceneParts' ShadowPacer) */
export function BinLamp({ from, to, lit }: { from: THREE.Vector3Tuple; to: THREE.Vector3Tuple; lit: THREE.Box3 }) {
  const scene = useThree((s) => s.scene)
  const fromMark = useRef<THREE.Object3D>(null)
  const toMark = useRef<THREE.Object3D>(null)
  const light = useRef<THREE.SpotLight>(null)
  // (its aim: in the scene's root with the light, where the light's direction is taken from)
  const target = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene, target])
  /** the house's back in the world, facing the yard (`lit`'s near side): what's all of it indoors is left out of its shadows' map, as none of its light gets
   * in there. The lamp's beam is wide, and half the shop, the customers with it, was drawn into its map one frame in three */
  const house = useMemo(() => new THREE.Plane(), [])
  useEffect(() => {
    const s = light.current?.shadow
    if (!s) return
    const own = s.updateMatrices
    s.updateMatrices = function (...a) { own.apply(this, a); this.getFrustum().planes[FAR_PLANE].copy(house) }
    LIT_SIDE.set(s.camera, house)
    // (dev: `__lampWall.constant = 1e9` has everything drawn into the map again, to set one against the other)
    if (import.meta.env?.DEV) Object.assign(window, { __lampWall: house })
    return () => { s.updateMatrices = own; LIT_SIDE.delete(s.camera) }
  }, [house])
  /** its light cell: whether it's switched on, how long since, how lit it was as it went out (as the page is at its first frame: a game loaded by night
   * has it on from the start) */
  const cell = useRef<{ on: boolean | null; t: number; was: number }>({ on: null, t: 0, was: 1 })
  const placed = useRef('')
  useFrame((_, delta) => {
    const l = light.current, f = fromMark.current, t = toMark.current
    if (!l || !f || !t) return
    f.getWorldPosition(l.position)
    t.getWorldPosition(target.position)
    target.updateMatrixWorld()
    l.lookAt(target.position)
    // (what it can light, boxed in its own frame, turned to look down its beam as a light looks: worked out again only as it's moved)
    const key = `${l.position.x.toFixed(3)},${l.position.y.toFixed(3)},${l.position.z.toFixed(3)},${target.position.x.toFixed(3)},${target.position.y.toFixed(3)},${target.position.z.toFixed(3)}`
    if (placed.current !== key && f.parent) {
      placed.current = key
      l.updateMatrixWorld()
      const m = l.matrixWorld.clone().invert().multiply(f.parent.matrixWorld)
      const box = new THREE.Box3(), v = new THREE.Vector3()
      for (let i = 0; i < 8; i++) box.expandByPoint(v.set(i & 1 ? lit.max.x : lit.min.x, i & 2 ? lit.max.y : lit.min.y, i & 4 ? lit.max.z : lit.min.z).applyMatrix4(m))
      l.userData.litBox = box
      // (a hand's breadth in from the house's back: the unseen slabs in the line of it, the back door and whoever's in it still in)
      house.setComponents(0, 0, -1, lit.max.z + INDOORS).applyMatrix4(f.parent.matrixWorld)
    }
    const c = cell.current, on = litNow()
    if (c.on === null) { c.on = on; c.t = 1e3 } else if (c.on !== on) { c.on = on; c.t = 0; c.was = BIN_LIT.k }
    else c.t += delta
    BIN_LIT.k = on ? streetLampAt(true, c.t) : c.was * streetLampAt(false, c.t)
    l.intensity = BEAM.cd * BIN_LIT.k
  })
  return (
    <>
      <object3D ref={fromMark} position={from} />
      <object3D ref={toMark} position={to} />
      {createPortal(<spotLight ref={light} name="street-lamp-light" target={target} color={LED} intensity={BEAM.cd * BIN_LIT.k} angle={BEAM.cone} penumbra={SOFT} decay={2} distance={REACH}
        castShadow={QUALITY.shadows} shadow-mapSize={[MAP, MAP]} shadow-camera-near={NEAR} shadow-bias={BIAS} shadow-normalBias={NORMAL_BIAS} />, scene)}
    </>
  )
}
