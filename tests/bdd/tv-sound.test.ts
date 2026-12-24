import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { TvShow } from '@/game/world/doorTv'
import { TV_LOUDEST, TV_REACH, TV_TUNE, tvLoud, tvMix, tvSyllable, tvTuneNote, type TvMix } from '@/game/world/tvSound'

const SHOWS: TvShow[] = ['pregame', 'baseball', 'sports', 'news', 'weather']

feature('一樓電視的聲音（店主 12-24：「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」）', () => {
  scenario<{ off: number; on: number; far: number }>('開著聽得到，關掉就沒有聲音', ({ given, when, then, and }) => {
    given('站在電視旁邊', () => {})
    when('把它關掉，再打開', (w) => { w.off = tvLoud(false, 1); w.on = tvLoud(true, 1); w.far = tvLoud(true, 0.3) })
    then('關著完全沒聲音，開著有', (w) => { expect(w.off).toBe(0); expect(w.on).toBeGreaterThan(0) })
    and('離得遠比較小聲，但整間店的視角還聽得到；離太遠就聽不到', (w) => {
      expect(w.far).toBeGreaterThan(0)
      expect(w.far).toBeLessThan(w.on)
      expect(tvLoud(true, 0)).toBe(0)
    })
    and('營業時菜單攤開、鏡頭拉遠（離電視 31～42），整間店的視角還是聽得到，但很小聲', () => {
      for (const d of [31, 36, 42]) { const l = tvLoud(true, 1 - d / TV_REACH); expect(l).toBeGreaterThan(0.025); expect(l).toBeLessThan(TV_LOUDEST / 3) }
    })
    and('再近也不超過上限，不蓋過店裡的音樂與提示音', () => { expect(tvLoud(true, 5)).toBe(TV_LOUDEST) })
    and('距離算不出來時當作聽不到', () => { expect(tvLoud(true, NaN)).toBe(0) })
  })
  scenario<{ mix: Record<string, TvMix> }>('聲音跟著節目走', ({ given, then, and }) => {
    given('每一種節目', (w) => { w.mix = Object.fromEntries(SHOWS.map((s) => [s, tvMix(s)])) })
    then('每一種都有人在說話', (w) => { for (const s of SHOWS) expect(w.mix[s].voice).toBeGreaterThan(0) })
    and('轉播職棒時觀眾最吵，新聞沒有觀眾', (w) => {
      expect(w.mix.baseball.crowd).toBeGreaterThan(w.mix.pregame.crowd)
      expect(w.mix.news.crowd).toBe(0)
    })
    and('只有天氣預報底下有音樂', (w) => { for (const s of SHOWS) expect(w.mix[s].tune > 0).toBe(s === 'weather') })
  })
  scenario('說話是聽不出字的人聲，一句一句有停頓', ({ given, then, and }) => {
    given('連著 400 個音節', () => {})
    then('音高、口形、長短都在人聲的範圍裡', () => {
      for (let k = 0; k < 400; k++) {
        const s = tvSyllable(k)
        expect(s.pitch).toBeGreaterThan(90); expect(s.pitch).toBeLessThan(260)
        expect(s.f1).toBeLessThan(s.f2)
        expect(s.len).toBeGreaterThan(0.05); expect(s.wait).toBeGreaterThan(s.len)
      }
    })
    and('句子之間會停下來換氣', () => {
      const long = Array.from({ length: 400 }, (_, k) => tvSyllable(k).wait).filter((x) => x > 0.35).length
      expect(long).toBeGreaterThan(15); expect(long).toBeLessThan(120)
    })
    and('天氣的音樂一直輪著，不會走到沒有音的地方', () => {
      for (let k = 0; k < TV_TUNE.length * 2; k++) expect(tvTuneNote(k)).toBeGreaterThanOrEqual(0)
    })
  })
})
