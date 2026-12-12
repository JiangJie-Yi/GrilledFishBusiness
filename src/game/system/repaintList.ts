/**
 * (item 1533) What's painted once and to be painted again when something it waits for arrives (the signs' lettering: their font,
 * scene/props/signFont), held weakly. One that no one else holds any more (a texture made in a render React threw away and made again, or
 * in development's second run of it, never disposed) goes with all it was painted on, not kept for a repaint no one will see: the door's
 * three lanterns had twelve canvases kept, the wall's pictures nine for three (tests/e2e/_canvas1533.mjs, 12-12). Once it's arrived and each
 * still held is painted again, the list goes too: nothing more is to come to paint them again for, so nothing made after it is noted at all.
 *
 * Pure: no page in it; the weak hold made by `weak` (the language's WeakRef; a stand-in in the tests).
 */

/** a hold on something that may have gone (WeakRef's deref) */
export type Weak<T> = { deref(): T | undefined }
type Entry<T> = { ref: Weak<T>; paint: (t: T) => void }
/** the list: whether what they wait for is here (`ready`), and what's waiting for it */
export type RepaintList<T> = { ready: boolean; list: Entry<T>[] }

export const repaintList = <T extends object>(): RepaintList<T> => ({ ready: false, list: [] })
const weakRef = <T extends object>(t: T): Weak<T> => new WeakRef(t)
/** how many noted between clearing out those gone: a list of those never held again (the font never come) doesn't grow for good */
export const PRUNE_EVERY = 64

/**
 * `t` to be painted again by `paint` once what it waits for is here; false, not noted, if it's here already (painted as it is for good).
 * `paint` is handed `t` then: it's to hold nothing of it itself, or `t` is held for good.
 */
export function noteRepaint<T extends object>(r: RepaintList<T>, t: T, paint: (t: T) => void, weak: (t: T) => Weak<T> = weakRef): boolean {
  if (r.ready) return false
  if (r.list.length > 0 && r.list.length % PRUNE_EVERY === 0) keepHeld(r)
  r.list.push({ ref: weak(t), paint })
  return true
}

/** what they waited for is here: each still held painted again, in the order they were noted, and the list let go. How many were painted */
export function repaintNow<T extends object>(r: RepaintList<T>): number {
  r.ready = true
  let n = 0
  for (const e of r.list) {
    const t = e.ref.deref()
    if (t === undefined) continue
    e.paint(t)
    n++
  }
  r.list.length = 0
  return n
}

/** `t` let go of (disposed): not painted again; nor any gone since */
export function dropRepaint<T extends object>(r: RepaintList<T>, t: T) {
  keepHeld(r, t)
}

/** those still held kept (but `drop`), in the order noted; the list's own array kept */
function keepHeld<T extends object>(r: RepaintList<T>, drop?: T) {
  let k = 0
  for (const e of r.list) {
    const t = e.ref.deref()
    if (t === undefined || t === drop) continue
    r.list[k++] = e
  }
  r.list.length = k
}
