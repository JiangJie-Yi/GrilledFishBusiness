import { FELT, PLAIN, TENSION, type Felt } from '@/data/moodActs'

/**
 * How strongly each expression's shown (item 1918: data/moodActs' TENSION), in percent, as the character panel sets it and the browser keeps it.
 */
/** what it's set to, of the expressions a tile stands for (the first's) */
export const tensionOf = (felts: readonly Felt[]) => TENSION[felts[0]] ?? PLAIN
/** them all set to `p`; back at PLAIN, not kept at all. Whether anything's changed */
export function setTo(felts: readonly Felt[], p: number): boolean {
  const v = Math.round(Math.min(100, Math.max(0, p)))
  let moved = false
  for (const f of felts) {
    if ((TENSION[f] ?? PLAIN) === v) continue
    moved = true
    if (v === PLAIN) delete TENSION[f]
    else TENSION[f] = v
  }
  return moved
}
/** what's kept, read: expressions there are, whole percents within 0 and 100; anything else of it left out */
export function readTension(raw: string | null): Partial<Record<Felt, number>> {
  const out: Partial<Record<Felt, number>> = {}
  let v: unknown = null
  try { v = JSON.parse(raw ?? 'null') } catch { /* (none that can be read) */ }
  if (!v || typeof v !== 'object') return out
  for (const f of FELT) {
    const p = (v as Record<string, unknown>)[f]
    if (typeof p === 'number' && p >= 0 && p <= 100 && Math.round(p) !== PLAIN) out[f] = Math.round(p)
  }
  return out
}
/** all of it set as `now` has it; the expressions whose tension that changes */
export function allTo(now: Partial<Record<Felt, number>>): Felt[] {
  const moved = FELT.filter((f) => TENSION[f] !== now[f])
  for (const f of moved) { const p = now[f]; if (p === undefined) delete TENSION[f]; else TENSION[f] = p }
  return moved
}
