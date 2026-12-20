// What the front door's security camera sees (item 1395: the stock room's wall TV, storeTv.tsx): the shop's front drawn once more, from its lens, into
// a small picture; and the words laid over it, a picture of their own.
// - Not one new program for the shop: its materials drawn into a picture of one's own ask for other programs than the page's (three's output there is
//   linear), a hundred of them made as the set's first looked at (the washroom's mirror's thirteen stopped the picture 1.7 s, item 1386). This one's
//   given as the kind drawn just as the page is (three's own name for it, isXRRenderTarget: a headset's), its colours the page's, kept as they're
//   written (RGBA8); its lights the same, so the same programs, every one. The street's one of its own (it's in a scene with no lights), made with the
//   first picture: storeTv has that drawn as the page's warming's done, not as the set's first looked at.
// - Not the shadows again (their maps as they are), nor where everything stands (as the last frame had it).
// - Not the whole shop: the lens looks at the doorway, and behind the front wall lies all the rest of it, hidden, some 350 of 490 draws. Its far plane's
//   laid along the wall, as far in as the floor's seen through the open door (farPlane): what's past it is out of the view, for three's own culling as
//   for the GPU; with the door shut the inside's only dimly seen through its frosted glass, its small things left out; and of what's left, only what
//   leaves a dot in the picture's drawn (scene/render/seenOnly).
// - Past the earth round the shop there's nothing in the game (the page's own backdrop): here the street's there, its gutter, the road with its white
//   line and the wall across it, for the camera only, and the sky's colour over it.
import * as THREE from 'three'
import { DOOR_EYE } from '@/shops/grill/guestbar/doorEye'
import { DOOR_OPEN } from '@/shops/grill/guestbar/shopFront'
import { GROUND_WET } from '@/shops/grill/guestbar/ground'
import { EARTH_Y } from '@/shops/grill/guestbar/fixedSizes'
import { seenOnly } from '@/scene/render/seenOnly'
import type { Sky } from '@/game/world/clock'
import type { WatchWords } from '@/game/world/doorWatch'
import { skyNow } from './ambient'

/** the picture's size: a small camera's, its smaller copies (mipmaps) for the set seen from far */
export const PIC_W = 512, PIC_H = 288
/** the lens: a wide one (its picture's height's angle, degrees; the set bows it, storeTv's BOW); how near and how far down the street it sees (m) */
const LENS = { fov: 84, near: 0.06, far: 80 }

// ---- in the doorway's frame (look-door: x along the front, z out to the street, y up)
/** how far in it sees: as far as the floor's seen through the open door, over its sill and under its lintel; the line between what's inside and the
 * front, in from the leaves (0.386) and out from the noren (0.27); and the doorway there, both leaves, under the lattice over them */
const DEEP = -2, INSIDE = 0.345, WAY = { x: [-0.74, 0.46], y: [-0.06, 1.36] } as const
/** what's smaller in the picture than this (dots across) isn't drawn: the front's, and the inside's with the door open and shut */
const LEAST = { front: 8, open: 10, shut: 44 }
/** the street, a kerb's height under the earth's top: the gutter's concrete slabs along the earth's edge (z 1.80), the road, its white line, and the
 * wall along its other side; how bright each is in the sky's light, by day and by night (nothing else lights it, it's not in the shop) */
const STREET = { y: EARTH_Y - 0.05, x: [-34, 10], back: -12, gutter: [1.83, 2.08], slab: 0.62, line: [2.52, 2.59], wall: 5.2, top: 0.72 } as const
const SHADE = { road: 0.2, slab: [0.42, 0.47], line: 0.95, wall: [0.3, 0.42] } as const
const TINT: Record<Sky, { road: THREE.Color; sky: THREE.Color }> = {
  dawn: { road: new THREE.Color('#a39ca8'), sky: new THREE.Color('#a9a3ba') },
  day: { road: new THREE.Color('#dcd8d0'), sky: new THREE.Color('#b4c6d2') },
  dusk: { road: new THREE.Color('#93838c'), sky: new THREE.Color('#7d6c88') },
  night: { road: new THREE.Color('#3f414e'), sky: new THREE.Color('#10131d') },
}
/** (as dark as it goes wet) */
const WET = 0.35
const street = (() => {
  const p: number[] = [], c: number[] = []
  const quad = (a: number[], b: number[], d: number[], e: number[], v0: number, v1 = v0) => {
    for (const [q, v] of [[a, v0], [b, v0], [d, v1], [a, v0], [d, v1], [e, v1]] as const) { p.push(...q); c.push(v, v, v) }
  }
  /** a strip along the street, from z0 out to z1 */
  const lay = (x0: number, x1: number, z0: number, z1: number, v: number) => quad([x0, STREET.y, z1], [x1, STREET.y, z1], [x1, STREET.y, z0], [x0, STREET.y, z0], v)
  const [x0, x1] = STREET.x, [g0, g1] = STREET.gutter, [l0, l1] = STREET.line
  lay(x0, x1, STREET.back, g0, SHADE.road)
  for (let x = x0, i = 0; x < x1; x += STREET.slab, i++) lay(x, Math.min(x1, x + STREET.slab), g0, g1, SHADE.slab[i % 2])
  lay(x0, x1, g1, l0, SHADE.road)
  lay(x0, x1, l0, l1, SHADE.line)
  lay(x0, x1, l1, STREET.wall, SHADE.road)
  quad([x1, STREET.y, STREET.wall], [x0, STREET.y, STREET.wall], [x0, STREET.top, STREET.wall], [x1, STREET.top, STREET.wall], SHADE.wall[0], SHADE.wall[1])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }))
  mesh.material.name = 'DoorPictureRoad'
  mesh.matrixAutoUpdate = false
  mesh.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(mesh)
  return { scene, mesh, mat: mesh.material }
})()

/** a camera's far plane laid where it's wanted: z = `at` in the doorway's frame, what's out from it kept (a projection's third row is free: the near
 * plane's the fourth row and it, the far one the fourth less it; the near plane comes out a little way before the lens, as near as `LENS.near`) */
const PLANE = new THREE.Plane(), N = new THREE.Vector3(), Q = new THREE.Vector3()
function farPlane(cam: THREE.PerspectiveCamera, door: THREE.Object3D, at: number) {
  PLANE.setFromNormalAndCoplanarPoint(N.set(0, 0, 1).transformDirection(door.matrixWorld), Q.set(0, 0, at).applyMatrix4(door.matrixWorld)).applyMatrix4(cam.matrixWorldInverse)
  const e = cam.projectionMatrix.elements, k = (2 * LENS.near) / PLANE.constant
  e[2] = -k * PLANE.normal.x
  e[6] = -k * PLANE.normal.y
  e[10] = -1 - k * PLANE.normal.z
  e[14] = -k * PLANE.constant
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
}

/** what's left out of the picture as it's drawn: what's too small in it to make out (LEAST); whoever's out of its view, or inside and not in the part of
 * it the doorway shows (its four sides from the lens: `way`) */
const CUT = { inside: 0, dots: 0, eye: new THREE.Vector3(), wall: new THREE.Plane(), view: new THREE.Frustum(), way: [0, 1, 2, 3].map(() => new THREE.Plane()), live: 0 }
const AT = new THREE.Vector3(), VP = new THREE.Matrix4(), CORNERS = [0, 1, 2, 3].map(() => new THREE.Vector3())
/** (a round that holds someone stood there, hands and all: its middle over their feet, and its radius, m) */
const BODY = new THREE.Sphere(new THREE.Vector3(), 1), BODY_UP = 0.85
function setCut(lens: THREE.PerspectiveCamera, door: THREE.Object3D) {
  CUT.live = 0
  CUT.inside = DOOR_OPEN.k > 0.01 ? LEAST.open : LEAST.shut
  CUT.eye.copy(lens.position)
  CUT.dots = PIC_H / 2 / Math.tan(THREE.MathUtils.degToRad(LENS.fov) / 2)
  CUT.wall.setFromNormalAndCoplanarPoint(N.set(0, 0, 1).transformDirection(door.matrixWorld), Q.set(0, 0, INSIDE).applyMatrix4(door.matrixWorld))
  CUT.view.setFromProjectionMatrix(VP.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
  // (round it, and each side's face to its middle)
  const [x0, x1] = WAY.x, [y0, y1] = WAY.y
  CORNERS[0].set(x0, y0, INSIDE); CORNERS[1].set(x1, y0, INSIDE); CORNERS[2].set(x1, y1, INSIDE); CORNERS[3].set(x0, y1, INSIDE)
  for (const c of CORNERS) c.applyMatrix4(door.matrixWorld)
  AT.set((x0 + x1) / 2, (y0 + y1) / 2, INSIDE).applyMatrix4(door.matrixWorld)
  CUT.way.forEach((p, i) => { p.setFromCoplanarPoints(CUT.eye, CORNERS[i], CORNERS[(i + 1) % 4]); if (p.distanceToPoint(AT) < 0) p.negate() })
}
/** whether someone stood there is in the picture; counted, if they're plain to see (inside behind the shut door they're a shade on its glass): the
 * picture's a livelier one with them in it */
function inView(o: THREE.Object3D) {
  BODY.center.setFromMatrixPosition(o.matrixWorld).y += BODY_UP
  if (!CUT.view.intersectsSphere(BODY)) return false
  const out = CUT.wall.distanceToPoint(BODY.center) > -0.3
  if (!out) for (const p of CUT.way) if (p.distanceToPoint(BODY.center) < -BODY.radius) return false
  if (out || CUT.inside !== LEAST.shut) CUT.live++
  return true
}
function tooSmall(o: THREE.Object3D, g: THREE.BufferGeometry) {
  const s = g.boundingSphere
  if (!s || (o as THREE.InstancedMesh).isInstancedMesh) return false
  const r = s.radius * o.matrixWorld.getMaxScaleOnAxis()
  AT.copy(s.center).applyMatrix4(o.matrixWorld)
  const d = AT.distanceTo(CUT.eye)
  return d > r && 2 * r * CUT.dots < (CUT.wall.distanceToPoint(AT) < -r ? CUT.inside : LEAST.front) * d
}

/** the words: a security camera's plain letters */
const SANS = '"Segoe UI", "Microsoft JhengHei", "Yu Gothic UI", "Noto Sans TC", "Noto Sans JP", sans-serif'
/** the recording light beside REC: its middle and its size, in the picture's dots (the set's drawing puts it out between blinks) */
export const REC = { x: PIC_W - 74, y: 23, r: 7 }

type Picture = {
  target: THREE.WebGLRenderTarget
  words: THREE.CanvasTexture
  /** drawn now, without `hide` (the set's own screen: a picture can't be drawn with itself in it); how many of those about (people, cats) are in it,
   * -1 if the camera's not there */
  draw: (gl: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.Camera, hide: THREE.Object3D) => number
  /** the words over it, when they change */
  say: (w: WatchWords) => void
  dispose: () => void
}

const NOTHING = () => {}
export function doorPicture(): Picture {
  const target = new THREE.WebGLRenderTarget(PIC_W, PIC_H, { samples: 4, depthBuffer: true, stencilBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })
  target.texture.name = 'DoorPicture'
  target.texture.colorSpace = THREE.SRGBColorSpace
  target.texture.internalFormat = 'RGBA8'
  ;(target as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true
  const lens = new THREE.PerspectiveCamera(LENS.fov, PIC_W / PIC_H, LENS.near, LENS.far)
  const size = new THREE.Vector3(), clear = new THREE.Color()
  const canvas = document.createElement('canvas')
  // (item 1736: its words at twice the picture's dots each way, sharper over it; drawn in the picture's dots)
  canvas.width = PIC_W * 2; canvas.height = PIC_H * 2
  const g = canvas.getContext('2d')!
  g.scale(2, 2)
  const words = new THREE.CanvasTexture(canvas)
  // (its dots as they're written, as the picture's are; laid over it by their own see-through)
  words.colorSpace = THREE.NoColorSpace
  words.premultiplyAlpha = true
  words.generateMipmaps = true
  words.minFilter = THREE.LinearMipmapLinearFilter
  let said: WatchWords | null = null
  const write = (w: WatchWords) => {
    g.clearRect(0, 0, PIC_W, PIC_H)
    const say = (s: string, x: number, y: number, align: CanvasTextAlign, px = 22) => {
      g.font = `600 ${px}px ${SANS}`
      g.textAlign = align; g.textBaseline = 'middle'
      // (white, dark round their edge: read over the sky and the dark both)
      g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,10,12,0.75)'
      g.strokeText(s, x, y)
      g.fillStyle = '#f4f6f4'
      g.fillText(s, x, y)
    }
    say(w.name, 16, REC.y, 'left')
    say('REC', PIC_W - 16, REC.y, 'right')
    g.fillStyle = '#ee3a2e'; g.beginPath(); g.arc(REC.x, REC.y, REC.r, 0, Math.PI * 2); g.fill()
    // (the day and the time together, at the right: the room's lamp hangs before its lower left corner, seen from the shop's open back)
    say(`${w.day}  ${w.time}`, PIC_W - 16, PIC_H - 23, 'right')
    words.needsUpdate = true
  }
  const seen = seenOnly()
  let own: THREE.WebGLRenderer['renderBufferDirect']
  const some: THREE.WebGLRenderer['renderBufferDirect'] = (camera, scene, geometry, material, object, group) => {
    // (someone's drawn whatever their size)
    if ((object as THREE.SkinnedMesh).isSkinnedMesh) { if (!inView(object)) return }
    else if (tooSmall(object, geometry) || !seen.shows(camera, scene, geometry, material, object, group)) return
    own(camera, scene, geometry, material, object, group)
  }
  const askSeen = (gl: THREE.WebGLRenderer) => seen.ask(gl, own)
  return {
    target, words,
    say: (w) => { if (said && said.name === w.name && said.day === w.day && said.time === w.time) return; said = w; write(w) },
    draw: (gl, scene, eye, hide) => {
      const at = DOOR_EYE.o
      let door: THREE.Object3D | null = at
      while (door && door.name !== 'look-door') door = door.parent
      if (!at || !door) return -1
      at.matrixWorld.decompose(lens.position, lens.quaternion, size)
      lens.layers.mask = eye.layers.mask
      lens.updateProjectionMatrix()
      lens.updateMatrixWorld()
      const sky = skyNow(), shadow = gl.shadowMap
      const was = { target: gl.getRenderTarget(), auto: shadow.autoUpdate, need: shadow.needsUpdate, placed: scene.matrixWorldAutoUpdate, clear: gl.autoClear, alpha: gl.getClearAlpha(), hide: hide.visible, before: scene.onBeforeRender, after: scene.onAfterRender }
      gl.getClearColor(clear)
      shadow.autoUpdate = false; shadow.needsUpdate = false
      scene.matrixWorldAutoUpdate = false
      hide.visible = false
      own = gl.renderBufferDirect
      try {
        // ---- the sky and the road (its smaller copies made once, after the shop)
        target.texture.generateMipmaps = false
        gl.setRenderTarget(target)
        gl.setClearColor(TINT[sky].sky, 1)
        gl.clear()
        gl.autoClear = false
        street.mesh.matrix.copy(door.matrixWorld)
        street.mesh.matrixWorld.copy(door.matrixWorld)
        street.mat.color.copy(TINT[sky].road).multiplyScalar(1 - WET * GROUND_WET.k)
        gl.render(street.scene, lens)
        // ---- and the shop over them, its depths its own (the far plane's another)
        gl.clear(false, true, true)
        farPlane(lens, door, DEEP)
        setCut(lens, door)
        target.texture.generateMipmaps = true
        // (what the page's own drawing has done before it and after it isn't this one's: the casters left out of the sun's map till that's drawn
        // (app/sceneParts' ShadowPacer) would be back in before it was)
        scene.onBeforeRender = NOTHING
        scene.onAfterRender = askSeen
        gl.renderBufferDirect = some
        seen.begin(gl)
        gl.render(scene, lens)
      } finally {
        gl.renderBufferDirect = own
        hide.visible = was.hide
        scene.onBeforeRender = was.before
        scene.onAfterRender = was.after
        gl.autoClear = was.clear
        gl.setRenderTarget(was.target)
        gl.setClearColor(clear, was.alpha)
        scene.matrixWorldAutoUpdate = was.placed
        shadow.autoUpdate = was.auto; shadow.needsUpdate = was.need
      }
      return CUT.live
    },
    dispose: () => { target.dispose(); words.dispose() },
  }
}
