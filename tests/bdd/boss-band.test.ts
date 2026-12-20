import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BAND_ON, bandOf } from '@/game/staff/bossBand'
import { TIE_BEATS } from '@/game/staff/bossStamina'

const day = { yukata: false, phase: 'off', changed: false, tie: 0 }

feature('老闆睡覺換了衣服，頭巾拿下來（第 1568 項）', () => {
  scenario('換上睡衣，頭巾一起拿下來，看得到頭頂的頭髮', ({ given, then, and }) => {
    let b = bandOf(day)
    given('他換上睡衣（洗完澡，或在員工門後換）', () => { b = bandOf({ ...day, yukata: true, phase: 'sleep', changed: true }) })
    then('頭巾不在頭上', () => { expect(b.on).toBe(0) })
    and('頭頂的頭髮露出來', () => { expect(b.hair).toBe(true) })
  })

  scenario('早上換回工作服、從員工門後出來時，還沒綁頭巾', ({ then, and }) => {
    then('換衣服時沒有頭巾', () => { expect(bandOf({ ...day, phase: 'dressing', changed: true }).on).toBe(0) })
    and('走出來時也還沒有', () => { expect(bandOf({ ...day, phase: 'fromDress', changed: true }).on).toBe(0) })
  })

  scenario('在門前綁頭巾：雙手沿著頭兩側往上時，頭巾從頭上套下來，略鬆、再貼合', ({ when, then, and }) => {
    const at = (k: number) => bandOf({ ...day, phase: 'tie', changed: true, tie: k })
    when('開始綁', () => {})
    then('一開始頭巾在頭上方、比較鬆', () => {
      const b = at(0)
      expect(b.on).toBe(1)
      expect(b.lift).toBeCloseTo(BAND_ON.from, 6)
      expect(b.size).toBeCloseTo(1 + BAND_ON.loose, 6)
    })
    and('往下套的時候一路往下、不會跳', () => {
      let was = at(0).lift
      for (let i = 1; i <= 60; i++) {
        const b = at((i / 60) * TIE_BEATS.up)
        expect(Math.abs(b.lift - was)).toBeLessThan(BAND_ON.from / 6)
        was = b.lift
      }
    })
    and('套下來時稍微過頭一點點再回到頭上（不超過 12%）', () => {
      let low = 0
      for (let i = 0; i <= 200; i++) low = Math.min(low, at((i / 200) * TIE_BEATS.up).lift)
      expect(low).toBeLessThan(0)
      expect(-low).toBeLessThanOrEqual(BAND_ON.from * BAND_ON.give + 1e-9)
    })
    and('雙手到後面打結時，頭巾已經貼在頭上、頭髮收進去', () => {
      const b = at(TIE_BEATS.up + 0.01)
      expect(b.lift).toBeCloseTo(0, 9)
      expect(b.size).toBeCloseTo(1, 9)
      expect(b.hair).toBe(false)
    })
  })

  scenario('沒洗澡、穿著工作服直接睡，頭巾一直綁著', ({ then, and }) => {
    then('躺著時頭巾在', () => { expect(bandOf({ ...day, phase: 'sleep' }).on).toBe(1) })
    and('早上沒換衣服，也不用再綁', () => { expect(bandOf({ ...day, phase: 'fromDress' }).on).toBe(1) })
  })

  scenario('白天工作時頭巾綁著、頭髮收在裡面', ({ then }) => {
    then('頭巾在、頭髮不露出來', () => { const b = bandOf(day); expect(b.on).toBe(1); expect(b.hair).toBe(false) })
  })

  // (item 1677: his curls stand off his crown; pressed down under it as it's tied on, never through it)
  scenario('捲髮在頭巾套下來時被壓進去（第 1677 項）', ({ then, and }) => {
    const at = (k: number) => bandOf({ ...day, phase: 'tie', changed: true, tie: k })
    then('睡覺時捲髮照原本的大小', () => { expect(bandOf({ ...day, yukata: true, phase: 'sleep', changed: true }).hairSize).toBe(1) })
    and('開始綁時還沒壓到', () => { expect(at(0).hairSize).toBeCloseTo(1, 6) })
    and('頭巾一路往下，頭髮一路被壓小、不會又變大', () => {
      let was = 1
      for (let i = 1; i <= 60; i++) {
        const b = at((i / 60) * TIE_BEATS.up * 0.999)
        if (b.lift >= 0) expect(b.hairSize).toBeLessThanOrEqual(was + 1e-9)
        was = Math.min(was, b.hairSize)
      }
    })
    and('貼到頭上時壓到最小（被頭巾蓋住）', () => { expect(at(TIE_BEATS.up * 0.999).hairSize).toBeCloseTo(1 - BAND_ON.press, 2) })
  })
})
