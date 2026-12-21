// The player's hand on the stone lantern's matchbox (item 1811, the owner's 「要點燃就必須拖曳火柴盒放上去」): pressed on, taken up once the pointer's
// moved a few pixels or held a moment (a click, else), carried till it's let go. What's done with it (where it goes, what it's put to) is
// the lantern's (stoneLantern.tsx); here only the press, the pointer's closed hand, the view held still, and nothing else in the room lit
// or named meanwhile, as with the key ring (till/TillKeys) and the cats.
import type * as THREE from 'three'
import { GRABBING } from '@/scene/people/FigureHit'
import { HOVER, dropGlow } from '@/scene/interact/hoverGlow'
import { FIGURE_CURSOR, dropTip } from '@/scene/interact/hoverTip'
import { eatClick } from '@/scene/interact/eatClick'
import { glyphCursor } from '@/ui/art/glyphs'

export const CURSOR_GRAB = glyphCursor('handOpen', [8, 8])
const CURSOR_HOLD = glyphCursor('handFist', [8, 8])
/** taken up once it's moved this far (px) or held this long */
const HOLD_MS = 180, HOLD_PX = 4

type Controls = { enabled: boolean } | null
/** `can`: whether it may be taken up now; `took`: it has been; `let`: it's been let go of */
export function boxHand(io: { controls: () => Controls; can: () => boolean; took: () => void; let: () => void }) {
  let press: { x: number; y: number; t: number; el: HTMLElement | null } | null = null
  let was: boolean | null = null, el: HTMLElement | null = null, dragged = false
  /** held now; where the pointer is (the page's), the canvas's box and the eye it was taken up from */
  const now = { on: false, x: 0, y: 0, rect: null as DOMRect | null, camera: null as THREE.Camera | null }
  const view = (still: boolean) => {
    const c = io.controls()
    if (!c) return
    if (still) { if (was === null) { was = c.enabled; c.enabled = false } } else if (was !== null) { c.enabled = was; was = null }
  }
  const begin = () => {
    if (!press || now.on) return
    if (!io.can()) return
    el = press.el
    press = null
    dragged = true
    now.rect = el?.getBoundingClientRect() ?? null
    now.on = true
    HOVER.carry = true
    GRABBING.on = true
    FIGURE_CURSOR.cursor = CURSOR_HOLD
    if (el?.style) el.style.cursor = CURSOR_HOLD
    document.body.style.cursor = CURSOR_HOLD
    io.took()
  }
  function move(ev: PointerEvent) {
    now.x = ev.clientX
    now.y = ev.clientY
    if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) >= HOLD_PX) begin()
  }
  function up() {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    window.removeEventListener('blur', up)
    press = null
    if (now.on) {
      now.on = false
      HOVER.carry = false
      GRABBING.on = false
      if (FIGURE_CURSOR.cursor === CURSOR_HOLD) FIGURE_CURSOR.cursor = ''
      document.body.style.cursor = ''
      if (el?.style && el.style.cursor === CURSOR_HOLD) el.style.cursor = ''
      dropGlow([])
      dropTip(null)
      io.let()
    }
    view(false)
    if (dragged) eatClick()
    dragged = false
  }
  /** the view's turning kept off for a press that never reached it after all: given back as it's let go */
  const lone = () => { if (!press && !now.on) view(false) }
  return {
    now,
    /** pressed on it: the press noted, the view's turning kept off */
    down(x: number, y: number, target: HTMLElement | null, camera: THREE.Camera) {
      up()
      press = { x, y, t: performance.now(), el: target }
      now.x = x
      now.y = y
      now.camera = camera
      view(true)
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
      window.addEventListener('blur', up)
    },
    /** held still long enough: taken up */
    hold() { if (press && performance.now() - press.t >= HOLD_MS) begin() },
    up,
    /** the view's turning off before its own controls take the press (they hear it before the room's pointer does) */
    stopView() {
      if (was !== null) return
      view(true)
      window.addEventListener('pointerup', lone, { once: true })
    },
  }
}
