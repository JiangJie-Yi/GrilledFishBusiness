/**
 * (item 1853, the owner's 「人物每次去拿飲料時，經過這段都會浮空」) What a customer's figure is told of what they're doing: their phase, or sat on the
 * toilet. The figure is drawn from it (up on a stool's seat while sat, down on the floor on their feet, a drink in hand on their way back), and the bar's
 * frame moves them from one phase to the next without drawing the bar again: off for the fridge, they walked there still lifted onto their stool's seat,
 * till something else had the bar drawn.
 */
export const figureKey = (s: { phase: string; wcSit?: boolean }) => (s.wcSit ? 'wcSit' : s.phase)
/** whether they're doing something their figure's not been told of yet (`told`: what it was told last); told as this is asked, so once for each */
export function figureNews(s: { phase: string; wcSit?: boolean; told?: string }) {
  const now = figureKey(s)
  if (s.told === now) return false
  s.told = now
  return true
}
