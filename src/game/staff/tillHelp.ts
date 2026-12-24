// The till with no cashier or manager in (item 203: whoever's up at it is rung up by a server or the third cook, called round to it). Item 1858, the owner's 「把每位員工的
// 效益最大化，盡可能不有閒置狀況」: measured over whole nights, before the manager's in of an evening the kitchen's only cook stood at it 76 to 100% of two hours running, one paying
// after another, ten orders in their stores, the board and the fire bare, those who'd ordered waiting 63 to 95 of the game's minutes for a hand to be laid on it (15 with a cook
// there). So their own work comes first: food to be cooked or carried isn't left for the till, and whoever's paying rings themselves up when nobody can come.

/** how long one up at the till waits for somebody to set off to them before they ring themselves up at the register (the bar's clock, s) */
export const TILL_ALONE = 6
/** and how long once somebody's on their way (item 203: at 30, on an ordinary evening x2 a server came for 12 of 20, in 4 to 27 s; 45, a busy shop's wait) */
export const TILL_COMING = 45
export const payerWaits = (coming: boolean) => (coming ? TILL_COMING : TILL_ALONE)

/** whether somebody sets off to the till: one there `waited` s and not ringing themselves up yet (or the phone going, `phone`), nobody on their way (`coming`), and nothing of
 * their own waiting for them (`due`: an order, a dish, food to carry) */
export const toTheTill = (s: { up: boolean; waited: number; phone: boolean; coming: boolean; due: boolean }) => s.up && !s.coming && (s.phone || (!s.due && s.waited < TILL_ALONE))

/** whether one stood at the till goes back to their own work: whoever was there done with (`serving`), and nobody to pay after them (`line`: in the line, on their way up, or to be
 * called to it as the shop closes), or work of their own waiting for them however long the line is (`due`) */
export const backFromTill = (s: { serving: boolean; line: boolean; due: boolean }) => !s.serving && (s.due || !s.line)
