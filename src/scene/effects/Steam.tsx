import { memo, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { snoise as noise } from '@/scene/shaders/noise'
import { sameProps } from '@/scene/kit/sameProps'
import { crossedSheets } from './sheets'

/** (item 1564) how far into a hood steam drawn up into it goes, past its mouth (where it's gone) */
const HOOD_IN = 0.1
// (item 804: a steam's sheets in one geometry, drawn at once: each vertex with its sheet's seed (aSeed) and its sheet's turn about the upright
// (aTurn, its cos and sin), already turned by it; the twist is about the upright too, so it comes out the same either side of the turn, and
// the drift, in the sheet's own frame as each sheet was drawn by itself, is turned with it)
// (item 1564: drawn up into a hood (uHood: its mouth's middle in the steam's own frame, and how narrow the sheets are to be there, of their
// width; w 0, none): the sheets from their foot to a little inside its mouth whatever height they were made, narrowing into it and over to
// its middle as they near it (the most just under it: the draught's pull), their drift settling as it takes them; vDraw how far it has them)
// (item 1605: narrowed from a fifth of the way up, its puffs squeezed across into thin upright streaks and stretched up, it was a beam of
// light under the lit mouth, not smoke drawn in. Now the draught takes it only in the last of the way, a funnel under the mouth; its puffs
// keep their width as the sheet narrows (vNarrow: the fragment shader reads across it at the sheet's width there, about its middle), stretch
// less, and swirl about as they go in, each sheet its own way; its drift settles only by half, the narrowing doing the rest)
const vertexShader = /* glsl */ `
uniform float uTime;
uniform vec4 uHood;
attribute float aSeed;
attribute vec2 aTurn;
varying vec2 vUv;
varying float vSeed;
varying float vDraw;
varying float vNarrow;
${noise}
void main() {
  vUv = uv;
  vSeed = aSeed;
  vec3 p = position;
  float h = uv.y;
  float draw = 0.0;
  if (uHood.w > 0.0) {
    p.y = h * (uHood.y + ${HOOD_IN.toFixed(3)});
    draw = smoothstep(0.45, 1.0, p.y / uHood.y);
  }
  vDraw = draw;
  vNarrow = uHood.w > 0.0 ? mix(1.0, uHood.w, draw) : 1.0;
  // twist and drift more the higher the steam rises (and, drawn into a hood, swirled about as it's taken)
  float twist = snoise(vec2(h * 0.6 - uTime * 0.05, aSeed)) * 2.5 * h + draw * draw * 0.6 * sin(uTime * 0.9 + aSeed * 1.7 + h * 4.0);
  float s = sin(twist);
  float c = cos(twist);
  p.xz = mat2(c, -s, s, c) * p.xz;
  vec2 drift = vec2(snoise(vec2(h * 0.8 - uTime * 0.12, aSeed + 10.0)), snoise(vec2(h * 0.8 - uTime * 0.12, aSeed + 20.0))) * 0.3 * h * h * (1.0 - 0.5 * draw);
  p.xz += mat2(aTurn.x, -aTurn.y, aTurn.y, aTurn.x) * drift;
  if (uHood.w > 0.0) p.xz = p.xz * vNarrow + uHood.xz * draw;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
uniform vec3 uShade;
uniform float uSpeed;
uniform vec2 uFade;
uniform float uStretch;
varying vec2 vUv;
varying float vSeed;
varying float vDraw;
varying float vNarrow;
${noise}
void main() {
  // (drawn into a hood: its sheets its height to the hood, not their own, their puffs as big and rising as fast as the free steam's at its
  // fullest (uStretch: that height of its own), a little stretched up and hurried as the draught takes them, and as wide as they were as
  // the sheet narrows (vNarrow, item 1605: read across about its middle at its width there, not squeezed into streaks))
  vec2 uv = vec2(((vUv.x - 0.5) * vNarrow + 0.5) * 0.6, vUv.y * 0.35 * uStretch * (1.0 - 0.15 * vDraw) - uTime * uSpeed);
  float n = (snoise(uv * 3.0 + vSeed) * 0.5 + 0.5)
          + (snoise(uv * 7.0 - vSeed) * 0.5 + 0.5) * 0.5;
  n /= 1.5;
  float steam = smoothstep(0.45, 1.0, n);
  steam *= smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
  // (fading out up it from uFade.x to uFade.y: rising freely, from 0.4 of the way up to the top; drawn into a hood, from its mouth to inside it)
  steam *= smoothstep(0.0, 0.15, vUv.y) * smoothstep(uFade.y, uFade.x, vUv.y);
  // soft-edged puffs: a wide ramp at the rim so they melt into the air
  float puff = smoothstep(0.12, 0.42, steam);
  float core = smoothstep(0.4, 0.62, steam);
  vec3 col = mix(uShade, uColor, core);
  gl_FragColor = vec4(col, puff * uOpacity);
}
`

type SteamProps = ThreeElements['group'] & {
  layers?: number
  width?: number
  height?: number
  opacity?: number
  /** puff colour and the shadow band inside it; defaults are white steam with a blue shade */
  color?: string
  shade?: string
  /** how fast the puffs rise */
  speed?: number
  /** 0..1, read every frame and multiplied into the opacity (e.g. how hard the soup is boiling) */
  level?: RefObject<number>
  /** turned about the upright to face the camera, its sheets fanned a little either side of facing it, not crossed all round (item 242: the
   * grill's smoke, seen from above in the grill view, was its crossed sheets edge-on, near nothing even with the fire smoking hard) */
  face?: boolean
  /** (item 1564) a hood over it, read every frame (its mouth's middle in the world, its radius there; `set` once it's hung): the steam's drawn
   * up into it, its full height whatever its level, narrowing into its mouth and gone a little inside it (the grill's smoke into the exhaust
   * duct's hood, shops/grill/decor/hearthLamp's HEARTH_HOOD) */
  hood?: { mouth: THREE.Vector3; r: number; set: boolean }
}
const FACE_AT = new THREE.Vector3()
/** scratch: a hood's mouth in the steam's own frame */
const HOOD_AT = new THREE.Vector3()
const FACE_Q = new THREE.Quaternion()
const FACE_E = new THREE.Euler()

/** the turn of a steam's sheet `i` of `layers` about the upright: fanned a little either side of facing (face), or crossed all round */
const turnOf = (i: number, layers: number, face: boolean) => (face ? (i / Math.max(1, layers - 1) - 0.5) * 0.8 : (i * Math.PI) / layers)

/** each kind of steam's sheets, made once and shared by every steam of that kind (each dish's had its own, let go as it went: in development,
 * where React makes each twice and keeps one, the other was never let go); its `layers` planes turned as the separate sheets were, in one
 * geometry (item 804: one draw for the lot; the grill's smoke was 7, its black smoke 5, a dish's 2 or 3), each vertex with its sheet's seed and
 * turn (the vertex shader's aSeed, aTurn) */
const SHEETS = new Map<string, THREE.BufferGeometry>()
function sheetsOf(width: number, height: number, layers: number, face: boolean) {
  const key = `${width}|${height}|${layers}|${face ? 1 : 0}`
  let g = SHEETS.get(key)
  if (!g) {
    const plane = new THREE.PlaneGeometry(width, height, 8, 28)
    plane.translate(0, height / 2, 0)
    g = crossedSheets(plane, layers, (i) => turnOf(i, layers, face), (i) => i * 7.31)
    plane.dispose()
    SHEETS.set(key, g)
  }
  return g
}

/** steam's materials put by when a steam goes, for the next: disposed, the last of them let their program go and the next steam (a dish
 * served every few seconds) linked it again, a hitch each time; as many as were ever up at once, no more (one a steam: its sheets' seeds are
 * in its geometry) */
const SPARE: THREE.ShaderMaterial[] = []
function steamMaterial() {
  const m = SPARE.pop() ?? new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color() },
      uShade: { value: new THREE.Color() },
      uSpeed: { value: 0 },
      uHood: { value: new THREE.Vector4() },
      uFade: { value: new THREE.Vector2(0.4, 1) },
      uStretch: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  m.uniforms.uOpacity.value = 0
  m.uniforms.uHood.value.set(0, 0, 0, 0)
  m.uniforms.uFade.value.set(0.4, 1)
  m.uniforms.uStretch.value = 1
  return m
}

/** Rising steam (or smoke) built from a few crossed, noise-animated planes. */
// (drawn again only when its props change: a position handed down as a new [x, y, z] with the same numbers is the same place)
export const Steam = memo(SteamImpl, sameProps)
function SteamImpl({ layers = 4, width = 1.1, height = 1.6, opacity = 0.55, color = '#ffffff', shade = '#e6f0fc',
  speed = 0.07, level, face = false, hood, ...props }: SteamProps) {
  const geometry = useMemo(() => sheetsOf(width, height, layers, face), [width, height, layers, face])

  // (taken as it's shown and put by as it goes: made while drawing, a copy React makes and drops (in development) would never come back)
  const [material, setMaterial] = useState<THREE.ShaderMaterial | null>(null)
  useLayoutEffect(() => {
    const m = steamMaterial()
    setMaterial(m)
    return () => { SPARE.push(m) }
  }, [])
  const time = useRef(0)
  const group = useRef<THREE.Group>(null)
  useFrame(({ camera }, delta) => {
    time.current += delta
    const drawn = !!(hood?.set && group.current)
    // gentle steam is also lower: wisps hug the surface, a full boil rises its whole height (drawn into a hood: all of it, faint or thick)
    if (group.current && level) group.current.scale.y = drawn ? 1 : 0.35 + 0.65 * level.current
    // (none at all: not drawn (item 227: the grill's black smoke, at nothing but while something burns, and its pale smoke between batches,
    // were their sheets drawn see-through every frame, a dozen draws for nothing); the same program as the rest of the steam, made at load)
    if (group.current && level) group.current.visible = level.current > 0.004
    // (facing the camera: its turn in the world toward it, less what its parent's turned)
    if (face && group.current?.parent) {
      const g = group.current
      g.getWorldPosition(FACE_AT)
      const yaw = Math.atan2(camera.position.x - FACE_AT.x, camera.position.z - FACE_AT.z)
      g.parent!.getWorldQuaternion(FACE_Q)
      g.rotation.y = yaw - FACE_E.setFromQuaternion(FACE_Q, 'YXZ').y
    }
    if (material) {
      const u = material.uniforms
      u.uTime.value = time.current
      u.uOpacity.value = opacity * (level ? level.current : 1)
      u.uColor.value.set(color)
      u.uShade.value.set(shade)
      u.uSpeed.value = speed
      // (the hood's mouth in its own frame, as it's turned to face the camera this frame)
      if (drawn && hood) {
        const g = group.current!
        g.updateWorldMatrix(true, false)
        g.worldToLocal(HOOD_AT.copy(hood.mouth))
        const y = Math.max(0.05, HOOD_AT.y)
        u.uHood.value.set(HOOD_AT.x, y, HOOD_AT.z, Math.min(1, (hood.r * 0.9) / (width / 2)))
        // (item 1605: thinning from a little under the mouth, as it's taken, not a bright column right up to it)
        u.uFade.value.set((y * 0.9) / (y + HOOD_IN), 1)
        u.uStretch.value = (y + HOOD_IN) / height
      } else if (u.uHood.value.w !== 0) {
        u.uHood.value.w = 0
        u.uFade.value.set(0.4, 1)
        u.uStretch.value = 1
      }
    }
  })

  return (
    <group ref={group} {...props}>
      {material && <mesh geometry={geometry} material={material} renderOrder={1} />}
    </group>
  )
}
