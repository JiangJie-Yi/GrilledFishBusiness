// item 1776 (the owner's 「可以先改回原本的，然後再重新繪製一套新版的來套上，cursor icon 的放大鏡別亂用」): with the game's own set off, every
// pointer the game puts up is the browser's plain one, as before item 1672, and nothing comes up over what's only named (no magnifier).
// (Item 1763: the set's on again, and the plain ones are still each picture's fallback, so they're checked whichever way it's set: the kit
// that draws none on its own, and each way of the magnifier when the switch is that way)
import { afterEach, describe, expect, it } from 'vitest'
import { CURSOR_KINDS, GAME_CURSORS, cursorOf, cursorValue, lookOff, lookOn, plainCursors, setCursor, type CursorKind } from '@/scene/interact/cursors'

const el = () => ({ style: { cursor: '' }, dataset: {} as Record<string, string> }) as unknown as HTMLElement
// (item 1763: what's only named, the plain arrow, never the pointing hand)
const PLAIN: Record<CursorKind, string> = { point: 'pointer', talk: 'pointer', look: 'default', grab: 'grab', hold: 'grabbing', no: 'not-allowed', climb: 'pointer', shake: 'pointer' }
const g = globalThis as unknown as { document?: unknown }
afterEach(() => { delete g.document })
/** a page as lookOn finds it: its body, its root's style, and (the set on, item 1763) a canvas that can't be drawn on: no pictures, so each
 * kind comes up as its plain pointer */
const page = (body: HTMLElement) => ({ body, documentElement: { style: { setProperty: () => {} } }, createElement: () => ({ getContext: () => null }) })

describe('瀏覽器原本的游標（第 1776 項）', () => {
  it('每一種都是瀏覽器原本的游標，沒有畫的圖', () => {
    const kit = plainCursors()
    for (const k of CURSOR_KINDS) {
      const e = el()
      kit.set(e, k)
      expect(e.style.cursor, k).toBe(PLAIN[k])
      expect(e.style.cursor).not.toContain('url(')
      expect(kit.of(e)).toBe(k)
      kit.set(e, '')
      expect(e.style.cursor).toBe('')
    }
  })

  it('畫的圖拿不到時就用它，圖的後面接的也是它（第 1763 項）', () => {
    for (const k of CURSOR_KINDS) {
      expect(cursorValue(k, '', '', 'image-set'), k).toBe(PLAIN[k])
      expect(cursorValue(k, 'a1', 'a2', 'image-set', 'a15').endsWith(`, ${PLAIN[k]}`), k).toBe(true)
      expect(cursorValue(k, 'a1', '', ''), k).toMatch(new RegExp(`, ${PLAIN[k]}$`))
    }
  })

  it.runIf(!GAME_CURSORS)('自己的一套關掉時：遊戲設上去的就是這些，只能看說明的東西上不出現放大鏡', () => {
    for (const k of CURSOR_KINDS) {
      const e = el()
      setCursor(e, k)
      expect(e.style.cursor, k).toBe(PLAIN[k])
      expect(cursorOf(e)).toBe(k)
      setCursor(e, '')
      expect(e.style.cursor).toBe('')
    }
    const body = el()
    g.document = page(body)
    lookOn()
    expect(body.style.cursor).toBe('')
    expect(cursorOf(body)).toBe('')
    lookOff()
    expect(body.style.cursor).toBe('')
  })

  it.runIf(GAME_CURSORS)('自己的一套打開時：放大鏡只放在沒有別的游標的地方，收的時候也只收自己放的（第 1763 項）', () => {
    const body = el()
    g.document = page(body)
    lookOn()
    expect(cursorOf(body)).toBe('look')
    lookOff()
    expect(cursorOf(body)).toBe('')
    expect(body.style.cursor).toBe('')
    setCursor(body, 'talk')
    lookOn()
    expect(cursorOf(body)).toBe('talk')
    lookOff()
    expect(cursorOf(body)).toBe('talk')
    setCursor(body, '')
  })
})
