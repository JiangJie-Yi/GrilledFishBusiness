// The kitchen's stores: what's kept in the cook's table's two fridges (blender/cubbystock.py: the soy sauce, the miso, the pickle jar, the milk,
// the wasabi, the yuzu and the lemons on the right; the roots, the greens, the mushrooms, the cut meat, the rice cakes and the rice balls on the
// left; no plates, those are all on the dish racks) and the sacks, the crates and the basket of raw vegetables against the kitchen side of the
// bar (blender/produce.py).
import { useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { useBinchotan } from './binchotanModel'
import { countedBatch, mergeByMaterial, pileBatch, plainColours } from '@/scene/render/StaticBatch'
import { lumpsOf, type Lump } from '@/game/kitchen/sackTake'
import { parOf, sackSlump, unitsShown } from '@/game/stock/pantry'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { SACK_STICKS, SEASON_GOODS } from '@/game/stock/supplies'
import { PAR } from '@/game/money/economy'
import { fillToward, landed } from '@/game/stock/fillUp'
import { puff } from '@/scene/effects/DustPuffs'
import { askPantry, SUPPLIES, tipOver } from '@/shops/grill/bar'
import { putInSound } from '@/shops/grill/sounds/restroomSound'
import { DISHES } from '@/data/menu'
import { storageOf } from '@/data/storage'
import { VEG_STOCK } from '@/data/larder'
import { toToon } from '@/scene/props/Dish'
import { asPainted } from '@/shops/grill/roasting/foodLook'
import { CUBBY_PARTS } from './cubbyParts'
import { getEdit } from '@/shops/grill/edit'

const STOCK_URL = import.meta.env.BASE_URL + 'models/cubbyStock.glb'
const PRODUCE_URL = import.meta.env.BASE_URL + 'models/produce.glb'
/** what's metal: real metal, reflecting the studio */
const METAL = /^Stock(Cap|Iron|Steel|FoilEnd|OilTin)$/
/** what's seen from inside as well as out: the sacks, open at the mouth; the newspaper up the crates' and the basket's sides */
const OPEN = /^(ProduceSack|CharcoalSack|CrateNewspaper)/
/** the raw food, a model's all one picture's: drawn as the grill's food is, its relief and how each spot of it takes the light (a tomato's wax, a
 * potato's earth) its own, and how much brighter than it's painted. The vegetables by the bar (blender/foodraw.py, item 1834: they stand in the
 * counter's shade); what's in the fridges, their crates, baskets and plates with it (blender/foodlarder.py, items 1824 and 1831: they've a lamp) */
const FOOD_LIFT: Record<string, number> = { Produce: 1.15, Larder: 1 }
/** the produce sacks' cloth: its cross-weave pressed in (a normal map, blender/produce.py's WEAVE_N), kept */
const WOVEN = /^(ProduceSack(Potato|Sweet|Onion|Empty)|CharcoalSackCloth)$/
/** how much brighter each sack's burlap is drawn than it's woven */
// (the produce sacks' a little too, to an old sack's light tan (the owner's, 2026-11-11))
const BURLAP_LIFT: Record<string, number> = { CharcoalSackCloth: 1.3, ProduceSackPotato: 1.15, ProduceSackSweet: 1.15, ProduceSackOnion: 1.22, ProduceSackLiner: 1.15,
  ProduceSackEmpty: 1.15 }
/** the produce sacks' cloth dyed another colour: none now (the owner's, 2026-11-11: the white was too white, an old burlap sack's tan as it's
 * woven, grime and all; they'd been dyed a bleached cotton-hemp, 2026-11-09); kept for a sack that wants one */
const BURLAP_DYE: Record<string, string> = {}

/** a burlap picture in another colour: each point that colour by how light it was against the cloth's own mean (the weave's light and dark
 * kept, a little softened); what's woven in another colour (a red or green band: far from the cloth's brown) left as it was */
function dyeBurlap(map: THREE.Texture, hex: string) {
  const img = map.image as CanvasImageSource & { width: number; height: number }
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  const px = g.getImageData(0, 0, c.width, c.height)
  const d = px.data
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
  let sum = 0
  for (let i = 0; i < d.length; i += 4) sum += lum(i)
  const mean = sum / (d.length / 4)
  const to = new THREE.Color(hex)
  const T = [to.r * 255, to.g * 255, to.b * 255]
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gr = Math.max(1, d[i + 1])
    // (how much of the band this is: a red far redder than the cloth, or a green above its red)
    const band = Math.min(1, Math.max(0, (r / gr - 1.6) / 0.6) + Math.max(0, (d[i + 1] - r) / 25))
    const k = Math.min(1.12, 0.62 + 0.38 * (lum(i) / mean))
    for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, T[j] * k) * (1 - band) + d[i + j] * band
  }
  g.putImageData(px, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.flipY = map.flipY
  t.colorSpace = map.colorSpace
  t.wrapS = map.wrapS
  t.wrapT = map.wrapT
  t.anisotropy = map.anisotropy
  t.name = map.name
  return t
}
/** what's printed on each produce sack's front, as a farm's sacks are (the owner's, 2026-11-11: to read as sacks at a glance): where round it
 * (`u`: blender/produce.py's sacks face front at a / π round their picture, twice round), and the words: the produce, where it's from, its
 * weight, a red mark */
const SACK_PRINT: Record<string, { u: number; name: string; from: string; kg: string; mark: string }> = {
  ProduceSackPotato: { u: 0.389, name: 'じゃがいも', from: '北海道産', kg: '20kg', mark: '特' },
  ProduceSackSweet: { u: 0.5, name: 'さつまいも', from: '鹿児島産', kg: '10kg', mark: '甘' },
  ProduceSackOnion: { u: 0.611, name: '玉ねぎ', from: '淡路島産', kg: '20kg', mark: '秀' },
  CharcoalSackCloth: { u: 0.5, name: '備長炭', from: '紀州産', kg: '15kg', mark: '炭' },
}
/** a sack's picture with its print on it: stencilled ink soaked into the weave (lighter where the threads stand, broken here and there),
 * mirrored (u runs round the sack the other way to how it's read from outside) */
function printSack(map: THREE.Texture, p: (typeof SACK_PRINT)[string]) {
  const img = map.image as CanvasImageSource & { width: number; height: number }
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  const W = c.width, H = c.height
  // (the ink on its own first, then laid over the cloth multiplied, so the weave shows through it)
  const ink = document.createElement('canvas')
  ink.width = W
  ink.height = H
  const k = ink.getContext('2d')!
  // (once: the picture goes round the sack twice, so it's on its back as well)
  for (const u of [p.u]) {
    const cx = (u % 1) * W
    k.save()
    k.translate(cx, 0)
    k.scale(-1, 1)
    k.textAlign = 'center'
    k.textBaseline = 'middle'
    // (v up the sack's body is 0.9 at its mouth: the print between 0.25 and 0.58 of its height; the picture's top its foot's other end)
    const y = (v: number) => (1 - v) * H
    k.fillStyle = '#b3261e'
    k.beginPath(); k.arc(0, y(0.53), W * 0.032, 0, Math.PI * 2); k.fill()
    k.fillStyle = '#f2e6cc'
    k.font = `900 ${Math.round(W * 0.036)}px "Noto Serif JP", "Yu Mincho", serif`
    k.fillText(p.mark, 0, y(0.53))
    k.fillStyle = '#1c1712'
    k.font = `900 ${Math.round(W * 0.052)}px "Noto Sans JP", "Yu Gothic", sans-serif`
    k.fillText(p.name, 0, y(0.43))
    k.font = `700 ${Math.round(W * 0.034)}px "Noto Sans JP", "Yu Gothic", sans-serif`
    k.fillText(p.from, 0, y(0.355))
    k.fillStyle = '#b3261e'
    k.fillText(p.kg, 0, y(0.3))
    k.restore()
  }
  // (worn: knocked back where the threads stand proud, broken in a few blotches)
  k.globalCompositeOperation = 'destination-out'
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 900; i++) {
    k.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.35})`
    k.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 5, 2 + rnd() * 3)
  }
  g.globalAlpha = 0.82
  g.globalCompositeOperation = 'multiply'
  g.drawImage(ink, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.flipY = map.flipY
  t.colorSpace = map.colorSpace
  t.wrapS = map.wrapS
  t.wrapT = map.wrapT
  t.anisotropy = map.anisotropy
  t.name = map.name
  return t
}
/** (item 1533) a picture made from another (dyed, printed) once for each way it's made (`key`), not again at each making of the stores'
 * pieces: each of them (and those in renders React threw away and made again) printed a 1024 by 1024 sack of its own, 21 canvases for the
 * three sacks with 1 to 3 of them drawn (tests/e2e/_canvas1533.mjs); one each now, shared by every copy (nothing here disposes a picture) */
const madeFrom = new WeakMap<THREE.Texture, Map<string, THREE.Texture>>()
function fromOnce(map: THREE.Texture, key: string, make: (map: THREE.Texture) => THREE.Texture) {
  let made = madeFrom.get(map)
  if (!made) { made = new Map(); madeFrom.set(map, made) }
  let t = made.get(key)
  if (!t) { t = make(map); made.set(key, t) }
  return t
}
/** too small or too fine for an ink line (the labels and the marks on things; a sheet of newspaper, an edge all round) */
const UNINKED = /Label|Mark|Spice\d|SpiceCap|FoilRoll|ProduceSack\dInside|CharcoalSackBodyInside|Lattice|_Paper_/
/** a card whose picture is its shape (the basket's lattice band, item 555): cut by its alpha, both its sides drawn */
const CUTOUT = /Cutout/

/** a loaded model's part (its node by name), in the room's toon light, inked once and folded together by material (it never moves; but what
 * `keep` names, left as it is to be shown or hidden) */
function partOf(scene: THREE.Group, node: string, width: number, keep?: (o: THREE.Object3D) => boolean) {
  const src = scene.getObjectByName(node)
  if (!src) return new THREE.Group()
  const r = src.clone(true)
  r.position.set(0, 0, 0)
  const mats = new Map<THREE.Material, THREE.Material>()
  r.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const fix = (s: THREE.Material) => {
      let t = mats.get(s)
      if (!t) {
        const sm = s as THREE.MeshStandardMaterial
        if (METAL.test(sm.name)) {
          const g = new THREE.MeshStandardMaterial({ color: sm.color.clone(), metalness: 0.8, roughness: Math.max(0.25, sm.roughness), envMapIntensity: 0.8 })
          reflectStudio(g)
          t = g
        } else if (FOOD_LIFT[sm.name]) {
          const food = asPainted(toToon(sm))
          food.color.multiplyScalar(FOOD_LIFT[sm.name])
          t = food
        } else {
          const cut = CUTOUT.test(sm.name)
          const toon = new THREE.MeshToonMaterial({ color: sm.color.clone(), map: sm.map ?? null, side: OPEN.test(sm.name) || cut ? THREE.DoubleSide : THREE.FrontSide, alphaTest: cut ? 0.5 : 0 })
          // (the sacks' burlap a little brighter than it's woven (the owner's): the potatoes' and sweet potatoes' paler, the charcoal's printed
          // one less so)
          const lift = BURLAP_LIFT[sm.name]
          if (lift) toon.color.multiplyScalar(lift)
          const dye = BURLAP_DYE[sm.name]
          if (dye && sm.map?.image) toon.map = fromOnce(sm.map, `dye ${dye}`, (m) => dyeBurlap(m, dye))
          const print = SACK_PRINT[sm.name]
          if (print && toon.map?.image) toon.map = fromOnce(toon.map, `print ${sm.name}`, (m) => printSack(m, print))
          t = toon
          if (WOVEN.test(sm.name) && sm.normalMap) Object.assign(t, { normalMap: sm.normalMap, normalScale: sm.normalScale.clone() })
        }
        t.name = sm.name
        mats.set(s, t)
      }
      return t
    }
    m.material = Array.isArray(m.material) ? m.material.map(fix) : fix(m.material)
    m.castShadow = false
    m.receiveShadow = true
  })
  inkModel(r, (m) => UNINKED.test(m.name), { width, weld: true })
  // (its plain-coloured pieces one material, their colours on their points: merged, one draw where each colour was its own)
  plainColours(r)
  mergeByMaterial(r, keep)
  return r
}

/** how high over the fridge's floor (its own units) the top of what stands there is taken to be, for the second cook's hand to come in over the
 * leeks at the front of it and under its shelf */
const HAND_UNDER = 0.165
const REACH_BOX = new THREE.BoxGeometry(1, 1, 1)
/** what's in one of the cook's table's fridges ('right' or 'left'), standing on its floor, x along the table, +z toward its doors */
export function CubbyStock({ which }: { which: 'right' | 'left' }) {
  useStudio()
  const gltf = useGLTF(STOCK_URL) as unknown as { scene: THREE.Group }
  const view = useMemo(() => {
    const r = partOf(gltf.scene, which === 'right' ? 'StockRight' : 'StockLeft', 0.0025, () => true)
    r.updateMatrixWorld(true)
    // (anything the table doesn't name: by whether there's any of the cupboard's foods, as it all went before)
    const rest = which === 'right' ? CHILLED_SAUCES : CHILLED_FOODS
    const parts = r.children.map((top) => {
      const at = CUBBY_PARTS.findIndex((e) => e.re.test(top.name))
      const e = at >= 0 ? CUBBY_PARTS[at] : null
      const m = e?.counted ? e.re.exec(top.name) : null
      // (its own meshes, their ink lines under them)
      const meshes: THREE.Mesh[] = []
      top.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o.parent as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
      return { name: top.name, meshes, ids: e?.ids ?? rest, entry: at, unit: m ? +m[1] : null, box: new THREE.Box3().setFromObject(top) }
    })
    // (how many of each counted one there are)
    const all = new Map<number, number>()
    for (const p of parts) if (p.unit !== null) all.set(p.entry, Math.max(all.get(p.entry) ?? 0, p.unit + 1))
    // (all of it folded together by material and the ink round it into one, each part shown or not in place (pileBatch, item 804): a copy of
    // what's shown was made afresh every time a portion was taken, and they're twice the food they were (item 1824))
    const own = new Set(r.children), pile = pileBatch(r, parts.map((p) => p.meshes))
    const drawn = r.children.filter((c) => !own.has(c)) as THREE.Mesh[]
    for (const c of own) c.removeFromParent()
    // (the doors before them are what's pointed at)
    for (const m of drawn) m.raycast = () => {}
    // (what the second cook reaches in to for a food (item 1379) is found by its name (roasting/crew's cubbyItem: the middle of its top): a box
    // round each heap and what holds it, never drawn, there whether there's any of it or not)
    CUBBY_PARTS.forEach((e, i) => {
      const first = parts.find((p) => p.entry === i)
      if (!first) return
      const box = new THREE.Box3()
      for (const p of parts) if (p.ids.every((id) => e.ids.includes(id))) box.union(p.box)
      if (box.min.y < HAND_UNDER) box.max.y = Math.min(box.max.y, HAND_UNDER)
      const mark = new THREE.Mesh(REACH_BOX, first.meshes[0].material)
      mark.name = first.name
      mark.visible = false
      box.getCenter(mark.position)
      box.getSize(mark.scale)
      r.add(mark)
    })
    return { r, parts, all, pile, drawn, at: -1 }
  }, [gltf, which])
  useEffect(() => () => { for (const m of view.drawn) m.geometry.dispose() }, [view])
  useFrame(() => {
    const now = performance.now()
    if (now - view.at < 500) return
    view.at = now
    const has = (id: string) => SUPPLIES.has(id)
    const counts = new Map<number, number>()
    view.parts.forEach((p, i) => {
      if (p.unit === null) { view.pile.show(i, p.ids.some((id) => has(id) !== 0)); return }
      let n = counts.get(p.entry)
      if (n === undefined) { n = unitsShown(has(p.ids[0]), view.all.get(p.entry) ?? 1, parOf(p.ids[0])); counts.set(p.entry, n) }
      view.pile.show(i, p.unit < n)
    })
  })
  return <primitive object={view.r} />
}
/** the foods the cook table's cupboards hold (data/storage's chilled ones on the menu) */
const CHILLED_FOODS = DISHES.flatMap((d) => d.items.map((x) => x.id)).filter((id) => storageOf(id) === 'chilled')
/** the sauces kept chilled (the seasonings not kept dry: data/storage), the right-hand cupboard's */
const CHILLED_SAUCES = SEASON_GOODS.map((g) => g.id).filter((id) => storageOf(id) === 'chilled')

/**
 * The sacks of potatoes and sweet potatoes, their backs to the bar, along it: what's kept at room temperature, so pointed at they light and
 * say how many there are, and clicked the stock opens on its larder's tab (the owner's).
 */
/** how far (in the model's own units, its 1.4 times in the room) the sacks stand to the right of where they were modelled */
const SACKS_RIGHT = 0.2
const SACK_PARTS = /^Produce(Sack|Potato|Sweet|Onion|Loose)/
/** what's in each sack, as there's stock of it (item 199, the owner's: 「庫存的東西沒對上」: the sacks drawn full at 0): the potatoes (and the
 * loose one by them), the sweet potatoes, the onions (and their loose one) */
const PILES = [
  { id: 'Potato', re: /^Produce(Potato\d+|Loose0)$/ },
  { id: 'SweetPotato', re: /^ProduceSweet\d+$/ },
  { id: 'Onion', re: /^Produce(Onion\d+|LooseOnion)$/ },
] as const
/** the order a sack's pieces come as it's filled (and go, the other way, as it's used): by their number, as they fell into it in the model, each
 * lying on those before it (blender/produce.py's heap, item 1834), the loose one rolled out onto the floor last. (Item 1195, the owner's
 * 「庫存才+1就滿了，不合邏輯」: a mesh of a whole heap filled the mouth from the first portion on; there's none now, only what's counted) */
const fillRank = (name: string) => (/Loose/.test(name) ? Infinity : +(/\d+$/.exec(name)?.[0] ?? 0))
/** how many of a sack's pieces are shown for so much in stock: all of them at the usual stock (PAR) and over, none at none, at least one
 * while there's any; all of them with no shop running */
const pileShown = (have: number, all: number) => (have < 0 ? all : have <= 0 ? 0 : Math.max(1, Math.min(all, Math.round((all * have) / PAR))))
/** an empty sack slumped down on its foot (item 222, the owner's 「這也超怪」: emptied, each stood as full as ever, its mouth a black hole, the
 * dark floor set just inside it under what's heaped there): how tall it's left, how much wider it slumps, and how quickly it goes (per s).
 * Slumped right down, it's rolled down: the full sack put away and the emptied one (blender/produce.py's ProduceSackEmpty0 to 2: its sides
 * rolled down to the floor, its bottom inside in the light) in its place, settling (item 417, the owner's 「有點怪，不真實」: left squashed to a
 * third of its height, it read as a wooden bowl, its weave pressed into a grain, its lining a dark hollow); how tall it drops from, and how
 * quickly it settles (per s) */
const SLUMP_H = 0.3, SLUMP_W = 1.08, SLUMP_RATE = 3
/** (item 1195) a sack's mouth where it is just now, settled (a delivery's knock heard from it) */
const MOUTH_NOW = new THREE.Vector3()
/** (item 607) something put into a container as a delivery's put away (game/fillUp: one after another, not all in a frame): heard from its
 * mouth (`mouth`, in `o`'s frame), a knock as each goes in; now and then a wisp of dust out of its mouth, and a little puff as it's full (a
 * fist of the shop's cream puffs read as garlic sat on the potatoes: kept small, few) */
const PUT_AT = new THREE.Vector3()
function putIn(o: THREE.Object3D, mouth: THREE.Vector3, n: number, full: boolean, kind: 'veg' | 'coal' = 'veg') {
  o.localToWorld(PUT_AT.copy(mouth))
  putInSound(PUT_AT, kind)
  const s = o.getWorldScale(PUT_SCALE).y
  if (full || Math.random() < 0.08 * n) puff(PUT_AT.setY(PUT_AT.y + 0.04 * s), (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (full ? 0.07 : 0.045) * s)
}
const PUT_SCALE = new THREE.Vector3()
/** the top middle of what's in `r` (its frame), where things go into it */
const mouthOf = (r: THREE.Object3D, only?: (o: THREE.Object3D) => boolean) => {
  r.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(r.matrixWorld).invert(), box = new THREE.Box3(), b = new THREE.Box3()
  r.traverse((o) => {
    const g = (o as THREE.Mesh).geometry
    if (!(o as THREE.Mesh).isMesh || !g || (only && !only(o))) return
    if (!g.boundingBox) g.computeBoundingBox()
    box.union(b.copy(g.boundingBox!).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)))
  })
  return box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()).setY(box.max.y)
}
const ROLL_FROM = 1.35, ROLL_RATE = 4
export function ProduceSacks() {
  const gltf = useGLTF(PRODUCE_URL) as unknown as { scene: THREE.Group }
  const { obj, piles, heaps, sacks, heights, tops } = useMemo(() => {
    // (the owner's, 2026-11-12: the sacks over to the right (the stepped stand of baskets they were moved toward is gone, the owner's, 11-15): each part of the model
    // moved as it stands in a copy of it BEFORE partOf draws its ink line (one welded line round all of them: moved after, it stayed where the parts
    // were, black scraps all about the sacks), the sacks (and what's in them) along the row)
    const moved = gltf.scene.getObjectByName('ProduceSacks')?.clone(true)
    if (moved) for (const c of moved.children) {
      if (SACK_PARTS.test(c.name)) c.position.x += SACKS_RIGHT
    }
    const holder = new THREE.Group()
    if (moved) holder.add(moved)
    const piled = (o: THREE.Object3D) => PILES.some((k) => k.re.test(o.name))
    // (each open sack's own pieces (its cloth, the dark floor inside it, its twine) kept out of the shop's merging, to be gathered and slumped
    // as one when it's empty (item 222))
    // (and each emptied one, shown in its place when it's empty (item 417))
    const ownSack = (o: THREE.Object3D) => /^ProduceSack(\d|Empty\d)/.test(o.name)
    // (a finer ink line (item 314): at 4 mm every tuber in the heaps had a thick black ring round it, a cartoon's blobs, the sweet potatoes red
    // leaves, as the basket's vegetables were before item 153; a little heavier again now they're half as big again and more (item 1834))
    const r = partOf(holder, 'ProduceSacks', 0.0025, (o) => piled(o) || ownSack(o))
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true })
    // (the three sacks' heaps one pile, one mesh and one ink line for all of them (pileBatch, item 804: each sack's heap a mesh and a line, its
    // onions' roots another, some 22 draws stocked), each heap shown to as many as there's stock for, the topmost going first)
    const items: THREE.Mesh[][] = []
    // (item 1195: each piece's middle's height (the pile's frame), to settle it with its sack as that empties; and its top's, and how it lies
    // (item 1834: none for the ones rolled out onto the floor))
    const heights: number[] = [], tops: number[] = [], lumps: Lump[][] = []
    r.updateMatrixWorld(true)
    const mid = new THREE.Vector3(), whole = new THREE.Box3()
    const piles = PILES.map(({ id, re }) => {
      const pieces: THREE.Mesh[] = []
      r.traverse((o) => { if (re.test(o.name) && (o as THREE.Mesh).isMesh) pieces.push(o as THREE.Mesh) })
      pieces.sort((a, b) => fillRank(a.name) - fillRank(b.name))
      const at = pieces.map((q) => {
        items.push([q])
        heights.push(r.worldToLocal(whole.setFromObject(q).getCenter(mid)).y)
        tops.push(r.worldToLocal(mid.copy(whole.max)).y)
        lumps.push(/Loose/.test(q.name) ? [] : heaped(r, [q]))
        return items.length - 1
      })
      return { id, all: pieces.length, at, shown: -1 }
    })
    const heaps = pileBatch(r, items)
    // (each open sack gathered into a group of its own, its origin at the middle of its foot, merged by material (its cloth, its floor, its
    // twine); the piles' order is the sacks': potatoes, sweet potatoes, onions)
    r.updateMatrixWorld(true)
    const sacks = PILES.map((_, i) => {
      const own: THREE.Object3D[] = []
      r.traverse((o) => { if ((o as THREE.Mesh).isMesh && new RegExp(`^ProduceSack${i}(?!\\d)`).test(o.name) && !o.name.endsWith('_outline')) own.push(o) })
      if (!own.length) return null
      const box = new THREE.Box3()
      for (const o of own) box.expandByObject(o)
      const g = new THREE.Group()
      g.name = `produce-sack-${i}`
      const foot = box.getCenter(new THREE.Vector3()).setY(box.min.y)
      g.position.copy(r.worldToLocal(foot.clone()))
      r.add(g)
      g.updateMatrixWorld(true)
      for (const o of own) g.attach(o)
      mergeByMaterial(g)
      // (item 1834: a point never drawn, kept at the top of what's heaped up out of its mouth: the second cook goes by the sack's highest
      // (roasting/crew's sackSpot: how far he bends, where his hands go in), and that was its cloth's, his hands 0.3 down in the potatoes)
      const crown = new THREE.Mesh(REACH_BOX, (g.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh).material)
      crown.scale.setScalar(1e-3)
      crown.visible = false
      crown.raycast = () => {}
      g.add(crown)
      // (and what's heaped in it now, down with it as it's settled: which of them his hands go to)
      g.userData.heap = (): Lump[] => {
        const p = piles[i]
        return p.at.flatMap((item, j) => (j < Math.floor(p.shown) ? inWorld(r, lumps[item], (g.scale.y - 1) * (heights[item] - g.position.y)) : []))
      }
      // (and how high its cloth's rim is)
      const cloth = r.worldToLocal(new THREE.Vector3(foot.x, box.max.y, foot.z)).y - g.position.y
      g.userData.rim = () => r.localToWorld(new THREE.Vector3(0, g.position.y + cloth * g.scale.y, 0)).y
      // (its emptied one: hidden till it's empty)
      const e = r.getObjectByName(`ProduceSackEmpty${i}`) ?? null
      if (e) e.visible = false
      // (its mouth, where a delivery's put in (item 607))
      // (`shown`: whether the emptied one's what's drawn just now, kept here (null till the first frame), not read back off its mesh (item 804))
      return { g, crown, k: 0, e, ek: 0, shown: null as boolean | null, mouth: r.worldToLocal(box.getCenter(new THREE.Vector3()).setY(box.max.y)) }
    })
    return { obj: r, piles, heaps, sacks, heights, tops }
  }, [gltf])
  // (dev: the piles' counts and the sacks' slumps, for the probes (item 607))
  useEffect(() => { if (import.meta.env?.DEV) Object.assign(window, { __produce: { piles, sacks } }) }, [piles, sacks])
  useFrame((_, dt) => {
    piles.forEach((p, i) => {
      const have = SUPPLIES.has(p.id)
      const n = pileShown(have, p.all)
      const sk = sacks[i]
      // (item 1195, the owner's 「庫存才+1就滿了，不合邏輯」: how far it's settled for what's in it (game/pantry's sackSlump): full at the usual
      // stock, lower as it empties, its heap down with it; it stood full from the first portion to the last)
      const want = sackSlump(have, PAR)
      // (a delivery (item 607): not full in a frame, but put in one after another once the sack's stood up to where it's going (game/fillUp);
      // used, at once)
      const next = sk && sk.k > want + 0.25 && n > p.shown && p.shown >= 0 ? p.shown : fillToward(p.shown, n, p.all, dt)
      const went = landed(p.shown, next)
      if (p.shown < 0 || Math.floor(next) !== Math.floor(p.shown)) {
        const m = Math.floor(next)
        p.at.forEach((item, j) => heaps.show(item, j < m))
      }
      const more = Math.floor(next) !== Math.floor(p.shown)
      p.shown = next
      /** (item 1834) its crown to the top of what's in it now, settled with it */
      const crown = () => {
        if (!sk) return
        const foot = sk.g.position.y, sy = sk.g.scale.y
        let top = foot
        for (let j = 0; j < Math.floor(p.shown); j++) top = Math.max(top, tops[p.at[j]] + (sy - 1) * (heights[p.at[j]] - foot))
        sk.crown.position.y = (top - foot) / sy
      }
      if (more) crown()
      if (went && sk) {
        // (heard from its mouth where it is now, down with the sack)
        MOUTH_NOW.copy(sk.mouth).setY(sk.g.position.y + (sk.mouth.y - sk.g.position.y) * sk.g.scale.y)
        putIn(obj, MOUTH_NOW, went, Math.floor(next) >= n)
      }
      // (empty: the sack slumps down on its foot, a little wider, and right down it's rolled down: the emptied one in its place, dropping the
      // last bit and settling; filled again, that's put away and the full one stands up as it was; between, settled part way, its heap with it)
      if (!sk) return
      /** its height and width for how far it's settled, and what's at its mouth moved down with it (each piece by its own height) */
      const settle = (e: number) => {
        const sy = 1 - (1 - SLUMP_H) * e
        sk.g.scale.set(1 + (SLUMP_W - 1) * e, sy, 1 + (SLUMP_W - 1) * e)
        for (const item of p.at) heaps.move(item, (sy - 1) * (heights[item] - sk.g.position.y))
        crown()
      }
      // (item 804, the Origin window's: the first frame (the shop loading) put as it is, not played: an empty sack laid out rolled down, not
      // seen slumping and rolling as the shop comes up)
      if (sk.shown === null) {
        sk.k = want
        settle(want * want * (3 - 2 * want))
        sk.shown = want === 1 && !!sk.e
        if (sk.e) { sk.e.visible = sk.shown; sk.e.scale.y = 1 }
        sk.g.visible = !sk.shown
        sk.ek = 1
      }
      const rolled = want === 1 && sk.k >= 1 && !!sk.e
      // (what's drawn compared with what it kept, not with its mesh's `visible` (item 804): the room's merge had that read hidden, and it rolled
      // down again each time it was merged)
      if (sk.e && rolled !== sk.shown) { sk.shown = rolled; sk.e.visible = rolled; sk.g.visible = !rolled; sk.ek = 0 }
      if (rolled && sk.e && sk.ek < 1) {
        sk.ek = Math.min(1, sk.ek + dt * ROLL_RATE)
        const u = 1 - (1 - sk.ek) ** 3
        sk.e.scale.y = ROLL_FROM + (1 - ROLL_FROM) * u
      }
      if (sk.k === want) return
      sk.k = want > sk.k ? Math.min(want, sk.k + dt * SLUMP_RATE) : Math.max(want, sk.k - dt * SLUMP_RATE)
      settle(sk.k * sk.k * (3 - 2 * sk.k))
    })
  })
  // (the sacks of potatoes, sweet potatoes and onions, and the baskets of the summer vegetables and the burdock beside them: how many of each
  // (the carrots chilled now, the owner's))
  const says = () => {
    const n = (id: string) => SUPPLIES.has(id)
    return n('Potato') < 0 ? '點一下看常溫區的庫存'
      : `馬鈴薯 ${n('Potato')}・地瓜 ${n('SweetPotato')}・洋蔥 ${n('Onion')}・牛蒡 ${n('Gobo')}・番茄 ${n('Tomato')}・小黃瓜 ${n('Cucumber')}・茄子 ${n('Eggplant')}・青椒 ${n('Piman')}・甜椒 ${n('Paprika')}・玉米 ${n('GrilledCorn')}｜點一下看常溫區的庫存`
  }
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group onPointerOver={(e) => { if (getEdit().on) return; tipOver('常溫蔬菜', says()).onPointerOver(e) }}
      onPointerOut={(e) => { if (getEdit().on) return; tipOver('常溫蔬菜', '').onPointerOut(e) }}
      onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; askPantry('ambient', 'sack') }}>
      <primitive object={obj} />
    </group>
  )
}
/** (item 1834) how one thing heaped lies (its meshes, `r`'s frame), for the second cook's hands (game/kitchen/sackTake) */
function heaped(r: THREE.Object3D, meshes: THREE.Mesh[]): Lump[] {
  const pts: number[] = [], v = new THREE.Vector3(), inv = r.matrixWorld.clone().invert(), to = new THREE.Matrix4()
  for (const m of meshes) {
    const pos = m.geometry.attributes.position
    to.multiplyMatrices(inv, m.matrixWorld)
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(to); pts.push(v.x, v.y, v.z) }
  }
  return lumpsOf(pts)
}
/** ... in the world, `up` moved up in `r`'s frame */
function inWorld(r: THREE.Object3D, list: readonly Lump[], up: number): Lump[] {
  const v = new THREE.Vector3(), s = r.getWorldScale(v).y
  return list.map((l) => { r.localToWorld(v.set(l.x, l.y + up, l.z)); return { x: v.x, y: v.y, z: v.z, wide: l.wide * s, tall: l.tall * s } })
}
/** what's in each of the baskets of vegetables in front of the sacks (item 133; item 262: two crates and the basket, each its own vegetables) */
const VEG_SAYS: Record<VegNode, [string, string]> = {
  VegCrate: ['蔬菜木箱', '番茄、甜椒、茄子、青椒｜點一下看常溫區的庫存'],
  // (item 1196: the carrots, daikon and leeks kept chilled, in the cook table's fridge (CubbyStock); here only the burdock, in its earth, and
  // beside it, item 1834, the corn)
  VegCrate2: ['玉米牛蒡木箱', '帶皮的玉米、帶泥的牛蒡｜點一下看常溫區的庫存'],
  VegBasket: ['蔬菜提籃', '小黃瓜、櫛瓜、白菜、高麗菜、青花菜、櫻桃蘿蔔｜點一下看常溫區的庫存'],
}
export type VegNode = 'VegCrate' | 'VegCrate2' | 'VegBasket'
// (the stock each kind of vegetable in them shows: data/larder's VEG_STOCK (item 262: as many as there are, the first so many, bottom up; none
// at none; item 1196: only what's kept at room temperature); a kind it doesn't name, as one that isn't on the menu, there while the larder
// has anything at all: so the sheets of newspaper under what's in them (item 1194, their kind Paper))
const LARDER = ['Potato', 'SweetPotato', 'Onion', ...Object.values(VEG_STOCK).filter((x): x is string => !!x)]
/**
 * One of the two baskets of vegetables on the floor in front of the sacks (blender/produce.py's VegCrate, a slatted wooden crate, or
 * VegBasket, a wicker basket with a handle; item 133, the owner's): inked, folded by material; pointed at, what's in it; clicked, the stock
 * opens on the room-temperature tab, as the sacks' does.
 */
export function VegBasket({ node }: { node: VegNode }) {
  const gltf = useGLTF(PRODUCE_URL) as unknown as { scene: THREE.Group }
  const { obj, kinds, pile, mouth } = useMemo(() => {
    // (each vegetable its own piece in the model, <node>_<Kind>_<i>, the first at the bottom (blender/produce.py, item 262): kept out of the
    // container's merging, to be counted out as there's stock)
    const vegRe = new RegExp(`^${node}_(?!Frame)([A-Za-z]+)_(\\d+)$`)
    const vegOf = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) { const x = vegRe.exec(q.name); if (x) return { kind: x[1], i: +x[2] } } return null }
    // (a fine ink line: the room's 4 mm round vegetables this small drew a thick black ring round each, a cartoon's blobs (item 153))
    const r = partOf(gltf.scene, node, 0.0022, (o) => !!vegOf(o))
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true })
    const rim = mouthOf(r, (o) => !/Handle/.test(o.name) && (/_Paper_/.test(o.name) || !vegOf(o))).y
    // (each kind's pieces by material, and by their number)
    const byKind = new Map<string, Map<THREE.Material, { m: THREE.Mesh; i: number }[]>>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || (m.material as THREE.Material).side === THREE.BackSide) return
      const v = vegOf(o)
      if (!v) return
      const mats = byKind.get(v.kind) ?? new Map<THREE.Material, { m: THREE.Mesh; i: number }[]>()
      byKind.set(v.kind, mats)
      const list = mats.get(m.material as THREE.Material) ?? []
      mats.set(m.material as THREE.Material, list)
      list.push({ m, i: v.i })
    })
    // (the whole pile at once, every kind's pieces in one: a mesh for each material and one ink line for all of it (pileBatch, item 804: a
    // mesh and a line for each kind and colour, the basket was 24 draws); each kind's pieces in their order, by their number, shown as there's
    // stock for so many of them)
    const items: THREE.Mesh[][] = [], lumps: Lump[][] = []
    r.updateMatrixWorld(true)
    const kinds = [...byKind].map(([kind, mats]) => {
      const byNumber = new Map<number, THREE.Mesh[]>()
      for (const list of mats.values()) for (const { m, i } of list) { const a = byNumber.get(i) ?? []; a.push(m); byNumber.set(i, a) }
      const order = [...byNumber.keys()].sort((a, b) => a - b)
      const at = order.map((i) => { items.push(byNumber.get(i)!); lumps.push(kind === 'Paper' ? [] : heaped(r, byNumber.get(i)!)); return { i, item: items.length - 1 } })
      return { stock: VEG_STOCK[kind] ?? null, all: Math.max(...order) + 1, shown: -1, at }
    })
    const pile = pileBatch(r, items)
    // (what's heaped in it now, all of it or the ones of one food: which of them the second cook's hands go to (roasting/crew's sackSpot, item 1834))
    r.userData.heap = (food?: string): Lump[] =>
      kinds.flatMap((k) => (food && k.stock !== food ? [] : k.at.flatMap(({ i, item }) => (i < Math.floor(k.shown) ? inWorld(r, lumps[item], 0) : []))))
    // (and how high its sides are, the newspaper in it with them, the basket's handle not)
    r.userData.rim = () => r.localToWorld(new THREE.Vector3(0, rim, 0)).y
    // (its mouth: the top of what it's made of, where a delivery's put in (item 607))
    return { obj: r, kinds, pile, mouth: mouthOf(r) }
  }, [gltf, node])
  useFrame((_, dt) => {
    // (none of anything in the larder: the kinds that aren't on the menu go too; no shop running: all of them there)
    const any = LARDER.some((id) => SUPPLIES.has(id) !== 0)
    let went = 0, full = true
    for (const k of kinds) {
      const n = pileShown(k.stock ? SUPPLIES.has(k.stock) : any ? -1 : 0, k.all)
      // (a delivery (item 607): put in one after another (game/fillUp); used, at once)
      const next = fillToward(k.shown, n, k.all, dt)
      went += landed(k.shown, next)
      full &&= Math.floor(next) >= n
      if (k.shown >= 0 && Math.floor(next) === Math.floor(k.shown)) { k.shown = next; continue }
      k.shown = next
      const m = Math.floor(next)
      for (const { i, item } of k.at) pile.show(item, i < m)
    }
    if (went) putIn(obj, mouth, went, full)
  })
  const [title, hint] = VEG_SAYS[node]
  return (
    <group onPointerOver={(e) => { if (getEdit().on) return; tipOver(title, hint).onPointerOver(e) }}
      onPointerOut={(e) => { if (getEdit().on) return; tipOver(title, '').onPointerOut(e) }}
      onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; askPantry('ambient', 'sack') }}>
      <primitive object={obj} />
    </group>
  )
}
/** how many sticks the sack shows full (two sacks' worth and over: all of them) */
const STICKS_SHOWN = 14
/** (item 1883) the sticks as they stand in it, in the order they're shown (the outer ring goes first, the middle ones stand longest): each one's
 * foot (the sack's frame), which way it leans out and how far (rad), how long, how thick (its model's radius), turned how about itself: no two
 * alike, as binchotan comes, thin branches and stout ones, their tops at every height */
const SACK_FOOT = 0.34
const SACK_COAL = Array.from({ length: STICKS_SHOWN }, (_, k) => {
  const f = (s: number) => { const x = Math.sin((k + 1) * s) * 43758.5453; return x - Math.floor(x) }
  const inner = k < 5, a = (2 * Math.PI * (inner ? k : k - 5)) / (inner ? 5 : 9) + (inner ? 0 : 0.3), out = inner ? 0.046 : 0.1
  return { x: out * Math.cos(a), z: out * Math.sin(a), a, lean: (inner ? 0.04 : 0.13) + 0.05 * f(12.9898), len: 0.22 + 0.11 * f(78.233),
    r: (inner ? 0.016 : 0.018) + 0.009 * f(39.425), spin: 6.28 * f(93.989) }
})
let sackCoal: THREE.MeshToonMaterial | null = null
/**
 * The sack of binchotan on the floor by the cook table (blender/produce.py's CharcoalSack, item 1883: an open jute sack, its print here): the
 * crate on the table is filled from it. As many sticks stand up out of it as it has left (none, when it's empty), the crate's own
 * (binchotanModel); pointed at, it lights and says how many; clicked, the stock opens on its supplies' tab.
 */
export function CharcoalSack() {
  const gltf = useGLTF(PRODUCE_URL) as unknown as { scene: THREE.Group }
  const bin = useBinchotan()
  const { obj, sticks, mouth } = useMemo(() => {
    const r = partOf(gltf.scene, 'CharcoalSack', 0.004)
    // (its mouth, where a delivery's sticks are stood in (item 607): the top of its sack, not of the sticks standing up out of it)
    const mouth = mouthOf(r)
    const mat = (sackCoal ??= Object.assign(new THREE.MeshToonMaterial({ map: bin.cold }), { name: 'SackCharcoal' }))
    const list = SACK_COAL.map((s, k) => {
      const m = new THREE.Mesh(bin.stick(s.len, s.r, k), mat)
      m.name = `CharcoalStick${k}`
      // (leant out about its foot, turned about itself first)
      m.quaternion.setFromAxisAngle(new THREE.Vector3(Math.sin(s.a), 0, -Math.cos(s.a)), s.lean).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.spin))
      m.position.set(0, s.len / 2, 0).applyQuaternion(m.quaternion).add(new THREE.Vector3(s.x, SACK_FOOT, s.z))
      m.receiveShadow = true
      return m
    })
    r.add(...list)
    inkModel(r, (m) => !/^CharcoalStick/.test(m.name), { width: 0.0026, weld: true })
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true })
    // (all of them one mesh and one ink line, cut to as many as are left (they were a mesh and a line each: 28 draws))
    return { obj: r, sticks: countedBatch(r, list), mouth }
  }, [gltf, bin])
  const shown = useRef(-1)
  useFrame((_, dt) => {
    const left = SUPPLIES.coal()
    const n = left === Infinity ? STICKS_SHOWN : Math.min(STICKS_SHOWN, Math.ceil((left / (2 * SACK_STICKS)) * STICKS_SHOWN))
    // (a delivery (item 607): stood in one after another (game/fillUp); used, at once)
    const next = fillToward(shown.current, n, STICKS_SHOWN, dt)
    const went = landed(shown.current, next)
    if (shown.current < 0 || Math.floor(next) !== Math.floor(shown.current)) sticks.show(Math.floor(next))
    shown.current = next
    if (went) putIn(obj, mouth, went, Math.floor(next) >= n, 'coal')
  })
  const says = () => {
    const left = SUPPLIES.coal()
    return left <= 0 ? '麻袋空了・點一下到庫存訂木炭' : `還有 ${left === Infinity ? '' : left} 根・桌上的炭箱用完會從這裡補・點一下看庫存`
  }
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group onPointerOver={(e) => { if (getEdit().on) return; tipOver('備長炭（麻袋）', says()).onPointerOver(e) }}
      onPointerOut={(e) => { if (getEdit().on) return; tipOver('備長炭（麻袋）', '').onPointerOut(e) }}
      onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; askPantry('supplies', 'sack') }}>
      <primitive object={obj} />
    </group>
  )
}
useGLTF.preload(STOCK_URL)
useGLTF.preload(PRODUCE_URL)
