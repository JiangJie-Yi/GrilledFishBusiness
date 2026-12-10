import { fishMood } from '@/game/system/loadingFish'
import { FISH_EMBLEM } from './fishEmblem'

// (its fire's picture from the site's own base, as Vite writes the placeholder's in index.html: one and the same file, already here)
const EMBLEM = FISH_EMBLEM.replace('src="/', `src="${import.meta.env.BASE_URL}`)

/**
 * The loading screen's emblem (scripts/fish-emblem.py): a little round bream (item 1461; a likeness of a black sea bream before, item 1228)
 * over a charcoal fire (item 1450; three flat flames before) in a gold-ringed medallion. It
 * cooks as the shop loads: `done` (0..1) takes it from silver-blue to red, from its belly up, then golden, the salt coming up white on its
 * fins. How it takes it (game/system/loadingFish) is a class on its wrap: from the middle hot, sweating and puffing (item 1453), near the end cooked.
 */
export function GrillingFish({ done = 0 }: { done?: number }) {
  return <div className={`fish-emblem-wrap is-${fishMood(done)}`} style={{ '--done': Math.max(0, Math.min(1, done)) } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: EMBLEM }} />
}
