import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { TIP_AIM, useTip } from '@/scene/interact/hoverTip'
import { Glyph } from '@/ui/art/GameIcons'
import { tipIn } from '@/data/tipText'

/** how tall on screen a thing may be (px) for its tag to stand over its top; anything bigger, the tag stays by the pointer */
const ANCHOR_MAX = 220
/** the gap between a thing's top and its tag, and the room kept from the window's edges (px) */
const GAP = 12, EDGE = 8
/** (item 1984) a tag no wider than its words: with what it says on two lines of a length, its box stayed as wide as the one line may be */
const TIP_WORDS = document.createRange()
const hug = (tag: HTMLElement) => {
  tag.style.width = ''
  const wide = tag.offsetWidth, pad = wide - tag.clientWidth + parseFloat(getComputedStyle(tag).paddingLeft) * 2
  let words = 0
  for (const c of tag.children) { TIP_WORDS.selectNodeContents(c); words = Math.max(words, TIP_WORDS.getBoundingClientRect().width) }
  if (words > 0 && Math.ceil(words) + pad < wide - 1) tag.style.width = `${Math.ceil(words) + pad}px`
}
/** how long a tag takes fading out once the pointer's left its thing (ms) */
const FADE_MS = 110
/** (item 1319) where its thing's top falls on the screen, worked out a frame at a time (none made anew each frame) */
const TOP_ON = new THREE.Vector3()

/**
 * The tag over whatever the pointer is on (see scene/hoverTip): the same paper tag as the charcoal's. Over a small thing (a bottle, a
 * switch, a cup) it stands just above that thing's top, kept inside the window (the owner's: by the pointer, among the fridge's bottles it lay
 * over the next ones); over a big one (a wall, the counter) it follows the pointer as before. It fades in.
 */
// (item 374: drawn again only as its own props change; it was with every redraw of the page, 3.3 a second)
export const HoverTip = memo(function HoverTip({ hidden = false }: { hidden?: boolean }) {
  const live = useTip()
  // (the last tag kept a moment once the pointer's left it, fading out, not snapped away)
  const [tip, setShown] = useState(live)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (live) { setShown(live); setLeaving(false); return }
    setLeaving(true)
    const t = window.setTimeout(() => { setShown(null); setLeaving(false) }, FADE_MS)
    return () => window.clearTimeout(t)
  }, [live])
  const el = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  // (where its thing's top is, in the world, once per tag; null: by the pointer)
  const top = useRef<THREE.Vector3 | null>(null)
  // (item 1319: the canvas's box and the tag's size as last laid out, and the place last set: read as the tag's put up and again as either
  // changes size (a ResizeObserver's word, given once the page is laid out anyway), not in each frame's placing: that read came after the
  // frame's other writes to the page (the bubbles, the tags over the room), and the browser worked out its styles and laid it out again
  // there and then: some 1.9 style passes a frame in a rush with a tag stood over a small thing, not one)
  const laid = useRef({ left: 0, top: 0, width: 0, height: 0, w: 0, h: 0, at: '' })
  const measure = () => {
    const n = el.current, canvas = TIP_AIM.canvas, L = laid.current
    if (!n || !canvas) { L.w = 0; return }
    const r = canvas.getBoundingClientRect(), tag = n.firstElementChild as HTMLElement | null
    L.left = r.left; L.top = r.top; L.width = r.width; L.height = r.height
    L.w = tag?.offsetWidth ?? 0; L.h = tag?.offsetHeight ?? 0
  }
  const place = () => {
    const n = el.current
    if (!n) return
    const { camera, canvas } = TIP_AIM, L = laid.current
    if (top.current && camera && canvas) {
      // (one put up hidden (the editor's on) and shown again: measured once it's there)
      if (!L.w) measure()
      const v = TOP_ON.copy(top.current).project(camera)
      const w = L.w, h = L.h
      const x = Math.min(window.innerWidth - EDGE - w / 2, Math.max(EDGE + w / 2, L.left + ((v.x + 1) / 2) * L.width))
      // (over its top; with no room above it, under the pointer's other side, below it)
      let y = L.top + ((1 - v.y) / 2) * L.height - GAP - h
      if (y < EDGE) y = pointer.current.y + GAP * 2
      if (!n.classList.contains('is-anchored')) n.classList.add('is-anchored')
      // (set only as it moves: the camera still, it stays where it is)
      const at = `translate(${x - w / 2}px, ${y}px)`
      if (at !== L.at) { L.at = at; n.style.transform = at }
    } else {
      n.classList.remove('is-anchored')
      // (kept inside the window: by its right edge (the clock's buttons, the next business day's), slid left over the pointer, not run out
      // past the edge (item 327: the next day's tag cut off by the window); 16 px: the tag's own offset from the pointer (.tool-tag's left))
      const tag = n.firstElementChild as HTMLElement | null
      const x = Math.min(pointer.current.x, window.innerWidth - EDGE - 16 - (tag?.offsetWidth ?? 0))
      // (item 1821: and by its top edge, under the pointer, as those over a small thing: the clock's stood off the top of the page all but its
      // last line, the weather's name and how hard it's raining with it; `up`, how far over the pointer it stands (.tool-tag's top))
      const up = -(tag?.offsetTop ?? 0), y = pointer.current.y - up < EDGE ? pointer.current.y + GAP * 2 + up : pointer.current.y
      L.at = `translate(${x}px, ${y}px)`
      n.style.transform = L.at
    }
  }
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY }
      if (!top.current) place()
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  // (item 1984: a font's file come in while a tag's up: its words another width, so fitted to them again)
  useEffect(() => {
    const again = () => {
      const tag = el.current?.firstElementChild as HTMLElement | null | undefined
      if (!tag) return
      hug(tag)
      measure()
      place()
    }
    document.fonts.addEventListener('loadingdone', again)
    return () => document.fonts.removeEventListener('loadingdone', again)
  }, [])
  // (a new tag: what it's over measured once; small enough on screen, its tag over its top, followed as the camera moves)
  // (item 1319: and one put up again, hidden while the editor's on and shown again: a new element, measured and placed afresh)
  useLayoutEffect(() => {
    top.current = null
    laid.current.at = ''
    const { obj, camera, canvas } = TIP_AIM
    if (tip && obj && camera && canvas) {
      const box = new THREE.Box3().setFromObject(obj)
      if (!box.isEmpty()) {
        const r = canvas.getBoundingClientRect()
        const hi = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2)
        const lo = hi.clone().setY(box.min.y)
        const a = hi.clone().project(camera), b = lo.clone().project(camera)
        const tall = (Math.abs(a.y - b.y) / 2) * r.height
        const wide = ((box.max.x - box.min.x) + (box.max.z - box.min.z)) > 0 ? Math.abs(new THREE.Vector3(box.max.x, hi.y, box.max.z).project(camera).x - new THREE.Vector3(box.min.x, hi.y, box.min.z).project(camera).x) / 2 * r.width : 0
        if (a.z < 1 && tall < ANCHOR_MAX && wide < ANCHOR_MAX * 1.5) top.current = hi
      }
    }
    if (el.current?.firstElementChild) hug(el.current.firstElementChild as HTMLElement)
    // (item 1319: the canvas's box and the tag's size read as it's put up, and again only as either changes size)
    measure()
    place()
    if (!top.current) return
    const ro = new ResizeObserver(measure)
    if (canvas) ro.observe(canvas)
    const tag = el.current?.firstElementChild
    if (tag) ro.observe(tag)
    let raf = 0
    const tick = () => { place(); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [tip, hidden])
  if (!tip || hidden) return null
  // (in the page's language: most labels are written in Chinese where they're set (data/tipText))
  const docLang = document.documentElement.lang
  const lang = docLang === 'ja' ? 'ja' : docLang === 'en' ? 'en' : 'zh'
  const title = tipIn(tip.title, lang), hint = tipIn(tip.hint, lang)
  return (
    <div ref={el} className={`hover-tip${leaving ? ' is-leaving' : ''}`} aria-hidden="true">
      {/* (the name on one line; what it says under it, and after a ｜ what to do, on a line of its own, smaller and fainter (the owner's: a
          long line ran out past the tag's edges)) */}
      <span className={`tool-tag${tip.warn ? ' is-warn' : ''}${tip.who ? ' is-who' : ''}`}>
        <b className="tip-title">{title}</b>
        {hint.split('｜').map((line, i) => line && <small key={i} className={i ? 'tip-act' : undefined}>{tip.warn && !i && <Glyph id="ban" size="1em" />}{line}</small>)}
      </span>
    </div>
  )
})
