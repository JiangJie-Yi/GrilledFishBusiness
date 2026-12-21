/** a click that ends a drag isn't one on whatever it's let go over: it's eaten before the room sees it */
export function eatClick() {
  const eat = (e: MouseEvent) => { e.stopPropagation(); e.preventDefault() }
  window.addEventListener('click', eat, { capture: true, once: true })
  window.setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 80)
}
