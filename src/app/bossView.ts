// (item 1950, the owner's 「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」) The owner's view, from behind him: the 3D's half of game/staff/bossCam. Each
// frame it's told where the camera's been turned by hand (the orbit controls turn it as in any view; how far is read off them), finds him (his own
// figure, the one out on the floor's jobs in his stead, or the one upstairs), and stands the camera: behind him in the shop, clear of its walls and
// furniture (shops/grill/staff/bossCamWalls); up before the staff's door as he takes the stair behind it, looking up it after him; in the room
// upstairs from its open front, the change between the two a dissolve (the picture as it was, over the next, going), no black and no jump; out at
// the shop's front, from the street, by a dissolve too. Pushed in by the wheel past its nearest, it's his own eyes, as it was (item 771); let out
// again, behind him.

import * as THREE from 'three'
import { addAfterEffect } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  CAM, CAM_OUT, CAM_UP, STAIR_SHOT, downOf, easeTo, glide, inHead, lookTo, mixPose, newBossCam, newFrontSide, newPivot, newPose, newUpCam, pushBossCam, putBehind, putPivot, reachBossCam, reachUpCam, shortWay,
  stairShare, standOff, stepBossCam, stepFront, stepPivot, turnBossCam, turnUpCam, type CamBox, type CamPose, type CamSubject,
} from '@/game/staff/bossCam'
import { CAM_ROOM, bossCamBoxes, doorAt, doorShut, intoRoom, outOfRoom, streetBoxes } from '@/shops/grill/staff/bossCamWalls'
import { staffDoorOf, stairInWorld, worldInStair } from '@/shops/grill/staff/stairTrip'
import { setTip } from '@/scene/interact/hoverTip'
import { FOLLOW_STAND_IN, OWNER_UPSTAIRS, OWNER_VIEW } from '@/scene/kit/viewNow'
import { GLIDE, endGlide, newGlide, pushGlide, stepGlide, stopGlide } from '@/scene/interact/zoomGlide'
import { drawFloor } from '@/app/sceneParts'
import { WIDE_FOV } from '@/app/camera'

/** the lens from behind him, and upstairs (degrees up and down) */
const LENS = 48, LENS_UP = 42
/** how long it takes to come behind him as the view's chosen, into his eyes or out of them (and as much again as it's to turn right round for it),
 * for one floor's picture to go into the other's (s) */
const COME_S = 0.95, EYES_S = 0.45, TURN_S = 0.4, GO_S = 0.45
/** his neck, stood (over his feet, the world's); his head's this high as he stands, this as he lies */
const NECK = 1.41, UP_AT = 0.75, DOWN_AT = 0.35
/** the lowest the camera's let down in the shop: over the counters' tops */
const LEAST = 0.32
/** the farthest he's gone in a second on foot (the world's, the game at its quickest); more's no walk */
const QUICKEST = 12
/** which of his trips have him in the room upstairs, and going up to it */
const UPSTAIRS = new Set(['safing', 'visiting', 'bathing', 'upstairs']), GOING_UP = new Set(['safeUp', 'visitUp', 'bathUp', 'up'])

const P = new THREE.Vector3(), R = new THREE.Vector3(), H = new THREE.Vector3(), Q = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Vector3(), OFF = new THREE.Vector3()
const clamp = THREE.MathUtils.clamp

/** what a frame of it's given */
export interface BossViewFrame {
  /** (s) the real clock's */
  dt: number
  camera: THREE.PerspectiveCamera
  controls: OrbitControlsImpl
  gl: THREE.WebGLRenderer
  scene: THREE.Scene
  raycaster: THREE.Raycaster
  /** someone who's asked for less motion: it's there at once */
  still: boolean
}

/** the picture as it was, held over the 3D for a moment and let go: into another place without a flight to it */
class Dissolve {
  private el: HTMLCanvasElement | null = null
  private timer = 0
  /** the picture of the frame about to be drawn, taken as it's drawn (`then`) */
  take(gl: THREE.WebGLRenderer, then: () => void) {
    this.drop()
    const off = addAfterEffect(() => {
      off()
      const src = gl.domElement, el = document.createElement('canvas')
      el.width = src.width; el.height = src.height
      el.setAttribute('aria-hidden', 'true')
      el.dataset.goes = 'boss-view'
      Object.assign(el.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', transition: `opacity ${GO_S}s ease-in-out` })
      el.getContext('2d')?.drawImage(src, 0, 0)
      src.parentElement?.appendChild(el)
      this.el = el
      then()
    })
  }
  /** let go, once the next picture's under it */
  go() {
    const el = this.el
    if (!el) return
    const off = addAfterEffect(() => { off(); el.style.opacity = '0' })
    this.timer = window.setTimeout(() => this.drop(), GO_S * 1000 + 250)
  }
  drop() {
    window.clearTimeout(this.timer)
    if (this.el) { this.el.remove(); this.el.width = this.el.height = 0; this.el = null }
  }
}

export class BossView {
  /** the camera's his: the scene's own moves of it (its lens, a flight, the free view's middle) leave it be */
  on = false
  /** which floor's drawn */
  private floor: 'shop' | 'up' = 'shop'
  /** he's out at the front: seen from the street. How far down that's looked at from while it isn't, and inside while it is (the player's own to each) */
  private front = false
  private side = newFrontSide()
  private otherDown: number = CAM_OUT.down
  private cam = newBossCam()
  private upCam = newUpCam()
  private pivot = newPivot()
  private boxes: CamBox[] = []
  private wheelGo = newGlide()
  private wheelAt = 0
  /** just come to: stood behind him at once, not eased there */
  private fresh = true
  /** where he was last frame (the room's frame), and how he goes (the world a second) */
  private at = new THREE.Vector3()
  private v = { x: 0, z: 0, on: null as THREE.Object3D | null }
  /** the middle of his head as he stands (the middle of him, lying down): the world's */
  private head = new THREE.Vector3()
  /** how far into the stair's look it is */
  private share = 0
  /** the camera as it's to be, before the coming to it, and as it is; where it came from, how long ago */
  private live = newPose()
  private out = newPose()
  private from = newPose()
  private came = 0
  private known = false
  /** into his eyes: how far, how long it takes, whether that's where it's going */
  private eyes = { k: 0, s: EYES_S, on: false }
  /** (which of the two the page has it as: the keys' line on the screen, styles/stage-controls) */
  private said = false
  /** the camera off what it goes round, as last put: what the controls have turned it since is the player's hand */
  private off = new THREE.Vector3()
  private placed = false
  /** upstairs: what it goes round, and how quickly that's moving */
  private upAt = new THREE.Vector3()
  private upV = new THREE.Vector3()
  /** a change of floor under way: the picture's being taken, then this */
  private cut: { go: () => void; taken: boolean } | null = null
  private veil = new Dissolve()
  /** the room upstairs asked for; in, and drawn once out of sight; how long it's not been wanted */
  private asked = false
  private dormIn = false
  private spare = 0
  /** the picture's middle, across (the camera's own offset, px): his while the view's on, the stage's again after */
  private shift: number | null = null
  private found = new Map<string, THREE.Object3D>()
  private soughtAt = new Map<string, number>()
  private heads = new WeakMap<THREE.Object3D, THREE.Object3D | null>()

  /** (the scene's: the room upstairs to be put in, or let go of) */
  private askDorm: (on: boolean) => void
  constructor(askDorm: (on: boolean) => void) {
    this.askDorm = askDorm
  }

  /** the room upstairs is in, everything in it drawn once */
  dormDrawn() { if (this.asked) this.dormIn = true }

  /** the wheel turned (px, less than 0 in) */
  wheel(px: number) {
    if (!this.on) return
    this.wheelAt = performance.now()
    if (this.floor === 'shop' && this.share < 0.02 && pushBossCam(this.cam, px)) { stopGlide(this.wheelGo); return }
    pushGlide(this.wheelGo, px)
  }

  /** a frame of the owner's view; `eyes`, where his own look from and at */
  step(a: BossViewFrame, eyes: { pos: THREE.Vector3; target: THREE.Vector3 }) {
    if (!this.on) this.enter(a)
    const { dt } = a
    if (performance.now() - this.wheelAt > 600) this.cam.push = 0
    if (this.cut) {
      // (the picture's being taken: as it was, a frame more)
      if (!this.cut.taken) { this.put(a, this.out); return }
      const go = this.cut.go
      this.cut = null
      go()
      this.veil.go()
    }
    this.hand(a)
    const phase = OWNER_VIEW.phase, up = UPSTAIRS.has(phase)
    // ---- the room upstairs had in as he takes the stair, let go once he's well down again
    if (up || (OWNER_VIEW.stair === 'up' && GOING_UP.has(phase) && this.share > 0.9)) { this.spare = 0; this.dorm(true) }
    else if (this.asked && this.floor === 'shop' && (this.spare += dt) > 3) this.dorm(false)
    const upFig = up && this.dormIn ? this.upstairsFigure(a.scene) : null
    const own = up ? null : this.shopFigure(a.scene)
    // ---- the other floor
    if (this.floor === 'shop' ? upFig !== null : own !== null) {
      const to = this.floor === 'shop' ? 'up' as const : 'shop' as const
      this.change(a, () => { this.floor = to; this.fresh = true; drawFloor(to === 'up', a.camera, a.raycaster, a.scene) })
      if (this.cut) { this.put(a, this.out); return }
    }
    // ---- out at the front, and in again
    if (this.floor === 'shop' && own) {
      own.getWorldPosition(P)
      const front = stepFront(this.side, intoRoom(P, R).x, doorAt(), dt)
      if (front !== this.front) {
        const go = () => { this.goFront(front); this.fresh = true }
        // (through his own eyes there's nothing to go into: he walks out of the door)
        if (this.fresh || this.eyes.k >= 1) go()
        else this.change(a, go)
        if (this.cut) { this.put(a, this.out); return }
      }
    }
    // ---- where it's to be
    if (this.floor === 'up') { if (upFig) this.inRoom(upFig, a.scene, dt); this.eyes.on = false }
    else if (own) this.behind(own, a.scene, dt)
    // (neither to be seen, changing behind the staff's door or the room not in yet: as it was)
    if (!this.known) { this.out = { ...this.from }; this.put(a, this.out); return }
    // ---- his own eyes
    const E = this.eyes
    if (E.on || E.k > 0) {
      lookTo(Object.assign(EYES, { x: eyes.pos.x, y: eyes.pos.y, z: eyes.pos.z, fov: WIDE_FOV }), eyes.target.x, eyes.target.y, eyes.target.z)
      E.k = a.still ? (E.on ? 1 : 0) : clamp(E.k + (E.on ? dt : -dt) / E.s, 0, 1)
    }
    const k = easeTo(E.k, 1)
    if (k >= 1) Object.assign(this.out, EYES)
    else mixPose(this.live, k > 0 ? EYES : this.live, k, this.out)
    // ---- come from where the view before stood
    if (this.came < COME_S && !a.still) {
      this.came += dt
      const c = easeTo(this.came, COME_S)
      if (c < 1) mixPose(this.from, this.out, c, this.out)
    }
    OWNER_VIEW.eyes = k > 0.55
    OWNER_VIEW.off = this.floor === 'shop' && !OWNER_VIEW.eyes ? Math.hypot(this.out.x - this.head.x, this.out.y - this.head.y, this.out.z - this.head.z) : 0
    OWNER_VIEW.near = OWNER_VIEW.off > 0 && inHead(OWNER_VIEW.off)
    OWNER_VIEW.yaw = this.live.yaw
    // (into his eyes, the pointer where it was: his own name's no longer under it)
    if (OWNER_VIEW.eyes !== this.said) { this.said = OWNER_VIEW.eyes; document.documentElement.dataset.bossEyes = this.said ? 'on' : 'off'; if (this.said) setTip(null) }
    this.put(a, this.out)
  }

  /** another view chosen, or developer mode: let go of. True while it's still its picture (upstairs: taken first, to go into the shop's); `upstairs`,
   * that view's the room upstairs itself; `arrive`: the camera's to be put straight where the next view stands */
  leave(a: BossViewFrame, upstairs: boolean, arrive: () => void): boolean {
    if (!this.on) {
      if (this.asked && (this.spare += a.dt) > 1) this.dorm(false)
      return false
    }
    if (this.floor === 'up' && !upstairs) {
      const done = () => { drawFloor(false, a.camera, a.raycaster, a.scene); this.end(a.controls); arrive() }
      if (a.still) { done(); return false }
      if (!this.cut) this.change(a, done)
      else this.cut.go = done
      if (this.cut && !this.cut.taken) { this.put(a, this.out); return true }
      this.cut = null
      done()
      this.veil.go()
      return false
    }
    // (left in the very frame the picture's been taken, before it was let go: let go of here, or it'd stay over the screen)
    if (this.cut) { this.cut = null; this.veil.go() }
    this.end(a.controls)
    return false
  }

  /** the picture's middle, across, on him: in the middle of what's seen (`seen`, -1 to 1: the stage's beside the menu, the window's with it folded
   * away); as the other views have it once this one's left (`stage`: the camera's offset for them, px). Every frame, in any view */
  middle(camera: THREE.PerspectiveCamera, w: number, h: number, stage: readonly [number, number] | null, seen: number, dt: number, still: boolean) {
    if (!stage || w <= 0 || (!this.on && this.shift === null)) return
    const to = this.on ? (-seen * w) / 2 : stage[0], view = camera.view
    this.shift ??= view?.enabled ? view.offsetX : stage[0]
    this.shift += (to - this.shift) * (still ? 1 : 1 - Math.exp(-7 * dt))
    if (Math.abs(this.shift - to) < 0.2) this.shift = to
    if (!view || view.offsetX !== this.shift || view.offsetY !== stage[1] || view.fullWidth !== w || view.fullHeight !== h) camera.setViewOffset(w, h, this.shift, stage[1], w, h)
    if (!this.on && this.shift === to) this.shift = null
  }

  /** the camera on the street's side of the front, or back behind him in the shop: each looked at as far down as the player last had it */
  private goFront(front: boolean) {
    if (front === this.front) return
    this.front = front
    this.boxes = front ? streetBoxes() : bossCamBoxes()
    const down = this.cam.down
    this.cam.down = this.otherDown
    this.otherDown = down
  }
  private enter(a: BossViewFrame) {
    const { camera, controls: c } = a
    // (dev: the one the scene has, for the probes: React makes it twice over there, and lets one go)
    if (import.meta.env.DEV) Object.assign(window, { __bossView: this })
    this.on = true
    this.floor = 'shop'
    this.boxes = bossCamBoxes()
    this.side = newFrontSide()
    this.fresh = true
    this.known = false
    this.placed = false
    this.share = 0
    this.cut = null
    this.v.on = null
    this.eyes.k = 0
    this.eyes.on = false
    this.cam.first = false
    this.upCam.yaw = CAM_UP.front
    stopGlide(this.wheelGo)
    camera.getWorldDirection(F)
    Object.assign(this.from, { x: camera.position.x, y: camera.position.y, z: camera.position.z, fov: camera.fov })
    lookTo(this.from, camera.position.x + F.x, camera.position.y + F.y, camera.position.z + F.z)
    this.from.dist = Math.max(0.5, camera.position.distanceTo(c.target))
    this.came = 0
    // (his to be turned any way; slid, no: it's about him)
    c.enablePan = false
    c.minPolarAngle = 0.02
    c.maxPolarAngle = Math.PI - 0.02
    c.minAzimuthAngle = -Infinity
    c.maxAzimuthAngle = Infinity
  }
  /** the controls as they are in every other view */
  private end(c: OrbitControlsImpl) {
    this.on = false
    this.floor = 'shop'
    this.goFront(false)
    this.spare = 0
    OWNER_VIEW.eyes = OWNER_VIEW.near = false
    OWNER_VIEW.off = 0
    this.said = false
    delete document.documentElement.dataset.bossEyes
    c.enablePan = true
    c.minPolarAngle = 0
    c.maxPolarAngle = Math.PI * 0.45
  }
  /** (each frame, after the scene's own bounds are set on them) the controls let the camera stand as near him as it has to */
  bounds(c: OrbitControlsImpl) {
    c.minDistance = 0.01
    c.maxDistance = 200
  }

  private dorm(on: boolean) {
    if (this.asked === on) return
    this.asked = on
    if (!on) this.dormIn = false
    this.askDorm(on)
  }
  /** to somewhere there's no way to go to in the picture: `go`, there at once, the picture as it was over it, going (if it's still on its way from
   * the view before, it's come: it'd be flown to in the other place) */
  private change(a: BossViewFrame, go: () => void) {
    if (a.still) { go(); return }
    const cut: { go: () => void; taken: boolean } = { go: () => { go(); this.came = COME_S }, taken: false }
    this.cut = cut
    this.veil.take(a.gl, () => { cut.taken = true })
  }

  /** what the player's hand has done to the camera since it was put: the controls have turned it round what it looks at (a drag, its easing to a
   * stop after), or two fingers brought it nearer */
  private hand(a: BossViewFrame) {
    const { camera, controls: c, dt } = a
    if (this.wheelGo.on) {
      const up = this.floor === 'up', near = up ? CAM_UP.near : CAM.near, far = up ? CAM_UP.far : CAM.far, was = up ? this.upCam.want : this.cam.want
      const to = (a.still ? endGlide : stepGlide)(this.wheelGo, was, near, far, dt)
      if (up) reachUpCam(this.upCam, to)
      else reachBossCam(this.cam, to)
    }
    if (!this.placed) return
    OFF.subVectors(camera.position, c.target)
    const r = OFF.length(), was = this.off.length()
    if (r < 1e-6 || was < 1e-6) return
    const yaw = shortWay(Math.atan2(OFF.x, OFF.z) - Math.atan2(this.off.x, this.off.z))
    const down = Math.asin(clamp(OFF.y / r, -1, 1)) - Math.asin(clamp(this.off.y / was, -1, 1))
    const nearer = Math.log(r / was)
    if (Math.abs(nearer) > 1e-4) this.wheel((nearer * 100) / GLIDE.notch)
    if (Math.abs(yaw) < 1e-5 && Math.abs(down) < 1e-5) return
    if (this.floor === 'up') turnUpCam(this.upCam, yaw, down)
    // (up the stair it looks after him, his own eyes look where he does: not by hand)
    else if (!this.eyes.on && this.share < 0.98) turnBossCam(this.cam, yaw * (1 - this.share), down * (1 - this.share))
  }

  /** `name` in the scene, kept once found, looked for again only once it's gone from it */
  private named(scene: THREE.Scene, name: string) {
    const o = this.found.get(name)
    if (o) {
      let q: THREE.Object3D | null = o
      while (q && q !== scene) q = q.parent
      if (q) return o
      this.found.delete(name)
    }
    const now = performance.now()
    if (now - (this.soughtAt.get(name) ?? -1e9) < 250) return null
    this.soughtAt.set(name, now)
    const got = scene.getObjectByName(name)
    if (got) this.found.set(name, got)
    return got ?? null
  }
  private shown(o: THREE.Object3D | null) {
    for (let q = o; q; q = q.parent) if (!q.visible) return false
    return o !== null
  }
  /** the figure of him in the shop that's seen: one out on the floor's jobs in his stead, else his own */
  private shopFigure(scene: THREE.Scene) {
    const by = FOLLOW_STAND_IN.obj
    if (by?.parent && this.shown(by)) return by
    const own = this.named(scene, 'BossFollow')
    return this.shown(own) ? own : null
  }
  private upstairsFigure(scene: THREE.Scene) {
    for (const n of OWNER_UPSTAIRS) { const o = this.named(scene, n); if (this.shown(o)) return o }
    return null
  }
  /** what of him to go round: his neck, stood; the middle of him, lying down (`P`, his feet; into `H`). How much he's lying (0 to 1) */
  private middleOf(who: THREE.Object3D) {
    let head = this.heads.get(who)
    if (head === undefined || (head && !head.parent)) { head = who.getObjectByName('BossHeadBone') ?? null; this.heads.set(who, head) }
    H.set(P.x, P.y + NECK, P.z)
    if (!head) return 0
    head.getWorldPosition(Q)
    const lies = 1 - easeTo(Q.y - P.y - DOWN_AT, UP_AT - DOWN_AT)
    if (lies > 0) H.lerp(Q.add(P).multiplyScalar(0.5).setY(Q.y + 0.28), lies)
    return lies
  }

  /** behind him in the shop; up at the staff's door as he takes the stair */
  private behind(who: THREE.Object3D, scene: THREE.Scene, dt: number) {
    who.updateWorldMatrix(true, false)
    who.getWorldPosition(P)
    const m = who.matrixWorld.elements, face = shortWay(Math.atan2(m[8], m[10]) - CAM_ROOM.turn), lies = this.middleOf(who)
    this.head.copy(H)
    intoRoom(P, R)
    // (how he goes: from where he was last frame; another figure of him, or put down somewhere else, is no walk)
    let vx = 0, vz = 0
    if (dt > 0 && this.v.on === who && !this.fresh) {
      vx = (R.x - this.at.x) / dt; vz = (R.z - this.at.z) / dt
      if (Math.hypot(vx, vz) > QUICKEST) vx = vz = 0
    }
    this.at.copy(R)
    this.v.on = who
    const k = this.fresh ? 1 : 1 - Math.exp(-12 * dt)
    this.v.x += (vx - this.v.x) * k; this.v.z += (vz - this.v.z) * k
    const speed = Math.hypot(this.v.x, this.v.z)
    // (on the stair behind the staff's door: how far in; the camera goes round no further on than before the doorway, and no higher)
    const door = staffDoorOf(scene)
    let share = 0
    intoRoom(H, R)
    if (door) {
      worldInStair(door, P, Q)
      share = Q.z > STAIR_SHOT.from && (Q.z > 0.3 || Math.abs(Q.x) < 0.6) ? stairShare(Q.z) : 0
      if (share > 0) {
        stairInWorld(door, 0, 0, Math.min(Q.z, -0.28), S)
        const most = S.y + NECK
        if (R.y > most) R.y = most
        R.z = Math.max(R.z, intoRoom(S, F).z)
      }
    }
    this.share = share
    const cam = this.cam
    if (this.fresh) putPivot(this.pivot, R.x, R.y, R.z)
    else stepPivot(this.pivot, R.x, R.y, R.z, speed, dt)
    doorShut(this.pivot.x)
    // (out at the front "behind him" is the street's side of him, whichever way he faces; come in by its door, to begin with, the shop's side)
    const inward = this.fresh && !this.front && this.at.x > doorAt() - CAM_OUT.near
    const s: CamSubject = { x: this.pivot.x, y: this.pivot.y, z: this.pivot.z, face: this.front ? CAM_OUT.yaw : inward ? CAM_OUT.back : face, speed, keys: OWNER_VIEW.keys, hold: share > 0.02 || lies > 0.4, vx: this.v.x, vz: this.v.z, least: LEAST }
    if (this.fresh) {
      const first = cam.first
      putBehind(cam, s, this.boxes)
      cam.first = first
      if (inward) cam.idle = 0
      this.fresh = false
    } else stepBossCam(cam, s, this.boxes, dt)
    // (at the stair's look it's turned in at the door, for when he comes back down out of it)
    if (share > 0.98) { cam.yaw = Math.PI; cam.down = CAM.down }
    const E = this.eyes, wants = cam.first && share < 0.02
    if (wants !== E.on) {
      // (out of his eyes: behind him, not where it was before)
      if (!wants && share < 0.02) { const to = cam.want; putBehind(cam, s, this.boxes); cam.want = to }
      E.on = wants
      E.s = EYES_S + (TURN_S * Math.abs(shortWay(face - cam.yaw))) / Math.PI
    }
    if (E.k >= 1) { cam.yaw = shortWay(face); cam.idle = 99 }
    // ---- the camera, out in the world
    standOff(cam, OFF)
    outOfRoom(this.pivot.x + OFF.x, this.pivot.y + OFF.y, this.pivot.z + OFF.z, F)
    const L = this.live
    L.x = F.x; L.y = F.y; L.z = F.z
    L.yaw = shortWay(cam.yaw + CAM_ROOM.turn); L.down = downOf(cam); L.dist = cam.arm; L.fov = LENS
    if (share > 0 && door) {
      stairInWorld(door, 0, STAIR_SHOT.y, STAIR_SHOT.z, S)
      L.x += (S.x - L.x) * share; L.y += (S.y - L.y) * share; L.z += (S.z - L.z) * share
      // (after him, up it; as he turns off at its top, no further round than the opening)
      worldInStair(door, P, Q)
      stairInWorld(door, clamp(Q.x, -0.35, 0.35), Q.y + 0.55, Q.z, S)
      outOfRoom(this.pivot.x, this.pivot.y, this.pivot.z, F)
      lookTo(L, F.x + (S.x - F.x) * share, F.y + (S.y - F.y) * share, F.z + (S.z - F.z) * share)
    }
    this.known = true
  }

  /** in the room upstairs, looked into from its open front */
  private inRoom(who: THREE.Object3D, scene: THREE.Scene, dt: number) {
    who.getWorldPosition(P)
    this.middleOf(who)
    const room = this.named(scene, 'look-dorm'), at = this.upAt, v = this.upV
    if (room) {
      room.getWorldPosition(S)
      // (in the bath, behind the room's back wall: at its door)
      H.set(clamp(H.x, S.x - 3.2, S.x + 3.2), H.y, clamp(H.z, S.z - 2.2, S.z + 2.6))
      H.set(H.x + (S.x - H.x) * CAM_UP.middle, H.y, H.z + (S.z - H.z) * CAM_UP.middle)
    }
    if (this.fresh) { at.copy(H); v.set(0, 0, 0); this.fresh = false }
    else for (const a of ['x', 'y', 'z'] as const) {
      const g = glide(at[a], v[a], H[a], 0.5, 9, dt)
      at[a] = g.v; v[a] = g.to
    }
    this.share = 0
    this.v.on = null
    const u = this.upCam, L = this.live, c = Math.cos(u.down) * u.want
    L.x = at.x - Math.sin(u.yaw) * c; L.y = at.y + Math.sin(u.down) * u.want; L.z = at.z - Math.cos(u.yaw) * c
    L.yaw = u.yaw; L.down = u.down; L.dist = u.want; L.fov = LENS_UP
    this.known = true
  }

  /** the camera put there, the controls turning round what it looks at */
  private put(a: BossViewFrame, p: CamPose) {
    const { camera, controls: c } = a, flat = Math.cos(p.down)
    camera.position.set(p.x, p.y, p.z)
    c.target.set(p.x + Math.sin(p.yaw) * flat * p.dist, p.y - Math.sin(p.down) * p.dist, p.z + Math.cos(p.yaw) * flat * p.dist)
    camera.lookAt(c.target)
    this.off.subVectors(camera.position, c.target)
    this.placed = true
    if (Math.abs(camera.fov - p.fov) > 1e-3) { camera.fov = p.fov; camera.updateProjectionMatrix() }
  }
}
/** through his own eyes, this frame */
const EYES = newPose()
