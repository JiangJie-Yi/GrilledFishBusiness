// (item 1914) One of the staff rattled (game/staff/nerve, as their figure felt it): their face and a grumble, over their head and in the log; a
// steadier colleague by them, a word to it. The shop shut, nothing on any of them
import { useEffect, type MutableRefObject } from 'react'
import { RATTLED, STEADIES } from '@/data/nerveLines'
import type { Lang } from '@/data/i18n'
import { NERVE_TELL, restNerves } from '@/game/staff/nerve'
import { moodFor, SHOP } from '@/game/world/shopState'

type Say = MutableRefObject<(id: string, pool: Record<Lang, readonly string[]>, day: number, k?: number) => void>
export function useNerveTell(ai: boolean, sayStaff: Say) {
  useEffect(() => {
    if (!ai) return
    const timers = new Set<number>()
    NERVE_TELL.tell = ({ id, kind, by }) => {
      if (kind === 'settled') return
      moodFor(id, 'mad', kind === 'rattled' ? 4200 : 2600)
      if (kind === 'again') return
      const k = Math.floor(Math.random() * 3)
      sayStaff.current(id, RATTLED, SHOP.day, k)
      if (!by) return
      const t = window.setTimeout(() => { timers.delete(t); sayStaff.current(by, STEADIES, SHOP.day, k) }, 1900)
      timers.add(t)
    }
    return () => { NERVE_TELL.tell = () => {}; timers.forEach((t) => window.clearTimeout(t)); restNerves() }
  }, [ai, sayStaff])
}
