// As the game's minute turns, the till tablet's picture is drawn again only where its time is (till/posArt's drawStatus, drawLockTime), and
// only those rows are sent to the graphics card (item 1571): the rows each draws, and where they are on the texture three makes of the canvas
import { describe, expect, it } from 'vitest'
import { H, minuteRows, rowsOnTexture, STATUS_H } from '@/shops/grill/till/posArt'

describe("the till tablet's minute", () => {
  it('awake, is the status bar along its top', () => {
    expect(minuteRows(false)).toEqual([0, STATUS_H])
  })
  it("asleep, is the lock screen's band its date and its time are drawn in", () => {
    const [y, h] = minuteRows(true)
    expect(y).toBeGreaterThan(0)
    expect(y + h).toBeLessThanOrEqual(H)
    // (the date's middle 17% of the way down, 28 px high; the time's 36%, 150 px)
    expect(y).toBeLessThan(H * 0.17 - 14)
    expect(y + h).toBeGreaterThan(H * 0.36 + 75)
  })
  it('is sent to the rows of the texture that show it', () => {
    // (flipped as it's sent, the picture's top row is the texture's last)
    expect(rowsOnTexture(0, STATUS_H, H, true)).toBe(H - STATUS_H)
    expect(rowsOnTexture(100, 320, H, true)).toBe(H - 420)
    expect(rowsOnTexture(H - 1, 1, H, true)).toBe(0)
    expect(rowsOnTexture(100, 320, H, false)).toBe(100)
  })
})
