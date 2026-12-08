// The light over the bins before the shop (item 1190, the owner's 「晚上會有盞燈打再垃圾桶區域，注意是僅有外面」, his shot the dumpster and the
// three recycling bins on the front gravel by night, dark): from dusk to dawn a warm light on them, and only outside. Its yard lamp went
// (item 1256, the owner's 「這個燈拿掉，但光源還是在」) and the light stayed, thrown from where the lamp's bulb had hung; now (item 1368, the
// owner's 「紅色圈裝一台監視器，黃色裝一盞照明燈，照往垃圾桶的區域」) it's the floodlight's on the shop front's top left (frontWatch.tsx's
// BinFlood): thrown from its lens down along the front at the bins in a narrow beam, nothing of the shop behind them lit (a wide one from up
// there lit the sake barrels, the willow and the rush mat inside, past the shop's front, and left the bins' fronts dark:
// tests/e2e/_flood1368.mjs). It's in the scene from the first (a spot hung in the scene's root, following its lamp, as AnchoredLight's
// points are): only its intensity changes (no light added or taken away).
import { useEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { skyNow } from '@/shops/grill/dining/ambient'

/** its beam: how wide it is (half its angle: the widest that lights all of the dumpster and the three bins and nothing of the shop behind
 * them; 0.24 lit the sake barrels, the willow and the rush mat, tests/e2e/_cone1368.mjs) and how soft its edge; its intensity (candela: the
 * bins are 8 to 10 of the scene's units from it, where the yard lamp's bulb, at 60, was 2 to 3 over them) and colour (a warm bulb's, the
 * yard lamp's) */
const CONE = 0.2, SOFT = 0.5, CD = 1000, WARM = '#ffd08f'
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
      {createPortal(<spotLight ref={light} target={target} color={WARM} intensity={CD * BIN_LIT.k} angle={CONE} penumbra={SOFT} decay={2} distance={0} />, scene)}
    </>
  )
}
