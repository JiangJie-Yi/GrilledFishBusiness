import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { Steam } from '@/scene/effects/Steam'
import { nameOver, WATER_DISP } from '@/shops/grill/bar'
import { ON_LANG } from '@/shops/grill/dining/ambient'
import { CUPS_TOTAL } from '@/game/service/waterCups'
import { toonOf, useModel } from './meters'

/**
 * The water dispenser (飲水機, item 1717, the owner's 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot, warm and cold one
 * by the dining room's wall, plumbed in (its water through the shop's meter, item 1716), and beside it a little wooden stand for the cups:
 * the shop's stainless tumblers (game/service/waterCups), the clean ones upside down in two stacks on its tray, the used ones nested in its
 * tub, as many of each as there are (WATER_DISP.cups). Now and then a customer gets up for a cup of water (GuestBar3D's 'water' errand):
 * takes a cup, holds it under the cold or the warm tap (pushed in, the water running, WATER_DISP.pourUntil), and drinks it there and puts
 * it in the tub, or takes it back to their seat. A wisp of steam off the hot side. blender/waterdispenser.py makes it (waterDispenser.glb,
 * metres; drawn at DISP_SCALE).
 */
const DISP_URL = import.meta.env.BASE_URL + 'models/waterDispenser.glb'
useGLTF.preload(DISP_URL)
/** (blender/waterdispenser.py) its body: deep; the recess's taps (hot, warm, cold: x), their nozzles' foot, how far out; the drip tray's top */
const D = 0.33, FRONT = D / 2, TAP_X = 0.07, NOZZLE_Y = 0.545, NOZZLE_Z = FRONT + 0.07 - 0.032, TRAY_Y = 0.42
const TAPS = { hot: -TAP_X, warm: 0, cold: TAP_X }
/** (the same) the cups' stand: its top; the clean cups' two stacks (x) and their tray's top; the used cups' tub (x) and its floor; a cup's
 * height and how much higher each nested one stands on the one under it */
const STAND_TOP = 0.62, CLEAN_X = [0.245, 0.325], CLEAN_Z = 0.01, TRAY_TOP = STAND_TOP + 0.012, TUB_X = 0.45, TUB_Z = 0.01, TUB_FLOOR = STAND_TOP + 0.008
const CUP_H = 0.085, NEST = 0.012
/** the size it's drawn at in the room (its metres to the room's units): the room's doors' and fridges' own (a door 1.39 high for its 2 m,
 * a fridge 1.62 for its 2), it 0.71 high, its top 7 cm over the wainscot's rail and 22 under the picture over it */
export const DISP_SCALE = 0.75
/** its body's back this far out from the wall's face in the room's units (blender/waterdispenser.py's WALL_GAP behind it, its valve on the
 * wall's face): out past the wainscot's rail (4.5 out from the face) and the skirting (2.6), with 6 mm to spare */
export const DISP_BACK = (D / 2 + 0.068) * DISP_SCALE
/** the middle of it and its cups' stand together, along it (the model's metres off its own middle): what's set under the picture's middle */
export const DISP_MID = 0.195
/** where a customer stands to use it (out in front, between its taps and the cups' stand, the model's metres) and the way they come to it
 * from (further out) */
export const DISP_STAND = 0.42, DISP_FROM = 0.85, DISP_STAND_X = 0.1

/** its picture: the panel over the taps (its top three fifths: each tap's word over it, a light over each, a word of care for the hot),
 * then the two words on the cups' stand's front (a fifth each: the clean ones, the used ones) */
const PIC_W = 256, PIC_H = 256
const PIC = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = PIC_W
  c.height = PIC_H
  const tex = new THREE.CanvasTexture(c)
  // (the glTF's UVs run top row first: not flipped on upload)
  tex.flipY = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return { c, tex }
})()
type Words = { hot: string; warm: string; cold: string; care: string; clean: string; used: string }
const WORDS: Record<string, Words> = {
  zh: { hot: '熱水', warm: '溫水', cold: '冷水', care: '小心燙', clean: '乾淨的杯子', used: '用過的杯子' },
  ja: { hot: '熱湯', warm: '温水', cold: '冷水', care: 'やけど注意', clean: 'きれいなコップ', used: '使用済みコップ' },
  en: { hot: 'HOT', warm: 'WARM', cold: 'COLD', care: 'CAREFUL: HOT', clean: 'CLEAN CUPS', used: 'USED CUPS' },
}
const FONT = '"Arial", "Noto Sans TC", "Noto Sans JP", sans-serif'
/** a word drawn squeezed across by `sx` about its middle (each part of the picture is stretched across its face by a different amount:
 * drawn the other way, the words come out their own shape) */
function squeezed(g: CanvasRenderingContext2D, text: string, x: number, y: number, sx: number, room: number) {
  g.save(); g.translate(x, y); g.scale(sx, 1); g.fillText(text, 0, 0, room / sx); g.restore()
}
function drawPic() {
  if (!PIC) return
  const g = PIC.c.getContext('2d')!
  const lang = (document.documentElement.lang || 'zh').slice(0, 2), w = WORDS[lang] ?? WORDS.zh
  // (the panel: 23 x 11 cm over its 256 x 154; the stand's words: 17 x 8 cm over 256 x 51 each)
  const PY = PIC_H * 0.6, panelSx = (0.11 / PY) / (0.23 / PIC_W), signSx = (0.08 / (PIC_H * 0.2)) / (0.17 / PIC_W)
  g.fillStyle = '#eef0f0'; g.fillRect(0, 0, PIC_W, PY)
  g.fillStyle = '#2f3437'; g.fillRect(8, 8, PIC_W - 16, PY - 16)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const at = (x: number) => PIC_W / 2 + (x / 0.23) * PIC_W
  g.font = `bold ${lang === 'en' ? 28 : 34}px ${FONT}`
  for (const [k, colour, light] of [['hot', '#ff5a4a', '#ff3b2e'], ['warm', '#ffb347', '#ff9a1f'], ['cold', '#58a6ff', '#3d8cff']] as const) {
    g.fillStyle = colour; squeezed(g, w[k], at(TAPS[k]), 68, panelSx, 74)
    g.fillStyle = light; g.beginPath(); g.ellipse(at(TAPS[k]), 30, 6 * panelSx, 6, 0, 0, Math.PI * 2); g.fill()
  }
  g.fillStyle = '#c9ced1'; g.font = `bold ${lang === 'zh' ? 20 : 16}px ${FONT}`
  squeezed(g, w.care, PIC_W / 2, 116, panelSx, PIC_W - 40)
  // (the stand's two words: pale plates on the dark wood, the words in its brown)
  for (const [k, y0] of [['clean', PY], ['used', PIC_H * 0.8]] as const) {
    g.fillStyle = '#f1e6cf'; g.fillRect(0, y0, PIC_W, PIC_H * 0.2)
    g.fillStyle = '#5a3a22'; g.font = `bold ${lang === 'en' ? 34 : 38}px ${FONT}`
    squeezed(g, w[k], PIC_W / 2, y0 + PIC_H * 0.1 + 2, signSx, PIC_W - 16)
  }
  PIC.tex.needsUpdate = true
}
drawPic()
if (PIC) ON_LANG.add(drawPic)
const PIC_MAT = new THREE.MeshToonMaterial({ map: PIC?.tex ?? null })
PIC_MAT.name = 'DispPanelPic'
/** the water running from a tap: a thin pale stream, from the nozzle down past the tray's top */
const STREAM_GEO = new THREE.CylinderGeometry(0.004, 0.005, NOZZLE_Y - TRAY_Y + 0.01, 6, 1, true)
STREAM_GEO.translate(0, -(NOZZLE_Y - TRAY_Y + 0.01) / 2, 0)
const STREAM_MAT = new THREE.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.7, depthWrite: false })
STREAM_MAT.name = 'DispStream'
/** how far a tap's paddle is pushed back while it pours */
const PUSH = 0.008
/** the most cups drawn: all of them in the two stacks, the tub's up to its brim */
const CLEAN_MOST = CUPS_TOTAL, USED_MOST = 6

const SAYS = nameOver('飲水機', '冷、溫、熱水，客人自己裝水喝｜杯子在旁邊的架上，用過的放回收盆，外場收去洗')

/** where the \`i\`th clean cup stands (upside down, in turn on the two stacks) or the \`i\`th used one in the tub (upright, nested) */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)
const P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1)
function cupAt(i: number, clean: boolean) {
  if (clean) P.set(CLEAN_X[i % 2], TRAY_TOP + CUP_H + NEST * Math.floor(i / 2), CLEAN_Z)
  else P.set(TUB_X, TUB_FLOOR + NEST * i, TUB_Z)
  return M.compose(P, clean ? FLIP : Q.identity(), ONE)
}

/** the dispenser by the wall (its foot's middle at the origin, its front toward +z, its back WALL_GAP off the wall behind it) and its cups'
 * stand on its right; its marks for the customers' way to it: \`water-front\` (where they stand), \`water-from\` (where they come to it from),
 * \`water-face\` (the taps, which they face), \`water-tub\` (the used cups' tub, where a cup's put) */
export function WaterDispenser() {
  const { model, apart } = useModel(DISP_URL, 'WaterDispenser', { DispPanelPic: PIC_MAT }, /^(DispPanel|DispRecess|CupSign(Clean|Used))$/,
    ['DispTapWarm', 'DispTapCold', 'Cup'])
  const [warm, cold, cupSrc] = apart
  const tapZ = useMemo(() => warm.position.z, [warm])
  // (the cups, one mesh for all of them: as many as are clean on the stand and used in the tub; none drawn when the model has no cup (an
  // old one, useModel's stand-in): the shared empty look, see useCup)
  const cups = useMemo(() => {
    const src = cupSrc as THREE.Mesh, has = !!src.isMesh
    const m = new THREE.InstancedMesh(has ? src.geometry : NO_CUP.geo, has ? src.material as THREE.Material : NO_CUP.mat, CLEAN_MOST + USED_MOST)
    m.name = 'water-cups'
    m.castShadow = false
    return m
  }, [cupSrc])
  useEffect(() => () => cups.dispose(), [cups])
  const stream = useRef<THREE.Mesh>(null)
  const shown = useRef({ on: false, tap: '', clean: -1, used: -1 })
  useFrame(() => {
    const s = shown.current, on = performance.now() < WATER_DISP.pourUntil, tap = WATER_DISP.tap
    if (on !== s.on || tap !== s.tap) {
      s.on = on; s.tap = tap
      warm.position.z = tapZ - (on && tap === 'warm' ? PUSH : 0)
      cold.position.z = tapZ - (on && tap === 'cold' ? PUSH : 0)
      if (stream.current) { stream.current.visible = on; stream.current.position.x = TAPS[tap] }
    }
    const clean = Math.min(CLEAN_MOST, WATER_DISP.cups.clean), used = Math.min(USED_MOST, WATER_DISP.cups.used)
    if (clean === s.clean && used === s.used) return
    s.clean = clean; s.used = used
    for (let i = 0; i < clean; i++) cups.setMatrixAt(i, cupAt(i, true))
    for (let i = 0; i < used; i++) cups.setMatrixAt(clean + i, cupAt(i, false))
    cups.count = clean + used
    cups.instanceMatrix.needsUpdate = true
    cups.computeBoundingSphere()
  })
  return (
    <group name="look-dispenser" scale={DISP_SCALE}>
      <StaticBatch plain><group {...SAYS}><primitive object={model} /></group></StaticBatch>
      <primitive object={warm} />
      <primitive object={cold} />
      <primitive object={cups} />
      <mesh ref={stream} name="water-stream" geometry={STREAM_GEO} material={STREAM_MAT} position={[TAP_X, NOZZLE_Y, NOZZLE_Z]} visible={false} />
      {/* (a wisp of steam off the hot side, rising past the hood's lip) */}
      <Steam position={[-TAP_X, 0.6, FRONT + 0.09]} width={0.06} height={0.22} opacity={0.16} layers={1} face />
      <group name="water-front" position={[DISP_STAND_X, 0, FRONT + DISP_STAND]} userData={{ marker: true }} />
      <group name="water-from" position={[DISP_STAND_X, 0, FRONT + DISP_FROM]} userData={{ marker: true }} />
      <group name="water-face" position={[TAP_X / 2, 0, FRONT]} userData={{ marker: true }} />
      <group name="water-tub" position={[TUB_X, TUB_FLOOR, TUB_Z]} userData={{ marker: true }} />
      {/* (where the floor's server stands to the cups' stand, its tray (the clean ones' stacks) before them) */}
      <group name="water-stand" position={[0.37, 0, FRONT + DISP_STAND]} userData={{ marker: true }} />
      <group name="water-stand-tray" position={[(CLEAN_X[0] + CLEAN_X[1]) / 2, STAND_TOP, CLEAN_Z]} userData={{ marker: true }} />
    </group>
  )
}

/** the cup itself, its toon look, for a hand or a place (shared: one for the whole page) */
let CUP: { geo: THREE.BufferGeometry; mat: THREE.Material } | null = null
/** no cup to draw (a model without one: the old waterDispenser.glb still in the page's hands, item 1722): nothing drawn, not a crash */
const NO_CUP = { geo: new THREE.BufferGeometry(), mat: new THREE.MeshBasicMaterial({ visible: false }) }
export function useCup() {
  const gltf = useGLTF(DISP_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    if (!CUP) {
      const src = gltf.scene.getObjectByName('Cup') as THREE.Mesh | undefined
      if (!src?.isMesh) return NO_CUP
      CUP = { geo: src.geometry, mat: toonOf(src.material as THREE.MeshStandardMaterial) }
    }
    return CUP
  }, [gltf])
}
/** a cup of water in a customer's hand or at their place (its metres at the dispenser's size), its foot at the origin */
export function HeldCup() {
  const cup = useCup()
  return <group scale={DISP_SCALE}><mesh geometry={cup.geo} material={cup.mat} /></group>
}
