import { readFileSync, readdirSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'

/** what the browser's compositor can move by itself, the page's own thread left alone */
const FREE = new Set(['transform', 'opacity', 'translate', 'rotate', 'scale', 'filter'])
/**
 * those that repaint the page every frame all the same, and where they show: none of them stays up while the shop's open and the owner's only
 * watching (the newcomer's guide, a row being taken off the menu, a seat a card is held over, the tags over the food while researching; the
 * late-night stamp, a stamp's size of the page and only in the small hours: its glow made a layer of its own, the stamp's inked edges came out
 * ragged)
 */
const RARE: Record<string, string> = { 'brand-late-glow': 'stage.css', 'guide-glow': 'welcome.css', 'nb-off-arm': 'menu-board.css', 'ofc-drop': 'menu-board.css', 'roast-ready': 'roasting-tags.css' }

const bare = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')
/** every @keyframes: the properties it moves, and the sheet it's in */
function keyframes(css: Map<string, string>) {
  const out = new Map<string, { file: string; props: string[] }>()
  for (const [file, s] of css) {
    for (const m of s.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
      let i = m.index + m[0].length, depth = 1
      const from = i
      for (; depth && i < s.length; i++) depth += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0
      const props = [...s.slice(from, i - 1).matchAll(/(?:[{;]|^)\s*([a-z-]+)\s*:/g)].map((x) => x[1])
      out.set(m[1], { file, props: [...new Set(props)].filter((p) => p !== 'animation-timing-function') })
    }
  }
  return out
}

feature('畫面上的網頁不拖慢遊戲（第 1833 項）', () => {
  scenario('沒完沒了的網頁動畫，只動瀏覽器能自己合成的東西', ({ given, when, then, and }) => {
    given('遊戲所有的樣式檔', (w) => {
      const dir = 'src/styles'
      w.css = new Map(readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => [f, bare(readFileSync(`${dir}/${f}`, 'utf8'))]))
    })
    when('找出每一個一直重複的動畫', (w) => {
      const frames = keyframes(w.css)
      w.endless = new Map<string, { file: string; props: string[] }>()
      for (const s of w.css.values()) {
        for (const m of s.matchAll(/animation(?:-name)?\s*:\s*([^;}]+)/g)) {
          for (const one of m[1].split(/,(?![^(]*\))/)) {
            if (!/\binfinite\b/.test(one)) continue
            for (const word of one.trim().split(/\s+/)) if (frames.has(word)) w.endless.set(word, frames.get(word))
          }
        }
      }
    })
    then('營業中一直亮著的燈只淡入淡出', (w) => {
      for (const k of ['shop-lamp-near', 'shop-lamp-wide']) expect(w.endless.get(k)?.props).toEqual(['opacity'])
    })
    and('其他的也只移動、轉、縮放、淡入淡出；會逼整頁重畫的只有少數幾個偶爾才出現的', (w) => {
      const heavy = [...w.endless].filter(([, k]) => k.props.some((p: string) => !FREE.has(p))).map(([name, k]) => [name, k.file])
      // (one of the few taken away since is no fault: only what's come new, or into a sheet that's always up)
      expect(heavy.filter(([name, file]) => RARE[name] !== file)).toEqual([])
    })
  })

  scenario('跟著人走的字牌、對話框，每格移動時不用一個個查裡面裝了什麼', ({ given, then }) => {
    given('遊戲所有的樣式檔', (w) => {
      const dir = 'src/styles'
      w.rules = readdirSync(dir).filter((f) => f.endsWith('.css')).flatMap((f) => [...bare(readFileSync(`${dir}/${f}`, 'utf8')).matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()))
    })
    // (`:has` on a label's box is asked again of every box that moved, every frame, down to each letter of what's said in it)
    then('3D 畫面上的字牌（.canvas-layer 裡）沒有用 :has 的規則', (w) => { expect(w.rules.filter((r: string) => r.includes('.canvas-layer') && r.includes(':has('))).toEqual([]) })
  })

  scenario('擠不下、先收起來的對話框，那三個點的浮動也停著', ({ given, then, and }) => {
    given('遊戲所有的樣式檔', (w) => {
      const dir = 'src/styles'
      w.rules = readdirSync(dir).filter((f) => f.endsWith('.css')).flatMap((f) => [...bare(readFileSync(`${dir}/${f}`, 'utf8')).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ who: m[1].trim(), what: m[2] })))
      w.put = w.rules.filter((r: { who: string }) => r.who.includes('.is-crowded'))
    })
    then('收起來時看不見', (w) => { expect(w.put.filter((r: { what: string }) => /visibility:\s*hidden/.test(r.what)).map((r: { who: string }) => r.who)).toEqual(['.g3-bubble.is-crowded']) })
    // (a line said fades out by an animation that waits its time out (--out): held, it would stay up after it's done)
    and('浮動停著，但說話的那種不停，它靠動畫計時離場', (w) => { expect(w.put.filter((r: { what: string }) => /animation-play-state:\s*paused/.test(r.what)).map((r: { who: string }) => r.who)).toEqual(['.g3-bubble.is-crowded:not(.g3-say)']) })
  })

  scenario('已經降到 30 格的電腦，毛玻璃一片都不模糊；跟得上的電腦照舊', ({ given, then, and }) => {
    given('遊戲所有的樣式檔', (w) => {
      const dir = 'src/styles'
      w.rules = readdirSync(dir).filter((f) => f.endsWith('.css')).flatMap((f) => [...bare(readFileSync(`${dir}/${f}`, 'utf8')).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ who: m[1].trim(), what: m[2] })))
      w.off = w.rules.filter((r: { what: string }) => /(^|[;\s])backdrop-filter:\s*none\s*!important/.test(r.what))
    })
    // (whatever's made of frosted glass later is let off too: told of everything, not by name)
    then('第 2 級起，每個東西和它前後畫的都不模糊', (w) => {
      expect(w.off).toHaveLength(1)
      const who = w.off[0].who.split(/,\s*(?=:root)/).map((x: string) => x.replace(/^:root:is\((.*?)\)\s+/, (_: string, steps: string) => { expect(steps).toBe("[data-pace='2'], [data-pace='3'], [data-pace='4']"); return '' }))
      expect(who).toEqual(['*', '*::before', '*::after'])
    })
    and('沒降級、只降解析度的，毛玻璃都還在', (w) => { expect(w.rules.filter((r: { what: string }) => /(^|[;\s])backdrop-filter:\s*blur/.test(r.what)).length).toBeGreaterThan(25) })
  })

  scenario('鏡頭移動時，不會每秒十次把整頁的樣式重算', ({ given, then }) => {
    given('遊戲所有的程式', (w) => {
      const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []))
      w.code = files('src').map((f) => [f, readFileSync(f, 'utf8')])
    })
    // (a custom property on the page's root is handed down to every element of it: some eleven thousand with the shop open, each worked out again as it changes)
    then('寫在整頁根上的只有背景色與時鐘的寬度，兩樣都很少變', (w) => {
      const told = (w.code as [string, string][]).flatMap(([, s]) => [...s.matchAll(/(?:documentElement\.style|\bst)\.setProperty\('(--[\w-]+)'/g)].map((m) => m[1]))
      expect(told.length).toBeGreaterThan(0)
      expect(told.filter((p) => !['--clock-w', '--scene-bg'].includes(p))).toEqual([])
    })
  })
})
