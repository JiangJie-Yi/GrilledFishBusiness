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
/** each object's place, turn and size as its matrix was last made from them: x y z, the turn's x y z w, the size's x y z */
const POSE = Symbol('pose')
/**
 * (and its world matrix's mark, a count made afresh each time it's worked out here; and the mark of what it's under, as it was when its own
 * was last worked out: not the same, what it's under has had its own made again since (in a frame this one was left out, hidden, or it's been
 * put under another) and its own is made again. Only what it hadn't moved: three made every world matrix every frame. The first try, without
 * it, left a hidden group's insides where they were when the piece they're in was moved, and the crates' shot came out framed wrong)
 */
const MARK = Symbol('worldMark'), UNDER = Symbol('underMark')
let marks = 0
type Posed = THREE.Object3D & { [POSE]?: Float64Array; [MARK]?: number; [UNDER]?: number }
/** whether an object's place, turn or size isn't as its matrix was last made from (or it's not been made here yet); kept as they are now */
function moved(o: Posed) {
  const p = o.position, q = o.quaternion, s = o.scale
  let c = o[POSE]
  if (c !== undefined && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q.x && c[4] === q.y && c[5] === q.z && c[6] === q.w
    && c[7] === s.x && c[8] === s.y && c[9] === s.z) return false
  if (c === undefined) c = o[POSE] = new Float64Array(10)
  c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z
  return true
}

if (!OFF) {
  const P = THREE.Object3D.prototype
  // (in development, three's own kept by it, to time one against the other in the same scene)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __hidmat: { three: P.updateMatrixWorld, FRAME } })
  P.updateMatrixWorld = function updateMatrixWorld(this: THREE.Object3D, force?: boolean) {
    const self = this as Posed
    if (this.parent === null) FRAME.n++
    if (this.matrixAutoUpdate) { if (EVERY_FRAME || moved(self)) this.updateMatrix() }
    else if (self[POSE] !== undefined) self[POSE] = undefined
    const under = this.parent === null ? 0 : ((this.parent as Posed)[MARK] ?? 0)
    if (this.matrixWorldNeedsUpdate || force || self[UNDER] !== under) {
      if (this.matrixWorldAutoUpdate === true) {
        if (this.parent === null) this.matrixWorld.copy(this.matrix)
        else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)
      }
      this.matrixWorldNeedsUpdate = false
      self[MARK] = ++marks
      self[UNDER] = under
      force = true
    }
    const children = this.children
    for (let i = 0, l = children.length; i < l; i++) {
      const c = children[i]
      // (a hidden group, its insides as they were (a hidden mesh as ever: below))
      if (c.visible === false && !(c as THREE.Mesh).isMesh && keepAsIs(c)) continue
      c.updateMatrixWorld(force)
    }
  }
}
