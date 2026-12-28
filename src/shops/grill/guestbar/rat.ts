/**
 * The rats (item 1997, the owner's 「老鼠模型太過簡陋(要注意面數)」: the one before it a ball, a cone and four pink boxes that slid along bobbing). One model
 * (blender/rat.py: 360 triangles, one small picture of its coat), and as the cockroaches are (item 1408) every rat about is written into one mesh each
 * frame: one draw for them all, none while there's none, in the cockroaches' own program. Written, so it can be bent: its spine a chain from its haunches
 * to its nose by the rings its body's made of, its legs shearing between where they join it and where they stand, its tail a chain dragged behind.
 *   - running: its feet two and two across from each other, planted while they push; its back arching and stretching; its tail off the floor, swinging
 *   - stopped: its nose down to the floor, sniffing from side to side; stopped long enough, up on its haunches with its forepaws hung before it,
 *     sniffing the air, and down on all fours again before it's off (game/world/pests' ratStop)
 *   - turning: it goes round by its head first, its tail out behind it
 */
import * as THREE from 'three'
import { legLift, legSwing } from '@/game/world/pests'
import { NO_RAY } from '@/scene/interact/pickable'

/** how far a rat goes in a stride of both its pairs of feet (the bar's units: some nine a second); how far each goes fore and back under it (the stride's
 * quarter: a foot on the floor stays where it is as the body goes on over it) and up off the floor; how far its body's up between two footfalls */
const SCURRY = { stride: 0.09, swing: 0.0215, lift: 0.011, bob: 0.003 }
/** up on its haunches: how far its chest's back (radians), how far its head's down again from that, how its forelegs hang */
const UP = { back: 1.2, head: 0.8, fold: 0.62, droop: 1.25 }
/** what one's doing: how far it's gone (its feet), how much it's running, sniffing and up on its haunches (0..1 each), which way it's turning (-1..1), its own time */
export type RatPose = { went: number; run: number; sniff: number; up: number; turn: number; t: number }
export const ratStill = (): RatPose => ({ went: 0, run: 0, sniff: 0, up: 0, turn: 0, t: 0 })

/** a rat's points, each part's its own way of going: the body's and the head's by a ring of its spine; a leg's by its joint and how much of it's its foot; the
 * tail's by its ring */
type RatPart = { from: number; to: number; kind: 'body' | 'fore' | 'hind' | 'tail'; pair: number; x: number; y: number; z: number }
const PAIR: Record<string, number> = { FL: 0, BR: 0, FR: 1, BL: 1 }
/** the rings its head (and its ears, eyes and whiskers), its shoulders and its haunches are at, from its nose; its wrist, from its foreleg's joint */
const EARS = 4, SHOULDER = 6, HAUNCH = 9, WRIST = [-0.0195, 0.0095] as const
const ss = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k) }

export type RatPack = { mesh: THREE.Mesh; write: (k: number, at: THREE.Vector3, yaw: number, p: RatPose) => void; show: (n: number) => void; dispose: () => void }
/** a mesh for `most` of them, made of the one model: `write` puts the k-th down at its place, facing `yaw`, as its pose has it; `show` draws the first `n` */
export function ratPack(model: THREE.Object3D, most: number): RatPack {
  const parts: RatPart[] = [], P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = []
  let map: THREE.Texture | null = null
  const rings = new Map<number, [number, number]>(), tails: number[] = [], key = (z: number) => Math.round(z * 1e4)
  model.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, from = P.length / 3
    const tail = m.name === 'RatTail', leg = /^RatLeg(\w\w)/.exec(m.name)?.[1]
    // (a leg's about its joint; the rest where it is)
    const [ox, oy, oz] = leg ? [0, 0, 0] : m.position.toArray()
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + ox, p.getY(i) + oy, p.getZ(i) + oz); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)) }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) I.push(from + (g.index ? g.index.getX(i) : i))
    parts.push({ from, to: from + p.count, kind: tail ? 'tail' : !leg ? 'body' : leg[0] === 'F' ? 'fore' : 'hind', pair: leg ? PAIR[leg] : 0, x: m.position.x, y: m.position.y, z: m.position.z })
    if (m.name === 'RatBody') for (let i = from; i < from + p.count; i++) {
      const y = P[i * 3 + 1], q = key(P[i * 3 + 2]), r = rings.get(q)
      if (r) { r[0] = Math.min(r[0], y); r[1] = Math.max(r[1], y) } else rings.set(q, [y, y])
    }
    if (tail) for (let i = from; i < from + p.count; i++) { const q = key(P[i * 3 + 2]); if (!tails.includes(q)) tails.push(q) }
    map ??= (m.material as THREE.MeshStandardMaterial).map
  })
  // (the rings' middles, from its nose back; the tail's, from its root)
  const spine = [...rings.keys()].sort((a, b) => b - a), n = spine.length, cy = spine.map((q) => (rings.get(q)![0] + rings.get(q)![1]) / 2), cz = spine.map((q) => q / 1e4)
  tails.sort((a, b) => b - a)
  const V = P.length / 3, ring = new Uint8Array(V), foot = new Float32Array(V), tz = tails.map((q) => q / 1e4), nt = tz.length
  for (const q of parts) for (let i = q.from; i < q.to; i++) {
    const y = P[i * 3 + 1], z = key(P[i * 3 + 2])
    ring[i] = q.kind === 'tail' ? tails.indexOf(z) : Math.max(0, spine.indexOf(z))
    if (q.kind === 'body' && !rings.has(z)) ring[i] = EARS
    if (q.kind === 'fore' || q.kind === 'hind') foot[i] = 1 - ss(0.008, 0.023, y + q.y)
  }
  // (its ears, eyes and whiskers, on the head whatever their z)
  const head = model.getObjectByName('RatHead') as THREE.Mesh | undefined
  if (head) { let from = 0; model.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const c = m.geometry.attributes.position.count; if (m === head) ring.fill(EARS, from, from + c); from += c }) }

  const pos = new Float32Array(most * V * 3), nrm = new Float32Array(most * V * 3), uv = new Float32Array(most * V * 2), index = new Uint16Array(most * I.length)
  for (let k = 0; k < most; k++) { uv.set(U, k * V * 2); for (let i = 0; i < I.length; i++) index[k * I.length + i] = k * V + I[i] }
  const geo = new THREE.BufferGeometry()
  const ap = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), an = new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('position', ap)
  geo.setAttribute('normal', an)
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  const ball = geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0)
  // (two-sided: its toes and whiskers are flat. As the cockroaches' is: one program for both)
  const mat = new THREE.MeshToonMaterial({ map, side: THREE.DoubleSide })
  mat.name = 'Rat'
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'rats'
  mesh.raycast = NO_RAY
  mesh.visible = false

  // (each ring's frame as it's posed: its place, its pitch's cosine and sine, its yaw's)
  const F = new Float32Array(n * 7), T = new Float32Array(nt * 7), pitch = new Float32Array(n), yawOf = new Float32Array(n), O = new Float32Array(6)
  const setFrame = (f: Float32Array, i: number, x: number, y: number, z: number, a: number, b: number) => {
    const o = i * 7
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = Math.cos(a); f[o + 4] = Math.sin(a); f[o + 5] = Math.cos(b); f[o + 6] = Math.sin(b)
  }
  /** a point (or a way) turned by a ring's frame, into O at `at` */
  const turned = (f: Float32Array, i: number, x: number, y: number, z: number, at: number) => {
    const o = i * 7, c = f[o + 3], s = f[o + 4], q = y * s + z * c
    O[at] = x * f[o + 5] + q * f[o + 6]; O[at + 1] = y * c - z * s; O[at + 2] = q * f[o + 5] - x * f[o + 6]
  }
  const pose = (p: RatPose) => {
    const a = (p.went / SCURRY.stride) * Math.PI * 2, up = p.up, bob = Math.abs(Math.sin(a)) * SCURRY.bob * p.run
    // (its nose at work: a quick small nod, its head slowly from side to side)
    const nod = Math.max(p.sniff, up) * (0.045 * Math.sin(p.t * 38) + 0.03 * Math.sin(p.t * 17)), look = Math.max(p.sniff * 0.42, up * 0.34) * Math.sin(p.t * 2.3 + Math.sin(p.t * 0.9))
    for (let i = 0; i < n; i++) {
      // (how far along it is from its haunches to its shoulders; and on from its neck to its head)
      const k = ss(HAUNCH + 0.6, SHOULDER, i), h = ss(SHOULDER, EARS, i), arch = Math.sin(a) * p.run
      pitch[i] = -UP.back * up * k + UP.head * up * h + 0.17 * p.sniff * h + 0.07 * p.sniff * k + nod * h + arch * (0.10 * k - 0.13 * h) + (i > HAUNCH ? -arch * 0.12 : 0)
      yawOf[i] = p.turn * (0.35 * k + 0.45 * h) + look * h + 0.07 * p.run * Math.sin(a + i * 0.35)
    }
    setFrame(F, HAUNCH, 0, cy[HAUNCH] + bob - 0.004 * up, cz[HAUNCH] + 0.004 * up, pitch[HAUNCH], yawOf[HAUNCH])
    for (const d of [-1, 1]) for (let i = HAUNCH + d; i >= 0 && i < n; i += d) {
      const b = i - d, m = (pitch[i] + pitch[b]) / 2, w = (yawOf[i] + yawOf[b]) / 2
      const dy = cy[i] - cy[b], dz = cz[i] - cz[b], c = Math.cos(m), s = Math.sin(m), q = dy * s + dz * c, o = b * 7
      setFrame(F, i, F[o] + q * Math.sin(w), F[o + 1] + dy * c - dz * s, F[o + 2] + q * Math.cos(w), pitch[i], yawOf[i])
    }
    // (its tail: from its rump, each length of it a little further round than the one before: a lazy curve lying on the floor, a swing coming down it as
    // it runs, out behind it as it turns)
    const r = (n - 1) * 7
    let x = F[r], z = F[r + 2] + tz[0] - cz[n - 1]
    const rise = F[r + 1] - cy[n - 1]
    for (let j = 0; j < nt; j++) {
      const s = (tz[0] - tz[j]) / (tz[0] - tz[nt - 1]), along = j ? tz[j - 1] - tz[j] : 0
      const w = 0.62 * Math.sin(2.6 * s - 0.5) * (1 - 0.6 * p.run) + 0.10 * (1 - p.run) * s * Math.sin(p.t * 1.7 - 2 * s) + 0.34 * p.run * Math.sin(a * 0.5 - 3 * s) * (0.3 + s) - 0.9 * p.turn * s
      x += along * Math.sin(w); z -= along * Math.cos(w)
      setFrame(T, j, x, rise * (1 - s) * (1 - s) + 0.011 * p.run * Math.sin(Math.PI * Math.min(1, s * 1.15)), z, 0, -w)
    }
    return a
  }
  const write: RatPack['write'] = (k, at, yaw, p) => {
    const a = pose(p), c = Math.cos(yaw), s = Math.sin(yaw), cw = Math.cos(UP.fold * p.up), sw = Math.sin(UP.fold * p.up), cd = Math.cos(UP.droop * p.up), sd = Math.sin(UP.droop * p.up)
    for (const q of parts) {
      const leg = q.kind === 'fore' || q.kind === 'hind', f = q.kind === 'tail' ? T : F, by = q.kind === 'fore' ? SHOULDER : HAUNCH
      const lift = leg ? legLift(a, q.pair) * SCURRY.lift * p.run : 0, swing = leg ? legSwing(a, q.pair) * SCURRY.swing * p.run : 0
      for (let i = q.from, o = (k * V + q.from) * 3; i < q.to; i++, o += 3) {
        const j = i * 3
        let x = P[j], y = P[j + 1], z = P[j + 2], nx = N[j], ny = N[j + 1], nz = N[j + 2]
        if (!leg) {
          const r = ring[i], g = r * 7
          if (q.kind === 'tail') { turned(f, r, x, y, 0, 0); O[1] = y } else turned(f, r, x, y - cy[r], z - cz[r], 0)
          x = O[0] + f[g]; y = O[1] + f[g + 1]; z = O[2] + f[g + 2]
          turned(f, r, nx, ny, nz, 3)
          nx = O[3]; ny = O[4]; nz = O[5]
        } else {
          const gx = x + q.x, gy = y + q.y + lift, gz = z + q.z + swing, w = foot[i] * (q.kind === 'fore' ? 1 - p.up : 1), g = by * 7
          let ly = y, lz = z
          if (q.kind === 'fore' && p.up > 0) {
            // (its paw down from its wrist, its foreleg back in to its chest)
            const e = foot[i], py = ly - WRIST[0], pz = lz - WRIST[1]
            ly += e * (py * cd - pz * sd - py); lz += e * (py * sd + pz * cd - pz)
            const ty = ly * cw - lz * sw
            lz = ly * sw + lz * cw; ly = ty
          }
          turned(f, by, x + q.x, ly + q.y - cy[by], lz + q.z - cz[by], 0)
          x = (O[0] + f[g]) * (1 - w) + gx * w; y = (O[1] + f[g + 1]) * (1 - w) + gy * w; z = (O[2] + f[g + 2]) * (1 - w) + gz * w
          turned(f, by, nx, ny, nz, 3)
          nx = O[3] * (1 - w) + nx * w; ny = O[4] * (1 - w) + ny * w; nz = O[5] * (1 - w) + nz * w
        }
        pos[o] = x * c + z * s + at.x; pos[o + 1] = y + at.y; pos[o + 2] = z * c - x * s + at.z
        nrm[o] = nx * c + nz * s; nrm[o + 1] = ny; nrm[o + 2] = nz * c - nx * s
      }
    }
    // (the ball they're all in, to be left out when none of them's in view)
    if (k === 0) { ball.center.copy(at); ball.radius = 0.26 }
    else { const d = ball.center.distanceTo(at) + 0.26; if (d > ball.radius) ball.radius = d }
  }
  return {
    mesh, write,
    show: (m) => {
      mesh.visible = m > 0
      if (!m) return
      geo.setDrawRange(0, m * I.length)
      ap.needsUpdate = an.needsUpdate = true
    },
    dispose: () => { geo.dispose(); mat.dispose() },
  }
}
