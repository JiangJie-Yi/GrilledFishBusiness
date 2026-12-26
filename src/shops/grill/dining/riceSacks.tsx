import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { useGLTF } from '@react-three/drei'
import { goOf, RICE_SACK } from '@/game/kitchen/riceBin'
import { askPantry, SUPPLIES, tipOver, type Counter } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { RICE_BIN, sacksBy, sacksSewn, type SackParts } from '@/shops/grill/kitchen/riceStore'

/**
 * The sacks of white rice by the bin (item 1952, the owner's 「米袋模型記得優化一下」; blender/ricesacks.py): two 5 kg paper sacks of two mills' rice, sewn up, one on its back in the lee of the
 * sake barrels and one stood by the bin, slumped a little on its foot: as many as the stock has unopened (kitchen/riceStore), the one stood there the first to go. Whoever pours one into the
 * bin moves it itself (guestbar/ricePour): lifted, its seam pulled off, slack as it empties, folded up and taken away. Pointed at, they say how many there are and what's in the bin; clicked,
 * the stock's opened at the rice
 */
const RICE_URL = import.meta.env.BASE_URL + 'models/riceSacks.glb'
useGLTF.preload(RICE_URL)
/** each one's (0 the one lying, 1 the one stood): its name in the model, its mouth and its foot along its own length (blender/ricesacks.py) */
const SACKS = [{ name: 'RiceSackA', mouth: 0.283, foot: -0.31 }, { name: 'RiceSackB', mouth: 0.229, foot: -0.245 }] as const
/** where they are: along and in from the counter (as DiningRoom's `at` has them), turned from the way things there face, laid on its back, how far up its middle is */
const STOOD = [{ along: 3.37, lay: 3.19, turn: -87, lies: true, up: 0.046 }, { along: 3.39, lay: 2.79, turn: -116, lies: false, up: 0.248 }] as const
/** each one's place and turn as it's stood there, by the counter `c` */
export function sackStands(i: number, c: Counter) {
  const { along, lay, turn, lies, up } = STOOD[i], face = Math.atan2(-c.lay.x, -c.lay.z)
  const at = c.at.clone().addScaledVector(c.along, along + (c.slid ?? 0)).addScaledVector(c.lay, lay)
  return { at: at.setY(at.y + up), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(lies ? -Math.PI / 2 : 0, face + THREE.MathUtils.degToRad(turn), 0, 'YXZ')) }
}

const says = () => {
  const n = SUPPLIES.has('Onigiri')
  if (n < 0) return '煮飯的米・點一下開常溫區補貨'
  const k = sacksSewn(), pots = goOf(RICE_SACK)
  return `還有 ${k} 袋沒開（一袋 5 公斤，${pots} 合）｜${k ? '米桶快沒了就剪開倒進去' : '都倒進米桶了'}｜點一下開常溫區補貨`
}

/** a sack's cloth of its own, made to open and go slack: the model's two shapes mixed into its points here (left to the graphics card, it'd be the one thing in the shop drawn with a
 * program of its own, and never put in with the room's still things) */
function slackCloth(m: THREE.Mesh) {
  const g = m.geometry.clone(), names = m.morphTargetDictionary ?? {}
  const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute
  const p0 = Float32Array.from(pos.array), n0 = Float32Array.from(nor.array)
  const of = (key: string) => { const i = names[key]; return i === undefined ? null : { p: g.morphAttributes.position?.[i], n: g.morphAttributes.normal?.[i] } }
  const open = of('Open'), empty = of('Empty')
  g.morphAttributes = {}
  m.geometry = g
  m.morphTargetInfluences = undefined
  m.morphTargetDictionary = undefined
  const was = { open: 0, empty: 0 }
  return (o: number, e: number) => {
    if (o === was.open && e === was.empty) return
    was.open = o; was.empty = e
    const P = pos.array as Float32Array, N = nor.array as Float32Array
    for (const [out, base, a, b] of [[P, p0, open?.p, empty?.p], [N, n0, open?.n, empty?.n]] as const) {
      for (let i = 0; i < out.length; i++) out[i] = base[i] + (a ? (a.array as Float32Array)[i] * o : 0) + (b ? (b.array as Float32Array)[i] * e : 0)
    }
    pos.needsUpdate = true
    nor.needsUpdate = true
  }
}

export function RiceSacks({ c }: { c: Counter }) {
  const gltf = useGLTF(RICE_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const src = (gltf.scene.getObjectByName('RiceSackA') as THREE.Mesh).material as THREE.MeshStandardMaterial
    // (its inside seen down its mouth, open)
    const mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map, normalMap: src.normalMap, side: THREE.DoubleSide })
    mat.name = 'RiceSackCloth'
    mat.normalScale.copy(src.normalScale)
    const root = new THREE.Group()
    const sacks = SACKS.map(({ name, mouth, foot }) => {
      const all = new THREE.Group()
      all.name = name
      const [cloth, seam, fold] = ['', 'Seam', 'Fold'].map((s) => {
        const m = (gltf.scene.getObjectByName(name + s) as THREE.Mesh).clone()
        m.position.set(0, 0, 0)
        m.material = mat
        m.castShadow = m.receiveShadow = true
        all.add(m)
        return m
      })
      const shape = slackCloth(cloth)
      fold.visible = false
      // (its line on its own points: slack, the line goes slack with it)
      inkModel(all, () => false, { width: 0.004 })
      root.add(all)
      return { all, cloth, seam, fold, mouth, foot, shape, rest: () => {} } as SackParts
    })
    return { root, sacks, mat }
  }, [gltf])
  // (put where they stand: again if the counter's moved)
  useMemo(() => {
    made.sacks.forEach((s, i) => {
      const stands = sackStands(i, c)
      s.rest = () => {
        s.all.position.copy(stands.at)
        s.all.quaternion.copy(stands.turn)
        s.all.scale.setScalar(1)
        s.shape(0, 0)
        s.cloth.visible = s.seam.visible = true
        s.fold.visible = false
        s.seam.position.set(0, 0, 0); s.seam.rotation.set(0, 0, 0); s.seam.scale.setScalar(1)
      }
      s.rest()
    })
  }, [made, c])
  useEffect(() => {
    made.sacks.forEach((s, i) => { RICE_BIN.sacks[i] = s })
    return () => { made.sacks.forEach((s, i) => { if (RICE_BIN.sacks[i] === s) RICE_BIN.sacks[i] = null; s.cloth.geometry.dispose() }); made.mat.dispose() }
  }, [made])
  useFrame(() => {
    // (as many as the stock has unopened; the one in somebody's arms is theirs till it's put away)
    const n = SUPPLIES.has('Onigiri') < 0 ? 2 : sacksBy()
    made.sacks.forEach((s, i) => {
      if (RICE_BIN.inArms === i) return
      const v = n > i
      if (s.all.visible !== v) { if (v) s.rest(); s.all.visible = v }
    })
  })
  return (
    <group onPointerOver={(e) => { if (getEdit().on) return; tipOver('【常溫食材】白米袋', says()).onPointerOver(e) }}
      onPointerOut={(e) => { if (getEdit().on) return; tipOver('【常溫食材】白米袋', '').onPointerOut(e) }}
      onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; askPantry('ambient', 'sack', undefined, 'Onigiri') }}>
      <primitive object={made.root} />
    </group>
  )
}
