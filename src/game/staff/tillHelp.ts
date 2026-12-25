// The till with no cashier or manager in (item 203: whoever's up at it is rung up by a server or the third cook, called round to it).
//
// Item 1936, the owner's 「有BUG，沒人在櫃檯，客人竟然會自動買單」: nobody pays with nobody there, however long it takes someone to come. Item 1858 had let them ring themselves up after
// six seconds, so the kitchen's only cook wasn't stood at it 76 to 100% of two hours running (one paying after another, ten orders in their stores, the board and the fire bare, those
// who'd ordered waiting 63 to 95 of the game's minutes for a hand to be laid on it). What that was after is kept without it: whoever's nothing waiting for them goes at once, the floor
// next even with food to carry, a cook only once none of the floor has come, and he's back to his orders after the one.

/** how long one up at the till waits before the next of the floor to be free goes to them ahead of their own work (the bar's clock, s); sooner, whoever's nothing waiting for them */
export const TILL_FLOOR = 3
/** and before a cook leaves his own work for it: none of the floor's come */
export const TILL_COOK = 12
/** and when they call for someone, nobody having set off to them */
export const TILL_CALLS = 5
/** and how long at the very most, with nobody on their way (none of them in any more): the money put down on the counter with a word, and off; not stood there for good, the shop never shut */
export const TILL_LEFT = 120

/** whether somebody sets off to the till: one there `waited` s (or the phone going, `phone`), nobody on their way (`coming`); with nothing of their own waiting for them at once, else
 * (`due`: an order, a dish, food to carry) once it's their turn to all the same, a cook's (`cook`) after the floor's */
export const toTheTill = (s: { up: boolean; waited: number; phone: boolean; coming: boolean; due: boolean; cook: boolean }) =>
  s.up && !s.coming && (s.phone || !s.due || s.waited >= (s.cook ? TILL_COOK : TILL_FLOOR))

/** whether one stood at the till goes back to their own work, whoever was there done with (`serving`). With work of their own waiting (`due`), the cook at once; the floor's once nobody's
 * next in the line (`next`: in it, or on their last steps up): away and called round again for each was two walks more a customer. With none, once there's nobody to come to it either
 * (`more`: as the shop closes, those done and sat on for it) */
export const backFromTill = (s: { serving: boolean; next: boolean; more: boolean; due: boolean; cook: boolean }) =>
  !s.serving && (s.due ? s.cook || !s.next : !s.next && !s.more)
