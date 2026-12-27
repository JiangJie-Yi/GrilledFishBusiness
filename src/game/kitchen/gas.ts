/**
 * (item 1970, the owner's 「將湯鍋改成瓦斯爐，油炸台也是用瓦斯，並增加天然氣錶。」) The kitchen's town gas: what burns it, how much, and when. The miso soup's pot stands on a cast-iron
 * double ring (it was an electric plate), the fryer's oil is kept hot by a burner of its own under a thermostat, and the little stove let into the counter for the frying pan and the egg pan
 * is on the same pipe (it had a can of butane: those are the torch's now). Lit as the doors open, out as the shop's shut up. Pure rules: the counting of it is game/money/utilities', the
 * flames and the meter are drawn by the kitchen (shops/grill/kitchen/SoupBurner, Stove) and decor/meters.
 */
import { OPEN_AT } from '@/game/world/hours'
import { heatNow, heatRate, type Heat, type SoupPot } from './soup'

export type GasId = 'soup' | 'fryer' | 'pan'
export const GAS_BURNERS: { id: GasId; zh: string; ja: string; en: string }[] = [
  { id: 'soup', zh: '湯鍋爐（鑄鐵雙圈）', ja: '汁鍋のコンロ（鋳物二重）', en: 'Soup burner (double ring)' },
  { id: 'fryer', zh: '瓦斯油炸機', ja: 'ガスフライヤー', en: 'Gas fryer' },
  { id: 'pan', zh: '平底鍋瓦斯爐', ja: 'フライパンのコンロ', en: 'Pan stove' },
]
/** what each burns (kW, town gas): the soup's, off, on its outer ring turned down, both rings full; the fryer's burner while it's lit (a twelve litre table-top one's 6.4); the pan stove's
 * with a pan on */
export const GAS_KW = { soup: [0, 0.9, 4.6] as const, fryer: 6.4, pan: 3.2 }
/** town gas (13A): 45 MJ a m³, 12.5 kWh */
export const KWH_A_M3 = 12.5

/** (item 2003, the owner's 「瓦斯開關要牽線移到櫃子下面，且能手動開關。」) the soup's rings just now: out with the main cock at the meter shut, or the cock in the cupboard under them (`tap`); else as their own cocks
 * have them, those left to themselves lit in the shut shop only under a pot being heated */
export const soupRings = (s: { main: boolean; tap: boolean; open: boolean; heat: Heat; pot: SoupPot }): 0 | 1 | 2 =>
  !s.main || !s.tap || (s.heat === 'auto' && !s.open && s.pot.state !== 'heating') ? 0 : heatNow(s.heat, s.pot)
/** how fast the pot on them heats up: not at all with their gas shut off */
export const soupWarms = (tap: boolean, heat: Heat, pot: SoupPot) => (tap ? heatRate(heatNow(heat, pot)) : 0)
/** whether the main cock, on the pipe up to the meter, is open: through business till the shop's shut up and the staff go; before the doors open, from the first of the crew in, or while
 * something's on (a pot of soup the owner's heating with the shop shut) */
export const mainOpen = (s: { open: boolean; leaving: boolean; crew: boolean; used: boolean }) => (s.open ? !s.leaving : s.used || (s.crew && !s.leaving))

// ---- the fryer's oil and its thermostat
/** what the oil's kept at for frying (℃), how far it's let fall before the burner's lit again, and the kitchen's own warmth, what it cools to */
export const OIL_SET = 175, OIL_BAND = 6, OIL_ROOM = 24
/** hot enough to fry in */
export const OIL_READY = 160
/** ℃ a minute of the game's clock: up with the burner lit; down for a basket of something cold in it; and the share of its heat over the room's it loses standing there */
const OIL_UP = 13.6, OIL_BASKET = 5, OIL_LOSS = 0.0135
/** how long before the doors open it's lit, to be hot as they do */
export const FRYER_WARM = 20
export type Oil = { at: number; lit: boolean }
export const coldOil = (): Oil => ({ at: OIL_ROOM, lit: false })
/** whether the fryer's on: through business, to last orders; and from a little before the doors open with somebody in to see to it. Never under its cover (item 1989) */
export const fryerOn = (s: { open: boolean; closing: boolean; minute: number; crew: boolean; covered?: boolean }) =>
  !s.covered && (s.open ? !s.closing : s.crew && s.minute >= OPEN_AT - FRYER_WARM && s.minute < OPEN_AT)
/** (item 1989) no hotter than this under its cover (℃: the steam would run back off that into it); and how many of the game's minutes till it's down to that, its burner out */
export const OIL_COVERS = 110
export const coversIn = (oil: number) => (oil <= OIL_COVERS ? 0 : Math.log((oil - OIL_ROOM) / (OIL_COVERS - OIL_ROOM)) / OIL_LOSS)
/** the oil `min` minutes (the game's clock's) on, its switch `on` and a basket `down` in it or not: the thermostat lights the burner under it once it's cooled past the band and puts it out
 * at the mark. And how many of those minutes the burner was lit */
export function oilStep(o: Oil, min: number, on: boolean, down = false): { oil: Oil; lit: number } {
  let { at, lit } = o, burnt = 0
  for (let left = min; left > 1e-9;) {
    const s = Math.min(0.25, left)
    left -= s
    lit = on && (lit ? at < OIL_SET : at < OIL_SET - OIL_BAND)
    at = Math.max(OIL_ROOM, at + s * ((lit ? OIL_UP : 0) - (down ? OIL_BASKET : 0) - OIL_LOSS * (at - OIL_ROOM)))
    if (lit) burnt += s
  }
  return { oil: { at, lit }, lit: burnt }
}

/** the gas burnt over `min` minutes (m³) by each: the soup's burner at its heat (0 off, 1 low, 2 high), the fryer's lit `fryer` of them, the pan stove's `pan` of them */
export function gasOver(min: number, s: { soup: 0 | 1 | 2; fryer: number; pan: number }): Record<string, number> {
  const out: Record<string, number> = {}, put = (id: GasId, kwh: number) => { if (kwh > 0) out[id] = kwh / KWH_A_M3 }
  put('soup', (GAS_KW.soup[s.soup] * min) / 60)
  put('fryer', (GAS_KW.fryer * s.fryer) / 60)
  put('pan', (GAS_KW.pan * s.pan) / 60)
  return out
}
