import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, normalizePath, type Plugin } from 'vite'
import { bootMarkup } from './src/ui/art/loadingLook.ts'

const LIVE_STATE = fileURLToPath(new URL('./blender/live_state.json', import.meta.url))

/**
 * The page's first placeholder (item 798): index.html's #boot, shown till the app's code has come, and its look written in from what the
 * app's own loading veil is drawn with (ui/art/loadingLook, src/styles/loading.css and the fish emblem's), so the two are one and the same
 * and the one takes the other's place unseen. It was a copy kept by hand in the page, and had drifted (a lighter board than the app's).
 */
function bootLook(): Plugin {
  const css = () => ['loading.css', 'fish-emblem.css'].map((f) => readFileSync(fileURLToPath(new URL(`./src/styles/${f}`, import.meta.url)), 'utf8')).join('\n')
  return {
    name: 'boot-look',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace('<!-- boot look -->', () => `<style>\n${css()}</style>`)
        .replace('<!-- boot -->', () => `<div id="boot" class="loading-screen" role="status" aria-live="polite">${bootMarkup()}</div>`),
    },
  }
}

/**
 * Dev-only bridge to Blender: the page POSTs what's on screen (dish, ordered items) and we write it to
 * blender/live_state.json, which blender/open_live.py polls to mirror the scene.
 */
function blenderBridge(): Plugin {
  return {
    name: 'canteen-blender-bridge',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__canteen/state', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }
        let body = ''
        req.on('data', (chunk) => (body += chunk))
        req.on('end', async () => {
          try {
            JSON.parse(body)
            await writeFile(LIVE_STATE, body)
            res.statusCode = 204
          } catch {
            res.statusCode = 400
          }
          res.end()
        })
      })
    },
  }
}

/** the version the game shows (the owner's: v0.01 to start, up 0.01 with every push to main): on GitHub, the deploy's run number (it goes
 * up one with each push, deploy.yml's GAME_RUN) counted from the push that was v0.01 (run 256); here, where nothing's been pushed yet,
 * "dev" and the commit it's built from */
const FIRST_RUN = 255
function gameVersion() {
  const run = Number(process.env.GAME_RUN)
  if (run > FIRST_RUN) {
    const n = run - FIRST_RUN
    return `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`
  }
  try {
    return `dev (${execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()})`
  } catch {
    return 'dev'
  }
}

/** each model's, picture's and light's content hash (item 478, the owner's 「本地端 and GitHub 上，兩者怎差這麼多?」): GitHub Pages lets a
 * browser keep what it fetched for ten minutes, and the site's files are at the same addresses build after build, so a model changed and
 * pushed was seen as it was (the beckoning cats' coats, taken off, still on there). scene/render/assetVersions puts each one's hash on its address:
 * only what's changed is fetched anew. Built only (the dev server's files are always fresh) */
function assetHashes(): Record<string, string> {
  const root = fileURLToPath(new URL('./public', import.meta.url))
  const out: Record<string, string> = {}
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(glb|gltf|bin|png|jpe?g|webp|ktx2|hdr|exr)$/i.test(f)) out[relative(root, p).replace(/\\/g, '/')] = createHash('sha1').update(readFileSync(p)).digest('hex').slice(0, 10)
    }
  }
  for (const d of ['models', 'textures', 'hdris']) { try { walk(join(root, d)) } catch { /* (not there) */ } }
  return out
}

/**
 * (item 1570) In development only, the game's own modules served without a source map. A hot update (another window's work merged into
 * main, the owner's page taking it) has the browser load a fresh copy of each module it touches, and every copy before is kept for good (a
 * page's module map never lets one go), its whole text with it. Vite wrote each module's map onto its end, the original source in it and
 * all of it in base64: two thirds of the text (GuestBar3D.tsx served as 3.08 MB, 2.1 MB of it the map). A hot update of GuestBar3D.tsx
 * left 4.9 MB on the page for good, 2.4 without its map; Roasting.tsx 2.7 and 2.1 (the heap after a forced collection, the same page
 * taking each twice as served and twice so: tests/e2e/_hotmap1570.mjs, out of git); the owner's page took 395 hot updates in a day
 * (GuestBar3D.tsx 113 of them, Roasting.tsx 89, Boss.tsx 85), and showed a 652 MB heap. Without the maps the developer tools show the served
 * code, not the .tsx; the probes' profiles and stack traces were in the served code's lines already (`DEV_MAPS=1 npm run dev` serves them
 * with their maps again, for a stepping through the .tsx). Not in the tests (vitest's traces are mapped back to the source through them)
 * nor in the build.
 */
function noDevMaps(): Plugin {
  return {
    name: 'no-dev-maps',
    enforce: 'post',
    apply: (_, env) => env.command === 'serve' && env.mode !== 'test' && !process.env.VITEST && process.env.DEV_MAPS !== '1',
    transform(code, id) {
      const file = id.split('?')[0]
      if (file.includes('/node_modules/') || !/\/src\/.+\.[cm]?[jt]sx?$/.test(file)) return null
      // ({ mappings: '' }: the map dropped, and Vite's own fallback map (the code again, as its source) not written in its place either)
      return { code, map: { mappings: '' } }
    },
  }
}

// https://vite.dev/config/
// GitHub Pages serves the site from https://<user>.github.io/<repo>/: built on GitHub, the repo's own name (so the site
// works whatever the repo's called); built here, and in `vite preview`, GrilledFishBusiness
const REPO = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'GrilledFishBusiness'
/**
 * The speaker's songs (item 1682): what sound files are in public/music/, as music/list.json, so a song put in the folder is on the speaker's
 * list without a line of code. Read afresh at each ask while developing (a song dropped in is there the next time the speaker's pointed at);
 * written into the build as it is then. Only the names: which are songs, and their order, are game/world/playlist's.
 */
function musicList(): Plugin {
  const dir = fileURLToPath(new URL('./public/music', import.meta.url))
  const files = () => { try { return readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile() && f !== 'list.json') } catch { return [] } }
  return {
    name: 'music-list',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!(req.url ?? '').split('?')[0].endsWith('/music/list.json')) return next()
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(files()))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'music/list.json', source: JSON.stringify(files()) })
    },
  }
}

/**
 * (item 1768) Many of the page's own files changed at once (a merge or a fast-forward into this folder while the game's open: the owner's
 * 12-20 night, 5,331 "hmr invalidate"s in the dev server's log, the modules that can't be Fast Refreshed running their importers again one
 * after another till parts of the page talked to old copies of others: the door's render hook dropped, the stock panels on old lists, his
 * nightwear painted on an old copy's material) load the page again whole, once they've all come; one or two saved at a time hot-update as
 * ever, unless the update runs on up through their importers (CASCADE, below). The page goes on from where it was (app/domains/device's
 * vite:beforeFullReload: item 1789, a night being played isn't lost to it). Counted are only the files the page has loaded (a screenshot or
 * a page another window writes into shots/ is none of them), each once however often it's written: BURST of them, each within SPAN of the
 * one before.
 * A model or a picture of public/ the page has asked for (public/models/x.glb, by its address) loads it again whole by itself: the page keeps
 * them by address (drei's useGLTF, useLoader), no hot update reaches them, and Vite does nothing as one changes (no module is it). So the
 * page went on with the old one while code that came with the new was hot-updated, and read the old one for parts it hasn't: 12-20
 * 11:45-12:28, 99 TypeErrors in Stove's foodOf (the side dishes, 7c43414a, asked of the stove's food model as the page had it before)
 */
function wholeOnBurst(): Plugin {
  const BURST = 3, SPAN = 350
  // (item 1789, again: one file saved whose importers can't take it in place (React's "Could not Fast Refresh": a module that exports more
  // than components, nearly every one of the game's) runs the hot update on up through them, each importer run afresh in turn and its own
  // state begun anew: 12-21 00:01:05, bar.ts alone (item 1751), 20 and more modules after it in four seconds, Boss.tsx five times over; 12-20
  // 17:14, Boss.tsx alone (a new export), 542 errors of the boss's bones after it. CASCADE of them, each within CASCADE_SPAN of the one
  // before, load the page again whole as a burst of files does; one or two are let be)
  const CASCADE = 3, CASCADE_SPAN = 1500
  const ASSET = /\.(glb|gltf|bin|png|jpe?g|webp|ktx2|hdr|exr)$/i
  const seen = new Map<string, number>()
  let reload: ReturnType<typeof setTimeout> | null = null, assets = 0
  // (the public files a page has asked for, as files on disk: the only models and pictures of public/ it can have)
  const asked = new Set<string>()
  const key = (p: string) => (process.platform === 'win32' ? normalizePath(p).toLowerCase() : normalizePath(p))
  let pub = '', base = '/'
  return {
    name: 'whole-on-burst',
    apply: 'serve',
    configResolved(config) {
      pub = config.publicDir
      base = config.base
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        try {
          const url = decodeURIComponent((req.url ?? '').split('?')[0])
          if (pub && url.startsWith(base) && ASSET.test(url)) asked.add(key(join(pub, url.slice(base.length))))
        } catch { /* (an address that isn't one: nothing asked for) */ }
        next()
      })
      // (the page's word that a module couldn't take its hot update (Vite then runs its importers again): each module once, those of the
      // last CASCADE_SPAN)
      const env = server.environments.client, hops = new Map<string, number>()
      env.hot.on('vite:invalidate', ({ path }) => {
        const now = Date.now()
        for (const [p, t] of hops) if (now - t > CASCADE_SPAN) hops.delete(p)
        hops.set(path, now)
        if (hops.size < CASCADE) return
        // (each further one puts the reload off a moment, as a burst's do: it goes once, after the last)
        if (reload) clearTimeout(reload)
        reload = setTimeout(() => {
          reload = null
          const n = hops.size
          hops.clear()
          seen.clear()
          assets = 0
          env.logger.info(`whole-on-burst: ${n} modules run again one after another, the page loaded again whole`, { timestamp: true })
          env.hot.send({ type: 'full-reload' })
        }, SPAN)
      })
    },
    async hotUpdate({ file, modules, timestamp }) {
      if (this.environment.name !== 'client') return
      const asset = !modules.length && asked.has(key(file))
      if (!modules.length && !asset) return
      seen.set(file, Date.now())
      if (asset) assets++
      // (with the page to be loaded again already in hand (a model's, put in hand at once, or a burst's), one more joins it at once: the code
      // that comes with a model, written after it (git writes public/ before src/), isn't hot-updated onto the old one)
      else if (!reload) {
        // (a moment for the rest of a merge's files to come)
        await new Promise((r) => setTimeout(r, SPAN))
        const now = Date.now()
        for (const [f, t] of seen) if (now - t > SPAN * 3) seen.delete(f)
        if (seen.size < BURST && !reload) return
      }
      // (item 1789: the ones left out of the hot update are still read afresh when the page loads again. Vite forgets a file's old code as
      // it's saved over, but one git puts back new (taken away and written again: a 'create') only as the hot update runs it, and left out of
      // that, the page loaded again whole was given its old code: 12-21, Scene.tsx after item 1758 was merged into the batch)
      const graph = this.environment.moduleGraph, cleared = new Set<(typeof modules)[number]>()
      for (const m of modules) graph.invalidateModule(m, cleared, timestamp, true)
      // (each further one puts the reload off a moment: it goes once, after the last)
      if (reload) clearTimeout(reload)
      const env = this.environment
      reload = setTimeout(() => {
        reload = null
        const n = seen.size, m = assets
        seen.clear()
        assets = 0
        env.logger.info(`whole-on-burst: ${n} files at once${m ? ` (${m} of them models or pictures the page has)` : ''}, the page loaded again whole`, { timestamp: true })
        env.hot.send({ type: 'full-reload' })
      }, SPAN)
      return []
    },
  }
}

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? `/${REPO}/` : '/',
  plugins: [react(), blenderBridge(), bootLook(), noDevMaps(), musicList(), wholeOnBurst()],
  // (item 1799: fetched only as something's saved as a 3D model: found then, the server would bundle again and load the page anew under him)
  optimizeDeps: { include: ['three/examples/jsm/exporters/GLTFExporter.js'] },
  // (the game's version, shown on the about tab: up 0.01 with every push to main, gameVersion above)
  // (and, built, each model's and picture's content hash: scene/render/assetVersions)
  define: { __GAME_VERSION__: JSON.stringify(gameVersion()), __ASSET_HASH__: JSON.stringify(command === 'build' ? assetHashes() : {}) },
  // (the same alias as tsconfig.app.json's paths)
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // (two pages: the game, and the shop's editor (item 178, scene/interact/toolPage.ts))
  build: { rollupOptions: { input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), editor: fileURLToPath(new URL('./editor.html', import.meta.url)), admin: fileURLToPath(new URL('./admin.html', import.meta.url)) } } },
  server: {
    // (IPv4 loopback, item 1214: vite's own 'localhost' was ::1 alone here (node binds the first address it resolves), and the owner's
    // Chrome goes to 127.0.0.1 for localhost:5173 and was refused; a browser that tries ::1 first is refused there and comes here)
    host: '127.0.0.1',
    // the bridge rewrites this file constantly; don't reload the page for it. (item 1788) Nor for what isn't the game's: a worktree made or
    // removed in .claude/worktrees had its tsconfig.json seen, and vite threw its whole cache away and reloaded every page (the owner's game
    // 12 times from 12-20 09:25); the probes' shots, the build's output and the server's own log are written all the time
    watch: { ignored: ['**/blender/**', '**/.claude/**', '**/shots/**', '**/dist/**', '**/logs/**'] },
  },
}))
