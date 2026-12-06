import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOSS_LINES, MORNING_PRAYER, nextBossLine, type BossNow, type BossSituation } from '@/data/bossLines'
import { morningPrayDue } from '@/game/staff/bossPrayer'
import { OPEN_DORM, OPEN_HOME } from '@/data/commuteLines'
import { CREW_BUSY, CREW_SELF, CREW_SELF_TIME } from '@/data/crewLines'
import { bossSituation, talkPart } from '@/game/staff/talkTime'

const at = (h: number, m = 0) => h * 60 + m

feature('老闆一直碎碎念，說的話跟著時間', () => {
  scenario('開店時照營業的時段念：開店、晚餐尖峰、晚上、深夜、最後點餐', ({ then, and }) => {
    then('17:00 開店、19:00 尖峰、22:30 晚上、01:00 深夜、04:10 最後點餐', () => {
      expect([at(17), at(19), at(22, 30), at(1), at(4, 10)].map((m) => bossSituation(m, true))).toEqual(['openEarly', 'openPeak', 'openNight', 'openLate', 'openLast'])
    })
    and('分界：16:30 開店、18:30 尖峰、21:30 晚上、00:00 深夜、04:00 最後點餐', () => {
      expect([at(16, 30), at(18, 29), at(18, 30), at(21, 29), at(21, 30), at(23, 59), at(0), at(3, 59), at(4)].map((m) => bossSituation(m, true)))
        .toEqual(['openEarly', 'openEarly', 'openPeak', 'openPeak', 'openNight', 'openNight', 'openLate', 'openLate', 'openLast'])
    })
  })

  scenario('沒開店時照一天的時段念：收店後、上午、下午備料、該開沒開、太晚了', ({ then }) => {
    then('05:00 收店後、09:00 上午、15:00 備料、19:00 還沒開、01:00 太晚了', () => {
      expect([at(5), at(9), at(15), at(19), at(1)].map((m) => bossSituation(m, false))).toEqual(['closedDawn', 'closedMorning', 'closedPrep', 'closedEvening', 'closedLate'])
    })
  })

  scenario('時段跟台詞對得上（店主說的：「老闆的話要能對得上時間」）', ({ then, and }) => {
    const zh = (s: BossSituation) => BOSS_LINES[s].map((l) => l.zh).join('')
    const en = (s: BossSituation) => BOSS_LINES[s].map((l) => l.en).join(' ')
    then('營業中（16:30 起）沒有午餐、早安、早上', () => {
      for (const s of ['openEarly', 'openPeak', 'openNight', 'openLate', 'openLast'] as const) {
        expect(zh(s)).not.toMatch(/午餐|早安|早上|中午/)
        expect(en(s)).not.toMatch(/lunch|morning/i)
      }
    })
    and('最後一條魚、快打烊只在最後點餐；夜深只在深夜', () => {
      for (const s of Object.keys(BOSS_LINES) as BossSituation[]) {
        if (s !== 'openLast') expect(zh(s)).not.toMatch(/最後一條魚|就打烊了/)
        if (s !== 'openLate') expect(zh(s)).not.toContain('夜深了')
      }
    })
    and('自言自語裡不喊歡迎光臨、謝謝光臨（那是客人進出時店裡一起喊的）', () => {
      for (const ls of Object.values(BOSS_LINES)) for (const l of ls) expect(l.zh).not.toMatch(/歡迎光臨|歡迎～|裡面請|謝謝光臨/)
    })
    and('開店時的招呼（16:30 以後）不說早安', () => {
      for (const p of [OPEN_DORM, OPEN_HOME]) { expect(p.zh.join('')).not.toMatch(/早安|老闆早/); expect(p.en.join(' ')).not.toMatch(/morning/i) }
    })
  })

  scenario('十個時段各不相同，每個都有夠多的話可以念', ({ then, and }) => {
    then('彼此沒有重複的句子', () => {
      const flat = Object.values(BOSS_LINES).flat().map((l) => l.zh)
      expect(Object.keys(BOSS_LINES).length).toBe(10)
      expect(new Set(flat).size).toBe(flat.length)
    })
    and('每種至少 8 句，中日英都有', () => {
      for (const ls of Object.values(BOSS_LINES)) {
        expect(ls.length).toBeGreaterThanOrEqual(8)
        for (const l of ls) { expect(l.zh).toBeTruthy(); expect(l.ja).toBeTruthy(); expect(l.en).toBeTruthy() }
      }
    })
  })

  scenario('不會連續講同一句', ({ given, when, then }) => {
    given('收店後，剛講完第 3 句', (w) => { w.s = bossSituation(at(5), false); w.last = 3 })
    when('隨機挑下一句很多次', (w) => { w.next = Array.from({ length: 200 }, (_, i) => nextBossLine(w.s, w.last, i / 200)) })
    then('從來不是第 3 句，而且其他每一句都有機會', (w) => {
      expect(w.next).not.toContain(3)
      expect(new Set(w.next).size).toBe(BOSS_LINES[w.s as BossSituation].length - 1)
    })
  })
})

feature('老闆說的話跟他當下的情況對得上（店主說的：「然後老闆有時會講一些話跟自己做的事情不符的狀況。」）', () => {
  // (each line he could say in a situation as things are, picked many times over)
  const said = (s: BossSituation, now: BossNow) => new Set(Array.from({ length: 400 }, (_, i) => nextBossLine(s, null, i / 400, now))
    .filter((i) => i >= 0).map((i) => BOSS_LINES[s][i].zh))

  scenario('冷灶、網上空的時候，不說燒炭、試烤、熬醬', ({ given, then, and }) => {
    given('下午備料時段，炭沒生、網上什麼都沒有', (w) => { w.said = said('closedPrep', { lit: false, food: false }) })
    then('不說「炭要先燒透」「先試烤一串看看」「醬汁再熬一下」', (w) => {
      for (const z of ['炭要先燒透，急不得……', '嗯～先試烤一串看看。', '醬汁再熬一下。']) expect((w.said as Set<string>).has(z)).toBe(false)
    })
    and('炭生了、網上有東西，「先試烤一串看看」才說得出口', () => {
      expect(said('closedPrep', { lit: true, food: true }).has('嗯～先試烤一串看看。')).toBe(true)
      expect(said('closedPrep', { lit: true, food: false }).has('嗯～先試烤一串看看。')).toBe(false)
    })
  })

  scenario('開了店卻沒客人：不催出菜、不說熱鬧；說店裡空空的', ({ given, then, and }) => {
    given('晚餐尖峰時段，吧台一個客人都沒有', (w) => { w.said = said('openPeak', { lit: true, empty: true }) })
    then('不說「要快、要快」「客人等太久」「熱鬧起來囉」「盤子夠不夠」', (w) => {
      for (const z of ['晚餐時間，要快、要快！', '客人等太久會生氣喔。', '熱鬧起來囉～', '盤子夠不夠啊？']) expect((w.said as Set<string>).has(z)).toBe(false)
    })
    and('會說「尖峰時間，店裡卻空空的……」；客人坐滿時就不說這句', (w) => {
      expect((w.said as Set<string>).has('尖峰時間，店裡卻空空的……')).toBe(true)
      expect(said('openPeak', { lit: true, guests: true }).has('尖峰時間，店裡卻空空的……')).toBe(false)
    })
  })

  scenario('燈籠點著時不說「燈籠還沒點」；熄著時不說「燈籠記得關」', ({ then }) => {
    then('看門口燈籠的開關', () => {
      expect(said('closedEvening', { lanterns: true }).has('燈籠還沒點……')).toBe(false)
      expect(said('closedEvening', { unlit: true }).has('燈籠還沒點……')).toBe(true)
      expect(said('closedLate', { unlit: true }).has('燈籠記得關。')).toBe(false)
    })
  })

  scenario('每個時段都留著不看情況也能說的話，他不會因為情況不合就整天不說話', ({ then }) => {
    then('十個時段，各至少 3 句不需要任何條件', () => {
      for (const ls of Object.values(BOSS_LINES)) expect(ls.filter((l) => !l.when).length).toBeGreaterThanOrEqual(3)
    })
  })
})

feature('「神明保佑，今天生意興隆。」在早上拜拜時說（店主說的：「他說這句時，可以安排在早上拜拜時後」）', () => {
  scenario('這句不再是上午隨口念的話，是早上到神棚前拜拜、拍完手時說的', ({ then }) => {
    then('碎碎念裡沒有這句；早上拜拜的那句就是它，中日英都有', () => {
      for (const ls of Object.values(BOSS_LINES)) for (const l of ls) expect(l.zh).not.toContain('神明保佑，今天生意興隆')
      expect(MORNING_PRAYER.zh).toBe('神明保佑，今天生意興隆。')
      expect(MORNING_PRAYER.ja).toBeTruthy(); expect(MORNING_PRAYER.en).toBeTruthy()
    })
  })

  scenario('早上 08:00 到中午 12:00 之間去拜，一天一次', ({ then, and }) => {
    then('08:00 起、12:00 前，今天還沒拜：該去了', () => {
      expect(morningPrayDue(3, at(8), 2)).toBe(true)
      expect(morningPrayDue(3, at(11, 59), 2)).toBe(true)
    })
    and('天還沒亮（07:59）或已經過午（12:00）不去；今天拜過了不再去', () => {
      expect(morningPrayDue(3, at(7, 59), 2)).toBe(false)
      expect(morningPrayDue(3, at(12), 2)).toBe(false)
      expect(morningPrayDue(3, at(9), 3)).toBe(false)
    })
  })
})

feature('員工也會說話（店主說的：「員工都沒說話很怪」）', () => {
  scenario('忙的時候互相喊話、平常各說各的工作、跟著時段說', ({ then, and }) => {
    then('忙的時候三種喊話（外場問廚房、廚房叫外場、廚師之間）都有一問一答', () => {
      for (const k of ['ask', 'call', 'kitchen'] as const) for (const lang of ['zh', 'ja', 'en'] as const) {
        expect(CREW_BUSY[k][lang].length).toBeGreaterThanOrEqual(4)
        for (const [a, b] of CREW_BUSY[k][lang]) { expect(a).toBeTruthy(); expect(b).toBeTruthy() }
      }
    })
    and('五種職位各有自己的話，中日英句數一樣', () => {
      for (const r of ['chef', 'sous', 'server', 'cashier', 'stock'] as const) {
        expect(CREW_SELF[r].zh.length).toBeGreaterThanOrEqual(3)
        expect(CREW_SELF[r].ja.length).toBe(CREW_SELF[r].zh.length)
        expect(CREW_SELF[r].en.length).toBe(CREW_SELF[r].zh.length)
      }
    })
    and('時段的話照營業時段挑：19:00 是尖峰、01:00 是深夜，深夜的話說睏不說尖峰', () => {
      expect(talkPart(at(19))).toBe('peak')
      expect(talkPart(at(1))).toBe('late')
      expect(CREW_SELF_TIME.late.zh.join('')).not.toContain('尖峰')
      expect(CREW_SELF_TIME.peak.zh.join('')).not.toMatch(/睏|深夜/)
    })
  })
})
