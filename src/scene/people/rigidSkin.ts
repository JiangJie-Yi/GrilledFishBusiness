import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { armOf, SLEEVE_ARM } from './sleeves'

/*
 * A figure that moves in parts drawn as one mesh and one ink line (the owner's: a person in one or two draws): its pieces put together as a
 * single shape, each vertex wholly its piece's part (rigid skinning: one bone each, at full weight), the parts the very groups the figure's
 * motion already moves (its body, its hands, its eyes, what it holds), so nothing in how it moves changes; what comes and goes (a fan, the
 * glasses) is shown and hidden by scaling its part to nothing. Each vertex also carries how it's painted (`paint`): x lit (0) or flat (1),
 * as the eyes are; y whether shadows fall on it (the head takes none); z which picture it's painted from (a figure with more than one).
 */

/** a piece of the figure: its shape (not indexed, in the figure's frame at rest), the part that moves it (an index into the bones), inked or
 * not, flat or lit, shadowed or not, and which picture (0: none, its colour only) */
export type SkinPiece = { geo: THREE.BufferGeometry; bone: number; inked?: boolean; flat?: boolean; shadowless?: boolean; pic?: number
  /** painted over its own colour (the face on the head itself): where its picture's clear, its colour (the skin) shows, never a hole */
  decal?: boolean
  /** (items 1110, 1111) its vertices shared with a second part by where they are (`w`, the figure's frame: 0 all its own part's, 1 all
   * `bone`'s), bending smoothly between the two: the owner's body at his waist, to sit up in his futon with his legs along it */
  blend?: { bone: number; w: (x: number, y: number, z: number) => number }
  /** (item 1851) and some of them wholly a third part's (a sleeve's cuff: sleeves' sleeveCuff) */
  cuff?: { bone: number; w: (x: number, y: number, z: number) => number }
  /** (item 1750) a sleeve (blender/common.py's sleeve): its inside left out of the ink (sleeveInside); (item 1946) and a hem's that stands off the
   * clothes (hemInside) */
  sleeve?: boolean
  /** (item 1951) which side's sleeve it is (1 the figure's right, -1 its left: sleeves' armOf), as it's made in the figure's frame, its cloth not to be drawn out with it (drawnOf); left out
   * or 0 for one of a plain colour, or a band on its cuff */
  arm?: number }

/** (item 1750, the owner's 「所有人物袖口黑色部份都得復原，無須黑色那塊」) a sleeve's inside, by where it takes its picture: the band at the
 * top of the body's picture (blender/common.py's SLEEVE_IN, 0.976 to 0.996 up it, from SLEEVE_BAND 0.972), but for the owner's turned-up
 * cuff's patch there (BOSS_FOLD_UV 0.5 round, FOLD_PATCH 0.06 wide: its band and lip, outside the sleeve). Its ink, pushed out along its
 * normals, went in toward the sleeve's middle: a black plug seen in every cuff, whatever the inside was painted (item 1740 lightened that).
 * Its v as three.js reads it: glTF's, Blender's turned over (1 - v), the band's 0.972 up there below 0.028 here (the first go at this took
 * Blender's v as it was, matched no point of any arm, and left every cuff's plug where it was) */
export const SLEEVE_IN_FROM = 0.972
export const sleeveInside = (u: number, v: number) => 1 - v > SLEEVE_IN_FROM && Math.abs(u - 0.5) > 0.035
/** (item 1946) and a hem's lining, turned in under it (blender/folkwear.py's bell): the very foot of the clothes' picture, 0.012 up it */
export const hemInside = (v: number) => 1 - v < 0.02

/** a sleeve's shape without its inside's triangles (not indexed: three points a triangle), for its ink; a hem's without its lining's */
function sleeveOutside(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const uv = geo.attributes.uv, pos = geo.attributes.position
  if (!uv || geo.index) return geo
  const keep: number[] = []
  for (let t = 0; t + 2 < pos.count; t += 3) {
    let inside = true, lining = true
    for (let k = 0; k < 3; k++) { inside &&= sleeveInside(uv.getX(t + k), uv.getY(t + k)); lining &&= hemInside(uv.getY(t + k)) }
    if (!inside && !lining) keep.push(t, t + 1, t + 2)
  }
  if (keep.length === pos.count) return geo
  const out = new THREE.BufferGeometry()
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name] as THREE.BufferAttribute, n = a.itemSize
    const arr = new (a.array.constructor as new (n: number) => THREE.TypedArray)(keep.length * n)
    keep.forEach((i, j) => { for (let c = 0; c < n; c++) arr[j * n + c] = a.array[i * n + c] })
    out.setAttribute(name, new THREE.BufferAttribute(arr, n, a.normalized))
  }
  return out
}
/** each vertex's parts and their weights: its piece's at full weight, or shared with the piece's `blend` */
function weigh(p: SkinPiece, si: Uint16Array, sw: Float32Array) {
  const pos = p.geo.attributes.position, n = pos.count
  for (let i = 0; i < n; i++) {
    const w = p.blend ? Math.min(1, Math.max(0, p.blend.w(pos.getX(i), pos.getY(i), pos.getZ(i)))) : 0
    si[i * 4] = p.bone
    sw[i * 4] = 1 - w
    if (w > 0) { si[i * 4 + 1] = p.blend!.bone; sw[i * 4 + 1] = w }
    // (item 1951: its sleeve's own part beside it, moving none of it: how far that's drawn out, for its cloth (DRAWN))
    if (w === 0 && p.cuff && p.cuff.w(pos.getX(i), pos.getY(i), pos.getZ(i)) > 0) { si[i * 4] = p.cuff.bone; si[i * 4 + 1] = p.bone }
  }
}

const ones = (n: number, k: number) => new THREE.Float32BufferAttribute(new Float32Array(n * k).fill(1), k)

/** (item 1060, the owner's 「人物的手可以做大一些，像米老鼠那樣，看起來做事也比較合理。」) how much bigger every figure's hands are drawn than
 * made (the staff's, the owner's, the customers'): a cartoon's big round hands, big enough to close round what they hold (a tray's rim, a
 * broom's handle, a cup), at 0.095 of a 1.07 figure they were a pebble each at the end of a reach */
export const HAND_BIG = 1.35
/** every piece of these parts (the hands) made `k` times as big about its part's own middle (the box round all that part's pieces): the hand
 * as one (its palm and its thumb together), where it was, the part that moves it as it was (its grips and its poses unchanged) */
export function growParts(pieces: SkinPiece[], bones: readonly number[], k: number) {
  const box = new THREE.Box3(), c = new THREE.Vector3()
  for (const bone of bones) {
    const mine = pieces.filter((p) => p.bone === bone)
    if (!mine.length) continue
    box.makeEmpty()
    for (const p of mine) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox!) }
    box.getCenter(c)
    for (const p of mine) {
      p.geo.translate(-c.x, -c.y, -c.z).scale(k, k, k).translate(c.x, c.y, c.z)
      p.geo.computeBoundingBox()
      p.geo.computeBoundingSphere()
    }
  }
}

/**
 * (item 1951) Of a sleeve's outside's points (two numbers each): how far down it they are as made (m), and how much of its picture (v) a metre down it takes. Nothing (0, 0) for its
 * inside, its lip, what of it lies on the shoulder with the body's own cloth, and for anything that's no sleeve
 */
export function drawnOf({ geo, arm }: Pick<SkinPiece, 'geo' | 'arm'>): Float32Array {
  const pos = geo.attributes.position, uv = geo.attributes.uv, out = new Float32Array(pos.count * 2)
  if (!arm || !uv) return out
  const its = armOf(arm), T = new THREE.Vector3().fromArray(its.T), a = new THREE.Vector3().fromArray(its.a)
  const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e = new THREE.Vector3(), f = new THREE.Vector3(), mid = new THREE.Vector3()
  const outside: number[] = [], rates: number[] = []
  for (let t = 0; t + 2 < pos.count; t += 3) {
    P.forEach((p, k) => p.fromBufferAttribute(pos, t + k).sub(T))
    const down = P.map((p) => p.dot(a))
    if (Math.min(...down) < -1e-3 || Math.max(...down) < 0.03) continue
    // (which way it looks: out from the sleeve's middle)
    mid.copy(P[0]).add(P[1]).add(P[2]).divideScalar(3)
    mid.addScaledVector(a, -mid.dot(a)).normalize()
    if (e.subVectors(P[1], P[0]).cross(f.subVectors(P[2], P[0])).normalize().dot(mid) < 0.6) continue
    outside.push(t)
    // (its side down the sleeve: of those that go down it, the shortest on the picture)
    let short = Infinity, rate = 0
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3, d = down[j] - down[k], v = uv.getY(t + j) - uv.getY(t + k), long = Math.hypot(uv.getX(t + j) - uv.getX(t + k), v)
      if (Math.abs(d) > 0.02 && long < short) { short = long; rate = v / d }
    }
    if (rate) rates.push(rate)
  }
  if (!rates.length) return out
  // (its cuff's slant has some of them more and some less: the one in the middle)
  const per = rates.sort((x, y) => x - y)[rates.length >> 1]
  for (const t of outside) for (let k = 0; k < 3; k++) { out[(t + k) * 2] = e.fromBufferAttribute(pos, t + k).sub(T).dot(a); out[(t + k) * 2 + 1] = per }
  return out
}
/** ...and what the figures' program does with them: how far down its sleeve each point is now it's drawn out (its part's stretch; at its cuff, carried to the end whole, the sleeve's beside it;
 * a breath's or a step's few hundredths aside), and the cloth's picture there (sleeves' clothAt) wherever it's read from */
const DRAWN = (() => {
  const { a } = armOf(1), n = (v: number) => v.toFixed(5), LEN = n(SLEEVE_ARM.len)
  return {
    pars: '\nattribute vec2 drawn;\nvarying vec3 vDrawn;',
    vertex: `
vDrawn = vec3( drawn, drawn.x );
#ifdef USE_SKINNING
if ( drawn.y != 0.0 ) {
  vec4 downIt = bindMatrix * vec4( position.x < 0.0 ? ${n(-a[0])} : ${n(a[0])}, ${n(a[1])}, ${n(a[2])}, 0.0 );
  float own = length( ( bindMatrixInverse * ( boneMatX * downIt ) ).xyz ), beside = length( ( bindMatrixInverse * ( boneMatY * downIt ) ).xyz );
  vDrawn.z = drawn.x * max( 1.0, mix( own, beside, skinWeight.y ) - 0.05 ) + ${LEN} * max( 0.0, beside - own ) * ( 1.0 - skinWeight.y );
}
#endif`,
    fragment: `
varying vec3 vDrawn;
#ifdef USE_MAP
float clothAt( float d ) { return d <= ${LEN} ? d : ${LEN} * abs( mod( ( d - ${LEN} ) / ${LEN}, 2.0 ) - 1.0 ); }
vec2 clothUv;
#ifdef USE_NORMALMAP
vec2 clothNormalUv;
#endif
void clothMoved() {
  vec2 by = vec2( 0.0, vDrawn.y == 0.0 ? 0.0 : vDrawn.y * ( clothAt( vDrawn.z ) - clothAt( vDrawn.x ) ) );
  clothUv = vMapUv + by;
#ifdef USE_NORMALMAP
  clothNormalUv = vNormalMapUv + by;
#endif
}
#define vMapUv clothUv
#ifdef USE_NORMALMAP
#define vNormalMapUv clothNormalUv
#endif
#endif`,
    main: '#ifdef USE_MAP\nclothMoved();\n#endif\n',
  }
})()

/** the pieces as one shape: their positions, normals, UVs and colours, each vertex's part, and how it's painted */
export function skinShape(pieces: SkinPiece[]) {
  const geos = pieces.map((p) => {
    const g = p.geo
    const n = g.attributes.position.count
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), paint = new Float32Array(n * 3)
    weigh(p, si, sw)
    for (let i = 0; i < n; i++) {
      paint[i * 3] = p.decal ? 2 : p.flat ? 1 : 0
      paint[i * 3 + 1] = p.shadowless ? 0 : 1
      paint[i * 3 + 2] = p.pic ?? 0
    }
    const out = new THREE.BufferGeometry()
    out.setAttribute('position', g.attributes.position)
    out.setAttribute('normal', g.attributes.normal)
    out.setAttribute('uv', g.attributes.uv ?? new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2))
    out.setAttribute('color', g.attributes.color ?? ones(n, 3))
    out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4))
    out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4))
    out.setAttribute('paint', new THREE.Float32BufferAttribute(paint, 3))
    out.setAttribute('drawn', new THREE.Float32BufferAttribute(drawnOf(p), 2))
    return out
  })
  const all = geos.length === 1 ? geos[0] : mergeGeometries(geos)
  if (!all) throw new Error('rigidSkin: the pieces would not go together')
  return all
}

/** the ink round the inked pieces: their shapes welded (the normals averaged where faces meet, so pushed out the line stays closed round hard
 * corners), each vertex with its part; null if nothing's inked */
export function skinInkShape(pieces: SkinPiece[]) {
  const inked = pieces.filter((p) => p.inked)
  if (!inked.length) return null
  const geos = inked.map((q) => {
    // (item 1750: a sleeve's inside not inked)
    const p = q.sleeve ? { ...q, geo: sleeveOutside(q.geo) } : q
    const n = p.geo.attributes.position.count
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4)
    weigh(p, si, sw)
    const out = new THREE.BufferGeometry()
    out.setAttribute('position', p.geo.attributes.position)
    out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4))
    out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4))
    return out
  })
  const all = geos.length === 1 ? geos[0] : mergeGeometries(geos)
  if (!all) return null
  // (welded where a point and its part are the same: two parts touching stay apart)
  const w = mergeVertices(all, 1e-5)
  w.computeVertexNormals()
  return w
}

/**
 * (item 1951) Which way a face of a part drawn out one way (a sleeve out to a hand at a phone or a cat: ./sleeves) looks: square to it still. three's own line takes a normal along as it takes
 * the points, so along a sleeve three times its length they all leant over to its end, and the whole of it was as pale as the soft rim where a surface turns from the eye (Person3D's airbrush)
 */
export const SKIN_NORMAL = THREE.ShaderChunk.skinnormal_vertex.replace('objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;',
  'objectNormal = mat3( cross( skinMatrix[ 1 ].xyz, skinMatrix[ 2 ].xyz ), cross( skinMatrix[ 2 ].xyz, skinMatrix[ 0 ].xyz ), cross( skinMatrix[ 0 ].xyz, skinMatrix[ 1 ].xyz ) ) * objectNormal;')

/** the shop's ink (as scene/inkHull's, the same colour), bending with the figure's parts: its back faces pushed out along their skinned normals */
const SKIN_HULLS = new Map<number, THREE.ShaderMaterial>()
export function skinHull(width: number) {
  let m = SKIN_HULLS.get(width)
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { uWidth: { value: width }, uColor: { value: new THREE.Color('#3b2a20') } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <skinning_pars_vertex>
        uniform float uWidth;
        void main() {
          #include <skinbase_vertex>
          #include <beginnormal_vertex>
          ${SKIN_NORMAL}
          #include <begin_vertex>
          #include <skinning_vertex>
          // (a part scaled to nothing (put away) has no normal left: it stays nothing, not pushed out to nowhere)
          float nl = length(objectNormal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed + (nl > 1e-6 ? objectNormal / nl : vec3(0.0)) * uWidth, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        void main() { gl_FragColor = vec4(uColor, 1.0); }`,
      side: THREE.BackSide,
    })
    SKIN_HULLS.set(width, m)
  }
  return m
}

/**
 * A toon material taught the figure's `paint`: a flat vertex (the eyes' whites and darks) shows its colour as it is, unlit; a shadowless one
 * (the head) takes no shadow from the shop's lights. Kept with whatever the material already does to its shaders (the people's airbrush).
 */
/** the least a figure's lit by, of its own colour (all of them: the owner, the staff, the guests) */
export const FIGURE_FLOOR = 0.32

export function paintable<M extends THREE.Material>(m: M, { decal = false }: { decal?: boolean } = {}): M {
  const before = m.onBeforeCompile
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 paint;\nvarying vec3 vPaint;${DRAWN.pars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvPaint = paint;${DRAWN.vertex}`).replace('#include <skinnormal_vertex>', SKIN_NORMAL)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint;')
      // (item 1951: a sleeve drawn out to a hand held towards the eye is all of it turned away from it: a black kimono's was a pale grey the length of it. Less of the airbrush's soft rim there)
      .replace('rimK * 0.16', 'rimK * mix(0.16, 0.05, clamp((vDrawn.z - vDrawn.x) * 12.0, 0.0, 1.0))')
      // (anything that reads a figure's picture is to come after this: map_pars_fragment and on)
      .replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>${DRAWN.fragment}`).replace('#include <clipping_planes_fragment>', `${DRAWN.main}#include <clipping_planes_fragment>`)
      // (a decal vertex (paint x 2): the picture over the vertex's colour by the picture's alpha, the whole of it there (the face drawn on the
      // head itself: where nothing's drawn, the skin))
      .replace('#include <color_fragment>', decal ? '#include <color_fragment>\nif (vPaint.x > 1.5) { diffuseColor.rgb = mix(vColor.rgb, sampledDiffuseColor.rgb, step(0.5, sampledDiffuseColor.a)) * diffuse; diffuseColor.a = opacity; }' : '#include <color_fragment>')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('&& receiveShadow )', '&& receiveShadow && vPaint.y > 0.5 )'))
      // (never under a third of its own colour (the owner's: at night with the lights off the owner was a lump of charcoal): a figure
      // still reads in the dark, its colours its own; in light it's above that and nothing changes)
      .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, diffuseColor.rgb, step(0.5, vPaint.x) * step(vPaint.x, 1.5));\noutgoingLight = max(outgoingLight, diffuseColor.rgb * ${FIGURE_FLOOR.toFixed(2)});\n#include <opaque_fragment>`)
  }
  const key = m.customProgramCacheKey.bind(m)
  m.customProgramCacheKey = () => `${key()}|paint${decal ? '|decal' : ''}`
  return m
}

/**
 * The figure's one mesh (and its ink), on `root`, bound to `bones` (the groups that move its parts, in the figure, at rest as they are now):
 * each part's inverse taken here, so a vertex goes where its part goes. Its bounds a little generous, for the hands that swing out.
 */
export function rigidFigure(root: THREE.Object3D, pieces: SkinPiece[], material: THREE.Material, bones: THREE.Object3D[], inkWidth: number) {
  const mesh = new THREE.SkinnedMesh(skinShape(pieces), material)
  root.add(mesh)
  const inkGeo = skinInkShape(pieces)
  const ink = inkGeo ? new THREE.SkinnedMesh(inkGeo, skinHull(inkWidth)) : null
  if (ink) {
    ink.raycast = () => {}
    ink.userData.inked = true
    root.add(ink)
  }
  root.updateMatrixWorld(true)
  const inverses = bones.map((b) => b.matrixWorld.clone().invert())
  const skeleton = new THREE.Skeleton(bones as THREE.Bone[], inverses)
  for (const m of ink ? [mesh, ink] : [mesh]) {
    m.bind(skeleton, m.matrixWorld)
    m.computeBoundingSphere()
    m.boundingSphere!.radius *= 1.6
  }
  return { mesh, ink }
}

/**
 * A figure's copy, bound to its own parts. SkeletonUtils' clone gives every skinned mesh in it a skeleton of its own, and the renderer makes
 * each skeleton a picture of its bones' matrices (a texture on the GPU): the body and its ink line were two. Here the ink is put on the
 * body's skeleton (the same bones, the same rest): one each. Let the copy go with `releaseFigure` (or its pictures stay on the GPU: every
 * customer who came and went left two behind, the soak's textures climbing thirty a minute while the shop was open)
 */
export function cloneFigure(src: THREE.Object3D) {
  const root = cloneSkinned(src)
  const skinned: THREE.SkinnedMesh[] = []
  root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh) })
  const first = skinned[0]
  for (const m of skinned.slice(1)) {
    const same = m.skeleton.bones.length === first.skeleton.bones.length && m.skeleton.bones.every((b, i) => b === first.skeleton.bones[i])
    if (!same) continue
    m.skeleton.dispose()
    m.skeleton = first.skeleton
  }
  return root
}
/**
 * (item 1829) a figure as `src` is, with more to its one mesh and its ink: each of `parts` on a bone of its own, a group of the figure's named `name(i)`, at rest inside
 * it (`inside` up its middle) till it's put anywhere. No picture, material or draw more: they're plain colours, on its picture's white patch. The figure's own vertices and
 * bones come first, as they were (each person's colours over them, their face's); the bones put to them are marked `more` (figureCarry: none of the body's)
 */
export function moreParts(src: THREE.Object3D, parts: { geo: THREE.BufferGeometry; inked?: boolean }[], name: (i: number) => string, inside: number) {
  const root = cloneFigure(src), skinned: THREE.SkinnedMesh[] = []
  root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh) })
  const { bones, boneInverses } = skinned[0].skeleton
  const [u, v] = ((skinned[0].material as THREE.Material).userData.whiteUv as [number, number] | undefined) ?? [0, 0]
  const pieces = parts.map(({ geo, inked }, i): SkinPiece => {
    const uv = geo.attributes.uv as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u, v)
    geo.translate(0, inside, 0)
    return { geo, bone: bones.length + i, inked }
  })
  const more = parts.map((_, i) => { const g = new THREE.Group(); g.name = name(i); g.userData.more = true; g.position.y = inside; root.add(g); return g })
  root.updateMatrixWorld(true)
  const skeleton = new THREE.Skeleton([...bones, ...more] as THREE.Bone[], [...boneInverses, ...more.map((g) => g.matrixWorld.clone().invert())])
  for (const m of skinned) {
    const own = m.userData.inked ? skinInkShape(pieces) : skinShape(pieces), all = own && mergeGeometries([m.geometry, own])
    if (!all) throw new Error('rigidSkin: the parts would not go onto the figure')
    m.geometry = all
    m.bind(skeleton, m.bindMatrix)
  }
  return root
}
/** a figure's copy gone: its skeletons' pictures let go from the GPU (its shapes and materials are the template's, shared, and stay) */
export function releaseFigure(root: THREE.Object3D) {
  const done = new Set<THREE.Skeleton>()
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh
    if (!m.isSkinnedMesh || done.has(m.skeleton)) return
    done.add(m.skeleton)
    m.skeleton.dispose()
  })
}

/** an outline (a skinned hull of the shared ink, `uWidth`) drawn as wide as its figure is faded in (`userData.fade`): set for its own draw,
 * put back after, so the others drawn with the same material keep theirs */
export function thinWithFade(m: THREE.Mesh) {
  if (m.userData.thins) return
  m.userData.thins = true
  m.onBeforeRender = (_r, _s, _c, _g, material) => {
    const f = (m.userData.fade as number | undefined) ?? 1
    const u = (material as THREE.ShaderMaterial).uniforms?.uWidth
    if (!u || f >= 1) return
    m.userData.width = u.value
    u.value *= f
    ;(material as THREE.ShaderMaterial).uniformsNeedUpdate = true
  }
  m.onAfterRender = (_r, _s, _c, _g, material) => {
    const u = (material as THREE.ShaderMaterial).uniforms?.uWidth
    if (!u || m.userData.width === undefined) return
    u.value = m.userData.width
    m.userData.width = undefined
    ;(material as THREE.ShaderMaterial).uniformsNeedUpdate = true
  }
}
