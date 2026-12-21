// The pictures of an exported model (item 1799, scene/render/exportGlb): each read out of the page as a file can hold it. One the page still has
// (a model's own, a canvas painted here) is copied; one only the graphics card has (the build's KTX2 pictures, their levels let go of once
// they're up: ktx2.ts; a picture drawn into: a screen, flatBake's sheets) is drawn once at its own size and read back.
import * as THREE from 'three'
import type { Pictures, PictureUse } from './exportGlb'

const canvasOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const pen = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!
/** a linear colour's step (0 to 255) as the eye's */
const TO_EYE = Uint8ClampedArray.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)) })

let reader: { scene: THREE.Scene; cam: THREE.OrthographicCamera; mat: THREE.ShaderMaterial } | null = null
/** a picture read back from the graphics card, its rows from v = 0 up; `eye`: its colours as the eye has them, else its numbers as they are */
function readBack(gl: THREE.WebGLRenderer, t: THREE.Texture, w: number, h: number, eye: boolean): ImageData {
  if (!reader) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { tPic: { value: null }, uEye: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      vertexShader: 'varying vec2 vAt;\nvoid main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tPic;\nuniform float uEye;\nvarying vec2 vAt;\nvoid main() { vec4 c = textureLod(tPic, vAt, 0.0); gl_FragColor = uEye > 0.5 ? sRGBTransferOETF(c) : c; }',
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
    quad.frustumCulled = false
    const scene = new THREE.Scene()
    scene.add(quad)
    reader = { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat }
  }
  const up = !!(gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false })
  const was = gl.getRenderTarget(), shadows = gl.shadowMap.autoUpdate
  reader.mat.uniforms.tPic.value = t
  reader.mat.uniforms.uEye.value = eye ? 1 : 0
  gl.shadowMap.autoUpdate = false
  gl.setRenderTarget(rt)
  gl.render(reader.scene, reader.cam)
  const px = new Uint8ClampedArray(w * h * 4)
  gl.readRenderTargetPixels(rt, 0, 0, w, h, px)
  gl.setRenderTarget(was)
  gl.shadowMap.autoUpdate = shadows
  reader.mat.uniforms.tPic.value = null
  rt.dispose()
  // (sent up only to be read: let go again, but for one whose levels went as it was sent)
  if (!up && !(t as THREE.CompressedTexture).isCompressedTexture) t.dispose()
  return new ImageData(px, w, h)
}

/** the pictures as they're wanted in a file; `gl`: the renderer they're drawn by; `small`: those with nothing clear in them as JPEG */
export function exportPictures(gl: THREE.WebGLRenderer, small: boolean): Pictures {
  const read = new Map<string, HTMLCanvasElement | null>()
  /** the picture on a canvas, its first row v = 0 */
  const canvas = (t: THREE.Texture, use: PictureUse): HTMLCanvasElement | null => {
    const key = `${t.source.uuid}|${t.colorSpace}|${t.flipY}|${use}`
    let c = read.get(key)
    if (c === undefined) {
      try { c = draw(t, use) } catch (e) { console.warn('export: a picture could not be read', t.name || t.uuid, e); c = null }
      read.set(key, c)
    }
    return c
  }
  const draw = (t: THREE.Texture, use: PictureUse): HTMLCanvasElement | null => {
    const img = t.image as (CanvasImageSource & { width: number; height: number; data?: unknown }) | undefined
    const w = img?.width ?? 0, h = img?.height ?? 0
    if (!w || !h) return null
    const c = canvasOf(w, h), g = pen(c), plain = t.colorSpace !== THREE.SRGBColorSpace
    let px: ImageData | null = null
    if (img instanceof HTMLImageElement || img instanceof HTMLCanvasElement || img instanceof ImageBitmap || (typeof OffscreenCanvas !== 'undefined' && img instanceof OffscreenCanvas)) {
      // (as the card has it: turned over as it's sent up, but for a bitmap, which WebGL never turns)
      g.save()
      if (t.flipY && !(img instanceof ImageBitmap)) { g.translate(0, h); g.scale(1, -1) }
      try { g.drawImage(img, 0, 0, w, h); px = g.getImageData(0, 0, w, h) } catch { px = null }
      g.restore()
      // (a canvas has no colour where it's clear, and a picture drawn solid shows it: read from the card, which has)
      if (px && use !== 'cut' && !(img instanceof HTMLCanvasElement)) for (let i = 3; i < px.data.length; i += 4) if (px.data[i] < 255) { px = null; break }
      if (px && use !== 'data' && plain) for (let i = 0; i < px.data.length; i++) if (i % 4 !== 3) px.data[i] = TO_EYE[px.data[i]]
    }
    px ??= readBack(gl, t, w, h, use !== 'data')
    if (use !== 'cut') for (let i = 3; i < px.data.length; i += 4) px.data[i] = 255
    g.putImageData(px, 0, 0)
    return c
  }
  const solid = (c: HTMLCanvasElement) => { const d = pen(c).getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return false; return true }
  const made = new Map<string, THREE.Texture>()
  const textureOf = (key: string, c: HTMLCanvasElement, like: THREE.Texture, use: PictureUse) => {
    let t = made.get(key)
    if (!t) {
      t = new THREE.Texture(c)
      t.flipY = false
      t.name = like.name
      t.wrapS = like.wrapS; t.wrapT = like.wrapT
      t.magFilter = like.magFilter; t.minFilter = like.minFilter
      t.colorSpace = use === 'data' ? THREE.NoColorSpace : THREE.SRGBColorSpace
      // (numbers never as JPEG: a normal map's blocks would show as facets)
      t.userData.mimeType = small && use !== 'data' && (use === 'colour' || solid(c)) ? 'image/jpeg' : 'image/png'
      made.set(key, t)
    }
    return t
  }
  return {
    map: (t, use) => { const c = canvas(t, use); return c && textureOf(`${t.source.uuid}|${t.colorSpace}|${t.flipY}|${t.wrapS}|${t.wrapT}|${use}`, c, t, use) },
    over: (t, [u0, v0, u1, v1], colour) => {
      const c = canvas(t, 'cut')
      if (!c) return null
      const x = u0 * c.width, y = v0 * c.height, w = Math.max(1, (u1 - u0) * c.width), h = Math.max(1, (v1 - v0) * c.height)
      const out = canvasOf(Math.max(8, Math.round(w)), Math.max(8, Math.round(h))), g = pen(out)
      g.fillStyle = `#${colour.getHexString(THREE.SRGBColorSpace)}`
      g.fillRect(0, 0, out.width, out.height)
      g.drawImage(c, x, y, w, h, 0, 0, out.width, out.height)
      const face = textureOf(`${t.source.uuid}|over|${[u0, v0, u1, v1].map((q) => q.toFixed(5)).join()}|${colour.getHexString()}`, out, t, 'colour')
      face.wrapS = face.wrapT = THREE.ClampToEdgeWrapping
      return face
    },
    greys: (t, k) => {
      // (its clearness is a number, not a colour: made the eye's as a file's colours are)
      const key = `${t.source.uuid}|greys|${k}`, had = made.get(key)
      if (had) return had
      const img = t.image as { width: number; height: number }
      if (!img?.width) return null
      const px = readBack(gl, t, img.width, img.height, false)
      for (let i = 0; i < px.data.length; i += 4) { px.data[i] = px.data[i + 1] = px.data[i + 2] = TO_EYE[Math.min(255, Math.round(px.data[i + 3] * k))]; px.data[i + 3] = 255 }
      const c = canvasOf(img.width, img.height)
      pen(c).putImageData(px, 0, 0)
      return textureOf(key, c, t, 'colour')
    },
  }
}
