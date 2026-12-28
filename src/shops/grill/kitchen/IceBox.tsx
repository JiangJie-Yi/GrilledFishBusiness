import { memo, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Lang } from '@/data/i18n'
import { marketCards } from '@/data/marketText'
import { SPECIAL_FISH, SPECIAL_IDS, weightSaid, type SpecialId } from '@/data/specialFish'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { ColdMist } from '@/scene/effects/ColdMist'
import { tapSound } from '@/scene/interact/tapSound'
import { tick } from '@/scene/kit/speed'
import { signTexture } from '@/scene/props/signFont'
import { inkTogether } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'
import { tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { FISH_URL } from '@/shops/grill/guestbar/catFish'
import { LAID, makeRareFish, ON_ICE, rareK } from '@/shops/grill/guestbar/rareFish'
import { openBoxCard, SPECIAL } from '@/shops/grill/stock/specialNow'
import { makeFlag } from './bigCatchFlag'
import { BOX, ICE_BOX } from './iceBoxNow'

/**
 * The rare fish's box (item 2032, the owner's 「有機會在市集採買到…特殊的魚種，特殊魚貨可拿來料理自己吃、烤給員工犒賞、拿來當高級料理賣」): a fishmonger's foam box of ice on its own low
 * stand by the stove (blender/icebox.py, 240 triangles). On an ordinary day its lid's on. A rare fish home from the market, its lid's stood up behind it with the fish's name and
 * weight brushed on a paper inside it, and what's to become of it; the fish on the ice, the cold pouring over its rim. Clicked, its card (stock/IceBoxCard), or the book of fish
 * prints with nothing in it. Taken off the ice as the owner's hands have it (ICE_BOX), up on the wall as the day's special there till the last of it's sold.
 */
const URL = import.meta.env.BASE_URL + 'models/iceBox.glb'
useGLTF.preload(URL)
/** its stand's top, its tub's rim over that, its ice's top in it; how deep its lid is, front to back, halved (blender/icebox.py's) */
const { stand: STAND, rim: RIM, ice: ICE } = BOX, LID_D = 0.302
/** its lid open: stood on the tub's back rim, leant so far back against the stove's end (radians) */
const LEAN = 0.17, LID_BACK = -0.24
/** how far a fish is sunk in the ice (of its half thickness) */
const SUNK = 0.35
/** its lid up or down, the fish let down on the ice: how long (s) */
const LID_S = 0.55, DROP_S = 0.32

const langNow = (): Lang => { const l = document.documentElement.lang; return l === 'ja' ? 'ja' : l === 'en' ? 'en' : 'zh' }

// ---- the paper in its lid
const PX: [number, number] = [512, 256], FONT = '"LXGW WenKai TC", "Noto Serif TC", serif'
const font = (px: number) => `700 ${px}px ${FONT}`
let SHOWN = { name: '', under: '' }
function paint(g: CanvasRenderingContext2D, w: number, h: number) {
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#fdf6e4'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#b3261c'
  g.lineWidth = 10
  g.strokeRect(14, 14, w - 28, h - 28)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const fit = (text: string, y: number, most: number, ink: string) => {
    let s = most
    g.font = font(s)
    while (s > 20 && g.measureText(text).width > w - 70) { s -= 2; g.font = font(s) }
    g.fillStyle = ink
    g.fillText(text, w / 2, y)
  }
  fit(SHOWN.name, h * 0.4, 118, '#1b120a')
  fit(SHOWN.under, h * 0.77, 54, '#b3261c')
}
const TEX = typeof document === 'undefined' ? null : signTexture(PX[0], PX[1], paint)
if (TEX) TEX.anisotropy = 4
const CANVAS = TEX?.image as HTMLCanvasElement | undefined
/** written for what's on the ice now, and once more when the hand's letters for it have come in */
function write(name: string, under: string) {
  const g = CANVAS?.getContext?.('2d')
  if (!TEX || !g || (SHOWN.name === name && SHOWN.under === under)) return
  SHOWN = { name, under }
  paint(g, PX[0], PX[1])
  TEX.needsUpdate = true
  void document.fonts?.load(font(40), name + under).then(() => { if (SHOWN.name !== name || SHOWN.under !== under) return; paint(g, PX[0], PX[1]); TEX.needsUpdate = true }).catch(() => {})
}
const PAPER_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: TEX })
PAPER_MAT.name = 'IceBoxPaper'

const TURN = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)
const outBack = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2

const openIt = (e: ThreeEvent<MouseEvent>) => {
  e.stopPropagation()
  if (getEdit().on) return
  tapSound('thing')
  openBoxCard()
}
/** what it says as it's pointed at, in the page's language: the fish and what's to be decided, or that there's none */
const says = () => {
  const lang = langNow(), t = marketCards(lang), f = SPECIAL.kept.box.fish
  return f ? tipOver(`${t.ice}・${SPECIAL_FISH[f.id as SpecialId].name[lang]}`, t.boxHint) : tipOver(t.ice, t.bookHint)
}

export const IceBox = memo(function IceBox() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }, { scene: dish } = useGLTF(FISH_URL)
  const root = useRef<THREE.Group>(null), cold = useRef(0)
  const parts = useMemo(() => {
    const geo = (name: string) => (gltf.scene.getObjectByName(name) as THREE.Mesh).geometry
    const matOf = (name: string) => (gltf.scene.getObjectByName(name) as THREE.Mesh).material as THREE.MeshStandardMaterial
    const from = matOf('IceBoxTub'), foam = new THREE.MeshToonMaterial({ color: from.color.clone(), map: from.map, normalMap: from.normalMap })
    foam.name = 'IceBoxFoam'
    // (the ice wet, the studio's light caught on it)
    const was = matOf('IceBoxIce'), ice = new THREE.MeshStandardMaterial({ color: was.color.clone(), map: was.map, normalMap: was.normalMap, roughness: 0.22, metalness: 0, envMapIntensity: 0.9 })
    ice.name = 'IceBoxIce'
    reflectStudio(ice)
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o }
    const shell = mergeGeometries([geo('IceBoxStand').clone(), geo('IceBoxTub').clone().translate(0, STAND, 0)])!
    const g = new THREE.Group(), tub = mesh(shell, foam), bed = mesh(geo('IceBoxIce'), ice), lid = new THREE.Group(), board = mesh(geo('IceBoxLid'), foam)
    bed.position.y = STAND
    bed.castShadow = false
    const line = inkTogether([tub], { width: 0.004, weld: true }), lidLine = inkTogether([board], { width: 0.004, weld: true })
    // (the paper stuck inside its lid, faced as the lid's underside is)
    const sheet = new THREE.PlaneGeometry(0.58, 0.29).rotateX(Math.PI / 2).translate(0, -0.003, 0.03), paper = new THREE.Mesh(sheet, PAPER_MAT)
    paper.receiveShadow = true
    paper.raycast = () => {}
    lid.add(board, paper)
    if (lidLine) lid.add(lidLine)
    g.add(tub, bed, lid)
    if (line) g.add(line)
    const fish = makeRareFish('raw', 'ice-box-fish')
    g.add(fish.g)
    // (all eight brought home: the market lady's flag at its back corner, clear of its lid)
    const flag = makeFlag()
    flag.g.position.set(0.53, 0, -0.33)
    g.add(flag.g)
    return { g, lid, paper, fish, flag, mine: [shell, sheet, foam, ice, line?.geometry, lidLine?.geometry, ...flag.mine] }
  }, [gltf])
  useEffect(() => () => { for (const x of parts.mine) x?.dispose() }, [parts])
  useEffect(() => { ICE_BOX.at = parts.g; return () => { if (ICE_BOX.at === parts.g) ICE_BOX.at = null } }, [parts])
  /** how far up its lid is (0 on .. 1 stood behind), how far down the fish is; as it was when the page was opened, with nothing let fall */
  const now = useRef({ first: true, lid: 0, drop: 0, id: '' })
  useFrame(({ clock }, dt) => {
    const s = now.current, step = tick(dt), f = SPECIAL.kept.box.fish, here = !!f && !ICE_BOX.taken, lang = langNow()
    if ((parts.flag.g.visible = SPECIAL.kept.flag)) parts.flag.stir(clock.elapsedTime)
    if (f && f.id !== s.id && parts.fish.dress(dish, f.id as SpecialId)) { s.id = f.id; s.drop = s.first ? 1 : 0 }
    if (!f) s.id = ''
    if (f) {
      const t = marketCards(lang), use = SPECIAL.kept.box.use
      write(SPECIAL_FISH[f.id as SpecialId].name[lang], `${weightSaid(f.kg)}・${use ? t.use[use] : t.fresh}`)
    }
    // (with him at it for the fish it's open till he's off with it)
    const open = here || (!!f && SPECIAL.meal?.step === 'fetch'), was = s.lid
    s.lid = s.first ? (open ? 1 : 0) : open ? Math.min(1, was + step / LID_S) : Math.max(0, was - step / LID_S)
    if (was < 1 && was > 0 && (s.lid === 1 || s.lid === 0)) tapSound('thing')
    s.first = false
    ICE_BOX.open = s.lid
    const k = s.lid * s.lid * (3 - 2 * s.lid), a = -(Math.PI / 2 + LEAN) * k, up = Math.sin(Math.PI * k) * 0.16
    // (turned up about its back edge, that edge set on the tub's back rim; down again the same way)
    const z = THREE.MathUtils.lerp(-LID_D, LID_BACK, k)
    parts.lid.rotation.x = a
    parts.lid.position.set(0, STAND + RIM + LID_D * Math.sin(-a) + up, z + LID_D * Math.cos(a))
    parts.paper.visible = k > 0.4
    // ---- the fish: let down onto the ice once the lid's out of its way, giving a little as it lands
    if (here && s.lid > 0.7) s.drop = Math.min(1, s.drop + step / DROP_S)
    parts.fish.g.visible = here && !!s.id && s.lid > 0.7
    if (parts.fish.g.visible) {
      const id = s.id as SpecialId, q = rareK(id) * ON_ICE, body = (parts.fish.g.children[0] as THREE.Mesh).geometry, half = (body.boundingBox?.max.z ?? 0.05) * q
      const land = outBack(s.drop)
      parts.fish.g.position.set(0, STAND + ICE + half * (1 - SUNK) + 0.3 * (1 - land), 0.03)
      parts.fish.g.quaternion.copy(TURN.setFromAxisAngle(UP, 0.05 + 0.03 * (SPECIAL_IDS.indexOf(id) % 3))).multiply(LAID)
      parts.fish.g.scale.setScalar(q)
    }
    // (the cold: pouring over its rim as it's opened, then a little of it all the while)
    const want = here ? (s.drop < 1 ? 1 : 0.42) * k : 0
    cold.current += (want - cold.current) * Math.min(1, step * (want > cold.current ? 5 : 0.8))
  })
  return (
    <group ref={root} name="ice-box" onPointerOver={(e) => says().onPointerOver(e)} onPointerOut={(e) => says().onPointerOut(e)} onClick={openIt}>
      <primitive object={parts.g} />
      <group scale={[1.15, 1, 0.75]}><BlobShadow r={0.5} /></group>
      <group position-z={0.31}><ColdMist width={0.92} drop={STAND + RIM} reach={0.6} level={cold} opacity={0.26} /></group>
    </group>
  )
})
