// A dish as it's served: its picture off the sheets scripts/dish-shots.mjs takes of the shop's own plates (item 1861, the owner's 「料理圖要符合實際…
// 真得要有料理圖」), and what's been put on it (soy's shine, miso's smears, a dusting, a wedge of lemon) laid over it, a layer a seasoning. For the
// recipe book, the open menu and what a customer has in mind; the foods as they're kept (the pantry, the stock) are ui/art/FoodArt's.
import { memo, useSyncExternalStore, type CSSProperties } from 'react'
import type { Seasoning } from '@/data/recipes'
import { DAB_AT, DAB_SHEET, DISH_ORDER, DISH_SHEET, LEMON_AT } from './dishSheet'
import { SeasoningArt } from './SeasoningArt'

const AT = new Map(DISH_ORDER.map((id, n) => [id, n]))
/** the shop's own sets, by the names their entries have had */
const plain = (id: string) => (id.startsWith('set-') ? id.slice(4) : id)
/** whether there's a picture of it (a food on the menu, a dish of the kitchen's, the bowls, the shop's sets) */
export const hasDishArt = (id: string) => AT.has(plain(id))

/** The sheets are asked for once the first dish is to be shown and the page has a moment (never ahead of the shop's own files as it opens); the
 * dishes come in together as they're there */
let there = false, asked = false
const waiting = new Set<() => void>()
const kept: HTMLImageElement[] = []
function ask() {
  if (asked || typeof Image === 'undefined') return
  asked = true
  const go = () => {
    const all = [DISH_SHEET, DAB_SHEET].map((s) => {
      const i = new Image()
      i.fetchPriority = 'low'
      i.src = import.meta.env.BASE_URL + s.file
      kept.push(i)
      return i.decode()
    })
    Promise.all(all).then(() => { there = true; for (const w of waiting) w() }, () => { asked = false; kept.length = 0 })
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 3000 })
  else setTimeout(go, 400)
}
const wait = (w: () => void) => { waiting.add(w); ask(); return () => { waiting.delete(w) } }

/** one of a sheet's pictures filling its box, whatever its size */
const cell = (s: { file: string; cols: number; rows: number }, n: number): CSSProperties => ({
  backgroundImage: `url(${import.meta.env.BASE_URL + s.file})`,
  backgroundSize: `${s.cols * 100}% ${s.rows * 100}%`,
  backgroundPosition: `${((n % s.cols) / Math.max(1, s.cols - 1)) * 100}% ${(Math.floor(n / s.cols) / Math.max(1, s.rows - 1)) * 100}%`,
})

/** the dishes of a menu entry (data/recipes' dishOf: `Daikon|miso+yuzu`, a set's joined by &), three at the most, each once */
function partsOf(dish: string) {
  const out: { id: string; dabs: Seasoning[] }[] = []
  for (const p of dish.split('&')) {
    const [id, dabs] = p.split('|')
    if (AT.has(plain(id)) && !out.some((o) => o.id === plain(id))) out.push({ id: plain(id), dabs: (dabs ? dabs.split('+') : []) as Seasoning[] })
  }
  return out.slice(0, 3)
}

/** `dish`: its key on the menu (dishOf); sized by what it's in (.dish-art: as wide as that, four to three) */
export const DishArt = memo(function DishArt({ dish }: { dish: string }) {
  const ready = useSyncExternalStore(wait, () => there)
  const parts = partsOf(dish)
  return (
    <span className={`dish-art${ready ? ' is-in' : ''}${parts.length > 1 ? ` is-set of-${parts.length}` : ''}`} aria-hidden="true">
      {ready && parts.map(({ id, dabs }) => {
        // (a seasoning nobody would think to put on it has no layer of its own: its pot shown beside it)
        const on = (k: Seasoning) => { const n = k === 'lemon' ? LEMON_AT[id] : DAB_AT[id]?.[k]; return n === undefined ? null : cell(k === 'lemon' ? DISH_SHEET : DAB_SHEET, n) }
        const odd = dabs.filter((k) => !on(k))
        return (
          <span key={id} className="dish-art-one" style={cell(DISH_SHEET, AT.get(id)!)}>
            {dabs.map((k) => { const at = on(k); return at && <i key={k} style={at} /> })}
            {odd.length > 0 && <em>{odd.map((k) => <SeasoningArt key={k} k={k} />)}</em>}
          </span>
        )
      })}
    </span>
  )
})
