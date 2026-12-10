import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { keep } from '@/game/system/hotKeep'

/**
 * (item 1392) The bar's tableware off its places (the chopstick rests and soy dishes, the pairs, the baskets' tissues) is drawn by the bar's own
 * parts, where GuestBar3D says it is (on a floor server's tray, in their hand, in the sink). A part's turn in the frame comes by when it was put
 * in the scene, and the bar's come before GuestBar3D's: in their own turn they drew everything where it had been a frame before, and the tray
 * under it had moved on since, the things on it behind it as its server walked and through its rim. So GuestBar3D has them drawn as soon as
 * it's said where everything is (drawCarried), in the same frame as the trays.
 */
const DRAWS = keep(import.meta.hot, 'CARRIED_DRAWS', new Set<() => void>())

/** what a part draws each frame (useFrame's), drawn by drawCarried, after GuestBar3D's; in the part's own turn only when that hasn't drawn it
 * since its last (no GuestBar3D in the scene) */
export function useCarriedFrame(draw: () => void) {
  const me = useRef({ draw, ran: false })
  useLayoutEffect(() => { me.current.draw = draw })
  useEffect(() => {
    const s = me.current, run = () => { s.ran = true; s.draw() }
    DRAWS.add(run)
    return () => { DRAWS.delete(run) }
  }, [])
  useFrame(() => {
    const s = me.current
    if (s.ran) s.ran = false
    else s.draw()
  })
}

/** everything off the bar's places drawn where it is this frame (GuestBar3D's, once it's laid it all out) */
export const drawCarried = () => { for (const d of DRAWS) d() }
