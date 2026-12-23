// (item 1852, the owner's 「當我再次按下Esc時，記得菜單也要收。」) Which of the things open Esc shuts: one a press, the one opened last (it's the one
// on top), and what lies under them all (the open shop's menu, there from the moment the shop opens) once nothing else is open. Pure, tested
// (tests/bdd/esc-order); ui/kit/useEsc keeps what's open and listens.

/** the one Esc shuts of those open, in the order they were opened (`under`: under all the rest, whenever it was opened); none open, none */
export function escTop<T extends { under?: boolean }>(open: readonly T[]): T | undefined {
  for (let i = open.length - 1; i >= 0; i--) if (!open[i].under) return open[i]
  return open[open.length - 1]
}
