// (item 1979) What's said of the treasure chest's things, in the chest's own panel, its album and the card shown as one comes in.
import { money } from '@/data/currency'
import { KINDS } from '@/data/guests'
import { tl, type Lang } from '@/data/i18n'
import { TREASURE_BY, type TreasureId } from '@/data/treasures'
import { treasureAt, type Got, type TreasureBooks } from '@/game/play/treasures'

/** how one's come by: the album's clue */
export function howOf(lang: Lang, id: TreasureId, books: TreasureBooks) {
  const of = treasureAt(id, books)?.of ?? 0
  return tl(lang, ...TREASURE_BY[id].how).replace('{n}', id === 'soroban' ? money(of) : of.toLocaleString('en-US'))
}
/** how it came: the day, and by whom, how, or for what */
export function whence(lang: Lang, id: TreasureId, got: Got, books: TreasureBooks) {
  const t = TREASURE_BY[id], { day, by } = got[id] ?? { day: null }, who = KINDS.find((k) => k.kind === by)
  const how = t.from === 'gift' ? (who ? tl(lang, `${who.zh}送的`, `${who.ja}から`, `from a ${who.en}`) : tl(lang, '客人送的', 'お客さんから', 'from a customer'))
    : t.from === 'post' ? tl(lang, '寄來的', '郵便で届いた', 'came by post')
      : t.from === 'found' ? tl(lang, '打烊後找到的', '閉店後に見つけた', 'found after closing') : howOf(lang, id, books)
  return day === null ? how : tl(lang, `第 ${day} 天，${how}`, `${day} 日目・${how}`, `Day ${day}: ${how}`)
}
/** how far along: what's counted, not a thing done once */
export function farOf(lang: Lang, id: TreasureId, books: TreasureBooks) {
  const at = treasureAt(id, books)
  if (!at || at.of === 1) return ''
  if (id === 'stars') return books.stars === null ? '' : tl(lang, `現在 ${books.stars.toFixed(1)} 顆星，${books.reviews} 則`, `いま ${books.stars.toFixed(1)}・${books.reviews} 件`, `now ${books.stars.toFixed(1)}, ${books.reviews} reviews`)
  if (id === 'soroban') return tl(lang, `最高 ${money(at.n)}`, `最高 ${money(at.n)}`, `best ${money(at.n)}`)
  return `${at.n.toLocaleString('en-US')} / ${at.of.toLocaleString('en-US')}`
}
