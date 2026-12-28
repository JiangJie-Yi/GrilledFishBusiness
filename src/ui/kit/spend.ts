import { askedSound, spendSound } from './uiSound'

// (item 1737, the owner's 「當我購買時需跳出扣錢的回饋感」) Money paid out, felt: a till's clink heard as it's paid; a button that can't buy
// (not enough money, nothing to fill) gives a small shake instead and nothing's paid. (Item 1749, the owner's 「扣錢這回饋，統一應由上方」:
// what it cost no longer rises out of the button pressed: told up at the cash, top right (ui/hud/CashChip), for every sum paid out alike;
// the panel's own cash counts down to what's left (SpendFx's MoneyCount).)

/** a sum counting to its new figure (ms, SpendFx's MoneyCount) */
export const COUNT_MS = 400

/** a button that couldn't buy: a short shake */
export function denyShake(el: Element) {
  el.classList.remove('is-denied')
  void (el as HTMLElement).offsetWidth
  el.classList.add('is-denied')
  el.addEventListener('animationend', () => el.classList.remove('is-denied'), { once: true })
}

/** a buy button's click and what it paid: the till's clink when it did (the sum told at the cash), the shake when it didn't; (item 1977) handed over to be rung in, a pencil's two strokes on
 * the list: nothing paid yet, the clink's as they hang up */
export function spent(e: { currentTarget: Element }, paid: number | 'asked' | boolean | void) {
  if (paid === 'asked') askedSound()
  else if (typeof paid === 'number' && paid > 0) spendSound()
  else denyShake(e.currentTarget)
}
