import { memo, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import { URGE_PACE, URGE_S } from '@/game/staff/urge'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { Glyph } from '@/ui/art/GameIcons'
import type { GlyphId } from '@/ui/art/glyphs'
import { Avatar } from '@/ui/art/Avatar'
import { CharmTag } from '@/ui/art/CharmTag'
import { MateTag } from '@/ui/art/MateTag'
import { NatureTag } from '@/ui/art/NatureTag'
import type { OwnerTie } from '@/game/staff/companion'
import type { Natured } from '@/game/staff/nature'
import { FitLine } from '@/ui/kit/FitLine'
import type { Look, Role } from '@/data/staff'
import { money } from '@/data/currency'
import { StaffSheet, type SheetOf } from './StaffSheet'

/**
 * One of the staff clicked in the room (item 348, the owner's 「要有設計思維，一些交互跟互動要有」): a little card by the pointer, their name, and
 * the owner's two ways with them: a word of praise (game/affinity's canPraise: after four hours on, once a day) and a push to hurry (game/urge:
 * quicker a while, a little less fond, not again for a while). Shut with Esc, a click elsewhere, or once one's done.
 * Off duty, those two give way to after work's (items 770, 796, game/staff/afterWork): a word of thanks, and for those living upstairs an
 * hour together, his and hers (each its hint: what it is, how much fonder, what it costs; or why not now).
 * (item 1860) And their pay and attendance (StaffSheet), folded away till asked for in the room; a face clicked on the office's roster opens the
 * same card with it out (`sheet`), the owner's too.
 */
export type StaffPopAt = { id: string; x: number; y: number; sheet?: boolean
  /** the office's panel, across: the card stood beside it (it covered the faces next to the one clicked), and the roster's foot, under which it's put with no room beside */
  by?: { left: number; right: number; foot: number } }
/** (item 1860) whose card it is: their name, their picture, their job and shift in a line, and what their sheet shows; (item 1969) what they're like (none: the owner, that's you); (item 2007) and what they are to him */
export type StaffPopWho = { id: string; name: string; look: Look; role: Role | 'owner'; about: string; sheet: SheetOf; w?: Natured & { role: Role }; tie?: OwnerTie | null }
/** how wide the card is with the sheet out, and the room left for it down the screen */
const SHEET_W = 336, SHEET_H = 630
export type AfterButton = { id: string; label: string; hint: string; why: string | null }
/** (item 1610) after work's things, each its picture before its word: thanks a heart, a beer two glasses, shogi a piece, the ball game a ball,
 * tea a cup, a late bite a bowl, home town a house */
const AFTER_ICON: Partial<Record<string, GlyphId>> = { thanks: 'heart', beer: 'cheers', shogi: 'shogi', radio: 'baseball', tea: 'tea', latebite: 'bowl', hometown: 'home' }

export const StaffPop = memo(function StaffPop({ lang, at, name, who, praiseOk, praiseWhy, urgeWait, after, onPraise, onUrge, onTreat, onAfter, onClose }: {
  lang: Lang; at: StaffPopAt | null; name: string
  who: StaffPopWho | null
  praiseOk: boolean; praiseWhy: string
  /** seconds till they can be urged again (0: now) */
  urgeWait: number
  /** off duty: what can be done with them now (null: on duty, praise and hurry) */
  after: AfterButton[] | null | 'away'
  onPraise: () => void; onUrge: () => void
  /** (item 1992) the drinks they've put down to themselves today on the owner after all */
  onTreat: () => void; onAfter: (id: string) => void; onClose: () => void
}) {
  usePanelSound(!!at)
  useEsc(!!at, onClose)
  useEffect(() => {
    if (!at) return
    // (a click anywhere off the card shuts it; not the click that opened it: from the next one)
    const down = (e: PointerEvent) => { if (!(e.target as HTMLElement | null)?.closest('.staff-pop')) onClose() }
    const t = window.setTimeout(() => window.addEventListener('pointerdown', down), 0)
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', down) }
  }, [at, onClose])
  // (the sheet folded out or away on this card, else as it was opened)
  const [turned, setTurned] = useState<{ at: StaffPopAt; out: boolean } | null>(null)
  if (!at) return null
  const out = turned?.at === at ? turned.out : !!at.sheet
  const t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const tab = who?.sheet.live?.tab ?? 0
  // (by the pointer, kept on the screen)
  const W = window.innerWidth, by = at.by
  const beside = !by ? null : by.left - SHEET_W - 10 >= 12 ? by.left - SHEET_W - 10 : by.right + 10 + SHEET_W + 12 <= W ? by.right + 10 : null
  const left = beside ?? Math.max(12, Math.min(W - (out ? SHEET_W + 12 : 232), at.x + 14))
  const top = Math.max(12, Math.min(window.innerHeight - (out ? SHEET_H : after ? 206 : 166), by && beside === null ? by.foot + 6 : at.y - 20))
  const fast = Math.round((URGE_PACE - 1) * 100)
  // (items 1969, 1945: what they're like and their charm, in a line of their own: after a long name the two ran under the card's ×)
  const tags = who?.w && <span className="staff-pop-tags"><MateTag tie={who.tie} female={who.look.female} lang={lang} /><NatureTag w={who.w} lang={lang} /><CharmTag w={who.w} lang={lang} /></span>
  // (on the page itself, over the office)
  return createPortal(
    <div className={`staff-pop${out ? ' is-sheet' : ''}`} role="dialog" aria-label={name} style={{ left, top }}>
      {out && who ? (
        <header className="staff-pop-who">
          <Avatar id={who.id} look={who.look} role={who.role} size={52} />
          <span><b><FitLine>{who.name}</FitLine></b><small><FitLine>{who.about}</FitLine></small>{tags}</span>
          <button type="button" className="panel-x" onClick={onClose} aria-label={t3('關閉', '閉じる', 'Close')}>×</button>
        </header>
      ) : <><b className="staff-pop-name">{name}</b>{tags}</>}
      {after === 'away' ? null : after ? (
        <>
          <span className="staff-pop-off">{t3('下班了', '仕事上がり', 'Off duty')}</span>
          <div className="staff-pop-after">
            {after.map((a) => <button key={a.id} type="button" disabled={!!a.why} onClick={() => onAfter(a.id)} title={a.why ?? a.hint}><Glyph id={AFTER_ICON[a.id] ?? 'heart'} size={12} className="is-lead" />{a.label}</button>)}
          </div>
        </>
      ) : (
      <div className="staff-pop-acts">
        <button type="button" disabled={!praiseOk} onClick={onPraise} title={praiseWhy}><Glyph id="thumb" size={12} className="is-lead" />{t3('稱讚', '褒める', 'Praise')}</button>
        <button type="button" disabled={urgeWait > 0} onClick={onUrge}
          title={urgeWait > 0 ? t3(`剛催過了：${urgeWait} 秒後才能再催`, `さっき急かした：あと ${urgeWait} 秒`, `Just hurried: again in ${urgeWait} s`)
            : t3(`催促：${URGE_S} 秒內快 ${fast}%，好感 -1`, `急かす：${URGE_S} 秒間 ${fast}% 速い、好感度 -1`, `Hurry them: ${fast}% quicker for ${URGE_S} s, bond -1`)}>
          <Glyph id="fast" size={12} className="is-lead" />{urgeWait > 0 ? t3(`催促（${urgeWait}）`, `急かす（${urgeWait}）`, `Hurry (${urgeWait})`) : t3('催促', '急かす', 'Hurry')}</button>
        {!!tab && <button type="button" onClick={onTreat} title={t3(`今天記在帳上的飲料 ${money(tab)}，改由店裡出（好感 +1）`, `今日のツケ ${money(tab)} を店で持つ（好感度 +1）`, `Today's drinks on their tab, ${money(tab)}: on the shop instead (bond +1)`)}>
          <Glyph id="cheers" size={12} className="is-lead" />{t3('飲料我請', 'おごる', 'My treat')}</button>}
      </div>
      )}
      {out && who && <StaffSheet key={at.id} lang={lang} of={who.sheet} />}
      {who && !at.sheet && (
        <button type="button" className="staff-pop-more" aria-expanded={out} onClick={() => setTurned({ at, out: !out })}>
          <Glyph id="calendar" size={12} className="is-lead" />{t3('薪資與出缺勤', '給与と勤怠', 'Pay & attendance')}<Glyph id={out ? 'chevL' : 'chevR'} size={11} /></button>
      )}
    </div>,
    document.body,
  )
})
