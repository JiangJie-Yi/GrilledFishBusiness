import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

/*
 * A washroom's round mirror that shows what's in front of it (the owner's: the guests washing their hands seen in it): three's Reflector,
 * the scene drawn again from the far side of the glass into a picture laid on it. Kept cheap: drawn only while the eye is near and the glass
 * is in sight (three skips it when it's off screen or turned away), every other frame, at 512 square; and only what's near the mirror is in
 * it (its own layer: the room it hangs in, the people, the lights), not the whole shop again.
 */
const LAYER = 3
/** how near the eye has to be for the mirror to show its room, not the studio's blur (m, scene units) */
const NEAR = 4.5
/** what's within this of the mirror is drawn in it (its room and what's in it) */
const REACH = 2.2
/** (item 1386) the eye its programs are made for ahead of time (warm): only its layers count there, for which of the lights are in */
const WARM_EYE = new THREE.Camera()
WARM_EYE.layers.set(LAYER)

const SHADER = {
  name: 'RoundMirror',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec2 vLoc;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vLoc = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    varying vec4 vUv;
    varying vec2 vLoc;
    #include <logdepthbuf_pars_fragment>
    #ifdef TONE_MAPPING
    // (the page's tone curve (three's ACESFilmicToneMapping) taken back off a colour: its two matrices' inverses, and what goes into its fraction
    // solved for from what comes out)
    vec3 uncurved(const in vec3 c) {
      const mat3 outBack = mat3(vec3(0.643038, 0.059269, 0.005962), vec3(0.311187, 0.931436, 0.063929), vec3(0.045775, 0.009295, 0.930118));
      const mat3 inBack = mat3(vec3(1.764741, -0.147028, -0.036337), vec3(-0.675778, 1.160252, -0.162436), vec3(-0.088963, -0.013224, 1.198773));
      vec3 y = clamp(outBack * c, 0.0, 0.999);
      vec3 a = 1.0 - 0.983729 * y, b = 0.4329510 * y - 0.0245786;
      vec3 v = (b + sqrt(b * b + 4.0 * a * (0.238081 * y + 0.000090537))) / (2.0 * a);
      return max(inBack * v, 0.0) * 0.6 / toneMappingExposure;
    }
    #endif
    // (one of its points as light: its colours are kept as they go to the screen)
    vec3 lightAt(const in ivec2 p) {
      vec3 c = sRGBTransferEOTF(texelFetch(tDiffuse, clamp(p, ivec2(0), textureSize(tDiffuse, 0) - 1), 0)).rgb;
      #ifdef TONE_MAPPING
      c = uncurved(c);
      #endif
      return c;
    }
    void main() {
      #include <logdepthbuf_fragment>
      // (round: a square of two triangles, its corners cut away here, not a fan of them into its middle)
      if (distance(vLoc, vec2(0.5)) > 0.5) discard;
      // (between its points the light of the four nearest blended, each made light first, then dimmed by the glass: blended by the card as
      // they're kept, what's dark spread out over what's bright beside it, the door's lattice thicker and softer than it is)
      vec2 at = vUv.xy / vUv.w * vec2(textureSize(tDiffuse, 0)) - 0.5, f = fract(at);
      ivec2 p = ivec2(floor(at));
      vec3 base = mix(mix(lightAt(p), lightAt(p + ivec2(1, 0)), f.x), mix(lightAt(p + ivec2(0, 1)), lightAt(p + ivec2(1, 1)), f.x), f.y);
      gl_FragColor = vec4(base * color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

export type Mirror = {
  glass: Reflector
  tick: (scene: THREE.Scene, camera: THREE.Camera, frame: number) => boolean
  /** (item 1386) its picture's programs made now, `later`'s (templates of what comes in only later) too (how many things near it they're for,
   * once they're ready) */
  warm: (gl: THREE.WebGLRenderer, scene: THREE.Scene, later?: readonly THREE.Object3D[]) => Promise<number>
}

/** a round mirror `r` across its radius, its face toward its own +z; tick() each frame says whether it's showing (else show the plain glass) */
export function roundMirror(r: number): Mirror {
  const glass = new Reflector(new THREE.PlaneGeometry(2 * r, 2 * r), {
    textureWidth: 512, textureHeight: 512, multisample: 2, color: new THREE.Color('#dfe6e8'), shader: SHADER, clipBias: 0.002,
  })
  glass.name = 'WashMirrorGlass'
  glass.raycast = () => {}
  // (item 1833: its picture drawn just as the page is, its colours as they go to the screen (three's own name for a picture drawn so is a
  // headset's, isXRRenderTarget; as the door camera's, dining/doorPicture): with the page's own programs, every one. In linear colour, as a
  // picture of one's own is otherwise, each material near it had one more made, and three went over from the one to the other and back again for
  // each in every frame it showed. In half floats as it was: the brightest, pressed close together by the tone curve, still told apart as the
  // glass takes that off them (uncurved), dims them and they go through it again with the rest of the page's colours)
  const to = glass.getRenderTarget() as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }
  to.isXRRenderTarget = true
  to.texture.colorSpace = THREE.SRGBColorSpace
  // (its reflection camera, made once for the eye's and kept: given the mirror's layer only)
  const made = glass.getReflectionCamera.bind(glass)
  glass.getReflectionCamera = (cam: THREE.Camera) => {
    const c = made(cam)
    if (!c.userData.mirror) { c.userData.mirror = true; c.layers.set(LAYER) }
    return c
  }
  // (every other frame: the picture kept from the last one between)
  const draw = glass.onBeforeRender
  let odd = false
  glass.onBeforeRender = function (...args) { odd = !odd; if (odd || glass.forceUpdate) draw.apply(this, args) }
  const at = new THREE.Vector3(), eye = new THREE.Vector3(), face = new THREE.Vector3(), sphere = new THREE.Sphere()
  let swept = -1e9
  // (what's come near it (a guest walked in), the people and the lights, put on its layer; `at` where it is)
  const sweep = (scene: THREE.Scene) => {
    scene.traverse((o) => {
      if ((o as THREE.Light).isLight || (o as THREE.SkinnedMesh).isSkinnedMesh) { o.layers.enable(LAYER); return }
      const m = o as THREE.Mesh
      if (!m.isMesh || o === glass || !m.geometry) return
      // (what's kept out of it: the toilets' warm boxes, item 733 (its picture has no stencil; the warm's laid on the glass where it hangs))
      if (o.userData.noMirror) return
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
      sphere.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld)
      if (sphere.center.distanceTo(at) - sphere.radius < REACH) o.layers.enable(LAYER)
    })
  }
  const tick = (scene: THREE.Scene, camera: THREE.Camera, frame: number) => {
    glass.getWorldPosition(at)
    camera.getWorldPosition(eye)
    // (and looked at from in front, within some 60 degrees of straight on: from above or the side the room's open top is what it'd show,
    // the empty dark round the shop, and the glass went black)
    face.set(0, 0, 1).transformDirection(glass.matrixWorld)
    const to = eye.clone().sub(at)
    const d = to.length()
    const on = d < NEAR && to.dot(face) > 0.5 * d
    glass.visible = on
    // (now and then while it shows: what's come near it put on its layer)
    if (on && frame - swept > 60) {
      swept = frame
      sweep(scene)
    }
    return on
  }
  // (item 1833: with the page's own programs since, as `to` has it above: made here now is only what the page hasn't made itself, and drawn once,
  // its picture's own place on the card)
  // (item 1386: its picture's drawn into a target of its own, in linear colour and not tone mapped (laid on the glass, the glass's shader
  // does those), and three makes another program for each material drawn into it: made the first time it showed, 13 at once, the picture
  // stopped 1.7 s as the eye first came near it (through the owner's own eyes on his way past the washroom to the drinks). What's near it
  // put on its layer now and their programs for its target made, ahead of that; once the page's warming's done (scene/render/Prewarm's
  // whenWarm), made alongside (compileAsync: the picture's not held for them))
  const warm = (gl: THREE.WebGLRenderer, scene: THREE.Scene, later: readonly THREE.Object3D[] = []) => {
    glass.updateWorldMatrix(true, false)
    glass.getWorldPosition(at)
    sweep(scene)
    const near: THREE.Object3D[] = []
    const drawn = (o: THREE.Object3D) => (o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite
    scene.traverse((o) => { if (o !== glass && o.layers.isEnabled(LAYER) && drawn(o)) near.push(o) })
    // (item 1792: and what comes in only later, by its template: with the shop shut there's no customer in it, and theirs, the one material the
    // list was short of, was made as the first of them came near, the picture stopped 0.4 s. Made only, not drawn below: it's not in the scene)
    for (const t of later) t.traverse((o) => { if (drawn(o)) near.push(o) })
    // (those alone, not what's under them: a stand-in whose walk is that list)
    const these = new THREE.Object3D()
    these.traverse = (f) => { for (const o of near) f(o) }
    const was = gl.getRenderTarget()
    gl.setRenderTarget(glass.getRenderTarget())
    let made: Promise<unknown>
    try { made = gl.compileAsync(these, WARM_EYE, scene) } catch (e) { made = Promise.reject(e) } finally { gl.setRenderTarget(was) }
    return made.then(() => {
      // (and drawn into once, from a step in front of it, all that's on its layer drawn whether or not it's in that view (frustumCulled off
      // for it): ANGLE makes a program's part for what it's drawn with the first time it's drawn, and with the programs made already the
      // picture still stopped 0.08 s as the eye first came near it)
      const was: [THREE.Object3D, boolean][] = []
      scene.traverse((o) => { if (o !== glass && o.layers.isEnabled(LAYER)) { was.push([o, o.frustumCulled]); o.frustumCulled = false } })
      const shown = glass.visible
      try {
        glass.updateWorldMatrix(true, false)
        glass.getWorldPosition(at)
        face.set(0, 0, 1).transformDirection(glass.matrixWorld)
        const view = new THREE.PerspectiveCamera(60, 1, 0.05, 20)
        view.position.copy(at).addScaledVector(face, 1)
        view.lookAt(at)
        view.updateMatrixWorld()
        glass.forceUpdate = true
        glass.onBeforeRender(gl, scene, view, glass.geometry, glass.material as THREE.Material, null as unknown as THREE.Group)
      } finally {
        for (const [o, c] of was) o.frustumCulled = c
        glass.visible = shown
      }
      return near.length
    }).catch((e: unknown) => { console.error('[mirror] warm', e); return 0 })
  }
  return { glass, tick, warm }
}
