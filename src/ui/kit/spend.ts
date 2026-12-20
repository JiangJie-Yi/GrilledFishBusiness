import { spendSound } from './uiSound'

// (item 1737, the owner's 「當我購買時需跳出扣錢的回饋感」) Money paid out, felt: what it cost rises in red out of the button pressed and fades
// (−NT$830), a till's clink heard; pressed again within MERGE_MS, the one figure adds up rather than a pile of them; a button that can't buy
// (not enough money, nothing to fill) gives a small shake instead and nothing's paid. The cash it came out of counts down to what's left
// (MoneyCount), a flash of red as it does. The floats drawn by ui/kit/SpendFx's SpendLayer.

export type Pop = { id: number; from: Element; x: number; y: number; n: number; at: number }
let pops: Pop[] = []
let seq = 0
const subs = new Set<() => void>()
const emit = () => { for (const f of subs) f() }
export const subscribePops = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const readPops = () => pops
/** presses of one button this close together (ms) show as one sum */
export const MERGE_MS = 300
/** a sum counting to its new figure (ms, SpendFx's MoneyCount) */
export const COUNT_MS = 400
/** how long a float lasts (ms): its CSS animation's, and when one never seen (its panel shut) is let go of */
export const POP_MS = 800

/** a sum paid at a button: risen out of it (or added to the one still rising from it, pressed again within MERGE_MS) */
export function spendPop(el: Element, n: number) {
  if (!(n > 0)) return
  const now = performance.now()
  spendSound()
  const same = pops.find((p) => p.from === el && now - p.at < MERGE_MS)
  // (and what's been left over past its time let go of: one whose panel was shut before it ended)
  const kept = pops.filter((p) => now - p.at < POP_MS * 2)
  if (same) pops = kept.map((p) => (p === same ? { ...p, id: ++seq, n: p.n + n, at: now } : p))
  else {
    const r = el.getBoundingClientRect()
    pops = [...kept, { id: ++seq, from: el, x: r.left + r.width / 2, y: r.top, n, at: now }]
  }
  emit()
}
export const dropPop = (id: number) => { pops = pops.filter((p) => p.id !== id); emit() }

/** a button that couldn't buy: a short shake */
export function denyShake(el: Element) {
  el.classList.remove('is-denied')
  void (el as HTMLElement).offsetWidth
  el.classList.add('is-denied')
  el.addEventListener('animationend', () => el.classList.remove('is-denied'), { once: true })
}

/** a buy button's click and what it paid: the float when it did, the shake when it didn't */
export function spent(e: { currentTarget: Element }, paid: number | boolean | void) {
  if (typeof paid === 'number' && paid > 0) spendPop(e.currentTarget, paid)
  else denyShake(e.currentTarget)
}
