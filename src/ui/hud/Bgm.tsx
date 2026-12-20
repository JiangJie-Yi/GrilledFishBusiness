import { memo, useEffect, useRef } from 'react'
import { bgmFile, getBgm, getBgmOff, loadBgmList, stepBgmSong, useBgm } from '@/ui/kit/bgmStore'
import { sfxMuted, useSfxMuted } from '@/scene/interact/sfx'

/**
 * The shop's background music, from public/music/. (Item 1682, the owner's 「hover的這個介面需要有條棒UI可以調整音量大小及選歌」) every song in
 * the folder (music/list.json, written by vite.config's musicList), one after another and round again (one alone, over and over), as loud
 * as the speaker's card has it, the one chosen there; failing a list (none written, the folder empty), the names it was saved as before, in
 * turn (LateNightTavern.mp3, the owner's; it was IzakayaNight.mp3); with none there, there's no music. It starts off; the speaker on the
 * wall switches it on and off (bgmStore).
 */
const NAMES = ['LateNightTavern.mp3', 'IzakayaNight.mp3', 'izakaya-night.mp3', '居酒屋の夜.mp3', 'izakaya-night.m4a', 'izakaya-night.ogg', 'izakaya-night.wav', 'bgm.mp3']
const urlOf = (n: string) => import.meta.env.BASE_URL + 'music/' + encodeURIComponent(n)

// (item 374: drawn again only as its own props change; it was with every redraw of the page, 3.3 a second)
export const Bgm = memo(function Bgm() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const start = useRef<(() => void) | null>(null)
  // (the clock's mute silences the music too (the owner's): the speaker's own switch left as it was, it plays again unmuted)
  const { off: bgmOff, volume, list, at } = useBgm()
  const muted = useSfxMuted()
  const off = bgmOff || muted
  useEffect(() => {
    const a = new Audio()
    // (nothing fetched till it's played: a song chosen on the card with the music off waits to be heard)
    a.preload = 'none'
    a.volume = getBgm().volume
    let i = 0, fails = 0
    const playing = () => !getBgmOff() && !sfxMuted()
    // (with no list, a file that isn't there (or can't be played) hands over to the next name on the old list; with one, to the next song,
    // once round at most)
    const broken = () => {
      const n = getBgm().list?.length ?? 0
      if (n) { if (++fails < n) stepBgmSong(1); return }
      if (i >= NAMES.length) return
      a.src = urlOf(NAMES[i++])
      a.load()
      if (playing()) a.play().catch(() => {})
    }
    // (a song played through: the next; one alone loops on its own)
    const ended = () => { fails = 0; stepBgmSong(1) }
    a.addEventListener('error', broken)
    a.addEventListener('ended', ended)
    const fine = () => { fails = 0 }
    a.addEventListener('playing', fine)
    // (the file fetched only once it's first switched on: it begins off, and fetched at once it was 4.8 MB of every page's first load, a
    // phone's card page too, for music most never turned on)
    start.current = () => {
      if (a.src) return
      void loadBgmList().then(() => { if (!a.src && !bgmFile()) broken() })
    }
    audio.current = a
    return () => { a.removeEventListener('error', broken); a.removeEventListener('ended', ended); a.removeEventListener('playing', fine); a.pause(); audio.current = null; start.current = null }
  }, [])
  // (the song chosen (on the card, or the last one ended): put on, from its start, playing if the music's on)
  const file = list && at >= 0 ? list[at] : null
  useEffect(() => {
    const a = audio.current
    if (!a || !file) return
    const src = urlOf(file)
    a.loop = (list?.length ?? 0) <= 1
    if (a.src.endsWith(src)) return
    a.src = src
    a.load()
    if (!getBgmOff() && !sfxMuted()) a.play().catch(() => {})
  }, [file, list])
  // (how loud: as the card's bar is dragged)
  useEffect(() => { if (audio.current) audio.current.volume = volume }, [volume])
  // (switched on by a click on the speaker, which is the touch the browser wants before it lets sound start)
  useEffect(() => {
    const a = audio.current
    if (!a) return
    if (off) { a.pause(); return }
    if (!a.src) { start.current?.(); return }
    a.play().catch(() => {})
  }, [off])
  return null
})
