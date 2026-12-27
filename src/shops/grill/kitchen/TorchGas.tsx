// (item 1973, the owner's 「噴燈瓦斯也算，然後再噴的時候也是會扣百分比」) What's left in the torch's can, said over it while it burns (whoever has it) and a moment after: a little can
// filled so far up and the per cent, going down as it's played on the coals; and "a new can" as it's changed.
import { memo, useRef, useState, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import { CAN_WEAK, gasSaid } from '@/game/kitchen/torchGas'
import { Html } from '@/scene/interact/Html'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import { IN_USE } from '@/shops/grill/bar'
import { TORCH } from './torchJob'

/** how long it stays up once the flame's out (ms), how high over the can it is (the Roasting frame), how often it's written (ms) */
const LINGER = 1600, RISE = 0.24, EACH = 180

export const GasLeft = memo(function GasLeft({ lang, over }: { lang: Lang; over: RefObject<THREE.Object3D | null> }) {
  const [up, setUp] = useState(false)
  const at = useRef<THREE.Group>(null), tag = useRef<HTMLSpanElement>(null), word = useRef<HTMLElement>(null)
  const till = useRef(0), told = useRef(0)
  const write = () => {
    const el = tag.current, w = word.current
    if (!el || !w) return
    const n = gasSaid(IN_USE.can), changing = TORCH.swap >= 0
    el.style.setProperty('--left-share', String(n / 100))
    el.classList.toggle('is-low', n > 0 && IN_USE.can <= CAN_WEAK)
    el.classList.toggle('is-out', n === 0)
    // (item 2000: from any view but the hearth's own the whole of it's no bigger than this: higher up, clear of the coals)
    el.classList.toggle('is-far', VIEW_NOW.id !== 'grill')
    const text = changing ? tl(lang, '換瓦斯罐', 'ガス缶を交換', 'New gas can') : `${tl(lang, '瓦斯', 'ガス', 'Gas')} ${n}%`
    if (w.textContent !== text) w.textContent = text
  }
  useFrame(() => {
    const now = performance.now(), b = over.current, g = at.current
    if (TORCH.burn > 0.01 || TORCH.swap >= 0) till.current = now + LINGER
    const on = now < till.current
    if (on !== up) setUp(on)
    if (!on || !b || !g?.parent) return
    g.parent.worldToLocal(g.position.setFromMatrixPosition(b.matrixWorld)).y += RISE
    if (now - told.current < EACH) return
    told.current = now
    write()
  })
  return (
    <group ref={at}>
      {up && (
        <Html center zIndexRange={zr(34, 24)} style={NO_POINTER}>
          <span ref={(el) => { tag.current = el; if (el) write() }} className="gas-left"><i><b /></i><em ref={word} /></span>
        </Html>
      )}
    </group>
  )
})
