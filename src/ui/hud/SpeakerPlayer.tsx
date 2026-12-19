import { memo, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import { tipIn } from '@/data/tipText'
import { musicSays } from '@/game/world/music'
import { songName } from '@/game/world/playlist'
import { HOVER } from '@/scene/interact/hoverGlow'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { usePanelSound } from '@/ui/kit/uiSound'
import { holdPlayer, letPlayerGo, loadBgmList, setBgmOff, setBgmVolume, stepBgmSong, useBgm, usePlayerAim } from '@/ui/kit/bgmStore'

/** the gap between the speaker's top and the card, and the room kept from the window's edges (px) */
const GAP = 10, EDGE = 8
/** where the speaker's top falls on the screen, worked out a frame at a time (none made anew each frame) */
const TOP_ON = new THREE.Vector3(), BOX = new THREE.Box3()

/**
 * (Item 1682, the owner's 「hover的這個介面需要有條棒UI可以調整音量大小及選歌，歌曲我等等會放。」) The speaker's tag, made a little player: the
 * pointer on the speaker puts it up over the speaker's top, where its tag stood, the same paper; it stays while the pointer goes up onto it
 * (a third of a second to get there) and while a bar's being dragged, and goes once the pointer's off both. On it: the music on and off (as
 * a click on the speaker), what the music does, the song before and after and the one playing (each song in public/music/), and how loud, a
 * bar dragged (heard as it's dragged, kept for next time). Hidden while the shop's editor is on.
 */
export const SpeakerPlayer = memo(function SpeakerPlayer({ lang, hidden = false }: { lang: Lang; hidden?: boolean }) {
  const aim = usePlayerAim()
  const { off, volume, list, at } = useBgm()
  const open = !!aim && !hidden
  usePanelSound(open)
  // (the folder asked again each time it comes up: a song just dropped in is on it)
  useEffect(() => { if (open) void loadBgmList() }, [open])
  const el = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  // (over the speaker's top, followed as the camera moves; with no room above it, under it)
  useLayoutEffect(() => {
    if (!open || !aim) return
    let raf = 0, last = ''
    const place = () => {
      const n = el.current
      raf = requestAnimationFrame(place)
      if (!n) return
      BOX.setFromObject(aim.obj)
      if (BOX.isEmpty()) return
      const r = aim.canvas.getBoundingClientRect()
      const cx = (BOX.min.x + BOX.max.x) / 2, cz = (BOX.min.z + BOX.max.z) / 2
      const hi = TOP_ON.set(cx, BOX.max.y, cz).project(aim.camera)
      const x = r.left + ((hi.x + 1) / 2) * r.width, yTop = r.top + ((1 - hi.y) / 2) * r.height
      const w = n.offsetWidth, h = n.offsetHeight
      let y = yTop - GAP - h
      if (y < EDGE) y = r.top + ((1 - TOP_ON.set(cx, BOX.min.y, cz).project(aim.camera).y) / 2) * r.height + GAP
      const left = Math.min(window.innerWidth - EDGE - w, Math.max(EDGE, x - w / 2))
      const at = `translate(${Math.round(left)}px, ${Math.round(y)}px)`
      if (at !== last) { last = at; n.style.transform = at }
    }
    place()
    return () => cancelAnimationFrame(raf)
  }, [open, aim])
  // (a bar let go of off the card: the card goes as the pointer's left it)
  useEffect(() => {
    if (!open) return
    const up = () => {
      if (!dragging.current) return
      dragging.current = false
      if (!el.current?.matches(':hover')) letPlayerGo(250)
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [open])
  if (!open || HOVER.carry) return null
  const n = list?.length ?? 0
  const name = n && at >= 0 ? songName(list![at]) : tl(lang, '店裡的音樂', '店の音楽', 'The shop’s music')
  const pct = Math.round(volume * 100)
  return (
    <div ref={el} className="speaker-player" role="dialog" aria-label={tl(lang, '音箱', 'スピーカー', 'Speaker')}
      onPointerEnter={() => holdPlayer()} onPointerLeave={() => { if (!dragging.current) letPlayerGo(250) }}>
      <div className="sp-head">
        <b className="sp-title">{tl(lang, '音箱', 'スピーカー', 'Speaker')}</b>
        <button type="button" className={`sp-power${off ? '' : ' is-on'}`} onClick={() => setBgmOff(!off)}
          title={off ? tl(lang, '開啟音樂', '音楽をかける', 'Music on') : tl(lang, '關閉音樂', '音楽を止める', 'Music off')}>
          <Glyph id={off ? 'play' : 'pause'} size={12} />
          <span>{off ? tl(lang, '播放', '再生', 'Play') : tl(lang, '暫停', '一時停止', 'Pause')}</span>
        </button>
      </div>
      <small className="sp-buff">{tipIn(musicSays(!off), lang)}</small>
      <div className="sp-song">
        <button type="button" className="sp-step" disabled={n < 2} onClick={() => stepBgmSong(-1)} title={tl(lang, '上一首', '前の曲', 'Previous song')}>
          <Glyph id="back" size={12} />
        </button>
        <FitLine className="sp-name" min={10}>{name}</FitLine>
        <button type="button" className="sp-step" disabled={n < 2} onClick={() => stepBgmSong(1)} title={tl(lang, '下一首', '次の曲', 'Next song')}>
          <Glyph id="skip" size={12} />
        </button>
      </div>
      <label className="sp-volume" title={tl(lang, '音量', '音量', 'Volume')}>
        <Glyph id="volume" size={14} />
        <input type="range" min={0} max={100} step={1} value={pct} style={{ '--sp-fill': `${pct}%` } as CSSProperties}
          onPointerDown={() => { dragging.current = true }}
          onChange={(e) => setBgmVolume(Number(e.currentTarget.value) / 100)} />
        <span className="sp-pct">{pct}</span>
      </label>
      <small className="sp-count">{n > 1 ? tl(lang, `第 ${at + 1} 首，共 ${n} 首`, `${n} 曲中 ${at + 1} 曲目`, `Song ${at + 1} of ${n}`) : tl(lang, '點音箱也能開關音樂', 'スピーカーをクリックでも切り替え', 'Click the speaker to switch it too')}</small>
    </div>
  )
})
