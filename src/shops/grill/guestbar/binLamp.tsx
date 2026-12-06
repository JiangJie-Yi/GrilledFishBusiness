// The light over the bins before the shop (item 1190, the owner's 「晚上會有盞燈打再垃圾桶區域，注意是僅有外面」, his shot the dumpster and the
// three recycling bins on the front gravel by night, dark): from dusk to dawn a warm light thrown down on them from 2.6 m over the gravel, a
// little before their fronts (so their fronts and their lids are lit, not only the gravel), and only outside: the shop's floor behind the
// bins stands higher than the gravel, so the cone leans back from where it's thrown from no further than the line from there to the floor's
// front edge (BACK_LEAN under that line's 33°): nothing of the shop behind is lit (the dumpster's lids' last few centimetres at their hinges
// fall just outside it). By day it's out. The yard lamp it came from (a slim steel post, a bracket, an enamel shade, its bulb and the glow
// round it) is gone (item 1256, the owner's 「這個燈拿掉，但光源還是在」): the light stays, thrown from where its bulb hung, as it was. It's in
// the scene from the first (a spot hung in the scene's root, following that point, as AnchoredLight's points are): only its intensity
// changes (no light added or taken away). Nothing of it to see or point at in the game; in the edit mode an unseen box where it's thrown
// from stands for it, to move it by.
import { useEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { skyNow } from '@/shops/grill/dining/ambient'

/** where it's thrown from (metres; the lamp's post's foot on the gravel at the origin, out along +z, the street's way): where the lamp's bulb
 * hung, 0.9 out on its bracket (2.8 up) and 0.205 under it */
const ARM_L = 0.9, BULB_Y = 2.8 - 0.12 - 0.085
/** its light: how far the cone's axis leans out toward the street from straight down, how wide it is (half its angle) and how soft its edge;
 * its back edge then leans back by BACK_LEAN (the angle less the lean), under the 33° of the line from where it's thrown from, 0.5 before
 * the floor's edge and 1.8 m over it, to the shop's floor's front edge; its intensity (candela) and colour (a warm bulb's) */
const AXIS_LEAN = 0.4, CONE = 0.96, SOFT = 0.4
export const BACK_LEAN = CONE - AXIS_LEAN
const CD = 60, WARM = '#ffd08f'
/** how fast it comes on and goes out (a bulb's: a little under half a second) */
const FADE = 5
/** the edit mode's unseen box for it, round where it's thrown from (metres) */
const PICK = 0.3
/** lit from dusk to dawn (a light-sensing lamp's: on as the day goes, off as it comes) */
const litNow = () => { const s = skyNow(); return s === 'dusk' || s === 'night' }

export function BinLamp() {
  const scene = useThree((s) => s.scene)
  const bulbMark = useRef<THREE.Object3D>(null)
  const aimMark = useRef<THREE.Object3D>(null)
  const light = useRef<THREE.SpotLight>(null)
  // (its aim: in the scene's root with the light, where the light's direction is taken from)
  const target = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene, target])
  // (how lit it is, 0 out to 1 on: as the page is at the start, so a game loaded by night has it on from its first frame)
  const k = useRef(litNow() ? 1 : 0)
  useFrame((_, delta) => {
    const l = light.current, b = bulbMark.current, a = aimMark.current
    if (!l || !b || !a) return
    b.getWorldPosition(l.position)
    a.getWorldPosition(target.position)
    target.updateMatrixWorld()
    const want = litNow() ? 1 : 0
    if (k.current !== want) k.current = want > k.current ? Math.min(1, k.current + delta * FADE) : Math.max(0, k.current - delta * FADE)
    l.intensity = CD * k.current
  })
  const along = Math.sin(AXIS_LEAN), down = Math.cos(AXIS_LEAN)
  return (
    <>
      <group>
        {/* (the edit mode's box for it: never drawn, but there to be picked there (an edit proxy, always its piece), not in the game) */}
        <mesh position={[0, BULB_Y, ARM_L]} visible={false} userData={{ proxy: true }}><boxGeometry args={[PICK, PICK, PICK]} /></mesh>
        <object3D ref={bulbMark} position={[0, BULB_Y, ARM_L]} />
        <object3D ref={aimMark} position={[0, BULB_Y - down, ARM_L + along]} />
      </group>
      {createPortal(<spotLight ref={light} target={target} color={WARM} intensity={CD * k.current} angle={CONE} penumbra={SOFT} decay={2} distance={0} />, scene)}
    </>
  )
}
