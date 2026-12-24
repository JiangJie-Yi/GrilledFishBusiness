import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HELMET_HAIR, hairUnderHelmet } from '@/game/guests/helmetHair'

feature('外送員的頭髮收在安全帽裡，不會穿出帽頂（第 1400 項）', () => {
  scenario('刺蝟頭、飛機頭、高髮髻、燙捲戴上安全帽，換成收得進去的髮型', ({ then, and }) => {
    then('刺蝟頭與飛機頭壓成短髮', () => { expect(hairUnderHelmet('spiky')).toBe('crop'); expect(hairUnderHelmet('pomp')).toBe('crop') })
    and('暴走族的大飛機頭也壓成短髮（第 1778 項）', () => { expect(hairUnderHelmet('pompBig')).toBe('crop') })
    and('高髮髻放低到後頸', () => { expect(hairUnderHelmet('bunHigh')).toBe('bunLow') })
    and('馬尾盤成低髮髻（第 1856 項：馬尾綁高了，會穿出帽殼後面）', () => { expect(hairUnderHelmet('pony')).toBe('bunLow') })
    and('燙捲變成鮑伯頭', () => { expect(hairUnderHelmet('perm')).toBe('bob') })
  })
  scenario('收得進安全帽的髮型照原本的', ({ then, and }) => {
    then('短髮、分線、長髮、雙馬尾、鮑伯頭、低髮髻、辣妹頭、小孩頭、光頭都不換', () => {
      for (const h of ['crop', 'part', 'long', 'twin', 'bob', 'bunLow', 'gyaru', 'kid', 'bald']) expect(hairUnderHelmet(h)).toBe(h)
    })
    and('換過去的髮型自己也收得進去，不會再換一次', () => {
      for (const to of Object.values(HELMET_HAIR)) expect(hairUnderHelmet(to)).toBe(to)
    })
  })
})
