import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AT_PLATE, atBat, PITCH_S, pitchOf, TV_TIMES, type TvShow } from '@/game/world/doorTv'
import { LEVEL, murmur, TALK_RATE, type Talker } from '@/game/world/murmur'
import { CHEER, cheers, CROWD_REST, pitchSound, TALKERS, talker, TV_LOUDEST, TV_REACH, TV_TUNE, tvLoud, tvMix, tvTuneNote, WALLA, type TvMix, type Voice } from '@/game/world/tvSound'

const SHOWS: TvShow[] = ['pregame', 'baseball', 'sports', 'news', 'weather']
const whole = (who: Talker, s: number) => { const g = murmur(who, s); for (;;) { const r = g.next(); if (r.done) return r.value } }

feature('一樓電視的聲音（店主 12-24：「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」、第 1921 項「聽起來感覺很不舒服，請改善一下並增加靜音」）', () => {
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
  scenario('按靜音：畫面照播，一點聲音都沒有（第 1921 項）', ({ given, then, but }) => {
    given('電視開著，站在旁邊', () => {})
    then('靜音時沒有聲音', () => { for (const near of [1, 0.5, 0.1]) expect(tvLoud(true, near, true)).toBe(0) })
    but('再按一次，跟原本一樣大聲', () => { expect(tvLoud(true, 0.5, false)).toBe(tvLoud(true, 0.5)) })
  })
  scenario<{ mix: Record<string, TvMix> }>('聲音跟著節目走', ({ given, then, and }) => {
    given('每一種節目', (w) => { w.mix = Object.fromEntries(SHOWS.map((s) => [s, tvMix(s)])) })
    then('每一種都有人在說話', (w) => { for (const s of SHOWS) expect(w.mix[s].talk).toBeGreaterThan(0) })
    and('轉播職棒時觀眾最吵，新聞沒有觀眾', (w) => {
      expect(w.mix.baseball.crowd).toBeGreaterThan(w.mix.pregame.crowd)
      expect(w.mix.news.crowd).toBe(0)
    })
    and('只有天氣預報底下有音樂', (w) => { for (const s of SHOWS) expect(w.mix[s].tune > 0).toBe(s === 'weather') })
    and('店裡正在放音樂時，電視自己的音樂不出聲，兩首不會打架', () => { for (const s of SHOWS) expect(tvMix(s, true).tune).toBe(0) })
  })
  scenario('球賽的聲音跟著畫面：打到球才有球棒聲，看臺才熱鬧起來', ({ given, then, and }) => {
    given('連著 400 球', () => {})
    then('打出去的球有球棒聲，沒打到的是進手套', () => {
      for (let n = 0; n < 400; n++) {
        const p = pitchOf(n), s = pitchSound(p), hit = p === 'foul' || p === 'play'
        expect(s.bat > 0).toBe(hit); expect(s.mitt > 0).toBe(!hit)
      }
    })
    and('打進場內時全場歡呼，壞球沒有人出聲；平常只是低低的人聲', () => { expect(pitchSound('play').up).toBe(1); expect(pitchSound('ball').up).toBe(0); expect(CROWD_REST).toBeLessThan(0.5) })
    and('三三七拍子剛好是一球的長度，球到本壘的時候在裡面', () => { expect([...CHEER].filter((c) => c === 'x').length).toBe(13); expect(CHEER.length % 16).toBe(0); expect(AT_PLATE).toBeLessThan(PITCH_S) })
    and('不是每一棒都有人打拍子，留一點安靜', () => { const on = Array.from({ length: 400 }, (_, n) => cheers(n)).filter(Boolean).length; expect(on).toBeGreaterThan(100); expect(on).toBeLessThan(300) })
    and('換局看比分、賽前、賽後都沒有球聲', () => {
      const day = 18
      expect(atBat(day, TV_TIMES.firstPitch - 10)).toBe(false)
      expect(atBat(day, TV_TIMES.firstPitch + 0.5)).toBe(false)
      expect(atBat(day, TV_TIMES.firstPitch + 8)).toBe(true)
      expect(atBat(day, TV_TIMES.sports + 10)).toBe(false)
    })
  })
  scenario<{ said: Record<string, Float32Array> }>('說話是隔著一段距離、聽不出字的低低人聲：有音節、有停頓，像有人在唸新聞', ({ given, then, and }) => {
    given('兩個播報的人各說 12 秒', (w) => { w.said = Object.fromEntries(Object.entries(TALKERS).map(([k, who]) => [k, whole(who, 12)])) })
    then('一樣大聲，沒有爆音，每次都一樣', (w) => {
      for (const [k, d] of Object.entries(w.said)) {
        const loud = Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length)
        expect(loud).toBeCloseTo(LEVEL, 2)
        expect(d.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.05)).toBe(true)
        expect(whole(TALKERS[k as Voice], 12)).toEqual(d)
      }
    })
    and('四分之一到一半的時間是安靜的：一句一句，中間有停頓', (w) => {
      for (const d of Object.values(w.said)) {
        const n = TALK_RATE / 50, e = Array.from({ length: Math.floor(d.length / n) }, (_, i) => Math.sqrt(d.subarray(i * n, (i + 1) * n).reduce((s, v) => s + v * v, 0) / n))
        const top = [...e].sort((a, b) => a - b)[Math.floor(e.length * 0.95)], quiet = e.filter((v) => v < top * 0.06).length / e.length
        expect(quiet).toBeGreaterThan(0.2); expect(quiet).toBeLessThan(0.55)
      }
    })
    and('頭尾都是停頓，接起來一直播也沒有斷點', (w) => { for (const d of Object.values(w.said)) for (const i of [0, 1, d.length - 2, d.length - 1]) expect(Math.abs(d[i])).toBeLessThan(0.01) })
    and('球賽與體育是男生的聲音，新聞與氣象是女生', () => { expect(SHOWS.map(talker)).toEqual(['man', 'man', 'man', 'woman', 'woman']); expect(TALKERS.woman.hz).toBeGreaterThan(TALKERS.man.hz) })
    and('看臺上是很多人同時在說話，沒有兩個一樣的', () => { expect(WALLA.length).toBeGreaterThanOrEqual(5); expect(new Set(WALLA.map(([v, r]) => v + r)).size).toBe(WALLA.length) })
    and('天氣的音樂一直輪著，不會走到沒有音的地方', () => {
      for (let k = 0; k < TV_TUNE.length * 2; k++) expect(tvTuneNote(k)).toBeGreaterThanOrEqual(0)
    })
  })
})
