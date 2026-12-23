// The binchotan model from Blender (blender/binchotan.py): six sticks (a long slim round, a stout one, one snapped off slantwise, one split in
// half, a split wedge and a stub broken at both ends, item 1835) and six broken pieces, sharing one material: the charcoal's face, its relief,
// and how it burns (in its emissive map: r how late each bit of it catches, g its seams and edges, b where its ash lies thick; coalLayer reads
// them). The crate's sticks, the one in the hand, those on the fire and the pieces they break into all come from it, so a stick looks the same
// before it's laid on and after, until the fire catches it.

import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

const URL = import.meta.env.BASE_URL + 'models/binchotan.glb'
useGLTF.preload(URL)

/** a stick as modelled: its length and radius (each one used is scaled from these) */
export const MODEL_LEN = 0.3, MODEL_R = 0.032

export type BinchotanKit = {
  /** a stick `len` long and about `r` round, the `k`th of the six (geometry shared between calls with the same sizes) */
  stick: (len: number, r: number, k: number) => THREE.BufferGeometry
  /** the `k`th broken piece, drawn `len` long */
  chunk: (k: number, len?: number) => THREE.BufferGeometry
  /** the `k`th clump of ash (flat underneath, at y = 0) */
  ash: (k: number) => THREE.BufferGeometry
  /** the `k`th stick and broken piece as modelled (a stick MODEL_LEN long and MODEL_R round, a piece `len` long): the fire's are drawn from
   * these, instanced, each one's size in its instance (coalLayer) */
  stickShape: (k: number) => THREE.BufferGeometry
  chunkShape: (k: number) => { g: THREE.BufferGeometry; len: number }
  ashMap: THREE.Texture | null
  /** the charcoal's face, its relief, and how it burns (above) */
  face: THREE.Texture | null
  normal: THREE.Texture | null
  glow: THREE.Texture | null
  /** (item 1883) its face before the fire's had it: the ash it was smothered in still on it (COLD): the sack's, the crate's, the one in the hand */
  cold: THREE.Texture | null
}

/**
 * (item 1883, the owner's 「炭袋黑黑一坨看不清，要符合真實世界的樣子」) How binchotan looks before it's lit: a pale grey bloom of the ash it was smothered
 * in (the glow's picture has where it lies, its blue), the hard grey charcoal bare where that's flaked off, dark down its cracks; its broken
 * ends (the top `ends` of the picture) with little of it on, a metal's grey. Light: linear. `ash` how much of it at most, `bare` how much lighter
 * the charcoal itself is than the fire's black, `steel` its ends. The fire's own (coalLayer) goes by the same numbers till it catches
 */
export const COLD = { bloom: [0.2, 0.21, 0.235], ash: 0.55, bare: 1.15, endAsh: 0.2, steel: 2.6, ends: 136 / 512 } as const
function coldFace(face: THREE.Texture, glow: THREE.Texture): THREE.Texture {
  const a = face.image as CanvasImageSource & { width: number; height: number }
  const read = (img: CanvasImageSource) => {
    const c = document.createElement('canvas')
    c.width = a.width; c.height = a.height
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(img, 0, 0, a.width, a.height)
    return { c, g, px: g.getImageData(0, 0, a.width, a.height) }
  }
  const out = read(a), d = out.px.data, b = read(glow.image as CanvasImageSource).px.data, col = new THREE.Color()
  const [br, bg, bb] = COLD.bloom, ends = COLD.ends * a.height * a.width * 4
  for (let i = 0; i < d.length; i += 4) {
    const end = i < ends, k = THREE.MathUtils.smoothstep(b[i + 2] / 255, 0.15, 0.85) * (end ? COLD.endAsh : COLD.ash), m = (end ? COLD.steel : COLD.bare) * (1 - k)
    col.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace)
    col.setRGB(Math.min(1, col.r * m + br * k), Math.min(1, col.g * m + bg * k), Math.min(1, col.b * m + bb * k)).convertLinearToSRGB()
    d[i] = col.r * 255; d[i + 1] = col.g * 255; d[i + 2] = col.b * 255
  }
  out.g.putImageData(out.px, 0, 0)
  const t = new THREE.CanvasTexture(out.c)
  t.flipY = face.flipY; t.colorSpace = face.colorSpace; t.wrapS = face.wrapS; t.wrapT = face.wrapT; t.anisotropy = face.anisotropy
  t.name = 'BinCold'
  return t
}

let kit: BinchotanKit | null = null
function kitOf(scene: THREE.Group): BinchotanKit {
  if (kit) return kit
  const sticks: THREE.BufferGeometry[] = [], chunks: { g: THREE.BufferGeometry; len: number }[] = [], ashes: THREE.BufferGeometry[] = []
  let src: THREE.MeshStandardMaterial | null = null, ashSrc: THREE.MeshStandardMaterial | null = null
  scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (m.name.startsWith('BinAsh')) { ashes[Number(m.name.slice(6))] = m.geometry; ashSrc = m.material as THREE.MeshStandardMaterial; return }
    src ??= m.material as THREE.MeshStandardMaterial
    const g = m.geometry
    g.computeBoundingBox()
    if (m.name.startsWith('BinStick')) sticks[Number(m.name.slice(8))] = g
    else if (m.name.startsWith('BinChunk')) chunks[Number(m.name.slice(8))] = { g, len: g.boundingBox!.max.y - g.boundingBox!.min.y }
  })
  const cache = new Map<string, THREE.BufferGeometry>()
  const scaled = (key: string, g: THREE.BufferGeometry, sx: number, sy: number) => {
    let out = cache.get(key)
    if (!out) { out = g.clone().scale(sx, sy, sx); out.computeBoundingSphere(); cache.set(key, out) }
    return out
  }
  const s = src as THREE.MeshStandardMaterial | null
  kit = {
    stick: (len, r, k) => {
      // (sizes in steps, so the many sticks share a few shapes)
      const L = Math.round(len / 0.02) * 0.02, R = Math.round(r / 0.002) * 0.002, i = ((k % 6) + 6) % 6
      return scaled(`s${i}|${L}|${R}`, sticks[i], R / MODEL_R, L / MODEL_LEN)
    },
    chunk: (k, len) => {
      const c = chunks[((k % 6) + 6) % 6]
      // (lengths in 2 cm steps: the pieces share a few dozen shapes all day, not a new one for every break)
      const L = len === undefined ? c.len : Math.max(0.02, Math.round(len / 0.02) * 0.02)
      return scaled(`c${k % 6}|${L}`, c.g, 1, L / c.len)
    },
    ash: (k) => ashes[((k % 6) + 6) % 6],
    stickShape: (k) => sticks[((k % 6) + 6) % 6],
    chunkShape: (k) => chunks[((k % 6) + 6) % 6],
    ashMap: (ashSrc as THREE.MeshStandardMaterial | null)?.map ?? null,
    face: s?.map ?? null,
    normal: s?.normalMap ?? null,
    glow: s?.emissiveMap ?? null,
    cold: s?.map?.image && s.emissiveMap?.image && typeof document !== 'undefined' ? coldFace(s.map, s.emissiveMap) : s?.map ?? null,
  }
  return kit
}

export function useBinchotan(): BinchotanKit {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  return useMemo(() => kitOf(gltf.scene), [gltf])
}

/** the toon steps the fire's charcoal is shaded in (a cartoon's flat light and shade, as the rest of the room) */
const TOON_STEPS = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat)
  t.minFilter = THREE.NearestFilter
  t.magFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
})()
/** the charcoal's material: its face and its relief in flat toon shading, a cartoon's charcoal, dark (no glow of its own: the fire's is
 * coalLayer's, out of the emissive map) */
export function charcoalMaterial(k: BinchotanKit) {
  return new THREE.MeshToonMaterial({
    color: '#ffffff', map: k.face, normalMap: k.normal, normalScale: new THREE.Vector2(0.6, 0.6), gradientMap: TOON_STEPS,
    emissiveMap: k.glow, emissive: new THREE.Color('#000000'), emissiveIntensity: 0,
  })
}
/** the ash a burnt stick leaves: pale grey and granular, flat-shaded in the same toon steps (a faint red can be laid on it) */
export function ashMaterial(k: BinchotanKit) {
  return new THREE.MeshToonMaterial({ color: '#ffffff', map: k.ashMap, gradientMap: TOON_STEPS, emissive: new THREE.Color('#000000'), emissiveIntensity: 0 })
}
