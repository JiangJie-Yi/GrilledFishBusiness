/**
 * (item 1363, the owner's 「如果赤字10000就會變深紅，-1~-9999為淡紅」, a shot of the cash top right at NT$-11,358 in its green) How the cash
 * reads when the shop's in the red: from NT$-1 to NT$-9,999 a light red, at NT$-10,000 and below a deep red; nothing owed, its green as
 * ever. By the figure as it's shown (whole dollars, rounded), so the colour turns as a count passes the line, not before
 */
export const DEEP_DEBT = 10_000
export type DebtTone = 'light' | 'deep' | null
export function debtTone(cash: number): DebtTone {
  const n = Math.round(cash)
  return n <= -DEEP_DEBT ? 'deep' : n < 0 ? 'light' : null
}
