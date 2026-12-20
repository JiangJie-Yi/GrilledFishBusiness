import { FISH_EMBLEM } from './fishEmblem'

// (its fire's picture from the site's own base, as Vite writes the placeholder's in index.html: one and the same file, already here)
const EMBLEM = FISH_EMBLEM.replace('src="/', `src="${import.meta.env.BASE_URL}`)

/**
 * The loading screen's emblem (scripts/fish-emblem.py): a salt-grilled black sea bream (item 1228; an ayu before; drawn finer, item 1464)
 * over a charcoal fire (item 1450; three flat flames before) in a gold-ringed medallion. It
 * cooks as the shop loads: `done` (0..1) takes it from silver to golden brown, browned in from its edges, the salt on its fins coming up
 * white; from halfway its eye an X (item 1558; it was near the end), near the end its mouth open (item 1230). The heap of binchotan under it
 * (item 1659; a flat row of small bits before) catches with it, from its middle out.
 */
export function GrillingFish({ done = 0 }: { done?: number }) {
  return <div className="fish-emblem-wrap" style={{ '--done': Math.max(0, Math.min(1, done)) } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: EMBLEM }} />
}
