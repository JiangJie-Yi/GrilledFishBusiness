// The loading veil's look (item 798), one and the same before the app's code has come and after: vite.config.ts (bootLook) writes the page's
// first placeholder (index.html's #boot) from these, with src/styles/loading.css put in its head, and ui/screens/LoadingScreen draws them
// again once the app's here, so the one takes the other's place unseen. Plain strings and numbers (no React, no DOM): Node reads them too.
import { FISH_EMBLEM } from './fishEmblem.ts'

/** the embers going up from the grill below: three sheets of them, each its own speed (loading.css .loading-embers) */
export const EMBER_SHEETS = 3

/**
 * The page's first placeholder (index.html's #boot, inside #root till the app's drawn there): the veil as it stands before anything's
 * counted, the embers and the fish on the coals as the app has them (no noren over them, no name under: item 1073, the owner's 「這個拿掉」;
 * no 日式烤魚 over the bar either: item 1228, the owner's 「標題可以拿掉」),
 * the bar's glow going to and fro (it can't know how far), and
 * a word and a button that come up when nothing's come for a while (index.html's own script).
 */
export function bootMarkup(): string {
  return '<div class="loading-embers" aria-hidden="true">' + '<i></i>'.repeat(EMBER_SHEETS) + '</div>'
    + '<div class="loading-stage">'
    + '<div class="fish-emblem-wrap">' + FISH_EMBLEM + '</div>'
    + '<div class="loading-board"><div class="loading-bar"><i></i></div><p><span>開店準備中…</span></p></div>'
    + '<div class="loading-stuck"><p>載入好像卡住了</p>'
    + '<button type="button" onclick="location.replace(location.pathname + \'?v=\' + Date.now())">重新載入</button></div>'
    + '</div>'
}
