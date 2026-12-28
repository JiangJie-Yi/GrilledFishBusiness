// Developer mode's character viewer (the owner's: it comes with G, on the right): every figure in the game on a turntable, the owner, the
// staff in each of their outfits, every kind of customer (another of the same kind at a click), turned with the mouse and zoomed with the
// wheel; a customer's moods and anyone's walk to try; how many triangles and draws each one is. Its own little canvas (its own GL context),
// mounted only while developer mode is on.
// (item 1826, the owner's 「右手邊的角色 UI 太過隨意，請重新安排並設計過」: it was one heap of alike grey buttons (the export, the turning, the
// shadings, thirteen expressions) under a square stage, and the cast a run of names. Now whoever's to be looked at is picked down the left by
// their face (taken here of the very figures, so it's always theirs), the stage beside it upright as a standing figure is, and under it, each
// in its own place: who it is and what they cost to draw, their expressions as the faces they really make, how they're drawn, the export)
import { Fragment, memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Canvas, createPortal as inScene, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { KINDS, type GuestKind } from '@/data/guests'
import { DRESS, everyLook } from '@/game/guests/dress'
import { tl, type Lang } from '@/data/i18n'
import type { Role } from '@/data/staff'
import { FolkFigure, folkSpec } from '@/scene/people/FolkFigure'
import type { Mood } from '@/scene/people/people'
import { walkSpeedOf } from '@/scene/people/people'
import { OnTread, type Tread } from '@/scene/people/tread'
import { DustPuffs, newDust } from '@/scene/effects/DustPuffs'
import { newTreadmill, PULL_UP_S, treadStep } from '@/game/staff/treadmill'
import { WALK_SPEED } from '@/game/staff/bossGait'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { SERVER_SPEED, SPEED } from '@/shops/grill/guestbar/walking'
import { FaceOnly } from '@/scene/people/moodPose'
import { movesKept, movesNow, onTension, setTension } from '@/scene/people/tension'
import { PLAIN, type Felt } from '@/data/moodActs'
import { tensionOf } from '@/game/staff/tension'
import { StaffFigure } from '@/scene/people/StaffFigure'
import { BossModel } from '@/shops/grill/staff/Boss'
import { isInk } from '@/scene/render/inkHull'
import { indoorSunPaused } from '@/scene/render/indoorSun'
import type { CrewFace } from '@/scene/people/faceSheet'
import { usePanelSound } from '@/ui/kit/uiSound'
import { FitLine } from '@/ui/kit/FitLine'
import { Glyph } from '@/ui/art/GameIcons'
import { getCharHidden, onCharHidden, setCharHidden, toggleEdit } from '@/shops/grill/edit'
import { CreatureOnStand, creatureSpeed, type Creature, type CreatureAct } from './creatures'
import { exportFigure, setExportStand } from './exportModel'
import { DoorOnStand, gearOnStand } from './doorOnStand'
import { MotionEditor } from './MotionEditor'
import { MotionList } from './MotionList'
import { MotionClock, playedActing, playedByHim, playedMix, PoseHolds } from './motionPlayer'
import { CREW_RIG, GUEST_RIG, type Rig } from './motionRigs'
import { StageTools } from './motionStage'

type Entry = { key: string; zh: string; ja: string; en: string; group: 'boss' | 'staff' | 'guest' | 'cat' | 'pest'; role?: Role; female?: boolean; kind?: GuestKind
  /** (item 1865) one of the shop's animals */
  beast?: Creature }
const ENTRIES: Entry[] = [
  { key: 'boss', zh: '老闆', ja: '店主', en: 'Owner', group: 'boss' },
  { key: 'chef-m', zh: '廚師（男）', ja: '料理人（男）', en: 'Cook (m)', group: 'staff', role: 'chef', female: false },
  { key: 'chef-f', zh: '廚師（女）', ja: '料理人（女）', en: 'Cook (f)', group: 'staff', role: 'chef', female: true },
  { key: 'server-m', zh: '外場（男）', ja: 'ホール（男）', en: 'Server (m)', group: 'staff', role: 'server', female: false },
  { key: 'server-f', zh: '外場（女）', ja: 'ホール（女）', en: 'Server (f)', group: 'staff', role: 'server', female: true },
  { key: 'stock', zh: '倉儲（男）', ja: '倉庫番（男）', en: 'Stock (m)', group: 'staff', role: 'stock', female: false },
  // (item 1924: every figure the shop has, a woman at the stores and the managers too)
  { key: 'stock-f', zh: '倉儲（女）', ja: '倉庫番（女）', en: 'Stock (f)', group: 'staff', role: 'stock', female: true },
  { key: 'manager-m', zh: '掌櫃（男）', ja: '番頭（男）', en: 'Manager (m)', group: 'staff', role: 'manager', female: false },
  { key: 'manager-f', zh: '掌櫃（女）', ja: '番頭（女）', en: 'Manager (f)', group: 'staff', role: 'manager', female: true },
  // (item 2029: and the part-timers)
  { key: 'part-m', zh: '工讀生（男）', ja: 'アルバイト（男）', en: 'Part-Timer (m)', group: 'staff', role: 'part', female: false },
  { key: 'part-f', zh: '工讀生（女）', ja: 'アルバイト（女）', en: 'Part-Timer (f)', group: 'staff', role: 'part', female: true },
  ...KINDS.map((k) => ({ key: `guest-${k.kind}`, zh: k.zh, ja: k.ja, en: k.en, group: 'guest' as const, kind: k.kind })),
  // (item 1865: the shop's animals: the street's cats, one of each coat, and the pests)
  { key: 'cat-chatora', zh: '茶虎貓', ja: '茶トラ', en: 'Ginger Cat', group: 'cat', beast: { cat: 'chatora' } },
  { key: 'cat-kijitora', zh: '虎斑貓', ja: 'キジトラ', en: 'Tabby Cat', group: 'cat', beast: { cat: 'kijitora' } },
  { key: 'cat-mike', zh: '三花貓', ja: '三毛猫', en: 'Calico Cat', group: 'cat', beast: { cat: 'mike' } },
  { key: 'cat-hachiware', zh: '賓士貓', ja: 'ハチワレ', en: 'Tuxedo Cat', group: 'cat', beast: { cat: 'hachiware' } },
  { key: 'pest-roach', zh: '蟑螂', ja: 'ゴキブリ', en: 'Cockroach', group: 'pest', beast: { pest: 'roach' } },
  { key: 'pest-rat', zh: '老鼠', ja: 'ネズミ', en: 'Rat', group: 'pest', beast: { pest: 'rat' } },
]
/** (item 1963) how fast each walks over the stand's floor: as they do in the shop, by their own size there (their frame's units a second) */
const paceOf = (e: Entry) => (e.beast ? creatureSpeed(e.beast) : e.group === 'boss' ? WALK_SPEED : (e.kind ? SPEED * walkSpeedOf(e.kind) : SERVER_SPEED) / STAFF_SCALE)
/** the list's sections, in the order they come in: the crew, the customers, the animals */
const SECTIONS: { id: string; zh: string; ja: string; en: string; of: Entry[] }[] = [
  { id: 'crew', zh: '店裡', ja: 'お店', en: 'Shop', of: ENTRIES.filter((x) => x.group === 'boss' || x.group === 'staff') },
  { id: 'guest', zh: '客人', ja: 'お客様', en: 'Guests', of: ENTRIES.filter((x) => x.group === 'guest') },
  { id: 'cat', zh: '貓', ja: '猫', en: 'Cats', of: ENTRIES.filter((x) => x.group === 'cat') },
  { id: 'pest', zh: '害蟲', ja: '害虫', en: 'Pests', of: ENTRIES.filter((x) => x.group === 'pest') },
]
/** (item 1839) the names too long, in Japanese or English, for a tile of the cast or for beside the buttons: said shorter there, [ja, en] (the
 * whole name's in the tile's tip, and what an export's called) */
const SHORT: Partial<Record<GuestKind, readonly [string | null, string | null]>> = {
  uncle: [null, 'Uncle'], schoolboy: [null, 'Schoolboy'], schoolgirl: [null, 'Schoolgirl'], collegeStudent: [null, 'Uni Student'], kid: [null, 'Schoolchild'], grandpa: [null, 'Grandpa'], grandma: [null, 'Grandma'],
  ama: ['台湾ばあちゃん', 'Taiwan Ama'], constructionWorker: [null, 'Site Worker'], marketWorker: [null, 'Market Hand'],
  kidGirl: ['小学生女子', 'Little Girl'], policeOfficer: [null, 'Constable'], cabinCrew: [null, 'Cabin Crew'], ballPlayer: ['草野球選手', 'Ball Player'], wrestler: [null, 'Wrestler'], monk: [null, 'Monk'],
}
const shortOf = (x: Entry, lang: Lang) => { const s = x.kind && SHORT[x.kind]; return tl(lang, x.zh, s?.[0] ?? x.ja, s?.[1] ?? x.en) }
/** a dozen customers' ids of each kind (a customer's look is fixed by their id), found once a month; (item 1946) one of each way their kind dresses first,
 * another season's too */
const IDS = { month: 0, of: new Map<GuestKind, number[]>() }
const idsOf = (k: GuestKind) => {
  if (IDS.month !== DRESS.month) { IDS.month = DRESS.month; IDS.of = everyLook((id) => folkSpec(id).outfit) }
  return IDS.of.get(k) ?? [1]
}
/** how tall every figure stands on the stand (each scaled to it), and the stand's top */
const STAND_H = 1.8
/** (item 1865) an animal, longer than it's tall: made as long as the stand has room for (how far it reaches from the stand's middle), seen from its side
 * and a little from over it (`turn`, `over`: how far up the camera is for each step back) */
const BEAST = { reach: 0.9, turn: 0.75, over: 0.42 }
/** how big an animal's frame is in the shop (its own scale) */
const SHOP_SCALE = 2
const KEY_PICK = 'jgs-char-view-1'
/** the viewer's height, as last dragged (its foot's grip; -2: item 1826's layout, the old one's heights cut its stage to nothing), and the least
 * and the usual it stands. (Item 2026: taller on its motions: the stage twice as high, or a hand on a door's pull was a few dots) */
const KEY_H = 'jgs-char-view-h-2'
const LOW_H = 520, USUAL_H = 760, MOVES_H = 940
/** how high each title in the list is (character-viewer.css) */
const TITLE_H = 25

/**
 * (item 1963, the owner's 「圖2，走路要有走路的樣子，目前沒有。」) The stand's top: boards laid across the way they face, going back under them as they walk (a boardwalk
 * seen through its brass ring). `DECK` how much of the floor its picture is, over and over; its top level with the disc's side under it; laid in rungs
 * straight across, not from its middle
 */
const TOP_R = 0.72, TOP_Y = 0.003, DECK = TOP_R * 2
const topShape = () => {
  const N = 24, pos: number[] = [], uv: number[] = [], at = [0, 1, 2]
  for (let k = 0; k <= N; k++) {
    const a = (k / N) * Math.PI, z = -Math.cos(a) * TOP_R, x = Math.sin(a) * TOP_R
    for (const s of k === 0 || k === N ? [0] : [-1, 1]) { pos.push(s * x, TOP_Y, z); uv.push((s * x) / DECK + 0.5, z / DECK + 0.5) }
  }
  const g = new THREE.BufferGeometry()
  for (let k = 1; k < N - 1; k++) { const l = 2 * k - 1, r = l + 1; at.push(l, l + 2, r, r, l + 2, r + 2) }
  at.push(2 * N - 3, 2 * N - 1, 2 * N - 2)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(at)
  return g
}
/** four boards of it, no two alike so the eye can follow one back: each with its grain, its butt joint in a place of its own, the nails either side of that */
const BOARDS = [['#8f6038', 0.3], ['#855530', 0.72], ['#99683d', 0.46], ['#7b4d2a', 0.88]] as const
const topPicture = () => {
  const W = 512, c = document.createElement('canvas'), b = W / BOARDS.length
  c.width = c.height = W
  const g = c.getContext('2d')!
  // (its own run of numbers: the same boards each time)
  let n = 1963
  const some = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648 }
  BOARDS.forEach(([tone, joint], i) => {
    const y = i * b
    g.fillStyle = tone
    g.fillRect(0, y, W, b)
    for (let k = 0; k < 15; k++) {
      const at = y + 5 + some() * (b - 10), dip = (some() - 0.5) * 9
      g.strokeStyle = some() < 0.6 ? 'rgba(58,32,14,0.2)' : 'rgba(224,178,126,0.16)'
      g.lineWidth = 0.8 + some() * 1.6
      g.beginPath(); g.moveTo(0, at); g.bezierCurveTo(W * 0.3, at + dip, W * 0.65, at - dip, W, at); g.stroke()
    }
    const x = joint * W
    g.fillStyle = 'rgba(38,20,9,0.85)'
    g.fillRect(x - 1.5, y, 3, b)
    g.fillRect(0, y, W, 4)
    g.fillStyle = 'rgba(240,200,150,0.2)'
    g.fillRect(0, y + 4, W, 2)
    for (const s of [-1, 1]) for (const v of [0.26, 0.74]) { g.fillStyle = 'rgba(34,20,11,0.75)'; g.beginPath(); g.arc(x + s * 13, y + b * v, 3.4, 0, 7); g.fill() }
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapT = THREE.RepeatWrapping
  t.flipY = false
  t.anisotropy = 8
  return t
}
/** the top, by how far the floor's gone (`tread`) */
function Deck({ tread }: { tread: Tread }) {
  const [shape, map] = useMemo(() => [topShape(), topPicture()] as const, [])
  useEffect(() => () => { shape.dispose(); map.dispose() }, [shape, map])
  useFrame(() => { map.offset.y = (tread.gone / DECK) % 1 })
  return <mesh geometry={shape} receiveShadow><meshStandardMaterial map={map} roughness={0.55} /></mesh>
}

/** a wooden turntable: a round top (its boards, Deck) with a brass ring, on a dark plinth */
function Stand() {
  return (
    <group>
      <mesh position={[0, -0.09, 0]} receiveShadow>
        <cylinderGeometry args={[0.78, 0.84, 0.14, 48]} />
        <meshStandardMaterial color="#2a1d14" roughness={0.75} />
      </mesh>
      <mesh position={[0, -0.012, 0]} receiveShadow>
        <cylinderGeometry args={[TOP_R, TOP_R, 0.03, 48, 1, true]} />
        <meshStandardMaterial color="#8a5a32" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.012, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.725, 0.012, 8, 64]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.85} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** the figure's points (skinned, as posed) gathered for fitting it, reused frame to frame: x, y, z in a row */
const PTS: number[] = []
const PT = new THREE.Vector3()
/** a figure's points gathered into PTS, each as it's posed, with its triangles, its outline's and its draws counted */
function gather(g: THREE.Object3D): Stats {
  PTS.length = 0
  // (the model's own triangles apart from its outline's (the owner's: the count is the figure's body; the ink hull, the stand, the
  // normals' lines and a wireframe's copies aren't it): the hull's a back-faced copy, counted on its own)
  let tris = 0, ink = 0, draws = 0
  g.traverse((q) => {
    const m = q as THREE.Mesh
    if (!m.isMesh || !m.visible || q.userData.wireDepth || !q.parent?.visible) return
    draws++
    const geo = m.geometry
    const n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3
    const mats = Array.isArray(m.material) ? m.material : [m.material]
    if (mats.every(isInk)) { ink += n; return }
    tris += n
    // (each point as it's posed, through its bones (a skinned figure's bounding box is worked out once at rest and never follows them:
    // the owner stood on it sank to his middle in the stand))
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      m.getVertexPosition(i, PT).applyMatrix4(m.matrixWorld)
      if (Number.isFinite(PT.x) && Number.isFinite(PT.y) && Number.isFinite(PT.z)) PTS.push(PT.x, PT.y, PT.z)
    }
  })
  return { tris: Math.round(tris), ink: Math.round(ink), draws }
}
/** how PTS stands: its lowest point, its height, and the middle of its feet (the points in its lowest 6%, both soles, a long skirt's hem with
 * them) */
function stance() {
  let lo = Infinity, hi = -Infinity
  for (let i = 1; i < PTS.length; i += 3) { if (PTS[i] < lo) lo = PTS[i]; if (PTS[i] > hi) hi = PTS[i] }
  const h = Math.max(0.01, hi - lo), cut = lo + h * 0.06
  let fx = 0, fz = 0, fn = 0
  for (let i = 0; i < PTS.length; i += 3) if (PTS[i + 1] <= cut) { fx += PTS[i]; fz += PTS[i + 2]; fn++ }
  return { lo, h, fx: fx / fn, fz: fz / fn }
}

/**
 * The figure scaled to stand STAND_H tall on the stand, the middle of its feet on the turntable's axis; its triangles and draws counted.
 * (item 1759, the owner's: 「在看模型勘台時會一直跑偏」: it was centred by its bounding box's middle measured in the world while the
 * turntable was already turning, so the offset was the box's middle turned by however far the stand had gone, and set back in the
 * turntable's own frame: the figure stood off the axis by up to twice that and swung round it; and a pose that moved its box (walking, a
 * customer's idle sway) kept it measured, and moved, every frame. Now it's measured with the turntable at its start (its turn put back
 * after), centred on its feet (the middle of its lowest points, not the box's: a backpack or a guitar case on the back no longer pulls it
 * off), settled by its height alone (a walk's swing doesn't count) and then left; the camera aimed on the axis, so the disc's in the
 * canvas's middle.)
 */
function Fitted({ children, onStats, spin, walk, pace, still: held, look, normals, home, holds, boss, beast }: { children: (stepping: boolean) => React.ReactNode; onStats: (s: Stats) => void; spin: boolean; look: Look; normals: boolean
  /** (item 1963) set walking over the stand's floor, at `pace` (paceOf's; `children` are told whether they're at it: till they've come to a stand again), and
   * kept still for the motion editor */
  walk: boolean; pace: number; still: boolean
  /** (item 1828) the points to take hold of it by (the motion editor's), whose motions those are; (item 2026) the owner's figure, a little smaller made than the rest */
  holds: Rig | null; boss: boolean
  /** (item 1865) an animal, fitted by its length */
  beast: boolean
  /** (item 1826) set to put the stand and the camera back as they were when the figure was fitted */
  home: React.RefObject<(() => void) | null> }) {
  const inner = useRef<THREE.Group>(null)
  const outer = useRef<THREE.Group>(null)
  // (item 2026: what they stand in, moved along with a door as they draw it (doorOnStand))
  const feet = useRef<THREE.Group>(null)
  // (measured until it's held the same height and the same points for a while: a model loads, and grows, some frames after it's mounted,
  // and on a long session or with the panel tucked away that's well past the first forty frames; frames with nothing in them yet don't count)
  const still = useRef(0)
  // (item 1963: the floor under them and its own clock: started once they're fitted, stopped as they're held still, a step's settling after)
  const tread = useMemo<Tread>(() => ({ ...newTreadmill(), t: 0, dt: 0, size: 1, dust: newDust() }), []), stood = useRef(0)
  const [stepping, setStepping] = useState(false), at = useRef(false)
  const seen = useRef(0)
  const [ready, setReady] = useState(false)
  const was = useRef({ h: 0, n: 0 })
  const camera = useThree((t) => t.camera) as THREE.PerspectiveCamera
  const controls = useThree((t) => t.controls) as unknown as { target: THREE.Vector3; update: () => void; saveState: () => void; reset: () => void; minDistance: number; maxDistance: number } | null
  // (item 1799: what's on the stand, for the export)
  const scene = useThree((t) => t.scene), gl = useThree((t) => t.gl)
  useEffect(() => setExportStand({ scene, gl, figure: () => inner.current }), [scene, gl])
  // (dev: what's on the stand, for the probes)
  useEffect(() => { if (import.meta.env.DEV) (window as unknown as { __charStand?: unknown }).__charStand = { scene, camera, outer, inner, still, tread } }, [scene, camera, tread])
  useFrame((_, dt) => {
    const o = outer.current, g = inner.current
    if (!o || !g) return
    if (spin) o.rotation.y += Math.min(dt, 0.1) * 0.45
    if (still.current > 8) {
      const step = Math.min(dt, 0.1), full = pace * g.scale.x, on = walk && !held
      treadStep(tread, on ? full : 0, full, o.rotation.y, step)
      stood.current = tread.v > 0 ? 0 : stood.current + step
      tread.dt = held && stood.current > PULL_UP_S ? 0 : step
      tread.t += tread.dt
      tread.size = g.scale.x
      if (at.current !== (on || tread.v > 0)) setStepping(at.current = !at.current)
      return
    }
    // (measured unturned: the turntable's own frame is the world's then (it stands at the world's middle))
    const turn = o.rotation.y
    o.rotation.y = 0
    g.scale.setScalar(1)
    g.position.set(0, 0, 0)
    o.updateMatrixWorld(true)
    const count = gather(g)
    o.rotation.y = turn
    if (!PTS.length) return
    const { lo, h, fx, fz } = stance()
    // (how far it reaches out from that axis, for the camera's distance: all of it in view at every turn)
    let reach = 0
    for (let i = 0; i < PTS.length; i += 3) reach = Math.max(reach, Math.hypot(PTS[i] - fx, PTS[i + 2] - fz))
    const n = PTS.length / 3
    // (or the same points for a second and a half: a walk's bob never holds its height still, and it was fitted afresh every frame, its
    // feet's middle swinging with its steps)
    const steady = Math.abs(h - was.current.h) < h * 0.005 && n === was.current.n
    seen.current = n === was.current.n ? seen.current + 1 : 0
    still.current = seen.current > 90 ? 9 : steady ? still.current + 1 : 0
    was.current = { h, n }
    const k = beast ? Math.min(STAND_H / h, BEAST.reach / reach) : STAND_H / h, high = h * k
    g.scale.setScalar(k)
    g.position.set(-fx * k, -lo * k, -fz * k)
    onStats(count)
    // (once it's settled, the camera fitted to it (the owner's): the controls aimed at its middle on the turntable's axis, the camera back
    // far enough that its bounding sphere round the axis fills the view with a fifth to spare, a little above its middle; the near and far
    // planes by that distance)
    if (still.current > 8) {
      setReady(true)
      const centre = new THREE.Vector3(0, high / 2, 0)
      const radius = Math.hypot(high / 2, reach * k)
      const fov = camera.fov * (Math.PI / 180)
      // (an animal's by how wide the stage is too, across which it lies)
      const d = beast ? (radius * 0.85) / (Math.tan(fov / 2) * Math.min(1, camera.aspect)) : Math.abs(radius / Math.sin(fov / 2)) * 1.25
      if (beast) camera.position.set(0, BEAST.over, 1).setLength(d).add(centre)
      else camera.position.set(0, centre.y + STAND_H * 0.1, d)
      camera.near = d / 100
      camera.far = d * 100
      camera.updateProjectionMatrix()
      if (controls) { controls.target.copy(centre); controls.minDistance = d * 0.35; controls.maxDistance = d * 2; controls.update(); controls.saveState() }
      else camera.lookAt(centre)
      home.current = () => { o.rotation.y = beast ? BEAST.turn : 0; controls?.reset() }
    }
  })
  return (
    <>
      <group ref={outer} rotation-y={beast ? BEAST.turn : 0}>
        <OnTread value={tread}><group ref={feet}><group ref={inner}>{children(stepping)}</group></group></OnTread>
        <Deck tread={tread} />
        <LookOver root={inner} look={look} normals={normals && ready} />{holds && ready && <HoldsInRoom root={inner} />}{holds && <StageTools figure={inner} />}
        {/* (item 2026: and the door they're at, in a motion done at one: they're told of their hand on it as the shop tells them) */}
        {holds && ready && <Suspense fallback={null}><DoorOnStand rig={holds} boss={boss} figure={inner} feet={feet} turn={outer} home={home} /></Suspense>}
      </group>
      <DustPuffs dust={tread.dust} by={tread} rim={TOP_R} />
    </>
  )
}

/** (item 1828) the points of hold, in the scene's own frame: under the turntable they'd be carried round twice */
function HoldsInRoom({ root }: { root: React.RefObject<THREE.Group | null> }) {
  const scene = useThree((t) => t.scene)
  return <>{inScene(<PoseHolds root={root} />, scene)}</>
}

type Stats = { tris: number; ink: number; draws: number }

/** how the figure's drawn, for looking it over (the owner's): as it is, a plain clay, each point coloured by the way it faces, or (item 1865, the
 * owner's 「佈線」) the clay with every triangle's edges on it */
type Look = 'as' | 'clay' | 'normal' | 'wire'
const CLAY = new THREE.MeshStandardMaterial({ color: '#d8d2c8', roughness: 0.85 })
const NORMAL_LOOK = new THREE.MeshNormalMaterial()
const WIRE_FACE = new THREE.MeshStandardMaterial({ color: '#c4beb4', roughness: 0.9, flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
/** (drawn a hair nearer the eye than the face they're on: level with it, they'd flicker in and out of it; those behind it hidden by it) */
const WIRE_LINE = new THREE.MeshBasicMaterial({ color: '#16264a', wireframe: true, toneMapped: false, transparent: true, depthWrite: false })
WIRE_LINE.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tgl_Position.z -= 3e-5 * gl_Position.w;') }
WIRE_LINE.customProgramCacheKey = () => 'viewer-wire-line'
/** (the ink's shell, in the wireframe: not drawn, or its edges would be all there is to see) */
const NO_INK = new THREE.MeshBasicMaterial({ visible: false })
const LOOKS: Record<Exclude<Look, 'as'>, THREE.Material> = { clay: CLAY, normal: NORMAL_LOOK, wire: WIRE_FACE }
const OURS = new Set<unknown>([CLAY, NORMAL_LOOK, WIRE_FACE, NO_INK])
const allInk = (m: THREE.Mesh) => ([] as THREE.Material[]).concat(m.material).every((x) => isInk(x) || x.side === THREE.BackSide)
/**
 * The figure's look-over tools: its materials swapped for a clay, a normals' colouring or the wireframe's (each mesh's own kept and put back), and its
 * vertex normals drawn as short lines (a dark patch in its shading is often a normal turned wrong). Only on the viewer's own copy.
 */
function LookOver({ root, look, normals }: { root: React.RefObject<THREE.Group | null>; look: Look; normals: boolean }) {
  const helpers = useRef<NormalLines | null>(null)
  // (item 1865: looked over every frame, not once: a part put on it after, or one given a material of its own meanwhile, kept the look before)
  const swap = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (look === 'as') return
    const was = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>(), lines: THREE.Mesh[] = [], found: THREE.Mesh[] = []
    swap.current = () => {
      const g = root.current
      if (!g) return
      found.length = 0
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.wireDepth && !OURS.has(m.material)) found.push(m) })
      for (const m of found) {
        const ink = allInk(m)
        if (ink && look !== 'wire') continue
        const had = was.has(m)
        was.set(m, m.material)
        m.material = ink ? NO_INK : LOOKS[look]
        if (look !== 'wire' || ink || had) continue
        // (its triangles' edges: the same shape again, bent by the same bones)
        const sk = m as THREE.SkinnedMesh
        let l: THREE.Mesh
        if (sk.isSkinnedMesh) { const s = new THREE.SkinnedMesh(m.geometry, WIRE_LINE); s.bind(sk.skeleton, sk.bindMatrix); l = s }
        else l = new THREE.Mesh(m.geometry, WIRE_LINE)
        l.userData.wireDepth = true
        l.frustumCulled = m.frustumCulled
        l.raycast = () => {}
        m.add(l)
        lines.push(l)
      }
      // (a finely made one's lines fainter: a cat's 8,600 triangles were one dark blot at the stage's size)
      if (found.length && look === 'wire') {
        const n = lines.reduce((k, l) => k + (l.geometry.index?.count ?? l.geometry.attributes.position.count) / 3, 0)
        WIRE_LINE.opacity = Math.min(0.95, Math.max(0.35, 3000 / Math.max(1, n)))
      }
    }
    swap.current()
    return () => {
      swap.current = null
      for (const [m, mat] of was) if (OURS.has(m.material)) m.material = mat
      for (const l of lines) l.removeFromParent()
    }
  }, [root, look])
  useFrame(() => swap.current?.())
  const scene = useThree((t) => t.scene)
  useEffect(() => {
    const g = root.current
    if (!g || !normals) return
    // (the lines' length by the figure's height (the owner's: 5%, never under 0.08; at two centimetres they were specks round it))
    g.updateMatrixWorld(true)
    const tall = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y
    const lines = new NormalLines(g, Math.max(tall * 0.05, 0.08))
    // (in the scene's own frame: hung under the turntable it was carried round twice, and its points were the model's at rest)
    scene.add(lines)
    helpers.current = lines
    return () => { lines.removeFromParent(); lines.geometry.dispose(); (lines.material as THREE.Material).dispose(); helpers.current = null }
  }, [root, normals, scene])
  useFrame(() => helpers.current?.update())
  return null
}

/**
 * Every vertex's normal drawn as a line out from it, in bright cyan, where the figure is drawn: through its skinning (the figures are one
 * rigidly skinned mesh each, their points at rest somewhere else entirely: three's VertexNormalsHelper reads the points at rest, and
 * scattered them round the body as specks), then the mesh's place in the world. Parts shrunk to nothing (a fan put away) left out.
 */
class NormalLines extends THREE.LineSegments {
  private meshes: THREE.Mesh[]
  private len: number
  constructor(root: THREE.Object3D, len: number) {
    const meshes: THREE.Mesh[] = []
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || !m.visible || m.userData.wireDepth || !m.geometry?.attributes?.normal || m.material === NO_INK || allInk(m)) return
      meshes.push(m)
    })
    const n = meshes.reduce((k, m) => k + m.geometry.attributes.position.count, 0)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3))
    super(geo, new THREE.LineBasicMaterial({ color: 0x00ffff }))
    this.meshes = meshes
    this.len = len
    this.frustumCulled = false
    this.matrixAutoUpdate = false
    this.update()
  }
  update() {
    const out = this.geometry.attributes.position as THREE.BufferAttribute
    const P = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), S = new THREE.Matrix4(), B = new THREE.Matrix4()
    const nm = new THREE.Matrix3()
    let k = 0
    for (const m of this.meshes) {
      m.updateWorldMatrix(true, false)
      const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal
      const sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null
      const si = sk?.geometry.attributes.skinIndex, sw = sk?.geometry.attributes.skinWeight
      for (let i = 0; i < pos.count; i++, k += 2) {
        P.fromBufferAttribute(pos, i)
        N.fromBufferAttribute(nor, i)
        if (sk && si && sw) {
          // (the skinning: each bone's pose times its inverse at rest, by its weight, after the mesh's bind matrix; the bones' matrices are
          // the world's already, so the mesh's own place is in them)
          M.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
          for (let j = 0; j < 4; j++) {
            const w = sw.getComponent(i, j)
            const bi = si.getComponent(i, j)
            const bone = sk.skeleton.bones[bi]
            if (!w || !bone) continue
            S.multiplyMatrices(bone.matrixWorld, sk.skeleton.boneInverses[bi])
            for (let e = 0; e < 16; e++) M.elements[e] += S.elements[e] * w
          }
          B.multiplyMatrices(M, sk.bindMatrix)
          P.applyMatrix4(B)
          N.applyMatrix3(nm.getNormalMatrix(B))
        } else {
          P.applyMatrix4(m.matrixWorld)
          N.applyMatrix3(nm.getNormalMatrix(m.matrixWorld))
        }
        // (a part shrunk to nothing: no line)
        if (!(N.lengthSq() > 1e-12) || !Number.isFinite(P.x) || !Number.isFinite(N.x)) { out.setXYZ(k, 0, -100, 0); out.setXYZ(k + 1, 0, -100, 0); continue }
        N.normalize()
        out.setXYZ(k, P.x, P.y, P.z)
        out.setXYZ(k + 1, P.x + N.x * this.len, P.y + N.y * this.len, P.z + N.z * this.len)
      }
    }
    out.needsUpdate = true
  }
}

function Lights() {
  const { scene } = useThree()
  useEffect(() => { scene.background = null }, [scene])
  return (
    <>
      <hemisphereLight args={['#fff6e8', '#3a3040', 1.1]} />
      <directionalLight position={[2.5, 4, 3]} intensity={2.2} />
      <directionalLight position={[-3, 2, -2.5]} intensity={0.8} color="#bcd4ff" />
    </>
  )
}

/**
 * (item 1865) The viewer's scenes drawn apart from the shop's: by their own lights (its indoor boxes (item 721, the sun's taken off inside them) off, its
 * figures stood at the world's middle, in the shop's), and as this panel's asked to, whatever the shop's shown in: the shop's wireframe (4) is a
 * setting on the very materials the owner and the crew wear, put by while these are drawn; its clay and the rest (1 to 5) turned the stand and
 * the fan at his waist grey and left the rest of him in colour
 */
function drawnApart(scene: THREE.Scene) {
  const wired: { wireframe: boolean }[] = []
  scene.onBeforeRender = () => {
    indoorSunPaused(true)
    wired.length = 0
    scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
      if (!mat || mat === WIRE_LINE) return
      for (const m of Array.isArray(mat) ? mat : [mat]) { const w = m as unknown as { wireframe?: boolean }; if (w.wireframe) { w.wireframe = false; wired.push(w as { wireframe: boolean }) } }
    })
  }
  scene.onAfterRender = () => { indoorSunPaused(false); for (const w of wired) w.wireframe = true }
}

/** the pictures a scene's materials draw with (their maps, and a shader's own) */
function picturesOf(scene: THREE.Object3D) {
  const out = new Set<THREE.Texture>()
  scene.traverse((o) => {
    for (const m of ([] as THREE.Material[]).concat((o as THREE.Mesh).material ?? [])) {
      for (const v of Object.values(m)) if ((v as THREE.Texture | null)?.isTexture) out.add(v as THREE.Texture)
      const u = (m as THREE.ShaderMaterial).uniforms
      if (u) for (const k in u) { const v = u[k]?.value as THREE.Texture | null; if (v?.isTexture) out.add(v) }
    }
  })
  return [...out]
}
/**
 * (item 1512) The figure's programs linked and its pictures sent up before its first frame is drawn, not in it: this little canvas is a WebGL
 * context of its own, made as developer mode opens on the game page, with nothing of the shop's in it; its first frame linked its three
 * programs there and then (the page stood 0.26 s waiting for them) and sent its five pictures up (8 MB) in the same frame
 * (tests/e2e/_burst1506.mjs outside git, DEV=1). Here compileAsync links them off the page's own thread, a picture's sent each frame after,
 * and the canvas draws (`warmed`) once they're all in; the same for each figure picked after (a shading or the normals tried is made as
 * it's first drawn, as before).
 */
function WarmFirst({ fit, warmed }: { fit: string; warmed: (fit: string) => void }) {
  const gl = useThree((st) => st.gl), scene = useThree((st) => st.scene), camera = useThree((st) => st.camera)
  useEffect(() => {
    let gone = false, raf = 0
    gl.compileAsync(scene, camera).catch(() => undefined).then(() => {
      if (gone) return
      const pics = picturesOf(scene).filter((t) => !t.isRenderTargetTexture && t.version > 0 && (t.image as { complete?: boolean } | null)?.complete !== false)
      const next = () => {
        if (gone) return
        const t = pics.pop()
        if (!t) { warmed(fit); return }
        gl.initTexture(t)
        raf = requestAnimationFrame(next)
      }
      next()
    })
    return () => { gone = true; cancelAnimationFrame(raf) }
  }, [gl, scene, camera, fit, warmed])
  return null
}

// ---- (item 1826) the pictures on the panel: the cast's portraits, and the expressions as the figure on the stage makes them
/** each picture by its key, taken once a page of the very figure it's of: a canvas SHOT square */
const PICS = new Map<string, HTMLCanvasElement>()
const picSubs = new Set<() => void>()
const onPic = (f: () => void) => { picSubs.add(f); return () => { picSubs.delete(f) } }
/** a picture's pixels a side, how long the next figure waits after one's done (ms: one's made for each, and the shop goes on drawing meanwhile),
 * and how many frames a new expression's on them before it's taken (sat for a picture (FaceOnly), nothing of theirs moves but the face) */
const SHOT = 112, SHOT_GAP = 140, SETTLE = 3
/** a picture to take: its key, the expression in it, close to their face or from the chest up */
type Shot = { key: string; face?: CrewFace; mood?: Mood | null; near: boolean }
/** someone to sit for their pictures: who, and which are wanted */
type Sitting = { id: string; e: Entry; gid: number; shots: readonly Shot[] }
const castKey = (key: string) => `cast:${key}`
const faceKeyOf = (fit: string, face: string) => `face:${fit}:${face}`

/**
 * The pictures taken in the viewer's own canvas, one figure at a time, in the order they're wanted: each stood in a scene of its own, and drawn
 * into a corner of the canvas just before the stage is drawn over it, in the same frame, so it's never seen there; with the stage's
 * programs, its light and its colours, and nothing sent back from the card.
 */
function PortraitStudio({ sittings }: { sittings: readonly Sitting[] }) {
  const scene = useMemo(() => {
    const s = new THREE.Scene()
    drawnApart(s)
    return s
  }, [])
  const [open, setOpen] = useState(true)
  useSyncExternalStore(onPic, () => PICS.size)
  useEffect(() => {
    if (open) return
    const t = window.setTimeout(() => setOpen(true), SHOT_GAP)
    return () => window.clearTimeout(t)
  }, [open])
  const next = open ? sittings.find((s) => s.shots.some((x) => !PICS.has(x.key))) : undefined
  const done = useCallback(() => setOpen(false), [])
  if (!next) return null
  return <>{inScene(<><Lights /><Suspense fallback={null}><Sitter key={next.id} who={next} scene={scene} done={done} /></Suspense></>, scene)}</>
}

/** the middle of a figure's painted face, as it's posed (its patch of the one mesh: the crew's marked on its shape, a customer's by its paint),
 * into `out`; false with none found */
const FACE_AT = new THREE.Vector3()
function faceMiddle(g: THREE.Object3D, out: THREE.Vector3) {
  let n = 0
  out.set(0, 0, 0)
  g.traverse((q) => {
    const m = q as THREE.Mesh
    if (n || !m.isMesh || ([] as THREE.Material[]).concat(m.material).every(isInk)) return
    const r = m.geometry.userData.face as { start: number; count: number } | undefined, paint = m.geometry.attributes.paint as THREE.BufferAttribute | undefined
    const count = m.geometry.attributes.position.count
    for (let i = r ? r.start : 0, e = r ? r.start + r.count : count; i < e; i++) {
      if (!r && !(paint && paint.getZ(i) > 1.5 && paint.getZ(i) < 2.5)) continue
      out.add(m.getVertexPosition(i, PT).applyMatrix4(m.matrixWorld))
      n++
    }
  })
  if (n) out.divideScalar(n)
  return n > 0
}

/** someone sat for their pictures: waited for till they stand still and their programs are ready, then taken making each expression in turn */
function Sitter({ who, scene, done }: { who: Sitting; scene: THREE.Scene; done: () => void }) {
  const root = useRef<THREE.Group>(null)
  const gl = useThree((s) => s.gl)
  const cam = useMemo(() => new THREE.PerspectiveCamera(20, 1, 0.1, 40), [])
  // (those of them not taken yet, as they sat down)
  const [shots] = useState(() => who.shots.filter((x) => !PICS.has(x.key)))
  const [i, setI] = useState(0)
  const { e, gid } = who
  const was = useRef({ h: 0, n: 0, still: 0, at: 'waiting' as 'waiting' | 'warming' | 'ready' | 'done', since: 0, shot: -1 })
  const shot = shots[Math.min(i, shots.length - 1)]
  useFrame(() => {
    const g = root.current, w = was.current
    if (!g || w.at === 'warming' || w.at === 'done') return
    if (w.at === 'waiting') {
      g.scale.setScalar(1)
      g.position.set(0, 0, 0)
      g.rotation.set(0, 0, 0)
      g.updateMatrixWorld(true)
      gather(g)
      if (!PTS.length) return
      const { lo, h, fx, fz } = stance(), n = PTS.length
      w.still = n === w.n && Math.abs(h - w.h) < h * 0.02 ? w.still + 1 : 0
      w.h = h; w.n = n
      let reach = 0
      if (e.beast) for (let i = 0; i < PTS.length; i += 3) reach = Math.max(reach, Math.hypot(PTS[i] - fx, PTS[i + 2] - fz))
      const k = e.beast ? Math.min(STAND_H / h, BEAST.reach / reach) : STAND_H / h, turn = e.beast ? BEAST.turn : shot.near ? 0 : 0.34
      // (turned about its own feet: their middle put on the axis after the turn)
      g.scale.setScalar(k)
      g.rotation.y = turn
      g.position.set(-(fx * Math.cos(turn) + fz * Math.sin(turn)) * k, -lo * k, (fx * Math.sin(turn) - fz * Math.cos(turn)) * k)
      if (w.still < 4) return
      if (e.beast) {
        // (all of it, from its side)
        const mid = (h * k) / 2, r = Math.hypot(mid, reach * k)
        cam.position.set(0, BEAST.over, 1).setLength((r / Math.sin((cam.fov * Math.PI) / 360)) * 0.95)
        cam.position.y += mid
        cam.lookAt(0, mid, 0)
      } else {
        cam.position.set(0, STAND_H * 0.76, 3.7)
        cam.lookAt(0, STAND_H * 0.72, 0)
      }
      w.at = 'warming'
      gl.compileAsync(scene, cam).catch(() => undefined).then(() => { if (w.at === 'warming') w.at = 'ready' })
      return
    }
    // (each expression on them a few frames first)
    if (w.shot !== i) { w.shot = i; w.since = 0 }
    if (++w.since < SETTLE) return
    const el = gl.domElement, side = SHOT / gl.getPixelRatio()
    if (el.width < SHOT || el.height < SHOT) return
    // (close to, square on to their face wherever they're looking just now: out along the line from the middle of them to it)
    if (shot.near) {
      g.updateMatrixWorld(true)
      if (faceMiddle(g, FACE_AT)) {
        const r = Math.hypot(FACE_AT.x, FACE_AT.z) || 1, a = Math.atan2(FACE_AT.x, FACE_AT.z) - 0.16
        cam.position.set(Math.sin(a) * (r + 1.75), FACE_AT.y + 0.08, Math.cos(a) * (r + 1.75))
        cam.lookAt(FACE_AT.x * 0.6, FACE_AT.y + 0.02, FACE_AT.z * 0.6)
      }
    }
    const view = gl.getViewport(new THREE.Vector4())
    gl.setViewport(0, 0, side, side)
    gl.setScissor(0, 0, side, side)
    gl.setScissorTest(true)
    gl.render(scene, cam)
    gl.setScissorTest(false)
    gl.setViewport(view)
    const c = document.createElement('canvas')
    c.width = c.height = SHOT
    c.getContext('2d')!.drawImage(el, 0, el.height - SHOT, SHOT, SHOT, 0, 0, SHOT, SHOT)
    PICS.set(shot.key, c)
    if (i + 1 < shots.length) setI(i + 1)
    else { w.at = 'done'; done() }
    picSubs.forEach((f) => f())
  })
  return (
    <FaceOnly.Provider value><group ref={root}>
      {e.group === 'boss' && <BossModel face={shot.face ?? 'idle'} waistFan />}
      {e.group === 'staff' && <StaffFigure id={`viewer-pic-${e.key}`} role={e.role!} look={{ female: !!e.female, age: 'young' }} moving={false} face={shot.face ?? 'idle'} />}
      {e.group === 'guest' && <FolkFigure id={gid} eating={false} walking={false} mood={shot.mood ?? null} ground />}
      {e.beast && <CreatureOnStand of={e.beast} act="stand" place="portrait" />}
    </group></FaceOnly.Provider>
  )
}

/** a picture drawn into a canvas of the page's as it comes; null till it's there */
function usePic(key: string, into: React.RefObject<HTMLCanvasElement | null>) {
  const pic = useSyncExternalStore(onPic, () => PICS.get(key))
  useLayoutEffect(() => {
    const g = into.current?.getContext('2d')
    if (!g || !pic) return
    g.clearRect(0, 0, SHOT, SHOT)
    g.drawImage(pic, 0, 0)
  }, [pic, into])
  return pic
}

/** one of the cast in the list: their portrait (a plain bust till it's taken) over their name; the one on the stage marked, and kept in sight */
const CastTile = memo(function CastTile({ id, label, full, on, pick, seen }: { id: string; label: string; full: string; on: boolean; pick: (key: string) => void
  /** told as it comes into sight in the list, for its portrait to be taken */
  seen: (key: string) => void }) {
  const el = useRef<HTMLButtonElement>(null)
  const pic = useRef<HTMLCanvasElement>(null)
  const shot = usePic(castKey(id), pic)
  useEffect(() => { if (on) el.current?.scrollIntoView({ block: 'nearest' }) }, [on])
  useEffect(() => {
    const b = el.current
    if (!b || PICS.has(castKey(id))) return
    const io = new IntersectionObserver((r) => { if (r.some((x) => x.isIntersecting)) { seen(id); io.disconnect() } }, { rootMargin: '80px' })
    io.observe(b)
    return () => io.disconnect()
  }, [id, seen])
  return (
    <button ref={el} type="button" data-cast={id} className={`char-cast-tile${on ? ' is-on' : ''}`} aria-pressed={on} title={full} onClick={() => pick(id)}>
      <span className="char-cast-face">{shot ? <canvas ref={pic} width={SHOT} height={SHOT} /> : <Glyph id="person" size={22} />}</span>
      <FitLine min={9}>{label}</FitLine>
    </button>
  )
})

/** (item 1918) the expressions a customer's mood is made with: the one its act comes to first (moodActs' actFelt), with the quieter one about it */
const MOOD_FELT: Readonly<Record<Mood, readonly Felt[]>> = { joy: ['laugh', 'happy'], cross: ['mad'], mad: ['rage'], glum: ['sad'], sad: ['cry'] }
/** and one of the crew's: itself; the calm one and the glance none */
const FACE_FELT = (f: CrewFace): readonly Felt[] | null => (f === 'idle' || f === 'lookR' ? null : [f as Felt])
/** a customer's mood with any of it to be shown: at 0% they stand there as they are any day, no brow drawn down, no mark by their head */
const feltAtAll = (m: Mood | null) => (m && tensionOf(MOOD_FELT[m]) > 0 ? m : null)
/** a picture's key with how strongly it's shown in it, away from as it's drawn: taken again as that's changed */
const atTension = (felts: readonly Felt[] | null) => { const p = felts ? tensionOf(felts) : PLAIN; return p === PLAIN ? '' : `@${p}` }

/** (item 1918, the owner's 「可以增加 0-100%的情緒張力表現，也就是每個情緒的細節調整」) how strongly the expression picked is shown, the whole shop's: the figure on the
 * stand goes by it as it's moved; a notch where it's as it's drawn, to come back to */
function Tension({ lang, felts, name }: { lang: Lang; felts: readonly Felt[] | null; name: string }) {
  useSyncExternalStore(onTension, movesNow)
  const p = felts ? tensionOf(felts) : PLAIN, title = tl(lang, '情緒張力', '感情の強さ', 'Intensity')
  return (
    <section className="char-sec" title={tl(lang, '0% 跟平常一樣，100% 最誇張。店裡每個人都照這個演', '0% はふつうの顔、100% がいちばん大げさ。店のみんなに反映されます', '0% is their plain face, 100% the most. Everyone in the shop follows it')}>
      <h4>{title}<span>{felts ? `${name} ${p}%` : tl(lang, '先選一個表情', '表情を選んでください', 'Pick an expression')}</span></h4>
      <div className="char-tense">
        <input type="range" min={0} max={100} step={1} list="char-tense-plain" value={p} disabled={!felts} aria-label={title} aria-valuetext={`${p}%`} onChange={(e) => { if (felts) setTension(felts, Number(e.target.value)) }} />
        <datalist id="char-tense-plain"><option value={PLAIN} /></datalist>
        <button type="button" className="char-btn" disabled={!felts || p === PLAIN} onClick={() => { if (felts) setTension(felts, PLAIN) }}>{tl(lang, '還原', '戻す', 'Reset')}</button>
      </div>
    </section>
  )
}

/** an expression to try: the figure on the stage making it, close to (nothing in the tile till it's taken, its name read out all the same); `at` how
 * strongly it's shown, where that's been moved */
const FaceTile = memo(function FaceTile({ id, label, at, on, press, over }: { id: string; label: string; at: string; on: boolean; press: () => void; over: (label: string | null) => void }) {
  const pic = useRef<HTMLCanvasElement>(null)
  const shot = usePic(id, pic)
  return (
    <button type="button" className={`char-face${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={label} title={label} onClick={press}
      onPointerEnter={() => over(label)} onPointerLeave={() => over(null)} onFocus={() => over(label)} onBlur={() => over(null)}>
      {shot && <canvas ref={pic} width={SHOT} height={SHOT} />}
      {at && <i>{at.slice(1)}%</i>}
    </button>
  )
})

export function CharacterViewer({ lang }: { lang: Lang }) {
  const [pick, setPick] = useState<{ key: string; n: number }>(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY_PICK) ?? 'null'); if (v && ENTRIES.some((e) => e.key === v.key)) return v } catch { /* (none kept) */ }
    return { key: 'boss', n: 0 }
  })
  useEffect(() => { try { localStorage.setItem(KEY_PICK, JSON.stringify(pick)) } catch { /* (not kept) */ } }, [pick])
  // (minimised into the dock at the bottom left, its pill there to bring it back (edit.ts holds it; the owner's: − and × on its title bar
  // as the dev panel's, no side handle); its little canvas resting meanwhile)
  const tucked = useSyncExternalStore(onCharHidden, getCharHidden)
  // (item 1512: which figure's programs and pictures are in its canvas by now (WarmFirst): drawn only once the one shown is)
  const [warmed, setWarmed] = useState('')
  usePanelSound(!tucked)
  // (its height dragged at its foot, kept; the list inside scrolls)
  const [height, setHeight] = useState(() => { try { return Number(localStorage.getItem(KEY_H)) || 0 } catch { return 0 } })
  const dragH = (e: React.PointerEvent) => {
    e.preventDefault()
    const el = (e.currentTarget as HTMLElement).parentElement!
    const y0 = e.clientY, h0 = el.offsetHeight
    const fit = (h: number) => Math.max(LOW_H, Math.min(window.innerHeight - 100, h))
    const move = (m: PointerEvent) => setHeight(fit(h0 + m.clientY - y0))
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); setHeight((h) => { try { localStorage.setItem(KEY_H, String(h)) } catch { /* */ } return h }) }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }
  const [mood, setMood] = useState<Mood | null>(null)
  // (the owner's and the staff's expression to try (the owner's: Overcooked's faces), each with its squash and stretch)
  const [face, setFace] = useState<CrewFace>('idle')
  const [walk, setWalk] = useState(false)
  const [spin, setSpin] = useState(true)
  const [look, setLook] = useState<Look>('as')
  const [normals, setNormals] = useState(false)
  const [stats, setStats] = useState<Stats>({ tris: 0, ink: 0, draws: 0 })
  const e = ENTRIES.find((x) => x.key === pick.key) ?? ENTRIES[0]
  // (item 1918: the tiles' pictures as strongly made as they're set, taken again once it's let stand)
  useSyncExternalStore(onTension, movesKept)
  // (the one before or after in the list, round from the last to the first: the arrows either side of the stage (the owner's))
  const step = (d: number) => setPick((p) => {
    const i = Math.max(0, ENTRIES.findIndex((x) => x.key === p.key))
    return { key: ENTRIES[(i + d + ENTRIES.length) % ENTRIES.length].key, n: 0 }
  })
  const ids = e.kind ? idsOf(e.kind) : []
  const gid = ids.length ? ids[pick.n % ids.length] : 0
  const fit = `${e.key}-${gid}`
  const name = tl(lang, e.zh, e.ja, e.en)
  // (item 1826: those of the cast in sight in the list, whose portraits are to be taken; picked by one function kept from draw to draw, so a
  // tile's drawn again only as it's marked or its picture comes)
  const [want, setWant] = useState<readonly string[]>([])
  const seen = useCallback((k: string) => setWant((w) => (w.includes(k) ? w : [...w, k])), [])
  const choose = useCallback((k: string) => setPick((p) => (p.key === k ? p : { key: k, n: 0 })), [])
  // (item 1865: what an animal's doing on the stand)
  const [act, setAct] = useState<CreatureAct>('stand')
  const home = useRef<(() => void) | null>(null)
  // (item 2026, the owner's 「不會只有表情也含動作」: their expressions and their motions beside each other, two pages of the one place: the motions were behind a grey button by the name. Item
  // 1828: on the motions, the editor along the foot of the screen, the stage held still for it, front on)
  const [page, setPage] = useState<'face' | 'move'>('face')
  const editing = page === 'move' && !e.beast, rig = e.kind ? GUEST_RIG : CREW_RIG
  const turnTo = (p: 'face' | 'move') => { if (p === page) return; setPage(p); if (p === 'move') { setSpin(false); home.current?.() } }
  /** the word at the end of a section's title: what's picked in it, or what the pointer's over */
  const [overFace, setOverFace] = useState<string | null>(null)
  const [overLook, setOverLook] = useState<string | null>(null)
  const moods: [Mood | null, string][] = [[null, tl(lang, '平常', 'ふつう', 'Calm')], ['joy', tl(lang, '開心', 'うれしい', 'Happy')], 
    // (item 1901: by degrees, as in the shop: held in, and the whole of it)
    ['cross', tl(lang, '皺眉', 'むっ', 'Cross')], ['mad', tl(lang, '大怒', '激怒', 'Raging')], ['glum', tl(lang, '含淚', '涙目', 'Teary')], ['sad', tl(lang, '大哭', '号泣', 'Crying')]]
  // (three rows of five: glad, put out, and the rest; item 1827's laugh and tears among them, item 368's moods, and a glance and a wide-open word
  // to check their frames by)
  const faces: [CrewFace, string][] = [['idle', tl(lang, '平常', 'ふつう', 'Calm')], ['happy', tl(lang, '開心', 'うれしい', 'Happy')],
    ['laugh', tl(lang, '大笑', '大笑い', 'Laugh')], ['proud', tl(lang, '得意', '得意げ', 'Proud')], ['focused', tl(lang, '認真', '真剣', 'Focused')],
    ['mad', tl(lang, '生氣', '怒る', 'Cross')], ['sad', tl(lang, '難過', 'かなしい', 'Sad')], ['panic', tl(lang, '慌張', 'あわてる', 'Panic')],
    ['surprised', tl(lang, '驚訝', 'びっくり', 'Surprised')], ['shy', tl(lang, '害羞', '照れる', 'Shy')],
    ['tired', tl(lang, '疲累', 'ぐったり', 'Tired')], ['drink', tl(lang, '暢飲', 'ごくごく', 'Gulp')], ['talk', tl(lang, '說話', '話す', 'Talk')],
    ['talkWide', tl(lang, '張大嘴', '大きな口', 'Wide open')], ['lookR', tl(lang, '看旁邊', 'よそ見', 'Glance')]]
  // (the pictures wanted: the cast in sight in the list first, one a figure and soon done, then this one's expressions)
  const sittings = [
    ...want.map((k): Sitting => { const x = ENTRIES.find((q) => q.key === k)!; return { id: castKey(k), e: x, gid: x.kind ? idsOf(x.kind)[0] : 0, shots: [{ key: castKey(k), near: false }] } }),
    { id: `faces:${fit}`, e, gid, shots: e.beast ? [] : e.group === 'guest' ? moods.map(([m]) => ({ key: faceKeyOf(fit, m ?? 'calm') + atTension(m && MOOD_FELT[m]), mood: m, near: true })) : faces.map(([f]) => ({ key: faceKeyOf(fit, f) + atTension(FACE_FELT(f)), face: f, near: true })) },
  ]
  const minLabel = tl(lang, '縮到左下角', '左下にしまう', 'Minimise to the bottom left')
  const closeLabel = tl(lang, '關閉（離開開發者模式）', '閉じる（開発者モード終了）', 'Close (leave developer mode)')
  const looks: [Look, string][] = [['as', tl(lang, '原材質', '元の材質', 'As made')], ['clay', tl(lang, '白模', '白モデル', 'Clay')], ['normal', tl(lang, '法線色', '法線色', 'Normals')],
    ['wire', tl(lang, '線框', 'ワイヤー', 'Wireframe')]]
  const acts: [CreatureAct, string][] = e.group === 'cat' ? [['stand', tl(lang, '站著', '立つ', 'Stand')], ['walk', tl(lang, '走路', '歩く', 'Walk')],
    ['sit', tl(lang, '坐著', '座る', 'Sit')], ['groom', tl(lang, '理毛', '毛づくろい', 'Groom')], ['low', tl(lang, '伏低', '伏せる', 'Crouch')]]
    : [['stand', tl(lang, '停著', '止まる', 'Still')], ['walk', tl(lang, '跑', '走る', 'Run')]]
  const nowAct = acts.find(([k]) => k === act) ?? acts[0]
  const lines = tl(lang, '法線方向', '法線の向き', 'Normal lines')
  const nowFace = e.group === 'guest' ? moods.find(([m]) => m === mood)![1] : faces.find(([f]) => f === face)![1]
  const nowLook = looks.find(([k]) => k === look)![1] + (normals ? tl(lang, '，', '、', ', ') + lines : '')
  const nav = useRef<HTMLElement>(null)
  /** (item 1865) one of the list's sections: its title always in sight (those above it stacked at the top, those below at the foot), pressed to go to it */
  const cast = ({ id, zh, ja, en, of }: (typeof SECTIONS)[number], i: number) => (
    <Fragment key={id}>
      <button type="button" className="char-cast-title" style={{ '--n': i, '--m': SECTIONS.length - 1 - i } as React.CSSProperties} onClick={() => {
        const first = nav.current?.querySelector<HTMLElement>(`[data-cast="${of[0].key}"]`)
        if (nav.current && first) nav.current.scrollTo({ top: first.offsetTop - (i + 1) * TITLE_H, behavior: 'smooth' })
      }}>{tl(lang, zh, ja, en)}<i>{of.length}</i></button>
      {of.map((x) => <CastTile key={x.key} id={x.key} label={shortOf(x, lang)} full={tl(lang, x.zh, x.ja, x.en)} on={x.key === e.key} pick={choose} seen={seen} />)}
    </Fragment>
  )
  return createPortal(
    <div className={`char-dock${tucked ? ' is-tucked' : ''}`} style={{ height: height || (editing ? MOVES_H : USUAL_H) }}>
    <section className="char-view" aria-label={tl(lang, '角色模型', 'キャラクター', 'Characters')} inert={tucked}>
      <header className="char-view-head">
        <b>{tl(lang, '角色模型', 'キャラクター', 'Characters')}</b>
        <button type="button" className="char-view-fold" onClick={() => setCharHidden(true)} title={minLabel} aria-label={minLabel}><Glyph id="minus" /></button>
        {/* (× leaves developer mode, as the dev panel's does (the owner's): both panels, the handles and the boxes gone) */}
        <button type="button" className="char-view-fold char-view-x" onClick={() => toggleEdit()} title={closeLabel} aria-label={closeLabel}><Glyph id="close" /></button>
      </header>
      <div className="char-view-body">
        <nav ref={nav} className="char-cast" aria-label={tl(lang, '選角色', 'キャラクターを選ぶ', 'Pick a character')}>
          {SECTIONS.map(cast)}
        </nav>
        <div className="char-view-main">
          <div className="char-view-stage">
            <Canvas dpr={[1, 1.5]} camera={{ fov: 28, position: [0, 1.25, 5.2] }} gl={{ antialias: true, alpha: true }} frameloop={tucked || warmed !== fit ? 'never' : 'always'}
              onCreated={({ scene }) => drawnApart(scene)}>
              <Lights />
              <Stand />
              {/* (item 1828: before the figure, which reads what this comes to) */}
              <MotionClock />
              <Suspense fallback={null}>
                {/* (item 1536: the figure and its warming each made anew for the figure picked, each with a key of its own: both were `fit`, two
                    children of one key, and as the next figure was picked React took out only the old warming (it keeps the old children by key,
                    one to a key): the old figure was left in the scene, drawn, its frames and effects still running, and every figure picked
                    stood on the stand one inside another) */}
                <Fitted key={`figure:${fit}`} onStats={setStats} spin={spin && !editing} walk={e.beast ? nowAct[0] === 'walk' : walk} pace={paceOf(e)} still={editing} look={look} normals={normals} home={home} holds={editing ? rig : null} boss={e.group === 'boss'} beast={!!e.beast}>
                  {(stepping) => <>
                    {e.group === 'boss' && <BossModel face={face} waistFan acting={playedByHim} />}
                    {e.group === 'staff' && <StaffFigure id={`viewer-${e.key}`} role={e.role!} look={{ female: !!e.female, age: 'young' }} moving={stepping} face={face} acting={editing ? playedActing : undefined} />}
                    {e.group === 'guest' && <FolkFigure id={gid} eating={false} walking={stepping} mood={feltAtAll(mood)} ground acting={editing ? playedMix : undefined} gear={editing ? gearOnStand : undefined} />}
                    {e.beast && <CreatureOnStand of={e.beast} act={stepping ? 'walk' : nowAct[0] === 'walk' ? 'stand' : nowAct[0]} place="stage" />}
                  </>}
                </Fitted>
                {/* (item 1512: after the figure, its programs and pictures made ready before it's drawn) */}
                <WarmFirst key={`warm:${fit}`} fit={fit} warmed={setWarmed} />
              </Suspense>
              <OrbitControls makeDefault target={[0, 0.9, 0]} enablePan={false} minDistance={2} maxDistance={9} />
              {/* (item 1826: the cast's portraits, once the figure on the stage is drawn) */}
              <PortraitStudio sittings={sittings} />
            </Canvas>
            {([-1, 1] as const).map((d) => (
              <button key={d} type="button" className={`char-view-arrow ${d < 0 ? 'is-prev' : 'is-next'}`} onClick={() => step(d)}
                aria-label={d < 0 ? tl(lang, '上一個', '前へ', 'Previous') : tl(lang, '下一個', '次へ', 'Next')}>
                <svg viewBox="0 0 16 28" aria-hidden="true"><path d={d < 0 ? 'M11 4 3 14l8 10' : 'M5 4l8 10-8 10'} /></svg>
              </button>
            ))}
            <div className="char-stage-tools">
              {!editing && <button type="button" className={spin ? 'is-on' : ''} aria-pressed={spin} onClick={() => setSpin((v) => !v)}>{tl(lang, '旋轉', '回転', 'Spin')}</button>}
              {!editing && !e.beast && <button type="button" className={walk ? 'is-on' : ''} aria-pressed={walk} onClick={() => setWalk((v) => !v)}>{tl(lang, '走路', '歩く', 'Walk')}</button>}
              <button type="button" className="is-end" onClick={() => home.current?.()}>{tl(lang, '回正', '正面', 'Reset')}</button>
            </div>
          </div>
          <div className="char-who">
            <FitLine className="char-who-name" min={10}>{shortOf(e, lang)}</FitLine>
            {e.kind && (
              <button type="button" className="char-btn" title={tl(lang, `編號 ${gid}`, `番号 ${gid}`, `No. ${gid}`)} onClick={() => setPick((p) => ({ ...p, n: p.n + 1 }))}>
                {tl(lang, '換一位', '別の人', 'Another')}<i>{(pick.n % ids.length) + 1}/{ids.length}</i>
              </button>
            )}
          </div>
          {!editing && <dl className="char-cost">
            <div><dt>{tl(lang, '三角面', '三角形', 'Triangles')}</dt><dd>{stats.tris.toLocaleString()}</dd></div>
            <div><dt>{tl(lang, '描線', '輪郭線', 'Outline')}</dt><dd>{stats.ink.toLocaleString()}</dd></div>
            <div><dt>{tl(lang, '繪製', '描画回数', 'Draw calls')}</dt><dd>{stats.draws}</dd></div>
          </dl>}
          {e.beast && (
            <section className="char-sec">
              <h4>{tl(lang, '動作', '動き', 'Doing')}<span>{nowAct[1]}</span></h4>
              <div className="char-acts">
                {acts.map(([k, label]) => <button key={k} type="button" className={`char-btn${nowAct[0] === k ? ' is-on' : ''}`} aria-pressed={nowAct[0] === k} onClick={() => setAct(k)}>{label}</button>)}
              </div>
            </section>
          )}
          {!e.beast && <div className="char-pages" role="tablist">
            {([['face', '表情', '表情', 'Expressions'], ['move', '動作', '動き', 'Motions']] as const).map(([p, zh, ja, en]) => (
              <button key={p} type="button" role="tab" aria-selected={page === p} className={page === p ? 'is-on' : ''} onClick={() => turnTo(p)}>{tl(lang, zh, ja, en)}</button>
            ))}
          </div>}
          {editing && <section className="char-sec char-sec-moves"><MotionList key={rig.key} lang={lang} rig={rig} /></section>}
          {!e.beast && !editing && <Tension lang={lang} felts={e.group === 'guest' ? mood && MOOD_FELT[mood] : FACE_FELT(face)} name={nowFace} />}
          {!e.beast && !editing && <section className="char-sec char-sec-face">
            <h4>{tl(lang, '表情', '表情', 'Expression')}<span>{overFace ?? nowFace}</span></h4>
            <div className={`char-faces${e.group === 'guest' ? ' is-few' : ''}`}>
              {e.group !== 'guest' && faces.map(([f, label]) => (
                <FaceTile key={f} id={faceKeyOf(fit, f) + atTension(FACE_FELT(f))} at={atTension(FACE_FELT(f))} label={label} on={face === f} press={() => setFace(f)} over={setOverFace} />
              ))}
              {e.group === 'guest' && moods.map(([m, label]) => (
                <FaceTile key={label} id={faceKeyOf(fit, m ?? 'calm') + atTension(m && MOOD_FELT[m])} at={atTension(m && MOOD_FELT[m])} label={label} on={mood === m} press={() => setMood(m)} over={setOverFace} />
              ))}
            </div>
          </section>}
          {/* (looking it over: as it's made, clay, its normals' colours, its wiring; its normals drawn over any of them) */}
          <section className="char-sec">
            <h4>{tl(lang, '檢視', '表示', 'View')}<span>{overLook ?? nowLook}</span></h4>
            <div className="char-looks">
              {looks.map(([k, label]) => (
                <button key={k} type="button" className={`char-ball is-${k}${look === k ? ' is-on' : ''}`} aria-pressed={look === k} aria-label={label} title={label} onClick={() => setLook(k)}
                  onPointerEnter={() => setOverLook(label)} onPointerLeave={() => setOverLook(null)} onFocus={() => setOverLook(label)} onBlur={() => setOverLook(null)}>
                  {k === 'wire' ? <svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.4" /><path d="M1.6 14h24.8M3.6 7.4h20.8M3.6 20.6h20.8M14 1.6v24.8M14 1.6C5.6 8 5.6 20 14 26.4M14 1.6c8.4 6.4 8.4 18.4 0 24.8" /></svg> : <i />}</button>
              ))}
              <button type="button" className={`char-ball is-lines${normals ? ' is-on' : ''}`} aria-pressed={normals} aria-label={lines} title={lines} onClick={() => setNormals((v) => !v)}
                onPointerEnter={() => setOverLook(lines)} onPointerLeave={() => setOverLook(null)} onFocus={() => setOverLook(lines)} onBlur={() => setOverLook(null)}>
                <svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="6.5" /><path d="M14 5.5V1.5M14 26.5v-4M5.5 14h-4M26.5 14h-4M8 8 5.2 5.2M22.8 22.8 20 20M20 8l2.8-2.8M5.2 22.8 8 20" /></svg>
              </button>
              {/* (item 1799: the figure saved as a 3D model, posed as it is now, in its own materials: the look put back to them first) */}
              <button type="button" className="char-btn char-export" title={tl(lang, '把這個角色現在的姿勢存成 .glb，Blender 等 3D 軟體都能開', '今のポーズのまま .glb に保存します（Blender などで開けます）', 'Save this character, posed as it is now, as a .glb for Blender and other 3D programs')}
                onClick={() => { setLook('as'); window.setTimeout(() => { void exportFigure(`${name}${e.kind ? ` ${gid}` : ''}`, e.beast ? SHOP_SCALE : undefined) }, look === 'as' ? 0 : 120) }}><Glyph id="box" size={14} />{tl(lang, '匯出', '書き出し', 'Export')}</button>
            </div>
          </section>
        </div>
      </div>
    </section>
    <div className="char-view-grip" onPointerDown={dragH} title={tl(lang, '拖曳調整高度', 'ドラッグで高さを変える', 'Drag to resize')} />
    {editing && !tucked && <MotionEditor key={rig.key} lang={lang} rig={rig} close={() => setPage('face')} />}
    </div>,
    document.body,
  )
}
