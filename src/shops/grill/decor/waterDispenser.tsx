import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { Steam } from '@/scene/effects/Steam'
import { nameOver, WATER_DISP } from '@/shops/grill/bar'
import { ON_LANG } from '@/shops/grill/dining/ambient'
import { toonOf, useModel } from './meters'

/**
 * The water dispenser (飲水機, item 1717, the owner's 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot-and-cold one by the
 * dining room's wall, plumbed in (its water through the shop's meter, item 1716), a tube of paper cups at its side and a bin for the used
 * ones beside it. Now and then a customer gets up for a cup of water (GuestBar3D's 'water' errand): takes a cup, holds it under the cold
 * tap (pushed in, the water running, WATER_DISP.pourUntil), drinks it there, drops the cup in the bin and goes back to their seat. A wisp
 * of steam off the hot side. blender/waterdispenser.py makes it (waterDispenser.glb, metres; drawn at DISP_SCALE).
 */
const DISP_URL = import.meta.env.BASE_URL + 'models/waterDispenser.glb'
useGLTF.preload(DISP_URL)
/** (blender/waterdispenser.py) its body: across, deep; the recess's taps (x either side), their nozzles' foot, how far out */
const D = 0.33, FRONT = D / 2, TAP_X = 0.055, NOZZLE_Y = 0.545, NOZZLE_Z = FRONT + 0.07 - 0.032, TRAY_Y = 0.42
/** the size it's drawn at in the room (its metres to the room's units): the room's doors' and fridges' own (a door 1.39 high for its 2 m,
 * a fridge 1.62 for its 2), it 0.71 high, its top 7 cm over the wainscot's rail and 22 under the picture over it */
export const DISP_SCALE = 0.75
/** its body's back this far out from the wall's face in the room's units (blender/waterdispenser.py's WALL_GAP behind it, its valve on the
 * wall's face): out past the wainscot's rail (4.5 out from the face) and the skirting (2.6), with 6 mm to spare */
export const DISP_BACK = (D / 2 + 0.068) * DISP_SCALE
/** where a customer stands to use it (out in front of its middle, the model's metres) and the way they come to it from (further out) */
export const DISP_STAND = 0.42, DISP_FROM = 0.85

/** its panel's picture: the two taps' words, hot in red on the left, cold in blue on the right, a word of care for the hot */
const PANEL_W = 256, PANEL_H = 128
const PANEL = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = PANEL_W
  c.height = PANEL_H
  const tex = new THREE.CanvasTexture(c)
  // (the glTF's UVs run top row first: not flipped on upload)
  tex.flipY = false
  tex.colorSpace = THREE.SRGBColorSpace
  return { c, tex }
})()
const WORDS: Record<string, [string, string, string]> = { zh: ['熱水', '冷水', '小心燙'], ja: ['熱湯', '冷水', 'やけど注意'], en: ['HOT', 'COLD', 'CAREFUL: HOT'] }
function drawPanel() {
  if (!PANEL) return
  const g = PANEL.c.getContext('2d')!
  const lang = (document.documentElement.lang || 'zh').slice(0, 2), [hot, cold, care] = WORDS[lang] ?? WORDS.zh
  g.fillStyle = '#eef0f0'; g.fillRect(0, 0, PANEL_W, PANEL_H)
  g.fillStyle = '#2f3437'; g.fillRect(8, 8, PANEL_W - 16, PANEL_H - 16)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `bold ${lang === 'en' ? 30 : 36}px "Arial", "Noto Sans TC", "Noto Sans JP", sans-serif`
  // (each over its tap: the taps 5.5 cm either side of the middle, the panel 23 cm across)
  const at = (x: number) => PANEL_W / 2 + (x / 0.23) * PANEL_W
  g.fillStyle = '#ff5a4a'; g.fillText(hot, at(-TAP_X), 52, 100)
  g.fillStyle = '#58a6ff'; g.fillText(cold, at(TAP_X), 52, 100)
  // (the lights over the words: red for the heater on, blue for the cooler on)
  g.fillStyle = '#ff3b2e'; g.beginPath(); g.arc(at(-TAP_X), 22, 6, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#3d8cff'; g.beginPath(); g.arc(at(TAP_X), 22, 6, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#c9ced1'; g.font = `bold ${lang === 'zh' ? 18 : 15}px "Arial", "Noto Sans TC", "Noto Sans JP", sans-serif`
  g.fillText(care, PANEL_W / 2, 96, PANEL_W - 40)
  PANEL.tex.needsUpdate = true
}
drawPanel()
if (PANEL) ON_LANG.add(drawPanel)
const PANEL_MAT = new THREE.MeshToonMaterial({ map: PANEL?.tex ?? null })
PANEL_MAT.name = 'DispPanelPic'
/** the water running from the cold tap: a thin pale stream, from the nozzle down past the tray's top */
const STREAM_GEO = new THREE.CylinderGeometry(0.004, 0.005, NOZZLE_Y - TRAY_Y + 0.01, 6, 1, true)
STREAM_GEO.translate(0, -(NOZZLE_Y - TRAY_Y + 0.01) / 2, 0)
const STREAM_MAT = new THREE.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.7, depthWrite: false })
STREAM_MAT.name = 'DispStream'
/** how far the cold tap's paddle is pushed back while it pours */
const PUSH = 0.008

const SAYS = nameOver('飲水機', '冷熱飲水機，客人自己倒水喝｜用過的紙杯丟進旁邊的回收桶')

/** the dispenser by the wall (its foot's middle at the origin, its front toward +z, its back WALL_GAP (3 cm) off the wall behind it); its
 * marks for the customers' way to it: \`water-front\` (where they stand), \`water-from\` (where they come to it from), \`water-face\` (its
 * cold tap, which they face) */
export function WaterDispenser() {
  const { model, apart } = useModel(DISP_URL, 'WaterDispenser', { DispPanelPic: PANEL_MAT }, /^(DispPanel|DispRecess|CupBinMouth)$/, ['DispTapCold', 'PaperCup'])
  const tap = apart[0]
  const tapZ = useMemo(() => tap.position.z, [tap])
  const stream = useRef<THREE.Mesh>(null)
  const pressed = useRef(false)
  useFrame(() => {
    const on = performance.now() < WATER_DISP.pourUntil
    if (on === pressed.current) return
    pressed.current = on
    tap.position.z = tapZ - (on ? PUSH : 0)
    if (stream.current) stream.current.visible = on
  })
  return (
    <group name="look-dispenser" scale={DISP_SCALE}>
      <StaticBatch plain><group {...SAYS}><primitive object={model} /></group></StaticBatch>
      <primitive object={tap} />
      <mesh ref={stream} name="water-stream" geometry={STREAM_GEO} material={STREAM_MAT} position={[TAP_X, NOZZLE_Y, NOZZLE_Z]} visible={false} />
      {/* (a wisp of steam off the hot side, rising past the hood's lip) */}
      <Steam position={[-TAP_X, 0.6, FRONT + 0.09]} width={0.06} height={0.22} opacity={0.16} layers={1} face />
      <group name="water-front" position={[0, 0, FRONT + DISP_STAND]} userData={{ marker: true }} />
      <group name="water-from" position={[0, 0, FRONT + DISP_FROM]} userData={{ marker: true }} />
      <group name="water-face" position={[TAP_X, 0, FRONT]} userData={{ marker: true }} />
    </group>
  )
}

/** a paper cup of water in a customer's hand (the dispenser's own cup: its metres at the dispenser's size), its foot at the origin */
export function HeldCup() {
  const gltf = useGLTF(DISP_URL) as unknown as { scene: THREE.Group }
  const cup = useMemo(() => {
    const src = gltf.scene.getObjectByName('PaperCup') as THREE.Mesh
    const m = new THREE.Mesh(src.geometry, toonOf(src.material as THREE.MeshStandardMaterial))
    m.castShadow = false
    return m
  }, [gltf])
  return <group scale={DISP_SCALE}><primitive object={cup} /></group>
}
