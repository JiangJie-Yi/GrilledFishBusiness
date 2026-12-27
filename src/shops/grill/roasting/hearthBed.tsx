import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GUARD, HEARTH_BOX, PIPE, SALT } from '@/game/kitchen/hearthBox'
import { heightNear, paintSalt, SALT_H, SALT_W, type SaltField } from '@/game/kitchen/saltField'
import { tick } from '@/scene/kit/speed'
import { inkModel } from '@/scene/render/inkHull'
import { colourVertices, StaticBatch } from '@/scene/render/StaticBatch'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { LAY } from '@/shops/grill/bar'
import { bedField, HEARTH, hearthTick } from '@/shops/grill/kitchen/hearthStore'

/**
 * The hearth (item 2025, the owner's 「整個照影片改」「照他的擺法調整」: a robatayaki in Hakata): a low black iron frame a whole table's worth of white salt lies in, level with it and
 * combed in rings about the fire, an iron pipe up through the middle for the fire's air, a clear guard along the customers' side (blender/hearth.py; its measures game/kitchen/hearthBox's).
 * Drawn in the fire's frame, turned to the table's (x along it, z across it).
 *
 * The salt is one sheet of a few hundred squares, its two pictures (its colours; which way each dot of it leans) painted from the field of dots every tool he takes to it changes
 * (game/kitchen/saltField), its heaps and hollows the sheet's own heights: painted and sent to the card again only where and when it's changed, no more than twenty times a second.
 */
const HEARTH_URL = import.meta.env.BASE_URL + 'models/hearth.glb'
useGLTF.preload(HEARTH_URL)
/** a group so turned has its x along the table and its z across it */
export const TABLE_YAW = Math.atan2(LAY.x, LAY.z)

// ---- the salt
/** the sheet's squares, along the table and across it: near enough together for a heap, too far apart for a furrow (the pictures' own) */
const NU = 34, NV = 40, SEND_MS = 50
type SaltSheet = { mesh: THREE.Mesh; colour: THREE.DataTexture; lean: THREE.DataTexture; sent: number }
/** made once a page, kept (its pictures 1.3 MB each) */
let sheet: SaltSheet | null = null
const pictureOf = (srgb: boolean) => {
  const t = new THREE.DataTexture(new Uint8Array(SALT_W * SALT_H * 4), SALT_W, SALT_H)
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}
function saltSheet(): SaltSheet {
  if (sheet) return sheet
  const colour = pictureOf(true), lean = pictureOf(false), g = new THREE.BufferGeometry(), n = (NU + 1) * (NV + 1)
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx: number[] = []
  for (let j = 0, i = 0; j <= NV; j++) for (let k = 0; k <= NU; k++, i++) {
    pos.set([SALT.u[0] + ((SALT.u[1] - SALT.u[0]) * k) / NU, SALT.y, SALT.v[0] + ((SALT.v[1] - SALT.v[0]) * j) / NV], i * 3)
    nor[i * 3 + 1] = 1
    uv.set([k / NU, j / NV], i * 2)
    if (k < NU && j < NV) idx.push(i, i + NU + 1, i + 1, i + 1, i + NU + 1, i + NU + 2)
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  // (as wide as it ever is, and as high as it's ever heaped: never culled for lying flat)
  g.boundingBox = new THREE.Box3(new THREE.Vector3(SALT.u[0], SALT.y - 0.2, SALT.v[0]), new THREE.Vector3(SALT.u[1], SALT.y + 0.4, SALT.v[1]))
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere())
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'HearthSalt', map: colour, normalMap: lean, roughness: 1 }))
  mesh.name = 'hearth-salt'
  // (no striped shadow acne on it, nor the net's lattice laid over the coals)
  mesh.castShadow = mesh.receiveShadow = false
  // (drawn first: the scene's shadow-only floor can't be drawn over it from any angle)
  mesh.renderOrder = -2
  return (sheet = { mesh, colour, lean, sent: -1e9 })
}
/** what's been changed of it painted, and the sheet's heights there set, for the card to have; `more`: the evening's wear, a few rows of it a frame, painted as they're done and sent once, when
 * they all are */
function sendSalt(s: SaltSheet, f: SaltField, now: number, more: boolean) {
  const [x0, y0, x1, y1] = f.dirty
  if (x1 <= x0 || (!more && now - s.sent < SEND_MS)) return
  // (a dot's shade takes in those a hand's breadth round it: a few rows at a time, those that far behind)
  const by = 20
  paintSalt(f, s.colour.image.data as Uint8Array, s.lean.image.data as Uint8Array, Math.max(0, x0 - by), Math.max(0, y0 - by), Math.min(SALT_W, x1 + by), Math.min(SALT_H, more ? y1 - by : y1 + by))
  f.dirty[0] = f.dirty[1] = f.dirty[2] = f.dirty[3] = 0
  const p = s.mesh.geometry.attributes.position as THREE.BufferAttribute
  const k0 = Math.max(0, Math.floor((x0 / SALT_W) * NU) - 1), k1 = Math.min(NU, Math.ceil((x1 / SALT_W) * NU) + 1), j0 = Math.max(0, Math.floor((y0 / SALT_H) * NV) - 1), j1 = Math.min(NV, Math.ceil((y1 / SALT_H) * NV) + 1)
  for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const i = j * (NU + 1) + k; p.setY(i, SALT.y + heightNear(f, p.getX(i), p.getZ(i))) }
  if (more) return
  s.sent = now
  s.colour.needsUpdate = s.lean.needsUpdate = p.needsUpdate = true
}

// ---- the iron
/** the frame's: blackened iron, its worn edges catching the room's light; the guard's steel; its pane, all but clear */
const IRON = new THREE.MeshStandardMaterial({ name: 'HearthIron', roughness: 0.42, metalness: 0.35 })
const STEEL = new THREE.MeshStandardMaterial({ name: 'HearthSteel', color: '#c9ced4', roughness: 0.25, metalness: 0.85 })
/** the pipe's, its colours in its points; as black as the night's fire leaves it, over those */
const PIPE_MAT = new THREE.MeshToonMaterial({ vertexColors: true }), CLEAN = new THREE.Color('#ffffff'), SOOTY = new THREE.Color('#8c8279')
/** the pane's picture: a breath of a tint, two broad pale gleams across each half of it, its edges a cold line; and what the fire's spat on it since it was last wiped, wiped off from the bay's end */
const PANE_W = 1024, PANE_H = 160
const PANE_C = typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: PANE_W, height: PANE_H })
const PANE_T = PANE_C && Object.assign(new THREE.CanvasTexture(PANE_C), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, flipY: false })
/** where the fat's landed on it: across, up, how big, how strong */
const SPITS = (() => {
  let s = 77
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  return Array.from({ length: 90 }, () => { const mid = rnd() + rnd() - 1; return [0.52 + 0.42 * mid, 0.98 - 0.9 * rnd() ** 1.7, 1.2 + 5 * rnd() ** 3, 0.3 + 0.7 * rnd()] as const })
})()
const PANE_AT = { dirt: -1, wiped: -1 }
function paintPane(dirt: number, wiped: number) {
  if (!PANE_C || !PANE_T || (Math.abs(dirt - PANE_AT.dirt) < 0.04 && Math.abs(wiped - PANE_AT.wiped) < 0.01)) return
  PANE_AT.dirt = dirt; PANE_AT.wiped = wiped
  const g = PANE_C.getContext('2d')!
  g.clearRect(0, 0, PANE_W, PANE_H)
  g.fillStyle = 'rgba(214,232,240,0.10)'; g.fillRect(0, 0, PANE_W, PANE_H)
  for (const x of [70, 330, 610, 850]) for (const [dx, w, a] of [[0, 54, 0.2], [66, 12, 0.24]] as const) {
    const st = g.createLinearGradient(x + dx, 0, x + dx + w, w * 0.4)
    st.addColorStop(0, 'rgba(255,255,255,0)'); st.addColorStop(0.5, `rgba(255,255,255,${a})`); st.addColorStop(1, 'rgba(255,255,255,0)')
    g.save(); g.transform(1, 0, 0.7, 1, 0, 0); g.fillStyle = st; g.fillRect(x + dx - 10, 0, w + 20, PANE_H); g.restore()
  }
  g.fillStyle = 'rgba(190,220,238,0.4)'; g.fillRect(0, 0, PANE_W, 2); g.fillRect(0, PANE_H - 2, PANE_W, 2)
  if (dirt > 0.02) {
    // (wiped off as the cloth's gone along it: all that's past where it's got to is there yet)
    const edge = PANE_W * (1 - wiped)
    g.save(); g.beginPath(); g.rect(0, 0, edge, PANE_H); g.clip()
    const haze = g.createLinearGradient(0, PANE_H, 0, 0)
    haze.addColorStop(0, `rgba(236,226,204,${0.05 * dirt})`); haze.addColorStop(1, `rgba(226,206,170,${0.22 * dirt})`)
    g.fillStyle = haze; g.fillRect(0, 0, PANE_W, PANE_H)
    for (const [x, y, r, a] of SPITS) {
      g.fillStyle = `rgba(150,104,52,${0.62 * a * dirt})`; g.beginPath(); g.ellipse(x * PANE_W, y * PANE_H, r, r * 1.25, 0, 0, 7); g.fill()
      if (r > 3.4) { g.fillStyle = `rgba(150,104,52,${0.3 * a * dirt})`; g.fillRect(x * PANE_W - 0.8, y * PANE_H - r * 5, 1.6, r * 5) }
    }
    g.restore()
  }
  PANE_T.needsUpdate = true
}
paintPane(0, 0)
const PANE = new THREE.MeshStandardMaterial({ name: 'HearthPane', map: PANE_T, transparent: true, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })
reflectStudio(IRON, STEEL, PANE)

/** a node's plain-coloured parts as one shape, their colours in its points (one draw, one program) */
export function plainShape(root: THREE.Object3D): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  root.updateWorldMatrix(true, true)
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const p = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k)
    colourVertices(p.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), (m.material as THREE.MeshStandardMaterial).color)
    parts.push(p)
  })
  const g = parts.length ? mergeGeometries(parts)! : new THREE.BufferGeometry()
  for (const p of parts) p.dispose()
  g.computeBoundingSphere()
  return g
}

/** where the pipe stands: this far down through the salt, its mouth PIPE.up over it */
export const PIPE_Y = SALT.y + PIPE.up - PIPE.long

export const HearthBed = memo(function HearthBed() {
  useStudio()
  const gltf = useGLTF(HEARTH_URL) as unknown as { scene: THREE.Group }
  const { iron, pipe } = useMemo(() => {
    const iron = new THREE.Group()
    for (const n of ['HearthFrame', 'HearthGuard', 'HearthPane']) {
      const r = gltf.scene.getObjectByName(n)!.clone(true)
      r.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        if (n === 'HearthFrame') { IRON.map ??= (m.material as THREE.MeshStandardMaterial).map; m.material = IRON } else m.material = n === 'HearthGuard' ? STEEL : PANE
        m.castShadow = m.receiveShadow = n === 'HearthFrame'
        // (seen through: after the ink of what's behind it)
        if (n === 'HearthPane') m.renderOrder = 3
      })
      if (n !== 'HearthPane') inkModel(r, () => false, { width: n === 'HearthFrame' ? 0.006 : 0.0025, weld: true })
      iron.add(r)
    }
    const pipe = new THREE.Mesh(plainShape(gltf.scene.getObjectByName('HearthPipe')!), PIPE_MAT)
    pipe.name = 'hearth-pipe'
    pipe.castShadow = true
    pipe.raycast = () => {}
    inkModel(pipe, () => false, { width: 0.004, weld: true })
    return { iron, pipe }
  }, [gltf])
  useEffect(() => () => pipe.geometry.dispose(), [pipe])
  const salt = useMemo(() => saltSheet(), [])
  const own = useRef<THREE.Group>(null), at = useRef({ posed: false, soot: -1 })
  // (whoever's to get it ready goes by where it is; the pipe where he has it, stood in its place again once he hasn't)
  const show = useCallback(() => {
    const p = HEARTH.pipe, a = at.current
    if (Math.abs(a.soot - p.soot) > 0.01) { a.soot = p.soot; PIPE_MAT.color.lerpColors(CLEAN, SOOTY, p.soot) }
    if (!p.held && a.posed) return
    a.posed = !p.held
    if (p.held) { pipe.position.fromArray(p.p); pipe.quaternion.fromArray(p.q) } else { pipe.position.set(0, PIPE_Y, 0); pipe.quaternion.identity() }
  }, [pipe])
  useEffect(() => {
    const g = own.current
    HEARTH.frame = g
    HEARTH.shows.add(show)
    return () => { HEARTH.shows.delete(show); if (HEARTH.frame === g) HEARTH.frame = null }
  }, [show])
  useFrame((_, delta) => {
    hearthTick(tick(delta))
    sendSalt(salt, bedField(), performance.now(), HEARTH.rows < SALT_H)
    paintPane(1 - HEARTH.guard, HEARTH.wiped)
    show()
  })
  return (
    <group ref={own} name="hearth" rotation-y={TABLE_YAW} userData={EDIT_BLOCK}>
      <StaticBatch><primitive object={iron} /></StaticBatch>
      <primitive object={salt.mesh} />
      <primitive object={pipe} />
      {/* (its middle, at the salt's level: for whoever's to turn to it, or put something out over it) */}
      <group name="hearth-middle" position-y={SALT.y} />
    </group>
  )
})
/** (it stands in edit mode's way: what's behind it isn't chosen or lit through it, item 162) */
export const EDIT_BLOCK = { editBlock: true }
/** the guard's top, over the table's (for what goes over it) */
export const GUARD_TOP = HEARTH_BOX.top + GUARD.up
