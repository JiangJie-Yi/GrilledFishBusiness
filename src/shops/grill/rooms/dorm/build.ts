// (item 2031, the owner's 「二樓需大改造，紅空這節不要，然後欠缺可互動元件。」) The room upstairs put together from its models (blender/dorm.py, dormsafe.py, dormlife.py, roomTrashCan.py) as DormRoom
// draws it. Nearly all of it is one material (blender/roomtrim.py's one sheet, the tint and the shade in its points): the room itself one draw and its lines another, what moves or comes and goes
// another two, the walls the view takes away among it (rooms/dorm/moving), the small lights one (rooms/dorm/glows).
import * as THREE from 'three'
import type { GameId } from '@/data/dormGames'
import { CUSHIONS } from '@/game/staff/dormPlaces'
import type { Cuts } from '@/game/staff/dormView'
import { leafed } from '@/scene/props/foliage'
import { inkModel } from '@/scene/render/inkHull'
import { heardNone } from '@/shops/grill/sounds/gameSound'
import { TV_H, TV_PIX, TV_W } from '@/shops/grill/rooms/dormTvShows'
import { Glows, type Glow } from './glows'
import { lifeOf } from './life'
import { Moving } from './moving'
import { Writing } from './writing'

/** the room's marks (blender/dorm.py's empties), in its own frame */
// (item 1960: the seats round the table are game/staff/dormPlaces' now)
export type Marks = { beds: THREE.Vector3[]; top: THREE.Vector3
  /** the television's screen's middle (items 612, 613) */
  tv: THREE.Vector3 }
/** the safe's own parts that move or come and go (blender/dormsafe.py's nodes) */
export type SafeNodes = { door: THREE.Object3D | null; dial: THREE.Object3D | null; lever: THREE.Object3D | null; cash: THREE.Object3D | null }
export type Wall = keyof Cuts
/** the walls' pieces in the model, and what goes with one of them */
const HUNG: Record<string, Wall> = {
  DormLeftCut: 'left', DormRightCut: 'right', DormBackCut: 'back', DormFrontCut: 'front', DormBathCut: 'bath', DormClosetCut: 'closet', DormBalconyDoor: 'right', DormBathDoor: 'back',
  TgNoodles: 'left', TgSink: 'left', TgDuty: 'closet', TgCalendar: 'back', TgClock: 'back', TgRemote: 'back',
}
const wallOf = (name: string): Wall | null => HUNG[name] ?? (/^Mv(Sash|Shoji|Clock)/.test(name) ? 'back' : /^MvFusuma/.test(name) ? 'closet' : /^(MvSinkKnob|DormSinkWater|Nd)/.test(name) ? 'left' : null)
/** what moves, and what's there only some of the time: a year's half, one of them living here, a door open on it, the walls the view takes away and what hangs on them; the leaves (all the room's one draw) */
const LOOSE = /^(Mv|Nk|Nd|Dc|Sn|Pd|Cp|DormSet\d|DormLedger|DormPillowScreen|DormKotatsu$|DormFan$|DormHeater$|DormTubLid$|DormTubWater\d?$|DormTapWater$|DormSinkWater$|TgPlant(Leaves|Bloom)$|DormDeckLeaves$|DormSafe(Door|Dial|Handle|Cash)$)/
/** those somebody else moves by an object of the scene (the balcony's glass leaf, the bathroom's door, the safe's): a bare one in their place, what's drawn goes as it does */
const LED = ['DormBalconyDoor', 'DormBathDoor', 'DormSafeDoor', 'DormSafeDial', 'DormSafeHandle', 'DormSafeCash'] as const
/** what's lit under the pointer of those drawn with the room itself (rooms/dorm/lit): a copy of each kept as it came */
const COPIED = /^(Tg|DormLamp$|DormSafe$|LifeShelf$|LifeConsole$|RoomTrashCan$)/
/** no line round these: the light, what's on the screen, glass and mirrors, the wastebasket's mesh (item 1163: its rims are), the dark in the stair's opening */
const BARE = /DormLampShade|DormScreen|DormLed|DormBathWater|DormMirror|DormFrosted|DormBathWindow|DormGlass|TrashCanMesh|LifeLed|DormVeil|DormShell|DormGlow|Foliage/
/** the room's lines, in its own metres (the dining room's 0.0016 a metre) */
const LINE = 0.0016
/** from one's place on the shelf at the beds' heads to the next one's */
const NOOK_STEP = 0.8067
/** a point of the trim sheet that's plain white (blender/roomtrim.py's band "white"): a plain colour drawn with the rest */
const WHITE_UV = [0.5, 0.0098] as const
/** the room's own warmth (item 637: OwnerBeside has it a shade warmer the night he's up here) */
const WARM = '#2a1f14'
/** the wastebasket's mesh: drawn both sides (the far side's wires seen through the near side's) and blended, writing no depth */
export const BIN_WIRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide } as const

/** the lights beside the lamp, and what each lights: the lanterns at the beds' heads (the wall over them, the pillow under), the desk lamp, the stove, the brazier's embers, the washing machine's
 * and the television's own small lights */
const PAPER = '#ffb765'
const GLOWS: readonly Glow[] = [
  ...[-2.01, -1.203, -0.397].map((x, k): Glow => ({ name: `GlowBed${k}`, color: PAPER, pools: [{ x, y: 0.72, z: -3.2435, w: 0.86, h: 0.92, to: 'z', k: 0.62 }, { x: x + 0.12, y: 0.0572, z: -2.8, w: 0.9, h: 0.72, to: 'y', k: 0.3 }] })),
  { name: 'GlowDesk', color: '#ffc27a', pools: [{ x: -1.6, y: 0.3165, z: 2.1, w: 0.66, h: 0.5, to: 'y', k: 0.75 }, { x: -1.5, y: 0.0562, z: 1.94, w: 1.5, h: 1.1, to: 'y', k: 0.3 }] },
  { name: 'GlowHeater', color: '#ff7a34', pools: [{ x: -1.62, y: 0.0572, z: -0.62, w: 1.1, h: 1.1, to: 'y', k: 0.5 }] },
  { name: 'GlowEmber', color: '#ff5a26', pools: [{ x: -0.735, y: 0.3215, z: 1.62, w: 0.26, h: 0.28, to: 'y', k: 0.5 }] },
  // (item 2031: the flame under the kettle; the light in the fridge, on what's in it and out over the boards before it; the radio's dial; the bath's panel)
  { name: 'GlowGas', color: '#5aa8ff', pools: [{ x: -2.44, y: 0.5512, z: 0.93, w: 0.3, h: 0.3, to: 'y', k: 0.42 }] },
  { name: 'GlowFridge', color: '#eaf4ff', pools: [{ x: -2.5485, y: 0.4, z: -0.31, w: 0.36, h: 0.62, to: 'x', k: 0.5 }, { x: -2.02, y: 0.0572, z: -0.31, w: 0.66, h: 0.56, to: 'y', k: 0.3 }] },
  { name: 'GlowRadio', color: '#ffd38a', pools: [] },
  { name: 'GlowRemote', color: '#ffb04a', pools: [] },
  { name: 'Led', color: '#8affb4', pools: [] },
]

/** a box's UVs laid flat along its x and y (the screen's face: 0 to 1 across, 0 to 1 up) */
function planar(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox()
  const b = geo.boundingBox!, p = geo.attributes.position, uv = new Float32Array(p.count * 2)
  const w = b.max.x - b.min.x || 1, h = b.max.y - b.min.y || 1
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / w; uv[i * 2 + 1] = (p.getY(i) - b.min.y) / h }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}
/** (item 2015) the light lying across the balcony's glass door, added over what's seen through it (a halo's kind of material, its program): next to nothing all over, a broad streak and a thin one slanting down it */
function sheenTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#15191c'; g.fillRect(0, 0, 64, 64)
  g.translate(32, 32); g.rotate(0.62)
  for (const [x, w, a] of [[-11, 17, 0.75], [7, 5, 0.5]] as const) {
    const s = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
    s.addColorStop(0, 'rgba(226,238,244,0)'); s.addColorStop(0.35, `rgba(226,238,244,${a})`); s.addColorStop(0.75, `rgba(226,238,244,${a * 0.8})`); s.addColorStop(1, 'rgba(226,238,244,0)')
    g.fillStyle = s; g.fillRect(x - w / 2, -64, w, 128)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** its two leaves, each laid out for that by its z and its y (the washing machine's round door by its x) */
function glassUv(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox()
  const b = geo.boundingBox!, p = geo.attributes.position, uv = new Float32Array(p.count * 2), byX = b.max.x - b.min.x > b.max.z - b.min.z
  const u0 = byX ? b.min.x : b.min.z, u1 = byX ? b.max.x : b.max.z
  for (let i = 0; i < p.count; i++) { uv[i * 2] = ((byX ? p.getX(i) : p.getZ(i)) - u0) / (u1 - u0 || 1); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1) }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}
/** the glow round the set as its picture's lit (its plane this much the screen's width and height) */
export const HALO_W = 1.7, HALO_H = 1.9
/** that glow's picture: a soft rim out from the screen's edge, clear over the screen itself (the picture not washed over), white (its
 * material's colour the picture's) */
function haloTexture() {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 80
  const g = c.getContext('2d')!
  const w = c.width / HALO_W, h = c.height / HALO_H, x = (c.width - w) / 2, y = (c.height - h) / 2
  // (laid three times over: the rim's light strongest at the frame, gone a hand's breadth out)
  g.shadowColor = '#ffffff'; g.shadowBlur = 13
  g.fillStyle = '#ffffff'
  for (let i = 0; i < 3; i++) g.fillRect(x, y, w, h)
  g.globalCompositeOperation = 'destination-out'
  g.shadowBlur = 0
  g.fillRect(x, y, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** (item 1373) the quilts over those asleep, the blue and the pink: each its print and its collar's white; item 1674: their print on the owner's set's quilt (FutonSet) */
const quiltsOf = (byName: (n: string) => THREE.Material | null) => ['DormFutonBlue', 'DormFutonPink'].map((n) => {
  const print = byName(n), white = byName('DormSheet')
  return print && white ? [print, white] : null
})

/** a mesh's colours three numbers to a point as the rest of the shop's are (the file's have a fourth: a program of their own) */
function threes(g: THREE.BufferGeometry) {
  const c = g.attributes.color
  if (!c || c.itemSize === 3) return
  const a = new Float32Array(c.count * 3)
  for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i) }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
}
/** a plain-coloured shape as the trim sheet's: its colour in its points, their place the sheet's white */
function plain(g: THREE.BufferGeometry, c: THREE.Color) {
  const n = g.attributes.position.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), out = new THREE.BufferGeometry()
  for (let i = 0; i < n; i++) { uv[i * 2] = WHITE_UV[0]; uv[i * 2 + 1] = WHITE_UV[1]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
  out.setAttribute('position', g.attributes.position); out.setAttribute('normal', g.attributes.normal)
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3))
  if (g.index) out.setIndex(g.index)
  return out
}
/** everything under `root`, one mesh to a material, their triangles by their lists as they came (scene/render/StaticBatch's mergeByMaterial writes each corner out: twice the points) */
function together(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(), by = new Map<THREE.Material, THREE.Mesh[]>(), m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3(), v = new THREE.Vector3()
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const mat = m.material as THREE.Material, l = by.get(mat); if (l) l.push(m); else by.set(mat, [m]) } })
  for (const [mat, ms] of by) {
    let nv = 0, ni = 0
    for (const m of ms) { nv += m.geometry.attributes.position.count; ni += m.geometry.index?.count ?? m.geometry.attributes.position.count }
    const t = mat as THREE.MeshToonMaterial, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = t.vertexColors ? new Float32Array(nv * 3) : null
    const list = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni)
    let a = 0, b = 0
    for (const m of ms) {
      const g = m.geometry, n = g.attributes.position.count, p = g.attributes.position, q = g.attributes.normal, w = g.attributes.uv, c = g.attributes.color
      m4.multiplyMatrices(inv, m.matrixWorld); m3.getNormalMatrix(m4)
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m4).toArray(pos, (a + i) * 3)
        v.fromBufferAttribute(q, i).applyMatrix3(m3).normalize().toArray(nor, (a + i) * 3)
        if (w) { uv[(a + i) * 2] = w.getX(i); uv[(a + i) * 2 + 1] = w.getY(i) }
        if (col) { col[(a + i) * 3] = c ? c.getX(i) : 1; col[(a + i) * 3 + 1] = c ? c.getY(i) : 1; col[(a + i) * 3 + 2] = c ? c.getZ(i) : 1 }
      }
      const k = g.index?.count ?? n
      for (let i = 0; i < k; i++) list[b + i] = a + (g.index ? g.index.getX(i) : i)
      a += n; b += k
    }
    const geo = new THREE.BufferGeometry(), one = ms[0], ink = !!(mat as THREE.ShaderMaterial).isShaderMaterial
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    if (!ink) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geo.setIndex(new THREE.BufferAttribute(list, 1))
    const mesh = new THREE.Mesh(geo, mat)
    mesh.name = `${root.name || 'Dorm'}-${mat.name || (ink ? 'ink' : 'mesh')}`
    mesh.castShadow = ms.some((m) => m.castShadow); mesh.receiveShadow = ms.some((m) => m.receiveShadow); mesh.renderOrder = one.renderOrder
    mesh.raycast = () => {}
    if (one.userData.inked) mesh.userData.inked = true
    for (const m of ms) m.removeFromParent()
    root.add(mesh)
  }
  return root
}

/** nothing on it, for a plain colour drawn by the glass's program (with a picture, no light on it) instead of one of its own */
function blank() {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

export function buildRoom(rooms: THREE.Object3D, bins: THREE.Object3D, safes: THREE.Object3D, lives: THREE.Object3D) {
  const r = (rooms.getObjectByName('DormRoot') ?? rooms).clone(true)
  r.position.set(0, 0, 0)
  // (the wastebasket (item 1163): its own model stood on the room's mark, one of the room's things from here on)
  const binAt = r.getObjectByName('DormBinSpot')?.position.clone() ?? new THREE.Vector3(0.7, 0.055, 1.15)
  const bin = bins.clone(true)
  bin.position.copy(binAt)
  r.add(bin)
  // (item 1639: the safe, built where it stands in the room's frame; the room's, merged with the rest but its door, the dial and the lever on it, which the owner opens and turns (OwnerSafe), and the
  // money on its shelf (item 2013), there while it's any)
  r.add(safes.clone(true))
  const node = (n: string) => r.getObjectByName(n) ?? null
  // (item 1960: what those living up here have about them (blender/dormlife.py, built in the room's own frame): what stands there one of the room's things, merged with them; the rest taken up and put back)
  const life = lifeOf(lives)
  for (const p of life.stands) r.add(p)
  // (the spare cushion, the same as the blue one, where the washing's folded)
  const blue = node('DormZabuton1')
  if (blue) { const spare = blue.clone(true); spare.name = 'DormZabutonSpare'; spare.position.x += CUSHIONS[3].x - CUSHIONS[1].x; spare.position.z += CUSHIONS[3].z - CUSHIONS[1].z; r.add(spare) }

  // ---- what it's made of: the trim sheet's one material for nearly all of it, plain colours with it; what shines, what's seen through and the television their own
  const made = new Map<string, THREE.Material>()
  // (the television's screen (items 612, 613): its own small canvas, what's on drawn into it (dormTvShows); unlit, as the drink fridges' thermostats' displays are (the one shader for both, made with
  // theirs as the shop loads: none made going up the stair))
  const tvCanvas = document.createElement('canvas')
  tvCanvas.width = TV_W * TV_PIX; tvCanvas.height = TV_H * TV_PIX
  tvCanvas.getContext('2d')!.scale(TV_PIX, TV_PIX)
  const tvTex = new THREE.CanvasTexture(tvCanvas)
  tvTex.colorSpace = THREE.SRGBColorSpace
  let screen: THREE.Mesh | null = null, trim: THREE.MeshToonMaterial | null = null
  // (item 1960: where the lamp's light comes from: the foot of its shade; the game console's lamp, lit while it's on: a material of its own, the sheet's picture)
  const lampAt = new THREE.Vector3(-0.45, 1.62, 0), led = new THREE.MeshBasicMaterial({ color: '#3a4048' }), white = new THREE.Color('#ffffff')
  led.name = 'LifeLed'
  const warm = () => new THREE.Color(WARM)
  const trimOf = (map: THREE.Texture | null) => (trim ??= new THREE.MeshToonMaterial({ name: 'DormTrim', map, vertexColors: true, emissive: warm(), emissiveIntensity: 1 }))
  r.traverse((o) => { const m = o as THREE.Mesh, src = m.isMesh ? (m.material as THREE.MeshStandardMaterial) : null; if (src?.name === 'DormTrim') trimOf(src.map) })
  const shells = new Map<string, THREE.BufferGeometry[]>(), shine: THREE.Object3D[] = []
  r.updateMatrixWorld(true)
  r.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial, name = src.name
    m.castShadow = !/DormLampShade|TrashCanMesh|DormGlass|DormVeil|DormShell/.test(name)
    m.receiveShadow = !/DormScreen|DormGlass|DormVeil|DormShell/.test(name)
    // (nor round what lies flat: the wet on the mat, the bath's water with something in it)
    if (BARE.test(name) || /ConsoleLight|^MvDrops|^DormTubWater/.test(m.name)) m.userData.inked = true
    if (leafed(m)) return
    // (what shines goes into the small lights' one draw, as it lies in the room)
    if (name === 'DormGlow' || name === 'DormLed') {
      let up: THREE.Object3D = m
      while (up.parent && up.parent !== r) up = up.parent
      const key = name === 'DormLed' ? 'Led' : up.name, l = shells.get(key) ?? shells.set(key, []).get(key)!
      l.push(m.geometry.clone().applyMatrix4(m.matrixWorld))
      shine.push(m)
      return
    }
    if (/ConsoleLight/.test(m.name)) { led.map = src.map ?? null; m.material = led; m.castShadow = false; return }
    if (name === 'DormTrim') { threes(m.geometry); m.material = trimOf(src.map); return }
    let t = made.get(name) ?? null
    if (!t) {
      t = name === 'DormLampShade' ? new THREE.MeshBasicMaterial({ color: '#ffe6b8' })
        : name === 'DormScreen' ? new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })
          // (item 2015: the balcony's glass door: only the light on it, over what's out there)
          : name === 'DormGlass' ? new THREE.MeshBasicMaterial({ map: sheenTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.36, toneMapped: false })
            // (the dark down the stair's opening, a sheet of it at each step; and what's under the floor there, drawn as nothing, over whoever's on the stair below it: seen down the opening, never under
            // the room)
            : name === 'DormVeil' ? new THREE.MeshBasicMaterial({ color: '#0c0806', map: blank(), transparent: true, depthWrite: false, opacity: 0.42, toneMapped: false })
              : name === 'DormShell' ? new THREE.MeshBasicMaterial({ colorWrite: false })
                : name === 'TrashCanMesh' ? new THREE.MeshToonMaterial({ map: src.map ?? null, emissive: warm(), emissiveIntensity: 1, ...BIN_WIRE })
                  // (with a picture of its own, or lit by the day outside (the frosted panes, items 456 and 2031); any other a plain colour, one of the trim sheet's)
                  : src.map || name === 'DormBathWindow' ? new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null, emissive: warm(), emissiveIntensity: 1 }) : null
      if (t) { t.name = name; made.set(name, t) }
    }
    if (!t) { m.geometry = plain(m.geometry, src.color); m.material = trimOf(null); return }
    m.material = t
    if (name === 'DormLampShade') { const b = new THREE.Box3().setFromObject(m); b.getCenter(lampAt); lampAt.y = b.min.y }
    if (name === 'DormShell') m.renderOrder = -2
    if (name === 'DormVeil') m.renderOrder = 1
    if (name === 'DormScreen') {
      // (the picture across the screen's face: its own copy of the box (the loader's kept as it came), laid out by its x and y)
      m.geometry = m.geometry.clone()
      planar(m.geometry)
      screen = m
    }
    if (name === 'DormGlass') { m.geometry = m.geometry.clone(); glassUv(m.geometry) }
  })
  for (const m of shine) m.removeFromParent()
  // (the quilts' prints and the sheets' white (item 1384): what they're on in the model only carries them)
  const byName = (n: string) => made.get(n) ?? null, quilts = quiltsOf(byName)
  node('DormPrints')?.removeFromParent()

  // ---- (item 2031) those moved by an object of the scene: its place taken by a bare one, the thing itself out to the room's own frame with the rest of what moves (the dial and the lever on the
  // safe's door go with it)
  const led_ = new Map<string, THREE.Object3D>()
  for (const n of LED) { const o = node(n); if (o) { const g = new THREE.Object3D(); g.name = `${n}At`; g.position.copy(o.position); g.quaternion.copy(o.quaternion); led_.set(n, g) } }
  for (const n of LED) { const o = node(n), g = led_.get(n); if (o && g) (led_.get(o.parent?.name ?? '') ?? r).add(g) }
  for (const n of LED) { const o = node(n); if (o) r.attach(o) }
  const lead = (n: (typeof LED)[number]) => led_.get(n) ?? null
  const safe: SafeNodes = { door: lead('DormSafeDoor'), dial: lead('DormSafeDial'), lever: lead('DormSafeHandle'), cash: lead('DormSafeCash') }

  // ---- a copy of each thing the pointer can do something with, as it came, to be lit under it (rooms/dorm/RoomThings; of what moves, rooms/dorm/moving keeps the shapes)
  const own = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material }[]>()
  r.traverse((o) => {
    if (!COPIED.test(o.name) || LOOSE.test(o.name) || HUNG[o.name]) return
    const l: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = []
    o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && !/DormScreen|LifeLed/.test((m.material as THREE.Material).name)) l.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat: m.material as THREE.Material }) })
    own.set(o.name, l)
  })

  // ---- one of each of the things one may have on their shelf for each of the three (blender/dorm.py has them in the first one's), so two of them can both read
  for (const o of r.children.filter((q) => q.name.startsWith('Nk'))) {
    for (const k of [1, 2]) { const c = o.clone(true); c.name = `${o.name}${k}`; c.position.x += NOOK_STEP * k; r.add(c) }
    o.name = `${o.name}0`
  }

  // ---- what moves, or comes and goes, out of the rest and into its own (rooms/dorm/moving), each with the wall it hangs on; the walls the view takes away too (six draws and their lines' six, once)
  const loose = r.children.filter((o) => LOOSE.test(o.name) || HUNG[o.name])
  // (the winter's quilt and the curtain: their printed face a cloth's; the quilt's back, never seen, none)
  const lineOf = (m: THREE.Mesh, name: string) => (m.userData.inked ? false : /^(DormKotatsu$|MvCurtain)/.test(name) ? ((m.material as THREE.Material).name === 'DormPrint' ? 'sheet' : name !== 'DormKotatsu') : true)
  const moving = new Moving<Wall>(loose, wallOf, lineOf, LINE, (n) => led_.get(n) ?? null, (n) => n.replace(/^(Nk\D+)\d$/, '$1'))
  for (const o of loose) o.removeFromParent()
  // (the room's line, in its own metres)
  inkModel(r, () => false, { width: LINE, weld: true })
  // (item 2015: the leaf of the balcony's glass door, which slides (dorm/Balcony); the bathroom's door, which slides too (item 427))
  const balconyDoor = lead('DormBalconyDoor'), bathDoor = lead('DormBathDoor')
  together(r)
  const glows = new Glows(GLOWS, shells)
  r.add(moving.root, glows.mesh)

  const tvBox = screen ? new THREE.Box3().setFromObject(screen as THREE.Mesh) : null
  const at = (n: string, d: THREE.Vector3) => r.getObjectByName(n)?.position.clone() ?? d
  const marks: Marks = {
    beds: [0, 1, 2].map((k) => at(`DormBed${k}`, new THREE.Vector3(-1.717 + k * 0.807, 0.125, -2.885))),
    top: at('DormStairTop', new THREE.Vector3(1.355, 0.055, -0.35)),
    tv: tvBox ? tvBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0.47, 0.7, -1.13),
  }
  // (the glow round the set (its colour and how strong set each frame), let go with the room's own materials)
  const halo = new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })
  // (item 2031: what's written up in it, rooms/dorm/writing)
  const writing = new Writing(warm())
  r.add(writing.mesh)
  const mats: THREE.Material[] = [...made.values(), trimOf(null), halo, led, writing.mesh.material as THREE.Material]
  return {
    root: r, look: node('DormLook')?.position.clone() ?? new THREE.Vector3(0.15, 0.6, 0.1), marks, quilts, balconyDoor, glass: byName('DormGlass'), bathDoor, bathX: bathDoor?.position.x ?? 0,
    bathWin: byName('DormBathWindow') as THREE.MeshToonMaterial | null, warmed: mats.filter((m) => m.name !== 'DormBathWindow'), led, safe, life, lifeMat: byName('LifeSheet') ?? new THREE.MeshToonMaterial({ color: white }),
    shade: byName('DormLampShade') as THREE.MeshBasicMaterial | null, lampAt, moving, glows, own, writing,
    tv: { g: tvCanvas.getContext('2d')!, tex: tvTex, box: tvBox, halo, last: -1, dark: false, left: 0, game: null as GameId | null, heard: heardNone() },
    // (gone down from, the room let go of the GPU (item 457: the shop alone loaded downstairs): every geometry in it and its own materials and their pictures; not the ink's one material, nor
    // anything the shop shares)
    dispose() {
      r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry?.dispose() })
      for (const l of own.values()) for (const s of l) s.geo.dispose()
      for (const mat of mats) {
        for (const v of Object.values(mat)) if ((v as THREE.Texture | null)?.isTexture) (v as THREE.Texture).dispose()
        mat.dispose()
      }
      glows.dispose(); moving.dispose(); writing.dispose(); life.dispose()
    },
  }
}
export type Room = ReturnType<typeof buildRoom>
