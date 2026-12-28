// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) The things of the room upstairs under the pointer: where each of them can be pointed at, its word as it is just now, what a click does to it there
// and then and who's asked to come to it (game/staff/dormThings has the rules, game/staff/dormTips the words, rooms/dorm/lit the glow, rooms/dorm/things draws them as they come to be); and what's
// heard and seen of them as they go on: the kettle's steam and the tea's, the radio, the washing going round, the evening in at the open window.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SKY_WORD } from '@/data/dutyText'
import type { SoloAct } from '@/game/staff/dormActs'
import { OWN_X } from '@/game/staff/dormChores'
import { airNow, askFor, washBy } from '@/game/staff/dormHome'
import { TABLE } from '@/game/staff/dormPlaces'
import { SPIN, nextStation, press, type Deed, type Rang, type ThingId } from '@/game/staff/dormThings'
import { pressTip, thingTip, type Tip } from '@/game/staff/dormTips'
import type { Cuts } from '@/game/staff/dormView'
import { businessDay, weatherOf } from '@/game/world/weather'
import { Steam } from '@/scene/effects/Steam'
import { sayTip, setTip } from '@/scene/interact/hoverTip'
import { heard } from '@/scene/interact/sfx'
import { FLOOR } from '@/scene/props/floors'
import { HOME_VISIT } from '@/shops/grill/bar'
import { clickSound, deedSound, hushRoom, roomHeard, type RoomHeard } from '@/shops/grill/sounds/roomSound'
import { langNow } from '@/shops/grill/staff/Boss'
import { getClock } from '@/ui/kit/clockStore'
import { balconyOpen } from './Balcony'
import type { Room, Wall } from './build'
import { AT_HOME, HOME_CTX } from './homeNow'
import { LITS, makeLit, type LitId } from './lit'
import { dockedVac } from './LooseThings'
import { NAP, ROOM } from './roomState'
import { WASH } from './washNow'

type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]
/** one of them for the pointer: where it is (the room's metres), which wall it goes away with, when it's there at all; `one`: which of several (the puddings'); `side`: its front's to the room's right, not to be pointed at
 * from where it's seen edge on (the closet's doors from the front: a line of them, and nothing to be seen of their opening); `alt`: what the right button does */
type Spot = { id: ThingId; lit: LitId; boxes: readonly Box[]; wall?: Wall; there?: () => boolean; one?: () => number; side?: true; alt?: (at: THREE.Vector3) => Tip | null }

/** how far round to its front the eye has to be (the sine of the angle) */
const EDGE_ON = 0.17
const B = new THREE.Box3(), ALL = new THREE.Box3()
/** the box round some of the room's pieces, a little larger; null: none of them in the model */
function around(room: Room, names: readonly string[], d = 0.012): Box[] {
  ALL.makeEmpty()
  for (const n of names) {
    const p = room.moving.get(n)
    for (const s of p?.shapes ?? room.own.get(n) ?? []) {
      if (!s.geo.boundingBox) s.geo.computeBoundingBox()
      B.copy(s.geo.boundingBox!)
      if (p) B.translate(p.home)
      ALL.union(B)
    }
  }
  if (ALL.isEmpty()) return []
  const { min, max } = ALL.expandByScalar(d)
  return [[min.x, max.x, min.y, max.y, min.z, max.z]]
}
const boxesOf = (l: readonly Box[]) => {
  const parts = l.map(([x0, x1, y0, y1, z0, z1]) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), g = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return g
}
/** where the owner's clothes are chosen (App's panel) */
const outfit = () => { setTip(null); window.dispatchEvent(new CustomEvent('jgs-outfit', { detail: 'open' })); return null }

function spotsOf(room: Room, away: Readonly<Cuts>): Spot[] {
  const t = () => ROOM.t, a = () => ROOM.a, own = (n: string, ...more: string[]) => around(room, [n, ...more])
  const vac = new THREE.Box3()
  for (const { geo, at } of dockedVac(room.life)) { if (!geo.boundingBox) geo.computeBoundingBox(); vac.union(B.copy(geo.boundingBox!).applyMatrix4(at)) }
  const seat = (): Spot[] => [0, 1, 2].flatMap((k): Spot[] => [
    // (where a futon goes: each one's own, and the first free one, the owner's)
    { id: `bed${k}` as ThingId, lit: `bed${k}` as LitId, there: () => k <= a().living.length, boxes: [[OWN_X[k] - 0.32, OWN_X[k] + 0.32, 0.055, 0.17, -3.08, -1.78]] },
    // (and the shelf at its head)
    { id: `own${k}` as ThingId, lit: `own${k}` as LitId, there: () => k < a().living.length, boxes: [[OWN_X[k] - 0.385, OWN_X[k] + 0.385, 0.055, 0.66, -3.25, -3.09]] },
    { id: 'pudding', lit: `pudding${k}` as LitId, one: () => t().puddings.indexOf(a().living[k]), there: () => t().door && k < a().living.length && t().puddings.includes(a().living[k]), boxes: around(room, [`Pd${k}`], 0.02) },
  ])
  return [
    // (the shade, and a finger's width round its cord)
    { id: 'lamp', lit: 'lamp', boxes: [...own('DormLamp'), [-0.392, -0.328, 0.835, 1.62, 0.168, 0.232]] },
    { id: 'window', lit: 'window', wall: 'back', boxes: [[-1.5, -0.32, 0.765, 1.675, -3.33, -3.22]] },
    // (gathered at its two sides; the way in between them only while it's drawn)
    { id: 'curtain', lit: 'curtain', boxes: [[-2.1, -1.77, 0.19, 1.775, -1.43, -1.37], [-0.06, 0.27, 0.19, 1.775, -1.43, -1.37]] },
    { id: 'curtain', lit: 'curtain', there: () => t().curtain, boxes: [[-1.77, -0.06, 0.19, 1.775, -1.43, -1.37]] },
    { id: 'closet', lit: 'closet', wall: 'closet', side: true, boxes: [[-2.2, -2.105, 0.07, 1.82, -3.24, -1.45]], alt: outfit },
    ...seat(),
    { id: 'kettle', lit: 'kettle', boxes: own('TgKettle', 'MvKettle', 'MvKettleLid') },
    { id: 'noodles', lit: 'noodles', wall: 'left', boxes: own('TgNoodles') },
    { id: 'sink', lit: 'sink', wall: 'left', boxes: [[-2.6, -2.29, 0.49, 0.705, 0.13, 0.5]] },
    { id: 'fridge', lit: 'fridge', there: () => !t().door, boxes: own('TgFridge', 'MvFridgeDoor') },
    // (stood open: its door out in the room, what's round the inside; the puddings in it their own)
    { id: 'fridge', lit: 'fridge', there: () => t().door, boxes: [[-2.29, -1.88, 0.075, 0.72, -0.57, -0.47], [-2.6, -2.46, 0.075, 0.715, -0.5, -0.12], [-2.58, -2.27, 0.63, 0.72, -0.5, -0.12]] },
    { id: 'snacks', lit: 'snacks', boxes: own('TgBasket', 'Sn0', 'Sn1', 'Sn2', 'Sn4', 'Sn5', 'Sn6') },
    { id: 'books', lit: 'books', boxes: own('LifeShelf') },
    { id: 'calendar', lit: 'calendar', wall: 'back', boxes: own('TgCalendar') },
    { id: 'clock', lit: 'clock', wall: 'back', boxes: own('TgClock') },
    { id: 'air', lit: 'air', there: () => a().season === 'cold', boxes: own('DormHeater') },
    { id: 'air', lit: 'air', there: () => a().season === 'hot', boxes: own('DormFan', 'MvFanHead') },
    { id: 'hibachi', lit: 'hibachi', boxes: own('TgHibachi', 'MvTetsubin') },
    { id: 'washer', lit: 'washer', boxes: own('TgWasher', 'MvWasherDoor') },
    // (its panel by the bathroom's door; the tub itself, with that wall out of the way)
    { id: 'tub', lit: 'tub', wall: 'back', boxes: around(room, ['TgRemote'], 0.03) },
    { id: 'tub', lit: 'tub', there: () => away.back || away.bath, boxes: [[0.42, 1.14, 0.2, 0.8, -3.22, -2.28]] },
    { id: 'plant', lit: 'plant', boxes: [...own('TgPlant', 'TgPlantLeaves'), ...own('MvCan')] },
    { id: 'duty', lit: 'duty', wall: 'closet', boxes: own('TgDuty') },
    { id: 'bin', lit: 'bin', boxes: own('RoomTrashCan') },
    { id: 'vacuum', lit: 'vacuum', there: () => { for (const p of AT_HOME.h.who.values()) if (p.hold === 'vacuum') return false; return true },
      boxes: vac.isEmpty() ? [] : [[vac.min.x - 0.02, vac.max.x + 0.02, vac.min.y, vac.max.y + 0.02, vac.min.z - 0.02, vac.max.z + 0.02]] },
    { id: 'radio', lit: 'radio', boxes: own('TgRadio'), alt: (at) => { const p = nextStation(ROOM.t); clickSound('radio', p.did, at); return pressTip('radio', p, ROOM.t, ROOM.a, null, langNow(), nameOf, tomorrow()) } },
    { id: 'ledger', lit: 'ledger', boxes: own('DormLedgerOpen', 'DormLedgerShut') },
    { id: 'desk', lit: 'desk', boxes: own('TgDeskLamp') },
  ]
}
/** the walls themselves, and what stands there with nothing to be done to it: what's past them isn't pointed at through them (beside the bathroom's door; between the bathroom and the bedroom; the low
 * table, the television's stand, the owner's desk) */
const WALLS: readonly { boxes: readonly Box[]; wall?: Wall }[] = [{ wall: 'back', boxes: [[0.3, 1, 0.055, 2.4, -1.45, -1.36], [1, 1.8, 1.85, 2.4, -1.45, -1.36]] }, { boxes: [[0.3, 0.4, 0.055, 2.4, -3.25, -1.45],
  [TABLE.x - 0.36, TABLE.x + 0.36, 0.055, TABLE.top, TABLE.z - 0.36, TABLE.z + 0.36], [0.06, 0.88, 0.055, 0.43, -1.35, -1.02], [-1.86, -1.24, 0.055, 0.31, 2.0, 2.24]] }]
const SHUT: THREE.Intersection[] = []
/** each of them with its shape for the pointer (three's ray goes through what's hidden): answering only while the wall it's on is there and while it's to be seen, and not through another wall */
export function pointedAt(room: Room, away: Readonly<Cuts>) {
  const walls = WALLS.map((w) => ({ wall: w.wall, m: new THREE.Mesh(boxesOf(w.boxes)) }))
  const list = spotsOf(room, away).filter((s) => s.boxes.length).map((s, k) => ({
    s, key: `${s.id}${k}`, geo: boxesOf(s.boxes),
    felt(this: THREE.Mesh, r: THREE.Raycaster, hits: THREE.Intersection[]) {
      if ((s.wall && away[s.wall]) || (s.there && !s.there()) || (s.side && Math.abs(r.ray.direction.x) < EDGE_ON)) return
      const n = hits.length
      THREE.Mesh.prototype.raycast.call(this, r, hits)
      if (hits.length === n) return
      for (const { wall, m } of walls) {
        if (wall && away[wall]) continue
        m.matrixWorld.copy(this.matrixWorld)
        SHUT.length = 0
        THREE.Mesh.prototype.raycast.call(m, r, SHUT)
        for (const w of SHUT) for (let i = hits.length - 1; i >= n; i--) if (hits[i].distance > w.distance) hits.splice(i, 1)
      }
    },
  }))
  return { list, dispose() { for (const { m } of walls) m.geometry.dispose(); for (const l of list) l.geo.dispose() } }
}

const nameOf = (id: string) => AT_HOME.nameOf?.(id) ?? id
/** tomorrow's weather, as the radio has it */
const tomorrow = () => { const c = getClock(), l = langNow(); return SKY_WORD[weatherOf(businessDay(c.day, c.minute) + 1).sky][l === 'ja' ? 1 : l === 'en' ? 2 : 0] }
/** the clock's own button on to the next day, there while it can be gone on to (the shop shut, the day done): the owner off to bed by his futon is that */
const nextDay = () => document.querySelector<HTMLButtonElement>('button.game-clock-next')
const tipOf = (s: Spot): Tip => thingTip(s.id, ROOM.t, ROOM.a, s.one?.() ?? 0, langNow(), nameOf, ROOM.a.living.filter((_, k) => AT_HOME.abed[k]), !!nextDay())

/** clicked; what it says of it, if it does */
function click(s: Spot, at: THREE.Vector3): Tip | null {
  const { t, a } = ROOM, now = performance.now()
  if (s.id.startsWith('bed')) {
    const k = +s.id.slice(3), who = a.living[k]
    if (!who) {
      const go = nextDay()
      clickSound(s.id, 'owner', at)
      if (!go) return tipOf(s)
      go.click()
      return null
    }
    // (abed for the night: left to sleep)
    if (AT_HOME.abed[k] && !a.naps?.includes(who)) return tipOf(s)
  }
  const p = press(t, s.id, a, s.one?.() ?? 0)
  clickSound(s.id, p.did, at)
  if (p.nap && p.did !== 'away') ROOM.naps.set(p.nap, p.did === 'nap' ? a.now + NAP : 0)
  if (s.id === 'lamp') ROOM.tugged = now
  // (asked the time, it strikes: whoever's having a lie-down is up at it)
  if (s.id === 'clock') { ROOM.chimed = now; for (const id of ROOM.naps.keys()) ROOM.naps.set(id, 0) }
  // (the books, and the week: who's in on each night of it, what weather there'll be, how many are likely: the office's own pages)
  if (s.id === 'ledger') ROOM.booksAt = now
  if (s.id === 'ledger' || s.id === 'calendar') { window.dispatchEvent(new CustomEvent('jgs-office', { detail: s.id === 'ledger' ? 'ledger' : 'rota' })); return null }
  if (p.hand) { washBy(AT_HOME.h, p.hand); ROOM.heard?.(p.hand, '') }
  const who = p.act ? askFor(AT_HOME.h, p.act as SoloAct, HOME_CTX, p.who) : null
  const tip = pressTip(s.id, p, t, a, who, langNow(), nameOf, tomorrow())
  // (item 2015: nobody living in, the washing's the owner's own: up to hang it out)
  return p.act === 'air' && !who && airNow(AT_HOME.h) ? { ...tip, hint: HOME_VISIT.on && HOME_VISIT.errand ? '老闆正在曬' : WASH.free ? '老闆這就上來曬' : '老闆一有空就上來曬' } : tip
}

/** where what's done, or come about by itself, is heard from */
const PLACE: Readonly<Record<Deed | Rang, ThingId>> = {
  on: 'lamp', low: 'lamp', shut: 'window', opened: 'window', mopped: 'window', boil: 'kettle', off: 'kettle', poured: 'snacks', snack: 'snacks', refill: 'snacks', door: 'fridge', doorTo: 'fridge', pudding: 'fridge',
  missed: 'fridge', cup: 'noodles', watered: 'plant', tied: 'bin', radio: 'radio', rinsed: 'sink', tapOff: 'sink', unload: 'washer', gathered: 'washer', loaded: 'washer', run: 'tub', seen: 'calendar', warmed: 'hibachi',
  own: 'own0', swept: 'vacuum', tossed: 'bin', boils: 'kettle', washed: 'washer', filled: 'tub', splash: 'window', beep: 'fridge', spins: 'washer',
}
const HEARD: RoomHeard = { gas: 0, heat: 0, boils: 0, washer: 0, dry: 0, fan: 0, stove: 0, tap: 0, bath: 0, station: 0, radio: 0, out: 0, what: 0 }
/** what's to be heard of the room's things just now, each as near as it is to the view */
function listen(world: (id: ThingId) => THREE.Vector3, boils: boolean) {
  const { t, a } = ROOM, near = (id: ThingId) => heard(world(id)).near, H = HEARD
  H.gas = t.ring ? near('kettle') : 0; H.heat = t.heat; H.boils = boils ? near('kettle') * Math.min(1, 0.4 + t.boiling * 0.5) : 0
  H.washer = a.drum && t.spin > 0 && t.spin < SPIN ? near('washer') : 0; H.dry = t.spin > SPIN * 0.8 ? 1 : 0
  H.fan = a.season === 'hot' && t.air ? near('air') : 0; H.stove = a.season === 'cold' && t.air ? near('air') : 0
  let washing = false
  for (const p of AT_HOME.h.who.values()) { const b = p.way ? null : p.beats[p.n]; if (b?.pose === 'rinse' && p.t > 0.5 && p.t < b.s - 1.3) washing = true }
  H.tap = t.tap || washing ? near('sink') : 0; H.bath = t.pour ? near('tub') : 0
  H.station = t.radio; H.radio = t.radio ? near('radio') : 0
  // (outside: in at the window open to its glass, or the balcony's door; the rain and the storm the shop's own (guestbar/entrance), let in as far)
  const open = Math.max(t.window === 2 ? 1 : 0, balconyOpen())
  FLOOR.open = open; H.out = open * near('window'); H.what = a.rain > 0.03 ? 0 : a.dark ? (a.season === 'cold' ? 0 : 1) : a.season === 'hot' ? 2 : 3
}
/** poured tea steams this long (ms) */
const TEA_MS = 16000
const V = new THREE.Vector3()

type ThingOf = (tip: () => Tip, go: () => void, alt?: () => void, lit?: LitId) => ThreeElements['mesh']

/** `thing`: one of the room's things for the pointer (DormRoom's roomThing); `away`: the walls out of the way just now (the room's own, changed in place) */
export function RoomThings({ room, thing, away }: { room: Room; thing: ThingOf; away: Readonly<Cuts> }) {
  const at = useRef<THREE.Group>(null)
  const made = useMemo(() => {
    const boxes = pointedAt(room, away), mid = new Map<ThingId, THREE.Vector3>(), now = { spot: null as Spot | null, next: 0, hear: 0 }
    const world = (id: ThingId) => { const m = mid.get(id); return at.current && m ? at.current.localToWorld(V.copy(m)) : V.set(0, 0, 0) }
    const put = (t: Tip | null) => { if (t) sayTip(t, 2600); else setTip(null) }
    const list = boxes.list.map(({ s, key, geo, felt }) => {
      const [x0, x1, y0, y1, z0, z1] = s.boxes[0]
      if (!mid.has(s.id)) mid.set(s.id, new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
      const over = thing(() => { now.spot = s; now.next = 0; return tipOf(s) }, () => put(click(s, world(s.id).clone())), s.alt && (() => { LITS.now?.press(s.lit); put(s.alt!(world(s.id).clone())) }), s.lit)
      return { key, geo, felt, over }
    })
    return { list, now, world, dispose: boxes.dispose }
  }, [room, thing, away])
  useEffect(() => () => made.dispose(), [made])
  const lit = useMemo(() => makeLit(room), [room])
  useEffect(() => { LITS.now = lit; return () => { if (LITS.now === lit) LITS.now = null; lit.dispose() } }, [lit])
  const kettle = useRef(0), tea = useRef(0), poured = useRef(-1e9)
  // (what one of them's just done is heard from where they are)
  useEffect(() => {
    const told = (what: Deed | Rang, who: string) => {
      const p = who ? AT_HOME.h.who.get(who) : null
      if (what === 'poured') poured.current = performance.now()
      deedSound(what, p && at.current ? at.current.localToWorld(V.set(p.x, 0.5, p.z)) : made.world(PLACE[what]))
    }
    ROOM.heard = told
    return () => { if (ROOM.heard === told) ROOM.heard = null; FLOOR.open = 0; hushRoom(); setTip(null) }
  }, [made])
  useFrame((_, dt) => {
    const { t } = ROOM, s = made.now.spot, pf = performance.now()
    // (its word kept to how it is while it's pointed at: the minutes left, the lamp lit by somebody else)
    if (s && pf > made.now.next) { if (LITS.now?.at() === s.lit) { made.now.next = pf + 400; setTip(tipOf(s)) } else made.now.spot = null }
    const boils = t.ring && t.heat >= 1
    // (how near each of them's heard from: a few times a second is enough, their own loudness eased)
    if (pf > made.now.hear) { made.now.hear = pf + 160; listen(made.world, boils) }
    roomHeard(HEARD)
    kettle.current += ((boils ? 1 : t.ring && t.heat > 0.7 ? 0.35 : 0) - kettle.current) * Math.min(1, dt * 2)
    const gone = (pf - poured.current) / TEA_MS
    tea.current = gone < 1 ? Math.min(1, gone * 12) * (1 - gone) : 0
  })
  return (
    <group ref={at}>
      <primitive object={lit.root} />
      {made.list.map((s) => <mesh key={s.key} name={`thing-${s.key}`} geometry={s.geo} visible={false} raycast={s.felt} {...s.over} />)}
      {/* (out of the kettle's spout; off the cups on the table) */}
      <Steam position={[-2.37, 0.7, 0.93]} width={0.2} height={0.42} layers={2} opacity={0.6} level={kettle} face />
      <Steam position={[TABLE.x + 0.04, TABLE.top + 0.06, TABLE.z]} width={0.42} height={0.3} layers={2} opacity={0.34} speed={0.05} level={tea} face />
    </group>
  )
}
