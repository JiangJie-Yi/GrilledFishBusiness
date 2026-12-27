import { OWNER_TIES } from '@/data/heartNews'
import type { Lang } from '@/data/i18n'
import type { OwnerTie } from '@/game/staff/companion'
import { setTip } from '@/scene/interact/hoverTip'
import { Glyph } from './GameIcons'

/** (item 2007, the owner's 「如果與老闆是女朋友or夫妻關係要標註一下」) who they are to him, right after their name, on the staff's page, their card and the relations chart's alike: a deep rose lozenge, a
 * heart in it for the one he's going out with, two rings for the one he's married to (`tie`: game/staff/companion's ownerTie); nobody else has one */
export function MateTag({ tie, female, lang }: { tie: OwnerTie | null | undefined; female: boolean; lang: Lang }) {
  if (!tie) return null
  const t = OWNER_TIES[tie], word = t[female ? 'f' : 'm'][lang], hint = t.says[lang]
  return <em className={`mate-tag is-${tie}`} aria-label={`${word}${lang === 'en' ? ': ' : '：'}${hint}`} onPointerEnter={() => setTip({ title: word, hint })} onPointerLeave={() => setTip(null)}><Glyph id={tie === 'married' ? 'rings' : 'heart'} size="10px" />{word}</em>
}
