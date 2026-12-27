import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KINDS, kindOf, type GuestKind } from '@/data/guests'
import { ALIKE_MOST, CARRIES, COVERS, PASTIMES, PHONES_MOST, READ_AWAY_S, READ_KINDS, READ_OUT_S, READINGS, coverOf, examsNear, handsBusy, leavesMenu, menuHands, menuPutsBy, newMenuHands, pastimeOf, readBeat, readingOf, roundTheBar, tooAlike, varied, type Pastime, type ReadBeat, type Reading } from '@/game/guests/pastime'

/** each pastime's share of the spells of `n` customers of a kind, 40 spells each, sat at the bar (the shop's menu at hand); `exams`: some near */
function shares(kind: GuestKind, n = 400, from = 1, exams = false) {
  const count: Record<Pastime, number> = { look: 0, phone: 0, chin: 0, read: 0, menu: 0, homework: 0 }
  for (let id = from; id < from + n; id++) {
    const r = readingOf(kind, id, exams)
    for (let s = 0; s < 40; s++) count[pastimeOf(kind, id, s, r, { bar: true, fresh: s === 0, exams })]++
  }
  const all = n * 40
  return { look: count.look / all, phone: count.phone / all, chin: count.chin / all, read: count.read / all, menu: count.menu / all }
}
/** the whole shop's: each kind by how many of them come */
function shopShares(exams = false) {
  const sum = { look: 0, phone: 0, chin: 0, read: 0, menu: 0 }
  let total = 0
  for (const k of KINDS) {
    const s = shares(k.kind, 200, 1, exams)
    for (const p of ['look', 'phone', 'chin', 'read', 'menu'] as const) sum[p] += s[p] * k.weight
    total += k.weight
  }
  return { look: sum.look / total, phone: sum.phone / total, chin: sum.chin / total, read: sum.read / total, menu: sum.menu / total }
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
  scenario('高中生平常也是滑手機的多，考試前那一週才多半在看書、翻單字本（第 1961 項，店主：「大多是考生才會看書，但也不一定」）', ({ when, then, and }) => {
    when('四百位男高中生、四百位女高中生，各四十段；平常與考試前', (w) => {
      w.boys = shares('schoolboy'); w.girls = shares('schoolgirl'); w.boysEx = shares('schoolboy', 400, 1, true); w.girlsEx = shares('schoolgirl', 400, 1, true)
    })
    then('平常看書或翻單字本的時候不到兩成五，滑手機的一半以上', (w) => { for (const s of [w.boys, w.girls]) { expect(s.read).toBeLessThan(0.25); expect(s.read).toBeGreaterThan(0.08); expect(s.phone).toBeGreaterThan(0.5) } })
    and('考試前看書的超過一半，滑手機的不到三成五', (w) => { for (const s of [w.boysEx, w.girlsEx]) { expect(s.read).toBeGreaterThan(0.5); expect(s.phone).toBeLessThan(0.35) } })
    and('帶單字本的最多', () => {
      const n = { book: 0, cards: 0, paper: 0, none: 0 }
      for (let id = 1; id <= 400; id++) n[readingOf('schoolgirl', id) ?? 'none']++
      expect(n.cards).toBeGreaterThan(n.book)
      expect(n.paper).toBe(0)
    })
  })

  scenario('老爺爺、老奶奶很少滑手機，小學生沒有手機', ({ then, and }) => {
    then('老爺爺、老奶奶不到五分之一的時候', () => { expect(shares('grandpa').phone).toBeLessThan(0.2); expect(shares('grandma').phone).toBeLessThan(0.2) })
    and('小學生一段也沒有', () => { expect(shares('kid').phone).toBe(0); expect(shares('kidGirl').phone).toBe(0) })
    and('看報紙的老爺爺大約一半', () => {
      let paper = 0
      for (let id = 1; id <= 400; id++) if (readingOf('grandpa', id) === 'paper') paper++
      expect(paper / 400).toBeGreaterThan(0.4)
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

  scenario('整間店來的客人（照各種客人的人數），六成左右在滑手機，看書的不到一成（第 1961 項，店主：「多半會是在滑手機」「有些會看menu」）', ({ when, then, and }) => {
    when('每種客人照它的人數加權；平常與考試前', (w) => { w.all = shopShares(); w.exams = shopShares(true) })
    then('滑手機五成五到六成五', (w) => { expect(w.all.phone).toBeGreaterThan(0.55); expect(w.all.phone).toBeLessThan(0.65) })
    and('看書、單字本、報紙合起來不到一成（以前兩成多）', (w) => { expect(w.all.read).toBeLessThan(0.1); expect(w.all.read).toBeGreaterThan(0.03) })
    and('翻菜單的一成到一成六', (w) => { expect(w.all.menu).toBeGreaterThan(0.1); expect(w.all.menu).toBeLessThan(0.16) })
    and('發呆張望、托著下巴也都還在', (w) => { expect(w.all.look).toBeGreaterThan(0.08); expect(w.all.chin).toBeGreaterThan(0.05) })
    and('考試前看書的多一些，滑手機的還是一半以上', (w) => { expect(w.exams.read).toBeGreaterThan(w.all.read * 1.4); expect(w.exams.phone).toBeGreaterThan(0.5) })
  })

  scenario('考試前一週到考試那兩天算「考試近了」（第 1961 項）', ({ then, and }) => {
    then('段考前三天、考試當天算；考完、還早不算', () => { expect(examsNear(10, 11)).toBe(true); expect(examsNear(10, 14)).toBe(true); expect(examsNear(10, 16)).toBe(false); expect(examsNear(10, 1)).toBe(false) })
    and('跨月也算得到：六月底的考試，六月二十二日起', () => { expect(examsNear(6, 22)).toBe(true); expect(examsNear(6, 15)).toBe(false) })
    and('跨年：一月中的考試，十二月底還早', () => { expect(examsNear(12, 30)).toBe(false); expect(examsNear(1, 9)).toBe(true) })
  })

  scenario('吧台一排人不會整排都做同一件事（第 1961 項）', ({ when, then, and }) => {
    when('一排十位客人各坐四十段，六十個晚上', (w) => {
      w.worst = 0; w.few = 0; w.looks = 0
      for (let night = 0; night < 60; night++) {
        const row: (Pastime | null)[] = Array(10).fill(null), ids = row.map((_, i) => night * 97 + i * 13 + 1)
        for (let s = 0; s < 40; s++) {
          for (let i = 0; i < 10; i++) {
            const k = kindOf(ids[i]).kind, r = readingOf(k, ids[i])
            row[i] = null
            row[i] = varied(k, ids[i], s, r, row, i, { bar: true, fresh: s === 0 })
            if (tooAlike(row, i, row[i]!)) w.worst++
          }
          if (s > 0) { w.looks++; if (new Set(row).size < 3) w.few++ }
        }
      }
    })
    then(`沒有連著 ${PHONES_MOST + 1} 個人都在滑手機，也沒有連著 ${ALIKE_MOST + 1} 個人都在做別的同一件事`, (w) => { expect(w.worst).toBe(0) })
    and('隨時看過去，幾乎都有三種以上不同的姿勢', (w) => { expect(w.few / w.looks).toBeLessThan(0.05) })
  })

  scenario('轉角兩邊的座位也算隔壁（第 1961 項）', ({ given, then, and }) => {
    let turn: number[] = []
    given('長邊從轉角往門口編 0～4 號，側邊從閘門往轉角編 5～9 號', () => {
      const long = [0, 1, 2, 3, 4].map((i) => ({ counter: 0, mid: { x: i * 0.7, z: 0 } })), side = [4, 3, 2, 1, 0].map((i) => ({ counter: 1, mid: { x: -0.4, z: 0.5 + i * 0.7 } }))
      turn = roundTheBar([...long, ...side])
    })
    then('沿著吧台走一圈：門口那端的 4 號排頭，0 號接著轉角過去的 9 號，5 號排尾', () => expect(turn).toEqual([4, 3, 2, 1, 0, 9, 8, 7, 6, 5]))
    and('只有一排時照號碼', () => expect(roundTheBar([0, 1, 2].map((i) => ({ counter: 0, mid: { x: i, z: 0 } })))).toEqual([0, 1, 2]))
  })

  scenario('剛坐下時翻菜單的最多；店裡沒有菜單就不翻（第 1961 項）', ({ then, and }) => {
    const share = (fresh: boolean, bar = true) => { let n = 0; for (let id = 1; id <= 2000; id++) if (pastimeOf('salaryman', id, 0, null, { bar, fresh }) === 'menu') n++; return n / 2000 }
    then('剛坐下的比後來多一倍以上', () => { expect(share(true)).toBeGreaterThan(share(false) * 1.9) })
    and('沒有菜單：一個也沒有', () => { expect(share(true, false)).toBe(0) })
  })

  scenario('手機收在抽屜裡的人不會又「在滑手機」（第 1966 項）', ({ then }) => {
    then('輪到滑手機的改做別的，隔壁兩邊都一樣時也是', () => {
      const m = { not: (what: Pastime) => what === 'phone' }
      for (let id = 1; id <= 800; id++) { expect(varied('salaryman', id, 1, null, [null, null, null], 1, m)).not.toBe('phone'); expect(varied('salaryman', id, 1, null, ['chin', null, 'chin', 'chin'], 1, m)).not.toBe('phone') }
    })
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

feature('等餐時翻菜單：從座位抽屜拿出來，看完放回去（第 1961、1966 項）', () => {
  /** 每 0.02 秒看一次 */
  const run = (beat: 'out' | 'away') => { const all = []; for (let t = 0; t <= (beat === 'out' ? READ_OUT_S : READ_AWAY_S).menu + 1e-9; t += 0.02) all.push({ t, ...menuHands(beat, t, newMenuHands()) }); return all }
  scenario('拿出來：拉開抽屜、拿起菜單、推回抽屜，才翻開', ({ given, then, and }) => {
    const w: { all: ReturnType<typeof run> } = { all: [] }
    given('一整段動作', () => { w.all = run('out') })
    then('抽屜全拉開了，菜單才離開抽屜', () => { for (const a of w.all) if (a.way < 1 && a.way > 0) expect(a.out, `${a.t}`).toBe(1) })
    and('手先搭在拉把上才拉，抽屜動的時候手一直在拉把上', () => { for (const a of w.all) if (a.out > 0 && a.out < 1) expect([a.from, a.to, a.k], `${a.t}`).toEqual([a.t < 1 ? 'side' : 'menu', 'pull', 1]) })
    and('換手時一直有手拿著：左手搭上了才換過去，換好了右手才放', () => { for (const a of w.all) if (a.has) { if (a.by > 0) expect(a.left, `${a.t}`).toBe(1); if (a.by < 1) expect([a.to, a.k], `${a.t}`).toEqual(['menu', 1]) } })
    and('菜單到了面前、抽屜推回去了，才翻開', () => { for (const a of w.all) if (a.shut < 1) expect(a.way + a.out, `${a.t}`).toBe(0) })
    and('最後兩手拿著、翻開了、抽屜關著', () => expect(w.all.at(-1)).toMatchObject({ out: 0, way: 0, has: true, left: 1, by: 1, shut: 0, down: 0, to: 'cover' }))
  })
  scenario('正從抽屜拿出菜單時菜來了：拿好了才收，不會一下子跳開（第 1966 項）', ({ then, and, but }) => {
    then('菜單已經在手上、還沒拿好：先拿好', () => { expect(menuPutsBy({ out: 1, has: true, back: -1, taking: true })).toBe('first') })
    and('拿好了、翻開在看：馬上收回抽屜', () => { expect(menuPutsBy({ out: 0, has: true, back: -1, taking: false })).toBe('away') })
    but('手才剛搭上抽屜、菜單還在裡面：不拿了', () => { expect(menuPutsBy({ out: 0.4, has: false, back: -1, taking: true })).toBe('none'); expect(menuPutsBy(undefined)).toBe('none') })
  })
  scenario('起身去廁所時，店裡的菜單留在抽屜裡，不會在廁所裡拿出來看（第 1966 項）', ({ given, when, then, and }) => {
    const at = (what: Pastime, next: Pastime | null) => ({ what, next }), reads = at('menu', 'menu'), own = at('phone', 'read')
    given('一位正在翻菜單、下一段還要翻的客人，和一位滑手機、下一段要看書的客人', () => { expect(reads.what).toBe('menu') })
    when('兩位都起身去廁所', () => { leavesMenu(reads); leavesMenu(own) })
    then('翻菜單的那位在那裡只是發呆，這一段、下一段都是', () => { expect(reads).toEqual({ what: 'look', next: 'look' }) })
    and('自己的手機、書照樣可以看', () => { expect(own).toEqual({ what: 'phone', next: 'read' }) })
  })
  scenario('放回去：闔上、拉開抽屜、放好，再推回去', ({ given, then, and }) => {
    const w: { all: ReturnType<typeof run> } = { all: [] }
    given('一整段動作', () => { w.all = run('away') })
    then('闔好了才去拉抽屜', () => { for (const a of w.all) if (a.out > 0) expect(a.shut, `${a.t}`).toBe(1) })
    and('抽屜全拉開了，菜單才放進去；放好了才推', () => { for (const a of w.all) { if (a.way > 0 && a.way < 1) expect(a.out, `${a.t}`).toBe(1); if (a.t > 1.5 && a.out < 1) expect(a.way, `${a.t}`).toBe(1) } })
    and('右手拿住了，左手才放開', () => { for (const a of w.all) if (a.has) { if (a.by > 0) expect(a.left, `${a.t}`).toBe(1); if (a.by < 1) expect([a.to, a.k], `${a.t}`).toEqual(['menu', 1]) } })
    and('最後抽屜關著、菜單在裡面、兩手都空了', () => expect(w.all.at(-1)).toMatchObject({ out: 0, way: 1, has: false, left: 0, by: 0, to: 'side', down: 0 }))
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
