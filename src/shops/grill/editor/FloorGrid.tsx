// (item 1555, the owner's 「在開發模式下會看的到地板格子，為方便人多時去計算，會有人多交疊的狀況」) The floor's grid in developer mode: the shop's floor in
// cells one body wide (game/guests/floorGrid's CELL, the squeeze past each other's own), square to the first counter, each line on the floor it's over
// (the kitchen's dais, the genkan's stone, the room's boards); how many stand in each cell now named on it, a cell with two in it tinted amber, three
// or more red; and a small key at the foot of the screen (the cell's size, how many are about, how many cells are crowded). From the count the
// squeeze past each other makes each frame (guestbar/passSqueeze's FLOOR_TALLY), read four times a second. Only in developer mode with the grid on
// (edit's `grid`, the tool bar's 格); nothing drawn otherwise. Its two materials compiled as the page loads (warmLater): showing it while the shop's
// open makes no new program.

import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Html } from '@/scene/interact/Html'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { warmLater } from '@/scene/render/Prewarm'
import { usePanelSound } from '@/ui/kit/uiSound'
import { CELL, cellMid, cellOf, crowdLevel, tallyCell } from '@/game/guests/floorGrid'
import { GENKAN, genkanY, kitchenOf, roomOf, roomEnd, type Counter } from '@/shops/grill/bar'
import { editWords, useEditSel } from '@/shops/grill/edit'
import { FLOOR_TALLY } from '@/shops/grill/guestbar/passSqueeze'

/** how far over the floor the lines and the tints are (the bar's units: over the genkan's rush rug, 1.4 cm up off its stone); a tint's inset from its
 * cell's lines */
const LIFT = 0.018, TINT_LIFT = 0.016, INSET = 0.02
/** how often what's in the cells is read again (s) */
const EVERY = 0.25
/** the most cells tinted at once */
const TINTS = 64
const LINE_MAT = new THREE.LineBasicMaterial({ color: '#a8dcff', transparent: true, opacity: 0.55, depthWrite: false, fog: false, toneMapped: false })
const TINT_MAT = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false, fog: false, toneMapped: false })
/** a tint's colour: two in the cell, three or more */
const TINT_COL = [new THREE.Color('#ffb43c'), new THREE.Color('#e5392a')]
const TINT_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
// (their programs made as the page loads, as they'll be drawn: the tints as instances, each its own colour)
{
  const tint = new THREE.InstancedMesh(TINT_GEO, TINT_MAT, 1)
  tint.setColorAt(0, TINT_COL[0])
  warmLater(tint)
  warmLater(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3)), LINE_MAT))
}

type Tag = { key: string; at: [number, number, number]; n: number }
/** the key at the screen's foot: its title, the cell's size, how many are about, and the two tints' swatches with how many cells of each */
type KeyParts = { el: HTMLDivElement; title: HTMLElement; cell: HTMLElement; people: HTMLElement; two: HTMLElement; more: HTMLElement }
function makeKey(): KeyParts {
  const el = document.createElement('div')
  el.className = 'fg-key'
  const part = (cls: string, swatch?: string) => {
    const s = document.createElement('span')
    s.className = cls
    if (swatch) { const w = document.createElement('i'); w.className = `fg-swatch ${swatch}`; el.appendChild(w) }
    el.appendChild(s)
    return s
  }
  return { el, title: part('fg-key-title'), cell: part('fg-key-part'), people: part('fg-key-part'), two: part('fg-key-part', 'is-two'), more: part('fg-key-part', 'is-more') }
}

/** the floor's height in the bar's frame at (along, lay) of the first counter: up on the kitchen's dais (`dais`, its rect), else the room's, the
 * genkan's stone or its rug (bar's genkanY) */
function floorAt(cs: Counter[], kitchen: { along: [number, number]; lay: [number, number] }, dais: number, a: number, l: number, p: THREE.Vector3) {
  if (a > kitchen.along[0] && a < kitchen.along[1] && l > kitchen.lay[0] && l < kitchen.lay[1]) return dais
  const c0 = cs[0]
  return genkanY(cs, p.copy(c0.at).addScaledVector(c0.along, a).addScaledVector(c0.lay, l))
}

// (item 374: drawn again only when its own props change)
export const FloorGrid = memo(function FloorGrid({ counters, dais }: { counters: Counter[]; dais: number }) {
  const on = useEditSel((s) => s.on), grid = useEditSel((s) => s.grid)
  const shown = on && grid && counters.length > 0
  usePanelSound(shown)
  // (the lines: each cell's edge across the whole floor, broken where the floor steps (the kitchen's dais, the genkan) and laid on each part)
  const lines = useMemo(() => {
    if (!counters.length) return null
    const c0 = counters[0], room = roomOf(counters), kitchen = kitchenOf(counters), p = new THREE.Vector3()
    const g0 = roomEnd(c0) + GENKAN.along[0], g1 = roomEnd(c0) + GENKAN.along[1]
    const i0 = cellOf(room.along[0]), i1 = cellOf(room.along[1]), j0 = cellOf(room.lay[0]), j1 = cellOf(room.lay[1])
    const pts: number[] = []
    const put = (a: number, l: number, y: number) => { p.copy(c0.at).addScaledVector(c0.along, a).addScaledVector(c0.lay, l); pts.push(p.x, y + LIFT, p.z) }
    /** a line from (a0, l0) to (a1, l1) (one of them fixed), broken at `cuts` along the other, each part at its middle's height */
    const line = (a0: number, l0: number, a1: number, l1: number, cuts: number[]) => {
      const alongIt = l0 === l1, from = alongIt ? a0 : l0, to = alongIt ? a1 : l1
      const at = [from, ...cuts.filter((c) => c > from && c < to).sort((x, y) => x - y), to]
      for (let k = 1; k < at.length; k++) {
        const ma = alongIt ? (at[k - 1] + at[k]) / 2 : a0, ml = alongIt ? l0 : (at[k - 1] + at[k]) / 2
        const y = floorAt(counters, kitchen, dais, ma, ml, p)
        if (alongIt) { put(at[k - 1], l0, y); put(at[k], l0, y) } else { put(a0, at[k - 1], y); put(a0, at[k], y) }
      }
    }
    const aCuts = [kitchen.along[0], kitchen.along[1], g0, g1], lCuts = [kitchen.lay[0], kitchen.lay[1], GENKAN.lay[0], GENKAN.lay[1]]
    const a0 = Math.max(room.along[0], i0 * CELL), a1 = Math.min(room.along[1], (i1 + 1) * CELL)
    const l0 = Math.max(room.lay[0], j0 * CELL), l1 = Math.min(room.lay[1], (j1 + 1) * CELL)
    for (let j = j0; j <= j1 + 1; j++) { const l = Math.min(l1, Math.max(l0, j * CELL)); line(a0, l, a1, l, aCuts) }
    for (let i = i0; i <= i1 + 1; i++) { const a = Math.min(a1, Math.max(a0, i * CELL)); line(a, l0, a, l1, lCuts) }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    const o = new THREE.LineSegments(geo, LINE_MAT)
    o.name = 'floor-grid-lines'; o.renderOrder = 999; o.frustumCulled = false; o.raycast = () => {}; o.userData.ignoreRaycast = true
    return { o, kitchen, g: [g0, g1] as [number, number] }
  }, [counters, dais])
  useEffect(() => () => lines?.o.geometry.dispose(), [lines])
  const tints = useMemo(() => {
    const m = new THREE.InstancedMesh(TINT_GEO, TINT_MAT, TINTS)
    m.setColorAt(0, TINT_COL[0])
    m.count = 0; m.name = 'floor-grid-tints'; m.renderOrder = 998; m.frustumCulled = false; m.raycast = () => {}; m.userData.ignoreRaycast = true
    return m
  }, [])
  useEffect(() => () => tints.dispose(), [tints])
  const [tags, setTags] = useState<Tag[]>([])
  const read = useRef({ t: EVERY, sig: '', key: null as KeyParts | null, keyText: '' })
  const cell = useMemo(() => ({ i: 0, j: 0, n: 0 }), [])
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), v: new THREE.Vector3() }), [])
  // (the key at the screen's foot: put up with the grid, taken down with it)
  useEffect(() => {
    if (!shown) return
    const key = makeKey()
    document.body.appendChild(key.el)
    read.current.key = key
    read.current.keyText = ''
    read.current.t = EVERY
    return () => { key.el.remove(); read.current.key = null }
  }, [shown])
  useFrame((_, delta) => {
    if (!shown || !lines) return
    const r = read.current
    r.t += delta
    if (r.t < EVERY) return
    r.t = 0
    const T = FLOOR_TALLY, t = T.t, c0 = counters[0]
    // (the cells with someone in them: named; those with two or more tinted)
    let sig = '', k = 0
    const out: Tag[] = []
    for (let u = 0; u < t.n; u++) {
      tallyCell(t, u, cell)
      if (cell.n < 1) continue
      const a = cellMid(cell.i), l = cellMid(cell.j)
      const y = floorAt(counters, lines.kitchen, dais, a, l, tmp.p)
      tmp.p.copy(c0.at).addScaledVector(c0.along, a).addScaledVector(c0.lay, l)
      sig += `${cell.i},${cell.j},${cell.n};`
      out.push({ key: `${cell.i},${cell.j}`, at: [tmp.p.x, y + 0.05, tmp.p.z], n: cell.n })
      const lv = crowdLevel(cell.n)
      if (lv > 0 && k < TINTS) {
        // (the cell's tint kept to the part of it on the floor its middle's on: not out over the dais's edge or the genkan's step)
        let a0 = cell.i * CELL + INSET, a1 = (cell.i + 1) * CELL - INSET, l0 = cell.j * CELL + INSET, l1 = (cell.j + 1) * CELL - INSET
        for (const [ra, rl] of [[lines.kitchen.along, lines.kitchen.lay], [lines.g, GENKAN.lay]] as const) {
          const inA = a > ra[0] && a < ra[1], inL = l > rl[0] && l < rl[1]
          if (inA && inL) { a0 = Math.max(a0, ra[0]); a1 = Math.min(a1, ra[1]); l0 = Math.max(l0, rl[0]); l1 = Math.min(l1, rl[1]) }
          else if (a1 > ra[0] && a0 < ra[1] && l1 > rl[0] && l0 < rl[1]) {
            if (inL) { if (a < ra[0]) a1 = Math.min(a1, ra[0]); else a0 = Math.max(a0, ra[1]) }
            else if (inA) { if (l < rl[0]) l1 = Math.min(l1, rl[0]); else l0 = Math.max(l0, rl[1]) }
          }
        }
        const ma = (a0 + a1) / 2, ml = (l0 + l1) / 2
        tmp.p.copy(c0.at).addScaledVector(c0.along, ma).addScaledVector(c0.lay, ml)
        tmp.q.setFromAxisAngle(tmp.v.set(0, 1, 0), Math.atan2(c0.along.x, c0.along.z) - Math.PI / 2)
        tints.setMatrixAt(k, tmp.m.compose(tmp.p.setY(y + TINT_LIFT), tmp.q, tmp.s.set(Math.max(0.01, a1 - a0), 1, Math.max(0.01, l1 - l0))))
        tints.setColorAt(k, TINT_COL[lv - 1])
        k++
      }
    }
    tints.count = k
    tints.instanceMatrix.needsUpdate = true
    if (tints.instanceColor) tints.instanceColor.needsUpdate = true
    if (sig !== r.sig) { r.sig = sig; setTags(out) }
    if (r.key) {
      const W = editWords(), text = `${W.gridTitle}|${W.gridCell}|${W.gridPeople(t.people)}|${W.gridTwo(t.two)}|${W.gridMore(t.more)}`
      if (text !== r.keyText) {
        r.keyText = text
        const K = r.key
        K.title.textContent = W.gridTitle; K.cell.textContent = W.gridCell; K.people.textContent = W.gridPeople(t.people)
        K.two.textContent = W.gridTwo(t.two); K.more.textContent = W.gridMore(t.more)
      }
    }
  })
  if (!shown || !lines) return null
  return (
    <group name="floor-grid">
      <primitive object={lines.o} />
      <primitive object={tints} />
      {tags.map((g) => (
        <Html key={g.key} position={g.at} center zIndexRange={zr(19, 0)} style={NO_POINTER}>
          <span className={`fg-tag${g.n >= 3 ? ' is-more' : g.n === 2 ? ' is-two' : ''}`}>{g.n}</span>
        </Html>
      ))}
    </group>
  )
})
