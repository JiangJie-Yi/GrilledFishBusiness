// The game's save point (item 1671, the owner's 「然後遊戲進度的依照會一照前一天的結束來做存儲，也就是實際打烊盈餘結算後會做存儲，左上角LOGO下方
// 會轉圈提示，icon+自動存儲中..。」): the game's progress is written in one go at two moments only: a new game's start (once, so a reload before
// its first day's end is the same start, the same applicants, not a new game drawn at random) and each business day's end, right after its
// closing sheet's booked. Never as it goes: item 1480 wrote the game every 4 s and as the page was hidden or left, and the drinks, the
// reviews, the meter, the tissues, the owner's tiredness, the candle each under its own key the moment they changed, so a reload could go on
// with one moment's drinks and another's books. The settings (the language, the quality, the sound, the panels' places, the editor's, the
// guide's flags) are still kept the moment they change, by their own code, and nothing here touches them.
//
// Pure: each part of the progress is registered here by whoever holds it (its key and its text now), and what's written is handed to a
// Shelf (the page's localStorage in the game: ui/kit/saveStore; a test's map).
import { keep } from '@/game/system/hotKeep'
import type { Lang } from '@/data/i18n'

/** a store of text by key: the page's localStorage or sessionStorage, or a test's */
export type Shelf = { getItem(key: string): string | null; setItem(key: string, text: string): void; removeItem(key: string): void }

/** why the progress is written: a new game's start, or a business day's end (its closing sheet booked) */
export type SaveWhy = 'start' | 'close'

/** the moments the game might be written at: as it goes (a tick of the clock, something changed, the page hidden, the page left), or at a
 * save point; only the save points' are kept */
export type Moment = SaveWhy | 'tick' | 'change' | 'hidden' | 'leave'

/** whether the progress is written at this moment: at a save point only */
export const writesProgress = (m: Moment): m is SaveWhy => m === 'start' || m === 'close'

/** each part of the progress by its key: its text now (null: none, the key taken away), for the save point `why` */
export const SAVE_PARTS = keep(import.meta.hot, 'SAVE_PARTS', new Map<string, (why: SaveWhy) => string | null>())

/** a part of the progress kept at the save points, by its owner (once; a hot update's fresh copy takes the old one's place); undone by what
 * it returns (only if it's still this one) */
export function keepsInSave(key: string, text: (why: SaveWhy) => string | null) {
  SAVE_PARTS.set(key, text)
  return () => { if (SAVE_PARTS.get(key) === text) SAVE_PARTS.delete(key) }
}

/** every part's text now, by its key (`skip`: one left out); one that can't be told (its owner's code failing) fails the whole of it: no save
 * of some parts and not others */
export function partsNow(why: SaveWhy, skip?: string): Record<string, string | null> {
  const out: Record<string, string | null> = {}
  for (const [key, text] of SAVE_PARTS) if (key !== skip) out[key] = text(why)
  return out
}

/**
 * The progress written in one go: each key its text (null: taken away). If one of them can't be written (the browser's storage full), those
 * written already are put back as they were, so what's kept is the whole of the last save or the whole of this one, never some of each.
 * Returns whether it was kept.
 */
export function commitSave(shelf: Shelf, parts: Record<string, string | null>): boolean {
  const keys = Object.keys(parts)
  const was = new Map<string, string | null>()
  try {
    for (const k of keys) was.set(k, shelf.getItem(k))
  } catch {
    return false
  }
  const done: string[] = []
  try {
    for (const k of keys) {
      const text = parts[k]
      if (text === null) shelf.removeItem(k)
      else shelf.setItem(k, text)
      done.push(k)
    }
    return true
  } catch {
    for (const k of done.reverse()) {
      const old = was.get(k) ?? null
      try {
        if (old === null) shelf.removeItem(k)
        else shelf.setItem(k, old)
      } catch {
        // (as far as it goes)
      }
    }
    return false
  }
}

/** a part's text as the game goes on with it: this tab's, kept the moment its 3D view was lost (game/resume, with the game's own), over what's
 * kept between visits (the last save point's): the two never mixed */
export const partOf = (key: string, tab: Readonly<Record<string, unknown>> | null | undefined, kept: string | null): string | null => {
  const t = tab?.[key]
  return typeof t === 'string' ? t : kept
}

/** the language the game opens in: the player's last choice (a setting, kept the moment it's changed), else an older save's (item 1480 kept
 * it with the game's, written as it went), else Chinese */
export function langAtStart(kept: string | null, saved?: { lang?: unknown } | null): Lang {
  const ok = (x: unknown): x is Lang => x === 'zh' || x === 'ja' || x === 'en'
  if (ok(kept)) return kept
  const s = saved?.lang
  return ok(s) ? s : 'zh'
}

/** what a kept game was written as: at a new game's start, at a day's end, or by an older version of the game as it went (item 1480's, read
 * all the same: its shape is this one's, less `why`); null, none kept */
export const savedAs = (saved: { why?: unknown } | null | undefined): SaveWhy | 'older' | null =>
  !saved ? null : saved.why === 'start' || saved.why === 'close' ? saved.why : 'older'

/** the save point's tag under the shop's sign (ui/hud/AutoSaveTag, styles/autosave.css): up at least this long (ms; the writing itself is
 * instant, the tag's there to be seen), then fading out over SAVE_TAG_FADE_MS */
export const SAVE_TAG_MS = 1200
export const SAVE_TAG_FADE_MS = 400
