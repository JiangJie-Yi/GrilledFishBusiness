import { expect } from 'vitest'
import { echoOf } from '@/data/lines'
import { CREW_ECHO } from '@/data/crewLines'
import { feature, scenario } from './bdd'
import {
  CJK_PER_S, ECHO_BEAT, GUEST_SAYING, GUEST_VOICE, LATIN_PER_S, OWNER_PACE, PAUSE, READ_MS, START_MS, VOICES, WORN_PACE, crewBreath, crewPace, crewWord, echoAfter,
  guestBreath, guestDone, guestPace, guestSays, holdFor, setVoices, staffVoice, typeTimes, typedMs, type Speaker,
} from '@/game/world/speechPace'
import { STAFF_TIRED } from '@/game/world/shopState'
import { faceNow, newFaceLife } from '@/game/staff/faceLife'
import { KINDS, kindOf, type GuestKind } from '@/data/guests'

feature('話一個字一個字說出來，快慢照說話速度（第 1088 項）', () => {
  scenario('中文一個字約一個音節，逗號、句號停一下', ({ given, then, and }) => {
    let t: ReturnType<typeof typeTimes>
    given('「燒烤串泡一下，明天再刷。」照平常的速度說', () => { t = typeTimes('燒烤串泡一下，明天再刷。') })
    then('第一個字在泡泡冒出來之後一下就出來，之後每個字隔一個音節', () => {
      expect(t.at[0]).toBe(START_MS)
      expect(t.at[1] - t.at[0]).toBeCloseTo(1000 / CJK_PER_S, -1)
    })
    and('逗號不唸，只在它之後停一下才說下一個字', () => {
      const comma = 6
      expect(t.at[comma] - t.at[comma - 1]).toBeCloseTo(1000 / CJK_PER_S, -1)
      expect(t.at[comma + 1] - t.at[comma]).toBeCloseTo(PAUSE['，'], -1)
    })
    and('最後的句號在說完的那一刻出來，後面不再停', () => {
      expect(t.end).toBe(t.at[t.at.length - 1])
    })
  })

  scenario('英文字母比中文字快，每個字元都有自己的時間', ({ given, then }) => {
    let zh: number, en: number
    given('一句中文和一句一樣長的英文', () => { zh = typedMs('歡迎光臨歡迎光臨'); en = typedMs('Welcome!') })
    then('英文說得比較快', () => {
      expect(en).toBeLessThan(zh)
      // (seven letters said; the ! isn't, and it's the last)
      expect(en - START_MS).toBeCloseTo(7 * 1000 / LATIN_PER_S, -1)
    })
  })

  scenario('說得慢的人整句拉長，說得快的人縮短', ({ given, then }) => {
    const line = '欸欸，放不下去啦。'
    given('同一句，老闆的速度和累了的速度', () => {})
    then('速度越慢，每個字越晚出來', () => {
      expect(typedMs(line, OWNER_PACE)).toBeGreaterThan(typedMs(line))
      expect(typedMs(line, OWNER_PACE * WORN_PACE)).toBeGreaterThan(typedMs(line, OWNER_PACE))
      expect(typedMs(line, 1.2)).toBeLessThan(typedMs(line))
    })
  })

  scenario('一句話留在頭上，至少到說完再讓人看一下', ({ given, then, and }) => {
    const long = '今天的魚真新鮮，烤得剛剛好，外皮酥脆、裡面多汁，下次還要再來！'
    given('原本只給 2.4 秒的一句長話', () => {})
    then('留到說完再加讀一下的時間', () => { expect(holdFor(long, 2400)).toBe(typedMs(long) + READ_MS) })
    and('短短一句還是照原本給的時間', () => { expect(holdFor('好！', 2400)).toBe(2400) })
  })

  scenario('店員的話記下開始說、說完和收起來的時間', ({ given, when, then, and }) => {
    let w: ReturnType<typeof crewWord>
    given('一位累了的店員', () => { STAFF_TIRED.add('bdd-1088') })
    when('他在第 1000 毫秒說「好的，馬上來！」，原本給 2400 毫秒', () => { w = crewWord(1, 'bdd-1088', '好的，馬上來！', 2400, 1000) })
    then('照累了的速度說，說完的時間在開始之後', () => {
      expect(w.pace).toBeCloseTo(WORN_PACE)
      expect(w.at).toBe(1000)
      expect(w.out).toBe(1000 + typedMs('好的，馬上來！', WORN_PACE))
    })
    and('收起來的時間不早於說完再讀一下', () => {
      expect(w.until).toBe(Math.max(1000 + 2400, w.out + READ_MS))
      STAFF_TIRED.delete('bdd-1088')
    })
  })

})

feature('每個人說話的快慢照年齡與性格（第 1099 項）', () => {
  // (the first `n` customer numbers of a kind)
  const idsOf = (k: GuestKind, n = 20) => {
    const out: number[] = []
    for (let id = 1; out.length < n && id < 200000; id++) if (kindOf(id).kind === k) out.push(id)
    return out
  }
  const said = (id: number, text: string) => typedMs(text, guestPace(id), guestBreath(id))
  // (the stop after the comma of 「好吃，再來一串。」: from the comma's coming out to the next character's)
  const commaStop = (pace: number, breath: number) => { const { at } = typeTimes('好吃，再來一串。', pace, breath); return at[3] - at[2] }
  const avg = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length
  const line = '那隻招財貓一直在招手，好可愛。'

  scenario('年輕人說得快，長輩說得慢', ({ given, then, and }) => {
    let young: number[], old: number[]
    given('不良少年、女高中生、男高中生、澀谷辣妹各二十位，老爺爺、老奶奶各二十位', () => {
      young = [...idsOf('delinquent'), ...idsOf('schoolgirl'), ...idsOf('schoolboy'), ...idsOf('gyaru')]
      old = [...idsOf('grandpa'), ...idsOf('grandma')]
    })
    then('同一句話，說得最慢的年輕人也比說得最快的長輩先說完', () => {
      expect(Math.max(...young.map((id) => said(id, line)))).toBeLessThan(Math.min(...old.map((id) => said(id, line))))
    })
    and('年輕人一秒說的字差不多是長輩的兩倍', () => {
      expect(avg(young.map(guestPace)) / avg(old.map(guestPace))).toBeGreaterThan(1.8)
    })
  })

  scenario('長輩說到逗號停得久，不良少年幾乎不停', ({ given, then, and }) => {
    let grandpa: number, delinquent: number
    given('一位老爺爺和一位不良少年', () => { grandpa = idsOf('grandpa', 1)[0]; delinquent = idsOf('delinquent', 1)[0] })
    then('老爺爺逗號後停的時間是一般人的兩倍左右', () => {
      expect(commaStop(guestPace(grandpa), guestBreath(grandpa))).toBeGreaterThan(1.8 * PAUSE['，'])
    })
    and('不良少年停不到一般人的一半', () => {
      expect(commaStop(guestPace(delinquent), guestBreath(delinquent))).toBeLessThan(0.5 * PAUSE['，'])
    })
  })

  scenario('年紀差不多，性格不同說話也不同', ({ then, and }) => {
    const stopOf = (k: GuestKind) => avg(idsOf(k).map((id) => commaStop(guestPace(id), guestBreath(id))))
    then('外國觀光客（在找字）逗號後停的時間是上班族（俐落）的兩倍以上', () => {
      expect(stopOf('foreignTourist')).toBeGreaterThan(2 * stopOf('salaryman'))
    })
    and('不良少年（衝）比同年紀、隨和的大學生說得快，停得也短', () => {
      expect(avg(idsOf('delinquent').map(guestPace))).toBeGreaterThan(avg(idsOf('collegeStudent').map(guestPace)) * 1.1)
      expect(stopOf('delinquent')).toBeLessThan(stopOf('collegeStudent') * 0.6)
    })
  })

  scenario('同一位客人每次一樣快，同一種人也各有些不同', ({ given, then, and }) => {
    let grandpas: number[]
    given('二十位老爺爺', () => { grandpas = idsOf('grandpa') })
    then('同一位每次說話的快慢、停頓都一樣', () => {
      for (const id of grandpas) { expect(guestPace(id)).toBe(guestPace(id)); expect(guestBreath(id)).toBe(guestBreath(id)) }
    })
    and('彼此有快有慢，但都在同一種人的範圍裡（差不到一成五）', () => {
      const ps = grandpas.map(guestPace)
      expect(Math.max(...ps) - Math.min(...ps)).toBeGreaterThan(0.03)
      expect(Math.max(...ps) / Math.min(...ps)).toBeLessThan(1.15)
    })
  })

  scenario('每一種客人都有年紀與性格，快慢都在合理的範圍', ({ then }) => {
    then('每一種都設了，一秒 4 到 10 個中文字', () => {
      for (const k of KINDS) {
        expect(GUEST_VOICE[k.kind]).toBeDefined()
        for (const id of idsOf(k.kind, 5)) {
          expect(guestPace(id) * CJK_PER_S).toBeGreaterThan(4)
          expect(guestPace(id) * CJK_PER_S).toBeLessThan(10)
        }
      }
    })
  })

  scenario('員工照自己的歲數與手腳快慢說話', ({ given, when, then, and }) => {
    const young: Speaker = { id: 'bdd-1099-y', speed: 92, years: 19, skills: ['whirlwind'], role: 'server' }
    const old: Speaker = { id: 'bdd-1099-o', speed: 55, years: 66, skills: ['craftsman'], role: 'chef' }
    given('一位 19 歲、身手「疾風」的外場，和一位 66 歲、「職人魂」的二廚', () => {})
    when('他們上班（App 照名單登記每個人的說話方式），沒有收銀員', () => { setVoices([young, old]) })
    then('年輕的外場說得比老師傅快一半以上', () => { expect(crewPace(young.id)).toBeGreaterThan(1.5 * crewPace(old.id)) })
    and('老師傅停得比外場久', () => { expect(crewBreath(old.id) / crewPace(old.id)).toBeGreaterThan(1.8 * crewBreath(young.id) / crewPace(young.id)) })
    and('累了照自己的速度再慢一點', () => {
      const fresh = crewPace(old.id)
      STAFF_TIRED.add(old.id)
      expect(crewPace(old.id)).toBeCloseTo(fresh * WORN_PACE)
      STAFF_TIRED.delete(old.id)
    })
    and('沒有收銀員時，收銀台的話照老闆的速度；老闆照舊', () => {
      expect(crewPace('role:cashier')).toBeCloseTo(OWNER_PACE)
      expect(crewPace('owner')).toBeCloseTo(OWNER_PACE)
    })
    and('他們說的話照自己的停頓，說完的時間跟著算', () => {
      const w = crewWord(7, old.id, '嗯，火候剛好。', 2400, 1000)
      expect(w.breath).toBeCloseTo(staffVoice(old).breath)
      expect(w.out).toBe(1000 + typedMs('嗯，火候剛好。', w.pace, w.breath))
      VOICES.clear()
    })
  })

  scenario('客人說話時嘴巴動到那句說完為止，長輩說得久，嘴巴也動得久', ({ given, when, then, and }) => {
    let y: number, o: number
    given('一位女高中生和一位老爺爺', () => { y = idsOf('schoolgirl', 1)[0]; o = idsOf('grandpa', 1)[0] })
    when('兩人在第 1000 毫秒同時說同一句', () => { guestSays(y, 1, line, 1000); guestSays(o, 2, line, 1000) })
    then('嘴巴各自動到說完的那一刻（照各自的快慢與停頓）', () => {
      expect(GUEST_SAYING.get(y)?.until).toBe(1000 + said(y, line))
      expect(GUEST_SAYING.get(o)?.until).toBe(1000 + said(o, line))
      expect((GUEST_SAYING.get(o)?.until ?? 0) - 1000).toBeGreaterThan(((GUEST_SAYING.get(y)?.until ?? 0) - 1000) * 1.8)
    })
    and('嘴巴開合的快慢是各自說話的快慢', () => {
      expect(GUEST_SAYING.get(y)?.pace).toBeCloseTo(guestPace(y))
      expect(GUEST_SAYING.get(o)?.pace).toBeCloseTo(guestPace(o))
    })
    and('話收起來就不再算在說，別句話的不影響', () => {
      guestDone(y, 1)
      guestDone(o, 99)
      expect(GUEST_SAYING.has(y)).toBe(false)
      expect(GUEST_SAYING.has(o)).toBe(true)
      guestDone(o, 2)
      expect(GUEST_SAYING.has(o)).toBe(false)
    })
  })

  scenario('嘴巴開合的節奏照說話的快慢', ({ then }) => {
    // (how many times the mouth opens in 6 s of talking at `rate`)
    const opens = (rate: number) => {
      const s = newFaceLife(3.3, 'idle', 0)
      let n = 0, was = 0
      for (let t = 0; t < 6; t += 0.005) {
        const m = faceNow(s, t, 'idle', { talk: true, rate }).mouth
        if (m && !was) n++
        was = m
      }
      return n
    }
    then('照老爺爺的速度（0.64）張嘴的次數，不到女高中生（1.3）的六成', () => {
      expect(opens(0.64)).toBeLessThan(opens(1.3) * 0.6)
      expect(opens(1)).toBeGreaterThan(opens(0.64))
    })
  })

  scenario('舊存檔的員工沒有歲數時，照外表的年齡層', ({ then }) => {
    then('同一個人，外表是年輕的說得比外表年長的快', () => {
      const v = (age: 'young' | 'old') => staffVoice({ id: 'bdd-1099-s', speed: 70, look: { female: false, age } })
      expect(v('young').rate).toBeGreaterThan(v('old').rate * 1.3)
    })
  })
})

feature('老闆複誦點單要在客人說完之後（第 1526 項）', () => {
  scenario('客人把點單說完、停一拍，老闆才複誦', ({ given, then, and }) => {
    const line = '麻煩給我天婦羅、醬烤花生米血。'
    let slow = 0, quick = 0
    given(`客人說「${line}」，一位說得慢、一位說得快`, () => {
      slow = echoAfter(line, 0.8, 1.3)
      quick = echoAfter(line, 1.2, 0.8)
    })
    then('複誦在最後一個字說出來之後', () => {
      expect(slow).toBeGreaterThan(typeTimes(line, 0.8, 1.3).at.at(-1)!)
      expect(quick).toBeGreaterThan(typeTimes(line, 1.2, 0.8).at.at(-1)!)
    })
    and('說完之後再停一拍才複誦，不搶話', () => {
      expect(slow - typedMs(line, 0.8, 1.3)).toBe(ECHO_BEAT)
      expect(ECHO_BEAT).toBeGreaterThanOrEqual(300)
    })
    and('說得慢的人，老闆等得久一點', () => { expect(slow).toBeGreaterThan(quick) })
  })
  scenario('同一道菜點兩份，複誦說「兩份」，不會把菜名說兩次', ({ given, then, and }) => {
    given('客人點了兩份烤雞肉串和一份味噌湯', () => {})
    then('中文複誦「烤雞肉串兩份、味噌湯」', () => { expect(echoOf('zh', ['烤雞肉串', '烤雞肉串', '味噌湯'])).toEqual({ dish: '烤雞肉串兩份、味噌湯', one: false }) })
    and('只點一道一份，才說「一份」', () => {
      expect(echoOf('zh', ['玉子燒']).one).toBe(true)
      expect(CREW_ECHO.zh[0](echoOf('zh', ['玉子燒']).dish, true)).toBe('玉子燒一份，好的！')
      expect(CREW_ECHO.zh[0]('玉子燒、味噌湯', false)).toBe('玉子燒、味噌湯，好的！')
    })
    and('最多複誦兩道菜', () => { expect(echoOf('en', ['a', 'b', 'c', 'a']).dish).toBe('2 a, b') })
  })
})
