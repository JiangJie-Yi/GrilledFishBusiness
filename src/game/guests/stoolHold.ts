// (Item 1469, the owner's 「目前每天支出費用很高昂，查驗一下，讓自動流程可以更順。」) Which customers in the room still keep their stool from the next
// one: sat at it, on their way to it, away at the toilet or the fridge (they come back to it), getting up off it; not once they're up and a few
// steps off on their way out (to the till, their shoes, the door). A night measured (tests/e2e/_vacate1469, outside git): a stool's customer
// stood up and their plates were cleared from it 29 of the game's minutes on, but the next one on the bench was called to it only at 48: it
// was kept till they'd paid at the till, put their shoes on and gone out of the door (40 on), someone waiting on the bench half the night.

/** how long into their way out (s, the bar's clock) a customer leaving lets go of their stool: up off it (0.8 s) and a couple of steps off */
export const STOOL_FREE_S = 3

/** whether a customer in the room, in this phase of theirs and this far into it, still keeps their stool from the next one */
export const holdsStool = (s: { phase: string; t: number }) => s.phase !== 'leave' || s.t < STOOL_FREE_S
