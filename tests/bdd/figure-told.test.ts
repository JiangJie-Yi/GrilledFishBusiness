import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { figureNews } from '@/game/guests/figureTold'

// (item 1853, the owner's, 2026-12-24: 「人物每次去拿飲料時，經過這段都會浮空。」)
feature('客人一起身，身體就知道自己在走路，不再浮著坐姿的高度走（第 1853 項）', () => {
  scenario('坐著的客人去拿飲料、再走回來坐下', ({ given, when, then, and }) => {
    const s: { phase: string; wcSit?: boolean; told?: string } = { phase: 'sit' }
    given('坐在椅子上，身體畫在椅面的高度', () => { figureNews(s) })
    then('一直坐著，不用重畫', () => { for (let i = 0; i < 100; i++) expect(figureNews(s)).toBe(false) })
    for (const [phase, what] of [['wcGo', '起身往冰箱走'], ['wcIn', '在冰箱前挑'], ['wcBack', '拿著飲料走回來'], ['sit', '坐回椅子上']] as const) {
      when(what, () => { s.phase = phase })
      then('那一格就告訴身體，而且只說一次', () => {
        expect(figureNews(s)).toBe(true)
        expect(figureNews(s)).toBe(false)
      })
    }
    and('剛好同一格換了兩個階段，也只看最後的樣子', () => {
      s.phase = 'wcGo'; s.phase = 'wcIn'
      expect(figureNews(s)).toBe(true)
      expect(figureNews(s)).toBe(false)
    })
  })
  scenario('去廁所：坐下、起來都要告訴身體', ({ given, when, then }) => {
    const s: { phase: string; wcSit?: boolean; told?: string } = { phase: 'wcIn' }
    given('走進廁所', () => { figureNews(s) })
    when('坐上馬桶', () => { s.wcSit = true })
    then('說一次', () => { expect(figureNews(s)).toBe(true); expect(figureNews(s)).toBe(false) })
    when('起來', () => { s.wcSit = false })
    then('再說一次', () => { expect(figureNews(s)).toBe(true); expect(figureNews(s)).toBe(false) })
  })
})
