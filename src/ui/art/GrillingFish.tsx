import { fishMood } from '@/game/system/loadingFish'
import { FISH_EMBLEM } from './fishEmblem'

// (its fire's picture from the site's own base, as Vite writes the placeholder's in index.html: one and the same file, already here)
const EMBLEM = FISH_EMBLEM.replace('src="/', `src="${import.meta.env.BASE_URL}`)

/**
 * The loading screen's emblem (scripts/fish-emblem.py): a salt-grilled black sea bream (item 1228; an ayu before) over a charcoal fire (item
 * 1450; three flat flames before) in a gold-ringed medallion. It
 * cooks as the shop loads: `done` (0..1) takes it from raw to golden, the grill's bars searing in and the salt coming up white. How it takes
 * it (game/system/loadingFish) is a class on its wrap: from the middle hot, sweating and panting (item 1453), near the end cooked.
 */
export function GrillingFish({ done = 0 }: { done?: number }) {
  return <div className={`fish-emblem-wrap is-${fishMood(done)}`} style={{ '--done': Math.max(0, Math.min(1, done)) } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: EMBLEM }} />
}
