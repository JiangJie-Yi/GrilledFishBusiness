import type { Lang } from '@/data/i18n'
import { NATURES, natureWord } from '@/data/natures'
import { natureOf, type Natured } from '@/game/staff/nature'
import { setTip } from '@/scene/interact/hoverTip'

/** someone's nature (item 1969), stamped on their card beside their age (the owner's red box: `shots/1969/owner.png`), one ink to each; pointed at, what they're like
 * and what they take to heart, in the shop's paper label */
export function NatureTag({ w, lang }: { w: Natured; lang: Lang }) {
  const n = natureOf(w), title = natureWord(n, w.look.female)[lang], hint = NATURES[n].says[lang]
  return <em className={`nature-tag is-${n}`} aria-label={`${title}${lang === 'en' ? ': ' : '：'}${hint.replace('｜', lang === 'en' ? '. ' : '。')}`}
    onPointerEnter={() => setTip({ title, hint })} onPointerLeave={() => setTip(null)}>{title}</em>
}
