import { useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { inkTogether } from '@/scene/render/inkHull'
import { GRILL_COUNTERS, seatLabel } from '@/shops/grill/bar'
import { BAR_TOP } from './barPlaces'
import { SCREEN_LAY, screenRuns } from './lipPlan'

const SCREEN_URL = import.meta.env.BASE_URL + 'models/barScreen.glb'
/** the screen's two materials (the one picture of all of it, with its relief; the windows' paper, that lets the kitchen's light through): made once */
let mats: { all: THREE.MeshToonMaterial; paper: THREE.MeshToonMaterial } | null = null
function matsOf(scene: THREE.Object3D) {
  if (mats) return mats
  const of = (name: string) => (scene.getObjectByName(name) as THREE.Mesh).material as THREE.MeshStandardMaterial
  const wood = of('ScreenPost'), paper = of('ScreenPaper')
  mats = {
    all: new THREE.MeshToonMaterial({ color: '#ffffff', map: wood.map, normalMap: wood.normalMap }),
    // (washi with the fire and the lamps behind it: a little light of its own, its picture's fibres and the shadows of the kitchen's side of the frame in it)
    paper: new THREE.MeshToonMaterial({ color: '#ffffff', map: paper.map, emissive: new THREE.Color('#ffe2b4'), emissiveMap: paper.map, emissiveIntensity: 0.32 }),
  }
  return mats
}
/** how wide the line round its pieces is (the bar's own units; the bamboo's culms, side by side, have theirs in their picture) */
const LINE = 0.0011
type Made = { all: THREE.BufferGeometry; paper: THREE.BufferGeometry; ink: THREE.Mesh | null }
let made: Made | null = null
/** every piece of it stood in its place (the bar's frame) and made one: 140 of them, two geometries and their line */
function standUp(scene: THREE.Object3D): Made {
  if (made) return made
  const all: THREE.BufferGeometry[] = [], paper: THREE.BufferGeometry[] = [], inked: THREE.Mesh[] = []
  const stand = (c: number, name: string, x: number, wide = 1, line = true, to = all) => {
    const { at, along } = GRILL_COUNTERS[c], src = scene.getObjectByName(name) as THREE.Mesh
    const m = new THREE.Matrix4().makeTranslation(at.x, at.y, at.z).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(-along.z, along.x)))
      .multiply(new THREE.Matrix4().makeTranslation(x, BAR_TOP, SCREEN_LAY)).multiply(new THREE.Matrix4().makeScale(wide, 1, 1))
    const g = src.geometry.clone().applyMatrix4(m)
    to.push(g.index ? g.toNonIndexed() : g)
    if (line) { const o = new THREE.Mesh(src.geometry); o.applyMatrix4(m); o.updateMatrixWorld(true); inked.push(o) }
  }
  let first = 0
  screenRuns().forEach((run, c) => {
    for (const k of run.culms) stand(c, `ScreenCulm${k.kind}`, k.at, k.wide, false)
    for (const x of run.posts) stand(c, 'ScreenPost', x)
    if (run.corner === 'from') stand(c, 'ScreenCorner', run.from)
    run.windows.forEach((x, n) => {
      stand(c, 'ScreenWindow', x)
      stand(c, 'ScreenPaper', x, 1, false, paper)
      stand(c, `SeatPlaque${seatLabel(first + n)}`, x)
      stand(c, 'SeatQr', x)
    })
    first += GRILL_COUNTERS[c].seats
  })
  const one = (gs: THREE.BufferGeometry[]) => { const g = mergeGeometries(gs); for (const x of gs) x.dispose(); return g }
  return (made = { all: one(all), paper: one(paper), ink: inkTogether(inked, { width: LINE, weld: true }) })
}
/**
 * (item 1957, the owner's 「(1)隔板薄薄的? 可以再更好看些。(2) 標號圖示也是，再優化調整一下，並在下方增加QRCode，做為點餐用」) What stands between the bar's sill and its rail
 * (barTop's BarLip): the posts, the bamboo, each place's window of paper with its number cast in iron hung in it, and the card to order by at its foot (blender/barscreen.py; where
 * each stands: game/service/barScreen). In the bar's batch.
 */
export function BarScreen() {
  const gltf = useGLTF(SCREEN_URL) as unknown as { scene: THREE.Group }
  const { mats: m, parts } = useMemo(() => ({ mats: matsOf(gltf.scene), parts: standUp(gltf.scene) }), [gltf])
  return (
    <>
      <mesh name="bar-screen" geometry={parts.all} material={m.all} castShadow receiveShadow />
      <mesh name="bar-screen-paper" geometry={parts.paper} material={m.paper} />
      {parts.ink && <primitive object={parts.ink} />}
    </>
  )
}
useGLTF.preload(SCREEN_URL)
