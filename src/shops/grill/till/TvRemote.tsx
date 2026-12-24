import { useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { setTip } from '@/scene/interact/hoverTip'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { handOver } from '@/shops/grill/bar'
import { onNow, toggleTv, TV } from '@/shops/grill/dining/doorTvSet'
import { getEdit } from '@/shops/grill/edit'
import { getClock } from '@/ui/kit/clockStore'

/**
 * The TV's remote on the till (the owner's, 12-24: 「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」): lying on its back, its buttons up; a click on it
 * switches the TV over the way in on or off, as a click on the set does. 86 faces: its body's top edge cut all round, its underside left out, a red power button, the volume's and the
 * channel's keys, nine number keys. In the frame its piece has it: its back's middle at the origin, its power button toward -z.
 */
/** its size: a slim remote's (17 cm) at the size the shop's people are (1.3) */
const W = 0.056, L = 0.2, H = 0.016, CUT = 0.004, CORNER = 0.012
/** a key: a box without its underside, let 1 mm into the body */
function key(w: number, h: number, l: number, x: number, z: number) {
  const g = new THREE.BoxGeometry(w, h + 0.001, l)
  g.setIndex(Array.from(g.index!.array).filter((_, i) => i < 18 || i >= 24))
  g.clearGroups()
  return g.translate(x, H + (h - 0.001) / 2, z)
}
/** a shape with nothing of it under the counter's top kept: its underside, never seen, isn't made */
function topOnly(g: THREE.BufferGeometry) {
  const y = g.getAttribute('position'), keep: number[] = []
  for (let i = 0; i < y.count; i += 3) if (Math.max(y.getY(i), y.getY(i + 1), y.getY(i + 2)) > 1e-5) keep.push(i, i + 1, i + 2)
  g.setIndex(keep)
  g.clearGroups()
  const out = g.toNonIndexed()
  g.dispose()
  return out
}
let model: THREE.Object3D | null = null
function remote() {
  if (model) return model
  const root = new THREE.Group()
  const add = (name: string, g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = name === 'RemoteBody'; o.receiveShadow = true; root.add(o) }
  const dark = new THREE.MeshToonMaterial({ color: '#2b2e35' }), pale = new THREE.MeshToonMaterial({ color: '#d9dbe0' }), red = new THREE.MeshToonMaterial({ color: '#d8392f' })
  // (its outline drawn in by the cut, which takes it back out to its full size)
  const w = W / 2 - CUT, l = L / 2 - CUT, c = CORNER - CUT, s = new THREE.Shape()
  s.moveTo(-w + c, -l); s.lineTo(w - c, -l); s.lineTo(w, -l + c); s.lineTo(w, l - c); s.lineTo(w - c, l); s.lineTo(-w + c, l); s.lineTo(-w, l - c); s.lineTo(-w, -l + c)
  s.closePath()
  add('RemoteBody', topOnly(new THREE.ExtrudeGeometry(s, { depth: H - CUT, bevelEnabled: true, bevelThickness: CUT, bevelSize: CUT, bevelSegments: 1, steps: 1 }).rotateX(-Math.PI / 2)), dark)
  add('RemotePower', key(0.013, 0.003, 0.011, 0.0135, -0.078), red)
  add('RemoteVolume', key(0.012, 0.003, 0.034, -0.0135, -0.04), pale)
  add('RemoteChannel', key(0.012, 0.003, 0.034, 0.0135, -0.04), pale)
  for (let i = 0; i < 9; i++) {
    add('RemoteDigit', new THREE.PlaneGeometry(0.0105, 0.0105).rotateX(-Math.PI / 2).translate(((i % 3) - 1) * 0.0145, H + 0.0012, 0.004 + Math.floor(i / 3) * 0.02), pale)
  }
  inkModel(root, (m) => m.name === 'RemoteDigit', { width: 0.0012, weld: true })
  model = mergeByMaterial(root)
  return model
}

/** (easier to point at than it's thick: not drawn) */
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false }), HIT = new THREE.BoxGeometry(W + 0.01, 0.03, L + 0.01).translate(0, 0.015, 0)

export function TvRemote({ lang }: { lang: Lang }) {
  const obj = useMemo(remote, []), over = useRef(false)
  const says = () => setTip({
    title: tl(lang, '電視遙控器', 'テレビのリモコン', 'The TV remote'),
    hint: TV.on ? tl(lang, `一樓的電視開著：${onNow(getClock().minute)}｜左鍵關掉`, '1階のテレビは点いている｜クリックで消す', 'The TV downstairs is on | Click to switch it off')
      : tl(lang, '一樓的電視關著｜左鍵打開', '1階のテレビは消えている｜クリックで点ける', 'The TV downstairs is off | Click to switch it on'),
  })
  return (
    <group name="tv-remote"
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on) return; toggleTv(); if (over.current) says() }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (getEdit().on) return; over.current = true; handOver.onPointerOver(e as never); says() }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => { over.current = false; handOver.onPointerOut(e as never); setTip(null) }}>
      <primitive object={obj} />
      <mesh geometry={HIT} material={HIT_MAT} />
    </group>
  )
}
