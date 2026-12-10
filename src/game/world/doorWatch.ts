// The stock room's wall TV (item 1395, the owner's 「增加一台掛壁電視，可以看門口監控。」): when the front door camera's picture on it is drawn again, how
// the camera sees just now, and the words laid over it. The picture's the shop drawn once more from the camera's lens, so only while it's seen: the
// set on, its screen in the view, turned to the eye and big enough on the page to make anything out; and a few times a second, as a security
// camera's picture goes.
import type { Sky } from './clock'

/** how often the picture's drawn again (times a second): nobody in it, only the lanterns stirring; someone in it (or a cat), and looked at from near a
 * little smoother; how tall on the page (CSS pixels) its screen has to be for it to be drawn at all, and how tall it is from near */
export const WATCH = { idleFps: 3, fps: 8, nearFps: 12, least: 14, near: 160 }

export type WatchSeen = {
  /** the set's on (or just going off: its picture still there as it fades) */
  on: boolean
  /** its screen's in the view, its face to the eye */
  seen: boolean
  /** how tall its screen is on the page (CSS pixels) */
  tall: number
  /** someone was in the picture as it was last drawn */
  about: boolean
  /** how long ago the picture was last drawn (s) */
  since: number
}
/** whether to draw its picture again this frame */
export function drawsNow(s: WatchSeen): boolean {
  if (!s.on || !s.seen || s.tall < WATCH.least) return false
  return s.since >= 1 / (!s.about ? WATCH.idleFps : s.tall >= WATCH.near ? WATCH.nearFps : WATCH.fps)
}

/** whether the camera sees by its own infrared ring just now, in black and white, as a security camera does in the dark: the light gone (dusk to
 * dawn) and the door's lanterns out. While they're lit, the door's in their light, and the picture's in colour */
export const nightSight = (sky: Sky, lanterns: boolean) => (sky === 'dusk' || sky === 'night') && !lanterns

/** the words over the picture: the camera's name; the shop's day and the time (the game's clock) */
export type WatchWords = { name: string; day: string; time: string }
const NAMES = { zh: '門口', ja: '入口', en: 'FRONT DOOR' } as const
const DAYS = { zh: (d: number) => `第 ${d} 天`, ja: (d: number) => `${d}日目`, en: (d: number) => `DAY ${d}` } as const
export type WatchLang = keyof typeof NAMES
export function watchWords(day: number, minute: number, lang: WatchLang): WatchWords {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440, two = (n: number) => String(n).padStart(2, '0')
  return { name: `CAM 1  ${NAMES[lang]}`, day: DAYS[lang](day), time: `${two(Math.floor(m / 60))}:${two(m % 60)}` }
}
/** the recording light's blink: on for the first 0.6 of every second */
export const recOn = (t: number) => t - Math.floor(t) < 0.6
