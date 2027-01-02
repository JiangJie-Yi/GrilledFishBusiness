import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { newStepTurn } from '@/game/guests/genkanStep'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@/scene/interact/Html'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { useStudio } from '@/scene/render/studio'
import { COAT_COLOURS, HOOK_SLOTS, STAND_SLOTS as UMB_SLOTS, coatOf, gearOf, newCoatPose, newUmbPose, umbrellaOf } from '@/game/guests/rainGear'
import { HOOK_AT, KASA_FLOOR, ROD_TIP, TIP_END, canopyScale, coatPictures, gearFadeCopy, rainMats, rainWarmGroup, standCanopyColour, useKasa, useRaincoat, type GearAt } from '@/scene/people/rainGear3D'
import { businessDay, weatherOf } from '@/game/world/weather'
import { comesBare, loanStands, wetOnTheWay } from '@/game/guests/soak'
import { getClock } from '@/ui/kit/clockStore'
import { isChild, kindOf } from '@/data/guests'
import { FOLK_HAND_SWEEP, folkSpec } from '@/scene/people/FolkFigure'
import { DrinkFridge, FridgeDoor, DrinkWarm } from '@/shops/grill/dining/fridge'
import { FridgeStock } from '@/shops/grill/dining/fridgeStock'
import { StoolModel } from '@/shops/grill/decor/BarFurnish'
import { Movable } from '@/shops/grill/editor/Movable'
import { dishLines } from '@/game/money/till'
import { SEAT_PULL, STOOL_REST, STOOL_TUCK, SHOE_CELLS, BENCH_SEATS, billOf, GUEST_BILLS, DRINKS, fridgesOf, type DrinkId, seatsOf } from '@/shops/grill/bar'
import { tick } from '@/scene/kit/speed'
import { PEOPLE_SCALE } from './fixedSizes'
import { RAIN_NOW } from './shopFront'
import { SHOE_CUBBIES } from './genkan'
import { shoeKey } from '@/game/guests/shoes'
import { LABEL_STYLE, LABEL_Z } from './labelStyle'
import { SPEED, onWay } from './walking'
import type { AtFront } from './guestDoor'
import type { DoorWalk } from '@/shops/grill/staff/doorRun'
import { keepShoeWay, legAlong, legFirst, legLast, legSpeed, offCab, shoeWalk, shoeWayOut, shoeWayS, spinOf, turnOf, type ShoeWalk, type ShoeWay, type ShoeWays } from '@/game/guests/shoeWalk'
import { SHOE_BOW, shoeCabEnds, shoeDoorHand, shoeDoorOpen, shoeDoorSide, shoeStandAt, figScale } from './shoeStands'
import { backFace, stepBack } from '@/game/guests/shoeHands'
import type { Dash } from '@/game/guests/condiments'
import type { QrAct } from '@/game/guests/qrOrder'
import type { StoolRest } from '@/game/staff/stoolTidy'
import type { Stuck } from '@/game/service/closing'
import type { GuestCatRun } from './guestCat'
import type { GuestFanRun } from './guestFan'
import { actsOn } from '@/shops/grill/guestbar/guestActs'
import type { WaterTap } from '@/game/service/waterCups'
import type { WaterRun } from '@/game/guests/waterErrand'
import type { Leaf } from '@/game/guests/fridgeHands'

/** a stool pulled out and pushed in (the bar's frame): where its customer stops behind it, how far it's pulled out, how far they push it back
 * getting up; how long pulling it out, stepping onto it, sliding in (or home) take, and when, getting up, they push it home before they go */
export const STOOL_STAND = 0.42, STOOL_OUT = 0.25, STOOL_LEAVE = 0.22
/** (item 858) a stool's seat's top (the bar's units, as the stools stand: tests/e2e/_stool858.mjs), and how near its middle a server's tray
 * (its middle, before them) comes before it's held up over it (the seat 0.166 round, the tray 0.1, a hair), eased up over STOOL_TRAY_EASE */
// (item 1085: lowered with the bar (bar.ts's GRILL_BAR_TOP 0.64 to 0.47): blender/stools.py's seat at 0.158, its cushion's top 0.268 as they
// stand; 0.438 it was)
export const STOOL_TOP = 0.268, STOOL_TRAY_NEAR = 0.29, STOOL_TRAY_EASE = 0.12
/**
 * Where each stool's seat and each place on the waiting bench are as they've been moved by hand (edit mode): a marker hung in each, where it
 * was laid out (the owner's, 2026-11-10: a seat goes with its chair; moved, its customer sat where it had been). A customer near their own
 * stool is moved by as much as it has been (all of it within 0.4 of it, none from 1.2: the way to it bends to it); one on the bench sits
 * where the bench is
 */
export const SEAT_MARKS = new Map<number, THREE.Object3D>()
export const SEAT_SHIFT = new THREE.Vector3()
export const BENCH_AT = Array.from({ length: BENCH_SEATS }, () => new THREE.Vector3())
export const STOOL_PULL_S = 0.25, STOOL_STEP_S = 0.3, STOOL_SLIDE_S = 0.4, STOOL_HOME_AT = 0.4
/** the way back from a place's stool toward the aisle (level); (item 1342) into `out` if given (a vector kept for it, for a caller every
 * frame), else into a new one */
export const backOf = (st: { stool: THREE.Vector3; aisle: THREE.Vector3 }, out = new THREE.Vector3()) => out.copy(st.aisle).sub(st.stool).setY(0).normalize()
/** (item 1342) a stool's way back, worked out in this for each stool every frame (Stools), read off at once */
const STOOL_BACK = new THREE.Vector3()
export type Shown = { /** (item 1721's tail) how long they've waited to get on their stool, and off it, for the owner stood by it */ stoolWait?: number; stoolOffWait?: number; payK?: number; /** (item 1725) said the fridges are empty, the once */ saidDry?: boolean;
  /** (item 1409) how long their payment lasts, in its own time (game/money/invoice's paySpan); whether they've stepped up and it's settled, and whether
   * their invoice is printed (till/paying's stepUp) */
  paySpan?: number; payOn?: boolean; payPaper?: boolean
  /** (item 1403) on their last steps up to the till: the phone ringing then waits for them, not they for it */
  goesUp?: boolean
  id: number; seat: number; phase: 'enter' | 'sit' | 'leave' | 'wcGo' | 'wcIn' | 'wcWash' | 'wcBack'; t: number
  /** (item 2022) stood in line outside, whoever's before them at the door yet: how far along their way in (game/guests/doorLine) */
  line?: number
  /** (item 1853) what their figure was last told of what they're doing (game/guests/figureTold) */
  told?: string
  /** (in a toilet) sat on it just now; whether they switched its light on going in (and so put it out after, if they're the last); their
   * way out from it to the washstand once they're up (and how far along it, in seconds walked) */
  wcSit?: boolean; wcLit?: boolean; wcOut?: { path: THREE.Vector3[]; len: number; t: number }
  /** past the toilet's door on the way in (its light's switch on the post between the two doors, outside: item 203) */
  wcPast?: boolean
  /** done eating, a tissue to their mouth a moment before they get up (the owner's): since when */
  wipeAt?: number
  /** (item 1979) their mouth wiped, something for the owner held out to him over the bar (guestbar/parcelGift) */
  gave?: boolean
  /** (item 1957) their phone out, or about to be, at their place (guestbar/qrScan): for what they'd like, off the card there; for what they've had, paid on it */
  qr?: QrAct
  /** (item 1966) the first of their food's come: their phone, in their hand till then, put away for it (or not) */
  fed?: boolean
  /** (item 1964) a menu asked for, on its way to them or before them, what they'd like to be called out over it (guestbar/barMenus) */
  menu?: boolean
  /** (item 1565) minded to get up (for the fridge, the toilet, or away in a huff) and waiting for their chopsticks to be laid down on the rest
   * first: up with them in hand, the pair had gone back onto the rest at once as they stood */
  upFor?: 'fridge' | 'wc' | 'leave' | 'water' | 'call'
  /** (item 1717) been for their cup of water at the dispenser (once a visit) */
  watered?: boolean
  /** (item 1777) found the dispenser dry when its bottle had been changed so many times (WATER_JUG.swaps): not up for water again till it's
   * been changed */
  dryAt?: number
  /** (item 1792) found the paper cups' tube empty when it had been fed so many times (PAPER_CUPS.feeds): not up for water again till it's
   * been fed */
  noCupAt?: number
  /** (item 1792) at the dispenser, the hand that takes the cup (their right) put out to the tube's foot, the taps or the bin's mouth: how far
   * (0..1) and where to (the world's) */
  cupK?: number; cupAt?: THREE.Vector3; cupOff?: THREE.Vector3
  /** their drink, sipped now and then as they sit (the bar's clock): when this sip began (none under way: undefined), when the next is
   * due; how much of it's gone (0 to 1) */
  sipAt?: number; sipNext?: number; drunk?: number
  /** (item 1947) this sip's gone down: what's left of their drink's told already */
  sipHad?: boolean
  /** (item 1947) opening the bottle they came back with (guestbar/uncapping): begun at (the bar's clock; none, shut still, or a drink with nothing to open), over, heard; stood back
   * at its place after, for a toast; or the first sip taken up straight from before them */
  capAt?: number; capDone?: boolean; capHeard?: boolean; capBack?: boolean; capFront?: boolean
  /** (item 1529) this sip a toast with the one they came with (paused for it as the drink's up: game/guests/motionCues), toasted already this
   * visit, its word said; when they began a stretch before getting up, done eating (-1: they don't) */
  toast?: boolean; toasted?: boolean; toastSaid?: boolean; stretchAt?: number
  /** (item 2027) which of Ebisu's blessings they've lifted their drinks to each other again for (when it came, shopState's BLESS.at) */
  cheeredAt?: number
  /** (a mouthful of their miso soup under way since (the bar's clock), and when the next is due (item 345)) */
  soupSipAt?: number; soupNext?: number
  /** (item 1870) what they do with the shared soy, seven spice and wasabi this meal, in turn (undefined not thought of yet), how many of them they have; since when
   * they've been eating a dish from the stove, for it; (item 1967) when too much wasabi goes up their nose (the bar's clock) */
  dashes?: Dash[]; dashN?: number; sideAt?: number; hotAt?: number
  /** how many drinks they've had from the fridge (item 210: another when one's drunk, up to DRINKS_MAX) */
  drinks?: number
  /** (item 1178) the empties of those before the one they have now (brought back to the crate by the fridges): cleared with their plate, and
   * into the bins with it, each by what it is */
  empties?: DrinkId[]
  /** at their stool: seconds into pulling it out and stepping up onto it (coming in), into sliding in with it (sat) */
  pullT?: number; slideT?: number; pulledSound?: boolean
  /** (item 1693) where their stool was as they began to pull it out (left by the last one there), and how they leave it as they go
   * (game/staff/stoolTidy's leftAs: null, put all the way away) */
  pullFrom?: StoolRest; leftAs?: StoolRest | null
  /** called to their stool off the genkan's bench: where they sat, and their way in from there */
  from?: THREE.Vector3
  fromWay?: { path: THREE.Vector3[]; len: number }
  /** their shoes in a cubby of the cupboard; welcomed in */
  shoesIn?: boolean; welcomed?: boolean; /** (item 2045) a bow back to it still to come, once they're done at the door */ bows?: boolean
  /** (item 2026) at the front door, coming in or going out (guestbar/guestDoor's frontStep) */
  front?: AtFront
  /** (leaving) how long they've stood in the queue for the till, or for the genkan's step; what's been said on the way out (getting up,
   * paying, thanks) */
  hold?: number; said?: number
  /** (item 1526) when what was last said at the till for them is out and heard (ms): the next line waits for it (game/money/payTalk) */
  talkFree?: number
  /** (item 1842) the speed the talk at the till goes by for them (game/money/payTalk's talkSpeed) */
  talkSpeed?: number
  /** (item 1526) their food come, when their hands go together for it (ms, the shop's clock: game/guests/pairTalk's saysItadaki); -1 they
   * don't; unset, not yet come */
  gassho?: number
  /** (item 1526) when their food was first seen come (ms, the shop's clock), and whether their 開動了 has been said */
  fedAt?: number; gasshoSaid?: boolean
  /** (coming in) how long they've waited for the genkan's step, someone else on it (item 414) */
  stepHold?: number
  /** (item 1431) held where they are this frame, in line or at the door: the next one's time goes into those (game/guests/genkanStep's holdOn) */
  held?: boolean
  /** (item 1495) held the frame before: stood waiting where they are, not on their way (game/guests/tillQueue) */
  stood?: boolean
  /** (item 1406) how long of that for their own place, still being cleared */
  seatHold?: number
  /** (item 1842) closing up, how long they've got nowhere, and whether they're let by whatever holds them (game/service/closing's stuckStep) */
  stuck?: Stuck
  /** (item 1462) how long they've let others through the sliding door first, stopped before it; the way over to their cubby and back (shoeStep); whether they're
   * at it this frame, its door in their hand (busy there: the others step round them; the crowd's pass reads it and puts it back) */
  doorWait?: number; shoeWay?: THREE.Vector3[]; shoeKeep?: boolean
  /** (item 1496) their walk over to their cubby and back, worked out as they come to the step (shoeStep), coming in or going out; turned this frame by
   * it, eased in their own time: shown as it's set (GuestBar3D's facings), not turned toward a frame at a time (at most 6 rad a second of the
   * world's: a half turn on the spot took a second of theirs at x2, and they walked off still turned to the cupboard, their head in its flowers) */
  shoeTrip?: ShoeTrip; faceOwn?: boolean
  /** (item 1495) going out, in off the bench (no trip of their own yet): their time at the step told by the last trip to their cubby (shoesOutS),
   * at their pace, and the trip it was told by */
  shoeGuess?: { way: ShoeWay; total: number }
  /** (item 1501) going out, where along their way they stop to take their shoes out of their cubby, settled as they set off: after the till, on
   * their way to the door (their cubby nearer the door than the step: game/guests/shoesOut); 0 at the genkan's step as before */
  shoesLate?: number
  /** (item 1953) how much nearer the counter than a grown-up they are up on the step before the till just now (game/world/payStep's payNearer) */
  payNear?: number
  /** how far along their way they'd come last frame, and whether they've stood still since (a pause: shoes, paying, getting up) */
  lastD?: number; still?: boolean
  /** (off to the toilet, or to the fridge for a drink) where, and the way there from their stool; told to go home
   * meanwhile, they do once they're back */
  // (item 1293: `treat`, a child's for a drink on the house, to calm them)
  // (item 1717: for a cup of water, the tap it's filled at; item 1792: what's known of it beat by beat (game/guests/waterErrand: whether a
  // cup came out of the tube, whether the taps were dry, whether it's taken back to their seat), where they stand to the tube, the taps and
  // the bin and what they face at each (the bar's frame, worked out as they come to it), and the beat they're at, told to their figure)
  // (item 1951: or their phone gone in their pocket, taken over by the wall (./callTrip))
  wc?: { who: 'm' | 'f' | 'drink' | 'water' | 'call'; path: THREE.Vector3[]; len: number; door?: DoorWalk | null; unit?: number; pick?: DrinkId; treat?: boolean; tap?: WaterTap
    run?: WaterRun; spots?: WaterSpots; beat?: string
    /** (item 1931) at the drinks fridge: the leaf of its doors what they're after is behind (game/guests/fridgeHands), the very one their hand goes in to (its shelf, its
     * place along it, that from the middle; null: nothing left there for them), and whether they've had it; where they were as they got there and how they faced; and,
     * on their way to it or from it, how far they've to go to it or come from it */
    leaf?: Leaf; to?: { r: number; k: number; id: DrinkId; x: number } | null; got?: boolean; from?: THREE.Vector3; yaw0?: number; left?: number; turn?: boolean; stayed?: number
    /** (item 1991) at the drinks fridge, jumping for one over their reach: how high (their own measure), how long up to the top of it (s; 0, no need) */
    up?: number; rise?: number }
  /** what they've fetched from the fridge, stood by their plate */
  drink?: DrinkId
  leaving?: boolean
  /** (item 1965) `leaving`, and not in a huff: done while off their stool; and sat on it again for what's theirs there yet before they go (game/guests/qrOrder's sitsAgain) */
  doneAway?: boolean
  again?: boolean
  /** (item 1965) going, with nothing to pay at the till: straight out the way they came in, not by it; settled as they set off */
  straight?: boolean
  /** what they've ordered, for their bill at the till on the way out */
  items?: number
  /** how much of them shows (fading out as they go out of the door) */
  fade?: number
  /** going out of the door: how long (s) they've been fading */
  fadeT?: number
  /** (item 1686) how much of them the earth round the shop shows, the frame before (groundShow, item 1585): a typhoon's gust takes an umbrella only once it's 1 */
  ground?: number
  /** (item 623, part three) what they came in with against the rain (decided as they're put in, by the weather then), its colours; their
   * umbrella's place in the stand by the shoe cupboard (-1 none yet) and whether it stands there; their raincoat off (folded, with them);
   * going out, how long they've been out past the door with it (s) and whether it's raining as they take it out; what their figure's told of
   * it each frame */
  gear?: 'umbrella' | 'coat' | null; umbC?: number; coatC?: number; umbSlot?: number; umbIn?: boolean; coatOff?: boolean
  /** (item 1688) their raincoat's hook on the rack by the door, kept for them as they come up to it (-1: none free, so it's folded and carried
   * in as before); whether it hangs there now; how far they are into their moment putting it on there going (s) */
  coatHook?: number; coatHung?: boolean; hookLeave?: boolean; coatSaid?: number
  outT?: number; outWet?: boolean; gearAt?: GearAt
  /** (item 700) going out, whether they'll take their umbrella out of the stand at the stop just in from the door: fixed as they set off */
  umbLeave?: boolean
  /** (item 1764) going out into the rain with nothing of theirs over them (come in dry): a folding one out of their bag on the step, and how
   * long since they stopped out there with it (s), its colour (rainGear's foldOf, kept as it comes out). Fixed as they come to the stop under
   * the eave (`eaveS`: how long they stand there opening theirs, this one or the stand's, 0 none), or out past it if the rain comes on after
   * (`late`: stood where it caught them till theirs is open, game/guests/eaveRain's rainCatch) */
  foldOut?: boolean; foldT?: number; foldC?: number; eaveS?: number; late?: boolean
  /** (item 1764) coming in: set out dry, rained on on the way up, a folding one out of their bag as they walk: how long since (s), and its
   * opening heard */
  foldIn?: number; foldSaid?: boolean
  /** (item 1929) come through the rain with nothing over them (game/guests/soak's comesBare); how wet they are (0 dry .. 1 wet through); whether they've said
   * so at the door; going, whether the shop's umbrella's been offered them; or, that lent already, how far along their way out they began to run */
  bare?: boolean; soak?: number; soakSaid?: boolean; lentSaid?: boolean; dashAt?: number
  /** (item 623) going out, whether they'll put their raincoat on at the step: fixed as they set off */
  coatLeave?: boolean
  /** (item 623) the last of their door moment's sounds played (closed, shaken; taken out, opened), so each plays once */
  umbSaid?: number
  /** (item 1686) a typhoon's gust catching their umbrella out in the street: how far into it (s), whether they furl it after; null: it
   * didn't (once a walk in, decided the first time a gust's hard enough while they're out there) */
  blow?: { t: number; furl: boolean; said: number } | null
  /** in the house's slippers (inside, past the genkan's step), or their own shoes */
  slippers?: boolean
  /** (item 1463) bent forward from their feet the way they face (radians: their figure's stoop), at the shoe cupboard; how far through it
   * (shoeStep's `f`) they let go of their cubby's door, it shut */
  stoop?: number; shoeLet?: number
  /** (item 1744) over to a cat out on the street on their way in or out (guestbar/guestCat): walking off their way to beside it, crouched
   * stroking it, back to where they left their way (their walk's time held meanwhile); which way they've had their draw for it on (once
   * each way); their right hand's reach to it (0..1) and where it is (the world's) */
  cat?: GuestCatRun; catRolled?: 'enter' | 'leave'; petK?: number; petHand?: THREE.Vector3
  /** (item 1884) over to the wall fan's pull switch on their way in (guestbar/guestFan), their walk's time held meanwhile as for a cat (petK, petHand their
   * hand's reach to its cord) */
  fan?: GuestFanRun }
/** (item 1792) where a customer up for water stands to the paper cups' tube, the dispenser's taps and the cups' bin, and what they face: the
 * tube's foot (`lip`), the taps (`face`), the bin's mouth (the bar's frame) */
export type WaterSpots = { tube: THREE.Vector3; taps: THREE.Vector3; tapTurn: THREE.Vector3; bin: THREE.Vector3; face: THREE.Vector3; tubeTurn: THREE.Vector3; binTurn: THREE.Vector3 }
/** how long they stand at the genkan's step changing their shoes */
// (item 1106: 1.2 while they stood at the step and the door swung open by itself; now they go to it, open it, shut it and come back)
export const SHOES_S = 2.6
/** (item 1106) how far out from a cubby's door's handle one stands to open it (the world's units: an arm's reach and a little) */
// (0.55 at first: the right hand 0.52 to 0.62 from its shoulder at the handle, near the most it reaches (FolkFigure's ARM_MOST 0.66))
// (item 1463: only till where they stand is worked out (shoeStands: their figure not drawn yet), stood up straight there)
const SHOE_STAND_OUT = 0.42
/** (item 1106) the beats of it, of SHOES_S: over to the cubby; the hand out to its handle; the door pulled open with it; the shoes put in (or
 * taken out), bowed to it; the door pushed shut; the hand back and back to the step */
// (item 1463: pushed shut as they stand up from it (0.82 before), and let go once it's shut, before they step back to the way on (`leave`): it was
// pushed shut as they set off back and swung to 0.12 of this later (its 3.2 a second; 0.05 more, 0.1 at double speed, for its 120 ms held open
// after the hand's off it), and they walked back through it, 0.15 in it; let go as it swung, the hand went back through it. Their stand is beside
// its free edge, further from the step for most (0.85 at the furthest, 0.67 before): a little longer over and back (0.2 and 0.18 of it, 0.18
// and 0.13 before), the quickest of it no quicker than before's (back from the furthest, 0.85 in 0.18; before, 0.67 in 0.13), over to the
// furthest a seventh quicker than over before)
const SHOE_BEATS = { over: 0.2, reach: 0.28, open: 0.4, put: 0.66, shut: 0.66, leave: 0.82, back: 1 }
/** (item 1463) how long a hand takes back from its cubby's door, of SHOES_S */
const SHOE_LET_GO = 0.06
/** (item 410) how long one coming stands on the step at the sliding door while it's slid open (game/slideDoor: it's wanted open DOOR_SEEN_S
 * after they show out there, and open in DOOR_OPEN_S; a beat more); one going, just in from it as they slide it */
export const DOOR_WAIT_S = 0.9, DOOR_SLIDE_S = 0.35
/** (item 832) the beat at the door for one who's walked up to it from the street: it's been sliding open as they came
 * (game/slideDoor), so they stop only a moment and step in */
export const DOOR_STEP_IN_S = 0.35
/** (their shoes go into the cupboard now: none left out on the genkan's stones) */
export const NO_SHOES: { at: THREE.Vector3; turn: number; colour: string }[] = []
/** the money a customer's just paid, over their head: rising a hand's width and fading in 1.6 s, following them */
// (item 1957: and what's just been ordered by phone (`paper`), said by nobody)
export function PayFloat({ text, paper = false, follow, done }: { text: string; paper?: boolean; follow: () => THREE.Object3D | undefined; done: () => void }) {
  const g = useRef<THREE.Group>(null)
  const t = useRef(0)
  const at = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const o = g.current, who = follow()
    t.current += tick(dt)
    if (t.current > 1.6) { done(); return }
    if (!o || !who || !o.parent) return
    o.position.copy(o.parent.worldToLocal(who.getWorldPosition(at))).add(new THREE.Vector3(0, 0.62 + t.current * 0.12, 0))
  })
  return (
    <group ref={g}>
      <Html center zIndexRange={LABEL_Z} style={LABEL_STYLE}><span className={paper ? 'pay-float is-paper' : 'pay-float'}>{text}</span></Html>
    </group>
  )
}
/** how long they stand at the till paying: the bill rung up, the drawer out and in, the change given */
export const PAY_S = 5.6
/** (item 838) at closing, hurried out (SHOP.hurry), how much of PAY_S paying takes */
export const PAY_HURRY = 0.5
/** how far back the next one waits while someone's paying */
export const QUEUE_GAP = 0.6
/** the genkan's step, one at a time changing their shoes, the next a body's length (QUEUE_GAP) back till they've stepped on (item 414:
 * game/genkanStep) */
export const STEP_TURN = newStepTurn()
/** what one paying at the till is rung up for, a line a dish and then their drink (item 182: at the menu's prices, as App's books have it;
 * the old flat price only for one whose bill isn't known; item 195: as their bill stands, less what was given back for what they didn't
 * get, and the drink on it) */
export function billFor(x: { id: number; items?: number; drink?: DrinkId }) {
  const n = Math.max(1, x.items ?? 2), owed = GUEST_BILLS.of(x.id)
  const each = owed ? dishLines(owed.paid, n) : Array.from({ length: n }, () => billOf(1))
  const drink = owed ? owed.drink ?? 0 : x.drink ? (DRINKS.find((d) => d.id === x.drink)?.price ?? billOf(1, x.drink) - billOf(1)) : 0
  // (and a line each side: the miso soup or the sake with their dishes, item 203)
  const sides = owed?.side?.map((q) => q.price) ?? []
  const parts = drink ? [...each, ...sides, drink] : [...each, ...sides]
  return { parts, items: each.length, bill: parts.reduce((a, b) => a + b, 0) }
}
/** a server's errands, for which their tray's put down (item 249): sweeping up and wiping the floor, the till, the takeaway's bag, the skewers,
 * washing up and their hands at the sink. The rest (fetching what's plated, carrying it, setting it down, clearing, the dried plates, the sake)
 * is carried on it, and at their place they hold it */
export const TRAY_ERRANDS = new Set(['tidyGo', 'tidy', 'washGo', 'wash', 'handGo', 'handwash', 'toBox', 'boxTake', 'toTill', 'hand', 'toStand', 'standPut', 'skTrayGo', 'skTake',
  'skSinkGo', 'skWash', 'skHolderGo', 'skPut', 'tillGo', 'tillAt', 'sweepGo', 'sweepLook', 'sweep', 'wipeFloor', 'prepGo', 'prepWipe', 'prepPass', 'prepLay', 'closeGo', 'closeTake',
  // (item 1693: both hands on a stool, putting it away)
  'stoolGo', 'stoolPush',
  // (item 2023: over to a customer kept waiting, both hands together before them as they bow)
  'sorryGo', 'sorryAt',
  // (item 1304: to the sweeping things in the stock room and back with them)
  'kitGo', 'kitWait', 'kitIn', 'kitTake', 'kitHold', 'kitDump', 'kitPut',
  // (item 1820: and with the mop: stood back in its bucket, their tray was in their hands at once, 17 cm in the cartons as they turned to go, and their
  // left hand held out under it all the while they'd the mop in the right)
  'mopTo', 'mopTake', 'mopGo', 'mop', 'mopTidyGo', 'mopTidy', 'wring', 'mopPut',
  // (item 1407: with the floor's cloth; and their own for the bar washed at the sink, hung up on the stock room's hooks, a dry one taken)
  'kitCloth', 'kitHang', 'clothSinkGo', 'clothWash', 'clothGo', 'clothWait', 'clothIn', 'clothHook',
  // (item 2029: a part-timer off on the stock keeper's round; to what's by the front door, and carrying it in)
  'stockGo', 'stockWait', 'lent', 'boxGo', 'boxOut',
  // (items 1299, 1303: to a drink lying on the floor, taken up, carried to its fridge in the right hand and put back; or, no room in either
  // fridge, into the stock room with it, item 1299)
  'strayGo', 'strayUp', 'strayCarry', 'strayPull', 'strayPut', 'strayOff', 'strayStowGo', 'strayStowWait', 'strayStowIn', 'strayStow',
  // (item 1346: on to another near by, taken up in the left, passed over to the right)
  'strayGo2', 'strayUp2', 'strayPass',
  // (item 1877: to a paper cup lying there, up in the right hand, to the water dispenser with it)
  'cupGo', 'cupUp', 'cupCarry', 'cupPut',
  // (item 1964: a menu off the pile on the till to a customer's place in both hands, and back onto it from the drawers)
  'menuGo', 'menuUp', 'menuTo', 'menuLay', 'menuFor', 'menuGet', 'menuBack', 'menuDown',
  // (item 1300: to the fridge for a drink of their own, drunk, the empty to the bins by the sink)
  'sipGo', 'sipIn', 'sipTake', 'sipStep', 'sipOpen', 'sipDrink', 'sipBinGo', 'sipBin'])
/** figures placed where they are at least once since they were put in the scene (till then hidden, item 242) */
export const placedOnce = new WeakSet<THREE.Object3D>()
/** a walk that stops a while at a point along it: how far along, at a time when it would have been `d` */
export const withPause = (d: number, at: number, hold: number) => (d < at ? d : d < at + hold ? at : d - hold)
/**
 * A customer's moment at the genkan's step (`f` 0..1 through it; outside it, nothing): turned to the shoe cupboard, a little bow; their
 * cubby (by their seat) opened a moment, their shoes put in it coming in (`entering`), taken out of it going
 */
// ---- (item 623, part three; the owner's 「進來的客人會穿雨衣或帶雨傘」) the rain's things: an umbrella closed and shaken out at the door and
// stood in the stand just inside it, taken out there going and opened out past the door; a raincoat taken off at the genkan's step and
// folded, carried to the stool and set down by it, put on again going. game/rainGear's rules and beats, scene/rainGear3D's shapes and
// materials. (Item 1688: the raincoat now taken off at the stop just in from the door, shaken out and hung on the rack over the stand
// (CoatRack), taken down and put on there going; folded and carried in as before only when the rack's three hooks are taken.)
/** where the stand stands (the doorway's frame, look-door's: x along the front, + toward the north wall, z out to the street): in the
 * genkan, in the corner between the shoe cupboard's door end and the front wall (item 700, the owner's 「傘架請放在鞋櫃旁」; it stood out on
 * the second stone step before the fixed leaf), clear of the north wall (x 0.498) by 1.3 cm, of the cupboard's end (z 0.089) by 4.7, of the
 * door's frame (z 0.338) by 5.4, its foot on the stones' highest (domed, -0.090 to -0.093 there) */
export const KASA_AT: [number, number, number] = [0.411, -0.0905, 0.21]
/** (item 1688) where the raincoat rack's board's back is (the same frame: on the north wall, over the umbrella stand, its pegs out into the
 * genkan): its hooks high enough the coats' hems hang clear over the umbrellas' handles in the stand, as low as a guest reaches up to */
export const COAT_RACK_AT: [number, number, number] = [0.497, 0.74, 0.225]
/** the stand's places (its own frame, its foot's middle): six round the jar's inside leant out a little, three nearer its middle leant less,
 * their points on its floor (item 700: in the corner, walls on two sides and the way in on the third, none leant against its outside as on
 * the step: a full stand's handles spread over its mouth, as one's are): each its rod's and its furled canopy's placing, and where its grip
 * is (the hand's place putting it in or taking it out) */
const SLOT = (() => {
  const Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), furl = canopyScale(0, new THREE.Vector3())
  const rod: THREE.Matrix4[] = [], canopy: THREE.Matrix4[] = [], grip: THREE.Vector3[] = []
  const add = (point: THREE.Vector3, up: THREE.Vector3, twist: number) => {
    // (the rod's +y runs from the grip down to the point: its grip TIP_END up the umbrella from its point)
    const g = point.clone().addScaledVector(up, TIP_END)
    const q = new THREE.Quaternion().setFromUnitVectors(Y, up.clone().negate()).multiply(new THREE.Quaternion().setFromAxisAngle(Y, twist))
    rod.push(new THREE.Matrix4().compose(g, q, ONE))
    canopy.push(new THREE.Matrix4().compose(g.clone().addScaledVector(up, -ROD_TIP), q, furl))
    grip.push(g)
  }
  // (round the inside: at the rim 0.048 out, within its 0.066; their furled canopies, 0.02 across, clear of each other above it)
  for (let k = 0; k < 6; k++) {
    const a = 0.3 + (2 * Math.PI * k) / 6, lean = 0.11
    add(new THREE.Vector3(0.024 * Math.cos(a), KASA_FLOOR, 0.024 * Math.sin(a)), new THREE.Vector3(Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)), a + Math.PI)
  }
  // (and nearer the middle, between the ring's: the last to be filled)
  for (let k = 0; k < 3; k++) {
    const a = 0.3 + Math.PI / 6 + (2 * Math.PI * k) / 3, lean = 0.04
    add(new THREE.Vector3(0.008 * Math.cos(a), KASA_FLOOR, 0.008 * Math.sin(a)), new THREE.Vector3(Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)), a + 1.2)
  }
  return { rod, canopy, grip }
})()
/** what's in the stand (each place's umbrella's colour, -1 none: the customers' own, worked out again each frame from those in), its own
 * frame in the world (the stand's, each frame), and how many times what's in it has changed */
export const UMB_STAND = { colours: new Int8Array(UMB_SLOTS).fill(-1), now: new Int8Array(UMB_SLOTS), ver: 0, frame: new THREE.Matrix4(), ready: false }
/** a place's grip in the world (the stand drawn: its frame known) */
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __umbStand: UMB_STAND })
export const standGrip = (slot: number, out: THREE.Vector3) => out.copy(SLOT.grip[Math.max(0, Math.min(UMB_SLOTS - 1, slot))]).applyMatrix4(UMB_STAND.frame)
/** (item 1929) the shop's own clear umbrella, lent to whoever came with none: stood in the stand's last place while it rains (`gone`: when the last one went, on
 * the bar's clock (s); another's back in its place LOAN_BACK_S after) */
export const LOAN = { slot: UMB_SLOTS - 1, gone: -Infinity }
export const loanIn = (now: number) => loanStands(now, LOAN.gone)
/** what a customer brings in against the rain, as they're put in (none for one called off the bench: they came in before) */
export function gearFor(id: number): Pick<Shown, 'gear' | 'umbC' | 'coatC' | 'umbSlot' | 'bare' | 'soak'> {
  // (item 1688: by their kind, the scooter's riders and those working out in it in raincoats; more of them on a typhoon's day)
  // (item 1707: and in a thunderstorm's downpour, as on a typhoon's)
  const c = getClock(), sky = weatherOf(businessDay(c.day, c.minute)).sky, typhoon = sky === 'typhoon' || sky === 'thunder'
  const g = gearOf(id, RAIN_NOW.k, folkSpec(id).briefcase, kindOf(id).kind, typhoon)
  // (item 1929, the owner's 「人沒撐傘會淋濕」: a few of those who'd have an umbrella have none, more of them as the rain's just come on: run in, wet)
  if (g === 'umbrella' && comesBare(id, kindOf(id).kind, weatherOf(businessDay(c.day, c.minute)), c.minute)) return { bare: true, soak: wetOnTheWay(RAIN_NOW.k) }
  return g ? { gear: g, umbC: umbrellaOf(id), coatC: coatOf(id, isChild(id)), umbSlot: -1 } : {}
}
/** a customer's rain things for their figure this frame, written over (made once each) */
export const gearAtOf = (s: Shown) => (s.gearAt ??= { umb: -1, pose: newUmbPose(), standAt: null, coat: -1, worn: false, coatPose: null, bundle: 0 })
export const COAT_POSE = new Map<number, ReturnType<typeof newCoatPose>>()
export const GEAR_P = new THREE.Vector3(), GEAR_Q = new THREE.Vector3()
/**
 * The umbrella stand in the genkan by the shoe cupboard (blender/kasatate.py's KasaStand, a Shigaraki jar in namako glaze, a sea bream on its front (item 1876)) and the umbrellas
 * stood in it: one set of instances for their furled canopies (each its own colour) and one for their rods, as many as stand there; all of it
 * there from the shop's load (the stand empty on a dry day, as shops leave theirs out), its programs warmed then; nothing of it casts a
 * shadow.
 */
export const KasaStand = memo(function KasaStand() {
  useStudio()
  const kasa = useKasa()
  const jar = useRef<THREE.Group>(null)
  const parts = useMemo(() => {
    const m = rainMats()
    const canopies = new THREE.InstancedMesh(kasa.canopy, m.standCanopy, UMB_SLOTS), rods = new THREE.InstancedMesh(kasa.rod, m.rod, UMB_SLOTS)
    const c = new THREE.Color('#ffffff')
    for (let i = 0; i < UMB_SLOTS; i++) { canopies.setColorAt(i, c); canopies.setMatrixAt(i, SLOT.canopy[i]); rods.setMatrixAt(i, SLOT.rod[i]) }
    canopies.count = 0; rods.count = 0
    for (const x of [canopies, rods]) { x.castShadow = false; x.frustumCulled = false }
    return { canopies, rods }
  }, [kasa])
  useEffect(() => () => { parts.canopies.dispose(); parts.rods.dispose() }, [parts])
  // (no ink line round the jar (item 720, the owner's 「不需要黑線」): its lip and the glaze's runs are its edge)
  const seen = useRef(-1)
  const col = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    const j = jar.current
    if (!j) return
    j.updateWorldMatrix(true, false)
    UMB_STAND.frame.copy(j.matrixWorld)
    UMB_STAND.ready = true
    if (seen.current === UMB_STAND.ver) return
    seen.current = UMB_STAND.ver
    // (the umbrellas in it, each at its place in its colour)
    let n = 0
    for (let i = 0; i < UMB_SLOTS; i++) {
      const c = UMB_STAND.colours[i]
      if (c < 0) continue
      parts.canopies.setMatrixAt(n, SLOT.canopy[i]); parts.rods.setMatrixAt(n, SLOT.rod[i])
      parts.canopies.setColorAt(n, standCanopyColour(c, col))
      n++
    }
    parts.canopies.count = n; parts.rods.count = n
    parts.canopies.instanceMatrix.needsUpdate = true; parts.rods.instanceMatrix.needsUpdate = true
    if (parts.canopies.instanceColor) parts.canopies.instanceColor.needsUpdate = true
  })
  return (
    <group ref={jar}>
      <mesh geometry={kasa.stand} material={kasa.glaze} />
      <primitive object={parts.canopies} />
      <primitive object={parts.rods} />
    </group>
  )
})
/** (item 1688) what hangs on the raincoat rack by the door (each hook's coat's colour, -1 none: worked out again each frame from those in),
 * its own frame in the world (each frame), and how many times what's on it has changed */
export const COAT_RACK = { colours: new Int8Array(HOOK_SLOTS).fill(-1), now: new Int8Array(HOOK_SLOTS), ver: 0, frame: new THREE.Matrix4(), ready: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __coatRack: COAT_RACK })
/** a hook's coat's loop in the world (the rack drawn: its frame known) */
export const hookGrip = (slot: number, out: THREE.Vector3) => {
  const h = HOOK_AT[Math.max(0, Math.min(HOOK_SLOTS - 1, slot))]
  return out.set(h[0], h[1], h[2]).applyMatrix4(COAT_RACK.frame)
}
const RACK_P = new THREE.Vector3(), RACK_S = new THREE.Vector3()
/** the rack's turn in the world (its frame known), for a coat in hand to hang as the rack's do as it goes onto its hook */
export const hookTurn = (out: THREE.Quaternion) => { COAT_RACK.frame.decompose(RACK_P, out, RACK_S); return out }
/** (item 1688) the shortest who reach the rack's hooks (folkSpec's size): a child (0.78) or a grandmother (0.93, 0.9) folds theirs and carries
 * it in, as before */
const HOOK_REACH = 0.95
/** the first hook free (none kept for anyone else), -1 if they're all taken or they can't reach them */
export function freeHook(shown: readonly Shown[], s: Shown) {
  if (folkSpec(s.id).size < HOOK_REACH) return -1
  for (let i = 0; i < HOOK_SLOTS; i++) if (!shown.some((o) => o !== s && o.coatHook === i)) return i
  return -1
}
/**
 * (Item 1688, the owner's 「然後可以有穿雨衣的客人，進門口前會在玄關脫掉。」) The raincoat rack out by the door under the eave (blender/
 * raincoat.py's CoatRack: a keyaki board, three black iron pegs, the middle one longer) and the coats hung on it, one set of instances in
 * each one's colour (the stand's canopies' material: no program of its own); there from the shop's load, empty on a dry day. Nothing of it
 * casts a shadow. A wet coat's taken off out here and hung up dripping, as an umbrella's closed and shaken out under the eave, not brought in.
 */
export const CoatRack = memo(function CoatRack() {
  const coats = useRaincoat()
  const rack = useRef<THREE.Group>(null)
  const hung = useMemo(() => {
    const im = new THREE.InstancedMesh(coats.hung, rainMats().standCanopy, HOOK_SLOTS)
    const c = new THREE.Color('#ffffff')
    for (let i = 0; i < HOOK_SLOTS; i++) im.setColorAt(i, c)
    im.count = 0
    im.castShadow = false
    im.frustumCulled = false
    return im
  }, [coats])
  useEffect(() => () => hung.dispose(), [hung])
  const seen = useRef(-1)
  const col = useMemo(() => new THREE.Color(), [])
  const m = useMemo(() => new THREE.Matrix4(), [])
  useFrame(() => {
    const r = rack.current
    if (!r) return
    r.updateWorldMatrix(true, false)
    COAT_RACK.frame.copy(r.matrixWorld)
    COAT_RACK.ready = true
    if (seen.current === COAT_RACK.ver) return
    seen.current = COAT_RACK.ver
    let n = 0
    for (let i = 0; i < HOOK_SLOTS; i++) {
      const c = COAT_RACK.colours[i]
      if (c < 0) continue
      const h = HOOK_AT[i]
      hung.setMatrixAt(n, m.makeTranslation(h[0], h[1], h[2]))
      hung.setColorAt(n, col.set(COAT_COLOURS[c].hex))
      n++
    }
    hung.count = n
    hung.instanceMatrix.needsUpdate = true
    if (hung.instanceColor) hung.instanceColor.needsUpdate = true
  })
  return (
    <group ref={rack}>
      <mesh geometry={coats.rack} material={rainMats().stand} />
      <primitive object={hung} />
    </group>
  )
})
/** the rain things' programs made as the shop loads (scene/Prewarm), and the raincoats' pictures sent to the card: never while it's open */
export function RainGearWarm() {
  const kasa = useKasa(), coats = useRaincoat()
  const gl = useThree((st) => st.gl)
  useEffect(() => {
    // (item 1688: and the raincoat in hand, the rack's coats' shape in a coat's material)
    const m = rainMats(), g = rainWarmGroup(kasa), coat = new THREE.Mesh(coats.hung, m.bundle[0])
    coat.castShadow = false
    g.add(coat)
    // (item 1764's review: and each as a figure has it while it fades in or out (rainGear3D's gearFadeCopy, dithered), on its own shape: these
    // copies are never let go, so the program stays made for every figure's own copy after)
    for (const [geo, mat] of [[kasa.canopy, m.canopy[0]], [kasa.rod, m.rod], [kasa.bundle, m.bundle[0]], [coats.hung, m.bundle[0]]] as const) {
      const x = new THREE.Mesh(geo, gearFadeCopy(mat))
      x.castShadow = false
      g.add(x)
    }
    warmLater(g)
    for (const t of coatPictures() ?? []) gl.initTexture(t)
  }, [kasa, coats, gl])
  return null
}

const SHOE_V = new THREE.Vector3(), SHOE_W = new THREE.Vector3(), SHOE_U = new THREE.Vector3(), SHOE_O = new THREE.Vector3()
/** (item 1502) turning away from their cubby, how far clear of its doors a hand swung round past them is let be (the world's), and the most they
 * step back from them for it (the frame they're moved in) */
const SHOE_CLEAR = 0.005, SHOE_OUT_MOST = 0.08
/** (item 1462) how far over to their cubby one is (0..1) to be at it, busy there */
const SHOE_AT = 0.75
const ease01 = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** (item 1496) the quickest anyone was drawn over to their cubby before, a unit of the way there: over SHOE_BEATS.over of SHOES_S, eased (half as
 * quick again as its mean at its middle); walked there and back, no quicker */
const SLID_MOST = 1.5 / (SHOE_BEATS.over * SHOES_S)
/** (item 1496) the beat they set off back on: once their hand's back off its door (let go at the latest at SHOE_BEATS.leave, as before; then
 * drawn back over SHOE_LET_GO) */
const SHOE_OFF = SHOE_BEATS.leave + SHOE_LET_GO
/** (item 1496) how long they're at their cubby's door (s), stopped and turned to it till they set off back: as it was, and their hand back off
 * it (turned away from it as it came back, at double speed (the door swings shut in the world's time, let go only as they set off), it swept
 * through the cubby and its door) */
const SHOE_DOOR_S = (SHOE_OFF - SHOE_BEATS.over) * SHOES_S
/** (item 1495) each cubby's last trip over to it and back from the step, coming in and going out: kept as shoeStep works one out (shoesOutS)
 * (module state: the cupboard's where it is all day) */
const SHOE_WAYS: ShoeWays = new Map()
/** (item 1496) one's walk over to their cubby and back (game/guests/shoeWalk), worked out as they come to the step, coming in or going out; how they
 * were facing then; which way round each of its four turns went then (half round, either way's as short: a frame's wobble mustn't swing them
 * round the other way); how far into it they were drawn last (s) */
export type ShoeTrip = { entering: boolean; walk: ShoeWalk; yaw0: number; spin: [number, number, number, number]; at: number }
/** (item 1496) how long one stands at the genkan's step changing their shoes (s): over to their cubby and back as they walk it, once they're at it
 * (shoeStep); SHOES_S till then */
export const shoesS = (s: Shown, entering: boolean) => (s.shoeTrip?.entering === entering ? s.shoeTrip.walk.total : SHOES_S)
/** (item 1495) how long one going out will stand at the step changing their shoes (s), told before they're at it as well: the trip over to their
 * cubby and back they made coming in (the same cubby from the same step, within a frame or two of it going out); in off the bench, none (their
 * shoes in their cubby at the bench): the last trip to their cubby, going out or else coming in, at their pace (SHOE_WAYS); nobody's yet,
 * SHOES_S. SHOES_S had them a second and more short of it since item 1496, the first in line for the till down for theirs that late and the
 * till stood empty meanwhile */
export function shoesOutS(s: Shown, pace: number) {
  if (s.shoeTrip) return s.shoeTrip.walk.total
  const w = shoeWayOut(SHOE_WAYS, s.seat % SHOE_CUBBIES)
  if (!w) return SHOES_S
  if (s.shoeGuess?.way !== w) s.shoeGuess = { way: w, total: shoeWayS(w, pace, SLID_MOST, SHOE_DOOR_S, pace / SPEED) }
  return s.shoeGuess.total
}
/** (item 1501) where one stands to their cubby, as shoeStep has them stand (written into `out`, in their group's parent's frame, at their height);
 * false: the cupboard's not up yet */
export function shoeStandFor(s: Shown, g: THREE.Object3D, out: THREE.Vector3) {
  const cell = s.seat % SHOE_CUBBIES, handle = SHOE_CELLS.handle[cell]
  if (!SHOE_CELLS.ready || !g.parent || !handle) return false
  if (shoeStandAt(g, cell, out.copy(g.position)) === null) g.parent.worldToLocal(out.copy(handle).addScaledVector(SHOE_CELLS.out, SHOE_STAND_OUT)).setY(g.position.y)
  return true
}
/** (item 1106) at the genkan's step, their shoes changed: over to their cubby, its door opened, their shoes put in (or taken out), the door shut,
 * and back to the step; `t` seconds into it (item 1496: walked at their `pace`, turned to the way they go, and at the step at the end turned to
 * their way on, `on`; it was a share of SHOES_S) */
export function shoeStep(s: Shown, g: THREE.Object3D | undefined, t: number, entering: boolean, pace: number, on: number) {
  if (!g) return
  const ga = gearAtOf(s)
  if (t < 0 || t > shoesS(s, entering)) {
    s.stoop = 0
    if (ga.shoe) { ga.shoe.k = 0; if (ga.shoe.face) ga.shoe.face.on = false }
    if (import.meta.env?.DEV) { g.userData.stoop = 0; g.userData.shoeF = undefined; g.userData.shoeB = undefined }
    return
  }
  const cell = s.seat % SHOE_CUBBIES
  const B = SHOE_BEATS, handle = SHOE_CELLS.handle[cell]
  // (where they are in its beats: a share of SHOES_S, or (item 1496) from when they've come to their cubby, at the pace it was: its door's as it was)
  let f = t / shoesS(s, entering)
  // (item 1106, the owner's 「我有發現鞋櫃門先開客人才走進來，應該要客人進來，然後去拉門」: the door swung open as they came to the step and they
  // turned to the cupboard from there; now over to their own cubby first, stood before its door, the right hand out to its handle, the door
  // pulled open with it, shoes in (or out) bowing to it, pushed shut, and back to the step)
  if (SHOE_CELLS.ready && g.parent && handle) {
    // (where they stand, level with where they were)
    // (item 1463: where they're clear of the cupboard, the door's swing and its flowers, bowed to it the way they face (shoeStands): straight
    // out from its handle (as still till it's worked out, their figure not drawn yet) their heads went into the cupboard's top or the plum on
    // it, and the door swung through them; now beside the door on its free edge's side, turned to its handle)
    const p = g.parent, here = SHOE_W.copy(g.position)
    const deep = shoeStandAt(g, cell, SHOE_V.copy(here))
    const stand = deep === null ? p.worldToLocal(SHOE_V.copy(handle).addScaledVector(SHOE_CELLS.out, SHOE_STAND_OUT)).setY(here.y) : SHOE_V
    const at = p.worldToLocal(SHOE_U.copy(handle))
    // (item 1496, the window that took over item 1463's 「走過去、走回來那兩段沒動，仍是整個人滑過去」: drawn over to it and back stood still, their
    // feet not going (nothing on their way moved on), turned to its handle as they went (coming in, their cubby's behind them at the step: over
    // backwards, back sideways), and come to it with the walk's lean on them as they bowed (the plum's flowers in one's head); now walked: round
    // to it on the spot, set off as they're most of the way round, at their pace (no quicker than they were drawn), stopped before it, and only
    // then turned to its handle; back the same, and round to their way on at the step (going out, a U-turn) as they stop. The ways they face:
    // to their stand from the step, to its handle stood there, back to the step, and on)
    const len = Math.hypot(stand.x - here.x, stand.z - here.z)
    const atYaw = Math.atan2(at.x - stand.x, at.z - stand.z), goYaw = len > 1e-3 ? Math.atan2(stand.x - here.x, stand.z - here.z) : atYaw
    // (item 1502: turning away from it to go back, a half step back from its doors as they turn, as far out as a hand coming round past them is
    // clear of them (`outBy`, along `SHOE_O` the way out of them here): stood as near its handle as they are (item 1463), the hand on its side
    // came round into its cubbies as they turned on the spot (item 1496), and kept off them instead (FolkFigure) it stayed by them behind their
    // back while they turned; walked back to the step from there, faced the way they go: shoeHands' backFace, their way on if that's back into
    // its doors (going out, item 1501's stop for their shoes on their way to the door just out from their stand by the door))
    p.worldToLocal(SHOE_O.copy(handle).add(SHOE_CELLS.out)).sub(at)
    const per = SHOE_O.length()
    SHOE_O.divideScalar(per || 1)
    const outBy = stepBack((stand.x - at.x) * SHOE_O.x + (stand.z - at.z) * SHOE_O.z, FOLK_HAND_SWEEP * (figScale(g) ?? 1), SHOE_CLEAR * per, SHOE_OUT_MOST)
    const backYaw = len > 1e-3 ? backFace(stand.x, stand.z, here.x, here.z, SHOE_O.x, SHOE_O.z, outBy, on) : on
    let trip = s.shoeTrip?.entering === entering ? s.shoeTrip : undefined
    if (!trip) {
      const yaw0 = g.rotation.y, cab = Math.atan2(at.x - here.x, at.z - here.z)
      const a = offCab(yaw0, turnOf(yaw0, goYaw), cab), b = turnOf(goYaw, atYaw), c = turnOf(atYaw, backYaw), d = offCab(backYaw, turnOf(backYaw, on), cab)
      trip = s.shoeTrip = { entering, yaw0, spin: [spinOf(a), spinOf(b), spinOf(c), spinOf(d)], at: t,
        walk: shoeWalk(len, pace, SLID_MOST * len, SHOE_DOOR_S, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d), pace / SPEED) }
      keepShoeWay(SHOE_WAYS, cell, entering, { len, turns: [Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)] })
    }
    // (item 1496, its review: walking only as their time at it goes on. One going out is held where they are once a line for the till forms ahead
    // of them (item 1133's stopAt, back past the step), on their way over meanwhile: their time stood still there, and they marked time on the spot)
    const goes = t > trip.at
    trip.at = t
    const w = trip.walk, o = w.over, bk = w.back, sp = trip.spin
    const y1 = trip.yaw0 + turnOf(trip.yaw0, goYaw, sp[0]), y2 = y1 + turnOf(goYaw, atYaw, sp[1]), y3 = y2 + turnOf(atYaw, backYaw, sp[2]), y4 = y3 + turnOf(backYaw, on, sp[3])
    const atDoor = t - o.end, u = atDoor - w.door
    let go: number, speed = 0, peak = 1, stepOut = 0
    if (atDoor < 0) {
      go = legAlong(o, t); speed = legSpeed(o, t); peak = o.peak
      g.rotation.y = trip.yaw0 + (y1 - trip.yaw0) * legFirst(o, t) + (y2 - y1) * legLast(o, t)
    } else if (u < 0) {
      go = 1
      g.rotation.y = y2
    } else {
      go = 1 - legAlong(bk, u); speed = legSpeed(bk, u); peak = bk.peak
      g.rotation.y = y2 + (y3 - y2) * legFirst(bk, u) + (y4 - y3) * legLast(bk, u)
      // (item 1502: the half step back with the turn, and how quickly it goes: their feet go as it does (stood still, they slid back))
      stepOut = legFirst(bk, u)
      const x = bk.turned > 0 ? Math.min(1, Math.max(0, u / bk.turned)) : 1
      if (bk.turned > 0) speed += (outBy * 6 * x * (1 - x)) / bk.turned
    }
    s.faceOwn = true
    // (their feet going as they walk; stood still at its door the whole time they're at it (their figure's own small steps as it turns on the spot))
    if (goes && speed > peak * 0.2) s.still = false
    f = B.over + atDoor / SHOES_S
    // (back to the step once the hand's off the door, not while it's still on it)
    // (item 1463: and it's swung shut)
    // (item 1462: the way they're on meanwhile, over to it and back: those in line by it saw them stood at the step, and stepped aside only as they came up against them)
    // (item 1463: on their way back a moment before they set off, as they were)
    const way = (s.shoeWay ??= [new THREE.Vector3(), new THREE.Vector3()]), wl = way[0].copy(here).distanceTo(way[1].copy(stand)), back = f > SHOE_OFF - 0.05
    onWay(g, way, go * wl, back, back ? 0 : wl)
    // (at it from as their hand goes out to its handle till they're a third of the way back: on the way over, they step aside as anyone. Busy all the way, one
    // setting off to theirs from the step went straight on past one stood below it, who'd no room left that way, 0.05 apart)
    s.shoeKeep = go > SHOE_AT
    g.position.lerp(stand, go)
    if (stepOut > 0 && outBy > 0) g.position.addScaledVector(SHOE_O, outBy * stepOut * go)
    // (the hand: out to the handle, on it while it's opened, the shoes put in and it's shut; back)
    // (item 1463: on it till it's shut, pushed shut by it, then let go; let go at the latest as they set off back (held open by a click))
    if (f < B.shut) s.shoeLet = undefined
    else if (s.shoeLet === undefined && (shoeDoorOpen(cell) <= 0 || f >= B.leave)) s.shoeLet = f
    const k = ease01((f - B.over * 0.7) / (B.reach - B.over * 0.7)) * (s.shoeLet === undefined ? 1 : 1 - ease01((f - s.shoeLet) / SHOE_LET_GO))
    ga.shoe = ga.shoe ?? { at: new THREE.Vector3(), k: 0 }
    // (item 1502: its doors' faces while they're at it, over to their cubby and back: their hands not on its door kept out in front of them)
    const fa = (ga.shoe.face ??= { at: new THREE.Vector3(), out: new THREE.Vector3(), on: false })
    fa.at.copy(handle)
    fa.out.copy(SHOE_CELLS.out)
    // (and as far along as the cupboard runs: past its ends, a hand's beside it, not in it)
    fa.endsOn = shoeCabEnds((fa.ends ??= [new THREE.Vector3(), new THREE.Vector3()]))
    fa.on = true
    // (item 1463: on its handle as the door stands now, out from its face (it was left where the handle is shut, the door swinging open through
    // the hand); in the hand on the side it swings to (not the one with a briefcase in it))
    const opening = f > B.reach && f < B.shut
    if (!shoeDoorHand(cell, p, figScale(g) ?? 1, opening, ga.shoe.at)) ga.shoe.at.copy(handle)
    ga.shoe.k = k
    ga.shoe.left = shoeDoorSide(cell) > 0 && !folkSpec(s.id).briefcase
    // (bowed to it while the shoes go in or come out: deeper for the low row)
    // (item 1463: from their feet the way they face, their figure's stoop: their group was tipped over the bar's x, and in front of the cupboard
    // they leant back or aside. The low row was never told apart (its height was the world's, the row's the bar's): 0.16 to every cubby, now the
    // low row's and half that to the upper, at their waist)
    // (item 1463, its review: stood up straight where they stand till that's worked out, out from its handle: bowed there, their heads went into
    // its top)
    s.stoop = (deep ?? 0) * Math.sin(Math.PI * Math.min(1, Math.max(0, (f - B.open) / (B.put - B.open))))
    // (item 2026: and the whole of them in it, a look in along it)
    actsOn(ga, 'shoes', (f - B.open) / (B.put - B.open))
    // (its door open from the hand's pull till it's pushed shut)
    // (item 1463: then shut at once, not held open a moment more)
    if (opening) SHOE_CELLS.kick.set(cell, performance.now())
    else if (f >= B.shut) SHOE_CELLS.kick.delete(cell)
  } else {
    if (ga.shoe?.face) ga.shoe.face.on = false
    s.stoop = SHOE_BOW.high * Math.sin(Math.PI * f)
    if (f > 0.12 && f < 0.85) SHOE_CELLS.kick.set(cell, performance.now())
  }
  if (import.meta.env?.DEV) { g.userData.stoop = s.stoop; g.userData.shoeF = t / shoesS(s, entering); g.userData.shoeB = f }
  if (f > 0.55 && entering && !s.shoesIn) { s.shoesIn = true; SHOE_CELLS.shoes.set(cell, shoeKey(s.id)) }
  if (f > 0.55 && !entering && s.shoesIn !== false) { s.shoesIn = false; SHOE_CELLS.shoes.delete(cell) }
}
/** what's set at a customer's place (their soy, their drink) and their shoes left in the genkan: shared shapes */
/** the miso soup's bowl at a customer's place: how tall */
const SOUP_BOWL_H = 0.045
const NO_SOUPS: THREE.Vector3[] = []
const AT_SEAT = {
  soy: new THREE.CircleGeometry(0.03, 16),
  daikon: new THREE.SphereGeometry(0.011, 8, 6),
  shoe: new THREE.SphereGeometry(1, 8, 6),
  // (a lacquered soup bowl, its foot ring narrower, open at the top, and the miso soup in it)
  // (open at its top, its inside drawn too: closed, its lid hid the soup)
  bowl: new THREE.CylinderGeometry(0.048, 0.03, SOUP_BOWL_H, 16, 1, true).translate(0, SOUP_BOWL_H / 2, 0),
  broth: new THREE.CircleGeometry(0.045, 16),
}
/** how many of each SeatBits holds at most */
const BITS_MAX = 24
const BIT_MATS = {
  shoe: new THREE.MeshToonMaterial({ color: '#ffffff' }),
  soy: new THREE.MeshToonMaterial({ color: '#3a1c0c' }),
  daikon: new THREE.MeshToonMaterial({ color: '#f2efe4' }),
  bowl: new THREE.MeshToonMaterial({ color: '#7a1a14', side: THREE.DoubleSide }),
  broth: new THREE.MeshToonMaterial({ color: '#b07a3a' }),
}
const BIT_M = new THREE.Matrix4(), BIT_N = new THREE.Matrix4(), BIT_Q = new THREE.Quaternion(), BIT_C = new THREE.Color()
const BIT_ID = new THREE.Quaternion()
const BIT_UP = new THREE.Vector3(0, 1, 0), BIT_X = new THREE.Vector3(1, 0, 0), BIT_P = new THREE.Vector3(), BIT_S = new THREE.Vector3()
/**
 * The customers' little things, each kind one draw for all of them (they were two meshes a customer, a draw each: some thirty a frame with
 * the bar full): the pairs of shoes left on the genkan's stone, and the soy in the dish at each seated customer's place with its dab of
 * daikon. Laid out as they were, each the shape and colour it had.
 */
export const SeatBits = memo(function SeatBits({ shoes, soys, soups = NO_SOUPS }: { shoes: { at: THREE.Vector3; turn: number; colour: string }[]; soys: THREE.Vector3[]; soups?: THREE.Vector3[] }) {
  const shoe = useRef<THREE.InstancedMesh>(null), soy = useRef<THREE.InstancedMesh>(null), daikon = useRef<THREE.InstancedMesh>(null)
  const bowl = useRef<THREE.InstancedMesh>(null), broth = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const a = bowl.current, b = broth.current
    if (!a || !b) return
    const n = Math.min(BITS_MAX, soups.length)
    for (let i = 0; i < n; i++) {
      a.setMatrixAt(i, BIT_M.compose(soups[i], BIT_ID, BIT_S.set(1, 1, 1)))
      b.setMatrixAt(i, BIT_M.compose(BIT_P.copy(soups[i]).setY(soups[i].y + SOUP_BOWL_H - 0.008), BIT_Q.setFromAxisAngle(BIT_X, -Math.PI / 2), BIT_S.set(1, 1, 1)))
    }
    a.count = n; b.count = n
    a.instanceMatrix.needsUpdate = true; b.instanceMatrix.needsUpdate = true
  }, [soups])
  useLayoutEffect(() => {
    const m = shoe.current
    if (!m) return
    // (its colours there from the first, the empty shop: made with the first pair, the program it was warmed with as the shop loaded wasn't
    // the one it then wanted, a hitch as the first customer came in)
    if (!m.instanceColor) m.setColorAt(0, BIT_C.set('#000000'))
    let n = 0
    for (const sh of shoes) {
      BIT_M.compose(sh.at, BIT_Q.setFromAxisAngle(BIT_UP, sh.turn), BIT_S.set(1, 1, 1))
      for (const sd of [-1, 1]) {
        if (n >= BITS_MAX) break
        BIT_N.compose(BIT_P.set(sd * 0.028, 0.018, 0), BIT_ID, BIT_S.set(0.025, 0.018, 0.06)).premultiply(BIT_M)
        m.setMatrixAt(n, BIT_N)
        m.setColorAt(n, BIT_C.set(sh.colour))
        n++
      }
    }
    m.count = n
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [shoes])
  useLayoutEffect(() => {
    const a = soy.current, b = daikon.current
    if (!a || !b) return
    const n = Math.min(BITS_MAX, soys.length)
    for (let i = 0; i < n; i++) {
      a.setMatrixAt(i, BIT_M.compose(soys[i], BIT_Q.setFromAxisAngle(BIT_X, -Math.PI / 2), BIT_S.set(1, 1, 1)))
      b.setMatrixAt(i, BIT_M.compose(BIT_P.copy(soys[i]).add(BIT_S.set(0.008, 0.004, 0.004)), BIT_ID, BIT_S.set(1, 0.5, 1)))
    }
    a.count = n; b.count = n
    a.instanceMatrix.needsUpdate = true; b.instanceMatrix.needsUpdate = true
  }, [soys])
  // (never culled as a whole: their bounds would be the first few's)
  return (
    <>
      <instancedMesh ref={shoe} args={[AT_SEAT.shoe, BIT_MATS.shoe, BITS_MAX]} count={0} frustumCulled={false} />
      <instancedMesh ref={soy} args={[AT_SEAT.soy, BIT_MATS.soy, BITS_MAX]} count={0} frustumCulled={false} />
      <instancedMesh ref={daikon} args={[AT_SEAT.daikon, BIT_MATS.daikon, BITS_MAX]} count={0} frustumCulled={false} />
      <instancedMesh ref={bowl} args={[AT_SEAT.bowl, BIT_MATS.bowl, BITS_MAX]} count={0} frustumCulled={false} castShadow />
      <instancedMesh ref={broth} args={[AT_SEAT.broth, BIT_MATS.broth, BITS_MAX]} count={0} frustumCulled={false} />
    </>
  )
})

/** the drinks fridges, each its own piece for edit mode: drawn again only if they move. (Item 1097 drew each ROOM_K the size it was made;
 * item 1101, the owner's 「先調回本來比例，然後把紅框高度給去除」: as made again, its drinks the size of the bar's, the bare space over each
 * row of them taken out of its height instead (blender/drinkfridge.py)) */
export const Fridges = memo(function Fridges({ fridges }: { fridges: NonNullable<ReturnType<typeof fridgesOf>> }) {
  return (
    <>
      {fridges.map((f) => (
        <Movable key={f.n} id={`drinkfridge${f.n}`} label={`飲料櫃 ${f.n + 1}`}><group name={f.n ? 'look-fridge-b' : 'look-fridge'} position={f.at} rotation-y={f.yaw}><DrinkFridge n={f.n} /><FridgeStock n={f.n} /><FridgeDoor n={f.n} />{f.n === 0 && <DrinkWarm />}</group></Movable>
      ))}
    </>
  )
})

/** the stools, each its own piece for edit mode: drawn again only if the seats change */
export const Stools = memo(function Stools({ seats }: { seats: ReturnType<typeof seatsOf> }) {
  // (each stool where it's been pulled out to, back toward the aisle (SEAT_PULL): its customer pulling it out and sliding in with it)
  const pulls = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    seats.forEach((st, n) => {
      const o = pulls.current[n]
      if (!o) return
      // (item 1693: or where it was left, nobody at it, and turned off square about its own middle (STOOL_REST))
      const rest = STOOL_REST.get(n)
      const k = SEAT_PULL.get(n) ?? rest?.pull ?? -STOOL_TUCK, a = rest?.yaw ?? 0
      const b = backOf(st, STOOL_BACK)
      const c = Math.cos(a), s = Math.sin(a)
      const x = b.x * k + st.stool.x - (st.stool.x * c + st.stool.z * s), z = b.z * k + st.stool.z - (-st.stool.x * s + st.stool.z * c)
      if (Math.abs(o.position.x - x) > 1e-5 || Math.abs(o.position.z - z) > 1e-5 || Math.abs(o.rotation.y - a) > 1e-5) { o.position.set(x, 0, z); o.rotation.y = a }
    })
  })
  return (
    <>
      {/* (each stool its own Movable, so each can be moved, turned and made larger or smaller by hand when the shop's shut; its customer sits on it
          where it's been moved to (SEAT_MARKS)) */}
      {seats.map((st, n) => (
        <Movable key={`${seats.length}-${n}`} id={`stool${n}`} label={`座位 ${n + 1}`}>
          <group ref={(o) => { pulls.current[n] = o }}>
          <StaticBatch plain>
            <group position={st.stool} rotation-y={st.yaw} scale={PEOPLE_SCALE}><StoolModel red={n % 2 === 1} /></group>
          </StaticBatch>
          </group>
          <group name={`stool-seat-${n}`} position={st.stool} userData={{ marker: true }} ref={(o) => { if (o) SEAT_MARKS.set(n, o); else SEAT_MARKS.delete(n) }} />
        </Movable>
      ))}
    </>
  )
})
