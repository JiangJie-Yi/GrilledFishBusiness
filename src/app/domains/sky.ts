// (item 1140: out of App.tsx) the sky and the theme, the menu folded, the panels' sounds
import { useSky } from '@/app/hooks'
import { themeOf, type Sky, skyAt } from '@/game/world/clock'
import { flushSync } from 'react-dom'
import { useClock } from '@/ui/kit/clockStore'
import { useEffect, useState, useRef } from 'react'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import type { ShopCore } from '@/app/core/shop'
import type { ViewCore } from '@/app/core/view'
import type { ChatCore } from '@/app/core/chat'
import type { PanelsPart } from './panels'
import type { DayLogPart } from './dayLog'

export function useSkyTheme(chatCore: ChatCore, viewCore: ViewCore, shopCore: ShopCore, panelsPart: PanelsPart, dayLogPart: DayLogPart) {
  const { talk } = chatCore
  const { office, setOffice, showRating, viewMenu } = viewCore
  const { ai } = shopCore
  const { drinksOpen, editOn, fridgeOpen } = panelsPart
  const { daySum } = dayLogPart
  const [sky, setSky] = useSky()
  const theme = themeOf(sky)
  /**
   * One part of the day turned to the next (day to dusk, dusk to night...) as a dissolve, not a cut (the owner's: ease-in-out, 0.65 s): the
   * browser holds a picture of the page as it is (the room and the panels alike), the change is made under it, and the one fades into the
   * other (a view transition; index.css's `theme-fading`). A browser without them, or one set to reduce motion, just changes.
   */
  const switchSky = (next: Sky) => {
    const root = document.documentElement
    // (nor on a Mac: Chrome there draws the page with Skia Graphite, and its GPU process went down mid-transition, the full page with the 3D
    // view held as pictures twice over: the owner's MacBook logged 'No SurfaceAnimationManager' around each crash)
    const mac = /Mac/i.test(navigator.platform) || /Macintosh/i.test(navigator.userAgent)
    if (!('startViewTransition' in document) || mac || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSky(next)
      return
    }
    root.classList.add('theme-fading')
    const done = () => root.classList.remove('theme-fading')
    const t = document.startViewTransition(() => flushSync(() => setSky(next)))
    t.ready.catch(() => {})
    t.finished.then(done, done)
  }
  // (the parts of the day come round with the game's clock (the owner's), or at the sun on it pressed: the room dissolves into the next)
  const clockSky = useClock((c) => skyAt(c.minute))
  useEffect(() => {
    if (clockSky !== sky) switchSky(clockSky)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockSky])
  // the menu can be folded away to give the food the whole screen
  const [menuFolded, setMenuFolded] = useState(false)
  // (the menu's tags on the wall clicked (item 364, the owner's 「可以按會開菜單」): the shop open, its menu's board unfolded; shut, the
  // office's menu book, where what's on the menu is chosen)
  useEffect(() => {
    const ask = () => { if (ai) setMenuFolded(false); else setOffice('book') }
    window.addEventListener('jgs-menu', ask)
    return () => window.removeEventListener('jgs-menu', ask)
  }, [ai, setOffice])
  // (a line of the owner's from the room itself, into the log: his tasting at the sake stand (item 363))
  useEffect(() => {
    const said = (e: Event) => { const t = (e as CustomEvent<string>).detail; if (t) talk('owner', t) }
    window.addEventListener('jgs-owner-says', said)
    return () => window.removeEventListener('jgs-owner-says', said)
  }, [talk])
  // (every panel heard as it opens and as it shuts (the owner's): the rating's drawer, the office, the stock, the drinks, the views' menu,
  // the menu folded away and back, the developer's panel)
  usePanelSound(showRating)
  usePanelSound(office !== null)
  usePanelSound(fridgeOpen)
  usePanelSound(daySum !== null)
  usePanelSound(drinksOpen)
  usePanelSound(viewMenu)
  usePanelSound(!menuFolded)
  // (item 1852: and Esc folds the open shop's menu away once nothing over it is open)
  useEsc(ai && !menuFolded && !editOn, () => setMenuFolded(true), true)
  usePanelSound(editOn)
  // (in edit mode the menu is folded away first, to leave the room in view; it comes back as it was when editing ends)
  const foldedBeforeEdit = useRef<boolean | null>(null)
  useEffect(() => {
    if (editOn) {
      foldedBeforeEdit.current = menuFolded
      setMenuFolded(true)
    } else if (foldedBeforeEdit.current !== null) {
      setMenuFolded(foldedBeforeEdit.current)
      foldedBeforeEdit.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editOn])
  return { menuFolded, setMenuFolded, sky, theme }
}
export type SkyPart = ReturnType<typeof useSkyTheme>
