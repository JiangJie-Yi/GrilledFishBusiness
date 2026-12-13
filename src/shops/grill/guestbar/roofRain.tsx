import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { NO_RAY } from '@/scene/interact/pickable'
import { roofFlow, roofFlowSpeed, roofWet, wetShade } from '@/game/world/roofRain'
import { RAIN_NOW, FACADE_DROP } from './shopFront'
import { GROUND_WET } from './ground'
import { RAIN_TINT } from './doorRain'
import { FISH_PANS, fishFlow, frontFlows, type Flow } from './roofShape'
import { setTilesWet } from './wetTiles'

/**
 * The rain on the front's roofs (item 1611, the owner's 「雨水落下時，屋頂也會有滑落感，它包含的是整個前段區」, over his picture of the front's
 * eave seen from its end in the rain: the streaks fell past it, and on it nothing moved): the water running down them, and the tiles wet.
 * Down every trough of the front's eave a film of water with trickles running down it, fuller the further they've come, over each lapped
 * edge onto the next course, over the end tiles and down the bargeboard's face, where doorRain's drops let go of its foot. Over the doorway
 * the eave sweeps up (軒唐破風): there its courses rise toward the edge, and the water on them runs back down them to the lap over each,
 * and off sideways along it over the rolls to the shoulders' troughs, which take it on down; what falls on the arch's own top runs down its
 * curve either side. And on the little roofs over the side fish lanterns, down each pan to the eave. Where it runs and how is
 * guestbar/roofShape's (the models' own shapes, measured against them); how much shows and how fast, game/world/roofRain's.
 *
 * Drawn as light on the tiles (added: the sky's in the water, pale by day, dim at night, RAIN_TINT), each way a strip a few millimetres over
 * what it runs on, its picture a film across the trough's middle and its trickles, moved down it as the water runs (only the picture's
 * place changes, a uniform). One mesh for the front, one for each little roof, one material between them, its program made as the scene
 * loads (warmLater); hidden while it's dry. The tiles' darkening with the wet is wetTiles' (their colour only).
 */
// (the picture: across a trough (u) its water's body, most in the middle; down it (v, one repeat) a faint film and three trickles, each a
// bright head with its tail behind it, each a little to one side of the middle; repeated down the way, moved down it)
const TEX_W = 16, TEX_H = 128
const TRICKLES = [{ at: 0.1, len: 0.16, lit: 1, off: -0.05 }, { at: 0.43, len: 0.11, lit: 0.8, off: 0.06 }, { at: 0.71, len: 0.2, lit: 0.95, off: 0.0 }]
const FLOW_TEX = (() => {
  const d = new Uint8Array(TEX_W * TEX_H * 4)
  for (let j = 0; j < TEX_H; j++) {
    const v = (j + 0.5) / TEX_H
    for (let i = 0; i < TEX_W; i++) {
      const u = (i + 0.5) / TEX_W
      let a = 0.13 * Math.exp(-(((u - 0.5) / 0.24) ** 2))
      for (const t of TRICKLES) {
        // (behind its head (d up the way from it, as it runs down: v grows down the roof), its tail; just ahead, its edge)
        const d = (((t.at - v) % 1) + 1) % 1, ahead = (((v - t.at) % 1) + 1) % 1
        const along = d < t.len ? Math.pow(1 - d / t.len, 1.6) : ahead < 0.02 ? 1 - ahead / 0.02 : 0
        a += t.lit * along * Math.exp(-(((u - 0.5 - t.off) / 0.13) ** 2))
      }
      d.set([255, 255, 255, Math.round(255 * Math.min(1, a))], (j * TEX_W + i) * 4)
    }
  }
  const t = new THREE.DataTexture(d, TEX_W, TEX_H)
  t.wrapS = THREE.ClampToEdgeWrapping
  t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
})()
/** the picture's repeats a unit down the way (about 1 trickle every 10 cm), and its rate on what falls (the curtain down the eave's front:
 * stretched, so the same picture's place runs faster down it) */
const V_PER = 3.2, V_FALL = 0.55
/** how bright the water is at its fullest, in the hardest rain */
const FLOW_ALPHA = 0.55
const FLOW_MAT = new THREE.MeshBasicMaterial({ color: RAIN_TINT.day, map: FLOW_TEX, vertexColors: true, transparent: true, opacity: 0, depthWrite: false,
  blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -2 })
FLOW_MAT.name = 'RoofRain'

/** the strips of `flows` as one geometry, raised `dy`; each its own pace a little (its picture's scale) and its own start (its phase), the
 * same every time (`seed`) */
function flowGeometry(flows: Flow[], dy: number, seed: number) {
  let rows = 0, quads = 0
  for (const f of flows) { rows += f.rows.length; quads += (f.rows.length - 1) * 2 }
  const pos = new Float32Array(rows * 9), uv = new Float32Array(rows * 6), col = new Float32Array(rows * 9), idx = new Uint16Array(quads * 6)
  let r = seed >>> 0
  const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296 }
  let n = 0, q = 0
  for (const f of flows) {
    const scale = 0.8 + 0.45 * rnd()
    let v = rnd()
    f.rows.forEach((row, i) => {
      if (i > 0) {
        const a = f.rows[i - 1].pts[1], b = row.pts[1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        // (falling (mostly down): the picture stretched, the trickles quicker)
        v += len * V_PER * scale * (Math.abs(b[1] - a[1]) > 0.7 * len ? V_FALL : 1)
      }
      for (let k = 0; k < 3; k++) {
        const p = row.pts[k], at = (n + k) * 3
        pos[at] = p[0]; pos[at + 1] = p[1] + dy; pos[at + 2] = p[2]
        col[at] = col[at + 1] = col[at + 2] = row.full
        uv[(n + k) * 2] = k / 2; uv[(n + k) * 2 + 1] = v
      }
      if (i > 0) for (const [a, b] of [[0, 1], [1, 2]]) {
        const p0 = n - 3 + a, p1 = n - 3 + b, p2 = n + b, p3 = n + a
        idx.set([p0, p1, p2, p0, p2, p3], q); q += 6
      }
      n += 3
    })
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.computeBoundingSphere()
  return g
}
/** the little roofs' water, in a little roof's own frame: both slopes, every pan (the same for both roofs) */
const FISH_FLOWS = FISH_PANS.flatMap((z) => [fishFlow(-1, z), fishFlow(1, z)])
// (its program made with the scene as it loads (rule 7: nothing compiled in the hours): a copy, never shown, its points as the strips' are)
warmLater(new THREE.Mesh(flowGeometry(FISH_FLOWS.slice(0, 1), 0, 1), FLOW_MAT))

/** a strip mesh of the roof's water: hidden while it's dry, taken by no pointer, out of the room's merge (it's see-through anyway) */
function flowMesh(g: THREE.BufferGeometry, name: string) {
  const m = new THREE.Mesh(g, FLOW_MAT)
  m.name = name
  m.raycast = NO_RAY
  m.renderOrder = 2
  m.visible = false
  m.userData.noWorld = true
  return m
}

/** the water on the front's eave, and the tiles' wet (all the front's roofs': wetTiles), in the front's frame (look-door's: in its Movable) */
export const RoofRain = memo(function RoofRain() {
  const mesh = useMemo(() => flowMesh(flowGeometry(frontFlows(), -FACADE_DROP, 1611), 'roof-rain'), [])
  useEffect(() => () => mesh.geometry.dispose(), [mesh])
  const st = useRef({ sky: '', shade: -1 })
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = RAIN_NOW.k, s = st.current
    // (the tiles wet as soon as it rains, dry again as the ground out front does)
    const shade = wetShade(roofWet(k, GROUND_WET.k))
    if (Math.abs(shade - s.shade) > 1e-3) { s.shade = shade; setTilesWet(shade) }
    const flow = roofFlow(k)
    FLOW_MAT.opacity = FLOW_ALPHA * flow
    mesh.visible = flow > 0
    if (!mesh.visible) return
    const sky = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
    if (sky !== s.sky) { s.sky = sky; FLOW_MAT.color.set(RAIN_TINT[sky] ?? RAIN_TINT.day) }
    // (the water running down: the picture's place moved down the ways, as fast as it runs now)
    FLOW_TEX.offset.y = (FLOW_TEX.offset.y - roofFlowSpeed(k) * V_PER * dt) % 1
  })
  return <primitive object={mesh} />
})

/** the water on one of the little roofs over the side fish lanterns, in its own frame (lanterns' FishLanternSide's: its origin the arm's top
 * under the roof); shown with the front's (RoofRain's), one material between them */
const FISH_GEO = flowGeometry(FISH_FLOWS, 0, 1590)
export const FishRoofRain = memo(function FishRoofRain() {
  const mesh = useMemo(() => flowMesh(FISH_GEO, 'fish-roof-rain'), [])
  useFrame(() => { mesh.visible = FLOW_MAT.opacity > 0 })
  return <primitive object={mesh} />
})
