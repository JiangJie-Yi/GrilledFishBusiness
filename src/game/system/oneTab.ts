// (item 2045) The same shop open in two tabs of one browser: each used to write its own day's end over the other's, and whichever was shut last kept its days. The save is one tab's at
// a time: the newest opened says it's its own as it comes up, the others go on without saving and say so (ui/hud/TabNotice), till it's taken back in one of them.

/** what the tabs say to one another: the save's mine; I'm shut (`saved`: having written it since it was mine) */
export type TabWord = { t: 'mine' | 'gone'; id: string; saved?: boolean }
/** a tab: who it is; which other one has the save (null: it's here); whether this one's written it since it was its own */
export type TabState = { id: string; elsewhere: string | null; saved: boolean }
export const newTab = (id: string): TabState => ({ id, elsewhere: null, saved: false })
/** the save taken here: as the page comes up, or by hand (said to the others as `mine`) */
export const takesSave = (s: TabState): TabState => ({ ...s, elsewhere: null, saved: false })
/** a day's end written here */
export const wroteSave = (s: TabState): TabState => (s.saved ? s : { ...s, saved: true })
/** what a tab makes of another's word: the save's there now; or that one's shut without having written it, and it's here again (written there, it's further on than this tab is: left till
 * it's taken back by hand) */
export function hearsTab(s: TabState, word: unknown): TabState {
  const w = word as Partial<TabWord> | null
  if (!w || typeof w.id !== 'string' || w.id === s.id) return s
  if (w.t === 'mine') return s.elsewhere === w.id ? s : { ...s, elsewhere: w.id }
  if (w.t === 'gone' && s.elsewhere === w.id && !w.saved) return { ...s, elsewhere: null }
  return s
}
