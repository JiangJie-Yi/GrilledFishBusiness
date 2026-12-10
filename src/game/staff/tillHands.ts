// (item 1396, the owner's 「下班後客人的手還惦念不忘」 and 「更正是說服務員」: after closing, two of the cashier's mitten hands were left at
// the till, one flat on the counter before the drawer and one by its rail, with her gone up to bed. Sent to the till's things as she sat at
// it (roasting/crewWalk's handsAt), they stayed sent there as she got up and went: the night's leaving begun as she was giving change, they
// were held over the till as she walked off, 3.8 m from her (tests/e2e/_handsleave1396.mjs)) Where the cashier's hands go at the till,
// from what she's at there: only while she's sat at it.

/** what her hands are at, at the till: a takeaway's bag, from the table behind her to its customer (game/guests/bagGive), the drawer and the change tray as she's paying
 * (items 1133, 1356 and 1382), the till as she gets it ready before the doors open (item 1238); or none of its things, her hands her own */
export type TillReach = 'bag' | 'pay' | 'prep' | null

export function tillReach(at: { seated: boolean; bag: boolean; paying: boolean; prep: boolean }): TillReach {
  if (!at.seated) return null
  return at.bag ? 'bag' : at.paying ? 'pay' : at.prep ? 'prep' : null
}

/** each of her hands kept to its own place (StaffFigure's handsKeep): at the change tray (item 1382), and at a bag, one on its handles and the other at its
 * side (item 1409) */
export const keepsHands = (r: TillReach) => r === 'pay' || r === 'bag'
