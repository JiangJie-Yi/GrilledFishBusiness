// (item 1712, the owner's 「增加光源的擬真感，及十字光暈」, his shot the floodlight on the shop front by night: a flat white face with only a faint
// dim ring round it) the glow every lit lamp in the shop gives the eye: a hot white middle, a soft halo out round it in the lamp's own
// colour, and on the bright ones a four-pointed star (two long thin streaks across, as a camera's lens makes of a bright point by night).
// All of them one mesh, one program (a quad for each lamp, drawn added, turned to the camera in its program), made as the page loads (rule 7:
// none made in service); no light of its own (rule 6). Each lamp puts itself in (useFlare) with where it is, its look and how lit it is; each
// frame the quads are laid out here: as lit as the lamp, less seen from its side or behind it (a floodlight's, a sign's), the star only by
// night and only on what's lit, and dimmed as someone stands between it and the eye (their upright, measured every few frames against the
// line to each lamp: no ray cast into the scene). What's in front of a lamp hides its glow there as it does any other thing (drawn against
// the depth), the quad brought a little toward the eye so the lamp's own body and the wall behind it don't cut it.
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NO_RAY } from '@/scene/interact/pickable'
import { warmLater } from '@/scene/render/Prewarm'

/** how a lamp's glow looks: its colour; its halo's radius (the scene's units) and strength; its hot middle's strength (white); its star's
 * strength, the length of each of its arms (the scene's units) and how thin (0 a hair .. 1 broad); how much it twinkles; the way it faces
 * in its own frame (none: alike all round) and how far round to its side it's still seen (the cosine its glow's gone by: -1 seen from
 * behind too, 0 gone side on); `both`: lit on both its faces (a sign's pane), only its edge not seen */
export type FlareLook = {
  colour: string
  halo: number
  haloK: number
  core: number
  star: number
  arm: number
  thin: number
  twinkle?: number
  face?: THREE.Vector3Tuple
  backBy?: number
  both?: boolean
}
type Flare = { at: THREE.Object3D; off: THREE.Vector3; look: FlareLook; colour: THREE.Color; face: THREE.Vector3 | null; lit: () => number; k: number; vis: number; phase: number }
/** a figure that can stand between a lamp and the eye: its feet, how tall and how broad (the scene's units) */
export type Blocker = { x: number; y: number; z: number; h: number; r: number }

const FLARES: Flare[] = []
/** who can stand in the way (the shop's people, put in by the shop: scene/ knows none of them), written into `out` from the start, how many */
let blockers: (out: Blocker[]) => number = () => 0
export const setFlareBlockers = (f: (out: Blocker[]) => number) => { blockers = f }

/** the most lamps at once (each a quad) */
const MAX = 96
/** how far each quad's brought toward the eye (the scene's units): past its lamp's shade and the wall it's on, short of anyone near it */
const PULL = 0.22
/** how often (frames) who's in the way is measured, and how fast the glow follows it (a second's share) */
const BLOCK_EVERY = 3, BLOCK_EASE = 10
/** how fast the night comes into the stars (by the hour: the page's data-theme), and a lamp's glow follows its switch (a second's share) */
const DARK_EASE = 1.5, LIT_EASE = 8

const vert = /* glsl */ `
attribute vec4 aShape;
attribute vec4 aAmp;
attribute vec3 aColour;
uniform float uTime;
varying vec2 vAt;
varying vec4 vShape;
varying vec4 vAmp;
varying vec3 vColour;
void main() {
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float d = length(mv.xyz);
  // (brought toward the eye, its size kept as it's seen)
  float pull = min(aShape.w, d * 0.5);
  vec3 near = mv.xyz - normalize(mv.xyz) * pull;
  float k = length(near) / max(d, 1e-4);
  float tw = 1.0 + aAmp.w * (0.06 * sin(uTime * 2.3 + aColour.r * 17.0 + aShape.x * 41.0) + 0.04 * sin(uTime * 5.9 + aShape.y * 23.0));
  // (a lens draws its star about as long however near the lamp: up close it doesn't outgrow a share of the view; the halo, the air's
  // glow round the lamp, may fill more of it; item 1726: the star's share halved with its length, 0.2 to 0.1)
  float arm = min(aShape.y, d * 0.1) * tw;
  float halo = min(aShape.x, d * 0.3);
  float R = max(halo, arm);
  vAt = position.xy * R;
  vShape = vec4(halo, arm, aShape.z, R);
  vAmp = vec4(aAmp.xyz, tw);
  vColour = aColour;
  gl_Position = projectionMatrix * vec4(near + vec3(position.xy * R * k, 0.0), 1.0);
}`
const frag = /* glsl */ `
varying vec2 vAt;
varying vec4 vShape;
varying vec4 vAmp;
varying vec3 vColour;
void main() {
  float r = length(vAt), h = max(vShape.x, 1e-4);
  float q = r / h;
  // (the halo: a soft round glow, a long faint skirt under a brighter middle)
  float halo = vAmp.x * (0.55 * exp(-q * q * 4.5) + 0.45 * exp(-q * 3.2));
  // (the hot middle: white, small)
  float core = vAmp.y * exp(-q * q * 60.0);
  // (the star: a streak along each of the view's axes, thin, fading out to its tip)
  float L = max(vShape.y, 1e-4), w = L * (0.006 + 0.03 * vShape.z);
  float sx = exp(-abs(vAt.y) / w) * pow(max(0.0, 1.0 - abs(vAt.x) / L), 2.2);
  float sy = exp(-abs(vAt.x) / w) * pow(max(0.0, 1.0 - abs(vAt.y) / L), 2.2);
  float star = vAmp.z * (sx + sy) * vAmp.w;
  // (nothing past the quad's edge)
  float edge = 1.0 - smoothstep(0.85, 1.0, r / vShape.w);
  vec3 c = vColour * (halo + star) + vec3(core + star * 0.35);
  gl_FragColor = vec4(c * edge, 1.0);
}`

const MATERIAL = new THREE.ShaderMaterial({
  vertexShader: vert, fragmentShader: frag, uniforms: { uTime: { value: 0 } },
  transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
  // (added light only: the canvas's alpha left as it was, so where the sky is the page's own picture behind the canvas (alpha 0) the quad
  // doesn't cover it in black; three's additive blending would write the quad's alpha there too)
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
})
MATERIAL.name = 'LightFlare'

/** put a lamp's glow in while it's drawn: at `at` (its object, and `off` in its frame), looking `look`, lit `lit()` (0 out .. 1 lit) */
export function addFlare(at: THREE.Object3D, look: FlareLook, lit: () => number, off: THREE.Vector3Tuple = [0, 0, 0]) {
  const f: Flare = { at, off: new THREE.Vector3(...off), look, colour: new THREE.Color(look.colour), face: look.face ? new THREE.Vector3(...look.face).normalize() : null,
    lit, k: -1, vis: 1, phase: Math.random() }
  FLARES.push(f)
  return () => { const i = FLARES.indexOf(f); if (i >= 0) FLARES.splice(i, 1) }
}
/** (a hook) a lamp's glow at the object in `ref` while it's drawn; `look` and `lit` read as they are each frame */
export function useFlare(ref: RefObject<THREE.Object3D | null>, look: FlareLook, lit: () => number, off?: THREE.Vector3Tuple) {
  const live = useRef({ look, lit })
  live.current.look = look
  live.current.lit = lit
  useEffect(() => {
    const o = ref.current
    if (!o) return
    return addFlare(o, live.current.look, () => live.current.lit(), off)
    // (put in once: its look and lit read through `live`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref])
}

/** (dev) how many are lit, and each one's place, lit, seen and blocked */
const seen = { n: 0, list: [] as { at: number[]; lit: number; vis: number }[] }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __flares?: unknown }).__flares = () => ({ n: seen.n, of: FLARES.length, list: seen.list })

/** (segSeg's answer, one kept: nothing made each frame) how near, and how far along the eye's line (0 the eye .. 1 the lamp) */
const NEAR = { d: 0, s: 0 }
const segSeg = (() => {
  // (the nearest the segment p..q comes to the upright a..a+h (a point and a height): the line from the eye to a lamp and someone's middle)
  const d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), r = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3()
  return (p: THREE.Vector3, q: THREE.Vector3, ax: number, ay: number, az: number, h: number) => {
    d1.subVectors(q, p); d2.set(0, h, 0); r.set(p.x - ax, p.y - ay, p.z - az)
    const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b
    let s = den > 1e-9 ? THREE.MathUtils.clamp((b * f - c * e) / den, 0, 1) : 0
    let t = (b * s + f) / e
    if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1) } else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((b - c) / a, 0, 1) }
    c1.copy(p).addScaledVector(d1, s); c2.set(ax, ay + h * t, az)
    NEAR.d = c1.distanceTo(c2); NEAR.s = s
    return NEAR
  }
})()

/** the one mesh all the shop's lamps' glows are drawn in (mounted once, from the first) */
export function LightFlares() {
  const mesh = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2) as unknown as THREE.InstancedBufferGeometry)
    g.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aAmp', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aColour', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage))
    const m = new THREE.InstancedMesh(g, MATERIAL, MAX)
    m.count = 0
    m.frustumCulled = false
    // (turned and grown in its program: drawn whatever the view's culling makes of its matrices)
    m.userData.cullFree = true
    m.renderOrder = 10
    m.raycast = NO_RAY
    m.name = 'LightFlares'
    return m
  }, [])
  useEffect(() => { warmLater(mesh); return () => { mesh.geometry.dispose() } }, [mesh])
  const w = useMemo(() => ({ p: new THREE.Vector3(), cam: new THREE.Vector3(), dir: new THREE.Vector3(), to: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(),
    frame: 0, dark: -1, block: [] as Blocker[] }), [])
  useFrame(({ camera, clock }, dt) => {
    MATERIAL.uniforms.uTime.value = clock.elapsedTime
    const night = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 1 : 0
    w.dark = w.dark < 0 ? night : w.dark + (night - w.dark) * Math.min(1, dt * DARK_EASE)
    camera.getWorldPosition(w.cam)
    const measure = (w.frame++ % BLOCK_EVERY) === 0
    let nb = 0
    if (measure) { while (w.block.length < 64) w.block.push({ x: 0, y: 0, z: 0, h: 0, r: 0 }); nb = blockers(w.block) }
    const shape = mesh.geometry.attributes.aShape as THREE.InstancedBufferAttribute, amp = mesh.geometry.attributes.aAmp as THREE.InstancedBufferAttribute
    const col = mesh.geometry.attributes.aColour as THREE.InstancedBufferAttribute
    const S = shape.array as Float32Array, A = amp.array as Float32Array, C = col.array as Float32Array
    let n = 0
    seen.list.length = 0
    for (const f of FLARES) {
      if (n >= MAX) break
      const want = f.lit()
      f.k = f.k < 0 ? want : f.k + (want - f.k) * Math.min(1, dt * LIT_EASE)
      const lit = f.k
      if (lit <= 0.003 || !f.at.parent) continue
      f.at.updateWorldMatrix(true, false)
      w.p.copy(f.off).applyMatrix4(f.at.matrixWorld)
      // (seen from before it all of it, from its side less, from behind it none)
      let face = 1
      if (f.face) {
        w.dir.copy(f.face).transformDirection(f.at.matrixWorld)
        const cos = w.dir.dot(w.to.subVectors(w.cam, w.p).normalize())
        face = f.look.both ? THREE.MathUtils.smoothstep(Math.abs(cos), 0.05, 0.5) : THREE.MathUtils.smoothstep(cos, f.look.backBy ?? -0.2, 0.6)
      }
      // (someone between it and the eye: their upright nearer than their breadth to the line, short of the lamp)
      if (measure) {
        let v = 1
        for (let i = 0; i < nb; i++) {
          const b = w.block[i]
          const { d, s } = segSeg(w.cam, w.p, b.x, b.y, b.z, b.h)
          if (s > 0.97) continue
          v = Math.min(v, THREE.MathUtils.smoothstep(d, b.r * 0.55, b.r * 1.15))
        }
        f.vis = f.vis + (v - f.vis) * Math.min(1, dt * BLOCK_EVERY * BLOCK_EASE)
      }
      const k = lit * face * f.vis
      if (k <= 0.003) continue
      const L = f.look
      w.m.makeTranslation(w.p.x, w.p.y, w.p.z)
      mesh.setMatrixAt(n, w.m)
      S[n * 4] = L.halo; S[n * 4 + 1] = L.arm; S[n * 4 + 2] = L.thin; S[n * 4 + 3] = PULL
      // (by day a lamp's halo is faint against the day's light and it has no star)
      A[n * 4] = L.haloK * k * (0.35 + 0.65 * w.dark); A[n * 4 + 1] = L.core * k * (0.4 + 0.6 * w.dark); A[n * 4 + 2] = L.star * k * w.dark; A[n * 4 + 3] = L.twinkle ?? 1
      C[n * 3] = f.colour.r; C[n * 3 + 1] = f.colour.g; C[n * 3 + 2] = f.colour.b
      if (import.meta.env?.DEV) seen.list.push({ at: [+w.p.x.toFixed(2), +w.p.y.toFixed(2), +w.p.z.toFixed(2)], lit: +lit.toFixed(2), vis: +f.vis.toFixed(2) })
      n++
    }
    seen.n = n
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    shape.needsUpdate = amp.needsUpdate = col.needsUpdate = true
  })
  return <primitive object={mesh} />
}
