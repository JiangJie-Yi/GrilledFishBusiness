/**
 * (item 1798, development only) The page, loaded again by its dev server, goes on from that moment, as after a lost 3D view (AppCanvas): the
 * game is kept for this tab first (`RELOAD.take`, the app's own: app/domains/device). The server has it load again for a merge's burst of
 * files or a model changed under it (vite.config's wholeOnBurst), and once it's back after a restart (its config changed in a merge).
 *
 * And for a hot update that runs on up through the importers. One shared file is saved (bar.ts), and each module that can't take it in place
 * (React's "Could not Fast Refresh": one that exports more than components, nearly every one of the game's) hands it on to its importers,
 * which run afresh in turn, their own state begun anew: 12-21 00:01:05, bar.ts alone (item 1751), 20 and more modules after it, Boss.tsx five
 * times over; 12-20 17:14, Boss.tsx alone (a new export), 542 errors of the boss's bones. CASCADE of them within SPAN, and the page loads
 * itself again there and then, with the game as it was before the update that set it off. The dev server called for that at first, and the
 * page got to it last: it takes the server's messages one at a time, 60 hot updates stood in front (17 s), and by then the app had begun
 * anew, nothing kept.
 *
 * All of it here, in a module that imports nothing: Vite drops a module's listeners as it runs again, and device.ts is among those run again
 * by the very updates this is for. This one never is.
 */

/** the app's: the game as it is now, taken (what's given back writes it down for this tab) */
export const RELOAD: { take: (() => () => void) | null } = { take: null }

const hot = import.meta.hot
if (hot) {
  const CASCADE = 3, SPAN = 1500
  // (the modules that couldn't take their hot update, each once, with when: those of the last SPAN)
  const hops = new Map<string, number>()
  let before: (() => void) | null = null, leaving = false, every = 0
  const take = () => { try { return RELOAD.take?.() ?? null } catch { return null } }
  const keep = () => { if (!leaving) take()?.() }
  const forget = () => { const now = Date.now(); for (const [p, t] of hops) if (now - t > SPAN) hops.delete(p) }
  // (the page left, by the player's own reload too: that one goes back to the save point, as ever (item 1671))
  window.addEventListener('beforeunload', () => { leaving = true })
  // (the game as it is before a hot update; not before each of a run already on its way up)
  hot.on('vite:beforeUpdate', () => { forget(); if (!hops.size) before = take() })
  hot.on('vite:invalidate', ({ path }) => {
    if (leaving) return
    forget()
    hops.set(path, Date.now())
    if (hops.size < CASCADE) return
    before?.()
    leaving = true
    location.reload()
  })
  // (another page's html changed loads this one again only as Vite's own test has it: none of the editor's, the back office's)
  hot.on('vite:beforeFullReload', (p) => {
    if (p?.path?.endsWith('.html')) {
      const page = decodeURI(location.pathname), at = import.meta.env.BASE_URL + p.path.slice(1)
      if (page !== at && p.path !== '/index.html' && !(page.endsWith('/') && page + 'index.html' === at)) return
    }
    keep()
  })
  // (the dev server gone: the page loads itself again once it's back, the game going on till then; kept every few seconds meanwhile)
  hot.on('vite:ws:disconnect', () => { keep(); window.clearInterval(every); every = window.setInterval(keep, 3000) })
}
