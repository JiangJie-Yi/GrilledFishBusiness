// (item 1852) Esc shuts what's open, one thing a press, the one on top first (game/system/escOrder): every panel, drawer, card and menu tells of
// itself with useEsc while it's open, and one listener for them all shuts the top one. Each had a listener of its own, so one press shut two of
// them at once (the till's panel and the owner's clothes), and those with none (the menu) never shut.
import { useEffect, useRef } from 'react'
import { keep } from '@/game/system/hotKeep'
import { escTop } from '@/game/system/escOrder'

interface Open { under: boolean; shut: () => void }
// (kept through a hot update: what's open then is still shut by the copy after)
const OPEN = keep(import.meta.hot, 'esc-open', [] as Open[])

const onKey = (e: KeyboardEvent) => {
  // (not a word being put together by an input method, nor the key held down, nor one that's been taken already)
  if (e.key !== 'Escape' || e.defaultPrevented || e.repeat || e.isComposing) return
  const top = escTop(OPEN)
  if (!top) return
  e.preventDefault()
  top.shut()
}

/** Esc shuts this while it's `open`; `under`: only once nothing else is open (the shop's menu) */
export function useEsc(open: boolean, onClose: () => void, under = false) {
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  // (its place among those open is when it was opened: not taken anew as `onClose` is made anew)
  useEffect(() => {
    if (!open) return
    const it: Open = { under, shut: () => close.current() }
    OPEN.push(it)
    window.addEventListener('keydown', onKey)
    return () => {
      OPEN.splice(OPEN.indexOf(it), 1)
      if (!OPEN.length) window.removeEventListener('keydown', onKey)
    }
  }, [open, under])
}
