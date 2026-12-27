/**
 * (Item 2020, the owner's 「神龕的效果觸發，必須要特效金光跳出的瞬間。」) The sake offered at the shrine by the door, from the click: first it's poured, three cups; then the golden light springs
 * out of the shrine, and in that same moment Ebisu's blessing begins (more customers, who order more; its card, its sounds, the word in the log), for three minutes. It began at the
 * click, its card up and gone again before the light. The shrine draws by this (shops/grill/dining/altar) and tells the shop as the light goes up (app/domains/shopDay).
 */
/** how long the three cups take to pour, from the click to the light (s) */
export const POUR_S = 3.6
/** how long the blessing stands, from the light (ms) */
export const BLESS_MS = 180000

export type Offering = {
  /** the sake's there: being poured, or its blessing on */
  on: boolean
  /** the light's up: the blessing's on */
  lit: boolean
  /** how much of the blessing's left (ms), 0 before the light and after it */
  left: number
}
/** how an offering stands `ms` after the click (null: none made) */
export function offering(ms: number | null): Offering {
  if (ms === null || ms < 0) return { on: false, lit: false, left: 0 }
  const past = ms - POUR_S * 1000
  if (past < 0) return { on: true, lit: false, left: 0 }
  const left = Math.max(0, BLESS_MS - past)
  return { on: left > 0, lit: left > 0, left }
}
