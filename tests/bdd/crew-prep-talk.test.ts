import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { IN_SAY, PREP_ASK, PREP_DONE } from '@/data/closedTalk'
import { CREW_PLATES } from '@/data/crewLines'
import { PREP_JOBS, prepJobOf } from '@/game/staff/closedTalk'

feature('員工開店前說要做的事，跟他們真的在做的對得上（第 1580 項，店主說的：「就是說的話得對上行動」）', () => {
  scenario('三廚開店前不說要洗米煮飯：飯是老闆下午自己洗、自己煮的', ({ then }) => {
    then('進門說的、老闆交代的、回報做完的，都沒有米和飯', () => {
      for (const ls of [IN_SAY.sous, PREP_ASK.sous, PREP_DONE.sous]) {
        for (const z of ls.zh) expect(z).not.toMatch(/米|飯/)
        for (const j of ls.ja) expect(j).not.toMatch(/米|飯/)
        for (const e of ls.en) expect(e).not.toMatch(/rice/i)
      }
    })
  })

  scenario('老闆交代三廚的事，三廚真的會走去做：把盤子拿到出餐口；回報的就是那件事', ({ then, and }) => {
    then('每一句交代都對上一件要走去做的工作', () => {
      expect(PREP_JOBS.sous?.length).toBe(PREP_ASK.sous.zh.length)
      PREP_ASK.sous.zh.forEach((z, k) => {
        expect(prepJobOf('sous', k)).toBe('plates')
        expect(z).toMatch(/盤子/)
      })
    })
    and('回報做完的那一句，說的也是盤子', () => {
      for (const z of PREP_DONE.sous.zh) expect(z).toMatch(/盤子/)
      for (const e of PREP_DONE.sous.en) expect(e).toMatch(/plates/)
    })
  })

  scenario('其他人被交代的，是他們站在自己的位置上就在做的事（砧板、收銀台、點倉庫、擦吧台鋪紙），不用走開', ({ then }) => {
    then('二廚、收銀、倉儲、外場的交代，都沒有要走去做的工作', () => {
      for (const role of ['chef', 'cashier', 'stock', 'server'] as const)
        for (let k = 0; k < PREP_ASK[role].zh.length; k++) expect(prepJobOf(role, k)).toBeNull()
    })
  })

  scenario('盤子不夠時喊的話，說的是去櫃子拿：三廚是去碗盤櫃拿一疊，不是去洗', ({ then }) => {
    then('喊的每一句都沒有「洗」', () => {
      for (const z of CREW_PLATES.zh) expect(z).not.toMatch(/洗/)
      for (const j of CREW_PLATES.ja) expect(j).not.toMatch(/洗|研/)
      for (const e of CREW_PLATES.en) expect(e).not.toMatch(/wash/i)
    })
  })

  scenario('開店前沒人掃走道、二廚不離開砧板：老闆不叫外場掃地，二廚也不說去看魚、說串好了', ({ then, and }) => {
    then('外場被交代的沒有「掃」', () => {
      for (const z of PREP_ASK.server.zh) expect(z).not.toMatch(/掃/)
      for (const e of PREP_ASK.server.en) expect(e).not.toMatch(/sweep/i)
    })
    and('二廚進門說的、被交代的、回報的，沒有「去看」「串起來」「串好」', () => {
      for (const ls of [IN_SAY.chef, PREP_ASK.chef, PREP_DONE.chef]) for (const z of ls.zh) expect(z).not.toMatch(/去看|串起來|串好/)
    })
  })
})
