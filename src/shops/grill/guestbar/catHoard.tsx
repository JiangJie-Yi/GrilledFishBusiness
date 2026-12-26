// What the cats' stand's cupboard is stuffed with (item 1397, the owner's, 2026-12-09: 「底下塞滿金幣」, its inside ringed): koban from side to side, up
// behind its two sliding doors nearly to its ceiling; since item 1471 (the owner's, 2026-12-11: 「裡面僅需要金幣+寶箱，其他模型不用」) nothing
// else in there but the treasure chest (藏寶箱; a senryo-bako, 千両箱) behind the left door, its lid open, heaped over its rim with them (the cats' paulownia box and the spare
// felt gone). Each was laid by itself on those under it in Blender (blender/catstand.py's koban_heap), through no other; here they're one draw
// (their ink lines one more, item 1830), the coin's own picture on each (item 1471, the owner's 「金幣你幫我另外畫」: catstand.py's coin_picture; the
// big koban's (decor/Koban) before), and only while a door's open at all. A door drawn back from them, they chink and glint one after another, then one now and then
// for as long as it's open; under the pointer they're named, and at a click those there are knocked up a little and fall back.
// (Item 1879, the owner's 「Hover寶箱才會觸發cursor，然後是一個手勢，點開寶箱會打開介面，有格子的那種，大概4x3。」) The chest alone puts up the hand, and
// lights; a click on it opens what's kept in it (ui/panels/TreasureBox), its koban knocked as well.
import { useMemo, useRef, type RefObject } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { handOver } from '@/shops/grill/bar'
import { glowLeave, glowOnly, HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { kobanGold, SPARK_TEX } from '@/shops/grill/decor/Koban'
import { getEdit } from '@/shops/grill/edit'
import { jingleSound } from '@/shops/grill/sounds/coinSound'
import { openTreasureBox } from '@/ui/kit/treasureStore'

/** the two doors as they stand (genkan.tsx's CatStandDoors): which are to be open, and how far each is (0 shut .. 1); the first the right one, over z from
 * 0 up, the second the left */
export type CatDoors = { open: boolean[]; k: number[] }

/** the opening the doors slide in: its front, its foot and its top, half its length (blender/catstand.py's OPEN_Z, OPEN_Y) */
const OPENING = { x: -0.34, y: [0.045, 0.228], z: 0.4 } as const
/** (item 1471) the chest behind the left door, the koban heaped over its rim and its lid open back over them (blender/catstand.py's CHEST_X, CHEST_Y,
 * CHEST_H, LID_OPEN; the game's z blender's -y): the pointer on it, or on those in it, names it */
const CHEST = new THREE.Box3(new THREE.Vector3(-0.296, 0.045, -0.336), new THREE.Vector3(-0.154, 0.224, -0.064))
const HEAP_TIP = { title: '滿櫃的小判金幣', hint: '招財貓守著的金庫・點一下撥一撥' }, CHEST_TIP = { title: '裝滿小判的藏寶箱', hint: '招財貓守著的金庫・點一下看收藏的寶物' }
/** how light a coin's drawn, so much of the opening before its face (`light`, 0 none .. some 0.6): those deep in, or turned to the back, darker, never
 * black */
const shadeOf = (light: number) => 0.42 + 0.58 * Math.min(1, (light / 0.35) ** 0.45)
const NO_RAY = () => {}
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0)
const M = new THREE.Matrix4(), TURN = new THREE.Matrix4(), TINT = new THREE.Color(), RAY = new THREE.Raycaster()

/** (item 1830, the owner's 「只要是可以互動的物件，均有邊線」: a click knocks them) the ink line round each: how far past the coin (the stand's metres),
 * its material (coalLayer's kind: every copy's back faces, one draw) */
const LINE = 0.001, LINE_MAT = new THREE.MeshBasicMaterial({ color: '#3b2a20', side: THREE.BackSide })
/** its shape: the coin's own outline that much wider all round, over it and under it (the coin itself has no back, it's never seen) */
function lineOf(coin: THREE.BufferGeometry) {
  const p = coin.getAttribute('position') as THREE.BufferAttribute, half = new THREE.Box3().setFromBufferAttribute(p).max.y, rim = new Map<string, THREE.Vector2>()
  for (let i = 0; i < p.count; i++) rim.set(`${p.getX(i).toFixed(5)},${p.getZ(i).toFixed(5)}`, new THREE.Vector2(p.getX(i), p.getZ(i)))
  const pts = [...rim.values()].sort((a, b) => a.angle() - b.angle()), n = pts.length
  // (each corner out along both its sides, so the sides go out by LINE)
  const side = pts.map((a, i) => { const d = pts[(i + 1) % n].clone().sub(a).normalize(); return new THREE.Vector2(d.y, -d.x) })
  const out = pts.map((a, i) => { const u = side[(i + n - 1) % n], v = side[i]; return a.clone().add(u.clone().add(v).multiplyScalar(LINE / (1 + u.dot(v)))) })
  const h = 2 * (half + LINE)
  return new THREE.ExtrudeGeometry(new THREE.Shape(out), { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, h / 2, 0)
}

/** the heap out of the stand's model: one coin (CatKoban: its face up, its length along z), drawn wherever CatKobanSpots has a triangle for one (its
 * corners the coin's middle, from there along its width, along its length; its colour how much light comes to it) */
function heapOf(scene: THREE.Object3D) {
  const coin = scene.getObjectByName('CatKoban') as THREE.Mesh | undefined, spots = scene.getObjectByName('CatKobanSpots') as THREE.Mesh | undefined
  if (!coin || !spots) return null
  const p = spots.geometry.getAttribute('position'), c = spots.geometry.getAttribute('color'), ix = spots.geometry.index, n = (ix ? ix.count : p.count) / 3
  const half = new THREE.Box3().setFromBufferAttribute(coin.geometry.getAttribute('position') as THREE.BufferAttribute).max
  // (a deeper gold than the one standing over them in the open: so many together in its pale one were like biscuits; and less of its glow: in here it's
  // the shade on each that tells one from the next)
  // (item 1471: on each its own picture and relief, drawn for it (blender/catstand.py's coin_picture) in the big koban's colours, not that one's own)
  const own = coin.material as THREE.MeshStandardMaterial
  const heap = new THREE.InstancedMesh(coin.geometry, kobanGold({ color: new THREE.Color(1, 0.79, 0.38), metalness: 0.65, envMapIntensity: 0.85, emissiveIntensity: 0.5,
    ...(own.map && { map: own.map, emissiveMap: own.map }), ...(own.normalMap && { normalMap: own.normalMap, normalScale: own.normalScale }) }), n)
  const coins: { home: THREE.Matrix4; mid: THREE.Vector3; face: THREE.Vector3; light: number; room: number }[] = []
  for (let i = 0; i < n; i++) {
    const [a, b, d] = [0, 1, 2].map((k) => (ix ? ix.getX(i * 3 + k) : i * 3 + k))
    A.fromBufferAttribute(p, a)
    B.fromBufferAttribute(p, b).sub(A).normalize()
    C.fromBufferAttribute(p, d).sub(A).normalize()
    N.crossVectors(B, C)
    const light = c ? c.getX(a) : 0.2, high = Math.abs(B.y) * half.x + Math.abs(N.y) * half.y + Math.abs(C.y) * half.z
    const home = new THREE.Matrix4().makeBasis(B, N, C.negate()).setPosition(A)
    heap.setMatrixAt(i, home)
    heap.setColorAt(i, TINT.setScalar(shadeOf(light)))
    coins.push({ home, mid: A.clone(), face: N.clone(), light, room: Math.max(0, OPENING.y[1] - 0.001 - A.y - high) })
  }
  heap.name = 'cat-hoard'
  heap.castShadow = false
  heap.receiveShadow = true
  heap.visible = false
  heap.raycast = NO_RAY
  // (their lines moved as they are: the same places)
  const line = new THREE.InstancedMesh(lineOf(coin.geometry), LINE_MAT, n)
  line.instanceMatrix = heap.instanceMatrix
  line.name = 'cat-hoard-ink'
  line.castShadow = line.receiveShadow = false
  line.raycast = NO_RAY
  line.userData.inked = true
  heap.add(line)
  // (the ones in the light, where a glint can be)
  const bright = coins.map((_, i) => i).sort((x, y) => coins[y].light - coins[x].light).slice(0, Math.ceil(n * 0.45))
  return { heap, coins, bright }
}

/** a glint's length (s), how many can shine at once, the wait between them with a door open (a range), and how many run one after another, how quick, as
 * one's opened */
const GLINT = { s: 0.55, n: 4, gap: [1.4, 3.4], burst: 7, quick: 0.09 } as const
/** a click on them: how far round it they're knocked (the stand's metres), how high at its middle, how long each takes to lie still, how far it spreads a
 * second, how much they tip */
const KNOCK = { r: 0.07, up: 0.01, s: 0.42, run: 0.5, tip: 0.2 } as const
/** up and down again, and once more lower, over its time (`k` 0..1) */
const bounce = (k: number) => (k <= 0 || k >= 1 ? 0 : k < 0.62 ? 1 - ((k - 0.31) / 0.31) ** 2 : 0.28 * (1 - ((k - 0.81) / 0.19) ** 2))

/** `chest`: the treasure chest, drawn on its own (genkan's catStandOf) */
export function CatHoard({ scene, chest, doors }: { scene: THREE.Object3D; chest: THREE.Object3D; doors: RefObject<CatDoors> }) {
  const made = useMemo(() => heapOf(scene), [scene])
  const root = useRef<THREE.Group>(null)
  const sparks = useRef<(THREE.Sprite | null)[]>([])
  /** the doors as they were, its own time, when the next glint's due, how many more run on from it, when each sprite's began (-1 none) and the coin the next is
   * to be on (-1 any), the coins knocked, whether the pointer's on them, and whether it's on the chest */
  const now = useRef({ was: [false, false], t: 0, next: 0, left: 0, at: [-1, -1, -1, -1], on: -1, knocked: [] as { i: number; t: number; up: number; tip: number }[], hov: false, chest: false })
  useFrame((_, dt) => {
    const d = doors.current, o = now.current
    if (!made || !d) return
    const seen = d.k[0] > 0 || d.k[1] > 0
    if (made.heap.visible !== seen) made.heap.visible = chest.visible = seen
    for (let i = 0; i < 2; i++) {
      if (d.open[i] && !o.was[i]) { o.left = GLINT.burst; o.next = o.t + 0.12 }
      o.was[i] = d.open[i]
    }
    if (!seen) { for (const q of sparks.current) if (q?.visible) q.visible = false; return }
    const step = Math.min(dt, 0.1)
    o.t += step
    if (o.t >= o.next && (d.open[0] || d.open[1])) {
      const k = o.at.indexOf(-1), q = k < 0 ? null : sparks.current[k]
      if (q) {
        // (on one in the light behind the door that's open)
        let i = o.on
        for (let tries = 0; i < 0 || (o.on < 0 && tries < 8 && made.coins[i].mid.z > 0 !== d.open[0]); tries++) i = made.bright[Math.floor(Math.random() * made.bright.length)]
        o.on = -1
        const { home, mid, face } = made.coins[i]
        B.setFromMatrixColumn(home, 0)
        C.setFromMatrixColumn(home, 2)
        q.position.copy(mid).addScaledVector(face, 0.006).addScaledVector(B, (Math.random() - 0.5) * 0.03).addScaledVector(C, (Math.random() - 0.5) * 0.05)
        q.userData.size = 0.045 + Math.random() * 0.035
        o.at[k] = o.t
      }
      if (o.left > 0) { o.left--; o.next = o.t + GLINT.quick * (0.6 + Math.random() * 0.8) } else o.next = o.t + GLINT.gap[0] + Math.random() * (GLINT.gap[1] - GLINT.gap[0])
    }
    for (let k = 0; k < GLINT.n; k++) {
      const q = sparks.current[k]
      if (!q || o.at[k] < 0) continue
      const e = (o.t - o.at[k]) / GLINT.s
      if (e >= 1) { q.visible = false; o.at[k] = -1; continue }
      // (as the big koban's: up quick and away slower, turning a little as it shines)
      const v = Math.sin(Math.PI * Math.min(1, e * 1.6)) * (1 - e * 0.3)
      q.visible = true
      q.material.opacity = v
      q.material.rotation = e * 0.6
      q.scale.setScalar(q.userData.size * (0.3 + 0.7 * v))
    }
    if (o.knocked.length) {
      for (const c of o.knocked) {
        c.t += step
        const k = bounce(c.t / KNOCK.s)
        M.copy(made.coins[c.i].home)
        if (k > 0) { M.multiply(TURN.makeRotationAxis(X, c.tip * k)); M.elements[13] += c.up * k }
        made.heap.setMatrixAt(c.i, M)
      }
      made.heap.instanceMatrix.needsUpdate = true
      if (o.knocked.every((c) => c.t >= KNOCK.s)) o.knocked.length = 0
    }
  })
  if (!made) return null
  type Ev = ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>
  /** whether the pointer's at them: in through the opening, a door open, not through the wood round it; the coin it's on, -1 none (`TOUCH` where) */
  const at = (e: Ev) => {
    const d = doors.current, r = root.current
    if (!d || !r || getEdit().on || !(d.open[0] || d.open[1])) return null
    RAY.ray.copy(e.ray).applyMatrix4(M.copy(r.matrixWorld).invert())
    const { origin: f, direction: v } = RAY.ray, k = (OPENING.x - f.x) / v.x, y = f.y + k * v.y, z = f.z + k * v.z
    return v.x > 0 && y > OPENING.y[0] && y < OPENING.y[1] && Math.abs(z) < OPENING.z ? { d, r } : null
  }
  const under = (e: Ev) => {
    const hits: THREE.Intersection[] = []
    RAY.ray.copy(e.ray)
    THREE.InstancedMesh.prototype.raycast.call(made.heap, RAY, hits)
    return hits.sort((x, y) => x.distance - y.distance)[0]
  }
  /** (item 1471) whether the pointer's on the chest or the koban in it, not on those before it or round it: the chest met before any coin, or the
   * coin it's on in the chest */
  const onChest = (e: Ev) => {
    const r = root.current
    if (!r) return false
    const hit = under(e)
    RAY.ray.copy(e.ray).applyMatrix4(M.copy(r.matrixWorld).invert())
    const into = RAY.ray.intersectBox(CHEST, B)
    if (!into) return false
    if (!hit) return true
    r.worldToLocal(A.copy(hit.point))
    return CHEST.containsPoint(A) || into.distanceToSquared(RAY.ray.origin) <= A.distanceToSquared(RAY.ray.origin)
  }
  /** the hand and the light, on the chest and nothing else in there */
  const hand = (on: boolean, e: ThreeEvent<PointerEvent>) => {
    if (now.current.chest === on || (on && HOVER.paused)) return
    now.current.chest = on
    if (on) { handOver.onPointerOver(e); glowOnly(chest) } else { handOver.onPointerOut(e); glowLeave(chest) }
  }
  const leave = (e: ThreeEvent<PointerEvent>) => {
    if (!now.current.hov) return
    now.current.hov = false
    hand(false, e)
    setTip(null)
  }
  const point = (e: ThreeEvent<PointerEvent>) => {
    const o = now.current
    if (!at(e)) return leave(e)
    e.stopPropagation()
    if (!o.hov) {
      o.hov = true
      // (one glints as the pointer comes to it)
      o.on = under(e)?.instanceId ?? -1
      o.next = Math.min(o.next, o.t)
    }
    const on = onChest(e)
    hand(on, e)
    aimTip(e)
    setTip(on ? CHEST_TIP : HEAP_TIP)
  }
  const knock = (e: ThreeEvent<MouseEvent>) => {
    const o = now.current, here = at(e)
    if (!here) return
    e.stopPropagation()
    const hit = under(e)
    here.r.worldToLocal(A.copy(hit?.point ?? e.point))
    for (const c of o.knocked) made.heap.setMatrixAt(c.i, made.coins[c.i].home)
    o.knocked.length = 0
    made.coins.forEach((c, i) => {
      const far = c.mid.distanceTo(A), k = 1 - far / KNOCK.r
      if (k > 0) o.knocked.push({ i, t: -far / KNOCK.run, up: Math.min(c.room, KNOCK.up * k), tip: (Math.random() - 0.5) * 2 * KNOCK.tip * k })
    })
    made.heap.instanceMatrix.needsUpdate = true
    o.on = hit?.instanceId ?? -1
    o.left = 3
    o.next = o.t
    jingleSound(e.point, 5 + Math.min(6, o.knocked.length >> 1), 0.42)
    if (onChest(e)) { setTip(null); openTreasureBox() }
  }
  return (
    <group ref={root}>
      <primitive object={made.heap} />
      <primitive object={chest} />
      {[0, 1, 2, 3].map((k) => (
        <sprite key={k} ref={(q) => { sparks.current[k] = q }} name="hoard-spark" visible={false} raycast={NO_RAY} renderOrder={6}>
          <spriteMaterial map={SPARK_TEX} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
      {/* (what takes the pointer: an unseen box over the coins' front, behind the doors, which are before it wherever they are) */}
      <mesh visible={false} position={[-0.25, 0.137, 0]} onPointerOver={point} onPointerMove={point} onPointerOut={leave} onClick={knock}>
        <boxGeometry args={[0.11, 0.18, 0.78]} />
      </mesh>
    </group>
  )
}
