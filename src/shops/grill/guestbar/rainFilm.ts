import * as THREE from 'three'

/**
 * (Item 1929, the owner's 「打在這些物件也會有不同變化」, 「雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」) What the rain leaves on what it comes
 * down on: a film laid over the bins, the menu board, the stone lantern, and over each umbrella up out there. They stood as dry as ever, however hard
 * it rained. Each is wetted by what it's of:
 *   - a plastic lid: hardly darker; the drops stand on it in beads, rings run out in the water on it, and it runs down the sides in quick threads
 *   - the board's wood: the first drops leave dark marks, more and more till they join; soaked from the top down
 *   - the lantern's granite: the same, darker still, its rings hardly to be seen, the water creeping down it
 *   - an umbrella's cloth: a shade darker, threads of water from its tip down to its rim
 * Drawn over them by itself, in one draw for all that stands there and one for the umbrellas, and only while they're wet: their own materials are left
 * as they are, so they go on being drawn with the rest of the room's (WorldBatch), and cost nothing on a dry day. What it darkens it takes from the
 * picture under it (its alpha), what it lights it adds (its colour): one blend.
 */
export type FilmKind = 'plastic' | 'wood' | 'stone'
const KIND_AT: Record<FilmKind, number> = { plastic: 0, wood: 1, stone: 2 }
/** how many things it can lie on */
const MOST = 8

/** what both films share: the time, how hard it's raining, the colour of the light on the water (the sky's) */
export const FILM = { uTime: { value: 0 }, uRain: { value: 0 }, uGlint: { value: new THREE.Color('#9fb4cc') } }
/** and each thing: how wet (0..1), what it's of, how high its top is; a round one's middle and how far out its side is (0: it's not round) */
const THING = { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }
const ROUND = { value: Array.from({ length: MOST }, () => new THREE.Vector3()) }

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
  uniforms: { ...FILM, uThing: THING, uRound: ROUND },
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
// how far along its side: along the wall it's in; round a round one's middle
float along(vec3 n) { return vR.z > 0.0 ? atan(vP.x - vR.x, vP.z - vR.y) * vR.z : dot(vP.xz, normalize(vec2(n.z, -n.x) + 1e-5)); }
void main() {
  float wet = vT.x, kind = vT.y, seed = vT.w * 17.0;
  vec3 n = normalize(vN);
  // (how much of the picture a dot of the screen takes in: what's finer than that is left out, not shimmering)
  float px = max(length(dFdx(vP)), length(dFdy(vP)));
  float fine = 1.0 - smoothstep(0.008, 0.02, px), mid = 1.0 - smoothstep(0.02, 0.06, px);
  float dark = kind > 1.5 ? 0.46 : kind > 0.5 ? 0.4 : 0.12, rings = kind > 1.5 ? 0.35 : kind > 0.5 ? 0.6 : 1.0;
  float shade = 0.0, lit = 0.0;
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
    lit += 0.16 * rings * smoothstep(0.35, 0.5, pool) * smoothstep(0.5, 1.0, wet) * n.y;
    // rings running out in it where the drops come down
    for (int l = 0; l < 2; l++) {
      vec2 o = l == 0 ? vec2(0.0) : vec2(0.53, 0.37), c = vP.xz / 0.17 + o, k = floor(c);
      float t = uTime * (1.7 + 0.5 * h1(k + seed)) + 9.0 * h1(k * 1.7 + seed), turn = floor(t), ph = t - turn;
      vec2 at = 0.28 + 0.44 * h2(k + turn * 3.7 + seed);
      float d = length(c - k - at) * 0.17, r = 0.012 + 0.042 * ph;
      lit += fine * rings * 1.1 * step(h1(k - turn * 1.3 + seed), 0.25 + 0.75 * uRain) * step(0.02, uRain) * (1.0 - ph) * (1.0 - ph) * (1.0 - smoothstep(0.0, 0.0055, abs(d - r)));
    }
  } else if (n.y > -0.35) {
    // down the sides: along the wall, and down it from its top
    float s = along(n), down = max(0.0, vT.z - vP.y);
    // (wood and stone wet from the top down, farther in some places than in others)
    float reach = 1.9 * wet - 0.35 * h1(vec2(floor(s / 0.06), seed)) - 0.2 * h1(vec2(floor(s / 0.023), seed + 3.0));
    float wetTo = smoothstep(down - 0.1, down + 0.1, reach);
    shade = dark * 0.85 * wetTo;
    // threads of water: one in each strip, running down by fits and starts, a bead at its head
    for (int l = 0; l < 2; l++) {
      float wide = l == 0 ? 0.062 : 0.094, u = s / wide + (l == 0 ? 0.0 : 0.41), col = floor(u);
      vec2 r = h2(vec2(col, seed + float(l) * 7.0));
      float long = 0.75 + 0.7 * r.y, t = uTime * (kind > 1.5 ? 0.11 : kind > 0.5 ? 0.17 : 0.34) * (0.7 + 0.6 * r.x) / long + r.y * 5.0;
      float turn = floor(t), ph = t - turn;
      float going = step(h1(vec2(col + turn * 5.3, seed)), 0.18 + 0.62 * uRain) * step(0.02, uRain) * smoothstep(0.2, 0.6, wet);
      float head = long * (ph + 0.06 * sin(ph * 25.0)), d = down - head;
      float x = (u - col - 0.5 - 0.17 * sin(down * 19.0 + r.x * 40.0)) * wide;
      float bead = disc(length(vec2(x, d * 0.6)), 0.0085, 0.002), thread = step(d, 0.0) * smoothstep(-0.42, 0.0, d) * (1.0 - smoothstep(0.002, 0.0055, abs(x)));
      lit += going * fine * (0.75 * bead + 0.42 * thread);
      shade = max(shade, going * mid * 0.16 * max(bead, thread));
    }
  }
  // (what's stood in beads on plastic: a dark foot, a bright top, a few to a hand's breadth)
  if (kind < 0.5 && n.y > -0.2) {
    vec2 p = n.y > 0.42 ? vP.xz : vec2(along(n), vP.y);
    vec2 g = p / 0.043, id = floor(g), r = h2(id + seed + 11.0);
    float size = 0.0065 * (0.45 + 0.8 * r.x) * smoothstep(r.y * 0.8, r.y * 0.8 + 0.2, wet), soft = 0.0016;
    vec2 off = (g - id - 0.25 - 0.5 * r) * 0.043;
    float bead = disc(length(off), size, soft) * step(0.001, size) * fine;
    shade = max(shade, 0.2 * bead);
    lit += 0.7 * disc(length(off - vec2(-0.3, 0.35) * size), size * 0.42, soft) * step(0.001, size) * fine;
  }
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
