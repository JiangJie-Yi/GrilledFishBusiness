// Whether the shop's background music is playing: shared by the speaker on the wall (which turns it on and off) and the player (ui/Bgm). It
// always begins off. (Item 1682) and how loud, which of the songs in public/music/ (game/world/playlist), and whether the speaker's little
// player card is up and over what.
import { useSyncExternalStore } from 'react'
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { clampVolume, DEFAULT_VOLUME, songAt, songsOf, stepSong } from '@/game/world/playlist'

/** (item 1682) how loud and which song, kept in the browser (a setting of the player's, not the shop's: a new game keeps them) */
const VOLUME_KEY = 'jgs-bgm-volume-1'
const SONG_KEY = 'jgs-bgm-song-1'
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode: for this visit only */ } }

export type BgmState = {
  off: boolean
  volume: number
  /** the songs in public/music/, in order; null till they're first asked for */
  list: readonly string[] | null
  /** which of them plays (-1: none) */
  at: number
}
const saved = read(VOLUME_KEY)
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const BGM = keep(import.meta.hot, 'bgm', {
  state: { off: true, volume: saved === null ? DEFAULT_VOLUME : clampVolume(Number(saved)), list: null, at: -1 } as BgmState,
  subs: new Set<() => void>(),
  aim: null as PlayerAim | null,
  aimSubs: new Set<() => void>(),
  shutAt: 0,
})
const put = (next: Partial<BgmState>) => { BGM.state = { ...BGM.state, ...next }; BGM.subs.forEach((f) => f()) }
const sub = (f: () => void) => { BGM.subs.add(f); return () => { BGM.subs.delete(f) } }

export const getBgmOff = () => BGM.state.off
export const useBgmOff = () => useSyncExternalStore(sub, () => BGM.state.off)
export const setBgmOff = (v: boolean) => { if (v !== BGM.state.off) put({ off: v }) }

export const getBgm = () => BGM.state
export const useBgm = () => useSyncExternalStore(sub, () => BGM.state)
/** how loud, 0..1: heard at once, kept for next time */
export const setBgmVolume = (v: number) => {
  const volume = clampVolume(v)
  if (volume === BGM.state.volume) return
  write(VOLUME_KEY, String(volume))
  put({ volume })
}
/** the song `dir` from the one playing (1: the next, -1: the one before), round from the last to the first */
export const stepBgmSong = (dir: number) => {
  const n = BGM.state.list?.length ?? 0
  if (!n) return
  const at = stepSong(BGM.state.at, n, dir)
  write(SONG_KEY, BGM.state.list![at])
  put({ at })
}
/** the file of the song that plays, or null (none listed) */
export const bgmFile = () => (BGM.state.list && BGM.state.at >= 0 ? BGM.state.list[BGM.state.at] : null)

let asking: Promise<void> | null = null
/** the folder's songs asked for again (when the music's first put on, and each time the speaker's card comes up, so a song dropped in shows
 * there); the one that played kept playing, wherever it's moved to in the list */
export function loadBgmList() {
  if (asking) return asking
  asking = fetch(import.meta.env.BASE_URL + 'music/list.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => [])
    .then((files: unknown) => {
      const list = songsOf(Array.isArray(files) ? files.filter((f): f is string => typeof f === 'string') : [])
      const was = bgmFile()
      if (BGM.state.list && list.join('\n') === BGM.state.list.join('\n')) return
      put({ list, at: songAt(list, was ?? read(SONG_KEY)) })
    })
    .finally(() => { asking = null })
  return asking
}

/** (item 1682) the speaker's card: up over the speaker (`obj`, seen through `camera` on `canvas`) while the pointer's on it or on the card */
export type PlayerAim = { obj: THREE.Object3D; camera: THREE.Camera; canvas: HTMLElement }
const putAim = (a: PlayerAim | null) => { if (a === BGM.aim) return; BGM.aim = a; BGM.aimSubs.forEach((f) => f()) }
export const usePlayerAim = () => useSyncExternalStore((f) => { BGM.aimSubs.add(f); return () => { BGM.aimSubs.delete(f) } }, () => BGM.aim)
/** the pointer's come onto the speaker (or the card): up, or kept up */
export function holdPlayer(a?: PlayerAim) {
  window.clearTimeout(BGM.shutAt)
  // (put up anew only if it's down or over something else: asked on every move over the speaker, it's drawn once)
  if (a && (!BGM.aim || BGM.aim.obj !== a.obj || BGM.aim.camera !== a.camera)) putAim(a)
}
/** the pointer's gone off the speaker (or the card): down after `ms`, time enough to get from the one to the other */
export function letPlayerGo(ms = 350) {
  window.clearTimeout(BGM.shutAt)
  BGM.shutAt = window.setTimeout(() => putAim(null), ms)
}
