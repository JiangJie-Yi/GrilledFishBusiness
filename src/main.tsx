// (first of all, the page's timers: run on time with the window put away too, item 1872; every module after it takes these)
import '@/scene/kit/awayTimers'
// (in development: every texture and shape noted as it's made, to let go of what a hot update leaves behind)
import '@/scene/render/gpuSweep'
// (in development: the React roots drei's <Html> makes and takes down unseen under StrictMode, not kept for good by React Refresh: item 1570)
import '@/app/refreshRoots'
// (the site's models and pictures fetched anew as they change: each one's address with its content's hash, item 478)
import '@/scene/render/assetVersions'
// (and a phone fetches none of the 3D shop: it draws it flat)
import '@/scene/render/flatGate'
// (which files are still on their way, counted from the first: the shop's made once they're in, item 1833)
import '@/scene/render/FilesIn'
// (the sun only out of doors (item 721): three's lighting chunk with the shop's indoor boxes in it, before any program's made)
import '@/scene/render/indoorSun'
// (every lamp worked out only where its light gets to (item 1833): the same chunk's other loops, before any program's made too)
import '@/scene/render/lampReach'
// (models whose pictures are KTX2 read with a KTX2 loader, item 571)
import '@/scene/render/ktx2'
// (the pictures the game paints, kept off the graphics card: they survive its resets)
import '@/scene/render/canvasKeep'
import '@/scene/render/triProfiler'
// (what's hidden not placed afresh every frame: three's matrix update going into every hidden group's insides, item 804)
import '@/scene/render/hiddenMatrices'
// (every sound effect through one switch: muted together from the clock, top right)
import '@/scene/interact/sfx'
// (item 1738: the currency the sums are shown in, a setting, read before anything's drawn)
import '@/ui/kit/currency'
// (every button's press sinks at once and springs back as it's let go, as an iPhone's: item 179)
import '@/ui/kit/pressFeel'
import { Fragment, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { Crash } from '@/ui/screens/Crash'

// (item 767: `?strict=0` in the address, the page without React's StrictMode, which in development renders every component twice; StrictMode
// as ever otherwise)
const Strict = new URLSearchParams(location.search).get('strict') === '0' ? Fragment : StrictMode

createRoot(document.getElementById('root')!).render(
  <Strict>
    <Crash>
      <App />
    </Crash>
  </Strict>,
)

// started fine: a later failed load (after another deploy) may retry again
try {
  sessionStorage.removeItem('canteen-boot-retry')
} catch {
  // storage blocked
}
