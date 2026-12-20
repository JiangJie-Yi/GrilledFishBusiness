import { memo, useEffect, useState, useSyncExternalStore } from 'react'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import { BOOK_WHO, RED_BOOK } from '@/data/redBook'
import { usePanelSound } from '@/ui/kit/uiSound'
import { FitLine } from '@/ui/kit/FitLine'
import { Glyph } from '@/ui/art/GameIcons'
import { pageFlip } from '@/ui/panels/RegisterManual'
import type { GlyphId } from '@/ui/art/glyphs'
import { keep } from '@/game/system/hotKeep'

/**
 * The shop's red book opened (item 1405: the book on the till counter's low shelf, shops/grill/till/RedBook3D; item 1470, its name the owner's:
 * 營業教戰守則, 営業心得, the shop playbook): how the shop runs for each kind
 * of order (data/redBook), its parts as tabs along its top (never two lines), a page at a time, each step with who does it stamped beside it as
 * a seal. Its pages turned with the arrows (on from one part's last page to the next part's first, as a book's are), the paper's sound with
 * each; shut with its own button, Esc or a click outside; its sound as every panel's (usePanelSound).
 */
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const BOOK = keep(import.meta.hot, 'open', { open: false, subs: new Set<() => void>() })
const set = (v: boolean) => { BOOK.open = v; BOOK.subs.forEach((f) => f()) }
export const openRedBook = () => set(true)
const useOpen = () => useSyncExternalStore((f) => { BOOK.subs.add(f); return () => { BOOK.subs.delete(f) } }, () => BOOK.open)

/** every page of the book in order, with the part it's in */
const PAGES = RED_BOOK.flatMap((part, p) => part.pages.map((page) => ({ part: p, page })))
const FIRST = RED_BOOK.map((_, p) => PAGES.findIndex((x) => x.part === p))
/** (item 1610) each part's tab its picture before its name: those eating in, a bowl; taking away, a bag; delivered, a box sped along; the
 * till's rules, a receipt */
const PART_ICON: GlyphId[] = ['bowl', 'bag', 'delivery', 'receipt']
/** the page shown, and turning to another (with the sound, only when it really is another) */
let shown = 0
const turn = (setPage: (n: number) => void, to: number) => {
  const m = Math.max(0, Math.min(PAGES.length - 1, to))
  if (m === shown) return
  shown = m
  pageFlip()
  setPage(m)
}

export const RedBook = memo(function RedBook({ lang }: { lang: Lang }) {
  const isOpen = useOpen()
  usePanelSound(isOpen)
  const [page, setPage] = useState(0)
  useEffect(() => { shown = page }, [page])
  // (Esc shuts it; the arrow keys turn the pages)
  useEffect(() => {
    if (!isOpen) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { set(false); e.preventDefault() }
      else if (e.key === 'ArrowRight') { turn(setPage, shown + 1); e.preventDefault() }
      else if (e.key === 'ArrowLeft') { turn(setPage, shown - 1); e.preventDefault() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [isOpen])
  if (!isOpen) return null
  const { part, page: p } = PAGES[page]
  const name = tl(lang, '紅皮書：營業教戰守則', '赤本：営業心得', 'The red book: the shop playbook')
  return (
    <div className="red-book-veil" onClick={() => set(false)} role="presentation">
      <div className="red-book" role="dialog" aria-label={name} onClick={(e) => e.stopPropagation()}>
        <header>
          <span>{name}</span>
          <button type="button" className="rb-x" onClick={() => set(false)} aria-label={tl(lang, '關閉', '閉じる', 'Close')}><Glyph id="close" size={16} /></button>
        </header>
        <nav className="rb-tabs" role="tablist">
          {RED_BOOK.map((pt, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === part} className={i === part ? 'is-on' : ''} onClick={() => turn(setPage, FIRST[i])}>
              <Glyph id={PART_ICON[i] ?? 'receipt'} size={13} /><FitLine>{pt.tab[lang]}</FitLine>
            </button>
          ))}
        </nav>
        <FitLine className="rb-title">{p.title[lang]}</FitLine>
        <dl className="rb-steps">
          {p.steps.map((s, i) => (
            <div key={`${page}-${i}`} className="rb-step">
              <dt><span className={`rb-seal is-${s.who}`}>{BOOK_WHO[s.who][lang]}</span></dt>
              <dd>{s.text[lang]}</dd>
            </div>
          ))}
        </dl>
        <footer>
          <button type="button" disabled={page === 0} onClick={() => turn(setPage, page - 1)} aria-label={tl(lang, '上一頁', '前へ', 'Previous')}><Glyph id="chevL" size={18} /></button>
          <span>{page + 1} / {PAGES.length}</span>
          <button type="button" disabled={page === PAGES.length - 1} onClick={() => turn(setPage, page + 1)} aria-label={tl(lang, '下一頁', '次へ', 'Next')}><Glyph id="chevR" size={18} /></button>
        </footer>
      </div>
    </div>
  )
})
