// (item 1828, the owner's 「按 G 的開發者模式新增角色動作編輯功能，讓我可以自己編輯角色的動作」) Developer mode's motion editor: along the foot of the
// screen between its two panels, the motion picked in the character panel (its 動作 beside its 表情: MotionList), each of its joints' curves over its time. A
// curve's points are dragged where they are: along for when, up and down for how much; and the figure on the viewer's stage is taken hold of itself
// (motionPlayer's PoseHolds). (Item 2026) And the whole of it: how fast, how big, where its hand is on what it touches; a frame at a time. What's changed is
// played in the shop at once and kept in the browser; copied out, it's what goes into game/staff/crewMotions for everyone.
import { memo, useEffect, useReducer, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { tl, type Lang } from '@/data/i18n'
import { PLAIN } from '@/data/moodActs'
import { EASES, easeOf, isTouch, tidyTrack, TOUCH_MOST, trackAt, type Ease, type Key, type Motion, type Touch, type Track, type TrackId } from '@/game/staff/acting'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { typedInto } from '@/shops/grill/edit'
import { usePanelSound } from '@/ui/kit/uiSound'
import { anyChanged, HISTORY, HOLD_C, keepChange, NEAR, PLAY, playFrame, playMotion, reachOf, resetAll, stepBack, useGoing, usePlayed, withKey } from './motionPlayer'
import { allChanges, atDoor, CREW_RIG, DOOR_JOINTS, GUEST_RIG, type Rig } from './motionRigs'

const EASE_NAMES: Record<Ease, [string, string, string]> = { soft: ['柔和', 'なめらか', 'Smooth'], snap: ['俐落', 'すばやく', 'Snappy'], hit: ['使勁', '打ち込む', 'Hit'], over: ['彈過頭', '行き過ぎる', 'Overshoot'], even: ['等速', '一定', 'Steady'], hold: ['停住', '止める', 'Hold'] }
/** a lane's height in px: a joint that isn't moved, one that is, the one being worked on; and how much a lane shows either way: a little over the most
 * its own curve goes to (never less than a tenth of the joint's reach), so a small move's seen as well as a big one */
const BARE = 15, LANE = 28, WIDE = 72
const spanOf = (track: Track, reach: number) => Math.min(reach, Math.max(reach * 0.1, 1.3 * track.reduce((m, k) => Math.max(m, Math.abs(k.v)), 0)))
/** an amount's place up and down a lane `h` high showing `span` either way (a door's: from none of it at its foot to all of it at its top), and how much of it a pixel is */
const yOf = (span: number, v: number, h: number, up = false) => (up ? h - 4 - Math.max(0, Math.min(1, v / span)) * (h - 8) : h / 2 - Math.max(-1, Math.min(1, v / span)) * (h / 2 - 4))
const perPx = (span: number, h: number, up = false) => span / (up ? h - 8 : h / 2 - 4)
/** which way a hand's put off where it is on a thing: to the side, up, out from it */
const TOUCHED: readonly [string, string, string][] = [['往旁', '横へ', 'Aside'], ['高低', '高さ', 'Height'], ['離遠', '手前へ', 'Off it']]
/** a door's own lanes' colour */
const DOOR_C = '#d39a6a'

/** a joint's curve over the motion's time, with its points: double-clicked where there's none, a new one */
const Lane = memo(function Lane({ c, track, span, loop, picked, color, h, grab, add }: { c: TrackId; track: Track; span: number; loop: boolean; picked: number; color: string; h: number
  grab: (c: TrackId, i: number, e: React.PointerEvent, h: number, span: number) => void; add: (c: TrackId, t: number) => void }) {
  const up = isTouch(c)
  const d = track.length ? Array.from({ length: 81 }, (_, i) => `${i ? 'L' : 'M'}${(i / 80) * 100} ${yOf(span, trackAt(track, i / 80, loop), h, up).toFixed(2)}`).join('') : ''
  return (
    <div className="mo-lane" style={{ height: h }} onDoubleClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); add(c, (e.clientX - r.left) / r.width) }}>
      <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden="true"><path d={`M0 ${up ? h - 4 : h / 2}H100`} className="mo-zero" />{d && <path d={d} style={{ stroke: color }} />}</svg>
      {track.map((k, i) => (
        <button key={i} type="button" className={`mo-key${picked === i ? ' is-on' : ''}`} style={{ left: `${k.t * 100}%`, top: yOf(span, k.v, h, up), color }} tabIndex={-1} aria-label={`${Math.round(k.t * 100)}%`} onPointerDown={(e) => grab(c, i, e, h, span)} />
      ))}
    </div>
  )
})

/** (item 2026) one of the whole motion's own: its name, how much, a slider with a notch where it's as it's made */
function Whole({ id, name, says, min, max, step, value, plain, off, tip, put }: { id: string; name: string; says: string; min: number; max: number; step: number; value: number; plain: number; off?: boolean; tip?: string
  /** (`done`: let go of) */
  put: (v: number, done: boolean) => void }) {
  return (
    <label className={`mo-whole${off ? ' is-off' : ''}`} title={tip}>
      <span>{name}<b>{says}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} list={`mo-${id}`} disabled={off} aria-label={name} aria-valuetext={says} onChange={(e) => put(Number(e.target.value), false)} onPointerUp={() => put(value, true)} onKeyUp={() => put(value, true)} onDoubleClick={() => put(plain, true)} />
      <datalist id={`mo-${id}`}><option value={plain} /></datalist>
    </label>
  )
}

export function MotionEditor({ lang, rig, close }: { lang: Lang; rig: Rig; close: () => void }) {
  usePanelSound(true)
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => rig.on(again), [rig])
  // (opened on whoever's on the stage: the staff's motions or the customers' (this one's made anew for each, CharacterViewer's key))
  useEffect(() => { playMotion(rig); PLAY.on = true; return () => { PLAY.on = false } }, [rig])
  const id = usePlayed(rig)
  useGoing()
  const [picked, setPicked] = useState<{ of: string; c: TrackId; i: number } | null>(null)
  const [copied, setCopied] = useState(false)
  /** (all of it put back: asked twice) */
  const [sure, setSure] = useState(false)
  /** the joint opened up to work on: whose point was last let go of (not as it's taken hold of: the lanes would move under the pointer) */
  const [wide, setWide] = useState<TrackId | null>(null)
  /** (a lane shows as much as it did when its point was taken hold of, till it's let go of: fitted afresh as it's dragged, it'd slide away) */
  const [held, setHeld] = useState<{ c: TrackId; span: number } | null>(null)
  const lanes = useRef<HTMLDivElement>(null)
  /** (item 2026) the motion as it was before the slider that's being moved */
  const before = useRef<{ was: Motion | null } | null>(null)
  const m = rig.of(id), old = rig.changed(id) ? null : rig.old(id), own = rig.own(id), { reach } = rig, door = atDoor(rig, id)
  const rows: readonly { c: TrackId; zh: string; ja: string; en: string }[] = [...rig.joints.flatMap((g) => g.rows), ...DOOR_JOINTS.rows]
  const name = (x: { zh: string; ja: string; en: string }) => tl(lang, x.zh, x.ja, x.en)
  const mine = picked?.of === id ? picked : null
  const key: Key | undefined = mine ? m.tracks[mine.c]?.[mine.i] : undefined
  const pick = (c: TrackId, i: number) => setPicked({ of: id, c, i })
  const put = (now: Motion) => { keepChange(rig, id, rig.changed(id) ? m : null, now); again() }
  /** (all of it as it's made again: not changed any more) */
  const same = (x: Motion) => x.tracks === own.tracks && Math.abs(x.s - own.s) < 1e-6 && x.amp === undefined && !x.touch
  /** the whole of it changed as a slider's moved, in the shop as it goes; kept, to be undone in one, as it's let go of */
  const slide = (now: Motion, done: boolean) => {
    before.current ??= { was: rig.changed(id) ? m : null }
    if (!done) { rig.set(id, now, false); again(); return }
    const { was } = before.current
    before.current = null
    if (was === null ? !rig.changed(id) : was === rig.of(id) && now === m) return
    keepChange(rig, id, was, same(now) ? null : now)
    again()
  }
  /** a track of this motion made over by `f`, its picked point still picked */
  const change = (c: TrackId, f: (k: Key[]) => Key[]): Motion => ({ ...m, tracks: { ...m.tracks, [c]: tidyTrack(c, f([...(m.tracks[c] ?? [])]), reach) } })
  const grab = (c: TrackId, i: number, e: React.PointerEvent, h: number, span: number) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    pick(c, i)
    setHeld({ c, span })
    const was = rig.changed(id) ? m : null, k0 = m.tracks[c]![i], rest = m.tracks[c]!.filter((_, j) => j !== i), up = isTouch(c), most = reachOf(reach, c)
    const w = lanes.current!.getBoundingClientRect().width, x0 = e.clientX, y0 = e.clientY
    // (an end of a motion that isn't a round stays the end: only how much is changed)
    const end = !m.loop && (k0.t === 0 || k0.t === 1)
    let now: Motion | null = null
    PLAY.going = false
    PLAY.t = k0.t
    const move = (p: PointerEvent) => {
      const t = end ? k0.t : Math.min(1, Math.max(0, k0.t + (p.clientX - x0) / w)), v = Math.max(up ? 0 : -most, Math.min(most, k0.v - (p.clientY - y0) * perPx(span, h, up)))
      if (rest.some((k) => Math.abs(k.t - t) < NEAR)) return
      const track = tidyTrack(c, [...rest, { ...k0, t, v }], reach)
      now = { ...m, tracks: { ...m.tracks, [c]: track } }
      PLAY.t = t
      pick(c, track.findIndex((k) => Math.abs(k.t - t) < 1e-6))
      rig.set(id, now, false)
    }
    const drop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', drop)
      if (now) keepChange(rig, id, was, now)
      setWide(c)
      setHeld(null)
      again()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', drop)
  }
  const add = (c: TrackId, t: number) => {
    const now = withKey(m, c, t, trackAt(m.tracks[c] ?? [], t, m.loop), reach)
    PLAY.going = false
    PLAY.t = t
    put(now)
    pick(c, now.tracks[c]!.findIndex((k) => Math.abs(k.t - t) < NEAR))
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
  const all = () => {
    if (!sure) { setSure(true); window.setTimeout(() => setSure(false), 2600); return }
    setSure(false); setPicked(null)
    resetAll([CREW_RIG, GUEST_RIG])
    again()
  }
  // (Ctrl+Z, Ctrl+Y: whose they are goes by where the pointer was last pressed, here or in the room; the room's own, else, put a chair back that was moved
  // before, for a point just dragged here)
  useEffect(() => {
    let ours = true
    const down = (e: PointerEvent) => { ours = e.target instanceof Element && !!e.target.closest('.mo-dock, .char-view') }
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (!ours || !(e.ctrlKey || e.metaKey) || (k !== 'z' && k !== 'y') || typedInto(e.target)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      stepBack(k === 'y' || e.shiftKey)
      setPicked(null)
      again()
    }
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('keydown', onKey, true) }
  }, [])
  const any = anyChanged([CREW_RIG, GUEST_RIG]), speed = own.s / m.s, amp = m.amp ?? PLAIN, touch: Touch = m.touch ?? [0, 0, 0], timed = rig.timed(id)
  const lane = (c: TrackId, color: string) => {
    const track = m.tracks[c] ?? NONE, h = wide === c ? WIDE : track.length ? LANE : BARE
    return <Lane c={c} track={track} span={isTouch(c) ? 1 : held?.c === c ? held.span : spanOf(track, reachOf(reach, c))} loop={!!m.loop} picked={mine?.c === c ? mine.i : -1} color={color} h={h} grab={grab} add={add} />
  }
  const row = (r: (typeof rows)[number], color: string) => (
    <div key={r.c} className={`mo-row${m.tracks[r.c]?.length ? '' : ' is-bare'}`}>
      <button type="button" className="mo-name" aria-expanded={wide === r.c} onClick={() => setWide(wide === r.c ? null : r.c)}><FitLine min={10}>{name(r)}</FitLine></button>
      {lane(r.c, color)}
    </div>
  )
  const playing = PLAY.going ? tl(lang, '暫停', '一時停止', 'Pause') : tl(lang, '播放', '再生', 'Play')
  const back = tl(lang, '退一格', '1コマ戻る', 'Back a frame'), on = tl(lang, '進一格', '1コマ進む', 'On a frame'), round = tl(lang, '循環播放', 'くり返し', 'Loop')
  return createPortal(
    <section className="mo-dock" aria-label={tl(lang, '動作編輯', 'モーション編集', 'Motion editor')}>
      <header className="mo-head">
        <b>{name(rig.groups.flatMap((g) => g.motions).find((x) => x.id === id)!)}</b>
        <button type="button" className="mo-play" aria-label={playing} title={playing}
          onClick={() => { PLAY.going = !PLAY.going; if (PLAY.going && PLAY.t >= 1) PLAY.t = 0; again() }}><Glyph id={PLAY.going ? 'pause' : 'play'} size={13} /></button>
        <div className="mo-rates">
          <button type="button" aria-label={back} title={back} onClick={() => playFrame(-1)}><Glyph id="back" size={12} /></button>
          <button type="button" aria-label={on} title={on} onClick={() => playFrame(1)}><Glyph id="skip" size={12} /></button>
        </div>
        <button type="button" className={`mo-round${PLAY.again ? ' is-on' : ''}`} aria-label={round} title={round} aria-pressed={PLAY.again} onClick={() => { PLAY.again = !PLAY.again; again() }}><Glyph id="refresh" size={13} /></button>
        <div className="mo-rates">{([0.25, 0.5, 1] as const).map((r) => <button key={r} type="button" className={PLAY.rate === r ? 'is-on' : ''} aria-pressed={PLAY.rate === r} onClick={() => { PLAY.rate = r; again() }}>{r === 1 ? tl(lang, '原速', '1×', '1×') : r === 0.5 ? '½' : '¼'}</button>)}</div>
        <span className="mo-gap" />
        <button type="button" className="char-btn" disabled={!HISTORY.done.length} onClick={() => { stepBack(false); setPicked(null); again() }} title={tl(lang, '復原', '元に戻す', 'Undo')}><Glyph id="undo" size={13} /><span>{tl(lang, '復原', '元に戻す', 'Undo')}</span></button>
        <button type="button" className="char-btn" disabled={!HISTORY.undone.length} onClick={() => { stepBack(true); setPicked(null); again() }} title={tl(lang, '重做', 'やり直す', 'Redo')}><Glyph id="undo" size={13} className="is-redo" /><span>{tl(lang, '重做', 'やり直す', 'Redo')}</span></button>
        <button type="button" className="char-btn" disabled={!rig.changed(id)} title={tl(lang, '還原這個動作', 'この動作を元に戻す', 'Put this motion back to the shop’s own')} onClick={() => { keepChange(rig, id, m, null); setPicked(null); again() }}>{tl(lang, '還原這個', 'リセット', 'Reset')}</button>
        <button type="button" className={`char-btn${sure ? ' is-on' : ''}`} disabled={!any} title={tl(lang, '店員、老闆和客人改過的動作全部還原（可以按復原）', '店の人とお客様の変えた動きをすべて元に戻します（「元に戻す」で戻せます）', 'Every motion you changed, the staff’s and the guests’, put back (Undo brings them back)')} onClick={all}>{sure ? tl(lang, '確定全部還原？', '本当に全部？', 'Reset them all?') : tl(lang, '全部還原', 'すべてリセット', 'Reset all')}</button>
        <button type="button" className="char-btn" disabled={!any} title={tl(lang, '複製改過的動作，貼給 Claude 寫成店裡的預設', '変えた動作をコピーします。Claude に貼ると店の標準になります', 'Copy what you changed: pasted to Claude, it becomes the shop’s own')} onClick={copy}>{copied ? tl(lang, '已複製', 'コピー済み', 'Copied') : tl(lang, '複製數值', 'コピー', 'Copy values')}</button>
        <button type="button" className="char-view-fold char-view-x" onClick={close} title={tl(lang, '關閉動作編輯', 'モーション編集を閉じる', 'Close the motion editor')} aria-label={tl(lang, '關閉動作編輯', 'モーション編集を閉じる', 'Close the motion editor')}><Glyph id="close" /></button>
      </header>
      <div className="mo-body">
        <div className="mo-sheet">
          <div className="mo-ruler"><i /><div onPointerDown={scrub}>{[0, 25, 50, 75, 100].map((p) => <span key={p} style={{ left: `${p}%` }}>{((m.s * p) / 100).toFixed(2)}</span>)}</div></div>
          <div className="mo-rows"><div className="mo-lanes">
            {/* (item 2026: at a door, first of all how their hand's on it and the door by it) */}
            {door && <div className="mo-group" style={{ '--hold': DOOR_C } as React.CSSProperties}><h4>{name(DOOR_JOINTS)}</h4>{DOOR_JOINTS.rows.map((r) => row(r, DOOR_C))}</div>}
            {rig.joints.filter((g) => !rig.fixed(id, g.hold)).map((g) => (
              <div key={g.hold} className="mo-group" style={{ '--hold': HOLD_C[g.hold] } as React.CSSProperties}><h4>{name(g)}</h4>{g.rows.filter((r) => rig.shows(id, r.c)).map((r) => row(r, HOLD_C[g.hold]))}</div>
            ))}
            <div className="mo-heads" ref={lanes}><i ref={(el) => { PLAY.head = el }} /></div>
          </div></div>
        </div>
        <div className="mo-key-card">
          <Whole id="speed" name={tl(lang, '速度', '速さ', 'Speed')} says={timed ? `${speed.toFixed(2)}× ・ ${m.s.toFixed(2)} ${tl(lang, '秒', '秒', 's')}` : tl(lang, '跟著工作', '仕事に合わせる', 'By the job')} min={0.4} max={2.5} step={0.05} value={Math.min(2.5, Math.max(0.4, timed ? speed : 1))} plain={1} off={!timed}
            tip={timed ? undefined : tl(lang, '這個動作做多久看當下的工作，所以快慢不在這裡調', 'この動きの長さはその時の仕事で決まります', 'How long this takes goes by the job it’s part of')} put={(v, done) => slide(done && v === speed ? m : { ...m, s: own.s / v }, done)} />
          <Whole id="amp" name={tl(lang, '幅度', '大きさ', 'Size')} says={`${amp}%`} min={0} max={100} step={1} value={amp} plain={PLAIN}
            tip={tl(lang, '0% 身體不動，70% 跟原本一樣，100% 最誇張', '0% は体が動かず、70% が元のまま、100% がいちばん大げさ', '0% the body stays still, 70% as made, 100% the biggest')} put={(v, done) => slide(done && v === amp ? m : { ...m, amp: v === PLAIN ? undefined : v }, done)} />
          {rig.touches(id) && <fieldset className="mo-touch"><legend>{tl(lang, '手碰的位置', '手の当たる位置', 'Where the hand goes')}</legend>
            {TOUCHED.map((n, a) => (
              <Whole key={a} id={`touch${a}`} name={tl(lang, ...n)} says={`${touch[a] > 0 ? '+' : ''}${(touch[a] * 100).toFixed(1)} cm`} min={-TOUCH_MOST} max={TOUCH_MOST} step={0.005} value={touch[a]} plain={0} put={(v, done) => {
                const to = [...touch] as [number, number, number]
                to[a] = v
                slide(done && v === touch[a] ? m : { ...m, touch: to.some((x) => x) ? to : undefined }, done)
              }} />))}
          </fieldset>}
          {key && mine ? (
            <div className="mo-point">
              <h4>{name(rows.find((r) => r.c === mine.c)!)}<span>{(key.t * m.s).toFixed(2)} {tl(lang, '秒', '秒', 's')}</span></h4>
              <input type="range" min={isTouch(mine.c) ? 0 : -1} max={1} step={0.01} value={key.v / reachOf(reach, mine.c)} aria-label={tl(lang, '動多少', '動きの量', 'How much')} onChange={(e) => { const v = Number(e.target.value) * reachOf(reach, mine.c); PLAY.going = false; PLAY.t = key.t; put(change(mine.c, (k) => k.map((x, j) => (j === mine.i ? { ...x, v } : x)))) }} />
              {rig.eases && <div className="mo-eases">{EASES.map((x) => (
                <button key={x} type="button" className={(key.e ?? 'soft') === x ? 'is-on' : ''} aria-pressed={(key.e ?? 'soft') === x} title={tl(lang, ...EASE_NAMES[x])} aria-label={tl(lang, ...EASE_NAMES[x])}
                  onClick={() => { put(change(mine.c, (k) => k.map((y, j) => (j === mine.i ? { ...y, e: x } : y)))); PLAY.t = 0; PLAY.going = true }}>
                  <svg viewBox="-2 -5 28 28" aria-hidden="true"><path d={Array.from({ length: 21 }, (_, i) => `${i ? 'L' : 'M'}${(i / 20) * 24} ${(18 - easeOf(x, i / 20) * 16).toFixed(1)}`).join('')} /></svg></button>))}</div>}
              <p>{rig.eases && <em>{tl(lang, ...EASE_NAMES[key.e ?? 'soft'])}</em>}
                <button type="button" className="char-btn" onClick={() => { put(change(mine.c, (k) => k.filter((_, j) => j !== mine.i))); setPicked(null) }}>{tl(lang, '刪掉這個點', 'この点を消す', 'Delete point')}</button></p>
            </div>
          ) : old ? (
            <div className="mo-old">
              <p className="mo-how">{tl(lang, '你調過這個動作的舊版。店裡的動作重排過，時間對不上，所以先播新的；你調的還留著。', '前の版でこの動きを調整しています。店の動きを組み直してタイミングが合わないため、新しい方を再生しています。調整は残っています。',
                'You changed an earlier version of this motion. The shop’s has been retimed since, so the new one plays. Yours is kept.')}</p>
              <button type="button" className="char-btn" onClick={() => { put(old); setPicked(null) }}>{tl(lang, '改播我調的', '調整した方を使う', 'Play mine')}</button>
            </div>
          ) : (
            <p className="mo-how">{tl(lang, '拖人物身上的圓點擺姿勢，或拖曲線上的點：左右是時間，上下是多少。曲線上點兩下加一個點。', '人物の丸い点をドラッグしてポーズを作るか、曲線の点をドラッグ：左右が時間、上下が量。ダブルクリックで点を追加。',
              'Drag the dots on the figure to pose it, or a point on a curve: sideways for when, up and down for how much. Double-click a curve to add one.')}</p>
          )}
        </div>
      </div>
    </section>,
    document.body,
  )
}
const NONE: Track = []
