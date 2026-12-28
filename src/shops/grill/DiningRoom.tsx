import { BambooHit, BambooModel } from '@/shops/grill/decor/BarFurnish'
import { memo, Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { RegionAtlas } from '@/scene/render/RegionAtlas'
import { ALONG, GENKAN, roomEnd, doorOf, fridgesOf, farOf, storeOf, STORE, FRIDGE, WC_W, WC_ROOM, WALL_OUT, lampsAlong, lampLightsAlong, RICE_MAT, type Counter } from './bar'
import { EditBlock, Movable } from '@/shops/grill/editor/Movable'
import { CatClock } from '@/shops/grill/decor/CatClock'
import { DigiClock } from '@/shops/grill/decor/DigiClock'
import { SIGNS_REACH } from '@/shops/grill/decor/wallPhotos'
import { Kabuto } from '@/shops/grill/decor/Kabuto'
import { WP, NORMAL, WALL_H, WALL_T, BASE_DEPTH, WAINSCOT, SEIGAIHA_TILE, SEIGAIHA, FRIEZE_H, Box, WC_H, WallPiece, ROOM_K } from './dining/base'
import { type ArtKey, ART_ZH, PRINTS, SCROLLS, Framed, KOI_SAYS, BIJIN_SAYS, BAMBOO_SAYS, Scroll } from './dining/art'
import { Sudare, RoundShoji, ROUND_AT, WindowDust, RoundWindow } from './dining/roundWindow'
import { MenuTags } from './dining/menuTags'
import { SpecialStrip, STRIP_H } from './dining/specialStrip'
import { WallFan } from './decor/wallFan'
import { WallSigns } from './dining/wallSigns'
import { ToiletPanel, ToiletHit, ToiletDoor, WC_T, WC_PLAQUE_W, WING_PLASTER } from './dining/wc'
import { ElecMeter, METER_K } from '@/shops/grill/decor/meters'
import { GasMeter } from '@/shops/grill/decor/gasMeter'
import { LooseCups } from '@/shops/grill/decor/looseCups'
import { WaterDispenser, CUP_SCALE, DISP_BACK, DISP_MID, DISP_SHIFT, DISP_TOP } from '@/shops/grill/decor/waterDispenser'
import { ServedCups } from '@/shops/grill/decor/servedCups'
import { CupBin, CupTube } from '@/shops/grill/decor/cupTube'
import { STORE_POST, STORE_OPEN_TOP, STORE_ROD_TOP, StoreRoom } from './dining/storeRoom'
import { CornerSupplies } from './dining/supplies'
import { STAFF_W, KSTAND_H, KSTAND_OFF, KSTAND_ALONG, OUTING_T, OUTING_ALONG, OutingPhoto, KabutoStandModel, StaffDoor } from './dining/staffDoor'
import { KamiCopy } from './dining/shrine'
import { Pendant } from './dining/pendant'
import { ALTAR_SCALE, ALTAR_D, ALTAR_Y, AltarTable, Altar } from './dining/altar'
import { SakeStack, WillowModel, LAMP_DROP } from './dining/props'
import { DrinkCartons, SakeHit, StockHit } from './dining/crates'
import { WallSpeaker } from './dining/speaker'
import { ExitSign } from './dining/exitSign'
import { GENKAN_SWITCH, SWITCH_STEP, WC_POST_FACE, LightSwitch, DoubleSwitch } from './dining/switches'
import { RiceSacks } from './dining/riceSacks'
import { RiceBin } from './dining/riceBin'
import { RICE_SPOTS } from './dining/riceSpots'
import { DoorTv } from './dining/doorTv'

/** (item 1126) the dark rail's foot under the frieze, in ROOM_K's measure (the wall's 2.3 less the beam's 0.1, the frieze, and the rail's
 * 0.01 down from its foot and half its 2.5 cm): what the round window, the cat clock and the scrolls hang under */
const RAIL_FOOT = 2.3 - 0.11 - 0.0125 - FRIEZE_H
/** (item 1884) the wall fan's hub, how high (the wall's units), and where along the wall: the middle of the owner's red ring, half over the frieze. Its
 * plate's on the plaster under the rail; its cage stands out before the frieze, clear of it, of the rail (2.5 cm out) and the beam (7), its foot at 1.35: the
 * heads of those sat on the bench under it come to 1.26 to 1.34 (hung wholly under the frieze, its foot at 1.10, it was in the first one's head). (Item 1922,
 * the owner's 「電風扇x調成0.35後，再Reset一次」: 0.35 further along the wall, its cords down between the heads of two sat side by side) */
const FAN_Y = 1.515, FAN_Z = 1.432
/** (item 1120, the owner's 「牆上的海浪紋高度可以再往下推一些…黑貓時鐘比例稍微大一點點」) the frieze down to 1.40 over the floor (FRIEZE_H): the round
 * window (its blind's top 1.445) and the cat clock (its ears' 1.42) hung lower to stay under it (in ROOM_K's measure: 1.4 and 1.62 they
 * were), their tops 1 cm under the rail's foot (1.383; 2 cm in the room's own measure, the bar's being half of it); the clock a little
 * bigger. (Item 1126, the owner's 「圓窗稍微上去一些」: the frieze's foot up again, they go up with the rail, the same 1 cm under it: hung
 * from RAIL_FOOT by what they were under it in 1120, 1.305 and 1.53 then.) (Item 1130, the owner's 「上排恢復到原本的兩層」: the frieze its two
 * rows again, the rail's foot back where it was before 1120; they hang where they did then, 1.4 and 1.62, the blind's top 3.8 cm under the
 * rail and the clock's ears 4.3 cm, the clock still the tenth bigger the owner asked for: the round window 1.4 cm over where 1126 had it) */
const ROUND_Y = RAIL_FOOT - 0.5775, CLOCK_Y = RAIL_FOOT - 0.3575, CLOCK_GROW = 1.1
/** (item 1909) the digital clock right of the cat: its middle, down from the rail's foot and along from the round window's, in ROOM_K's measure */
const DIGI_Y = RAIL_FOOT - 0.165, DIGI_ALONG = 1.11
/** (item 2032) the day's special's strip under it, a hand's breadth down: its middle */
const STRIP_Y = DIGI_Y - 0.153 - STRIP_H / 2
/** (item 1120) the scrolls hung from the rail as they were (their cord's top 3 mm up behind its foot: 1.42 in ROOM_K's measure they hung,
 * their foot 6 cm over the wainscot's rail), and a little smaller to go between it and that rail (2 cm over it). (Item 1126: up with the
 * rail, 1.332 in 1120; as big, with more room under them now.) (Item 1130: the rail back where it was before 1120, their foot 6 cm over the
 * wainscot's rail again at their full size, as they were then: hung from the rail by their own height) */
const SCROLL_K = 1, SCROLL_Y = RAIL_FOOT - 0.5575 * SCROLL_K
/** (item 1792) the paper cups' tube by the water dispenser: along the wall from the dispenser's middle (its metres: to its right, where it was
 * first; on its left now, over the bin, by the owner's 「紙杯架位移」 (item 1808): edit.ts's BASES) and its frame's foot over the floor (the
 * tube's foot, 0.75, over the wainscot's rail, 0.64; its cups' rims a customer's reach up); the bin for the cups to the dispenser's left,
 * along and its middle out from the wall (its metres: clear of the dispenser's side, 0.165 in front, 0.12 to its left) */
const CUP_TUBE_X = 0.625, CUP_TUBE_Y = 0.74, CUP_BIN_X = -0.3, CUP_BIN_Z = 0.065 + 0.233 + 0.132
/** the openings behind the fridges in the stock room's wall, each [from, to, its top] along the wall (two fridges side by side one opening,
 * item 554, the owner's 「中間這塊拿掉」: the 2 cm of wall left between them went with the post) */
const fridgeOpenings = (fridges: [number, number][]) => [...fridges].sort((p, q) => p[0] - q[0]).reduce<number[][]>((acc, [a, b]) => {
  const last = acc[acc.length - 1]
  if (last && a - last[1] < STORE_POST) last[1] = Math.max(last[1], b)
  else acc.push([a, b, FRIDGE.H + 0.012])
  return acc
}, [])
/**
 * One counter's stretch of the room: the wall behind its aisle (from/to along it, in the counter's own frame), and
 * pendant lamps over it.
 */
function DiningWallImpl({ c, from, to, far, lampId, lampName, top, door, altar = false, clear = [], corner = false, hang = [], staffDoor, store, genkanDrop }: { c: Counter; from: number; to: number; far: number
  /** (the first counter's wall, along the genkan's side) how far the genkan's stone lies under the room's floor: its wainscot carried on
   * down to it along the genkan (item 539, the owner's 「這塊拿掉」: a low curb of stone stood there under the wall, seen from the street
   * as a course of thin stones under the shoe cupboard; gone, the wall's foot stood over a slot) */
  genkanDrop?: number
  /** the stock room behind it (items 430, 431): its doorway (the clear opening along it), its two ends along it, how deep it is behind the
   * wall's face, and the fridges set into the wall (each its stretch along it) */
  store?: { door: [number, number]; room: [number, number]; deep: number; fridges: [number, number][]; backDoor?: number }
  /** prints hung here as well, where asked (along it) */
  hang?: { z: number; print: ArtKey }[]
  /** a staff-only door here (its middle, along it): nothing hung over it */
  staffDoor?: number
  /** the first of the room's two walls, whose start is the corner they meet in: its thickness runs on to close the corner, to where the other
   * wall's face truly is (along it) if given (its start, a hair beyond, is where its pictures and lamps are laid out from) */
  corner?: boolean | number
  /** stretches of it (along it) where something stands against it: nothing hung there, no post */
  clear?: [number, number][]
  /** its shelf an altar instead (by the door), and the omiki (御神酒) offered at it: when it was poured, and offering it again */
  altar?: boolean | { pouredAt: number | null; onPour: () => void; onLight?: () => void }
  /** its pendant lamps' edit ids (this, then their number) and their name in the list (each counter's its own) */
  lampId: string
  lampName: string
  /** the bar top's height, where the lamps' light falls */
  top: number
  /** where along it the sliding door to the toilet is, if it has one */
  door?: number
  }) {
  const yaw = Math.atan2(c.along.x, c.along.z)
  const meetAt = typeof corner === 'number' ? corner : from
  const l = to - from
  const mid = (from + to) / 2
  // the wall's stretches: whole, or with the toilets' doorways left open (as high as their frames' lintel)
  const spans = useMemo(() => {
    let out: number[][]
    if (door === undefined) out = [[from, to, 0]]
    else {
      const g0 = door - WC_W - 0.12, g1 = door + WC_W + 0.12
      out = [[from, g0, 0], [door - 0.06, door + 0.06, 0], [g1, to, 0], [g0, g1, WC_H + 0.07 * ROOM_K]]
    }
    if (!store) return out
    // (the stock room's doorway, its frame's posts in it, and an opening behind each fridge, the fridge standing in front of it (items 430,
    // 431: it's filled through it from the stock room; it stood in it a while, item 515): through it, the wall over each from its top up)
    const fr = fridgeOpenings(store.fridges)
    // (item 1053: the doorway open up to the frieze's foot, the wall over it from there)
    const holes = [[store.door[0] - STORE_POST, store.door[1] + STORE_POST, STORE_OPEN_TOP], ...fr]
    for (const [a, b, top] of holes) {
      out = out.flatMap(([z0, z1, y0]) => (y0 !== 0 || z1 <= a || z0 >= b ? [[z0, z1, y0]] : [[z0, a, 0], [b, z1, 0]].filter(([p, q]) => q - p > 0.001)))
      out.push([a, b, top])
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, door, store?.door[0], store?.door[1], store?.fridges.map((f) => f.join()).join()])
  // (the dark rail under the frieze, along the wall but over the stock room's doorway (item 1053). Item 1120 broke it short of the toilets'
  // doors' frames and the staff's door's, the band's foot under their heads (WC_H + 0.07 high) then; item 1126: its foot on their heads, it
  // runs on over them again, as it did before 1120. Item 1130: up again where it was before 1120 (1.483 to 1.502 over the floor), over the
  // doors' heads, but across the lower part of the toilets' plaques over them (1.455 to 1.635, their faces 2.5 mm behind its front: it went
  // through them before 1120): stopped 1.5 mm short of each one's sides, so it's seen to run on behind it)
  // (item 1301, the owner's 「這邊的梁要對齊，也要有深色那一塊木條」, a red box along the stock room's wall under its frieze from over the staff's
  // door past the fridges: from the shop the doorway's dark head showed over the noren's rod (4 cm lower since item 1235) as a dark strip
  // 4.3 cm high under the frieze, and the rail beside it only 1.9: on that wall the rail's foot the rod's top (STORE_ROD_TOP), the strip
  // its height the whole way, and on over the doorway again, its face's, the rod just under it (the noren hung in the doorway as item 1053
  // has it); broken behind the fridges instead, where it ran through them (and the black strip between two), out of sight)
  const railRuns = useMemo(() => {
    const cuts: number[][] = []
    if (store) for (const [a, b] of fridgeOpenings(store.fridges)) cuts.push([a, b])
    if (door !== undefined) for (const k of [-1, 1]) {
      const at = door + k * (WC_W / 2 + 0.06)
      cuts.push([at - WC_PLAQUE_W / 2 - 0.0015, at + WC_PLAQUE_W / 2 + 0.0015])
    }
    let runs = [[mid - l / 2, mid + l / 2]]
    for (const [c0, c1] of cuts) runs = runs.flatMap(([p, q]) => (q <= c0 || p >= c1 ? [[p, q]] : [[p, Math.min(q, c0)], [Math.max(p, c1), q]]))
    return runs.filter(([p, q]) => q - p > 0.001)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mid, l, store?.fridges.map((f) => f.join()).join(), door, staffDoor])
  /** the rail's foot and top: 2.5 cm high (ROOM_K's), its top 2 mm over the frieze's foot; on the stock room's wall its foot down to the rod's
   * top over the doorway (item 1301) */
  const railY = [store ? STORE_ROD_TOP : WALL_H - (0.11 + 0.0125 + FRIEZE_H) * ROOM_K, WALL_H - (0.11 - 0.0125 + FRIEZE_H) * ROOM_K]
  // (pictures along the wall, a print then a scroll in turn, about a metre apart, leaving the shelf's stretch clear)
  // (the shelf in the far third of the wall, or the near one if the door's in the far one)
  const shelfZ0 = door !== undefined && Math.abs(door - (mid + l * 0.3)) < 1.3 ? mid - l * 0.3 : mid + l * 0.3
  // (moved along the wall away from the toilets' door, the owner's wish: more room round it; on the back wall only a little toward the way
  // in, the lucky cats and the shoe cupboard under it moved along with it, clear of the door)
  const shelfZ = shelfZ0 + (door !== undefined ? Math.sign(shelfZ0 - door) || 1 : 1) * (door !== undefined ? 0.35 : 0.05)
  // (the wall with the toilets has the fridge and the doors' sliding along it: no shelf there)
  const shelf = door === undefined
  const isClear = (z: number, pad: number) => clear.every(([a, b]) => z < a - pad || z > b + pad)
  const art = useMemo(() => {
    // (in the bays between the posts, spaced evenly in each, never over a post or the shelf)
    const posts = [from, mid - l / 6, mid + l / 6, to]
    const start = Math.round(c.length * 3)
    const spots: number[] = []
    for (let b = 0; b < 3; b++) {
      const w = posts[b + 1] - posts[b]
      const n = Math.max(0, Math.floor(w / 0.95))
      for (let i = 0; i < n; i++) spots.push(posts[b] + (w / n) * (i + 0.5))
    }
    // (item 1112: and with the shrine on it, its end by the door, where the signed pieces are (WallSigns, ROOM_K the size from that end),
    // as clear as the shelf's stretch is: item 1096 drew the shrine ROOM_K the size, its stretch narrower, a place by it came free and the
    // wave print hung over the signed photographs and boards (the owner's 「玄關的簽名刊版調整一下」); no other place moved, it was the last)
    const kept = spots.filter((z) => (!shelf || Math.abs(z - shelfZ) > 0.85 * ALTAR_SCALE) && isClear(z, 0.3) && (door === undefined || Math.abs(z - door) > 0.95)
      && (door === undefined || Math.abs(z - door) > WC_W * 2 + 0.3) && (!altar || z < to - SIGNS_REACH * ROOM_K - 0.3))
    // (and on the back wall a second round window: the place nearest its spot)
    // (item 1678: its spot where it was laid out along the wall, the counter slid off it with the kitchen)
    const roundAt = ROUND_AT + (c.slid ?? 0)
    const extra = shelf && kept.length ? kept.reduce((m, z) => (Math.abs(z - roundAt) < Math.abs(m - roundAt) ? z : m), kept[0]) : null
    return kept
      .map((z, k) => ({ z, scroll: k % 2 ? SCROLLS[(start + k) % SCROLLS.length] : undefined, print: PRINTS[(start + k) % PRINTS.length],
        // (on the back wall, the plum scroll's place is a round window let into the plaster instead)
        round: (shelf && k % 2 === 1 && SCROLLS[(start + k) % SCROLLS.length] === 'plum') || z === extra,
        // (bare where a banner hung (every third place, but by the drinks fridges) and a big signboard (every fifth, between): they were taken
        // down (the owner's), their places still counted so the rest keep theirs)
        bare: z !== extra && ((k % 3 === 2 && isClear(z, 0.9)) || (k % 5 === 3 && k % 3 !== 2)) }))
      // (nothing where the staff's door is: taken out after the rest are given theirs, so they keep what they were)
      .filter((a) => staffDoor === undefined || Math.abs(a.z - staffDoor) > STAFF_W / 2 + 0.3)
      .concat(hang.map((h) => ({ z: h.z, scroll: undefined, print: h.print, round: false, bare: false })))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l, from, to, mid, shelfZ, c.length, door, shelf, clear, staffDoor, !!altar, hang.map((h) => `${h.z}${h.print}`).join()])
  // (the menu's tags' stretch of wall (item 293): from past the round window's frame to short of the shrine's shelf)
  const tagSpan = useMemo(() => {
    const r = art.find((a) => a.round)
    if (!r) return null
    // (from 0.635 past the round window: the cat clock (item 477) hangs at 0.68, its right edge at 0.926 (tests/e2e/_wall471.mjs), and a
    // full first row of tags, centred on the stretch, came to 1.4 cm of it; now 4 cm)
    // (item 1096: the window, the clock and the shrine all ROOM_K the size, these as much nearer them)
    const a = r.z + 0.635 * ROOM_K, b = shelfZ - 0.61 * ROOM_K
    return b - a > 0.4 ? ([Math.min(a, b), Math.max(a, b)] as [number, number]) : null
  }, [art, shelfZ])
  // (the pictures just past the staff's door hung a little further along, clear of its frame (the owner's: the scroll there was right up
  // against it); each one's piece keeps its name, so where it's been moved by hand still holds)
  const nudgeArt = (z: number) => (staffDoor !== undefined && z > staffDoor && z - staffDoor < 1.6 ? 0.42 : 0)
  // (item 1717, the owner's 「這邊放一個飲水機」「要給客人裝水及喝水的地方」, circled on the floor under the koi print: the water dispenser
  // there, against the wall between the drinks fridges and the men's room's doorway; it and what was its cups' stand together under the print's
  // middle (the stand on its right, DISP_MID of its metres off its middle), its top 22 under the print)
  const koiZ = hang.find((h) => h.print === 'koi')?.z
  const dispZ = koiZ === undefined ? undefined : koiZ + nudgeArt(koiZ) - DISP_MID * CUP_SCALE
  // (item 1777: a 20 L bottle on the dispenser now, upturned, its foot DISP_TOP up, 7 above where the print's frame came down to: that print
  // alone hung higher, its middle halfway between the bottle's top and the frieze's foot (5 clear of each), as a shop re-hangs the picture
  // over a water dispenser; the dispenser stays where the owner put it, the other pictures along the wall as they were)
  const koiY = (DISP_TOP + WALL_H - (0.1 + FRIEZE_H) * ROOM_K) / 2 / ROOM_K
  const artY = (a: { z: number; round: boolean; scroll?: string }) => (a.round ? ROUND_Y : a.scroll ? SCROLL_Y : a.z === koiZ ? koiY : 1.5)
  // (item 1715, the owner's 「電表才對」, circled on the middle of the plaster of the women's room's wing outside (its end's wall made out to
  // the shop's other wall's outer face, item 747): the electricity meter there, 3 mm off the face, its conduit up past the wing's cap)
  const wcMid = door === undefined ? 0 : door + WC_W / 2 + 0.06
  const elecAt: [number, number, number] | null = door !== undefined && Math.abs(wcMid + WC_W / 2 + WC_ROOM.E + WC_T - to) < 0.03
    ? [(WING_PLASTER.x[0] + WING_PLASTER.x[1]) / 2, (WING_PLASTER.y[0] + WING_PLASTER.y[1]) / 2, to + WALL_OUT + 0.004] : null
  // (the supplies' place (item 852, the owner's 「移到倉庫去」, its picture the stack by the drinks fridges): in the stock room behind this
  // wall, at 0.86 of its size, on the room's mortar (its top 6.5 mm up). In the near corner across from the doorway till item 1820, the
  // owner's 「箱子與籃子分開放」: beside the drinks' cartons now, the cardboard together, its front, its labels, toward the doorway (0.28 along
  // the wall, 0.38 out from it, its side 1.6 cm off the back wall); where it was, the water bottles' rack on the floor. Item 1976: the back door
  // in the wall before the cartons, the two lots changed places: the cartons, the wide one, from the door on, these by the far corner)
  const supplies = useMemo(() => {
    if (!store) return null
    const k = 0.86
    return { k, x: store.deep - 0.016 - 0.222 * k, z: store.room[1] - 0.335 }
  }, [store])
  const frieze = useMemo(() => {
    if (!SEIGAIHA) return null
    const t = SEIGAIHA.clone()
    // (item 1096: the band ROOM_K as high, its waves as much narrower, round still; item 1120: FRIEZE_H high, its waves as they were, more
    // rows of them down the band (its picture repeats down it), its top as it was under the beam)
    const rows = FRIEZE_H / 0.2
    t.repeat.set(l / (SEIGAIHA_TILE * ROOM_K), rows)
    t.offset.y = 1 - rows
    // (down the band as many times as it's the picture's rows high (item 1120; once down it before, no wrapping at its top and foot))
    t.wrapT = THREE.RepeatWrapping
    t.needsUpdate = true
    return t
  }, [l])
  // (the wall and all on it are hidden while the camera is round behind it)
  const wall = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    const w = wall.current
    if (!w) return
    w.getWorldPosition(WP)
    const facing = NORMAL.set(-1, 0, 0).transformDirection(w.matrixWorld)
    w.visible = camera.position.clone().sub(WP).dot(facing) > 0
  })
  return (
    <group position={c.at} rotation-y={yaw}>
      {/* (local x is away from the cook: the wall stands at the floor's far edge, facing back toward the bar) */}
      <group ref={wall} position-x={-far} name="room-wall" userData={{ from, to, shelf, hideRoot: true }}>
        {/* (the wall stands in edit mode's way: a press on it doesn't go on through to what's behind it, the toilets', the lanterns
            out at the door (scene/pickable's blocksEdit); the pieces on it are still their own) */}
        <EditBlock>
        {/* (all of it standing still: drawn merged, a few meshes for the whole wall) */}
        {/* (its pictures, the plaster's, the wainscot's boards' and the frieze's, on one atlas (items 574, 850, the owner's region 牆面): one
            draw where they were three; the two made again together) */}
        <group key={`${from}|${to}|${door}|${!!altar}|${spans.length}`}>
        <StaticBatch plain>
        {/* the plaster over the wainscot, open where the toilets' doors are (a strip between them, and over them) */}
        {/* (the wall's thickness: a slab behind it, the base's dark wood, full height, over the toilets' doorways only above them) */}
        {/* (down through the base's own thickness too, which stops at the room's outline, short of the wall's) */}
        {spans.map(([z0, z1, y0]) => {
          const lo = y0 > 0 ? y0 : -BASE_DEPTH
          const z0e = corner !== false && z0 === from ? meetAt - WALL_T - 0.012 : z0
          return (
            <mesh key={`t${z0}|${y0}`} position={[WALL_T / 2 + 0.012, (lo + WALL_H) / 2, (z0e + z1) / 2]}>
              <boxGeometry args={[WALL_T, WALL_H - lo, z1 - z0e]} /><meshToonMaterial color="#3d2414" />
            </mesh>
          )
        })}
        {/* (at the corner, the sliver between this wall's face and its slab where the other wall's slab ends: filled, so the two walls' tops
            meet without a slot) */}
        {corner !== false && (
          <mesh position={[0.006, (WALL_H - BASE_DEPTH) / 2, meetAt - 0.012 - WALL_T / 2]}>
            <boxGeometry args={[0.014, WALL_H + BASE_DEPTH, WALL_T + 0.002]} /><meshToonMaterial color="#3d2414" />
          </mesh>
        )}
        {spans.map(([z0, z1, y0]) => (
          <group key={`${z0}|${y0}`}>
            <WallPiece z0={z0} z1={z1} y0={Math.max(WAINSCOT, y0)} y1={WALL_H} plaster />
            {y0 < WAINSCOT && <WallPiece z0={z0} z1={z1} y0={0} y1={WAINSCOT} />}
          </group>
        ))}
        {/* (along the genkan, its boards on down to the genkan's stone, under the room's floor's line (item 539); hidden with the wall seen
            from outside, as the rest of it) */}
        {genkanDrop !== undefined && spans.filter(([z0, z1, y0]) => y0 === 0 && z1 > roomEnd(c) + GENKAN.along[0] && z0 < roomEnd(c) + GENKAN.along[1])
          .map(([z0, z1]) => {
            const a = Math.max(z0, roomEnd(c) + GENKAN.along[0]), b = Math.min(z1, roomEnd(c) + GENKAN.along[1])
            return <WallPiece key={`genkan${a}`} z0={a} z1={b} y0={-genkanDrop} y1={0} />
          })}
        {/* the rail over the wainscot and the beam along the top */}
        {/* (the rail broken where the toilets' doorways are) */}
        {/* (run right up to the doorways' frames (the owner's: these two sides weren't filled, the rail stopped short of the frames and the
            plaster showed between), and not across the little strip between the two doors) */}
        {spans.filter(([a, b, y0]) => y0 < WAINSCOT && b - a > 0.3).flatMap(([z0, z1]) => {
          const a = door !== undefined && z0 !== from ? z0 + 0.001 : z0, b = door !== undefined && z1 !== to ? z1 - 0.001 : z1
          // (and broken at the staff's door, short of its frame either side)
          const cut = staffDoor === undefined ? null : [staffDoor - STAFF_W / 2 - 0.07, staffDoor + STAFF_W / 2 + 0.07]
          const runs = cut && cut[0] < b && cut[1] > a ? [[a, cut[0]], [cut[1], b]].filter(([p, q]) => q - p > 0.02) : [[a, b]]
          return runs.map(([p, q]) => <Box key={`${z0}|${p}`} size={[0.05, 0.05 * ROOM_K, q - p]} color="#3a2416" position={[-0.02, WAINSCOT, (p + q) / 2]} />)
        })}
        <Box size={[0.08, 0.1 * ROOM_K, l]} color="#3a2416" position={[-0.03, WALL_H - 0.05 * ROOM_K, mid]} />
        {/* (the wall with the toilets: its own skirting along its foot, as the floor's edging was there (item 436, the owner's 「這條線拿掉」): the
            floor runs on out behind it now (item 423), and the edging left along the room's back edge was a dark line across the floor seen
            from behind, the wall hidden; here it hides with the wall. Where it lay: 2.56 cm out from the face, 2 cm high, its back in the face) */}
        {door !== undefined && spans.filter(([, , y0]) => y0 === 0).map(([z0, z1]) => (
          <Box key={`sk${z0}`} size={[0.0316, 0.02 * ROOM_K, z1 - z0]} color="#3a2416" position={[-0.0098, 0.01 * ROOM_K, (z0 + z1) / 2]} />
        ))}
        {/* (no upright posts along it) */}
        {/* a frieze of seigaiha waves under the beam, and the pictures hung along the plaster */}
        <mesh position={[-0.004, WALL_H - (0.1 + FRIEZE_H / 2) * ROOM_K, mid]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[l, FRIEZE_H * ROOM_K]} />
          <meshToonMaterial color="#ffffff" map={frieze} />
        </mesh>
        {/* (item 1053, the owner's 「紅框區那一塊挖掉」: not over the stock room's doorway, open up to the frieze there; item 1301: on over it
            again, down to the noren's rod there and along that wall) */}
        {railRuns.map(([a, b]) => <Box key={a} size={[0.03, railY[1] - railY[0], b - a]} color="#3a2416" position={[-0.01, (railY[0] + railY[1]) / 2, (a + b) / 2]} />)}
        </StaticBatch>
        <RegionAtlas name="wall" />
        </group>
        {/* (everything below is its own piece in a batch of its own, so each can be moved by hand when the shop's shut: key G) */}
        {art.filter((a) => !a.bare).map((a) => (
          <Movable key={a.z} id={`art${(from - (c.slid ?? 0)).toFixed(1)}_${(a.z - (c.slid ?? 0)).toFixed(2)}`} label={a.round ? '圓窗' : `${a.scroll ? '掛軸' : '畫'}（${ART_ZH[a.scroll ?? a.print]}）`}><StaticBatch plain>
            {/* (item 1096: hung ROOM_K as high, and as much the size: at the people's eyes, as tall to them as they were made) */}
            <group position={[0, artY(a) * ROOM_K, a.z + nudgeArt(a.z)]} scale={ROOM_K * (a.scroll ? SCROLL_K : 1)}>
              {a.round ? <RoundWindow /> : a.scroll ? <Scroll art={a.scroll} /> : <Framed art={a.print} />}
            </group>
          </StaticBatch>
          {/* (the moon's dust in its shaft by night, outside the batch: it drifts, and a batch's pieces stand still) */}
          {a.round && <group position={[0, ROUND_Y * ROOM_K, a.z + nudgeArt(a.z)]} scale={ROOM_K}><WindowDust /><RoundShoji /><Suspense fallback={null}><Sudare /></Suspense></group>}
          {/* (the beauty with her shamisen: only to look at (the owner's), named when pointed at, the cursor left an arrow) */}
          {/* (the koi print: only to look at, named when pointed at (the owner's, 2026-11-11)) */}
          {!a.round && !a.scroll && a.print === 'koi' && (
            <mesh visible={false} position={[-0.01, artY(a) * ROOM_K, a.z + nudgeArt(a.z)]} scale={ROOM_K} {...KOI_SAYS}><boxGeometry args={[0.02, 0.52, 0.66]} /></mesh>
          )}
          {a.scroll === 'bijin' && (
            <mesh visible={false} position={[-0.01, SCROLL_Y * ROOM_K, a.z + nudgeArt(a.z)]} scale={ROOM_K * SCROLL_K} {...BIJIN_SAYS}><boxGeometry args={[0.02, 0.92, 0.34]} /></mesh>
          )}
          </Movable>
        ))}
        {/* (the cat wall clock (item 477, the owner's 「這邊增加一個喵咪掛鐘」): on the wall with the round window, right of it (the window's 40 cm
            round and its frame, a hand's gap, the clock's own 11), under the frieze (its ears' tips 11 cm under the frieze's foot), its back
            3 mm off the plaster) */}
        {art.filter((a) => a.round).slice(0, 1).map((a) => (
          <Movable key="catclock" id="catclock" label="貓咪掛鐘">
            <group position={[-0.003, CLOCK_Y * ROOM_K, a.z + nudgeArt(a.z) + 0.68 * ROOM_K]} rotation-y={-Math.PI / 2} scale={ROOM_K * CLOCK_GROW}><Suspense fallback={null}><CatClock /></Suspense></group>
          </Movable>
        ))}
        {/* (item 1909, the owner's red box: the digital clock beside the cat, under the frieze: the hour where the player is, the shop's warmth and damp) */}
        {art.filter((a) => a.round).slice(0, 1).map((a) => (
          <Movable key="digiclock" id="digiclock" label="電子鐘">
            <group position={[-0.003, DIGI_Y * ROOM_K, a.z + nudgeArt(a.z) + DIGI_ALONG * ROOM_K]} rotation-y={-Math.PI / 2} scale={ROOM_K}><Suspense fallback={null}><DigiClock /></Suspense></group>
          </Movable>
        ))}
        {/* (item 2032, the owner's 「拿來當高級料理賣(當日限定)」: the day's special, a strip in a red frame on the plaster under the digital clock, beside the menu's tags; only there on a day with one) */}
        {art.filter((a) => a.round).slice(0, 1).map((a) => (
          <Movable key="specialstrip" id="specialstrip" label="本日限定短冊">
            <group position={[-0.002, STRIP_Y * ROOM_K, a.z + nudgeArt(a.z) + DIGI_ALONG * ROOM_K]} rotation-y={-Math.PI / 2} scale={ROOM_K}><SpecialStrip /></group>
          </Movable>
        ))}
        {/* (the staff's door, where asked: up the stairs behind it, 員工專用) */}
        {staffDoor !== undefined && <Movable id="staffdoor" label="員工專用門"><group position={[0, 0, staffDoor]}><StaffDoor /></group></Movable>}
        {/* (just past its frame, the little wooden stand and the samurai helmet on it, facing into the room (the owner's, 2026-11-12)) */}
        {/* (the photograph of everyone out together, on the plaster between the staff's door and the scroll (item 296)) */}
        {staffDoor !== undefined && <Movable id="outingphoto" label="員工旅遊合照">
          <group position={[(-0.0135 - OUTING_T / 2) * ROOM_K, 1.52 * ROOM_K, staffDoor + OUTING_ALONG]} scale={ROOM_K}><OutingPhoto /></group>
        </Movable>}
        {/* (its doors slide (item 292): not in a batch, which would hold them still; it's drawn by material itself) */}
        {staffDoor !== undefined && <Movable id="kabutostand" label="頭盔木台">
          <group position={[-KSTAND_OFF, 0, staffDoor + KSTAND_ALONG]} rotation-y={-Math.PI / 2}><KabutoStandModel /></group>
        </Movable>}
        {/* (turned about to face into the room, its crest and visor toward the counter, and a quarter as big again (item 212, the owner's,
            2026-11-16: 「武士頭盔轉180度，放大1.25倍，Reset!」): its back was what the room saw) */}
        {/* (turned and grown about its own foot, so it stays sat on the stand: about the piece's middle it sank into the stand's top) */}
        {staffDoor !== undefined && <Movable id="kabuto" label="武士頭盔">
          {/* (its model's middle is off its own axis: turned about, it was carried 9 cm off where it stood and its foot 7 mm down into the stand;
              set back so its middle's where it was and it sits on the top) */}
          <group position={[-KSTAND_OFF - 0.0453, KSTAND_H + 0.0035, staffDoor + KSTAND_ALONG]} rotation-y={Math.PI / 2} scale={0.48 * 1.25}><Kabuto /></group>
        </Movable>}
        {/* (the exit sign on the frieze by the way out, its arrow and running figure toward the door at the wall's end) */}
        {altar && <Movable id="exitsign" label="逃生出口燈"><group name="look-exit" position={[-0.045 * ROOM_K, 2.08 * ROOM_K, to - 0.62]} rotation-y={-Math.PI / 2} scale={ROOM_K}><ExitSign /></group></Movable>}
        {/* (by the way in, at hand height, between the shoe cupboard and the corner: the room's light switch, and beside it the door's lanterns'
            (the owner's: moved from by the round window; neither puts out the exit sign, the emergency light)) */}
        {altar && <Movable id="lightswitch-room" label="店內電燈開關"><group position={[-0.002, 1.12 * ROOM_K, to - GENKAN_SWITCH]} scale={ROOM_K}><LightSwitch circuit="room" /></group></Movable>}
        {altar && <Movable id="lightswitch-door" label="門口燈籠開關"><group position={[-0.002, 1.12 * ROOM_K, to - GENKAN_SWITCH + SWITCH_STEP * ROOM_K]} scale={ROOM_K}><LightSwitch circuit="door" /></group></Movable>}
        {/* (and each toilet's lights' switch, slim, on the post between the two doors, each on its own door's side of it (the owner's): beside
            each door's outer side the door slid open over it) */}
        {/* (one plate with two rockers, the men's and the women's, in the middle of the post (the owner's: two slim plates side by side
            showed a seam between them, their edges near the post's)) */}
        {door !== undefined && (
          <Movable id="wcswitch" label="廁所電燈開關">
            <group position={[-WC_POST_FACE - 0.002, 1.12 * ROOM_K, door]} scale={ROOM_K}><DoubleSwitch circuits={['wcM', 'wcF']} /></group>
          </Movable>
        )}
        {altar && <Movable id="altar" label="供桌" blocks><StaticBatch plain><group position={[(-ALTAR_D / 2) * ALTAR_SCALE, ALTAR_Y, shelfZ]} scale={ALTAR_SCALE}><AltarTable />
          {/* hung on the wall on two cloud brackets (雲形の棚受け, blender/kamidana.py's KamiBracket, the owner's after their photo): an arm under
              the shelf ending in a cloud's head, the cloud stepping back down to the plate on the wall, which runs on below to a rounded end */}
          {/* (half as long down the wall as they were (the owner's, 2026-11-11), from the shelf's underside: the model builds them so, item 1131) */}
          {[-0.35, 0.35].map((z) => <group key={z} position={[ALTAR_D / 2, -0.034, z]}><KamiCopy part="bracket" /></group>)}</group></StaticBatch></Movable>}
        {/* (the visitors' signed boards, notes and photographs on the plaster over the shoe cupboard, by the way in (item 295)) */}
        {/* (item 1096: all of them ROOM_K the size and as high, laid out from the wall's end as they were) */}
        {altar && <group position-z={to} scale={ROOM_K}><WallSigns end={0} /></group>}
        {/* (the menu's wooden tags on the plaster between the round window and the shrine's shelf (item 293)) */}
        {altar && tagSpan && <Movable id="menutags" label="菜單木札"><MenuTags z0={tagSpan[0]} z1={tagSpan[1]} /></Movable>}
        {/* (item 1884, the owner's 「紅圈部份增加一台吊扇」, a red ring between the tags and the outing's photograph, under the frieze: the wall fan there, its
            foot and its cords over the gap between the two waiting benches, clear of the heads of those sat there (item 1916: it was 0.25 on, its switch by itself here)) */}
        {altar && <Movable id="wallfan" label="壁扇"><group name="look-wallfan" position={[-0.001, FAN_Y, FAN_Z + (c.slid ?? 0)]} rotation-y={-Math.PI / 2}><WallFan /></group></Movable>}
        {/* (the omiki poured, the motes rising over the shrine: not merged) */}
        {altar && <Movable id="altarfittings" label="供桌上的供品"><group name="look-altar" position={[(-ALTAR_D / 2) * ALTAR_SCALE, ALTAR_Y, shelfZ]} scale={ALTAR_SCALE}><Altar omiki={altar === true ? undefined : altar} /></group></Movable>}
        </EditBlock>
      </group>
      {/* the toilets: not part of the wall that's hidden from behind, so they're still there when the camera swings round to the back */}
      <group position-x={-far}>
        {/* (and the stock room, a wing of the house as the toilets' are (items 430, 431)) */}
        {store && <StoreRoom {...store} />}
        {/* (the supplies in the stock room's near corner (item 852), their front to its doorway: they stood in the shop between the drinks
            fridges and the toilets' doorway; with the stock room, not the wall, so they're there still from behind) */}
        {supplies && <Movable id="supplies" label="衛生紙與清潔用品"><group position={[supplies.x, 0.007, supplies.z]} rotation-y={Math.PI} scale={supplies.k}><CornerSupplies /></group></Movable>}
        {/* the toilets, the men's and the women's, side by side */}
        {/* (their doors and frames, shut, stand in edit mode's way as the wall does: not chosen through) */}
        <EditBlock>
        {/* (the one whose end stands at the wall's end, where the shop's other wall meets this one (the women's): its end made out to that
            wall's outer face, as thick as it (item 747)) */}
        {door !== undefined && (['m', 'f'] as const).map((who, k) => {
          const mid = door + (k ? 1 : -1) * (WC_W / 2 + 0.06), end = mid + (k ? 1 : -1) * (WC_W / 2 + WC_ROOM.E + WC_T)
          const wing = Math.abs(end - to) < 0.03 ? to + WALL_OUT - mid : undefined
          return <group key={who} position-z={mid}><ToiletDoor who={who} wing={wing} /></group>
        })}
        {/* (the toilets' doors slide: not merged) */}
        {door !== undefined && (['m', 'f'] as const).map((who, k) => (
          <group key={who} name={`look-wc-${who}`} position-z={door + (k ? 1 : -1) * (WC_W / 2 + 0.06)}><ToiletPanel who={who} /><ToiletHit who={who} /></group>
        ))}
        </EditBlock>
        {elecAt && <Movable id="elecmeter" label="電表"><group position={elecAt} scale={METER_K}><Suspense fallback={null}><ElecMeter /></Suspense></group></Movable>}
        {/* (item 1970: the gas meter to its right, in the middle of the plaster left between its little roof's end and the corner's post, their boards' tops and feet in line) */}
        {elecAt && <Movable id="gasmeter" label="天然氣錶"><group position={[elecAt[0] + 0.2555, elecAt[1] - 0.0795, elecAt[2]]} scale={METER_K}><Suspense fallback={null}><GasMeter /></Suspense></group></Movable>}
        {dispZ !== undefined && (
          <Movable id="waterdisp" label="飲水機" ground={0}>
            <group position={[-DISP_BACK, 0, dispZ + DISP_SHIFT]} rotation-y={-Math.PI / 2}><Suspense fallback={null}><WaterDispenser /></Suspense><Suspense fallback={null}><ServedCups /><LooseCups /></Suspense></group>
          </Movable>
        )}
        {/* (item 1792, the owner's 「杯子要像台灣小吃那樣，從牆壁上取」: the paper cups' tube on the wall to the dispenser's left (item 1808: CUP_TUBE_X
            of the dispenser's metres along from its middle, and edit.ts's BASES from there), its foot over the wainscot's rail within a
            customer's reach, its bracket a millimetre off the plaster; and the bin for them on the floor under it, CUP_BIN_X along, CUP_BIN_Z
            out from the wall) */}
        {dispZ !== undefined && (
          <Movable id="cuptube" label="紙杯架">
            <group position={[-0.001, CUP_TUBE_Y, dispZ + CUP_TUBE_X * CUP_SCALE]} rotation-y={-Math.PI / 2}><Suspense fallback={null}><CupTube /></Suspense></group>
          </Movable>
        )}
        {dispZ !== undefined && (
          <Movable id="cupbin" label="紙杯回收桶" ground={0}>
            <group position={[-CUP_BIN_Z * CUP_SCALE, 0, dispZ + CUP_BIN_X * CUP_SCALE]} rotation-y={-Math.PI / 2}><Suspense fallback={null}><CupBin /></Suspense></group>
          </Movable>
        )}
      </group>
      {/* pendant lamps over the bar's customer side, low: one between each two places, midway (the owner's: a lamp between one customer and
          the next; bar's lampsAlong), their bands 鱗 and 立涌 in turn */}
      {lampsAlong(c).map((z, i) => (
        <Movable key={i} id={`${lampId}${i}`} label={`吊燈（${lampName} ${i + 1}）`} blocks><group position-x={0.05} userData={{ fadeOccluder: 0.5 }}><Pendant z={z} drop={LAMP_DROP} pool={top} band={i % 2} light={lampLightsAlong(c)[i]} /></group></Movable>
      ))}
    </group>
  )
}
/** the way in's own frame (guestbar/entrance's look-door: x along the shop front, y up, z out to the street) */
const DOOR_YAW = Math.atan2(ALONG.x, ALONG.z)
function ShopPropsImpl({ counters }: { counters: Counter[] }) {
  const c0 = counters[0]
  const door = useMemo(() => doorOf(counters), [counters])
  // (item 1678: the room's places, where they were laid out, the counter slid off them with the kitchen)
  const at = (along: number, lay: number) => c0.at.clone().addScaledVector(c0.along, along + (c0.slid ?? 0)).addScaledVector(c0.lay, lay)
  // (their fronts toward the room's open side, where the camera is)
  const face = Math.atan2(-c0.lay.x, -c0.lay.z)
  const fr = useMemo(() => fridgesOf(counters), [counters])
  // (the crates and cartons, in the stock room: the bulb's shadows on them (item 729: they took none, item 476, the sun's kept off them))
  const cratesRef = useRef<THREE.Group>(null)
  // (and the sake barrels, as drawn: the sake's stock)
  const sake = useRef<THREE.Group>(null)
  const sakeLit = () => sake.current
  // (the corner where the room's two walls meet: the plant stands in it, a little in from both)
  const cornerAt = useMemo(() => {
    const along = Math.min(-c0.length / 2 - 0.35, ...counters.slice(1).map((o) => o.at.clone().addScaledVector(o.lay, farOf(o)).sub(c0.at).dot(c0.along)))
    return c0.at.clone().addScaledVector(c0.along, along + 0.42).addScaledVector(c0.lay, farOf(c0) + 0.42)
  }, [c0, counters])
  // (the speaker in the corner where the room's two walls meet (by the staff door), up under the frieze, turned to face down the room's
  // diagonal into the shop (the owner's: over the staff door, flat to the wall, it filled the space over the door); its arm reaching back
  // into the corner, wherever it's put)
  const speaker = useMemo(() => {
    const along = Math.min(-c0.length / 2 - 0.35, ...counters.slice(1).map((o) => o.at.clone().addScaledVector(o.lay, farOf(o)).sub(c0.at).dot(c0.along)))
    const p = c0.at.clone().addScaledVector(c0.along, along + 0.145).addScaledVector(c0.lay, farOf(c0) + 0.115)
    // (item 1108, the owner's 「變小了，也跑位」: as far under the wall's top as it hung before item 1096 (its middle 0.76 under it, its top just
    // under the wall's), whatever the wall's height: 1.55 ROOM_K over the floor, the editor's 0.518 over that not shrunk with it, its top
    // came 0.13 over the lowered wall, up in the dark over the frieze (tests/e2e/_speaker1108.mjs))
    p.y += WALL_H - 0.76
    return { p, yaw: Math.atan2(c0.lay.x, c0.lay.z) }
  }, [c0, counters])
  // (the drinks' stock in the stock room now (item 430: its doorway's where they stood), along its back wall)
  const st = useMemo(() => storeOf(counters), [counters])
  // (item 1820, the owner's 「不會有人這樣架，請謹慎思考；需擺整齊，箱子與籃子分開放」: from the doorway in, the water bottles' rack on the
  // floor (dining/jugRack; it hung over the milk crates), the plastic crates (the beer crates two up, the milk crates three up), and the
  // cardboard (the paper goods, the drinks' cartons), 7.7 cm between each lot and the next, a centimetre between a lot's stacks, each stacked
  // square and flush, its back a centimetre off the back wall; each a little taller than the last, so all of it's seen from the doorway and
  // the stock room's view, the crates' letters and the cartons' long sides turned that way. The far corner's left to the mop (0.05 to 0.28
  // along, 0.74 to 0.97 behind). (Item 490 had them packed into that corner, the owner's 「盡量靠牆角」, the milk
  // crates and the beer crates either side of the cartons, each turned a little))
  // (item 1976: the back door out to the yard where the crates stood: they're out in the yard by its steps (guestbar/backyard), where the liquor
  // shop's man leaves them and takes the empties back; the cartons from the door on, the paper goods past them)
  // (the cartons' stack 0.406 deep over its tape: its back 5 mm off the back wall's face; its near side 7.5 cm past the back door's frame)
  const cartonAt = useMemo(() => (fr && st ? st.at(st.room[1] - 0.955, STORE.deep - 0.215) : new THREE.Vector3()), [fr, st])
  // (the goods as drawn, for StockHit to try the pointer against: the crates' piece's own group)
  const stockGoods = useMemo(() => () => cratesRef.current, [])
  return (
    // (each piece is its own batch inside its own Movable, so each can be moved by hand when the shop's shut: key G)
    // (not keyed by the language any more: that was for a mat with words on it, long gone, and each switch built all four again, their
    // copies, pictures and ink lines left behind each time)
    <>
      {/* (item 1108: its own size, not ROOM_K's: a speaker's as big beside the people whatever the walls (0.615, the owner saw it smaller)) */}
      <Movable id="speaker" label="音箱" baseTurn={[0, 45, 0]} baseScale={0.82}><group position={speaker.p} rotation-y={speaker.yaw}><WallSpeaker /></group></Movable>
      {/* (item 1598, the owner's 「這邊塞一台電視」: the TV on the shop front's board over the noren, inside, in the way in's frame (edit's BASES)) */}
      <group position={door} rotation-y={DOOR_YAW}><Movable id="doortv" label="電視"><DoorTv /></Movable></group>
      {/* (one stack, standing where the two used to) */}
      {/* (on the rush mat (item 717): stood its thickness up, not sunk into it) */}
      <Movable id="sake" label="酒樽"><group ref={sake} position-y={RICE_MAT.t}><StaticBatch plain>
        <group position={at(3.55, 3.6)} rotation-y={face + 0.3}>
          <group rotation-y={Math.PI / 2}><SakeStack part={0} /></group>
        </group>
      </StaticBatch></group>
        <group position={at(3.55, 3.6)} rotation-y={face + 0.3}><group rotation-y={Math.PI / 2}><SakeHit lit={sakeLit} /></group></group>
      </Movable>
      {/* plants about the room: a willow by the sake barrels in the front corner; bamboo by the till's end, by the door
          (none against the side wall: the two drinks fridges stand there) */}
      {/* (its place and turn outside its batch: the object axes in edit mode follow the turn of what's inside a piece down to its first group
          of more than one thing, and a batch is two (the owner saw its object and world places read the same)) */}
      {/* (the sacks of rice beside the sake, between it and the willow (the owner's circle); item 1952: the bin they're poured into stood before them, its front to the room; item 2021: laid out by
          one table, dining/riceSpots) */}
      <Movable id="ricesacks" label="白米袋"><group position-y={RICE_MAT.t}><RiceSacks c={c0} /></group></Movable>
      <Movable id="ricebin" label="白米桶"><group position-y={RICE_MAT.t}><group position={at(...RICE_SPOTS.bin)} rotation-y={face - 2.2}><RiceBin /></group></group></Movable>
      <Movable id="willow" label="柳樹">
        <group position={at(3.55, 2.95)} rotation-y={1.4} scale={0.9}><StaticBatch plain><WillowModel /></StaticBatch></group>
      </Movable>
      <Movable id="bamboo" label="竹盆栽"><StaticBatch plain>
        {/* (item 1096: ROOM_K the size, the room's height: it stood 3.1 in the world over the floor, over the walls as they are now) */}
        <group position={cornerAt} rotation-y={0.4} scale={ROOM_K}><BambooModel /></group>
      </StaticBatch>
        {/* (only to look at (the owner's): named when pointed at, the cursor left an arrow, a click does nothing) */}
        <group position={cornerAt} rotation-y={0.4} scale={ROOM_K}><BambooHit {...BAMBOO_SAYS} /></group>
      </Movable>
      {/* (the crates of red bottles and the cartons of cans, in the stock room behind the side wall now, along its back wall (item 430)) */}
      {/* (item 1976: the beer crates and the milk crates out in the yard) */}
      {fr && <Movable id="crates" label="飲料紙箱"><group ref={cratesRef}>
        {/* (the cartons of canned drinks, as many as the back has cans for, laid out again as that changes (item 199)) */}
        <group name="look-crates" position={cartonAt} rotation-y={Math.atan2(counters[1].lay.x, counters[1].lay.z)}><DrinkCartons /></group>

      </group>
        {/* (the back stock pointed at itself (item 735, the owner's 「應該是點擊貨物而非門簾」; it was the stock room's doorway, item 430):
            the goods light up and say what's running low, a click opens the drinks' stock) */}
        <StockHit goods={stockGoods} />
      </Movable>}
    </>
  )
}

// (drawn again only when their own props change, not each time the page above them redraws: while the shop's open that's many times a second)
export const ShopProps = memo(ShopPropsImpl)
export const DiningWall = memo(DiningWallImpl)
