// (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」) The washing out on the balcony's pole (game/staff/dormWash: how much of it, where along it each piece is; blender/dormlife.py's DryShirt and
// DryTowel, about the pole's own middle): one draw for the lot of it and one for its lines, the pieces in the order they're hung, as many of them drawn as are out. Each hangs from the pole and stirs in the
// air, most at its foot, its points written again every frame while there's any there: a little cloth, no shader of its own.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CLOTHES, LINE, WASH_ALL, alongLine, dryShape } from '@/game/staff/dormPlaces'
import { tick } from '@/scene/kit/speed'
import { FLOOR } from '@/scene/props/floors'
import { SNAPS } from '@/game/staff/dormPoses'
import { WIND_NOW } from '@/shops/grill/guestbar/windNow'
import { clothFlap } from '@/shops/grill/sounds/restroomSound'
import { AT_HOME } from './homeNow'
import type { Life } from './life'

/** how far below the pole a piece's foot is, about: all of the stir's there, none at the pole */
const LONG = 0.385
/** how far the air carries a foot (m), and how far more just after it's let go of, for how long (1/s) */
const STIR = 0.034, LET_GO = 0.06, SETTLES = 1.5
/** the pieces' shapes and where each one's points are in them; the points as they hang, and how much of the stir each has */
type Cloth = { geo: THREE.BufferGeometry; rest: Float32Array; share: Float32Array; points: number[]; index: number[] }
const ONE = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), HEARD = new THREE.Vector3()
/** (heard: over the pole, or off it) */
const LAID = 0.42
function clothOf(life: Life, line: boolean, own: boolean): Cloth {
  const geos: THREE.BufferGeometry[] = [], points = [0], index = [0]
  for (let n = 0; n < WASH_ALL; n++) {
    const p = life.part(dryShape(n, own), true)!, from = line ? p.ink.geometry : p.geo, g = new THREE.BufferGeometry()
    for (const a of line ? ['position', 'normal'] : ['position', 'normal', 'uv']) g.setAttribute(a, from.attributes[a].clone())
    g.setIndex(from.index ? [...from.index.array] : [...Array(from.attributes.position.count).keys()])
    // (the clothes on their hangers across the pole, a towel pegged along it)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(LINE.x, LINE.y, alongLine(n)), new THREE.Quaternion().setFromAxisAngle(Y, n < CLOTHES ? 0 : Math.PI / 2), ONE))
    geos.push(g)
    points.push(points[n] + g.attributes.position.count); index.push(index[n] + g.index!.count)
  }
  const geo = mergeGeometries(geos)!
  for (const g of geos) g.dispose()
  const at = geo.attributes.position as THREE.BufferAttribute, rest = Float32Array.from(at.array), share = new Float32Array(at.count)
  for (let i = 0; i < at.count; i++) share[i] = Math.min(1.1, Math.max(0, (LINE.y - rest[i * 3 + 1]) / LONG)) ** 1.5
  at.setUsage(THREE.DynamicDrawUsage)
  geo.computeBoundingSphere()
  return { geo, rest, share, points, index }
}

/** `tip`: what it says pointed at, and what a click on it does (DormRoom's, one of the room's things) */
export function Airing({ life, mat, tip }: { life: Life; mat: THREE.Material; tip: ThreeElements['mesh'] }) {
  // (the owner's own washing, nobody living in: another day, somebody moved in, theirs)
  const [own, setOwn] = useState(() => !!AT_HOME.h.line.plan?.own)
  const made = useMemo(() => {
    const cloth = clothOf(life, false, own), line = clothOf(life, true, own), a = new THREE.Mesh(cloth.geo, mat), b = new THREE.Mesh(line.geo, life.part(dryShape(0), true)!.ink.material)
    a.name = 'dorm-airing'; b.name = 'dorm-airing-ink'
    a.castShadow = a.receiveShadow = true
    a.raycast = b.raycast = () => {}
    const g = new THREE.Group()
    g.add(a, b)
    g.visible = false
    return { g, lots: [cloth, line] }
  }, [life, mat, own])
  useEffect(() => () => { for (const l of made.lots) l.geo.dispose() }, [made])
  const st = useRef({ t: 0, out: -1, since: new Float32Array(WASH_ALL).fill(99) }), box = useRef<THREE.Mesh>(null)
  // (nothing there to point at while there's none out)
  const felt = useMemo(() => function (this: THREE.Mesh, r: THREE.Raycaster, hits: THREE.Intersection[]) { if (made.g.visible) THREE.Mesh.prototype.raycast.call(this, r, hits) }, [made])
  useFrame((_, delta) => {
    const s = st.current, dt = tick(delta), out = AT_HOME.h.line.out
    s.t += dt
    // (whose it is: only told apart with something out there)
    if (out && !!AT_HOME.h.line.plan?.own !== own) { setOwn(!own); s.out = -1; return }
    // (heard: a piece shaken out before it goes up)
    for (const p of AT_HOME.h.who.values()) {
      const b = p.act === 'air' && !p.way ? p.beats[p.n] : null
      if (b?.pose !== 'air') continue
      if (SNAPS.some((at) => p.t >= at && p.t - dt < at)) clothFlap(made.g.localToWorld(HEARD.set(p.x, 0.5, p.z)))
      break
    }
    if (out !== s.out) {
      if (s.out >= 0 && Math.abs(out - s.out) === 1) clothFlap(made.g.localToWorld(HEARD.set(LINE.x, LINE.y, alongLine(Math.max(out, s.out) - 1))), LAID)
      // (one just over the pole swings as it's let go of; those found there hang still)
      if (s.out >= 0 && out === s.out + 1) s.since[out - 1] = 0
      s.out = out
      made.g.visible = out > 0
      for (const l of made.lots) l.geo.setDrawRange(0, l.index[out])
      const b = box.current
      if (b && out) { const z0 = alongLine(out - 1) - (out > CLOTHES ? 0.12 : 0.06), z1 = alongLine(0) + 0.06; b.position.set(LINE.x, LINE.y - LONG / 2 + 0.02, (z0 + z1) / 2); b.scale.set(0.36, LONG + 0.06, z1 - z0) }
    }
    if (!out || !FLOOR.up) return
    const t = s.t, air = 0.45 + 0.55 * Math.max(0, Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1.3)) + 1.2 * WIND_NOW.k
    for (let n = 0; n < out; n++) {
      s.since[n] += dt
      const go = s.since[n] < 4 ? LET_GO * Math.exp(-SETTLES * s.since[n]) * Math.sin(s.since[n] * 7) : 0
      // (one after another along the pole, as the air goes by them; the clothes swing along it, a towel out from it)
      const w = t * 1.9 - n * 0.75, on = STIR * air * (0.4 + 0.6 * Math.sin(w) + 0.25 * Math.sin(w * 2.3 + n)) + go, by = STIR * 0.35 * air * Math.sin(w * 1.4 + n * 2.1)
      const dx = n < CLOTHES ? by : on, dz = n < CLOTHES ? on : by
      for (const l of made.lots) {
        const p = l.geo.attributes.position.array as Float32Array
        for (let i = l.points[n]; i < l.points[n + 1]; i++) { const k = l.share[i]; p[i * 3] = l.rest[i * 3] + dx * k; p[i * 3 + 2] = l.rest[i * 3 + 2] + dz * k }
      }
    }
    for (const l of made.lots) l.geo.attributes.position.needsUpdate = true
  })
  return (
    <group>
      <primitive object={made.g} />
      <mesh ref={box} visible={false} raycast={felt} {...tip}><boxGeometry args={[1, 1, 1]} /></mesh>
    </group>
  )
}
