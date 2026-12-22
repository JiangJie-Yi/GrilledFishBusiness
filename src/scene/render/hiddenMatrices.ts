import * as THREE from 'three'

/**
 * (item 804, the owner's 「降低 Geometry、Draw Calls 與記憶體佔用」, FPS among it) What's hidden not placed afresh every frame. Three's
 * updateMatrixWorld goes into every object of the scene every frame, shown or not, and works out where each is (its renderer then draws
 * nothing under a hidden one): of the shop's 13,484 objects 7,507 are under something hidden, 4,776 of them StaticBatch's originals (which
 * skip it already), the rest the pieces' put-away parts (a drinks fridge's 215 under one group, the register's keys while their merged copy
 * stands for them, ...). Here a hidden group (not a hidden mesh: one may be a pointer's target, FigureHit's box or a picture's tip, and the
 * pointer's rays take what's hidden) is gone into the first time it's met hidden, and then once every SWEEP_MS while it stays hidden (what
 * it holds moved meanwhile, or what it's under, is a moment late there, drawn by nobody); shown again, it's gone into that same frame as
 * ever. A point's world place asked for (getWorldPosition, localToWorld, Box3.setFromObject) is worked out afresh as it's asked, as ever.
 * Measured (tests/e2e/_census3.mjs, the shop shut, this machine): the scene's matrices 2.3 to 2.6 ms a frame, 1.2 with hidden groups left out.
 * `?hidmat=0` in the address: as three does it.
 */
const SWEEP_MS = 500
const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('hidmat') === '0'
/** when each hidden group was last gone into while hidden */
const SWEPT = new WeakMap<THREE.Object3D, number>()
let now = 0, nowAt = -1

/**
 * (item 767) Groups hidden while the renderer draws only (the room's merge's: worldMerge's roots, every drawn thing under them merged away):
 * their insides kept up all the same, as a shown group's (the merge watches their meshes' matrices). One set the browser keeps, the same
 * through a hot update of this file or worldMerge's
 */
export const DRAW_HIDDEN: Set<THREE.Object3D> = ((globalThis as unknown as Record<symbol, Set<THREE.Object3D> | undefined>)[Symbol.for('jgs-draw-hidden')] ??= new Set())
/** (item 767) the meshes the room's merge draws, hidden while the renderer draws (worldMerge's HIDDEN, this set): hidden then by the merge, not
 * by their code. One set the browser keeps, as DRAW_HIDDEN */
export const MERGE_DRAWN: Set<THREE.Object3D> = ((globalThis as unknown as Record<symbol, Set<THREE.Object3D> | undefined>)[Symbol.for('jgs-merge-drawn')] ??= new Set())
/** (item 767) the roots the room's merge hides while the renderer draws (worldMerge's ROOTS_HID, this set): hidden then by the merge, not by
 * their code (a root its code hid is one of DRAW_HIDDEN all the same). One set the browser keeps, as DRAW_HIDDEN */
export const ROOTS_DRAWN: Set<THREE.Object3D> = ((globalThis as unknown as Record<symbol, Set<THREE.Object3D> | undefined>)[Symbol.for('jgs-roots-drawn')] ??= new Set())
/**
 * (item 767) What's kept still a while gone into a frame in QUIET_EVERY only. Some half of what the pass goes into each frame, busy, lies in
 * subtrees not one of whose matrices has changed for two seconds (3,330 of 6,470 objects, under some 340 groups: tests/e2e/_quiet767.mjs
 * outside git). A group whose all below has kept still (no matrix made again) for QUIET_AFTER frames is gone into on its own turn only, one
 * in QUIET_EVERY of the passes that reach it (the renderer's, once a render), and all below it then (none below it on a turn of its own);
 * not while what it's under is made again (forced), nor while the editor's on (STILL.on, set by WorldBatch each frame), nor for a while
 * after anything's put under it (stir, from materialNormalize's 'added': a new one's own world matrix made the next frame, not left at the
 * world's middle). What's hidden by its code below it (a dish or cup put away, a pointer's box: one may be moved while hidden and shown again
 * in one frame, somewhere else) is listed as it's gone into whole and looked at on the frames between: one shown again, all below gone into
 * that frame (the first try took a group with anything so hidden below it as never still: some 2,100 of the 4,400 objects the pass went into
 * a frame, busy, were in such: tests/e2e/_hidblock767.mjs outside git). Anything below one made to move by its code is seen moving at most
 * QUIET_EVERY - 1 frames late (and gone into every frame from then on); a point's world place asked for is worked out afresh as ever, and
 * what's moved and asked about so isn't still from then on (asked, below): all of it's gone into that same frame
 */
const QUIET_AFTER = 120
const QUIET_EVERY = 3
/** on: still groups gone into a frame in QUIET_EVERY (off: the editor's on; `?still=0` in the address: never) */
export const STILL = { on: true }
const STILL_OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('still') === '0'
/** a still group being gone into on its turn (all below it then) */
let sweeping = 0
/** (what updateMatrixWorld tells what it's under, here) its world matrix or one below it made again */
const CHANGED = 1
/** the list of the still group being gone into whole, of what's hidden by its code below it (null: none being gone into) */
let collecting: THREE.Object3D[] | null = null
/** whether anything a still group listed as hidden by its code below it is shown again (to be gone into this frame) */
function shownAgain(list: THREE.Object3D[]) {
  for (let i = 0; i < list.length; i++) if (list[i].visible) return true
  return false
}
/**
 * (item 767) hidden because a stand-in draws it where it is (`userData.drawnElsewhere`: a StaticBatch's originals' holder, drawn by its merged
 * meshes; a home copy's parts at home, drawn by the copy; the till's keys at rest, by their folded copy; a dish's members, by its look): a
 * StaticBatch's holder, whose own updateMatrixWorld does nothing (tells nothing), isn't taken for one moved (the first try took it so, and no
 * piece batched, nor anything over one, was ever still). Listed all the same, as one hidden by its code: a drinks fridge's door, shown as it
 * starts to swing, was seen swinging two frames late when it wasn't (the Optimization window's tests/e2e/_stale767.mjs, outside git)
 */
const drawnElsewhere = (o: THREE.Object3D) => o.userData.drawnElsewhere === true
/** hidden, and not by the merge as it draws (some thousand of those, hidden while it draws, never to be shown in the pass): by its code, or
 * for a stand-in, either of which may show it again, moved, in one frame */
const hiddenByCode = (o: THREE.Object3D) => o.visible === false && !MERGE_DRAWN.has(o) && !ROOTS_DRAWN.has(o)
/** whether to leave a hidden group's insides as they are this frame */
function keepAsIs(o: THREE.Object3D) {
  // (the clock read once a frame's worth: a hundred hidden groups a frame each asking for it, for nothing)
  if (nowAt !== FRAME.n) { nowAt = FRAME.n; now = performance.now() }
  const at = SWEPT.get(o)
  if (at !== undefined && now - at < SWEEP_MS) return true
  SWEPT.set(o, now)
  return false
}

/** the scene's frames counted (each call of updateMatrixWorld on a root, the renderer's own once a render) */
const FRAME = { n: 0 }

/**
 * (item 804) And what hasn't moved not worked out again: three makes every object's matrix afresh from its place, turn and size every frame,
 * and so its world matrix and all its children's, moved or not. Here each one's place, turn and size are kept as its matrix was last made
 * from them and set against them each frame; the same, its matrix is as it was, and neither it nor what's under it is worked out again unless
 * what it's under has moved. Measured (tests/e2e/_dirtymat804.mjs, open with a crowd, this machine, the two taken turn about in the same
 * page): 2.89 ms a frame to 2.33; every shown object's world matrix (5,488) the same as one made afresh. One whose matrix is set by hand
 * (matrixAutoUpdate off) has what was kept let go, so it's made afresh the first frame it's handed back. `?posed=0` in the address: made
 * every frame, as three does
 */
const EVERY_FRAME = typeof location !== 'undefined' && new URLSearchParams(location.search).get('posed') === '0'
/**
 * What's kept for each object, in one record of one shape (a property for each, added as it was first wanted, gave the objects a dozen
 * shapes and the pass slowed back to three's): `pose`, its place, turn and size as its matrix was last made from them (x y z, the turn's
 * x y z w, the size's x y z);
 * `mark`, its world matrix's mark, a count made afresh each time it's worked out here, and `under`, the mark of what it's under as it was when
 * its own was last worked out: not the same, what it's under has had its own made again since (in a frame this one was left out, hidden, or
 * it's been put under another) and its own is made again (only what it hadn't moved: three made every world matrix every frame; the first try,
 * without it, left a hidden group's insides where they were when the piece they're in was moved, and the crates' shot came out framed wrong);
 * `set`, for one whose matrix is set by hand (matrixAutoUpdate off), its matrix as it was when its world matrix was last worked out, set
 * against it each frame: written since (flagged or not: the editor's X, Y and Z by the arrows are written every frame, unflagged), its world
 * matrix is made again (the Origin window's: three made the room's own matrix every frame, which had every world matrix made again under it,
 * flagged or not);
 * `outside`, one whose matrix three made outside the pass (updateMatrix by way of updateWorldMatrix: getWorldPosition, localToWorld,
 * attach...) from a place, turn or size not the one the pass last made it from: what was made then kept, and the pass makes its world
 * matrix again so what's under it follows (updateWorldMatrix clears its flag as it works its own out) (the Tester window's: moved and made
 * so, then moved back to what was kept, the pass took it for still and its matrix stayed made from where it was between);
 * (item 767) `p`, `q`, `s`, its place, turn and size themselves: three makes each once for good (not writable), and read here they're read
 * through this one shape, not through the object's own (every kind of object a shape of its own, some with properties of their own added:
 * each read of one a lookup, some 13 an object a frame); `upOf` and `up`, what it's under and that one's record, as last found (one lookup
 * fewer while it stays put under the same)
 */
class Kept {
  pose: Float64Array | null = null
  set: Float64Array | null = null
  mark = 0
  under = -1
  outside = false
  upOf: THREE.Object3D | null = null
  up: Kept | null = null
  /** (item 767) frames all below it has kept still (STILL); and, still, how many of the passes that reach it are left before its turn (one
   * in QUIET_EVERY, the groups' turns spread over them from the first) */
  quiet = 0
  wait: number
  /** (item 767) still, what's hidden by its code below it as it was last gone into whole (looked at on the frames between); and whether that's
   * as things are (gone into whole as one still since it was last gone into as one not still) */
  hidden: THREE.Object3D[] | null = null
  listed = false
  readonly p: THREE.Vector3
  readonly q: THREE.Quaternion
  readonly s: THREE.Vector3
  constructor(o: THREE.Object3D) {
    this.p = o.position
    this.q = o.quaternion
    this.s = o.scale
    this.wait = turns++ % QUIET_EVERY
  }
}
let turns = 0
// (one key the browser keeps (item 767): a record kept by another file (WorldBatch's watch) still the object's after a hot update of this one)
const KEPT = Symbol.for('jgs-matrices-kept')
let marks = 0
type Posed = THREE.Object3D & { [KEPT]?: Kept; pivot?: unknown }
const keptOf = (o: Posed) => o[KEPT] ?? (o[KEPT] = new Kept(o))
/**
 * An object's world matrix's mark: changed whenever its world matrix is worked out again, by the pass or by updateWorldMatrix (the same,
 * its world matrix is as it was); `null` when the marks aren't kept (`?hidmat=0`: three's own), so asked of, it's set against its matrix
 * itself (scene/render/WorldBatch's watch on what's merged, item 804)
 */
export const worldMark = (o: THREE.Object3D): number | null => (OFF ? null : ((o as Posed)[KEPT]?.mark ?? 0))
/**
 * (item 767) An object's own record of its matrices, made if it hasn't one yet, its world matrix's mark in `mark` (as worldMark reads it):
 * kept by what asks for an object's mark every frame (WorldBatch's watch on what's merged, some thousand a frame), read through the record,
 * all of one shape, not through the object (every kind of object a shape of its own, the key looked up anew each time); null when the marks
 * aren't kept (`?hidmat=0`)
 */
export const markRecord = (o: THREE.Object3D): { readonly mark: number } | null => (OFF ? null : keptOf(o as Posed))
/** (item 767) something put under `o` (or `o` put somewhere): what it's under gone into whole the next frame, still or not */
export function stir(o: THREE.Object3D) {
  for (let q = o.parent; q; q = q.parent) { const k = (q as Posed)[KEPT]; if (k) k.quiet = 0 }
}
/** whether an object's place, turn or size isn't as its matrix was last made from (or it's not been made here yet); kept as they are now
 * (one with a pivot (three's, a point it's turned about) made every time, as three does) */
function moved(o: Posed, k: Kept) {
  if (o.pivot != null) return true
  const p = k.p, q = k.q, s = k.s
  let c = k.pose
  if (c !== null && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q.x && c[4] === q.y && c[5] === q.z && c[6] === q.w
    && c[7] === s.x && c[8] === s.y && c[9] === s.z) return false
  if (c === null) c = k.pose = new Float64Array(10)
  c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z
  return true
}
/** whether a matrix set by hand isn't as it was when its world matrix was last worked out here (or it's not been met yet); kept as it is now */
function setByHand(o: THREE.Object3D, k: Kept) {
  const e = o.matrix.elements
  let c = k.set
  if (c !== null) {
    let same = true
    for (let i = 0; i < 16; i++) if (c[i] !== e[i]) { same = false; break }
    if (same) return false
  } else c = k.set = new Float64Array(16)
  for (let i = 0; i < 16; i++) c[i] = e[i]
  return true
}

if (!OFF) {
  const P = THREE.Object3D.prototype
  // (in development, three's own kept by it, to time one against the other in the same scene)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __hidmat: { three: P.updateMatrixWorld, FRAME } })
  // (three's own, called by the pass below as it is; called by anything else, what it's made from kept and set against (OUTSIDE above))
  // (kept under a key of the browser's own, so a hot update of this file wraps three's, not the last wrapper)
  const OWN = Symbol.for('jgs-three-updateMatrix')
  const compose = ((P as unknown as Record<symbol, () => void>)[OWN] ??= P.updateMatrix) as (this: THREE.Object3D) => void
  P.updateMatrix = function updateMatrix(this: THREE.Object3D) {
    compose.call(this)
    const k = keptOf(this as Posed)
    if (moved(this as Posed, k)) k.outside = true
  }
  /** its matrix made again if it's moved (or, set by hand, written since), and its world matrix if that or what it's under has changed:
   * whether its world matrix was (what's under it to follow) */
  const refresh = (o: THREE.Object3D, k: Kept, force: boolean, parent: THREE.Object3D | null) => {
    if (o.matrixAutoUpdate) {
      if (EVERY_FRAME || moved(o as Posed, k) || k.outside) { k.outside = false; compose.call(o) }
    } else {
      if (k.pose !== null) { k.pose = null; k.outside = false }
      if (setByHand(o, k)) o.matrixWorldNeedsUpdate = true
    }
    // (what it's under: its record as last found, while it's under the same one and that one has one)
    let up = k.upOf === parent ? k.up : null
    if (up === null && parent !== null) {
      up = (parent as Posed)[KEPT] ?? null
      k.upOf = parent
      k.up = up
    }
    const under = parent === null || up === null ? 0 : up.mark
    if (!o.matrixWorldNeedsUpdate && !force && k.under === under) return false
    if (o.matrixWorldAutoUpdate === true) {
      if (parent === null) o.matrixWorld.copy(o.matrix)
      else o.matrixWorld.multiplyMatrices(parent.matrixWorld, o.matrix)
    }
    o.matrixWorldNeedsUpdate = false
    k.mark = ++marks
    k.under = under
    return true
  }
  /**
   * (item 1825) one found moved as its world place was asked for, its world matrix made again there and then: what's below it, and what's beside
   * it under the one that moved, are to follow in the pass of this very frame, so none of the groups it's in is still any more. The pass, finding
   * its matrix as it had just been made, took it for one that hadn't moved, and left the rest of a still group for its turn: of a skewer lying
   * still on the board and taken up, the rod (asked for its place, for the hand that takes it) went and what's on it stayed a frame or two, 14 cm
   * off. (Told already of any that isn't still: a group's never quieter than what it's in, whatever's hidden aside)
   */
  const asked = (o: THREE.Object3D, k: Kept) => {
    k.quiet = 0
    for (let q = o.parent; q !== null; q = q.parent) {
      const up = (q as Posed)[KEPT]
      if (up === undefined) continue
      if (up.quiet === 0) return
      up.quiet = 0
    }
  }
  // (and three's updateWorldMatrix, by which a point's world place is asked for (getWorldPosition, worldToLocal, Box3.setFromObject...), the
  // same way: what's moved made again, the rest left as it is. It made every object above the one asked about again each time, some 5,600
  // matrices a frame, open with a crowd, besides the pass's own (the doorway's reach alone some hundreds); and called through updateMatrix
  // above, each one set against what was kept besides, the pass came to no faster than three's (tests/e2e/_umcount804.mjs))
  P.updateWorldMatrix = function updateWorldMatrix(this: THREE.Object3D, updateParents: boolean, updateChildren: boolean, force = false) {
    const parent = this.parent
    if (updateParents === true && parent !== null) parent.updateWorldMatrix(true, false)
    const k = keptOf(this as Posed)
    if (refresh(this, k, force, parent)) { force = true; asked(this, k) }
    if (updateChildren === true) {
      const children = this.children
      for (let i = 0, l = children.length; i < l; i++) children[i].updateWorldMatrix(false, true, force)
    }
  }
  /** each below `o` gone into; what they tell, all told (item 767: CHANGED) */
  const below = (o: THREE.Object3D, force: boolean) => {
    let told = 0
    const children = o.children
    for (let i = 0, l = children.length; i < l; i++) {
      const c = children[i]
      // (a hidden group, its insides as they were (a hidden mesh as ever: below); hidden by its code, listed by the still group being gone into
      // whole)
      if (c.visible === false && !(c as THREE.Mesh).isMesh && !DRAW_HIDDEN.has(c) && keepAsIs(c)) { if (collecting !== null) collecting.push(c); continue }
      // (one of three's own kinds that goes in its own way (a camera's), or one from before a hot update: taken as not still; a StaticBatch's
      // originals' holder, hidden and drawn by its merged meshes, goes in no way at all (its own, doing nothing): still)
      const t = c.updateMatrixWorld(force) as unknown as number | undefined
      told |= typeof t === 'number' ? t : c.visible === false && drawnElsewhere(c) ? 0 : CHANGED
    }
    return told
  }
  // (returns what it tells what it's under: CHANGED; three's own returns nothing, and what it's under in three's calls reads nothing)
  P.updateMatrixWorld = function updateMatrixWorld(this: THREE.Object3D, force?: boolean) {
    const parent = this.parent
    if (parent === null) FRAME.n++
    const k = keptOf(this as Posed)
    const own = refresh(this, k, !!force, parent)
    let told = own ? CHANGED : 0
    // (item 767: hidden by its code, listed by the still group being gone into whole)
    if (collecting !== null && hiddenByCode(this)) collecting.push(this)
    if (this.children.length === 0) return told as unknown as void
    const f = own || !!force
    // (item 767) kept still a while: gone into on its turn only, and all below it then
    if (!f && sweeping === 0 && k.quiet >= QUIET_AFTER && STILL.on && !STILL_OFF) {
      // (its turn counted by the passes that reach it, not by FRAME's count: the camera's and the shadows' cameras' calls, under nothing,
      // count there too, two to a frame or three, and three to every frame would have left a group out for good; and before its turn, gone
      // into at once if anything it listed as hidden by its code below it is shown again, as it may have been moved, or listed afresh first)
      if (k.wait !== 0 && k.listed && !shownAgain(k.hidden!)) { k.wait--; return told as unknown as void }
      k.wait = QUIET_EVERY - 1
      const list = k.hidden ?? (k.hidden = [])
      list.length = 0
      sweeping++
      collecting = list
      try { told |= below(this, f) } finally { sweeping--; collecting = null }
      k.listed = true
      k.quiet = told === 0 ? k.quiet + QUIET_EVERY : 0
      return told as unknown as void
    }
    // (gone into as one not still: what it listed, as it last was, not as things are now; let go, not to keep one taken away since)
    if (k.listed) { k.listed = false; k.hidden!.length = 0 }
    told |= below(this, f)
    k.quiet = told === 0 ? k.quiet + 1 : 0
    return told as unknown as void
  }
}
