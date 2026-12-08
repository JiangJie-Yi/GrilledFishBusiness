import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { FIGURE_CURSOR, whoOver } from '@/scene/interact/hoverTip'
import { glowOff, glowOn } from '@/scene/interact/hoverGlow'

const BOX = new THREE.BoxGeometry(1, 1, 1)
const INV = new THREE.Matrix4()
const M = new THREE.Matrix4()
const B = new THREE.Box3()
const ALL = new THREE.Box3()

/**
 * The pointer's way onto a person (the owner's: anyone in the shop named as the pointer's over them): an unseen box round the figure it's
 * put beside (its parent's meshes, measured a few times as they load), so the pointer never has to test the figure's skinned mesh itself
 * (every vertex through its bones: dear); its tag their name in the speakers' yellow. `onPointerDown`: what grabbing them does (the owner
 * only, carried (item 635); customers were dragged to another stool till item 1350, the staff keep to their work).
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
const reachesPast = (e: ThreeEvent<PointerEvent>) => e.intersections.some((i) => {
  let mark = false
  for (let q: THREE.Object3D | null = i.object; q; q = q.parent) { if (!q.visible) return false; if (q.userData.reachPast) mark = true }
  return mark
})
// (item 374: drawn again only when its callbacks are new ones: a customer's are made once for them, GuestBar3D's hitOf)
export const FigureHit = memo(FigureHitImpl)
function FigureHitImpl({ title, hint, onPointerDown, grabbable, cursor }: { title: () => string; hint?: () => string
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void
  /** the pointer's own picture over them just now (a CSS cursor, item 624: the owner's hands), or none: the plain one */
  cursor?: () => string | null
  /** whether they can be picked up just now: the open hand over them, and they glow (the owner's), as the things in the room that can */
  grabbable?: () => boolean }) {
  const box = useRef<THREE.Mesh>(null)
  const fits = useRef(0)
  /** (items 1103, 1104) left by the pointer while being carried: what's to be put out once they're let go (below), unless the pointer's come
   * back onto them meanwhile. The owner carried to the till, the pointer a little ahead of him, went on glowing where he was let down */
  const left = useRef<THREE.Object3D | null>(null)
  const over = useMemo(() => {
    const w = whoOver(title, hint)
    if (!grabbable && !cursor) return w
    let mine = ''
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        left.current = null
        w.onPointerOver(e)
        const el = e.nativeEvent?.target as HTMLElement | null
        // (their own pointer over them (item 624), else the grabbing hand where they can be taken up)
        const own = cursor?.() ?? null
        if (own && el?.style) { el.style.cursor = own; mine = el.style.cursor; FIGURE_CURSOR.cursor = mine }
        if (!grabbable?.()) return
        if (!own && el?.style) { el.style.cursor = 'grab'; mine = 'grab'; FIGURE_CURSOR.cursor = mine }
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
  }, [title, hint, grabbable, cursor])
  useFrame(() => {
    // (let go, the pointer gone off them while they were carried: their glow put out now (it was kept on through the carry))
    if (left.current && !GRABBING.on) { glowOff(left.current); left.current = null }
    const me = box.current, p = me?.parent
    if (!me || !p) return
    // (a figure not shown (upstairs while at work, gone home) isn't pointed at (item 540): R3F points at hidden meshes too, and its box
    // took the pointer where nobody was, their name over an empty cushion and nothing behind it answering)
    const on = shownFrom(p)
    if (on !== me.userData.on) { me.userData.on = on; me.raycast = on ? THREE.Mesh.prototype.raycast : NO_CAST }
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
    // (a little narrower than the figure: its neighbour at the bar is theirs to point at)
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
  return <mesh ref={box} geometry={BOX} visible={false} userData={{ figureHit: true }} {...over} onPointerDown={press} />
}
