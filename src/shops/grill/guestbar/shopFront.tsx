import { memo, useEffect, useMemo, useRef } from 'react'
import { getClock } from '@/ui/kit/clockStore'
import { heard } from '@/scene/interact/sfx'
import { glowLeave, glowOnly } from '@/scene/interact/hoverGlow'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { addFlare } from '@/scene/effects/lightFlare'
import { FLARE, throughPaper } from '@/shops/grill/decor/lampFlares'
import { DOOR_HOLD_S, DOOR_OPEN_S, DOOR_R, DOOR_SHUT_S, DOOR_THROUGH, doorClicked, doorKOpening, doorKShutting, doorShown, doorShut, doorSide, doorStep, doorWantOpen, type DoorState, type DoorWalker } from '@/game/world/slideDoor'
import { inkModel } from '@/scene/render/inkHull'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { getLights } from '@/scene/render/lightsStore'
import { getEdit } from '@/shops/grill/edit'
import { wheelDoorSound } from '@/shops/grill/sounds/restroomSound'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { runoff } from '@/game/world/roofRain'
import { FIGURES, CARRIED, DOOR_LANE, ROOM_K } from '@/shops/grill/bar'
import { tick } from '@/scene/kit/speed'
import { paperColour, DOOR_GAP } from './lanterns'
import { standMoved } from './doorStand'
import { blobsAgain } from '@/scene/effects/BlobShadow'
import { dryTile, wetTile } from './wetTiles'
import { windNow } from './windNow'
import { FLASH_HOLD, FLASH_NOW, lightningNow, strikeNow } from '@/scene/effects/lightning'
import { thunderSound } from '@/shops/grill/sounds/restroomSound'
import { hookStep } from '@/scene/kit/sceneHook'

/**
 * The shop's front over the way in (item 300, the owner's, 2026-11-17: 「玄關門的門改成，這樣。」「指屋頂」, after a picture of an izakaya's
 * front: a wooden eave over its door, a big red lantern hung under it in the middle, lit menu boards either side, wooden lattice). The
 * model (blender/facade.py, in the doorway's own frame): the head beam over the doorway on a post (the noren's rod just under it); the eave
 * low over it, tiled, its eave-end tiles along its edge, its rafters out from the wall, a strip of lattice along the wall under it; the band
 * on the wall over the eave (over it and not under it, as the picture's are: this camera never looks up, and from over it an eave hides
 * what's under it), from one end of the eave to the other, its middle bay lattice, and either side of it two rows of little lanterns (item
 * 349, the owner's 「有缺口、牌子換成一排排的燈籠」: they were the menu's boards, and the band stopped short of the eave's end); the bar the red
 * and the grill's lanterns hang from. The lanterns' paper lit here with the door lanterns (the door's switch: no light of their own (rule 6)).
 */
const FACADE_URL = import.meta.env.BASE_URL + 'models/facade.glb'
useGLTF.preload(FACADE_URL)
/** the band's little lanterns' paper (item 349, the owner's 「牌子換成一排排的燈籠」: the menu's boards gone for two rows of them): lit with
 * the door lanterns (their switch, their breath), no light of its own (rule 6); made at load, its colour all that changes */
const LANTERN_PAPER = new THREE.MeshBasicMaterial({ toneMapped: false })
/** (item 1712) lit, their paper lit through (decor/lampFlares' throughPaper), its ribs dark across it (their picture's, every fourteenth of
 * its height: blender/facade.py's lantern_picture); how lit: the band's own, each frame (ShopFrontImpl) */
const PAPER_LIT = { value: 0 }
throughPaper(LANTERN_PAPER, PAPER_LIT, 'facade-paper-1712', 14)
/** the band's lanterns' middles (in the front's frame, as it's drawn), from their glows on the board behind them, out to the paper's
 * middle; each a small glow and star (decor/lampFlares' FLARE.band), lit with them */
const bandLit = () => PAPER_LIT.value
/** (item 385, the owner's 「燈籠要有些黃光」) the warm light the band's lanterns throw on the dark board behind them: a soft yellow halo round
 * each (blender/facade.py's FacadeLanternGlow), laid on as light (added, not painted over), as strong as they're lit */
export const LANTERN_GLOW = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0,
  side: THREE.DoubleSide })
/**
 * (item 1096, the owner's 「看到畫面中的紅線，我需要等比例均減，已符合角色人物的比例尺」) the way in in the people's measure, with the room
 * (bar's ROOM_K): the sliding door ROOM_K as high about its sill (it stood 2.4 to the walls' 2.3, 2.3 times the people), the front's post as
 * high as it now, and all over the post (the beam, the eave, the roof, the lanterns' band) let down as much, whole: its beam on the door's head
 * and the room's walls' top again, as it was. Measured in the way in's frame (tests/e2e/_facade1096.mjs): the door's frame from its sill
 * -0.095 to 2.304, the post 0.002 to 2.302, the beam's foot 2.305
 */
const DOOR_SILL = -0.095, DOOR_FRAME_TOP = 2.304, FACADE_POST_TOP = 2.302, FACADE_BEAM_FOOT = 2.305
const DOOR_TOP = DOOR_SILL + (DOOR_FRAME_TOP - DOOR_SILL) * ROOM_K
/** how far the front over the door's let down (the noren, the lanterns, the eave's drips with it: entrance, doorRain) */
export const FACADE_DROP = FACADE_BEAM_FOOT - DOOR_TOP
function FacadeModel() {
  const gltf = useGLTF(FACADE_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const r = gltf.scene.clone(true)
    // (item 1096: the post as high as the door's head, from its foot; the rest let down whole)
    r.updateMatrixWorld(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      // (item 1668: the door's right post and the wall's end beside it (FacadePostN, FacadeWallN) as the left post: from the foot, as high)
      if (/^Facade(Post|PostN|WallN)$/.test(m.name)) {
        const foot = new THREE.Box3().setFromObject(m).min.y, k = DOOR_TOP / FACADE_POST_TOP
        m.scale.y *= k
        m.position.y = foot + (m.position.y - foot) * k
      } else m.position.y -= FACADE_DROP
    })
    const made = new Map<THREE.Material, THREE.Material>()
    const toon = (src0: THREE.Material) => {
      const src = src0 as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        // (the lattice's gaps cut out (tested, not blended), seen from either side, as the other lattices are)
        // (the lanterns' paper lit as the door's lanterns are (item 349); the tiles' painted relief given its normal map too (item 357), and its
        // scale with it (item 1591: the loader turns its y over for a mesh with no tangents; left at 1, 1 the relief was lit from under, the
        // round end tiles' commas and the ornaments' raised rims as if cut in)
        if (/LanternPaper/.test(src.name)) {
          LANTERN_PAPER.map = src.map ?? null
          LANTERN_PAPER.needsUpdate = true
          t = LANTERN_PAPER
        } else if (/LanternGlow/.test(src.name)) {
          LANTERN_GLOW.map = src.map ?? null
          LANTERN_GLOW.needsUpdate = true
          t = LANTERN_GLOW
        } else t = /Lattice/.test(src.name) ? new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map ?? null, alphaTest: 0.5, side: THREE.DoubleSide })
          : new THREE.MeshToonMaterial({ color: src.map ? '#ffffff' : src.color.clone(), map: src.map ?? null, normalMap: src.normalMap ?? null,
            ...(src.normalMap && { normalScale: src.normalScale.clone() }) })
        t.name = src.name
        made.set(src, t)
      }
      return t
    }
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = Array.isArray(m.material) ? m.material.map(toon) : toon(m.material)
      // (the eave throws its shadow down on the step; the rest, under it, none)
      m.castShadow = /Roof/.test(m.name)
      m.receiveShadow = !/Roof|EaveTiles|Glow/.test(m.name)
    })
    inkModel(r, (m) => !/Lattice|EaveTiles|Roof|Glow/.test(m.name), { width: 0.002, weld: true })
    return r
  }, [gltf])
  // (item 1712: each of the band's lanterns' glow and star at its paper's middle: the glows' squares (one each, two triangles) told apart by
  // what they share, their middles brought out to the papers' depth)
  useEffect(() => {
    obj.updateWorldMatrix(true, true)
    const glow = obj.getObjectByName('FacadeLanternGlow') as THREE.Mesh | undefined, papers = obj.getObjectByName('FacadeLanternPapers') as THREE.Mesh | undefined
    if (!glow || !papers) return
    const toObj = obj.matrixWorld.clone().invert()
    const pz = new THREE.Box3().setFromObject(papers).getCenter(new THREE.Vector3()).applyMatrix4(toObj).z
    const offs = lanternMiddles(glow).map((p) => { p.applyMatrix4(toObj); return [p.x, p.y, pz] as THREE.Vector3Tuple })
    const gone = offs.map((o) => addFlare(obj, FLARE.band, bandLit, o))
    return () => { for (const g of gone) g() }
  }, [obj])
  // (item 1611: the tiles out in the rain darker as they're wet (wetTiles, roofRain.tsx): the roof's, the end tiles', the round ends' and the
  // ridge plate's, not the timber's (the bargeboard's material is the rafters' under the eave, dry))
  useEffect(() => {
    const tiles = new Set<THREE.MeshToonMaterial>()
    obj.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && !Array.isArray(m.material) && /TileFaces|EaveTiles|RoundEnds/.test(m.material.name)) tiles.add(m.material as THREE.MeshToonMaterial)
    })
    for (const t of tiles) wetTile(t)
    return () => { for (const t of tiles) dryTile(t) }
  }, [obj])
  return <primitive object={obj} />
}
/** (item 1712) the middles of a mesh's separate pieces (joined by the points their triangles share), in the scene's frame */
function lanternMiddles(m: THREE.Mesh) {
  const pos = m.geometry.attributes.position, idx = m.geometry.index
  const up = Array.from({ length: pos.count }, (_, i) => i)
  const find = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
  // (points at the same place are one: a square's corners can come as copies, split by its picture's seams)
  const at = new Map<string, number>()
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
    const j = at.get(key)
    if (j === undefined) at.set(key, i)
    else up[find(i)] = find(j)
  }
  if (idx) for (let t = 0; t < idx.count; t += 3) {
    const a = find(idx.getX(t)), b = find(idx.getX(t + 1)), c = find(idx.getX(t + 2))
    up[b] = a; up[find(c)] = a
  }
  const sums = new Map<number, THREE.Vector3>(), counts = new Map<number, number>(), v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const r = find(i)
    if (!sums.has(r)) { sums.set(r, new THREE.Vector3()); counts.set(r, 0) }
    sums.get(r)!.add(v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld))
    counts.set(r, counts.get(r)! + 1)
  }
  return [...sums].map(([r, s]) => s.divideScalar(counts.get(r)!))
}
function ShopFrontImpl() {
  const lit = useRef(getLights().door ? 1 : 0)
  useFrame(({ clock }, dt) => {
    // (the band's lanterns lit with the door lanterns, their switch's way over some 0.4 s; their light breathing a little as theirs does)
    // (item 385, the owner's 「燈籠要有些黃光」: lit, their paper a warm candle yellow (it was white, '#fff3dc': red and white, nothing of a
    // flame in it), and their halos on the board behind them as bright as they're lit)
    lit.current += ((getLights().door ? 1 : 0) - lit.current) * Math.min(1, tick(dt) * 7)
    const flame = 0.95 + 0.03 * Math.sin(clock.elapsedTime * 1.9)
    paperColour(LANTERN_PAPER, lit.current, flame, '#ffd88a')
    PAPER_LIT.value = lit.current
    LANTERN_GLOW.opacity = 0.95 * lit.current * flame
  })
  return <StaticBatch><FacadeModel /></StaticBatch>
}
export const ShopFront = memo(ShopFrontImpl)

/**
 * What's seen out through the doorway (item 306, the owner's: 「光照跟陰影感還不行，尤其是白天，不太真實」: the open doorway showed the dark
 * behind the shop, black under the noren at noon): the street's light out there, a card past the doorway facing in (from outside it isn't
 * there), pale sky over it and the street's warm stone under; and the day spilling in on the genkan's stones, brightest at the sill. Both
 * by the part of the day: bright by day, amber at dusk, rose at dawn, the night's dark blue (the street's own lanterns are the door's).
 * The spill reaches out over the sill and comes in softly at its edge (item 448, the owner's 「還是有一些奇怪的陰影要處理」: it stopped 10 cm
 * short of the door at its brightest, the stones along the door left out of it, a dark band there like a shadow), and it's as the door
 * is: faint through the frosted glass shut, all of it once the doorway's open
 */
const DOOR_LIGHT = (() => {
  if (typeof document === 'undefined') return { spill: null }
  const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
  // (no street out there (item 397, the owner's 「戶外景拿掉好了」): it was StreetOutside's, with depth (item 386), a card before (item 360))
  const s = document.createElement('canvas')
  s.width = 64; s.height = 128
  const h = s.getContext('2d')!
  // (brightest at the sill (the picture's foot: laid flat it's toward the doorway), fading in over the stones; soft at either side; its
  // very edge (the last few rows, out past the sill's outer edge) easing in, not a cut)
  for (let y = 0; y < 128; y++) {
    const k = Math.pow(y / 127, 1.6) * Math.min(1, 0.55 + 0.45 * (127 - y) / 6)
    const row = h.createLinearGradient(0, 0, 64, 0)
    row.addColorStop(0, 'rgba(255,255,255,0)'); row.addColorStop(0.18, `rgba(255,255,255,${k})`); row.addColorStop(0.82, `rgba(255,255,255,${k})`)
    row.addColorStop(1, 'rgba(255,255,255,0)')
    h.fillStyle = row; h.fillRect(0, y, 64, 1)
  }
  return { spill: tex(s) }
})()
export const DOOR_SPILL = new THREE.MeshBasicMaterial({ map: DOOR_LIGHT.spill, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
/** the day's spill on the stones: how far in from the noren's line it reaches, and how far out past it (to the sill's outer edge, measured:
 * the stones run to 0.371 past it in the doorway's frame, the sill 0.384..0.459, the line 0.27) */
export const SPILL_IN = 1.2, SPILL_OUT = 0.19
/** how open the way in is (0 shut, 1 its leaves run open: GenkanDoor's), for the day's spill through it */
export const DOOR_OPEN = { k: 0 }
/** (item 700) those stood just in from the door about to go out through it (one taking their umbrella out of the stand by the shoe
 * cupboard): the door's held open for them as for one walking out toward it, not let shut on them and slid open again as they go */
export const DOOR_BOUND = new WeakSet<THREE.Object3D>()
/** (item 1146, the owner's item 410: 「客人進來的時候會先開拉門再脫鞋」) a customer's hand sliding it open: whose, how far open they've slid it
 * (as shown, game/slideDoor's doorPullBeat: drawn by the hand, then rolling on after it's let go), and where its pull is in the world: this
 * frame (its middle, and a hand's breadth out from each of its faces, the street's and the genkan's), and shut, the leaf's whole run and
 * a hand's breadth out to the street, for the hand's place at however far it's drawn (the same `drawn` as the door's, not a frame behind).
 * (Item 1733, the owner's 「一手開門的細節要做到」) `shutting`: the hand's drawing it shut (the owner, back through it with the cat's plate), the
 * door's own run going on shutting from where it's let go; `wanted`: whether anyone else wants it open just now (then it's theirs: he lets go) */
export const DOOR_PULL = { by: null as THREE.Object3D | null, drawn: 0, at: new THREE.Vector3(), outside: new THREE.Vector3(), inside: new THREE.Vector3(),
  shut: new THREE.Vector3(), run: new THREE.Vector3(), face: new THREE.Vector3(), shutting: false, wanted: false }
/** (item 1146) customers on their way up to it who'll slide it open themselves: not counted as wanting it open till they've done it (it
 * opened on its own as they came near, and a hand at its pull would have found it gone) */
export const DOOR_PULLERS = new WeakSet<THREE.Object3D>()
/** (item 1146) a hand's breadth off the pull's face (the world's), for the hand on it, not in it */
const PULL_FACE = 0.05
/** the spill's strength for the part of the day, the door shut letting through this much of it (its frosted glass) */
// (item 1255, the owner's 「門打開時，應會有很明顯的光源近來」: shut, less of it through the frosted glass (it was 0.45); open, more of it on the
// stones (by day it was 0.34): the street's light falling in through the doorway as it's slid open, plain to see; the room round it lit with it
// (app/sceneParts' IndoorSun, the door's spill))
let doorSpillBase = 0
const DOOR_SHUT_LIGHT = 0.3
/** the street's light and the spill on the stones, by the part of the day (the page's data-sky): colour, and the spill's strength */
const DOOR_LOOKS: Record<string, [string, string, number]> = {
  day: ['#ffffff', '#fff0d6', 0.42], dawn: ['#ffffff', '#ffd6c8', 0.2], dusk: ['#ffffff', '#ffb46e', 0.36], night: ['#ffffff', '#8fa6d8', 0.08],
}
let doorSky = ''
const DOOR_SKY_TINT = new THREE.Color(), DOOR_RAIN_TINT = new THREE.Color('#9fb0c4')
/** (item 1707) a lightning strike's flash on the stones through the way in: its colour, and how much more of the spill it is at its height
 * (against the spill's own: the night's 0.08); a thunderstorm's sky darkening ahead of it, the spill this much less at its darkest */
const DOOR_FLASH_TINT = new THREE.Color('#e6eeff'), DOOR_FLASH = 0.55, DOOR_GLOOM = 0.4
/** how hard it's raining (item 623, game/weather), eased: the light through the way in greyer and less of it, the rain heard; (item 1821)
 * `left`: how much water's running off the roof, the rain's own while it rains, less and less of it a while after (game/world/roofRain's runoff,
 * looked at once a minute of the clock: `at` and `want`) */
export const RAIN_NOW = { k: 0, left: 0 }
const RUNOFF_AT = { at: -1, want: 0 }
const rainOf = (day: number, minute: number) => rainAt(weatherOf(businessDay(day, minute)), minute)
// (dev, the probes: a lightning strike now, `far` off (0 overhead .. 1 the horizon), its flash and its thunder; item 1707)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __strike: (far = 0.5) => thunderSound(strikeNow(performance.now(), far)), __flash: FLASH_NOW, __flashHold: FLASH_HOLD })
export function doorLight(dt = 0) {
  const s = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
  if (s !== doorSky) {
    doorSky = s
    const [, sc, so] = DOOR_LOOKS[s] ?? DOOR_LOOKS.day
    DOOR_SKY_TINT.set(sc)
    doorSpillBase = so
  }
  const c = getClock()
  RAIN_NOW.k += (rainOf(c.day, c.minute) - RAIN_NOW.k) * Math.min(1, dt * 1.5)
  const m = Math.floor(c.minute), at = c.day * 1440 + m
  if (at !== RUNOFF_AT.at) {
    RUNOFF_AT.at = at
    RUNOFF_AT.want = runoff((ago) => (m >= ago ? rainOf(c.day, m - ago) : rainOf(c.day - 1, m - ago + 1440)))
  }
  RAIN_NOW.left = Math.max(RAIN_NOW.k, RAIN_NOW.left + (RUNOFF_AT.want - RAIN_NOW.left) * Math.min(1, dt * 1.5))
  // (item 1686: and the typhoon's wind with it)
  windNow(dt)
  // (item 1707: and the thunderstorm's lightning, its thunder after it)
  const now = performance.now(), hit = lightningNow(now, c)
  if (hit) thunderSound(hit)
  const flash = FLASH_NOW.k, through = DOOR_SHUT_LIGHT + (1 - DOOR_SHUT_LIGHT) * DOOR_OPEN.k
  DOOR_SPILL.color.copy(DOOR_SKY_TINT).lerp(DOOR_RAIN_TINT, 0.6 * RAIN_NOW.k)
  if (flash > 0) DOOR_SPILL.color.lerp(DOOR_FLASH_TINT, flash)
  DOOR_SPILL.opacity = (doorSpillBase * (1 - 0.45 * RAIN_NOW.k) * (1 - DOOR_GLOOM * FLASH_NOW.gloom) + DOOR_FLASH * flash) * through
}

/**
 * The sliding door at the way in (item 410, the owner's 「玄關試著做和式拉門」「客人進來的時候會先開拉門再脫鞋」): blender/genkandoor.py's three
 * leaves of dark wood and frosted glass on the stone sill, in the doorway's own frame (this group's); the middle and the north ones slid south
 * over the south one when someone wants through (game/slideDoor: one out on the step, one walking out toward it, one just put in at it),
 * shut once no one does. Whoever's going through is kept to its open way where they're drawn (as the hearth's guard keeps them off the fire,
 * after every walk's frame and before it's drawn), so none walks through a leaf's edge. The glass seen through a little, from either side;
 * a wooden rumble as it runs, a knock as it shuts.
 */
const DOOR_URL = import.meta.env.BASE_URL + 'models/genkanDoor.glb'
useGLTF.preload(DOOR_URL)
/** frosted glass: a pale grey-blue, seen through a little (the noren and the night behind it), from either side; no transmission (rule 5) */
const DOOR_GLASS = new THREE.MeshToonMaterial({ color: '#e4e9ec', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
/** how far the moving leaf runs open (x): the north one over the south one, to the post (item 415: two leaves, the owner's 「拉門我要兩節」;
 * item 410's three ran -0.34 and -0.675) */
export const DOOR_RUN: Record<string, number> = { GenkanDoorN: -0.56 }
/** the open way's sides (x) for the middle of one going through: the way's 0.56 open (the stacked leaves' edge -0.131 to the wall's end
 * 0.429), a customer about 0.6 across at the leaves' line (0.3 either side, tests/e2e/_doorwidth415.mjs): kept to its middle, as they were
 * kept 2 cm off the wall before; and how far in and out of the leaves' line they're kept to it, full within its middle (two come together,
 * stood side by side out on the step (the crowd's stepping aside), go through it one after the other) */
// (item 1219, the owner's 「這類爆模不能讓角色穿出木門模型」: from further out (1.0, the step's 0.78 before) and quicker (DOOR_SHIFT_V): the second of
// two come up side by side, 0.24 off its middle on the step, was still a good 0.1 off it in the way, their side in the leaves stacked at
// its side)
// (item 1462: how far off its middle by how near the leaves they are (slideDoor's doorSide, which those stepping aside for each other keep to as well): drawn to its
// middle all the way from 1.0 to 0.08, one going out was drawn into whoever had stepped aside for them out on the step. And only those by it: one coming up to the corner
// by the till, stepped aside there, was drawn back 0.12 a frame)
const DOOR_WAY = { x: [DOOR_THROUGH.x - DOOR_THROUGH.on, DOOR_THROUGH.x + DOOR_THROUGH.on] as const, z: [0.08, 1.0] as const }
/**
 * (item 1219) a body against the door's solid parts, seen from above: each one about it a round of DOOR_R (slideDoor; in the door's frame), kept
 * out of the leaves (where they are, slid or shut) and the post at the wall's end, pushed out of them the shortest way, where they're drawn
 * (each frame from where their own way has them, so nothing's kept from one frame to the next: no jump). 0.2 to 0.33 of them reach toward it
 * standing, hands, phone, bag and box and all (tests/e2e/_turn1219.mjs); going through, their hands drawn in (GuestBar3D's tuckOf), the
 * body 0.23 or so, the way 0.56 across. Stood by it, the crowd stepping round a takeaway put them up against it, their back through it, and
 * the stacked leaves' edge took the side of those going through off its middle
 */
const DOOR_NEAR = { x: [-1.1, 0.9], z: [-0.5, 1.4] }
/** (item 1668) the street face of the front's post right of the door (blender/facade.py's FacadePostN, on the room wall's end at z 0.443) */
const FRONT_POST_Z1 = 0.465
/** (item 1134) who's going through it: moving to or from it at least this fast (the doorway's frame a second of the game's), or held at it
 * as it's slid open for them; and how quickly one's drawn to its middle and let go (a share a second) */
// (item 1134, again: a weight eased at a share a second (DOOR_PULL_RATE 6) let go of in a slow frame all at once, the takeaway coming up to the
// corner by the till drawn back 0.9 in a frame and the next frame on again (dayaudit: 1.88 and 1.47 in the world's); the shift now goes
// no faster than DOOR_SHIFT_V (the doorway's frame a second), and only for one going more along the way through than across it)
// (item 1462: how quickly they're taken for as round as one stood, stopped by it, or as one going through, setting off (DOOR_R's two, the doorway's frame a second): in a
// frame, they ticked back 0.05 as they stopped and as they set off)
const DOOR_GOING = 0.15, DOOR_SHIFT_V = 1.8, DOOR_R_V = 0.25
/** what the door's called by the pointer, and what a click does now */
const DOOR_TIP = '玄關拉門'
const doorHint = (open: boolean) => (open ? '點一下關上（客人進出時照樣自己開關）' : '點一下拉開，一直開著')
export const DOOR_INV = new THREE.Matrix4(), DOOR_P = new THREE.Vector3(), DOOR_W = new THREE.Vector3(), DOOR_SHIFT = new THREE.Vector3(), DOOR_HELD = new THREE.Vector3()
const PULL_Z = new THREE.Vector3(), PULL_A = new THREE.Vector3()
function GenkanDoorImpl() {
  const gltf = useGLTF(DOOR_URL) as unknown as { scene: THREE.Group }
  const ref = useRef<THREE.Group>(null)
  const scene = useThree((s) => s.scene)
  const { obj, moving, leaves, lintel, pull, pullMid, solid } = useMemo(() => {
    const r = gltf.scene.clone(true)
    const wood = new Map<THREE.Material, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (/Glass/.test(src.name)) { m.material = DOOR_GLASS; m.renderOrder = 2 }
      else {
        let t = wood.get(src)
        // (the wood its picture; the pulls their own dark bronze, no picture; the carvings (item 421) their relief in their normal maps, the
        // transom's lattice and the corners' brass cut out by their pictures, seen from both sides)
        if (!t) {
          const cut = /Kumiko|Brass/.test(src.name)
          const toon = new THREE.MeshToonMaterial({ color: src.map ? '#ffffff' : src.color, map: src.map ?? null, normalMap: src.normalMap ?? null,
            ...(cut ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}) })
          if (src.normalMap) toon.normalScale.copy(src.normalScale)
          toon.name = src.name
          wood.set(src, (t = toon))
        }
        m.material = t
      }
      m.castShadow = false
      m.receiveShadow = true
    })
    // (no ink line round the glass, nor round the flat faces of the lattice, the brass and the lintel's band: round their squares, not their shapes)
    inkModel(r, (m) => m.material === DOOR_GLASS || /Kumiko|Brass|Band/.test((m.material as THREE.Material).name), { width: 0.0015, weld: true })
    // (the two leaves together under one group of their own, to light up under the pointer, the frame over them not)
    const leaves = new THREE.Group()
    leaves.name = 'GenkanDoorLeaves'
    const s0 = r.getObjectByName('GenkanDoorS')
    s0?.parent?.add(leaves)
    for (const n of ['GenkanDoorS', 'GenkanDoorN']) { const o = r.getObjectByName(n); if (o) leaves.add(o) }
    const moving = Object.entries(DOOR_RUN).flatMap(([n, run]) => { const o = r.getObjectByName(n); return o ? [{ o, run, x0: o.position.x }] : [] })
    // (item 1131: the lintel's underside, the leaves' tops, in the door's own frame (the model's drawn as it is, nothing scaling it): where
    // the noren folds out over one walking out is worked out from it (entrance, DOOR_GAP))
    r.updateMatrixWorld(true)
    const lintel = new THREE.Box3().setFromObject(leaves).max.y
    // (item 1146: the moving leaf's pull, its middle in its own frame, for a customer's hand)
    let pull: THREE.Mesh | null = null
    r.getObjectByName('GenkanDoorN')?.traverse((o) => { const m = o as THREE.Mesh; if (!pull && m.isMesh && /Pull/.test((m.material as THREE.Material).name)) pull = m })
    const pullMid = new THREE.Vector3()
    if (pull) { const p = pull as THREE.Mesh; p.geometry.computeBoundingBox(); p.geometry.boundingBox!.getCenter(pullMid) }
    // (item 1219: the solid parts from above, in the door's frame (the model's own, drawn as it is): each leaf's box (the moving one as it's
    // shut: where it is now is its own x on from there) and the frame's post past the moving leaf's end, to the frame's end)
    const flat = (o: THREE.Object3D | undefined) => { const b = new THREE.Box3().setFromObject(o ?? new THREE.Object3D()); return { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z } }
    const sBox = flat(r.getObjectByName('GenkanDoorS')), nBox = flat(r.getObjectByName('GenkanDoorN')), fBox = flat(r.getObjectByName('GenkanDoorFrame'))
    // (item 1668: out to the front's right post's street face, standing on the wall's end out past the frame)
    const solid = { s: sBox, n: nBox, post: { x0: nBox.x1, x1: fBox.x1, z0: fBox.z0, z1: Math.max(fBox.z1, FRONT_POST_Z1) } }
    return { obj: r, moving, leaves, lintel, pull: pull as THREE.Mesh | null, pullMid, solid }
  }, [gltf])
  useEffect(() => { DOOR_GAP.lintel = lintel }, [lintel])
  const st = useRef<DoorState>(doorShut())
  const wanted = useRef(false)
  /** held open by the player (clicked open: it stays open till it's clicked again; item 415, the owner's 「我也可以互動」) */
  const held = useRef(false)
  /** the game's own time (its frames' deltas, at the game's pace: x2, paused), for how long each one's been seen */
  const clock = useRef(0)
  /** each one about, where they were last (the doorway's frame), when, and since when they've been seen; and each frame's list of them for
   * game/slideDoor, its entries kept from frame to frame (nothing made each frame: it runs before every frame's drawing) */
  // (item 1134: and how far each is drawn to the door's middle just now (`pull`, 0 to 1, eased))
  // (item 1134: and where each was across it (x), and how far across they're drawn toward its middle just now (`shift`, eased))
  // (item 1462: and how round they're taken to be just now (`r`, DOOR_R's))
  const seen = useMemo(() => new Map<THREE.Object3D, { z: number; x: number; t: number; since: number; shift: number; r: number }>(), [])
  const walkers = useMemo(() => ({ list: [] as DoorWalker[], pool: [] as DoorWalker[] }), [])
  useEffect(() => {
    // (each figure in turn by the map's own forEach, and the same function each frame: its for-of made a pair for each one (item 374))
    let g: THREE.Group | null = null, now = 0, moved = false
    const ws = walkers.list
    const pass = (_role: unknown, o: THREE.Object3D) => {
      if (!o.parent || !o.visible || !g) return
      o.getWorldPosition(DOOR_W)
      DOOR_P.copy(DOOR_W).applyMatrix4(DOOR_INV)
      let was1 = seen.get(o)
      if (!was1) { was1 = { z: DOOR_P.z, x: DOOR_P.x, t: now, since: now, shift: 0, r: DOOR_R.through }; seen.set(o, was1) }
      const step = now > was1.t ? now - was1.t : 0
      const dz = step > 0 ? (DOOR_P.z - was1.z) / step : 0, dx = step > 0 ? (DOOR_P.x - (was1.x ?? DOOR_P.x)) / step : 0
      const age = now - was1.since
      if (now > was1.t) { was1.z = DOOR_P.z; was1.x = DOOR_P.x; was1.t = now }
      const wk = walkers.pool[ws.length] ?? (walkers.pool[ws.length] = { x: 0, z: 0, dz: 0, age: 0 })
      wk.x = DOOR_P.x; wk.z = DOOR_P.z; wk.dz = DOOR_BOUND.has(o) ? Math.max(dz, 0.1) : dz; wk.age = age
      // (item 1146: one on their way up to slide it open themselves doesn't want it opened for them)
      if (!DOOR_PULLERS.has(o)) ws.push(wk)
      // (going through: kept to its open way, eased in and out of it either side of the leaves' line; only where they're drawn)
      // (item 1134, the owner's 「外送員也是」: only those going through it (more along the way through than across it, or held at it as it
      // opens): every one stood within 0.78 of it was drawn to its middle, a takeaway and a rider waiting side by side into the one place,
      // one in the other, and one coming across to the corner by the till pulled aside and let go as they stopped)
      const inWay = DOOR_P.z > DOOR_WAY.z[0] && DOOR_P.z < DOOR_WAY.z[1] && DOOR_P.x > DOOR_WAY.x[0] && DOOR_P.x < DOOR_WAY.x[1]
      const through = DOOR_BOUND.has(o) || (Math.abs(dz) > DOOR_GOING && Math.abs(dz) > Math.abs(dx))
      const side = through && inWay ? doorSide(DOOR_P.z, dz) : Infinity, to = Math.min(DOOR_THROUGH.x + side, Math.max(DOOR_THROUGH.x - side, DOOR_P.x))
      const want = to - DOOR_P.x, had = was1.shift ?? 0, most = DOOR_SHIFT_V * step
      was1.shift = had + Math.max(-most, Math.min(most, want - had))
      if (Math.abs(was1.shift) < 1e-4) was1.shift = 0
      was1.r += Math.max(-DOOR_R_V * step, Math.min(DOOR_R_V * step, (through ? DOOR_R.through : DOOR_R.stand) - was1.r))
      // (item 1219: then out of the door's solid parts (DOOR_R): from where they're drawn with that shift, this frame's own)
      let px = DOOR_P.x + was1.shift, pz = DOOR_P.z
      if (px > DOOR_NEAR.x[0] && px < DOOR_NEAR.x[1] && pz > DOOR_NEAR.z[0] && pz < DOOR_NEAR.z[1]) {
        const R = was1.r, run = moving[0] ? moving[0].o.position.x - moving[0].x0 : 0
        for (let k = 0; k < 3; k++) {
          const b = k === 0 ? solid.s : k === 1 ? solid.n : solid.post, off = k === 1 ? run : 0
          const qx = Math.min(b.x1 + off, Math.max(b.x0 + off, px)), qz = Math.min(b.z1, Math.max(b.z0, pz))
          let ex = px - qx, ez = pz - qz
          const d = Math.hypot(ex, ez)
          if (d >= R) continue
          // (stood in it: out the side they're on, the room's or the street's)
          if (d < 1e-6) { ex = 0; ez = pz < (b.z0 + b.z1) / 2 ? -1 : 1 } else { ex /= d; ez /= d }
          px = qx + ex * R; pz = qz + ez * R
        }
      }
      const pushX = px - DOOR_P.x - was1.shift, pushZ = pz - DOOR_P.z
      if (!was1.shift && Math.abs(pushX) < 1e-5 && Math.abs(pushZ) < 1e-5) return
      // (item 1431: as high as they stand where they're drawn, its steps under them there: doorStand)
      DOOR_P.y += standMoved(o, px - DOOR_P.x, pz - DOOR_P.z)
      DOOR_P.x = px
      DOOR_P.z = pz
      moved = true
      DOOR_P.applyMatrix4(g.matrixWorld)
      DOOR_SHIFT.subVectors(DOOR_P, DOOR_W)
      o.parent.worldToLocal(DOOR_P)
      o.position.copy(DOOR_P)
      o.updateMatrixWorld(true)
      const held = CARRIED.get(o)
      if (held) for (const c of held) {
        if (!c.parent || !c.visible) continue
        c.getWorldPosition(DOOR_HELD).add(DOOR_SHIFT)
        c.parent.worldToLocal(DOOR_HELD)
        c.position.copy(DOOR_HELD)
        c.updateMatrixWorld(true)
      }
    }
    // (those gone: forgotten, so one put in again is new)
    const forget = (_v: unknown, o: THREE.Object3D) => { if (!FIGURES.has(o) || !o.visible) seen.delete(o) }
    // (item 1768: hooked in beside the others, kept in through a hot update of one hooked in before it; item 1872: run put away too)
    const off = hookStep(scene, () => {
      g = ref.current
      if (!g) return
      g.updateWorldMatrix(true, false)
      DOOR_INV.copy(g.matrixWorld).invert()
      now = clock.current
      ws.length = 0
      moved = false
      FIGURES.forEach(pass)
      if (moved) blobsAgain()
      seen.forEach(forget)
      wanted.current = doorWantOpen(ws, held.current, st.current.opening)
      DOOR_PULL.wanted = wanted.current
      // (item 1146: a hand on its pull, and no one else wanting it open: the leaf where that hand has it this frame. The customers come and
      // go, each frame worked out after the door's own (their hand where they've drawn it this frame, the leaf where it was the last): the
      // hand a frame ahead of the pull, 5 to 8 cm as it ran quickest)
      if (DOOR_PULL.by?.parent && !wanted.current) {
        const k = DOOR_PULL.drawn
        st.current = DOOR_PULL.shutting ? { k: doorKShutting(k), opening: false, idle: DOOR_HOLD_S } : { k: doorKOpening(k), opening: true, idle: 0 }
        DOOR_OPEN.k = k
        for (const m of moving) m.o.position.x = m.x0 + m.run * k
        if (pull) {
          pull.updateWorldMatrix(true, false)
          pull.localToWorld(DOOR_PULL.at.copy(pullMid))
          DOOR_PULL.outside.copy(DOOR_PULL.at).add(DOOR_PULL.face)
          DOOR_PULL.inside.copy(DOOR_PULL.at).sub(DOOR_PULL.face)
        }
      }
    })
    return off
  }, [scene, seen, walkers, moving, pull, pullMid])
  const soundAt = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt0) => {
    clock.current += Math.min(dt0, 0.1)
    const was = st.current
    let now = doorStep(was, wanted.current, Math.min(dt0, 0.1))
    // (item 1146: a customer's hand sliding it open, and it rolling on after it's let go: as far open as they've slid it, at the least, its
    // run going on from there)
    // (one gone from the shop mid-way (a new day begun) lets go of it)
    if (DOOR_PULL.by && !DOOR_PULL.by.parent) DOOR_PULL.by = null
    // (as far as the hand's slid it and no further, unless someone else wants it open (the player's holding it, another going through): left
    // to its own run it went on opening by itself each frame, past the hand, half open with the hand on its pull at a fifth)
    // (item 1733: drawn shut by a hand: as far shut as it has it, unless someone else wants it open (then it's theirs, opening))
    if (DOOR_PULL.by && DOOR_PULL.shutting) { if (!wanted.current) now = { k: doorKShutting(DOOR_PULL.drawn), opening: false, idle: DOOR_HOLD_S } }
    else if (DOOR_PULL.by) { const kk = doorKOpening(DOOR_PULL.drawn); now = { k: wanted.current ? Math.max(kk, now.k) : kk, opening: true, idle: 0 } }
    st.current = now
    const k = doorShown(now.k, now.opening)
    DOOR_OPEN.k = k
    for (const m of moving) m.o.position.x = m.x0 + m.run * k
    // (item 1146: where its pull is now, and its faces, for a hand on it)
    const g = ref.current
    if (pull && g) {
      pull.updateWorldMatrix(true, false)
      pull.localToWorld(DOOR_PULL.at.copy(pullMid))
      PULL_Z.set(0, 0, 1).transformDirection(g.matrixWorld)
      DOOR_PULL.face.copy(PULL_Z).multiplyScalar(PULL_FACE)
      DOOR_PULL.outside.copy(DOOR_PULL.at).add(DOOR_PULL.face)
      DOOR_PULL.inside.copy(DOOR_PULL.at).sub(DOOR_PULL.face)
      // (its whole run in the world (the leaf's own x, its parent's frame), and where it is shut)
      const m0 = moving[0]
      if (m0?.o.parent) {
        m0.o.parent.localToWorld(PULL_A.set(m0.x0, 0, 0))
        m0.o.parent.localToWorld(DOOR_PULL.run.set(m0.x0 + m0.run, 0, 0)).sub(PULL_A)
        DOOR_PULL.shut.copy(DOOR_PULL.at).addScaledVector(DOOR_PULL.run, -k)
      }
    }
    // (a rumble as it starts to run either way, its knock home at the end of it shutting)
    // (the shop's doors' on a rail in the floor own sound (restroomSound's; item 1968: these run on their sill's as the staff's and the toilets' do), as
    // loud as it's near, as long as it runs)
    if (now.opening !== was.opening && ref.current) wheelDoorSound(now.opening, heard(ref.current.localToWorld(soundAt.set(DOOR_LANE.x, 1.0, DOOR_LANE.line))).near, now.opening ? DOOR_OPEN_S : DOOR_SHUT_S)
  })
  // (the player's: pointed at, its leaves light up and the pointer's a hand, its tag says what a click does; clicked, it's slid open and kept
  // open, or let go (doorClicked); in edit mode nothing: the piece is picked as any other)
  return (
    <group ref={ref}>
      {/* (item 1096: ROOM_K as high about its sill, as wide: the way through as wide for the people. Item 1131: built so in
          blender/genkandoor.py (its heights as seen, its carvings round and its brass square at them), drawn as it is: the scale-y here
          that squashed it is gone) */}
      <primitive object={obj}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (getEdit().on) return
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
          glowOnly(leaves)
          aimTip(e)
          setTip({ title: DOOR_TIP, hint: doorHint(st.current.opening) })
        }}
        onPointerOut={() => { glowLeave(leaves); document.body.style.cursor = ''; setTip(null) }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (getEdit().on) return
          e.stopPropagation()
          held.current = doorClicked(st.current)
          setTip({ title: DOOR_TIP, hint: doorHint(held.current) })
        }} />
    </group>
  )
}
export const GenkanDoor = memo(GenkanDoorImpl)
