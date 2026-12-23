// Which folder may use which (see CLAUDE.md). Keeping the imports one way is what lets a change to one shop not
// break another: data <- game <- scene <- shops / ui <- App.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(import.meta.dirname, '..', 'src')
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []))
const all = files(SRC).map((f) => ({ path: relative(SRC, f).replace(/\\/g, '/'), text: readFileSync(f, 'utf8') }))
const importsOf = (text: string) => [...text.matchAll(/from '(@\/[^']+|\.{1,2}\/[^']+)'/g)].map((m) => m[1])

/** what each folder may import from (besides itself and packages) */
const ALLOWED: Record<string, string[]> = {
  data: [],
  game: ['data'],
  scene: ['data', 'game'],
  ui: ['data', 'game', 'scene'],
  'shops/grill': ['data', 'game', 'scene', 'ui'],
  // (what App puts together, out of App.tsx (item 604): the scene, its parts, the camera and the light, the save's keys; may take all)
  app: ['data', 'game', 'scene', 'ui', 'shops/grill'],
}
const folderOf = (path: string) => Object.keys(ALLOWED).sort((a, b) => b.length - a.length).find((k) => path.startsWith(k + '/'))

describe('architecture', () => {
  it('puts every source file in a folder (only App and main at the top)', () => {
    for (const f of all) {
      if (f.path === 'App.tsx' || f.path === 'main.tsx') continue
      expect(folderOf(f.path), f.path).toBeDefined()
    }
  })
  it('imports other folders through the @/ alias, never ../', () => {
    for (const f of all) for (const spec of importsOf(f.text)) expect(spec.startsWith('../'), `${f.path}: ${spec}`).toBe(false)
  })
  it('only imports the folders it may', () => {
    for (const f of all) {
      const own = folderOf(f.path)
      if (!own) continue
      for (const spec of importsOf(f.text)) {
        if (!spec.startsWith('@/')) continue
        const target = folderOf(spec.slice(2) + '/x')
        if (target === own) continue
        expect(ALLOWED[own].includes(target ?? '?'), `${f.path} imports ${spec}`).toBe(true)
      }
    }
  })
  it("takes drei's <Html> only through scene/interact/Html (item 580: put up a frame on, once the events are connected)", () => {
    for (const f of all) {
      if (f.path === 'scene/interact/Html.tsx') continue
      for (const imp of f.text.match(/import\s*\{[^}]*\}\s*from\s*'@react-three\/drei'/g) ?? []) expect(/\bHtml\b/.test(imp), `${f.path}: ${imp}`).toBe(false)
    }
  })
  // (item 1451, CLAUDE.md's fixed rule 6: a light hidden with what it's in, a wall not drawn from behind or a piece not measured yet, changes how
  // many lights the scene's drawn with, and every lit material is linked again there and then: going round behind the shrine's wall was a frame
  // of seconds)
  it('hangs its lights in the scene itself (scene/render/AnchoredLight), never in what can be hidden', () => {
    const HUNG: Record<string, string> = {
      'scene/render/AnchoredLight.tsx': 'in the scene itself, following its mark',
      'shops/grill/guestbar/binLamp.tsx': 'in the scene itself, as AnchoredLight',
      'app/Scene.tsx': "the scene's own",
      'scene/props/OpeningSpot.tsx': "the scene's own (only for a shop not opened yet)",
      'shops/grill/dining/fridge.tsx': "in the bar's frame, never hidden",
      'shops/grill/dining/storeRoom.tsx': "in the bar's frame, outside what's hidden from behind",
      'shops/grill/kitchen/Fire.tsx': "in the hearth's frame, never hidden",
      'shops/grill/roasting/cookTable.tsx': "in the cook's table's frame, never hidden",
      'shops/grill/editor/CharacterViewer.tsx': "the editor's own little scene",
    }
    for (const f of all) {
      const light = f.text.match(/<(?:point|spot|directional|hemisphere|ambient|rectArea)Light\b|new THREE\.(?:Point|Spot|Directional|Hemisphere|Ambient|RectArea)Light\(/)
      if (light) expect(HUNG[f.path], `${f.path}: ${light[0]}`).toBeDefined()
    }
  })
  // (item 1792: what's given in `args` makes a thing anew each time it changes, and a light made anew is on the shop's own layer only: the washroom
  // mirrors' pictures and the room upstairs were drawn with a light fewer until it was next put on theirs, and every program of theirs was made
  // again: 13 of them, 1.9 s, as the sky turned to dusk with the eye at the men's mirror)
  it('makes no light anew as what it is given changes: that goes in its own props, not in `args`', () => {
    for (const f of all) for (const [tag] of f.text.matchAll(/<(?:point|spot|directional|hemisphere|ambient|rectArea)Light\b[\s\S]*?\/>/g)) {
      const args = tag.match(/\bargs=\{\[([^\]]*)\]\}/)
      if (args) expect(args[1], `${f.path}: ${tag.slice(0, 90)}`).toMatch(/^(?:\s*(?:'[^']*'|[\d.]+)\s*(?:,|$))*$/)
    }
  })
  // (item 1847: scene/render/FramePacer runs the scene's clock at the game's speed, so what a useFrame's handed is the game's time as it is. Times
  // GAME_SPEED again, the charcoal was ash in half its time at x2 and in a third at x3, and fanning it burned twice and three times as much away)
  it("doesn't multiply a frame's delta by the game's speed: the scene's clock goes at it already", () => {
    const twice = /\b(?:delta|cdt|dt)\s*\*\s*GAME_SPEED\b|\bGAME_SPEED\.value\s*\*\s*(?:delta|cdt|dt)\b/
    // (a gate pushed open, the quicker the faster the game: out of the way in time either way)
    const KNOWN = ['shops/grill/roasting/barGate.tsx']
    for (const f of all) if (!KNOWN.includes(f.path)) for (const line of f.text.split('\n')) if (twice.test(line)) expect(line.trim(), f.path).toBe('')
  })
})
