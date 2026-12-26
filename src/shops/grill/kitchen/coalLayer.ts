import * as THREE from 'three'
import { type Lay, SALT_FULL, SALT_REACH, SALT_TOP, type WayIn } from '@/game/kitchen/coalPile'
import { type Along, END_AT } from '@/game/kitchen/kindle'
import { charcoalMaterial, COLD, MODEL_LEN, type BinchotanKit } from './binchotanModel'

/**
 * The fire's charcoal drawn a few at a time: each of the kit's six stick shapes one instanced mesh for every stick of that shape on the fire
 * and one more for their ink, each of its six broken pieces one for the crumbs a burnt stick leaves. A stick's place, turn and size are its
 * instance's matrix, how it's burning its own vec4 (`instGlow`: how far it's caught, how much of its life it's had, its own luck, and how much
 * of it is left as it fades, which the material hashes), how far it's caught at its foot, its middle and its head (`instLit`, item 1943: it goes red from where the torch's flame falls on it or
 * a red one lies against it, and from there along its length), and how far off the place in the fire it's burning as is (`instWas`: a stick just raked
 * in, the look it had where it lay). Each stick was a mesh and a material of its own and its ink another: a bed of twenty
 * sticks, forty draws; now a dozen at most, the crumbs six more.
 *
 * How it burns is worked out bit by bit as it's drawn (BURN, item 1835: 「就像燒烤店裡大廚正在燒烤時會有的樣子」), as a real bed of binchotan does
 * (docs/DETAILS.md 「備長炭的排法」): every stick was one flat red through its cracks, the same at the fire's heart and out at its edge.
 */

/** how a stick (or a crumb) is burning: `lit` how far it's caught (0 black .. 1 through; a crumb 2: red wherever it's fallen), `spent` how much of its life it's had (0 .. 1: its ash
 * thicker as it goes, its fire out at the end), `own` its own luck (0 .. 1: how readily it catches and ashes over, no two alike), `left` how
 * much of it is left as it fades away (1: all of it), `at` the place it's burning as: where it lay, coming after it as it's moved */
export type StickLook = { lit: number; spent: number; own: number; left: number; at?: THREE.Vector3 }
export const stickLook = (lit = 0, spent = 0): StickLook => ({ lit, spent, own: Math.random(), left: 1 })

/** a stick as the layer draws it: its pose (`g`, which the fire moves), which of the six it is, its size against the model's, how it burns; `inst`,
 * which of its shape's instances it was drawn as this frame (-1: it wasn't); `tongs`, not on the fire yet (stood in the crate, or in the irons) */
export type CoalDrawn = { g: THREE.Object3D; shape: number; wide: number; long: number; look: StickLook; gone: boolean; inst?: number; tongs?: boolean
  /** how far it's caught along its length, toward where it points (its `yaw`); `back`: drawn the other way round, its model's head at its foot */
  along?: Along; back?: boolean }
/** a crumb: its pose, which of the six pieces, its length against the model's, how it burns */
export type CrumbDrawn = { m: THREE.Object3D; shape: number; sy: number; look: StickLook }

const STICKS_CAP = 48, CRUMBS_CAP = 40
/** how long the fire takes to a stick where it's been moved to (s: two thirds of the way): its black foot raked in stays black, then catches */
const TAKES_S = 9
/** the ink round a stick: its sides pushed out (not its ends, so the hollow ends stay open) */
const INK_OUT = new THREE.Matrix4().makeScale(1.07, 1, 1.07)

const UP = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3(), TOP = new THREE.Vector3(), SPIN = new THREE.Quaternion()
/** how a stick lies pointing `yaw` (in plan) and rising `slope` along its length, turned `roll` about it: 0 has its model's +x side (a split
 * one's split face) uppermost */
export function lieTo(out: THREE.Quaternion, yaw: number, slope: number, roll: number) {
  out.setFromUnitVectors(UP, DIR.set(Math.cos(yaw), slope, Math.sin(yaw)).normalize())
  TOP.copy(UP).applyQuaternion(SPIN.copy(out).invert())
  return out.multiply(SPIN.setFromAxisAngle(UP, Math.atan2(-TOP.z, TOP.x) + roll))
}
/** (item 1832) what `roll` a stick lying turned `q` has by that (as the irons let go of it) */
export function rollOf(q: THREE.Quaternion) {
  TOP.copy(UP).applyQuaternion(SPIN.copy(q).invert())
  return Math.atan2(TOP.z, TOP.x)
}

/** a stick posed as `g` is, told as one lying in the bed is (game/coalPile's Lay; its size and place `as`'s) */
export function lieOf(g: THREE.Object3D, as: Lay): Lay {
  DIR.copy(UP).applyQuaternion(g.quaternion)
  const flat = Math.hypot(DIR.x, DIR.z)
  return { ...as, x: g.position.x, y: g.position.y, z: g.position.z, yaw: Math.atan2(DIR.z, DIR.x), slope: DIR.y / Math.max(flat, 1e-6) }
}

/** something in the bed on its way from where it lay to where it lies now: from where, how far through it (0 .. 1; under 0 it's still waiting),
 * how long it takes (s), and, pushed in with the irons, the way it goes (coalPile's wayIn; without: it falls there) */
export type Slip = { p: THREE.Vector3; q: THREE.Quaternion; t: number; s: number; way?: WayIn }
export const slipOff = (g: THREE.Object3D, s: number, wait = 0, way?: WayIn): Slip => ({ p: g.position.clone(), q: g.quaternion.clone(), t: -wait / s, s, way })
/** it moved on by `delta` seconds toward (x, y, z) turned `q`: a stick gives, slowly at first, then goes, and stops where it lies; one pushed in
 * is eased there; a broken piece (`drops`) goes out from where it was and falls. Whether it's there */
export function slipOn(g: THREE.Object3D, l: Slip, delta: number, x: number, y: number, z: number, q: THREE.Quaternion, drops = false) {
  l.t = Math.min(1, l.t + delta / l.s)
  const t = Math.max(0, l.t), down = drops ? t * t : t * t * (2.2 - 1.2 * t)
  let over = drops ? 1 - (1 - t) ** 2 : down, h = l.p.y + (y - l.p.y) * down
  if (l.way) {
    const at = l.way.at, n = at.length - 1, k = t * t * (3 - 2 * t) * n, i = Math.min(n - 1, Math.floor(k)), a = at[i], b = at[i + 1]
    over = a[0] + (b[0] - a[0]) * (k - i)
    // (from where it is, should it have been on its way down there still)
    h = a[1] + (b[1] - a[1]) * (k - i) + (l.p.y - at[0][1]) * (1 - over)
  }
  g.position.set(l.p.x + (x - l.p.x) * over, h, l.p.z + (z - l.p.z) * over)
  g.quaternion.slerpQuaternions(l.q, q, over)
  return l.t >= 1
}

/** where the fire's hottest and how it's blown on, the whole bed's: its heart (x, z in the bed's frame), the seconds, and the fan on it (0 .. 1) */
export const HEARTH_HEAT = new THREE.Vector4(0, 0, 0, 0)

const num = (v: number) => v.toFixed(4)
/** (kept line for line with the look worked out beforehand, item 1835: each number tuned beside photographs of real beds) */
const BURN = /* glsl */`
vec3 bark = sqrt(texture2D(emissiveMap, vEmissiveMapUv).rgb), facing = normalize(vPitN);
vec2 toHeart = bedHeat.xy - vPit.xz;
float away = length(toHeart), spent = vGlow.y, own = vGlow.z;
// (item 1943: how far this bit of it has caught: by its foot, its middle and its head, between them in the order its seams and its bark take it, no ring round it)
float upIt = clamp(vUpIt + 0.34 * (bark.g - 0.5) - 0.16 * (bark.r - 0.5), -1.0, 1.0), lit = upIt < 0.0 ? mix(vLit.y, vLit.x, -upIt) : mix(vLit.y, vLit.z, upIt);
float salt = ${num(SALT_TOP)} * pow(max(0.0, 1.0 - dot(vPit.xz, vPit.xz) / ${num(SALT_REACH ** 2)}), ${num(SALT_FULL)});
// (where in the fire this bit of it is: how near its heart, how deep down in it, whether it looks in at it or up at the air)
float core = 1.0 - ramp(0.10, 0.44, away), deep = 1.0 - ramp(0.02, 0.15, vPit.y - salt);
float snug = clamp(0.42 - 0.52 * facing.y + 0.30 * dot(facing.xz, toHeart) / max(away, 0.02) + 0.25 * deep, 0.0, 1.0);
// (catching: from the fire's heart outward, its underside before its top, its seams and edges (bark.g) before the rest, the late parts of it
// (bark.r) last; so one leant in burns at its head and is black at its foot, out where the fire doesn't reach, as long as it lasts)
float by = lit * (0.80 + 0.45 * spent + 0.12 * own) - 0.26 * bark.r - 0.28 * (1.0 - snug) - (0.66 + 0.80 * spent) * (1.0 - core);
// (its end: it goes out under the ash, black where that's flaked off; the last of it glows down its cracks and underneath, never over a whole
// face of it: dull red patches in the white looked like meat on a bone)
float old = ramp(0.68, 0.96, spent), dim = mix(-0.6, 0.75, ramp(0.60, 0.92, spent));
float crack = ramp(dim, dim + 0.30, bark.g + 0.5 * (snug - 0.5));
// (the glow: breathing slowly, a wave of it across the bed; blown on, brighter in gusts)
float breath = 0.95 + 0.05 * sin(bedHeat.z * 1.9 + 17.0 * vPit.x + 6.3 * own) * sin(bedHeat.z * 1.1 + 13.0 * vPit.z)
  + bedHeat.w * (0.18 + 0.12 * sin(bedHeat.z * 11.0 - 14.0 * vPit.x - 9.0 * vPit.z));
// (item 1943: and none of it on what hasn't caught at all: its underside at the heart of a cold bed had a patch of red on it)
float hot = ramp(-0.10, 0.08, by) * ramp(0.03, 0.22, lit) * mix(0.55, 1.0, core) * (0.36 + 0.72 * snug + 0.40 * bark.g) * crack * (1.0 - old * old) * breath;
// (the ash: behind the burning edge, where it's in the open, crazed and flaked off (bark.b), the heat showing there: thicker on some than on
// others, thinnest at the heart, where the draught takes it; going out, all of it under ash, dark down its cracks)
float film = ramp(0.06, 0.30, by) * ramp(0.66, 0.30, snug) * ramp(0.34, 0.50, bark.b + 0.12 * spent - 0.16 * core + 0.40 * (own - 0.5));
film = max(film, old * (0.18 + 0.82 * ramp(0.24, 0.56, bark.b + 0.12 * (own - 0.5))));
hot *= 1.0 - film;
// (item 1943: ahead of the glow, the edge of what's catching: a dark red down its seams, wherever in the fire it lies)
hot = max(hot, ramp(0.05, 0.24, lit) * ramp(0.86, 0.50, lit) * (0.12 + 0.46 * ramp(0.30, 0.72, bark.g)) * (1.0 - old) * breath);
// (item 1883: laid on or in the irons, not caught yet: as it is in the crate (binchotanModel's COLD), going black as it's lit)
float end = step(vEmissiveMapUv.y, ${num(COLD.ends)}), bloom = ramp(0.15, 0.85, bark.b) * mix(${num(COLD.ash)}, ${num(COLD.endAsh)}, end);
vec3 cold = diffuseColor.rgb * mix(${num(COLD.bare)}, ${num(COLD.steel)}, end) * (1.0 - bloom) + vec3(${COLD.bloom.map(num).join(', ')}) * bloom;
diffuseColor.rgb = mix(diffuseColor.rgb, cold, ramp(0.22, 0.02, lit) * ramp(0.10, 0.02, spent));
diffuseColor.rgb = mix(diffuseColor.rgb * 1.05, vec3(0.60, 0.59, 0.58) * (0.70 + 0.38 * bark.b) * (1.0 - 0.22 * old), film);
diffuseColor.a *= vGlow.a;
// (its colour: a deep red, orange through its middle, yellow only where it's hottest, down its seams: the ash bed round it is cream by the
// fire's light, and what glowed as pale as that looked like cut wood)
totalEmissiveRadiance = vec3(min(1.0, 1.55 * hot), 0.36 * pow(hot, 1.5), 0.05 * pow(hot, 3.0));`
/** the light on it: held under what the lamp over the hearth gives (the fire's own light, a hand off, washed the sticks out to one flat orange),
 * and whiter on the ash; what's red-hot shows its own light, not the lamp's. (Item 1943: on the bark a redder, dimmer one than on the ash: black charcoal
 * looked moss green beside the red) */
const SHONE = /* glsl */`
vec3 light = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(1e-4));
vec3 shone = mix(min(light, vec3(0.56, 0.42, 0.34)), vec3(dot(min(light, vec3(0.95, 0.80, 0.64)), vec3(0.34, 0.46, 0.20))), 0.8 * film);
vec3 outgoingLight = diffuseColor.rgb * shone * (1.0 - 0.75 * clamp(hot, 0.0, 1.0)) + totalEmissiveRadiance;`

/** the glsl of a stock material changed where it says, each place there (three moved on, it's told rather than left out quietly) */
const put = (src: string, at: string, to: string) => {
  if (!src.includes(at)) console.warn('coalLayer: no', at)
  return src.replace(at, to)
}
function instanced<M extends THREE.Material>(m: M, burns = false): M {
  m.alphaHash = true
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = put(put(sh.vertexShader, '#include <common>', `#include <common>\nattribute vec4 instGlow;\nvarying vec4 vGlow;${burns ? '\nattribute vec3 instWas, instLit;\nvarying vec3 vPit, vPitN, vLit;\nvarying float vUpIt;' : ''}`),
      '#include <begin_vertex>', `#include <begin_vertex>\nvGlow = instGlow;${burns ? `
{ mat3 at = mat3(instanceMatrix); vPit = (instanceMatrix * vec4(position, 1.0)).xyz + instWas; vPitN = at * (objectNormal / vec3(dot(at[0], at[0]), dot(at[1], at[1]), dot(at[2], at[2]))); }
vLit = instLit; vUpIt = position.y * ${num(2 / (MODEL_LEN * END_AT))};` : ''}`)
    let f = put(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec4 vGlow;${burns ? `
varying vec3 vPit, vPitN, vLit;
varying float vUpIt;
uniform vec4 bedHeat;
float ramp(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }` : ''}`)
    f = put(f, '#include <color_fragment>', `#include <color_fragment>\n${burns ? BURN : 'diffuseColor.a *= vGlow.a;'}`)
    if (burns) {
      sh.uniforms.bedHeat = { value: HEARTH_HEAT }
      f = put(put(f, '#include <emissivemap_fragment>', ''), 'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', SHONE)
    }
    sh.fragmentShader = f
  }
  m.customProgramCacheKey = () => (burns ? 'coal-burning' : 'coal-instanced')
  return m
}

type Batch = { geo: THREE.BufferGeometry; glow: THREE.InstancedBufferAttribute; was: THREE.InstancedBufferAttribute; lit: THREE.InstancedBufferAttribute; meshes: THREE.InstancedMesh[]; n: number }

export function coalLayer(kit: BinchotanKit) {
  const group = new THREE.Group()
  group.name = 'coal-layer'
  const body = instanced(charcoalMaterial(kit), true)
  const ink = instanced(new THREE.MeshBasicMaterial({ color: '#3b2a20', side: THREE.BackSide }))
  const batchOf = (src: THREE.BufferGeometry, cap: number, mats: THREE.Material[]): Batch => {
    // (its own copy of the shape, so letting it go lets go of nothing the kit still draws with)
    const geo = src.clone()
    const glow = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('instGlow', glow)
    const was = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('instWas', was)
    // (all of it, till it's told: the crumbs', red wherever they've fallen)
    const lit = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(2), 3).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('instLit', lit)
    const meshes = mats.map((mat) => {
      const m = new THREE.InstancedMesh(geo, mat, cap)
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      m.count = 0
      m.visible = false
      m.frustumCulled = false
      m.receiveShadow = true
      group.add(m)
      return m
    })
    return { geo, glow, was, lit, meshes, n: 0 }
  }
  const sticks = Array.from({ length: 6 }, (_, k) => batchOf(kit.stickShape(k), STICKS_CAP, [body, ink]))
  const crumbs = Array.from({ length: 6 }, (_, k) => batchOf(kit.chunkShape(k).g, CRUMBS_CAP, [body]))
  const all = [...sticks, ...crumbs]
  const m4 = new THREE.Matrix4(), s4 = new THREE.Matrix4()
  /** whether any of it was burning, the last frame */
  let burning = false
  const burnAt = (b: Batch, i: number, l: StickLook) => { b.glow.setXYZW(i, l.lit, Math.min(1, l.spent), l.own, l.left < 1 ? Math.max(0, l.left) : 1) }
  /** a stick's pose as it is now, and its ink's round it, as the `i`th of its shape */
  const poseAt = (b: Batch, i: number, c: CoalDrawn) => {
    c.g.updateMatrix()
    m4.copy(c.g.matrix).multiply(s4.makeScale(c.wide, c.long, c.wide))
    b.meshes[0].setMatrixAt(i, m4)
    b.meshes[1].setMatrixAt(i, m4.multiply(INK_OUT))
  }
  return {
    group,
    /** every stick and crumb as it is this frame, after the fire has moved and lit them; `delta` the seconds since the last, `fanned` whether the
     * fan's on it */
    draw(coals: Iterable<CoalDrawn | undefined>, bits: Iterable<CrumbDrawn>, delta: number, fanned = false) {
      for (const b of all) b.n = 0
      const takes = 1 - Math.exp(-delta / TAKES_S)
      let w = 0, x = 0, z = 0, most = 0
      for (const c of coals) {
        if (!c) continue
        c.inst = -1
        if (c.gone || !c.g.visible) continue
        const b = sticks[c.shape]
        if (b.n >= STICKS_CAP) continue
        const i = c.inst = b.n++
        poseAt(b, i, c)
        burnAt(b, i, c.look)
        // (black yet: burning nowhere)
        const p = c.g.position, at = (c.look.at ??= p.clone())
        if (c.look.lit < 0.02) at.copy(p)
        else at.lerp(p, takes)
        b.was.setXYZ(i, at.x - p.x, at.y - p.y, at.z - p.z)
        const foot = c.along ? c.along[0] : c.look.lit, mid = c.along ? c.along[1] : c.look.lit, head = c.along ? c.along[2] : c.look.lit
        if (c.back) b.lit.setXYZ(i, head, mid, foot); else b.lit.setXYZ(i, foot, mid, head)
        // (its heart's where they lie burning: one still in the crate, or on its way in the irons, isn't on it)
        if (c.tongs) continue
        // (item 1943: and where along it it's burning)
        const k = c.wide * c.wide * c.long * (0.01 + c.look.lit) * Math.max(0, 1 - c.look.spent), off = (head - foot) / Math.max(0.05, foot + mid + head) * END_AT * 0.5 * MODEL_LEN * c.long * (c.back ? -1 : 1)
        DIR.copy(UP).applyQuaternion(c.g.quaternion)
        w += k; x += k * (p.x + DIR.x * off); z += k * (p.z + DIR.z * off)
        most = Math.max(most, foot, mid, head)
      }
      // (its heart: where the most of it's burning, drifting there as sticks go on and burn away; item 1943: a cold hearth lit, there at once where the first of it catches)
      const near = most > 0.04 && !burning ? 1 : 1 - Math.exp(-0.7 * delta)
      burning = most > (burning ? 0.02 : 0.04)
      HEARTH_HEAT.x += ((w ? x / w : 0) - HEARTH_HEAT.x) * near
      HEARTH_HEAT.y += ((w ? z / w : 0) - HEARTH_HEAT.y) * near
      HEARTH_HEAT.z += delta
      HEARTH_HEAT.w += ((fanned ? 1 : 0) - HEARTH_HEAT.w) * (1 - Math.exp(-(fanned ? 5 : 1.4) * delta))
      for (const k of bits) {
        const b = crumbs[k.shape]
        if (b.n >= CRUMBS_CAP) continue
        const i = b.n++
        k.m.updateMatrix()
        b.meshes[0].setMatrixAt(i, m4.copy(k.m.matrix).multiply(s4.makeScale(1, k.sy, 1)))
        burnAt(b, i, k.look)
      }
      for (const b of all) {
        for (const m of b.meshes) {
          m.count = b.n
          m.visible = b.n > 0
          if (b.n) m.instanceMatrix.needsUpdate = true
        }
        if (b.n) b.glow.needsUpdate = b.was.needsUpdate = b.lit.needsUpdate = true
      }
    },
    /** (item 1832) one stick moved since the frame was drawn up (the one in the irons: they're put in the hand once the hand's moved, after the
     * fire): its pose written again, for this same frame */
    moved(c: CoalDrawn) {
      const b = sticks[c.shape], i = c.inst ?? -1
      if (i < 0 || i >= b.n) return
      poseAt(b, i, c)
      for (const m of b.meshes) m.instanceMatrix.needsUpdate = true
    },
    dispose() {
      for (const b of all) { for (const m of b.meshes) m.dispose(); b.geo.dispose() }
      body.dispose(); ink.dispose()
    },
  }
}
