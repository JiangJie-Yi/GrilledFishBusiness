import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { colourVertices } from '@/scene/render/StaticBatch'
import { brushText, signTexture } from '@/scene/props/signFont'
import { sameProps } from '@/scene/kit/sameProps'
import { TAKEOUT } from '@/shops/grill/bar'
import { ALONG, nameOver } from '@/shops/grill/bar'
import { TasteBowlImpl } from './serving'
import { warmLater } from '@/scene/render/Prewarm'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkBoxes } from '@/scene/render/inkHull'
import { CEDAR_SAYS } from '@/game/guests/takeoutPack'
import { useStoveFood, type Stacked } from '@/shops/grill/kitchen/stoveFood'

/** The tasting bowl (試食碗): a deep round bowl of the same plum-blossom ware, where whatever's cooked by hand to try is put. */
/**
 * The takeaway box (game/takeout; the owner's): at the plating place's second slot while an order's being packed, open, its food laid in; all of
 * it in, its lid on and wrapped; gone as a server takes it out to the till.
 * (the owner's, 2026-11-13: "an unknown little brown block on the table". It was a kraft card tray, the table's own brown: open, its food in it
 * read as a little tray; shut, only its white paper band showed, a white card on the table. Now a takeaway bento as they're sold in Japan and
 * Taiwan: a black box, red inside, its rice in its own end (white, a pickled plum on it) and the food beside it; shut, a black lid wrapped in
 * the shop's printed paper (掛け紙: 火鉢, 焼魚, its red seal), a red cord round it, the chopsticks in their sleeve under it. Named when
 * pointed at.) One draw for the box, two for the lid.
 * (item 740, the owner's 「外帶餐盒要木質感」: in thin cedar now, as a 折箱 (折詰) is: the box, its lining, its cells' walls and the lid
 * pale sugi with its grain, the lid still wrapped in the shop's paper and tied with the red cord. The wood one material of its own (its grain
 * a picture, tinted on the points): two draws for the box, three for the lid, while one's out (three boxes at most).)
 * (items 1824 and 1831, the owner's 「3D 食材都顯得太過簡陋」「請做得豐富、飽滿一些」: what's beside the grilled food was blocks of colour made here,
 * thirteen hundred triangles of them; now it's made as the kitchen's other food is (blender/stovefood.py's BentoSides): rice in little barrels
 * with sesame and a pickled plum, takuan and shibazuke, the miso soup in its cup, a leaf under the fish, broccoli, carrot and lemon, two thick
 * pieces of rolled omelette. The grilled food's as big in it as on its plate at the takeaway's scale, and stands out over the box's rim: its
 * lid's a cap now (かぶせ蓋), its own rim down round the box's sides.)
 */
// (a bento's size: a fish at the plate's size lies in it, its length across the table, three side by side along it)
// (long enough for a whole saury, the longest (0.545 at the plate's size): 0.4 long, a saury's tail and a squid hung out over its end)
const BOX_W = 0.58, BOX_D = 0.26, BOX_H = 0.07
/** the rice's end of the box, past the food's on the fire's side along the table (the food where it always lay, over the box's middle before) */
const RICE_D = 0.1
/** the box's two ends along the table (its own z: the table's ALONG), from the food's middle (TAKEOUT_SPOT) (item 1783: the set bento's
 * tray stands in the same place, its middle between them: roasting/setBento) */
export const BOX_Z0 = -BOX_D / 2 - RICE_D, BOX_Z1 = BOX_D / 2
/** how high each box stands over the one under it (its lid's top): a second order's box set on the first's while that waits to be taken
 * (the owner's, 2026-11-11: a second order's fish were laid on the first's shut lid, "a strange little board with a fish on it") */
export const BOX_TIER = BOX_H + 0.03  // (over the lid, its paper, its cord and the chopsticks on it)
/** the takeaways' boxes that can stand stacked at once (item 1783: the cedar boxes and the sets' bentos in one stack) */
export const BOX_TIERS = 3
/** which box an order's food goes in: the one it has, or the lowest no other order waiting holds */
export const tierOf = (id: number) => {
  const o = TAKEOUT.orders.find((x) => x.id === id)
  if (!o) return 0
  if (o.tier === undefined) {
    const held = new Set(TAKEOUT.orders.filter((x) => x !== o && !x.taken && x.tier !== undefined).map((x) => x.tier))
    let t = 0
    while (held.has(t) && t < BOX_TIERS - 1) t++
    o.tier = t
  }
  return o.tier
}
/** one plain block of the box, its points coloured (the box's parts are one draw between them: scene/StaticBatch's colourVertices) */
const bentoBlock = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.Color) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z)
  colourVertices(g, c)
  return g
}
const CORD_RED = new THREE.Color('#c0262a'), SLEEVE_WHITE = new THREE.Color('#f4efe4')
/** the cedar (item 740): the box's outside and its bottom, its lining (paler, as the shaved 経木 lining a 折箱 is), its cells' walls, the lid
 * (it was a black moulded box, charcoal inside: item 122) */
const BENTO_CEDAR = new THREE.Color('#d4b282'), BENTO_CEDAR_IN = new THREE.Color('#e6d2a8')
const BENTO_CEDAR_WALL = new THREE.Color('#cba876'), BENTO_CEDAR_LID = new THREE.Color('#d8ba8a')
/** the cedar's grain (item 740): straight and fine along u, the latewood's darker lines a little apart and a little wavy, near white (the
 * cedar's own colour is on the points); 512 by 128 over 24 by 6 cm, tiled */
const GRAIN_U = 0.24, GRAIN_V = 0.06
const BENTO_GRAIN = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = 512; c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, 512, 128)
  let s = 4021
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  // (the earlywood's soft bands, then the latewood's lines over them: tiling top to bottom and end to end)
  for (let y = 0; y < 128; y += 2) {
    g.fillStyle = `rgba(150,110,60,${0.03 + 0.05 * rnd()})`
    g.fillRect(0, y, 512, 2)
  }
  let y = 0
  while (y < 128) {
    const w = 0.8 + rnd() * 1.6, a = 0.16 + rnd() * 0.22, ph = rnd() * Math.PI * 2, amp = 0.6 + rnd() * 1.2
    g.strokeStyle = `rgba(122,82,40,${a})`
    g.lineWidth = w
    g.beginPath()
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + amp * Math.sin((x / 512) * Math.PI * 2 * 2 + ph)
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy)
    }
    g.stroke()
    y += 3 + rnd() * 7
  }
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(110,75,35,${0.05 + 0.08 * rnd()})`
    g.fillRect(rnd() * 512, rnd() * 128, 2 + rnd() * 6, 1)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
})()
/** the cedar's one material, shared: its tints on the points, its grain the picture (the shoe cupboard's wood's program) */
const BENTO_WOOD_MAT = new THREE.MeshToonMaterial({ vertexColors: true, map: BENTO_GRAIN })
// (the boxes are put in only while the shop's open: the material made ready at load, rule 7)
if (typeof document !== 'undefined') {
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), BENTO_WOOD_MAT)
  colourVertices(w.geometry, BENTO_CEDAR)
  w.castShadow = true
  w.receiveShadow = true
  warmLater(w)
}
/** a board of the cedar: its grain laid on each face at the face's own size (u along its long way, the box's length or across its ends),
 * started a different way along for each board (`k`) so no two show the same grain */
const woodBlock = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.Color, k: number) => {
  const g = new THREE.BoxGeometry(w, h, d)
  const uv = g.attributes.uv as THREE.BufferAttribute
  // (BoxGeometry's faces in order +x, -x, +y, -y, +z, -z, four points each: what u and v run along on each)
  const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let i = 0; i < uv.count; i++) {
    const [du, dv] = sides[Math.floor(i / 4)]
    uv.setXY(i, uv.getX(i) * du / GRAIN_U + k * 0.37, uv.getY(i) * dv / GRAIN_V + k * 0.61)
  }
  g.translate(x, y, z)
  colourVertices(g, c)
  return g
}
/** what ties its lid down and what goes with it (the cord, the chopsticks in their sleeve), coloured on their points */
const BENTO_MAT = new THREE.MeshToonMaterial({ vertexColors: true })
let bentoGeo: THREE.BufferGeometry | null = null
/**
 * The bento's cells, in its own frame (x its long side, z across it from the back): as a grilled-fish bento's are laid out (item 331, the
 * owner's, 2026-11-18: 「便當有點亂塞」: the rice squeezed in a strip at the back, three great flat leaves over the middle, the broccoli and
 * carrot and a heap of shredded salad at its ends just where a fish's head and tail came, a fourth piece laid on the third): along the back
 * the rice (white, black sesame, a pickled plum in its middle), the pickles, the miso soup's cup; at the front the main cell, where what was
 * grilled lies along the box's length on a leaf, side by side, never on another (game/guests/takeoutPack's cedarPlan); and beside it a column of
 * two: broccoli, carrot and lemon, and rolled omelette. Each cell's walls low; all of it inside the box. (blender/stovefood.py puts the food in
 * by these: moved here, its cells are to be moved there too)
 */
const BENTO = {
  back: [-0.222, -0.07] as const, front: [-0.07, 0.122] as const,
  pickles: 0.04, soup: 0.13, side: [0.168, 0.282] as const, sideSplit: 0.026,
}
/** the open box, made once: its cedar, its lining, its cells' walls */
function bentoBox() {
  if (bentoGeo) return bentoGeo
  const T = 0.008, D = BOX_Z1 - BOX_Z0, zc = (BOX_Z0 + BOX_Z1) / 2, L = 0.002, gap = 0.0005, F = 0.0075
  const B = BENTO
  // (the cedar: its bottom, its lining, its sides and their lining; the cells' walls of thin cedar too (item 740))
  let k = 0
  const wallH = BOX_H * 0.78, wall = (w: number, d: number, x: number, z: number) => woodBlock(w, wallH, d, x, F + wallH / 2, z, BENTO_CEDAR_WALL, k++)
  const wood = [
    woodBlock(BOX_W, 0.005, D, 0, 0.0025, zc, BENTO_CEDAR, k++),
    woodBlock(BOX_W - 2 * T - 2 * gap, L, D - 2 * T - 2 * gap, 0, 0.005 + gap + L / 2, zc, BENTO_CEDAR_IN, k++),
    ...[BOX_Z0, BOX_Z1].flatMap((z, i) => {
      const s2 = i === 0 ? 1 : -1
      return [
        woodBlock(BOX_W, BOX_H, T, 0, BOX_H / 2, z + s2 * T / 2, BENTO_CEDAR, k++),
        woodBlock(BOX_W - 2 * T - 2 * gap, BOX_H - 0.012, L, 0, BOX_H / 2, z + s2 * (T + gap + L / 2), BENTO_CEDAR_IN, k++),
      ]
    }),
    ...[-1, 1].flatMap((sx) => [
      woodBlock(T, BOX_H, D - 2 * T, sx * (BOX_W / 2 - T / 2), BOX_H / 2, zc, BENTO_CEDAR, k++),
      woodBlock(L, BOX_H - 0.012, D - 2 * T - 2 * gap - 2 * L, sx * (BOX_W / 2 - T - gap - L / 2), BOX_H / 2, zc, BENTO_CEDAR_IN, k++),
    ]),
    // (the cells' walls: between the back row and the front; across the back row; the side column's, and across it)
    wall(0.556, 0.005, 0, B.back[1]),
    ...[B.pickles, B.soup].map((x) => wall(0.005, B.back[1] - B.back[0] - 0.006, x, (B.back[0] + B.back[1]) / 2)),
    wall(0.005, B.front[1] - B.front[0] - 0.006, B.side[0], (B.front[0] + B.front[1]) / 2),
    wall(B.side[1] - B.side[0] - 0.006, 0.005, (B.side[0] + B.side[1]) / 2, B.sideSplit),
  ]
  bentoGeo = mergeGeometries(wood.map((g) => g.toNonIndexed()))!
  return bentoGeo
}
let lidGeo: { wood: THREE.BufferGeometry; rest: THREE.BufferGeometry } | null = null
/** the lid's board: how high its under side is (over what's laid in the box: takeoutPack's CEDAR_CELL), its thickness; and how far down its rim
 * comes round the box's sides, how thick that is */
const LID_Y = 0.084, LID_T = 0.008, LID_RIM = 0.05, LID_RIM_T = 0.0055
const LID_TOP = LID_Y + LID_T
/** the lid, made once: a cap of the cedar (items 740, 1824: it was a board on the box's rim, and thick food came up through it), its rim down
 * round the box's; a red cord round both across the table, the chopsticks in their white sleeve (a red band at its top) along the cook's edge,
 * under the cord */
function bentoLid() {
  if (lidGeo) return lidGeo
  const D = BOX_Z1 - BOX_Z0, zc = (BOX_Z0 + BOX_Z1) / 2, gap = 0.0005, out = LID_RIM_T + gap
  const rimH = LID_Y - LID_RIM, rimY = (LID_Y + LID_RIM) / 2
  const wood = [
    // (its top a hair out past its rim)
    woodBlock(BOX_W + 2 * out + 0.001, LID_T, D + 2 * out + 0.001, 0, LID_Y + LID_T / 2, zc, BENTO_CEDAR_LID, 11),
    ...[BOX_Z0 - gap - LID_RIM_T / 2, BOX_Z1 + gap + LID_RIM_T / 2].map((z, i) => woodBlock(BOX_W + 2 * out, rimH, LID_RIM_T, 0, rimY, z, BENTO_CEDAR_LID, 12 + i)),
    ...[-1, 1].map((sx, i) => woodBlock(LID_RIM_T, rimH, D + 2 * gap, sx * (BOX_W / 2 + gap + LID_RIM_T / 2), rimY, zc, BENTO_CEDAR_LID, 14 + i)),
  ]
  // (the cord near the box's far end, clear of the print; the sleeve long enough to go under it)
  const cordZ = BOX_Z1 - 0.03, cw = 0.006, side = BOX_W / 2
  const parts = [
    // (the cord: over the top (above the paper and the chopsticks' sleeve), down both sides from under it, a hair out from the lid's rim, then from
    // the box's)
    bentoBlock(BOX_W + 2 * out + 0.007, 0.0045, cw, 0, LID_TOP + 0.00425, cordZ, CORD_RED),
    ...[-1, 1].flatMap((sx) => [
      bentoBlock(0.003, LID_TOP + 0.002 - LID_RIM, cw, sx * (side + out + 0.002), (LID_TOP + 0.002 + LID_RIM) / 2, cordZ, CORD_RED),
      bentoBlock(0.003, LID_RIM - 0.001, cw, sx * (side + 0.002), (LID_RIM + 0.001) / 2, cordZ, CORD_RED),
    ]),
    // (the chopsticks' sleeve: lying along the table, under the cord, toward the cook's side (its own -x is away from the cook))
    bentoBlock(0.026, 0.0035, 0.26, -side + 0.075, LID_TOP + 0.00325, zc + 0.05, SLEEVE_WHITE),
    bentoBlock(0.0265, 0.004, 0.035, -side + 0.075, LID_TOP + 0.00335, zc + 0.05 - 0.09, CORD_RED),
  ]
  lidGeo = { wood: mergeGeometries(wood.map((g) => g.toNonIndexed()))!, rest: mergeGeometries(parts.map((g) => g.toNonIndexed()))! }
  return lidGeo
}
/** (item 1888, the owner's 「外帶便當請加黑線」) how wide the ink line is round a takeaway's box: the bowls' on the counter beside it (SideBowls' 0.0012
 * of the bar's units, two of these to one) */
export const BOX_INK = 0.0024
/** the lines round the box and round its lid (its cap, down to its rim's foot): each as one block, what's inside it left alone */
const blockInk = (w: number, y0: number, y1: number, d: number) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d).translate(0, (y0 + y1) / 2, (BOX_Z0 + BOX_Z1) / 2))
  return inkBoxes(m, [[m]], BOX_INK)
}
const BOX_LINE = blockInk(BOX_W, 0, BOX_H, BOX_Z1 - BOX_Z0)
const LID_LINE = blockInk(BOX_W + 2 * LID_RIM_T + 0.002, LID_RIM, LID_TOP, BOX_Z1 - BOX_Z0 + 2 * LID_RIM_T + 0.002)
/** the wrapping paper's print (掛け紙): cream paper, a red double rule round it, the shop's name down it in black, 焼魚 beside it in red, the
 * shop's square seal under */
const KAKEGAMI = signTexture(256, Math.round(256 * (BOX_W - 0.03) / (BOX_Z1 - BOX_Z0 - 0.03)), (g, w, h) => {
  g.fillStyle = '#efe5cf'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#b3241c'
  g.lineWidth = 5
  g.strokeRect(12, 12, w - 24, h - 24)
  g.lineWidth = 2
  g.strokeRect(22, 22, w - 44, h - 44)
  brushText(g, '火', w * 0.38, h * 0.3, 104, { fill: '#1d1712' })
  brushText(g, '鉢', w * 0.38, h * 0.56, 104, { fill: '#1d1712' })
  brushText(g, '焼', w * 0.74, h * 0.3, 46, { fill: '#b3241c' })
  brushText(g, '魚', w * 0.74, h * 0.42, 46, { fill: '#b3241c' })
  g.fillStyle = '#b3241c'
  g.fillRect(w * 0.64, h * 0.72, 40, 40)
  g.fillStyle = '#efe5cf'
  g.fillRect(w * 0.64 + 8, h * 0.72 + 8, 24, 24)
  g.fillStyle = '#b3241c'
  g.fillRect(w * 0.64 + 13, h * 0.72 + 13, 14, 14)
})
const KAKEGAMI_MAT = new THREE.MeshToonMaterial({ map: KAKEGAMI })
let paperGeo: THREE.BufferGeometry | null = null
/** the paper on the lid's top, read from the cook's side: the print's right along the table (its own z), its top away from the cook (its +x) */
const kakegami = () => paperGeo ??= new THREE.PlaneGeometry(BOX_Z1 - BOX_Z0 - 0.03, BOX_W - 0.03).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2)
  .translate(0, LID_TOP + 0.0015, (BOX_Z0 + BOX_Z1) / 2)
/** hit by the pointer's ray only while it's drawn (three's ray goes through what's hidden: an empty tier's name came up over the bare table) */
function raycastShown(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]) {
  for (let q: THREE.Object3D | null = this; q; q = q.parent) if (!q.visible) return
  THREE.Mesh.prototype.raycast.call(this, ray, hits)
}
/** (item 1783: what it's for now the sets go out in their own bento) */
const CEDAR_SAYS_PROPS = nameOver(CEDAR_SAYS.title, CEDAR_SAYS.hint)
export const TakeoutBox = memo(function TakeoutBox({ at }: { at: () => THREE.Vector3 }) {
  // (where it stands asked every frame: the serving counter's found a moment after, and may be moved in edit mode)
  const g = useRef<THREE.Group>(null)
  useFrame(() => { if (g.current) g.current.position.copy(at()) })
  return (
    <group ref={g} name="takeout-boxes" rotation-y={Math.atan2(ALONG.x, ALONG.z)} {...CEDAR_SAYS_PROPS}>
      {Array.from({ length: BOX_TIERS }, (_, k) => <OneBox key={k} tier={k} />)}
    </group>
  )
})
/** what's in it beside what was grilled (its frame the box's own) */
const SIDES: Stacked = [['BentoSides', 0]]
/** one order's box, at its tier: shown from its first piece in, its lid on once all of it is */
// (item 374: drawn again only as its own props change; it was with every redraw of the takeaway boxes, 5.8 a second, its one prop the same)
const OneBox = memo(function OneBox({ tier }: { tier: number }) {
  const g = useRef<THREE.Group>(null)
  const lid = useRef<THREE.Group>(null)
  const food = useStoveFood()
  useFrame(() => {
    // (item 1783: not a set's, laid in its bento at the same tier: roasting/setBento)
    const o = TAKEOUT.orders.find((x) => !x.taken && !x.set && (x.packed > 0 || !!x.opened) && x.tier === tier)
    if (g.current) g.current.visible = !!o
    // (item 1780: its own food all in, not the order's: its clamshell's packed apart, and may be later)
    if (lid.current) lid.current.visible = !!o && o.packed >= o.items
  })
  return (
    <group ref={g} position-y={tier * BOX_TIER} visible={false}>
      <mesh geometry={bentoBox()} material={BENTO_WOOD_MAT} castShadow receiveShadow raycast={raycastShown} />
      <mesh geometry={BOX_LINE.geometry} material={BOX_LINE.material} raycast={NO_RAY} userData-inked />
      <mesh geometry={food.shape(SIDES)} material={food.mat} castShadow receiveShadow raycast={raycastShown} userData-inked />
      <group ref={lid} visible={false}>
        <mesh geometry={LID_LINE.geometry} material={LID_LINE.material} raycast={NO_RAY} userData-inked />
        <mesh geometry={bentoLid().wood} material={BENTO_WOOD_MAT} castShadow receiveShadow raycast={raycastShown} />
        <mesh geometry={bentoLid().rest} material={BENTO_MAT} castShadow receiveShadow raycast={raycastShown} />
        <mesh geometry={kakegami()} material={KAKEGAMI_MAT} receiveShadow raycast={raycastShown} />
      </group>
    </group>
  )
})
export const TasteBowl = memo(TasteBowlImpl, sameProps)
