// item 1776 (the owner's 「可以先改回原本的，然後再重新繪製一套新版的來套上，cursor icon 的放大鏡別亂用」): with the game's own set off, every
// pointer the game puts up is the browser's plain one, as before item 1672, and nothing comes up over what's only named (no magnifier)
import { afterEach, describe, expect, it } from 'vitest'
import { CURSOR_KINDS, GAME_CURSORS, cursorOf, lookOff, lookOn, setCursor, type CursorKind } from '@/scene/interact/cursors'

const el = () => ({ style: { cursor: '' }, dataset: {} as Record<string, string> }) as unknown as HTMLElement
// (item 1763: what's only named, the plain arrow, never the pointing hand)
const PLAIN: Record<CursorKind, string> = { point: 'pointer', talk: 'pointer', look: 'default', grab: 'grab', hold: 'grabbing', no: 'not-allowed', climb: 'pointer', shake: 'pointer' }
const g = globalThis as unknown as { document?: unknown }
afterEach(() => { delete g.document })

describe.runIf(!GAME_CURSORS)('游標先改回原本的（第 1776 項）', () => {
  it('每一種都是瀏覽器原本的游標，沒有畫的圖', () => {
    for (const k of CURSOR_KINDS) {
      const e = el()
      setCursor(e, k)
      expect(e.style.cursor, k).toBe(PLAIN[k])
      expect(e.style.cursor).not.toContain('url(')
      expect(cursorOf(e)).toBe(k)
      setCursor(e, '')
      expect(e.style.cursor).toBe('')
    }
  })
  it('只能看說明的東西上不出現放大鏡', () => {
    const body = el()
    g.document = { body, documentElement: { style: { setProperty: () => {} } } }
    lookOn()
    expect(body.style.cursor).toBe('')
    expect(cursorOf(body)).toBe('')
    lookOff()
    expect(body.style.cursor).toBe('')
  })
})
