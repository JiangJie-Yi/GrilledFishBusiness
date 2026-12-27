import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { useStudio } from '@/scene/render/studio'
import { setTip } from '@/scene/interact/hoverTip'
import { inView } from '@/scene/interact/sfx'
import { nextHeat } from '@/game/kitchen/soup'
import { ALONG, GRILL_OFFSET, handOver, KITCHEN_DROP, LAY, SOUP, WORK_TOP } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { lightSwitchSound } from '@/shops/grill/sounds/restroomSound'
import { ringLights } from '@/shops/grill/sounds/torchSound'
import { GasTap } from './GasTap'
import { GAS, soupFlame } from './gasState'
import { flameOf, steelOf } from './Stove'

/**
 * (item 1970, the owner's 「將湯鍋改成瓦斯爐」 over a picture of the pot on a flat grey electric plate) The miso soup's burner (blender/soupburner.py): a cast-iron double ring on a round stainless tray,
 * the pot standing on its six claws, two brass cocks with wing handles at its front, a ribbed hose down through the counter to the gas cock in the cupboard under it (item 2003, kitchen/GasTap). Low, its outer ring alone burns, short; high, both, their
 * flames up under the pot; out, nothing's drawn of them. Its cocks are turned by a click on them, their wings along the pipe open, across it shut (game/kitchen/soup's heat, as the plate's knob was).
 */
const URL = import.meta.env.BASE_URL + 'models/soupBurner.glb'
useGLTF.preload(URL)
/** its claws' tops over the counter (blender/soupburner.py's REST): what the pot stands on */
export const BURNER_REST = 0.082
/** where it stands: the pot's axis (Decor's MISO_AT), in the counter's own frame, its front toward the cooks */
const AT = new THREE.Vector3().addScaledVector(ALONG, 4.28).addScaledVector(LAY, -1.437).setY(GRILL_OFFSET.y - KITCHEN_DROP + WORK_TOP)
const FACE = Math.atan2(-ALONG.x, -ALONG.z)
/** each ring's flames, how tall at each heat (of the picture's height), the outer one first; and its cock's wing, how far open */
const TALL = [[0, 0.46, 1], [0, 0, 1]] as const
const TURN = [[0, 0.55, 1], [0, 0, 1]] as const
const HERE = new THREE.Vector3()
const TIP = '湯鍋的瓦斯開關'
/** what its cocks are set to, and why it's lit or not */
const says = () => {
  const h = SOUP.heat
  return `${!GAS.tap ? '櫃子裡的瓦斯栓關著' : !GAS.main ? '瓦斯總開關關著' : h !== 'auto' ? ['關', '弱火', '強火'][h] : soupFlame() ? '自動（有湯，弱火）' : SOUP.pot.state === 'empty' ? '自動（鍋子空的，不加熱）' : '自動（打烊，火關著）'}｜點一下切換：自動、關、弱、強`
}

export const SoupBurner = memo(function SoupBurner() {
  useStudio()
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const parts = useMemo(() => {
    const r = (gltf.scene.getObjectByName('SoupBurner') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (the cock in the cupboard: its own)
    r.getObjectByName('GasTap')?.removeFromParent()
    const made = new Map<THREE.Material, THREE.Material>()
    const flames = [0, 1].map((i) => r.getObjectByName(`BurnerFlame${i}`) as THREE.Mesh | undefined)
    const wings = [0, 1].map((i) => r.getObjectByName(`BurnerWing${i}`))
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        // (the flames lit from within, no light of their own; the tray and the fittings polished; the cast iron the shop's toon)
        t = src.name === 'BurnerFlame' ? flameOf(src) : src.name === 'BurnerMetal' ? steelOf(src) : new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
        t.name = src.name
        made.set(src, t)
      }
      m.material = t
      m.castShadow = src.name === 'BurnerIron'
      m.receiveShadow = src.name !== 'BurnerFlame'
    })
    // (its still parts one draw a material, the wings and the flames their own; a line round what's worked and what stands up)
    const moves = new Set<THREE.Object3D>([...flames, ...wings].filter((o): o is THREE.Object3D => !!o))
    mergeByMaterial(r, (o) => moves.has(o))
    inkModel(r, (m) => (m.material as THREE.Material).name === 'BurnerFlame', { width: 0.0014, weld: true })
    for (const f of flames) if (f) { f.renderOrder = 2; f.raycast = () => {}; f.visible = false }
    // (the cocks' wings out of it, to stand in the group that answers the pointer: they're what lights up under it)
    for (const w of wings) w?.removeFromParent()
    return { r, flames, wings, made: [...made.values()] }
  }, [gltf])
  useEffect(() => () => { for (const m of parts.made) { if (m.name === 'BurnerFlame') (m as THREE.MeshBasicMaterial).map?.dispose(); m.dispose() } }, [parts])
  const now = useRef({ tall: [0, 0], turn: [0, 0], was: -1, over: false, flare: 0 }), stands = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const s = now.current, n = soupFlame(), t = clock.elapsedTime
    if (s.was >= 0 && n > s.was) {
      s.flare = 1
      const p = stands.current?.getWorldPosition(HERE)
      if (p && inView(p)) ringLights(p)
    }
    s.was = n
    s.flare = Math.max(0, s.flare - dt * 2.4)
    for (let i = 0; i < 2; i++) {
      // (lit: up past its height and back, a moment; turned down or out: down as the cock's turned)
      const want = TALL[i][n], turn = TURN[i][n]
      s.tall[i] += (want * (1 + 0.45 * s.flare) - s.tall[i]) * (1 - Math.exp(-dt * (want > s.tall[i] ? 11 : 7)))
      if (want === 0 && s.tall[i] < 0.02) s.tall[i] = 0
      s.turn[i] += (turn - s.turn[i]) * (1 - Math.exp(-dt * 9))
      const f = parts.flames[i], w = parts.wings[i]
      if (f) {
        f.visible = s.tall[i] > 0
        // (licking: the height and the way round breathing a little, never both rings alike)
        f.scale.y = s.tall[i] * (0.95 + 0.05 * Math.sin(t * 19 + i * 2.1) * Math.sin(t * 6.3 + i))
        f.rotation.y = 0.012 * Math.sin(t * 11 + i * 1.7)
      }
      // (made across the pipe, shut; open, along it)
      if (w) w.rotation.y = -s.turn[i] * (Math.PI / 2)
    }
    if (s.over) setTip({ title: TIP, hint: says() })
  })
  return (
    <group ref={stands} name="soup-burner" position={AT} rotation-y={FACE}>
      <primitive object={parts.r} />
      {/* (a page kept open since before the tap was made has the model without it) */}
      {gltf.scene.getObjectByName('GasTap') && <GasTap scene={gltf.scene} />}
      {/* (its two cocks, both turned by a click on either) */}
      <group onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; SOUP.heat = nextHeat(SOUP.heat); lightSwitchSound(SOUP.heat !== 0); setTip({ title: TIP, hint: says() }) }}
        onPointerOver={(e) => { handOver.onPointerOver(e); if (getEdit().on) return; now.current.over = true }}
        onPointerOut={(e) => { handOver.onPointerOut(e); now.current.over = false; setTip(null) }}>
        {parts.wings.map((w, i) => w && <primitive key={i} object={w} />)}
        <mesh visible={false} position={[0, 0.034, 0.432]}><boxGeometry args={[0.24, 0.075, 0.1]} /></mesh>
      </group>
    </group>
  )
})
