import { useEffect, useLayoutEffect, useState } from 'react'
import { shopView, showsFlat, type ShopView } from '@/game/system/device'
import { gameSpeed } from '@/game/world/pause'
import { hushSfx } from '@/scene/interact/sfx'
import { GAME_SPEED } from '@/scene/kit/speed'
import { coverShop } from '@/scene/render/FramePacer'
import { MOBILE } from '@/scene/render/flatGate'
import { whenWarm } from '@/scene/render/Prewarm'
import { skyAt, themeOf, type Sky } from '@/game/world/clock'
import { getClock } from '@/ui/kit/clockStore'

export function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}
/**
 * A phone, by its size or by its word (game/device's showsFlat; the owner's): no 3D at all, none of its models downloaded (scene/flatGate), a
 * card saying the game isn't open on phones yet (PhoneClosed; the flat 2D version for phones was taken out, item 188); anything else, a
 * computer or a tablet, is the web page in full 3D, its full models only. (item 1833: a computer's window made that small with the shop in it:
 * the card over the shop, game/device's shopView)
 */
function usePhone(): ShopView {
  const flat = () => showsFlat({ width: window.innerWidth, height: window.innerHeight, mobile: MOBILE })
  const [view, setView] = useState<ShopView>(() => shopView(flat()))
  useEffect(() => {
    const onResize = () => setView((was) => shopView(flat(), was))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return view
}
/**
 * What the page shows (usePhone), and how fast the game runs by it (game/world/pause; item 1552: the editor (G) stands it still whether the shop's
 * open or shut; the day's closing sheet too). (item 1833) The shop out of sight under a phone's card: nothing of it heard, its time stood still, none
 * of it drawn, till it's seen again. The window made that small while it's still loading, it's drawn on under the card till it's ready to be shown
 * (scene/render/Prewarm): its pictures go up and its programs are made as those frames are drawn; left till the window grew again, they'd all have come
 * then, with the shop in view.
 */
export function useShopView(speed: number, editing: boolean, sheetUp: boolean): ShopView {
  const view = usePhone(), covered = view === 'covered'
  useEffect(() => {
    if (!covered) return
    const ready = whenWarm(() => coverShop(true))
    hushSfx(true)
    return () => { ready(); coverShop(false); hushSfx(false) }
  }, [covered])
  useEffect(() => { GAME_SPEED.value = gameSpeed(speed, editing, sheetUp, covered) }, [speed, editing, sheetUp, covered])
  return view
}
export function useSky(): [Sky, (s: Sky) => void] {
  // (the part of the day on the game's clock (the owner's: day and night come round with the time, dawn and dusk between them): a new game's
  // ten in the morning, a page brought back after its 3D view was lost the time it was); on the page as its look (data-theme: dark by night
  // only) and as the light outside (data-sky: the round window's view and paper, its shaft of light, follow it)
  const [sky, setSky] = useState<Sky>(() => skyAt(getClock().minute))
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = themeOf(sky)
    root.dataset.sky = sky
  }, [sky])
  return [sky, setSky]
}
