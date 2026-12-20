import { describe, expect, it } from 'vitest'
import { cursorHot, cursorKit, cursorParts, cursorSvg, cursorValue, CURSOR_KINDS, OUTLINE, THIN, type CursorKind } from '@/scene/interact/cursors'

// (item 1672, the owner's 「hover要有專屬的游標，設計一套。供遊戲內觸發使用」) the game's own pointers: each kind a picture at 1x and 2x with its
// point inside its 32 px; set on an element by kind, and asked of it by kind, never by its CSS string

/** an element as the kit touches it: its style's cursor, its dataset, and its style map's `has` */
function fakeEl() {
  const style = { cursor: '' }
  return { style, dataset: {} as Record<string, string>, attributeStyleMap: { has: (p: string) => p === 'cursor' && style.cursor !== '' } }
}

describe('游標（第 1672 項）', () => {
  it('每一種都有自己的圖，指的點在 32 px 裡面', () => {
    expect(CURSOR_KINDS).toEqual(['point', 'talk', 'grab', 'hold', 'look', 'climb', 'shake', 'no'])
    for (const k of CURSOR_KINDS) {
      const [x, y] = cursorHot(k)
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(32)
      expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThan(32)
      expect(cursorSvg(k)).toMatch(/^<svg [^>]*viewBox="0 0 32 32"/)
    }
    // (the pointing hand's point its finger's tip, up near the top; the speech bubble's its tail's end, top left)
    expect(cursorHot('point')[1]).toBeLessThan(6)
    expect(cursorHot('talk')).toEqual([3, 3])
  })

  it('高解析度螢幕用 2x 的圖；瀏覽器不認得 image-set 就只用 1x；沒有圖就用一般的游標', () => {
    expect(cursorValue('grab', 'a1', 'a2', 'image-set')).toBe(`image-set(url("a1") 1x, url("a2") 2x) ${cursorHot('grab').join(' ')}, grab`)
    expect(cursorValue('hold', 'a1', 'a2', '')).toBe(`url("a1") ${cursorHot('hold').join(' ')}, grabbing`)
    expect(cursorValue('no', '', '', 'image-set')).toBe('not-allowed')
    expect(cursorValue('talk', '', '', '')).toBe('pointer')
    // (item 1763: with its 1.5x between)
    expect(cursorValue('grab', 'a1', 'a2', 'image-set', 'a15')).toBe(`image-set(url("a1") 1x, url("a15") 1.5x, url("a2") 2x) ${cursorHot('grab').join(' ')}, grab`)
  })

  it('同一種的圖只畫一次；設上去的是哪一種，問的時候照種類回答', () => {
    const drawn: string[] = []
    const kit = cursorKit((k: CursorKind, s: number) => { drawn.push(`${k}${s}`); return `pic:${k}${s}` }, () => 'image-set')
    const el = fakeEl() as unknown as HTMLElement
    kit.set(el, 'talk')
    kit.set(el, 'talk')
    kit.set(el, 'grab')
    kit.set(el, 'talk')
    // (item 1763: a 1.5x too, for a screen scaled 125 to 150 %)
    expect(drawn.filter((d) => d.startsWith('talk'))).toEqual(['talk1', 'talk2', 'talk1.5'])
    expect(kit.of(el)).toBe('talk')
    expect(el.style.cursor).toContain('pic:talk2')
    kit.set(el, 'none')
    expect(kit.of(el)).toBe('none')
    expect(el.style.cursor).toBe('none')
    kit.set(el, '')
    expect(kit.of(el)).toBe('')
    expect(el.style.cursor).toBe('')
  })

  it('游標被別的方式改掉了，就不再當成自己設的那一種', () => {
    const kit = cursorKit(() => 'pic', () => '')
    const el = fakeEl() as unknown as HTMLElement
    kit.set(el, 'point')
    el.style.cursor = ''
    expect(kit.of(el)).toBe('')
    kit.set(el, 'point')
    expect(kit.of(el)).toBe('point')
  })

  // (item 1747, the owner's 「cursor 鼠標的白邊要清掉，比例要工整且乾淨。」)
  it('沒有白邊、沒有陰影：每一種都只有墨線、和紙底與一個重點色', () => {
    for (const k of CURSOR_KINDS) {
      const svg = cursorSvg(k)
      expect(svg).not.toMatch(/opacity/)
      expect(svg).not.toMatch(/stroke="#000"/)
      // (no part drawn twice under the picture: every path's d is the art's own, once)
      expect(svg.match(/<path /g)?.length).toBe(cursorParts(k).length)
    }
  })

  it('墨線只有兩種粗細：外框 2、裡面的細線 1；指的點落在整數格上', () => {
    expect([OUTLINE, THIN]).toEqual([2, 1])
    for (const k of CURSOR_KINDS) {
      for (const p of cursorParts(k)) if (p.line && !p.stroke) expect([OUTLINE, THIN, 3 + 2 * OUTLINE]).toContain(p.line)
      const [x, y] = cursorHot(k)
      expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true)
    }
    // (the pointing hand's point the top of its forefinger, straight up: no turn any more; item 1763: its finger 10.5 to 15.5 across)
    expect(cursorHot('point')).toEqual([13, 2])
    expect(cursorSvg('point')).not.toMatch(/rotate/)
  })
})
