// The shop's air (item 1655, the owner's, 2026-12-13: 「點抽油煙管會打開並吸燻烤的煙…室內空氣乾淨，空氣清晰，評價也比較不會受影響，開窗或是
// 開門也會讓空氣品質更好。」): how smoky the room is, 0 clean to 1 thick. What the fire sends up goes into it (the more on the fire and the
// fattier, the more: Roasting's grill smoke, game/world/air's smokeOf; food left to burn, its black smoke, most); a little of it always seeps
// away (the cracks round the doors, the air conditioner's fresh air), and much more with the hood over the hearth switched on (it takes most
// of the fire's smoke before it's in the room, and draws the room's out), with the way in's door held open or the round window's shoji slid
// open (a good deal each, the two together more: a draught through). The customers sat in it mind it (game/guests/reputation's smokeCost).
// Pure rules, and the room's state as it is (AIR): the hood's own (shops/grill/decor/hearthLamp) steps it every frame by the game's clock.
import { keep } from '@/game/system/hotKeep'

/** what's going on that lets smoke into the room or out of it, just now: the fire's pale smoke (0..1, Roasting's grill smoke: what's cooking
 * on it, the fatter the more) and its black (0..1, food left to burn); how far the hood's fan is spun up (0..1: off, or on); how far the way
 * in's sliding door is open and the round window's shoji (0..1 each) */
export type AirIn = { pale: number; black: number; hood: number; door: number; window: number }

/** (a game minute's worth) the fire at its fullest pale smoke puts this much of what's still clean in the room's air into smoke: thick in half
 * an hour of a busy evening, the room shut and the hood off */
export const FIRE_IN = 0.06
/** food left to burn: its black smoke this many times as much */
export const BLACK_K = 2.5
/** the room shut and the hood off: what of its smoke seeps away a minute (half of it gone in some 35 minutes) */
export const LEAK = 0.02
/** the hood on (spun up): of the fire's smoke, what it takes up before it's in the room (the rest past its rim); and what of the room's
 * smoke it draws out a minute (half of it gone in under three) */
export const HOOD_CATCH = 0.85
export const HOOD_OUT = 0.25
/** the way in's door held open, the round window's shoji slid open: what each airs out a minute; and the two open together, a draught
 * through the room (on top of the two): still less than the hood */
export const DOOR_OUT = 0.05
export const WINDOW_OUT = 0.04
export const DRAUGHT_OUT = 0.04

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** how fast smoke goes into the room just now (a minute's worth, of what's still clean) and out of it (a minute's worth, of what's smoke),
 * into `to` */
function rates(i: AirIn, to: { into: number; out: number }) {
  const hood = clamp01(i.hood), door = clamp01(i.door), win = clamp01(i.window)
  to.into = FIRE_IN * (clamp01(i.pale) + BLACK_K * clamp01(i.black)) * (1 - HOOD_CATCH * hood)
  to.out = LEAK + HOOD_OUT * hood + DOOR_OUT * door + WINDOW_OUT * win + DRAUGHT_OUT * Math.min(door, win)
  return to
}
export const airRates = (i: AirIn) => rates(i, { into: 0, out: 0 })
/** (worked out into this each frame, not made anew) */
const NOW = { into: 0, out: 0 }

/** the room's smoke after `minutes` of the game's clock as things are: worked out exactly over the step (dS/dt = into·(1−S) − out·S), so a
 * frame's step at ×2, or a long one, comes out as many small ones would; never past thick or under clean */
export function stepAir(smoke: number, minutes: number, i: AirIn): number {
  if (!(minutes > 0)) return smoke
  const { into, out } = rates(i, NOW)
  const k = into + out
  if (!(k > 0)) return smoke
  const eq = into / k
  return clamp01(eq + (clamp01(smoke) - eq) * Math.exp(-k * minutes))
}
/** where the room's smoke settles, as things are (into / (into + out)) */
export function airSettles(i: AirIn) {
  const { into, out } = rates(i, NOW)
  return into + out > 0 ? into / (into + out) : 0
}

/** the room's air in a word (the hood's tag, the guests' lines): fresh, a hint of smoke, smoky, thick; and where each starts */
export type AirWord = 'fresh' | 'hint' | 'smoky' | 'thick'
export const AIR_AT = { hint: 0.15, smoky: 0.35, thick: 0.6 }
export const airWord = (s: number): AirWord => (s >= AIR_AT.thick ? 'thick' : s >= AIR_AT.smoky ? 'smoky' : s >= AIR_AT.hint ? 'hint' : 'fresh')

/**
 * How much smoke a piece sends up as it cooks, against an ordinary fish's (1): the fat dripping onto the charcoal is what smokes (a real
 * shop's), so the fatty fish most (saury, mackerel, hokke, yellowtail, black cod, nodoguro; the pork belly fattest of all), lean fish and
 * shellfish less, vegetables, rice balls and mochi a little (what's brushed on them scorching), the potatoes in their foil next to none
 */
export const SMOKE_OF: Readonly<Record<string, number>> = {
  ExtraFish: 0.8, Aji: 0.9, Shishamo: 0.8, Saury: 1.7, Mackerel: 1.6, Iwashi: 1.4, Salmon: 1.3, Hokke: 1.5, Buri: 1.5, Gindara: 1.7,
  // (item 2024: the opened sardines the most of all, their fat straight down onto the coals; the kinki; the lobster's little)
  ToroIwashi: 2.2, Kinki: 1.9, OdoriAyu: 0.9, IseEbi: 0.7, EbiMaki: 1.3,
  Nodoguro: 1.6, PorkBelly: 1.8, Sausage: 1.3, Yakitori: 1.0, ShrimpSkewer: 0.5, Squid: 0.6, Scallop: 0.5,
  GrilledCorn: 0.35, GrilledShiitake: 0.3, Onigiri: 0.45, BloodCake: 0.4, NetMochi: 0.3, Shishito: 0.3, KingOyster: 0.3, Asparagus: 0.3,
  Okra: 0.3, Onion: 0.35, Negi: 0.35, Carrot: 0.3, Gobo: 0.3, Daikon: 0.3, Tomato: 0.3, Cucumber: 0.3, Eggplant: 0.35, Piman: 0.3,
  Paprika: 0.3, Potato: 0.1, SweetPotato: 0.1,
  Threadfin: 1.4, Tachiuo: 1.4, Karasumi: 0.5, Sakuradai: 1.0, Amadai: 1.2, TunaKama: 1.8, Unagi: 1.7, Kue: 1.3,
}
/** a piece's smoke as it cooks (smokeOf): what isn't listed smokes as an ordinary fish */
export const smokeOf = (id: string) => SMOKE_OF[id] ?? 1

/** where the hood's switch is kept (localStorage, its own key: `{"hood":true}`): switched on, it stays on through a reload, as the room's
 * lights do (scene/render/lightsStore's jgs-lights-1). (Item 1836: `shop`, switched on with the shop open: loaded again the shop's shut
 * (app/domains/device), so it's off then too, the owner's to switch on as it opens (game/kitchen/hoodDuty)) */
export const AIR_KEY = 'jgs-air-1'
/** the switch as kept: off unless it's plainly on (nothing kept, or what's kept unreadable: off); on, whether that was with the shop open */
export function readAir(text: string | null): { hood: boolean; shop?: true } {
  if (!text) return { hood: false }
  try {
    const v = JSON.parse(text) as { hood?: unknown; shop?: unknown }
    if (v?.hood !== true) return { hood: false }
    return v.shop === true ? { hood: true, shop: true } : { hood: true }
  } catch {
    return { hood: false }
  }
}
export const writeAir = (a: { hood: boolean; shop?: boolean }) => JSON.stringify(a.hood && a.shop ? { hood: true, shop: true } : { hood: a.hood })

/** the smoke each customer's sat in so far (their id: its sum over the moments counted, and how many): the mean of it is what they mind
 * (game/guests/reputation's smokeCost, on their visit and on their face meanwhile) */
export const SMOKED = keep(import.meta.hot, 'SMOKED', new Map<number, { sum: number; n: number }>())
/** a customer (`id`) sat in the room's smoke a moment more (Roasting's guests' round, every 0.8 s of the game's clock) */
export function sitInSmoke(id: number, smoke: number) {
  const e = SMOKED.get(id)
  if (e) { e.sum += smoke; e.n++ } else SMOKED.set(id, { sum: smoke, n: 1 })
}
/** the mean smoke a customer's sat in (0 if none counted); `done`, their visit scored: their count let go */
export function smokeSatIn(id: number, done = false) {
  const e = SMOKED.get(id)
  if (done) SMOKED.delete(id)
  return e && e.n > 0 ? e.sum / e.n : 0
}
/** how smoky the room has to be for a customer to say so (once a visit: data/lines' smoky): from a little over smoky to near thick,
 * each their own (so a room going smoky isn't all of them at once) */
export const smokySaysAt = (id: number) => 0.4 + 0.25 * ((Math.abs(id) * 0.6180339887) % 1)

/** the room's air as it is (kept through a hot update): its smoke (0..1); the fire's smoke just now (Roasting writes it as it works its own
 * out each frame: `pale`, `black`); the hood's switch, and how far its fan is spun up (0..1, eased: game/kitchen/hood's spinStep) */
export const AIR = keep(import.meta.hot, 'AIR', { smoke: 0, pale: 0, black: 0, hood: false, spin: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __air: AIR })
