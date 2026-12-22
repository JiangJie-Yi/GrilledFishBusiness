import { afterAll, beforeAll, expect, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { feature, scenario } from './bdd'
import { CUTE_IDS, CuteFood } from '@/ui/art/CuteFood'
import { svgText } from '@/ui/art/svgText'

feature('食材的圖：頁面上只佔一張圖（第 1833 項）', () => {
  const blobs: Blob[] = []
  beforeAll(() => {
    // (a page with images, but no more of one than this needs)
    vi.stubGlobal('document', { documentElement: { lang: 'zh-Hant' } })
    vi.stubGlobal('Image', class { src = ''; onerror: (() => void) | null = null })
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blobs.push(b as Blob); if ((b as Blob).size > 5e6) throw new Error('太大'); return `blob:food-${blobs.length}` })
  })
  afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
  const elements = (s: string) => (s.match(/<[a-z]/gi) ?? []).length

  scenario('每一種食材畫成圖檔的線條，和原本畫在頁面上的一條不差', ({ given, when, then, and }) => {
    given('全部有圖的食材', (w) => { w.ids = [...CUTE_IDS]; expect(w.ids.length).toBeGreaterThan(50) })
    when('各自寫成圖檔的文字', (w) => { w.texts = w.ids.map((id: string) => svgText(createElement(CuteFood, { id, u: 'f' }))) })
    then('和 React 自己寫出來的完全一樣', (w) => { w.ids.forEach((id: string, i: number) => expect(w.texts[i], id).toBe(renderToStaticMarkup(createElement(CuteFood, { id, u: 'f' })))) })
    // (an image doesn't get the page's styles or its fonts: a drawing that leaned on them would come out otherwise in it)
    and('不靠頁面的樣式、變數、字型，放進圖檔才不會變樣', (w) => { w.ids.forEach((id: string, i: number) => { expect(w.texts[i], id).not.toMatch(/ class=|var\(|currentColor|https?:/i); for (const [, f] of w.texts[i].matchAll(/font-family="([^"]*)"/g)) expect(['serif', 'sans-serif', 'monospace'], id).toContain(f) }) })
  })

  scenario('菜單上掛出木牌', ({ given, when, then, and }) => {
    given('毛豆的圖原本有上千個圖形', (w) => { w.was = elements(renderToStaticMarkup(createElement(CuteFood, { id: 'Edamame', u: 'f' }))); expect(w.was).toBeGreaterThan(1000) })
    when('兩張牌都掛毛豆，一張掛香魚', async (w) => {
      const { FoodArt } = await import('@/ui/art/FoodArt')
      blobs.length = 0
      w.tags = ['Edamame', 'Edamame', 'ExtraFish'].map((id) => renderToStaticMarkup(createElement(FoodArt, { id, store: 'frozen', band: true })))
    })
    then('每張牌的圖在頁面上只剩外框和一張圖', (w) => { for (const t of w.tags) expect(elements(t)).toBeLessThanOrEqual(3) })
    and('同一種食材共用同一張，只做一次', (w) => { const at = (t: string) => /href="([^"]+)"/.exec(t)![1]; expect(at(w.tags[0])).toBe(at(w.tags[1])); expect(at(w.tags[2])).not.toBe(at(w.tags[0])); expect(blobs).toHaveLength(2) })
    and('圖檔裡就是那些線條', async (w) => { const text = await blobs[0].text(); expect(elements(text)).toBe(w.was + 1); expect(text).toContain('xmlns="http://www.w3.org/2000/svg"') })
  })

  scenario('瀏覽器做不出圖檔', ({ given, when, then }) => {
    given('建立圖檔會失敗', () => { vi.spyOn(console, 'error').mockImplementation(() => {}); vi.mocked(URL.createObjectURL).mockImplementation(() => { throw new Error('不行') }) })
    when('掛一張玉米', async (w) => { const { FoodArt } = await import('@/ui/art/FoodArt'); w.tag = renderToStaticMarkup(createElement(FoodArt, { id: 'GrilledCorn', store: 'frozen', band: true })) })
    then('照原本的畫在頁面上', (w) => { expect(elements(w.tag)).toBeGreaterThan(60); expect(w.tag).not.toContain('<image') })
  })
})
