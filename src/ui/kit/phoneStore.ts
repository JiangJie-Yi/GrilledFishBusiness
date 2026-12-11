// The orders on the shop's phone (item 1403), the day's, the latest first: put on it by the shop (till/phoneState) and shown by its list (ui/panels/PhoneOrders),
// which a click on the phone opens. Kept here and not in the page's state: the shop changes it as it goes, and only the list draws it.
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'
import { marked, rungIn, type PhoneOrder } from '@/game/guests/phoneOrders'

const S = keep(import.meta.hot, 'PHONE_STORE', { list: [] as readonly PhoneOrder[], open: false, paused: false, subs: new Set<() => void>() })
const changed = () => S.subs.forEach((f) => f())
const sub = (f: () => void) => { S.subs.add(f); return () => { S.subs.delete(f) } }
export const phoneList = () => S.list
export const phoneOpen = () => S.open
/** whether the player's said to take none for now (the kitchen full): till they say so, or the next day's opening */
export const phonePaused = () => S.paused
export const usePhoneList = () => useSyncExternalStore(sub, phoneList)
export const usePhoneOpen = () => useSyncExternalStore(sub, phoneOpen)
export const usePhonePaused = () => useSyncExternalStore(sub, phonePaused)
export function openPhone(on: boolean) { if (S.open !== on) { S.open = on; changed() } }
export function pausePhone(on: boolean) { if (S.paused !== on) { S.paused = on; changed() } }
/** one rings (a new one, at the game's minute `at`) */
export function phoneRung(id: number, by: PhoneOrder['by'], at: number) { S.list = rungIn(S.list, id, by, at); changed() }
/** one of them changed */
export function phoneMark(id: number, what: Parameters<typeof marked>[2]) { const was = S.list; S.list = marked(was, id, what); if (S.list !== was) changed() }
/** a new day's business: none on it yet, and taking them */
export function phoneClear() { if (S.list.length || S.paused) { S.list = []; S.paused = false; changed() } }
