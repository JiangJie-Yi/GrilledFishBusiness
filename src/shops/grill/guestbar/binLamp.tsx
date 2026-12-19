// The light over the bins before the shop (item 1190, the owner's 「晚上會有盞燈打再垃圾桶區域，注意是僅有外面」, his shot the dumpster and the
// three recycling bins on the front gravel by night, dark): from dusk to dawn a warm light on them, and only outside. Its yard lamp went
// (item 1256, the owner's 「這個燈拿掉，但光源還是在」) and the light stayed, thrown from where the lamp's bulb had hung; now (item 1368, the
// owner's 「紅色圈裝一台監視器，黃色裝一盞照明燈，照往垃圾桶的區域」) it's the floodlight's on the shop front's top left (frontWatch.tsx's
// BinFlood): thrown from its lens down along the front at the bins in a narrow beam, nothing of the shop behind them lit (a wide one from up
// there lit the sake barrels, the willow and the rush mat inside, past the shop's front, and left the bins' fronts dark:
// tests/e2e/_flood1368.mjs). It's in the scene from the first (a spot hung in the scene's root, following its lamp, as AnchoredLight's
// points are): only its intensity changes (no light added or taken away).
// Item 1477 (the owner's 「光線似乎不大對，修正一下」, his shot an evening before opening: the bins and the gravel round them lit amber, the
// brightest of the frame, and the floodlight on the front's top a white face with nothing round it lit): its light a white LED's, as its lens
// is lit (the yard lamp's warm bulb's colour had stayed with it, amber under a white lens), under two fifths as strong (1000 candela put 8 times
// the moon's light on the earth before the bins, brighter than the lit shop; 380 out to a reach of 16 puts 3 times), and its shadows cast
// (the dumpster's and the bins' on the gravel and the earth behind them: without them it lit the gravel through the dumpster, and the light on
// the ground read as from nowhere). Still only outside: tests/e2e/_pool1477.mjs, _inside1477.mjs.
import { useEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { QUALITY } from '@/scene/render/quality'
import { skyNow } from '@/shops/grill/dining/ambient'

/** its beam: how wide it is (half its angle: short of what lights the shop behind the bins; 0.24 lit the sake barrels, the willow and the rush
 * mat, tests/e2e/_cone1368.mjs) and how soft its edge; its intensity (candela: the bins are 8 to 10 of the scene's units from it, where the
 * yard lamp's bulb, at 60, was 2 to 3 over them; item 1477: 1000 was 8 times the moon's light on the ground, 380 is 3 times), its reach (the
 * scene's units: fading out past the bins, gone by the street) and colour (item 1477: a white LED's, about 5000 K, as its lens is lit; it was
 * the yard lamp's warm bulb's). Item 1584 (the owner's 「上面的燈可以再揉一點，散一些。」, his shot the pool of it on the gravel before the
 * bins in service, its edge hard): a floodlight's soft beam, falling off all the way from its middle to its edge (penumbra 1: it was full out
 * to half its angle, 0.1, and gone by 0.2: a lit disc with a rim); as strong at its middle, 83% of it at 0.1 (it was all of it), 36% at 0.15
 * (62%), 6% at 0.18 (16%). No wider than it was: the nearest of the shop's inside is 0.2005 off its axis (the sake barrels, then the shades,
 * the rice mat, the willow; tests/e2e/_bin1584c.mjs), lit through the front wall where the page draws no shadows; 0.195 lights none of it
 * (_inside1477.mjs). Wider wants the lamp further out from the wall (0.285 at a fifth of a unit out), where the owner hung it */
const CONE = 0.195, SOFT = 1, CD = 380, REACH = 16, LED = '#ffe4ce'
/** its shadows (item 1477; only where the page draws shadows at all, QUALITY.shadows): its map (its cone's narrow, a texel of it under a
 * hundredth of a unit at the bins), its camera's near (past its own lamp, which casts none) and how far a surface is held off its own shadow
 * (no stripes on the dumpster's lid or the gravel) */
const MAP = 512, NEAR = 0.5, BIAS = -0.0005, NORMAL_BIAS = 0.03
/** (item 1477) where it can light, in its own frame (turned to look down its beam as a light looks, its -z along it: a light's turn changes
 * nothing of its light, three takes a spot's way from its target): its cone out to its reach, boxed. While none of that's in the view
 * ShadowPacer (app/sceneParts) leaves its map as it was (item 730): drawn only while the bins or what's by them are seen. (A box in the
 * scene's own axes, the beam running down along the front at a slant, held half the shop and was in every view but two) */
const LIT_R = REACH * Math.tan(CONE)
const LIT_BOX = new THREE.Box3(new THREE.Vector3(-LIT_R, -LIT_R, -REACH), new THREE.Vector3(LIT_R, LIT_R, 0))
/** how fast it comes on and goes out (a little under half a second) */
const FADE = 5
/** lit from dusk to dawn (a light-sensing lamp's: on as the day goes, off as it comes) */
export const litNow = () => { const s = skyNow(); return s === 'dusk' || s === 'night' }
/** how lit it is now, 0 out to 1 on: its lamp's lens and the glow round it go with it */
export const BIN_LIT = { k: 0 }

/** the light, thrown from `from` toward `to` (points in the frame it's put in: its lamp's) */
export function BinLamp({ from, to }: { from: THREE.Vector3Tuple; to: THREE.Vector3Tuple }) {
  const scene = useThree((s) => s.scene)
  const fromMark = useRef<THREE.Object3D>(null)
  const toMark = useRef<THREE.Object3D>(null)
  const light = useRef<THREE.SpotLight>(null)
  // (its aim: in the scene's root with the light, where the light's direction is taken from)
  const target = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene, target])
  const started = useRef(false)
  useFrame((_, delta) => {
    const l = light.current, f = fromMark.current, t = toMark.current
    if (!l || !f || !t) return
    f.getWorldPosition(l.position)
    t.getWorldPosition(target.position)
    target.updateMatrixWorld()
    l.lookAt(target.position)
    if (l.userData.litBox !== LIT_BOX) l.userData.litBox = LIT_BOX
    const want = litNow() ? 1 : 0, k = BIN_LIT.k
    // (as the page is at its first frame: a game loaded by night has it on from the start)
    if (!started.current) { started.current = true; BIN_LIT.k = want }
    else if (k !== want) BIN_LIT.k = want > k ? Math.min(1, k + delta * FADE) : Math.max(0, k - delta * FADE)
    l.intensity = CD * BIN_LIT.k
  })
  return (
    <>
      <object3D ref={fromMark} position={from} />
      <object3D ref={toMark} position={to} />
      {createPortal(<spotLight ref={light} target={target} color={LED} intensity={CD * BIN_LIT.k} angle={CONE} penumbra={SOFT} decay={2} distance={REACH}
        castShadow={QUALITY.shadows} shadow-mapSize={[MAP, MAP]} shadow-camera-near={NEAR} shadow-bias={BIAS} shadow-normalBias={NORMAL_BIAS} />, scene)}
    </>
  )
}
