import * as THREE from 'three'
import type { RainMap } from '@/game/world/rainHit'

/**
 * (Item 1929, the owner's 「打在這些物件也會有不同變化」, 「雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」) What the rain leaves on what it comes
 * down on: a film laid over the bins, the menu board, the stone lantern, and over each umbrella up out there. They stood as dry as ever, however hard
 * it rained. Each is wetted by what it's of:
 *   - a plastic lid: hardly darker; the drops stand on it in beads, rings run out in the water on it, and it runs down the sides in quick threads (the food
 *     waste's enamelled iron the same: item 1944)
 *   - the board's wood: the first drops leave dark marks, more and more till they join; soaked from the top down
 *   - the lantern's granite: the same, darker still, its rings hardly to be seen, the water creeping down it
 *   - an umbrella's cloth: a shade darker, threads of water from its tip down to its rim
 * Drawn over them by itself, in one draw for all that stands there and one for the umbrellas, and only while they're wet: their own materials are left
 * as they are, so they go on being drawn with the rest of the room's (WorldBatch), and cost nothing on a dry day. What it darkens it takes from the
 * picture under it (its alpha), what it lights it adds (its colour): one blend.
 */
export type FilmKind = 'plastic' | 'metal' | 'wood' | 'stone'
const KIND_AT: Record<FilmKind, number> = { plastic: 0, metal: 0, wood: 1, stone: 2 }
/** how many things it can lie on (item 1976: the yard's as well) */
const MOST = 12

/** what both films share: the time, how hard it's raining, the colour of the light on the water (the sky's) */
export const FILM = { uTime: { value: 0 }, uRain: { value: 0 }, uGlint: { value: new THREE.Color('#9fb4cc') } }
/** and each thing: how wet (0..1), what it's of, how high its top is; a round one's middle and how far out its side is (0: it's not round) */
const THING = { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }
const ROUND = { value: Array.from({ length: MOST }, () => new THREE.Vector3()) }
/** and what keeps it off them: how high what's out there is, seen from above (doorRain's map of it: its corner and size), and the front's own eave (from x to
 * x, out to z, back to z: item 1976, the yard's behind it) */
const OVER = { uOver: { value: null as THREE.DataTexture | null }, uMap: { value: new THREE.Vector4() }, uEave: { value: new THREE.Vector4() } }
/** the map as it is now, handed to the film (`eave` once) */
export function filmOver(m: RainMap, eave: readonly [number, number, number, number]) {
  let t = OVER.uOver.value
  if (!t) {
    t = OVER.uOver.value = new THREE.DataTexture(new Uint16Array(m.nx * m.nz), m.nx, m.nz, THREE.RedFormat, THREE.HalfFloatType)
    t.minFilter = t.magFilter = THREE.LinearFilter
    OVER.uMap.value.set(m.x0, m.z0, 1 / (m.nx * m.cell), 1 / (m.nz * m.cell))
    OVER.uEave.value.set(...eave)
  }
  const to = t.image.data as unknown as Uint16Array
  for (let q = 0; q < to.length; q++) to[q] = THREE.DataUtils.toHalfFloat(m.on[q] ? m.top[q] : -9)
  t.needsUpdate = true
}

const COMMON = /* glsl */ `
uniform float uTime;
uniform float uRain;
uniform vec3 uGlint;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
// a round mark, its edge never finer than the screen can show
float disc(float d, float r, float soft) { return 1.0 - smoothstep(r - soft, r + soft, d); }
`
const BLEND: THREE.ShaderMaterialParameters = {
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
}

/** the film over what stands there: its points in the drips' frame (doorRain's: x along the front, y up, z out; twice the metres) */
export const thingFilm = () => new THREE.ShaderMaterial({
  ...BLEND, name: 'rain-film',
  uniforms: { ...FILM, ...OVER, uThing: THING, uRound: ROUND },
  vertexShader: /* glsl */ `
attribute float thing;
uniform vec4 uThing[${MOST}];
uniform vec3 uRound[${MOST}];
varying vec3 vP;
varying vec3 vN;
varying vec4 vT;
varying vec3 vR;
void main() {
  int which = int(thing + 0.5);
  vP = position; vN = normal; vT = vec4(uThing[which].xyz, thing); vR = uRound[which];
  gl_Position = vT.x > 0.004 ? projectionMatrix * modelViewMatrix * vec4(position, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`,
  fragmentShader: /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec4 vT;
varying vec3 vR;
${COMMON}
uniform sampler2D uOver;
uniform vec4 uMap;
uniform vec4 uEave;
// how far along its side: along the wall it's in; round a round one's middle
float along(vec3 n) { return vR.z > 0.0 ? atan(vP.x - vR.x, vP.z - vR.y) * vR.z : dot(vP.xz, normalize(vec2(n.z, -n.x) + 1e-5)); }
// whether the rain gets at it there: not under the front's eave (a ragged edge to it), nor close under a part of itself that's out over it (the
// lantern's roof over its paper, the board's over its slate): wetter the farther down from that, as it blows in
float open(vec3 n) {
  float in1 = min(min(vP.x - uEave.x, uEave.y - vP.x), min(uEave.z - vP.z, vP.z - uEave.w)) + 0.07 * (h1(floor(vec2(vP.x + vP.z, vP.y) / 0.045)) - 0.5);
  float over = texture2D(uOver, (vP.xz + (n.y > 0.42 ? vec2(0.0) : normalize(n.xz + 1e-5) * 0.07) - uMap.xy) * uMap.zw).r - vP.y;
  return (1.0 - smoothstep(-0.04, 0.06, in1)) * (1.0 - smoothstep(0.05, 0.12, over) * (1.0 - smoothstep(0.3, 0.9, over)));
}
// the drops stood on plastic: in squares \`wide\` across some have one, of all sizes, coming as it's wetted; dark round the edge, the sky in it (x: dark, y: light)
vec2 beads(vec2 p, float wide, float big, float some, float seed, float wet) {
  vec2 g = p / wide, id = floor(g), r = h2(id + seed);
  float u = h1(id * 1.31 + seed), size = big * (0.3 + 0.7 * u * u) * smoothstep(r.y * 0.8, r.y * 0.8 + 0.2, wet) * step(h1(id * 0.77 + seed + 5.0), some);
  vec2 off = (g - id - 0.25 - 0.5 * r) * wide;
  off.x *= 1.0 + 0.35 * (r.x - 0.5);
  float d = length(off), soft = 0.0011, there = step(0.0008, size);
  return there * vec2(disc(d, size, soft) * smoothstep(size * 0.3, size, d), disc(length(off - vec2(-0.25, 0.3) * size), size * 0.36, soft) + 0.22 * disc(d, size * 0.9, soft));
}
void main() {
  float wet = vT.x, kind = vT.y, seed = vT.w * 17.0;
  vec3 n = normalize(vN);
  // (how much of the picture a dot of the screen takes in: what's finer than that is left out, not shimmering)
  float px = max(length(dFdx(vP)), length(dFdy(vP)));
  float fine = 1.0 - smoothstep(0.005, 0.014, px), mid = 1.0 - smoothstep(0.02, 0.06, px);
  float dark = kind > 1.5 ? 0.5 : kind > 0.5 ? 0.42 : 0.14, rings = kind > 1.5 ? 0.3 : kind > 0.5 ? 0.55 : 0.8;
  float shade = 0.0, lit = 0.0, bare = open(n);
  if (bare < 0.01) discard;
  if (n.y > 0.42) {
    // the marks of the drops, each in its own place and wet at its own moment, spreading till they join
    vec2 g = vP.xz / 0.085, id = floor(g), f = g - id;
    float soaked = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 q = id + vec2(float(i), float(j)), r = h2(q + seed);
      float grown = smoothstep(r.x * 0.72, r.x * 0.72 + 0.28, wet);
      soaked = max(soaked, disc(length(f - vec2(float(i), float(j)) - 0.2 - 0.6 * r), 1.25 * grown, 0.12) * step(0.001, grown));
    }
    shade = dark * mix(wet, soaked, mid);
    // the water standing on it: soft patches of the sky's light
    vec2 w = vP.xz * 7.0;
    float pool = sin(w.x * 1.3 + 1.7 * sin(w.y * 0.9 + seed)) * sin(w.y * 1.1 + 1.3 * sin(w.x * 0.7 + seed * 2.0));
    lit += (0.05 + 0.13 * smoothstep(0.3, 0.5, pool)) * rings * smoothstep(0.5, 1.0, wet) * n.y;
    // rings running out in it where the drops come down
    for (int l = 0; l < 2; l++) {
      vec2 o = l == 0 ? vec2(0.0) : vec2(0.53, 0.37), c = vP.xz / 0.15 + o, k = floor(c);
      float t = uTime * (1.7 + 0.5 * h1(k + seed)) + 9.0 * h1(k * 1.7 + seed), turn = floor(t), ph = t - turn;
      vec2 at = 0.3 + 0.4 * h2(k + turn * 3.7 + seed);
      float d = length(c - k - at) * 0.15, r = 0.006 + 0.034 * (1.0 - (1.0 - ph) * (1.0 - ph));
      lit += fine * rings * 0.8 * step(h1(k - turn * 1.3 + seed), 0.2 + 0.7 * uRain) * step(0.02, uRain) * (1.0 - ph) * (1.0 - ph) * (1.0 - smoothstep(0.0, 0.0032, abs(d - r)));
    }
  } else {
    // down the sides: along the wall, and down it from its top
    float s = along(n), down = max(0.0, vT.z - vP.y);
    // (wood and stone wet from the top down, farther in some places than in others)
    float reach = 1.9 * wet - 0.35 * h1(vec2(floor(s / 0.06), seed)) - 0.2 * h1(vec2(floor(s / 0.023), seed + 3.0));
    shade = dark * 0.85 * smoothstep(down - 0.1, down + 0.1, reach);
    // threads of water: one in each strip, running down by fits and starts, thinning out behind it
    for (int l = 0; l < 2; l++) {
      float wide = l == 0 ? 0.052 : 0.083, u = s / wide + (l == 0 ? 0.0 : 0.41), col = floor(u);
      vec2 r = h2(vec2(col, seed + float(l) * 7.0));
      float far = 0.75 + 0.7 * r.y, t = uTime * (kind > 1.5 ? 0.11 : kind > 0.5 ? 0.17 : 0.34) * (0.7 + 0.6 * r.x) / far + r.y * 5.0;
      float turn = floor(t), ph = t - turn;
      float going = step(h1(vec2(col + turn * 5.3, seed)), 0.18 + 0.62 * uRain) * step(0.02, uRain) * smoothstep(0.2, 0.6, wet);
      float head = far * (ph + 0.05 * sin(ph * 25.0)), d = down - head;
      float x = (u - col - 0.5 - 0.08 * sin(down * 8.0 + r.x * 40.0) - 0.035 * sin(down * 29.0 + r.y * 50.0)) * wide;
      float drop = disc(length(vec2(x, d * 0.5)), 0.0036 + 0.0016 * r.x, 0.0012), trail = step(d, 0.0) * smoothstep(-0.34, 0.0, d) * (1.0 - smoothstep(0.0009, 0.0028, abs(x))) * (0.55 + 0.45 * sin(down * 120.0 + r.x * 20.0));
      lit += going * fine * (0.5 * drop + 0.26 * trail);
      shade = max(shade, going * fine * 0.18 * max(drop, trail));
    }
  }
  if (kind < 0.5) {
    vec2 p = n.y > 0.42 ? vP.xz : vec2(along(n), vP.y);
    vec2 b = beads(p, 0.055, 0.0092, 0.34, seed + 11.0, wet) + beads(p + 0.017, 0.026, 0.0042, 0.5, seed + 23.0, wet);
    shade = max(shade, 0.34 * b.x * fine);
    lit += 0.42 * b.y * fine;
  }
  shade *= bare; lit *= bare;
  if (shade + lit < 0.003) discard;
  gl_FragColor = vec4(uGlint * lit, shade);
}`,
})

/** the film over the umbrellas: an instance each, in its canopy's own frame (its tip at the middle, up; its rim `r` out) */
export const canopyFilm = (r: number) => new THREE.ShaderMaterial({
  ...BLEND, name: 'rain-film-canopy',
  uniforms: { ...FILM },
  vertexShader: /* glsl */ `
attribute vec3 wet;
varying vec3 vQ;
varying float vWet;
varying float vSeed;
varying float vCloth;
varying float vShown;
#ifndef USE_COLOR
attribute vec3 color;
#endif
void main() {
  // (how wet its cloth is, its own number, how much of it shows)
  vQ = position; vWet = wet.x; vSeed = wet.y; vShown = wet.z;
  // (its ink line's points are the only dark ones: left as they are; its underside dry)
  vCloth = step(0.2, color.r + color.g + color.b);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,
  fragmentShader: /* glsl */ `
varying vec3 vQ;
varying float vWet;
varying float vSeed;
varying float vCloth;
varying float vShown;
${COMMON}
void main() {
  if (vWet < 0.01 || vCloth < 0.99 || !gl_FrontFacing) discard;
  float out1 = length(vQ.xz) / ${r.toFixed(4)}, a = atan(vQ.x, vQ.z) / 6.2831853 + 0.5;
  float px = max(length(dFdx(vQ)), length(dFdy(vQ))), fine = 1.0 - smoothstep(0.006, 0.018, px);
  float shade = 0.0, lit = 0.0;
  // the marks of the first drops, joining till it's all a shade darker
  vec2 g = vQ.xz / 0.05, id = floor(g), f = g - id;
  float soaked = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 q = id + vec2(float(i), float(j)), k = h2(q + vSeed);
    float grown = smoothstep(k.x * 0.7, k.x * 0.7 + 0.3, vWet);
    soaked = max(soaked, disc(length(f - vec2(float(i), float(j)) - 0.2 - 0.6 * k), 1.25 * grown, 0.14) * step(0.001, grown));
  }
  shade = 0.2 * soaked;
  // the taut cloth's sheen: a streak of the sky down each of its eight gores
  float gore = abs(fract(a * 8.0) - 0.5) * 2.0;
  lit += 0.2 * vWet * smoothstep(0.62, 0.8, gore) * smoothstep(0.15, 0.4, out1) * (1.0 - smoothstep(0.75, 0.95, out1));
  // threads of water from the tip down to the rim, quicker the lower they are
  for (int l = 0; l < 2; l++) {
    float n = l == 0 ? 24.0 : 40.0, u = a * n + (l == 0 ? 0.0 : 0.37), col = floor(u);
    vec2 k = h2(vec2(col, vSeed + float(l) * 5.0));
    float t = uTime * (0.55 + 0.5 * k.x) + 7.0 * k.y, turn = floor(t), ph = t - turn, head = 0.12 + 1.0 * ph * (0.55 + 0.45 * ph);
    float going = step(h1(vec2(col + turn * 3.1, vSeed)), 0.15 + 0.65 * uRain) * step(0.02, uRain) * vWet;
    float x = (u - col - 0.5 - 0.15 * sin(out1 * 23.0 + k.x * 30.0)) / n * 6.2831853 * out1 * ${r.toFixed(4)}, d = (out1 - head) * ${r.toFixed(4)};
    float bead = disc(length(vec2(x, d * 0.7)), 0.006, 0.0016), thread = step(d, 0.0) * smoothstep(-0.13, 0.0, d) * (1.0 - smoothstep(0.0012, 0.0036, abs(x)));
    lit += going * fine * (0.8 * bead + 0.45 * thread);
  }
  // the drops striking it: a burst of light, a moment each
  vec2 c = vQ.xz / 0.09, m = floor(c);
  float t = uTime * 2.6 + 9.0 * h1(m + vSeed), turn = floor(t), ph = t - turn;
  float d = length(c - m - 0.25 - 0.5 * h2(m + turn * 2.9 + vSeed)) * 0.09;
  lit += fine * 0.8 * step(h1(m - turn * 1.7 + vSeed), 0.15 + 0.7 * uRain) * step(0.02, uRain) * (1.0 - ph) * (1.0 - smoothstep(0.0, 0.004, abs(d - 0.004 - 0.02 * ph)));
  shade *= vShown; lit *= vShown;
  if (shade + lit < 0.003) discard;
  gl_FragColor = vec4(uGlint * lit, shade);
}`,
})

/** what the things' film lies on, a stretch of its points each, as many as it's ever had there; none of them drawn while it's `thing`'s wetness is 0 */
export class ThingFilm {
  readonly geometry = new THREE.BufferGeometry()
  readonly mesh: THREE.Mesh
  private parts: { at: Float32Array; n: Int8Array }[] = []
  constructor(kinds: readonly FilmKind[]) {
    for (let i = 0; i < kinds.length; i++) { this.parts.push({ at: new Float32Array(0), n: new Int8Array(0) }); THING.value[i].set(0, KIND_AT[kinds[i]], 0, 0) }
    this.lay()
    this.mesh = new THREE.Mesh(this.geometry, thingFilm())
    this.mesh.name = 'rain-film'
    this.mesh.frustumCulled = false
    this.mesh.castShadow = this.mesh.receiveShadow = false
    this.mesh.raycast = () => {}
    this.mesh.visible = false
    this.mesh.userData.noWorld = true
  }
  /** the `i`-th thing's surface as it stands: `at` its triangles' corners, `n` the ways they face (bytes); `top` how high it is; one that's `round`, run
   * down about its middle */
  set(i: number, at: Float32Array, n: Int8Array, top: number, round = false) {
    this.parts[i] = { at, n }
    THING.value[i].z = top
    if (round && at.length) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
      for (let k = 0; k < at.length; k += 3) { x0 = Math.min(x0, at[k]); x1 = Math.max(x1, at[k]); z0 = Math.min(z0, at[k + 2]); z1 = Math.max(z1, at[k + 2]) }
      ROUND.value[i].set((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0 + z1 - z0) / 4)
    } else ROUND.value[i].set(0, 0, 0)
    this.lay()
  }
  /** how wet the `i`-th is (0: none of it drawn) */
  wet(i: number, k: number) { THING.value[i].x = k }
  /** (all of them laid one after another: rare, as they come in and as one's moved) */
  private lay() {
    let count = 0
    for (const p of this.parts) count += p.at.length / 3
    const at = new Float32Array(Math.max(3, count) * 3), n = new Int8Array(Math.max(3, count) * 4), thing = new Float32Array(Math.max(3, count))
    let v = 0
    this.parts.forEach((p, i) => {
      at.set(p.at, v * 3)
      for (let k = 0; k < p.at.length / 3; k++) { for (let c = 0; c < 3; c++) n[(v + k) * 4 + c] = p.n[k * 3 + c]; thing[v + k] = i }
      v += p.at.length / 3
    })
    const g = this.geometry
    g.dispose()
    g.setAttribute('position', new THREE.BufferAttribute(at, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true))
    g.setAttribute('thing', new THREE.BufferAttribute(thing, 1))
    g.setDrawRange(0, count)
  }
  dispose() { this.geometry.dispose(); (this.mesh.material as THREE.Material).dispose() }
}
