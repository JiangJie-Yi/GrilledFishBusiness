// What's on the television upstairs (items 612, 613; item 1886: the same channels as the set downstairs, drawn the same, its picture three quarters as many dots: it's the
// smaller set): the picture coming on out of a line and going off into one, a moment's static as the channel's changed, what it's on in the corner a while; the news' words
// running along its foot (downstairs' go by on a strip of their own). Plain canvas drawing (no React, no three): DormRoom puts it on the screen.
import type { Lang } from '@/data/i18n'
import { channelWords, showOn, type Headline, type TvShow } from '@/game/world/doorTv'
import { FACE, PIC_H, PIC_W, TV_STATIC_S, TV_TAG_S, channelTag, staticSnow, type G } from '@/shops/grill/dining/tvBrush'
import { TICK_LABEL, TICK_ROWS, TICK_SPEED, drawOff, drawShow } from '@/shops/grill/dining/doorTvShows'

/** the canvas's size (the screen's 0.63 by 0.35 of the room's metres: 16 by 9 near enough), and how many dots each of those is */
export const TV_W = PIC_W
export const TV_H = PIC_H
export const TV_PIX = 1.5
const W = TV_W, H = TV_H
/** the colour each programme's picture throws about it (the glow round the set) */
export const TV_GLOWS: Record<TvShow, string> = {
  pregame: '#8fd884', baseball: '#8fd884', sports: '#7fb0e8', news: '#7fa6e8', weather: '#6fb3f0', cooking: '#ffd29a', ocean: '#4aa6e8', coded: '#f08ab8',
}
/** how long the picture takes to come on out of a line, to go off into one (s), and how often it's drawn while nothing's changing (a second) */
export const TV_ON_S = 0.28
export const TV_OFF_S = 0.3
export const TV_FPS = 8
/** the clock and the words as they stand (DormRoom's, each time it's drawn) */
export type TvClock = { day: number; minute: number; lang: Lang }

const GAP = 44
/** the news' headlines running along its foot, right of their label */
function runningWords(g: G, list: readonly Headline[], lang: Lang, t: number) {
  const x0 = Math.round(W * TICK_LABEL)
  g.save()
  g.beginPath(); g.rect(x0, H - TICK_ROWS, W - x0, TICK_ROWS); g.clip()
  g.font = `600 19px ${FACE[lang]}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'
  const wide = list.map((h) => g.measureText(h.text).width + GAP), all = wide.reduce((a, b) => a + b, 0)
  if (all > 0) for (let x = x0 - ((t * TICK_SPEED) % all), i = 0; x < W; x += wide[i % wide.length], i++) if (x + wide[i % wide.length] > x0) g.fillText(list[i % list.length].text, x, H - TICK_ROWS / 2 + 1)
  g.restore()
}
/** (item 1960) what's on it: the channel, or, the game console on, whatever that draws (`play`) */
type Play = ((g: G) => void) | undefined
function picture(g: G, ch: number, t: number, c: TvClock, play?: Play) {
  if (play) { play(g); return }
  const air = drawShow(g, showOn(ch, c.minute), c.day, c.minute, t, c.lang, true)
  if (air.ticker && air.list) runningWords(g, air.list, c.lang, t)
}
/** a channel's picture squeezed toward the middle's line (`k` 1: whole, toward 0: a line), white over it by `flash` */
function squeezed(g: G, ch: number, t: number, k: number, flash: number, c: TvClock, play?: Play) {
  g.fillStyle = '#000000'; g.fillRect(0, 0, W, H)
  g.save()
  g.translate(0, H / 2); g.scale(1, Math.max(0.012, k)); g.translate(0, -H / 2)
  picture(g, ch, t, c, play)
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash.toFixed(3)})`; g.fillRect(0, 0, W, H) }
  g.restore()
}

/** the set as it is: on or off, its channel, when it was last switched on or off and when its channel was last changed (s, the same clock
 * as `t`) */
export type TvPicture = { on: boolean; ch: number; onAt: number; offAt: number; chAt: number }
/** whether the picture's moving fast just now (coming on, going off, static): drawn every frame then, else a dozen times a second */
export const tvBusy = (tv: TvPicture, t: number) => (tv.on ? t - tv.onAt < TV_ON_S || t - tv.chAt < TV_STATIC_S : t - tv.offAt < TV_OFF_S)
/** the screen drawn as it is at `t` */
export function drawTv(g: G, tv: TvPicture, t: number, c: TvClock, play?: Play) {
  const ch = tv.ch
  if (!tv.on) {
    const k = (t - tv.offAt) / TV_OFF_S
    if (k >= 1 || k < 0) { drawOff(g); return }
    // (going off: the picture squeezed into a bright line across, then the line drawn in to a point and gone)
    if (k < 0.6) { squeezed(g, ch, t, 1 - k / 0.6, (k / 0.6) * 0.8, c, play); return }
    g.fillStyle = '#000000'; g.fillRect(0, 0, W, H)
    const u = (k - 0.6) / 0.4, len = W * (1 - u) * 0.9 + 3
    g.fillStyle = `rgba(255,255,255,${(1 - u * 0.7).toFixed(3)})`
    g.fillRect(W / 2 - len / 2, H / 2 - 1.5, len, 3)
    return
  }
  const on = (t - tv.onAt) / TV_ON_S
  // (coming on: out of a bright line across to the whole picture, its white going off it)
  if (on < 1) { const e = 1 - (1 - on) ** 3; squeezed(g, ch, t, e, (1 - e) * 0.75, c, play); return }
  if (t - tv.chAt < TV_STATIC_S) staticSnow(g, t)
  else picture(g, ch, t, c, play)
  if (!play && Math.min(t - tv.chAt, t - tv.onAt) < TV_TAG_S) channelTag(g, channelWords(ch, c.minute, c.lang), c.lang)
}
