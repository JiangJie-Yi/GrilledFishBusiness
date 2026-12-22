import { useEffect, useState } from 'react'

/** how long the window's stood still before it counts as at rest (ms): a few frames */
const REST_MS = 100

/**
 * (item 1833) Whether the window's come to rest since it was last made another size (`size`), what's laid out in it (`laid`) with it: true as
 * it's first asked, and while what's laid out changes by itself. The 3D view's told its new size first, and where the stage stands in it only
 * a moment later: framed by the new size and the stage's old place, the free view stood wrong and stayed so (the stage moving by itself is no
 * reason to frame it again, the menu folded away). Made as small as a phone's and big again, the camera was some 850 m off, the shop a dot.
 */
export function useAtRest(size: string, laid: string): boolean {
  const [rested, setRested] = useState(size)
  const still = rested === size
  useEffect(() => {
    if (still) return
    const t = setTimeout(() => setRested(size), REST_MS)
    return () => clearTimeout(t)
  }, [size, laid, still])
  return still
}
