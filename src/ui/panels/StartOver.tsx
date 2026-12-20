import { memo, useEffect, useRef, useSyncExternalStore } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { usePanelSound } from '@/ui/kit/uiSound'
import { FitLine } from '@/ui/kit/FitLine'
import { Glyph } from '@/ui/art/GameIcons'
import { keep } from '@/game/system/hotKeep'

/**
 * 另起爐灶 (item 1588, the owner's 「沒有另起爐灶的Button? 畢竟現在都存本地，對吧!」: item 1480's was at the foot of the sign's drawer, out of
 * sight): the game's own card asked before the whole business is started over, the same from wherever it's asked (askStartOver: the sign's
 * drawer's own tab for it (item 1610, the owner's 「另起爐灶遷移進去」: the button beside the sign moved in there), the office's foot): what's
 * cleared, one by one, and 確定 or 取消; nothing's cleared till 確定, and
 * then all of it (app/domains/orders' startOver: the drinks' stock in the fridges with it, the one time that's let go, fixed rule 1). Its
 * sound as every panel's (usePanelSound); shut by 取消, Esc or a click outside it; 取消 has the focus as it opens, so an Enter pressed on
 * from before never starts the game over.
 */
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const ASKED = keep(import.meta.hot, 'open', { open: false, subs: new Set<() => void>() })
const set = (v: boolean) => { if (ASKED.open !== v) { ASKED.open = v; ASKED.subs.forEach((f) => f()) } }
export const askStartOver = () => set(true)
const useOpen = () => useSyncExternalStore((f) => { ASKED.subs.add(f); return () => { ASKED.subs.delete(f) } }, () => ASKED.open)

/** what's cleared, as the player knows it */
const CLEARED: [string, string, string][] = [
  ['資金與帳本', '資金と帳簿', 'Money, books'],
  ['庫存與飲料櫃', '在庫と飲料ケース', 'Stock, drink fridges'],
  ['員工', 'スタッフ', 'Staff'],
  ['菜單', 'メニュー', 'Menu'],
  ['評價', '評価', 'Reviews'],
  ['試吃筆記', '試食ノート', 'Tasting notes'],
]
/** the list of them, a cross each: in the card, and (item 1610) on the rating drawer's 另起爐灶 tab, in its own look (`className`) */
export function ClearedList({ lang, className }: { lang: Lang; className: string }) {
  return (
    <ul className={className}>
      {CLEARED.map(([zh, ja, en]) => <li key={zh}><Glyph id="close" size={12} /><FitLine>{tl(lang, zh, ja, en)}</FitLine></li>)}
    </ul>
  )
}

export const StartOver = memo(function StartOver({ lang, onConfirm }: { lang: Lang; onConfirm: () => void }) {
  const isOpen = useOpen()
  usePanelSound(isOpen)
  const no = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!isOpen) return
    no.current?.focus()
    // (Esc shuts the card and nothing under it: taken first, on its way down, so the drawer or the office it was asked from stays open)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { set(false); e.preventDefault(); e.stopPropagation() } }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [isOpen])
  if (!isOpen) return null
  const name = tl(lang, '另起爐灶', '一からやり直す', 'Start over')
  return (
    <div className="start-over" onClick={() => set(false)} role="presentation">
      <div className="welcome-card start-over-card" role="alertdialog" aria-modal="true" aria-label={name} onClick={(e) => e.stopPropagation()}>
        <h2>{name}</h2>
        <FitLine className="start-over-lead">{tl(lang, '從第 1 天重新開店，這些都會清空：', '1 日目からやり直し、次のものが消えます：', 'Open again from day 1. All this is cleared:')}</FitLine>
        <ClearedList lang={lang} className="start-over-list" />
        <FitLine className="start-over-note">{tl(lang, '清空之後不能復原。', '消したら元に戻せません。', 'This can’t be undone.')}</FitLine>
        <div className="start-over-acts">
          {/* (item 1610: each with its picture, as every button: a cross to leave it as it is, the ring turned back on its fire to start over) */}
          <button ref={no} type="button" className="start-over-no" onClick={() => set(false)}><Glyph id="close" size={14} />{tl(lang, '取消', 'やめる', 'Cancel')}</button>
          <button type="button" className="start-over-yes" onClick={onConfirm}><Glyph id="restart" size={16} />{tl(lang, '確定', 'やり直す', 'Start over')}</button>
        </div>
      </div>
    </div>
  )
})
