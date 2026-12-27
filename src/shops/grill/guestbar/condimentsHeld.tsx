import { memo, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DAB, DAB_DONE, SHAKES, type Condiment } from '@/game/guests/condiments'
import { NO_RAY } from '@/scene/interact/pickable'
import { warmLater } from '@/scene/render/Prewarm'
import { BarPiece } from '@/shops/grill/roasting/barTableware'
import { useCarriedFrame } from './carried'
import { CAP_OPEN, COND_MODEL, CONDIMENTS, HELD_MOST, HOT_BIG } from './condiments'

/** the soy's fall: its colour, how thick at the spout; the seven spice's: how many flakes, how big, their colours (chilli, sesame, nori, orange peel) */
const SOY = new THREE.MeshBasicMaterial({ color: '#2b0f07' }), FLAKE = new THREE.MeshBasicMaterial({ color: '#ffffff' })
const FALL = new THREE.CylinderGeometry(0.0011, 0.0017, 1, 6, 1, true).translate(0, -0.5, 0), BIT = new THREE.BoxGeometry(1, 0.35, 1)
const FLAKES = 14, HUES = ['#c23a1a', '#d9531e', '#e0c48a', '#c23a1a', '#39402a', '#e08a2c'].map((c) => new THREE.Color(c))
const flakesOf = (n: number) => {
  const m = new THREE.InstancedMesh(BIT, FLAKE, n)
  for (let i = 0; i < n; i++) m.setColorAt(i, HUES[i % HUES.length])
  m.count = 0
  m.frustumCulled = false
  m.raycast = NO_RAY
  m.name = 'spice-flakes'
  return m
}
// (none falls till a customer pours the night's first: their programs made with the shop's)
if (typeof document !== 'undefined') { const f = flakesOf(1); f.count = 1; warmLater(f); warmLater(new THREE.Mesh(FALL, SOY)) }
const M = new THREE.Matrix4(), INV = new THREE.Matrix4(), S = new THREE.Matrix4(), V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), K = new THREE.Vector3()
const KINDS: readonly Condiment[] = ['soy', 'spice', 'wasabi']
/** (item 1967) as many dabs of wasabi in the soy as there are places; how much of one's left once it's stirred in */
const DABS_MOST = 10, STIRRED = 0.62
const roll = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }

/**
 * (item 1870) The shared soy pitchers and gourds of seven spice up in the customers' hands (guestbar/condiments: where each is, the hand on it), HELD_MOST of each
 * at once at the most; the gourd's stopper flipped open at its back as it's brought over; the soy in a thread down into the dish, the spice in a pinch at each
 * shake. (Item 1967) The wasabi's spoon as well, a dab on its scoop from the pot to their soy; and the dabs let down in the dishes, there till the soy's cleared.
 * Drawn after the figures, by the same clock as their hands. Nothing's shown while none's out: no draw.
 */
export const CondimentsHeld = memo(function CondimentsHeld() {
  const root = useRef<THREE.Group>(null)
  const held = useRef<Record<Condiment, (THREE.Group | null)[]>>({ soy: [], spice: [], wasabi: [] })
  const falls = useRef<(THREE.Mesh | null)[]>([])
  const caps = useRef<(THREE.Object3D | undefined)[]>([])
  const scoops = useRef<(THREE.Group | null)[]>([]), dabs = useRef<(THREE.Group | null)[]>([])
  const flakes = useMemo(() => flakesOf(FLAKES * HELD_MOST), [])
  const was = useRef(false), ver = useRef(-1)
  useCarriedFrame(() => {
    const r = root.current
    if (!r || (!CONDIMENTS.held.size && !was.current && ver.current === CONDIMENTS.ver)) return
    was.current = CONDIMENTS.held.size > 0
    ver.current = CONDIMENTS.ver
    const n: Record<Condiment, number> = { soy: 0, spice: 0, wasabi: 0 }
    let bits = 0, stir = -1, stirred = 0
    r.updateWorldMatrix(true, false)
    INV.copy(r.matrixWorld).invert()
    for (const h of CONDIMENTS.held.values()) {
      const { kind } = h.plan, i = n[kind], g = held.current[kind][i], shelf = CONDIMENTS.shelf.get(h.shelf)
      if (!g || !shelf || !h.beat.held) continue
      n[kind]++
      // (its shelf's frame, in this one)
      S.multiplyMatrices(INV, shelf)
      g.matrix.multiplyMatrices(S, h.m)
      g.matrixWorldNeedsUpdate = true
      g.visible = true
      const pour = h.beat.pour, fall = falls.current[i]
      if (kind === 'wasabi') {
        // (a dab on it from its turn in the heap till it's let go of in the soy; the one in the dish going down as it's stirred in)
        const on = scoops.current[i]
        if (on) { on.visible = h.k > (DAB.out + DAB.dig) / 2 && h.k < DAB_DONE; on.scale.setScalar(h.plan.hot ? HOT_BIG : 1) }
        if (h.k >= DAB_DONE) { stir = h.seat; stirred = Math.min(1, Math.max(0, (h.k - DAB_DONE) / (DAB.pour - DAB_DONE))) }
      } else if (kind === 'soy') {
        if (!fall) continue
        fall.visible = pour >= 0
        if (pour < 0) continue
        // (down from the lip as it begins, off it as it ends)
        P.copy(h.lip).applyMatrix4(h.m)
        const drop = Math.max(0.004, P.y - h.to.y), from = Math.max(0, (pour - 0.86) / 0.14) * drop, to = Math.min(1, pour / 0.14) * drop
        fall.matrix.multiplyMatrices(S, M.compose(V.set(P.x, P.y - from, P.z), Q.identity(), K.set(1, Math.max(0.0005, to - from), 1)))
        fall.matrixWorldNeedsUpdate = true
      } else {
        const cap = caps.current[i] ??= g.getObjectByName('BarShichimiCap')
        if (cap) cap.rotation.x = CAP_OPEN * h.beat.open
        if (pour < 0) continue
        // (a pinch of them at each shake, each falling its own way onto the food, lying there a moment)
        P.copy(h.lip).applyMatrix4(h.m)
        for (let j = 0; j < FLAKES; j++) {
          const shake = j % SHAKES, t = (pour * SHAKES - shake - 0.25 - 0.3 * roll(j + h.id)) / 0.9
          if (t <= 0 || t > 1.6) continue
          const f = Math.min(1, t), a = roll(j * 3 + h.id) * 2 * Math.PI, w = 0.004 + 0.026 * roll(j * 7 + h.id) * f
          V.set(P.x + Math.cos(a) * w, P.y + (h.to.y - P.y) * f * f, P.z + Math.sin(a) * w)
          Q.setFromEuler(E.set(a, t * 6, a * 2))
          const size = 0.0036 + 0.0024 * roll(j * 11)
          flakes.setMatrixAt(bits, M.compose(V, Q, K.setScalar(size)).premultiply(S))
          flakes.setColorAt(bits, HUES[(j + h.id) % HUES.length])
          bits++
        }
      }
    }
    for (const kind of KINDS) for (let i = n[kind]; i < HELD_MOST; i++) {
      const g = held.current[kind][i]
      if (g) g.visible = false
      if (kind === 'soy' && falls.current[i]) falls.current[i]!.visible = false
    }
    flakes.count = bits
    flakes.visible = bits > 0
    if (bits) { flakes.instanceMatrix.needsUpdate = true; if (flakes.instanceColor) flakes.instanceColor.needsUpdate = true }
    // (the dabs in the dishes: each at its place, less of it once it's stirred in)
    let d = 0
    for (const [seat, dab] of CONDIMENTS.dabs) {
      const g = dabs.current[d]
      if (!g) break
      const size = dab.big * (dab.to === 'plate' ? 1 : 1 - (1 - STIRRED) * (seat === stir ? stirred : 1))
      g.matrix.compose(V.copy(dab.at).applyMatrix4(INV), Q.setFromAxisAngle(K.set(0, 1, 0), dab.id * 2.4), K.setScalar(size))
      g.matrixWorldNeedsUpdate = true
      g.visible = true
      d++
    }
    for (; d < DABS_MOST; d++) if (dabs.current[d]) dabs.current[d]!.visible = false
  })
  return (
    <group ref={root} name="condiments-held">
      {KINDS.map((kind) => Array.from({ length: HELD_MOST }, (_, i) => (
        <group key={`${kind}${i}`} ref={(g) => { held.current[kind][i] = g }} visible={false} matrixAutoUpdate={false}>
          <BarPiece name={COND_MODEL[kind]} />
          {kind === 'wasabi' && <group ref={(g) => { scoops.current[i] = g }} position={[0, -0.001, 0.0012]} rotation-x={-Math.PI / 2}><BarPiece name="BarWasabiDab" /></group>}
        </group>
      )))}
      {Array.from({ length: DABS_MOST }, (_, i) => <group key={`dab${i}`} ref={(g) => { dabs.current[i] = g }} visible={false} matrixAutoUpdate={false}><BarPiece name="BarWasabiDab" /></group>)}
      {Array.from({ length: HELD_MOST }, (_, i) => <mesh key={i} ref={(m) => { falls.current[i] = m }} geometry={FALL} material={SOY} visible={false} matrixAutoUpdate={false} raycast={NO_RAY} name="soy-fall" />)}
      <primitive object={flakes} />
    </group>
  )
})
