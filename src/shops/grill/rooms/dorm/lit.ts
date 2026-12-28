// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What's lit under the pointer in the room upstairs. Nearly all of the room is one draw (rooms/dorm/build), what moves in it another: a thing
// pointed at is a copy of its own shapes laid over it, made the first time it's pointed at, in the room's own materials (no program made for it), glowing as everything else in the shop does
// (scene/interact/hoverGlow) and going with it as it's slid or swung; pressed, it swells a moment. What has no shape of its own (where a futon goes, the stair) has a soft rim round it instead.
import * as THREE from 'three'
import type { Cuts } from '@/game/staff/dormView'
import { OWN_X } from '@/game/staff/dormChores'
import { BALCONY, STAIR } from '@/game/staff/dormPlaces'
import type { ThingId } from '@/game/staff/dormThings'
import { toDorm } from '@/scene/props/floors'
import { glowLeave, glowOnly } from '@/scene/interact/hoverGlow'
import type { Room } from './build'
import { dockedVac } from './LooseThings'
import type { Piece } from './moving'

export type LitId = ThingId | 'pudding0' | 'pudding1' | 'pudding2' | 'stair' | 'tv' | 'console' | 'chest' | 'safe' | 'bath' | 'balcony' | 'rail'
/** what each is made of: the room's own pieces (build's `own`: Tg*), what moves (`moving`), the vacuum on its dock */
const OF: Readonly<Partial<Record<LitId, readonly string[]>>> = {
  lamp: ['DormLamp', 'MvLampPull'], window: ['MvSash0', 'MvSash1', 'MvShoji0', 'MvShoji1'], curtain: ['MvCurtainL', 'MvCurtainR'], closet: ['MvFusumaA', 'MvFusumaB'], kettle: ['TgKettle', 'MvKettle', 'MvKettleLid'],
  snacks: ['TgBasket', 'Sn0', 'Sn1', 'Sn2', 'Sn3', 'Sn4', 'Sn5', 'Sn6'], noodles: ['TgNoodles', 'Nd0', 'Nd1', 'Nd2', 'Nd3', 'Nd4', 'Nd5'], fridge: ['TgFridge', 'MvFridgeDoor'], pudding0: ['Pd0'], pudding1: ['Pd1'], pudding2: ['Pd2'], books: ['LifeShelf'],
  calendar: ['TgCalendar'], balcony: ['DormBalconyDoor'], clock: ['TgClock', 'MvClockH', 'MvClockM'], air: ['DormFan', 'MvFanHead', 'MvFanBlades', 'DormHeater'], hibachi: ['TgHibachi', 'MvTetsubin', 'MvTetsubinLid'],
  washer: ['TgWasher', 'MvWasherDoor', 'MvDrum'], tub: ['TgRemote', 'DormTubLid'], plant: ['TgPlant', 'TgPlantLeaves', 'TgPlantBloom', 'MvCan'], duty: ['TgDuty'], bin: ['RoomTrashCan', 'MvTrash'],
  radio: ['TgRadio', 'MvRadioDial'], ledger: ['DormLedgerOpen', 'DormLedgerShut'], desk: ['TgDeskLamp'], sink: ['TgSink', 'MvSinkKnob', 'Dc0', 'Dc1', 'Dc2', 'Cp0', 'Cp1', 'Cp2'],
  tv: ['TgTv'], console: ['LifeConsole'], chest: ['TgChest'], safe: ['DormSafe', 'DormSafeDoor', 'DormSafeDial', 'DormSafeHandle'], bath: ['DormBathDoor'],
}
/** how much of the glow (scene/interact/hoverGlow) a thing up here takes: the room's materials are lit a little from within already, and at the whole of it each of them was one flat yellow, the plant not
 * green nor the brazier wood; less again for one with something on it to be read, or as big as the curtain */
const GLOW_K = 0.4
const READ: Readonly<Partial<Record<LitId, number>>> = { calendar: 0.26, clock: 0.3, duty: 0.3, books: 0.34, curtain: 0.28, window: 0.3 }
/** a soft rim on the floor: where a futon goes, round the stair's opening, along the balcony's rails (middle, width, depth; the room's metres) */
const RIM: Readonly<Partial<Record<LitId, readonly [x: number, z: number, w: number, d: number]>>> = {
  bed0: [OWN_X[0], -2.44, 0.72, 1.36], bed1: [OWN_X[1], -2.44, 0.72, 1.36], bed2: [OWN_X[2], -2.44, 0.72, 1.36],
  rail: [(BALCONY.x0 + BALCONY.x1) / 2, 0, BALCONY.x1 - BALCONY.x0 - 0.04, BALCONY.z1 - BALCONY.z0 - 0.04],
  stair: [(STAIR.x0 + STAIR.x1) / 2, (STAIR.z0 + STAIR.z1) / 2, STAIR.x1 - STAIR.x0 + 0.14, STAIR.z1 - STAIR.z0 + 0.14],
}
/** pressed: it swells by this much for this long (ms) */
const POP = 0.045, POP_MS = 230

type One = { g: THREE.Group; parts: { m: THREE.Mesh; p: Piece | null }[]; mid: THREE.Vector3 }
export type Lit = {
  root: THREE.Group
  /** pointed at, or left */
  point: (id: LitId, on: boolean) => void
  /** clicked */
  press: (id: LitId) => void
  /** which it is just now */
  at: () => LitId | null
  /** (each frame, after the room's things are as they are now) going with what it's a copy of */
  follow: (away: Readonly<Cuts>) => void
  dispose: () => void
}

/** the rim's picture: a rounded band, bright at its edge and gone toward the middle, a breath of light over the rest */
function rimTexture() {
  const c = document.createElement('canvas')
  c.width = 96; c.height = 176
  const g = c.getContext('2d')!
  g.fillStyle = 'rgb(20,13,7)'
  g.beginPath(); g.roundRect(8, 8, 80, 160, 12); g.fill()
  g.strokeStyle = '#ffffff'
  for (const [w, a] of [[13, 0.1], [8, 0.2], [3.5, 0.75]] as const) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.roundRect(9, 9, 78, 158, 11); g.stroke() }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** the room's own, while it's gone up to (rooms/dorm/RoomThings makes it) */
export const LITS = { now: null as Lit | null }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __lits: LITS })

export function makeLit(room: Room): Lit {
  const root = new THREE.Group(), made = new Map<LitId, One>(), over = new Map<THREE.Material, THREE.Material>(), box = new THREE.Box3(), one_ = new THREE.Box3()
  root.name = 'dorm-lit'
  let up: LitId | null = null, rim: THREE.MeshBasicMaterial | null = null, pressed = -1e9
  /** a room's material, laid over itself */
  const laid = (m: THREE.Material) => {
    let o = over.get(m)
    if (!o) {
      o = m.clone()
      o.onBeforeCompile = m.onBeforeCompile; o.customProgramCacheKey = m.customProgramCacheKey
      o.polygonOffset = true; o.polygonOffsetFactor = -1; o.polygonOffsetUnits = -4
      over.set(m, o)
    }
    return o
  }
  const make = (id: LitId): One => {
    const g = new THREE.Group(), one: One = { g, parts: [], mid: new THREE.Vector3() }
    g.name = `dorm-lit-${id}`
    g.userData.glowK = READ[id] ?? GLOW_K
    box.makeEmpty()
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, p: Piece | null, at: THREE.Matrix4 | null) => {
      const m = new THREE.Mesh(geo, laid(mat))
      m.matrixAutoUpdate = false
      if (at) m.matrix.copy(at)
      m.receiveShadow = true
      m.raycast = () => {}
      if (!geo.boundingBox) geo.computeBoundingBox()
      box.union(one_.copy(geo.boundingBox!).applyMatrix4(m.matrix))
      g.add(m); one.parts.push({ m, p })
    }
    if (id === 'vacuum') for (const { geo, at } of dockedVac(room.life)) put(geo, room.lifeMat, null, at)
    for (const n of id.startsWith('own') ? [...room.moving.pieces.keys()].filter((k) => k.startsWith('Nk') && k.endsWith(id.slice(3))) : OF[id] ?? []) {
      const p = room.moving.get(n)
      if (p) for (const s of p.shapes) put(s.geo, s.mat, p, p.matrix)
      else for (const s of room.own.get(n) ?? []) put(s.geo, s.mat, null, null)
    }
    const r = RIM[id]
    if (r) {
      rim ??= new THREE.MeshBasicMaterial({ map: rimTexture(), color: '#ffb45e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r[2], r[3]).rotateX(-Math.PI / 2).translate(r[0], 0.061, r[1]), rim)
      m.raycast = () => {}; m.renderOrder = 2
      box.expandByObject(m)
      g.add(m)
    }
    if (!box.isEmpty()) box.getCenter(one.mid)
    g.visible = false
    root.add(g)
    toDorm(g)
    made.set(id, one)
    return one
  }
  const off = (id: LitId) => { const o = made.get(id); if (o) { glowLeave(o.g); o.g.visible = false; o.g.scale.setScalar(1); o.g.position.set(0, 0, 0) } if (up === id) up = null }
  return {
    root,
    point(id, on) {
      if (!on) { off(id); return }
      if (up && up !== id) off(up)
      const o = made.get(id) ?? make(id)
      up = id; pressed = -1e9
      o.g.visible = true
      glowOnly(o.g)
    },
    press(id) { if (up === id) pressed = performance.now() },
    at: () => up,
    follow(away) {
      const o = up ? made.get(up) : null
      if (!o) return
      for (const { m, p } of o.parts) {
        if (!p) continue
        const on = p.on && !(p.wall && away[p.wall as keyof Cuts]) && p.like?.visible !== false
        if (m.visible !== on) m.visible = on
        if (on && !m.matrix.equals(p.matrix)) { m.matrix.copy(p.matrix); m.matrixWorldNeedsUpdate = true }
      }
      const k = (performance.now() - pressed) / POP_MS, s = k < 1 ? 1 + POP * Math.sin(Math.PI * Math.sqrt(k)) : 1
      if (o.g.scale.x !== s) { o.g.scale.setScalar(s); o.g.position.copy(o.mid).multiplyScalar(1 - s) }
    },
    dispose() {
      for (const o of made.values()) { glowLeave(o.g); for (const c of o.g.children) if ((c as THREE.Mesh).material === rim) (c as THREE.Mesh).geometry.dispose() }
      for (const m of over.values()) m.dispose()
      rim?.map?.dispose(); rim?.dispose()
      made.clear(); over.clear(); root.clear()
    },
  }
}
