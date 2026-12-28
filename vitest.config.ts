// The tests' settings: the game's own (vite.config.ts), with @react-three/fiber loaded as its ES module build (its package names no
// `exports`, so Node took its CommonJS build, which does require("three"): three 0.186 warns at every test worker that its CommonJS build
// will be removed, and once it is `npm test` would fail to load; the Tester window's report, item 515). Taken in through Vite's transform
// (inline) so its own imports resolve the same way. Nothing of the game itself, nor its build, changes.
import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

const FIBER_ESM = fileURLToPath(new URL('./node_modules/@react-three/fiber/dist/react-three-fiber.esm.js', import.meta.url))

export default defineConfig((env) => mergeConfig(viteConfig(env), {
  test: {
    alias: [{ find: /^@react-three\/fiber$/, replacement: FIBER_ESM }],
    server: { deps: { inline: [/@react-three\//] } },
    // (item 1144) a test's time limit 20 s, not vitest's 5: with other windows' browsers and builds on the machine, scenarios of 0.1 to 0.9 s
    // went over 5 (hearth-guard, restock-fair, stone-wall), and the nightly push skips its push when a test fails
    // (12-28: 120. At 60, for a dozen windows' tests, builds and browsers at once: shop-covered, 6 s by itself, files-first and pointer-art went over the 20; and on GitHub's machine, some two and a
    // half times slower than this one, two of kept-room's took 20.4 and 21 s, and the site stayed as it was. The longest without a limit of its own, dorm-hearts', is 14 s here)
    testTimeout: 120_000,
    // (item 2035: a file's name with the wrong capitals fails here too, not on GitHub only)
    setupFiles: ['./tests/letterCase.ts'],
    // (item 1623) the app's worktrees inside the project (.claude/worktrees/<name>: a side session's own checkout of it) left out: vitest
    // looks through the whole folder, and their tests (their branch's, older) ran against this checkout's src through the @ alias: 1,753
    // test files instead of 308, 51 failing, and the 12-13 00:05 nightly push skipped for it (107 commits waiting)
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
}))
