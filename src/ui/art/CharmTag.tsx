import { CHARM_WORD, charmDoes, charmName } from '@/data/charmLines'
import type { Lang } from '@/data/i18n'
import type { Role } from '@/data/staff'
import { CHARMER, charmOf, SEEN } from '@/game/staff/charm'
import type { Natured } from '@/game/staff/nature'
import { setTip } from '@/scene/interact/hoverTip'
import { Glyph } from './GameIcons'

/** the mark of one the customers come for (item 1945: 「少數人 80 以上（標「魅力」小標，稀有）」), beside their nature: nobody else has one. Pointed at, how much of it and what it does for the shop */
export function CharmTag({ w, lang }: { w: Natured & { role: Role }; lang: Lang }) {
  const v = charmOf(w)
  if (v < CHARMER) return null
  const seen = SEEN.has(w.role), word = CHARM_WORD[lang], title = `${word} ${v}${seen ? `${lang === 'en' ? ': ' : '・'}${charmName(w.look.female)[lang]}` : ''}`, hint = charmDoes(w.look.female, seen)[lang]
  return <em className="charm-tag" aria-label={title} onPointerEnter={() => setTip({ title, hint })} onPointerLeave={() => setTip(null)}><Glyph id="spark" size="9px" />{word}</em>
}
