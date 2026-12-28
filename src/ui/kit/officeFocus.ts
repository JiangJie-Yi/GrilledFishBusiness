import { keep } from '@/game/system/hotKeep'
/**
 * (item 1224, the owner's, 2026-12-06: 「當員工有提出問題時，應出現button可直接link」) A staff member's request in the day's log linked to where
 * it's answered in the office: asking to live upstairs (item 1158), answered on their card under 人事; her asking to stay (item 696), under
 * 關係. The log's line has a button (app/chatLog): pressed, the office opens on that tab, their card's brought into view and lit a moment
 * (Office), 關係 shows her (Relations). Which one was last asked for, and when (performance.now(), so each press lights it again).
 */
// (`mood`: one so unhappy they may quit (autoPilot's warning): nothing to answer, their card on 人事 to see to them on (praise, a rest, the
// staff dinner over the cards))
// (item 1960: `row`: two living upstairs at odds, the owner may sit them down (`other`: whom they're at odds with); `three`: two of them asking the owner which it's to be: both on 關係)
export type StaffAsk = 'lodge' | 'stay' | 'mood' | 'row' | 'three'
export type AskLink = { staff: string; ask: StaffAsk; other?: string }

// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
export const OFFICE_FOCUS: { staff: string | null; ask: StaffAsk | null; at: number } = keep(import.meta.hot, 'OFFICE_FOCUS', { staff: null, ask: null, at: 0 })
const subs = keep(import.meta.hot, 'subs', new Set<() => void>())

/** a request's card asked for from the log */
export function focusOffice(l: AskLink) {
  OFFICE_FOCUS.staff = l.staff
  OFFICE_FOCUS.ask = l.ask
  OFFICE_FOCUS.at = performance.now()
  subs.forEach((f) => f())
}
export const onOfficeFocus = (f: () => void) => {
  subs.add(f)
  return () => { subs.delete(f) }
}
export const officeFocusAt = () => OFFICE_FOCUS.at
/** (item 2024) the kitchen's page asked for at one of its three (`view`), as the day's tip on the new dishes does: the second chef's own, to have them made (panels/Notebook) */
export type BookView = 'menu' | 'off' | 'chef'
export const BOOK_AT: { view: BookView; at: number } = keep(import.meta.hot, 'BOOK_AT', { view: 'menu', at: -1e9 })
export function bookAt(view: BookView) {
  BOOK_AT.view = view
  BOOK_AT.at = performance.now()
  subs.forEach((f) => f())
}
export const bookAskedAt = () => BOOK_AT.at
/** the one asked for just now; none once that's a moment ago */
export const bookAsked = (): BookView | null => (performance.now() - BOOK_AT.at < 3000 ? BOOK_AT.view : null)
/** the office's tab a request's answered on */
export const askTab = (ask: StaffAsk): 'staff' | 'bonds' => (ask === 'stay' || ask === 'row' || ask === 'three' ? 'bonds' : 'staff')
/** whether a request's still waiting for its answer (their rota's: `lodgeAsk` set, `compAsk` 0 or more); one unhappy, while they're still
 * with the shop. (item 1960) `hearts`: whether two can be sat down yet today, whether the owner's still to answer the two of them */
export const askOpen = (l: AskLink, rota: { lodgeAsk?: number; compAsk?: number } | undefined, hearts?: { row: (a: string, b: string) => boolean; three: boolean }) =>
  !!rota && (l.ask === 'lodge' ? rota.lodgeAsk !== undefined : l.ask === 'stay' ? (rota.compAsk ?? -1) >= 0 : l.ask === 'row' ? !!hearts?.row(l.staff, l.other ?? '') : l.ask === 'three' ? !!hearts?.three : true)
