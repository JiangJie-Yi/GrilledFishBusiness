import type { Station } from '@/data/kitchenDishes'
import type { Lang } from '@/data/i18n'
import type { PlateKind, PlateSpot } from '@/game/service/plateSize'
import * as THREE from 'three'
import type { TakeoutOrder } from '@/game/guests/takeout'
import type { Bite } from '@/game/guests/chew'
import type { WaterTap } from '@/game/service/waterCups'
import { startSkewers, type Skewers } from '@/game/kitchen/skewers'
import type { Lay } from '@/game/kitchen/coalPile'
import { stillSeen } from '@/game/kitchen/chefFlow'
import { RUSH, goneHome } from '@/game/world/shopState'
import { keep } from '@/game/system/hotKeep'
import { emptyKama, type Kama } from '@/game/kitchen/rice'
import type { RiceMix } from '@/game/kitchen/riceKinds'
import type { PrepJob } from '@/game/staff/closedTalk'
import { emptyPot, type Heat, type SoupPot } from '@/game/kitchen/soup'
import { fullStand } from '@/game/kitchen/sakeStand'
import { readTasted, taste } from '@/game/kitchen/sakeTasting'
import type { Gripe } from '@/game/guests/reputation'
import { DRINK_DEFAULT, DRINK_MAX, DRINK_MIN, stepDrinkTemp } from '@/game/stock/fridgeTemp'
import { BOX_SHEETS, keptBoxes } from '@/game/stock/tissues'
import { sharesOf } from '@/game/service/closeUp'
import { freshMeter, type Conditions, type HourLog, type Use } from '@/game/money/utilities'
import { newDrain, pour } from '@/game/world/drain'
import type { CoalPace } from '@/game/kitchen/fireTend'
import type { HearthRole } from '@/game/kitchen/hearthGuard'
import { LEAF_OUT } from '@/game/staff/gateSwing'
import type { NearOf } from '@/game/staff/keptOff'
import { glowLeave, glowOnly, HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, figureCursorOn, setTip } from '@/scene/interact/hoverTip'
import { LENS_CURSOR } from '@/scene/interact/pointerArt'
import { changeTill, drawerFrom, openingFloat, type DrawerCash, type Tab } from '@/game/money/till'
import { payWithSpare, spareStart, type Spare } from '@/game/money/spareCash'
import { newSafeBox, type SafeBox } from '@/game/money/safeBox'
import { treatOf, type CalmKind } from '@/game/guests/calm'
import { drinkPick, soldTo } from '@/game/guests/drinkPick'
import type { CalmSide, NoSide } from '@/game/guests/calmSide'
import type { Dryer, Drain } from '@/game/service/plates'
import { LOW_SET, noPlates, plateStore, RACK_SET } from '@/game/service/plateKinds'
import { SETTING } from '@/game/service/placeSetting'
import { cabinetAtStart, noWares, type Wares } from '@/game/service/ware'
import { PILE_START } from '@/game/service/sinkPile'
import type { Flower } from '@/game/world/shrineFlowers'
import { freshRoom } from '@/game/guests/restroom'
import { emptyBasin } from '@/game/service/basin'
import { SOAP_FULL, TOWEL_FULL } from '@/game/guests/washroom'
import { emptyFridge, moveBetween, putInPlace, readDrinks, startBack, takeFromPlace, writeDrinks, type Back, type Places } from '@/game/stock/drinkStock'
import { askedHome, askFor, askLeft, askNotFor, type DrinkAsk } from '@/game/stock/drinkAsk'
import { emptyBins, type BinKind, type Bins } from '@/game/service/bins'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'
import { ROLL_SLIPS } from '@/game/money/receipts'
import { CLEANER_SCRUBS, DISH_SOAP, DISH_SOAP_SQUEEZES, TOILET_CLEANER, takeDose } from '@/game/stock/household'
import { SPONGE, SPONGE_PLATES } from '@/game/stock/consumables'
import { SOAP_PUMP } from '@/game/service/handWash'
import { bookBath, newBathQueue, settleFor } from '@/game/staff/dormBath'
import type { StoolRest } from '@/game/staff/stoolTidy'
import { newDue, readyFor, stillDue } from '@/game/staff/ownerDue'
import { minutesNow } from '@/ui/kit/clockStore'
import { GAME_SPEED } from '@/scene/kit/speed'
import { yen as ofYen } from '@/data/osaka'
import { PAY_AT_X, PAY_FOOT_X, PAY_ROUND, PAY_STEP_Z, PAY_TURN } from '@/game/world/payStep'
import { currencyNow, moneyFigure, onCurrency } from '@/data/currency'
import { unitsOf } from '@/data/cash'
import { replaces } from '@/scene/kit/hot'
import { CAT_FISH, type MealKit, type MealStep } from '@/game/world/catMeal'
/** (item 1096, the owner's 「看到畫面中的紅線，我需要等比例均減，已符合角色人物的比例尺」, a red line up the wall from its top to the floor)
 * the room's heights in the people's measure: its walls and all on them, its doorways, the lamps hung in it and the drinks fridges (item
 * 1097, 「最後飲料櫃也得調整」) this much of what they were, what's hung on them this much the size: the walls stood 4.6 in the world over the
 * floor to the staff's 1.75 to 1.9 (2.5 times them), the doors 2.3 times, the fridges 2.4 (dining/base's WALL_H, WAINSCOT, WC_H). (Item 1102,
 * the owner's 「整體比例不勻稱…東西要有一定尺規，不能太誇張」「請先量好在調整」: at 0.6 (tests/e2e/_ruler1102.mjs) the walls were 1.56 times
 * the staff, the boss's head (on the kitchen's dais) 0.81 under their top: the pendants' shades 8 cm over it, the shrine's table 5; and the
 * drinks fridge as made less its shelves' bare space (item 1101, 1.62) stood 0.24 over them. 0.75: 1.95 times the staff, the fridge's top in
 * the frieze's band as it was, 1.5 over the heads) */
export const ROOM_K = 0.75

/*
 * Where the customers sit: one or more counters, each a straight run of stools. A counter is given by its middle
 * (`at`, on the floor), the way it runs (`along`) and the way across it toward the cook (`lay`); its customers sit on
 * the far side, facing the cook. (along × up = lay, so every counter's frame turns the same way.) Behind each row of
 * stools runs an aisle, and the customers walk in along the aisles, never through the stools.
 */
export type Counter = { at: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3; length: number; seats: number
  /** how far apart its stools are; its length over its seats if not given */
  pitch?: number
  /** its stools moved along it this far from evenly spaced about its middle (clear of a gate at one end) */
  shift?: number
  /** how far behind its middle line its wall stands (FLOOR_FAR unless it's further back, to make room by it) */
  far?: number
  /** how far behind its middle line those walking its aisle go (AISLE unless it's drawn in, clear of what stands against its wall; the wall
   * stays where AISLE puts it) */
  aisle?: number
  /** (item 1678) how far it was slid along -along with the kitchen, away from the till toward the drinks fridges (KITCHEN_SLIDE): what the room
   * round its end goes by (the till, the genkan, the door, the room's end) stays where it was laid out (roomEnd) */
  slid?: number
  /** (item 1965) how far its top goes on past its own far end, into the other counter it runs on to: the corner the two share, there to set things down on */
  joins?: number }
/** (item 1965) how many places each counter has: the long one's, the side one's */
export const SEATS_PER: readonly number[] = [5, 5]
export type Seat = {
  /** the place's middle on the counter's line (y 0): what's laid there goes by it (PLACE) */
  mid: THREE.Vector3
  /** on the counter top (y 0: set the top's height yourself): where the plate goes */
  plate: THREE.Vector3
  /** the stool, on the floor */
  stool: THREE.Vector3
  /** the aisle just behind the stool */
  aisle: THREE.Vector3
  /** which way the customer faces sat down */
  yaw: number
  along: THREE.Vector3
  lay: THREE.Vector3
  counter: number
}

/** how far behind the counter's middle line the stools stand, and the aisle behind them (0.58: at 0.5 a sitter's big head, turned about,
 * went into the top's edge) */
export const SIT_BACK = 0.58
export const AISLE = 1.15
/**
 * Where each thing at a place stands, from the place's middle on the counter's line (along: + toward the customer's left as they sit;
 * lay: + toward the cook): the plate a little back from the middle, the chopsticks across before it, the soy dish behind on the left
 * (the owner's), what they drink behind on the right, and the soy bottle and wasabi that each two places share, at the back between them.
 * (item 1689: the plate, chopsticks, soy dish and soup bowl from game/service/placeSetting's SETTING, `soup` its lay (along, the other side
 * of the plate from the soy: GuestBar3D's soupSpotOf); the drink and its cup there too, by drinkSpots, on the soup's side)
 */
// (`rack`: the soy pot and wasabi each two places share hung on the lip's face over the counter (its customer side, the lip 0.28 and 0.06
// thick), their little basket under it (`basket`: along from midway between the two, lay; item 334, the owner's, 2026-11-18: 「醬料用掛的、垃圾桶在它下面」; item 1965:
// back by the lip, its foot in the strip of wood between the two's papers, clear of the one's soy dish and the other's soup and drink, the places nearer together))
export const PLACE = { plate: SETTING.plate, chop: SETTING.chop, sauce: SETTING.sauce, soup: SETTING.soup[1], shared: 0.17, rack: 0.25, basket: [-0.0125, 0.172] as const }
/** (item 1965, the owner's 「有必要可稍微調整模型寬」) where each counter's top begins on its customers' side, before its middle line (lay): the long one's 3 cm further out than it was,
 * as deep as the side one's (whose edge is square with the long one's end): a server's tray put down before the papers, the places nearer together, stands most of the way on it */
export const BAR_EDGE = -0.341
/** along the counter, from its middle: where the soy bottle and the seven spice each two places share stand, midway between the two (item 1965: one between every two places
 * next to each other, not at every second gap: game/service/closeUp's shareOf) */
export const sharedAlong = (c: Counter) => Array.from({ length: sharesOf(c.seats) }, (_, k) => seatAlong(c, k) + (c.seats > 1 ? (seatAlong(c, k + 1) - seatAlong(c, k)) / 2 : -0.31))
/** the customers' floor runs from this far toward the cook from a counter's middle line (under the bar, up to its
 * cook's edge's reach) back to the wall behind the aisle; the kitchen's floor starts where it stops */
export const FLOOR_NEAR = 0.42
export const FLOOR_FAR = -(AISLE + 0.5)
/** where a counter's wall stands, behind its middle line */
export const farOf = (c: Counter) => c.far ?? FLOOR_FAR
/** how far behind a counter's middle line its aisle's walkers go */
export const aisleOf = (c: Counter) => c.aisle ?? AISLE
/**
 * (item 1678, the owner's 「這樣不對吧! 門應該夠走，先算一下，如果不夠再把整個廚房區域往旁邊移，你先量一下。」) How far the whole kitchen
 * (both counters, their stools and places and lamps, the kitchen's floor and all on it, the cook table and the hearth) is slid along the
 * first counter, away from the till toward the drinks fridges. The way in through the first gate, between the till counter and the
 * counter's end (the rice warmer's cabinet past it inside), was 0.48 across (0.96 in the scene, 0.43 under the bar top's lip): the boss
 * is 1.0 to 1.26 across as he walks, his hands at his sides, and squeezed through it between the miso pot and the till (the owner's
 * picture; tests/e2e/_door1678.mjs, _room1678.mjs outside git). Slid 0.2 it's 0.68 (1.36), its door as wide (BAR_GATES); the side
 * counter's aisle 0.5 off the fridges' fronts before, 0.39 after (its aisle drawn in as the long counter's). The room round it stays
 * where it was: its floor and walls, the genkan, the till, the door (roomEnd), the side wall with the fridges and the toilets (the side
 * counter's `far`); the kitchen's own frame (Roasting's) slides with it in the scene (KITCHEN_SLID)
 */
export const KITCHEN_SLIDE = 0.2
/** (item 1678) where a counter's end stood along it, from its middle, before it was slid with the kitchen: what the room round it goes by */
export const roomEnd = (c: Counter) => c.length / 2 + (c.slid ?? 0)

/**
 * The seats with a customer's plate set down at them just now (GuestBar3D keeps it, every frame): what's grilled for
 * someone is only carried over once their plate's there, so it never lands on the bare bar before it.
 */
export const PLATES_SET = keep(import.meta.hot, 'PLATES_SET', new Set<number>())
/**
 * The stools someone's at in the 3D room just now (GuestBar3D): sat there, on their way to it, away at the toilet, or
 * still getting up and going. Nobody new is given one of these, though the shop's done with whoever had it.
 */
export const SEATS_TAKEN = keep(import.meta.hot, 'SEATS_TAKEN', new Set<number>())
/** the stools someone's sitting on just now (GuestBar3D): their drawer's theirs, not to be pulled out under them; one taken by someone away at
 * the toilet or the fridge, or on their way in or out, isn't (item 269, the owner's: 「可是沒人啊，不能開」) */
export const SEATS_SAT = keep(import.meta.hot, 'SEATS_SAT', new Set<number>())
/** a customer gone to their drawer for a tissue (item 269: 「我都沒看到有客人打開抽屜用衛生紙」): the seat, and when (performance.now()); the
 * drawer slides out, a tissue's drawn up out of the box, and it's pushed back */
export const DRAWER_KICK = keep(import.meta.hot, 'DRAWER_KICK', new Map<number, number>())
/** how long a customer's reach to their drawer for a tissue takes (ms), before they wipe their mouth with it */
export const TISSUE_REACH_MS = 800
/** the places whose chopsticks are up: their customer's eating (GuestBar3D fills it each frame; Roasting's BarChopsticks takes those pairs
 * off their rests, FolkFigure has them in the hand) */
export const CHOPS_UP = keep(import.meta.hot, 'CHOPS_UP', new Set<number>())
/** the customers with food before them just now, on their own plate at the bar (Roasting keeps it): only they're drawn eating, chopsticks in
 * hand (the owner's: waiting for the next dish, they went on picking at an empty plate) */
export const FED = keep(import.meta.hot, 'FED', new Set<number>())
/** (item 1870) the customers with the shared soy or seven spice in hand just now (guestbar/condiments keeps it): their food lies as it is till it's back */
export const DASHING = keep(import.meta.hot, 'DASHING', new Set<number>())
/** (item 1565) the customers eating what's been set at their place besides (their rice, their soup, a dish from the stove: Roasting's
 * sideUntil, which keeps them till it's eaten): drawn eating it, the rice or the dish with their chopsticks, and up to wipe their mouth only
 * once it's done (they wiped it and got up the moment their last order was set down, uneaten, as the owner saw: 「筷子也沒拿」) */
export const SIDE_EATING = keep(import.meta.hot, 'SIDE_EATING', new Set<number>())
/** (item 838) the customers whose food's done and on its way to them (GuestBar3D: at the serving counter, at the plating place, in a server's
 * hands): not hurried out at closing (Roasting's SHOP.hurry) */
export const ON_ITS_WAY = keep(import.meta.hot, 'ON_ITS_WAY', new Set<number>())
/** (item 1023) of those, the ones whose food a server has in hand now, on the way to their place or putting it down (a plate, the bowls, the
 * tokkuri): as good as set down, so not sent off before it gets there (Roasting's holdsOn) */
export const IN_HAND = keep(import.meta.hot, 'IN_HAND', new Set<number>())
/** how far into the dish they're eating each customer is, in bites (0 to Roasting's BITES_PER_PIECE; a bite's taken out of the food as it
 * passes x.65): kept by Roasting each frame, so their hand's beats go with it, the chopsticks in the food as the bite goes from the plate
 * (item 242) */
export const EAT_PHASE = keep(import.meta.hot, 'EAT_PHASE', new Map<number, number>())
/** (item 1933) and what it's like between their teeth (game/guests/chew's feelOf), kept with it: how their mouthfuls sound */
export const EAT_FEEL = keep(import.meta.hot, 'EAT_FEEL', new Map<number, Bite>())
/** the plates as GuestBar3D draws them (at the plating place, on the tray, before the customers, in the sink): what a piece set down on a plate
 * is rested on, its own surface found by a ray straight down (item 258: the pieces were put at a height worked out for the plates before
 * item 228's, 3 cm over the new ones' faces, a skewer hanging over its plate) */
export const PLATE_FACES = keep(import.meta.hot, 'PLATE_FACES', new Set<THREE.Object3D>())
/** what a customer says they're having, said once they're on their stool (item 203: called out from the doorway as they came in, before
 * they were even welcomed; the kitchen has the order from the door, as ever): their line kept by Roasting, said by GuestBar3D as they sit,
 * through Roasting's own way of saying it */
// (item 1526: and what's to be said back of it (`echo`, the dishes), by the one taking it once they've said it: it was said back as it was placed, as
// they walked in, seconds before they'd sat and said it)
// (`praise`: their verdict's stars, its line held (`lines`) while they were away from their stool, at the fridge or the toilet: said, and
// answered, as they're sat again; `away`, GuestBar3D's: whether they're off their stool just now)
// (`more`, item 1945: the dish more they'll have for whoever's looking after them (`by`), asked for once the rest's been said back, from `at` (performance.now()'s; Infinity: not said yet))
export const SAY_SEATED: { lines: Map<number, string>; echo: Map<number, readonly string[]>; praise: Map<number, number>; more: Map<number, { text: string; by: string; at: number }>
  say: (id: number, text: string) => void; away: (id: number) => boolean
  /** (item 1957) their order sent from their phone, off the card at their place: nothing said, nor said back, its ticket printed at once; how many dishes it's of */
  sent: (id: number) => number } = {
  lines: new Map(), echo: new Map(), praise: new Map(), more: new Map(), say: () => {}, away: () => false, sent: () => 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __fed: FED, __sideEating: SIDE_EATING })
/** the customers whose stomachs something spoiled has upset (game/freshness sickChance): off to the toilet as soon as they can be */
export const SICK = keep(import.meta.hot, 'SICK', new Set<number>())
/**
 * The people about the kitchen (the owner, the cooks, the servers), each figure put in by its own while it's drawn and taken out when it
 * goes: the cook's table's cupboard doors don't swing into anyone stood or passing in front of them (read from their world matrices).
 */
export const KITCHEN_FOLK = keep(import.meta.hot, 'KITCHEN_FOLK', new Set<THREE.Object3D>())
/**
 * Everyone drawn (the owner, the cooks, the servers, the cashier, the stock keeper, the customers, those waiting or come for a takeaway),
 * each figure's own group (the one its way moves), put in by its own as it's drawn, and who they are to the cook table (game/hearthGuard):
 * the owner may stand in his notch, the third cook in his bay, no one else on the table, no one at all in the hearth (Roasting's
 * HearthGuard puts them out of it the last thing before each frame's drawn, after all that moves them). One no longer in the scene is let go.
 */
export const FIGURES = keep(import.meta.hot, 'FIGURES', new Map<THREE.Object3D, HearthRole>())
/**
 * (item 1721's tail, Origin 12-20: a customer getting on or off their stool went 31 cm into the owner stood by it) the customers getting on
 * or off their stools this frame (GuestBar3D lists them as it moves them, the frame's first): the way they step, from where they stand in the
 * aisle to the stool's place (the world's), for the owner stood still by it to give way to, the way they go not moved (roasting/hearthGuard's
 * passRound). STOOL_WAITS: those of them he's still too near (no floor left him to give): they wait for him before stepping (at most
 * STOOL_WAIT_MOST s, then on)
 */
export const STOOL_STEPPERS = keep(import.meta.hot, 'STOOL_STEPPERS', new Map<THREE.Object3D, { a: THREE.Vector3; b: THREE.Vector3 }>())
export const STOOL_WAITS = keep(import.meta.hot, 'STOOL_WAITS', new Set<THREE.Object3D>())
export const STOOL_WAIT_MOST = 2
/** (item 1721's tail, Origin 12-20: one walking in stopped 0.2 off the owner stood still, 32 cm into him for 0.3 s) the customers on their feet
 * this frame (coming in, going, to the toilet and back: GuestBar3D lists them afresh each frame): stopped by him stood still, they're drawn back
 * along the way they came to the first place clear of him (roasting/hearthGuard's passRound), not on their stools */
export const GUESTS_AFOOT = keep(import.meta.hot, 'GUESTS_AFOOT', new Set<THREE.Object3D>())
/** what each of the kitchen's people has in hand this frame (GuestBar3D lists it as it lays it out): the hearth's guard moves it as far as it
 * moves them, so nothing carried is left in the air where they were put out of the cook table from (the owner, 2026-11-15: plates stood over
 * the fire bed and by the lantern) */
export const CARRIED = keep(import.meta.hot, 'CARRIED', new Map<THREE.Object3D, THREE.Object3D[]>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __figures: FIGURES, __carried: CARRIED })

/**
 * Serving through the pass, when there's a server on the floor: what's grilled is put out at the pass (the end of the
 * first counter by the clean plates); a server picks it up there with a plate and carries it to the customer, and
 * sets it down in front of them. Roasting moves the food, GuestBar3D the server and the plates; this is what they tell
 * each other, by the food's key.
 */
/** how fresh each food in the pantry is just now (0..100, game/freshness), kept by the App, read when a dish is tasted */
export const PANTRY = keep(import.meta.hot, 'PANTRY', { fresh: {} as Record<string, number>,
  /** how fresh the portions last used of each food were (game/lots: the stalest lot first): what a dish made of it tastes of */
  used: {} as Record<string, number>,
  /** (item 2032) the goods just put into the stock out of the owner's crate from the market, and how many days fresher they are than the vans' (app/domains/stock takes it) */
  fresher: {} as Record<string, number> })
/** water (and the power heating it) used about the shop since App last metered it (game/utilities' uses: a plate washed, a flush, the
 * washlet, hands washed, the dipper...): App drains it every second into the month's meter */
export const UTILITY: { uses: Partial<Record<Use, number>> } = keep(import.meta.hot, 'UTILITY', { uses: {} })
/** (items 1715, 1716) the meters as they are just now, for the one on the front wall and the one in the yard (decor/meters): the month's
 * meter (what they've counted, the opening day's use and cost), the power drawn just now (W) and the water run over the last tick (litres a
 * minute of the game's clock); the App's metering writes it every second (app/domains/shopSim). (Item 1874, for their panels) what's on just
 * now that draws power, which taps are running, the water of the game's last hour; and what the two meters show, as they're drawn
 * (decor/meters: the count run up to, the disc's turn; -1 not drawn yet) */
export const METER_LIVE = keep(import.meta.hot, 'METER_LIVE', { meter: freshMeter(), watts: 0, lpm: 0, on: null as Conditions | null,
  taps: { sink: false, m: false, f: false }, hour: [] as HourLog, shown: { kwh: -1, turn: 0, m3: -1 } })
/** (item 1717) the water dispenser by the dining room's wall (decor/waterDispenser): the tap `tap` running till `pourUntil` (performance.now()
 * ms; a customer filling a cup, GuestBar3D's 'water' errand); the cups at places, by seat, how much is left in each (drawn there, sipped,
 * cleared with the plates; item 1792: paper ones, out of the tube on the wall, decor/paperCupState), and how many have been drunk since the
 * page was opened */
export const WATER_DISP = keep(import.meta.hot, 'WATER_DISP', {
  pourUntil: 0, tap: 'cold' as WaterTap, drunk: 0, atSeat: new Map<number, { left: number; spot: number }>(),
  /** (item 1777) the tap pushed in for nothing: its bottle and tank run dry (decor/waterJugState), no water running from it */
  dry: false,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __water?: typeof WATER_DISP }).__water = WATER_DISP
/** the water on its way out of the drain at the back (item 764, game/world/drain): run on by the gutter there (guestbar/drain's ShopGutter, item 959) */
export const DRAIN_FLOW = keep(import.meta.hot, 'DRAIN_FLOW', newDrain())
// (what's metered goes down the drain too, a little later (item 764): the flush, the hands washed, the washing-up...)
export const meterWater = (u: Use, n = 1) => { UTILITY.uses[u] = (UTILITY.uses[u] ?? 0) + n; pour(DRAIN_FLOW, u, n) }
/** the cook table's fridges' doors open (for what they draw open) */
export const CUBBY_OPEN = keep(import.meta.hot, 'CUBBY_OPEN', { left: false, right: false })
/** (item 1379) a fridge under the cook table's door in the second cook's hand as he takes something out of it (roasting/crewWalk, game/kitchen/
 * cubbyTake): which of its two (0 the one hinged at its low end along the table, 1 the other; -1 none) and how far it's open (of its whole
 * swing, CUBBY_SWING), said every frame he has it (`at`, performance.now()): let go of, it's the cupboard's own again from where it is.
 * Before, its doors swung part way open by themselves for a second and a half by the wall's clock as he got there */
export const CUBBY_HELD = keep(import.meta.hot, 'CUBBY_HELD', { left: { leaf: -1, k: 0, at: -1e9 }, right: { leaf: -1, k: 0, at: -1e9 } })
/** how far a fridge under the cook table's door swings open (radians, a little past square: roasting/cookTable's doors) */
export const CUBBY_SWING = 1.75
/** (item 1287) how far the staff's door to the stair is slid open now, 0 shut to 1 open (StaffDoor's own, each frame). Item 2026: opened by the hand of whoever goes through it (staff/doorRun),
 * no more held open by anyone's being near it */
export const STAFF_DOOR_HOLD = keep(import.meta.hot, 'STAFF_DOOR_HOLD', { k: 0 })
/**
 * (item 637, the owner's 「交往中拿掉，是說只要住宿是女生，好感度達到一定程度，在睡覺時間上樓有機率會恩愛」) tonight's night together upstairs, as
 * App settled it as the shop shut (game/nightTogether): with whom (none: null) and the business day it was; whether the owner's up there now
 * (Boss sends him up the stair and down again; DormRoom draws him by her), and since when
 */
export const NIGHT_WITH = keep(import.meta.hot, 'NIGHT_WITH', { id: null as string | null, day: -1, up: false, at: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __nightWith: NIGHT_WITH })
/**
 * (item 770, the owner's 「如果有住宿，下班就有機會跟員工培養感情」, its second half: the hour together shown) tonight's hour together after
 * hours with one of those living upstairs (game/staff/afterWork's, set by App as it's chosen): with whom (none: null), doing what (its id),
 * the business day; once the shop's shut they come down by the staff's door to the stool by his fire (CompanionAtBar), and he stays up for
 * it (Boss): whether they're down (the room upstairs leaves them out meanwhile), sat there now, the clock's minute they sat down, and
 * whether it's over (its hour gone by, or the shop opening)
 */
export const UP_WITH = keep(import.meta.hot, 'UP_WITH', { id: null as string | null, act: '', day: -1, down: false, up: false, from: -1, done: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __upWithState: UP_WITH })
/**
 * The shoe cupboard's cubbies (the owner's: a customer's shoes go into one as they come in and out of it as they go): the colour of the
 * shoes in each (by cell, 0..8), when each one's door was last opened for them (performance.now(): open a moment), and where the cupboard
 * stands (the world: the customers turn to it)
 */
/** each place's stool pulled out from the bar this far (the bar's frame, back toward the aisle; GuestBar3D: a customer pulls it out, sits,
 * slides in with it; gets up with it pushed back, and it's pushed home behind them) */
export const SEAT_PULL = keep(import.meta.hot, 'SEAT_PULL', new Map<number, number>())
/** how far in under the counter's top a stool's pushed while its place is empty (the owner's, 2026-11-11: put away under the table), from
 * where it stands sat at: none in SEAT_PULL is put away; its seat clear under the drawer case, its far edge clear of the counter's base */
export const STOOL_TUCK = 0.3
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __seatPull?: unknown }).__seatPull = SEAT_PULL
/** (item 1693, the owner's 「下班後，記得員工要收好椅子」) each stool nobody's at that isn't put away: how far out it was left (SEAT_PULL's
 * terms) and how far turned off square (game/staff/stoolTidy). A customer's own push home a little short of it (leftAs), one taken from it
 * at once as the shop stopped (abandoned); the floor's servers put each away as the shop's left, or in the getting ready (GuestBar3D). While
 * a customer's pulling it out (SEAT_PULL), its turn here is eased square */
export const STOOL_REST = keep(import.meta.hot, 'STOOL_REST', new Map<number, StoolRest>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stoolRest: STOOL_REST })
/** those living upstairs on their way (item 339): when each set foot on the stair coming up after their walk out at the day's end, and when
 * each set off down it as the shop opens (performance.now()); the room upstairs (DormRoom) plays them from these */
export const DORM_LIFE = keep(import.meta.hot, 'DORM_LIFE', { upAt: new Map<string, number>(), downAt: new Map<string, number>() })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dormLife: DORM_LIFE })
/**
 * (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」) the night's turns in the bath upstairs (game/staff/dormBath), one at a time:
 * each of those living in books theirs as they're through the door on their way up from work (bathAfterWork), the owner his as he'd go to
 * bed (Boss); the room upstairs (DormRoom) draws whoever's in theirs, whether or not it's looked at
 */
export const BATH_NIGHT = keep(import.meta.hot, 'BATH_NIGHT', newBathQueue())
/** one living in up from work: their turn tonight, from as soon as they're up and settled (none booked twice a night) */
export const bathAfterWork = (id: string) => bookBath(BATH_NIGHT, id, minutesNow() + settleFor(GAME_SPEED.value), minutesNow())
/** the owner's own turn: whether he's up there for it now (Boss walked him up to the staff's door; the room draws him on from `upMin`, the
 * clock's minute he set foot on the stair), and where he goes once it's over ('bed': down to his futon; 'her': to hers, item 637) */
export const BOSS_BATH = keep(import.meta.hot, 'BOSS_BATH', { up: false, upMin: 0, then: 'bed' as 'bed' | 'her' | 'up' })
/**
 * (item 1557, the owner's 「如果二樓有睡滿兩人，老闆才會下樓睡，不然老闆也會在樓上睡。」) the owner's night upstairs alone, on the room's free
 * futon (game/staff/bossBedUp: those living in on the first in turn): `k` which (-1 none), `on` while he's up there for it (staff/Boss: from
 * the stair's head, out of his bath or changed behind the staff's door, till he's off down it again), `at` since when (performance.now());
 * rooms/DormRoom draws him there. BOSS_BATH's `then` 'up': across the room to it from his bath
 */
export const DORM_FUTONS = keep(import.meta.hot, 'DORM_FUTONS', { k: -1, on: false, at: 0,
  /** (item 1568) when he was woken on it (performance.now(); 0 not), at the quick pace (wanted); when the room had him off it and at its
   * stair (as `wake` then: done); when the room last drew him (its OwnerAlone, while it's looked at) */
  wake: 0, rush: false, left: 0, seen: 0 })
/** (item 1569, dev: tests/e2e/_up1557.mjs) the owner's turning over asleep: none begun (`off`), put at a side (`force`, -1..1; null as it
 * goes), words in his sleep asked for now (`talk`) */
export const TOSS_DEV = keep(import.meta.hot, 'TOSS_DEV', { off: false, force: null as number | null, talk: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __toss: TOSS_DEV })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dormFutons: DORM_FUTONS })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bathNight: BATH_NIGHT, __bossBath: BOSS_BATH })
/** how cross each customer sat waiting for their first dish is getting (item 347, the owner's: 「應該要有生氣的表情與符號，頭上冒煙之類的，比方說員工
 * 動作太慢」): how far through their patience they are (0..1, Roasting each tick), by their id; none, or 0, once their food's come */
export const FUMING = keep(import.meta.hot, 'FUMING', new Map<number, number>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __fuming: FUMING })
/**
 * The rush mat under the rice by the sake (item 717, the owner's 「紅框地板鋪草蓆」): its place in the room floor's own frame (x = -lay, z =
 * along; guestbar/floors' RoomFloor lays it), measured round the rice sacks and the sake barrels as they stand (tests/e2e/_rice717c.mjs:
 * the sacks x -3.215..-2.726, z 2.711..3.849, the barrels x -4.394..-3.31, z 2.824..3.816), 5 cm out from them, in 1 cm from the floor's
 * dark edging along its open side and its end (0.04 wide), clear of the willow's pot (from x -2.545); and how thick it is: the sacks and
 * the barrels stood on it that much higher (DiningRoom), not sunk into it. Run on into the room to 1 cm short of the floor's seam (item 742,
 * the owner's 「草蓆要延伸」, a red box over the strip of boards left between it and that seam: it began 5 cm in front of the sacks)
 */
export const RICE_MAT = { x: [-4.42, -2.68] as [number, number], z: [2.41, 3.67] as [number, number], t: 0.006 }
export const SHOE_CELLS = keep(import.meta.hot, 'SHOE_CELLS', { shoes: new Map<number, string>(), kick: new Map<number, number>(), at: new THREE.Vector3(), ready: false,
  /** (item 1106) each cubby's door's handle (its free edge's middle, shut; the world's) and the way out of the cupboard's front (level) */
  handle: [] as THREE.Vector3[], out: new THREE.Vector3(0, 0, 1) })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __shoes?: typeof SHOE_CELLS }).__shoes = SHOE_CELLS
export const TISSUES_KEY = 'jgs-tissues-1'
/** each place's box of tissues (sheets left; game/tissues): a customer takes a few as they finish, the owner one at a time from the
 * drawer; swapped for a full box from the spares before each opening (App); kept in the browser (item 1671: at the save points, with the
 * rest of the game: game/system/savePoint) */
export const TISSUES: { boxes: number[] } = keep(import.meta.hot, 'TISSUES', { boxes: (() => {
  try { const v = JSON.parse(keptText(TISSUES_KEY) ?? 'null'); if (Array.isArray(v) && v.length && v.every((n) => typeof n === 'number')) return keptBoxes(v as number[], SEATS_PER) } catch { /* (none kept) */ }
  return []
})() })
// (item 1965: every place's, however many have been pulled from: how many there are says which way the places were laid as it was kept)
keepsInSave(TISSUES_KEY, () => JSON.stringify(SEATS_PER.flatMap((n) => Array.from({ length: n })).map((_, i) => tissuesAt(i))))
/** a place's box (full, for a place never seen before) */
export const tissuesAt = (seat: number) => TISSUES.boxes[seat] ?? BOX_SHEETS
export function setTissues(seat: number, sheets: number) {
  while (TISSUES.boxes.length <= seat) TISSUES.boxes.push(BOX_SHEETS)
  TISSUES.boxes[seat] = sheets
}
/** what's put each customer out while they're here (game/reputation's gripes), for their visit's score as they go (Roasting) */
export const GRIPES = keep(import.meta.hot, 'GRIPES', new Map<number, Set<Gripe>>())
export const gripe = (id: number, g: Gripe, where?: { x: number; z: number }) => {
  const s = GRIPES.get(id) ?? new Set<Gripe>(); s.add(g); GRIPES.set(id, s)
  // (item 1118: where they complained, their seat, for the staff near it to hear)
  if (g === 'wait') { RUSH.at = performance.now(); RUSH.x = where?.x ?? NaN; RUSH.z = where?.z ?? NaN }
}
/** a gripe that comes after a customer's visit's been scored (at the till, paying: no receipt), added to it by App, and said */
export const LATE_GRIPE: { add: (id: number, g: Gripe) => void } = { add: gripe }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __lateGripe?: typeof LATE_GRIPE }).__lateGripe = LATE_GRIPE
/** the receipt printer's roll (game/receipts): slips left on it; `ver` counts its changes, for the stock's panel to follow */
export const PRINTER = keep(import.meta.hot, 'PRINTER', { slips: ROLL_SLIPS, ver: 0 })
// (item 1751: kept over a hot update, as the pantry's listeners below)
const printerSubs = keep(import.meta.hot, 'printerSubs', new Set<() => void>())
export const onPrinter = (f: () => void) => { printerSubs.add(f); return () => { printerSubs.delete(f) } }
export function setPrinter(slips: number) { if (PRINTER.slips === slips) return; PRINTER.slips = slips; PRINTER.ver++; printerSubs.forEach((f) => f()) }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __printer?: typeof PRINTER }).__printer = PRINTER
/** the shop's fifty iron skewers (game/skewers): clean in the holder, dirty in the used tray, carried to the sink; `inUse`, those on food now
 * (Roasting counts them each frame) */
export const SKEWERS: { s: Skewers; inUse: number } = keep(import.meta.hot, 'SKEWERS', { s: startSkewers(), inUse: 0 })
/** the skewers just pulled out of the food as it's plated (the owner's, 2026-11-11: the chef pulls them and drops them in the used bucket):
 * where each was (the world) and when (performance.now()); SkewerStore flies each into the used bucket and lets it go */
export const PULLED: { from: THREE.Vector3; at: number }[] = keep(import.meta.hot, 'PULLED', [])
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __skewers?: typeof SKEWERS }).__skewers = SKEWERS
/** what takes the owner off his place at the fire: out on the floor serving (no server hired: he carries the plates, clears them and takes
 * the washed ones back himself, the owner's: nothing flies), washing up at the sink, the third cook's rounds with none hired; out to the
 * stone lantern before the way in to light its candle (item 1365, guestbar/lanternRound); round to the crate to put charcoal on his fire (item
 * 1832); to the rice-ball counter, to put it away or set it out with no cook in to (item 1972, guestbar/ownerCare); of an afternoon to get the hearth ready (item 2025, guestbar/hearthTrip);
 * to the wall by the way in with what's come for it, the shop shut (item 2034, guestbar/wallRound) */
export type OwnerJob = 'serve' | 'wash' | 'plate' | 'lantern' | 'coal' | 'fan' | 'care' | 'fish' | 'hearth' | 'boxes' | 'box' | 'meal' | 'market' | 'wall' | 'sack'
/**
 * The owner off his place at the fire, and what for: GuestBar3D walks a figure of him for that job; Roasting's (Boss), at his place in the
 * kitchen, is hidden meanwhile. `by`: the one job that has him (item 216, the owner's 「老闆會引分身」: the three each set and cleared the one
 * flag and drew him each their own way, and the serving one was shown whenever he was out for anything: with no server hired and the player's
 * washing up handed to him, one owner washed at the sink while another stood by the pass). Only that job's figure of him is drawn, and no
 * other's started till he's back from it.
 * `own` (item 1836): his figure at his place, shown or hidden as a job takes him or lets him go, in the same frame as that job's figure of him: his own loop,
 * which runs before theirs, saw to it a frame late, two of him drawn for that frame as he set off and none as he came back
 */
export const OWNER_OUT: { on: boolean; by: OwnerJob | null; own?: { visible: boolean } | null } = keep(import.meta.hot, 'OWNER_OUT', { on: false, by: null, own: null })
/**
 * (item 1057, the owner's 「當我把老闆位移時，我再把玻璃瓶飲料類打碎，它會瞬間順移」) whether the owner's away from his place at the fire just
 * now (Boss's, each frame): carried by the pointer or let down away from it, on his way back, walked by the keys, off to taste or drink
 * something, at his futon. GuestBar3D sends him out on none of his jobs (OWNER_OUT) meanwhile: its figure of him for them sets off from
 * his place, so the one put down across the room was hidden and he stood at his place at once, out to sweep the glass up from there
 */
export const BOSS_AWAY = keep(import.meta.hot, 'BOSS_AWAY', { on: false, rule: true })
/** whether he's away from his place, as the floor's jobs take it (dev: `__bossAwayGate.rule = false` as before item 1057, sent out regardless) */
export const bossAway = () => BOSS_AWAY.rule && BOSS_AWAY.on
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __bossAwayGate?: typeof BOSS_AWAY }).__bossAwayGate = BOSS_AWAY
/** the owner's futon (item 444, game/bossStamina): its size (the bar's units: he stands about 1.0 tall in them), how far into the room from
 * the staff's door its middle lies and how far along the wall toward the corner; his way there from his fire and where its foot and its head
 * lie (Roasting's BossBedWays, in the grill's frame: `frame` that frame's group); whether he's wanted (the shop open), when the player last
 * came to his fire; and how far through laying it down, getting in and folding it away it is (Boss writes it, BossFuton draws it). Where
 * it goes (item 561, the owner's box drawn on the floor, 「睡覺位置看要不要改在這」): its middle 0.51 into the room and 1.2 along the wall
 * the other way from the corner (the open floor right of the door as one looks from the bar; it was 0.46 in and 0.1 toward the corner, by
 * the potted bamboo), searched round from there for the nearest place it lies clear (Roasting's floorMap). (item 1557) `quiltW` the quilt's
 * width laid out over him (blender/futon.py's KW): wider than the mattress, out past it either side in the air (the owner's shot: over the
 * kabuto's stand beside it), so the place is found clear as wide as that. (item 2030: 0.42 in and 1.435 along till then, its foot and the
 * quilt's corner 25 cm into that stand all the same: midway between the door's strip and the stand now, and clear of the door's sill down the
 * wall behind it and of its panel slid open there) */
export const FUTON = { W: 0.62, L: 1.25, top: 0.07, out: 0.51, along: -1.2, quiltW: 0.78 }
/** (item 2030) how far either way from its middle a place has to be clear for it (the bar's units; bossBed's futonFits): a hand past the
 * mattress all round. Its quilt hangs out further at the sides, 9 cm over the floor: nearly to its hem, no hand's margin past that (the map's
 * squares are 5 cm): the sill the staff's door runs in now (item 2018) is 22 cm out from the wall, the first stool's seat 1.81 m out where it's
 * sat at, the quilt 1.56 m wide; with 6 cm past the hem as well, there was no room for it between them */
export const FUTON_ROOM = { wide: Math.max(FUTON.W / 2 + 0.03, FUTON.quiltW / 2 - 0.02), long: FUTON.L / 2 + 0.03 }
/** (item 1287) the owner's ways from his fire (Roasting's BossBedWays, in the grill's frame): `path` to where he stands at his futon's foot to
 * lay it out, `up` to the staff's door and through it (his bath, item 1244; the room upstairs, item 637), `down` from behind that door to where
 * he stands at his futon (down from his bath); where its foot and its head lie, the door (behind it, at the stair's foot) and the floor before
 * it */
export type BossBedWay = { path: THREE.Vector3[]; up: THREE.Vector3[]; down: THREE.Vector3[]; foot: THREE.Vector3; head: THREE.Vector3; door: THREE.Vector3; doorFront: THREE.Vector3 }
export const BOSS_BED = keep(import.meta.hot, 'BOSS_BED', {
  frame: null as THREE.Object3D | null,
  /** (and the staff's door, on the floor in the bar's frame, and the floor before it: his way up the stair, item 637) */
  way: null as ((fromGrill: THREE.Vector3) => BossBedWay | null) | null,
  /** (item 652, the owner's 「老闆被拖曳是可以放下位置的」) where he comes down, let go off his round's line at a place (the grill's frame): there
   * if he'd stand clear on the floor (in the shop, not in the genkan, nothing where his feet go, all on one level), else the nearest place
   * round it that is, within a metre; null if there's none (Roasting's BossBedWays). Worked out over a few frames (its map's a few
   * milliseconds a frame), handed to `done`; the function it gives back calls it off */
  drop: null as ((atGrill: THREE.Vector3, done: (spot: THREE.Vector3 | null) => void) => () => void) | null,
  /** his way back to his place from where he's been put (the grill's frame, on the floor): across the kitchen round what's in it, or from
   * out in the room along the aisle to the nearer of the bar's gates and in through it, as the crew go */
  home: null as ((fromGrill: THREE.Vector3, toGrill: THREE.Vector3) => THREE.Vector3[] | null) | null,
  wanted: false,
  /** (item 802) where he is while the player walks him by the keys (the world's; null while not): the bar's gates swing open for him as he
   * comes up to one, as they do for the crew (roasting/barGate) */
  drivenAt: null as THREE.Vector3 | null,
  /** (item 659) on his way home now, back to his place from where he was put down (Boss): those standing in his way stand aside for him
   * (Roasting's HearthGuard), the customers walking step round him (GuestBar3D's step aside) */
  passing: false,
  /** (item 1721) stood still out on the floor (or waiting his turn just inside the first gate), not on his way anywhere (Roasting's HearthGuard's
   * going round): the customers walking step round him as they do round him on his way home (GuestBar3D's step aside) */
  stood: false,
  /** (item 659) his way home as it's set out (the world's): those in it stand aside off it */
  wayW: [] as THREE.Vector3[],
  /** (item 659) whether one could stand at a point (the world's) on the shop's floor map (Roasting's BossBedWays, once it's made): his
   * walking squares, or (`half`) a body that wide each way (one turned sideways to let him by) */
  clear: null as ((w: THREE.Vector3, half?: number) => boolean) | null,
  /** (item 676) whether something stands at a point (the world's) on the shop's floor map, a square `half` each way round it (nothing
   * there, or no map made yet: false) */
  taken: null as ((w: THREE.Vector3, half: number) => boolean) | null,
  /** (item 1476) whether a round body `r` each way round a point (the world's) stands clear on the shop's floor map (all that stands there up to
   * his height), in the room, not in the genkan (game/roundClear); no map yet: false */
  round: null as ((w: THREE.Vector3, r: number) => boolean) | null,
  /** (item 1950) each thing within `r` of a place (the world's) that stands on the shop's floor, up to his height, the walls among it, where it's nearest: how
   * far off it is, and the way straight off it (a unit long), into `out`; how many (no map yet: none) (Roasting's BossBedWays) */
  near: null as NearOf | null,
  /** (item 1476) whether something stands there at his hands' height (the world's point, a square `half` each way round it): the shop's floor
   * map again, of only what's in the band his hands are in (bossBed's HANDS_BAND), not the kitchen's floor's step up nor a mat (the other one
   * from the floor up: the kitchen floor's edge a line of taken squares the kitchen's whole length); the other one's till it's made */
  handsTaken: null as ((w: THREE.Vector3, half: number) => boolean) | null,
  /** (item 696) a way across the room's floor round all that stands there (the world's points: from `a` to `b`), on the shop's map once
   * it's made (Roasting's BossBedWays' roomWay); null with no map yet or no way */
  route: null as ((a: THREE.Vector3, b: THREE.Vector3) => THREE.Vector3[] | null) | null,
  /** (item 1213) his way to the till's chair after closing, as the cashier comes and goes by it (roasting/crew's crewWayOut, the other way):
   * from where he is (the grill's frame) across the kitchen round what's in it to the cashier's turn-off, then to the cashier's place behind
   * the chair, on the floor; the chair's seat (its top's middle) and which way it faces, the grill's frame too; null with no chair in the
   * room or no way across the kitchen yet (Roasting's BossBedWays) */
  till: null as ((fromGrill: THREE.Vector3) => { path: THREE.Vector3[]; seat: THREE.Vector3; face: THREE.Vector3 } | null) | null,
  /** (item 1204) his way out to a cat calling at the shop's door (CAT_FEED): from where he is (the grill's frame) across the kitchen round what's
   * in it to the first counter's gate, through it, along the aisle to the door, out through its open way and down its steps, out onto the
   * street's line and along it to where he crouches (`standW`, the world's); its points on the floors, the steps and the street's earth as
   * they are (`groundW`: the earth's height under a point of the world's, the stepping stone's where it's on it), the grill's frame; null with
   * no way across the kitchen yet (Roasting's BossBedWays) */
  cat: null as ((fromGrill: THREE.Vector3, standW: THREE.Vector3, groundW: ((w: THREE.Vector3) => number) | null) => THREE.Vector3[] | null) | null,
  /** (item 1811) his way to the stock room for a new candle for the stone lantern, from where he is (the grill's frame): out by the side counter's gate and
   * straight over the aisle in at its doorway, to where he stands just inside it at the supplies' stack (`to`; its last three points before the doorway,
   * in it, and that spot); and from there out again and round by the aisles to his way out to the lantern along the first counter's (`on`: its first three
   * points that spot, in the doorway, before it; its last on BOSS_BED.cat's way), all on the floors; null with no stock room or no way yet (BossBedWays) */
  store: null as ((fromGrill: THREE.Vector3) => { to: THREE.Vector3[]; on: THREE.Vector3[] } | null) | null,
  /** when the player last came to his fire (the hearth's view, the shop shut: they'll be cooking by hand with him), performance.now() */
  callAt: -1,
  /** (item 1364, the owner's 「折好的被子改成抱著走」) and of a morning, folded, how far he's taken it up in his arms (`held`, game/bossStamina's
   * liftPose: 0 lying where it was folded, 1 held before his belly as he carries it to the staff's door) and how hard he hugs it (`hug`: its
   * quilt's sides pressed in to the mattress's); while it's held (`held` over 0) Boss puts it where his arms have it each frame as he's drawn
   * (`obj`: BossFuton's group, the futon's own frame), not BossFuton where it lay. (Item 1475, the owner's 「不准穿模」) `head`: laid out
   * from its head end tonight (he stands off its head to spread it, and steps on there: game/staff/layFromHead), its mattress spread from
   * there along to its foot, the quilt's fold going with the spreading end (else from its foot, as it's folded of a morning) */
  futon: { on: false, foot: new THREE.Vector3(), yaw: 0, unroll: 0, pillow: 0, cover: 0, turned: 0, fold: 0, held: 0, hug: 0, head: false, obj: null as THREE.Object3D | null },
})
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __bossBed?: typeof BOSS_BED }).__bossBed = BOSS_BED
/**
 * (item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) one of the neighbourhood's cats come to the door to be
 * fed (guestbar/strayCat's, game/world/catFeed) and the owner going out to it with a sardine (staff/Boss's), between them; the world's points.
 * The cat's: whether it's sat calling (`call`, from its sitting down by the door till it's fed or gives up) and since when; where it sits
 * (`at`), where he crouches to it and where the fish goes down before it (`stand`, `fish`: on the street's earth), which way from him it is
 * (`toCat`, level, of length one); the tops of its head and its back as they are each frame (on its fur: his hand strokes it); how much of the fish it's eaten (0..1); its visit
 * over (`gone`: fed and on its way, or given up waiting); the earth's height under a point (`groundW`: the stepping stone's where it's on it).
 * His: whether he's free to come out to one (`free`: the shop shut, at his fire with nothing asked of him: a cat comes to be fed only then),
 * on his way out to it or out there (`coming`), where he is meanwhile (`boss`), the fish put down before it (`down`).
 * (Item 1225, the owner's 「超怪，盤子都沒有」) The fish goes out on a plate (guestbar/catPlate): where it's to lie on the street (`plateAt`
 * its foot's middle, `plateQ` its turn: its +z toward the cat), the fish on it (`fishAt`); `down` the plate (the fish on it) lying there,
 * from his letting go of it till he takes it up again (left there if he's called in first: he goes out for it once he's free).
 * (Items 1226, 1306) when he last said his fond word to it, stroking it (`petAt`, performance.now()'s ms): it pushes its head up into his
 * hand, chirps, and its hearts go up
 */
export const CAT_FEED = keep(import.meta.hot, 'CAT_FEED', {
  call: false, since: 0,
  at: new THREE.Vector3(), stand: new THREE.Vector3(), fish: new THREE.Vector3(), toCat: new THREE.Vector3(0, 0, 1), head: new THREE.Vector3(),
  /** (its back between its shoulders, each frame, his hand on it as it eats; the fish as it's to lie on the street, its whole matrix: his
   * copy in his hand put down to just that, the cat's shown there as he lets go) */
  back: new THREE.Vector3(), fishAt: new THREE.Matrix4(),
  plateAt: new THREE.Vector3(), plateQ: new THREE.Quaternion(),
  eaten: 0, gone: false, groundW: null as ((w: THREE.Vector3) => number) | null,
  free: false, coming: false, boss: new THREE.Vector3(), down: false, petAt: 0,
  /** (item 1354) the cats' visits counted as each comes (guestbar/strayCat); the visit whose cat's sat by the door looking in just now (0 none)
   * and how far along the front it sits from the door's middle: staff/Boss says something seeing it, once a visit */
  visits: 0, sat: 0, satFrom: 0,
  /** (item 1367, the owner's 「玩耍或是在地上打滾給老闆摸」) fed, its roll over for him (game/world/catFeed's FedRoll: none, coming (eating
   * still, or rolling over), on its back), its belly's middle on its fur as it lies there (the world's, each frame: his hand rubs it), and
   * whether he's done rubbing it (it gets up then) */
  roll: 'no' as 'no' | 'coming' | 'belly', belly: new THREE.Vector3(), rubbed: false,
  /** (item 1851) his hand on its belly just now (it answers it: guestbar/catMoves' overPose) */
  rubbing: false,
  /** (item 1893) the way out to the street from the shop's front there, level: he turns to it as he strokes it */
  street: new THREE.Vector3(0, 0, 1),
})
// (a page kept from before item 1354)
CAT_FEED.visits ??= 0
CAT_FEED.sat ??= 0
CAT_FEED.satFrom ??= 0
// (and from before item 1367)
CAT_FEED.roll ??= 'no'
CAT_FEED.belly ??= new THREE.Vector3()
CAT_FEED.rubbed ??= false
// (and from before item 1893)
CAT_FEED.street ??= new THREE.Vector3(0, 0, 1)
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __catFeed?: typeof CAT_FEED }).__catFeed = CAT_FEED
/**
 * (item 1995, the owner's 「然後老闆會現烤一隻給牠。(會真從冷凍庫拿) 需符合實際」) the cat's fish on its way from the freezer to its plate (game/world/catMeal's steps): asked for by staff/Boss as he hears
 * it, fetched by guestbar/fishRun, put on the board, over the fire and onto the plate by Roasting (its runSelfGrill), taken out by staff/Boss. `id` which fish; `kit` what the kitchen has for it, as
 * Roasting last looked; `forS`, how long he's been at it (his pace's seconds); `done`, how done it came off; `visit`, `told`: the cat's call (CAT_FEED.since) it's for, and the one he's told there's
 * none; `foot`, `turn`: the cat's plate on his table (the world's: its foot's middle, its turn); `plate`, out there: where the fish lies on it (its middle, its turn in guestbar/catFish's frame)
 */
export const CAT_MEAL = keep(import.meta.hot, 'CAT_MEAL', { step: 'no' as MealStep, id: CAT_FISH[0] as string, forS: 0, done: 0,
  kit: { fire: false, rod: false, clear: false, fish: null } as MealKit, visit: 0, told: 0, foot: new THREE.Vector3(), turn: new THREE.Quaternion(),
  plate: { on: false, at: new THREE.Vector3(), q: new THREE.Quaternion() } })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __catMeal: CAT_MEAL })
/**
 * (item 1680, the owner's 「如果老闆出門有看到貓，記得摸一下貓。」) a stray cat out on the street (guestbar/strayCat's) and the owner out on his
 * round to the stone lantern (guestbar/lanternRound's) going over to it to stroke it (game/world/catPet), between them; the world's points.
 * The cat's, each frame: whether there's one out that may be stroked just now (`ok`: on the front's strip, shown, on its feet, not being fed,
 * in the rain, up on the dumpster, playing or startled off), its visit (CAT_FEED.visits as it came), where it is (`at`) and where he'd crouch
 * beside it (`stand`: on the side he's coming from (`boss`), out of the door's way), the tops of its head and its back (on its fur: his hand
 * strokes it). His: on his way to it or at it (`coming`: it waits for him, turned to him, its tail up, and minds no one else), where he is
 * (`boss`), when he last began a stroke (`petAt`, performance.now()'s ms: it pushes its head up into his hand, a chirp, its hearts up), and
 * whether it's gone off (`gone`: waited too long for him, or its visit's over: he goes on with his round)
 */
export const CAT_PET = keep(import.meta.hot, 'CAT_PET', {
  ok: false, visit: 0, at: new THREE.Vector3(), stand: new THREE.Vector3(), head: new THREE.Vector3(), back: new THREE.Vector3(),
  coming: false, boss: new THREE.Vector3(), petAt: 0, gone: false,
  /** (item 1744) a customer come over to it instead of him (their id; -1 none: `coming` his): through CAT_PET as his is, the cat none the
   * wiser; how many customers have stroked one tonight (back to none while the shop's shut), on which visit the last was and how many on it,
   * and when the last was done (the bar's clock, s) */
  guest: -1, guests: 0, guestVisit: 0, visitGuests: 0, guestDone: -1e9,
  // (item 1744b: may be stroked by a customer stood in the door's way, while no one's coming in: the door's clearance aside)
  guestOk: false,
})
// (a page kept from before item 1744)
CAT_PET.guest ??= -1
CAT_PET.guests ??= 0
CAT_PET.guestVisit ??= 0
CAT_PET.visitGuests ??= 0
CAT_PET.guestDone ??= -1e9
CAT_PET.guestOk ??= false
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __catPet?: typeof CAT_PET }).__catPet = CAT_PET
/** (item 1208, the owner's 「貓咪偶爾會在外面打架」) two cats fighting on the street (guestbar/catFight) heard in the shop: when they last
 * squared up and started yowling (performance.now()'s ms; staff/Boss says something about it, once a fight), and whether they're at it now
 * (from then till they're both gone: his everyday muttering waits, and what he'd read off his phone) */
export const CAT_FIGHT = keep(import.meta.hot, 'CAT_FIGHT', { loudAt: 0, on: false })
/** the owner off on a job, or back from it (only that job's own coming back frees him) */
export function ownerAway(by: OwnerJob, on: boolean) {
  if (on) { OWNER_OUT.by = by; OWNER_OUT.on = true } else if (OWNER_OUT.by === by) { OWNER_OUT.by = null; OWNER_OUT.on = false } else return
  if (OWNER_OUT.own) OWNER_OUT.own.visible = !on
}
/** whether the owner's free for a job: at his place, or on that one already */
export const ownerFree = (by: OwnerJob) => OWNER_OUT.by === null || OWNER_OUT.by === by
/** the day put away (the shop shut): whatever job has him lets him go, its round dropped with it. (Item 1836) but not out at the stone lantern, nor
 * washing up, nor (item 1884) at the wall fan: those rounds go on by themselves and let him go as they end; let go of here as well there were two of him till he was back */
export const ownerBack = () => { if (OWNER_OUT.by && OWNER_OUT.by !== 'lantern' && OWNER_OUT.by !== 'wash' && OWNER_OUT.by !== 'fan' && OWNER_OUT.by !== 'care' && OWNER_OUT.by !== 'hearth' && OWNER_OUT.by !== 'boxes' && OWNER_OUT.by !== 'meal' && OWNER_OUT.by !== 'market' && OWNER_OUT.by !== 'wall' && OWNER_OUT.by !== 'sack') ownerAway(OWNER_OUT.by, false) }
/** (item 1843) which of the floor's jobs wants him off his fire just now (game/staff/ownerDue): his hands empty first, his tongs put down on their rest (`clear`,
 * Boss's each frame). They stayed up in the air where he'd stood */
export const OWNER_DUE = keep(import.meta.hot, 'OWNER_DUE', newDue<OwnerJob>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerDue: OWNER_DUE })
/** asked each time round by a job that wants him, nothing else keeping him from it: true, he's off on it now */
export const ownerReady = (by: OwnerJob) => readyFor(OWNER_DUE, by, SEEN.ms)
/** ... and each frame between two such, by a job that doesn't ask every frame */
export const ownerWaited = (by: OwnerJob) => stillDue(OWNER_DUE, by, SEEN.ms)
/** (item 1843) whether he's at his fire, to take things on and off it: seen there just now, and not off on a job since */
export const atHisFire = () => seenLately(OWNER_GRILL.seenAt) && !OWNER_OUT.on
/** (item 1843) his fire left for him to come back to: he's off on a job that asked for him first, back in a minute. (Not one serving or seeing to the plates by
 * himself: open, the shop has a server and a second cook of its own where none's hired (game/staff/handover's dutyList), so it's for the last of them not in yet) */
export const fireLeft = () => OWNER_OUT.on && (OWNER_OUT.by === 'wash' || OWNER_OUT.by === 'coal' || OWNER_OUT.by === 'lantern' || OWNER_OUT.by === 'fan' || OWNER_OUT.by === 'care' || OWNER_OUT.by === 'market' || OWNER_OUT.by === 'boxes' || OWNER_OUT.by === 'wall' || OWNER_OUT.by === 'sack')
/** (item 1836) asked every frame by a job with a round of its own (washing up; his rice of an afternoon, item 1580, on the plater's way): its round under way,
 * it has him if nobody else does; none under way, it hasn't. Its round gone with the bar it was begun in (put in the scene afresh by a hot update), he'd be put
 * away for good */
export function ownerRound(by: OwnerJob, on: boolean) {
  if (on ? OWNER_OUT.by === null : OWNER_OUT.by === by) ownerAway(by, on)
}
/**
 * The walking paths' map for edit mode (item 168; PathMap draws it): in the bar's frame (GuestBar3D's), its floor at y 0. GuestBar3D fills it
 * twice a second while it's shown: what stands in the way on the kitchen's floor (each its four corners and the piece it is), the staff's
 * usual ways, those being walked, the customers' from the door to each seat. `v` counts its changes
 */
/** a way on the paths' map (item 189, the owner's, 2026-11-16: "mark clearly whose each way is, and let them be edited by hand"): whose it is
 * (`who`: 'server-<i>', 'owner', 'plater', 'guest'), from which place to which (PATH_MAP.places' keys), and, for the staff's usual ways, the key
 * the waypoints set for it by hand are kept under (`<from>><to>`: edit mode's vias) */
export type PathRoute = { kind: 'staff' | 'live' | 'guest'; pts: THREE.Vector3[]; who: string; from: string; to: string; key?: string }
/** (item 629) a stretch of a way on the paths' map that goes through something at a body's middle height: whose way, its key, the stretch
 * (the bar's frame) and what it goes through (the editor's id for the piece; none known (a wall, a step): '') */
export type PathCross = { who: string; key: string; a: THREE.Vector3; b: THREE.Vector3; piece: string }
/** (item 629, the owner's 「動線看一下，編輯器應表明避免穿越傢俱」) whether a point (the bar's frame) is in something on the floor at a body's
 * middle height (knee to chest: not the genkan's or the kitchen's step, not a rug, not what hangs over a head), on the shop's floor map
 * (Roasting's, made after loading and again after edit mode's changed something); null till it's made; `ver` counts its makings */
export const FLOOR_CHECK: { inSomething: ((p: THREE.Vector3) => boolean) | null
  /** the editor's id for the piece a point's in there (the bar's frame; '' none) */
  pieceAt: ((p: THREE.Vector3) => string) | null; ver: number } = keep(import.meta.hot, 'FLOOR_CHECK', { inSomething: null, pieceAt: null, ver: 0 })
export const PATH_MAP: { v: number; blocks: { id: string; pts: THREE.Vector3[] }[]; routes: PathRoute[]
  /** (item 629) the stretches of the ways that go through something, drawn red and named */
  cross: PathCross[]
  /** the places the ways go between, named on the floor: the staff's own, the sink, the racks, the plating place's two sides, the door, the seats */
  places: { key: string; at: THREE.Vector3 }[]
  /** where the waypoints' moves are counted from (the origin of their pieces' frame) */
  home: THREE.Vector3 | null
  /** the person or the way the map's list is pointing at (a `who`, or a way's key): drawn bright, the rest faint */
  hot: string | null } =
  keep(import.meta.hot, 'PATH_MAP', { v: 0, blocks: [], routes: [], cross: [], places: [], home: null, hot: null })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __pathMap: PATH_MAP, __floorCheck: FLOOR_CHECK })
/**
 * The fire's flare-ups (item 276, the owner's: 「這火也太旺? 真實世界是怎麼樣?」): binchotan burnt through hardly flames at all, its bed red
 * through under a skin of white ash, its heat given off as it glows; the flames stand up only a moment as fat drips onto it from what's
 * grilling (`fat`, Roasting sets it as it drips; gone in a third of a second), and for a few seconds as charcoal put on catches (`catch`,
 * App sets it; gone in two). Fire draws its flames low and see-through, and taller and bright as these are up.
 */
export const FIRE_FLARE = keep(import.meta.hot, 'FIRE_FLARE', { fat: 0, catch: 0 })
/**
 * The menu as it stands, for the boards over the way in (item 300: 「兩側掛直式的發光菜單招牌（本店真的菜名與價格，跟菜單連動）」): App puts
 * each change of it here, each dish's names and its price, and counts `v` on, so the boards know to write themselves out again.
 */
export type FrontDish = { name: string; ja: string; price: number
  /** the food it's made of (its first part's): which section of the menu it's in (item 471: the wall's tags in their sections) */
  id?: string
  /** (item 1938) its English name, and what goes on it, written smaller after it (data/recipes' menuEn) */
  en?: string; note?: string }
export const SHOP_MENU = keep(import.meta.hot, 'SHOP_MENU', { dishes: [] as FrontDish[], v: 0 })
/** (item 1516) the kitchen's stock as it is (app/core/kitchen's, by the portion; the charcoal by the stick): what the owner counts over his
 * order book (staff/Boss, game/staff/bossBook) */
export const SHOP_STOCK = keep(import.meta.hot, 'SHOP_STOCK', { count: {} as Readonly<Record<string, number>> })
/** (item 317) the open shop's square iron tray by the fire: whether it's out (the shop open), and how many pieces lie on it just now (waiting
 * there for their plates, or kept warm); Roasting counts them each frame, the stock's tableware tab and the back office show them */
export const KAKUBAT = keep(import.meta.hot, 'KAKUBAT', { out: false, n: 0 })
export const SERVICE = keep(import.meta.hot, 'SERVICE', {
  /** how many servers there are to carry (GuestBar3D says): none, and the cook hands it over the bar himself */
  servers: 0,
  /** what's out at the pass waiting to go, and for which seat (Roasting) */
  waiting: new Map<string, number>(),
  /** what's being carried, and where it is just now, in the shop's frame (GuestBar3D) */
  carried: new Map<string, THREE.Vector3>(),
  /** what's been set down at its seat (GuestBar3D; Roasting lays it on the plate and takes it out of here) */
  delivered: new Set<string>(),
  /** where the staff walking about are just now, in the bar's own frame (the gates in the bar open for them) */
  walkers: [] as THREE.Vector3[],
  /** what a server has gone to fetch from the pass (no longer waiting there for another to take) */
  claimed: new Set<string>(),
  /** how far the plate under each piece being carried has been turned from the way it stood at the plating place (radians about up), as the
   * server sets it down before its customer (item 228: seatTurn); what's on it turns with it (Roasting) */
  turn: new Map<string, number>(),
  /** (item 1333) where each piece served through the plating place lies on its plate (game/plateSize's plateSpotFor, Roasting's): the server's
   * tray lays it there on the plate it carries, as the plating place did and its customer's place will */
  spot: new Map<string, PlateSpot>(),
})
// (in development, to be watched from the console)
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __service?: typeof SERVICE }).__service = SERVICE
/** (item 1133) the pieces the kitchen (Roasting) draws on a server's tray this frame, by key (from SERVICE.carried, as set the frame before):
 * the server's frame (GuestBar3D, mounted after it) moves each on with its plate as its place is worked out, or it was a frame behind its
 * plate all the way (0.14 at x2 walking, off its rim) */
export const CARRIED_NODES = keep(import.meta.hot, 'CARRIED_NODES', new Map<string, THREE.Object3D>())
/**
 * The staff's way through each counter, at its outer end (GRILL_COUNTERS order): which end, how wide the gap in the
 * base and top is, and how wide the swing door across it (the first counter's reaches on to the till, which stands
 * against its end)
 */
export type Gate = { end: 1 | -1; w: number; leaf: number
  /** the whole gate (post, doorway and door) slid this far along its counter toward the counter's end, its width as it was: the base and top then run on
   * that much further, up to the post */
  shift?: number
  /** (item 1508) it swings out to the floor only, this far round (rad): a stop on its kitchen's side (game/staff/gateSwing) */
  out?: number }
// (item 1508: the one by the drinks' fridges out only, and wide open: the plate rack's end and the root sacks are right inside it (swung in, its
// leaf went through the rack's end and lay along the sacks, the way in narrower than the owner); a little past square to its doorway, its leaf's
// side clear of one walking its way's middle as they come up to it. Item 1609: square, a quarter turn, on its double-acting hinge (game/staff/
// gateSwing's GATE_LEAF): turned about the barrel on its floor's face it goes no further without going into the post; at 1.65 about the middle of
// its edge, it was 9.6 cm into the bar's end)
// (item 1678: the first one's door as wide again as the kitchen's slid from the till, so it still reaches across to the till counter, 1 cm off it)
export const BAR_GATES: Gate[] = [{ end: 1, w: 0.43, leaf: 0.47 + KITCHEN_SLIDE }, { end: -1, w: 0.56, leaf: 0.55, out: Math.PI / 2 }]
/** (item 1508) how far each gate's leaf is swung out toward the floor just now, 0 (shut, or in toward the kitchen) to 1 (as far as it goes:
 * roasting/barGate); and when (performance.now()) someone coming in from the floor last called for one that swings out only (GuestBar3D walks
 * them up to it: they stand off its swing till it's open) */
export const GATE_PULL = keep(import.meta.hot, 'GATE_PULL', { out: [0, 0], call: [-1e9, -1e9] })
/** (item 2026, game/staff/gateShove; put there by staff/gateWay) how far open each gate's leaf is, either way (0..1); how far to the floor's side of its line that hangs, as the gate's been put (edit.ts;
 * roasting/barGate says); whose figure's coming up to it on a way through it (how far short of its line, from which side of it (+ the kitchen's), and when: performance.now()); whose is drawing it open
 * toward them from the floor (how long into it (s), from how far short of the leaf, when) */
export const GATE_SHOVE = keep(import.meta.hot, 'GATE_SHOVE', { k: [0, 0], hung: [LEAF_OUT, LEAF_OUT], comes: [0, 1].map(() => ({ who: null as THREE.Object3D | null, to: 9, side: 0, at: -1e9 })), draws: [0, 1].map(() => ({ who: null as THREE.Object3D | null, t: 0, over: 0, from: 0, at: -1e9 })) })
/** how far the counter's base and top stop short of its end for a gate: its width, less however far the gate's been slid toward the end */
export const gateCut = (g: { w: number; shift?: number }) => g.w - (g.shift ?? 0)
/** a gate's hinge (along its counter, from the middle), and the middle of its doorway, in the bar's frame */
/**
 * The bar's base under its top (lay from–to, the counter's frame): standing back on the cook's side so the customers' knees go under the
 * top. Its front set back to clear the drawer cases hung under the top (the owner's, 2026-11-10: a case's back corner ran 8 cm into the
 * base, a post through it; the case is 26 deep from the top's front edge, its back at -0.036): 3 cm behind them, the cove light's lip too
 */
export const BAR_BASE_Z = [0.02, 0.28] as const
/** where each place's soy dish stands (the world's; Roasting's BarTableware, as it may be moved in edit mode): the soy's poured there */
export const SOY_DISH_AT = keep(import.meta.hot, 'SOY_DISH_AT', new Map<number, THREE.Vector3>())
/** (item 1349, the owner's 「下班時，筷子得洗、得收，垃圾桶也得清」) the little waste basket each two places share (barTableware's, one at
 * each sharedAlong), known by the first of its two places (game/service/closeUp's basketOf): how many crumpled tissues are in each (`n`,
 * emptied on the round as the shop shuts); where each stands (`at`, its world matrix: BarTableware keeps it, as the soy dishes'); tissues
 * dropped in by customers as they get up (`toss`: which basket, from when (performance.now()), from where in the world: in once landed,
 * roasting/bins' BasketBalls); and those out of the baskets (`out`, world matrices, the first `outN` of them: on a server's hand as the shop
 * shuts, tossed into the rubbish bin by the sink: GuestBar3D's, each frame); `ver` up as a basket's count or place changes; `busy` while the
 * floor's staff are about the close-up as the shop's left with tissues still to go into the rubbish bin (in a basket, on a hand or a tray:
 * GuestBar3D's): the stock keeper takes its bag out once they're in */
export const BASKETS = keep(import.meta.hot, 'BASKETS', { n: new Map<number, number>(), at: new Map<number, THREE.Matrix4>(),
  toss: [] as { basket: number; t0: number; from: THREE.Vector3 }[], out: Array.from({ length: 24 }, () => new THREE.Matrix4()), outN: 0, ver: 0,
  busy: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __baskets: BASKETS })
export function gateOf(c: Counter, g: Gate) {
  const hinge = g.end * ((c.length + 0.2) / 2 - gateCut(g))
  return { hinge, mid: c.at.clone().addScaledVector(c.along, hinge + g.end * g.leaf / 2).addScaledVector(c.lay, (BAR_BASE_Z[0] + BAR_BASE_Z[1]) / 2) }
}
/**
 * The little dish of sauce at a seat (the bar's frame, on its top): to the customer's left of their place (+ along: the owner's), or their
 * right at a seat where the left would be off the top, by a gate. Its offset along the counter, given its seat's.
 */
export function sauceSide(c: Counter, gate: { end: 1 | -1; w: number; shift?: number } | undefined, x: number) {
  const topX1 = (c.length + 0.3) / 2 - (gate && gate.end > 0 ? gateCut(gate) : 0) + (c.joins ?? 0)
  return x + PLACE.sauce[0] + 0.06 > topX1 ? -PLACE.sauce[0] : PLACE.sauce[0]
}
/** things in the room that can be clicked (the toilets' doors, the shrine's omiki): how many are under the pointer; (item 1805) `lens`: how many
 * of those are opened to look closer (a book, a chest in its cupboard) */
export const POINTER_HINT = keep(import.meta.hot, 'POINTER_HINT', { hand: 0, lens: 0 })
/** the canvas's pointer over what can be clicked: the hand, or the magnifier over what's opened to look closer; none under it, the arrow */
export const hintCursor = () => (POINTER_HINT.lens ? LENS_CURSOR : POINTER_HINT.hand ? 'pointer' : '')
/** handlers for one of those: a hand over it */
export const handOver = {
  onPointerOver: (e: { stopPropagation: () => void; nativeEvent: Event; eventObject?: THREE.Object3D; camera?: THREE.Camera }) => {
    e.stopPropagation()
    // (in edit mode nothing answers the pointer: only the pieces themselves)
    if (HOVER.paused) return
    // (and the thing itself lights up, so it's plain which one is under the pointer; its tag stands over it)
    glowOnly(e.eventObject)
    aimTip(e)
    POINTER_HINT.hand++
    // (item 1887: this one's the only one under the pointer: no magnifier left from another)
    POINTER_HINT.lens = 0
    const el = e.nativeEvent.target as HTMLElement | null
    // (not over a person stood in front of it with their own pointer (item 643))
    if (el?.style && !figureCursorOn(el)) el.style.cursor = 'pointer'
  },
  onPointerOut: (e: { nativeEvent: Event; eventObject?: THREE.Object3D }) => {
    // (item 1887, the owner's 「hover不該是放大鏡」 over the sink's bins: counted out in edit mode too. The editor opened with the pointer on a book
    // left the book counted for good: out of the editor again, the magnifier stood over the whole shop)
    POINTER_HINT.hand = Math.max(0, POINTER_HINT.hand - 1)
    if (HOVER.paused) return
    glowLeave(e.eventObject)
    const el = e.nativeEvent.target as HTMLElement | null
    if (el?.style && !POINTER_HINT.hand) el.style.cursor = ''
  },
}
/** (item 1805, the owner's 「去毛邊放大鏡可以保留，可以加在類似細節或是尋寶的地方」) handlers for what a click opens to look closer or to find something
 * in (a book, the helmet's cabinet): `handOver`, with the magnifier for the hand */
export const lensOver = {
  onPointerOver: (e: Parameters<typeof handOver.onPointerOver>[0]) => {
    handOver.onPointerOver(e)
    if (HOVER.paused) return
    POINTER_HINT.lens++
    const el = e.nativeEvent.target as HTMLElement | null
    if (el?.style && !figureCursorOn(el)) el.style.cursor = LENS_CURSOR
  },
  onPointerOut: (e: Parameters<typeof handOver.onPointerOut>[0]) => {
    POINTER_HINT.lens = Math.max(0, POINTER_HINT.lens - 1)
    handOver.onPointerOut(e)
  },
}
/** a thing that's only named when pointed at, with nothing to do with it (an omamori, a helmet, an offering): its tag by the pointer, but
 * no glow and the cursor left as it is (the owner's: a glow and a pointing hand say it can be clicked, and these can't) */
export const nameOver = (title: string, hint: string) => ({
  onPointerOver: (e: { stopPropagation: () => void; eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }) => { e.stopPropagation(); if (HOVER.paused) return; aimTip(e); setTip({ title, hint }) },
  onPointerOut: () => { if (HOVER.paused) return; setTip(null) },
})
/** `handOver` (or `over`: lensOver) that also names the thing and says what to do with it, in a tag by the pointer (`hint` a function: as it stands
 * when it's pointed at, how many are left) */
export const tipOver = (title: string, hint: string | (() => string), over: typeof handOver = handOver) => ({
  onPointerOver: (e: Parameters<typeof handOver.onPointerOver>[0]) => { over.onPointerOver(e); setTip({ title, hint: typeof hint === 'string' ? hint : hint() }) },
  onPointerOut: (e: Parameters<typeof handOver.onPointerOut>[0]) => { over.onPointerOut(e); setTip(null) },
})
/** each toilet's door's width, and how far one's reckoned to slide open where the toilets are set along the wall (toiletsOf); how far their panels
 * run on their rails, dining/wc.tsx's PANEL_SLIDE (item 1968) */
export const WC_W = 0.82
export const WC_SLIDE = WC_W - 0.1
/**
 * Each toilet's rooms behind its door (the owner's: the door slid open shows the washstand and its mirror first; the toilet's round the
 * corner): the washroom straight in, D deep from the wall to its back wall, where the washstand stands; and off its side, away from the other
 * toilet, the toilet's own little room, running E on along the wall, from X0 back (clear of the wall's thickness) to that same back wall.
 * In the room's own frame: x from the door's wall back, z across the door from its middle.
 */
export const WC_ROOM = { D: 0.9, E: 0.84, X0: 0.24 }
/** how much further the toilets stand back from the corner than their doors need (item 425, measured: the women's end wall stood 2.14 cm out
 * past the shop's floor at the corner (its plaster at 1.6783 of the room-floor's x, the floor's edge at 1.6569), and the end of the shop's back
 * wall, inside it, at 1.6500: 2.6 cm takes its corner post (2 mm proud) 2.6 mm inside the floor's edge, its base flush with the shop's, its
 * plaster still 2.3 mm over the back wall's end (at 3 cm that end stood out of it, a dark stripe down the corner)) */
const WC_SET_BACK = 0.026
/**
 * The two toilets, the men's and the women's, side by side in the side counter's wall where it runs into the corner:
 * each one's door along that counter (from its middle), the spot on the floor before it, and inside: just in at the door, at the
 * washstand, the turn round the corner and before the toilet. With only the one counter there are none.
 */
export function toiletsOf(cs: Counter[]) {
  if (cs.length < 2) return null
  const c0 = cs[0], c = cs[1]
  const meet = c0.at.clone().addScaledVector(c0.lay, FLOOR_NEAR).sub(c.at).dot(c.along)
  const corner = (FLOOR_FAR - c.at.clone().sub(c0.at).dot(c0.lay)) / c.along.dot(c0.lay)
  // (set back from the corner far enough that the women's door, sliding open toward it, stays on the wall; and WC_SET_BACK more (item 425,
  // the owner's 「接縫修掉，要無縫接軌」): the women's end wall stood 2 cm out past the shop's floor at the corner, the base under it stepping
  // out from the shop's)
  const door = Math.min((meet + corner) / 2, corner - (WC_W + 0.12 + WC_SLIDE + 0.08)) - WC_SET_BACK
  const one = (k: number) => {
    const z = door + k * (WC_W / 2 + 0.06)
    const at = (lay: number) => c.at.clone().addScaledVector(c.along, z).addScaledVector(c.lay, lay)
    // (a spot in the rooms, in their own frame: x back from the wall, across from the door's middle; the toilet's room is on the side `k`)
    const room = (x: number, across: number) => c.at.clone().addScaledVector(c.along, z + k * across).addScaledVector(c.lay, farOf(c) - x)
    const { D, X0, E } = WC_ROOM
    return { z, front: at(farOf(c) + 0.45), aisle: at(-aisleOf(c)),
      // (just in at the door; before the washstand, facing it; the turn toward the toilet's room; before the toilet, round the corner)
      // (item 1080: a step further back from the lowered washstand, its counter at their chest now: 0.6 from its wall they stood into it)
      inside: room(0.12, 0), basin: room(D - 0.65, 0), turn: room(0.34, WC_W / 2 - 0.11), stall: room((X0 + D) / 2 - 0.02, WC_W / 2 + E * 0.13),
      // (the way they face at the washstand: into the room, away from the door)
      basinYaw: Math.atan2(-c.lay.x, -c.lay.z) }
  }
  return { door, m: one(-1), f: one(1) }
}
/** the side wall's outer face, behind its face (DiningRoom's wall: its slab WALL_T 0.2 thick, 1.2 cm off the plaster): where the stock room
 * behind it begins (and where the drinks fridges' backs were while they were set into the wall, item 431; out of it again, item 515) */
export const WALL_OUT = 0.212
/** the men's toilet's room's end wall's thickness (DiningRoom's WC_T): the stock room runs up to its outside */
const WC_END_T = 0.06
/**
 * The stock room behind the side counter's wall (items 430, 431, the owner's, 2026-11-21: 「這邊挖空並加上掛簾，後面是小儲藏室，倉儲員工專用」,
 * 「飲料可以從冷飲櫃後面直接補」): a doorway with a noren in the wall's stretch past the drinks fridges, where the crates and the cartons stood
 * in front of it (they're in the room now), and behind the wall a long narrow room from there along behind the fridges to the men's toilet's
 * room: the fridges stand set into the wall, their backs in it, filled from there through a hatch in their backs, out of the customers' way. Only
 * the stocker goes in. In the side counter's frame: `door` its doorway's clear opening along the wall, `room` the room's two ends along it,
 * `deep` how far its back wall's inside is behind the wall's face (its inside from WALL_OUT to there), `doorH` the doorway's clear height
 */
// (item 1096: its doorway as much lower as the room's, ROOM_K)
export const STORE = { doorW: 0.56, doorH: 1.85 * ROOM_K, deep: 1.15, sill: 0.06, post: 0.05 }
export function storeOf(cs: Counter[]) {
  const t = toiletsOf(cs), fr = fridgesOf(cs)
  if (!t || !fr) return null
  const c = cs[1]
  // (the wall's own start (GuestBar3D's side wall: from -length / 2 - 0.35) and the far fridge's side, where the wall's let out round it
  // (its 4 mm, GuestBar3D's storeWall))
  // (item 1097: the fridges ROOM_K the size, still along against the men's room's end, their backs before the beer crates and the cartons
  // (item 430's); the doorway as wide as it was with them as made (the doors kept their widths, item 1096), the wall on from it to them:
  // the whole stretch, it was twice as wide, and his place by its middle (the stocker's) before the cartons' end, his way to the second
  // fridge's back too short for his lane round them (tests/e2e/sinkin.mjs: 5 cm into them))
  const start = -c.length / 2 - 0.35, near = fr[fr.length - 1].z - FRIDGE.W / 2 - 0.004 - fr.length * (FRIDGE_MODEL.W - FRIDGE.W)
  const mid = (start + near) / 2
  // (the doorway the whole of that stretch (item 467, the owner's 「圓圈挖空，門的寬度應當一致」: it was 0.56 wide in its middle, a strip of wall
  // left either side, the one by the wall's end a block from the room's side): its posts at the wall's end and where the fridge's side was)
  const door: [number, number] = [start + STORE.post, near - STORE.post]
  // (from just in from the wall's start to just short of the men's room's end wall's outside)
  const room: [number, number] = [start + 0.03, t.m.z - WC_W / 2 - WC_ROOM.E - WC_END_T - 0.004]
  /** a spot in it (or by it): `along` the wall, `behind` its face (minus: out in the room) */
  const at = (along: number, behind: number) => c.at.clone().addScaledVector(c.along, along).addScaledVector(c.lay, farOf(c) - behind)
  return { door, room, mid, at, deep: STORE.deep }
}
/** the two drinks fridges against the side counter's wall, just along from the toilets, side by side: where each stands
 * (along that counter, and out from its middle line), the way it faces, and the spot before it where a customer helps themselves */
export function fridgesOf(cs: Counter[]) {
  const t = toiletsOf(cs)
  if (!t) return null
  const c = cs[1]
  // (the first clear of where the men's door slides open, the second on along the wall from it)
  // (as close along to the men's door's slide as it allows)
  // (and clear of the men's room behind the wall now (item 431: their backs are in the stock room, which runs up to that room's end): 12 cm
  // further along, 2 cm short of its end wall's outside)
  const z0 = t.m.z - (WC_W / 2 + WC_ROOM.E + WC_END_T) - 0.02 - FRIDGE.W / 2
  // (the door's hinged on the fridge's own left, and swings out that side: whoever's helping themselves stands a little right of
  // its middle, clear of it; the fridge's own +x is (lay.z, -lay.x) in this frame)
  const side = new THREE.Vector3(c.lay.z, 0, -c.lay.x).multiplyScalar(0.17)
  return [0, 1].map((n) => {
    // (side by side, three centimetres apart (the owner's, 2026-11-11: the gap too wide (a hand's, 8), then too tight at 1.2: their signs are in their headers,
    // no wider than the cabinets), their sides not in one plane)
    const z = z0 - n * (FRIDGE.W + 0.03)
    const at = (lay: number) => c.at.clone().addScaledVector(c.along, z).addScaledVector(c.lay, lay)
    // (standing out in front of the wall, its back FRIDGE_GAP off the wall's face (item 515, the owner's 「冷藏櫃陷進去了，請修正」: set into
    // the wall by item 431, its back 21 cm in it, it was sunk in it, and the frieze, the frieze's rail and the beam along the wall's top ran
    // into its top); the wall open behind it (DiningRoom's), so it's still filled from the stock room (item 431): `back` where the stocker
    // stands to fill it, in the opening's mouth, its back's hatch slid up out of his way (item 535; its back doors before, swung back into
    // the opening either side of him), 12 cm behind the wall's back (6 before: stood there his hands hung into the fridge's back))
    // (item 554: its back's doors slide across (引き違い), the outer one over the inner, the fridge's own left half left open: `back` before
    // that half; `wait` 4 cm back from it, where he stands while the door slides (his hands, the case in them, 2 cm past the back's face
    // where he fills it, the outer door 2 cm proud of it))
    // (both reckoned from its back's face (item 746: the fridge moved back to the stock room's floor, he stands as far from it as he did))
    const mid = farOf(c) + FRIDGE_GAP + FRIDGE.D / 2, backFace = farOf(c) + FRIDGE_GAP
    // (`glass`: the middle of its glass front, on the floor (item 1128: its light out through it))
    // (`across` its own right as one faces it, `out` the way it faces: where one stands to a leaf of its doors (item 1931, game/guests/fridgeHands))
    return { n, z, at: at(mid), yaw: Math.atan2(c.lay.x, c.lay.z), across: new THREE.Vector3(c.lay.z, 0, -c.lay.x), out: c.lay.clone(), front: at(mid + FRIDGE.D / 2 + 0.33).add(side), aisle: at(-aisleOf(c)),
      glass: at(mid + FRIDGE.D / 2),
      back: at(backFace - FRIDGE_FILL).sub(side), wait: at(backFace - FRIDGE_FILL - 0.04).sub(side) }
  })
}
/** how far a fridge's back stands off the wall's face (minus: behind it). 5.5 cm out of it a while (item 515, the owner's 「冷藏櫃陷進去了」:
 * set into the wall by item 431, its back 21 cm in it; clear of the rail over the wainscot then, which ran across its opening); 6 mm behind
 * it now (item 746, the owner's 「冷藏櫃往後一點要貼齊」: from the stock room a strip of the shop's boards showed between its back and the
 * stock room's mortar floor (item 739, from 6 mm behind the wall's face), its back flush with that floor's edge): the wall's wainscot and
 * rail are broken at its opening (DiningRoom's, 4 mm clear of its sides since item 431), and its top's under the head over it */
export const FRIDGE_GAP = -0.006
/** how far behind a fridge's back face the stocker stands to fill it (item 746: 12 cm behind the wall's back as it stood 5.5 cm out, item
 * 535; 6 before that, his hands hung into its back) */
const FRIDGE_FILL = 0.387
/** the drinks fridge as made (blender's drinkFridge.glb: across, up, deep), in its own frame, and as it stands in the room: the same (item
 * 1101, the owner's 「有些傢俱的比例你改的小過頭了，先從冷飲櫃著手…先調回本來比例，然後把紅框高度給去除」: item 1097 drew it ROOM_K the size,
 * its bottles 0.6 of the bar's; as made again, its shelves each just over the tallest drink on the one under it, 2.17 high then 1.62) */
export const FRIDGE_MODEL = { W: 0.86, H: 1.62, D: 0.75 }
export const FRIDGE = FRIDGE_MODEL
/**
 * The back's line along its top (item 745, the owner's 「這邊要平行」, a shot from over the stock room: the head over the drinks fridges'
 * backs (dining/storeRoom's, on them: their 2.17, 1.2 cm, its 7) stood 7 cm over the toilets' walls' caps beside it and 10 over the stock
 * room's end walls, the top's edge in two pieces at two heights): the toilets' and the stock room's walls' caps' tops level with the head's
 */
export const BACK_TOP = FRIDGE.H + 0.012 + 0.07 * ROOM_K
/** (item 1147) each drink fridge's back's outer door, its leaf, where it rests (its x) and its way across (its frame's), for the stock keeper
 * to put it where his back has it the same frame he's there (DiningRoom's fridge's own frame is worked out before his, a frame behind him) */
export const FRIDGE_REARS: ({ leaf: THREE.Object3D; restX: number; slide: number } | null)[] = [null, null]
/** each fridge's door: how many are at it just now (GuestBar3D), whether the stocker's filling it (its back's hatch held open for him,
 * from the stock room: items 431, 535; its front door before), and whether the player's opened it (a click) */
// (`rear`: how far its back's doors are open, 0 shut to 1 open past square (item 554: DiningRoom's FridgeDoor keeps it; the stocker waits on it))
/** (each fridge: who's passing it, whether its stocker's at its back, its door left open, how far its back's doors are open; and whether the
 * player's slid its back's doors open from the stock room (item 614, the owner's 「是用拉門式的，這邊可以互動」); and (item 1147) its back's
 * outer door: `rearBy` how far along its way the stock keeper has it with his back (null: its own run), `rearRun` its way across in the
 * world (DiningRoom's fridge keeps it)) */
// (`swing`: how far its front pair have swung open, 0 shut to 1 wide (item 1380: DiningRoom's FridgeDoor keeps it; the owner steps in between
// them for a drink of his own once they're wide))
// (item 1931, the owner's 「我剛剛看一下人物並沒有用手來開飲料櫃門」: `hand`, how far open someone's hand has each leaf of its front pair (the left as one faces it,
// the right; null: nobody's on it), and `at`, how far open each stands; the pivots they swing on, for a hand to be put on the handle (FRIDGE_LEAVES))
export const FRIDGE_STATE = [0, 1].map(() => ({ passing: 0, stocker: false, open: false, rear: 0, rearOpen: false, rearBy: null as number | null, rearRun: 0, swing: 0,
  hand: [null, null] as (number | null)[], at: [0, 0] }))
export const FRIDGE_LEAVES: (THREE.Object3D | null)[][] = [[null, null], [null, null]]
/**
 * (item 615, the owner's 「然後冰箱也有溫度可以調整，門開太久溫度會上升」) each drink fridge's thermostat (game/fridgeTemp): its setting (kept in
 * the browser, `jgs-drinkfridge-temp-1`: not the drinks' own key), the inside's temperature as it drifts (DiningRoom's fridge keeps it), and
 * when the setting was last pressed (its display shows the setting a moment); `ver` counts the presses, for the drinks' panel
 */
const DRINK_TEMP_KEY = 'jgs-drinkfridge-temp-1'
export const DRINK_FRIDGE_TEMP = keep(import.meta.hot, 'DRINK_FRIDGE_TEMP', (() => {
  let sets = [DRINK_DEFAULT, DRINK_DEFAULT]
  try {
    const v = JSON.parse(localStorage.getItem(DRINK_TEMP_KEY) ?? 'null')
    if (Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= DRINK_MIN && x <= DRINK_MAX)) sets = v
  } catch { /* (none kept) */ }
  return { units: sets.map((s) => ({ set: s, now: s, shownAt: -1e9 })), ver: 0 }
})())
/** a press on a fridge's thermostat: colder (-1) or warmer (+1), a degree, kept */
export function pressDrinkTemp(n: number, dir: 1 | -1) {
  const u = DRINK_FRIDGE_TEMP.units[n]
  if (!u) return
  u.set = stepDrinkTemp(u.set, dir)
  u.shownAt = performance.now()
  DRINK_FRIDGE_TEMP.ver++
  try { localStorage.setItem(DRINK_TEMP_KEY, JSON.stringify(DRINK_FRIDGE_TEMP.units.map((x) => x.set))) } catch { /* (not kept) */ }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __drinkTemp: DRINK_FRIDGE_TEMP })
/** the stock room's noren: how many are passing through it just now (the stocker), its cloth swung aside by them; which way they're going
 * through (item 1028: 1 into the stock room, -1 out into the shop; item 1820: less, lifted a little that way), the cloth pushed the way they go */
// (item 1052: its window open or shut (the player's click) and how far it's slid open (0 shut .. 1), eased (storeRoom's StoreWindow))
// (item 1304: `walk` and `walkDir` the same for one of the floor's staff going through for the sweeping things (GuestBar3D's, set each
// frame as the stocker sets his))
// (item 1811: `owner` and `ownerDir` for the owner going through it for a candle: when he was last in it (performance.now(), lanternRound's);
// item 1977: and for a supplier's driver with his boxes (guestbar/delivery's))
export const STORE_STATE = { passing: 0, push: 0, dir: 1, win: false, winK: 0, walk: 0, walkDir: 1, owner: -1e9, ownerDir: 1 }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __storeState?: typeof STORE_STATE }).__storeState = STORE_STATE
/**
 * (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」, a red ring in the stock room's empty far corner by its lamp) the sweeping
 * things there (dining/sweepKit), in the stock room's own frame (x in from the shop wall's face, z along it; `back` back from its far end
 * wall's face): a low stand against that wall, on it a dustpan at each of `sets` places with its hand broom laid over it, their grips toward
 * the room; a square tin can for what's swept up, in the corner beside it; and where whoever comes to them stands (the lane's middle: the
 * room's 0.63 between the shop's wall and the crates, a figure's hands at their sides 0.5 across)
 */
// (item 1710, the owner's 「增加等身高的掃把與拖把。」: the stand and its hand brooms gone for the long things: each set (a long-handled
// dustpan, the long broom clipped behind it) stood against the wall hung by its pan's grip on a peg of a rail (`rail`: its height and its
// ends), its pan's middle `setBack` out from the wall, its mouth to the room; the mop standing in its bucket's wringer at `mop` (its bucket's
// middle), leant back against the wall, and where to stand to it (`mopSpot`))
// (item 1820: the drinks' cartons stand along the back wall beside all of it, their front 0.74 in, so both places to stand are on the lane's middle,
// a body (0.22 to its side) clear of them: 0.6 and 0.78 in, whoever stood to the sets was 8 cm into them and whoever stood to the mop half in
// them (as they were into the cartons and the beer crates where those stood before). To the mop turned to its bucket (sweepKit). The can's `hand`:
// where the pan's held by its pole to be emptied into it, tipped (cleanTools' PAN_TIP): over its rim, out from the wall)
export const KIT = {
  sets: [0.505, 0.695], setBack: 0.2,
  rail: { y: 0.5, x0: 0.43, x1: 0.77 },
  can: { x: 0.31, back: 0.1, side: 0.15, h: 0.215, hand: { up: 0.4, back: 0.148 } },
  spot: { x: 0.48, back: 0.54 },
  mop: { x: 0.86, back: 0.1 },
  mopSpot: { x: 0.48, back: 0.46 },
}
/** (item 1304) who has each set out (a floor server's index, the owner's too when he's serving; null on the stand), and whether it's off the
 * stand yet; where its dustpan's grip's end and its broom's handle are on the stand, the can's mouth, where to stand to them and a point
 * straight before them there (the world's: the kit keeps them, it may be moved in edit mode) */
export const SWEEP_KIT = keep(import.meta.hot, 'SWEEP_KIT', {
  by: [null, null] as (number | null)[],
  out: [false, false],
  grip: [new THREE.Vector3(), new THREE.Vector3()],
  cane: [new THREE.Vector3(), new THREE.Vector3()],
  mouth: new THREE.Vector3(),
  stand: new THREE.Vector3(),
  ahead: new THREE.Vector3(),
  ready: false,
})
/**
 * (item 1710) the mop and its bucket in the stock room's corner (dining/sweepKit keeps where they are in the world): who has it out (a floor
 * server's index; the owner's when he's serving), whether it's out of the bucket, how far its wringer's lever is pressed (0..1, as it's
 * wrung); its handle where it's taken by as it stands in the bucket, its head's middle there (in the wringer), the lever's grip let up and
 * pressed down, where to stand to it and a point straight before them there
 */
export const MOP_KIT = keep(import.meta.hot, 'MOP_KIT', {
  by: null as number | null,
  out: false,
  press: 0,
  handle: new THREE.Vector3(),
  head: new THREE.Vector3(),
  lever: [new THREE.Vector3(), new THREE.Vector3()],
  stand: new THREE.Vector3(),
  ahead: new THREE.Vector3(),
  ready: false,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __mopKit?: typeof MOP_KIT }).__mopKit = MOP_KIT
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __sweepKit?: typeof SWEEP_KIT }).__sweepKit = SWEEP_KIT
/** (item 1304) the stock room's lane wanted by one of the floor's staff on a trip to the sweeping things and back (`until`, performance.now's
 * milliseconds: kept while one holds it, one at a time (GuestBar3D's): the stock keeper takes no new chore on meanwhile); the stock keeper
 * (guestbar/stocker, each frame he's about: `at`) stood out of their way (`clear`: back at his place and stepped aside to the doorway's near
 * side; they wait before the doorway till he is); not about this last while (no stock keeper on), as if so */
// (item 1811: the owner in for a new candle for the stone lantern (guestbar/lanternRound) goes no further than just inside the doorway: the stock keeper
// needn't step aside for him, only stay further in at his own place, or be out past his spot on the aisle (`stay`), and take no new chore on (`boss`: till
// when, as `until`))
export const STORE_PASS = keep(import.meta.hot, 'STORE_PASS', { until: 0, clear: true, at: 0, stay: true, boss: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __storePass?: typeof STORE_PASS }).__storePass = STORE_PASS
/** where each fridge's doors are in the world (DiningRoom keeps it): its sounds heard from there */
export const FRIDGE_AT = [new THREE.Vector3(), new THREE.Vector3()]
/** whether a drink's a can (its clink a can's) */
export const isCan = (id: DrinkId) => DRINKS.find((d) => d.id === id)?.shape === 'can'
/** (item 1178) the drinks in PET bottles (the rest of the bottles are glass) */
const PET_DRINKS: ReadonlySet<string> = new Set(['oolong', 'sports'])
/** (item 1178, sorted for the bins: 「記得分類」) what a drink's empty is: its can; a PET bottle (the oolong tea's, the sports drink's) or one
 * of the little plastic ones (the cultured milk's, the yogurt's: with the PET); its paper pack (rubbish: there's no bin outside for those);
 * else a glass bottle (beer, sake, ramune, milk, soju, umeshu) */
export const emptyOf = (id: DrinkId): 'can' | 'pet' | 'glass' | 'pack' => {
  const d = DRINKS.find((x) => x.id === id)
  return !d ? 'glass' : d.shape === 'can' ? 'can' : d.shape === 'pack' ? 'pack' : d.shape === 'small' || PET_DRINKS.has(id) ? 'pet' : 'glass'
}
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __fridgeDoors?: unknown }).__fridgeDoors = FRIDGE_STATE
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __fridge?: typeof FRIDGE_STATE }).__fridge = FRIDGE_STATE
/** what's in it, and what each costs (NT$) */
export const DRINKS = [
  // bottles
  // (item 1738: a self-serve fridge's prices in an Osaka izakaya, in yen (a Tenma one's: 瓶ビール中瓶 ¥660, ハイボール ¥440, soft drinks ¥330;
  // a can or a small bottle from the fridge a little under), taken into the books' NT$ at data/osaka's rate)
  { id: 'beer', zh: '瓶裝啤酒', ja: '瓶ビール', en: 'Bottled beer', price: ofYen(600), color: '#7a4a1a', cap: '#d4b04a', glass: false, shape: 'bottle', label: ['#c8a040', '#7a1a12', '生ビール'] },
  { id: 'sake', zh: '清酒', ja: '日本酒', en: 'Sake', price: ofYen(700), color: '#e8eef0', cap: '#c4302a', glass: true, shape: 'bottle', label: ['#f4efe2', '#b8261c', '清酒'] },
  { id: 'oolong', zh: '烏龍茶', ja: 'ウーロン茶', en: 'Oolong tea', price: ofYen(300), color: '#9a5a1a', cap: '#2a6a3a', glass: false, shape: 'bottle', label: ['#3a6a3a', '#f2e6c8', '烏龍茶'] },
  { id: 'ramune', zh: '彈珠汽水', ja: 'ラムネ', en: 'Ramune', price: ofYen(300), color: '#8ad0e8', cap: '#2f9e5a', glass: true, shape: 'bottle', label: ['#2a6ab0', '#ffffff', 'ラムネ'] },
  // cans
  { id: 'beerCan', zh: '罐裝啤酒', ja: '缶ビール', en: 'Canned beer', price: ofYen(450), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#e8d070', '#b8261c', 'ビール'] },
  { id: 'highball', zh: '調酒', ja: 'ハイボール', en: 'Highball', price: ofYen(450), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#1c2a4a', '#e8c45a', 'ハイボール'] },
  { id: 'coffee', zh: '罐裝咖啡', ja: '缶コーヒー', en: 'Canned coffee', price: ofYen(200), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#4a2a18', '#f2e2c0', '珈琲'] },
  { id: 'greenTea', zh: '綠茶', ja: '緑茶', en: 'Green tea', price: ofYen(200), color: '#9bb85a', cap: '#2f7a3a', glass: false, shape: 'can', label: ['#4a8a3a', '#ffffff', 'お茶'] },
  { id: 'cola', zh: '可樂', ja: 'コーラ', en: 'Cola', price: ofYen(250), color: '#4a2414', cap: '#c4302a', glass: false, shape: 'can', label: ['#b8201c', '#ffffff', 'コーラ'] },
  // the little bottles of cultured milk drink
  { id: 'yakult', zh: '養樂多', ja: '乳酸菌飲料', en: 'Cultured milk', price: ofYen(100), color: '#f2ece0', cap: '#c4302a', glass: false, shape: 'small', label: ['#f2ece0', '#c4302a', '乳酸菌'] },
  // a sports drink in its plastic bottle, the glass milk bottle with its paper cap, a chuhai in a can
  { id: 'sports', zh: '運動飲料', ja: 'スポーツドリンク', en: 'Sports drink', price: ofYen(250), color: '#a8d8ee', cap: '#1f6fb8', glass: true, shape: 'bottle', label: ['#f4f9fc', '#1f6fb8', 'スポーツ'] },
  { id: 'milk', zh: '牛奶', ja: '牛乳', en: 'Milk', price: ofYen(200), color: '#f6f2e6', cap: '#f4efe2', glass: true, shape: 'bottle', label: ['#f4f0e4', '#3a6ab0', '牛乳'] },
  // (more to choose from (the owner's, 2026-11-09): canned coffee black and with milk, a yuzu soda; a dark beer, shochu and umeshu in bottles)
  { id: 'blackCoffee', zh: '無糖黑咖啡', ja: 'ブラック缶コーヒー', en: 'Black coffee', price: ofYen(200), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#141414', '#f2f2f2', 'ブラック'] },
  { id: 'cafeAuLait', zh: '拿鐵咖啡', ja: 'カフェオレ', en: 'Café au lait', price: ofYen(200), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#e8d2b0', '#5a3418', 'カフェオレ'] },
  { id: 'yuzuSoda', zh: '柚子蘇打', ja: 'ゆずソーダ', en: 'Yuzu soda', price: ofYen(300), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#e8e070', '#2a5a2a', 'ゆず'] },
  { id: 'darkBeer', zh: '黑啤酒', ja: '黒ビール', en: 'Dark beer', price: ofYen(650), color: '#2a1408', cap: '#c4a040', glass: false, shape: 'bottle', label: ['#1a120c', '#e8c27a', '黒ビール'] },
  // (Korean soju in its green bottle (the owner's, 2026-11-10: it was Japanese shochu), and a green grape one)
  { id: 'shochu', zh: '韓國燒酒', ja: '韓国焼酎', en: 'Soju', price: ofYen(600), color: '#f2f6f0', cap: '#2e7d3a', glass: true, shape: 'bottle', label: ['#f6f8f2', '#1f7a3a', '소주'] },
  { id: 'umeshu', zh: '梅酒', ja: '梅酒', en: 'Umeshu', price: ofYen(550), color: '#c88a3a', cap: '#7a1a1a', glass: true, shape: 'bottle', label: ['#f2e6c8', '#7a1a2a', '梅酒'] },
  { id: 'chuhai', zh: '檸檬沙瓦', ja: 'チューハイ', en: 'Chu-hi', price: ofYen(400), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#f6b8c4', '#ffffff', 'チューハイ'] },
  // (more to the cultured milk's shelf (the owner's, 2026-11-10: a whole shelf of the one kind): drinking yogurt in a bigger little bottle, a
  // cultured soda in a can; and the green grape soju)
  { id: 'grapeSoju', zh: '青葡萄燒酒', ja: '青ぶどうソジュ', en: 'Green grape soju', price: ofYen(600), color: '#e6f2d2', cap: '#2e7d3a', glass: true, shape: 'bottle', label: ['#eaf6d8', '#3a7a2a', '청포도'] },
  { id: 'yogurt', zh: '優酪乳', ja: '飲むヨーグルト', en: 'Drinking yogurt', price: ofYen(200), color: '#f6eef2', cap: '#d94a7a', glass: false, shape: 'small', label: ['#fdf2f6', '#d94a7a', 'ヨーグルト'] },
  { id: 'lacticSoda', zh: '乳酸蘇打', ja: '乳酸菌ソーダ', en: 'Cultured soda', price: ofYen(250), color: '#c8ccd2', cap: '#9aa0a8', glass: false, shape: 'can', label: ['#ffffff', '#2a5ab0', '乳酸ソーダ'] },
  // (paper packs (the owner's, 2026-11-10: a Japanese 200 ml brick, its straw stuck to its back): an apple juice, a barley tea, a vegetable juice)
  { id: 'appleJuice', zh: '蘋果汁', ja: 'りんごジュース', en: 'Apple juice', price: ofYen(250), color: '#e8b04a', cap: '#c8302a', glass: false, shape: 'pack', label: ['#fbf6ea', '#c8302a', 'りんご'] },
  { id: 'barleyTea', zh: '麥茶', ja: '麦茶', en: 'Barley tea', price: ofYen(200), color: '#8a5a2a', cap: '#6a3a14', glass: false, shape: 'pack', label: ['#efe2bf', '#6a3a14', '麦茶'] },
  { id: 'vegJuice', zh: '蔬果汁', ja: '野菜ジュース', en: 'Vegetable juice', price: ofYen(200), color: '#d8501a', cap: '#2e7d3a', glass: false, shape: 'pack', label: ['#f8f2e2', '#2e7d3a', '野菜'] },
] as const
export type DrinkId = (typeof DRINKS)[number]['id']
/**
 * The two fridges: the ordinary drinks (teas, cola, a sports drink, milk, coffee, cultured milk) in the first, the
 * alcohol (sake and beer in bottles, beer, highballs and chuhai in cans) in the second. Each shelf, bottom up, is a row
 * of places, the big bottles low; the unit a drink lives in is where a customer goes for it.
 */
// (each shelf's drinks laid evenly across it by DiningRoom's shelfLayout, as wide as each stands: no pitch of its own)
export const FRIDGE_UNITS: { sign: [string, string]; shelves: { y: number; ids: DrinkId[] }[] }[] = [
  { sign: ['飲料', 'ドリンク'], shelves: [
    { y: 0.27, ids: ['oolong', 'oolong', 'oolong', 'greenTea', 'greenTea', 'greenTea', 'sports', 'sports', 'sports'] },
    { y: 0.636, ids: ['cola', 'cola', 'cola', 'ramune', 'ramune', 'ramune', 'yuzuSoda', 'yuzuSoda', 'yuzuSoda'] },
    // (the paper packs with the milk and the coffees (the owner's, 2026-11-10): twelve to the shelf)
    { y: 0.918, ids: ['milk', 'milk', 'coffee', 'coffee', 'blackCoffee', 'cafeAuLait', 'appleJuice', 'appleJuice', 'barleyTea', 'barleyTea', 'vegJuice', 'vegJuice'] },
    { y: 1.192, ids: ['yakult', 'yakult', 'yakult', 'yakult', 'yogurt', 'yogurt', 'yogurt', 'lacticSoda', 'lacticSoda', 'lacticSoda'] },
  ] },
  // (each kind on one shelf only (the owner's, 2026-11-10: the cans were on three), its plaque naming what's on it)
  { sign: ['酒類', 'お酒'], shelves: [
    { y: 0.27, ids: ['beer', 'beer', 'beer', 'beer', 'beer', 'darkBeer', 'darkBeer', 'darkBeer', 'darkBeer'] },
    { y: 0.636, ids: ['sake', 'sake', 'sake', 'sake', 'sake', 'umeshu', 'umeshu', 'umeshu', 'umeshu'] },
    { y: 0.918, ids: ['shochu', 'shochu', 'shochu', 'shochu', 'shochu', 'grapeSoju', 'grapeSoju', 'grapeSoju', 'grapeSoju'] },
    { y: 1.192, ids: ['beerCan', 'beerCan', 'beerCan', 'beerCan', 'highball', 'highball', 'highball', 'chuhai', 'chuhai', 'chuhai'] },
  ] },
]
/** which fridge a drink lives in */
export const fridgeUnitOf = (id: DrinkId) => Math.max(0, FRIDGE_UNITS.findIndex((u) => u.shelves.some((sh) => sh.ids.includes(id))))
/**
 * What stands in the fridges: each place holds a drink or nothing, and how many of it stand there one behind another (`counts`,
 * game/drinkStock's depthOf at most); drinks the player's taken out stand on the floor before their fridge. A customer who takes a drink
 * takes the front one of a place (the last of that kind in its fridge); the shop puts them back from the back; and the player can drag any
 * drink to another place in the same fridge (an empty one, among its own kind, or swapping a lone one), or out onto the floor, and back in
 * again. `ver` goes up with every change, for the drawing to follow.
 */
/** the drinks in the fridges and in the back, kept in the browser: a new shop's fridges are empty (stocked from the back by hand, in the drinks'
 * panel, or by a hired stocker), its back two cases of each. (CLAUDE.md's fixed rule 1: this key's name and its text, writeDrinks's, stay as
 * they are; item 1671 changed only when it's written: at the save points, a new game's start and each day's end, with the rest of the game,
 * never as the fridges change, so a reload never has one moment's drinks with another's books) */
export const DRINKS_KEY = 'jgs-drinks-1'
const DRINK_HOMES = FRIDGE_UNITS.map((u) => u.shelves.map((sh) => [...sh.ids] as string[]))
const keptDrinks = (() => { try { return readDrinks(keptText(DRINKS_KEY), DRINK_HOMES) } catch { return null } })()
/** the drinks kept in the back (the crates and cartons by the fridges, game/drinkStock): what's carried out to the fridges, bought by the case */
export const DRINK_BACK: { back: Back; ver: number } = keep(import.meta.hot, 'DRINK_BACK', { back: keptDrinks?.back ?? startBack(), ver: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __drinkBack?: typeof DRINK_BACK }).__drinkBack = DRINK_BACK
/** (item 1814) what's been asked for from the back at the drinks' panel, fridge by fridge (game/stock/drinkAsk), till it's put in; `keeper`: the
 * stock keeper's in the shop to see to it (guestbar/stocker's, frame by frame), `said`: he's answered to it */
export const DRINK_ASK = keep(import.meta.hot, 'DRINK_ASK', { units: FRIDGE_UNITS.map(() => null as DrinkAsk), keeper: false, said: true })
/** a fridge's places' drinks as asked for (none asked for: all of them) */
export const askedHomeOf = (u: number) => askedHome(DRINK_HOMES[u] as DrinkId[][], DRINK_ASK.units[u])
/** how many of what's asked for at a fridge are still to be put in; an ask with none left is done with */
export function askedLeft(u: number) {
  if (!DRINK_ASK.units[u]) return 0
  const n = askLeft(placesOf(u), DRINK_HOMES[u] as DrinkId[][], DRINK_BACK.back, DRINK_ASK.units[u])
  if (!n) DRINK_ASK.units[u] = null
  return n
}
/** a drink (none given: every one) asked for from the back at each fridge that holds it, or (`off`) no longer */
export function askDrinks(id?: DrinkId, off = false) {
  DRINK_ASK.units = DRINK_ASK.units.map((ask, u) => (id && !DRINK_HOMES[u].some((row) => row.includes(id)) ? ask : off ? askNotFor(ask, id) : askFor(ask, id)))
  if (!off) DRINK_ASK.said = false
}
/** the shop's cash, for buying from the room itself (App fills it in): how much there is, and paying out (a purchase in the ledger); (item
 * 1645) what may be spent on its stock, past nought on the suppliers' credit (game/money/economy's stockBudget): the cases bought by it */
export const SHOP_PURSE = keep(import.meta.hot, 'SHOP_PURSE', { cash: () => Infinity as number, budget: () => Infinity as number, spend: (n: number) => { void n } })
const NEW_FRIDGES = FRIDGE_UNITS.map((u) => emptyFridge<DrinkId>(u.shelves.map((sh) => sh.ids)))
export const FRIDGE_STOCK = keep(import.meta.hot, 'FRIDGE_STOCK', {
  units: (keptDrinks?.units as (DrinkId | null)[][][] | undefined) ?? NEW_FRIDGES.map((f) => f.rows),
  /** how many stand in each place, one behind another (0 where there's nothing) */
  counts: keptDrinks?.counts ?? NEW_FRIDGES.map((f) => f.counts),
  /** (x, z: out on the floor before the fridge, in its own frame; w: set down on a table, anywhere, in the scene's) */
  // (`lift`: how far a fallen one lying still is raised to rest on the floor, measured once it's come to rest (DiningRoom); `hit`: it's
  // landed from this fall (what landing does to it, game/spills, done once, not at every bounce); `base`: the boards' real top there, in the
  // fridge's frame (its own floor is a centimetre under it))
  // (`vx`, `vz`: thrown (item 248), how fast it's going along the floor, in the air and sliding after; `spin`, `ang`: how fast it tumbles
  // end over end in the air and how far it's gone round, about (`ax`, 0, `az`); none of it kept in the save, which keeps only the places)
  // (items 1299, 1303: `uid` its own for as long as it's out (what draws it is kept by it, not by its place in the list: a drink before it put
  // back or broken, the rest moved up the list, and each was drawn a frame as another); `from` the place it was taken out of; `by` which of the
  // floor's staff (a server's index, the owner's when he serves) has gone for it to put it back, `held` it's in their hand (GuestBar3D draws
  // it there); `drag` the player has it. Item 1300: `sip` taken out by one of the shop's own (`by`) to drink themselves, held from the start,
  // never put back nor taken up off the floor: drunk, and its empty thrown away (drinkGone))
  out: [] as { id: DrinkId; unit: number; x: number; z: number; w?: [number, number, number]; fy?: number; vy?: number; fell?: number; tip?: number; roll?: number; tipped?: boolean; lift?: number; hit?: boolean
    base?: number; vx?: number; vz?: number; spin?: number; ang?: number; ax?: number; az?: number
    uid?: number; from?: [number, number]; by?: number; held?: boolean; drag?: boolean; sip?: boolean; /** (item 1947) opened, its cap off */ open?: boolean }[],
  ver: 0,
})
/** (items 1299, 1303) the next drink out's own number (FRIDGE_STOCK.out's `uid`) */
const OUT_UID = keep(import.meta.hot, 'OUT_UID', { n: 1 })
/** (items 1299, 1303) what draws each drink that's out (dining/fridgeStock's, by the drink: GuestBar3D moves one in a hand with it), and each
 * fridge's frame its drinks are drawn in (that fridgeStock's own); a place a drink's just been put into from the front by hand, its others
 * there pushed back a step as it goes in (fridgeStock slides them, as it does those behind one taken from the front the other way) */
export const STRAY = keep(import.meta.hot, 'STRAY', { drawn: new Map<object, THREE.Object3D>(), hosts: [null, null] as (THREE.Object3D | null)[],
  push: [] as { unit: number; r: number; k: number }[] })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stray: STRAY, __pullOut: pullOut })
/** a fridge's places as game/drinkStock takes them (its own rows and counts, changed in place) */
export const placesOf = (unit: number): Places<DrinkId> => ({ rows: FRIDGE_STOCK.units[unit], counts: FRIDGE_STOCK.counts[unit] })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stock: FRIDGE_STOCK, __fridgeUnits: FRIDGE_UNITS })
// (item 1671: kept at the save points (game/system/savePoint), with the rest of the game; it was kept every second and a half the fridges or
// the back had changed, the game's books every 4 s on their own)
keepsInSave(DRINKS_KEY, () => writeDrinks({ units: FRIDGE_STOCK.units, counts: FRIDGE_STOCK.counts, back: DRINK_BACK.back }))
/**
 * Glass broken on the floor (game/spills; the owner's, 2026-11-10): a bottle let fall from high enough, its shards and its drink there, a
 * hazard (hazard_spill) till a floor server sweeps it up (GuestBar3D). Where it hit (the scene's frame, on the floor); its drink's colour
 * and how clear its puddle is (0 milk, 1 water); its glass's tint; a seed (its shards, its puddle's shape); when (performance clock); which
 * server's on it (their index) and how much of it's left (1, swept away to 0 as they work); `unit`, the scene's units to a metre there; Spills
 * draws it
 */
export type Spill = { key: number; at: [number, number, number]; unit: number; drink: string; clear: number; glass: string; seed: number; t0: number; by: number | null; left: number
  /** the drink still on the floor, 1 to 0 as it's wiped up after the glass is swept (item 116) */
  wet: number
  /** (item 1877) no glass in it: a cup of water spilt (`water`: mopped up, or dried by itself), or a paper cup to be swept up with the floor (`cup`, its
   * number: decor/looseCupState; nothing drawn but the cup) */
  kind?: 'water' | 'cup'; cup?: number }
export const SPILLS: { list: Spill[]; next: number } = keep(import.meta.hot, 'SPILLS', { list: [], next: 1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __spills?: typeof SPILLS }).__spills = SPILLS
/** the drinks' stock panel (shops/grill/DrinkStockPanel), opened from the back stock by the fridges: open or not, and who's watching */
export const DRINK_PANEL = keep(import.meta.hot, 'DRINK_PANEL', { open: false })
// (item 1751, the owner's 「壞掉了，原本點這些也會打開庫存」: who's listening kept over a hot update of this file, as the rest of its state
// is (keep): a new empty one, and the panels' listeners left on the old, nothing clicked in the room opened the stock till the page was reloaded)
const drinkPanelSubs = keep(import.meta.hot, 'drinkPanelSubs', new Set<() => void>())
export function setDrinkPanel(open: boolean) { if (DRINK_PANEL.open === open) return; DRINK_PANEL.open = open; drinkPanelSubs.forEach((f) => f()) }
export const onDrinkPanel = (f: () => void) => { drinkPanelSubs.add(f); return () => { drinkPanelSubs.delete(f) } }
/** the ingredients' freezer clicked open (Decor): App takes the camera to the grill and opens the pantry's panel there, while the shop's shut */
/** the stock panel asked for from the room, on a tab: by the freezer opened, a fridge's doors under the cook table opened, the charcoal's sack
 * clicked; `close`, how what asked is shut again when the panel's shut (the freezer's lid, the fridge's doors) */
type PantryAsk = (tab: string, from: 'freezer' | 'sack' | 'cubby', close?: () => void, focus?: string) => void
const pantryAsks = keep(import.meta.hot, 'pantryAsks', new Set<PantryAsk>())
export function askPantry(tab: string = 'frozen', from: 'freezer' | 'sack' | 'cubby' = 'freezer', close?: () => void, focus?: string) { pantryAsks.forEach((f) => f(tab, from, close, focus)) }
export const onPantryAsk = (f: PantryAsk) => { pantryAsks.add(f); return () => { pantryAsks.delete(f) } }
/** the freezer's lid (or a fridge's doors) shut in the room: the stock panel it opened shuts with it (the owner's) */
const pantryShuts = keep(import.meta.hot, 'pantryShuts', new Set<() => void>())
export function shutPantry() { pantryShuts.forEach((f) => f()) }
export const onPantryShut = (f: () => void) => { pantryShuts.add(f); return () => { pantryShuts.delete(f) } }
/** a customer takes a drink: the front one of the last place holding that kind (any kind at all if it's run out); the fridge it was in and
 * what was taken, or null: none there at all (item 1725: taken by someone before them; they'd had one for nothing, and paid for it) */
// (item 1849: `may`, what they're sold: theirs gone by the time they're at it, they don't come away with just anything (a child with a beer))
export function takeDrink(id: DrinkId, may: (d: DrinkId) => boolean = () => true): { unit: number; id: DrinkId } | null {
  const at = findDrink(id, may)
  if (!at) return null
  takeFromPlace(placesOf(at.unit), at.r, at.k)
  FRIDGE_STOCK.ver++
  return { unit: at.unit, id: at.id }
}
/** (item 1931) and which it'd be, left where it is: its fridge, its shelf, its place along it (their hand goes in to it) */
export function findDrink(id: DrinkId, may: (d: DrinkId) => boolean = () => true): { unit: number; r: number; k: number; id: DrinkId } | null {
  const home = fridgeUnitOf(id)
  for (const u of [home, ...FRIDGE_STOCK.units.map((_, i) => i).filter((i) => i !== home)]) {
    const rows = FRIDGE_STOCK.units[u]
    for (const want of [id, null as DrinkId | null]) {
      for (let r = rows.length - 1; r >= 0; r--) {
        for (let k = rows[r].length - 1; k >= 0; k--) {
          const got = rows[r][k]
          if (got && (want ? got === want : may(got))) return { unit: u, r, k, id: got }
        }
      }
    }
    if (u === home) break
  }
  return null
}
/** (item 1931) the front one of a place taken out of it by hand: null if what was there isn't any more */
export function takeAt(u: number, r: number, k: number, id: DrinkId): { unit: number; id: DrinkId } | null {
  if (FRIDGE_STOCK.units[u]?.[r]?.[k] !== id || !takeFromPlace(placesOf(u), r, k)) return null
  FRIDGE_STOCK.ver++
  return { unit: u, id }
}
/** the player moves a drink from one place to another in a fridge (into an empty one or among its own kind, or a lone one swapped with a
 * lone one): whether it moved */
export function moveDrink(unit: number, from: [number, number], to: [number, number]) {
  const ok = moveBetween(placesOf(unit), from, to)
  if (ok) FRIDGE_STOCK.ver++
  return ok
}
/** the player takes a drink out of a fridge, the front one of its place, and stands it on the floor before it (x across, z out from it) */
export function pullOut(unit: number, from: [number, number], x: number, z: number, w?: [number, number, number]) {
  const id = takeFromPlace(placesOf(unit), from[0], from[1])
  if (!id) return
  FRIDGE_STOCK.out.push({ id, unit, x, z, w, uid: OUT_UID.n++, from: [from[0], from[1]] })
  FRIDGE_STOCK.ver++
}
/** a drink that's out is set down somewhere else on a table */
export function moveOut(index: number, w: [number, number, number]) {
  const o = FRIDGE_STOCK.out[index]
  if (!o) return
  o.w = w
  FRIDGE_STOCK.ver++
}
/**
 * Where a ray from the pointer meets a table a drink can be set down on, if it does: the cook's table's top (not on its
 * stone ring, not in the notch the cook stands in) and the tops of the bar's counters, wherever along them. The point, in the
 * scene's own frame, or null.
 */
export function tableHit(ray: THREE.Ray): THREE.Vector3 | null {
  const best: { p: THREE.Vector3; t: number }[] = []
  const at = (y: number, ok: (p: THREE.Vector3) => boolean) => {
    if (Math.abs(ray.direction.y) < 1e-6) return
    const t = (y - ray.origin.y) / ray.direction.y
    if (t <= 0) return
    const p = ray.origin.clone().addScaledVector(ray.direction, t)
    if (ok(p)) best.push({ p, t })
  }
  // (the cook's table: its top is the scene's y = 0; item 1678: slid in the world with the kitchen)
  at(0, (w) => {
    const p = w.clone().sub(KITCHEN_SLID)
    const lay = p.dot(LAY), along = p.dot(ALONG)
    if (lay < -2.0 || lay > 2.6 || along < -2.3 || along > 3.0) return false
    if (Math.hypot(p.x, p.z) < 2.0) return false
    if (lay > 1.75 && along > -1.85 && along < -0.3) return false
    return true
  })
  // (the bar's tops)
  const top = GRILL_BAR_TOP * GRILL_SCALE + GRILL_OFFSET.y
  at(top, (p) => {
    const q = p.clone().sub(GRILL_OFFSET).divideScalar(GRILL_SCALE)
    return GRILL_COUNTERS.some((c) => {
      const d = q.clone().sub(new THREE.Vector3(c.at.x, 0, c.at.z)).setY(0)
      return Math.abs(d.dot(c.along)) <= c.length / 2 + 0.1 && Math.abs(d.dot(c.lay)) <= 0.27
    })
  })
  best.sort((a, b) => a.t - b.t)
  return best[0]?.p ?? null
}
/** and puts one back, into an empty place or among its own kind with room: in at the front by hand, those there pushed back a step as it goes
 * in (items 1299, 1303: it went in at the back of them, the one in hand gone from the front and one more shown at the back) */
export function putBack(index: number, unit: number, to: [number, number]) {
  const o = FRIDGE_STOCK.out[index]
  const had = FRIDGE_STOCK.counts[unit]?.[to[0]]?.[to[1]] ?? 0
  if (!o || !putInPlace(placesOf(unit), to[0], to[1], o.id)) return false
  if (had > 0) STRAY.push.push({ unit, r: to[0], k: to[1] })
  STRAY.drawn.delete(o)
  FRIDGE_STOCK.out.splice(index, 1)
  FRIDGE_STOCK.ver++
  return true
}

/** (item 1299) a drink off the floor with no room for it in a fridge (its kind's places full in both), put away with the back stock in the
 * stock room by whoever took it up: the shop's stock as it was, one more in the back instead of in a fridge (the stock keeper fills the
 * fridges from there) */
export function stowBack(index: number) {
  const o = FRIDGE_STOCK.out[index]
  if (!o) return false
  DRINK_BACK.back = { ...DRINK_BACK.back, [o.id]: (DRINK_BACK.back[o.id] ?? 0) + 1 }
  DRINK_BACK.ver++
  STRAY.drawn.delete(o)
  FRIDGE_STOCK.out.splice(index, 1)
  FRIDGE_STOCK.ver++
  return true
}
/** (item 1300) a drink one of the shop's own took out of a fridge for themselves, drunk and its empty thrown away: gone (the shop's stock
 * went down by it as it was taken out of its place) */
export function drinkGone(index: number) {
  const o = FRIDGE_STOCK.out[index]
  if (!o) return false
  STRAY.drawn.delete(o)
  FRIDGE_STOCK.out.splice(index, 1)
  FRIDGE_STOCK.ver++
  return true
}
/** (item 1300) one of the shop's own taking a drink out of a fridge for themselves (GuestBar3D): App books what the bottle cost as the shop's
 * own use and says so in the day's log (`who`: the server's id; null the owner) */
export const SELF_DRINK = keep(import.meta.hot, 'SELF_DRINK', { onTake: null as null | ((id: DrinkId, who: string | null) => void) })

/** (item 1293) the children's drinks (one's own pick of them, drinkFor; given one to calm them, kidTreat) */
export const KID_DRINKS: readonly DrinkId[] = ['ramune', 'yakult', 'cola', 'yuzuSoda', 'yogurt', 'lacticSoda', 'appleJuice']
/** what each kind of customer takes from the fridge: the children a ramune, the old folk tea, the rest any (item 1725: the list, what
 * they'd have instead if theirs has run out taken from it) */
export const drinksOf = (kind: string): readonly DrinkId[] => {
  if (kind === 'kid' || kind === 'kidGirl') return KID_DRINKS
  if (kind === 'grandma' || kind === 'grandpa' || kind === 'ama') return (['oolong', 'greenTea', 'yakult', 'sake', 'umeshu', 'yogurt', 'barleyTea'])
  if (kind === 'schoolgirl' || kind === 'schoolboy') return (['cola', 'ramune', 'greenTea', 'coffee', 'yakult', 'cafeAuLait', 'yuzuSoda', 'lacticSoda', 'yogurt', 'appleJuice', 'vegJuice'])
  if (kind === 'salaryman' || kind === 'civilServant') return (['beerCan', 'coffee', 'highball', 'beer', 'blackCoffee', 'darkBeer', 'shochu'])
  if (kind === 'uncle') return (['beer', 'sake', 'highball', 'beerCan', 'shochu', 'darkBeer'])
  if (kind === 'delinquent' || kind === 'bosozoku' || kind === 'gyaru' || kind === 'collegeStudent') return (['shochu', 'grapeSoju', 'chuhai', 'highball', 'beerCan', 'cola'])
  // (item 377: the taxi driver on duty nothing with alcohol in it; the night's trades after their work a drink of their own)
  if (kind === 'taxiDriver') return (['blackCoffee', 'coffee', 'oolong', 'greenTea', 'cola', 'barleyTea'])
  // (item 1946: in the uniform they serve in, or a monk or a shrine's maiden: nothing with alcohol in it)
  if (kind === 'policeOfficer' || kind === 'postman' || kind === 'fireCorps') return (['blackCoffee', 'coffee', 'barleyTea', 'oolong', 'greenTea', 'cola'])
  if (kind === 'cabinCrew') return (['oolong', 'greenTea', 'vegJuice', 'cafeAuLait', 'yuzuSoda', 'blackCoffee'])
  if (kind === 'monk') return (['greenTea', 'barleyTea', 'oolong', 'yuzuSoda'])
  if (kind === 'shrineMaiden') return (['greenTea', 'yuzuSoda', 'cafeAuLait', 'barleyTea', 'yogurt'])
  if (kind === 'wrestler' || kind === 'ballPlayer') return (['beer', 'highball', 'beerCan', 'oolong', 'cola', 'barleyTea', 'chuhai'])
  if (kind === 'florist') return (['umeshu', 'yuzuSoda', 'greenTea', 'cafeAuLait', 'sake', 'barleyTea'])
  if (kind === 'housewife') return (['oolong', 'greenTea', 'yuzuSoda', 'umeshu', 'barleyTea', 'cafeAuLait'])
  if (kind === 'constructionWorker' || kind === 'marketWorker') return (['beer', 'shochu', 'sake', 'highball', 'beerCan', 'oolong'])
  if (kind === 'offShiftChef') return (['sake', 'shochu', 'beer', 'umeshu', 'darkBeer'])
  if (kind === 'bandman' || kind === 'nurse') return (['highball', 'beer', 'chuhai', 'lacticSoda', 'grapeSoju', 'beerCan'])
  return (['beer', 'highball', 'sake', 'beerCan', 'oolong', 'coffee', 'cola', 'umeshu', 'yuzuSoda', 'cafeAuLait', 'grapeSoju', 'lacticSoda', 'vegJuice', 'barleyTea'])
}
/** the one of them customer `id` would choose */
export const drinkFor = (kind: string, id: number): DrinkId => { const l = drinksOf(kind); return l[id % l.length] }

/** (item 1293) how many of a drink stand in the fridge it lives in (where a customer goes for it: takeDrink looks there), in any of its places */
export const inItsFridge = (id: DrinkId) => {
  const u = fridgeUnitOf(id), rows = FRIDGE_STOCK.units[u], counts = FRIDGE_STOCK.counts[u]
  let n = 0
  rows?.forEach((row, r) => row.forEach((x, k) => { if (x === id) n += counts?.[r]?.[k] ?? 0 }))
  return n
}
/** (item 1293) the drink child `id` would be given to calm them, as the fridges stand now (game/calm's treatOf): theirs, else another of the
 * children's; null, none */
export const kidTreat = (id: number) => treatOf(drinkFor('kid', id), KID_DRINKS, inItsFridge)
/** (item 1725, the owner's 「冰箱是空的，但是客人拿的到?」) what customer `id` of `kind` gets up for, as the fridges stand now (game/guests/
 * drinkPick): theirs, else another of their kind's, else whatever there is they're sold (item 1849: drinkPick's soldTo); null, nothing for them: they stay sat */
export const fridgePick = (kind: string, id: number) => drinkPick(drinkFor(kind, id), drinksOf(kind), DRINK_IDS, (d) => (soldTo(id, d) ? inItsFridge(d) : 0))
const DRINK_IDS: readonly DrinkId[] = DRINKS.map((d) => d.id)

/** each toilet: how many are going through its door just now and whether someone's inside, locked (GuestBar3D); whether the player's
 * opened it; its upkeep (game/restroom: how clean, how much paper); whether its washstand's tap's been turned on by hand (metered by the
 * minute, App), and the water in its bowl and the bowl's stopper (game/basin); and when it last flushed, was scrubbed, played its Otohime,
 * was knocked at, or a guest last washed their hands at its washstand, or dried them at its hand dryer (performance.now() ms, for the room's
 * animations and sounds) */
// (`towels`: sheets left in the washroom's paper towel box, `soap`: presses left in its hand soap (game/washroom); `towelAt`, `pumpAt`: when a
// sheet was last pulled, the pump last pressed, by a guest or a click)
const wcOf = () => ({ passing: 0, inside: 0, open: false, room: freshRoom(), tap: false, basin: emptyBasin(), flushAt: -1e9, scrubAt: -1e9, otoAt: -1e9,
  knockAt: -1e9, rollAt: -1e9, washAt: -1e9, handAt: -1e9, dryAt: -1e9, towels: TOWEL_FULL, soap: SOAP_FULL, towelAt: -1e9, pumpAt: -1e9 })
export const TOILETS = keep(import.meta.hot, 'TOILETS', { m: wcOf(), f: wcOf() })
/** (items 1131, 1142) where a guest washing their hands at each washroom's washstand holds them, in the world (Restroom's WashstandLive keeps
 * it, their figure reaches to it, guestbar/labels): over its bowl's drain, a little over its inner lip, under the tap's mouth; none till the
 * stand's drawn */
export const WASH_SPOT = keep(import.meta.hot, 'WASH_SPOT', { m: null as THREE.Vector3 | null, f: null as THREE.Vector3 | null })
/** points off the taste of what each guest eats, for what they found in the toilet (Roasting reads it) */
export const WC_GRUMBLE = keep(import.meta.hot, 'WC_GRUMBLE', new Map<number, number>())
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __toilets?: typeof TOILETS }).__toilets = TOILETS
// (and the drain's water on its way, item 764: its flow and wet, read by the probes)
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __drainFlow?: typeof DRAIN_FLOW }).__drainFlow = DRAIN_FLOW

/**
 * How far the kitchen's floor lies below the customers' (in the scene's own units): less than 0, it's raised above it, a dais the
 * cooks stand on, so the cook's table comes to their waist (they're the boss's height); a step up at each gate and across its end.
 */
export const KITCHEN_DROP = -0.16
/**
 * The kitchen's work counters' tops over the floor they stand on (the warming counter and the rice-ball counter joined, blender/warmer.py's
 * H; Decor's COUNTER_TOP and PREP_TOP, Stove's TOP from it). Item 1085, its second part (the owner's 「因為人物都偏矮，在操作時…容易爆掉…把各
 * 桌椅尤其是桌子，調矮沒關係。合理度比較重要。」): 1.236 they were, the sink's height, up to the third cook's chin (62% of his height as he
 * works at them, tests/e2e/_back1085), so he was drawn back off them and bent where their top was; 0.992 now, half his height, as the bar's
 * is a server's, and as high as the serving counter beside them (blender/servecounter.py's 0.496 in the bar's units). The sink keeps its
 * height, its step stool (item 221) under the one washing: 0.92 over their feet, 48%
 */
export const WORK_TOP = 0.992
/**
 * The sunken kitchen inside the counters, in the first counter's frame (along it, and lay from its middle): from the
 * side counter's cook's face to a little past the first counter's far end, and from the first counter's cook's face
 * (the bar's base stands this far over its middle line) out to the room's front edge.
 */
export function kitchenOf(cs: Counter[]) {
  const c0 = cs[0], c1 = cs[1]
  const room = roomOf(cs)
  const along0 = c1 ? c1.at.clone().addScaledVector(c1.lay, 0.28).sub(c0.at).dot(c0.along) : -c0.length / 2
  return { along: [along0, roomEnd(c0) + 0.15] as [number, number], lay: [0.28, room.lay[1]] as [number, number] }
}
/** where the staff's way through each counter's gate lies on the kitchen's edge: along the first counter's cook's face, and
 * along (in lay) the kitchen's side by the side counter */
/** how much further than the side gate's doorway its steps reach, inward along the counter */
const SIDE_STEP_EXTRA = 0.22
export function kitchenGatesOf(cs: Counter[]) {
  const c0 = cs[0], c1 = cs[1]
  const g0 = gateOf(c0, BAR_GATES[0])
  // (the way through is the gap in the base, from the hinge's post to the counter's end: its width w, not the door leaf's; item 1678: and on
  // past the end, as far again as the kitchen's slid from the till)
  const a = [g0.hinge, g0.hinge + BAR_GATES[0].end * (gateCut(BAR_GATES[0]) + (c0.slid ?? 0))].sort((p, q) => p - q) as [number, number]
  let side: [number, number] | null = null
  if (c1 && BAR_GATES[1]) {
    const g1 = gateOf(c1, BAR_GATES[1])
    const at = (s: number) => c1.at.clone().addScaledVector(c1.along, s).sub(c0.at).dot(c0.lay)
    // (the steps reach a good way further in than the door, along the counter, to fill the well beside it)
    side = [at(g1.hinge), at(g1.hinge + BAR_GATES[1].end * (gateCut(BAR_GATES[1]) + SIDE_STEP_EXTRA))].sort((p, q) => p - q) as [number, number]
  }
  return { first: a, side }
}

/** the till: how far past the first counter's middle it stands (it butts on to the counter's end), and its size */
export const TILL = { along: 0.75, W: 1.2, D: 0.82, rise: 0.22,
  /** how far back from the first counter's line (toward the kitchen) its middle stands */
  lay: 0.3 }

/** the till's live state: what its displays read and how far its drawer is out (0 shut, 1 open), set by the customer paying there */
export const TILL_STATE = keep(import.meta.hot, 'TILL_STATE', { text: '0', drawer: 0,
  /** how far on the customer's payment has got (0..1; -1 when no one's paying), the note they hand over and the change they're due */
  // (item 1356: paying by the change tray (`tray`, game/money/till's trayPays: all cash), on past 1 to TRAY_K, its beats up to the note laid
  // on the tray where they always were; the cash key pressed later, as the cashier takes the note off it (till's payTimes' payIn))
  k: -1, tender: 0, change: 0, tray: false,
  /** what's rung up for the customer paying: each dish, then the drink if any; and how many of those are dishes */
  parts: [] as number[], items: 0,
  /** the drawer pulled out by hand (clicked), apart from the customers' payments */
  manual: false,
  /** the one paying pays by card (on the reader, no cash), how many groups are waiting to pay, and so whether the tablet's in use (game/till) */
  card: false, queue: 0, tablet: false,
  /** what the one paying owes, and their number */
  bill: 0, payer: 0,
  /** this payment's receipt printed (cashRegister: none with the printer out of paper and no spare roll) */
  slip: true })
/** what a customer's bill comes to: the dishes they ordered and the drink from the fridge, if they took one */
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __till?: typeof TILL_STATE }).__till = TILL_STATE
/**
 * the money in the register's drawer (game/till): the day's float, and each cash customer's bill put in as they pay; the owner takes a
 * compartment's worth out by clicking it, and `onTake` (set by App) puts it to the shop's cash. `onPaid` (App's too): a bill paid at the
 * till, by card or into the drawer; `paid`, the last few who've paid, so each pays once
 */
// (item 1213: `onSettle` (App's too): the owner taking the night's money up at the till after closing (staff/Boss.tsx), a compartment at a
// time: what's come out of the drawer into the shop's cash with each (below nought: change put in from it), and once he's done, all he took)
// (item 1639: `spare`, the money counted in the stand's two drawers (game/money/spareCash: notes left, coins right), put back as it started
// each night once the owner's taken the day's money up (restockSpare); `trips`, the drawers the cashier's been to for change and not yet seen
// opened (0 the notes', 1 the coins'): till/TillDesk opens each a moment, in turn)
// (item 1639: `box`, where the night's money is once he's taken it out (game/money/safeBox): in his bank bag up the stair, then in the safe
// upstairs; only where it is, nothing booked by it)
export const TILL_CASH: { drawer: DrawerCash; onTake: ((amount: number) => void) | null
  onPaid: ((guest: number, amount: number, card: boolean, phone?: boolean) => void) | null; paid: Set<number>
  onSettle: ((step: number, done?: number) => void) | null; spare: Spare; trips: (0 | 1)[]; box: SafeBox } =
  keep(import.meta.hot, 'TILL_CASH', { drawer: openingFloat(), onTake: null, onPaid: null, paid: new Set(), onSettle: null, spare: spareStart(), trips: [], box: newSafeBox() })
// (a page kept over a hot reload from before `box` was: an empty one; from before the money had its currency (item 1978): counted into it)
TILL_CASH.box ??= newSafeBox()
TILL_CASH.drawer = drawerFrom(TILL_CASH.drawer) ?? openingFloat()
if (TILL_CASH.spare?.notes.cur !== currencyNow()) TILL_CASH.spare = spareStart()
// (item 1978, the owner's 「每當切換幣值時它是會變動的(美、台、日幣，面額大小及實際樣式)」: another currency picked, the drawer's money is that
// currency's from then on, what it's worth the same but for the odd coin (game/till's changeTill); the spare money, a fixed float, is put
// out afresh in it, no trips owed)
replaces(import.meta.hot, onCurrency(() => {
  const cur = currencyNow()
  if (TILL_CASH.drawer.cur !== cur) TILL_CASH.drawer = changeTill(TILL_CASH.drawer, cur)
  TILL_CASH.spare = spareStart(cur)
  TILL_CASH.trips = []
}))
/**
 * (item 1639, the owner's 「...都會把錢拿到2樓保險箱」) the owner's trip up to the safe with the night's money (game/staff/safeTrip's beats):
 * `on` from his foot on the stair behind the staff's door till he's down it again (staff/Boss: not drawn downstairs meanwhile; rooms/DormRoom
 * draws him up there), `t` how far into it (s, the game's), `walk` how far it is from the stair's head to where he crouches before the safe
 * (the room's units: DormRoom's, as it sets it out), `put` whether the bag's in it yet, `at` when Boss last moved it on (performance.now():
 * the room leaves him undrawn once it's stood a while, Boss gone)
 */
// (item 1741: `back`, one come in on him before the money was in: 1 going back over what he'd done (the door pushed to, the bag back out:
// game/staff/safeTrip's safeRewind), 2 on his way down again with it; `forced`, gone up late in the morning whoever's there (safeLate):
// on with it then)
export const SAFE_TRIP = keep(import.meta.hot, 'SAFE_TRIP', { on: false, t: 0, walk: 2.4, put: false, at: 0, back: 0 as 0 | 1 | 2, forced: false })
// (a page kept over a hot reload from before `back` was)
SAFE_TRIP.back ??= 0
/** (item 1960) the owner up in the room with those living in for a while (game/staff/ownerVisit): `on` from his foot on the stair till he's down it again (staff/Boss: not drawn
 * downstairs meanwhile; rooms/dorm/OwnerVisit draws him up there), `t` how long since (s, the game's), `len` how long he means to stay; `leave`, his time's up or he's wanted, for
 * `left` s now; `gone`, down out of sight on its steps again (the room's, while it's looked at: `seen`); `done` the last of the day's visits he made; `asked`, the player's asked him
 * up there; `at`, when he set off (performance.now()), `last` the same by the clock (its minutes from day 0); the player looking in on them up there: `since` when, `eyes` last
 * (performance.now()); `talk`, two at odds up there he's asked up to sit down (the player's click on one of them: rooms/dorm/homeNow's sitDown); (item 2015) `errand`, the washing he's gone up for (null: to
 * see them): to be hung out, or taken in (rooms/dorm/washNow), `late` how long he's been wanted down here with it not all in yet (s) */
export const HOME_VISIT = keep(import.meta.hot, 'HOME_VISIT', { on: false, t: 0, len: 0, leave: false, left: 0, gone: false, seen: -1e9, done: '', asked: -1e9, at: -1e9, can: false, game: false, last: -1e9, eyes: -1e9, since: -1e9,
  talk: null as readonly [string, string] | null, errand: null as 'air' | 'bringIn' | null, late: 0 })
// (a page kept over a hot reload from before `errand` was)
HOME_VISIT.errand ??= null
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __homeVisit: HOME_VISIT })
/** (item 1741) whether each of those living in could see the owner at the safe this frame, as the room upstairs draws them (rooms/DormRoom's
 * Resident, while it's drawn: `at`, performance.now()); rooms/safeWatch reckons it from the clock and the shop besides, the room or not */
export const SAFE_EYES = keep(import.meta.hot, 'SAFE_EYES', new Map<string, { sees: boolean; at: number }>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __safeTrip: SAFE_TRIP, __tillCash: TILL_CASH, __safeEyes: SAFE_EYES })
/** (item 1639) the stand's drawers put back as they started (the fixed float), the owner's done with the day's money: no trips owed */
export function restockSpare() { TILL_CASH.spare = spareStart(); TILL_CASH.trips = [] }
/**
 * (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」) the owner at the till
 * after closing, taking the drawer up to its float (staff/Boss.tsx): `on` while he's sat at it (the register keeps the drawer out for him:
 * guestbar/register), `k` the compartment or cup his hand goes to (its denomination, 0 none). The register puts in, as it's drawn (the
 * world's): `at` that compartment's money with the drawer as far out as it is, `bag` where his bank bag lies on the counter (its middle, on
 * the counter's top) beside the drawer on his left, `count` before him over the drawer where the notes are counted in his hands, `front`
 * the middle of the drawer's front (pushed home there), and `scale` the till's size in the world (its money's, for the money in his hand);
 * `open` how far out the drawer is, `seen` when it last did
 */
export const TILL_COUNT = keep(import.meta.hot, 'TILL_COUNT', { on: false, k: 0, at: new THREE.Vector3(), bag: new THREE.Vector3(), count: new THREE.Vector3(),
  front: new THREE.Vector3(), scale: 1, open: 0, seen: -1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __tillCount?: typeof TILL_COUNT }).__tillCount = TILL_COUNT
/** (item 1238) the cashier getting the till ready before the shop opens (game/staff/tillPrep): `on` while she's at it, `t` how long (the
 * game's s) and for which day, `at` when last said (roasting/crewWalk's: a cashier gone from her chair, or let go, says nothing more, and
 * the drawer and the cloth aren't left out for her); guestbar/register opens the drawer and presses the key as it says, draws her cloth and
 * says where her hands go (the world's: `left`, `right`, as StaffFigure's handsAt) and how far she leans to it, `seen` when */
export const TILL_PREP = keep(import.meta.hot, 'TILL_PREP', { on: false, t: 0, day: -1, at: -1, left: new THREE.Vector3(), right: new THREE.Vector3(), lean: 0, seen: -1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __tillPrep?: typeof TILL_PREP }).__tillPrep = TILL_PREP
/** the shop seeing to customers kept waiting (item 348, game/calm): asked from their label, what each's been given (`used`) */
// (item 2023, the owner's 「這邊給個回饋感不夠，如果送小菜會真的有人料理有人端去送。」: it was done on the kitchen's next beat, a line and their wait's start
// moved on. How each's being seen to, a step at a time, is guestbar/calmRun's now, from the press on. `give`, Roasting's: so much of their patience
// back there and then (their face with it), and their own word of it; the dish on the house in front of them (`dish`), theirs to eat)
// (item 1293: `treats`, the children told to take a drink from the fridge on the house, not yet gone for it (Roasting puts them in, GuestBar3D
// sends them off for it); `onTreat`, App's, as one's taken: its cost the shop's, the log told)
// (item 1582: the small dish on the house one off tonight's menu (game/calmSide), App's: `sideNow` the one that'd be given as the menu and
// the stock stand (the button says which, what it's on the menu for and what it costs; none, greyed). It was edamame at a flat NT$30, booked by
// `onDone`. Item 2023: `not` what they've ordered themselves, given only with nothing else to; `owed` those promised and not begun on yet; `sideWhy`, with
// none, why (game/calmSide's NoSide: the button says so). `takeSide`,
// as the cook takes up its food: that one, or another with none of it left by now (`only`: that one or none), a portion out of stock and its cost the
// shop's (null: none to be had); `onSide`, before them: on their bill, at nothing)
export const CALM_ASK = keep(import.meta.hot, 'CALM_ASK', { used: new Map<number, CalmKind[]>(),
  give: null as ((guest: number, share: number, kind: CalmKind, said?: Record<Lang, readonly string[]>, dish?: boolean) => number) | null,
  sideNow: null as ((not?: readonly string[], owed?: readonly string[]) => CalmSide | null) | null, sideWhy: null as ((not?: readonly string[]) => NoSide) | null,
  takeSide: null as ((dish: string, not?: readonly string[], only?: boolean) => CalmSide | null) | null, onSide: null as ((guest: number, dish: string) => void) | null,
  treats: new Set<number>(), onTreat: null as ((guest: number, id: DrinkId) => void) | null })
/** a customer's bill paid at the till, once: cash into the drawer, and the shop's books told (GuestBar3D: as the cash key's pressed, or
 * as they're by the till if a frame went past that moment; item 195: the register put it in the drawer only on the frame the key went
 * down). (item 1978) `amount` is the bill as the books have it (NT$); `tender` what they hand over, in the money shown (data/cash's units) */
// (item 1957: `phone`, paid on their phone at their place, as a card's: guestbar/qrScan)
export function payIn(guest: number, amount: number, card: boolean, tender = unitsOf(amount), phone = false) {
  if (TILL_CASH.paid.has(guest)) return
  TILL_CASH.paid.add(guest)
  if (TILL_CASH.paid.size > 64) TILL_CASH.paid.delete(TILL_CASH.paid.values().next().value as number)
  // (cash: the note they handed over into the drawer, their change out of it (game/till's payCash, item 210); item 1414: the drawer short
  // of the coins for it, a note changed for coins from the spare money in the stand's drawer first (it ran out some eight cash bills in,
  // and every cash customer after found the money exactly), and a coin's cup left low after, brought up again from there the same way)
  // (item 1639: the drawers counted, game/money/spareCash: the coins' drawer for coins, the notes' only for notes the change needs; the trips
  // made remembered, for the drawers to be seen opened)
  if (!card) {
    // (item 1503: with the cashier sat at the till, the coins' cups brought up again after is her own trip to the stand, seen, once the
    // till's quiet (till/spareHands); a stand-in ringing it up, or the auto-run, as before)
    const p = payWithSpare(TILL_CASH.drawer, TILL_CASH.spare ?? spareStart(), unitsOf(amount), tender, !cashierIn())
    TILL_CASH.drawer = p.drawer
    TILL_CASH.spare = p.spare
    if (p.trips.length) (TILL_CASH.trips ??= []).push(...p.trips.slice(0, 4))
  }
  TILL_CASH.onPaid?.(guest, amount, card, phone)
}
/** the dish racks' plates (game/plates): how many are on them (all the shop's but those out at the seats, in the sink, or being carried) */
// (item 1890: how many of each kind, `n` in all of them: game/service/plateKinds)
// (`day`: how many of each were on them as the day began, some still to be washed up from the night before: what's seen on them is short by what's gone since)
export const PLATE_RACK = keep(import.meta.hot, 'PLATE_RACK_KINDS', Object.assign(plateStore(RACK_SET), { day: { ...RACK_SET } }))
/** the low rack by the cook table (game/plates' LOW_FULL; the owner's, 2026-11-11): how many clean plates are on it, and how many are on their
 * way to it from the dish racks */
export const LOW_RACK = keep(import.meta.hot, 'LOW_RACK_KINDS', Object.assign(plateStore(LOW_SET), { coming: 0 }))
/** the sink (Sink.tsx): its plates being washed (the tap runs); and its tap turned on by hand (the owner's: its handle's to be turned) */
/** the sink: someone's washing at it, its tap's on, how many dirty plates are in it (GuestBar3D keeps them; told here for the washer's
 * label) */
/** the sink: being washed at, its tap turned on by hand, its dirty plates; its plug in, and the water in its basin (game/sinkWater's level) */
/** (`dirt`: each dirty plate in the sink, how dirty (game/plates), the bottom one first: GuestBar3D keeps it, soaking them; Sink reads the
 * top one's for how long a scrub by hand takes) */
export const SINK = keep(import.meta.hot, 'SINK', { washing: false, tap: false, dirty: 0, plug: false, water: 0, dirt: [] as number[],
  /** each of the sink's plates' kind (game/plateSize, item 228), as `dirt` has how dirty: a long plate cleared into the sink is a long plate
   * there, in hand and in the basket */
  kinds: [] as PlateKind[],
  /** washing by hand (game/handWash, item 103): the plates' worth of washing-up liquid in the water, and the sponge taken up */
  soap: 0, sponge: false,
  /** (item 1889) the suds in the basin (game/service/suds: 0 none .. 1 all over; Sink keeps them), how hard something's being rubbed with the liquid just
   * now (whoever's washing says so each frame, GuestBar3D; Sink takes it) and where, in the world: a bubble gets loose there */
  suds: 0, rub: 0, rubAt: new THREE.Vector3() })
/** (item 1889) the washing-up liquid's bottle, for a hand to press: its pump pressed down (Sink sets it: dipped, a drop onto the sponge at `to`) */
export const DISH_PUMP: { press: ((to?: THREE.Vector3) => void) | null } = { press: null }
/** the stack of dirty plates on the sink's counter as the shop's taken over (game/sinkPile, item 103): how many are left of it (a new game
 * starts with it; it isn't put back each day), and the last day the owner spoke of it */
export const PILE = keep(import.meta.hot, 'PILE', { n: PILE_START, saidDay: -1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __plates: PLATE_RACK, __lowRack: LOW_RACK, __sink: SINK })
/** the grill's own way to put charcoal on from outside the scene (App's fire bar): `place` throws a portion on and says how many went on
 * (none when the bed is full); the scene sets it while it's showing */
export const COAL_BRIDGE: { place: (() => number) | null } = { place: null }
/**
 * The kitchen's supplies as App holds them (game/supplies): how many sticks of binchotan are left in the sack by the table, the crate on the
 * table refilled from it (how many went in), and a dab of a seasoning taken from stock (false: there's none left, it doesn't go on). App sets
 * them; until it does, there's no end to any of it.
 */
export const SUPPLIES: { coal: () => number; refillCrate: (cap: number) => number; dab: (k: string) => boolean; has: (id: string) => number
  take: (id: string, n: number) => boolean; use: (id: string, n?: number) => number; lacks: (id: string) => void
  again: (id: string, dabs: readonly string[]) => boolean } = keep(import.meta.hot, 'SUPPLIES_1973', {
  coal: () => Infinity, refillCrate: (cap) => cap, dab: () => true,
  // (how many of a food there are in stock, for what's said of it in the room; -1, not known: no shop's running)
  has: () => -1,
  // (n of something taken out of stock, if there are as many: a spare box of tissues, the stock keeper's)
  take: () => true,
  // (item 1973) n of something used up, as many of them as there are (how many: said, now and then, once it's run out); and that there's none of one, for what can't be done for want of it
  use: (_, n = 1) => n,
  lacks: () => {},
  // (item 1837: a customer's burnt and thrown away, what another of it takes, its food and its seasonings, out of stock: the shop's loss,
  // nothing more on their bill; false: not enough left)
  again: () => true,
})
/**
 * The cleaning things' bottles in use (game/household; item 203: stocked and bought, and nothing ever used them): the dish soap by the sink,
 * so many squeezes left in it, and how many plates the staff's last squeeze has still to wash; the toilet cleaner, so many scrubs left. A
 * new one's opened from the spares in stock as each runs out (each a full one as the page loads; item 1973: as they were left, stock/inUse keeps them).
 * (Item 1973) and the sponge at the sink, so many plates left in it; the gas in the torch's can (1 a full one: kitchen/torch burns it); and the kitchen printer's roll, so many tickets left on it.
 */
export const IN_USE = keep(import.meta.hot, 'IN_USE_1973', { soap: DISH_SOAP_SQUEEZES, plates: 0, cleaner: CLEANER_SCRUBS, sponge: SPONGE_PLATES, can: 1, tickets: ROLL_SLIPS })
/** a squeeze of the dish soap into the sink: false with the bottle empty and none in stock */
export const squeezeSoap = () => {
  const r = takeDose(IN_USE.soap, DISH_SOAP_SQUEEZES, () => SUPPLIES.take(DISH_SOAP, 1))
  IN_USE.soap = r.left
  return r.had
}
/** a plate (or a batch of skewers) washed by the staff: a squeeze each SOAP_PUMP of them, as the owner's own hand-washing has it; (item 1973) and the sponge that much the more worn, a new
 * one of the spares taken up once it's worn through (none left, the old one goes on) */
export const soapPlate = () => {
  if ((IN_USE.sponge -= 1) <= 0) IN_USE.sponge = SUPPLIES.use(SPONGE) > 0 ? SPONGE_PLATES : 0
  if (IN_USE.plates <= 0) {
    if (!squeezeSoap()) return
    IN_USE.plates = SOAP_PUMP
  }
  IN_USE.plates -= 1
}
/** a scrub's worth of the toilet cleaner: false with the bottle empty and none in stock (brushed with water then, game/restroom's
 * scrubRoom) */
export const scrubDose = () => {
  const r = takeDose(IN_USE.cleaner, CLEANER_SCRUBS, () => SUPPLIES.take(TOILET_CLEANER, 1))
  IN_USE.cleaner = r.left
  return r.had
}
/** whether any of these foods is in stock (item 182, the owner's: "the things themselves don't match the interface": a store's contents drawn
 * only while there's something of it in stock); with no shop running (not known), as if there were */
export const anyInStock = (ids: readonly string[]) => ids.some((id) => SUPPLIES.has(id) !== 0)
/** how much of a pot's worth there's stock to cook (item 199, the owner's: 「庫存的東西沒對上」: the rice cooker and the soup pot were made
 * full from nothing, the rice sacks bare): a full pot, or what's left in stock if that's less; a full pot with no shop running */
export const batchOf = (id: string, full: number) => { const n = SUPPLIES.has(id); return n < 0 ? full : Math.max(0, Math.min(full, n)) }
/** what a customer's ordered comes to (App's own books: the menu's prices, how many parts, the drink they took): rung up at the till as it
 * is (item 182: the till charged a flat 380 a dish whatever was ordered; item 195: and the whole of it for one given some of it back);
 * null for one not known */
export const GUEST_BILLS: { of: (guest: number) => Tab | null } = { of: () => null }
/** the stock keeper at a toilet just now, to change its roll: which, whether near enough its door to have it open, whether in (the guests
 * leave that toilet till he's done; the door opens and shuts for him as for them) */
export const STOCKER_WC: { who: 'm' | 'f' | null; near: boolean; inside: boolean } = keep(import.meta.hot, 'STOCKER_WC', { who: null, near: false, inside: false })
/** the places whose drawer the stock keeper has out just now, changing the box of tissues in it */
export const DRAWER_HELD = keep(import.meta.hot, 'DRAWER_HELD', new Set<number>())
export const billOf = (items: number, drink?: DrinkId) => Math.max(1, items) * 380 + (drink ? 320 : 0)
/** the figures on the register's displays: a number with its thousands comma, in the currency shown (item 1738: NT$ and yen whole, US
 * dollars to the cent; it was the books' NT$ figure, under a yen sign on the till's screen) */
export const yen = (n: number) => moneyFigure(n)
/** (item 1356) how far in along the till from its middle those paying stood at first (item 1219): where a server hands a takeaway
 * over at the genkan's step is still found from there (payOf's `front`) */
const TILL_FRONT = 0.17
/**
 * Where a customer pays on the way out: up on the small step before the till (item 1953: game/world/payStep), before the change tray on the
 * walnut stand behind its partition (items 1356, 1382), turned a little to it (payYaw); reached from the aisle, and on from there
 * to the door. `foot`: before the step's front, where they go up it from and come down it to; `round`: its corner, for one who's been waiting
 * in the genkan's corner by the till
 */
export function payOf(cs: Counter[]) {
  const c0 = cs[0]
  const at = (along: number, lay: number) => c0.at.clone().addScaledVector(c0.along, roomEnd(c0) + along).addScaledVector(c0.lay, lay)
  // (item 1356: and where they stood at first, `front` (TILL_FRONT in along it): where a server hands a takeaway over at the genkan's step is
  // found from it (GuestBar3D's takeoutWay), as it was: found from where those paying stood then, it was 6 cm further from the customer
  // waiting for it, tests/e2e/_tw1356.mjs)
  const front = at(TILL.along - TILL_FRONT, TILL.lay - TILL.D / 2 - 0.46)
  return { spot: doorAt(cs, PAY_AT_X, PAY_STEP_Z), foot: doorAt(cs, PAY_FOOT_X, PAY_STEP_Z), round: doorAt(cs, PAY_ROUND.x, PAY_ROUND.z), aisle: at(0.4, -aisleOf(c0)), front }
}

/** (item 1953) which way one paying there is turned: to the counter, and round a little to the tray */
export const payYaw = (cs: Counter[]) => {
  const { lay, along } = cs[0], c = Math.cos(PAY_TURN), s = Math.sin(PAY_TURN)
  return Math.atan2(lay.x * c + along.x * s, lay.z * c + along.z * s)
}

/** how tall the raised lip along the counters' cook's side stands over their tops (item 416, the owner's 「客人區與老闆的圍牆架高一些，最少兩倍」:
 * twice the 0.15 it was, the screen between the customers and the boss at the fire) */
export const LIP_H = 0.3
/**
 * The chef's plating place (盛り付け), on the cook table right beside him (the owner's: no pass on the bar any more; the chef plates what's
 * grilled where he stands, sets it down ready (ORDER_READY) on the table's front edge, and a server comes into the kitchen to him for it).
 * In the scene's frame (ALONG and LAY, the table's top at y 0): where a ready plate is set down (`along`, `lay`), where a server stands in
 * front of it to take it up (`serverLay`), and where the plater stands to set down the clean ones they bring, on their stack behind it
 * (PLATE_STACK_AT; `platerAlong`, `platerLay`): out in the aisle off the table's corner (item 1829: at the table's end before the stack the low
 * rack came up to their chest, a third of them in it)
 */
// (item 1831: laid out again for the bigger plates, a wide platter 0.41 by 0.245 (0.82 by 0.49 here), each lying its length back across the table:
// the first on the front edge at the table's end, clear of the iron tray by the fire (to along 2.28, its tongs' ends to 2.35))
// (and a server 5 cm of the scene's further off its front: their empty tray held up against them clear of its edge)
export const PLATING_SPOT = { along: 2.8, lay: 1.64, serverLay: 2.65, platerAlong: 3.55, platerLay: 1.41 }
/** a place in the scene's frame (ALONG, LAY, height) into the bar's (what toGrillScene undoes) */
const sceneToBar = (along: number, lay: number, y = 0) => new THREE.Vector3().addScaledVector(ALONG, along).addScaledVector(LAY, lay).setY(y)
  .sub(ROAST_OFFSET).divideScalar(GRILL_SCALE)
/** how many plates can stand ready at the plating place at once (one seat's each: the owner's, 2026-11-10, three places, A B C, and no
 * more: what's done for a fourth waits by the fire) */
export const READY_SLOTS = 3
/** a place at the plating place from the ready plate's, the bar's units: back across the table (along `dir`: below 0, away from its front edge)
 * and along it (`across`) */
export type PlatingAt = { readonly back: number; readonly across: number }
/** where each of them stands, and their stack of clean plates */
// (a plate's width and a little apart (the owner's, 2026-11-11: two plates stood in each other there, 0.32 apart and 0.46 across). Item 1831: one
// behind another down the table's end, 0.275 apart, they'd have run into each other half their length (a long plate's 0.39, a wide platter's
// 0.41, each lying back across the table): the first on the front edge, the other two side by side behind it toward the chef, 1 to 2 cm
// between any two wide ones and 2 to the iron tray in front of them; the clean stack behind the first, at the table's end, where whoever
// brings the clean ones reaches it from)
export const READY_AT: readonly PlatingAt[] = [{ back: 0, across: 0 }, { back: -0.43, across: -0.255 }, { back: -0.43, across: -0.515 }]
export const PLATE_STACK_AT: PlatingAt = { back: -0.43, across: 0 }
/**
 * The plating place, in the bar's frame (the frame GuestBar3D walks its servers in): the ready plate's place on the table (`at`, its `top`
 * the table's top), the way its places run (`dir`, unit: back across the table from the front edge) and across it (`across`); where a
 * server stands on the kitchen's floor in front of it to take a plate up (`out`) and where the plater stands to set the clean ones down
 * (`in`), off the table's corner.
 */
export function platingOf() {
  const top = sceneToBar(0, 0, 0).y
  const at = sceneToBar(PLATING_SPOT.along, PLATING_SPOT.lay).setY(top)
  const dir = LAY.clone().normalize(), across = ALONG.clone().normalize()
  return { at, top, dir, across, out: sceneToBar(PLATING_SPOT.along, PLATING_SPOT.serverLay).setY(0),
    in: sceneToBar(PLATING_SPOT.platerAlong, PLATING_SPOT.platerLay).setY(0) }
}
/** what's ready at the plating place just now: one of its slots, the seat it's for, whether a plate's laid there (the seat's plate isn't out
 * yet), and how many of its pieces are flying to it and are down on it (Roasting counts them every frame) */
export type ReadyPlate = { seat: number; plate: boolean; flying: number; landed: number
  /** (item 317) how many of its pieces still lie on the tray by the fire, to be lifted onto it with the tongs; and whether its server's
   * there at the plating place for it (Roasting's tongs lift them over one at a time; the plate goes only once they're all on it) */
  onTray: number; tongs: boolean
  /** (item 1890) which kind of plate's laid there, off the stack */
  kind?: PlateKind }
/**
 * The plating place: the clean plates stacked there for plating on (the kitchen's plater brings them from the racks: `coming`, on their
 * way), and its slots, each a plate ready for a server (Roasting lays a plate in one for a seat whose first food is done and puts that
 * seat's food on it; GuestBar3D draws the plate and has a server come for it, the slot freed as it's taken up)
 */
// (item 1890: `clean`, the stack kind by kind; `stock`, how many plates are in it)
export const PLATING = keep(import.meta.hot, 'PLATING_KINDS', { clean: plateStore(noPlates(), { wide: 3, long: 3, round: 1, mame: 1 }),
  get stock() { return this.clean.n }, set stock(n: number) { this.clean.n = n },
  coming: 0, slots: Array.from({ length: READY_SLOTS }, () => null as ReadyPlate | null) })
/** which way a plate's turned as it's set down before its customer: what lay toward the table's front at the plating place (`dir`, the stick's
 * top end: Roasting's flatQ) toward their left (1) or their right (-1) */
// (item 1831: -1, so a plate is drawn and planned as its customer sees it, its +x their right and its +z toward them (game/service/plateSize), and
// a whole fish, its head at the stick's foot, has it on their left; with 1 it lay with its head on their right)
const HEAD_END = -1
/**
 * A plate set down before its customer (item 228): turned from the way it stood at the plating place (what's on it lying back across the
 * cook table, the plating place's `dir`) to lie along their counter, a fish's head on their left (the place's +along: PLACE), as a long
 * plate is set before a customer at a Japanese counter. How far it's turned (radians about up) for each place; what's on it turns with it.
 */
export const seatTurn = (seat: number) => {
  const st = GRILL_SEATS[seat]
  if (!st) return 0
  const a = TURN_A.copy(LAY).normalize(), b = TURN_B.copy(GRILL_COUNTERS[st.counter].along).normalize().multiplyScalar(HEAD_END)
  return Math.atan2(a.z * b.x - a.x * b.z, a.dot(b))
}
/** (item 1342) seatTurn's two ways, worked out in these, not in two new vectors a call (it's asked for every plate set down, every frame) */
const TURN_A = new THREE.Vector3(), TURN_B = new THREE.Vector3()
/**
 * The takeaways and deliveries waiting (game/takeout, the owner's): Roasting takes the order, packs its food into the box at the plating place
 * (TAKEOUT_SPOT: the plating place's second slot, toward the chef, free) and marks it ready; GuestBar3D walks the one waiting to the till, has
 * a server carry the box out to them (`taken`, `handed`) and walks them out (`gone`, then Roasting lets it go)
 */
export const TAKEOUT = keep(import.meta.hot, 'TAKEOUT', { orders: [] as TakeoutOrder[] })
/** (item 1837, game/guests/lastOrders) for the takeaways of the business night `day`: how long the kitchen took to get to each of the last skewers put on the fire
 * (`gaps`, its pace) and when the last one was (`on`, the game's minutes from day 0), how many have been told at the till it's too late for one (`seats`: to sit down and eat, item 2008), and the one coming
 * in to ask (Roasting's; GuestBar3D walks them in, has them told and sees them off) */
export const TAKEOUT_NIGHT = keep(import.meta.hot, 'TAKEOUT_NIGHT', { day: -1, gaps: [] as number[], on: -1, turned: 0, seats: 0, ask: null as TakeoutOrder | null })
/** the numbers of the delivery riders' orders still about (item 210): their food's ordered through the platform they ride for, which keeps its
 * cut of it (App's orderEntry, game/costs' platformCut); put in as the order's placed, let go as it's gone */
export const RIDERS = keep(import.meta.hot, 'RIDERS', new Set<number>())
/**
 * The takeaway stand behind the cashier's chair (the owner's, 2026-11-11): with a cashier at the till, a server sets the bagged takeaway down on
 * it (`bags`, the orders' ids), and the cashier turns round in their chair, takes it up and hands it over the till to its customer (`handing`:
 * whose, how far on in seconds; `turn`, how far they're turned round to it, 0..1; `carry`, their hands out holding it); with no one at the till
 * the server takes it out to the customer as before. `cashierAt`: the moment the cashier was last seen sat at the till (Roasting).
 */
// (item 1134: `give`, how far the cashier's holding the bag out over the till to its customer (0 to 1), for their lean and the customer's hand)
export const TAKEOUT_STAND = keep(import.meta.hot, 'TAKEOUT_STAND', { bags: [] as number[], handing: null as { id: number; t: number; g?: number } | null, turn: 0, carry: false, give: 0, cashierAt: -1e9 })
export const cashierIn = () => performance.now() - TAKEOUT_STAND.cashierAt < 800
/** (item 1131) where the cashier's hands hold a takeaway's bag by its handles as it's handed over the till, in the world (GuestBar3D keeps
 * them, crewWalk puts the cashier's hands there while it's given): up over the till's partition with it */
export const BAG_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }
/** (item 1133, the owner's 「角色間行為避免僵硬」: no money going from hand to hand by itself) the customer paying at the till: their hand out
 * to where their note goes down on the register's coin tray and their change comes up off it, or to the card reader with their card (the
 * world: guestbar/register's RegisterLive puts it there, their figure reaches for it: guestbar/labels' PersonClock); whose, how far out (0..1) */
// (and where their hand is just now, as their figure says (FolkFigure's reachHand), and when it last said (performance.now()'s): the
// note's held in it, the change taken up into it)
// (item 1356: and the nod they give with their thanks as they've taken their change off the tray: how far through it (0..1) and whose)
// (item 1382: and `follow`, guestbar/register's: the money in their hand put with it as their figure says where it is, in the same frame:
// drawn from where it said the frame before, their note was a frame behind their hand, up to 21 cm as it went out at x2)
export const PAY_REACH = { id: -1, at: new THREE.Vector3(), k: 0, hand: new THREE.Vector3(), handAt: -1e9, nod: 0, nodId: -1,
  follow: null as ((hand: THREE.Vector3) => void) | null }
/** (item 1133) the cashier's hands at the register's drawer as the note goes into it and the change comes out of its cups (the world, eased
 * there by StaffFigure's handsAt): on while it does (roasting/crewWalk's cashier in their chair; GuestBar3D's server or plater ringing up
 * in their place) */
// (items 1356 and 1382: by the change tray, on the walnut stand before the tablet's back: her working hand (`right`) round the pen cup to it
// and back, the note off it into the drawer and the change out of the drawer onto it, her other (`left`) where it is idle; how far
// she's turned round in her chair to between the tray and the drawer (radians, her +y) and how far she leans out over the till after her
// working hand (radians), guestbar/register's; roasting/crewWalk turns and leans her)
// (item 1954: `arm`, how far their sleeves are drawn out to them (scene/people/sleeves' reachArm): at the phone, the two mittens lay on the marble by themselves)
export const PAY_HANDS = { on: false, left: new THREE.Vector3(), right: new THREE.Vector3(), turn: 0, lean: 0, arm: 0 }
/** where the stand is, in the bar's frame: right behind the cashier's chair, its front to it */
export const STAND_AT = { x: 1.72, z: -2.14, yaw: Math.atan2(-0.59, -0.81) }
/**
 * The waiting bench by the genkan (the owner's, 2026-11-09): with every stool taken, up to BENCH_SEATS come in and sit there in their shoes to
 * wait their turn (Roasting puts them on it, `ids` in the order they came, `since` when), are called to the first stool to come free (`up`:
 * GuestBar3D walks them from the bench to it) and give up after BENCH_WAIT (`gone`: out of the door again)
 */
/** how many sit on each bench, and on both (the owner's, 2026-11-11: two benches, three to each; one bench of four before) */
export const BENCH_EACH = 3
export const BENCH_SEATS = 2 * BENCH_EACH
/** where the bench stands, in the bar's frame (the owner's, 2026-11-11: against the wall where the door's cat stand was, the stand and the shrine
 * moved along toward the round window): its middle, its turn (its length along the wall, those on it facing into the room) and how far apart its
 * places are along it; `y`, the room's floor there, over the genkan's frame */
// (y 0: blender/bench.py's bench has its feet at its origin (the old one's 0.169 left it floating, its seat high: the owner's, 2026-11-11))
// (three to a bench now: their places a third of its length apart, 1.12 long at the customers' size)
// (0.06 along the wall from the genkan and 0.07 back against it (x -1.18, z -3.978 before; a 0.1 gap stood behind it): the customers' way in
// and out runs along the aisle 0.12 in front of the benches, their robes over the benches' fronts as they passed, and over the first one's
// end as they stopped at the genkan's edge to change their shoes (paths.mjs, every customer in and out; the owner's item 43); the second
// bench along the wall where it was (BENCH2_ALONG the less by as much), back against the wall with the first)
export const BENCH_PLACE = { x: -1.2697, z: -3.9993, y: 0, yaw: 0.6297, pitch: 0.373 }
/** the second bench (the owner's, 2026-11-12, the red box: between the cat stand and the first bench, under the shrine): along the wall from
 * the first, toward the stand, by this much (its middle half way between them: 0.55 m of floor to either, in the world), the same way round */
export const BENCH2_ALONG = -1.332
export const BENCH_WAIT = 90
export const BENCH = keep(import.meta.hot, 'BENCH', { ids: [] as number[], since: new Map<number, number>(), up: new Set<number>(), gone: new Set<number>() })
/** (item 2026) those of them still on their way in from the street, not in at the front door yet (GuestBar3D's): not called to a stool from out there */
export const BENCH_COMING = keep(import.meta.hot, 'BENCH_COMING', new Set<number>())
/**
 * (item 1056, the owner's 「拖曳過去老闆也可以坐」) the waiting bench and the owner: the places those waiting on it are on (GuestBar3D's, as
 * they come and go), and the one he's been let down on and sits on (Boss's; -1 none), not given to those coming in meanwhile
 */
export const BOSS_BENCH = keep(import.meta.hot, 'BOSS_BENCH', { k: -1, taken: new Set<number>() })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bench: BENCH, __seatsTaken: SEATS_TAKEN })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __takeout: TAKEOUT, __takeoutStand: TAKEOUT_STAND })
/** the takeaway box's place on the table, in the scene's frame (ALONG, LAY) */
// (beside the ready plate along the table, toward the fire, clear of it: a plate's half-width and the box's, and a little between)
// (a little back from the plates' row: the box is long enough for a whole saury now (0.58), its front end kept off the table's edge)
export const TAKEOUT_SPOT = { along: PLATING_SPOT.along - 0.46, lay: PLATING_SPOT.lay - 0.04 }
/**
 * The kitchen's serving counter (配膳台, item 167, the owner's, 2026-11-15): the takeaways' boxes are packed and wait on it, not at the
 * plating place, where the box stood in its second slot's plate. GuestBar3D says where it is, in the bar's frame: its top's middle (`at`) and
 * where one stands before it to take from it (`out`); null till it's found
 */
export const SERVE_COUNTER: { at: THREE.Vector3 | null; out: THREE.Vector3 | null } = keep(import.meta.hot, 'SERVE_COUNTER', { at: null, out: null })
/** the same, in the bar's frame (for the server who comes for it): where it stands and where they stand to take it (on the serving counter
 * once it's there; else at the cook table, by the plating place) */
export const takeoutOf = () => {
  if (SERVE_COUNTER.at && SERVE_COUNTER.out) return { at: SERVE_COUNTER.at.clone(), out: SERVE_COUNTER.out.clone() }
  const top = sceneToBar(0, 0, 0).y
  return { at: sceneToBar(TAKEOUT_SPOT.along, TAKEOUT_SPOT.lay).setY(top), out: sceneToBar(TAKEOUT_SPOT.along, PLATING_SPOT.serverLay).setY(0) }
}
/** a place in the bar's frame into the scene's (Roasting's, the fire's own: FIRE_SHIFT back), as sceneToBar undoes */
export const barToFire = (v: THREE.Vector3) => v.clone().multiplyScalar(GRILL_SCALE).add(ROAST_OFFSET).sub(FIRE_SHIFT)
/** the seats whose plate is out (set down at them, or on its way there): their later food is set out at the plating place loose, for adding to it */
export const PLATES_OUT = keep(import.meta.hot, 'PLATES_OUT', new Set<number>())
/** the kitchen's plater (the third cook, or the second) off their place, fetching plates for the plating place: GuestBar3D walks a figure of them,
 * Roasting's at their place is hidden meanwhile (the owner, plating with no cook to, is OWNER_OUT) */
export const PLATER_OUT: { id: string | null; walker: Shown | null } = keep(import.meta.hot, 'PLATER_OUT', { id: null, walker: null })
/** a figure, as far as whether it's shown */
type Shown = { visible: boolean }
/** (item 1843) the crew's own figures, at their places (Roasting's CrewWalk puts each of them in, by whose it is) */
export const CREW_OWN: Map<string, Shown> = keep(import.meta.hot, 'CREW_OWN', new Map())
/**
 * (item 1843) one of the crew out from their place on a round GuestBar3D walks them on (`out`: PLATER_OUT, HELPER_OUT), or back at it (`id` null): the one of
 * them at their place put away and the one that walks for them (`walker`, GuestBar3D's) shown, or the other way about, in this same moment, as ownerAway does
 * the owner's. Each file showed its own as its own frame came round to it, and the third cook off to lend the floor a hand was nowhere for a frame, and back,
 * there twice for two (seven times of seven, six of six). Both go on saying each frame which of them it is, as ever: by then it's so
 */
export function crewAway(out: { id: string | null; walker: Shown | null }, id: string | null) {
  const whose = id ?? out.id
  if (out.id === id || whose === null) return
  out.id = id
  const own = CREW_OWN.get(whose)
  // (item 1842: nor back at their place once they've gone home)
  if (own) own.visible = id === null && !goneHome(whose)
  if (out.walker) out.walker.visible = id !== null
}
/**
 * (item 845, the Tester window's 872) the second cook out lending the floor a hand, with a third cook at the plating: what's plated waiting at
 * the plating place with both servers busy (tired late at night, at half their pace, it waited as long as an hour, and a customer was seen out
 * at the closing hungry with his plate still there), carried out to its customer by him; their bowls or their tokkuri, with the third cook
 * swamped. GuestBar3D walks him meanwhile, as it does the plater (PLATER_OUT), his figure at the board (Roasting's CrewWalk) hidden, and no
 * round of the orders begun while he's out. `home`, his place at the board in the world, and `face`, the way he faces it there (CrewWalk keeps
 * them, `homeSet` once it has); `atBoard`, stood there with no round on (CrewWalk).
 * (item 1525: the third cook a while, his place at the plating; item 1902: the second again, clearing the places too, kitchenCrew's helperOf);
 * and as he's the only cook in, the plates his too: `spareAt`, when his round of them last found nothing wanting him (performance.now();
 * GuestBar3D); `wanted`, whether there's something out there for him just now, so the odd jobs that fill his spare time (the rice balls, the soup
 * stirred, the daikon) wait for it; `heldFrom`, since when they've waited (-1: not), not for ever (GuestBar3D's RUNNER_HOLD_MS)
 * `queued`, how many of the orders wait in their stores for the second cook (Roasting): the torch (kitchen/torch, item 1562) calls him only
 * with none; `due` (item 1975), how many of them he could go for now (kitchenCrew's ordersForCook): he's off his board to help out only with none; `seats` (item 1975), somebody's on
 * the bench with a place left dirty and the floor all at something: ahead of what the only cook in gets ready for later
 * (item 1965) `carry`: what's plated out has waited, the floor all at something: carried by the only cook in before her own next job (kitchenCrew's carriesFirst), `own` how many of those she's done since the last she carried
 * (item 1842) `stays`: there's some of the closing up left for him with the shop left: not off home yet (CrewWalk), back out to it from his board
 */
export const HELPER_OUT = keep(import.meta.hot, 'HELPER_OUT', { id: null as string | null, walker: null as Shown | null, home: new THREE.Vector3(), face: new THREE.Vector3(0, 0, 1),
  homeSet: false, atBoard: false, spareAt: -Infinity, wanted: false, heldFrom: -1, queued: 0, due: 0, stays: false, seats: false, carry: false, own: 9 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __helperOut: HELPER_OUT })
/** the dish dryer in the sink's cabinet (game/plates' Dryer: what's in it, its time left); `open`, its door down (0..1) to load or unload it
 * (Sink.tsx draws it, GuestBar3D runs it) */
/** the washer under the sink (game/plates): its plates and time left; `open`: a server's at it, its door down; `manual`: the player's let its
 * door down (Sink); `ask`: the player's asked for the sink's dirty plates to be put in it (GuestBar3D, which keeps the sink's, does it) */
export const DRYER: Dryer & { open: number; manual: boolean; ask: number } = keep(import.meta.hot, 'DRYER', { n: 0, left: null, open: 0, manual: false, ask: 0 })
/** (item 1889) the kind of plate standing in each of the washer's places, as it was put in */
export const DRYER_KINDS: PlateKind[] = keep(import.meta.hot, 'DRYER_KINDS', [])
/** the draining basket on the sink's counter (game/plates' Drain: the plates washed by hand while the washer's busy, and how long till
 * they're dry); GuestBar3D runs it, draws its plates */
export const DRAIN: Drain = keep(import.meta.hot, 'DRAIN', { n: 0, left: null })
/** the kind of plate standing in each of the draining basket's slots (item 228), as it was washed */
export const DRAIN_KINDS: PlateKind[] = keep(import.meta.hot, 'DRAIN_KINDS', [])
/** the player's own washing up, asked of the sink (Sink) and done where the sink's plates are counted (GuestBar3D): one plate washed by hand into
 * the basket, or the basket's dry plates taken back to the racks; `until`: not again before the last one's washed */
export const HAND_WASH: { ask: 'wash' | 'take' | null; until: number; boss: boolean
  /** the owner washing (item 174): the sponge in his hand, off its dish (Sink hides the one on the dish; GuestBar3D draws his); and where the
   * tap's stream meets the plate he holds under it, in the world (Sink stops the stream there), or null */
  spongeHeld: boolean; stream: THREE.Vector3 | null
  /** a plate in the player's own hand, being washed (item 224): what's under the pointer meanwhile says nothing (the plate says how it's
   * coming on) */
  held: boolean
  /** a press on the sink's basin starts the washing as a press on the dirty stack does (item 234; GuestBar3D sets it): whether it started;
   * pressed on the basin with a plate in the water, that plate's taken up out of it to be carried (item 606) */
  take: ((x: number, y: number) => boolean) | null
  /** (item 606, the owner's 「這邊都用拖曳的」) a press on the sponge takes it up, carried after the pointer as long as it's held, rubbing the
   * plate in the water as it's moved over it, back onto its dish as it's let go of (GuestBar3D sets it): whether it was taken up */
  grabSponge: ((x: number, y: number) => boolean) | null
  /** till when (performance.now()) the sponge let go of is on its way back onto its dish (the dish's own stays hidden till it's there) */
  spongeBack: number
  /** (item 458) a plate of the player's lying in the water to be rubbed (item 606: a press on the basin takes it up then); where the sponge in the player's
   * hand is, in the world, while it's over the water (the liquid's squeezed onto it there), or null */
  soaking: boolean; spongeAt: THREE.Vector3 | null
  /** (item 459) where the sponge in hand is brought to, till when: under the washing-up liquid's spout as it's pressed, to catch it */
  spongeTo: { at: THREE.Vector3; until: number } | null } = keep(import.meta.hot, 'HAND_WASH', { ask: null, until: 0, boss: false, spongeHeld: false, stream: null, held: false, take: null, grabSponge: null, spongeBack: 0, soaking: false, spongeAt: null, spongeTo: null })
/** where the shop's plates are just now, told over for the racks' and the basket's labels (the owner's: every plate counted): on the racks, in
 * the sink, in the washer, in the basket, and out (the plating place's stack, on their way, at the seats); GuestBar3D keeps it */
export const PLATE_COUNT = keep(import.meta.hot, 'PLATE_COUNT', { rack: 0, low: 0, sink: 0, washer: 0, basket: 0, out: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __drain: DRAIN, __plateCount: PLATE_COUNT, __handWash: HAND_WASH, __ownerOut: OWNER_OUT })
/**
 * The bowls, the renge and the chopsticks (game/ware, item 600, the owner's: 「我還有飯碗、湯碗、筷子、湯匙，這些也都是要清洗的」): how many of
 * each are where. `cab`: clean in the cabinets under the racks (the kitchen takes a bowl to fill, the floor a pair to lay a place); `sink`:
 * waiting in the sink to be washed (the bowls in its basin, the chopsticks and the renge in the soaking pot); `washer`: in the washer with
 * its plates; `out`: at the places (in use, or left for clearing), on the trays, at the counter filled (GuestBar3D tells them over every
 * frame, for the stock's tableware tab and the cabinets' labels: every piece counted, as the plates are); `ver` counts each change.
 */
// (the places' pairs taken out of the cabinets as the shop's laid out: GuestBar3D, as the day's set (the counters are made further down))
export const WARE = keep(import.meta.hot, 'WARE', { cab: cabinetAtStart(0), sink: noWares(), washer: noWares(), out: noWares(), ver: 0 })
/** the places not yet cleared and laid again since their last customer (item 600: what they left still there, the rest bare of a clean pair,
 * a server clearing it): no one's seated at them till they are (GuestBar3D keeps it every frame; Roasting leaves them out as it seats people).
 * A new customer sat down to the last one's used chopsticks, 6 of 28 in a rush, and had them taken up and wiped round from under them */
export const SEATS_UNCLEARED = keep(import.meta.hot, 'SEATS_UNCLEARED', new Set<number>())
/** (item 1988) ... and those of them with a customer's things on them still (game/world/pests' dirtyPlaces: the shop's mess; a bare one, its settings put away, isn't) */
export const SEATS_DIRTY = keep(import.meta.hot, 'SEATS_DIRTY', new Set<number>())
/** each place's things left as its customer goes (Roasting, as it lets them go: their bowls, and their chopsticks if they ate), for GuestBar3D
 * to clear with their plate (or by themselves, a customer who had none) */
export const SEAT_LEFT = keep(import.meta.hot, 'SEAT_LEFT', new Map<number, Wares>())
/** the places whose pair has been up in a customer's hand since it was laid (GuestBar3D marks them as CHOPS_UP is): to be washed */
export const CHOPS_USED = keep(import.meta.hot, 'CHOPS_USED', new Set<number>())
/** the places with no pair on their rest: taken up with what's cleared, not yet laid again (Roasting's BarChopsticks leaves the rest bare) */
export const CHOPS_OFF = keep(import.meta.hot, 'CHOPS_OFF', new Set<number>())
/** chopsticks off the places, drawn with theirs (Roasting's BarChopsticks): each stick's place and turn in the world, two to a pair (on a tray,
 * standing in the soaking pot, on the way to a place); GuestBar3D lays them out every frame, `n` of them, `ver` changed when they move */
export const CHOPS_LOOSE = keep(import.meta.hot, 'CHOPS_LOOSE', { m: Array.from({ length: 96 }, () => new THREE.Matrix4()), n: 0, ver: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ware: WARE, __seatLeft: SEAT_LEFT, __chopsOff: CHOPS_OFF, __chopsLoose: CHOPS_LOOSE })
/** (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」) each place's chopstick rest and soy dish off it (`rest`, `dish`): taken up with
 * its pair on the round as the shop shuts, washed by hand with the pairs and put away in the cabinets overnight, set again with its pair once
 * the new papers are all down (GuestBar3D's; Roasting's BarTableware draws a place's own at it only while they're on it). Those off their
 * places drawn where GuestBar3D lays them out every frame (`restAt`, `dishAt`: the world matrix their piece's own frame is drawn at, on a tray,
 * in the sink, in a hand; none, put away and not drawn); `ver` up as one's taken off or set again */
export const SETTING_OFF = keep(import.meta.hot, 'SETTING_OFF', { rest: new Set<number>(), dish: new Set<number>(),
  restAt: new Map<number, THREE.Matrix4>(), dishAt: new Map<number, THREE.Matrix4>(), ver: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __settingOff: SETTING_OFF })
/**
 * (item 1157, the owner's 「白色的紙客人走後就換一張新的」) each place's paper (敷紙): `used`, the places whose paper's been eaten over (spotted
 * with soy and grease once their plate's empty); `swap`, a place's paper being changed as its plate's cleared: how far the old one's been
 * crumpled up (`off`, 0..1), whether its new one's been taken out for it (`taken`, item 1957), and when that was last said (performance.now():
 * a clearing broken off leaves no place bare: roasting/placemats' ShikiPapers lays it new after a while)
 */
/** (item 1210, the owner's 「下班時候的紙要收掉，且墊紙放桌上還用手擦很怪」) `away`, the places whose paper's been taken up (by the floor's servers
 * as the shop shuts, before they go home: the bar bare overnight). (Item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」) `bare`, a
 * place whose paper's in a server's hand just now (taken up, folded and put on those in their other hand; or a new one off them carried
 * over it and laid) or not down while its bar's wiped: GuestBar3D draws the one in hand, ShikiPapers none at its place. (Item 1237, the
 * owner's 「外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」) `wiped`, the places wiped in the
 * getting ready (all of them first, each laid only once it's wiped: game/service/barPrep); `fresh`, the page just opened (a new page's
 * papers are all down: GuestBar3D takes them all up at once if the shop's shut) */
export const SHIKI = keep(import.meta.hot, 'SHIKI', { used: new Set<number>(), away: new Set<number>(),
  swap: new Map<number, { off: number; at: number; bare?: boolean; taken?: boolean }>(), wiped: new Set<number>(), fresh: true, swept: new Set<number>(),
  /** (item 1710) the places whose stretch of the aisle is mopped */
  mopped: new Set<number>(),
  /** (item 1957) which of the prints each place's paper has (game/service/placemat); the places that have none, the shop out of them; how many taken up unused as it shut, laid again first */
  print: [] as number[], none: new Set<number>(), kept: 0 })
SHIKI.wiped ??= new Set()
// (item 1238: the places whose stretch of the aisle's been swept in this getting ready: GuestBar3D's servers, once the bar's ready)
SHIKI.swept ??= new Set()
SHIKI.fresh ??= false
SHIKI.print ??= []
SHIKI.none ??= new Set()
SHIKI.kept ??= 0
/** (item 1186) each place's paper's middle in the world, by place (roasting/placemats' ShikiPapers keeps it): where it's crumpled into a ball as
 * it's taken up (GuestBar3D's paper balls; `off` above is the crumpling's own progress now). (Item 1216) and which way it lies there, its own
 * x along the bar and z across it (the world's, each of length 1), and how many of the world's units one of its own is: for a server's hand
 * to take it up by its near edge and fold it */
export const SHIKI_MID = keep(import.meta.hot, 'SHIKI_MID', { at: [] as THREE.Vector3[], ax: [] as THREE.Vector3[], az: [] as THREE.Vector3[], s: 1 })
// (a page kept from before item 1216: its middles without which way each lies)
SHIKI_MID.ax ??= []
SHIKI_MID.az ??= []
SHIKI_MID.s ??= 1
/** the bins by the sink (item 208, game/bins): how many used sticks are in the rubbish one (cleared off the customers' plates with them;
 * the owner's: thrown away there), how full each is and the PET bottles, cans and glass bottles in the recycling one; each lid asked open
 * (a click) or lifted till then (something thrown in, the stock keeper at it), or held where a hand has it (item 1381: a server's at it,
 * 0 shut .. 1 stood open, till `heldUntil`: whoever holds it says so every frame); the bin whose bag is out just now (being carried out to
 * the front by the stock keeper (item 1178): none in it till he's back with a new one); and who's working at the pair (item 1381: a server
 * with what they've cleared, `server<n>`, or the stock keeper, `stock`; theirs till `until`, said again every frame they're at it), the
 * next to come waiting for them to be done */
export const SINK_BIN: { sticks: number; b: Bins; lids: Record<BinKind, { open: boolean; until: number; held?: number | null; heldUntil?: number }>
  out: BinKind | null; at?: { who: string; until: number } | null } = keep(import.meta.hot, 'SINK_BIN', {
  sticks: 0, b: emptyBins(), lids: { rubbish: { open: false, until: 0 }, recycle: { open: false, until: 0 }, food: { open: false, until: 0 } }, out: null })
/** (item 1381) whether someone else is working at the bins by the sink just now */
export const sinkBinsBusy = (me: string, now = performance.now()) => !!SINK_BIN.at && SINK_BIN.at.who !== me && now < SINK_BIN.at.until
/** (item 1381) at the bins by the sink, said every frame they're at them (a moment more, so a frame's gap doesn't let another in) */
export function atSinkBins(me: string, now = performance.now()) {
  if (SINK_BIN.at && SINK_BIN.at.who === me) SINK_BIN.at.until = now + 400
  else SINK_BIN.at = { who: me, until: now + 400 }
}
// (a page kept from before item 1178: its bins' counts as they're counted now (bottles were one count; stowed bags are no more))
{
  const kept = SINK_BIN.b as Partial<Bins> & { bottles?: number }
  if (kept.pet === undefined || kept.glass === undefined) SINK_BIN.b = { ...emptyBins(), rubbish: kept.rubbish ?? 0, recycle: kept.recycle ?? 0, cans: kept.cans ?? 0, glass: kept.bottles ?? 0 }
  // (and from before item 1553: no food bin yet)
  SINK_BIN.b.food ??= 0
  SINK_BIN.lids.food ??= { open: false, until: 0 }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __sinkBin: SINK_BIN, __staffDoorHold: STAFF_DOOR_HOLD, __shiki: SHIKI, __shikiMid: SHIKI_MID })
/** how many raw pieces wait on the cook table's board now (Roasting writes it every frame; App won't let more be taken out of the freezer
 * past its BOARD_SLOTS while researching: item 115) */
export const BOARD = keep(import.meta.hot, 'BOARD', { n: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __pile: PILE })
/** the sticks each seat's plate has on it, of what's been eaten off it (Roasting counts what's set down; GuestBar3D clears them with the plate) */
export const SEAT_STICKS = keep(import.meta.hot, 'SEAT_STICKS', new Map<number, number>())
/** the whole fish each seat's eaten (their bones left on the plate, the owner's), and which of the foods are a whole fish to leave them */
export const SEAT_BONES = keep(import.meta.hot, 'SEAT_BONES', new Map<number, number>())
/** (item 1669, the owner's 「我hover過去應該要標示出是甚麼料理」) what a plate pointed at is titled while there's food on it: the dishes still on
 * it, as the menu names them in the page's language (game/service/plateTip's dishTitle); `guest` whose plate, or `slot` the plating place's
 * slot it's laid on. Roasting's, set as it's drawn (it knows what's on each plate); GuestBar3D's plates ask it as the pointer comes onto
 * them. Null: nothing on it to eat, named as a plate */
export const PLATE_DISHES = keep(import.meta.hot, 'PLATE_DISHES', { title: (_guest: number | null, _slot?: number): string | null => null })
/** (item 1553) what each seat's plate has left on it uneaten, in dishes (a quarter for each bite left: game/guests/leftovers; Roasting counts
 * it as a customer puts down what they can't finish, GuestBar3D clears it with the plate: scraped into the food bin by the sink) */
export const SEAT_SCRAPS = keep(import.meta.hot, 'SEAT_SCRAPS', new Map<number, number>())
/** (item 1553) how many drinks with alcohol in them each customer's finished (GuestBar3D counts their empties; Roasting asks it, as they
 * leave food the more they've drunk: game/guests/leftovers) */
export const GUEST_DRANK = keep(import.meta.hot, 'GUEST_DRANK', new Map<number, number>())
/**
 * The kitchen's rice (game/rice): how many rice balls' rice the tub holds now, the iron pot on its stove (cooking, cooked, empty), and
 * whether someone's washing the next pot's rice at the sink just now (GuestBar3D's plater does it all; Decor draws the pot; Roasting
 * takes a portion for each rice ball)
 */
// (empty when the day starts, the third cook to cook it (the owner's, 2026-11-11): it opened with a pot's worth cooked)
/** (`batch`: how many portions the pot on the stove was set on with, what it's full of once cooked (item 199)) */
/** (item 2021) `mix`: which rices it's of, and how much of each (none said: the plain one); a portion of it's 83⅓ g of raw rice (riceKinds) */
export const RICE: { rice: number; kama: Kama; washing: boolean; batch: number; mix?: RiceMix
  /** how far its lid's lifted off by the one scooping a bowl of rice from it (0..1, item 206: GuestBar3D's scoop; Decor draws it) */
  lid: number } = keep(import.meta.hot, 'RICE', { rice: 0, kama: emptyKama(), washing: false, batch: 20, lid: 0 })
/**
 * (item 1580) the owner's own rice of an afternoon, said and done: `saidAt` when he said he'd wash it (performance.now(); 0, nothing said:
 * staff/Boss as the line goes up), `day` the business day he last put a pot on himself (kept on through the shop's opening, the third
 * cook's first pot that day not wanted), `ableAt` the last frame the plater's walker was free to take him out on it (GuestBar3D, the shop
 * shut: staff/Boss says the line only then), `on` while he's out on it
 */
export const RICE_ERRAND = keep(import.meta.hot, 'RICE_ERRAND', { saidAt: 0, day: -1, ableAt: -1e9, on: false })
/**
 * (item 1580) what the owner's asked of the third cook before the doors open that they go and do (staff/closedTalk, game/staff/closedTalk's
 * PREP_JOBS): `id` whose, `want` what, `from` when they've said they will (performance.now(): off then, not over his word), `on` while
 * they're out on it (GuestBar3D's plater walker), `doneAt` when they're back with it done (0 not yet), their report of it said then
 */
export const PREP_JOB = keep(import.meta.hot, 'PREP_JOB', { id: null as string | null, want: null as PrepJob | null, from: 0, on: false, doneAt: 0 })
/**
 * The rice and the miso soup had with the dishes (items 205, 206, the owner's, 2026-11-16: 「我看客人都沒叫白飯跟味噌湯」「打飯的動畫？我
 * 要看到好的動畫品質」): Roasting asks for a customer's bowls once they've ordered them (`want`); the third cook (with none, a server)
 * scoops the rice at the cooker and ladles the soup at the pot, sets them on a tray at the serving counter; a server carries it out and sets
 * them at the customer's place, and only then are they theirs (`got`: `rice:<guest>`, `soup:<guest>`; Roasting has them eat). `setAt`, when
 * each place's was set down (`rice:<seat>`, `soup:<seat>`: how much is left of it as they eat, GuestBar3D draws it); `ver` counts each
 * change, for the drawing to see.
 */
// (`at` on each wanted: when it was asked for (performance.now()), item 835: the third cook's jobs taken whichever's waited longest)
// (item 1604: `again`, a second bowl of rice asked for (おかわり): their own bowl taken up off their place by a server, filled again at the
// cooker and brought back)
// (item 2023: `treat`, a bowl of soup on the house for a customer kept waiting (guestbar/calmRun), none of what they've ordered (`asked`, `got`): filled ahead of the rest)
export const BOWLS = keep(import.meta.hot, 'BOWLS', { want: [] as { guest: number; rice: boolean; soup: boolean; at?: number; min?: number; again?: boolean; treat?: boolean }[], asked: new Set<number>(), got: new Set<string>(),
  setAt: new Map<string, number>(), ver: 0 })
/** (item 1604) those at the bar who've had the question of another bowl of rice put this visit (おかわり: game/guests/okawari), asked for
 * or not: once a visit. Its own keep, not one of BOWLS': a page kept through a hot update keeps the BOWLS it had, without it */
export const RICE_AGAIN = keep(import.meta.hot, 'RICE_AGAIN', new Set<number>())
/**
 * The kitchen's made-to-order dishes (items 461, 469: data/kitchenDishes): Roasting asks for each a customer's ordered (`want`: the
 * customer and the dish; `asked`, each customer's asked for), the third cook makes it at its station (`cooking`: which, where, how far
 * along: the stove's and the fryer's looks go by it) and sets it on the serving counter for a server (GuestBar3D's pass, as the bowls
 * are); set at the customer's place it's theirs (`got`: `<dish>:<guest>`, counted; Roasting has them eat it) and drawn there (`seats`:
 * each place's dishes); `ver` counts each change, for the drawing to see.
 */
export const KITCHEN = keep(import.meta.hot, 'KITCHEN', {
  // (`at`: when it was asked for (performance.now()): one waited on long enough is made before the sake's poured (GuestBar3D's plater))
  // (item 1780: `takeout`, a takeaway's, its order's number for `guest`: packed in a pulp clamshell at the serving counter, not set out)
  // (item 2023: `treat`, one on the house for a customer kept waiting (guestbar/calmRun): made and carried out as any other, ahead of them; none of
  // what they've ordered (`asked`, `got`))
  want: [] as { guest: number; id: string; at?: number; takeout?: boolean; treat?: boolean }[],
  asked: new Map<number, string[]>(),
  got: new Map<string, number>(),
  cooking: null as null | { id: string; station: Station; t: number; of: number },
  /** (item 1006) what's left at its station to cook by itself (the fryer's basket, the soup's pot: game/station's leftToCook), the third
   * cook back to it at its end: whose, how far along (`t` of `of`), and where it's to go on the serving counter */
  left: [] as { guest: number; seat: number; id: string; station: Station; of: number; t: number; row: number; more: { guest: number; seat: number; treat?: boolean }[]; takeout?: boolean; treat?: boolean }[],
  /** (item 1829) one of those he's on his way back to, no longer in `left`: cooking on till he's there (its basket came up out of the oil by itself as he
   * set off for it) */
  back: null as null | { id: string; station: Station; t: number; of: number },
  seats: new Map<number, string[]>(),
  ver: 0,
})
/** (item 1006) what's cooking at a station, for its looks: the dish the third cook's at there, or one left there to cook by itself */
export const cookingAt = (st: Station): { id: string; station: Station; t: number; of: number } | null => {
  if (KITCHEN.cooking?.station === st) return KITCHEN.cooking
  for (const l of KITCHEN.left) if (l.station === st) return l
  return KITCHEN.back?.station === st ? KITCHEN.back : null
}
/**
 * (item 1829) The dish the third cook's at (`job`: GuestBar3D's kitchenJob) let go of, and all that's on at a station or left there to cook: as the shop shuts and
 * again as it opens. A night that ended with him in the middle of one (the window put away, the closing gone by the clock) left it his the whole of the next: the pan
 * on the burner, and not another of the kitchen's dishes begun. `shut`: nor's anyone waiting for one any more, or has one before them
 */
export function endKitchen(job: { current: unknown }, shut: boolean) {
  job.current = null
  KITCHEN.cooking = KITCHEN.back = null
  KITCHEN.left = []
  if (!shut) return
  KITCHEN.want = []
  KITCHEN.asked.clear()
  KITCHEN.got.clear()
  KITCHEN.seats.clear()
  KITCHEN.ver++
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __kitchen: KITCHEN })
/**
 * (item 1780) a takeaway's dish being packed into its pulp clamshell at the serving counter by the third cook (GuestBar3D's plater, its
 * phase `pulpPack`; kitchen/PulpBoxes draws it by this): whose order (-1: none), which dish, how far on (s); the box set down open, the dish
 * laid in, the lid swung down onto it and its tab pressed in. `hands`: where his hands are on it as it goes (the world), `on` while there's
 * a place for them (PulpBoxes puts them there, his figure reaches for them)
 */
export const PULP_PACK = keep(import.meta.hot, 'PULP_PACK', { id: -1, dish: '', t: 0, hands: { on: false, left: new THREE.Vector3(), right: new THREE.Vector3() } })
/** the places with a bowl of rice set at them (as SOUP_SEATS has the soup's) */
export const RICE_SEATS = keep(import.meta.hot, 'RICE_SEATS', new Set<number>())
/** a bowl of rice sold to a customer as they order (App's: its price on their bill, a portion of rice off the stock); false: none to be had */
export const SIDE_SALE: { sell: (id: string, guest: number) => boolean } = { sell: () => false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bowls: BOWLS, __riceSeats: RICE_SEATS })
/** the finished rice balls in their case at the rice-ball counter's end (game/rice, item 129; under its glass since item 1972, on a bamboo tray till then): the third cook shapes them ahead
 * (GuestBar3D's plater), the head chef's fetcher takes an order's out of it first (Roasting; with none in it, he shapes them); kitchen/PrepCounter shows as
 * many. Empty as the shop's first set out (item 229: three stood on it with no rice in stock or cooked; they're shaped from the cooker's) */
export const ONIGIRI_TRAY: { n: number
  /** (item 2021) what the rice of those in it is */
  mix?: RiceMix } = keep(import.meta.hot, 'ONIGIRI_TRAY', { n: 0 })
/** where they stand in it, in the counter's own frame (blender/prepcare.py's case: its middle, ONI_Z): each one's middle, 9.9 over the leaf it's on, and its turn */
export const PREP_TRAY = { x: 0.865, up: WORK_TOP + 0.017 + 0.099, z: [0.01, 0.16, 0.31], turn: [-0.07, 0.05, -0.03] }
/** (item 392) the third cook grating daikon at the rice-ball counter's grater (GuestBar3D): whether now, and in the world, where the hand holds
 * the daikon's top and where its cut end is on the grater; the counter (Decor's PrepCounter) takes the daikon up into the hand by them */
export const GRATING = keep(import.meta.hot, 'GRATING', { on: false, hand: new THREE.Vector3(), cut: new THREE.Vector3() })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __onigiri?: typeof ONIGIRI_TRAY }).__onigiri = ONIGIRI_TRAY
/** the kitchen's miso soup (game/soup): its pot on the warming counter, empty when the day starts until the third cook makes it (GuestBar3D's
 * plater; Decor draws it) */
/** (`batch`: how many bowls the pot was made with (item 199): the pot holds that many once hot, and its surface stands as high as they do) */
export const SOUP: { pot: SoupPot; left: number; served: number; heat: Heat; batch: number } = keep(import.meta.hot, 'SOUP', { pot: emptyPot(), left: 0, served: 0, heat: 'auto', batch: 12 })
/** the seats with a bowl of miso soup set at them (Roasting ladles it out to those who ordered it; GuestBar3D draws it; `SOUP.served` counts
 * each change, for the drawing to see) */
export const SOUP_SEATS = keep(import.meta.hot, 'SOUP_SEATS', new Set<number>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __soup: SOUP })
/** (item 1882) its lid off (Decor's MisoPot draws it): a click on the pot, or the player's hand on the ladle */
export const SOUP_LID: { open: boolean; /** the lid as it's drawn, and how wide from its middle in its own units (kitchen/potEnd) */ obj?: THREE.Object3D | null; r?: number } = keep(import.meta.hot, 'SOUP_LID', { open: false })
/**
 * (item 1882) the ladle in the player's hand (guestbar/soupHand): where it is and how it's turned (the bar's frame), what's in it, the soup running out of it;
 * null, it lies in the pot or one of the staff has it (GuestBar3D draws it by this). `busy`: the player has it, so none of the staff fills a bowl from it just
 * now; `clear` counts the times the counter's cleared (a day over or begun): the bowl out on it goes with the rest of the ware; `obj`, the ladle as it's drawn
 */
export const SOUP_HAND: { ladle: { grip: THREE.Vector3; q: THREE.Quaternion; load: number; stream: [THREE.Vector3, THREE.Vector3] | null } | null; busy: boolean; clear: number; obj: THREE.Object3D | null
  /** (item 1989) out of the pot with that being put away or shut (Decor's MisoPot says where: the same frame); null, it lies in it */
  laid: { grip: THREE.Vector3; q: THREE.Quaternion } | null
  /** its cup's middle, in the world, whoever has it: what floats in the pot keeps out of its way */
  cup: THREE.Vector3 } =
  keep(import.meta.hot, 'SOUP_HAND', { ladle: null, busy: false, clear: 0, obj: null, laid: null, cup: new THREE.Vector3(0, 99, 0) })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __soupHand: SOUP_HAND })
/**
 * The sake stand's bottles (game/sakeStand, item 89): how full each is; a bottle dragged by the player over the stand's tokkuri or a glass pours
 * one (Decor draws it). A customer's tokkuri (the owner's, 2026-11-14: someone to go and pour it; 2026-11-15, item 177: "the way it goes looks
 * odd, and not professional"): Roasting puts the customer on `want`; at the sake station on the serving counter (GuestBar3D's SakeStation: the
 * open bottle kept at the pass, in reach; the stand on the cook table is out of everyone's) the third cook, or with none a server, pours it
 * by hand, and a server carries it out on their tray and sets it at the customer's place; then they're on `ready` and Roasting has them
 * drink it. `open`: how full the station's open bottle is (a new one opened when it can't give another, only with sake left: item 199);
 * `station`: whether there's a station and someone to pour at it (none, Roasting sets it at their place itself after SAKE_WAIT_S);
 * `unpoured`: who's been sold a tokkuri that's still to be poured (its sake, taken from the stock as it was ordered, still in the bottle)
 */
/** the stand's makes the owner's tasted (item 363, game/sakeTasting): kept in the browser (TASTED_KEY; cleared only by starting over; item
 * 1671: at the save points with the rest of the game), read by the orders (Roasting: more add a tokkuri) and the stand (Decor: their notes on
 * the bottles) */
export const TASTED_KEY = 'jgs-sake-tasted-1'
export const SAKE_TASTED = keep(import.meta.hot, 'SAKE_TASTED', { list: (() => { try { return readTasted(keptText(TASTED_KEY)) } catch { return [] as number[] } })() })
keepsInSave(TASTED_KEY, () => JSON.stringify(SAKE_TASTED.list))
/** bottle `k` drunk from at the stand: its first tasting noted (and said whether it was) */
export const tasteSake = (k: number) => {
  const r = taste(SAKE_TASTED.list, k)
  if (r.first) SAKE_TASTED.list = r.list
  return r.first
}
export const SAKE: { levels: number[]; served: number; want: number[]; ready: Set<number>; open: number; station: boolean; unpoured: Set<number> } =
  keep(import.meta.hot, 'SAKE', { levels: fullStand(), served: 0, want: [], ready: new Set(), open: 1, station: false, unpoured: new Set() })
/** when each customer's tokkuri was asked for (performance.now(); item 835: the third cook's jobs taken whichever's waited longest) */
export const SAKE_AT = keep(import.meta.hot, 'SAKE_AT', new Map<number, number>())
/** (item 845, the Tester window's: HELP_AFTER_MS was of the wall's clock, twenty of the game's minutes at x2, ten at x1) the game's minute
 * each customer's tokkuri was asked for (ui/kit/clockStore's minutesNow), as BOWLS.want's `min` is their bowls': what a helping hand waits on */
export const SAKE_MIN = keep(import.meta.hot, 'SAKE_MIN', new Map<number, number>())
// (kept over a hot update from when the stand had fewer bottles (item 285: eight to twelve): the ones it didn't have, full)
if (SAKE.levels.length !== fullStand().length) SAKE.levels = fullStand().map((l, k) => SAKE.levels[k] ?? l)
/** the shop's sake not yet poured, in tokkuri (item 199): what's in stock, and what's been sold and is still to be poured; Infinity with no
 * shop running */
export const sakeLeft = () => { const have = SUPPLIES.has('Sake'); return have < 0 ? Infinity : have + SAKE.unpoured.size }
/** the seats with a tokkuri of sake and its cup set at them (Roasting pours it for those who ordered it; GuestBar3D draws it; `SAKE.served`
 * counts each change, for the drawing to see) */
export const SAKE_SEATS = keep(import.meta.hot, 'SAKE_SEATS', new Set<number>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __sake: SAKE, __sakeSeats: SAKE_SEATS })
/** (item 1825) the clock those at work by the fire are watched for by (their `seenAt`: OWNER_GRILL's, roasting/crew's CHEF_TRIP's): the frames' own
 * (ms; Roasting has it on, chefFlow's seenStep), and whether one last seen at `at` is there still */
export const SEEN = keep(import.meta.hot, 'SEEN', { ms: 0 })
export const seenLately = (at: number, within?: number) => stillSeen(SEEN.ms, at, within)
/**
 * The owner at the fire while the shop's open (the head chef, 大廚: the owner's three-way kitchen): Roasting says what he's carrying between
 * the board, the fire and the plating place (`on`), where he stands to it and what he faces (the world), how far he leans and whether it's in
 * his hands, and when he's to fan the coals (`fanUntil`, performance.now()); Boss.tsx stands him so and says where his hands are (`hand`,
 * the world) and when he was last there to do it (`seenAt`, SEEN's: away tasting or drinking, the food goes across by itself as it did); and when he's
 * seasoning something on the fire (`dabUntil`), how: a pinch of salt rubbed over it, a glaze brushed on, a powder tapped off a spoon (`dab`).
 */
export const OWNER_GRILL = keep(import.meta.hot, 'OWNER_GRILL', { on: false, stand: new THREE.Vector3(), face: new THREE.Vector3(), lean: 0, hold: false, hand: new THREE.Vector3(), seenAt: -1e9, fanUntil: 0,
  /** (item 1829) his right palm (the world): where what he puts on a piece comes from; `hand`, between the two of them */
  fingers: new THREE.Vector3(),
  /** his own uchiwa in his hand just now, fanning the coals (Boss; what he says reads it): the one from the holder on the table (item 203: two
   * fans, his out of nothing and the table's still in its holder); whether it's out of its holder, and that one not drawn, is `fanOut`'s
   * (item 1561: kept at his waist between bouts; and this while it's on its way to his hand or back too: the torch waits for him till then) */
  fanning: false,
  /** (item 1561) his uchiwa out of its holder: at his waist, in his hand, or on its way between them and it (Boss, game/staff/bossFan); the
   * one stood in the holder isn't drawn meanwhile, nor taken up by the player */
  fanOut: false,
  /** the fan stood in its holder (Decor's Fan) while it's there, not in the player's hand: shown or hidden by the owner the frame he takes it
   * up or puts it back (item 522: read in the fan's own frame, before his, it came a frame late: both drawn as he took it, neither as he put
   * it back) */
  stood: null as THREE.Object3D | null,
  dabUntil: 0, dab: 'pinch' as 'pinch' | 'brush' | 'spoon',
  /** the cook table's top, in the world (his hands at the fire work at its height: he stands on the kitchen's floor, it at his chest), and
   * where his hands are to be, up and down, while he carries (NaN: his own pose's) */
  top: 0, handY: NaN,
  /** the player's just pushed a skewer through something on the board by hand (Roasting, item 105, the owner's, 2026-11-14: "he should
   * move as I skewer"): he does it with them, turned to it, the left hand holding it down and the right pushing the rod in, till then
   * (performance.now()); `pierceAt`, where it is (the world) */
  pierceUntil: 0, pierceAt: new THREE.Vector3(),
  /** (item 1233, the owner's 「沒東西烤?」: he stood fanning a cold hearth, white ash and a few black lumps, nothing on its net) whether the
   * coals are lit just now, and how many pieces are on the fire itself (not raw on the tray, nor still being fetched or got ready on the
   * board): Roasting's, each frame. Shut, his tongs only to something over a lit fire and his fan only to a lit one (Boss); what he mutters
   * of the fire or what's on it only so (data/bossLines' cues, item 1234). And how many are on the big chopping board (raw, waiting their
   * turn, or being got ready there): he wipes it down only bare */
  /** (item 2025) `waits`: how many things wait for his hands this moment: raw on the board (`raw`, item 1965's too: what lies there ready for him to put on, not what's still in its store or being
   * got ready), done on the fire, still to be seasoned */
  lit: false, over: 0, onBoard: 0, waits: 0, raw: 0,
  /** (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) what of his work with a skewer he acts out (game/staff/crewMotions: put on
   * the fire, taken off it, turned over where it stands), how far on he is with it (0..1, game/staff/fireActs), how free his tongs' hand is (0 as they
   * touch it), which way round he goes with it (±1), and how far round its rod his tongs are (`wind`, radians) */
  beat: { id: null as null | 'lay' | 'lift' | 'turn', t: 0, free: 1, side: 1, wind: 0 },
  /** (item 1843) something of it still his to see to before he's off on a job of the floor's (OWNER_DUE): in his tongs, being turned over, seasoned, fanned; or done
   * on the fire and not off it yet (`done`: Roasting's runChef, each time round) */
  toDo: false, done: false,
  /** (item 1829) one of those so far past done that it's off before he takes any other over to its plate, off the tray or held by the fire (game/staff/fireActs'
   * offFirst): with his hands free, at once (runChef too) */
  late: false,
  /** (item 1829) what his eyes are on: where (the world), and whether there's anything; and where what he's seasoning stands (the world: the top of it,
   * what his hand goes out over), how far through putting it on he is (`dabU`, 0..1) */
  look: new THREE.Vector3(), looking: false, dabAt: new THREE.Vector3(), dabU: 0,
  /** (item 1866) where his palm's to be as he seasons (the world: out to the pot, over the food, back: roasting/handDabs), whether it's told, and how far he
   * leans to it; and what puts the brush, the spoon or the wedge in his hand once it's drawn */
  /** (item 2024) `dabHigh`: salting something from up high, for all to see (roasting/handDabs' SHOWN) */
  dabHand: new THREE.Vector3(), dabHandOn: false, dabHigh: false, dabLean: 0.12, holdTool: null as null | (() => void) })
/**
 * (item 1360, the owner's 「老闆偶爾也會自己烤魚試吃」) the owner grilling himself a fish to try, the shop shut (Roasting's runSelfGrill, when
 * and which as game/kitchen/selfGrill has it): `on` from the fish taken out of the stock till it's eaten or binned; meanwhile he's at his
 * fire as through business (staff/Boss: seen there, so his hands take it on and off and salt it, his round's beats his tongs and fan to it)
 * and nothing else comes to him (CAT_FEED.free off: no cat, no drink of his own). `phone`: his phone's had him, the fish left on (GRILL_SLIP);
 * `say`, a word of his to be said (staff/Boss says it and clears it), `fish` the fish's names for it
 */
export const SELF_GRILL = keep(import.meta.hot, 'SELF_GRILL', { on: false, phone: false, say: null as null | 'go' | 'again' | 'slip' | 'burnt',
  fish: { zh: '', ja: '', en: '' } })
/** the second cook (二廚), fetching the orders out of the stores and skewering them at the board (Roasting's CrewWalk): who he is, and
 * whether he's on a round now (with no third cook he plates and keeps the fire too: GuestBar3D sends him only between rounds).
 * (item 1844) `due`: orders wait in their stores for him with room for them on the board, and he's not sent for them (`bare`: the board run down), as
 * the grill last looked, and how many were `waiting`; `trips`: how many times running he's gone for them since he last did something else for somebody;
 * `lone`: when (SEEN's) he was last at the plating and the rest of it as well, going for them only as it's their turn; `go`: it is (game/kitchen/kitchenCrew's
 * fetchSays and fetchTurn); `sent`: off for them, and not seen back yet */
export const FETCHER: { id: string | null; busy: boolean; due: null | 'some' | 'bare'; waiting: number; trips: number; lone: number; go: boolean; sent: boolean } =
  keep(import.meta.hot, 'FETCHER', { id: null, busy: false, due: null, waiting: 0, trips: 0, lone: -1e9, go: false, sent: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerGrill: OWNER_GRILL, __fetcher: FETCHER })
/**
 * The fire kept by the third cook (三廚, the plater: the owner's, a robata's kitchen split three ways): the grill (Roasting) asks for charcoal
 * when the fire's low, for water when it's run too hot, or for the ash to be raked over (`want`; `at`, when it last looked, performance.now()); the
 * third cook (GuestBar3D's platerRun) puts the charcoal on with the irons (item 1832: COAL_ROUND), or takes water from the bucket on the table by his
 * bay to the hearth's far side, and says it's done (`done`), and only then does the grill damp it down or clear the ash. `tender`: whether there's
 * anyone in to; with none, the grill does it itself at once, as it used to (the charcoal, item 1832, the owner)
 */
export const FIRE_TEND: { want: null | 'coal' | 'water' | 'tidy'; done: null | 'coal' | 'water' | 'tidy'; tender: boolean; at: number } =
  keep(import.meta.hot, 'FIRE_TEND', { want: null, done: null, tender: false, at: -1e9 })
// (a page kept from before item 1832)
FIRE_TEND.at ??= -1e9
/** the fire irons by the third cook's bay (item 108, the owner's, 2026-11-15: "something a hand can set off; the third cook tidies with them
 * too"): taken up and worked over the fire till `until` (performance.now(); Roasting draws it); `ask`, the player's click: the fire tidied once
 * it's done (the third cook's is FIRE_TEND's 'tidy') */
export const IRONS: { until: number; ask: boolean; tidy: (() => void) | null } = { until: 0, ask: false, tidy: null }
/**
 * (item 1832, the owner's 「NPC 角色在火灶台取炭的時候，要做出用鉗子夾木炭、再放進火灶台裡面的動畫」) the fire put on a stick at a time with the
 * irons (guestbar/coalAct: whoever's at it, GuestBar3D's plater, or the owner on an errand of his own). `by`: who's at it now; `sent`: one of them's on
 * their way to it, at it, or (the owner) on his way back; `ask`: wanted with nobody keeping the fire (Roasting's askOwnerCoal), since when (SEEN's clock;
 * 0: not): the owner's to do, or, the doors not open yet, the third cook's in his bay; `ableAt`: when one of them could last have gone to it (SEEN's
 * too): not lately, there's nobody to; `hold`: nothing more put on his fire, he's off at it, or waits only for it to be clear (game/kitchen/fireTend's
 * ownerCoal). Told by the fire (Roasting's tellCoal): `short`, how many more sticks it wants to be as high as it's kept; `pace`, how pressing it is
 * (fireTend's coalPace)
 */
export const COAL_ROUND: { by: null | 'plater' | 'owner'; sent: boolean; ask: number; ableAt: number; hold: boolean; short: number; pace: CoalPace } =
  keep(import.meta.hot, 'COAL_ROUND', { by: null, sent: false, ask: 0, ableAt: -1e9, hold: false, short: 0, pace: 'easy' })
/** a stick of charcoal on its way to the fire in the irons (Roasting's Coal, as much of it as those carrying it need): its pose in the bed's frame
 * (`g`; its size against the bed's as its scale), its size against the model's, where it's to lie (`tx`, `tz`, its middle's height `top`), the way
 * it points there and how steeply it tips, how it's turned about its own length and whether it lies end for end (`back`: whoever lays it says); how
 * high the crate's rim is over its foot */
export type CarriedCoal = { g: THREE.Object3D; wide: number; long: number; tx: number; tz: number; top: number; yaw: number; slope: number; roll?: number; back?: boolean; rim?: number }
/**
 * (item 1832) the bed's side of it, Roasting's (each null till it's there): the frame it's all in; `keep` a place in the bed for each stick of a
 * portion (or of `n`) still in the crate, in the order they're to go in, each stood there as it is (none: the bed full, the crate empty); `gripped`
 * one lifted out; `moved` one's pose changed after the fire's frame, drawn again as it is; `drop` one let go where it is, in its place `s` seconds
 * after (the game's), and the fire told; `leave` those not taken after all, back in the crate; `spark` where the irons are poked in: a few sparks and
 * flakes, the sticks by it jolted; `stands` whether there's a skewer in that place round the fire (game/fireSlots), or on its way into it; `bed` the
 * sticks lying in the bed now
 */
export const COAL_STICKS: {
  frame: THREE.Object3D | null
  keep: ((n?: number) => CarriedCoal[]) | null
  gripped: ((c: CarriedCoal) => void) | null
  moved: ((c: CarriedCoal) => void) | null
  drop: ((c: CarriedCoal, s: number) => void) | null
  leave: ((list: CarriedCoal[]) => void) | null
  spark: ((x: number, y: number, z: number) => void) | null
  stands: ((slot: number) => boolean) | null
  bed: (() => Lay[]) | null
} = { frame: null, keep: null, gripped: null, moved: null, drop: null, leave: null, spark: null, stands: null, bed: null }
/**
 * (item 1832) the irons' tongs (cookTable's, the one pair there is): `rest`, where they stand on the table (the world: their tips' middle the origin,
 * y up them to the ring, x the way they open), false till they're there; `hold`, put there in a hand instead, open that far (radians, each arm; 0
 * shut), or back in their place (null). `held` while they're in one
 */
export const FIRE_TONGS: {
  held: boolean
  rest: ((out: THREE.Matrix4) => boolean) | null
  hold: ((at: THREE.Matrix4 | null, open: number) => void) | null
} = { held: false, rest: null, hold: null }
/** the tongs' measure (metres, the irons' own): from the tips to the ring's foot (each arm turns about it), an arm's thickness's half, how far its
 * middle's from the pair's middle shut, and how far up from the tips what they grip lies */
export const TONGS_SIZE = { arm: 0.55, half: 0.006, off: 0.012, bite: 0.025 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __irons: IRONS, __coalRound: COAL_ROUND, __coalSticks: COAL_STICKS, __fireTongs: FIRE_TONGS })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __fireTend?: typeof FIRE_TEND }).__fireTend = FIRE_TEND
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __rice: RICE })
export const WHOLE_FISH = new Set(['ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Hokke', 'Nodoguro', 'Kinki', 'OdoriAyu', 'Threadfin', 'Tachiuo', 'Sakuradai', 'Amadai', 'Kue'])
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __plating: PLATING, __dryer: DRYER, __sinkBin: SINK_BIN })

/**
 * The whole shop's floor as one rectangle, in the first counter's frame (along it and across it, lay, from its middle):
 * every counter's floor from its far end and wall to where it meets the others, the strip behind the till, and the
 * kitchen inside them, squared off, so there's no corner left open.
 */
export function roomOf(cs: Counter[]) {
  const c0 = cs[0]
  const pts: THREE.Vector3[] = []
  const add = (c: Counter, along: [number, number], lay: [number, number]) => {
    for (const a of along) for (const l of lay) pts.push(c.at.clone().addScaledVector(c.along, a).addScaledVector(c.lay, l))
  }
  // (the first counter's floor runs on past its end to the door, with the till's strip behind it)
  add(c0, [-c0.length / 2 - 0.35 + (c0.slid ?? 0), roomEnd(c0) + 1.45], [FLOOR_FAR, 1.1])
  for (const c of cs.slice(1)) add(c, [-c.length / 2 - 0.35, c.length / 2], [farOf(c), FLOOR_NEAR])
  const al = pts.map((p) => p.clone().sub(c0.at).dot(c0.along)), ly = pts.map((p) => p.clone().sub(c0.at).dot(c0.lay))
  return { along: [Math.min(...al), Math.max(...al)] as [number, number], lay: [Math.min(...ly), Math.max(...ly)] as [number, number] }
}

export const LAY = new THREE.Vector3(0.59, 0, 0.81)
export const ALONG = new THREE.Vector3(0.81, 0, -0.59)
/** where the owner stands while the shop's open (Roasting's frame: along the aisle in front of the cook table), and the way he faces there */
export const OWNER_SPOT = new THREE.Vector3().addScaledVector(LAY, 2.62).addScaledVector(ALONG, 1.2)
export const OWNER_YAW = (() => { const v = new THREE.Vector3().addScaledVector(LAY, 2.0).addScaledVector(ALONG, -0.4); return Math.atan2(-v.x, -v.z) })()

/**
 * (item 1965, the owner's 「座位看有沒有辦法騰出10個位置，座位要平均(有必要可稍微調整模型寬)。」) how far apart the places are, the same all round the bar: five to each counter (four and
 * four before, 0.983 apart along the long one and 0.832 along the side one). The nearest two can be with one's soy dish, the next one's soup and the basket between them all clear
 * of each other (game/service/placeSetting; tests/bdd/seats), a customer's head and the next one's 15 cm and more apart; five of them take up 2.88 of a counter
 */
export const SEAT_PITCH = 0.72
/** a counter's places SEAT_PITCH apart from the one at `first` along it (from its middle): how many, their pitch and shift */
const spread = (seats: number, first: number) => ({ seats, pitch: SEAT_PITCH, shift: first + (SEAT_PITCH * (seats - 1)) / 2 })
/** where a counter's n-th place is along it, from its middle: what the stools, the places' settings and their drawers all go by */
export const seatAlong = (c: Counter, n: number) => (n - (c.seats - 1) / 2) * (c.pitch ?? c.length / c.seats) + (c.shift ?? 0)
/**
 * (item 1965) where along a counter its pendants' light comes from, and which lamp each hangs in: three to a counter whatever the lamps are, as there were with four places to
 * each (a light more in the room is paid for by every pixel of every thing in it, every frame), as far apart as they were then: spread evenly over the places. For each of its
 * lamps, how far along from it (+ along) its light is; null: none
 */
export const PENDANT_LIGHTS = 3
export function lampLightsAlong(c: Counter): (number | null)[] {
  const lamps = lampsAlong(c), out: (number | null)[] = lamps.map(() => null)
  if (lamps.length <= PENDANT_LIGHTS) return lamps.map(() => 0)
  const from = seatAlong(c, 0), run = seatAlong(c, c.seats - 1) - from
  for (let k = 0; k < PENDANT_LIGHTS; k++) {
    const at = from + (run * (k + 0.5)) / PENDANT_LIGHTS
    let near = -1
    lamps.forEach((x, i) => { if (out[i] === null && (near < 0 || Math.abs(x - at) < Math.abs(lamps[near] - at) - 1e-6)) near = i })
    out[near] = at - lamps[near]
  }
  return out
}
/** where a counter's pendant lamps hang along it, from its middle: one between each two places next to each other, midway (the owner's: a
 * lamp between one customer and the next) */
export const lampsAlong = (c: Counter) => Array.from({ length: Math.max(0, c.seats - 1) }, (_, n) => (seatAlong(c, n) + seatAlong(c, n + 1)) / 2)

export function seatsOf(cs: Counter[]): Seat[] {
  return cs.flatMap((c, ci) => Array.from({ length: c.seats }, (_, n) => {
    const mid = c.at.clone().addScaledVector(c.along, seatAlong(c, n))
    return {
      mid,
      plate: mid.clone().addScaledVector(c.lay, PLACE.plate),
      stool: mid.clone().addScaledVector(c.lay, -SIT_BACK),
      aisle: mid.clone().addScaledVector(c.lay, -aisleOf(c)),
      yaw: Math.atan2(c.lay.x, c.lay.z),
      along: c.along,
      lay: c.lay,
      counter: ci,
    }
  }))
}

/**
 * The genkan (玄関) just inside the door: a floor of dark stone a step down from the room's boards, from the wall out
 * past the doorway and from the room's end back to the step up into the room (the first counter's frame: along it,
 * and lay, from its middle). Customers step up out of their shoes there, and into slippers.
 */
// (its step drawn back toward the bar: a longer stone floor to come in on, take off one's shoes and step up, not crowded at the door)
export const GENKAN = { depth: 0.1, along: [0.15, 1.45] as [number, number], lay: [FLOOR_FAR, -0.42] as [number, number] }
/**
 * The shoe-off stone (沓脱石) at the genkan's step (item 185, blender/genkanfloor.py: its place there and here the same): where the way in
 * from the door crosses the step, clear of the shoe cupboard's doors and the doormat; along (from the first counter's end) and lay as
 * GENKAN's, and how high its top stands over the genkan's stone
 */
// (the shoe-off stone itself is gone (the owner crossed it out, 2026-11-17, item 264); the rush rug lies where the doormat was, a little bigger)
/** the rush rug on the genkan's stone (blender/genkanfloor.py's GenkanRug, item 264): along (from the first counter's end) and lay as GENKAN's,
 * and how high its top stands over the genkan's stone (1.4 cm: who stands on it stands on it, not in it) */
// (pushed up against the step's beam (item 294, the owner's 「貼緊」): along 0.6 to 1.32 before)
// (and filled out side to side (item 312): lay -1.25 to -0.55 before)
// (and on to the shoe cupboard's doors, a millimetre short of their faces (item 563, the owner's 「補滿貼整齊」): from -1.38 before)
export const GENKAN_RUG = { along: [0.175, 0.895] as [number, number], lay: [-1.391, -0.445] as [number, number], top: 0.014 }
/** the stone steps down out of the sliding door (item 410, blender/stonesteps.py's StoneStep1, StoneStep2): how far out past the genkan's
 * front each reaches (along), its top's height; past them the street's */
// (each 0.21 out since item 823, the owner's 「石階往外推」 (guestbar/floors.tsx's STEP_GO): 0.17 and 0.34 they were, and one going out stood
// 4 to 8 cm down in the stone where each now reaches past its old edge)
// (and past them, item 832, the owner's 「客人進門會從外面顯示，再進來。」: the bed before the door (its gravel and stepping stone, to its curb),
// then the earth out to where they're first shown (DOOR_LANE.street))
const DOOR_STEPS: readonly (readonly [number, number])[] = [[0.21, -0.228], [0.42, -0.341], [0.9, -0.45], [3, -0.462]]
/** (item 1189) the street's earth all round the shop's front (guestbar/ground's EARTH_Y: the last of the door's way out, past its steps and
 * its bed), and how far out past the building's face its plinth reaches (the face at the doorway's z 0.45, its plinth to 0.48) */
const STREET_Y = DOOR_STEPS[DOOR_STEPS.length - 1][1], PLINTH_OUT = 0.03
/** how high someone stands at a point (the bar's frame): the room's floor, down in the genkan, or up on its rug there; out of the door, on
 * its steps (item 410: one going out stood on the air over them); anywhere else out past the building's face, on the street's earth */
export function genkanY(cs: Counter[], p: THREE.Vector3) {
  if (!inGenkan(cs, p)) {
    const c0 = cs[0], d = GENKAN_D.copy(p).sub(c0.at)
    const out = d.dot(c0.along) - roomEnd(c0) - GENKAN.along[1], l = d.dot(c0.lay)
    if (out > 0.01 && l > GENKAN.lay[0] - 0.01 && l < GENKAN.lay[1]) for (const [to, y] of DOOR_STEPS) if (out <= to) return y
    // (item 1189, the owner's 「人會浮空」: out to either side of the door's way, or further out than its steps and bed reach, it gave the
    // room's floor, 0.46 over the earth: the second takeaway waiting out to the side of the way in (guestbar/service's TAKEOUT_OUT_X), a
    // rider among them, stood in the air before the bamboo and the lanterns; the stock keeper had his own way round it (stocker's ground))
    if (out > PLINTH_OUT) return STREET_Y
    return 0
  }
  const c0 = cs[0], d = GENKAN_D.copy(p).sub(c0.at)
  const a = d.dot(c0.along) - roomEnd(c0), l = d.dot(c0.lay)
  const on = a > GENKAN_RUG.along[0] && a < GENKAN_RUG.along[1] && l > GENKAN_RUG.lay[0] && l < GENKAN_RUG.lay[1]
  return -GENKAN.depth + (on ? GENKAN_RUG.top : 0)
}
/** whether a point (the bar's frame) is down in the genkan */
export function inGenkan(cs: Counter[], p: THREE.Vector3) {
  const c0 = cs[0], d = IN_GENKAN_D.copy(p).sub(c0.at)
  const a = d.dot(c0.along) - roomEnd(c0), l = d.dot(c0.lay)
  return a > GENKAN.along[0] && a < GENKAN.along[1] + 0.01 && l > GENKAN.lay[0] - 0.01 && l < GENKAN.lay[1]
}
/** (item 1342) a point less the first counter's middle, for genkanY and for inGenkan (which genkanY asks first): worked out in these, not in a
 * new vector a call (they're asked for everyone walking about the shop, every frame); only numbers read off them */
const GENKAN_D = new THREE.Vector3(), IN_GENKAN_D = new THREE.Vector3()
/** where the first counter's aisle meets another counter's (the aisle behind its stools) */
export function aisleCornerOf(cs: Counter[], c: Counter) {
  const c0 = cs[0]
  const p0 = c0.at.clone().addScaledVector(c0.lay, -aisleOf(c0))
  return p0.clone().addScaledVector(c0.along, c.at.clone().addScaledVector(c.lay, -aisleOf(c)).sub(p0).dot(c0.along))
}
/** the doorway (the noren's hung there, the cat stand by it): on the first counter's aisle, just past its far end */
export const doorOf = (cs: Counter[]) => cs[0].at.clone().addScaledVector(cs[0].along, roomEnd(cs[0]) + 1.0)
  .addScaledVector(cs[0].lay, -AISLE)
/** where the customers come in at the door and go out: the doorway's place, on their line along the first counter's aisle */
export const wayInOf = (cs: Counter[]) => doorOf(cs).addScaledVector(cs[0].lay, AISLE - aisleOf(cs[0]))
/**
 * The sliding door at the way in (item 410, the owner's 「玄關試著做和式拉門」「客人進來的時候會先開拉門再脫鞋」: blender/genkandoor.py, three
 * leaves on the stone sill, the middle and the north ones sliding south over the south one, game/slideDoor its run): the way through it as
 * it opens, in the doorway's own frame (GuestBar3D's look-door group, at doorOf: x along the front, + toward the north wall; z out to the
 * street): its middle (`x`), just in from it (`in`), the leaves' line, where one coming stands while it's slid open for them (`wait`: on the
 * second step down, their head clear of the shut leaves) and where one going is gone (`far`, past the steps)
 */
// (item 415: through the two leaves' open way, x -0.131 to 0.429, its middle; the leaves' line between their tracks)
// (item 832, the owner's 「客人進門會從外面顯示，再進來。」: one coming in first shown out on the earth past the bed before the door (`street`,
// past the outer stepping stone), walking in over it and up the steps to the door, which slides open as they come (game/slideDoor))
// (item 1219, the owner's 「這類爆模不能讓角色穿出木門模型」: `wait` 0.81 (0.72 before): stood there to slide it open, a rider's helmet and the
// hands of those a good 0.3 round went into its leaves' outer face (0.428), and the second of two come up together, stood beside the first,
// into the fixed leaf; still on the upper step)
// (item 1976: `street` 3.15 (2.15 before): the ground before the shop runs a road's width further out (game/world/yard's DEEPER); they come in
// from past its edge as they did, over the road and the strip of earth to the steps)
// (item 2026: `nod`, where the staff stop before it to slide it open on their way home (its line less game/world/doorHands' stop); `gone`, where they come into sight and go out of it)
export const DOOR_LANE = { x: 0.149, in: 0.3, line: 0.407, wait: 0.81, far: 0.95, street: 3.15, nod: 0.022, gone: 1.95 }
/** a point in the doorway's own frame (x along the front, z out to the street, as DOOR_LANE's) in the bar's frame: at doorOf, turned as the
 * look-door group is (its z the first counter's along, ALONG) */
export function doorAt(cs: Counter[], x: number, z: number, y = 0) {
  const a = ALONG.clone().normalize()
  return doorOf(cs).add(new THREE.Vector3(a.z * x + a.x * z, y, -a.x * x + a.z * z))
}
/** out of the door from its place inside (doorOf): to its open way just in from it, and straight out through it, down its steps, gone (the
 * crew home: their walks end at the door; item 410: a step past it, they'd gone through the shut door's middle) */
export const doorOutOf = (cs: Counter[]) => [doorAt(cs, DOOR_LANE.x, DOOR_LANE.in), doorAt(cs, DOOR_LANE.x, DOOR_LANE.far)]
/** (item 2026) and the staff's: stopped before it, a nod back in, slid open by their own hand and shut after them out on the step (staff/doorRun), and gone further on, down on the stones, not in the
 * doorway itself; in the same way about */
export const crewOutOf = (cs: Counter[]) => [doorAt(cs, DOOR_LANE.x, DOOR_LANE.nod), doorAt(cs, DOOR_LANE.x, DOOR_LANE.gone)]

/**
 * From the door to a stool: along the first counter's aisle, round the corner into another counter's aisle if
 * that's where the stool is, up behind the stool, and onto it.
 */
export function pathTo(cs: Counter[], s: Seat): THREE.Vector3[] {
  const door = wayInOf(cs)
  if (s.counter === 0) return [door, s.aisle, s.stool]
  const c0 = cs[0], c = cs[s.counter]
  const p0 = c0.at.clone().addScaledVector(c0.lay, -aisleOf(c0))
  const p1 = c.at.clone().addScaledVector(c.lay, -aisleOf(c))
  const corner = p0.clone().addScaledVector(c0.along, p1.clone().sub(p0).dot(c0.along))
  return [door, corner, s.aisle, s.stool]
}

/** a point that far along a path, and the way it's heading there */
export function alongPath(path: THREE.Vector3[], d: number): { p: THREE.Vector3; dir: THREE.Vector3 } {
  for (let i = 1; i < path.length; i++) {
    // (the legs walked past measured without making anything: it's called for every walker every frame)
    const len = path[i].distanceTo(path[i - 1])
    if (d <= len || i === path.length - 1) {
      const seg = path[i].clone().sub(path[i - 1])
      const k = len ? Math.min(1, Math.max(0, d / len)) : 1
      return { p: path[i - 1].clone().addScaledVector(seg, k), dir: len ? seg.divideScalar(len) : new THREE.Vector3(0, 0, 1) }
    }
    d -= len
  }
  return { p: path[path.length - 1].clone(), dir: new THREE.Vector3(0, 0, 1) }
}

export const pathLength = (path: THREE.Vector3[]) => path.reduce((s, p, i) => (i ? s + p.distanceTo(path[i - 1]) : 0), 0)

/** (item 1836) back to where a path begins from a point that far along it, the way it came */
export function backAlong(path: THREE.Vector3[], d: number): THREE.Vector3[] {
  const passed = [path[0]]
  let left = d
  for (let i = 1; i < path.length; i++) {
    const len = path[i].distanceTo(path[i - 1])
    if (left <= len) break
    left -= len
    passed.push(path[i])
  }
  return [alongPath(path, d).p, ...passed.reverse()]
}

/** (item 1836) a way brought right to `to`, a last step to it if it stops short: the kitchen's ways (GuestBar3D's kitchenRoute) end on the clear floor by a
 * piece, and the owner's place is in the cook table's notch, 0.4 in from there */
export const rightTo = (path: THREE.Vector3[], to: THREE.Vector3) => (path.length && path[path.length - 1].distanceTo(to) <= 0.02 ? path : [...path, to.clone()])

/** a single counter of four (the shops that don't lay out their own) */
export const singleCounter = (at: THREE.Vector3, length: number): Counter[] => [{ at, along: ALONG, lay: LAY, length, seats: 4 }]

/**
 * The grill's: the long counter behind the fire, and a second one down the left side of the room, its customers
 * looking in across the fire from the left. The door is past the right end of the first.
 */
/** how far the side counter, its stools and its aisle are pulled in from the wall (bar units) */
export const SIDE_PULL = 0.3
/** how much shorter the first counter is than it was laid out: the room closes up along it by this (twice it, the bar being drawn double) */
export const BAR_TRIM = 0.4
export const GRILL_COUNTERS: Counter[] = [
  // (its start drawn in to meet the side counter, which is drawn in from the wall by SIDE_PULL: the far end stays where it was)
  // (and its far end drawn in by BAR_TRIM: the strip of floor that was left between the kitchen and the till taken out, all past it closing up)
  // (its places drawn back a little from the gate's end: the last one's chopsticks reached the gap, its drawer the gate's post)
  // (item 1965: five places, from one by the corner to one by the gate, drawn back from it (the owner's: place 1 was too near the genkan's door): 3 cm further from the gate
  // than the four's last)
  // (its aisle walked 0.08 in from AISLE's line, toward the counter (item 193): the benches against its wall and the helmet's stand come out to
  // 0.19 behind that line (their fronts at -1.346, -1.352: tests/e2e/_wall193.mjs), as far as a customer's round body is wide from its middle
  // (GuestBar3D's R / 2), so those going by brushed their fronts (tests/e2e/paths.mjs: 9 clashes into the benches' legs, the stand's), and a
  // step aside toward the wall for anyone took them 0.11 to 0.24 into a bench's seat; drawn in, 0.08 clear of them going by, 0.09 clear of
  // the stools' backs (at -0.79); the wall stays where AISLE puts it)
  // (item 1678: and the whole of it slid KITCHEN_SLIDE away from the till, the room round its end left where it was)
  { at: new THREE.Vector3().addScaledVector(LAY, -2.45).addScaledVector(ALONG, -0.35 + SIDE_PULL / 2 - BAR_TRIM / 2 - KITCHEN_SLIDE), along: ALONG, lay: LAY, length: 5.2 - SIDE_PULL - BAR_TRIM,
    ...spread(SEATS_PER[0], -1.46), aisle: AISLE - 0.08, slid: KITCHEN_SLIDE },
  // (the side counter drawn back from its wall by SIDE_PULL, so the fridges' doors swing clear of its stools)
  // (item 1965: five places, from one by the gate (0.4 off its post) to one by the corner: that one's things on the part of the top the two counters share (`joins`), its knees
  // and its drawer under it, the long counter's base stopping at this one's face (cornerOf))
  // (item 1678: slid with the long one toward its own wall (along its lay), the wall staying where it was (`far`), and its aisle drawn in as the
  // long counter's (AISLE - 0.08: 0.09 clear of the stools' backs), its walkers 0.39 off the drinks fridges' fronts, 0.5 before)
  { at: new THREE.Vector3().addScaledVector(LAY, -0.42 + 0.25).addScaledVector(ALONG, -2.75 + SIDE_PULL - KITCHEN_SLIDE), along: LAY.clone().negate(), lay: ALONG, length: 3.14 + 0.5,
    ...spread(SEATS_PER[1], -0.96), aisle: AISLE - 0.08, joins: 0.6,
    // (its wall set further back, for the drinks fridges by the toilets: where it was, the counter having moved off it)
    far: FLOOR_FAR - 0.45 - SIDE_PULL + KITCHEN_SLIDE },
]
export const GRILL_SEATS = seatsOf(GRILL_COUNTERS)
/** the number a place shows on its tag (the owner's: the bar's places numbered): from the door in, along the long counter to the corner, then
 * on along the side counter away from it, so they run 1, 2, 3… left to right for whoever sits at either counter (the places' own order runs
 * the other way: the long counter's from the corner, the side one's toward it) */
export const seatLabel = (k: number) => {
  const [c0, c1] = GRILL_COUNTERS
  return k < c0.seats ? c0.seats - k : c0.seats + (c1 ? c1.seats - (k - c0.seats) : 0)
}
/**
 * The staff's way home once the shop's shut and empty (the first counter's frame): from just inside its gate by the till, through it and
 * along the aisle out of the front door, as the customers go. Each comes to it their own way first.
 */
export function staffWayOut(cs: Counter[]): THREE.Vector3[] {
  const c = cs[0], { mid } = gateOf(c, BAR_GATES[0])
  return [mid.clone().addScaledVector(c.lay, 0.45), mid.clone().addScaledVector(c.lay, -0.5), doorOf(cs)]
}
/** a way across the kitchen's floor (the first counter's frame, its points on the floor) round the cook's table and all that stands on it:
 * GuestBar3D's kitchen route (game/kitchenPath), for the crew too (Roasting: the cooks' way home); null till the bar's drawn */
export const KITCHEN_ROUTE: { route: ((from: THREE.Vector3, to: THREE.Vector3) => THREE.Vector3[]) | null
  /** the nearest place to stand to one (the first counter's frame) clear of all that stands on the kitchen's floor (game/kitchenPath's standClear) */
  clear?: ((at: THREE.Vector3) => THREE.Vector3) | null
  /** (item 802) how far a place (the first counter's frame) is into what stands on the kitchen's floor, as far as the crew are kept off it
   * (the most of it in any one piece, from that piece's nearest side); 0 clear of it all */
  inside?: ((at: THREE.Vector3) => number) | null
  /** (items 1031, 1034) a way (the first counter's frame) drawn over to the middle of the narrow stretches it goes along between what stands on
   * the kitchen's floor (game/kitchenPath's midNarrows): the stock keeper's in through the first gate, by the till counter's end */
  narrow?: ((path: THREE.Vector3[]) => THREE.Vector3[]) | null } = keep(import.meta.hot, 'KITCHEN_ROUTE', { route: null, clear: null, inside: null, narrow: null })
/** whether a place (the first counter's frame) is over the kitchen's raised floor */
export function inKitchen(cs: Counter[], p: THREE.Vector3) {
  const k = kitchenOf(cs), d = p.clone().sub(cs[0].at), a = d.dot(cs[0].along), l = d.dot(cs[0].lay)
  return a > k.along[0] && a < k.along[1] && l > k.lay[0] && l < k.lay[1]
}
/**
 * The grill's bar, stools and customers are all drawn this much bigger than their sizes here, to stand beside the
 * fire pit and its big skewers: scaled about the inside corner of the two counters' cook's edges, so those edges stay
 * where they are by the fire and the rest grows away from it. Roasting moves its own uses of them to match.
 */
export const GRILL_SCALE = 2
/** how far along the table the fire (and all that's laid out round it) stands from where the table was drawn for it, to sit in the table's middle */
export const FIRE_SHIFT = new THREE.Vector3().addScaledVector(ALONG, 0.65)
/** the grill's bar top, in its own sizes. Item 1085, the owner's 「因為人物都偏矮，在操作時，或是擦桌子整理時，容易爆掉…把各桌椅尤其是桌子，調矮
 * 沒關係。合理度比較重要。」: 0.64 it was, measured against the people as they work (tests/e2e/_survey1085, _wipe1085: the servers 0.88 to
 * 0.98 tall here, their shoulders about 0.52; the customers 0.72 to 0.93): over a server's shoulder, so they wiped it with a hand raised over
 * their head; the cook table under it (GRILL_BAR_RISE) at the boss's chest. 0.47 now, half a server's height, as a counter is a grown-up's;
 * the floors (GRILL_OFFSET) come up with it, the cook table's top lower to the people in the kitchen (GRILL_BAR_RISE), the stools as much
 * lower (guestbar/seats' STOOL_TOP, FolkFigure's SEAT): a customer's seat as far under the bar's top as it was */
export const GRILL_BAR_TOP = 0.47
/** the cook's own table (the fire pit and all on it) has its top at the scene's floor, y = 0; the customers' floor is
 * further down, so their bar top comes up just this much higher than it. (Item 1085: level with it now, 0.12 it was: the bar lowered, and
 * the cook table with it no further than to the boss's 43% (on his step, 0.68 under the top; 0.90 it was, his chest), a counter's height
 * to him; 0.12 over it, it would have come down to his 35%) */
export const GRILL_BAR_RISE = 0
const GRILL_PIVOT = new THREE.Vector3().addScaledVector(LAY, -2.14).addScaledVector(ALONG, -2.44)
/** where the scaled bar's group goes (with scale GRILL_SCALE) */
export const GRILL_OFFSET = GRILL_PIVOT.clone().multiplyScalar(1 - GRILL_SCALE).setY(GRILL_BAR_RISE - GRILL_BAR_TOP * GRILL_SCALE)
/** (item 1678) how far the kitchen's own frame (Roasting's: the cook table, the hearth's model and fire, all on the kitchen's floor) stands slid
 * in the scene, with the counters (KITCHEN_SLIDE, in the bar's sizes, drawn GRILL_SCALE times): app/Scene's groups */
export const KITCHEN_SLID = new THREE.Vector3().addScaledVector(ALONG, -KITCHEN_SLIDE * GRILL_SCALE)
/** (item 1678) the bar's group's offset (GRILL_OFFSET) as the kitchen's slid frame has it: what the kitchen's sums between the bar's sizes and
 * its own frame go by (toGrillScene, sceneToBar, barToFire, kitchen's fromBar and toBar) */
export const ROAST_OFFSET = GRILL_OFFSET.clone().sub(KITCHEN_SLID)
/**
 * The cubby cut into the cook's table under its top, in its front face (the cook's side): open to the front, a low plinth
 * at its foot and one shelf over its right-hand part (the customers' plates aren't kept here any more: all of them are on the dish racks).
 * (along and lay in the first counter's frame, from the table's own sizes in Roasting; heights in the scene.)
 */
/** the second cubby, at the table's left: the trash bin on its floor, the basket on its shelf */
export const CUBBY2 = { along: [-1.5, -0.35], lay: [0.95, 2.1] }
// (the right-hand one as wide as the left-hand one (the owner's: the two alike; it ran from 1.36 to 3.0), in the middle of the table's face
// between the notch and the table's end, the marble either side of it (first it was set against the notch's side: it stood off to one side))
export const CUBBY = { along: [1.605, 2.755], lay: [0.95, 2.1], plinth: 0.1, shelfThick: 0.04 }
/** the notch cut into the cook's table's front under the hearth (along from–to, lay from–to): somewhere to stand right up at the fire */
// (item 1090: its back wall 5 cm past the hearth's frame as before, the frame in 0.465 nearer the fire: 1.26 it was)
export const COOK_NOTCH = { along: [-0.04, 1.26], lay: [0.795, 2.1] }
/**
 * The third cook's bay (the owner's, 2026-11-10: the table's far end was all top there, and he stood out past it, the charcoal out of his
 * reach): cut into the cook table's far end (along from–to, lay from–to, the table's frame as COOK_NOTCH's), between the hearth's frame
 * and the table's edge, a narrow ledge of top left before the frame. He stands in it facing the fire, the charcoal crate on the top at his
 * right hand, the plating place at his left; as wide as the owner's notch (he's a metre across), deep enough for him to stand in it
 */
// (item 1090's follow-up: its back wall 2.33 to 1.80, the bay 0.53 deeper toward the fire: the hearth's frame six tenths as wide (its end
// at 1.51, 2.04 it was), the ledge before it 0.82 wide had he stood where he did, his handful of charcoal tipped in 0.7 short of the frame;
// 0.29 again, as the owner had it)
export const SOUS_NOTCH = { along: [1.8, 3.1], lay: [-0.98, 0.32] }
/** how far in from the bay's back wall he stands (his front some 0.3 ahead of his feet, a little off the wall): kitchen's SOUS_AT */
export const SOUS_STAND_IN = 0.415
/** the cubby's floor and shelf surfaces, in the scene: the table's top is y = 0 */
export const CUBBY_FLOOR_Y = GRILL_OFFSET.y - KITCHEN_DROP + CUBBY.plinth
export const CUBBY_SHELF_Y = CUBBY_FLOOR_Y + 0.3
/** a place in the cubby (along, lay, and which tier it is on), in the scene */
export const cubbyAt = (along: number, lay: number, tier: 'floor' | 'shelf') =>
  new THREE.Vector3().addScaledVector(ALONG, along).addScaledVector(LAY, lay).setY(tier === 'floor' ? CUBBY_FLOOR_Y : CUBBY_SHELF_Y)
/** a point given in the bar's own sizes, where it is in the scene as drawn (item 1678: the kitchen's scene, as the kitchen's frame is slid in
 * the world with the counters (KITCHEN_SLID): the same as before for all the kitchen goes by) */
export const toGrillScene = (v: THREE.Vector3) => v.clone().multiplyScalar(GRILL_SCALE).add(ROAST_OFFSET)

/** the flowers standing in the shrine's two vases, left and right (game/shrineFlowers: each kind its own blessing); kept in the browser */
const FLOWERS_KEY = 'jgs-shrine-flowers-1'
export const SHRINE_FLOWERS: Flower[] = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(FLOWERS_KEY) ?? 'null')
    if (Array.isArray(v) && v.length === 2 && v.every((x) => x === 0 || x === 1 || x === 2)) return v as Flower[]
  } catch { /* (none kept) */ }
  return [0, 0]
})()
export function setShrineFlower(slot: number, f: Flower) {
  SHRINE_FLOWERS[slot] = f
  try { localStorage.setItem(FLOWERS_KEY, JSON.stringify(SHRINE_FLOWERS)) } catch { /* (not kept) */ }
}
