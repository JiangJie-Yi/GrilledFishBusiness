// What the shop's doing to get ready while it loads (item 175, the first look: a wait with something happening in it reads shorter than a
// bare percentage): a line for each stretch of the progress, in the order a shop's opened, the last one held till the veil lifts.

/** [from this percentage, the line] in order */
export const LOADING_LINES: readonly [number, string][] = [
  [0, '炭火點起來了'],
  [15, '今天的魚剛送到'],
  [35, '擦亮吧台，擺好醬油碟'],
  // (item 592: the long stretch after the first files, the models made ready, split between two; from 46%: from 50 the built game never
  // showed it, its 50 to 54% all inside the stretch the page is held up (the Tester's, 0 times in 6))
  [46, '魚一尾尾穿上燒烤串'],
  [55, '掛上暖簾，點亮魚燈'],
  [75, '大廚磨好了刀'],
  [92, '等第一位客人上門'],
]

/** which line is for how far it's come (0..100), by its place in the list; before anything's counted, the first */
export function lineIndex(pct: number | null): number {
  if (pct === null || !Number.isFinite(pct)) return 0
  let at = 0
  LOADING_LINES.forEach(([from], i) => { if (pct >= from) at = i })
  return at
}
/** the line for how far it's come (0..100); before anything's counted, the first */
export const loadingLine = (pct: number | null): string => LOADING_LINES[lineIndex(pct)][1]

/** the least a line's up before the next (s) (item 592: the first files come in a burst, 16% to 45% in half a second, and their lines went
 * by unread, one of them 0.4 s) */
export const LINE_MIN_S = 0.9
/** the line to show next (its place) after the one shown (`shown`) has been up `held` seconds: on toward the one for how far it's come, a
 * line at a time and each up LINE_MIN_S at the least; never back */
export function lineStep(shown: number, pct: number | null, held: number): number {
  return lineIndex(pct) > shown && held >= LINE_MIN_S ? shown + 1 : shown
}

/**
 * (item 1845) What the veil says, the bar and its lines put away, once the 3D view behind it is gone before it ever came in and nothing more is to
 * come; null while nothing's wrong. `broke`: what the view broke on, in the error's own words (a model that isn't there, a part that threw); `lost`:
 * the browser took the view away, and the page loads itself again in a few seconds (app/screen/AppCanvas). It waited on for good, the card that tells
 * of it unseen beneath it.
 */
export function loadingTrouble(broke: string | null, lost: boolean): string | null {
  if (lost) return '3D 畫面中斷了，正在自動重新載入'
  if (broke === null) return null
  // (loading the page again is no help with this one: the card's own words for it, ui/screens/Crash)
  if (/WebGL/i.test(broke)) return '這個瀏覽器現在打不開 3D 畫面，請把瀏覽器整個關掉再打開'
  // (fiber's useLoader's words for a file that didn't come, or couldn't be read)
  if (/^Could not load /.test(broke)) return '有檔案沒有載入成功，請重新載入看看'
  return '3D 畫面出錯了，請重新載入看看'
}

/**
 * (item 1845) What it says under the bar once nothing's come in for a while (ui/screens/LoadingScreen's STALL_MS), `failed` of its files told of as missing. What's in the brackets is for whoever's
 * working on the game (`dev`, the page off the dev server): a player on a slow connection had it too, and it's nothing they can do anything about.
 */
export const stuckWords = (failed: number, dev: boolean) =>
  (failed > 0 ? `有 ${failed} 個檔案沒有載入成功` : '載入好像卡住了') + (dev ? '（可能是模型正在更新，或開發伺服器在重啟）' : failed > 0 ? '，請重新載入看看' : '，網路慢的話可以再等一下')
