import { useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { setTip } from '@/scene/interact/hoverTip'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { handOver } from '@/shops/grill/bar'
import { TV_LIST } from '@/data/tvChannels'
import { muteTv, toggleTv, TV } from '@/shops/grill/dining/doorTvSet'
import { getEdit } from '@/shops/grill/edit'

/**
 * The TV's remote on the till (item 1920, the owner's 「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」), from blender/tvremote.py: lying on its back, its
 * buttons up; a click on it switches the TV over the way in on or off, as a click on the set does, the right button its sound (item 1921). In the frame its piece has it: its back's middle at
 * the origin, its power button toward -z.
 */
const URL = import.meta.env.BASE_URL + 'models/tvRemote.glb'
let model: THREE.Object3D | null = null
function remoteOf(gltf: { scene: THREE.Group }) {
  if (model) return model
  const root = gltf.scene.clone(true)
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial, print = src.name === 'RemotePrint'
    // (what's printed on it over its keys, never in them)
    m.material = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map, ...(print ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 } : {}) })
    m.castShadow = m.name === 'RemoteBody'
    m.receiveShadow = true
  })
  inkModel(root, (m) => /^RemotePrint|^RemoteDigits/.test(m.name), { width: 0.0012, weld: true })
  model = mergeByMaterial(root)
  return model
}

/** (easier to point at than it's thick: not drawn) */
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false }), HIT = new THREE.BoxGeometry(0.066, 0.03, 0.21).translate(0, 0.015, 0)

export function TvRemote({ lang }: { lang: Lang }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => remoteOf(gltf), [gltf]), over = useRef(false)
  const says = () => setTip({
    title: tl(lang, '電視遙控器', 'テレビのリモコン', 'The TV remote'),
    // (item 1886: which channel it's on: turned at the set itself, by its right button)
    hint: TV.on ? `${tl(lang, '一樓的電視', '1階のテレビ', 'The TV downstairs')}：${TV_LIST[TV.ch].name[lang]}`.replace('：', lang === 'en' ? ': ' : '：') + (TV.muted
      ? tl(lang, '（靜音中）｜左鍵關掉、右鍵開聲音', '（消音中）｜左クリックで消す、右クリックで音を出す', ' (muted) | Left-click off, right-click sound on')
      : tl(lang, '｜左鍵關掉、右鍵靜音', '｜左クリックで消す、右クリックで消音', ' | Left-click off, right-click mute'))
      : tl(lang, '一樓的電視關著｜左鍵打開', '1階のテレビは消えている｜クリックで点ける', 'The TV downstairs is off | Click to switch it on'),
  })
  return (
    <group name="tv-remote"
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on) return; toggleTv(); if (over.current) says() }}
      onContextMenu={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); e.nativeEvent.preventDefault(); if (getEdit().on) return; muteTv(); if (over.current) says() }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (getEdit().on) return; over.current = true; handOver.onPointerOver(e as never); says() }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => { over.current = false; handOver.onPointerOut(e as never); setTip(null) }}>
      <primitive object={obj} />
      <mesh geometry={HIT} material={HIT_MAT} />
    </group>
  )
}
useGLTF.preload(URL)
