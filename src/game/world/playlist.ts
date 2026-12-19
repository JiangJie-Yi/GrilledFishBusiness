/**
 * The speaker's songs (item 1682, the owner's 「hover的這個介面需要有條棒UI可以調整音量大小及選歌，歌曲我等等會放。」): whatever sound files are
 * in public/music/, in the order of their names (a leading number, 01-, 02 , sets the order and isn't shown), played one after another and
 * round again; how loud, 0 to 1. Pure: the list's read and the sound's played in ui/kit/bgmStore and ui/hud/Bgm.
 */
/** the kinds of file the browser plays */
export const SONG_FILE = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i
/** how loud the music plays till it's set (it played at this before item 1682) */
export const DEFAULT_VOLUME = 0.35

/** a volume kept to 0..1; not a number (a saved one gone wrong), the default */
export const clampVolume = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_VOLUME)

/** the songs among a folder's files, in the order of their names (02 before 10, as people count) */
export const songsOf = (files: readonly string[]) =>
  files.filter((f) => SONG_FILE.test(f) && !f.startsWith('.')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))

/** a song's name as shown: its file's name without the kind, the number put first to order it, or the underscores */
export function songName(file: string) {
  const name = file.replace(SONG_FILE, '').replace(/^\d+\s*[-._、)\s]\s*/, '').replace(/_+/g, ' ').trim()
  return name || file.replace(SONG_FILE, '')
}

/** the one `dir` (1: next, -1: before) from `i` of `n`, round from the last to the first and back; none (-1) with no songs */
export const stepSong = (i: number, n: number, dir: number) => (n <= 0 ? -1 : (((Math.max(0, i) + dir) % n) + n) % n)

/** which of the list to play: the one saved last, if it's still there; otherwise the first; none (-1) with no songs */
export function songAt(list: readonly string[], saved: string | null | undefined) {
  const i = saved ? list.indexOf(saved) : -1
  return i >= 0 ? i : list.length ? 0 : -1
}
