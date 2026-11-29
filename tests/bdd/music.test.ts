import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { MUSIC_PACE, MUSIC_PATIENCE, musicBuffs, musicSays } from '@/game/world/music'
import { PATIENCE_PER_VASE } from '@/game/world/shrineFlowers'
import { tipIn } from '@/data/tipText'

// (item 1058, the owner's 「播放音樂時，客人會比較開心、員工比較有幹勁(buff)。」)
feature('店裡放音樂：客人比較有耐心，員工比較有幹勁（第 1058 項）', () => {
  scenario('音樂開著', ({ then, and }) => {
    then('客人等得比較久才生氣', () => { expect(musicBuffs(true).patience).toBeGreaterThan(1) })
    and('員工做事比較快', () => { expect(musicBuffs(true).pace).toBeGreaterThan(1) })
    and('比一瓶神棚的榊溫和（音樂不用花錢）', () => { expect(MUSIC_PATIENCE - 1).toBeLessThan(PATIENCE_PER_VASE) })
  })
  scenario('音樂關著', ({ then }) => {
    then('什麼都不加', () => { expect(musicBuffs(false)).toEqual({ patience: 1, pace: 1 }) })
  })
  scenario('喇叭的提示說得出加多少，中日英都有', ({ then, and }) => {
    then('開著說「音樂中」與百分比', () => { expect(musicSays(true)).toBe(`音樂中：客人耐心 +${Math.round((MUSIC_PATIENCE - 1) * 100)}%・員工 +${Math.round((MUSIC_PACE - 1) * 100)}%`) })
    and('英文沒有中文字', () => { for (const on of [true, false]) expect(tipIn(musicSays(on), 'en')).not.toMatch(/[぀-ヿ㐀-鿿]/) })
    and('日文換過了', () => { for (const on of [true, false]) expect(tipIn(musicSays(on), 'ja')).not.toBe(musicSays(on)) })
  })
})
