import { toss, type Waste } from '@/game/service/bins'
import { DISH_ROW } from '@/game/service/placeSetting'
import * as THREE from 'three'
import { WOMEN } from '@/data/guests'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { warmLater } from '@/scene/render/Prewarm'
import { DRAIN_DEEP, PLATE_DIMS, plateStep, type PlateKind } from '@/game/service/plateSize'
import { CARRY_FRONT, HOLD_AIR } from '@/scene/people/StaffFigure'
import { KIND_SCALE, PLATE_R } from '@/shops/grill/kitchen/plateWare'
import { HAND_MS } from '@/shops/grill/rooms/Restroom'
import { STACK_CAP } from '@/game/service/plates'
import { type Wares } from '@/game/service/ware'
import { WALKERS } from './partTurn'
import { dollopAt } from '@/game/service/suds'
import { TAP_OFF_S } from '@/game/service/handWash'
import { DOOR_STOPS } from '@/game/world/doorGround'
import { TISSUE_REACH_MS, SINK_BIN, emptyOf, type DrinkId, platingOf } from '@/shops/grill/bar'
import { SEAT } from '@/scene/people/FolkFigure'
import { PEOPLE_SCALE, STAFF_SCALE } from './fixedSizes'
import { BONES_GEO, BONE_MAT } from '@/shops/grill/kitchen/fishBones'
import type { Laid } from '@/shops/grill/roasting/morsel'

/** the women's kinds, who use the women's toilet */
export const HER = WOMEN
/** how often one sat waiting gets up to go to the toilet (per second), and how long they're in there */
const WC_RATE = 1 / 240
const WC_STAY = 6
/** seconds from the stall's way in to sat on the toilet; and how far a customer sat on it is lifted off the floor (the bar's units) so their
 * bottom's on its seat: blender/wc.py's WcSeat's top, 0.422, the toilet drawn at the bar's own size, less where they sit in their own frame
 * (FolkFigure's SEAT, PEOPLE_SCALE to the bar's). Item 1085: 0.40 - 0.31 it was, the figure's units taken for the toilet's, their bottoms 5
 * to 9 cm over the seat (tests/e2e/_wcsit1085); the stools' seat lowered since (SEAT 0.31 to 0.178), the toilet not */
export const WC_TO_SEAT = 1.0, WC_SEAT_TOP = 0.422, WC_SIT_LIFT = WC_SEAT_TOP - SEAT * PEOPLE_SCALE
/** how long each one's in the toilet: 4 to 6 seconds, their own (the owner's) */
export const wcStayOf = (id: number) => WC_STAY - 2 + ((id * 7919) % 100) / 50
/** and how long they wash their hands at the washstand after, the tap running (Restroom's HAND_MS) */
export const HAND_S = HAND_MS / 1000
/** after washing, their hands held under the hand dryer on the wall by the washstand (the owner's: no towel; Restroom's WcDryer blows) */
export const HAND_DRY_S = 1.5
/** and to go and get themselves a drink from the fridge: soon after they've sat down, waiting or eating (item 210: an izakaya in Osaka, とりあえず
 * ビール: about half of them had one, once), and another once it's drunk, up to DRINKS_MAX; how long they stand choosing */
const DRINK_RATE = 1 / 12
/** (item 1738, balanced to Osaka's prices: おかわり as the glass is emptied, three or four in an evening at a Tenma izakaya; 1 / 10 and three
 * at most before, about 1.2 drinks a head over a whole night, tests/e2e/_night1525) */
export const REFILL_RATE = 1 / 4
export const DRINKS_MAX = 4
/** (in development, `__drinkRate` in the console makes them thirstier, for watching it) */
export const drinkRate = () => (import.meta.env.DEV ? (window as unknown as { __drinkRate?: number }).__drinkRate : undefined) ?? DRINK_RATE
/** (and `__wcRate` readier for the toilet) */
export const wcRate = () => (import.meta.env.DEV ? (window as unknown as { __wcRate?: number }).__wcRate : undefined) ?? WC_RATE
/** (item 1931) nothing left in the fridge for them: how long they stand before it, and when they say so (s); and how far short of the nearer fridge's middle one waits while someone else is at either */
export const DRINK_NONE = 1.3, DRINK_NONE_SAY = 0.6, FRIDGE_WAIT = 1.05
// (item 1792: the water errand's times moved to game/guests/waterTimes, for its beats there (game/guests/waterErrand); the same ones here)
export { WATER_TURN, WATER_FILL, WATER_DRINK, WATER_DRY_PRESS, WATER_DRY_TRY, WATER_DRY_PUT, WATER_DRY_GO } from '@/game/guests/waterTimes'
/** (item 1717, the owner's 「要給客人裝水及喝水的地方」) and to get up for a cup of water at the dispenser, once at most while they wait or
 * eat (a second; `__waterRate` in the console in development) */
const WATER_RATE = 1 / 110
export const waterRate = () => (import.meta.env.DEV ? (window as unknown as { __waterRate?: number }).__waterRate : undefined) ?? WATER_RATE

/** a plate laid on the plating place for a seat, its food put on it there ('ready'), carried to the seat by a server ('carry'), set at it ('set'), left
 * at it dirty till a server comes for it ('dirty') and on their tray to the sink ('taken'); with no server to carry anything (a bar with
 * nobody on its floor), off the racks to the seat by itself ('serve'), cleared away to the sink by itself ('clear', after a pause), and
 * washed, back to the racks ('home') */
export type PlateRun = { key: number; seat: number; guest: number; phase: 'ready' | 'serve' | 'carry' | 'set' | 'dirty' | 'taken' | 'clear' | 'home'; t: number; from: THREE.Vector3
  /** which plate it is (game/plateSize, item 228: by what its seat ordered), for all its run, to the seat and back */
  kind?: PlateKind
  /** (item 1831) and what they ordered: what's set beside the food on it, and where, goes by it (game/plateSize's platePlan) */
  dishes?: readonly string[]
  /** (clearing) its place on the dirty stack in the sink, taken when it sets off, so two cleared at once don't aim for the same one; (going
   * home) where on the racks it goes */
  to?: THREE.Vector3
  /** (on the plating place) its slot there */
  slot?: number
  /** (done with) the crumpled tissue they wiped their mouth with, beside it, from its middle: cleared with it (the owner's) */
  tissue?: [number, number, number]
  /** (done with) the sticks left on it, of what was eaten off it: into the bin by the sink with them */
  sticks?: number
  /** (done with, item 1553) what the customer left of their food on it, in quarters of a dish (game/guests/leftovers): drawn on it, scraped
   * into the food bin by the sink with its garnish */
  scraps?: number
  /** (done with, item 1717) a cup of water from the dispenser left at its place (bar.ts's WATER_DISP.atSeat): cleared with it, on it on the
   * tray, to the sink; (item 1792) a paper cup, as much left in it as they left (`wet`, 0..1), squashed into the recycling there
   * (binThrow) */
  water?: boolean
  wet?: number
  /** (item 1831) where that cup stood, from the plate's middle, in the plate's frame as `glass` */
  waterAt?: [number, number, number]
  /** (done with) the whole fish eaten off it, their bones left on it; and the customer's emptied glass beside it, cleared with it */
  bones?: number; glass?: [number, number, number]
  /** (item 1947) where those bones lie on it (roasting/morsel's laidOn): as they lay when it was done with */
  laid?: readonly Laid[]
  /** (item 1689) its cup's (a sake's, a beer's) from the glass, in the plate's frame as `glass` */
  glassCup?: [number, number, number]
  /** (item 1947) its cap's, laid where a cup would stand (a bottle they opened themselves), from it as `glassCup` */
  glassCap?: [number, number, number]
  /** (done with) what they drank, its bottle or can left where it stood (and a sake's cup), and how much was left in it */
  drink?: DrinkId; level?: number
  /** (done with, item 1178) the empties of the drinks they'd had before that one, and whether the place's used paper was taken up with it:
   * into the bins with the rest */
  empties?: DrinkId[]; paper?: boolean
  /** (item 1186) its place's used paper crumpled into a ball as it was taken up (guestbar/paperBall): the ball rides the tray on it to the
   * sink and is tossed into the rubbish bin there; what it adds to the bin is binThrow's (`paper`), as before */
  balled?: boolean
  /** (item 1842) how many tissues out of the basket on the bar are crumpled up in that ball (the place bared as the bar's closed up: barWipe's STRIP) */
  sheets?: number
  /** (item 1381) that ball, and what else was left on it, scraped off into the rubbish bin by its server on their way to the sink with it
   * (guestbar/binToss): not on it any more */
  ballIn?: boolean; scraped?: boolean
  /** (item 1178) what was left on it is in the bins already (binThrow): never twice (a plate whose server was lost is binned then and flies
   * on to the sink by itself, binned again there it was) */
  binned?: boolean
  /** (done with) how dirty it's been left (game/plates' plateDirt: by how much was eaten off it) */
  dirt?: number
  /** (done with) the bowls, the renge and the chopsticks left at its place (item 600), cleared with it to the sink; `bare`: no plate, only
   * those (a customer who'd had no plate, or whose plate was taken before they went) */
  ware?: Wares; bare?: boolean }
/** how far one cleared plate stands over the one under it on a server's tray: what's left on that one lies between them (the food's left, a
 * lemon squeezed, the sticks) */
export const STACK_GAP = 0.026
/** the step between two round plates nested in a stack with nothing on them (item 358, the owner's 「漂浮?」: at STACK_GAP each stood a plate's
 * whole depth and more over the one under it, a gap of air between every two, a stack of plates floating over one another): a real
 * stack's, each stood on the one under's lip (game/plateSize's plateStep, off the models) */
export const NEST_GAP = plateStep('round', 'round')
/** (a ray down onto one surface, made once: the counter's top under the sink's stack) */
export const SURFACE_RAY = new THREE.Raycaster(), SURFACE_HITS: THREE.Intersection[] = [], TOP_FROM = new THREE.Vector3(), DOWN_Y = new THREE.Vector3(0, -1, 0)
export const UP_Y = new THREE.Vector3(0, 1, 0)
/** what was left on cleared plates thrown into the bins by the sink (item 208, game/bins): the sticks, the fish's bones and the crumpled
 * tissues into the rubbish bin, the bottles and cans into the recycling bin; each bin's lid lifted a moment for what goes in it. Item 1178
 * (「記得分類」): every empty the customer had at their place, each by what it is (bar's emptyOf: a PET bottle, a can, a glass bottle; a paper
 * pack into the rubbish), and the place's used paper into the rubbish. Item 1381: `lids` false: a server's put it in by hand (guestbar/binToss),
 * the lids lifted and let down by them, not on their own */
export function binThrow(plates: readonly PlateRun[], lids = true) {
  let b = SINK_BIN.b
  const was = { ...b }
  for (const x of plates) {
    if (x.binned) continue
    x.binned = true
    b = toss(b, 'stick', x.sticks ?? 0)
    b = toss(b, 'bone', x.bones ?? 0)
    if (x.tissue) b = toss(b, 'tissue')
    if (x.paper) b = toss(b, 'paper')
    // (item 1842: and what was in the basket on the bar, in the paper's ball)
    if (x.sheets) b = toss(b, 'tissue', x.sheets)
    // (item 1553: what was left of the food on it and its garnish into the food bin (Taiwan's 廚餘), the rest as before)
    if (x.scraps) b = toss(b, 'scrap', x.scraps)
    if (!x.bare && x.kind !== 'mame') b = toss(b, 'garnish')
    for (const id of x.empties ?? []) b = toss(b, emptyOf(id) as Waste)
    if (x.drink) b = toss(b, emptyOf(x.drink) as Waste)
    // (item 1792: the paper cup of water left at the place, squashed, into the recycling)
    if (x.water) b = toss(b, 'cup')
  }
  SINK_BIN.b = b
  if (!lids) return
  const now = performance.now()
  if (b.rubbish > was.rubbish) SINK_BIN.lids.rubbish.until = now + 1400
  if (b.recycle > was.recycle) SINK_BIN.lids.recycle.until = now + 1400
  if (b.food > was.food) SINK_BIN.lids.food.until = now + 1400
}
export const SERVE_S = 0.55
export const CLEAR_S = 0.6
export const CLEAR_DELAY = 1.0
/** a plate's flight takes at least this long a unit of its way (the bar's): from the racks, or to the sink, it's across the room */
export const FLY_PER = 0.3
export const HOME_S = 0.8
/** what's set out on the plating place goes once it's been all there this long (a moment for anything more for the seat to come off the fire) */
export const READY_S = 1.2
/** the plater's rice bowl (a wooden rice-washing bowl, open), and the rice in it */
/** the plater's hand props for the fire and the soup: binchotan sticks, a wooden dipper (made once) */
export const X_AXIS = new THREE.Vector3(1, 0, 0)
export const COAL_STICK_GEO = new THREE.CylinderGeometry(0.009, 0.01, 0.15, 6)
export const COAL_STICK_MAT = new THREE.MeshToonMaterial({ color: '#2b2b2e' })
export const DIPPER_CUP_GEO = new THREE.CylinderGeometry(0.04, 0.034, 0.05, 12, 1, true)
export const DIPPER_HANDLE_GEO = new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6)
export const DIPPER_MAT = new THREE.MeshToonMaterial({ color: '#c8a273' })
export const DIPPER_WATER_GEO = new THREE.CircleGeometry(0.037, 12)
export const DIPPER_WATER_MAT = new THREE.MeshToonMaterial({ color: '#9ccbe0', transparent: true, opacity: 0.8 })
/** how often (seconds) the plater goes to stir the miso soup when there's nothing else, and for how long */
export const SOUP_EVERY = 40, STIR_S = 3
/** (item 392) how often the plater, with nothing else wanting, grates daikon for the fish's plates (s), and how long at it */
export const GRATE_EVERY = 55, GRATE_S = 4.2
/** the water bucket up on the cook table by the third cook's bay (Roasting's TABLE_BIN): a plater whose place is nearer it than DIP_NEAR
 * (the third cook, in his bay) steps toward it in his place till it's DIP_REACH off and dips it from there, his arm and the dipper the rest
 * (the bar's units) */
export const DIP_NEAR = 0.7, DIP_REACH = 0.21
/** the rice bowl (the bar's units): its rim's and its foot's radius, its height; its side and its floor one shape, drawn from both sides (it's seen into, tipped
 * and empty: item 1829) */
export const RICE_BOWL = { rim: 0.1, foot: 0.07, h: 0.07 }
export const RICE_BOWL_GEO = (() => {
  const n = 16, { rim, foot, h } = RICE_BOWL, round = Array.from({ length: n }, (_, i) => new THREE.Vector2(Math.sin((i / n) * Math.PI * 2) * foot, Math.cos((i / n) * Math.PI * 2) * foot))
  return mergeGeometries([new THREE.CylinderGeometry(rim, foot, h, n, 1, true).translate(0, h / 2, 0), new THREE.ShapeGeometry(new THREE.Shape(round)).rotateX(-Math.PI / 2)])
})()
/** the rice bowl's middle held out before the one carrying it (the bar's units): their body's front, a little air, and the bowl's own
 * radius (item 628, the owner's 「避免這種情況」: held at a tray's place, a tray's thin, the back half of the bowl was in the third cook) */
export const BOWL_HOLD = (CARRY_FRONT + HOLD_AIR) * STAFF_SCALE + RICE_BOWL.rim
/**
 * (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」) a floor server along the bar taking the papers up as the shop shuts, or laying
 * new ones in the getting ready (game/service/barPaper's beats): what's in their hands and where, in their own frame (StaffFigure's): the
 * papers (taken up, or new) in a stack on the left hand, before their belly at the tray's height as they walk, up over the bar's top
 * (0.58 of them up where they stand) as they come up to it (barWipe's roundUp); the cloth in the right hand out to that side a little. (Item 1291: the cloth only
 * in the getting ready, wiped with alone, the papers taken out after; nothing in the right as they go, it's at their side (HAND_DOWN), up over the bar at
 * a place. Item 1407: the cloth out of their waist as they come up to the bar)
 */
// (the stack's back edge (a quarter's 0.103 of them deep about its middle) clear of their front at the tray's height (TRAY_AT's 0.285):
// at 0.38 and 0.34 it was 1 to 5 hundredths of them in it; the cloth's (0.046 deep about its middle) the same)
export const PAPER_HANDS = {
  stack: { walk: new THREE.Vector3(-0.17, 0.42, 0.4), bar: new THREE.Vector3(-0.17, 0.64, 0.4) },
  cloth: { walk: new THREE.Vector3(0.23, 0.41, 0.34), bar: new THREE.Vector3(0.23, 0.66, 0.34) },
}
/** the stack's bottom middle from the left hand under it (their own frame: on the palm, the hand under its left part; item 1406: on top of it, the
 * hand 5 cm tall over its middle: at 0.03 it came up through the papers) */
export const STACK_ON = new THREE.Vector3(0.09, 0.062, 0.01)
/** how much of the wipe goes on the hand's coming out from where it was to the stroke's start (item 1407: by way of the cloth at their waist) */
export const WIPE_IN = 0.39
/** bent toward the place at the waist (radians, StaffFigure's lean) as a hand's out over it: from its being LEAN_FROM of the world from them
 * across the floor (before them, the cloth held up, it's 0.68) to all of it at LEAN_FULL (the end of a stroke 1.4, the clean pair's rest 1.75)
 * (as a plate's reached for off the far side of the plating place, GuestBar3D's PICK_LEAN_FAR; item 1406: 0.3, down and up again with every
 * place, it read as going in and out) */
export const PAPER_LEAN = 0.2, LEAN_FROM = 0.75, LEAN_FULL = 1.5
/** a folded paper's thickness in the stack, and how high one's lifted off its place taken up (or carried over it to be laid); in from its
 * near edge where it's held (the paper's own units, placemats' SHIKI_W and SHIKI_D) */
export const STACK_EACH = 0.0025, PAPER_LIFT = 0.05, PAPER_GRIP_IN = 0.03
/** the cloth's middle under the middle of the hand that holds it (the bar's units): under the palm, the hand pressed most of a centimetre into it as it
 * wipes (item 1406: 1.8 cm, and it was inside the hand, the hand through it into the bar's top) */
export const CLOTH_UNDER = 0.047
/** the cloth's middle over the bar's top as it's wiped (its underside a hair over it), the bar's units */
export const RAG_UP = 0.007
/** how long into a round along the bar the cloth and the papers are shown in their hands: once the hands are out before them for them
 * (StaffFigure's reach, 0.3 s), not where the hands are going while they're still at their sides */
export const ROUND_SHOW = 0.3
/** (item 600) each stick of a place's pair as it lies on its rest, in the pair's piece's frame (Roasting's BarChopsticks' `onSet`, its SETTING:
 * 22 cm long, sloping up onto the rest), for one lifted off it or laid on it to start and end where the place's own are drawn */
export const CHOP_ON = [-1, 1].map((sd) => new THREE.Matrix4().compose(new THREE.Vector3(-0.11, 0.0015, sd * 0.0075),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sd * 0.012, Math.atan2(0.0075, 0.198))), new THREE.Vector3(1, 1, 1)))
/** (item 600) how much of a bowl's left in it as it's left at the place (SideBowls' eaten down), and in the top one of the sink's stacks */
export const WARE_LEFT = 0.12, WARE_RINSE = 0.05
/** (item 600) the most of each kind drawn stacked in the sink (counted as many as there are) and stood in its soaking pot */
export const SINK_BOWLS_SHOWN = 6, POT_PAIRS_SHOWN = 8, POT_RENGE_SHOWN = 5
/** (item 600) a nested bowl's rise over the one under it */
export const BOWL_NEST = 0.012
/** each server's two hands while clearing (the world), and the scratch for finding them */
export const CLEAR_HANDS = WALKERS.map(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }))
/** each server's hands as they put what they've cleared into the sink (item 590): down into the basin over the counter, not the tray held out
 * before them at their waist, through the curtain under the counter and into the cabinet */
export const SINK_HANDS = WALKERS.map(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }))
export const CLEAR_SIDE = new THREE.Vector3()
/** the hands at their sides (StaffFigure's REST), their own frame: one with nothing in it as the other's at the stock room's hooks, or wiping the bar */
export const HAND_DOWN = { L: new THREE.Vector3(-0.31, 0.26, 0.05), R: new THREE.Vector3(0.31, 0.26, 0.05) }
// (as many as the stack holds: drawn from loading, shown as many as there are (item 630: the stack 4 to 8, drawn 7 to 8, not 11: the
// Optimization window's))
export const PASS_STACK_SHOWN = STACK_CAP
/** a plate's size in the sink, against its own: its own (item 203, the owner's 「盤子進水槽變小」: 0.78 when every plate was the one big round
 * plate and the sink's stack had to fit; the plates sized to what's on them since (item 228), none shrinks on its way in or grows on its way
 * out) */
export const IN_SINK = 1
/** the most of the sink's dirty plates drawn stacked in it: as many as stand clear under the tap's spout (cleared on the way back (item 53),
 * the sink took up to twenty-five on an ordinary evening, a stack up through the tap); the rest are counted and washed, the stack no higher */
export const SINK_SHOWN = 12
/** a plate standing in the draining rack: its size, four fifths of its depth (item 1955: it was a third, thirty to go in the woven basket's notches: they
 * stood there like boards) */
export const IN_DRAIN: [number, number, number] = [IN_SINK, IN_SINK * DRAIN_DEEP, IN_SINK]
/** the sink's tap running, a plate washed every this many seconds, lifted out and back to the racks */
export const WASH_EACH = 0.5
/**
 * Where one stands before a counter across from something on it (`at`), as far out from the counter's front as one stands at another thing on
 * it (`stand`, before `thing`): on the line through `stand` square across the counter (the way from `stand` to `thing` is into it), across
 * from `at`. (Item 387: moved back from `at` as far as `stand` is from `thing`, a thing further in on the counter put them in it)
 */
export function frontOf(at: THREE.Vector3, stand: THREE.Vector3, thing: THREE.Vector3) {
  const into = thing.clone().sub(stand).setY(0)
  if (into.lengthSq() < 1e-8) return at.clone().setY(0)
  into.normalize()
  return at.clone().setY(0).addScaledVector(into, -at.clone().sub(stand).setY(0).dot(into))
}
/** what stands on the kitchen's floor that a server crossing it to the racks goes round (with the cook's table) */
export const KITCHEN_BLOCKS = new Set(['warmer', 'prepcounter', 'ricetub', 'misopot', 'denkinabe', 'fryer', 'freezer', 'platerack', 'platerack2', 'lowrack', 'sink', 'sink-bin', 'sink-food-bin', 'produce', 'vegcrate', 'vegcrate2', 'vegbasket', 'coalsack', 'servecounter', 'ricescreen', 'icebox'])
/** how much room is left round each of them for a server to pass (the bar's units) */
export const PASS_ROOM = 0.13
/** what stands up off one of them as high as a head (by its name), and how much room is left round it (item 591): PASS_ROOM is room for a
 * body at a counter's top; a head is rounder (0.25 out to the side of one's feet, 0.30 ahead), so going by the sake station's open bottle
 * at the serving counter's end, kept PASS_ROOM off the counter, the second cook's feet came 0.32 off its middle (it's 0.046 round): his
 * head and glasses 2 to 9 cm into it, coming round the counter's end with the fish (tests/e2e/sinkin.mjs, _route591.mjs). As much as
 * leaves the way between the counter's back and the freezer open (0.33 closed it: the fish fetched the long way round, a quarter slower) */
export const HEAD_HIGH = ['sake-station-bottle']
/** (item 678, the owner's 「這甚麼?」 on the map of the ways' 「穿過家具（4 條路）」) what stands on the kitchen's floor that isn't one of the editor's
 * pieces, found by its name: the skewer buckets by the cook table (kitchen/SkewerStore), the owner's ways went through the used one; (item 2025) the stand the hearth's tools and its salt
 * are on, at the table's end by the third cook's bay (roasting/hearthTools) */
export const NAMED_BLOCKS = ['skewer-tray', 'skewer-holder', 'hearth-rack']
export const HEAD_ROOM = 0.27
/** (item 1031, the Tester window's 884) what stands as high as a body's middle where they walk by it, by its piece, and how much room is left
 * round it: the freezer, up on its dais, its lid at the round of them where they're widest: the second server's way between the side gate
 * and the sink went along its front 0.19 off it, their bodies 9 to 11 cm into it (sinkin.mjs). As much as leaves the way between it and the
 * serving counter's back open (0.23 shut it by the sake station's bottle: round the counter instead, a third longer;
 * tests/e2e/_freezerroom1031.mjs): their way 0.228 off it */
export const BELLY_ROOM: Readonly<Record<string, number>> = { freezer: 0.22 }
/** and the more a server's own place is kept off it, their hands hanging at their sides (the bar's units: 0.1, 20 cm in the world) */
export const HOME_ROOM = 0.1
/** (item 1034, Optimization's 11-29) what a way into the kitchen goes by that isn't on its map, by its piece, for the narrow ways between it
 * and what is (kitchenPath's midNarrows): the till counter's end, by the first gate (it stands off the kitchen's floor, but for the end of it the
 * servers and the stock keeper go by coming in through the gate, 0.449 from the warmer's side; on the gate's middle they went 0.197 off it,
 * their bodies 6 to 7 cm into it, sinkin.mjs) */
export const NARROW_SOLIDS = ['till-counter']
/** how far before a server what they hold is (their tray and hands: StaffFigure's, 0.6 out in the world; the bar's units) */
export const TRAY_REACH = 0.3
/** how far back off the sink's front mark a server stands at it (the bar's units: 16 cm in the world) */
export const SINK_BACK = 0.08
/** (item 1403: tillCall's `who` with nobody at the counter and the shop's phone ringing: someone called round to it, no customer's) */
export const PHONE_CALL = 1e9
/** (the till's call taken by the third cook, not a server: tillCall's `staff`) */
export const TILL_BY_PLATER = 99
/**
 * Where takeaways wait in the genkan, in its own terms (along past the first counter's end, lay; bar.ts's GENKAN), off the ways everyone
 * walks (item 1134, the owner's 「外送員也是」: the two of them stood 0.09 to 0.11 apart, one in the other, the second between the first and
 * the till and walked through as the first went up for their bag, and both in the corner where those paying stand: tests/e2e/_take1134.mjs).
 * Where everyone walks and stands through a busy evening (tests/e2e/_genkanlanes1134.mjs): in and out down the door's side of it (the door's
 * at lay -1.3) to the step; those paying at the till's corner (along 0.65 to 1.1, lay -0.75 to -0.4); and the corner to the right of the
 * door, by the till's end (along 1.15 to 1.45, lay -1.0 to -0.42), nobody. One waits in that corner; a second (TAKEOUT_MAX: two orders at
 * once) waits out before the door till it's free, stood on the way in past the bed, and comes in then: the genkan's stone is 0.74 across
 * from the door's way (all going through it are drawn to its middle) to the step, room for the one and those going by, no more (a second
 * stood beside the first, 0.4 apart, they went by 0.11 from them, and one called up to the till stood in the first)
 */
// (item 203: off the line those paying walk out along; item 410: in a little from the sliding door, its leaves on the sill)
// (item 1219, the owner's 「這類爆模不能讓角色穿出木門模型」: 0.22 further in, at 1.02 (1.24 before): stood there, a takeaway or a rider (a good
// 0.3 round, their phone, bag or box with them: 0.21 to 0.32 toward the door whichever way they face, tests/e2e/_turn1219.mjs) went out
// through the sliding door's leaves (their inner face 0.15 off), half their head out in the street; 0.02 clear of them now. Those paying
// stand further in along the till for it (bar's payOf, PAY_BACK), 0.65 from here (item 1356: on along it to its change tray; 0.44 before))
export const TAKEOUT_WAIT: readonly [number, number] = [1.02, -0.58]
/** (item 1219) how far back along their way out from just in at the door (DOOR_LANE.in) a customer going stops to slide it open (or stands
 * while it's slid open for them): stood at DOOR_LANE.in, 0.09 off its leaves' inner face, they were half through the shut leaves (0.2 to 0.36
 * of them toward it, tests/e2e/_turn1219.mjs); the hand still goes to the pull (scene/people's FolkFigure) */
export const DOOR_PULL_BACK = 0.32
/** (item 1134) where the second waits outside: this far out from the door (the doorway's frame, as DOOR_LANE's z: past its steps and the
 * bed, on the earth; out of the door's reach too, which slides open for one stood within 1.05 of it), and this far to the side of the way
 * in and out (its x): stood on it, those going out walked through them */
// (item 1431: 0.08 further out, off the bed's curb: game/world/doorGround's DOOR_STOPS)
export const TAKEOUT_OUT_Z = DOOR_STOPS.street, TAKEOUT_OUT_X = DOOR_STOPS.aside
/** (item 1134) seconds: a takeaway's hand out for the bag; their little bow of thanks with it in hand before they turn to go; and how long, as
 * they wait, they stand turned one way before another (give or take their own) */
export const TAKE_REACH_S = 0.35, THANK_S = 0.8, WAIT_TURN_S = 5
/** (item 1837) come in for a takeaway there's none of any more, whoever's to tell them in the middle of saying something else: how long that's waited for, at the
 * most, before they're told (ms) */
export const NO_LATE_MS = 6000
/** (item 1134) how far a takeaway waiting stands turned from the till, one way or the other, a while at a time (radians) */
export const WAIT_LEANS = [-0.45, -0.15, 0.2, 0.4]
/** those waiting for a stool, at the genkan's step: how long they stop there to step out of their shoes (or into them going), and how far
 * the pair's left on the stone back from where they stepped up, toes out (item 203: the bench is on the room's boards, and they walked up
 * onto them in their shoes) */
// (item 1431: 0.13 further back: they were in the step's edge as they stood at them: game/world/doorGround's DOOR_STOPS)
export const SHOE_OFF_S = 0.8
export const SHOES_BACK = DOOR_STOPS.shoes
/** the step stool's half its width and its depth, in its own frame (blender/stepstool.py: 0.66 by 0.40), and the ramp at its edges over
 * which one stepping onto it comes up to its top (the bar's units) */
export const STOOL_HALF = [0.33, 0.2] as const
export const STOOL_STEP = 0.045
/** how fast one goes up onto it or down off it (the bar's units a second: its 0.2 in a fifth of a second. Item 1180: it's 0.2 high now, 0.16
 * it was, and at 0.6 a second one stepping on was over its top a moment with their feet 8.5 cm under it (tests/e2e/_stoolstand1180.mjs)) */
export const STOOL_CLIMB = 1.0
// (item 1890: the plates' shapes and sizes, one set wherever they are: kitchen/plateWare)
export { KIND_SCALE, PLATE_R }
export const SMEAR_GEO = new THREE.CircleGeometry(0.058, 18)
/** (item 1831) how far under the washer's marks its rack's wires are (blender/sink.py: SinkDryerRack0, made for a plate 19.7 cm across as the sink's
 * drawn; the plates since were 13 and stood in the air at the same height, 6 cm over them): a round plate's middle stands its half width over those.
 * (The draining rack's own are on its rods: item 1955, game/plateSize's standsUp) */
export const DRYER_MARK = 0.13
/** how high a plate's floor is in its own units (where what's left on it lies): the long one's and the platter's, and the round one's (item
 * 251's, 1831's) */
export const FLOOR_LONG = 0.0105, FLOOR_ROUND = 0.009
/** the plates with corners, made at the size they're drawn */
export const cornered = (kind: PlateKind) => kind === 'long' || kind === 'wide'
/** and how high its floor is as it's drawn (the bar's metres): where what's set beside the food stands (guestbar/garnish) */
export const plateFloor = (kind: PlateKind) => (cornered(kind) ? FLOOR_LONG : FLOOR_ROUND) * KIND_SCALE[kind]
/** (item 1831) the smear left on each kind: its middle (to its customer's right, and toward them) and SMEAR_GEO drawn out along it and across it
 * at the most of it, in the plate's own units: over its floor's middle, a finger in from its lip */
const SMEAR_ROUND = { at: [-0.01, 0.008], size: [1.45, 1.05] } as const
export const SMEAR_ON: Record<PlateKind, { at: readonly [number, number]; size: readonly [number, number] }> = {
  long: { at: [-0.012, 0], size: [2.5, 0.85] }, wide: { at: [-0.012, 0.006], size: [2.5, 1.33] }, round: SMEAR_ROUND, mame: SMEAR_ROUND }
/** a place's dishes from the stove and the fryer (items 461, 469; their plates 0.138 across, Stove's DISH_SCALE): the first this far either
 * side of the place's middle, a centimetre clear of the biggest plate's end (item 1831: 20.5 cm out), each next pair this much further out, all
 * this far in front of the counter's line (the chopsticks' front row at -0.135; the drink, the soup and the soy dish behind at 0.07 to 0.19,
 * item 1689). Its numbers game/service/placeSetting's DISH_ROW, where the rest is kept clear of them */
export const DISH_ALONG = DISH_ROW.along, DISH_STEP = 0.155, DISH_LAY = DISH_ROW.lay
/** (item 1154, the owner's 「這蛋包飯也太小盤了」) each dish's plate's half length along the counter where it's set: the round plate's, and
 * past it the omurice's own long oval (0.27 by 0.19 at the dishes' 0.75): each side's dishes laid out from the long plate's end in turn by
 * their own lengths (the same places as before for the round ones); and how far a dish is turned on a tray off lying along it (the oval's
 * length along the tray's way forward, its width toward the bowls either side of it, as the round plate's was) */
export const DISH_HALF_ROUND = DISH_ROW.halfRound
export const DISH_HALF: Record<string, number> = { Omurice: DISH_ROW.halfOval }
export const DISH_TRAY_TURN: Record<string, number> = { Omurice: Math.PI / 2 }
/** how long (ms, real time) a dish from the stove, the fryer or the board is waited on before the third cook makes it ahead of pouring the
 * sake, fetching plates and filling bowls (item 461's evening: last of them, it was never come to) */
export const KITCHEN_DUE_MS = 12000
/** a turn from one way to another by k (0..1), the short way round */
export const turnBy = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k
/** the way the plates at the plating place lie (their length back across the cook table, as what's on them does), as a turn about up in
 * the bar's frame: the long plate's length (its x) that way */
export const PASS_YAW = (() => { const d = platingOf().dir; return Math.atan2(-d.z, d.x) })()
/** where a fish's bones are left on each kind of plate (as many fish as were eaten off it, up to two drawn), along it: x, z, its turn, its size;
 * the head (BONES_GEO's at -x) to its customer's left, as the fish's was. (Item 1831: a fish's own length again, now it's 36 cm; `SMALL_BONES`
 * the little fish's, sardines or smelt) */
const BONES_ROUND = [[0, -0.03, 0.12, 1.15], [0.006, 0.03, -0.16, 1.15]] as const
export const BONES_ON: Record<PlateKind, readonly (readonly [number, number, number, number])[]> = {
  long: [[-0.006, -0.006, 0.05, 1.95], [0.012, 0.02, -0.06, 1.8]], wide: [[-0.006, -0.05, 0.05, 1.95], [0.004, 0.036, -0.07, 1.95]], round: BONES_ROUND, mame: BONES_ROUND }
export const SMALL_BONES = { of: new Set(['Iwashi', 'Shishamo']) as ReadonlySet<string>, size: 1.05 } as const
/** the owner washing a plate up by hand (item 174): the suds on its face, a few small white blobs (x, z on it, how big), and the drops
 * running off its edge into the water; low-poly, made once */
// (item 1889, the owner's 「在洗碗時應該會有泡泡」: seven little dots on a plate as big as it is since item 1831, hardly seen: twice as many, bigger, heaped
// over one another, some at the edge)
export const FOAM_AT: [number, number, number][] = [[0.008, 0, 1.5], [-0.034, 0.022, 1.25], [0.036, -0.026, 1.3], [-0.016, -0.04, 1.1], [0.042, 0.03, 1.05],
  [-0.052, -0.008, 1.05], [0.002, 0.046, 1.1], [0.022, 0.018, 0.9], [-0.012, 0.012, 1.15], [0.014, -0.022, 0.95], [-0.036, -0.03, 0.8], [0.054, 0.002, 0.8], [-0.03, 0.046, 0.75], [0.03, -0.05, 0.7]]
export const FOAM_GEO = new THREE.IcosahedronGeometry(0.016, 1)
/** (item 1831) the suds on a plate being washed, `k` of them: the lot spread over the whole face of the plate's kind (FOAM_AT is laid out on one
 * 13 cm round); item 1889: drawn at once, one after another as there's more of them, working a little as it's rubbed (`t`, s) */
export const foamOn = (blobs: THREE.InstancedMesh | null, kind: PlateKind, k: number, t: number) => {
  if (!blobs) return
  const n = k > 0.03 ? FOAM_AT.length : 0
  blobs.count = n
  if (!n) return
  for (let i = 0; i < n; i++) {
    const [x, z, big] = FOAM_AT[i], s = big * dollopAt(k, i, n) * (1 + 0.1 * Math.sin(t * 7 + i * 2.1))
    blobs.setMatrixAt(i, FOAM_M.makeScale(s, s * 0.7, s).setPosition((x * PLATE_DIMS[kind].l) / 0.13, 0.014 + 0.004 * s, (z * PLATE_DIMS[kind].w) / 0.13))
  }
  blobs.instanceMatrix.needsUpdate = true
}
const FOAM_M = new THREE.Matrix4()
// (item 1889: lit a little of itself: in the kitchen's shade the dollops were pebbles, grey-brown on the white of the suds)
export const FOAM_MAT = new THREE.MeshToonMaterial({ color: '#f6f9fc', emissive: '#747b82' })
export const DRIP_GEO = new THREE.IcosahedronGeometry(0.0045, 0).scale(1, 1.7, 1)
export const DRIP_MAT = new THREE.MeshBasicMaterial({ color: '#d6ecf7' })
/** how far along the sink's front the owner stands over toward the basket to wash (the bar's units), and where he works a plate: in from the
 * basin's middle toward him, and up over the water */
export const WASH_SHIFT = 0.22
// (0.16 in, the plate's edge came over the basin's near wall onto the counter; item 1115, the owner's 「好像哪裡怪怪的?」: at 0.05, the sink made
// deeper (0.85, 0.62 it was), his hands were out in the basin's middle 0.45 past his belly, at its counter's edge: two hands on their own in
// the sink. 0.12: the plate's near edge 4 cm in from the wall)
export const WORK_IN = 0.12
/** (item 1831) how far down in the water a plate's lower edge is as he works it, whichever plate it is (its middle was a fixed 3.5 cm over the water:
 * the big ones' lower edges at the basin's floor) */
export const WORK_DIP = 0.018
/** (item 1115) how far under the basin's water line (its overflow) he works a plate at the lowest, its water lower than that or none: with the
 * basin empty, at its floor his hands were down in it 0.4 to 0.65 under its top, out of sight under the counter's edge, far off his body */
export const WORK_BELOW = 0.06
// (scratch, kept)
export const WASH_FWD = new THREE.Vector3()
export const SPOUT_AT = new THREE.Vector3()
export const STREAM_W = new THREE.Vector3()
/** (item 1889) at the washer: how far along the sink's front toward it one stands from before the basin; how high over the counter's top what goes in is carried over its
 * edge; its door's bar, up from its hinge and out from its face (blender/sink.py's SinkDryerHandle, the model's metres); the scratch */
export const WASHER_SHIFT = 0.17
export const LOAD_OVER = 0.12
export const DOOR_BAR = [0.441, 0.045] as const
export const LOAD_V = { a: new THREE.Vector3(), b: new THREE.Vector3(), x: new THREE.Vector3(), along: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4() }
/** (item 1889) whether the tap's running for someone washing by hand: from the first plate till their hand's shut it */
export const washRuns = (b: { phase: string; sub?: string; t: number } | null | undefined) =>
  !!b && b.phase === 'wash' && (b.sub === 'plate' || b.sub === 'stow' || (b.sub === 'off' && b.t < TAP_OFF_S * 0.4))
/** the player's plate in hand (items 224, 234): where it's to be held (the scratch), and how long it takes washed into the basket (s) */
export const HAND_TO = new THREE.Vector3()
export const HAND_TO_BASKET_S = 0.5
/** (item 1831) scratch: how it was turned as it left the water, and how it stands in the basket */
export const HAND_TURN = new THREE.Quaternion(), HAND_STOOD = new THREE.Quaternion()
/** scratch: where the sake station's pour is heard from (item 633) */
export const STATION_POUR_AT = new THREE.Vector3()
export const HAND_STREAM = new THREE.Vector3()
/** (item 458) scratch for the pointer's ray: where it's on the screen, the level it meets, where; a point in the world */
export const HAND_NDC = new THREE.Vector2(), HAND_PLANE = new THREE.Plane(), HAND_HIT = new THREE.Vector3(), HAND_TOP = new THREE.Vector3(), HAND_W = new THREE.Vector3(), HAND_BOX = new THREE.Box3()
/** (item 638) how many plates soak in the basin under the top one, and scratch for where */
export const UNDER_MAX = 3
export const PILE_AT = new THREE.Vector3(), PILE_SPOTS = Array.from({ length: UNDER_MAX + 1 }, () => new THREE.Vector3())
/** the sponge let go of, on its way back onto its dish (s, item 606: it's in hand only while it's dragged); scratch for whether it's over
 * the plate in the water */
export const SPONGE_BACK_S = 0.22
export const RUB_C = new THREE.Vector3()
/** (item 681) how far past the edge of the plate being rubbed the sponge still rubs it: half the sponge's length (the bar's metres) */
export const SPONGE_PAST = 0.045
/** a plate carried over the counter: how far over the water's top over the basin; how far over the counter's top, or the draining basket's
 * rim, past it (item 642) */
// (its middle that far over: tipped as it's carried, its low edge comes 4.5 cm nearer)
export const CARRY_UP = 0.1, CARRY_CLEAR = 0.075
export const CARRY_RAY = new THREE.Raycaster(), CARRY_FROM = new THREE.Vector3(), CARRY_DOWN = new THREE.Vector3(0, -1, 0)
export const DRIP_LOW = new THREE.Vector3()
/** a smear's opacity by how dirty the plate is: as dark as it ever was (0.6) from a plate of two dishes on, a plate of one a little lighter,
 * fading smoothly to nothing as it soaks clean */
export const smearOpacity = (dirt: number) => 0.62 * Math.min(1, dirt * 1.6)
export const USED_STICK_GEO = new THREE.CylinderGeometry(0.004, 0.003, 0.18, 5)
/** where on a done-with plate its used sticks lie, criss-cross (as many as were eaten off it, up to four drawn) */
export const STICKS_ON = [[-0.02, 0.6], [0.015, -0.4], [-0.035, 1.3], [0.03, 0.15]] as const
/** a used tissue crumpled into a ball (a lumpy little ball, its points pushed in and out); on the plate once it's taken up with it. (Item 1670,
 * the owner's 「衛生紙球要有黑邊」: inked as the plates round it are (plates' inkTissue). Each corner pushed by where it is, not by its place in
 * the list: three's polyhedra come with every face's own corners, so a corner three faces share was pushed three ways and the ball came apart
 * in cracks; its corners then welded, one corner one normal, so the line goes round it unbroken) */
export const CRUMPLE_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(0.018, 1)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 0.72 + 0.5 * Math.abs((Math.sin(Math.round(x * 1e4) * 12.9898 + Math.round(y * 1e4) * 78.233 + Math.round(z * 1e4) * 37.719) * 43758.5453) % 1)
    p.setXYZ(i, x * k, y * k * 0.8, z * k)
  }
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  const w = mergeVertices(g, 1e-6)
  g.dispose()
  w.computeVertexNormals()
  return w
})()
export const CRUMPLE_MAT = new THREE.MeshToonMaterial({ color: '#f7f5ef' })
/** (item 1670) the tissue's ink line's width (its plate's frame, the bar's: the plate's own line, its back faces 3% out, is about 3 mm of it) */
export const CRUMPLE_INK = 0.0022
/** how much higher a used pair lies on a plate with a fish's bones on it: on the ends of its ribs */
export const PAIR_ON_BONES = 0.006
/** how long a customer wipes their mouth with a tissue before getting up */
// (the reach down to their drawer for the tissue first (item 269), then the wipe; item 1565: then it crumpled and put down by their plate
// (600), their hands their own again after it while they wait to go: FolkFigure's wipe, its parts the same)
export const WIPE_MOUTH_MS = 900 + 600 + TISSUE_REACH_MS
/** a sip of their drink: how long (the bar's clock), about how long between sips, how many to a drink */
// (item 1868: 2.4 s of it all, half a second at the lips; drunk a mouthful at a time now (game/guests/gulp), the pause between them shorter by as much:
// a drink lasts as long as it did)
export { SIP_S } from '@/game/guests/gulp'
/** how long a mouthful of miso soup takes, the bowl taken up in both hands and put down again (item 345) */
export const SOUP_SIP_S = 3.2
/** (item 210: a drink went down in about fifty minutes, so few had a second; an izakaya's customers have two or three in an evening) */
export const SIP_GAP = 4
export const SIPS = 4
// (a done-with plate's bones, and the plater's rice bowl, first shown mid-shift: their shaders made with the rest at load (scene/Prewarm))
{
  const g = new THREE.Group()
  g.add(new THREE.Mesh(BONES_GEO, BONE_MAT))
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0255, 0.006, 14), new THREE.MeshToonMaterial({ color: '#b98b56', side: THREE.DoubleSide })))
  warmLater(g)
}

/** what's left of the food on a done-with plate (SCRAPS), and the food bin's as it's poured out: in its points' own colours, one material (what's
 * set beside the food as it's served: guestbar/garnish) */
export const GARNISH_MAT = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide })
const tint = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b }
  const out = g.index ? g.toNonIndexed() : g
  if (out !== g) { const m = out.attributes.position.count, b = new Float32Array(m * 3); for (let i = 0; i < m; i++) { b[i * 3] = c.r; b[i * 3 + 1] = c.g; b[i * 3 + 2] = c.b } out.setAttribute('color', new THREE.BufferAttribute(b, 3)); out.deleteAttribute('uv'); return out }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  g.deleteAttribute('uv')
  return g
}
/** (item 1553) a lump of food left on a plate: twenty faces, flat under, squashed and drawn out along x by `sx`, a little uneven, one colour */
function lump(r: number, sx: number, seed: number, hex: string) {
  const g = new THREE.IcosahedronGeometry(r, 0)
  const p = g.attributes.position
  let k = seed
  for (let i = 0; i < p.count; i++) {
    k = (k * 16807) % 2147483647
    const j = 0.85 + 0.3 * (k / 2147483647)
    p.setXYZ(i, p.getX(i) * sx * j, Math.max(0, p.getY(i)) * 0.55 * j, p.getZ(i) * j)
  }
  g.computeVertexNormals()
  return tint(g, hex)
}
/**
 * (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」) what a customer left of their food on a plate cleared from them, by how much (a
 * quarter of a dish to three: SCRAPS[kind][quarters]): grilled pieces broken off, their browned skin and their pale flesh, a flake or two
 * by them; in the plate's own units on its floor, at the customer's left front (-x, +z; the garnish is at their right: game/guests/leftovers),
 * clear of the sticks and the bones. One mesh a plate in one material (vertex colours: no shader of its own), 40 to 120 faces. (Item 1831: as
 * much bigger as the food's pieces are, the biggest 4.8 cm, and out over the bigger plates' left; SCRAP_ROUND: the round one's drawn smaller
 * than its own units, KIND_SCALE)
 */
export const SCRAP_ROUND = 1.6
export const SCRAPS = (() => {
  if (typeof document === 'undefined') return null
  const of = (x0: number, z0: number, floor: number, k: number, q: number) => {
    const bits = [lump(0.011, 1.5, 3, '#b8834f').rotateY(0.4), lump(0.006, 1.2, 5, '#efe2c6').rotateY(-0.7).translate(0.012, 0, 0.008)]
    if (q >= 2) bits.push(lump(0.01, 1.4, 7, '#a8713f').rotateY(-0.9).translate(-0.011, 0, -0.011), lump(0.005, 1, 9, '#f4f0e6').translate(0.006, 0, -0.016))
    if (q >= 3) bits.push(lump(0.012, 1.6, 11, '#9c6a3c').rotateY(1.2).translate(0.004, 0, 0.017), lump(0.006, 1, 13, '#e9dcc0').translate(-0.017, 0, 0.008))
    return mergeGeometries(bits)!.scale(k, k, k).translate(x0, floor + 0.0015, z0)
  }
  const levels = (x0: number, z0: number, floor: number, k: number) => [null, of(x0, z0, floor, k, 1), of(x0, z0, floor, k, 2), of(x0, z0, floor, k, 3)] as const
  const round = levels(-0.045, 0.038, FLOOR_ROUND, SCRAP_ROUND)
  return { long: levels(-0.125, 0.012, FLOOR_LONG, 1.45), wide: levels(-0.13, 0.052, FLOOR_LONG, 1.45), round, mame: round }
})()
// (made with the rest at load: shown only once someone's left something)
if (SCRAPS) warmLater(new THREE.Mesh(SCRAPS.long[3]!, GARNISH_MAT))
