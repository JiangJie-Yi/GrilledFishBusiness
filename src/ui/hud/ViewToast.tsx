// The view's name, a moment at the foot of the screen whenever the camera's changed to another (the owner's): a small dark glass capsule, an
// eye and the view's name (no number, no border: the owner's); it slides in from the side the view lies toward in the list (on to a later one,
// in from the right; back to an earlier one, from the left), fading, stays a little under two seconds and fades away. Not as the game opens
// (the first view is the one it's always on), nor as editing starts (that's the free camera, and the developer panel says so).
// (item 2032) And, in its place, why a view asked for isn't to be had just now (`said`, each time `saidK` goes up): the owner's, with him out at the market.
import { memo, useEffect, useRef, useState } from 'react'
import { VIEW_SPOTS, viewName, type ViewId } from '@/data/views'
import type { Lang } from '@/data/i18n'
import { Glyph } from '@/ui/art/GameIcons'

const SHOW_MS = 1800, SAID_MS = 3200
const indexOf = (v: ViewId) => VIEW_SPOTS.findIndex((x) => x.id === v)

export const ViewToast = memo(function ViewToast({ view, lang, quiet, said, saidK }: { view: ViewId; lang: Lang; quiet: boolean; said: string; saidK: number }) {
  const [shown, setShown] = useState<{ id: ViewId; k: number; from: 'left' | 'right'; said: string | null } | null>(null)
  const was = useRef(view), wasK = useRef(saidK)
  useEffect(() => {
    const told = saidK !== wasK.current
    if (view === was.current && !told) return
    const from = indexOf(view) >= indexOf(was.current) ? 'right' : 'left'
    was.current = view; wasK.current = saidK
    if (quiet) return
    setShown({ id: view, k: Date.now(), from, said: told ? said : null })
  }, [view, quiet, said, saidK])
  // (its time its own: the language changed, or the developer mode begun, with it up doesn't leave it there)
  useEffect(() => {
    if (!shown) return
    const t = window.setTimeout(() => setShown(null), shown.said === null ? SHOW_MS : SAID_MS)
    return () => window.clearTimeout(t)
  }, [shown])
  if (!shown) return null
  const i = indexOf(shown.id)
  if (i < 0) return null
  return (
    <div key={shown.k} className={`view-toast is-from-${shown.from}${shown.said === null ? '' : ' is-said'}`} role="status" aria-live="polite">
      <Glyph id="eye" size={14} />
      <span>{shown.said ?? viewName(VIEW_SPOTS[i], lang)}</span>
    </div>
  )
})
