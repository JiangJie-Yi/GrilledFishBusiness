import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { batchMade, regionAtlas, type AtlasDone } from './slotAtlas'
import { mergedAway } from './worldMerge'

/**
 * Its parent group's still pieces on one atlas (scene/render/slotAtlas, items 574, 850): put after the StaticBatch it's for, the two
 * alone in a group of their own, so what it takes is that batch's merged meshes and nothing else (a batch whose parts are shown and hidden
 * by their vertices, BarDrawers', is never under it: its parts' places would be lost); `all`: every mesh shown under its parent (pieces
 * drawn as they are, not batched: the cook table's), its parent holding only what never moves. Done as it's put in (after the batch, which
 * merges as it's put in), or once its pictures are loaded; what it did kept on the parent (`userData.regionAtlas`, for the probes).
 * `?atlas=0` leaves it all as it was, to put the two side by side. `pick` (stable: made once): only the meshes it says, of those (item 574's
 * till region: its pieces sit among the bar's others under the same parent, the till's alone taken). `?atlasoff=<name>,…` (item 1755) leaves
 * those regions as they were and makes the rest: one region's own worth, set against the others in the same build.
 */
const SKIP = typeof location === 'undefined' ? [] : (new URLSearchParams(location.search).get('atlasoff') ?? '').split(',').filter(Boolean)
export function RegionAtlas({ name, all = false, pick }: { name: string; all?: boolean; pick?: (m: THREE.Object3D) => boolean }) {
  const me = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const root = me.current?.parent
    if (!root || SKIP.includes(name)) return
    let timer = 0, tries = 0
    let done: AtlasDone | null = null
    // (shown: it and all it's under up to the parent (a batch's hidden originals aren't); one the room's merge draws for it counts as shown
    // (worldMerge's mergeAway hides it: a picture still loading when the room was merged, the cook table's were passed over); changed, the
    // room's merge takes it out and merges it again in its new look)
    const shown = (m: THREE.Object3D) => {
      for (let q: THREE.Object3D | null = m; q && q !== root; q = q.parent) if (!q.visible && !(q === m && mergedAway(m))) return false
      return true
    }
    const base = all ? shown : batchMade
    const go = () => {
      done = regionAtlas(root, pick ? (m) => base(m) && pick(m) : base)
      // (a picture still loading: tried again a little later, for a while)
      if (done === null) { if (tries++ < 150) timer = window.setTimeout(go, 200); return }
      const { undo: _, ...s } = done
      root.userData.regionAtlas = { name, ...s }
    }
    go()
    // (taken out (or put in twice by React's strict mode): every mesh as it was, what was made for it let go)
    return () => { clearTimeout(timer); done?.undo(); delete root.userData.regionAtlas }
  }, [name, all, pick])
  return <group ref={me} />
}
