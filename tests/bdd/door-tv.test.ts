import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { TV_HEADLINES, TV_TEAMS, TV_WORDS } from '@/data/doorTvText'
import { weatherOf } from '@/game/world/weather'
import {
  TV_REDRAW, TV_TIMES, ballGame, clockText, forecastFor, forecastOf, forecastWords, gameAt, headlineIndex, headlinesAt, newsOf, scoreWords,
  showName, tvClicked, tvRedraws, tvSet, tvShowAt, tvTick, tvWish, type GameNow, type TvShow,
} from '@/game/world/doorTv'

const at = (h: number, m = 0) => h * 60 + m

feature('門口上方的電視：營業時自己開著，傍晚轉播職棒、半夜看新聞、整點報明天的天氣（第 1598 項）', () => {
  scenario<{ shows: Record<string, TvShow> }>('節目表跟著遊戲時鐘走', ({ given, then, and }) => {
    given('一天裡幾個不是整點的時刻', (w) => {
      w.shows = Object.fromEntries([[1, 30], [7, 30], [13, 30], [16, 45], [17, 45], [21, 45], [22, 30], [23, 45]].map(([h, m]) => [clockText(at(h, m)), tvShowAt(at(h, m))]))
    })
    then('開店後到 17:30 是賽前直擊，17:30 開打的職棒轉播到 22:00', (w) => {
      expect(w.shows['16:45']).toBe('pregame')
      expect(w.shows['17:45']).toBe('baseball')
      expect(w.shows['21:45']).toBe('baseball')
    })
    and('22:00 到半夜是體育新聞，過了午夜是新聞', (w) => {
      expect(w.shows['22:30']).toBe('sports')
      expect(w.shows['23:45']).toBe('sports')
      expect(w.shows['01:30']).toBe('news')
    })
    and('新聞分深夜、早上、中午、晚上（新聞台整天都播，傍晚不會還寫午間新聞）', () => {
      expect(newsOf(at(1, 30))).toBe('late')
      expect(newsOf(at(7, 30))).toBe('morning')
      expect(newsOf(at(13, 30))).toBe('midday')
      expect(newsOf(at(18, 30))).toBe('evening')
      expect(newsOf(at(23, 30))).toBe('late')
    })
  })

  scenario<{ each: number[] }>('每個整點插播天氣，大約 20 秒', ({ given, then, and }) => {
    given('一天 24 個整點，數每個整點連續播天氣的分鐘', (w) => {
      w.each = Array.from({ length: 24 }, (_, h) => { let n = 0; while (tvShowAt(at(h) + n) === 'weather') n++; return n })
    })
    then('每個整點都有', (w) => { expect(w.each.every((n) => n > 0)).toBe(true) })
    and('遊戲的一分鐘是一秒：每次 20 到 30 秒', (w) => {
      for (const n of w.each) { expect(n).toBeGreaterThanOrEqual(20); expect(n).toBeLessThanOrEqual(30) }
      expect(TV_TIMES.weather).toBe(w.each[0])
    })
    and('整點前一分鐘還是原本的節目', () => { expect(tvShowAt(at(19) - 1)).toBe('baseball'); expect(tvShowAt(at(19) + TV_TIMES.weather)).toBe('baseball') })
  })

  scenario<{ wrong: number[]; chances: Record<string, number[]> }>('天氣預報報的是下一個營業日，跟它真的天氣一樣，下雨的話前一晚就看得到', ({ given, then, and }) => {
    given('第 2 到第 400 天的預報與遊戲裡的天氣', (w) => {
      w.wrong = []; w.chances = { clear: [], cloudy: [], shower: [], rain: [], typhoon: [], thunder: [] }
      for (let d = 2; d <= 400; d++) {
        const f = forecastOf(d), real = weatherOf(d)
        const sky = real.sky === 'typhoon' ? 'typhoon' : real.sky === 'thunder' ? 'thunder' : real.sky === 'rain' ? 'rain' : real.sky === 'cloudy' ? (real.showers.length ? 'shower' : 'cloudy') : 'clear'
        if (f.sky !== sky) w.wrong.push(d)
        w.chances[f.sky].push(f.rain)
      }
    })
    then('天空一天都沒報錯', (w) => { expect(w.wrong).toEqual([]) })
    and('降雨機率：下雨天 80% 以上，有陣雨 60–70%，多雲 20–30%，晴天 10% 以下', (w) => {
      expect(Math.min(...w.chances.rain)).toBeGreaterThanOrEqual(80)
      // (item 1686: a typhoon's 90% and over)
      for (const r of w.chances.typhoon) expect(r).toBeGreaterThanOrEqual(90)
      // (item 1707: a thunderstorm's 70–80%)
      for (const r of w.chances.thunder) { expect(r).toBeGreaterThanOrEqual(70); expect(r).toBeLessThanOrEqual(80) }
      expect(Math.min(...w.chances.shower)).toBeGreaterThanOrEqual(60)
      expect(Math.max(...w.chances.shower)).toBeLessThanOrEqual(70)
      expect(Math.max(...w.chances.cloudy)).toBeLessThanOrEqual(30)
      expect(Math.max(...w.chances.clear)).toBeLessThanOrEqual(10)
    })
    and('每種天空都出現過', (w) => { for (const k of ['clear', 'cloudy', 'shower', 'rain']) expect(w.chances[k].length).toBeGreaterThan(5) })
  })

  scenario<{ evening: ReturnType<typeof forecastFor>; late: ReturnType<typeof forecastFor> }>('晚上報「明天」，過了午夜同一份預報改說「今天」', ({ given, then, and }) => {
    given('第 5 天晚上 8 點，與第 6 天凌晨 1 點', (w) => { w.evening = forecastFor(5, at(20)); w.late = forecastFor(6, at(1)) })
    then('晚上報第 6 天，是明天', (w) => { expect(w.evening).toEqual({ day: 6, tomorrow: true }) })
    and('過了午夜還是第 6 天，是今天', (w) => { expect(w.late).toEqual({ day: 6, tomorrow: false }) })
    and('字也跟著改', () => {
      expect(forecastWords(forecastOf(6), true, 'zh').when).toBe('明天')
      expect(forecastWords(forecastOf(6), false, 'zh').when).toBe('今天')
    })
  })

  scenario<{ ties: number[]; back: number[]; late: number[]; runs: number[] }>('每天一場九局的比賽：比分只增不減，不會和局，22:00 以前打完', ({ given, then, and }) => {
    given('第 1 到第 300 天的比賽，每分鐘看一次比分', (w) => {
      w.ties = []; w.back = []; w.late = []; w.runs = []
      for (let d = 1; d <= 300; d++) {
        let was: GameNow | null = null
        for (let m = TV_TIMES.firstPitch; m <= at(23, 59); m++) {
          const g = gameAt(d, m)
          if (was && (g.away < was.away || g.home < was.home)) w.back.push(d)
          was = g
        }
        const end = gameAt(d, TV_TIMES.sports)
        if (end.phase !== 'final') w.late.push(d)
        if (end.away === end.home) w.ties.push(d)
        w.runs.push(end.away, end.home)
      }
    })
    then('比分沒有倒退過', (w) => { expect(w.back).toEqual([]) })
    and('沒有和局', (w) => { expect(w.ties).toEqual([]) })
    and('22:00 都打完了', (w) => { expect(w.late).toEqual([]) })
    and('平均一隊得 3 到 6 分，像真的比賽', (w) => {
      const mean = w.runs.reduce((a, b) => a + b, 0) / w.runs.length
      expect(mean).toBeGreaterThan(3); expect(mean).toBeLessThan(6)
    })
    and('主隊九局上領先就不打九局下', () => {
      for (let d = 1; d <= 300; d++) {
        const g = ballGame(d), top = g.runs.filter((_, i) => i % 2 === 0 && i < 17).reduce((a, b) => a + b, 0)
        const home8 = g.runs.filter((_, i) => i % 2 === 1 && i < 16).reduce((a, b) => a + b, 0)
        expect(g.halves === 17).toBe(home8 > top)
      }
    })
  })

  scenario<{ early: GameNow; mid: GameNow; over: GameNow }>('比賽進行中：局數、上下半、出局數、壘上跑者', ({ given, then, and }) => {
    given('開打前、第一個半局一半、打完以後', (w) => { w.early = gameAt(8, at(17)); w.mid = gameAt(8, TV_TIMES.firstPitch + 9); w.over = gameAt(8, at(23)) })
    then('開打前是賽前，0：0', (w) => { expect(w.early).toMatchObject({ phase: 'pre', away: 0, home: 0 }) })
    and('一局上，已經一出局', (w) => { expect(w.mid).toMatchObject({ phase: 'live', inning: 1, top: true, outs: 1 }) })
    and('打完是終場', (w) => { expect(w.over.phase).toBe('final') })
    and('第二天凌晨看的是前一個營業日的終場', () => { expect(gameAt(8, at(1)).phase).toBe('final') })
  })

  scenario<{ hold: ReturnType<typeof tvClicked> | null; seen: boolean[] }>('營業時自己開著，收店時關掉；玩家按的開關維持到店裡的狀況改變', ({ given, when, then, and }) => {
    given('還沒開店', (w) => { w.hold = { manual: null, wish: false }; w.seen = [] })
    when('開店、玩家關掉、收店、玩家打開、再開店', (w) => {
      const step = (open: boolean, leaving: boolean) => { const s = tvSet(w.hold!, tvWish(open, leaving)); w.hold = s.hold; w.seen.push(s.on); return s.on }
      step(false, false)
      const on = step(true, false)
      w.hold = tvClicked(on, tvWish(true, false))
      step(true, false)
      step(true, true)
      const off = step(false, false)
      w.hold = tvClicked(off, tvWish(false, false))
      step(false, false)
      step(true, false)
    })
    then('沒開店時關著，開店就開了', (w) => { expect(w.seen.slice(0, 2)).toEqual([false, true]) })
    and('營業中玩家關掉就關著', (w) => { expect(w.seen[2]).toBe(false) })
    and('員工收店時還是關著', (w) => { expect(w.seen.slice(3, 5)).toEqual([false, false]) })
    and('打烊後玩家打開就開著，下次開店照樣開著', (w) => { expect(w.seen.slice(5)).toEqual([true, true]) })
  })

  scenario<{ n: (on: boolean, seen: boolean, tall: number) => number }>('畫面一秒最多重畫 4 次；關著、看不到、太小就不畫', ({ given, then, and }) => {
    given('一秒 60 格，數每一秒重畫幾次', (w) => {
      w.n = (on, seen, tall) => {
        let n = 0, last = -1
        for (let i = 0; i < 60; i++) { const tick = tvTick(10 + i / 60); if (tvRedraws({ on, seen, tall, tick, last })) { n++; last = tick } }
        return n
      }
    })
    then('開著看得到：4 次', (w) => { expect(w.n(true, true, 80)).toBe(TV_REDRAW.fps); expect(TV_REDRAW.fps).toBeLessThanOrEqual(4) })
    and('關著、看不到、太小：0 次', (w) => { expect(w.n(false, true, 80)).toBe(0); expect(w.n(true, false, 80)).toBe(0); expect(w.n(true, true, TV_REDRAW.least - 1)).toBe(0) })
  })

  scenario<{ words: string[] }>('畫面上的字跟著網頁的語言，不用表情符號與特殊符號，球隊是虛構的', ({ given, then, and }) => {
    given('三種語言的節目名、比分框、天氣、新聞標題', (w) => {
      w.words = []
      for (const lang of ['zh', 'ja', 'en'] as const) {
        for (const show of ['pregame', 'baseball', 'sports', 'news', 'weather'] as const) w.words.push(showName(show, at(1), lang), showName(show, at(13), lang))
        for (let m = TV_TIMES.firstPitch; m < TV_TIMES.sports; m += 7) { const s = scoreWords(gameAt(3, m), ballGame(3), lang); w.words.push(s.away, s.home, s.inning) }
        for (let d = 2; d < 40; d++) { const f = forecastWords(forecastOf(d), d % 2 === 0, lang); w.words.push(...Object.values(f).filter((v): v is string => !!v)) }
        w.words.push(...headlinesAt(9, at(23), lang).map((h) => h.text), ...headlinesAt(9, at(18), lang).map((h) => h.text))
      }
    })
    then('沒有表情符號，也沒有 ° ★ ☀ ☂ 這類符號（溫度的圈是畫的）', (w) => {
      for (const s of w.words) expect(s).not.toMatch(/[\p{Extended_Pictographic}°★☆☀☁☂☔♪→←↑↓▲▼●○◆◇■□]/u)
    })
    and('日文、英文不是中文照抄', () => {
      expect(showName('news', at(1), 'ja')).toBe('深夜ニュース')
      expect(showName('baseball', at(19), 'en')).toBe('BASEBALL')
      expect(scoreWords(gameAt(3, TV_TIMES.firstPitch + 40), ballGame(3), 'en').inning).toMatch(/^(TOP|BOT) \d$/)
      expect(TV_WORDS.ja.inning(7, false)).toBe('7回裏')
    })
    and('隊名不是台灣、日本真的職棒球隊', () => {
      const real = /兄弟|統一|樂天|富邦|味全|台鋼|雄鷹|悍將|桃猿|獅|龍|巨人|阪神|ホークス|Brothers|Lions|Monkeys|Guardians|Dragons|Hawks|Giants|Tigers|Swallows|Carp|BayStars|Fighters|Marines|Buffaloes|Eagles/
      for (const t of Object.values(TV_TEAMS)) for (const n of [...Object.values(t.short), ...Object.values(t.long)]) expect(n).not.toMatch(real)
    })
  })

  scenario<{ late: ReturnType<typeof headlinesAt>; evening: ReturnType<typeof headlinesAt> }>('新聞的標題：打完的比賽結果與明天的天氣也在裡面，一則播一陣子再換', ({ given, then, and }) => {
    given('比賽中的晚上 7 點，與打完以後的晚上 11 點', (w) => { w.evening = headlinesAt(9, at(19), 'zh'); w.late = headlinesAt(9, at(23), 'zh') })
    then('比賽中沒有比賽結果', (w) => { expect(w.evening.some((h) => h.pic === 'ballpark')).toBe(false); expect(w.evening.length).toBe(TV_HEADLINES.length + 1) })
    and('打完以後第一則是比賽結果', (w) => { expect(w.late[0].pic).toBe('ballpark'); expect(w.late[0].text).toMatch(/^職棒 /) })
    and('最後一則是天氣', (w) => { expect(w.late[w.late.length - 1].pic).toBe('weather') })
    and('同一則播 12 分鐘（12 秒）才換下一則', () => { expect(headlineIndex(at(1, 0), 9)).toBe(headlineIndex(at(1, 11), 9)); expect(headlineIndex(at(1, 12), 9)).not.toBe(headlineIndex(at(1, 11), 9)) })
  })
})

// (item 2038: the forecast said Taipei, over a map of Taiwan, and the news a night market and the MRT; the shop's in Tenma, Osaka: the owner's 「店當然在大阪，故事都有」)
feature('電視說的是大阪（第 2038 項）', () => {
  scenario('天氣預報報大阪，溫度是大阪那個月的樣子', ({ then, and }) => {
    then('三種語言都寫大阪', () => { expect((['zh', 'ja', 'en'] as const).map((l) => TV_WORDS[l].city)).toEqual(['大阪', '大阪', 'OSAKA']) })
    and('十二月（開店的頭三個禮拜）白天十幾度、晚上個位數', () => {
      for (let d = 1; d <= 21; d++) { const f = forecastOf(d); expect(f.hi).toBeGreaterThanOrEqual(7); expect(f.hi).toBeLessThanOrEqual(17); expect(f.lo).toBeLessThanOrEqual(10) }
    })
    and('八月熱到三十度以上', () => { for (let d = 242; d <= 270; d++) expect(forecastOf(d).hi).toBeGreaterThanOrEqual(28) })
  })
  scenario('新聞的標題沒有台灣才有的說法', ({ then }) => {
    then('沒有捷運、國道、廟口、夜市', () => { expect(TV_HEADLINES.flatMap((h) => Object.values(h.text)).join('')).not.toMatch(/捷運|國道|廟口|夜市|台北|台湾|台灣|MRT|Taipei/) })
  })
})
