import { describe, expect, it } from 'vitest'
import { rowOf, type LogLine } from '@/app/chatLog'
import type { AskLink } from '@/ui/kit/officeFocus'

// (item 1571) the day's log keeps each line's row: a line added makes that line's row, not every line's again
describe('chat log rows', () => {
  it('gives a line the same row again while nothing it shows has changed', () => {
    const line: LogLine = { id: 1, who: 'chef', text: 'two mackerel on' }
    expect(rowOf(line, 'zh')).toBe(rowOf(line, 'zh'))
  })
  it('makes the row again in another language', () => {
    const line: LogLine = { id: 2, who: 'guest', text: 'one more' }
    const zh = rowOf(line, 'zh')
    expect(rowOf(line, 'ja')).not.toBe(zh)
  })
  it('makes a line written over (a new object, the count up) a row of its own', () => {
    const line: LogLine = { id: 3, who: 'order', text: 'x1' }
    const was = rowOf(line, 'zh')
    expect(rowOf({ ...line, text: 'x2' }, 'zh')).not.toBe(was)
  })
  it("makes a request's row again once it's answered, or when its button's handler changes", () => {
    const link: AskLink = { staff: 'w1', ask: 'stay' }
    const line: LogLine = { id: 4, who: 'staff', text: 'may I stay?', link }
    const go = () => {}
    let open = true
    const isOpen = () => open
    const first = rowOf(line, 'zh', go, isOpen)
    expect(rowOf(line, 'zh', go, isOpen)).toBe(first)
    open = false
    const answered = rowOf(line, 'zh', go, isOpen)
    expect(answered).not.toBe(first)
    expect(rowOf(line, 'zh', () => {}, isOpen)).not.toBe(answered)
    // (no handler: no button, a row of its own)
    expect(rowOf(line, 'zh')).not.toBe(answered)
  })
  it("keeps a plain line's row for a new handler (it has no button)", () => {
    const line: LogLine = { id: 5, who: 'chef', text: 'fire up' }
    const was = rowOf(line, 'zh', () => {})
    expect(rowOf(line, 'zh', () => {})).toBe(was)
  })
})
