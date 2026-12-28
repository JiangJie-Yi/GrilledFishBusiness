// (item 2032, the owner's 「門口的機車」) What the scooter leaves in the gravel when it's out: a dent under each wheel and under its stand's foot, and the two tracks of its tyres round to the
// bed's curb, pressed in as it's wheeled off, smoothed over once it's home again. One sheet laid just over the gravel, in one draw, and only while it's to be seen.
import * as THREE from 'three'
import { BIKE, follow, lengthOf, newPose, onBike, type Pose, type Ways } from '@/game/stock/scooterRide'
import { NO_RAY } from '@/scene/interact/pickable'

/** half as wide as a track is (the stones pushed aside either side of the tyre: half as wide again as it is; as narrow as the tyre it was lost among them from the overview); how many lengths each is
 * made of; how far one repeat of the tread goes along it (the floor's units) */
const HALF = 0.027, STEPS = 18, TREAD = 0.1
/** a dent, half as wide as it is */
const DENT = 0.048
/** its picture: on the left the tread, its edges soft, over and over along the track; on the right a soft round dent */
const PICTURE = (() => {
  if (typeof document === 'undefined') return null
  const n = 64, c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d')!, img = g.createImageData(n, n), soft = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a: number
    if (x < n / 2) {
      // (a groove down its middle, bars slanting off it either side)
      const u = Math.abs((x + 0.5) / (n / 4) - 1), v = (y + 0.5) / n
      const bar = 0.5 + 0.5 * Math.cos(2 * Math.PI * (v * 4 + u * 0.9))
      a = soft((1 - u) / 0.36) * (0.44 + 0.2 * soft((bar - 0.35) / 0.3) * soft((u - 0.12) / 0.12))
    } else a = 0.62 * soft((1 - Math.hypot((x + 0.5 - n * 0.75) / (n / 4), (y + 0.5) / (n / 2) - 1)) / 0.7)
    const i = (y * n + x) * 4
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
    img.data[i + 3] = Math.round(255 * a)
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapT = THREE.RepeatWrapping
  return t
})()
/** the damp earth under the stones, see-through by its picture (the soft shadows' kind: their program) */
const MAT = new THREE.MeshBasicMaterial({ color: '#2a221b', map: PICTURE, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })

/** where its stand's foot is, stood (its own frame: along, left) */
const FOOT = [0.253, 0.147] as const
const DENTS = 3, QUADS = DENTS + 2 * STEPS

export type Marks = {
  mesh: THREE.Mesh
  /** laid from the way it's wheeled off: only as far as the bed goes (`curb`: its curb's near side; the room floor's frame) */
  lay: (w: Ways, curb: number) => void
  /** pressed in as far as it's been wheeled; how plain they are to see (0..1) */
  upTo: (s: number) => void
  show: (k: number) => void
}
let made: Marks | null = null
export function tyreMarks(): Marks {
  if (made) return made
  const at = new Float32Array(QUADS * 12), uv = new Float32Array(QUADS * 8), idx: number[] = []
  const geo = new THREE.BufferGeometry()
  for (let q = 0; q < QUADS; q++) idx.push(q * 4, q * 4 + 2, q * 4 + 1, q * 4 + 1, q * 4 + 2, q * 4 + 3)
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const mesh = new THREE.Mesh(geo, MAT)
  mesh.name = 'scooter-marks'
  mesh.raycast = NO_RAY
  mesh.renderOrder = -1
  mesh.visible = false
  /** how far along its way each length's end is */
  const ends = new Float64Array(STEPS)
  /** the four corners of the `q`-th: `a` and `b` its two ends' middles, `h` half as wide, across them `ax, az` and `bx, bz` */
  const quad = (q: number, a: readonly [number, number], b: readonly [number, number], ax: number, az: number, bx: number, bz: number, u0: number, u1: number, v0: number, v1: number) => {
    at.set([a[0] - ax, 0, a[1] - az, a[0] + ax, 0, a[1] + az, b[0] - bx, 0, b[1] - bz, b[0] + bx, 0, b[1] + bz], q * 12)
    uv.set([u0, v0, u1, v0, u0, v1, u1, v1], q * 8)
  }
  const p: Pose = newPose(), p2: Pose = newPose()
  made = {
    mesh,
    lay(w, curb) {
      const dents = [onBike(w.stand, 0, 0), onBike(w.stand, BIKE.base, 0), onBike(w.stand, ...FOOT)]
      dents.forEach(([x, z], i) => { const r = i < 2 ? DENT : DENT * 0.6; quad(i, [x, z - r], [x, z + r], r, 0, r, 0, 0.5, 1, 0, 1) })
      // (each wheel's own track, till it's up on the curb; both of them a length at a time)
      const all = lengthOf(w.push), reach = [0, BIKE.base].map((a) => {
        for (let i = 1; i <= 200; i++) { follow(w.stand, w.push, (all * i) / 200, p); if (onBike(p, a, 0)[1] > curb - 0.01) return (all * (i - 1)) / 200 }
        return all
      })
      for (let i = 0; i < STEPS; i++) ends[i] = (Math.max(...reach) * (i + 1)) / STEPS
      reach.forEach((far, n) => {
        const along = n ? BIKE.base : 0
        let v = 0
        for (let i = 0; i < STEPS; i++) {
          const s0 = Math.min(far, i ? ends[i - 1] : 0), s1 = Math.min(far, ends[i])
          follow(w.stand, w.push, s0, p); follow(w.stand, w.push, s1, p2)
          const a = onBike(p, along, 0), b = onBike(p2, along, 0), len = Math.hypot(b[0] - a[0], b[1] - a[1])
          // (across it: square to the way that wheel goes there, about the middle it's turned round; to its left, whichever way round that is: the other way it'd lie face down, not drawn)
          const { k } = w.push[0], mid = onBike(w.stand, 0, 1 / k), over = (q: readonly [number, number]): [number, number] => { const x = q[0] - mid[0], z = q[1] - mid[1], l = -Math.sign(k) * (Math.hypot(x, z) || 1); return [(x / l) * HALF, (z / l) * HALF] }
          const [ax, az] = over(a), [bx, bz] = over(b)
          quad(DENTS + i * 2 + n, a, b, ax, az, bx, bz, 0.01, 0.49, v, v + len / TREAD)
          v += len / TREAD
        }
      })
      geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true
      geo.computeBoundingSphere()
    },
    upTo(s) {
      let n = 0
      while (n < STEPS && ends[n] <= s + 1e-6) n++
      geo.setDrawRange(0, 6 * (DENTS + 2 * n))
    },
    show(k) { MAT.opacity = k; mesh.visible = k > 0.01 },
  }
  return made
}
