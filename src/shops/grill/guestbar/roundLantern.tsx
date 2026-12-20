import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { getLights } from '@/scene/render/lightsStore'
import { tick } from '@/scene/kit/speed'
import { SIGN_FONT, signTexture } from '@/scene/props/signFont'
import { useFlare } from '@/scene/effects/lightFlare'
import { FLARE, throughPaper } from '@/shops/grill/decor/lampFlares'
import { HANG } from '@/game/world/fishSway'

/**
 * (item 1713, the owner's 「要再加一個圓形燈籠」, his shot the fish lantern over the doorway by night and the space under it, before the head
 * beam, circled) A round red paper lantern, a 丸提灯 (blender/roundlantern.py): its washi on bamboo ribs between black lacquered caps, 居酒屋
 * on its front and its back (as the staff's aprons have it, item 1711), hung by its ring on the loop at the foot of the round 焼魚 lantern
 * over it (item 1648: the two in one line from the middle rafter, lanterns.tsx's LANTERN_AT; before, by a cord from a bracket out of the
 * head beam). Lit with the door's line (the door's two lanterns and the fish: game/world/roomLights' `door`, lit as the
 * shop opens and put out at last orders, its switch the genkan's lightswitch-door), its paper lit through from the flame (decor/lampFlares'
 * throughPaper: brightest facing the eye, its ribs dark across it), its glow and star the shared flare's (FLARE.round). It swings with the
 * one it hangs from, on that one's ring, and a touch more on its own, with the noren's gusts (game/world/fishSway's lanternPose: STACK_NOW).
 */
/** (item 1648) how the two lanterns hang just now, the 焼魚 one's FishLantern (lanterns.tsx) writing it a frame: their lean and tip on its
 * ring, the red one's own on its ring under it (radians; all 0 till the fish lantern's shown and swaying) */
export const STACK_NOW = { lean: 0, tip: 0, redLean: 0, redTip: 0 }
/** (item 1648) the round lantern's eye's middle (what the two swing about) up from the loop the red one hangs on, in its own units */
const STACK_UP = HANG.lantern - HANG.loop
/** its paper's middle down from its ring's inside (blender/roundlantern.py's "paper middle y"): its flame */
const PAPER_MID = -0.213
export const ROUND_LANTERN_URL = import.meta.env.BASE_URL + 'models/roundLantern.glb'
useGLTF.preload(ROUND_LANTERN_URL)

/** its ribs, how many up its paper (its picture's height) */
const RIBS = 26
/** its paper's picture: red washi, mottled and a little darker toward its caps, its ribs faint lines across it, 居酒屋 down its front (u 0.75)
 * and its back (u 0.25) in black, the characters' edges clean (drawn 2x, the sign font: Zen Antique) */
const drawPaper = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#c4261c'
  g.fillRect(0, 0, w, h)
  // (dyed washi: mottled, its fibres a little lighter)
  let s = 1713
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 26
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,120,90,0.05)' : 'rgba(90,0,0,0.05)'
    g.beginPath(); g.ellipse(x, y, r * 1.6, r, rnd() * Math.PI, 0, Math.PI * 2); g.fill()
  }
  g.strokeStyle = 'rgba(255,190,160,0.08)'
  g.lineWidth = 1
  for (let i = 0; i < 260; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 6 + rnd() * 18
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
  // (darker toward its caps, where the paper's gathered and the flame's light comes through less)
  const end = g.createLinearGradient(0, 0, 0, h)
  end.addColorStop(0, 'rgba(40,0,0,0.5)'); end.addColorStop(0.12, 'rgba(40,0,0,0)')
  end.addColorStop(0.88, 'rgba(40,0,0,0)'); end.addColorStop(1, 'rgba(40,0,0,0.5)')
  g.fillStyle = end
  g.fillRect(0, 0, w, h)
  // (its ribs, faint across it by day; the shader darkens them against the light by night)
  g.strokeStyle = 'rgba(70,0,0,0.28)'
  g.lineWidth = 2
  for (let i = 0; i < RIBS; i++) {
    const y = ((i + 0.5) / RIBS) * h
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke()
  }
  // (居酒屋, down its front and its back: black ink, a pale halo of thinner ink round each stroke as brush on washi bleeds)
  for (const u of [0.75, 0.25]) {
    const x = u * w, size = h * 0.235
    g.font = `bold ${size}px ${SIGN_FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    ;['居', '酒', '屋'].forEach((ch, i) => {
      const y = h * (0.255 + i * 0.245)
      g.lineJoin = 'round'
      g.strokeStyle = 'rgba(40,6,4,0.35)'
      g.lineWidth = size * 0.06
      g.strokeText(ch, x, y)
      g.fillStyle = '#140806'
      g.fillText(ch, x, y)
    })
  }
}
const PAPER_TEX = (() => {
  const t = signTexture(1024, 512, drawPaper, true)
  if (!t) return null
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  t.anisotropy = 4
  return t
})()

/** how lit (0 out .. 1 lit, -1 not yet known), the shader's */
const LIT = { value: -1 }
const MATS = {
  // (toon, as the fish's paper: the sun's light and shade on it by day with a clean edge; its flame's light from within (emissive) by night)
  paper: throughPaper(new THREE.MeshToonMaterial({ map: PAPER_TEX, emissiveMap: PAPER_TEX, emissive: 0x000000 }), LIT, 'round-paper-1713', RIBS),
  cap: new THREE.MeshToonMaterial({ color: '#1c1714' }),
  iron: new THREE.MeshToonMaterial({ color: '#2a2622' }),
}
const lit = () => Math.max(0, LIT.value)

/** the lantern: its bracket still, the rest swinging a touch on its cord (`swing`, about the hook: the model's origin, the cord's top) */
export function RoundLantern() {
  const gltf = useGLTF(ROUND_LANTERN_URL) as unknown as { scene: THREE.Group }
  const stack = useRef<THREE.Group>(null)
  const swing = useRef<THREE.Group>(null)
  const flareAt = useRef<THREE.Object3D>(null)
  const parts = useMemo(() => {
    const r = gltf.scene.clone(true)
    const hung = new THREE.Group()
    const meshes: THREE.Mesh[] = []
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
    for (const m of meshes) {
      const name = (m.material as THREE.Material).name
      m.material = name === 'RoundLanternPaper' ? MATS.paper : name === 'RoundLanternCap' ? MATS.cap : MATS.iron
      m.castShadow = false
      if (name === 'RoundLanternPaper') m.receiveShadow = false
      m.userData.noWorld = true
      hung.add(m)
    }
    inkModel(hung, undefined, { width: 0.0015, weld: true })
    return { hung }
  }, [gltf])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const on = getLights().door ? 1 : 0
    LIT.value = LIT.value < 0 ? on : LIT.value + (on - LIT.value) * Math.min(1, tick(dt) * 7)
    const flame = 0.92 + 0.05 * Math.sin(t * 2.1 + 1.3) + 0.03 * Math.sin(t * 5.7)
    MATS.paper.emissive.set('#ffe6cc').multiplyScalar(flame * lit())
    // (with the one over it on that one's ring; on its own under it, front to back most, the wind along the front a little)
    stack.current?.rotation.set(STACK_NOW.lean, 0, STACK_NOW.tip)
    swing.current?.rotation.set(STACK_NOW.redLean, 0, STACK_NOW.redTip)
  })
  useFlare(flareAt, FLARE.round, lit)
  return (
    <group ref={stack} position-y={STACK_UP}>
      <group position-y={-STACK_UP}>
        <group ref={swing}>
          <primitive object={parts.hung} />
          {/* (its flame's middle, the paper's middle) */}
          <object3D ref={flareAt} position={[0, PAPER_MID, 0]} />
        </group>
      </group>
    </group>
  )
}
