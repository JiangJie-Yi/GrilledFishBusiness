// (item 1524) What other modules use as they load, kept where a hot update can't find it not yet set: the shop's fixed sizes in
// shops/grill/guestbar/fixedSizes.ts, which imports nothing, and imported from there (staffPoses and ground, in loops of imports back round
// to modules that used them as they loaded, still hand them on; a hot update re-running a loop from inside it threw 「Cannot access
// 'STAFF_SCALE' before initialization」 and took the page's 3D down)
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(import.meta.dirname, '..', 'src')
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []))
const all = files(SRC).map((f) => ({ path: relative(SRC, f).replace(/\\/g, '/'), text: readFileSync(f, 'utf8') }))
const LEAF = 'shops/grill/guestbar/fixedSizes.ts'
const FIXED = ['PEOPLE_SCALE', 'STAFF_SCALE', 'OWNER_IN_STAFF', 'EARTH_Y', 'GRAVEL_Y']
const HOMES = ['shops/grill/guestbar/staffPoses.ts', 'shops/grill/guestbar/ground.tsx']

describe('hot updates (item 1524)', () => {
  it('keeps the fixed sizes in a module that imports nothing', () => {
    const leaf = all.find((f) => f.path === LEAF)
    expect(leaf, LEAF).toBeDefined()
    expect(leaf!.text).not.toMatch(/^\s*import\s/m)
    for (const name of FIXED) expect(leaf!.text, name).toMatch(new RegExp(`export const ${name}\\b`))
  })
  it('has them imported from it, not by way of staffPoses or ground', () => {
    const wrong: string[] = []
    for (const f of all) {
      if (HOMES.includes(f.path)) continue
      for (const m of f.text.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
        const names = m[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0])
        if (/(staffPoses|guestbar\/ground|\.\/ground)$/.test(m[2]) && names.some((n) => FIXED.includes(n))) wrong.push(`${f.path}: ${m[0].replace(/\s+/g, ' ')}`)
      }
    }
    expect(wrong).toEqual([])
  })
})
