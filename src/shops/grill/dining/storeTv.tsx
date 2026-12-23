// The stock room's wall TV (item 1395, the owner's 「增加一台掛壁電視，可以看門口監控。」, his red circle round the corner of its far end wall and the small
// wall over the fridges' backs, beside its lamp): blender/storetv.py's set on a swivel arm in the corner, turned half way between the walls to the
// room's open back, where it's looked into from; the front door's security camera's picture (item 1368's, guestbar/frontWatch) on it as it is just
// now: whoever comes to the door, the lanterns, the sliding door; its name, the shop's day and time and its recording light over it. A left click
// turns it off and on, as the television's upstairs (item 613), with its sound.
// Drawn a few times a second, and only while it's seen (game/world/doorWatch); doorPicture draws it.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { NO_RAY } from '@/scene/interact/pickable'
import { setTip } from '@/scene/interact/hoverTip'
import { inkModel } from '@/scene/render/inkHull'
import { AWAY } from '@/scene/kit/away'
import { whenWarm } from '@/scene/render/Prewarm'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { getClock } from '@/ui/kit/clockStore'
import { drawsNow, nightSight, recOn, watchWords, type WatchLang } from '@/game/world/doorWatch'
import { getLights } from '@/scene/render/lightsStore'
import { lightOn } from '@/game/world/roomLights'
import { handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { tvSwitchSound } from '@/shops/grill/sounds/restroomSound'
import { skyNow } from './ambient'
import { PIC_H, PIC_W, REC, doorPicture } from './doorPicture'

const TV_URL = import.meta.env.BASE_URL + 'models/storeTv.glb'
useGLTF.preload(TV_URL)

/** the set: switched on or off (the player's), kept while the page is open */
const TV = { on: true }
/** (in development: how many times its picture's been drawn, and how long the last took (ms)) */
const DRAWN = { n: 0, ms: 0 }
/** how fast the picture comes up as it's switched on, and goes (a second's worth); and how fast the camera goes over to its infrared and back */
const UP = 2.4, DOWN = 7, SIGHT = 3
/** how often the night sight's grain is another (s) */
const GRAIN = 0.1
/** where the set hangs, its panel's back's middle, in the corner's frame (the end wall's face at z 0, the small wall's at x 0, the room toward -x and
 * +z), and how it's turned: as its arm was made for (blender/storetv.py's HEAD_AT and TURN) */
const HEAD_AT: THREE.Vector3Tuple = [-0.17463, 0, 0.17463], TURN = -Math.PI / 4
/** its picture's size and middle in the set's frame (storetv.py's PIC_H, PIC_Y, GLASS), and the round that holds it */
const SCREEN_H = 0.250875, SCREEN_R = 0.256

/** the models' plain colours as the room's toon ones (one each, for as long as the page is open) */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
const toonOf = (src: THREE.MeshStandardMaterial) => {
  let t = TOONS.get(src.name)
  if (!t) {
    t = new THREE.MeshToonMaterial({ color: src.color })
    t.name = src.name
    TOONS.set(src.name, t)
  }
  return t
}

/** how the wide lens bows its picture: how much of it the middle shows (its middle drawn bigger, its edges drawn in), its corners its own corners */
const BOW = 0.7, ASPECT = PIC_W / PIC_H
/** its screen: the picture as the camera sends it (already the page's colours: written as they are), bowed as a wide lens's is, a little darker to its
 * corners; by its own infrared (`uNight`) black and white, the dark brought up, its sensor's grain in it (`uSeed`, another with every picture); the
 * words over it, the recording light in them out between its blinks (`uRec`); a fine line across it every other row once it's near enough to see
 * them; `uOn`, how far up the picture is; off, dark glass with the room's light lying across its corner */
const SCREEN_MAT = new THREE.ShaderMaterial({
  name: 'StoreTvScreen',
  uniforms: {
    tPic: { value: null as THREE.Texture | null }, tWords: { value: null as THREE.Texture | null }, uOn: { value: 1 }, uNight: { value: 0 }, uSeed: { value: 0 },
    uRec: { value: 1 }, uDot: { value: new THREE.Vector3(REC.x / PIC_H, 1 - REC.y / PIC_H, (REC.r + 2) / PIC_H) },
    uBow: { value: new THREE.Vector2(BOW, (1 - BOW) / (0.25 + 0.25 * ASPECT * ASPECT)) }, uSize: { value: new THREE.Vector2(PIC_W, PIC_H) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      // (a model's pictures are laid from their top down)
      vUv = vec2(uv.x, 1.0 - uv.y);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tPic;
    uniform sampler2D tWords;
    uniform float uOn;
    uniform float uNight;
    uniform float uSeed;
    uniform float uRec;
    uniform vec3 uDot;
    uniform vec2 uBow;
    uniform vec2 uSize;
    varying vec2 vUv;
    #include <common>
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 c = vUv - 0.5, sq = vec2(c.x * uSize.x / uSize.y, c.y);
      float r2 = dot(sq, sq);
      vec3 pic = texture2D(tPic, 0.5 + c * (uBow.x + uBow.y * r2)).rgb;
      // (a cheap sensor's colours: a little greyer and cooler than the eye's)
      float grey = dot(pic, vec3(0.3, 0.59, 0.11));
      vec2 dots = floor(vUv * uSize * 0.5);
      float grain = fract(sin(dot(dots + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      vec3 ir = vec3(min(1.0, pow(grey, 0.62) * 1.12)) * vec3(0.93, 1.0, 0.97) + 0.07 * grain;
      pic = mix(mix(vec3(grey), pic, 0.88) * vec3(0.98, 1.0, 1.03), ir, uNight);
      pic *= 1.05 - 0.3 * r2;
      vec4 words = texture2D(tWords, vUv);
      if (distance(vec2(vUv.x * uSize.x / uSize.y, vUv.y), uDot.xy) < uDot.z) words *= uRec;
      pic = words.rgb + pic * (1.0 - words.a);
      // (its rows, only as they're wider than a couple of the page's dots: smaller they'd swim)
      float rows = vUv.y * uSize.y * 0.5, wide = fwidth(rows);
      pic *= 1.0 - 0.09 * (1.0 - smoothstep(0.25, 0.5, wide)) * step(0.5, fract(rows));
      // (the dark glass, the light of the room lying across its upper corner)
      float sheen = smoothstep(0.0, 0.04, vUv.x * 0.55 + vUv.y - 1.08) * (1.0 - smoothstep(0.2, 0.26, vUv.x * 0.55 + vUv.y - 1.08));
      vec3 glass = vec3(0.055, 0.066, 0.078) + 0.035 * sheen;
      // (coming up: the light behind it first, then the picture)
      vec3 lit = mix(vec3(0.16, 0.19, 0.24), pic, smoothstep(0.45, 1.0, uOn));
      gl_FragColor = vec4(mix(glass, lit, smoothstep(0.0, 0.5, uOn)) + 0.02 * sheen, 1.0);
    }`,
  toneMapped: false,
})
/** its light: red on standby, green as it's on */
const LED_MAT = new THREE.MeshBasicMaterial({ color: '#4fd06a', toneMapped: false })
const LED_ON = new THREE.Color('#4fd06a'), LED_OFF = new THREE.Color('#d23a2c')
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
const says = () => ({ title: '倉庫電視', hint: TV.on ? '門口監視器的即時畫面｜左鍵關掉' : '關著｜左鍵打開，看門口的監視器' })
const langNow = (): WatchLang => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }

/** hung in the corner at the origin, at its own middle's height: the end wall's face at z 0, the small wall's at x 0, the room toward -x and +z */
export function StoreTv() {
  const gltf = useGLTF(TV_URL) as unknown as { scene: THREE.Group }
  const { body, head, screen, led, box } = useMemo(() => {
    const r = gltf.scene.getObjectByName('StoreTv')!.clone(true)
    r.position.set(0, 0, 0)
    const screen = (r.getObjectByName('TvScreen') as THREE.Mesh).geometry, led = (r.getObjectByName('TvLed') as THREE.Mesh).geometry
    for (const n of ['TvScreen', 'TvLed']) r.getObjectByName(n)!.removeFromParent()
    // (the set's own parts where it hangs, turned; the arm, the cable and its cover are the corner's)
    const head = new THREE.Group()
    head.position.set(...HEAD_AT)
    head.rotation.y = TURN
    for (const n of ['TvCase', 'TvChin', 'TvBack']) head.add(r.getObjectByName(n)!)
    r.add(head)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = toonOf(m.material as THREE.MeshStandardMaterial)
      m.castShadow = false
      m.receiveShadow = true
    })
    const c = r.getObjectByName('TvCase') as THREE.Mesh
    if (!c.geometry.boundingBox) c.geometry.computeBoundingBox()
    const box = c.geometry.boundingBox!
    inkModel(r, (m) => /^Tv(Chin|Arm|Duct|Cable)$/.test(m.name), { width: 0.0035, weld: true })
    // (item 1633, the owner's 「hover的時候，僅亮電視面板。」: the set's own parts merged by themselves, apart from the arm, the cable's cover
    // and the pole it hangs by: merged with them, the pointer's glow lit the lot (one draw of all their plain colours); the set at the same
    // place as it was under the corner's parts, set at the origin)
    r.remove(head)
    return { body: r, head, screen, led, box }
  }, [gltf])
  useEffect(() => () => {
    const shared = new Set<THREE.BufferGeometry>()
    gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
    for (const part of [body, head]) part.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !shared.has(m.geometry)) m.geometry.dispose() })
  }, [gltf, body, head])
  const glass = useRef<THREE.Mesh>(null), hover = useRef(false), panel = useRef<THREE.Group>(null)
  // (the pointer over any of it, the arm and the pole too, is over the set; what lights up is the set's own parts, its tag stood over them)
  const onPanel = <E extends { eventObject: THREE.Object3D }>(e: E): E => (panel.current ? { ...e, eventObject: panel.current } : e)
  const pic = useMemo(() => doorPicture(), [])
  useEffect(() => {
    SCREEN_MAT.uniforms.tPic.value = pic.target.texture
    SCREEN_MAT.uniforms.tWords.value = pic.words
    if (import.meta.env.DEV) Object.assign(window, { __storeTv: { TV, DRAWN, pic, toggle } })
    return () => pic.dispose()
  }, [pic])
  // (its first picture as the page's warming's done: what's made for it, the street's program, isn't made as the set's first looked at)
  const gl = useThree((s) => s.gl), sceneNow = useThree((s) => s.scene), eyeNow = useThree((s) => s.camera)
  useEffect(() => whenWarm(() => { if (glass.current) pic.draw(gl, sceneNow, eyeNow, glass.current) }), [pic, gl, sceneNow, eyeNow])
  const w = useMemo(() => ({ k: TV.on ? 1 : 0, since: 1e9, about: true, grain: 0, p: new THREE.Vector3(), n: new THREE.Vector3(), s: new THREE.Vector3(), eye: new THREE.Vector3(), sphere: new THREE.Sphere(), m: new THREE.Matrix4(), f: new THREE.Frustum() }), [])
  useFrame(({ gl, scene, camera, size, clock }, dt) => {
    const o = glass.current
    if (!o) return
    const want = TV.on ? 1 : 0, u = SCREEN_MAT.uniforms
    if (w.k !== want) {
      w.k = want > w.k ? Math.min(1, w.k + dt * UP) : Math.max(0, w.k - dt * DOWN)
      u.uOn.value = w.k
      LED_MAT.color.copy(TV.on ? LED_ON : LED_OFF)
    }
    w.since += dt
    if (w.k <= 0) return
    // ---- whether it's seen: its face to the eye, in the view, and how tall it is on the page
    const cam = camera as THREE.PerspectiveCamera
    o.getWorldPosition(w.p)
    w.n.set(0, 0, 1).transformDirection(o.matrixWorld)
    w.eye.setFromMatrixPosition(cam.matrixWorld)
    const far = w.eye.distanceTo(w.p), facing = w.eye.sub(w.p).dot(w.n) > 0.02 * far
    let seen = facing, tall = 0
    if (facing) {
      o.getWorldScale(w.s)
      w.sphere.set(w.p, SCREEN_R * w.s.x)
      w.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      seen = w.f.setFromProjectionMatrix(w.m).intersectsSphere(w.sphere)
      tall = cam.isPerspectiveCamera ? (SCREEN_H * w.s.y * size.height) / (2 * far * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) * cam.zoom : size.height
    }
    // (item 1872: nor put away, where nothing's drawn)
    if (!seen || AWAY.on) return
    u.uRec.value = recOn(clock.elapsedTime) ? 1 : 0
    if (clock.elapsedTime > w.grain) { w.grain = clock.elapsedTime + GRAIN; u.uSeed.value = (u.uSeed.value + 17.31) % 997 }
    if (!drawsNow({ on: true, seen, tall, about: w.about, since: w.since })) return
    const c = getClock()
    pic.say(watchWords(c.day, c.minute, langNow()))
    const t0 = import.meta.env.DEV ? performance.now() : 0
    const about = pic.draw(gl, scene, camera, o)
    if (about < 0) return
    w.about = about > 0
    // (the camera goes over to its infrared, or back, in about a third of a second; looked at again after a while, it's there already)
    const ir = nightSight(skyNow(), lightOn(getLights(), 'door')) ? 1 : 0, step = w.since > 1 ? 1 : w.since * SIGHT
    u.uNight.value += THREE.MathUtils.clamp(ir - u.uNight.value, -step, step)
    w.since = 0
    if (import.meta.env.DEV) { DRAWN.n++; DRAWN.ms = performance.now() - t0 }
  })
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on) return; toggle(); if (hover.current) setTip(says()) }
  return (
    <>
      <group onClick={click}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (getEdit().on) return; hover.current = true; handOver.onPointerOver(onPanel(e) as never); setTip(says()) }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => { hover.current = false; handOver.onPointerOut(onPanel(e) as never); setTip(null) }}>
        <StaticBatch plain><primitive object={body} /></StaticBatch>
        <group ref={panel}><StaticBatch plain><primitive object={head} /></StaticBatch></group>
        <group position={HEAD_AT} rotation-y={TURN}>
          <mesh material={HIT_MAT} position={[0, 0, (box.min.z + box.max.z) / 2]}><boxGeometry args={[box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z + 0.004]} /></mesh>
        </group>
      </group>
      {/* (not lit by the pointer with the set: its picture's its own, and a glowing copy of it would lose it) */}
      <group position={HEAD_AT} rotation-y={TURN}>
        <mesh ref={glass} geometry={screen} material={SCREEN_MAT} raycast={NO_RAY} />
        <mesh geometry={led} material={LED_MAT} raycast={NO_RAY} />
      </group>
    </>
  )
}
function toggle() { TV.on = !TV.on; tvSwitchSound(TV.on) }
