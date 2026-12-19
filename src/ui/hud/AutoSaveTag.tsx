// (item 1671, the owner's 「左上角LOGO下方會轉圈提示，icon+自動存儲中..」) The save point's tag: as a day's end is saved (its closing sheet just
// booked: ui/kit/saveStore), under the shop's sign a ring of two arrows going round and 「自動存儲中..」; up a little over a second (the writing
// itself is instant: it's there to be seen, game/system/savePoint's SAVE_TAG_MS), then fading away. Over the closing sheet's veil (it comes up
// with it), never in the way of a click (styles/autosave.css); put under the sign as it's drawn (its size is the language's), read off the
// sign as the tag shows.
import { memo, useLayoutEffect, useRef } from 'react'
import { UI, type Lang } from '@/data/i18n'
import { Glyph } from '@/ui/art/GameIcons'
import { useSaveTag } from '@/ui/kit/saveStore'

export const AutoSaveTag = memo(function AutoSaveTag({ lang }: { lang: Lang }) {
  const tag = useSaveTag()
  const ref = useRef<HTMLDivElement>(null)
  // (where the sign's foot is: the tag a little under it, in from its left edge; none found, the stylesheet's own place)
  useLayoutEffect(() => {
    const el = ref.current, sign = document.querySelector('.brand')
    if (!el || !sign) return
    const r = sign.getBoundingClientRect()
    if (!(r.width > 0 && r.height > 0)) return
    el.style.left = `${Math.round(r.left + 4)}px`
    el.style.top = `${Math.round(r.bottom + 10)}px`
  }, [tag.n, tag.on])
  if (!tag.on) return null
  return (
    <div key={tag.n} ref={ref} className="autosave-tag" role="status" aria-live="polite">
      <Glyph id="autosave" size="1.1em" />
      <span>{UI[lang].autoSaving}</span>
    </div>
  )
})
