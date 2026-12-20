import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { inkModel } from '@/scene/render/inkHull'
import { useGLTF } from '@react-three/drei'
import { handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { setTip } from '@/scene/interact/hoverTip'
import { getBgmOff, holdPlayer, letPlayerGo, setBgmOff, useBgmOff } from '@/ui/kit/bgmStore'
import { useSfxMuted } from '@/scene/interact/sfx'
import { MusicNotes } from './crates'
import { MUSIC, STAFF_SAY } from '@/game/world/shopState'
/** (item 1058) what the owner says as the music's put on with the shop open: the room livening up */
const MUSIC_ON_LINES = {
  zh: ['來點音樂，大家加把勁！', '有音樂，手腳都輕快起來了。', '放首歌，客人也開心。'],
  ja: ['音楽でもかけて、みんな頑張ろう！', '音楽があると、手が軽くなるな。', '一曲かければ、お客さんも喜ぶ。'],
  en: ['A bit of music, everyone. Let’s go!', 'With a tune on, the work goes quicker.', 'Put a song on: the customers like it too.'],
}

/**
 * The speaker (スピーカー) hung high in the room's corner, angled down toward the floor, as the ones over a shop's counter are: the model
 * from blender/speaker.py (a black cabinet with rounded edges, a domed perforated grille over a woofer and a horn tweeter, a U-shaped yoke on
 * an arm out from a wall plate, the cable looping down from the back). Click it (when not editing) to switch the music on, and again to switch it off; its
 * power light shows which.
 */
const SPEAKER_URL = import.meta.env.BASE_URL + 'models/speaker.glb'
/** the parts drawn with an ink line round them (the small ones, the grille and the light, without) */
const SPEAKER_INKED = /^Speaker(Cabinet|Yoke|WallPlate|Arm|Joint|Knob)/
/** the arm's length as the model has it (blender/speaker.py: WALL - YB), stretched from there to reach the corner */
const SPEAKER_ARM = 0.38 - 0.19

export function WallSpeaker() {
  const [lit, setLit] = useState(false)
  // (silent too while the sound's muted at the clock (the owner's): no thump, no notes, its lamp red)
  const bgmOff = useBgmOff(), muted = useSfxMuted()
  const off = bgmOff || muted
  // (item 1058, the owner's 「播放音樂時，客人會比較開心、員工比較有幹勁(buff)。」: what the music does; item 1682, the owner's 「hover的這個介面
  // 需要有條棒UI可以調整音量大小及選歌」: said on the speaker's own card (ui/hud/SpeakerPlayer), its tag no more, with the music's switch, the
  // songs and how loud on it, up over it while the pointer's on the speaker or the card)
  const card = (e: { camera?: THREE.Camera; nativeEvent?: Event }) => {
    const canvas = e.nativeEvent?.target as HTMLElement | null
    // (over the speaker itself, not the notes drifting up off it)
    if (e.camera && canvas) holdPlayer({ obj: model.card, camera: e.camera, canvas })
  }
  const press = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (getEdit().on) return
    setBgmOff(!getBgmOff())
    // (put on: a word from the owner, the room's mood lifting with it)
    if (!getBgmOff()) STAFF_SAY.say('owner', MUSIC_ON_LINES)
  }
  // (the music playing or not, for the room's buffs: the speaker's switch, whoever turned it (the player's music too, ui/Bgm))
  useEffect(() => { MUSIC.on = !bgmOff }, [bgmOff])
  const gltf = useGLTF(SPEAKER_URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    const toon = new Map<THREE.Material, THREE.MeshToonMaterial>()
    let led: THREE.MeshBasicMaterial | null = null
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'SpeakerLED') {
        led = new THREE.MeshBasicMaterial()
        m.material = led
        return
      }
      let t = toon.get(src)
      if (!t) {
        // (the grille's holes are cut by its alpha: tested, not blended, so what's behind shows sharp and sorts right)
        const grille = src.name === 'SpeakerGrille'
        // (the cabinet, its grille and its arm a charcoal grey, not the model's near-black: in the toon light that came out a flat black slab,
        // a hole in the picture, with nothing of its shape or its grille to show what it was)
        const lift = /^Speaker(Grille|Frame|Steel)$/.test(src.name) ? 2.6 : 1
        const shell = src.name === 'SpeakerABS' || src.name === 'SpeakerBaffle'
        t = new THREE.MeshToonMaterial({ color: shell ? new THREE.Color(src.name === 'SpeakerABS' ? '#45484e' : '#2c2e32') : src.color.clone().multiplyScalar(lift),
          map: shell ? null : src.map, alphaTest: grille ? 0.5 : 0, side: grille ? THREE.DoubleSide : THREE.FrontSide })
        // (the badge's word: a little picture (SpeakerBadgePrint) on a quad a hair proud of it, its letters the picture's alpha)
        if (src.transparent) Object.assign(t, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
        t.name = src.name
        toon.set(src, t)
      }
      m.material = t
      m.castShadow = SPEAKER_INKED.test(m.name)
    })
    inkModel(root, (m) => !SPEAKER_INKED.test(m.name), { width: 0.004, weld: true })
    // (drawn a few parts at a time; the arm and its bracket, which reach back to the corner wherever it's put, on their own; the woofer's cone,
    // dust cap and surround on their own too, to thump with the music)
    // (tipped down 12 degrees on its bracket, as a shop's wall speaker hangs (the owner's: 10 to 15))
    const tilt = root.getObjectByName('SpeakerTilt')
    if (tilt) tilt.rotation.x = 0.21
    mergeByMaterial(root, (o) => /^Speaker(Arm|Mount)/.test(o.name) || /^Speaker(Cone|DustCap|Surround)$/.test(o.name))
    const thump = ['SpeakerCone', 'SpeakerDustCap', 'SpeakerSurround'].map((n) => root.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o)
      .map((o) => ({ o, z: o.position.z, s: o.scale.clone() }))
    let grille: THREE.Object3D | null = null
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === 'SpeakerGrille') grille = m })
    const g = grille as THREE.Object3D | null
    // (item 1682: the card stands over the speaker's body, tipped on its bracket: not over the whole of it, the arm back to the corner and the
    // cable looping down, which from near stood it a hand's breadth up the wall, off the speaker; the whole, if the body's parts were merged away)
    const body = root.getObjectByName('SpeakerTilt')
    const card = body && !new THREE.Box3().setFromObject(body).isEmpty() ? body : root
    return { root, card, led: led as THREE.MeshBasicMaterial | null, toon: [...toon.values()], thump, grille: g ? { o: g, z: g.position.z } : null }
  }, [gltf])
  // (the bass while the music plays (the owner's): every half beat at 120 a minute the woofer's cone pushes out along the speaker's face and
  // swells a little, then springs back; the grille in front of it, which hides most of it, nudged out with it)
  const beat = useRef(0)
  useFrame((_, dt) => {
    const k = off ? 0 : Math.exp(-((beat.current = (beat.current + Math.min(dt, 0.1)) % 0.5) / 0.5) * 9)
    for (const t of model.thump) { t.o.position.z = t.z + 0.005 * k; t.o.scale.copy(t.s).multiplyScalar(1 + 0.04 * k) }
    if (model.grille) model.grille.o.position.z = model.grille.z + 0.002 * k
  })
  useEffect(() => { model.led?.color.set(off ? '#d02a2a' : '#3ddc6a') }, [model, off])
  // (the arm reaches back to the room's corner and the bracket sits in it: found by a ray from the arm's joint straight back, so it still fits
  // wherever the speaker's been moved to. Looked for every half second only until two looks agree, and again once it's moved: asked all the
  // time, the ray caught whatever passed behind it (the notes it plays drifting by among them) and the arm went in and out, on and on)
  const { scene: room, camera } = useThree()
  const outer = useRef<THREE.Group>(null)
  const reachAt = useRef(0)
  const found = useRef({ at: new THREE.Vector3(Infinity, 0, 0), dir: new THREE.Vector3(), len: -1, sure: false })
  useFrame((st) => {
    if (st.clock.elapsedTime - reachAt.current < 0.5) return
    reachAt.current = st.clock.elapsedTime
    const reach = model.root.getObjectByName('SpeakerArmReach'), mount = model.root.getObjectByName('SpeakerMount')
    if (!reach || !mount) return
    // (an arm left broken by a look gone wrong (its stretch not a number) put back to as it's made first: from it, every look after went
    // wrong the same way, and its mesh, everywhere at once, took every click in the editor (item 213: a click on empty space chose the speaker))
    if (!Number.isFinite(reach.scale.z) || !Number.isFinite(mount.position.z)) { reach.scale.z = 1; mount.position.z = reach.position.z - SPEAKER_ARM; found.current.sure = false }
    reach.updateWorldMatrix(true, false)
    const from = reach.getWorldPosition(new THREE.Vector3())
    // (straight back in the arm's parent's frame, not its own: its own has its stretch in it, and squashed to nothing as it's first laid out (the
    // editor's pieces are), the way back came out of it as no way at all)
    const back = new THREE.Vector3(0, 0, -1).transformDirection((reach.parent ?? reach).matrixWorld)
    if (![from.x, from.y, from.z, back.x, back.y, back.z].every(Number.isFinite) || back.lengthSq() < 0.5) return
    const f = found.current
    const still = from.distanceToSquared(f.at) < 1e-6 && back.dot(f.dir) > 0.99999
    if (still && f.sure) return
    const ray = new THREE.Raycaster(from, back, 0.03, 2)
    ray.camera = camera
    ray.params.Line = { threshold: 0 }
    ray.params.Points = { threshold: 0 }
    const mine = (o: THREE.Object3D | null) => {
      for (; o; o = o.parent) if (o === model.root || o === outer.current || o.userData.fadeOccluder || o.userData.fade || o.userData.editHandle) return true
      return false
    }
    const hit = ray.intersectObjects(room.children, true).find((h) => (h.object as THREE.Mesh).isMesh && !mine(h.object))
    if (!hit) return
    // (the distance in the arm's own units: by its parent's scale, not its own, which is the stretch itself: by its own, each look undid the
    // last, the arm long, then short, then long again every half second)
    const k = (reach.parent ?? reach).getWorldScale(new THREE.Vector3()).z || 1
    const len = Math.max(0.05, hit.distance / k)
    if (!Number.isFinite(len)) return
    // (sure once the same wall's found twice from the same place)
    f.sure = still && Math.abs(len - f.len) < 0.002
    f.at.copy(from); f.dir.copy(back); f.len = len
    reach.scale.z = len / SPEAKER_ARM
    mount.position.z = reach.position.z - len
  })
  // (pointed at, it lifts a little out of the dark, to say it can be clicked)
  useEffect(() => { for (const t of model.toon) t.emissive.set(lit ? '#2a2a30' : '#000000') }, [model, lit])
  return (
    <group ref={outer} name="look-speaker" onClick={press} onPointerOver={(e: { stopPropagation: () => void }) => { e.stopPropagation(); if (getEdit().on) return; setLit(true); handOver.onPointerOver(e as never); setTip(null); card(e as never) }}
      // (item 1682: on every move over it too: let go of a bar dragged off the card, the room still had the speaker as the one under the
      // pointer, its card gone and no new 'over' to bring it back)
      onPointerMove={(e: unknown) => { if (!getEdit().on) card(e as never) }}
      onPointerOut={(e: { stopPropagation: () => void }) => { setLit(false); handOver.onPointerOut(e as never); setTip(null); letPlayerGo() }} >
      <MusicNotes playing={!off} />
      {/* (the handlers on a group round it: a primitive's own aren't attached) */}
      <primitive object={model.root} />
    </group>
  )
}
useGLTF.preload(SPEAKER_URL)
