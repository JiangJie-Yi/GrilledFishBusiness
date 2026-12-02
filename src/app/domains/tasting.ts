// (item 1140: out of App.tsx) tasting at the grill: what was eaten, its rating and notes
import { useState, useEffect, useCallback } from 'react'
import { paused } from '@/scene/kit/speed'
import { DIGEST_KCAL_PER_SEC, ALL_ITEMS } from '@/app/dishes'
import type { Notes, Step } from '@/game/types'
import { SAVED } from '@/app/saved'
import { DISHES } from '@/data/menu'
import { nameIn } from '@/data/i18n'
import type { ChatCore } from '@/app/core/chat'

export function useTasting(chatCore: ChatCore) {
  const { langRef } = chatCore
  // how full you are: every bite eaten adds its calories, and they slowly digest away
  const [kcal, setKcal] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => { if (!paused()) setKcal((k) => Math.max(0, k - DIGEST_KCAL_PER_SEC)) }, 1000)
    return () => window.clearInterval(id)
  }, [])
  // 評價: the average 美味 of everything eaten
  const [rating, setRating] = useState({ sum: 0, n: 0 })
  // 試吃筆記: every food tried, how it tasted and how it was cooked; the last one is shown under the stomach
  const [notes, setNotes] = useState<Notes>(() => SAVED?.notes ?? {})
  const [lastTry, setLastTry] = useState<{ name: string; taste: number; key: number } | null>(null)
  const onEat = useCallback((id: string, taste: number, how?: { doneness?: number; dabs?: Record<string, number>; steps?: Step[]; dip?: string[] }) => {
    const item = ALL_ITEMS.get(id) ?? DISHES.flatMap((d) => d.bases).find((b) => b.id === id)
    const cal = (item as { kcal?: number } | undefined)?.kcal ?? 0
    setKcal((k) => k + cal)
    setRating((r) => ({ sum: r.sum + taste, n: r.n + 1 }))
    const name = item ? nameIn(langRef.current, item) : id
    setNotes((all) => ({ ...all, [id]: { name, tries: [...(all[id]?.tries ?? []), { taste, ...how, at: Date.now() }] } }))
    setLastTry({ name, taste, key: Date.now() })
  }, [langRef])
  // (dev only: the browser tests try dishes without cooking them in 3D)
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __eat?: typeof onEat }).__eat = onEat
  }, [onEat])
  return { kcal, lastTry, notes, onEat, rating, setNotes }
}
export type TastingPart = ReturnType<typeof useTasting>
