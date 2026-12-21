import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type RootState, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { FIGURE_CURSOR, whoOver } from '@/scene/interact/hoverTip'
import { glowOff, glowOn } from '@/scene/interact/hoverGlow'

const BOX = new THREE.BoxGeometry(1, 1, 1)
const INV = new THREE.Matrix4()
const M = new THREE.Matrix4()
const B = new THREE.Box3()
const ALL = new THREE.Box3()
const RAY = new THREE.Ray(), AT = new THREE.Vector3(), DIR = new THREE.Vector3()

/** (item 1653) where a ray (`o` from, `d` along, unit long) first comes into a sphere about the axis at height `y` (radius `r`): how far
 * along it, or -1 */
function intoSphere(o: THREE.Vector3, d: THREE.Vector3, y: number, r: number) {
  const ox = o.x, oy = o.y - y, oz = o.z
  const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c
  if (h < 0) return -1
  const t = -b - Math.sqrt(h)
  return t >= 0 ? t : -1
}
/**
 * (item 1653, the owner's 「我想開抽屜，但這樣很容易點到掌櫃」: the cashier sat at the till, a camera high over the desk, the pointer on the left
 * drawer's handle was over her box's empty corner above her shoulder and in front of her face, and named her) What of a person's box takes
 * the pointer: not its corners but the round shape in it, as round as they are (the chibi body and the big head): upright, as wide and as
 * deep as the box across (an ellipse), rounded off top and bottom as far as it's wide. Tested in the box's own frame (the unit cube, scaled
 * to it), there made a capsule of radius 0.5 by stretching up and down; nothing made new for a ray that misses it.
 */
export function roundCast(this: THREE.Mesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[]) {
  const s = this.scale
  if (s.x <= 0 || s.y <= 0 || s.z <= 0) return
  INV.copy(this.matrixWorld).invert()
  RAY.copy(raycaster.ray).applyMatrix4(INV)
  // (its ends rounded as far as it's wide, in the world: `c` of its height each, at most half; stretched `k` up and down to be a sphere's)
  const c = Math.min(0.5, Math.min(s.x, s.z) / 2 / s.y), k = 0.5 / c, ya = (-0.5 + c) * k, yb = (0.5 - c) * k
  AT.set(RAY.origin.x, RAY.origin.y * k, RAY.origin.z)
  DIR.set(RAY.direction.x, RAY.direction.y * k, RAY.direction.z)
  const len = DIR.length()
  if (len < 1e-9) return
  DIR.divideScalar(len)
  // (from inside it (a camera in someone): nothing, as the box's own faces, turned away from the ray, gave nothing)
  const yc = Math.min(yb, Math.max(ya, AT.y))
  if (AT.x * AT.x + (AT.y - yc) * (AT.y - yc) + AT.z * AT.z < 0.25) return
  // (the first way in: through its side between its ends, or into either end's half ball)
  let t = Infinity
  const a = DIR.x * DIR.x + DIR.z * DIR.z
  if (a > 1e-12) {
    const b = AT.x * DIR.x + AT.z * DIR.z, cc = AT.x * AT.x + AT.z * AT.z - 0.25, h = b * b - a * cc
    if (h >= 0) {
      const t0 = (-b - Math.sqrt(h)) / a, y = AT.y + t0 * DIR.y
      if (t0 >= 0 && y >= ya && y <= yb) t = t0
    }
  }
  const ta = intoSphere(AT, DIR, ya, 0.5), tb = intoSphere(AT, DIR, yb, 0.5)
  if (ta >= 0 && ta < t) t = ta
  if (tb >= 0 && tb < t) t = tb
  if (t === Infinity) return
  // (back to the box's own frame (the stretch undone: the same way along it), then the world's)
  AT.copy(RAY.direction).multiplyScalar(t / len).add(RAY.origin).applyMatrix4(this.matrixWorld)
  const distance = raycaster.ray.origin.distanceTo(AT)
  if (distance < raycaster.near || distance > raycaster.far) return
  intersects.push({ distance, point: AT.clone(), object: this, face: null, faceIndex: null } as unknown as THREE.Intersection)
}

/**
 * The pointer's way onto a person (the owner's: anyone in the shop named as the pointer's over them): an unseen box round the figure it's
 * put beside (its parent's meshes, measured a few times as they load), so the pointer never has to test the figure's own meshes on every
 * move (only where something behind them answers it too: passFigures, item 1653); its tag their name in the speakers' yellow.
 * `onPointerDown`: what grabbing them does (the owner only, carried (item 635); customers were dragged to another stool till item 1350, the
 * staff keep to their work).
 */
/** someone being carried just now (the owner, Boss's takeUp): their glow and the closed hand kept on while the pointer slips off them */
export const GRABBING = { on: false }
/** (item 1192) every person's box while they're in the scene (its `userData.on` whether they're shown): where the people are, for what has
 * to keep out of their way (the stray cats on the street before the shop) */
export const FIGURE_BOXES = new Set<THREE.Mesh>()
/** whether it's a person's box (what the pointer meets first, a person: what's behind them is theirs not to answer, DormRoom, item 540) */
export const isFigureHit = (o: THREE.Object3D | null | undefined) => !!o?.userData.figureHit
const NO_CAST = () => {}
/** whether it and everything it hangs from is shown */
const shownFrom = (o: THREE.Object3D | null) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }
/**
 * (item 685, the Tester window's: a server stood at the sink, their box took the press meant for the plate the player was washing behind them,
 * and nothing came of it for the plate: 2 presses in 6 in a rush) whether a press on a person's box goes on past them, to something shown
 * behind them on the same ray marked for it (`userData.reachPast`: the plates in the player's hands in the sink)
 */
const reachesPast = (e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => e.intersections.some((i) => {
  let mark = false
  for (let q: THREE.Object3D | null = i.object; q; q = q.parent) { if (!q.visible) return false; if (q.userData.reachPast) mark = true }
  return mark
})
const BODY = new THREE.Raycaster()
const BODY_HITS: THREE.Intersection[] = []
/** (item 1653) whether the ray (BODY's, as far as its `far`) meets any of a person's own meshes that are shown: the pointer's boxes and the
 * ink (drawn inside out) apart */
function bodyOn(o: THREE.Object3D): boolean {
  if (!o.visible || o.userData.figureHit) return false
  const m = o as THREE.Mesh
  if (m.isMesh && (m.material as THREE.Material)?.side !== THREE.BackSide) {
    m.raycast(BODY, BODY_HITS)
    if (BODY_HITS.length) { BODY_HITS.length = 0; return true }
  }
  for (const c of o.children) if (bodyOn(c)) return true
  return false
}
/**
 * (item 1653) What's seen under the pointer wins: someone's box first along the ray, and after it something else that answers the pointer
 * (shown, or the unseen box of a thing that is: the key ring's, a drawer's), the person keeps the pointer only where their own body is in
 * front of that thing on the ray. Elsewhere (their box's empty room round them: over the till desk past the cashier's shoulder, the owner's)
 * their box is taken out of what the pointer's over, for every handler alike (the hover, the press, the click, and what asks what's first:
 * the till's drawers, DormRoom's, item 540). Nothing behind them that answers: the whole box theirs as ever, easy to point at. R3F's events'
 * `filter` (the hits sorted nearest first), put on by the first person's box to come and taken off by the last to go
 */
export function passFigures(hits: THREE.Intersection[], state: RootState) {
  for (let i = 0; i < hits.length; i++) {
    const box = hits[i].object
    if (!box.userData.figureHit || !box.parent) continue
    let next: THREE.Intersection | null = null
    for (let j = i + 1; j < hits.length && !next; j++) {
      const o = hits[j].object
      if (!o.userData.figureHit && shownFrom(o.parent)) next = hits[j]
    }
    if (!next) continue
    BODY.ray.copy(state.raycaster.ray)
    BODY.near = 0
    BODY.far = next.distance
    BODY.camera = state.camera
    if (bodyOn(box.parent)) continue
    hits.splice(i, 1)
    i--
  }
  return hits
}
/** (item 1653) how many people's boxes each canvas has (its store's `get`): the filter on while there are any */
const FILTERED = new WeakMap<() => RootState, number>()
// (item 374: drawn again only when its callbacks are new ones: a customer's are made once for them, GuestBar3D's hitOf)
export const FigureHit = memo(FigureHitImpl)
function FigureHitImpl({ title, hint, onPointerDown, grabbable, cursor, own }: { title: () => string; hint?: () => string
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void
  /** the pointer's own picture over them just now (a CSS cursor, item 624: the owner's hands), or none: the plain one */
  cursor?: () => string | null
  /** (item 1806) whether a click on them's theirs alone (the staff's: a word with them): what's behind them neither named nor clicked. Stood
   * before the soup's pot, the pointer said a word with them and the tag the pot's, and a click did both. The owner and the customers let it
   * through: the food on the fire behind the owner still answers */
  own?: boolean
  /** whether they can be picked up just now: the open hand over them, and they glow (the owner's), as the things in the room that can */
  grabbable?: () => boolean }) {
  const box = useRef<THREE.Mesh>(null)
  const fits = useRef(0)
  const get = useThree((s) => s.get)
  // (item 1653: what's seen under the pointer wins over a person's box (passFigures), on this canvas while anyone's on it)
  useEffect(() => {
    const n = FILTERED.get(get) ?? 0
    FILTERED.set(get, n + 1)
    if (!n) get().setEvents({ filter: passFigures })
    return () => {
      const m = (FILTERED.get(get) ?? 1) - 1
      FILTERED.set(get, m)
      if (!m && get().events.filter === passFigures) get().setEvents({ filter: undefined })
    }
  }, [get])
  /** (items 1103, 1104) left by the pointer while being carried: what's to be put out once they're let go (below), unless the pointer's come
   * back onto them meanwhile. The owner carried to the till, the pointer a little ahead of him, went on glowing where he was let down */
  const left = useRef<THREE.Object3D | null>(null)
  const over = useMemo(() => {
    const w = whoOver(title, hint)
    if (!grabbable && !cursor && !own) return w
    let mine = ''
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        left.current = null
        const mineOnly = own && !reachesPast(e)
        if (mineOnly) e.stopPropagation()
        w.onPointerOver(e)
        const el = e.nativeEvent?.target as HTMLElement | null
        // (their own pointer over them (item 624), else the grabbing hand where they can be taken up)
        const pic = own && !mineOnly ? null : cursor?.() ?? null
        if (pic && el?.style) { el.style.cursor = pic; mine = el.style.cursor; FIGURE_CURSOR.cursor = mine }
        if (!grabbable?.()) return
        if (!pic && el?.style) { el.style.cursor = 'grab'; mine = 'grab'; FIGURE_CURSOR.cursor = mine }
        glowOn(e.eventObject.parent)
      },
      onPointerOut: (e: ThreeEvent<PointerEvent>) => {
        w.onPointerOut(e)
        if (GRABBING.on) { left.current = e.eventObject.parent; return }
        const el = e.nativeEvent?.target as HTMLElement | null
        if (el?.style && mine && el.style.cursor === mine) el.style.cursor = ''
        if (mine && FIGURE_CURSOR.cursor === mine) FIGURE_CURSOR.cursor = ''
        mine = ''
        glowOff(e.eventObject.parent)
      },
    }
  }, [title, hint, grabbable, cursor, own])
  useFrame(() => {
    // (let go, the pointer gone off them while they were carried: their glow put out now (it was kept on through the carry))
    if (left.current && !GRABBING.on) { glowOff(left.current); left.current = null }
    const me = box.current, p = me?.parent
    if (!me || !p) return
    // (a figure not shown (upstairs while at work, gone home) isn't pointed at (item 540): R3F points at hidden meshes too, and its box
    // took the pointer where nobody was, their name over an empty cushion and nothing behind it answering)
    const on = shownFrom(p)
    if (on !== me.userData.on) { me.userData.on = on; me.raycast = on ? roundCast : NO_CAST }
    if (fits.current > 3) return
    // (its parent's meshes in the parent's own frame, the box itself and the ink apart)
    p.updateWorldMatrix(true, true)
    INV.copy(p.matrixWorld).invert()
    ALL.makeEmpty()
    p.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || m === me || !m.visible || (m.material as THREE.Material)?.side === THREE.BackSide) return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      ALL.union(B.copy(m.geometry.boundingBox!).applyMatrix4(M.multiplyMatrices(INV, m.matrixWorld)))
    })
    if (ALL.isEmpty()) return
    fits.current++
    // (a little narrower than the figure: its neighbour at the bar is theirs to point at; and what takes the pointer is the round shape in it,
    // not its corners (roundCast, item 1653))
    ALL.getCenter(me.position)
    ALL.getSize(me.scale)
    me.scale.x *= 0.8
    me.scale.z *= 0.8
  })
  useEffect(() => {
    const me = box.current
    if (!me) return
    FIGURE_BOXES.add(me)
    return () => { FIGURE_BOXES.delete(me) }
  }, [])
  const press = useMemo(() => onPointerDown && ((e: ThreeEvent<PointerEvent>) => { if (!reachesPast(e)) onPointerDown(e) }), [onPointerDown])
  const click = useMemo(() => (own ? (e: ThreeEvent<MouseEvent>) => { if (!reachesPast(e)) e.stopPropagation() } : undefined), [own])
  return <mesh ref={box} geometry={BOX} visible={false} userData={{ figureHit: true }} {...over} onPointerDown={press} onClick={click} />
}
