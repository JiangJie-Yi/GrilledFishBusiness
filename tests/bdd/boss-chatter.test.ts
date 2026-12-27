import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOSS_LINES, PRAYERS, nextBossLine, phoneLine, type BossNow, type BossSituation } from '@/data/bossLines'
import { bookSay } from '@/game/staff/bossBook'
import { CHARCOAL, SACK_STICKS } from '@/game/stock/supplies'
import { PACK } from '@/game/money/economy'
import { CLAPS, PRAY_HOLD, PRAY_S, morningPrayDue, prayBeat, prayHoldFor, prayerKind, prayerPick, praySFor } from '@/game/staff/bossPrayer'
import { OWNER_PACE, WORN_PACE, typedMs } from '@/game/world/speechPace'
import { LAST_ORDER, OPEN_DORM, OPEN_HOME } from '@/data/commuteLines'
import { CREW_BUSY, CREW_SELF, CREW_SELF_TIME } from '@/data/crewLines'
import { bossSituation, talkPart } from '@/game/staff/talkTime'

const at = (h: number, m = 0) => h * 60 + m

feature('老闆一直碎碎念，說的話跟著時間', () => {
  scenario('開店時照營業的時段念：開店、晚餐尖峰、晚上、深夜、最後點餐', ({ then, and }) => {
    then('17:00 開店、19:00 尖峰、22:30 晚上、01:00 深夜、02:10 最後點餐', () => {
      expect([at(17), at(19), at(22, 30), at(1), at(2, 10)].map((m) => bossSituation(m, true))).toEqual(['openEarly', 'openPeak', 'openNight', 'openLate', 'openLast'])
    })
    and('分界：16:30 開店、18:30 尖峰、21:30 晚上、00:00 深夜、01:30 最後點餐（第 2008 項：02:30 打烊）', () => {
      expect([at(16, 30), at(18, 29), at(18, 30), at(21, 29), at(21, 30), at(23, 59), at(0), at(1, 29), at(1, 30)].map((m) => bossSituation(m, true)))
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

  scenario('冷灶、網上空的時候，不說燒炭、網上的串、炭火的聲音', ({ given, then, and }) => {
    given('下午備料時段，炭沒生、網上什麼都沒有', (w) => { w.said = said('closedPrep', { lit: false, food: false }) })
    then('不說「炭要先燒透」「網上的這串，烤得怎麼樣了」「炭火的聲音真好聽」', (w) => {
      for (const z of ['炭要先燒透，急不得……', '網上的這串，烤得怎麼樣了……', '炭火的聲音真好聽。']) expect((w.said as Set<string>).has(z)).toBe(false)
    })
    and('炭生了、網上有東西，「網上的這串，烤得怎麼樣了」才說得出口', () => {
      expect(said('closedPrep', { lit: true, food: true }).has('網上的這串，烤得怎麼樣了……')).toBe(true)
      expect(said('closedPrep', { lit: true, food: false }).has('網上的這串，烤得怎麼樣了……')).toBe(false)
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

  scenario('魚燈亮著時不說「魚燈還沒點」；熄著時不說「魚燈還亮著」', ({ then }) => {
    then('看門口那條線路的開關', () => {
      expect(said('closedEvening', { lanterns: true }).has('門口的魚燈還沒點……')).toBe(false)
      expect(said('closedEvening', { unlit: true }).has('門口的魚燈還沒點……')).toBe(true)
      expect(said('closedLate', { unlit: true }).has('門口的魚燈還亮著。')).toBe(false)
      expect(said('closedLate', { lanterns: true }).has('門口的魚燈還亮著。')).toBe(true)
    })
  })

  scenario('說門口的燈還沒點、還亮著、已經熄了，都點名門口的魚燈：傍晚老闆親手點的石燈籠不會被當成那幾盞（店主說的：「但燈籠已經點著了」；第 1580 項：紅燈籠拿掉後門口那條線路是魚燈）', ({ given, then, and }) => {
    given('老闆念的話與打烊時說的話裡，講門口的燈沒點、還亮著、熄了的句子', (w) => {
      const closing = LAST_ORDER.zh.map((zh, i) => ({ zh, ja: LAST_ORDER.ja[i], en: LAST_ORDER.en[i] }))
      w.lines = [...Object.values(BOSS_LINES).flat(), ...closing].filter((l) => /燈籠|魚燈/.test(l.zh) && /還沒點|還亮著|記得關|收了|熄了/.test(l.zh))
    })
    then('有三句：傍晚該開沒開時的「還沒點」、太晚時的「還亮著」、打烊時的「已經熄了」', (w) => {
      expect((w.lines as unknown[]).length).toBe(3)
    })
    and('中文說「門口的魚燈」、日文說「表の魚の提灯」、英文說 the fish lantern out front（第 1621 項起只有一盞）；沒有一句叫它石燈籠', (w) => {
      for (const l of w.lines as { zh: string; ja: string; en: string }[]) {
        expect(l.zh).toContain('門口的魚燈')
        expect(l.ja).toContain('表の魚の提灯')
        expect(l.en).toMatch(/fish lantern out front/)
        expect(l.zh + l.ja + l.en).not.toMatch(/石燈籠|石灯籠|stone/i)
      }
    })
  })

  scenario('講到門外、天氣、昨晚與店裡人多人少的話，只在真的那樣時說（第 1516 項，店主說的：「老闆說的話要能對的上」：門口沒人卻說有人在看菜單）', ({ given, then, and }) => {
    given('他會說的每一句（十個時段）', (w) => { w.all = Object.values(BOSS_LINES).flat() })
    then('沒有一句說門口有人在看菜單、門口有計程車在等、麻雀正在叫（遊戲裡沒有這些人與聲音）', (w) => {
      for (const l of w.all as { zh: string; ja: string; en: string }[]) {
        expect(l.zh).not.toMatch(/有人在看菜單|計程車在門口|麻雀開始叫/)
        expect(l.en).not.toMatch(/reading the menu|taxi's waiting|sparrows are/i)
      }
    })
    and('該開沒開的傍晚：菜單看板上有菜才說「門口的菜單都寫好了」，菜單空著（看板寫「菜單準備中」）就不說', () => {
      expect(said('closedEvening', { menu: true }).has('門口的菜單都寫好了，就差開門。')).toBe(true)
      expect(said('closedEvening', {}).has('門口的菜單都寫好了，就差開門。')).toBe(false)
    })
    and('下著雨（聽得到雨聲）不說「外面好安靜啊」「早上的空氣真舒服」，雨停了才說', () => {
      expect(said('closedLate', {}).has('外面好安靜啊。')).toBe(false)
      expect(said('closedLate', { dry: true }).has('外面好安靜啊。')).toBe(true)
      expect(said('closedMorning', {}).has('早上的空氣真舒服。')).toBe(false)
      expect(said('closedMorning', { dry: true }).has('早上的空氣真舒服。')).toBe(true)
    })
    and('昨晚有開店但沒有客人進來，收店後不說「今天那位客人笑得真開心」', () => {
      expect(said('closedDawn', { worked: true }).has('今天那位客人笑得真開心。')).toBe(false)
      expect(said('closedDawn', { worked: true, served: true }).has('今天那位客人笑得真開心。')).toBe(true)
    })
    and('今晚的菜單上沒有烤飯糰，不說「烤飯糰最受歡迎」', () => {
      expect(said('openNight', { guests: true }).has('這個時間，烤飯糰最受歡迎。')).toBe(false)
      expect(said('openNight', { guests: true, riceBalls: true }).has('這個時間，烤飯糰最受歡迎。')).toBe(true)
    })
    and('只有一位客人：不說「熱鬧起來囉」、不說「吧台的客人聊得真開心」；三位以上才說熱鬧，兩位以上才說聊得開心', () => {
      expect(said('openPeak', { guests: true, food: true }).has('熱鬧起來囉～')).toBe(false)
      expect(said('openPeak', { guests: true, company: true, busy: true }).has('熱鬧起來囉～')).toBe(true)
      expect(said('openNight', { guests: true }).has('吧台的客人聊得真開心。')).toBe(false)
      expect(said('openNight', { guests: true, company: true }).has('吧台的客人聊得真開心。')).toBe(true)
    })
    and('最後點餐時店裡沒有員工，不說「今天辛苦大家了」', () => {
      expect(said('openLast', { guests: true }).has('今天辛苦大家了。')).toBe(false)
      expect(said('openLast', { guests: true, crew: true, crews: true }).has('今天辛苦大家了。')).toBe(true)
      // (第 1983 項：只有一位員工在時，不說「大家」)
      expect([...said('openLast', { guests: true, crew: true })].filter((l) => l.includes('大家'))).toEqual([])
    })
  })

  scenario('看進貨簿說的魚和炭就是庫存的數量；鯖魚推薦、秋刀魚季節、昨天的營業額只在真的那樣時說（第 1516 項：原本不管庫存都說「竹莢魚還有三尾」「備長炭還剩兩箱」「米快沒了」）', ({ given, when, then, and }) => {
    const said = (now: BossNow, stock: Record<string, number>, menu: string[]) => {
      const out = new Set<string>()
      for (let i = 0; i < 400; i++) out.add(bookSay((i + 0.5) / 400, now, stock, menu).zh)
      return [...out]
    }
    let lines: string[] = []
    given('竹筴魚在菜單上、庫存 3 尾，備長炭兩袋又 10 根', () => { lines = said({}, { Aji: 3, [CHARCOAL]: 2 * SACK_STICKS + 10 }, ['Aji']) })
    then('數竹筴魚時說只剩三尾、明天多叫', () => {
      const f = lines.filter((l) => l.includes('竹筴魚'))
      expect(f.length).toBeGreaterThan(0)
      for (const l of f) expect(l).toBe('竹筴魚只剩三尾了，明天多叫一些。')
    })
    and('數炭時說兩袋多', () => { expect(lines.filter((l) => l.includes('備長炭'))).toEqual(['備長炭還剩兩袋多，記一下。']) })
    and('不再說固定的數字與「米快沒了」', () => { for (const l of lines) expect(l).not.toMatch(/竹莢魚還有三尾|還剩兩箱|米快沒了/) })
    when('竹筴魚賣完、炭也用完', () => { lines = said({}, { Aji: 0, [CHARCOAL]: 0 }, ['Aji']) })
    then('說竹筴魚一尾都不剩、炭用完了', () => {
      expect(lines).toContain('竹筴魚一尾都不剩了，得叫貨了。')
      expect(lines).toContain('備長炭用完了，今天一定要叫。')
    })
    and('魚夠多時說今天應該夠', () => { expect(said({}, { Aji: 24 }, ['Aji'])).toContain('竹筴魚還有二十四尾……今天應該夠。') })
    and('菜單上沒有魚、庫存也沒有魚時不數魚', () => { for (const l of said({}, { [CHARCOAL]: SACK_STICKS }, [])) expect(l).not.toMatch(/尾/) })
    and('鯖魚的推薦只在菜單上有鯖魚時說、秋刀魚的季節只在季節裡說、昨天的營業額只在昨天有賺、帳上也不是赤字時說（第 1614 項：以前有客人的隔天就說）', () => {
      for (const l of said({}, { [CHARCOAL]: SACK_STICKS }, [])) expect(l).not.toMatch(/鯖魚|秋刀魚|營業額/)
      for (const l of said({ soldLast: true }, { [CHARCOAL]: SACK_STICKS }, [])) expect(l).not.toMatch(/營業額/)
      const all = said({ mackerelOn: true, sauryTime: true, madeLast: true, black: true }, { [CHARCOAL]: SACK_STICKS }, [])
      for (const w of ['鹽烤鯖魚', '秋刀魚的季節', '營業額']) expect(all.some((l) => l.includes(w))).toBe(true)
    })
  })

  scenario('看進貨簿說的米就是倉庫的公斤數：米袋空了不說「米還有好幾袋」（第 1656 項：電鍋說米袋沒米了，老闆卻說米還有好幾袋，這個月夠了；第 2021 項起一袋有 2、5、10 公斤，改說公斤）', ({ given, when, then }) => {
    const rice = (n: number) => {
      const out = new Set<string>()
      for (let i = 0; i < 400; i++) out.add(bookSay((i + 0.5) / 400, {}, { Onigiri: n, [CHARCOAL]: SACK_STICKS }, []).zh)
      return [...out].filter((l) => l.includes('米'))
    }
    let lines: string[] = []
    given('倉庫裡一粒米都沒有', () => { lines = rice(0) })
    then('說米桶空了、得先叫米（第 1952 項起米存在桶裡），不說還有好幾袋', () => { expect(lines).toEqual(['米桶空了，今天得先叫米。']) })
    when('米剩半公斤', () => { lines = rice(6) })
    then('說剩不到一公斤了', () => { expect(lines).toEqual(['米剩不到一公斤了，記得叫。']) })
    when('5 公斤的米剩半袋', () => { lines = rice(PACK.Onigiri / 2) })
    then('說只剩兩公斤多', () => { expect(lines).toEqual(['米只剩兩公斤多，記得叫。']) })
    when('米一袋多', () => { lines = rice(PACK.Onigiri + 10) })
    then('說還剩五公斤多', () => { expect(lines).toEqual(['米還剩五公斤多，記一下。']) })
    when('米剛好兩袋', () => { lines = rice(2 * PACK.Onigiri) })
    then('說還剩十公斤', () => { expect(lines).toEqual(['米還剩十公斤，記一下。']) })
    when('米還有四袋', () => { lines = rice(4 * PACK.Onigiri) })
    then('這時才說這幾天夠了，也不說「這個月夠了」', () => { expect(lines).toEqual(['米還有二十公斤，這幾天夠了。']) })
  })
  scenario('手機上看到明天下雨，只在明天真的是雨天時說；放晴也一樣；有客人來過才有人稱讚烤魚（第 1516 項）', ({ then, and }) => {
    const said = (now: BossNow) => [...new Set(Array.from({ length: 300 }, (_, i) => phoneLine((i + 0.5) / 300, now).zh))]
    then('明天不是雨天也不是晴天時，不說明天的天氣', () => { for (const l of said({})) expect(l).not.toMatch(/明天/) })
    and('明天下雨才說會下雨，放晴才說好天氣', () => {
      const rain = said({ rainTomorrow: true }), fine = said({ fineTomorrow: true })
      expect(rain).toContain('明天會下雨啊……')
      expect(rain.some((l) => l.includes('好天氣'))).toBe(false)
      expect(fine).toContain('明天是好天氣呢。')
      expect(fine.some((l) => l.includes('下雨'))).toBe(false)
    })
    and('沒有客人來過時，不說有客人稱讚', () => {
      expect(said({}).some((l) => l.includes('有客人說'))).toBe(false)
      expect(said({ soldLast: true })).toContain('有客人說我們的烤魚好吃耶！')
    })
  })

  scenario('看手機、看進貨簿說的話，不會連著兩次一樣（第 1516 項：瀏覽器裡四分鐘內看手機說了兩次「今天漁港的香魚很便宜」）', ({ then, and }) => {
    const stock = { Aji: 3, [CHARCOAL]: 2 * SACK_STICKS }
    then('看手機時，上一句說過的這一句不會再說', () => {
      for (let i = 0; i < 200; i++) {
        const r = (i + 0.5) / 200, last = phoneLine(r, { rainTomorrow: true }).zh
        for (let j = 0; j < 50; j++) expect(phoneLine((j + 0.5) / 50, { rainTomorrow: true }, last).zh).not.toBe(last)
      }
    })
    and('看進貨簿時也一樣', () => {
      for (let i = 0; i < 200; i++) {
        const r = (i + 0.5) / 200, last = bookSay(r, {}, stock, ['Aji']).zh
        for (let j = 0; j < 50; j++) expect(bookSay((j + 0.5) / 50, {}, stock, ['Aji'], last).zh).not.toBe(last)
      }
    })
  })

  scenario('每個時段都留著不看情況也能說的話，他不會因為情況不合就整天不說話', ({ then }) => {
    then('十個時段，各至少 3 句不需要任何條件', () => {
      for (const ls of Object.values(BOSS_LINES)) expect(ls.filter((l) => !l.when).length).toBeGreaterThanOrEqual(3)
    })
  })
})

feature('拜拜時對惠比壽說的話（店主說的：「他說這句時，可以安排在早上拜拜時後」「老闆會說神明保佑之類的話語，看能不能讓文字內涵再豐富點，神明是帶來豐收的惠比壽七福神。」）', () => {
  const all = [...PRAYERS.morning, ...PRAYERS.night, ...PRAYERS.quiet, ...PRAYERS.lean]
  scenario('祈禱的話不是上午隨口念的，是到神棚前拍完手時說的；店主排的那句還在，改成對惠比壽說', ({ then }) => {
    then('碎碎念裡沒有祈禱的話；早上那組的第一句就是生意興隆那句，中日英都有', () => {
      for (const ls of Object.values(BOSS_LINES)) for (const l of ls) expect(l.zh).not.toMatch(/神明保佑|惠比壽/)
      expect(PRAYERS.morning[0].zh).toBe('惠比壽大神保佑，今天也生意興隆。')
      expect(PRAYERS.morning[0].ja).toBeTruthy(); expect(PRAYERS.morning[0].en).toBeTruthy()
    })
  })

  scenario('每一句都是對惠比壽（七福神）說的，不再只說籠統的「神明」', ({ then, and }) => {
    then('早上祈求、晚上道謝、沒客人的晚上求明天、虧錢的晚上（第 1614 項）謝平安求明天，四組各有好幾句', () => {
      expect(PRAYERS.morning.length).toBeGreaterThanOrEqual(8)
      expect(PRAYERS.night.length).toBeGreaterThanOrEqual(8)
      expect(PRAYERS.quiet.length).toBeGreaterThanOrEqual(3)
      expect(PRAYERS.lean.length).toBeGreaterThanOrEqual(3)
    })
    and('每句中日英都點名惠比壽或七福神', () => {
      for (const l of all) {
        expect(l.zh).toMatch(/惠比壽|七福神/); expect(l.ja).toMatch(/恵比寿|七福神/); expect(l.en).toMatch(/Ebisu|lucky gods/)
      }
    })
    and('沒有一句重複，也沒有「神明」兩個字', () => {
      expect(new Set(all.map((l) => l.zh)).size).toBe(all.length)
      for (const l of all) expect(l.zh).not.toContain('神明')
    })
  })

  scenario('換著說：不會連兩次說同一句，其他每一句都輪得到', ({ then }) => {
    then('上次說的那句這次抽不到；其他每一句都抽得到', () => {
      for (const n of [PRAYERS.morning.length, PRAYERS.night.length, PRAYERS.quiet.length, PRAYERS.lean.length]) {
        for (let last = -1; last < n; last++) {
          const got = new Set<number>()
          for (let k = 0; k < 400; k++) got.add(prayerPick(n, k / 400, last))
          if (last >= 0) expect(got.has(last)).toBe(false)
          expect(got.size).toBe(last >= 0 ? n - 1 : n)
        }
      }
    })
  })

  scenario('看今天說哪一組：早上祈求；晚上開了店、有客人進來就道謝；沒客人或沒開店，求明天', ({ then, and }) => {
    then('早上一律祈求', () => {
      expect(prayerKind(true, true, true)).toBe('morning'); expect(prayerKind(true, false, false)).toBe('morning')
    })
    and('晚上：開了店又有客人就道謝，否則求明天', () => {
      expect(prayerKind(false, true, true)).toBe('night')
      expect(prayerKind(false, true, false)).toBe('quiet'); expect(prayerKind(false, false, true)).toBe('quiet'); expect(prayerKind(false, false, false)).toBe('quiet')
    })
    and('有客人卻虧錢的晚上（第 1614 項）：謝平安、求明天生意好轉，不說今天生意託您的福；早上照舊祈求', () => {
      expect(prayerKind(false, true, true, true)).toBe('lean')
      expect(prayerKind(false, true, false, true)).toBe('quiet')
      expect(prayerKind(true, true, true, true)).toBe('morning')
      for (const l of PRAYERS.lean) { expect(l.zh).not.toMatch(/託您的福|興隆|繁盛/); expect(l.ja).not.toMatch(/繁盛/) }
    })
  })

  scenario('合掌到話說完才放下（第 1295 項定的：祈禱的話整句在合掌時說完）', ({ then, and }) => {
    then('話越長，合掌越久；最短仍是原本的 3.4 秒', () => {
      expect(prayHoldFor(1000)).toBe(PRAY_HOLD)
      expect(prayHoldFor(6000)).toBeCloseTo(6.3, 5)
    })
    and('每一句、每種語言，用老闆累了的語速說，最後一個字出來時他還合著掌', () => {
      const pace = OWNER_PACE * WORN_PACE
      for (const l of all) for (const text of [l.zh, l.ja, l.en]) {
        const ms = typedMs(text, pace), hold = prayHoldFor(ms), t = CLAPS[1] + ms / 1000
        expect(prayBeat(t, undefined, hold).praying).toBe(true)
        expect(prayBeat(t, undefined, hold).join).toBeGreaterThan(0.99)
      }
    })
    and('最後一拜跟著往後，整段拜拜也跟著加長；原本的長度不變', () => {
      expect(praySFor(PRAY_HOLD)).toBeCloseTo(PRAY_S, 5)
      expect(praySFor(6)).toBeCloseTo(PRAY_S + (6 - PRAY_HOLD), 5)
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
