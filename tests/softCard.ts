import * as THREE from 'three'
import '@/scene/render/indoorSun'
import { BLOCK } from '@/scene/render/keptSheet'
import { asDrawn } from '@/scene/render/worldMerge'

/**
 * (item 1833) A graphics card done by hand, for scene/render/keptRoom's test: three's renderer as far as the kept room has to do with it, on a
 * canvas of a few thousand dots, each triangle put there dot by dot with its depth, lit by the lamps three would have in its lists, the shadows by
 * a rule of the test's own in place of a map. What's asked of WebGL is done to it: pictures copied, sheets laid, a dot's samples got at one by one. So the
 * picture with the room kept can be set beside the same instant drawn as ever (`truth`), dot by dot, whatever's been done to the shop. `parts`: how
 * many places in a dot the canvas is looked at (its samples), made one as it's copied or shown. `past`: how many dots further than the canvas three
 * draws to each way (a window whose width by the screen's scale isn't a whole number: the canvas is cut to one below, three's viewport to the nearest).
 * `rough`: a depth drawn to a page, the camera a hair aside, comes out a step nearer or further off than the canvas has it at every other dot, as cards do
 */
export const W = 64, H = 36
type Rgb = Float64Array
/** a picture: its colours, its fourth (how much of the lamp got there), its depths; its layers, if it's in more than one */
export type Cloth = { rgb: Rgb; a: Float64Array; z: Float64Array; layers?: Cloth[]; shade?: (at: THREE.Vector3) => number }
const cloth = (n = W * H, z = 1): Cloth => ({ rgb: new Float64Array(3 * n), a: new Float64Array(n), z: new Float64Array(n).fill(z) })
/** how many rows of dots it has */
const rows = (c: Cloth) => c.z.length / W
type Frame = { colour: Cloth | null; depth: Cloth | null }
type Buf = { data: ArrayBuffer }
type Prog = { i: number; v: Record<string, number | number[] | Float32Array | Cloth | null> }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

const PROGRAMS = ['now', 'put', 'apart', 'reached', 'split', 'wipe', 'dots', 'step'] as const
const PART_NAMES = ['size', 'onto'], SHADOW_NAMES = [...PART_NAMES, 'deeps', 'toWorld', 'spots[0]', 'cast0', 'cast1', 'cast2', 'cast3', 'cast4', 'toMap[0]', 'how[0]', 'from[0]']
const NAMES: Record<(typeof PROGRAMS)[number], string[]> = { now: ['kept', 'share', 'shade', 'sunny', 'swing', 'fade', 'flame', 'ajar', 'dimmed', 'shadowed', 'curve', ...SHADOW_NAMES], put: [...PART_NAMES, 'now', 'kept', 'ones', 'deeps', 'alone'], apart: [...PART_NAMES, 'a', 'b', 'kept', 'alone', 'curve'],
  reached: [...SHADOW_NAMES, 'sun'], split: [...PART_NAMES, 'more', 'less', 'deeps', 'last', 'alone'], wipe: [...PART_NAMES, 'which'], dots: ['size'], step: [...PART_NAMES, 'deeps', 'by'] }
/** the numbers a program's told, not pictures */
const PLAIN = ['shadowed', 'last', 'which', 'onto', 'alone', 'by', 'sun']
/** where in a dot it's looked at: by one, in its middle; by four, as graphics cards do */
const SPOTS: Record<number, [number, number][]> = { 1: [[0.5, 0.5]], 4: [[0.375, 0.125], [0.875, 0.375], [0.125, 0.625], [0.625, 0.875]] }
/** WebGL's own steps of a depth */
const UNIT = 2 ** -24

/** three's tone curve and sRGB, and back: what's lit goes to the picture through them, `x` how much light's let in (0: no curve). Into `to`: a picture's
 * some thousands of dots, nothing new made for each */
const INTO = [0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777], OUT_OF = [1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602]
const BACK_OF = (m: number[]) => new THREE.Matrix3().fromArray(m).invert().elements, OUT_BACK = BACK_OF(OUT_OF), IN_BACK = BACK_OF(INTO)
const times = (m: number[], a: number, b: number, c: number, to: number[]) => { to[0] = m[0] * a + m[3] * b + m[6] * c; to[1] = m[1] * a + m[4] * b + m[7] * c; to[2] = m[2] * a + m[5] * b + m[8] * c }
const cut = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const bent = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081)
const unbent = (q: number) => { const y = Math.min(0.999, Math.max(0, q)), a = 1 - 0.983729 * y, b = 0.432951 * y - 0.0245786; return (b + Math.sqrt(b * b + 4 * a * (0.238081 * y + 0.000090537))) / (2 * a) }
export function shown(c: number[], x: number, to = [0, 0, 0]) {
  if (x > 0) { const k = x / 0.6; times(INTO, k * c[0], k * c[1], k * c[2], to); times(OUT_OF, bent(to[0]), bent(to[1]), bent(to[2]), to) } else { to[0] = c[0]; to[1] = c[1]; to[2] = c[2] }
  for (let i = 0; i < 3; i++) { const l = cut(to[i]); to[i] = l <= 0.0031308 ? l * 12.92 : l ** 0.41666 * 1.055 - 0.055 }
  return to
}
export function light(c: number[], x: number, to = [0, 0, 0]) {
  for (let i = 0; i < 3; i++) to[i] = c[i] <= 0.04045 ? c[i] / 12.92 : ((c[i] + 0.055) / 1.055) ** 2.4
  if (x > 0) { times(OUT_BACK, to[0], to[1], to[2], to); times(IN_BACK, unbent(to[0]), unbent(to[1]), unbent(to[2]), to); const k = 0.6 / x; to[0] *= k; to[1] *= k; to[2] *= k }
  return to
}

export function softCard(parts = 1, past = 0) {
  /** how big a picture three has it draw to */
  const view = [W + past, H + past]
  const canvas = SPOTS[parts].map(() => cloth()), screen = parts === 1 ? canvas[0] : cloth(), background: [number, number, number] = [0.02, 0.03, 0.04]
  const consts: Record<string, Any> = { TEXTURE0: 1000, NO_ERROR: 0, TRIANGLES: 4 }
  let n = 5000
  const textures: (Cloth | null)[] = [], bufs = new Map<number, Buf | null>(), mask = { rgb: true, a: true, z: true }
  let active = 0, drawTo: Frame | null = null, readFrom: Frame | null = null, prog: Prog | null = null, made = 0
  let scissor: number[] | null = null, cull: number = THREE.CullFaceBack, offset: [number, number] | null = null, test = true, func: number = THREE.LessEqualDepth
  /** how far aside what's drawn is put; what the corners of a sheet's parts are read from */
  let port = [0, 0], corners: { from?: Buf } | null = null
  let now: { camera: THREE.Camera; m: Any; o: THREE.Mesh; g: THREE.BufferGeometry; instance: THREE.Matrix4 | null } | null = null
  /** what's been drawn this frame by name, and what of it three had in its own lists; the sheets laid. `links`, `copies`, `samples`: what this machine can do */
  const w = { r: null as never as THREE.WebGLRenderer, order: [] as string[], listed: [] as string[], sheets: [] as string[], links: true, copies: true, samples: true, rough: false, target: null as object | null, screen, error: 0, on: {} as Record<string, () => void>,
    /** its pictures, and what's drawn to them by, that haven't been given back */
    alive: new Set<object>(), view }

  /** a picture drawn to: one of the kept, or each of the canvas's places in a dot; and all of those made one */
  type Layer = { to: Cloth | null; deep: Cloth | null; at: [number, number] }
  const layers = (f: Frame | null): Layer[] => (f ? [{ to: f.colour, deep: f.depth, at: SPOTS[1][0] }] : canvas.map((c, i) => ({ to: c, deep: c, at: SPOTS[parts][i] })))
  const settle = (into: Cloth, from: Cloth[], i: number) => { for (let j = 0; j < 3; j++) into.rgb[3 * i + j] = from.reduce((s, c) => s + c.rgb[3 * i + j], 0) / from.length; into.a[i] = from.reduce((s, c) => s + c.a[i], 0) / from.length }
  const shownNow = (into: Cloth, from: Cloth[]) => { if (into !== from[0]) for (let i = 0; i < W * H; i++) settle(into, from, i) }
  const inside = (x: number, y: number) => scissor === null || (x >= scissor[0] && y >= scissor[1] && x < scissor[0] + scissor[2] && y < scissor[1] + scissor[3])
  const INV = new THREE.Matrix4(), MV = new THREE.Matrix4(), AT = new THREE.Vector3(), Q = new THREE.Vector4()

  /** triangles put on the picture: `put` a dot of one (its place, its depth); given their corners in clip space, x y z w, three by three */
  function raster(c: Float64Array, count: number, front: boolean, [dx, dy]: [number, number], high: number, put: (x: number, y: number, z: number, tri: number, slope: [number, number]) => void) {
    const [VW, VH] = view
    for (let t = 0; t < count; t++) {
      const p = [0, 1, 2].map((k) => { const i = 12 * t + 4 * k, q = c[i + 3]; return [(c[i] / q + 1) * VW / 2 + port[0], (c[i + 1] / q + 1) * VH / 2 + port[1], (c[i + 2] / q + 1) / 2, q] })
      if (p.some((q) => !(q[3] > 1e-6))) continue
      const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])
      if (Math.abs(area) < 1e-9) continue
      const faces = area > 0 === front
      if ((cull === THREE.CullFaceBack && !faces) || (cull === THREE.CullFaceFront && faces)) continue
      const x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])))
      const y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]))), y1 = Math.min(high - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])))
      const zx = ((p[1][2] - p[0][2]) * (p[2][1] - p[0][1]) - (p[2][2] - p[0][2]) * (p[1][1] - p[0][1])) / area, zy = ((p[2][2] - p[0][2]) * (p[1][0] - p[0][0]) - (p[1][2] - p[0][2]) * (p[2][0] - p[0][0])) / area
      const push = offset ? offset[0] * Math.max(Math.abs(zx), Math.abs(zy)) + offset[1] * UNIT : 0, slope: [number, number] = [zx, zy]
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + dx, Y = y + dy
        const a = ((p[1][0] - X) * (p[2][1] - Y) - (p[2][0] - X) * (p[1][1] - Y)) / area, b = ((p[2][0] - X) * (p[0][1] - Y) - (p[0][0] - X) * (p[2][1] - Y)) / area, d = 1 - a - b
        if (a < 0 || b < 0 || d < 0 || !inside(x, y)) continue
        const z = Math.round((a * p[0][2] + b * p[1][2] + d * p[2][2] + push) / UNIT) * UNIT
        if (z >= 0 && z <= 1) put(x, y, z, t, slope)
      }
    }
  }
  /** where a dot of the picture is in the world by its depth (`size`: how big it's said to be) */
  const placeOf = (x: number, y: number, z: number, back: THREE.Matrix4, [dx, dy] = SPOTS[1][0], size: ArrayLike<number> = view) => { Q.set((x + dx) / size[0] * 2 - 1, (y + dy) / size[1] * 2 - 1, z * 2 - 1, 1).applyMatrix4(back); return AT.set(Q.x / Q.w, Q.y / Q.w, Q.z / Q.w) }
  /** how much of a lamp's light gets there, by the map it's given: one of the test's own rules; one with nothing in it (cleared to nearest): none */
  const gets = (map: Cloth | null, at: THREE.Vector3) => (map?.shade ? map.shade(at) : map && map.z[0] === 0 ? 0 : 1)

  // ── the lamps, in three's own lists: the same ones from frame to frame, in the camera's space ──
  const lists = { point: [] as Any[], spot: [] as Any[], sun: [] as Any[], sky: [] as Any[], ambient: [0, 0, 0], spotShadow: [] as Any[], sunShadow: [] as Any[], casting: [] as THREE.Light[], back: new THREE.Matrix4() }
  const lit = { pointLights: { value: lists.point }, spotLights: { value: lists.spot }, directionalLights: { value: lists.sun }, hemisphereLights: { value: lists.sky }, ambientLightColor: { value: lists.ambient }, spotLightShadows: { value: lists.spotShadow }, directionalLightShadows: { value: lists.sunShadow } }
  const props = new WeakMap<object, Any>()
  const get = (o: object) => { let p = props.get(o); if (!p) props.set(o, (p = (o as Any).isMaterial ? { uniforms: (o as Any).isShaderMaterial ? (o as Any).uniforms : { ...lit, ...(o as Any).userData.own } } : {})); return p }
  function lampsNow(scene: THREE.Object3D, camera: THREE.Camera) {
    let np = 0, ns = 0, nd = 0, nh = 0
    lists.ambient.fill(0); lists.casting.length = 0; lists.back.copy(camera.matrixWorld)
    scene.traverseVisible((o) => {
      const l = o as Any
      if (!l.isLight) return
      if (l.isAmbientLight) { lists.ambient[0] += l.color.r * l.intensity; lists.ambient[1] += l.color.g * l.intensity; lists.ambient[2] += l.color.b * l.intensity; return }
      if (l.isHemisphereLight) { const s = (lists.sky[nh++] ??= { direction: new THREE.Vector3(), skyColor: new THREE.Color(), groundColor: new THREE.Color() }); s.skyColor.copy(l.color).multiplyScalar(l.intensity); s.groundColor.copy(l.groundColor).multiplyScalar(l.intensity); return }
      const at = new THREE.Vector3().setFromMatrixPosition(l.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      const s = l.isPointLight ? (lists.point[np++] ??= {}) : l.isSpotLight ? (lists.spot[ns++] ??= {}) : (lists.sun[nd++] ??= {})
      ;(s.color ??= new THREE.Color()).copy(l.color).multiplyScalar(l.intensity)
      if (l.isDirectionalLight) (s.direction ??= new THREE.Vector3()).copy(l.position).transformDirection(camera.matrixWorldInverse)
      else { (s.position ??= new THREE.Vector3()).copy(at); s.distance = l.distance; s.decay = l.decay }
      if (l.isSpotLight) { (s.direction ??= new THREE.Vector3()).set(0, 1, 0).transformDirection(camera.matrixWorldInverse); s.coneCos = 0.5; s.penumbraCos = 0.6 }
      s.lamp = l
      if (l.castShadow) { lists.casting.push(l); const q = (l.isSpotLight ? lists.spotShadow : lists.sunShadow); (q[l.isSpotLight ? ns - 1 : nd - 1] ??= {}).shadowIntensity = l.shadow.intensity }
    })
    lists.point.length = np; lists.spot.length = ns; lists.sun.length = nd; lists.sky.length = nh
  }
  const P = new THREE.Vector3(), OUT = new THREE.Vector3(), WIN = (THREE.ShaderLib.standard.uniforms as Any).jgsWin1.value as Float32Array, DAYLIGHT = (THREE.ShaderLib.standard.uniforms as Any).jgsIndoorDay.value as Float32Array
  const BOXES = Object.entries(THREE.ShaderLib.standard.uniforms as Any).filter(([k]) => /^jgsIndoor\d$/.test(k)).map(([, u]) => (u as Any).value as Float32Array)
  /** how far indoors a place is, by a box told as scene/render/indoorSun tells it: 1 well inside, 0 out of doors */
  const inBox = (m: Float32Array, at: THREE.Vector3) => { const [hx, hy, hz, soft] = [m[3], m[7], m[11], m[15]], to = (k: number) => Math.abs(m[k] * at.x + m[4 + k] * at.y + m[8 + k] * at.z + m[12 + k]); return soft > 0 ? cut(-Math.max(to(0) - hx, to(1) - hy, to(2) - hz) / soft) : 0 }
  const near = (at: THREE.Vector3, x: number, y: number, z: number, reach: number) => { if (reach <= 0) return 1; const a = at.x - x, b = at.y - y, c = at.z - z, k = Math.max(0, 1 - Math.sqrt(a * a + b * b + c * c) / reach); return k * k }
  /** what light there is at a place: every lamp by how far it is, the casting ones by how much of theirs gets there */
  function lightAt(at: THREE.Vector3) {
    OUT.set(lists.ambient[0], lists.ambient[1], lists.ambient[2])
    for (const s of lists.sky) { OUT.x += (s.skyColor.r + s.groundColor.r) / 2; OUT.y += (s.skyColor.g + s.groundColor.g) / 2; OUT.z += (s.skyColor.b + s.groundColor.b) / 2 }
    const add = (s: Any, k: number) => { OUT.x += s.color.r * k; OUT.y += s.color.g * k; OUT.z += s.color.b * k }
    const reached = (s: Any, sh: Any) => { const t = s.lamp.shadow?.map?.depthTexture; return s.lamp.castShadow && t && sh ? 1 + (gets(get(t).__webglTexture ?? null, at) - 1) * sh.shadowIntensity : 1 }
    for (const s of lists.point) { P.copy(s.position).applyMatrix4(lists.back); add(s, near(at, P.x, P.y, P.z, s.distance)) }
    lists.spot.forEach((s, i) => { P.copy(s.position).applyMatrix4(lists.back); add(s, near(at, P.x, P.y, P.z, s.distance) * reached(s, lists.spotShadow[i])) })
    let inside = 0
    for (const m of BOXES) inside = Math.max(inside, inBox(m, at))
    lists.sun.forEach((s, i) => add(s, reached(s, lists.sunShadow[i]) * (1 - inside) * (s.lamp.userData.slant?.(at) ?? 1)))
    // (a door the day comes in by, as scene/render/indoorSun has it: the sun's share given back from all round, more of it by the door, and the patch
    // it throws on the floor)
    if (WIN[3] > 0) {
      const reach = WIN[3], a = Math.hypot(at.x - WIN[0], at.y - WIN[1], at.z - WIN[2]), b = Math.hypot(at.x - WIN[8], at.y - WIN[9], at.z - WIN[10]), step = (x: number, y: number, v: number) => { const t = Math.min(1, Math.max(0, (v - x) / (y - x))); return t * t * (3 - 2 * t) }
      const lit = Math.min(1, WIN[7] * (1 - step(0, reach, a))), patch = WIN[12] * WIN[11] ** 2 / (WIN[11] ** 2 + b * b) * (1 - step(0.5 * reach, reach, b))
      for (const s of lists.sun) add(s, (DAYLIGHT[0] + (DAYLIGHT[3] - DAYLIGHT[0]) * lit) * 0.9 + patch)
    }
    return OUT
  }

  /** how far from a dot's middle a program of the kept room's own looks at its picture (null: another's); that it's three's own but for that */
  const asides = new WeakMap<object, THREE.Vector2 | null>()
  function lookedAside(m: Any): THREE.Vector2 | null {
    if (!asides.has(m)) {
      const s: Any = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader }
      if (String(m.name).startsWith('KeptRoomCut')) { m.onBeforeCompile(s, r); if (!/uniform vec2 jgsAside;[^]*jgsAside\.x/.test(s.fragmentShader)) throw new Error('its picture not looked at aside') }
      asides.set(m, s.uniforms.jgsAside?.value ?? null)
    }
    return asides.get(m)!
  }

  /** what a pool of pictures (scene/render/picturePool) tells its program: each of its places' picture, the colour over it, its glow */
  const pools = new WeakMap<THREE.Material, Any>()
  const poolOf = (m: Any): Any => {
    if (m.name !== 'PicturePool') return null
    let u = pools.get(m)
    if (!u) { const s = { uniforms: {} as Any, vertexShader: '', fragmentShader: '' }; m.onBeforeCompile(s, r); pools.set(m, (u = s.uniforms)) }
    return u
  }

  // ── three's drawing of one thing ──
  const LIT = [[0, 0, 0], [0, 0, 0]], corner = new THREE.Vector4(), positions = (g: THREE.BufferGeometry) => { const a = g.attributes.position as THREE.BufferAttribute; return a.array?.length ? (a.array as Float32Array) : new Float32Array(get(a).buffer.data) }
  /** some of the thing being drawn: from its corner `first`, so many */
  function some(first: number, count: number) {
    const { camera, m, o, g, instance } = now!, pos = positions(g), idx = g.index, tints = g.userData.tints as Float32Array | undefined, push = m.uniforms?.uWidth?.value ?? 0
    const M = instance ? new THREE.Matrix4().multiplyMatrices(o.matrixWorld, instance) : o.matrixWorld
    MV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(M)
    INV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert()
    const c = new Float64Array(4 * count), v = new Int32Array(count / 3), nor = g.attributes.normal as THREE.BufferAttribute | undefined
    for (let i = 0; i < count; i++) {
      const p = idx ? idx.getX(first + i) : first + i
      corner.set(pos[3 * p], pos[3 * p + 1], pos[3 * p + 2], 1)
      if (push && nor) { corner.x += nor.getX(p) * push; corner.y += nor.getY(p) * push; corner.z += nor.getZ(p) * push }
      corner.applyMatrix4(MV)
      c[4 * i] = corner.x; c[4 * i + 1] = corner.y; c[4 * i + 2] = corner.z; c[4 * i + 3] = corner.w
      if (i % 3 === 0) v[i / 3] = p
    }
    cull = m.side === THREE.DoubleSide ? THREE.CullFaceNone : m.side === THREE.BackSide ? THREE.CullFaceFront : THREE.CullFaceBack
    offset = m.polygonOffset ? [m.polygonOffsetFactor, m.polygonOffsetUnits] : null
    // (cut out: its picture's holes, a rule of the picture's own, looked up where the dot's middle is for all its samples; or as far from there as the
    // kept room's own plain material for them says)
    const hole = m.alphaTest > 0.01 ? (m.map?.userData.hole as ((at: THREE.Vector3) => boolean) | undefined) : undefined, off = hole ? lookedAside(m) : null
    // (`own`: what a shader of its own's told: here, how strong its colour is; `face`: what's on its picture as the card has it, one colour all over)
    const own = m.userData.own?.uStrong.value ?? 1, pool = poolOf(m), place = g.attributes.jgsPic as THREE.BufferAttribute | undefined
    const over = (c: THREE.Color, t: THREE.Texture | null | undefined) => (t?.userData.face ? (t.userData.face as THREE.Color).clone().multiply(c) : c), plain = over(m.uniforms?.uColor?.value ?? m.color, pool ? null : m.map)
    const bright = [(m.emissive?.r ?? 0) * (m.emissiveIntensity ?? 1), (m.emissive?.g ?? 0) * (m.emissiveIntensity ?? 1), (m.emissive?.b ?? 0) * (m.emissiveIntensity ?? 1)]
    const colours: THREE.Color[] = pool ? pool.jgsPics.value.map((t: THREE.Texture, i: number) => over(pool.jgsTint.value[i], t)) : [plain], glows: number[][] = pool ? pool.jgsGlow.value.map((x: THREE.Vector4) => x.toArray()) : [bright], see = m.transparent ? m.opacity : 1
    for (const { to, deep, at: spot } of layers(drawTo)) raster(c, count / 3, M.determinant() > 0, spot, rows(deep!), (x, y, z, t, slope) => {
      const i = y * W + x, u = x - port[0], v_ = y - port[1]
      if (z > deep!.z[i]) return
      if (hole) { const mid: [number, number] = [0.5 + (off?.x ?? 0), 0.5 + (off?.y ?? 0)]; if (hole(placeOf(u, v_, z + slope[0] * (mid[0] - spot[0]) + slope[1] * (mid[1] - spot[1]), INV, mid))) return }
      const at = placeOf(u, v_, z, INV, spot)
      if (m.depthWrite) deep!.z[i] = !to && w.rough ? z + [0, -1, 0, 1][(x + 3 * y) % 4] * UNIT : z
      if (!to) return
      const l = m.isShaderMaterial ? OUT.set(1, 1, 1) : lightAt(at), k = v[t], which = pool ? place!.getX(k) : 0, colour = colours[which], glow = glows[which]
      const lit = LIT[0]
      lit[0] = colour.r * own * (tints?.[3 * k] ?? 1) * l.x + glow[0]; lit[1] = colour.g * own * (tints?.[3 * k + 1] ?? 1) * l.y + glow[1]; lit[2] = colour.b * own * (tints?.[3 * k + 2] ?? 1) * l.z + glow[2]
      // (as three does: through the curve, then as it's shown; the ink lines' colour by itself; what's seen through mixed as it's shown)
      const rgb = m.isShaderMaterial ? lit : shown(lit, r.toneMappingExposure, LIT[1])
      for (let j = 0; j < 3; j++) to.rgb[3 * i + j] = (1 - see) * to.rgb[3 * i + j] + see * Math.min(1, rgb[j])
      to.a[i] = 1
    })
    offset = null
  }
  const seen = (camera: THREE.Camera, g: THREE.BufferGeometry, m: Any, o: THREE.Mesh) => {
    const inst = o as unknown as THREE.InstancedMesh, count = Math.min((g.index ?? g.attributes.position).count, g.drawRange.start + g.drawRange.count) - g.drawRange.start
    if (!(count > 0)) return
    for (let i = 0, k = inst.isInstancedMesh ? inst.count : 1; i < k; i++) {
      const instance = inst.isInstancedMesh ? new THREE.Matrix4() : null
      if (instance) inst.getMatrixAt(i, instance)
      now = { camera, m, o, g, instance }
      try { if (g.index) some(g.drawRange.start, count); else gl.drawArrays(4, g.drawRange.start, count) } finally { now = null }
    }
  }

  // ── what's asked of WebGL itself ──
  const back = new THREE.Matrix4()
  /** what it's cleared to */
  let ground = background
  const HERE = new THREE.Vector3(), BY = [0, 1, 2, 3].map(() => new THREE.Vector3())
  /** how much of its lamp's light, or of the `sun`'s, gets to a dot of a page (`dx`, `dy` from there to where it is on the picture), as the program works it
   * out: at the dot's middle, by the nearest of its neighbours across and up */
  function reachedAt(x: number, y: number, dx: number, dy: number, v: Prog['v'], sun: boolean) {
    back.fromArray(v.toWorld as Float32Array)
    const deeps = (v.deeps as Cloth).layers!, size = v.size as number[], spots = v['spots[0]'] as Float32Array, how = v['how[0]'] as Float32Array, from = v['from[0]'] as Float32Array
    /** the first of a dot's samples there's anything at: where in the dot it is, and how deep */
    const first = (i: number, j: number): [number, number, number] => {
      const out = i < 0 || i >= W || j < 0 || j >= rows(deeps[0]), k = out ? 0 : Math.max(0, deeps.findIndex((c) => c.z[j * W + i] < 1))
      return [spots[2 * k], spots[2 * k + 1], out ? 0 : deeps[k].z[j * W + i]]
    }
    const there = (i: number, j: number) => { const [a, b, z] = first(i, j); return placeOf(i + dx, j + dy, z, back, [a, b], size) }, at = HERE.copy(there(x, y)), spot = first(x, y)
    BY[0].copy(there(x + 1, y)).sub(at); BY[1].copy(at).sub(there(x - 1, y)); BY[2].copy(there(x, y + 1)).sub(at); BY[3].copy(at).sub(there(x, y - 1))
    const across = BY[0].lengthSq() < BY[1].lengthSq() ? BY[0] : BY[1], up = BY[2].lengthSq() < BY[3].lengthSq() ? BY[2] : BY[3], [bx, by] = [0.5 - spot[0], 0.5 - spot[1]], m = placeOf(x + dx, y + dy, spot[2], back, [0.5, 0.5], size).sub(at)
    if (Math.max(across.lengthSq(), up.lengthSq()) * (bx * bx + by * by) < 64 * m.lengthSq()) at.addScaledVector(across, bx).addScaledVector(up, by); else at.add(m)
    if (sun) return how[19] > 0 ? gets(v.cast4 as Cloth, at) : 1
    for (let i = 0; i < 4; i++) {
      if (how[4 * i + 3] <= 0 || (from[4 * i + 3] > 0 && Math.hypot(at.x - from[4 * i], at.y - from[4 * i + 1], at.z - from[4 * i + 2]) >= from[4 * i + 3])) continue
      return gets(v[`cast${i}`] as Cloth, at)
    }
    return 1
  }
  const SEVEN = Array.from({ length: 7 }, () => [0, 0, 0, 0])
  function sheet(many: number) {
    const kind = PROGRAMS[prog!.i], v = prog!.v, onto = layers(drawTo)
    // (looked up past its edge: nothing, as WebGL has it)
    const has = (c: Cloth, x: number, y: number) => x >= 0 && x < W && y >= 0 && y < rows(c)
    const of = (q: unknown, x: number, y: number, to: number[]) => { const c = q as Cloth, i = y * W + x, is = has(c, x, y); to[0] = is ? c.rgb[3 * i] : 0; to[1] = is ? c.rgb[3 * i + 1] : 0; to[2] = is ? c.rgb[3 * i + 2] : 0; to[3] = is ? c.a[i] : 0; return to }
    const deepOf = (c: Cloth, x: number, y: number) => (has(c, x, y) ? c.z[y * W + x] : 0), deeps = (v.deeps as Cloth | undefined)?.layers, ones = (v.ones as Cloth | undefined)?.layers
    const solid = (x: number, y: number) => { let n = 0; for (const c of deeps!) if (deepOf(c, x, y) < 1) n++; return n / parts }
    w.sheets.push(kind)
    for (const [k, x] of Object.entries(v)) if (x && typeof x === 'object' && 'rgb' in x && onto.some((l) => [x as Cloth, ...(x as Cloth).layers ?? []].includes(l.to ?? l.deep!))) throw new Error(`${kind} reads what it's drawn to (${k})`)
    if (test && func !== THREE.AlwaysDepth && !v.alone && kind !== 'step') throw new Error('a sheet behind something')
    if (kind === 'step' && (!test || func !== THREE.EqualDepth || mask.z || mask.rgb)) throw new Error('a depth looked for otherwise than where it is')
    if (drawTo === null !== !!v.onto) throw new Error(`${kind} put on the picture as on a page, or the other way round`)
    const told = new Float32Array(corners!.from!.data), size = v.size as number[], high = rows(onto[0].to ?? onto[0].deep!)
    for (let n = 0; n < many; n++) {
      const [x0, y0, wide, tall, ax, ay] = told.subarray(6 * n), [bx, by] = v.onto ? [x0, y0] : [ax, ay]
      // (the dots whose middles are between its corners, where those come to be put)
      const edge = (at: number, k: number) => Math.max(0, Math.ceil(at * view[k] / size[k] - 0.5)), X1 = Math.min(W, edge(bx + wide, 0)), Y1 = Math.min(high, edge(by + tall, 1))
      for (let y = edge(by, 1); y < Y1; y++) for (let x = edge(bx, 0); x < X1; x++) if (inside(x, y)) dot(x, y, x0 - ax, y0 - ay)
    }
    /** one of a part's dots: where it's on the picture, `s`, and in the pages, `p`, the two so far apart */
    function dot(x: number, y: number, dx: number, dy: number) {
      const sx = v.onto ? x : x + dx, sy = v.onto ? y : y + dy, px = v.onto ? x - dx : x, py = v.onto ? y - dy : y, i = y * W + x, [A, B, C, D, E, F, out] = SEVEN
      out[0] = out[1] = out[2] = out[3] = 0
      if (kind === 'put') {
        // (each of a dot's samples by itself)
        const now = of(v.now, px, py, A), kept = of(v.kept, px, py, B)
        for (let k = 0; k < onto.length; k++) {
          const { to, deep } = onto[k], one = parts > 1 ? of(ones![k], px, py, C) : kept, d = deepOf(deeps![k], px, py), told = parts > 1 && d < 1, z = Math.min(told ? d + (one[3] > 0.9 ? 1 : Math.round(8 * one[3]) - 4) * UNIT : d, 1)
          if ((v.alone && d >= 1) || (test && func !== THREE.AlwaysDepth && z > deep!.z[i])) continue
          for (let j = 0; j < 3; j++) to!.rgb[3 * i + j] = cut(one[j] + now[j] - kept[j])
          to!.a[i] = told ? 1 : parts > 1 ? one[3] : now[3]
          if (mask.z && test) deep!.z[i] = z
        }
        return
      }
      if (kind === 'step') { onto.forEach(({ to, deep }, k) => { const d = deepOf(deeps![k], px, py), by = v.by as number; if (d < 1 && Math.round(d / UNIT) + by === Math.round(deep!.z[i] / UNIT)) to!.a[i] = (by + 4) / 8 }); return }
      if (kind === 'wipe') { const c = onto[v.which as number].to!; c.rgb.fill(0, 3 * i, 3 * i + 3); c.a[i] = 0; return }
      if (kind === 'now') {
        const k = of(v.kept, px, py, A), f = of(v.share, px, py, B), g = of(v.swing, px, py, C), e = of(v.fade, px, py, D), s = of(v.shade, px, py, E), u = of(v.sunny, px, py, F)
        const [d, h] = [s, u].map((q, j) => (v.shadowed && (q[0] || q[1] || q[2]) ? reachedAt(px, py, sx - px, sy - py, v, j === 1) - q[3] : 0))
        const more = f, x = v.curve as number
        for (let j = 0; j < 3; j++) more[j] = 4 * (f[j] * f[j] * (v.flame as number) + g[j] * g[j] * (v.ajar as number) + e[j] * e[j] * (v.dimmed as number) + s[j] * s[j] * d + u[j] * u[j] * h)
        if (more[0] !== 0 || more[1] !== 0 || more[2] !== 0) {
          const l = light(k, x, C), t = cut((2 * Math.max(Math.abs(more[0]), Math.abs(more[1]), Math.abs(more[2])) / Math.max(l[0], l[1], l[2], 1e-4) - 0.25) / 0.75), dark = t * t * (3 - 2 * t)
          for (let j = 0; j < 3; j++) l[j] += 2 * more[j]
          const c = shown(l, x, D)
          for (let j = 0; j < 3; j++) out[j] = k[j] > 0 ? c[j] : c[j] * dark
        } else for (let j = 0; j < 3; j++) out[j] = k[j]
        out[3] = k[3]
      } else if (kind === 'split') {
        const more = of(v.more, sx, sy, A), less = of(v.less, sx, sy, B), n = v.alone ? solid(px, py) : 1
        for (let j = 0; j < 4; j++) out[j] = v.alone ? (n && j < 3 ? cut(more[j] / n) : n) : cut(parts * (more[j] - (v.last ? 0 : less[j])))
      } else if (kind === 'apart') {
        const n = v.alone ? of(v.kept, px, py, A)[3] : 1, a = of(v.a, sx, sy, A), b = of(v.b, sx, sy, B)
        if (n > 0 && (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2])) {
          for (let j = 0; j < 3; j++) { a[j] /= n; b[j] /= n }
          const x = light(a, v.curve as number, C), y = light(b, v.curve as number, D)
          for (let j = 0; j < 3; j++) out[j] = Math.sqrt(cut((x[j] - y[j]) / 4))
        }
      } else out[3] = reachedAt(px, py, sx - px, sy - py, v, !!v.sun)
      for (const { to } of onto) {
        if (mask.rgb) for (let j = 0; j < 3; j++) to!.rgb[3 * i + j] = out[j]
        if (mask.a) to!.a[i] = out[3]
      }
    }
  }
  /** the blocks of small squares a dot's samples are found by: each block drawn to in one of them alone */
  function dotted(count: number) {
    w.sheets.push('dots')
    for (let q = 0; q < count / 6; q++) {
      const k = Math.floor(q / BLOCK ** 2), i = q % BLOCK, j = Math.floor(q / BLOCK) % BLOCK, [x, y] = SPOTS[parts][k], at = j * W + BLOCK * k + i
      if (x * BLOCK === i && y * BLOCK === j) { canvas[k].rgb.fill(1, 3 * at, 3 * at + 3); canvas[k].a[at] = 1 }
    }
  }
  const born = <T extends object>(x: T) => { w.alive.add(x); return x }
  const multi = { multiDrawArraysWEBGL: (_: number, firsts: Int32Array, __: number, counts: Int32Array, ___: number, k: number) => { for (let i = 0; i < k; i++) some(firsts[i], counts[i]) } }
  const own: Record<string, Any> = {
    drawingBufferWidth: W, drawingBufferHeight: H,
    getExtension: (k: string) => (k === 'OES_sample_variables' ? (w.samples ? {} : null) : multi), getError: () => { const e = w.error; w.error = 0; return e }, checkFramebufferStatus: () => gl.FRAMEBUFFER_COMPLETE,
    getParameter: (k: number) => (k === gl.ARRAY_BUFFER_BINDING ? bufs.get(gl.ARRAY_BUFFER) ?? null : k === gl.VERTEX_ARRAY_BINDING ? corners : k === gl.SAMPLES ? parts : k === gl.COLOR_CLEAR_VALUE ? [...ground, 1] : null),
    readPixels: (x0: number, y0: number, wide: number, high: number, _: number, __: number, into: Uint8Array) => { const c = cloth(); for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { const i = (y0 + y) * W + x0 + x; settle(c, canvas, i); for (let j = 0; j < 4; j++) into[4 * (y * wide + x) + j] = Math.round(255 * (j < 3 ? c.rgb[3 * i + j] : c.a[i])) } },
    createProgram: () => ({ i: made++ % (parts > 1 ? 8 : 5), v: {} }), createShader: () => ({}), createVertexArray: () => ({}), createBuffer: () => ({ data: new ArrayBuffer(0) }), createTexture: () => born(cloth(0)), createFramebuffer: () => born({ colour: null, depth: null }), deleteTexture: (t: object) => { w.alive.delete(t) }, deleteFramebuffer: (f: object) => { w.alive.delete(f) },
    getProgramParameter: (p: Prog, k: number) => (k === gl.ACTIVE_UNIFORMS ? NAMES[PROGRAMS[p.i]].length : w.links), getActiveUniform: (p: Prog, i: number) => ({ name: NAMES[PROGRAMS[p.i]][i] }), getUniformLocation: (p: Prog, name: string) => ({ p, name }), getAttachedShaders: () => [],
    uniform1i: (u: Any, x: number) => { u.p.v[u.name] = PLAIN.includes(u.name) ? x : textures[x] ?? null }, uniform1f: (u: Any, x: number) => { u.p.v[u.name] = x }, uniform2f: (u: Any, x: number, y: number) => { u.p.v[u.name] = [x, y] },
    uniform2fv: (u: Any, x: Float32Array) => { u.p.v[u.name] = Float32Array.from(x) }, uniformMatrix4fv: (u: Any, _: boolean, m: Float32Array) => { u.p.v[u.name] = Float32Array.from(m) }, uniform4fv: (u: Any, x: Float32Array) => { u.p.v[u.name] = Float32Array.from(x) },
    colorMask: (r: boolean, _: boolean, __: boolean, a: boolean) => { mask.rgb = r; mask.a = a },
    texStorage2D: (_: number, __: number, ___: number, x: number, y: number) => { const t = textures[active]!; Object.assign(t, cloth(x * y, 0)) },
    texStorage3D: (_: number, __: number, ___: number, x: number, y: number, n: number) => { textures[active]!.layers = Array.from({ length: n }, () => cloth(x * y, 0)) },
    framebufferTextureLayer: (_: number, at: number, t: Cloth, __: number, layer: number) => { if (at === gl.COLOR_ATTACHMENT0) drawTo!.colour = t.layers![layer]; else drawTo!.depth = t.layers![layer] },
    framebufferTexture2D: (_: number, at: number, __: number, t: Cloth) => { if (at === gl.COLOR_ATTACHMENT0) drawTo!.colour = t; else drawTo!.depth = t },
    clearBufferfv: (k: number, _: number, x: number[]) => {
      for (const { to, deep } of layers(drawTo)) for (let i = 0; i < (to ?? deep!).z.length; i++) if (inside(i % W, Math.floor(i / W))) { if (k !== gl.COLOR) deep!.z[i] = x[0]; else { to!.rgb.fill(x[0], 3 * i, 3 * i + 3); to!.a[i] = x[3] } }
    },
    viewport: (x: number, y: number, wide: number, high: number) => { if (wide !== view[0] || high !== view[1]) throw new Error('drawn to another size'); port = [x, y] },
    bindVertexArray: (x: { from?: Buf } | null) => { corners = x }, vertexAttribPointer: () => { corners!.from = bufs.get(gl.ARRAY_BUFFER)! },
    drawArraysInstanced: (_: number, __: number, ___: number, n: number) => { if (port[0] || port[1]) throw new Error('a sheet drawn aside'); sheet(n) },
    bindFramebuffer: (k: number, f: Frame | null) => { if (k !== gl.DRAW_FRAMEBUFFER) readFrom = f; if (k !== gl.READ_FRAMEBUFFER) drawTo = f },
    blitFramebuffer: (x0: number, y0: number, x1: number, y1: number, _: number, __: number, ___: number, ____: number, what: number) => {
      if (!w.copies) { w.error = 1282; return }
      const b = drawTo!.colour!
      if (what !== gl.COLOR_BUFFER_BIT) throw new Error('its depths copied')
      if (readFrom) throw new Error('copied from another than the canvas')
      if (x0 < 0 || y0 < 0 || x1 > W || y1 > H) throw new Error('copied from past the picture')
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (!inside(x, y)) continue; const i = y * W + x; settle(b, canvas, i) }
    },
    clearColor: (...c: number[]) => { ground = c[3] === 0 ? [0, 0, 0] : background },
    clear: (what = 7) => { for (const { to, deep } of layers(drawTo)) if (scissor === null && what & 2 && deep) { deep.z.fill(1); if (to && what & 1) { to.a.fill(1); for (let i = 0; i < to.rgb.length; i++) to.rgb[i] = ground[i % 3] } } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y)) { const i = y * W + x; if (to && what & 1) { to.rgb.set(ground, 3 * i); to.a[i] = 1 } if (deep && what & 2) deep.z[i] = 1 } },
    bindBuffer: (k: number, b: Buf | null) => { bufs.set(k, b) },
    bufferData: (k: number, x: number | Float32Array) => { bufs.get(k)!.data = typeof x === 'number' ? new ArrayBuffer(x) : (Float32Array.from(x).buffer as ArrayBuffer) },
    bufferSubData: (k: number, to: number, from: Float32Array, start = 0, count = from.length) => { new Float32Array(bufs.get(k)!.data, to, count).set(from.subarray(start, start + count)) },
    drawArrays: (_: number, first: number, count: number) => { if (now) some(first, count); else if (PROGRAMS[prog!.i] === 'dots') dotted(count); else throw new Error('a sheet over no part of the picture') },
  }
  const gl: Any = new Proxy(own, { get: (t, k: string) => (k in t ? t[k] : /^[A-Z][A-Z0-9_]*$/.test(k) ? (consts[k] ??= k.endsWith('_BUFFER_BIT') ? { COLOR_BUFFER_BIT: 1, DEPTH_BUFFER_BIT: 2, STENCIL_BUFFER_BIT: 4 }[k] : n++) : () => {}) })
  const state = {
    buffers: { color: { setMask: (x: boolean) => { mask.rgb = mask.a = x } }, depth: { setMask: (x: boolean) => { mask.z = x }, setTest: (x: boolean) => { test = x }, setFunc: (x: number) => { func = x } }, stencil: { setMask() {}, setTest() {} } },
    bindFramebuffer: (k: number, f: Frame | null) => { gl.bindFramebuffer(k, f) },
    bindTexture: (_: number, t: Cloth | null, slot?: number) => { if (slot !== undefined) active = slot - 1000; textures[active] = t },
    useProgram: (p: Prog | null) => { prog = p; return true }, setBlending() {}, setCullFace: (x: number) => { cull = x },
    setPolygonOffset: (x: boolean, f = 0, u = 0) => { offset = x ? [f, u] : null }, setScissorTest: (x: boolean) => { if (!x) scissor = null }, scissor: (v: THREE.Vector4) => { scissor = v.toArray() },
  }
  const info = { render: { calls: 0, triangles: 0, frame: 0 } }
  const r = {
    copyTextureToTexture: (from: THREE.Texture, to: THREE.Texture) => { to.userData.face = from.userData.face.clone() },
    domElement: { width: W, height: H, addEventListener: (k: string, f: () => void) => { w.on[k] = f } }, info, state, properties: { get }, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1, outputColorSpace: THREE.SRGBColorSpace, shadowMap: { enabled: true, render() {} }, getContext: () => gl, getRenderTarget: () => w.target, getCurrentViewport: (v: THREE.Vector4) => v.set(0, 0, view[0], view[1]),
    renderBufferDirect: (camera: THREE.Camera, _: unknown, g: THREE.BufferGeometry, m: Any, o: THREE.Mesh) => {
      // (its points sent up as it's first drawn, and told so: the room's merge lets go of them then)
      const p = g.attributes.position as Any
      if (p.onUploadCallback && p.array && !get(p).buffer) { get(p).buffer = { data: Float32Array.from(p.array).buffer }; bufs.set(gl.ARRAY_BUFFER, get(p).buffer); p.onUploadCallback() }
      info.render.calls++
      w.order.push(o.name)
      seen(camera, g, m, o)
    },
    render: (scene: THREE.Scene, camera: THREE.Camera) => {
      scene.updateMatrixWorld(); camera.updateMatrixWorld()
      asDrawn(() => {
        // (in three's own order: the scene's callback, the lists of what's to be drawn, the maps, and only then the lamps)
        ;(scene as Any).onBeforeRender(w.r, scene, camera, null, null, null)
        const list = drawn(scene, camera), casting: THREE.Light[] = []
        scene.traverseVisible((o) => { if ((o as THREE.Light).isLight && o.castShadow) casting.push(o as THREE.Light) })
        r.shadowMap.render(...([casting, scene, camera] as unknown as []))
        for (const { o } of drawn(scene, null)) if (!o.layers.test(camera.layers)) throw new Error(`${o.name} out of sight of the lamps' maps`)
        lampsNow(scene, camera)
        w.order.length = 0; w.sheets.length = 0; w.listed = list.map(({ o }) => o.name); info.render.calls = 0; info.render.frame++
        gl.clear()
        for (const { o, m } of list) { o.onBeforeRender(w.r, scene, camera, o.geometry, m, null as never); w.r.renderBufferDirect(camera, scene, o.geometry, m, o, null as never) }
        ;(scene as Any).onAfterRender(w.r, scene, camera, null, null, null)
      })
      shownNow(screen, canvas)
    },
  }
  w.r = r as unknown as THREE.WebGLRenderer
  const drawn = (scene: THREE.Scene, camera: THREE.Camera | null) => {
    const l: { o: THREE.Mesh; m: THREE.Material }[] = []
    scene.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh && (camera === null || o.layers.test(camera.layers))) l.push({ o: o as THREE.Mesh, m: (o as THREE.Mesh).material as THREE.Material }) })
    return l.sort((a, b) => Number(a.m.transparent) - Number(b.m.transparent) || a.o.renderOrder - b.o.renderOrder || (a.m.transparent ? 0 : a.m.id - b.m.id))
  }
  const plain = r.renderBufferDirect, others = canvas.map(() => cloth()), other = parts === 1 ? others[0] : cloth()
  /** the same instant drawn as ever, on a canvas of its own */
  const truth = (scene: THREE.Scene, camera: THREE.Camera): Cloth => {
    const was = canvas.map((c) => ({ ...c })), order = [...w.order], sheets = [...w.sheets]
    canvas.forEach((c, i) => Object.assign(c, others[i]))
    try { asDrawn(() => { lampsNow(scene, camera); scissor = null; gl.clear(); for (const { o, m } of drawn(scene, camera)) plain(camera, scene, o.geometry, m, o) }) } finally { canvas.forEach((c, i) => Object.assign(c, was[i])) }
    shownNow(other, others)
    w.order.splice(0, w.order.length, ...order); w.sheets.splice(0, w.sheets.length, ...sheets)
    return other
  }
  /** a lamp's map of the test's own rule: how much of its light gets to a place */
  const casts = (l: THREE.SpotLight | THREE.DirectionalLight, shade: (at: THREE.Vector3) => number) => { const t = new THREE.DepthTexture(4, 4); l.castShadow = true; l.shadow.map = { depthTexture: t } as never; get(t).__webglTexture = { ...cloth(1), shade } }
  return Object.assign(w, { gl: gl as WebGL2RenderingContext, truth, casts, background })
}
/** how far apart two pictures are at the worst, and where */
export function apart(a: Cloth, b: Cloth) {
  let most = 0, x = 0, y = 0
  for (let i = 0; i < a.rgb.length; i++) { const d = Math.abs(a.rgb[i] - b.rgb[i]); if (d > most) { most = d; const p = Math.floor(i / 3); x = p % W; y = Math.floor(p / W) } }
  return { most, x, y }
}
