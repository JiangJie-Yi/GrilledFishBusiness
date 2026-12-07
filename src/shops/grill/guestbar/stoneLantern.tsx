// The stone lantern on the gravel left of the way in's steps (item 1260, the owner's 「我在 public/models 有新增
// japanese_stone_lantern.glb，幫我放置在紅圈這，然後把文字「春日社」拿掉，記得重新拓鋪後改檔名。」): blender/stonelantern.py's, the owner's model
// (Sahir Virmani's "Japanese Stone Lantern", CC BY 4.0) made again low, 558 triangles, its colours baked from it and the writing cut down
// its post painted out. Its window's paper lit from within with the door's lanterns (the `door` circuit: lit as the shop opens, out at its
// last order), as theirs is: its own picture its glow, so the lattice over it stays dark; no light of its own. And after dark whatever the
// door's switch (item 1318, the owner's 「石燈晚上也要發亮」: shut at night, before the doors opened or after the last order, it stood dark),
// as a garden's stone lantern is lit at dusk and put out at daybreak: from dusk (17:00) till the dawn's end (06:30).
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { getLights } from '@/scene/render/lightsStore'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { skyAt } from '@/game/world/clock'
import { nameOver } from '@/shops/grill/bar'
import { paperColour } from './lanterns'

const URL = import.meta.env.BASE_URL + 'models/stoneLantern.glb'
useGLTF.preload(URL)
const SAYS = nameOver('【門口】石燈籠', '花崗岩的石燈籠，木框格子紙窗｜天黑就亮，門口的燈籠點亮時也亮')
/** whether it's lit: the door's lanterns lit, or dark out (dusk, night, dawn; item 1318) */
const litNow = () => getLights().door || skyAt(getClock().minute) !== 'day'
/** (item 1316, the owner's 「並把它顏色調亮」) its stone and frame lighter than the baked picture: the picture's colour times this (its paper as
 * it was: its own glow) */
const BODY_LIFT = 2.8

export function StoneLantern() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  // (its stone and frame toon-shaded on their baked picture, as the door's lanterns' caps are; its paper as their paper is, and it alone
  // takes no shadow (the door lanterns' items 120, 125): lit, its glow isn't cut by the eave's)
  const { model, body, paper } = useMemo(() => {
    const r = gltf.scene.getObjectByName('StoneLantern')!.clone(true)
    r.position.set(0, 0, 0)
    let body: THREE.MeshToonMaterial | null = null, paper: THREE.MeshToonMaterial | null = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'StoneLanternPaper') {
        m.material = paper ??= new THREE.MeshToonMaterial({ map: src.map, emissiveMap: src.map, emissive: 0x000000 })
        m.receiveShadow = false
      } else {
        // (its normals baked from the original's, the granite's bumps and the wood's grain, as the stone steps' beside it are (floors.tsx):
        // the loader's own scale kept with them, which turns their green the way three wants it)
        if (!body) {
          body = new THREE.MeshToonMaterial({ map: src.map, normalMap: src.normalMap ?? null })
          body.color.setScalar(BODY_LIFT)
          if (src.normalMap) body.normalScale.copy(src.normalScale)
        }
        m.material = body
        m.receiveShadow = true
      }
      m.castShadow = false
    })
    inkModel(r, () => false, { width: 0.0015, weld: true })
    // (its two ink lines, the stone's and the paper's, one draw)
    mergeByMaterial(r)
    return { model: r, body: body as THREE.MeshToonMaterial | null, paper: paper as THREE.MeshToonMaterial | null }
  }, [gltf])
  // (what's its own, made here, let go with it: the merged ink line and its two materials; the loaded model's shapes and picture are shared,
  // and the ink's material is all the ink lines' of that width)
  useEffect(() => () => {
    const shared = new Set<THREE.BufferGeometry>()
    gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
    model.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.Mesh).isMesh && !shared.has(g)) g.dispose() })
    body?.dispose()
    paper?.dispose()
  }, [gltf, model, body, paper])
  /** how lit it is (0 out .. 1 lit), going to the door's switch (or the dark, litNow) over some 0.4 s, as a flame's lit or put out */
  const lit = useRef(litNow() ? 1 : 0)
  useFrame(({ clock }, dt) => {
    lit.current += ((litNow() ? 1 : 0) - lit.current) * Math.min(1, tick(dt) * 7)
    // (its flame breathing on its own beat, not the hanging lanterns')
    const t = clock.elapsedTime, flame = 0.9 + 0.06 * Math.sin(t * 1.7 + 0.4) + 0.04 * Math.sin(t * 6.4 + 2.0)
    if (paper) paperColour(paper, lit.current, flame, '#fff1cc')
  })
  return (
    <group name="look-stonelantern" {...SAYS}>
      <primitive object={model} />
    </group>
  )
}
