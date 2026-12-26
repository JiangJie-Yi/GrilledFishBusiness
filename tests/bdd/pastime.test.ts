import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KINDS, type GuestKind } from '@/data/guests'
import { CARRIES, COVERS, PASTIMES, READ_AWAY_S, READ_KINDS, READ_OUT_S, READINGS, coverOf, handsBusy, pastimeOf, readBeat, readingOf, type Pastime, type ReadBeat, type Reading } from '@/game/guests/pastime'

/** each pastime's share of the spells of `n` customers of a kind, 40 spells each */
function shares(kind: GuestKind, n = 400, from = 1) {
  const count: Record<Pastime, number> = { look: 0, phone: 0, chin: 0, read: 0 }
  for (let id = from; id < from + n; id++) {
    const r = readingOf(kind, id)
    for (let s = 0; s < 40; s++) count[pastimeOf(kind, id, s, r)]++
  }
  const all = n * 40
  return { look: count.look / all, phone: count.phone / all, chin: count.chin / all, read: count.read / all }
}
/** every beat of a spell, sampled every 50 ms: [beat, n, its length] in order, each once */
const beatsOf = (reading: Reading, seed: number, len: number) => {
  const out: { beat: ReadBeat; n: number; len: number }[] = []
  for (let at = 0; at < len; at += 0.05) {
    const b = readBeat(reading, seed, at, len)
    if (!out.length || out[out.length - 1].n !== b.n || out[out.length - 1].beat !== b.beat) out.push({ beat: b.beat, n: b.n, len: b.len })
  }
  return out
}

feature('客人等菜時手上做的事照身分不同（第 1332 項）', () => {
  scenario('高中生大多在翻單字本或看書，滑手機的時候少', ({ when, then, and }) => {
    when('四百位男高中生、四百位女高中生，各四十段', (w) => { w.boys = shares('schoolboy'); w.girls = shares('schoolgirl') })
    then('看書或翻單字本的時候在四成以上', (w) => { expect(w.boys.read).toBeGreaterThan(0.4); expect(w.girls.read).toBeGreaterThan(0.4) })
    and('滑手機兩成左右（以前三成三）', (w) => { expect(w.boys.phone).toBeLessThan(0.22); expect(w.girls.phone).toBeLessThan(0.22) })
    and('帶單字本的最多', () => {
      const n = { book: 0, cards: 0, paper: 0, none: 0 }
      for (let id = 1; id <= 400; id++) n[readingOf('schoolgirl', id) ?? 'none']++
      expect(n.cards).toBeGreaterThan(n.book)
      expect(n.paper).toBe(0)
    })
  })

  scenario('老爺爺、老奶奶、小學生不滑手機', ({ then, and }) => {
    then('老爺爺、老奶奶一段都沒有', () => { expect(shares('grandpa').phone).toBe(0); expect(shares('grandma').phone).toBe(0) })
    and('小學生也沒有', () => { expect(shares('kid').phone).toBe(0) })
    and('老爺爺多半看報紙', () => {
      let paper = 0
      for (let id = 1; id <= 400; id++) if (readingOf('grandpa', id) === 'paper') paper++
      expect(paper / 400).toBeGreaterThan(0.6)
    })
  })

  scenario('辣妹、不良少年、樂團樂手照舊愛滑手機，也不看書', ({ then }) => {
    then('手機一半以上，沒帶書', () => {
      for (const k of ['gyaru', 'delinquent', 'bandman'] as const) {
        expect(shares(k).phone).toBeGreaterThan(0.45)
        expect(shares(k).read).toBe(0)
        expect(readingOf(k, 7)).toBeNull()
      }
    })
  })

  scenario('每位客人手上的東西一整晚不變，沒帶東西的不會看書', ({ then, and }) => {
    then('同一位客人問幾次都一樣', () => { for (let id = 1; id < 200; id++) expect(readingOf('salaryman', id)).toBe(readingOf('salaryman', id)) })
    and('沒帶東西的上班族，沒有一段在看書', () => {
      for (let id = 1; id < 400; id++) {
        if (readingOf('salaryman', id)) continue
        for (let s = 0; s < 40; s++) expect(pastimeOf('salaryman', id, s, null)).not.toBe('read')
      }
    })
    // (item 1946: and the postman, the fire corps' men, the ball player (last night's scores))
    and('報紙只有上班族、公務員、大叔、老爺爺、工地師傅、司機、廚師、魚市場的人、郵差、消防員、草野球選手帶', () => {
      const papers = new Set(KINDS.filter((k) => CARRIES[k.kind].some(([r]) => r === 'paper')).map((k) => k.kind))
      expect([...papers].sort()).toEqual(['ballPlayer', 'civilServant', 'constructionWorker', 'fireCorps', 'grandpa', 'marketWorker', 'offShiftChef', 'postman', 'salaryman', 'taxiDriver', 'uncle'])
    })
  })

  scenario('整間店來的客人（照各種客人的人數），滑手機的不到四分之一，看東西的兩成以上', ({ when, then, and }) => {
    when('每種客人照它的人數加權', (w) => {
      let total = 0
      const sum = { look: 0, phone: 0, chin: 0, read: 0 }
      for (const k of KINDS) {
        const s = shares(k.kind, 200)
        for (const p of ['look', 'phone', 'chin', 'read'] as const) sum[p] += s[p] * k.weight
        total += k.weight
      }
      w.all = { look: sum.look / total, phone: sum.phone / total, chin: sum.chin / total, read: sum.read / total }
    })
    then('滑手機的不到四分之一（以前是三分之一）', (w) => { expect(w.all.phone).toBeLessThan(0.25) })
    and('看書、單字本、報紙的兩成以上', (w) => { expect(w.all.read).toBeGreaterThan(0.2) })
    and('發呆張望、托著下巴也都還在', (w) => { expect(w.all.look).toBeGreaterThan(0.2); expect(w.all.chin).toBeGreaterThan(0.1) })
  })

  scenario('每種客人都有設定，書的封面照身分挑', ({ then, and }) => {
    then('每一種客人都有手上的事與要帶的東西', () => { for (const k of KINDS) { expect(PASTIMES[k.kind]).toBeTruthy(); expect(CARRIES[k.kind]).toBeTruthy() } })
    and('小學生的書是繪本那種、觀光客多半是旅遊書', () => {
      expect(COVERS[coverOf('kid', 3)]).toBe('picture')
      let guide = 0
      for (let id = 1; id <= 100; id++) if (COVERS[coverOf('foreignTourist', id)] === 'guide') guide++
      expect(guide).toBeGreaterThan(50)
    })
  })
})

feature('看東西的節奏（第 1332 項）', () => {
  scenario('先拿出來（打開），最後收起來', ({ then, and }) => {
    then('一開始是拿出來', () => { for (const r of READINGS) expect(readBeat(r, 5, 0.1, 20).beat).toBe('out') })
    and('最後是收起來', () => { for (const r of READINGS) expect(readBeat(r, 5, 20 - READ_AWAY_S[r] + 0.01, 20).beat).toBe('away') })
  })

  scenario('拿出來先看一會兒才翻，不會連著翻兩次', ({ given, then, and }) => {
    given('每一種東西各六十位客人，各看一段 30 秒', (w) => { w.all = READINGS.flatMap((r) => Array.from({ length: 60 }, (_, i) => ({ r, bs: beatsOf(r, i * 53 + 11, 30) }))) })
    then('拿出來後的第一段是看', (w) => { for (const { bs } of w.all) expect(bs[1].beat).toBe('read') })
    and('翻頁（或抖報紙）不會接著翻頁（或抖報紙）', (w) => {
      for (const { bs } of w.all) for (let i = 1; i < bs.length; i++) {
        const a = bs[i].beat, b = bs[i - 1].beat
        expect((a === 'turn' || a === 'snap') && (b === 'turn' || b === 'snap')).toBe(false)
      }
    })
    and('不會連著抬頭兩次', (w) => { for (const { bs } of w.all) for (let i = 1; i < bs.length; i++) expect(bs[i].beat === 'up' && bs[i - 1].beat === 'up').toBe(false) })
    and('只有報紙會抖一下', (w) => {
      for (const { r, bs } of w.all) if (r !== 'paper') expect(bs.some((b) => b.beat === 'snap')).toBe(false)
      expect(w.all.some(({ r, bs }: { r: Reading; bs: { beat: ReadBeat }[] }) => r === 'paper' && bs.some((b) => b.beat === 'snap'))).toBe(true)
    })
  })

  scenario('單字本翻得快（兩三秒一張），書慢慢翻（五到十秒一頁）', ({ when, then, and }) => {
    when('各一百位客人看一段 30 秒，平均多久翻一次', (w) => {
      const every = (r: Reading) => {
        let turns = 0, time = 0
        for (let i = 0; i < 100; i++) {
          turns += beatsOf(r, i * 31 + 7, 30).filter((b) => b.beat === 'turn').length
          time += 30 - READ_OUT_S[r] - READ_AWAY_S[r]
        }
        return time / turns
      }
      w.cards = every('cards'); w.book = every('book')
    })
    then('單字本兩到四秒翻一張', (w) => { expect(w.cards).toBeGreaterThan(2); expect(w.cards).toBeLessThan(4) })
    and('書五到十秒翻一頁', (w) => { expect(w.book).toBeGreaterThan(5); expect(w.book).toBeLessThan(10) })
    and('每一段的長度都在它的範圍內（最後一段可以延到收起來）', () => {
      for (const r of READINGS) for (let i = 0; i < 30; i++) {
        const mid = beatsOf(r, i * 17 + 3, 30).filter((b) => b.beat !== 'out' && b.beat !== 'away')
        mid.forEach((b, j) => {
          const kind = READ_KINDS[r].find((k) => k[0] === b.beat)!
          expect(kind).toBeTruthy()
          if (j < mid.length - 1) { expect(b.len).toBeGreaterThanOrEqual(kind[2] - 1e-6); expect(b.len).toBeLessThanOrEqual(kind[3] + 1e-6) }
        })
      }
    })
  })

  scenario('同一位客人同一刻問幾次都一樣', ({ then }) => {
    then('一樣', () => { expect(readBeat('book', 42, 7.3, 24)).toEqual(readBeat('book', 42, 7.3, 24)) })
  })
})

feature('手上拿著東西時，喝湯、喝飲料等一下（第 1332 項）', () => {
  scenario('兩手都空著才捧湯碗；拿著手機或在看東西時先不喝湯', ({ then, and }) => {
    then('沒拿東西：兩手空著', () => { expect(handsBusy(null, null, false)).toBe(0) })
    and('看書、抬頭：左手拿著（右手可以去拿飲料），不是空的', () => {
      expect(handsBusy('read', null, false)).toBe(1)
      expect(handsBusy('up', null, false)).toBe(1)
    })
    and('滑手機、看手機：左手拿著', () => {
      for (const b of ['scroll', 'read', 'tap', 'up', 'laugh'] as const) expect(handsBusy(null, b, false)).toBe(1)
    })
    and('剛收起來、東西還在手上：還不算空', () => { expect(handsBusy(null, null, true)).toBe(1) })
  })
  scenario('翻頁、翻卡、甩報紙、拿出來收起來、打字時兩手都在用，連飲料也等一下', ({ then, and }) => {
    then('看東西的這幾拍兩手都在用', () => {
      for (const b of ['turn', 'snap', 'out', 'away'] as const satisfies readonly ReadBeat[]) expect(handsBusy(b, null, true)).toBe(2)
    })
    and('手機拿出來、收起來、打字', () => {
      for (const b of ['out', 'away', 'type'] as const) expect(handsBusy(null, b, true)).toBe(2)
    })
  })
})
