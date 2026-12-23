// What a customer's plate says when pointed at (item 279, the owner's, 2026-11-17: 「這兩hover也得有提示」, a plate left with its bones
// and sticks, and a clean round plate): its name, and where it is in its round: whose, being eaten off or done with (what's left on it),
// whom it waits for. Pure: GuestBar3D asks it as the pointer comes onto a plate; ui's tip shows it in the page's language (data/tipText).
import type { Lang } from '@/data/i18n'
import type { PlateKind } from './plateSize'

/** where a plate is in its round (GuestBar3D's PlateRun): laid at the plating place with its food, carried to its seat (by a server, or by
 * itself with nobody on the floor), set before its customer, left dirty till a server clears it, on the server's tray, cleared by itself,
 * washed and going back to the racks */
export type PlatePhase = 'ready' | 'serve' | 'carry' | 'set' | 'dirty' | 'taken' | 'clear' | 'home'

/** each of the shop's plates by its name (game/plateSize's kinds) */
export const PLATE_NAME: Record<PlateKind, string> = { long: '長角皿', round: '丸皿', mame: '豆皿', wide: '大皿' }

/** what's left on a plate done with: the fish's bones, the skewers, the tissue they wiped their mouth with, their emptied drink beside it */
export type PlateLeft = { bones?: number; sticks?: number; tissue?: boolean; drink?: boolean }

/** what's left on it, its pieces between ・ (none: '') */
export function leftOn(p: PlateLeft): string {
  const parts: string[] = []
  if (p.bones) parts.push(`魚骨 ${p.bones} 副`)
  if (p.sticks) parts.push(`竹籤 ${p.sticks} 根`)
  if (p.tissue) parts.push('用過的紙巾')
  if (p.drink) parts.push('喝完的飲料')
  return parts.join('・')
}

/** a plate's state in a line or three (between ｜): whose (its seat, numbered from 1 as the seats' discs are), and what's next for it */
export function plateSays(p: PlateLeft & { phase: PlatePhase; seat: number }): string {
  const n = p.seat + 1
  const lines = (...l: string[]) => l.filter(Boolean).join('｜')
  switch (p.phase) {
    case 'ready': return lines('裝好盤了', `等外場端到 ${n} 號座`)
    case 'serve':
    case 'carry': return `端去 ${n} 號座`
    case 'set': return `${n} 號座的客人在吃`
    case 'dirty': return lines(`${n} 號座吃完了`, leftOn(p), '等外場來收')
    case 'taken': return lines(`${n} 號座的，外場收走了`, leftOn(p), '送去洗')
    case 'clear': return lines(`${n} 號座的，收去洗`, leftOn(p))
    case 'home': return '洗好了，放回碗盤架'
  }
}

/** (item 1669) how wide a line of a label comes out, roughly, in its font's size (em): a Chinese or Japanese character one, a space a third,
 * anything else a little over half */
export function lineEm(s: string): number {
  let w = 0
  for (const ch of s) w += ch.charCodeAt(0) >= 0x2e80 ? 1 : ch === ' ' ? 0.3 : 0.56
  return w
}
/** (item 1669) the most a pointed-at plate's title may take (em): its tag's 320 px less its padding, at the title's 14 px, a little to spare
 * (the title's kept on one line) */
export const DISH_TITLE_EM = 19
/** a dish on a plate as its title names it: as the menu names it (`full`, in the page's language), and the food alone (`short`) for where
 * that's longer than the title holds */
export type DishName = { full: string; short: string }
/**
 * (item 1669, the owner's 「我hover過去應該要標示出是甚麼料理」) What a plate pointed at is titled while there's still food on it: the dishes on
 * it (`names`, each once): one as the menu names it; two together (、, or & in English) where they fit on the title's one line; more, the
 * first and how many more. Where a name's longer than the line holds, its English without what it's served with (" with Lemon"), else the
 * food alone. Null with nothing on it: the plate's own name, as before
 */
export function dishTitle(names: readonly DishName[], lang: Lang): string | null {
  const seen = new Map<string, DishName>()
  for (const d of names) if (d.full && !seen.has(d.full)) seen.set(d.full, d)
  const u = [...seen.values()]
  if (!u.length) return null
  const fits = (s: string) => lineEm(s) <= DISH_TITLE_EM
  const one = (d: DishName) => {
    if (fits(d.full)) return d.full
    const bare = lang === 'en' ? d.full.split(' with ')[0] : ''
    return bare && fits(bare) ? bare : d.short
  }
  if (u.length === 1) return one(u[0])
  const join = lang === 'en' ? ' & ' : '、'
  if (u.length === 2) {
    for (const both of [`${one(u[0])}${join}${one(u[1])}`, `${u[0].short}${join}${u[1].short}`]) if (fits(both)) return both
  }
  const more = u.length - 1
  const tail = lang === 'en' ? ` and ${more} more` : lang === 'ja' ? `ほか ${more} 品` : `等 ${u.length} 道`
  return fits(one(u[0]) + tail) ? one(u[0]) + tail : u[0].short + tail
}
