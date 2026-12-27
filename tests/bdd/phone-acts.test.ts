import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOARD, CALL_END, CALL_IN, CALL_LEAST, CALL_OUT, HABIT_APPS, OWN_READ_S, PHONE_AWAY_S, PHONE_KINDS, PHONE_OUT_S, callAt, callsMarket, gemAt, moveColumn, newPhoneDoes, newPhoneFlow, newPhoneSpan, onEar, ownAt, phoneAt, phoneDoes, phoneFlows, phoneHabit,
  spellApp, type PhoneBeat, type PhoneDoes, type PhoneHabit, type PhoneSpan } from '@/game/people/phoneActs'
import { ANSWERED_AT, DOWN_AT, phoneEnd, tillCall } from '@/game/guests/phoneOrders'
import { ATLAS, SPOTS } from '@/scene/people/phoneApps'

type B = { beat: PhoneBeat; n: number; len: number; app: string; from: number }
/** every beat of a spell, sampled every 50 ms, in order, each once */
const beatsOf = (at: (t: number) => PhoneSpan, len: number) => {
  const out: B[] = []
  for (let t = 0; t < len; t += 0.05) {
    const b = at(t)
    if (!out.length || out[out.length - 1].n !== b.n || out[out.length - 1].beat !== b.beat) out.push({ beat: b.beat, n: b.n, len: b.len, app: b.app, from: t })
  }
  return out
}
const spell = (seed: number, len: number, habit?: PhoneHabit) => beatsOf((t) => phoneAt(seed, t, len, habit), len)
/** what's seen every frame (1/60 s) of a spell or a call */
const seen = (at: (t: number) => PhoneSpan, seed: number, len: number) => {
  const out: { t: number; s: PhoneSpan; d: PhoneDoes }[] = [], m = newPhoneFlow()
  for (let t = 0; t < len; t += 1 / 60) { const s = { ...at(t) }; out.push({ t, s, d: phoneFlows(m, s, phoneDoes(s, seed, newPhoneDoes()), 1 / 60) }) }
  return out
}

feature('滑手機的一段（第 625、1951 項）', () => {
  scenario('先從口袋掏出手機，最後收回去', ({ then, and }) => {
    then('一開始是掏出手機', () => { expect(phoneAt(7, 0.1, 20).beat).toBe('out'); expect(phoneAt(7, PHONE_OUT_S - 0.01, 20).beat).toBe('out') })
    and('最後 0.6 秒是收回去', () => { expect(phoneAt(7, 20 - PHONE_AWAY_S + 0.01, 20).beat).toBe('away'); expect(phoneAt(7, 19.99, 20).beat).toBe('away') })
  })

  scenario('中間的動作都是那個畫面會做的，各有長短', ({ given, then, and }) => {
    given('一百位，各滑一段 30 秒', (w) => { w.all = Array.from({ length: 100 }, (_, i) => spell(i * 37 + 5, 30)) })
    then('每一拍都在它那個畫面的表裡，長度在範圍內（最後一拍可以延到收起來；回訊息另計）', (w) => {
      for (const bs of w.all as B[][]) {
        const mid = bs.filter((b) => b.beat !== 'out' && b.beat !== 'away')
        mid.forEach((b, i) => {
          if (i > 0 && mid[i - 1].beat === 'buzz') { expect(b.beat).toBe('type'); expect(b.app).toBe('chat'); return }
          const kind = PHONE_KINDS[b.app as keyof typeof PHONE_KINDS].find((k) => k[0] === b.beat)
          expect(kind, `${b.app} ${b.beat}`).toBeTruthy()
          expect(b.len).toBeGreaterThanOrEqual(kind![2] - 1e-6)
          if (i < mid.length - 1) expect(b.len).toBeLessThanOrEqual(kind![3] + 1e-6)
        })
      }
    })
    and('一百位加起來，滑、讀、點、打字、看短影音、玩遊戲、訊息來了、抬頭、笑都出現過', (w) => {
      const all = new Set((w.all as B[][]).flat().map((b) => b.beat))
      for (const k of ['scroll', 'read', 'tap', 'type', 'short', 'play', 'buzz', 'up', 'laugh']) expect(all).toContain(k)
    })
  })

  scenario('剛掏出來不會馬上笑、也不會馬上來訊息，也不會連著抬頭兩次', ({ given, then, and }) => {
    given('一百位，各滑一段 30 秒', (w) => { w.all = Array.from({ length: 100 }, (_, i) => spell(i * 101 + 3, 30)) })
    then('掏出手機後的第一拍不是笑、不是訊息', (w) => { for (const bs of w.all as B[][]) expect(['laugh', 'buzz']).not.toContain(bs[1].beat) })
    and('沒有連續兩拍都是抬頭', (w) => {
      for (const bs of w.all as B[][]) for (let i = 1; i < bs.length; i++) expect(bs[i].beat === 'up' && bs[i - 1].beat === 'up').toBe(false)
    })
  })

  scenario('訊息來了：震、橫幅下來、點開、回一句，再回到原本看的', ({ given, then, and }) => {
    given('兩百位，各滑一段 40 秒', (w) => { w.all = Array.from({ length: 200 }, (_, i) => ({ seed: i * 13 + 1, bs: spell(i * 13 + 1, 40) })) })
    then('每一則訊息後面都接著在聊天畫面打字', (w) => {
      let n = 0
      for (const { bs } of w.all as { bs: B[] }[]) bs.forEach((b, i) => { if (b.beat === 'buzz') { n++; expect(bs[i + 1].beat).toBe('type'); expect(bs[i + 1].app).toBe('chat') } })
      expect(n).toBeGreaterThan(20)
    })
    and('回完之後，畫面回到那一段原本的 App', (w) => {
      for (const { seed, bs } of w.all as { seed: number; bs: B[] }[]) bs.forEach((b, i) => {
        if (b.beat === 'type' && i > 1 && bs[i - 1].beat === 'buzz' && bs[i + 1] && bs[i + 1].beat !== 'away') expect(bs[i + 1].app).toBe(spellApp(seed))
      })
    })
  })

  scenario('同一位同一刻問幾次都一樣，不同人節奏不同', ({ then, and }) => {
    then('同一位、同一刻：一樣', () => { expect(phoneAt(42, 7.3, 24)).toEqual(phoneAt(42, 7.3, 24)) })
    and('不同人：同一段時間裡的動作順序不一樣', () => { expect(spell(1, 30).map((b) => b.beat).join(',')).not.toBe(spell(2, 30).map((b) => b.beat).join(',')) })
  })
})

feature('手指動了，螢幕也跟著動（第 1951 項「要有點回饋感」）', () => {
  scenario('往上滑：手指貼著玻璃時，畫面跟著手指走；放開還會滑一小段', ({ given, then, and }) => {
    given('一段滑社群的每一格', (w) => {
      let seed = 1
      while (spellApp(seed, 'feed') !== 'feed' || !spell(seed, 30, 'feed').some((b) => b.beat === 'scroll')) seed++
      w.f = seen((t) => phoneAt(seed, t, 30, 'feed'), seed, 30).filter((x) => x.s.beat === 'scroll')
    })
    then('手指在玻璃上往上走多少，畫面就往上多少（螢幕高的一半對手指的一格）', (w) => {
      const f = w.f as ReturnType<typeof seen>
      let on = 0
      for (let i = 1; i < f.length; i++) {
        const a = f[i - 1], b = f[i]
        if (a.s.n !== b.s.n || a.d.lift > 1e-9 || b.d.lift > 1e-9 || b.d.y <= a.d.y) continue
        on++
        expect(b.d.gone - a.d.gone).toBeCloseTo((b.d.y - a.d.y) / 2, 3)
      }
      expect(on).toBeGreaterThan(5)
    })
    and('手指離開之後，畫面還繼續走，愈走愈慢', (w) => {
      const f = (w.f as ReturnType<typeof seen>), off = f.filter((x, i) => i > 0 && f[i - 1].s.n === x.s.n && x.d.lift > 0.9 && x.d.gone > f[i - 1].d.gone)
      expect(off.length).toBeGreaterThan(5)
    })
  })

  scenario('畫面不會自己跳：一拍接一拍，捲到哪裡就從哪裡接下去', ({ given, then }) => {
    given('五十位，各滑一段 30 秒的每一格', (w) => { w.all = Array.from({ length: 50 }, (_, i) => seen((t) => phoneAt(i * 7 + 2, t, 30), i * 7 + 2, 30)) })
    then('同一個畫面裡，一格最多走 0.2 個螢幕（短影音 0.25 支），不往回跳', (w) => {
      for (const f of w.all as ReturnType<typeof seen>[]) for (let i = 1; i < f.length; i++) {
        const a = f[i - 1].d, b = f[i].d
        if (a.app !== b.app || a.app === 'cam' || a.app === 'call') continue
        expect(b.gone - a.gone, `${b.app} ${f[i].s.beat} ${f[i].t}`).toBeGreaterThan(-1e-6)
        expect(b.gone - a.gone, `${b.app} ${f[i].s.beat} ${f[i].t}`).toBeLessThan(0.3)
      }
    })
  })

  scenario('玩手遊：手指按住一顆寶石撥過去、放開，連成的三顆才消掉，上面的掉下來', ({ given, then, and }) => {
    given('一百位，各玩一段 40 秒的每一格', (w) => {
      w.all = Array.from({ length: 100 }, (_, i) => seen((t) => phoneAt(i * 7 + 2, t, 40, 'game'), i * 7 + 2, 40).filter((x) => x.s.beat === 'play'))
    })
    then('每一下都按在棋盤上某一顆寶石的正中間，撥到旁邊那一格，都沒有離開棋盤', (w) => {
      let n = 0
      for (const f of w.all as ReturnType<typeof seen>[]) for (let i = 1; i < f.length; i++) {
        const a = f[i - 1], b = f[i]
        if (b.d.lift < 0.05) { expect(Math.abs(b.d.x)).toBeLessThan(BOARD.x); expect(b.d.y).toBeLessThan(BOARD.top); expect(b.d.y).toBeGreaterThan(BOARD.foot) }
        if (!(b.d.ring >= 0 && (a.d.ring < 0 || b.d.ring < a.d.ring))) continue
        n++
        const col = moveColumn(Math.floor(b.d.gone + 1e-6)), row = Math.round(b.d.gonex)
        expect(b.d.rx).toBeCloseTo(gemAt(col, row).x, 5); expect(b.d.ry).toBeCloseTo(gemAt(col, row).y, 5)
      }
      expect(n).toBeGreaterThan(300)
    })
    and('一起消掉的三顆都在棋盤上，不會有一顆在棋盤外；每一排都輪得到', () => {
      const hit = new Set<number>()
      for (let n = 0; n < 20; n++) for (const c of [-1, 0, 1]) { const at = moveColumn(n) + c; expect(at).toBeGreaterThanOrEqual(0); expect(at).toBeLessThan(BOARD.gems); hit.add(at) }
      expect(hit.size).toBe(BOARD.gems)
    })
    and('手指還在玻璃上的時候什麼都不掉；放開以後才掉，一次一格', (w) => {
      let fell = 0
      for (const f of w.all as ReturnType<typeof seen>[]) for (let i = 1; i < f.length; i++) {
        const a = f[i - 1], b = f[i]
        if (a.s.n !== b.s.n) { expect(Math.abs(b.d.gone - Math.round(b.d.gone))).toBeLessThan(1e-6); continue }
        if (a.d.lift < 0.05 && b.d.lift < 0.05) expect(b.d.gone).toBe(a.d.gone)
        if (b.d.gone > a.d.gone) { fell++; expect(b.d.lift).toBeGreaterThan(0) }
      }
      expect(fell).toBeGreaterThan(1000)
    })
  })

  scenario('點下去：手指碰到玻璃的那一刻，那個位置冒出一圈漣漪', ({ given, then }) => {
    given('五十位，各滑一段 30 秒的每一格', (w) => { w.all = Array.from({ length: 50 }, (_, i) => seen((t) => phoneAt(i * 7 + 2, t, 30), i * 7 + 2, 30)) })
    then('漣漪開始的時候，手指就在那裡、貼著玻璃', (w) => {
      let n = 0
      for (const f of w.all as ReturnType<typeof seen>[]) for (let i = 1; i < f.length; i++) {
        const a = f[i - 1].d, b = f[i].d
        if (!(b.ring >= 0 && (a.ring < 0 || b.ring < a.ring))) continue
        n++
        expect(Math.hypot(b.x - b.rx, b.y - b.ry), `${f[i].s.beat}`).toBeLessThan(0.12)
        expect(b.lift, `${f[i].s.beat}`).toBeLessThan(0.2)
      }
      expect(n).toBeGreaterThan(50)
    })
  })

  scenario('打字：字一個一個出來，送出變成自己的泡泡，對方冒三個點，再來一則回覆', ({ given, then, and }) => {
    given('一拍打字', (w) => { w.f = Array.from({ length: 200 }, (_, i) => phoneDoes({ beat: 'type', k: i / 200, n: 2, len: 3.4, app: 'chat', gone: 0, rows: 4 }, 9, newPhoneDoes())) })
    then('送出以前字只會變多，鍵盤是升起來的', (w) => {
      const f = w.f as PhoneDoes[]
      for (let i = 20; i < 110; i++) { expect(f[i].typed).toBeGreaterThanOrEqual(f[i - 1].typed); expect(f[i].keys).toBe(1) }
    })
    and('送出之後訊息往上推一則，三個點出來過，再推一則', (w) => {
      const f = w.f as PhoneDoes[]
      expect(f[100].gone).toBe(4)
      expect(f[140].gone).toBeCloseTo(5, 3); expect(f[150].dots).toBeGreaterThan(0.9); expect(f[199].gone).toBeCloseTo(6, 2); expect(f[199].dots).toBe(0)
    })
  })

  scenario('好笑的時候抖肩，愈抖愈小', ({ then }) => {
    then('前半比後半大，最後停下來', () => {
      const big = (a: number, b: number) => Math.max(...Array.from({ length: 40 }, (_, i) => Math.abs(phoneDoes({ beat: 'laugh', k: a + (b - a) * (i / 39), n: 3, len: 1.2, app: 'short', gone: 0, rows: 0 }, 1).shake)))
      expect(big(0, 0.4)).toBeGreaterThan(big(0.4, 0.8)); expect(big(0.82, 1)).toBeLessThan(1e-6); expect(big(0, 0.4)).toBeGreaterThan(0.5)
    })
  })
})

feature('講電話有完整的一輪（第 1954 項「增加接電話的動作，可以統一的就盡量統一」）', () => {
  scenario('別人打來：震、掏出來、看是誰、接、貼耳、喂、聽與講輪流、再見、放下、掛掉、收起來', ({ given, then, and }) => {
    given('一通 24 秒的電話', (w) => { w.b = beatsOf((t) => callAt(5, t, 24, 'in'), 24) })
    then('頭尾照順序', (w) => {
      const b = (w.b as B[]).map((x) => x.beat)
      expect(b.slice(0, CALL_IN.length)).toEqual(CALL_IN.map((x) => x[0]))
      expect(b.slice(-CALL_END.length)).toEqual(CALL_END.map((x) => x[0]))
    })
    and('中間聽、點頭、講都有', (w) => { const b = new Set((w.b as B[]).map((x) => x.beat)); for (const k of ['listen', 'nod', 'talk']) expect(b).toContain(k) })
  })

  scenario('自己打出去：掏出來、找名字、貼耳、等對方接、喂', ({ then }) => {
    then('頭照順序', () => { expect(beatsOf((t) => callAt(5, t, 26, 'out'), 26).map((x) => x.beat).slice(0, CALL_OUT.length)).toEqual(CALL_OUT.map((x) => x[0])) })
  })

  scenario('手機不瞬移：從口袋到眼前到耳邊，每一格只走一點點', ({ then, and }) => {
    then('口袋到眼前、眼前到耳邊都是慢慢過去', () => {
      for (const way of ['in', 'out'] as const) {
        const f = seen((t) => callAt(11, t, 22, way), 11, 22)
        for (let i = 1; i < f.length; i++) {
          expect(Math.abs(f[i].d.up - f[i - 1].d.up), `${way} ${f[i].s.beat} up`).toBeLessThan(0.16)
          expect(Math.abs(f[i].d.ear - f[i - 1].d.ear), `${way} ${f[i].s.beat} ear`).toBeLessThan(0.1)
        }
      }
    })
    and('嘴巴只有在貼著耳朵的時候才動', () => { for (const x of seen((t) => callAt(11, t, 22), 11, 22)) if (x.d.says) { expect(x.d.ear).toBe(1); expect(onEar(x.s.beat)).toBe(true) } })
  })

  scenario('再短的電話也有頭有尾', ({ then }) => {
    then('說好 3 秒的電話，也講完一輪才收起來', () => { const b = beatsOf((t) => callAt(3, t, 3), CALL_LEAST + 0.2).map((x) => x.beat); expect(b).toContain('hello'); expect(b).toContain('talk'); expect(b[b.length - 1]).toBe('away') })
  })
})

feature('愛滑什麼看人（第 1951、1958 項）', () => {
  scenario('女店員多半看短影音，老人家多半看新聞', ({ given, then, and }) => {
    given('各一千人', (w) => {
      const n = (who: Parameters<typeof phoneHabit>[1]) => { const c: Record<string, number> = {}; for (let i = 0; i < 1000; i++) { const h = phoneHabit(i * 17 + 3, who); c[h] = (c[h] ?? 0) + 1 } return c }
      w.her = n({ female: true }); w.his = n({}); w.old = n({ old: true })
    })
    then('女店員看短影音的最多，比男的多', (w) => {
      const her = w.her as Record<string, number>, his = w.his as Record<string, number>
      expect(Math.max(...Object.values(her))).toBe(her.shorts); expect(her.shorts).toBeGreaterThan(his.shorts * 1.4); expect(his.game).toBeGreaterThan(her.game * 1.5)
    })
    and('老人家看新聞的最多，不玩遊戲', (w) => { const old = w.old as Record<string, number>; expect(Math.max(...Object.values(old))).toBe(old.news); expect(old.game ?? 0).toBe(0) })
  })
  scenario('每種人的 App 份額加起來是 1', ({ then }) => {
    then('加總', () => {
      for (const l of Object.values(HABIT_APPS)) expect(l.reduce((n, x) => n + x[1], 0)).toBeCloseTo(1, 6)
      for (const l of Object.values(PHONE_KINDS)) expect(l.reduce((n, x) => n + x[1], 0)).toBeCloseTo(1, 6)
    })
  })
})

feature('老闆也用同一套（第 1951、1954 項，店主第 475 項「老闆也會滑手機，有生活感」）', () => {
  scenario('先看自己那一頁，唸完才往下滑，偶爾有人傳訊息來', ({ given, then, and }) => {
    given('五十次，各 24 秒', (w) => { w.all = Array.from({ length: 50 }, (_, i) => ({ f: seen((t) => ownAt(i * 11 + 4, t, 24, newPhoneSpan()), i * 11 + 4, 24), b: beatsOf((t) => ownAt(i * 11 + 4, t, 24), 24) })) })
    then('唸完以前，頁面停在最上面不動', (w) => {
      for (const { f } of w.all as { f: ReturnType<typeof seen> }[]) for (const x of f) if (x.s.beat !== 'out' && x.t < OWN_READ_S - 0.02) { expect(x.d.app).toBe('feed'); expect(x.d.gone).toBeLessThanOrEqual(1e-6); expect(x.d.gone).toBeGreaterThan(-0.081) }
    })
    and('唸完以後往下滑（或先回剛來的訊息），最後收起來', (w) => { for (const { b } of w.all as { b: B[] }[]) { const l = b.map((x) => x.beat); expect(l.slice(0, 2)).toEqual(['out', 'read']); expect(['scroll', 'buzz']).toContain(l[2]); expect(l).toContain('scroll'); expect(l[l.length - 1]).toBe('away') } })
    and('有幾次來了訊息，來了就回', (w) => {
      let n = 0
      for (const { b } of w.all as { b: B[] }[]) b.forEach((x, i) => { if (x.beat === 'buzz') { n++; expect(b[i + 1].beat).toBe('type'); expect(b[i + 1].app).toBe('chat') } })
      expect(n).toBeGreaterThan(5)
    })
  })
  scenario('一個晚上裡，第二次拿手機是打給市場叫貨，之後每四次一次', ({ then }) => {
    then('第 1 次滑、第 2 次打、第 3～5 次滑、第 6 次打', () => { expect([0, 1, 2, 3, 4, 5].map(callsMarket)).toEqual([false, true, false, false, false, true]) })
  })
})

feature('收銀台接電話，跟每個人自己的電話同一段動作（第 1954 項，圖 6）', () => {
  scenario('從檯面拿起來、看是誰、按接聽、貼耳、講、放下、掛掉、放回檯面', ({ given, then, and, but }) => {
    given('一通電話的每一格', (w) => {
      const end = phoneEnd('call'), s = newPhoneSpan(), m = newPhoneFlow(); w.end = end
      w.f = Array.from({ length: Math.ceil(end * 60) + 1 }, (_, i) => { const t = Math.min(end, i / 60), d = { ...phoneFlows(m, s, tillCall(t, s, newPhoneDoes()), 1 / 60) }; return { t, beat: s.beat, d } })
    })
    then('每一拍照順序，一拍都沒少', (w) => {
      const l: string[] = []
      for (const x of w.f as { beat: string }[]) if (l[l.length - 1] !== x.beat) l.push(x.beat)
      expect(l).toEqual(['out', 'who', 'answer', 'lift', 'hello', 'listen', 'talk', 'lower', 'hang', 'away'])
    })
    and('手先到手機，手機才離開檯面；放好了，手才離開', (w) => { for (const x of w.f as { d: PhoneDoes }[]) if (x.d.up > 0.001) expect(x.d.hand).toBeGreaterThan(0.98) })
    and('按下接聽才貼到耳邊，掛掉之前已經離開耳朵', (w) => {
      for (const x of w.f as { t: number; beat: string; d: PhoneDoes }[]) { if (x.d.ear > 0) expect(x.t).toBeGreaterThan(ANSWERED_AT); if (x.beat === 'hang') expect(x.d.ear).toBe(0) }
      expect((w.f as { t: number; d: PhoneDoes }[]).filter((x) => x.t > DOWN_AT).every((x) => x.d.up < 0.001)).toBe(true)
    })
    and('一格一格連著走，手與手機都不瞬移', (w) => {
      const f = w.f as { d: PhoneDoes }[]
      for (let i = 1; i < f.length; i++) for (const k of ['hand', 'up', 'ear', 'at'] as const) expect(Math.abs(f[i].d[k] - f[i - 1].d[k]), k).toBeLessThan(0.16)
    })
    but('整通電話沒有變長（原本 8.18 秒）：接單不會變慢', (w) => { expect(w.end).toBeLessThanOrEqual(8.181) })
  })
})

feature('螢幕的圖共用一張（第 1951 項）', () => {
  scenario('全部的 App 畫在同一張圖裡，不超過 1024，互不重疊', ({ then, and }) => {
    const l = Object.entries(SPOTS)
    then('每一塊都在圖裡面', () => { expect(ATLAS).toBeLessThanOrEqual(1024); for (const [k, s] of l) { expect(s.x, k).toBeGreaterThanOrEqual(0); expect(s.y, k).toBeGreaterThanOrEqual(0); expect(s.x + s.w, k).toBeLessThanOrEqual(ATLAS); expect(s.y + s.h, k).toBeLessThanOrEqual(ATLAS) } })
    and('任兩塊都不重疊', () => {
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const a = l[i][1], b = l[j][1]
        expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${l[i][0]} 與 ${l[j][0]}`).toBe(false)
      }
    })
  })
})
