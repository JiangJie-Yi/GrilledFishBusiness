// The TV over the way in (item 1598, the owner's 「這邊塞一台電視」, his red box round the dark board over the noren, inside, between the exit sign
// and the lanterns): blender/doortv.py's set on its tilting bracket, on the shop front's board, looking down the room at the seats. What's on it
// (doorTvShows) by the game's clock (game/world/doorTv): the warm-up, the evening's ball game, the sports news, the late news with its ticker,
// the next business day's weather at the top of every hour. On as the shop opens, off as its staff leave; a left click switches it the other
// way (that holds till the shop's own wish for it turns), with its sound.
// Its picture drawn four times a second at the most, and only while it's on and seen; unlit (the drink fridges' displays' one program, nothing
// compiled for it), its ticker's words slid along their own strip every frame, not drawn.
// (item 1649, the owner's 「電視大台一點」: made bigger in doortv.py, 0.656 to 0.960 across; its picture's size read off its model here, not
// written down twice; the pointer's glow on the set, not its bracket, as the stock room's TV's (item 1633))
// (item 1800, the owner's 「當一樓電視打開時會有機率使客人看及店員閒下來時也會看，並增加客人耐心。」: where its screen is and whether it's on, told to
// those who look up at it (DOOR_TV): the customers' every round of theirs (roasting/tvRound), the staff's kept here (staff/tvIdle))
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { NO_RAY } from '@/scene/interact/pickable'
import { setTip } from '@/scene/interact/hoverTip'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { getClock } from '@/ui/kit/clockStore'
import { DOOR_TV } from '@/game/world/shopState'
import { atBat, channelWords, tvRedraws, tvSet, tvTick, type TvHold } from '@/game/world/doorTv'
import { businessDay } from '@/game/world/weather'
import { tvSays } from '@/game/world/tvWatch'
import { handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { heard } from '@/scene/interact/sfx'
import { GAME_SPEED } from '@/scene/kit/speed'
import { TV_REACH } from '@/game/world/tvSound'
import { tvHeard } from '@/shops/grill/sounds/tvSound'
import { tvWatching } from '@/shops/grill/roasting/tvRound'
import { tvIdle } from '@/shops/grill/staff/tvIdle'
import { nextTv, nowOn, onNow, toggleTv, tvButtons, tvOn, TV, wishNow } from './doorTvSet'
import { PIC_H, PIC_W, PIX, TV_STATIC_S, TV_TAG_S, channelTag, staticSnow } from './tvBrush'
import { TICK_LABEL, TICK_SPEED, TICK_W, drawOff, drawShow, makeTicker, mutedMark, tickerOn, tickerSay } from './doorTvShows'

const TV_URL = import.meta.env.BASE_URL + 'models/doorTv.glb'
useGLTF.preload(TV_URL)

/** (in development: how many times its picture's been drawn, and how long the last took (ms)) */
const DRAWN = { n: 0, ms: 0 }
/** how fast its picture comes up as it's switched on (the light behind it first), and goes to black (a second's worth) */
const UP = 3, DOWN = 9

/** the model's plain colours as the room's toon ones (one each, for as long as the page is open) */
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
/** (item 1736) the tuner box's power light, lit */
const LED_MAT = new THREE.MeshBasicMaterial({ color: '#8affb4' })
/** the pointer's box round it: not drawn */
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false })
const langNow = (): Lang => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }
const says = () => {
  const m = getClock().minute
  return { title: '電視', hint: TV.on ? `${[onNow(), nowOn(m), tvSays(true, tvWatching())].filter(Boolean).join('｜')}｜${tvButtons()}` : `關著｜${tvSays(false, 0)}｜營業時自己會打開｜${tvButtons()}` }
}

/** hung by its bracket's back (on the board's face at the origin), looking out along -z */
export const DoorTv = memo(function DoorTv() {
  const gltf = useGLTF(TV_URL) as unknown as { scene: THREE.Group }
  const { body, mount, screen, strip, hit, dims } = useMemo(() => {
    const r = gltf.scene.getObjectByName('DoorTv')!.clone(true)
    r.position.set(0, 0, 0)
    const screen = (r.getObjectByName('TvScreen') as THREE.Mesh).geometry, strip = (r.getObjectByName('TvTicker') as THREE.Mesh).geometry
    for (const n of ['TvScreen', 'TvTicker']) r.getObjectByName(n)!.removeFromParent()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = m.name === 'TvLed' ? LED_MAT : toonOf(m.material as THREE.MeshStandardMaterial)
      m.castShadow = false
      m.receiveShadow = true
    })
    // (the pointer's box: round the panel as it hangs, tipped, and its bracket)
    const hit = new THREE.Box3().setFromObject(r)
    inkModel(r, (m) => /^Tv(Chin|Mount|Shelf|BoxShow|Led)$/.test(m.name), { width: 0.004, weld: true })
    // (item 1649: the bracket merged by itself, apart from the set: merged with it, the pointer's glow lit them both (item 1633's rule: the
    // set's panel only); where it was, the model's root at the origin)
    const mount = new THREE.Group()
    mount.add(r.getObjectByName('TvMount')!)
    // (its picture's size, read off it (doortv.py's PIC_W, PIC_H): it's tipped about its width, so its height is its box's slant across)
    if (!screen.boundingBox) screen.computeBoundingBox()
    if (!screen.boundingSphere) screen.computeBoundingSphere()
    const b = screen.boundingBox!
    const dims = { halfW: (b.max.x - b.min.x) / 2, tall: Math.hypot(b.max.y - b.min.y, b.max.z - b.min.z), round: screen.boundingSphere!.radius }
    return { body: r, mount, screen, strip, hit, dims }
  }, [gltf])
  useEffect(() => () => {
    const shared = new Set<THREE.BufferGeometry>()
    gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
    for (const part of [body, mount]) part.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !shared.has(m.geometry)) m.geometry.dispose() })
  }, [gltf, body, mount])
  // (its two pictures: the screen's, the ticker's strip's; laid on as the model's pictures are, from their top down)
  const pic = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = PIC_W * PIX; canvas.height = PIC_H * PIX
    const g = canvas.getContext('2d')!
    g.scale(PIX, PIX)
    drawOff(g)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.flipY = false
    // (item 1736: 1024 across, kept so where pictures are held at half (a Mac))
    tex.userData.capScale = 2
    const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    const tk = makeTicker()
    const tickTex = new THREE.CanvasTexture(tk.canvas)
    tickTex.colorSpace = THREE.SRGBColorSpace
    tickTex.flipY = false
    tickTex.wrapS = THREE.RepeatWrapping
    tickTex.repeat.x = ((1 - TICK_LABEL) * PIC_W) / TICK_W
    // (its words as sharp as the screen's where pictures are held at half (a Mac): 1024 across, small)
    tickTex.userData.capScale = 2
    const tickMat = new THREE.MeshBasicMaterial({ map: tickTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
    return { g, tex, mat, tk, tickTex, tickMat }
  }, [])
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __doorTv: { TV, DRAWN, pic, toggle: toggleTv } })
    return () => { pic.tex.dispose(); pic.mat.dispose(); pic.tickTex.dispose(); pic.tickMat.dispose(); DOOR_TV.on = false; tvHeard(false, false, 'news', 0, 0, 0, false) }
  }, [pic])
  const glass = useRef<THREE.Mesh>(null), tape = useRef<THREE.Mesh>(null), hover = useRef(false), panel = useRef<THREE.Group>(null)
  // (the pointer over any of it, its bracket too, is over the set; what lights up is the set's own parts (item 1633's rule))
  const onPanel = <E extends { eventObject: THREE.Object3D }>(e: E): E => (panel.current ? { ...e, eventObject: panel.current } : e)
  const w = useMemo(() => {
    if (!screen.boundingSphere) screen.computeBoundingSphere()
    const nrm = screen.getAttribute('normal')
    return {
      was: false, k: 0, tick: -1, ticking: false, hear: 0, near: 0, pan: 0, wish: false, held: null as TvHold | null, tall: dims.tall, round: dims.round,
      // (what's asked of tvRedraws each frame, kept: nothing made a frame)
      ask: { on: false, seen: false, tall: 0, tick: 0, last: -1 },
      at: screen.boundingSphere!.center.clone(), up: new THREE.Vector3(nrm.getX(0), nrm.getY(0), nrm.getZ(0)),
      p: new THREE.Vector3(), n: new THREE.Vector3(), s: new THREE.Vector3(), eye: new THREE.Vector3(), sphere: new THREE.Sphere(), m: new THREE.Matrix4(), f: new THREE.Frustum(),
    }
  }, [screen, dims])
  useFrame(({ camera, size, clock }, dt) => {
    const o = glass.current, st = tape.current
    if (!o || !st) return
    // ---- on or off: the shop's wish, the player's switch holding against it (worked out again only as either changes)
    const wish = wishNow()
    if (wish !== w.wish || TV.hold !== w.held) {
      const set = tvSet(TV.hold, wish)
      TV.hold = set.hold
      TV.on = set.on
      w.wish = wish
      w.held = TV.hold
    }
    if (TV.on !== w.was) {
      w.was = TV.on
      // (its first picture as soon as it's seen; switched off, its ticker gone with it)
      w.tick = -1
      if (!TV.on) { st.visible = false; w.ticking = false }
    }
    // ---- its picture coming up (eased), or going to black and then the dark glass
    const want = TV.on ? 1 : 0
    if (w.k !== want) {
      w.k = want > w.k ? Math.min(1, w.k + dt * UP) : Math.max(0, w.k - dt * DOWN)
      if (!TV.on && w.k === 0) { drawOff(pic.g); pic.tex.needsUpdate = true; pic.mat.color.setScalar(1) }
      else pic.mat.color.setScalar(TV.on ? w.k * w.k * (3 - 2 * w.k) : w.k)
    }
    // ---- heard while it's on (the owner's 「一樓的電視要有聲音」), as near as it is to the view; quiet with the game stopped
    if (!TV.on || GAME_SPEED.value <= 0) tvHeard(false, false, 'news', 0, 0, 0, false)
    else {
      w.hear -= dt
      if (w.hear <= 0) { w.hear = 0.25; const h = heard(w.p.copy(w.at).applyMatrix4(o.matrixWorld), TV_REACH); w.near = h.near; w.pan = h.pan }
      const c = getClock()
      const on = tvOn(c.minute)
      tvHeard(true, TV.muted, on, w.near, w.pan, clock.elapsedTime, on === 'baseball' && atBat(businessDay(c.day, c.minute), c.minute))
    }
    // ---- (item 1800) the staff with nothing to do, up at it or, it's off, back down; and it as those who watch it know it
    if (!TV.on) {
      if (DOOR_TV.on) { DOOR_TV.on = false; tvIdle(clock.elapsedTime, langNow()) }
      return
    }
    // ---- whether it's seen: its face to the eye, in the view, and how tall it is on the page
    const cam = camera as THREE.PerspectiveCamera
    w.p.copy(w.at).applyMatrix4(o.matrixWorld)
    w.n.copy(w.up).transformDirection(o.matrixWorld)
    DOOR_TV.on = true
    DOOR_TV.x = w.p.x; DOOR_TV.y = w.p.y; DOOR_TV.z = w.p.z
    DOOR_TV.nx = w.n.x; DOOR_TV.ny = w.n.y; DOOR_TV.nz = w.n.z
    tvIdle(clock.elapsedTime, langNow())
    w.eye.setFromMatrixPosition(cam.matrixWorld)
    const far = w.eye.distanceTo(w.p), facing = w.eye.sub(w.p).dot(w.n) > 0.02 * far
    let seen = facing, tall = 0
    if (facing) {
      o.getWorldScale(w.s)
      w.sphere.set(w.p, w.round * w.s.x)
      w.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      seen = w.f.setFromProjectionMatrix(w.m).intersectsSphere(w.sphere)
      tall = cam.isPerspectiveCamera ? ((w.tall * w.s.y * size.height) / (2 * far * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2))) * cam.zoom : size.height
    }
    if (!seen) return
    // ---- another channel (item 1886): a moment's static, then its picture at once, which channel it is in the corner a while
    const since = performance.now() / 1000 - TV.chAt
    if (since < TV_STATIC_S) {
      staticSnow(pic.g, clock.elapsedTime); pic.tex.needsUpdate = true
      st.visible = false; w.ticking = false; w.tick = -1
      return
    }
    // ---- the ticker's words going by: its picture slid along, a screen's worth written in behind as one goes
    if (w.ticking) {
      const t = pic.tickTex
      t.offset.x += (dt * TICK_SPEED) / TICK_W
      if (t.offset.x >= 0.5) { tickerOn(pic.tk); t.offset.x -= 0.5; t.needsUpdate = true }
    }
    // ---- its next frame
    const ask = w.ask
    ask.on = TV.on; ask.seen = seen; ask.tall = tall; ask.tick = tvTick(clock.elapsedTime); ask.last = w.tick
    if (!tvRedraws(ask)) return
    w.tick = ask.tick
    const c = getClock(), lang = langNow()
    const t0 = import.meta.env.DEV ? performance.now() : 0
    const air = drawShow(pic.g, tvOn(c.minute), c.day, c.minute, clock.elapsedTime, lang)
    if (since < TV_TAG_S) channelTag(pic.g, channelWords(TV.ch, c.minute, lang), lang)
    if (TV.muted) mutedMark(pic.g, lang)
    pic.tex.needsUpdate = true
    if (air.ticker && air.list && tickerSay(pic.tk, air.list, lang)) { pic.tickTex.offset.x = 0; pic.tickTex.needsUpdate = true }
    if (air.ticker !== w.ticking) { w.ticking = air.ticker; st.visible = air.ticker }
    if (import.meta.env.DEV) { DRAWN.n++; DRAWN.ms = performance.now() - t0 }
  })
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on) return; toggleTv(); if (hover.current) setTip(says()) }
  const turn = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); e.nativeEvent.preventDefault(); if (getEdit().on) return; nextTv(); if (hover.current) setTip(says()) }
  const mid = useMemo(() => hit.getCenter(new THREE.Vector3()), [hit]), span = useMemo(() => hit.getSize(new THREE.Vector3()), [hit])
  return (
    <group rotation-y={Math.PI}>
      <group onClick={click} onContextMenu={turn}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (getEdit().on) return; hover.current = true; handOver.onPointerOver(onPanel(e) as never); setTip(says()) }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => { hover.current = false; handOver.onPointerOut(onPanel(e) as never); setTip(null) }}>
        <group ref={panel}><StaticBatch plain><primitive object={body} /></StaticBatch></group>
        <StaticBatch plain><primitive object={mount} /></StaticBatch>
        <mesh material={HIT_MAT} position={mid}><boxGeometry args={[span.x, span.y, span.z]} /></mesh>
      </group>
      {/* (not lit by the pointer with the set: its picture's its own, and a glowing copy of it would lose it) */}
      <mesh ref={glass} geometry={screen} material={pic.mat} raycast={NO_RAY} />
      {/* (the ticker's strip: from right of its label, which is on the picture, to the picture's right) */}
      <mesh ref={tape} geometry={strip} material={pic.tickMat} raycast={NO_RAY} visible={false} scale-x={1 - TICK_LABEL} position-x={dims.halfW * TICK_LABEL} />
    </group>
  )
})
