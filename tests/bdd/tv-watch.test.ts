import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { GAME_GUIDE } from '@/data/gameGuide'
import type { GuestKind } from '@/data/guests'
import { KINDS } from '@/data/guests'
import { TV_LINES, TV_VOICE, type TvVoice } from '@/data/tvLines'
import { tipIn } from '@/data/tipText'
import { CROSS_FUME } from '@/game/guests/guestFace'
import { pastimeOf, readingOf } from '@/game/guests/pastime'
import { unit2 } from '@/game/staff/commute'
import { TV_TIMES, ballGame, forecastFor, forecastOf, gameAt, headlineOn, tvShowAt } from '@/game/world/doorTv'
import { MUSIC_PATIENCE } from '@/game/world/music'
import { PATIENCE_PER_VASE } from '@/game/world/shrineFlowers'
import {
  HANDS_FULL, MATE_ON, OUT_OF_SIGHT, PAST_CARING, STAFF_PULL, STAFF_TV, TV_PULL, TV_SPELL, TV_TASTE, WATCH_WAIT, easedBy, feltWait, lookNow, newScore, newView, newWatch,
  runBy, scoreStep, tvChance, tvLine, tvSays, TV_TITLE, tvTopic, tvView, watchStep, type Screen, type TvView, type Watch,
} from '@/game/world/tvWatch'
import { ALONG, BAR_GATES, BENCH_PLACE, FIRE_SHIFT, GRILL_COUNTERS, GRILL_OFFSET, GRILL_SCALE, GRILL_SEATS, KITCHEN_SLID, doorOf, gateOf, roomEnd } from '@/shops/grill/bar'
import { BASES } from '@/shops/grill/edit'
import { BOARD_COOK_AT, BOARD_COOK_YAW } from '@/shops/grill/roasting/kitchen'

const at = (h: number, m = 0) => h * 60 + m
/** numbers 0..1, the same each run */
const seeded = (s: number) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
const world = (v: THREE.Vector3) => v.clone().multiplyScalar(GRILL_SCALE).add(GRILL_OFFSET)
/** the set as it hangs over the way in (edit.ts's BASES), its screen facing down the room, tipped 10° down */
const theScreen = (): Screen => {
  const yaw = Math.atan2(ALONG.x, ALONG.z), b = (BASES as Record<string, readonly number[]>).doortv
  const p = world(new THREE.Vector3(b[0], b[1], b[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(doorOf(GRILL_COUNTERS)))
  const tip = (10 * Math.PI) / 180
  return { x: p.x, y: p.y, z: p.z, nx: -ALONG.x * Math.cos(tip), ny: -Math.sin(tip), nz: -ALONG.z * Math.cos(tip) }
}
/** where a takeaway waits in the genkan (guestbar/service's TAKEOUT_WAIT: along past the first counter's end, and lay) */
const TAKEOUT_AT = [1.02, -0.58] as const
/** an adult's eyes over the floor they sit on, on a stool and on the bench, and stood (the world's) */
const EYES = { stool: 2.35, bench: 1.75, stood: 2.0 }
const ALL = Object.keys(TV_TASTE) as GuestKind[]
/** how much longer one with patience `limit` lasts, sat down at a minute of the clock with the TV on, than their patience (1: no longer) */
const lasts = (kind: GuestKind, id: number, from: number, on = true, limit = 150) => {
  const r = seeded(id * 104729 + from), w = newWatch(0, r()), reading = readingOf(kind, id)
  let eased = 0, t = 0
  for (; t < 1000; t += 0.8) {
    const p = pastimeOf(kind, id, Math.floor((t + id * 9) / (12 + 18 * unit2(id, 7))), reading)
    const felt = feltWait(t, eased)
    if (felt > limit) break
    const watching = watchStep(w, t, on && felt / limit < PAST_CARING, tvChance(tvShowAt(from + t), kind, id, !w.on && (p === 'phone' || p === 'read')), r)
    eased += easedBy(0.8, watching)
  }
  return t / limit
}
const meanLast = (from: number, on = true) => { let sum = 0, n = 0; for (const k of ALL) for (let id = 1; id <= 40; id++) { sum += lasts(k, id, from, on); n++ } return sum / n }

feature('一樓的電視開著：客人與閒下來的店員會抬頭看，看的時候耐心掉得比較慢（第 1800 項）', () => {
  scenario<{ tv: Screen; seats: TvView[]; bench: TvView; under: TvView; behind: TvView }>('看得到螢幕的位置才會看', ({ given, then, and, but }) => {
    given('門口上方的電視，與吧台每個座位、等位的長凳、站在它正下方的人', (w) => {
      w.tv = theScreen()
      w.seats = GRILL_SEATS.map((s) => { const p = world(s.stool); return tvView(p.x, GRILL_OFFSET.y + EYES.stool, p.z, s.yaw, w.tv, newView()) })
      const b = world(new THREE.Vector3(BENCH_PLACE.x, 0, BENCH_PLACE.z))
      w.bench = tvView(b.x, GRILL_OFFSET.y + EYES.bench, b.z, BENCH_PLACE.yaw, w.tv, newView())
      w.under = tvView(w.tv.x + w.tv.nx * 0.6, GRILL_OFFSET.y + EYES.stood, w.tv.z + w.tv.nz * 0.6, 0, w.tv, newView())
      w.behind = tvView(w.tv.x - w.tv.nx * 3, w.tv.y, w.tv.z - w.tv.nz * 3, 0, w.tv, newView())
    })
    then('吧台十個座位都看得到', (w) => { expect(w.seats.length).toBe(10); expect(w.seats.map((v) => v.can)).toEqual(w.seats.map(() => true)) })
    and('長凳上的人也看得到', (w) => { expect(w.bench.can).toBe(true) })
    and('都要抬頭，不用仰過頭（45 度以內）', (w) => { for (const v of [...w.seats, w.bench]) { expect(v.up).toBeGreaterThan(0.05); expect(v.up).toBeLessThan(Math.PI / 4) } })
    but('站在電視正下方（玄關等外帶的人）太陡，看不到', (w) => { expect(w.under.can).toBe(false) })
    and('在螢幕背後看不到', (w) => { expect(w.behind.can).toBe(false) })
  })

  scenario<{ tv: Screen; see: (p: THREE.Vector3, facing: number) => TvView }>('店員站在崗位上，轉個身就看得到的才看', ({ given, then, and, but }) => {
    given('門口上方的電視，與店員平常站的位置', (w) => {
      w.tv = theScreen()
      w.see = (p, facing) => tvView(p.x, GRILL_OFFSET.y + EYES.stood, p.z, facing, w.tv, newView(), STAFF_TV.turn)
    })
    const c0 = GRILL_COUNTERS[0], out = Math.atan2(-c0.lay.x, -c0.lay.z)
    then('收銀旁閘門邊的外場看得到', (w) => {
      const p = world(gateOf(c0, BAR_GATES[0]).mid.clone().addScaledVector(c0.lay, 0.85).addScaledVector(c0.along, -BAR_GATES[0].end * 0.3).setY(0))
      expect(w.see(p, out).can).toBe(true)
    })
    and('砧板前的二廚看得到', (w) => { expect(w.see(BOARD_COOK_AT.clone().add(FIRE_SHIFT).add(KITCHEN_SLID), BOARD_COOK_YAW).can).toBe(true) })
    // (the till's two seats: where they sat, their eyes and the way they faced in the game, measured on its night (_night1800.mjs's DIAG))
    and('坐在收銀台凳子上的店長看得到（偏螢幕正面 69.5 度）', (w) => { expect(tvView(5.42, 1.45, -4.9, -149 / 57.3, w.tv, newView(), STAFF_TV.turn).can).toBe(true) })
    but('坐在收銀台椅子上的收銀幾乎從螢幕側邊看過去（偏正面 82 度），看不到', (w) => { expect(tvView(6.26, 1.76, -5.42, -144 / 57.3, w.tv, newView(), STAFF_TV.turn).can).toBe(false) })
    and('在儲藏室待命的倉儲隔著牆，不看', () => { expect(OUT_OF_SIGHT.has('stock')).toBe(true); expect(OUT_OF_SIGHT.size).toBe(1) })
    and('在玄關等外帶的客人就在電視底下，太陡、太斜，看不到', (w) => {
      const p = world(c0.at.clone().addScaledVector(c0.along, roomEnd(c0) + TAKEOUT_AT[0]).addScaledVector(c0.lay, TAKEOUT_AT[1]).setY(0))
      expect(w.see(p, Math.atan2(w.tv.x - p.x, w.tv.z - p.z)).can).toBe(false)
    })
  })

  scenario('播什麼、是誰，看的機率不一樣', ({ then, and }) => {
    then('職棒轉播最多人看，新聞最少', () => {
      for (const s of ['sports', 'pregame', 'weather', 'news'] as const) expect(TV_PULL.baseball).toBeGreaterThan(TV_PULL[s])
      for (const s of ['sports', 'pregame', 'weather'] as const) expect(TV_PULL.news).toBeLessThan(TV_PULL[s])
    })
    and('大叔、工人愛看球，奶奶愛看新聞天氣，小學生對新聞沒興趣', () => {
      expect(tvChance('baseball', 'uncle', 8)).toBeGreaterThan(tvChance('baseball', 'grandma', 8))
      expect(tvChance('weather', 'grandma', 8)).toBeGreaterThan(tvChance('weather', 'uncle', 8))
      expect(tvChance('news', 'kid', 8)).toBeLessThan(tvChance('news', 'grandpa', 8))
    })
    and('在滑手機、看書的人比較少抬頭；同伴在看，就比較會跟著看', () => {
      expect(tvChance('news', 'nurse', 8, true)).toBeCloseTo(tvChance('news', 'nurse', 8) * HANDS_FULL, 9)
      expect(tvChance('news', 'nurse', 8, false, true)).toBeCloseTo(tvChance('news', 'nurse', 8) * MATE_ON, 9)
    })
    and('沒有人一定會看', () => { for (const k of ALL) for (let id = 1; id < 60; id++) expect(tvChance('baseball', k, id, false, true)).toBeLessThan(0.95) })
    and('每一種客人都有自己的喜好', () => { expect(ALL.length).toBe(KINDS.length) })
  })

  scenario<{ looks: number[]; offs: number[]; w: Watch }>('看幾秒就回頭，過一陣子再看', ({ given, then, and }) => {
    given('一位什麼都沒在做的客人，十分鐘', (w) => {
      const r = seeded(5), s = newWatch(0, r())
      w.looks = []; w.offs = []
      let was = false, since = 0
      for (let t = 0; t < 600; t += 0.1) {
        const on = watchStep(s, t, true, 0.5, r)
        if (on !== was) { (was ? w.looks : w.offs).push(t - since); since = t; was = on }
      }
      w.w = s
    })
    then('看了好幾次，每次至少 4 秒', (w) => { expect(w.looks.length).toBeGreaterThan(15); expect(Math.min(...w.looks)).toBeGreaterThan(TV_SPELL.look[0] - 0.2) })
    and('中間有不看的時候', (w) => { expect(w.offs.length).toBeGreaterThan(15); expect(Math.min(...w.offs)).toBeGreaterThan(1) })
  })

  scenario<{ w: Watch; on: boolean; after: number }>('手上一有事就不看了：菜來了、要點菜、有人跟他說話', ({ given, when, then, and }) => {
    given('一位正在看電視的客人', (w) => { w.w = newWatch(0, 0); lookNow(w.w, 10, 30); w.on = watchStep(w.w, 10.8, true, 0, () => 0); expect(w.on).toBe(true) })
    when('菜端到面前', (w) => { w.on = watchStep(w.w, 11.6, false, 1, () => 0) })
    then('那一刻就回頭', (w) => { expect(w.on).toBe(false) })
    and('吃完之後也要過一下才會再抬頭', (w) => { for (w.after = 11.6; !watchStep(w.w, w.after, true, 1, () => 0); w.after += 0.1); expect(w.after - 11.6).toBeGreaterThan(1.4) })
  })

  scenario('看著電視的時間，等待只算一半', ({ then, and, but }) => {
    then('等了 60 秒，其中 30 秒在看電視，感覺只等了 45 秒', () => {
      let eased = 0
      for (let i = 0; i < 60; i++) eased += easedBy(1, i < 30)
      expect(feltWait(60, eased)).toBeCloseTo(60 - 30 * (1 - WATCH_WAIT), 9)
      expect(feltWait(60, eased)).toBe(45)
    })
    and('不會變成負的', () => { expect(feltWait(5, 9)).toBe(0) })
    and('氣到臉都變了（耐心過七成）就看不下去', () => { expect(PAST_CARING).toBe(CROSS_FUME) })
    but('電視關著、沒在看，耐心照原本的掉', () => { expect(easedBy(0.8, false)).toBe(0); expect(meanLast(at(18, 40), false)).toBeLessThan(1.01) })
  })

  scenario<{ ball: number; late: number }>('整體的加成：跟放音樂差不多，比不上一瓶神棚的榊', ({ given, then, and }) => {
    given('每一種客人各 40 位，從轉播時與半夜坐下來等到不耐煩', (w) => { w.ball = meanLast(at(19)); w.late = meanLast(at(26)) })
    then('轉播時多等一成到兩成五', (w) => { expect(w.ball).toBeGreaterThan(1.1); expect(w.ball).toBeLessThan(1 + PATIENCE_PER_VASE) })
    and('半夜的新聞也有一點，比轉播少', (w) => { expect(w.late).toBeGreaterThan(1.04); expect(w.late).toBeLessThan(w.ball) })
    and('跟音樂的 +15% 同一個等級（差不到一成）', (w) => { expect(Math.abs(w.ball - MUSIC_PATIENCE)).toBeLessThan(0.1) })
  })

  scenario<{ missed: string[]; wrong: string[]; runs: number; dark: number; ends: number }>('黑潮得分會歡呼，被得分會惋惜', ({ given, then, and, but }) => {
    given('第 1 到第 60 天的轉播，每半分鐘看一次比分', (w) => {
      w.missed = []; w.wrong = []; w.runs = 0; w.dark = 0; w.ends = 0
      for (let d = 1; d <= 60; d++) {
        const s = newScore(), oursHome = ballGame(d).home === 'cur'
        let was = gameAt(d, TV_TIMES.firstPitch), seen = false
        for (let m = TV_TIMES.firstPitch; m < at(23); m += 0.5) {
          const g = gameAt(d, m), live = tvShowAt(m) === 'baseball', came = scoreStep(s, d, m)
          const ours = oursHome ? g.home > was.home : g.away > was.away, theirs = oursHome ? g.away > was.away : g.home > was.home
          const over = was.phase === 'live' && g.phase === 'final'
          if (!live) { if (came) w.dark++ }
          else if (seen) {
            if (over) { w.ends++; if (!came || s.what !== ((g.home > g.away) === oursHome ? 'won' : 'lost')) w.wrong.push(`${d} ${m} end`) }
            else if (ours || theirs) { w.runs++; if (!came) w.missed.push(`${d} ${m}`); else if (s.what !== (ours ? 'run' : 'rival')) w.wrong.push(`${d} ${m} ${s.what}`) }
            else if (came) w.wrong.push(`${d} ${m} for nothing`)
          }
          was = g; seen = live
        }
      }
    })
    then('畫面上看到的每一分都有反應，一分只有一次', (w) => { expect(w.runs).toBeGreaterThan(150); expect(w.missed).toEqual([]) })
    and('是黑潮的還是對手的都對', (w) => { expect(w.wrong).toEqual([]) })
    and('看得到終場的比賽，贏了輸了各有反應', (w) => { expect(w.ends).toBeGreaterThan(5) })
    but('整點插播天氣時進的分沒有人看到', (w) => { expect(w.dark).toBe(0) })
    and('兩邊同時得分算黑潮的', () => { const d = 2; expect(runBy(d, { home: 0, away: 0 }, { home: 1, away: 1 })).toBe('ours'); expect(runBy(d, { home: 1, away: 1 }, { home: 1, away: 1 })).toBeNull() })
  })

  scenario<{ w: Watch; share: number }>('店員閒下來才看，一有工作馬上去做', ({ given, when, then, and }) => {
    given('一位站著沒事的店員，二十分鐘', (w) => {
      const r = seeded(11); let on = 0, n = 0
      w.w = newWatch(0, r())
      for (let t = 0; t < 1200; t += 0.4) { if (watchStep(w.w, t, true, STAFF_PULL.baseball, r, STAFF_TV)) on++; n++ }
      w.share = on / n
    })
    then('大半時間顧著店裡，看電視不到六成', (w) => { expect(w.share).toBeGreaterThan(0.2); expect(w.share).toBeLessThan(0.6) })
    when('正在看的時候來了工作', (w) => { lookNow(w.w, 1300, 20); expect(watchStep(w.w, 1300.4, true, 0, () => 0, STAFF_TV)).toBe(true) })
    then('那一刻就不看了', (w) => { expect(watchStep(w.w, 1300.8, false, 1, () => 0, STAFF_TV)).toBe(false) })
    and('要閒著一陣子才會開始看', () => { expect(STAFF_TV.after).toBeGreaterThanOrEqual(4) })
  })

  scenario('說的話、提示與玩法說明：中日英都有', ({ then, and }) => {
    const CJK = /[぀-ヿ㐀-鿿]/
    then('每一句都有中日英，英文裡沒有中日文字', () => {
      for (const [key, row] of Object.entries(TV_LINES)) for (const l of Object.values(row).flat()) {
        for (const t of l) expect(t.length, key).toBeGreaterThan(0)
        expect(l[2], key).not.toMatch(CJK)
      }
    })
    and('電視的提示說得出有幾位在看、耐心怎麼算', () => {
      expect(tvSays(true, 3)).toContain('3 位客人在看')
      for (const s of [tvSays(true, 3), tvSays(true, 0), tvSays(false, 0)]) {
        expect(s).toContain('耐心'); expect(s).toContain('一半')
        expect(tipIn(s, 'en'), s).not.toMatch(CJK); expect(tipIn(s, 'ja')).not.toBe(s)
      }
    })
    and('玩法說明的「客人」一頁有寫', () => { expect(GAME_GUIDE.find((p) => p.id === 'guests')!.lines.some((l) => l.head.zh === '看電視')).toBe(true) })
  })
})

// (item 1857, the owner's 「當客人、店員又或者是老闆一個人在看電視時，會根據電視內容做回覆。」)
feature('看電視的人說的話跟電視上播的對得上', () => {
  const at = (h: number, m = 0) => h * 60 + m
  /** (the clock's day of business day `b` at this minute: its small hours the next day's) */
  const dayAt = (b: number, minute: number) => (minute < 12 * 60 ? b + 1 : b)
  const NIGHT = Array.from({ length: 73 }, (_, i) => (at(16, 30) + i * 10) % 1440)
  const VOICES = [...new Set([...Object.values(TV_VOICE), 'staff', 'boss'])] as TvVoice[]

  scenario('天氣說天氣、新聞說那一則、球賽說比分', ({ then, and }) => {
    then('播天氣預報時，講的是預報的那種天氣', () => {
      for (let b = 1; b < 120; b++) {
        const day = dayAt(b, at(20)), sky = forecastOf(forecastFor(day, at(20)).day).sky
        expect(tvTopic(day, at(20)).keys[0]).toBe(`weather:${sky}`)
      }
    })
    and('播新聞時，講的是主播旁邊那一則標題', () => {
      for (let m = at(0, 20); m < at(4, 30); m++) {
        if (m % 60 < 20) continue
        const pic = headlineOn(9, m, 'zh').pic, k = tvTopic(9, m).keys[0]
        expect(k).toBe(pic === 'weather' ? `weather:${forecastOf(forecastFor(9, m).day).sky}` : pic === 'ballpark' ? k : `news:${pic}`)
        if (pic === 'ballpark') expect(['sports:won', 'sports:lost']).toContain(k)
      }
    })
    and('播球賽時，照比分講領先、落後、平手，比數是電視上的比數', () => {
      let told = 0
      for (let b = 1; b < 60; b++) for (const m of [at(18, 30), at(19, 40), at(21, 30)]) {
        const g = gameAt(b, m), home = ballGame(b).home === 'cur', us = home ? g.home : g.away, them = home ? g.away : g.home, t = tvTopic(b, m)
        if (us + them === 0) { expect(t.keys).toEqual(['baseball']); continue }
        told++
        expect(t.keys[0]).toBe(us > them ? 'baseball:lead' : us < them ? 'baseball:behind' : 'baseball:level')
        expect(t.by).toEqual({ us: `${us}`, them: `${them}` })
      }
      expect(told).toBeGreaterThan(20)
    })
  })

  scenario('照他是誰，語氣不一樣', ({ then, and }) => {
    then('每一種客人都有自己的說話方式', () => { for (const k of KINDS) expect(TV_VOICE[k.kind], k.kind).toBeTruthy() })
    and('一晚上不管播什麼，每種人都有話可說，數字都填進去了', () => {
      for (const b of [3, 9, 40, 200]) for (const m of NIGHT) for (const v of VOICES) for (const lang of ['zh', 'ja', 'en'] as const) {
        const line = tvLine(tvTopic(dayAt(b, m), m), v, lang, new Map(), 0, 0.3)
        expect(line, `${b} ${m} ${v}`).not.toBe('')
        expect(line).not.toMatch(/[{}]/)
      }
    })
    and('不良少年看晴天的天氣預報，多半用自己的口氣說', () => {
      const own = TV_LINES['weather:clear'].punk!.map((l) => l[0])
      let mine = 0
      for (let i = 0; i < 100; i++) if (own.includes(tvLine({ keys: ['weather:clear', 'weather'], by: { rain: '10' } }, 'punk', 'zh', new Map(), 0, i / 100))) mine++
      expect(mine).toBeGreaterThan(60)
    })
  })

  scenario<{ said: string[]; recent: Map<string, number> }>('同一句不連著出現，節目換了就換話題', ({ given, then, and }) => {
    given('一群人看著同一則晴天預報，一個接一個說', (w) => {
      w.recent = new Map(); w.said = []
      for (let i = 0; i < 12; i++) {
        const t = tvLine({ keys: ['weather:clear', 'weather'], by: { rain: '10' } }, 'student', 'zh', w.recent, 1000 + i, (i * 0.37) % 1)
        if (t) { w.said.push(t); w.recent.set(t, 1000 + i) }
      }
    })
    then('沒有一句重複，說完了就不說', (w) => { expect(w.said.length).toBeGreaterThan(2); expect(new Set(w.said).size).toBe(w.said.length) })
    and('換到球賽就說球賽', (w) => { expect(tvLine({ keys: ['baseball:lead', 'baseball'], by: { us: '3', them: '1' } }, 'uncle', 'zh', w.recent, 1012, 0)).toContain('3 比 1') })
  })

  scenario('加新節目只要加資料', ({ then, and }) => {
    then('電視上每一個節目，台詞表裡都有它的話（漏了這裡會擋下來）', () => {
      for (const b of [3, 9, 40]) for (let m = 0; m < 1440; m += 10) expect(tvTopic(b, m).keys.some((k) => !!TV_LINES[k]), `${b} ${m} ${tvTopic(b, m).keys}`).toBe(true)
    })
    and('有分集、分標題的節目，標題沒寫台詞就講整個節目的', () => {
      expect(tvLine({ keys: ['news:沒有這一則', 'news'], by: {} }, 'staff', 'zh', new Map(), 0, 0)).not.toBe('')
      expect(Object.keys(TV_TITLE).length).toBeGreaterThan(0)
    })
  })
})
