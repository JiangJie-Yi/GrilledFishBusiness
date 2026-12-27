// (item 1712, the owner's 「增加光源的擬真感，及十字光暈」, his shot the floodlight on the shop front by night: a flat white face with only a faint
// dim ring round it) the glow every lit lamp in the shop gives the eye. Since item 1998 (the owner's 「光暈目前是十字，這部份改掉有點陽春老套 ; 有點高級感的
// 光源，像3A大作一樣，某些角度時而會有橫線光束，時而會有紅霞光」) the four-pointed star's gone; what a good film lens makes of a lamp by night is there:
//   - always: a hot middle, and round it the glow in the lamp's own colour, bright close in and thinning a long way out, no edge to it
//   - from some sides of it a streak across: long, a hair thin, cold white going to blue, gone at both its ends
//   - from others a red haze round it: orange within, deep red out, fuller on the side toward the picture's middle
// Which of the two, and how much, comes from where the lamp's seen from alone (game/world/lensLook): they come and go as the view goes round, and
// stand still when it does.
// All of them one mesh, one program (a quad for each lamp, drawn added, turned to the camera in its program), made as the page loads (rule 7:
// none made in service); no light of its own (rule 6). Each lamp puts itself in (useFlare) with where it is, its look and how lit it is; each
// frame the quads are laid out here: as lit as the lamp, less seen from its side or behind it (a floodlight's, a sign's), the streak and the haze only
// by night and only on what's lit, and dimmed as someone stands between it and the eye (their upright, measured every few frames against the
// line to each lamp: no ray cast into the scene). What's in front of a lamp hides its glow there as it does any other thing (drawn against
// the depth), the quad brought a little toward the eye so the lamp's own body and the wall behind it don't cut it.
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { lensLook } from '@/game/world/lensLook'
import { NO_RAY } from '@/scene/interact/pickable'
import { warmLater } from '@/scene/render/Prewarm'

/** how a lamp's glow looks: its colour; its halo's radius (the scene's units) and strength; its hot middle's strength (white); its streak's strength at its
 * brightest, how far it reaches to either side (the scene's units; 0: none, a lamp indoors) and how thick it is (0 a hair .. 1 a finger); its red haze's
 * strength at its brightest; `turn`: its own share of a turn (which sides of it they're seen from: game/world/lensLook); how much its glow stirs (a flame's);
 * the way it faces in its own frame (none: alike all round) and how far round to its side it's still seen (the cosine its glow's gone by: -1 seen from
 * behind too, 0 gone side on); `both`: lit on both its faces (a sign's pane), only its edge not seen */
export type FlareLook = {
  colour: string
  halo: number
  haloK: number
  core: number
  streak: number
  reach: number
  thin: number
  rosy: number
  turn?: number
  stir?: number
  face?: THREE.Vector3Tuple
  backBy?: number
  both?: boolean
}
type Flare = { at: THREE.Object3D; off: THREE.Vector3; look: FlareLook; colour: THREE.Color; face: THREE.Vector3 | null; lit: () => number; k: number; vis: number; streak: number; rosy: number }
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
/** how fast the night comes into the streaks and the haze (by the hour: the page's data-theme), a lamp's glow follows its switch, and its streak and its haze
 * follow the view as it goes round (a second's share) */
const DARK_EASE = 1.5, LIT_EASE = 8, LENS_EASE = 9

const vert = /* glsl */ `
attribute vec4 aShape;
attribute vec4 aAmp;
attribute vec3 aColour;
uniform float uTime;
varying vec2 vAt;
varying vec3 vShape;
varying vec4 vAmp;
varying vec3 vColour;
varying vec2 vMid;
void main() {
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float d = length(mv.xyz);
  // (brought toward the eye, its size kept as it's seen)
  float pull = min(${PULL.toFixed(2)}, d * 0.5);
  vec3 near = mv.xyz - normalize(mv.xyz) * pull;
  float k = length(near) / max(d, 1e-4);
  // (a flame's glow stirs a little; a lamp's stands still)
  float stir = 1.0 + aShape.w * (0.022 * sin(uTime * 2.3 + aColour.g * 17.0 + aShape.x * 41.0) + 0.014 * sin(uTime * 5.9 + aShape.y * 23.0));
  // (a lens draws its streak about as long however near the lamp: up close it's never more than a share of the view, nor is the glow)
  float reach = min(aShape.y, d * 0.24);
  float halo = min(aShape.x, d * 0.3);
  // (as wide as the streak, no taller than the glow: nothing drawn over the sky for nothing)
  vec2 half2 = vec2(max(halo, reach * step(0.004, aAmp.z)), halo);
  vAt = position.xy * half2;
  vShape = vec3(halo, max(reach, 1e-4), aShape.z);
  vAmp = vec4(aAmp.x * stir, aAmp.yzw);
  vColour = aColour;
  vec4 c = projectionMatrix * vec4(near, 1.0);
  // (which way the picture's middle is from it, and how far)
  vMid = -c.xy / max(c.w, 1e-4);
  gl_Position = projectionMatrix * vec4(near + vec3(position.xy * half2 * k, 0.0), 1.0);
}`
const frag = /* glsl */ `
varying vec2 vAt;
varying vec3 vShape;
varying vec4 vAmp;
varying vec3 vColour;
varying vec2 vMid;
void main() {
  float r = length(vAt), q = r / max(vShape.x, 1e-4);
  // (out to nothing by the glow's own edge: no rim to be seen)
  float win = max(0.0, 1.0 - q * q); win *= win;
  // (the glow: close in it falls as light does with the distance, then a long thin skirt)
  float glow = vAmp.x * (0.70 / (1.0 + q * q * 70.0) + 0.42 * exp(-q * 3.3)) * win;
  // (the hot middle: white, its edge soft)
  float core = vAmp.y * (exp(-q * q * 95.0) + 0.30 * exp(-q * 13.0)) * win;
  vec3 c = vColour * glow + mix(vColour, vec3(1.0), 0.75) * core;
  // (the streak: thickest at the lamp, drawn out to nothing; never thinner than the screen can show, so it doesn't crawl)
  if (vAmp.z > 0.002) {
    float u = min(1.0, abs(vAt.x) / vShape.y), thick = vShape.y * (0.0055 + 0.020 * vShape.z) * (1.0 - 0.6 * u);
    float w = max(thick, fwidth(vAt.y) * 0.75), y = vAt.y / w, out1 = 1.0 - u;
    float line = exp(-y * y) * out1 * out1 * (0.30 + 0.70 / (1.0 + u * u * 26.0));
    float veil = exp(-abs(y) * 0.22) * 0.13 * out1 * out1 * out1 * win;
    vec3 cold = mix(vec3(0.42, 0.66, 1.0), mix(vColour, vec3(1.0), 0.55), exp(-u * 4.5));
    c += vAmp.z * (line * cold + veil * vec3(0.40, 0.62, 1.0));
  }
  // (the haze: a warm bloom falling off all the way out, wider than it's tall as a film lens draws it, and one arc of it lit up on the side toward the
  // picture's middle: orange within, deep red out; an even ring round it is a flat disc to the eye)
  if (vAmp.w > 0.002) {
    float p = length(vAt * vec2(0.96, 1.34)) / max(vShape.x, 1e-4), far = max(0.0, 1.0 - p * p);
    float side = dot(vAt / max(r, 1e-4), vMid / max(length(vMid), 1e-4)) * min(1.0, length(vMid) * 1.6);
    float e = (p - 0.50) / (p > 0.50 ? 0.28 : 0.19), arc = exp(-e * e) * smoothstep(-0.30, 1.0, side);
    vec3 red = mix(vec3(1.0, 0.42, 0.16), vec3(0.80, 0.05, 0.08), smoothstep(0.22, 0.72, p));
    c += vAmp.w * far * far * (1.05 * exp(-p * 3.0) + 0.95 * arc) * red;
  }
  // (a grain too fine to see, so the long skirt doesn't step on a dark wall)
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(max(c, 0.0), 1.0);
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
    lit, k: -1, vis: 1, streak: -1, rosy: 0 }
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

/** (dev) how many are lit, and each one's place, lit, seen and blocked, its streak's and its haze's share from here */
const seen = { n: 0, list: [] as { at: number[]; lit: number; vis: number; colour: string; streak: number; rosy: number }[] }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __flares?: unknown }).__flares = () => ({ n: seen.n, of: FLARES.length, list: seen.list, raw: FLARES })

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
  const w = useMemo(() => ({ p: new THREE.Vector3(), cam: new THREE.Vector3(), dir: new THREE.Vector3(), to: new THREE.Vector3(), look: new THREE.Vector3(), m: new THREE.Matrix4(), lens: { streak: 0, rosy: 0 },
    frame: 0, dark: -1, block: [] as Blocker[] }), [])
  useFrame(({ camera, clock }, dt) => {
    MATERIAL.uniforms.uTime.value = clock.elapsedTime
    const night = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 1 : 0
    w.dark = w.dark < 0 ? night : w.dark + (night - w.dark) * Math.min(1, dt * DARK_EASE)
    camera.getWorldPosition(w.cam)
    camera.getWorldDirection(w.look)
    const ahead = Math.atan2(w.look.x, w.look.z)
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
      w.to.subVectors(w.cam, w.p).normalize()
      if (f.face) {
        w.dir.copy(f.face).transformDirection(f.at.matrixWorld)
        const cos = w.dir.dot(w.to)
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
      // (its streak and its haze by where it's seen from; followed over a moment, so one view flown to from another doesn't snap)
      if (L.reach > 0) {
        const round = Math.atan2(w.to.x, w.to.z)
        let across = round + Math.PI - ahead
        across -= Math.round(across / (Math.PI * 2)) * Math.PI * 2
        const lens = lensLook(round, Math.asin(THREE.MathUtils.clamp(w.to.y, -1, 1)), across, L.turn ?? 0, w.lens), e = f.streak < 0 ? 1 : Math.min(1, dt * LENS_EASE)
        f.streak = Math.max(0, f.streak) + (lens.streak - Math.max(0, f.streak)) * e
        f.rosy += (lens.rosy - f.rosy) * e
      } else f.streak = 0
      w.m.makeTranslation(w.p.x, w.p.y, w.p.z)
      mesh.setMatrixAt(n, w.m)
      S[n * 4] = L.halo; S[n * 4 + 1] = L.reach; S[n * 4 + 2] = L.thin; S[n * 4 + 3] = L.stir ?? 0
      // (by day a lamp's halo is faint against the day's light and it has neither streak nor haze)
      A[n * 4] = L.haloK * k * (0.35 + 0.65 * w.dark); A[n * 4 + 1] = L.core * k * (0.4 + 0.6 * w.dark)
      A[n * 4 + 2] = L.streak * f.streak * k * w.dark; A[n * 4 + 3] = L.rosy * f.rosy * k * w.dark
      C[n * 3] = f.colour.r; C[n * 3 + 1] = f.colour.g; C[n * 3 + 2] = f.colour.b
      if (import.meta.env?.DEV) seen.list.push({ at: [+w.p.x.toFixed(2), +w.p.y.toFixed(2), +w.p.z.toFixed(2)], lit: +lit.toFixed(2), vis: +f.vis.toFixed(2), colour: L.colour, streak: +f.streak.toFixed(2), rosy: +f.rosy.toFixed(2) })
      n++
    }
    seen.n = n
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    shape.needsUpdate = amp.needsUpdate = col.needsUpdate = true
  })
  return <primitive object={mesh} />
}
