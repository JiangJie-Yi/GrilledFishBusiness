import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { sayTip, setTip } from '@/scene/interact/hoverTip'
import { pageLang } from '@/scene/people/phoneDraw'
import { RICE_KINDS } from '@/data/rice'
import { SACK_HINTS, sackTitle } from '@/data/riceText'
import { riceSaid } from '@/game/kitchen/riceKinds'
import { newSackOpen, OPEN_AT, OPEN_CREW_S, OPEN_HEARD, OPEN_S, SACK_HOP, sackOpenAt } from '@/game/kitchen/sackOpen'
import { ease } from '@/game/staff/binRound'
import { tipOver, type Counter } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { bagHas, eachBag, opensSack, RICE_BIN, useSacks, type Bag, type SackParts, type SackShape } from '@/shops/grill/kitchen/riceStore'
import { riceSound } from '@/shops/grill/sounds/riceSound'
import { openSackCard } from '@/shops/grill/stock/SackCard'
import { newSackShape, SACK_PARTS, sackPoints, sackSize, shapeAtRest, type SackModel, type SackPart, type SackSize } from './riceSackShape'
import { liesAt, sackGoes, slidesTo, standsAt } from './riceSpots'

/**
 * The sacks of rice by the bin (items 1952, 2021, the owner's 「米袋要這樣放(圖1)，然後可以通過觸發來打開米袋…也用不同的包裝袋」; blender/ricesacks.py): those sewn up lie one on another at the back,
 * each in its own rice's bag; before them stand the opened ones, their mouths rolled down, a wooden measure in the rice. As many and as full as kitchen/riceStore has them. One that lies there clicked,
 * it's opened: its thread pulled out, stood at the front, its mouth turned down (two there already: those first); one that stands there clicked, its card (stock/SackCard). Whoever pours one into the
 * bin has it in their own hands (guestbar/ricePour). Where they are is dining/riceSpots', what they look like dining/riceSackShape's
 */
const RICE_URL = import.meta.env.BASE_URL + 'models/riceSacks.glb'
useGLTF.preload(RICE_URL)

/** the model's parts, as the numbers they're made of */
function modelOf(scene: THREE.Object3D): SackModel {
  return Object.fromEntries(SACK_PARTS.map((name): [string, SackPart] => {
    const m = scene.getObjectByName(name) as THREE.Mesh, g = m.geometry, to: SackPart['to'] = {}
    for (const [key, i] of Object.entries(m.morphTargetDictionary ?? {})) to[key as keyof SackPart['to']] = { p: g.morphAttributes.position![i].array, n: g.morphAttributes.normal![i].array }
    return [name, { p: g.attributes.position.array, n: g.attributes.normal.array, uv: g.attributes.uv.array, index: g.index!.array, to }]
  })) as SackModel
}

/** one of them as it's drawn just now, whatever's happening to it */
type Life = {
  at: THREE.Vector3; turn: THREE.Quaternion; shape: SackShape
  /** where it was last, and in which place there; how full it was drawn */
  was: Bag['at'] | ''; place: number; full: number
  /** going up (a second), on the pile; pressed down on itself as it lands, and how fast that's changing */
  up: number; give: number; gives: number
  /** on its way: from where; as far as it's been heard; how far on it was a frame ago, and how long it's been left so by whoever was opening it */
  from: THREE.Vector3; fromTurn: THREE.Quaternion; on: boolean; heard: number; t: number; hung: number
  /** changing places with the other at the front (0..1; less than 0: it isn't), over its head or under it; or slid to its other place in somebody's hands */
  trade: number; over: boolean; slid: boolean
  /** drawn as it'll stay till something of it changes */
  still: boolean
}
const newLife = (): Life => ({ at: new THREE.Vector3(), turn: new THREE.Quaternion(), shape: newSackShape(), was: '', place: -1, full: -1, up: 0, give: 0, gives: 0,
  from: new THREE.Vector3(), fromTurn: new THREE.Quaternion(), on: false, heard: 0, t: -1, hung: 0, trade: -1, over: false, slid: false, still: false })

const AT = new THREE.Vector3(), TURN = new THREE.Quaternion(), HEARD = new THREE.Vector3(), OPENS = newSackOpen()
const part = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
/** how high over the pile a new one's let go of; how long two take to change places (s), one's slid over the mat */
const DROPS = 0.3, TRADES_S = 0.95, SLIDES_S = 0.6
/** the sack's soft: how stiffly what it's pressed down by is given back (a second, squared), and how soon that dies away */
const STIFF = 300, DAMP = 21
const goesOf = (b: Bag) => part(b.t / (b.by ? OPEN_CREW_S : OPEN_S), OPEN_AT.up, OPEN_AT.there)
const says = (b: Bag, kind: 'heave' | 'set' | 'rip' | 'roll', loud = 1) => { if (b.parts) riceSound(b.parts.all.getWorldPosition(HEARD), kind, !!RICE_KINDS[b.kind].bag.jute, loud) }

/** (item 1810's 「只要是可以互動的物件，均有邊線」) one's cloth, its thread, its rice and its measure in one piece, and the line round it on the very same points */
const Sack = memo(function Sack({ bag, model, mat, press }: { bag: Bag; model: SackModel; mat: THREE.Material; press: (b: Bag) => void }) {
  const made = useMemo(() => {
    const s = sackPoints(model, bag.kind), size = sackSize(bag.kind), all = new THREE.Group()
    const at = new THREE.BufferAttribute(s.p, 3), faces = new THREE.BufferAttribute(s.n, 3), out = new THREE.BufferAttribute(s.line, 3)
    for (const a of [at, faces, out]) a.setUsage(THREE.DynamicDrawUsage)
    const g = new THREE.BufferGeometry(), line = new THREE.BufferGeometry()
    g.setAttribute('position', at); g.setAttribute('normal', faces); g.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2)); g.setIndex(s.index)
    line.setAttribute('position', at); line.setAttribute('normal', out); line.setIndex(s.inked)
    // (however it's made up, never measured again for it)
    g.boundingSphere = line.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.62)
    const cloth = new THREE.Mesh(g, mat), inked = new THREE.Mesh(line, mat)
    cloth.castShadow = cloth.receiveShadow = true
    inkModel(inked, undefined, { width: 0.004 })
    all.add(cloth, inked.children[0])
    all.name = `rice-sack-${bag.kind}`
    const parts: SackParts = { all, wide: size.w, long: size.l, shape: (x, cup = null) => { s.shape(x, cup); at.needsUpdate = faces.needsUpdate = out.needsUpdate = true } }
    return { parts, g, line }
  }, [bag.kind, model, mat])
  useEffect(() => {
    bag.parts = made.parts
    return () => { if (bag.parts === made.parts) bag.parts = null; made.g.dispose(); made.line.dispose() }
  }, [bag, made])
  const names = () => {
    const lang = pageLang(), open = bag.at !== 'pile'
    return tipOver(sackTitle(bag.kind, lang, open ? riceSaid(bagHas(bag)) : undefined), `｜${open ? SACK_HINTS.look[lang] : SACK_HINTS.open[lang]}`)
  }
  return (
    <primitive object={made.parts.all}
      onPointerOver={(e: Parameters<ReturnType<typeof tipOver>['onPointerOver']>[0]) => { if (getEdit().on) return; names().onPointerOver(e) }}
      onPointerOut={(e: Parameters<ReturnType<typeof tipOver>['onPointerOut']>[0]) => { if (getEdit().on) return; names().onPointerOut(e) }}
      onClick={(e: { stopPropagation: () => void }) => { e.stopPropagation(); if (getEdit().on) return; press(bag) }} />
  )
})

export const RiceSacks = memo(function RiceSacks({ c }: { c: Counter }) {
  useSacks()
  const gltf = useGLTF(RICE_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const src = (gltf.scene.getObjectByName('RiceSack') as THREE.Mesh).material as THREE.MeshStandardMaterial
    // (its inside seen down its mouth, open)
    const mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map, normalMap: src.normalMap, side: THREE.DoubleSide })
    mat.name = 'RiceSackCloth'
    mat.normalScale.copy(src.normalScale)
    return { model: modelOf(gltf.scene), mat, cloth: (gltf.scene.getObjectByName('RiceSack') as THREE.Mesh).geometry }
  }, [gltf])
  // (none there as the shop loads: the first one that comes in isn't what makes its program)
  useEffect(() => { warmLater(new THREE.Mesh(made.cloth, made.mat)); return () => made.mat.dispose() }, [made])
  const lives = useRef(new Map<number, Life>()), sizes = useRef({ of: null as readonly Bag[] | null, are: [] as SackSize[] })

  /** one that lies there: over its place on the pile, or falling onto it */
  const lying = (b: Bag, L: Life, dt: number, held: boolean, knocked: number) => {
    if (L.still && L.was === 'pile' && L.place === b.place) return
    // (still on the one that's just now being taken from under it)
    if (held) return
    liesAt(c, b.place, sizes.current.are, AT, TURN)
    if (!L.was) { L.at.copy(AT); L.turn.copy(TURN); L.up = 0; L.shape.over = b.place > 0 ? 1 : 0; if (b.comes) { L.at.y += DROPS; L.up = -0.3 } }
    else if (b.place < L.place && knocked >= 0) L.up = SACK_HOP.up + SACK_HOP.more * knocked
    b.comes = false
    L.was = 'pile'; L.place = b.place
    const near = 1 - Math.exp(-dt * 11), y = L.at.y
    L.at.lerp(AT, near).setY(y); L.turn.slerp(TURN, near)
    if (y > AT.y + 1e-5 || L.up > 0) {
      L.up -= SACK_HOP.g * dt
      L.at.y = y + L.up * dt
      if (L.at.y <= AT.y && L.up < 0) {
        const hard = Math.min(3, -L.up)
        L.at.y = AT.y; L.up = 0; L.gives += hard * 5
        if (hard > 0.5) says(b, 'set', Math.min(1, hard / 2))
        // (and those under it give a little with it)
        for (const under of RICE_BIN.pile) { const l = lives.current.get(under.id); if (l && under.place < b.place && l.up === 0) { l.gives += hard * 1.6; l.still = false } }
      }
    } else L.at.y += (AT.y - y) * near
    const flat = b.place > 0 ? 1 : 0, over = L.shape.over + (flat - L.shape.over) * near
    shapeAtRest(L.shape, false, false, 1)
    L.shape.over = Math.abs(flat - over) < 0.004 ? flat : over
    settles(L, dt)
    draws(b, L, L.at.distanceToSquared(AT) < 1e-8 && L.shape.over === flat)
  }
  /** one that's being opened: off the pile to its place at the front (sackOpen's, by the time its opener says; the player's click by the clock) */
  const opening = (b: Bag, L: Life, dt: number) => {
    if (!L.on) { L.on = true; L.was = 'front'; L.place = b.place; L.trade = -1; L.from.copy(L.at); L.fromTurn.copy(L.turn); L.heard = L.hung = 0; L.t = -1; L.give = L.gives = 0 }
    if (!b.by) b.t += dt
    // (whoever had it is gone from it: it finishes by itself)
    else if (b.t !== L.t) L.hung = 0
    else if ((L.hung += dt) > 0.6) { b.t *= OPEN_S / OPEN_CREW_S; b.by = '' }
    L.t = b.t
    const k = Math.min(1, b.t / (b.by ? OPEN_CREW_S : OPEN_S)), o = sackOpenAt(k, OPENS), s = L.shape
    standsAt(c, b.place, sackSize(b.kind), AT, TURN)
    s.stood = sackGoes(o, c, b.under, L.from, L.fromTurn, AT, TURN, L.at, L.turn, !!b.by)
    s.pulled = o.pulled; s.open = o.open; s.rolled = o.rolled; s.cup = o.cup; s.full = b.full; s.empty = s.folded = 0
    s.squash = b.under && o.go < 1 ? 0 : o.squash
    draws(b, L, false)
    while (L.heard < OPEN_HEARD.length && k >= OPEN_HEARD[L.heard][0]) says(b, OPEN_HEARD[L.heard++][1])
    if (k < 1) return
    b.t = -1; b.by = ''; b.under = 0
    L.on = false; L.place = b.place
  }
  /** one that stands open at the front: in its place, or changing places with the other (the one that's to be next up over its head, the other under it), or slid to the other by one of the crew */
  const standing = (b: Bag, L: Life, dt: number) => {
    if (L.still && L.was === 'front' && L.place === b.place && L.full === b.full) return
    standsAt(c, b.place, sackSize(b.kind), AT, TURN)
    if (!L.was) { L.at.copy(AT); L.turn.copy(TURN) }
    else if (L.was === 'front' && L.place >= 0 && L.place !== b.place) { L.trade = 0; L.slid = !!b.by; L.over = b.place === 0; L.from.copy(L.at); L.fromTurn.copy(L.turn) }
    L.was = 'front'; L.place = b.place; L.on = false
    let press = 0
    if (L.trade >= 0 && L.slid) {
      // (it gives as it's taken hold of, and comes on after the hands; its weight on past them as it stops)
      const was = L.trade, k = (L.trade = Math.min(1, was + dt / SLIDES_S)), go = ease(part(k, 0.22, 0.84))
      slidesTo(c, L.from, AT, go, L.at); L.turn.slerpQuaternions(L.fromTurn, TURN, go)
      press = 0.35 * Math.sin(Math.PI * part(k, 0, 0.3)) - 0.16 * Math.sin(Math.PI * part(k, 0.3, 0.84))
      if (was < 0.22 && k >= 0.22) says(b, 'roll', 0.7)
      if (was < 0.84 && k >= 0.84) L.gives += 5
      if (k >= 1) { L.trade = -1; b.by = '' }
    } else if (L.trade >= 0) {
      const was = L.trade, k = (L.trade = Math.min(1, was + dt / TRADES_S)), go = L.over ? part(k, 0.16, 0.74) : part(k, 0.33, 0.57)
      L.at.lerpVectors(L.from, AT, ease(go)); L.turn.slerpQuaternions(L.fromTurn, TURN, ease(go))
      if (L.over) {
        L.at.y += 0.6 * Math.sin(Math.PI * go)
        press = 0.5 * Math.sin(Math.PI * part(k, 0, 0.18))
        if (was < 0.16 && k >= 0.16) says(b, 'heave')
        if (was < 0.74 && k >= 0.74) { says(b, 'set'); L.gives += 9 }
      }
      if (k >= 1) L.trade = -1
    } else { const near = 1 - Math.exp(-dt * 14); L.at.lerp(AT, near); L.turn.slerp(TURN, near) }
    shapeAtRest(L.shape, true, false, b.full)
    settles(L, dt)
    L.shape.squash += press
    L.full = b.full
    draws(b, L, L.trade < 0 && L.at.distanceToSquared(AT) < 1e-8)
  }
  const settles = (L: Life, dt: number) => {
    // (in small steps: a slow frame doesn't throw it about)
    for (let left = dt; left > 0; left -= 0.008) { const h = Math.min(left, 0.008); L.gives += (-STIFF * L.give - DAMP * L.gives) * h; L.give += L.gives * h }
    if (Math.abs(L.give) < 0.002 && Math.abs(L.gives) < 0.02) L.give = L.gives = 0
    L.shape.squash = L.give
  }
  const draws = (b: Bag, L: Life, rests: boolean) => {
    const p = b.parts
    if (!p) return
    p.all.position.copy(L.at); p.all.quaternion.copy(L.turn)
    p.shape(L.shape)
    L.still = rests && !L.give && !L.gives
  }
  useFrame((_, real) => {
    const dt = Math.min(real, 0.05), { pile, front, arms } = RICE_BIN, all = lives.current, z = sizes.current
    if (z.of !== pile) { z.of = pile; z.are = pile.map((b) => sackSize(b.kind)) }
    const lifeOf = (b: Bag) => { let L = all.get(b.id); if (!L) all.set(b.id, (L = newLife())); return L }
    // (one coming up from under others: they stay on it till it does)
    const rises = front.find((b) => b.t >= 0 && b.under > 0), first = rises ? pile.length - rises.under : Infinity, waits = !!rises && goesOf(rises) < SACK_HOP.at
    for (const b of pile) if (b.parts) lying(b, lifeOf(b), dt, waits && b.place >= first, rises && b.place >= first ? b.place - first : -1)
    for (const b of front) {
      if (!b.parts) continue
      const L = lifeOf(b)
      if (b === arms || b.at === 'arms') { L.was = 'arms'; L.still = false; L.at.copy(b.parts.all.position); L.turn.copy(b.parts.all.quaternion) } else if (b.t >= 0) opening(b, L, dt)
      else standing(b, L, dt)
    }
    if (all.size > pile.length + front.length + 1) for (const id of all.keys()) if (arms?.id !== id && !pile.some((b) => b.id === id) && !front.some((b) => b.id === id)) all.delete(id)
  })

  const press = useCallback((b: Bag) => {
    const lang = pageLang(), name = () => sackTitle(b.kind, lang)
    if (b.at === 'arms') { sayTip({ title: sackTitle(b.kind, lang, riceSaid(bagHas(b))), hint: SACK_HINTS.busy[lang] }); return }
    if (b.at === 'front') { openSackCard(b.id); return }
    // (of ones alike it's the top one that goes)
    const same = RICE_BIN.pile.filter((x) => x.kind === b.kind), top = same[same.length - 1] ?? b
    if (opensSack(top)) { setTip({ title: name(), hint: '' }); return }
    const gives = (x: Bag) => { const L = lives.current.get(x.id); if (L) { L.gives += 8; L.still = false; says(x, 'heave', 0.5) } }
    // (somebody's at the one there is: it's opened by them, or as they've gone from it; it gives under the hand meanwhile)
    if (RICE_BIN.wants === top) { gives(top); sayTip({ title: name(), hint: SACK_HINTS.after[lang] }); return }
    // (the two that are to be used up first say so themselves)
    for (const x of RICE_BIN.front) if (x.at === 'front') gives(x)
    sayTip({ title: name(), hint: SACK_HINTS.two[lang], warn: true })
  }, [])
  const bags: Bag[] = []
  eachBag((b) => bags.push(b))
  return <group name="rice-sacks">{bags.sort((a, b) => a.id - b.id).map((b) => <Sack key={b.id} bag={b} model={made.model} mat={made.mat} press={press} />)}</group>
})
