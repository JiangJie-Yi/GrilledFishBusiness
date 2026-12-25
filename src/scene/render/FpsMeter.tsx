import { memo, useEffect, useRef } from 'react'
import { addAfterEffect, addEffect, useFrame, useThree } from '@react-three/fiber'
import { Vector2, type Vector3 } from 'three'
import { AWAY } from '@/scene/kit/away'
import { frameDrawn, frameStarts, readWatch, startWatch, stopWatch, WATCH } from './frameWatch'
import { makePanel, type Panel } from './fpsPanel'
import { readLoops, timeLoops, untimeLoops } from './loopTimes'

/**
 * A thin green bar along the very top of the window: the frame rate, the frame's time, the draw calls and triangles of the
 * last frame, what's held in the GPU (geometries, textures, shader programs), the resolution it's drawn at, and the memory the
 * page uses where the browser says. It writes straight to its own element, twice a second, so it costs the frame nothing.
 *
 * (item 1913, the owner's 「看能不能量的越細越好。然後一次呈現在那個 FPS 的顯示工具上」) F unfolds under it where each frame's time goes (fpsPanel, by
 * frameWatch's times); F again puts both away; and again, the line by itself.
 */
const SIZE = new Vector2()
/** which is shown, kept: '0' nothing, '1' the line, '2' the panel under it too; F goes from one to the next */
const SHOW_KEY = 'canteen_show_fps'
const NEXT: Record<string, string> = { 1: '2', 2: '0', 0: '1' }
/** how many frames the strip takes in at once, and how many of the shop's own workings are listed (the dev server's) */
const STRIP_EVERY = 4, LISTED = 4
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const FpsMeter = memo(function FpsMeter() {
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get)
  const el = useRef<HTMLDivElement | null>(null)
  const box = useRef<Panel | null>(null)
  const acc = useRef({ frames: 0, time: 0, worst: 0, last: -1 })
  useEffect(() => {
    const d = document.createElement('div')
    d.className = 'fps-line'
    d.textContent = 'FPS …'
    document.body.appendChild(d)
    el.current = d
    // (F hides it and shows it again (the owner's), kept; not while typing, nor in developer mode, where F frames what's picked)
    let mode = '1', offs: (() => void)[] = []
    const show = (to: string) => {
      mode = to
      d.style.display = to === '0' ? 'none' : ''
      // (item 1932: the rows under it up against the top while it's put away: styles/fps.css's --hud-top)
      document.documentElement.toggleAttribute('data-fps-line', to !== '0')
      const open = to === '2'
      if (open === !!box.current) return
      if (open) {
        const p = box.current = makePanel()
        document.body.appendChild(p.el)
        p.clear()
        startWatch()
        offs = [addEffect(() => frameStarts(AWAY.on)), addAfterEffect(() => { const s = get(), at = (s.controls as { target?: Vector3 } | null)?.target; frameDrawn(s.camera, at ? s.camera.position.distanceTo(at) : 0) })]
        if (import.meta.env.DEV) timeLoops(get().internal.subscribers)
      } else {
        for (const off of offs) off()
        offs = []
        stopWatch(); untimeLoops()
        box.current!.el.remove(); box.current = null
      }
    }
    try { const kept = localStorage.getItem(SHOW_KEY); show(kept !== null && kept in NEXT ? kept : '1') } catch { /* (not kept) */ }
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyF' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (document.querySelector('.app.is-editing')) return
      show(NEXT[mode])
      try { localStorage.setItem(SHOW_KEY, mode) } catch { /* (not kept) */ }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); show('0'); d.remove(); el.current = null }
  }, [get])
  useFrame(() => {
    const a = acc.current
    // (by the wall clock, not the frame's step: at x2 the game's clock runs twice as fast and its steps are twice as long, and the meter read
    // half the frame rate it was (the soak's 30 fps at x2 were 50))
    const now = performance.now()
    const dt = a.last < 0 ? 0 : Math.min(1, (now - a.last) / 1000)
    a.last = now
    a.frames++
    a.time += dt
    a.worst = Math.max(a.worst, dt)
    if (box.current && WATCH.run.n % STRIP_EVERY === 0) box.current.strip()
    // (hidden: nothing written to it, and nothing counted toward when it's shown again)
    if (el.current?.style.display === 'none') { a.frames = 0; a.time = 0; a.worst = 0; return }
    if (a.time < 0.5 || !el.current) return
    const fps = a.frames / a.time
    const ms = (a.time / a.frames) * 1000
    const info = gl.info
    const size = gl.getDrawingBufferSize(SIZE)
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
    el.current.textContent = [
      `FPS ${fps.toFixed(0)}`,
      `Frame ${ms.toFixed(1)} ms (worst ${(a.worst * 1000).toFixed(0)})`,
      `Draw calls ${info.render.calls}`,
      `Tris ${info.render.triangles.toLocaleString()}`,
      `Geo ${info.memory.geometries}`,
      `Tex ${info.memory.textures}`,
      `Prog ${info.programs?.length ?? 0}`,
      `${size.x}x${size.y} dpr ${gl.getPixelRatio().toFixed(2)}`,
      mem ? `Heap ${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB` : '',
    ].filter(Boolean).join('   |   ')
    if (box.current) {
      const n = WATCH.frames, seen = readWatch()
      box.current.tell(seen, import.meta.env.DEV ? readLoops(n, LISTED) : [])
      if (import.meta.env.DEV) timeLoops(get().internal.subscribers)
    }
    a.frames = 0
    a.time = 0
    a.worst = 0
  })
  return null
})

