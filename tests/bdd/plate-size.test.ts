import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { PLATE_DIMS, PLATE_LIP, PLATE_ROUND, offPlate, plateFor, plateReach, platesMeet, plateSide, plateStep, type PlateKind } from '@/game/service/plateSize'

const KINDS: PlateKind[] = ['long', 'round', 'mame', 'wide']
/** what's off a stick in pieces: a heap or a bundle, whatever it is */
const HEAPS = Object.keys(SERVED_SHAPES).filter((id) => SERVED_SHAPES[id].chunks > 1)

feature('盤子照份量配（店主 2026-11-16：「盤子種類自己設計吧，這麼大一個盤子就裝那點東西」；第 1831 項：食物放大、盤子跟著食物做）', () => {
  scenario('整條魚、魷魚、對開的花魚放長角皿', ({ then, and }) => {
    then('秋刀魚、竹筴魚、鯖魚、香魚、喉黑、花魚、魷魚是長角皿', () => {
      for (const id of ['Saury', 'Aji', 'Mackerel', 'ExtraFish', 'Nodoguro', 'Hokke', 'Squid']) expect(plateFor([id]), id).toBe('long')
    })
    and('配著另外裝碗的味噌湯、白飯、清酒也一樣', () => { expect(plateFor(['Saury', 'MisoSoup', 'Rice', 'Sake'])).toBe('long') })
  })
  scenario('一片魚片、一串下來的料、一條地瓜放丸皿', ({ then, and }) => {
    then('鮭魚、鰤魚、銀鱈一片是丸皿', () => { for (const id of ['Salmon', 'Buri', 'Gindara', 'SweetPotato']) expect(plateFor([id]), id).toBe('round') })
    and('串上取下來的料，堆成一堆或一把，都是丸皿', () => { for (const id of HEAPS) expect(plateFor([id]), id).toBe('round') })
    and('兩個小件（兩個飯糰、飯糰配年糕、洋蔥配白蘿蔔）也是丸皿', () => {
      expect(plateFor(['Onigiri', 'Onigiri'])).toBe('round'); expect(plateFor(['Onigiri', 'NetMochi'])).toBe('round'); expect(plateFor(['Onion', 'Daikon'])).toBe('round')
    })
  })
  scenario('單一小件放豆皿', ({ then, and }) => {
    then('一個年糕、一個飯糰、一顆馬鈴薯、一片洋蔥、一塊白蘿蔔是豆皿', () => { for (const id of ['NetMochi', 'Onigiri', 'Potato', 'Onion', 'Daikon']) expect(plateFor([id]), id).toBe('mame') })
    and('另外裝碗的味噌湯、白飯、清酒不算', () => { expect(plateFor(['NetMochi', 'MisoSoup', 'Rice', 'Sake'])).toBe('mame') })
  })
  scenario('丸皿放不下的用長角皿，長角皿放不下的用大皿', ({ then, and }) => {
    then('兩片魚片、一片魚片配一串、兩串，是長角皿', () => { for (const o of [['Salmon', 'Buri'], ['Salmon', 'Yakitori'], ['Yakitori', 'Negi']]) expect(plateFor(o), o.join('+')).toBe('long') })
    and('一條魚配別的、三串，是大皿', () => { for (const o of [['Mackerel', 'Yakitori'], ['Mackerel', 'Onigiri'], ['Saury', 'Mackerel'], ['Yakitori', 'Negi', 'GrilledShiitake']]) expect(plateFor(o), o.join('+')).toBe('wide') })
    and('先點哪一樣都一樣', () => { expect(plateFor(['Yakitori', 'Mackerel'])).toBe(plateFor(['Mackerel', 'Yakitori'])) })
  })
  scenario('盤子放得進一位客人的位子', ({ then, and }) => {
    // (the side counter's places 83 cm apart, the long one's 98; a place's paper 60 by 34)
    then('最大的大皿不到側吧台一個位子（83 公分）的一半', () => { expect(PLATE_DIMS.wide.l).toBeLessThan(0.8317 / 2) })
    and('都在餐墊紙的寬度裡', () => { for (const k of KINDS) { expect(PLATE_DIMS[k].l, k).toBeLessThan(0.6); expect(PLATE_DIMS[k].w, k).toBeLessThan(0.34) } })
    and('豆皿、丸皿、長角皿、大皿一個比一個長', () => { expect(KINDS.map((k) => PLATE_DIMS[k].l).sort()).toEqual([PLATE_DIMS.mame.l, PLATE_DIMS.round.l, PLATE_DIMS.long.l, PLATE_DIMS.wide.l].sort()); expect(PLATE_DIMS.mame.l).toBeLessThan(PLATE_DIMS.round.l); expect(PLATE_DIMS.long.l).toBeLessThan(PLATE_DIMS.wide.l) })
  })
  scenario('盤緣算得準：圓的是圓、有角的四角是圓角', ({ then, and }) => {
    then('盤子正中間在盤裡，盤緣上剛好是 0', () => {
      for (const k of KINDS) {
        const { l, w } = PLATE_DIMS[k]
        expect(offPlate(k, 0, 0), k).toBeLessThan(0); expect(offPlate(k, l / 2, 0), k).toBeCloseTo(0, 9); expect(offPlate(k, 0, -w / 2), k).toBeCloseTo(0, 9)
      }
    })
    and('長角皿的角是圓的：尖角的位置已經在盤外', () => {
      const r = PLATE_ROUND.long
      expect(offPlate('long', PLATE_DIMS.long.l / 2, PLATE_DIMS.long.w / 2)).toBeCloseTo(r * (Math.SQRT2 - 1), 9)
    })
    and('手扶著盤子哪一邊，就在那一邊的盤緣', () => {
      expect(plateReach('long', 1, 0)).toBeCloseTo(PLATE_DIMS.long.l / 2, 9); expect(plateReach('long', 0, 1)).toBeCloseTo(PLATE_DIMS.long.w / 2, 9)
      expect(plateReach('round', 1, 1)).toBeCloseTo(PLATE_DIMS.round.l / 2, 9)
    })
    and('兩個盤子靠到多近會碰在一起', () => {
      expect(platesMeet('round', 'round', PLATE_DIMS.round.l - 0.001, 0)).toBe(true); expect(platesMeet('round', 'round', PLATE_DIMS.round.l + 0.001, 0)).toBe(false)
      expect(platesMeet('long', 'wide', 0, (PLATE_DIMS.long.w + PLATE_DIMS.wide.w) / 2 + 0.001)).toBe(false); expect(platesMeet('long', 'wide', 0.1, 0.1)).toBe(true)
    })
  })
  scenario('疊起來的盤子一個比一個高一點，不會高過盤緣兩倍', ({ then }) => {
    then('同一種的疊得緊，疊在別種上面的站在盤緣上', () => {
      // (item 1955: the lip's top 1.78 cm over what a plate stands on, a third as high again over its floor; it was 1.58. The little one's made as the round one is, smaller)
      const lip = (k: PlateKind) => PLATE_LIP.high * (k === 'mame' ? PLATE_DIMS.mame.w / PLATE_DIMS.round.w : 1)
      for (const a of KINDS) for (const b of KINDS) { expect(plateStep(a, b), `${b} on ${a}`).toBeGreaterThan(lip(a)); expect(plateStep(a, b), `${b} on ${a}`).toBeLessThan(0.019) }
      for (const k of KINDS) expect(plateStep(k, k), k).toBeLessThanOrEqual(0.011)
    })
  })
  scenario('點單以外多出來的並排：第一個在中間，接著兩邊，第四個疊上去', ({ then }) => {
    then('順序是中、左、右，第四個在第二層中間', () => {
      expect([0, 1, 2, 3].map(plateSide)).toEqual([{ across: 0, layer: 0 }, { across: -1, layer: 0 }, { across: 1, layer: 0 }, { across: 0, layer: 1 }])
    })
  })
})
