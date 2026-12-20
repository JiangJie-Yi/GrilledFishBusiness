import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { shadeShow } from '@/game/world/groundEdge'
import { BLOB_GROUND } from './blobGround'
import { hookRender } from '@/scene/kit/sceneHook'

/** a soft round shadow, black in the middle and fading out: one texture for all */
const BLOB = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(0,0,0,0.5)')
  grad.addColorStop(0.6, 'rgba(0,0,0,0.3)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
})()
const GEO = new THREE.PlaneGeometry(1, 1)
const MAT = new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
/** how many can be drawn at once in each set of layers (the shop's people, the umbrella stand and the serving counter come to twenty-odd) */
const CAP = 64
/** how far off the floor a shadow lies (its parent's units) */
const BLOB_UP = 0.008
/** where each shadow is: an unseen group in its place, as its quad was (its own frame: lying flat, just off the floor, its size) */
const ANCHORS = new Set<THREE.Object3D>()
/** (item 1585) a shadow drawn smaller than its place has it: its `userData.k` (scratch for it) */
const SHRUNK = new THREE.Matrix4(), SHRINK = new THREE.Vector3()
// (their program made with the page's, not as the first is drawn: one drawn as instances is a program of its own)
if (typeof document !== 'undefined') warmLater(new THREE.InstancedMesh(GEO, MAT, 1))

/**
 * A cheap round shadow on the floor under someone (their feet at the origin), no shadow map; `r` is its radius; black but see-through, so
 * the feet read as standing on the floor. (item 804) Not a quad of its own any more: an unseen group where the quad was, and every shadow
 * drawn in one draw for each set of layers they're on (BlobShadows), placed from these as each frame's drawn: some twenty draws a busy
 * frame, the shop's people's and the stand's, were one each.
 */
// (drawn again only if its size changes: it stands under everyone, whose parents redraw often)
export const BlobShadow = memo(function BlobShadow({ r = 0.2 }: { r?: number }) {
  const ref = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    ANCHORS.add(g)
    return () => { ANCHORS.delete(g) }
  }, [])
  // (`blob`: the room's merge never takes what it's under for a root, hidden while the room's drawn (worldMerge's rootable, item 1647))
  return <group ref={ref} rotation-x={-Math.PI / 2} position-y={BLOB_UP} scale={[r * 2, r * 2, 1]} userData-r={r} userData-blob />
})
/** (item 1431) the shadow lying right under `g`, or null */
export function blobOf(g: THREE.Object3D) {
  for (let i = 0; i < g.children.length; i++) if (ANCHORS.has(g.children[i])) return g.children[i]
  return null
}
/** (item 1431) a shadow laid `down` lower than the feet it's under (its parent's units) and `k` times its size: one between two steps has theirs on
 * the step under them, not in the air at their feet */
export function layBlob(blob: THREE.Object3D, down: number, k: number) {
  const d = 2 * k * (blob.userData.r as number)
  blob.position.y = BLOB_UP - down
  blob.scale.set(d, d, 1)
}

/** (item 1431) the frame's shadows put under their figures again: some have been moved since (the sliding door's own pass, guestbar/shopFront: its model in
 * after these are, it's the last before a frame's drawn). Theirs stayed where they'd been, up to 0.23 to the side of them */
export const blobsAgain = () => { FILL.again?.() }
const FILL: { again: (() => void) | null } = { again: null }

/** what a shadow's under says of it, up to the scene (one scratch, nothing made): shown (it and everything it's under); (item 1627) how much
 * of its owner's drawn (the least `userData.fade` on the way: fading through a doorway), how far behind the staff door's pane their feet are
 * (the most `userData.stairBack`: up the stair behind it or down it, drawn only in its doorway; none, -Infinity) */
const UNDER = { shown: false, fade: 1, back: -Infinity }
function underOf(o: THREE.Object3D, scene: THREE.Object3D) {
  UNDER.shown = false; UNDER.fade = 1; UNDER.back = -Infinity
  for (let q: THREE.Object3D | null = o; q; q = q.parent) {
    if (q === scene) { UNDER.shown = true; break }
    if (!q.visible) break
    const f = q.userData.fade, b = q.userData.stairBack
    if (typeof f === 'number' && f < UNDER.fade) UNDER.fade = f
    if (typeof b === 'number' && b > UNDER.back) UNDER.back = b
  }
  return UNDER
}

/**
 * Every blob shadow drawn: an instanced quad for each set of layers they're on (the shop's, the room upstairs'), filled from their places
 * the moment before the scene's drawn (its matrices all worked out by then, and after the hearth's guard has put anyone out of the table),
 * so each is under its figure this very frame. Mounted once in the scene.
 */
export const BlobShadows = memo(function BlobShadows() {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const meshes = new Map<number, THREE.InstancedMesh>()
    const meshFor = (mask: number) => {
      let m = meshes.get(mask)
      if (!m) {
        m = new THREE.InstancedMesh(GEO, MAT, CAP)
        m.name = 'blob-shadows'
        m.frustumCulled = false
        m.renderOrder = -1
        m.layers.mask = mask
        m.raycast = () => {}
        m.matrixAutoUpdate = false
        m.count = 0
        scene.add(m)
        meshes.set(mask, m)
      }
      return m
    }
    meshFor(1)
    // (in development: the places and the drawn quads, for the probes to set against each other; item 1627: `dev.plain`, each drawn as it was
    // before its rule (its owner's own size alone), for a probe's shot of the same moment either way)
    const dev = { plain: false }
    if (import.meta.env.DEV) Object.assign(window, { __blob: { anchors: ANCHORS, meshes, dev } })
    const fill = () => {
      for (const m of meshes.values()) m.count = 0
      for (const g of ANCHORS) {
        const u = underOf(g, scene)
        if (!u.shown) continue
        // (item 1585: one fading out at the ground's edge, or in from it, smaller with them (its `k`, set by their walk: 1 whole); none at
        // nothing, so no shadow's left on the ground's edge under nobody. Item 1627, the owner's 「場景有不明陰影」: and as small as its owner's
        // faded, none once their feet are behind the staff door's pane (out on the lot behind the wall, where they really are: the cook down
        // from upstairs, his shadow out over the dark past the earth's edge as the top view saw it), none off the ground the shop's laid (on
        // its floor's layer: upstairs is a room on its own, off by itself) (game/world/groundEdge's shadeShow))
        const e = g.matrixWorld.elements, own = (g.userData.k as number | undefined) ?? 1
        const inward = BLOB_GROUND.inward && (g.layers.mask & 1) !== 0 ? BLOB_GROUND.inward(e[12], e[13], e[14]) : Infinity
        const k = import.meta.env.DEV && dev.plain ? own : shadeShow(own, u.fade, u.back, inward)
        if (k <= 0) continue
        const m = meshFor(g.layers.mask)
        if (m.count >= CAP) continue
        if (k < 1) m.setMatrixAt(m.count++, SHRUNK.copy(g.matrixWorld).scale(SHRINK.set(k, k, 1)))
        else m.setMatrixAt(m.count++, g.matrixWorld)
      }
      for (const m of meshes.values()) m.instanceMatrix.needsUpdate = true
    }
    // (item 1768: hooked in beside the others, kept in through a hot update of one hooked in before it)
    const off = hookRender(scene, 'onBeforeRender', () => fill())
    FILL.again = fill
    return () => {
      off()
      FILL.again = null
      for (const m of meshes.values()) { m.removeFromParent(); m.dispose() }
    }
  }, [scene])
  return null
})
