import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FZ_LETS_GO, FZ_SHOW, FZ_TAKE, freezerGrabS, freezerGripUp, freezerHoldAt, freezerLidAt, freezerLidHandAt, freezerReachAt, freezerTakeS } from '@/game/kitchen/freezerTake'

// (item 1212, the owner's 「二廚開完冰箱後，冰箱沒能馬上關」「就是要順的意思」)
const times = (to: number) => Array.from({ length: Math.round(to / 0.01) + 1 }, (_, i) => i * 0.01)

feature('二廚從冷凍櫃取料：開、拿、關一氣呵成', () => {
  scenario('蓋子在他轉身走之前就關上了', ({ when, then, and }) => {
    when('二廚拿完東西', (w) => { w.done = freezerTakeS(false) })
    then('拿完的那一刻蓋子是關的', (w) => { expect(freezerLidAt(w.done as number, false)).toBe(0) })
    and('蓋子關上以後，到他走之前都不會再打開', (w) => {
      for (const t of times(w.done as number)) if (t >= FZ_TAKE.shut) expect(freezerLidAt(t, false)).toBe(0)
    })
  })
  scenario('蓋子是手掀起來、手放下去的，不會自己彈開', ({ then, and }) => {
    then('手還沒放到蓋子上時，蓋子不動', () => { for (const t of times(FZ_TAKE.grip)) if (t < FZ_TAKE.grip) expect(freezerLidAt(t, false)).toBe(0) })
    and('掀起來只掀到一手撐得住的高度，不會一下子整個翻開', () => { for (const t of times(freezerTakeS(false))) expect(freezerLidAt(t, false)!).toBeLessThanOrEqual(FZ_TAKE.hold) })
    and('開、關都是一路連續的，沒有一格跳一大段', () => {
      const ts = times(freezerTakeS(false))
      for (let i = 1; i < ts.length; i++) expect(Math.abs(freezerLidAt(ts[i], false)! - freezerLidAt(ts[i - 1], false)!)).toBeLessThan(0.05)
    })
  })
  scenario('另一隻手伸進去拿的時候，蓋子是撐著的', ({ then, and }) => {
    then('手在櫃子裡（越過前緣）的每一刻，蓋子都開著夠一隻手進出', () => {
      for (const t of times(freezerTakeS(false))) if (freezerReachAt(t, false) > 1) expect(freezerLidAt(t, false)!).toBeGreaterThan(FZ_TAKE.hold * 0.6)
    })
    and('東西在手從櫃子裡抬上來的半路才出現在手上（還在櫃口上方，長串的竹籤不會插進櫃壁）', () => {
      for (const up of [false, true]) {
        const a = freezerReachAt(freezerGrabS(up), up)
        expect(a).toBeGreaterThan(1)
        expect(a).toBeLessThanOrEqual(FZ_SHOW + 1e-6)
        expect(freezerGrabS(up)).toBeGreaterThan(up ? 0.55 : FZ_TAKE.grab)
      }
    })
  })
  scenario('蓋子本來就開著（玩家打開食材櫃）時，二廚不去碰蓋子', ({ then, and }) => {
    then('整個過程都不掀、不關', () => { for (const t of times(freezerTakeS(true))) expect(freezerLidAt(t, true)).toBeNull() })
    and('也比較快拿完', () => { expect(freezerTakeS(true)).toBeLessThan(freezerTakeS(false)) })
  })
  scenario('拿出來以後，兩手先收到身前，才轉身走', ({ then, and }) => {
    then('拿完的那一刻，兩手都已經收在身前（蓋子本來關著、本來開著都一樣）', () => {
      for (const up of [false, true]) { expect(freezerHoldAt(freezerTakeS(up), up)).toBe(1); expect(freezerLidHandAt(freezerTakeS(up), up)).toBe(1) }
    })
    // (item 2012: the lid up on its stays over his head, his short arm's not: his hand's on the rim it shuts on)
    and('蓋子關上以前，開蓋子的手不收回來：掀開一點就放手扶著櫃緣，蓋子自己撐著；放下來時手再接住，按到關好', () => {
      let most = 0, last = 0
      for (const t of times(freezerTakeS(false))) { if (t >= FZ_TAKE.shut) break
        expect(freezerLidHandAt(t, false)).toBe(0)
        const up = freezerLidAt(t, false)!, hand = freezerGripUp(up)
        expect(hand).toBeLessThanOrEqual(up); expect(Math.abs(hand - last)).toBeLessThan(0.03); last = hand; most = Math.max(most, hand)
        if (up <= FZ_LETS_GO) expect(hand).toBe(up)
      }
      expect(most).toBeGreaterThan(FZ_LETS_GO * 0.9); expect(freezerGripUp(FZ_TAKE.hold)).toBe(0)
    })
    and('拿東西的手從櫃子裡出來以後，才往身前收', () => {
      for (const up of [false, true]) for (const t of times(freezerTakeS(up))) if (freezerReachAt(t, up) > 0) expect(freezerHoldAt(t, up)).toBe(0)
    })
  })
})
