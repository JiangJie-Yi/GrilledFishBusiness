import { memo, useEffect, useMemo, useRef } from 'react'
import { NO_RAY } from '@/scene/interact/pickable'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { Koban } from '@/shops/grill/decor/Koban'
import { OwnLuckyCat } from '@/shops/grill/decor/OwnLuckyCat'
import { LuckyCat } from '@/shops/grill/decor/LuckyCat'
import { Movable } from '@/shops/grill/editor/Movable'
import { rainAmbience } from '@/shops/grill/sounds/restroomSound'
import { FLOOR } from '@/scene/props/floors'
import { FIGURES, nameOver, GENKAN, ROOM_K } from '@/shops/grill/bar'
import { ALONG } from './walking'
import { crestNorenTexture } from './decorTex'
import { ShopFront, DOOR_SPILL, SPILL_IN, SPILL_OUT, DOOR_OPEN, RAIN_NOW, doorLight, DOOR_RUN, DOOR_INV, GenkanDoor, FACADE_DROP } from './shopFront'
import { NorenModel, NOREN_REACH, NOREN_PUSH, NOREN_FOLD, NOREN_UNDER, NOREN_GOING, DOOR_GAP, norenBreeze, type ClothUniforms, NOREN_BIG, NOREN_WIDE, NOREN_CORD, LANTERN_AT, FISH_K, FishLantern } from './lanterns'
import { RoundLantern } from './roundLantern'
import { ShoeVases, CAT_STAND_Z, SHOE_CAB_Z, SHOE_CAB_X, ShoeCupboard, CAT_TOP, FELT_TOP, DOOR_CATS, CatStand, CatStandDoors } from './genkan'
import { COAT_RACK_AT, CoatRack, KASA_AT, KasaStand, RainGearWarm } from './seats'
import { DoorBambooHit, DoorBambooSway } from '@/shops/grill/decor/BarFurnish'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { DoorRain } from './doorRain'
import { RoofRain } from './roofRain'
import { GRAVEL_Y } from './fixedSizes'
import { MenuBoard } from './menuBoard'
import { WIND_NOW, WIND_W } from './windNow'
import { forceSky } from '@/game/world/weather'
import { StoneLantern, StoneLanternLight } from './stoneLantern'
import { LanternRound } from './lanternRound'
import { BinFlood, DoorCam } from './frontWatch'
/** where the door's bamboo stands (the doorway's frame: x along the front, + toward the north wall; z out to the street): its box's foot
 * on the street's ground right of the way in, under the eave, up against the building's side (item 707, the owner's 「幫我貼齊，然後有點陰影」:
 * its rim 2 mm off the facade's dark side panel); out to the street 0.30 so its culms stand in front of the door's frame, not hidden behind
 * its post (item 728, the owner's 「竹往前，不被門吃掉」) (blender/bamboo.py's AT, the same) */
// (its foot 6 mm down into the earth (item 741): it stood in the gravel there, the earth 2 mm under its foot once the gravel was gone)
// (item 1048, the owner's 「門口的青竹改回第一版本」: back to the first one (item 703), where it stood then: right of the way in, 0.09
// right of the fish lantern, under the eave (blender/bamboo.py's AT). Its upright clump can't stand where items 707 to 849 had it: between
// the building's side and the lantern's box there's 8.5 cm at the lantern's height, its leaves in the lantern; there it's clear of both)
// (item 1074, the owner's 「然後 Reset」 over the editor's panel, 門口綠竹 at X 0.334, Z 0.334 in the room's axes: 0.334 nearer the door and 0.334
// out to the street in this frame, made its place; its box under the fish lantern's door side, its culms leaning out by the lantern to the
// street and its leaves kept out of the door, the way in front of it and the lantern (item 1075, blender/bamboo.py's AT and KEEP_OUT))
const DOOR_BAMBOO_AT: [number, number, number] = [0.746, -0.466, 0.634]
const DOOR_BAMBOO_SAYS = nameOver('【門口植栽】青竹', '燒杉木箱裡的一叢青竹，迎客，也替門口擋一點街上的目光')
/** where the stone lantern stands (item 1260, the owner's 「幫我放置在紅圈這」: the gravel bed left of the way in's stone steps, between them and
 * the bed's curb out to the street): its foot 4 mm into the earth under the gravel, as the bamboo's box is, the gravel round its base; its
 * size, 1.02 tall here (the people 1.5 to 1.7), its base 0.33 square (0.45 till item 1317's 「石燈籠下盤瘦一些」), clear of the steps, the curb
 * and the building's base; a window to the street */
// (item 1316, the owner's 「然後Reset」 over the editor's panel, 石燈籠 at X -0.106, Z -0.107 in the room's axes: 0.107 nearer the steps and 0.106
// in toward the building in this frame (the door's bamboo's turn, item 1074), made its place)
// (item 1323, the owner's 「然後Reset」 again, his panel at X -0.060, Z -0.060: 0.060 nearer the steps and 0.060 in toward the building, the
// same turn)
// (item 1344, the owner's 「移動後，然後 Reset」, his panel at X -0.050, Z -0.050, the same turn: 0.050 in toward the building as he had it, but
// 0.030 nearer the steps, not his 0.050: there its base ran 1.3 to 1.5 cm into the first stone step's side and over the gravel's edge
// (tests/e2e/_lanternclip1344.mjs, outside git); here it's clear of both by 5 mm)
// (item 1499, the owner's 「然後Reset」 once more, his panel at X 0.050, Z 0.040, the same turn: 0.050 back out toward the street and 0.040
// away from the steps, as he had it)
const STONE_LANTERN_AT: [number, number, number] = [-0.943, -0.466, 0.759]
const STONE_LANTERN_K = 0.7
/** (item 1498, the owner's 「門口外可以放一個菜單」) where the menu board stands out before the door (menuBoard.tsx: 0.97 tall, 0.57 across, its
 * feet 0.46 apart front to back), and its turn: on the gravel left of the stone lantern (its feet 3 mm into it) */
const MENU_BOARD_AT: [number, number, number] = [-1.62, GRAVEL_Y, 0.915]
const MENU_BOARD_TURN = 0.35
/** (item 1686) the menu board out front in a typhoon's wind: rocked over the way it blows on its downwind feet (MENU_ROCK_FOOT out from its
 * middle along the front), its far feet lifted a little, as far as MENU_ROCK in the hardest gust (radians, 1.7 deg), rattling as it comes
 * down (MENU_RATTLE); still on any other day (its matrix left alone, so the room's merge keeps it) */
const MENU_ROCK = 0.03, MENU_RATTLE = 0.004, MENU_ROCK_FOOT = 0.22
/** (item 1007: pointed at, the fish lantern said nothing of its own, and the pointer went through it to the shrine's lamp inside the shop)
 * (item 1590: the door's paper lanterns gone; item 1621: one again, over the doorway's middle; item 1622: hung level, swaying) */
const FISH_LANTERN_SAYS = nameOver('【門口】魚燈', '紙糊的魚燈，橫掛門口的屋簷下，隨風輕擺｜開店就亮，告訴街上的人這裡是烤魚店')
/** (item 1713, the owner's 「要再加一個圓形燈籠」) the round red lantern under the fish, before the head beam: where its bracket's hook is (the
 * way in's frame; the fish's scale, FISH_K), measured from the fish's box and the beam's face (tests/e2e/_flare1712.mjs's door1713, boxes1713: the paper's back 2.3 cm before the door's lattice, its top 4.3 cm under the fish's belly) */
// (item 1648: hung on the loop at the round 焼魚 lantern's foot (lanterns.tsx's LANTERN_AT, HANG.loop under it), its caps' top where they
// were (1.595 up), 6 mm further out with that one: its paper 3 cm before the door's head rail)
const ROUND_AT: [number, number, number] = [-0.12, 1.6139, 0.561]
const ROUND_LANTERN_SAYS = nameOver('【門口】圓燈籠', '紅紙丸提灯，掛在魚燈下、門的上方，寫著居酒屋｜跟魚燈同一個開關，開店就亮、最後點餐就熄')

/**
 * The way in: a noren hanging just past the end of the bar, three panels that sway a little.
 */
// (drawn again only if the door's place or the shop's mark changes: the bar above it redraws several times a second while the shop's open, and
// the way in is a dozen pieces, each in edit mode's wrapper)
export const Entrance = memo(EntranceImpl, (a, b) => a.mark === b.mark && a.at.equals(b.at))
function EntranceImpl({ at, mark }: { at: THREE.Vector3; mark: string }) {
  // (the rain heard inside while it rains (item 623), let go with the shop)
  const rainHum = useMemo(() => rainAmbience(), [])
  useEffect(() => {
    if (import.meta.env?.DEV) Object.assign(window, { __rainHum: rainHum, __rainNow: RAIN_NOW, __windNow: WIND_NOW, __forceSky: forceSky })
    return () => rainHum.stop()
  }, [rainHum])
  // (the grill's noren reads 烤魚, the shop's trade, with a fish on it; the other shops' name their own)
  const tex = useMemo(() => crestNorenTexture(mark), [mark])
  const panels = useRef<(THREE.Mesh | null)[]>([])
  const yaw = Math.atan2(ALONG.x, ALONG.z)
  // (hung high, its rod well over a customer's head: they duck through only its hem)
  // (the doorway wide, its middle a little off the way in toward the till: the wall's close on the other side)
  // (item 1096: the front over the door let down with the room's walls, FACADE_DROP: what hangs from it with it)
  const W = 1.05, H = 2.14 - FACADE_DROP, DX = -0.12
  // (the rod and cloth hung out toward the doorway's own line, not back in the room)
  const NZ = 0.27
  // (pushed aside by whoever walks through under it, the panels they pass swung away from them and back after (item 203: it hung on, still,
  // as they went through it); which way each was pushed kept while someone's under it, set by the side they came from)
  // (item 559, the owner's 「門前的簾子，飄的不自然」: each panel swung whole, a board on a hinge, all the time in a steady sine, though it
  // hangs inside the shut door: now each swings as a pendulum of cloth (its angle `a`, how fast it's going `av`), held by whoever pushes it;
  // the door shut, the shop's still air only breathing on it; slid open, the street's air in through it leaning it in, in gusts; the cloth
  // bent and rippling by its own shader (NorenModel's: clothVertex); one walking out folds it out through the open way below the lintel (`f`,
  // `fv`), where before they went through it (it can't swing out past 0.07 for the leaves)
  // (`d0`, `s`, `lx0`: the panel's side in the door's frame and how its own x runs there, `at` the lintel's underside down it (0..1): found
  // as one starts to push it out; `sy` how much longer it's drawn than its own depth (the noren's scale): it's swung and folded in the
  // world's measure, so it keeps its length as it goes (turned in its own, it came up short, a fifth at a push))
  const cloth = useRef([0, 1, 2].map(() => ({ a: 0, av: 0, f: 0, fv: 0, d0: 0, s: 1, lx0: 0, at: 0.35, sy: 1 })))
  const side = useRef([0, 0, 0])
  const at3 = useMemo(() => new THREE.Vector3(), [])
  const doorTo = useMemo(() => new THREE.Matrix4(), [])
  // (who has it: one going through the way in (out or in along it, faster than NOREN_GOING), or one stood right under it; one only sat or
  // stood by it doesn't (the bar's end seat, 0.21 in from its line: since item 203 its guest held two panels pushed out the whole evening,
  // and turned them the wrong way as the next came in); each one's place along the way in, when, how fast they're going along it (smoothed),
  // kept from frame to frame (one gone forgotten); the figures run by the map's own forEach, its callbacks made once (item 374))
  const goers = useMemo(() => new Map<THREE.Object3D, { z: number; t: number; v: number }>(), [])
  // (item 804: each figure's place in the world worked out once a frame, as it's tracked, and each panel's frame turned about once, not for
  // each figure each panel (getWorldPosition and worldToLocal each made every object above them again, some hundreds a frame, open with a
  // crowd; the matrix turned about each time))
  const places = useMemo(() => new Map<THREE.Object3D, THREE.Vector3>(), [])
  const scan = useMemo(() => ({ m: null as THREE.Mesh | null, bb: null as THREE.Box3 | null, leaves: 0, near: 0, from: 0, now: 0, p: new THREE.Vector3(), inv: new THREE.Matrix4() }), [])
  const { track, forget, reach } = useMemo(() => ({
    track: (_r: unknown, o: THREE.Object3D) => {
      if (!o.visible) return
      let w = places.get(o)
      if (!w) places.set(o, (w = new THREE.Vector3()))
      o.getWorldPosition(w)
      const z = scan.p.copy(w).applyMatrix4(DOOR_INV).z, now = scan.now
      const g = goers.get(o)
      if (!g) { goers.set(o, { z, t: now, v: 0 }); return }
      if (now <= g.t) return
      g.v += ((z - g.z) / (now - g.t) - g.v) * Math.min(1, (now - g.t) / 0.15)
      g.z = z; g.t = now
    },
    forget: (_g: unknown, o: THREE.Object3D) => { if (!FIGURES.has(o)) { goers.delete(o); places.delete(o) } },
    // (in the panel's own frame: across it, and out in front of it or behind; how near the nearest one with it is; one out past the door's
    // leaves only through the door, as open as it is (one stood outside waiting for it to open pushed it through the shut door))
    reach: (_r: unknown, o: THREE.Object3D) => {
      const bb = scan.bb!
      if (!o.visible) return
      const w = places.get(o)
      const q = (w ? scan.p.copy(w) : o.getWorldPosition(scan.p)).applyMatrix4(scan.inv)
      if (q.x < bb.min.x - NOREN_REACH * 0.5 || q.x > bb.max.x + NOREN_REACH * 0.5) return
      if (Math.abs(q.z) > NOREN_UNDER && Math.abs(goers.get(o)?.v ?? 0) < NOREN_GOING) return
      let k = 1 - Math.min(1, Math.abs(q.z) / NOREN_REACH)
      if (q.z > scan.leaves) k *= DOOR_OPEN.k
      if (k > scan.near) { scan.near = k; scan.from = q.z }
    },
  }), [goers, scan, places])
  const menuRock = useRef<THREE.Group>(null)
  const front = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt0) => {
    const t = clock.elapsedTime
    const dt = Math.min(dt0, 0.1)
    doorLight(dt)
    // (item 1686: the wind's way in the world, the way in's frame's along the street)
    if (front.current) WIND_W.set(WIND_NOW.dir, 0, 0).transformDirection(front.current.matrixWorld)
    // (the rain heard inside (item 623): fuller with the way in's door open, a little more from up under the roof; item 1686: louder as a
    // typhoon's gust drives it against the front)
    rainHum.set(Math.min(1, RAIN_NOW.k * (1 + 0.25 * WIND_NOW.gust)), DOOR_OPEN.k, FLOOR.up ? 1 : 0)
    // (item 1686: the menu board rocked by the gusts on its downwind feet)
    const mr = menuRock.current
    if (mr && (WIND_NOW.k > 0.005 || mr.rotation.z !== 0)) {
      const g = WIND_NOW.gust, a = WIND_NOW.k > 0.005 ? MENU_ROCK * (0.15 * WIND_NOW.k + 0.85 * g * g) + MENU_RATTLE * g * Math.max(0, Math.sin(t * 23)) : 0
      const r = -WIND_NOW.dir * a, px = WIND_NOW.dir * MENU_ROCK_FOOT
      mr.rotation.z = r
      mr.position.set(MENU_BOARD_AT[0] + px * (1 - Math.cos(r)), MENU_BOARD_AT[1] - px * Math.sin(r), MENU_BOARD_AT[2])
    }
    scan.now = t
    FIGURES.forEach(track)
    goers.forEach(forget)
    // (the door's frame to the world: where its leaves stand, for each panel)
    doorTo.copy(DOOR_INV).invert()
    panels.current.forEach((m, i) => {
      if (!m) return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      const bb = m.geometry.boundingBox!
      const c = cloth.current[i]
      const u = m.userData.cloth as ClothUniforms | undefined
      // (its measures: how much longer it's drawn than its depth; where the door's leaves stand out in front of it, its own z)
      m.getWorldScale(at3); c.sy = at3.z > 1e-6 ? at3.y / at3.z : 1
      if (u) u.uSy.value = c.sy
      scan.m = m; scan.bb = bb; scan.near = 0; scan.from = 0
      scan.leaves = m.worldToLocal(at3.set(DOOR_GAP.x[1], DOOR_GAP.lintel * 0.5, DOOR_GAP.leaves).applyMatrix4(doorTo)).z
      // (worldToLocal just above brought its world matrix up to date)
      scan.inv.copy(m.matrixWorld).invert()
      FIGURES.forEach(reach)
      const near = scan.near, from = scan.from
      if (near <= 0) side.current[i] = 0
      else if (side.current[i] === 0) {
        side.current[i] = from >= 0 ? 1 : -1
        // (one coming to push it out: its sides in the door's frame, and the lintel's underside in its own)
        if (side.current[i] < 0 && u) {
          const ym = (bb.min.y + bb.max.y) / 2
          const d0 = at3.set(bb.min.x, ym, 0).applyMatrix4(m.matrixWorld).applyMatrix4(DOOR_INV).x
          const d1 = at3.set(bb.max.x, ym, 0).applyMatrix4(m.matrixWorld).applyMatrix4(DOOR_INV).x
          const s = (d1 - d0) / Math.max(1e-3, bb.max.x - bb.min.x)
          c.d0 = d0; c.lx0 = bb.min.x; c.s = Math.abs(s) < 0.1 ? 1 : s
          m.worldToLocal(at3.set((d0 + d1) / 2, DOOR_GAP.lintel, 0.3).applyMatrix4(doorTo))
          c.at = Math.min(0.9, Math.max(0.05, (u.uTop.value - at3.y) / u.uLen.value))
        }
      }
      // (the air at it: the door shut, the shop's own, a breath; slid open, the street's in through it, leaning it in (the way in's inside:
      // its hem swung back, a +), in gusts)
      const open = DOOR_OPEN.k
      const air = norenBreeze(t, i) * (0.25 + 0.75 * open)
      // (pushed the way they're going, the hem swung away from them: while their body has it (the hem on their side of where they hold it),
      // brought there quickly; let go, it swings free, a pendulum its own length (about 1.6 s a swing), back past where it hangs and back
      // again, settling in a few swings)
      const push = side.current[i] * NOREN_PUSH * near
      const held = push > 0 ? c.a < push : push < 0 ? c.a > push : false
      c.av += (held ? 70 * (push - c.a) - 9 * c.av : 16 * (0.045 * open + 0.022 * air - c.a) - 2.2 * c.av) * dt
      c.a += c.av * dt
      // (its hem kept in from the sliding door's leaves, 8 cm out past it (item 410): swung out no more than 0.07)
      if (c.a < -0.07) { c.a = -0.07; if (c.av < 0) c.av = 0 }
      if (!u) { m.rotation.x = c.a; return }
      u.uSwing.value = c.a
      // (one walking out: below the lintel, it's folded out through the open way ahead of them as they come to it (their hand and head
      // before them: begun 0.3 off, all of it 0.1 off; one only stood nearer than the push's reach doesn't), quickly; let go, it swings back
      // down and settles; where a leaf's before it (the moving one as it runs, the fixed one), it stays in, eased over 12 cm)
      const ahead = Math.min(1, Math.max(0, (near - 0.4) / 0.4))
      const out = push < 0 ? NOREN_FOLD * ahead * ahead * (3 - 2 * ahead) : 0
      const folding = out > 0 && c.f < out
      c.fv += (folding ? 110 * (out - c.f) - 13 * c.fv : -20 * c.f - 3.2 * c.fv) * dt
      c.f += c.fv * dt
      if (c.f < -0.12) { c.f = -0.12; if (c.fv < 0) c.fv = 0 }
      const o0 = Math.max(DOOR_GAP.x[0], DOOR_GAP.x[1] + DOOR_RUN.GenkanDoorN * open)
      const fx = c.lx0 + (o0 - c.d0) / c.s
      u.uFold.value = c.f
      u.uFoldAt.value = c.at
      u.uFoldX.value.set(fx, fx + 0.12 / c.s)
      // (the cloth: billowed by the air (in, with the street's), its hem trailing behind as it swings (the way it's swinging, the other way
      // bent), a ripple running down it, more in the street's air and while it moves; its hem's outward reach kept to the door's 0.07 as well)
      const L = u.uLen.value * c.sy
      u.uBend.value = Math.max(-0.05, Math.min(0.022 * air - 0.012 * open + 0.05 * c.av, 0.06, L * (0.07 + c.a)))
      u.uRip.value = 0.001 + open * (0.003 + 0.003 * Math.abs(air)) + Math.min(0.012, 0.012 * Math.abs(c.av))
      u.uTime.value = t
    })
  })
  return (
    <group ref={front} name="look-door" position={at} rotation-y={yaw}>
      {/* the shop's front over the way in: its eave, the beam and post, the band of the menu's lit boards (item 300) */}
      {/* (what hangs from it with it (item 441, the owner's 「上面燈籠跟燈座要連動」), each still its own piece: moved, the front takes them along,
          as they hang from it) */}
      <Movable id="facade" label="門面"><ShopFront />
        {/* (item 1611, the owner's 「雨水落下時，屋頂也會有滑落感，它包含的是整個前段區」: the rain running down its roof, and its tiles wet) */}
        <RoofRain />
        {/* (item 1368, the owner's 「紅色圈裝一台監視器，黃色裝一盞照明燈，照往垃圾桶的區域」: on the shop front, each its own piece, going with it as
            its lanterns do: the security camera under the eave's right end (his red circle), the floodlight on its top at its left end, the
            nearest of it to the bins, throwing the light on them (frontWatch.tsx)) */}
        <Movable id="doorcam" label="監視器"><DoorCam /></Movable>
        <Movable id="binflood" label="垃圾區照明燈"><BinFlood /></Movable>
        {/* (item 1590, the owner's 「燈籠都拿掉，除了魚燈改放中間」: the red, the grill's and the big lanterns taken away, the fish lantern moved
            from beside the north wall to the doorway's middle, where the big one hung, its eye screwed up into the eave's middle rafter (item
            1621, the owner's 「這拿掉，你誤會了」: the two item 1590 hung either side of the doorway, under little roofs of their own, taken away);
            item 1622, the owner's 「中間的魚燈籠打橫放」「它需要有飄動感」: hung level, its flank to the street, floating in the street's air,
            more in the rain (lanterns.tsx: LANTERN_AT, FISH_AT, FishLantern; game/world/fishSway). Its own piece, hanging from the front: moved, the
            front takes it along) */}
        <Movable id="fishlantern" label="魚燈"><group position={LANTERN_AT} scale={FISH_K} {...FISH_LANTERN_SAYS}><FishLantern rain={RAIN_NOW} /></group></Movable>
        {/* (item 1713, the owner's 「要再加一個圓形燈籠」: a round red paper lantern under the fish, hung from the head beam's face, lit with
            the door's line (roundLantern.tsx)) */}
        <Movable id="roundlantern" label="圓燈籠"><group position={ROUND_AT} scale={FISH_K} {...ROUND_LANTERN_SAYS}><RoundLantern /></group></Movable>
      </Movable>
      {/* the sliding door in the doorway (item 410) */}
      <Movable id="genkandoor" label="玄關拉門"><GenkanDoor /></Movable>
      {/* (the rain out in front of the eave when it rains, the eave's drips and their splashes on the gravel: item 834) */}
      <DoorRain />
      {/* (in edit mode the cats' stand, the shoe cupboard and the like can each be moved: each its own batch inside its own Movable) */}
      <Movable id="doorcats" label="門口招財貓台"><StaticBatch plain>
      {/* just inside, against the wall: a two-tier stand of dark wood, the beckoning cats on it facing those coming in */}
      <group position={[0.4, 0, CAT_STAND_Z]}>
        {/* (its back against the wall, 0.1 behind its middle: the lower tier deep, the upper shallow and narrower; and a third, the top, a
            step at the back of the upper one, for the koban (the owner's, 2026-11-12); that step deeper and shorter along the wall (the
            owner's, 2026-11-12: 'the third step thicker, its width shorter, the cats moved to either side of it'): 0.2 deep, 0.26 long, the
            two big cats either side of it); and lower, 0.14 over the upper tier where it was 0.24 (the owner's, 2026-11-14, item 96) */}
        {/* (a red felt (毛氈) laid over each step, hanging down its front, as under a festival's dolls; one model since item 736, the owner's
            「招財貓台的模型有點怪」: genkan.tsx's CatStand, blender/catstand.py) */}
        <CatStand />
      </group>
      </StaticBatch>
      {/* (the cupboard's two sliding doors in its bottom step, on their own: they slide open at a click (item 1330)) */}
      <group position={[0.4, 0, CAT_STAND_Z]}><CatStandDoors /></group>
      </Movable>
      {/* (each cat its own piece in edit mode, on the stand's frame) */}
      <group position={[0.4, 0, CAT_STAND_Z]}>
        {DOOR_CATS.map((k, i) => (
          <Movable key={i} id={`doorcat${i}`} label={`招財貓 ${i + 1}`}><StaticBatch plain>
            <group position={[k.x, k.y + FELT_TOP - 0.008, k.z]} rotation-y={-Math.PI / 2 + k.yaw}><LuckyCat kind={k.kind} height={k.h} still /></group>
          </StaticBatch></Movable>
        ))}
        {/* (a koban, the old oval gold coin, on its little stand, up on the top step (the owner's, 2026-11-12: a step more, the coin on top);
            bigger, the step lower (item 96)) */}
        <Movable id="koban" label="小判金幣"><group position={[0, CAT_TOP + FELT_TOP + 0.0005, 0]} rotation-y={-Math.PI / 2} scale={1.35}><Koban /></group></Movable>
        {/* (the shop's own lucky cat, its koban held in both paws (item 1276), in the middle of the first step between the two small ones,
            facing the way in (item 97, the owner's, 2026-11-14)) */}
        <Movable id="owncat" label="招財貓（抱金幣）"><group position={[-0.22, 0.32 + FELT_TOP, 0]} rotation-y={-Math.PI / 2} scale={1.15}
          {...nameOver('招財貓', '本店的招財貓，雙手抱著千萬兩金幣')}><OwnLuckyCat /></group></Movable>
      </group>
      {/* (the samurai helmet (兜) that sat on the lower tier between the two small cats is on its own little stand by the staff's door now
          (the owner's, 2026-11-12): DiningRoom's) */}
      {/* (the coir doormat that lay on the genkan's stone is gone (the owner's, 2026-11-17: 「紅圈地毯移除要換成地毯，做成一片就好、大片一點、日式風格」,
          item 264): one larger rush rug in its place, part of the floor's model (blender/genkanfloor.py's GenkanRug)) */}
      <Movable id="shoecab" label="鞋櫃">
      {/* the shoe cupboard (下駄箱) against the wall in the genkan (blender/shoecab.py; the owner's: low, broad, walnut, louvred doors that
          open, sunk pulls): its doors swing open at a click to its empty cubbies; a vase of a sprig on its top */}
      {/* (7 mm up: the genkan's stones are domed now (item 265), their tops 6 mm over their joints, and its foot sat into them) */}
      <group position={[SHOE_CAB_X, -GENKAN.depth + 0.007, SHOE_CAB_Z]}>
        <group rotation-y={-Math.PI / 2}><ShoeCupboard /></group>
        {/* (three vases on its top, as a genkan's flowers are set (item 297, the owner's, 2026-11-17: 「上面多幾個花瓶」): the tall cream one with
            its plum a little off the middle, a squat celadon pot with a camellia toward the bench's end, a slim indigo bud vase with narcissus
            toward the door's; each flower a picture on one card (item 257's way), facing the room as the cupboard does) */}
        <ShoeVases />
      </group>
      </Movable>
      {/* (item 623, part three: the umbrella stand out on the step before the fixed leaf, the customers' umbrellas stood in it while they're in) */}
      <Movable id="kasatate" label="傘架" ground={KASA_AT[1]}><group position={KASA_AT}><KasaStand /></group></Movable>
      {/* (item 1688, the owner's 「然後可以有穿雨衣的客人，進門口前會在玄關脫掉。」: the raincoat rack on the wall over the umbrella stand, the
          coats hung on it while their owners are in) */}
      <Movable id="coatrack" label="雨衣掛勾"><group position={COAT_RACK_AT} rotation-y={-Math.PI / 2}><CoatRack /></group></Movable>
      <RainGearWarm />
      {/* (item 703, the owner's 「這邊加上一株綠竹，要高的。」: a tall clump of green bamboo in a charred-cedar box out on the street's ground right
          of the way in, under the eave, beside the fish lantern (blender/bamboo.py, its branches and leaves kept clear of the lantern and the
          eave as measured there); only to look at: named when pointed at) */}
      <Movable id="doorbamboo" label="門口綠竹" ground={DOOR_BAMBOO_AT[1]}>
        {/* (item 1044, the owner's 「門口的青竹也會隨風飄盪」: swaying in the street's air with the noren, its own merged meshes' points moved
            each frame: not in a still batch) */}
        {/* (item 1096: ROOM_K the size from its box's foot, under the eave let down with the room's walls: it stood up through it) */}
        <group position={DOOR_BAMBOO_AT} scale={ROOM_K}><DoorBambooSway /></group>
        {/* (and its soft shadow on the ground round its foot (item 707): the box and the clump over it standing on the street, not floating;
            item 1548: on the gravel's top now, the bed laid on past it, as the stone lantern's (at its foot it lay under the gravel)) */}
        <group position={[DOOR_BAMBOO_AT[0], GRAVEL_Y, DOOR_BAMBOO_AT[2]]} scale={ROOM_K}><BlobShadow r={0.27} /></group>
        <group position={DOOR_BAMBOO_AT} scale={ROOM_K}><DoorBambooHit {...DOOR_BAMBOO_SAYS} /></group>
      </Movable>
      {/* (item 1260: the stone lantern on the gravel left of the steps (stoneLantern.tsx), its paper lit by the candle the owner lights in it
          (item 1365); a soft shadow on the gravel round its foot, as the bamboo's) */}
      <Movable id="stonelantern" label="石燈籠" ground={STONE_LANTERN_AT[1]}>
        <group position={STONE_LANTERN_AT} scale={STONE_LANTERN_K}><StoneLantern /></group>
        {/* (item 1317: as wide round as its base's corners are, its base drawn in) */}
        <group position={[STONE_LANTERN_AT[0], GRAVEL_Y, STONE_LANTERN_AT[2]]}><BlobShadow r={0.23} /></group>
      </Movable>
      {/* (item 1498: the menu board out before the door, the menu chalked on it (menuBoard.tsx); a soft shadow on the ground under it, as the
          stone lantern's) */}
      <Movable id="menuboard" label="門口菜單看板" ground={MENU_BOARD_AT[1]}>
        <group ref={menuRock} position={MENU_BOARD_AT}><group rotation-y={MENU_BOARD_TURN}><MenuBoard /></group></group>
        <group position={MENU_BOARD_AT}><BlobShadow r={0.3} /></group>
      </Movable>
      {/* (item 1401: its light on the gravel, the steps and the building's foot round it, flickering with its candle) */}
      <StoneLanternLight />
      {/* (item 1365: the owner out to it each evening to light its candle, in the way in's frame: his figure walked out and back) */}
      <LanternRound />
      <group position-x={DX}>
      {/* (the street's light out through the doorway, facing in only; and the day spilling in on the genkan's stones (item 306)) */}
      {/* (past the door, nothing: the street that stood out there (items 360, 386) taken away, item 397 (the owner's 「戶外景拿掉好了」): from out
          round the shop its power pole stood up out of the night past the restrooms (item 396, 「這是甚麼? 2F嗎?」)) */}
      {/* (from as far in as it was out to the sill's outer edge, under the leaves (item 448): SPILL_IN, SPILL_OUT past the noren's line) */}
      <mesh position={[0, -GENKAN.depth + 0.012, NZ + (SPILL_OUT - SPILL_IN) / 2]} rotation-x={-Math.PI / 2} material={DOOR_SPILL} renderOrder={2} raycast={NO_RAY}><planeGeometry args={[W * 0.95, SPILL_OUT + SPILL_IN]} /></mesh>
      {/* the noren: three panels side by side, hung from a bamboo rod under the lintel, the rod by a cord at each end from the beam above */}
      <Movable id="noren" label="門簾" blocks>
        {/* (fades when it stands between the camera and what's looked at, as the other hangings do: see OccluderFade) */}
        <group userData={{ fadeOccluder: true }}>
          {/* (the pole laid on the lintel's brackets, no cords; the cloth longer than it was, as wide as the doorway so it stays clear of the walls) */}
          <group position-y={NOREN_CORD}>
          <group position={[0, H - 0.05, NZ]} scale={[NOREN_WIDE, NOREN_BIG * 1.05 * ROOM_K, 1]}><NorenModel tex={tex} panels={panels} pole="wood" /></group>
          </group>
        </group>
      </Movable>
      </group>
    </group>
  )
}
