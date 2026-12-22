// (item 1828, the owner's 「按 G 的開發者模式新增角色動作編輯功能，讓我可以自己編輯角色的動作」) Developer mode's motion editor: along the foot of the
// screen between its two panels, the staff's motions, each as its joints' curves over its time. A curve's points are dragged where they are: along
// for when, up and down for how much; and the figure on the viewer's stage is taken hold of itself (motionPlayer's PoseHolds). What's changed is
// played in the shop at once and kept in the browser; copied out, it's what goes into game/staff/crewMotions for everyone.
import { memo, useEffect, useReducer, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { tl, type Lang } from '@/data/i18n'
import { EASES, easeOf, tidyTrack, trackAt, type Channel, type Ease, type Key, type Motion, type Track } from '@/game/staff/acting'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { usePanelSound } from '@/ui/kit/uiSound'
import { HISTORY, HOLD_C, keepChange, NEAR, PLAY, stepBack, withKey } from './motionPlayer'
import { allChanges, type Rig } from './motionRigs'

const EASE_NAMES: Record<Ease, [string, string, string]> = { soft: ['柔和', 'なめらか', 'Smooth'], snap: ['俐落', 'すばやく', 'Snappy'], hit: ['使勁', '打ち込む', 'Hit'], over: ['彈過頭', '行き過ぎる', 'Overshoot'], even: ['等速', '一定', 'Steady'], hold: ['停住', '止める', 'Hold'] }
/** a lane's height in px: a joint that isn't moved, one that is, the one being worked on; and how much a lane shows either way: a little over the most
 * its own curve goes to (never less than a tenth of the joint's reach), so a small move's seen as well as a big one */
const BARE = 15, LANE = 28, WIDE = 72
const spanOf = (track: Track, reach: number) => Math.min(reach, Math.max(reach * 0.1, 1.3 * track.reduce((m, k) => Math.max(m, Math.abs(k.v)), 0)))
/** an amount's place up and down a lane `h` high showing `span` either way, and how much of it a pixel is */
const yOf = (span: number, v: number, h: number) => h / 2 - Math.max(-1, Math.min(1, v / span)) * (h / 2 - 4)
const perPx = (span: number, h: number) => span / (h / 2 - 4)

/** a joint's curve over the motion's time, with its points: double-clicked where there's none, a new one */
const Lane = memo(function Lane({ c, track, span, loop, picked, color, h, grab, add }: { c: Channel; track: Track; span: number; loop: boolean; picked: number; color: string; h: number
  grab: (c: Channel, i: number, e: React.PointerEvent, h: number, span: number) => void; add: (c: Channel, t: number) => void }) {
  const d = track.length ? Array.from({ length: 81 }, (_, i) => `${i ? 'L' : 'M'}${(i / 80) * 100} ${yOf(span, trackAt(track, i / 80, loop), h).toFixed(2)}`).join('') : ''
  return (
    <div className="mo-lane" style={{ height: h }} onDoubleClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); add(c, (e.clientX - r.left) / r.width) }}>
      <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden="true"><path d={`M0 ${h / 2}H100`} className="mo-zero" />{d && <path d={d} style={{ stroke: color }} />}</svg>
      {track.map((k, i) => (
        <button key={i} type="button" className={`mo-key${picked === i ? ' is-on' : ''}`} style={{ left: `${k.t * 100}%`, top: yOf(span, k.v, h), color }} tabIndex={-1} aria-label={`${Math.round(k.t * 100)}%`} onPointerDown={(e) => grab(c, i, e, h, span)} />
      ))}
    </div>
  )
})

export function MotionEditor({ lang, rig, close }: { lang: Lang; rig: Rig; close: () => void }) {
  usePanelSound(true)
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => rig.on(again), [rig])
  // (opened on whoever's on the stage: the staff's motions or the customers' (this one's made anew for each, CharacterViewer's key))
  useState(() => { PLAY.rig = rig; PLAY.id = rig.first; PLAY.t = 0; return 0 })
  useEffect(() => { PLAY.on = true; PLAY.going = true; return () => { PLAY.on = false } }, [])
  const [picked, setPicked] = useState<{ c: Channel; i: number } | null>(null)
  const [copied, setCopied] = useState(false)
  /** the joint opened up to work on: whose point was last let go of (not as it's taken hold of: the lanes would move under the pointer) */
  const [wide, setWide] = useState<Channel | null>(null)
  /** (a lane shows as much as it did when its point was taken hold of, till it's let go of: fitted afresh as it's dragged, it'd slide away) */
  const [held, setHeld] = useState<{ c: Channel; span: number } | null>(null)
  const lanes = useRef<HTMLDivElement>(null)
  const id = PLAY.id, m = rig.of(id), old = rig.changed(id) ? null : rig.old(id), { reach } = rig
  const rows = rig.joints.flatMap((g) => g.rows)
  const name = (x: { zh: string; ja: string; en: string }) => tl(lang, x.zh, x.ja, x.en)
  const key: Key | undefined = picked ? m.tracks[picked.c]?.[picked.i] : undefined
  const choose = (x: string) => { PLAY.id = x; PLAY.t = 0; PLAY.going = true; setPicked(null); setWide(null); again() }
  const put = (now: Motion) => { keepChange(rig, id, rig.changed(id) ? m : null, now); again() }
  /** a track of this motion made over by `f`, its picked point still picked */
  const change = (c: Channel, f: (k: Key[]) => Key[]): Motion => ({ ...m, tracks: { ...m.tracks, [c]: tidyTrack(c, f([...(m.tracks[c] ?? [])]), reach) } })
  const grab = (c: Channel, i: number, e: React.PointerEvent, h: number, span: number) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    setPicked({ c, i })
    setHeld({ c, span })
    const was = rig.changed(id) ? m : null, k0 = m.tracks[c]![i], rest = m.tracks[c]!.filter((_, j) => j !== i)
    const w = lanes.current!.getBoundingClientRect().width, x0 = e.clientX, y0 = e.clientY
    // (an end of a motion that isn't a round stays the end: only how much is changed)
    const end = !m.loop && (k0.t === 0 || k0.t === 1)
    let now: Motion | null = null
    PLAY.going = false
    PLAY.t = k0.t
    const move = (p: PointerEvent) => {
      const t = end ? k0.t : Math.min(1, Math.max(0, k0.t + (p.clientX - x0) / w)), v = Math.max(-reach[c], Math.min(reach[c], k0.v - (p.clientY - y0) * perPx(span, h)))
      if (rest.some((k) => Math.abs(k.t - t) < NEAR)) return
      const track = tidyTrack(c, [...rest, { ...k0, t, v }], reach)
      now = { ...m, tracks: { ...m.tracks, [c]: track } }
      PLAY.t = t
      setPicked({ c, i: track.findIndex((k) => Math.abs(k.t - t) < 1e-6) })
      rig.set(id, now, false)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      if (now) keepChange(rig, id, was, now)
      setWide(c)
      setHeld(null)
      again()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const add = (c: Channel, t: number) => {
    const now = withKey(m, c, t, trackAt(m.tracks[c] ?? [], t, m.loop), reach)
    PLAY.going = false
    PLAY.t = t
    put(now)
    setPicked({ c, i: now.tracks[c]!.findIndex((k) => Math.abs(k.t - t) < NEAR) })
    setWide(c)
  }
  const scrub = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const to = (x: number) => { PLAY.t = Math.min(1, Math.max(0, (x - r.left) / r.width)) }
    PLAY.going = false
    to(e.clientX)
    again()
    const move = (p: PointerEvent) => to(p.clientX), up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const copy = () => {
    void navigator.clipboard?.writeText(JSON.stringify(allChanges(), (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }
  const anyChanged = Object.keys(allChanges()).length > 0
  return createPortal(
    <section className="mo-dock" aria-label={tl(lang, '動作編輯', 'モーション編集', 'Motion editor')}>
      <header className="mo-head">
        <b>{tl(lang, '動作編輯', '動き編集', 'Motion editor')}</b>
        <button type="button" className="mo-play" aria-label={PLAY.going ? tl(lang, '暫停', '一時停止', 'Pause') : tl(lang, '播放', '再生', 'Play')} title={PLAY.going ? tl(lang, '暫停', '一時停止', 'Pause') : tl(lang, '播放', '再生', 'Play')}
          onClick={() => { PLAY.going = !PLAY.going; if (PLAY.going && PLAY.t >= 1) PLAY.t = 0; again() }}><Glyph id={PLAY.going ? 'pause' : 'play'} size={13} /></button>
        <div className="mo-rates">{([0.25, 0.5, 1] as const).map((r) => <button key={r} type="button" className={PLAY.rate === r ? 'is-on' : ''} aria-pressed={PLAY.rate === r} onClick={() => { PLAY.rate = r; again() }}>{r === 1 ? tl(lang, '原速', '1×', '1×') : r === 0.5 ? '½' : '¼'}</button>)}</div>
        {rig.timed(id) && <label className="mo-long">{tl(lang, '一次幾秒', '1回の秒数', 'Seconds')}<input type="number" min={0.2} max={10} step={0.1} value={Number(m.s.toFixed(2))} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => { const s = Number(e.target.value); if (s >= 0.1 && s <= 20) put({ ...m, s }) }} /></label>}
        <span className="mo-gap" />
        <button type="button" className="char-btn" disabled={!HISTORY.done.length} onClick={() => { stepBack(false); setPicked(null); again() }}><Glyph id="undo" size={13} />{tl(lang, '復原', '元に戻す', 'Undo')}</button>
        <button type="button" className="char-btn" disabled={!HISTORY.undone.length} onClick={() => { stepBack(true); setPicked(null); again() }}>{tl(lang, '重做', 'やり直す', 'Redo')}</button>
        <button type="button" className="char-btn" disabled={!rig.changed(id)} title={tl(lang, '還原這個動作', 'この動作を元に戻す', 'Put this motion back to the shop’s own')} onClick={() => { keepChange(rig, id, m, null); setPicked(null); again() }}>{tl(lang, '還原這個動作', 'リセット', 'Reset')}</button>
        <button type="button" className="char-btn" disabled={!anyChanged} title={tl(lang, '複製改過的動作，貼給 Claude 寫成店裡的預設', '変えた動作をコピーします。Claude に貼ると店の標準になります', 'Copy what you changed: pasted to Claude, it becomes the shop’s own')} onClick={copy}>{copied ? tl(lang, '已複製', 'コピー済み', 'Copied') : tl(lang, '複製數值', 'コピー', 'Copy values')}</button>
        <button type="button" className="char-view-fold char-view-x" onClick={close} title={tl(lang, '關閉動作編輯', 'モーション編集を閉じる', 'Close the motion editor')} aria-label={tl(lang, '關閉動作編輯', 'モーション編集を閉じる', 'Close the motion editor')}><Glyph id="close" /></button>
      </header>
      <div className="mo-body">
        <nav className="mo-list">
          {rig.groups.map((g) => (
            <div key={g.en}><h4>{name(g)}</h4>
              {g.motions.map((x) => <button key={x.id} type="button" className={`${x.id === id ? 'is-on' : ''}${rig.changed(x.id) ? ' is-changed' : rig.old(x.id) ? ' has-old' : ''}`} aria-pressed={x.id === id} title={rig.old(x.id) ? tl(lang, `${x.zh}（留著舊版的調整）`, `${x.ja}（前の版の調整あり）`, `${x.en} (earlier edit kept)`) : name(x)} onClick={() => choose(x.id)}><FitLine min={9}>{name(x)}</FitLine></button>)}
            </div>
          ))}
        </nav>
        <div className="mo-sheet">
          <div className="mo-ruler"><i /><div onPointerDown={scrub}>{[0, 25, 50, 75, 100].map((p) => <span key={p} style={{ left: `${p}%` }}>{((m.s * p) / 100).toFixed(2)}</span>)}</div></div>
          <div className="mo-rows"><div className="mo-lanes">
            {rig.joints.filter((g) => !rig.fixed(id, g.hold)).map((g) => (
              <div key={g.hold} className="mo-group" style={{ '--hold': HOLD_C[g.hold] } as React.CSSProperties}>
                <h4>{name(g)}</h4>
                {g.rows.map((r) => (
                  <div key={r.c} className={`mo-row${m.tracks[r.c]?.length ? '' : ' is-bare'}`}>
                    <button type="button" className="mo-name" aria-expanded={wide === r.c} onClick={() => setWide(wide === r.c ? null : r.c)}><FitLine min={10}>{name(r)}</FitLine></button>
                    <Lane c={r.c} track={m.tracks[r.c] ?? NONE} span={held?.c === r.c ? held.span : spanOf(m.tracks[r.c] ?? NONE, reach[r.c])} loop={!!m.loop} picked={picked?.c === r.c ? picked.i : -1} color={HOLD_C[g.hold]} h={wide === r.c ? WIDE : m.tracks[r.c]?.length ? LANE : BARE} grab={grab} add={add} />
                  </div>
                ))}
              </div>
            ))}
            <div className="mo-heads" ref={lanes}><i ref={(el) => { PLAY.head = el }} /></div>
          </div></div>
        </div>
        <div className="mo-key-card">
          {key && picked ? (
            <>
              <h4>{name(rows.find((r) => r.c === picked.c)!)}<span>{(key.t * m.s).toFixed(2)} {tl(lang, '秒', '秒', 's')}</span></h4>
              <input type="range" min={-1} max={1} step={0.01} value={key.v / reach[picked.c]} aria-label={tl(lang, '動多少', '動きの量', 'How much')} onChange={(e) => { const v = Number(e.target.value) * reach[picked.c]; PLAY.going = false; PLAY.t = key.t; put(change(picked.c, (k) => k.map((x, j) => (j === picked.i ? { ...x, v } : x)))) }} />
              {rig.eases && <><p>{tl(lang, '怎麼過來', 'つなぎ方', 'How it gets here')}</p>
              <div className="mo-eases">{EASES.map((x) => (
                <button key={x} type="button" className={(key.e ?? 'soft') === x ? 'is-on' : ''} aria-pressed={(key.e ?? 'soft') === x} title={tl(lang, ...EASE_NAMES[x])} aria-label={tl(lang, ...EASE_NAMES[x])}
                  onClick={() => { put(change(picked.c, (k) => k.map((y, j) => (j === picked.i ? { ...y, e: x } : y)))); PLAY.t = 0; PLAY.going = true }}>
                  <svg viewBox="-2 -5 28 28" aria-hidden="true"><path d={Array.from({ length: 21 }, (_, i) => `${i ? 'L' : 'M'}${(i / 20) * 24} ${(18 - easeOf(x, i / 20) * 16).toFixed(1)}`).join('')} /></svg></button>))}</div>
              <em>{tl(lang, ...EASE_NAMES[key.e ?? 'soft'])}</em></>}
              <button type="button" className="char-btn" onClick={() => { put(change(picked.c, (k) => k.filter((_, j) => j !== picked.i))); setPicked(null) }}>{tl(lang, '刪掉這個點', 'この点を消す', 'Delete this point')}</button>
            </>
          ) : old ? (
            <div className="mo-old">
              <p className="mo-how">{tl(lang, '你調過這個動作的舊版。店裡的動作重排過，時間對不上，所以先播新的；你調的還留著。', '前の版でこの動きを調整しています。店の動きを組み直してタイミングが合わないため、新しい方を再生しています。調整は残っています。',
                'You changed an earlier version of this motion. The shop’s has been retimed since, so the new one plays. Yours is kept.')}</p>
              <button type="button" className="char-btn" onClick={() => { put(old); setPicked(null) }}>{tl(lang, '改播我調的', '調整した方を使う', 'Play mine')}</button>
            </div>
          ) : (
            <p className="mo-how">{tl(lang, '拖右邊人物身上的圓點，擺出這一刻的姿勢。也可以拖曲線上的點：左右是時間，上下是幅度。曲線上點兩下加一個點。', '右の人物の丸い点をドラッグして、この瞬間の姿勢を作ります。曲線の点もドラッグできます：左右が時間、上下が大きさ。曲線をダブルクリックで点を追加。',
              'Drag the dots on the figure at the right to pose this moment. Or drag a point on a curve: sideways for when, up and down for how much. Double-click a curve to add one.')}</p>
          )}
        </div>
      </div>
    </section>,
    document.body,
  )
}
const NONE: Track = []
