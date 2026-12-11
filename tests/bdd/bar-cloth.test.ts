import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLOTH_WORTH, barReady, layJob, prepStart, wipeJob, type BarRound } from '@/game/service/barPrep'
import {
  CLOTH_DUE, CLOTH_MUST, CLOTH_PEGS, CLOTH_WASH, CLOTH_WASH_S, DRY_MIN, HOOK_BEAT, WAIST_BEAT, WAIST_S, clothAny, clothNeed, clothOf, clothPick, clothRoll, clothWashed, clothWet, clothsHeld,
  hookAt, hookLen, newCloths, newHookAt, ragTurn, waistMoved, waistReach, type Cloth, type Rag,
} from '@/game/service/barCloth'
import { CLEAR_BEAT, clearStart, clothInHand } from '@/game/service/barWipe'
import { nextChore } from '@/game/service/plates'

// (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」)

/** the list says where each cloth is once: how many are on their pegs and how many each server has */
const count = (list: Cloth[], who: number) => list.filter((c) => c.by === who && c.kind === 'table').length

// The getting ready as the floor's servers go about it, a step of 0.05 s at a time: a bar of places one unit apart, each server's place by their
// end of it, the pegs PEGS along from place 0; walking a unit a second; one at a time at the pegs; wiping a place 1.5 s, laying one 1.75 s
const PEGS = -6
type Stage = 'idle' | 'toPegs' | 'take' | 'wipeGo' | 'wipe' | 'layGo' | 'lay' | 'home'
type Event = { t: number; who: number; kind: 'take' | 'wipe' | 'lay'; n: number }
type Who = { home: number; from: number; at: number; stage: Stage; left: number; seat: number }
function prep(seats: number, who: { home: number; from?: number }[]) {
  const away = new Set<number>(), wiped = new Set<number>(), cloths = newCloths()
  for (let s = 0; s < seats; s++) away.add(s)
  const ws: Who[] = who.map((w) => ({ home: w.home, from: w.from ?? 0, at: w.home, stage: 'idle', left: 0, seat: -1 }))
  const ev: Event[] = [], clash: string[] = []
  let me = 0
  const r: BarRound = { seats, away, wiped, claimed: (s) => ws.some((w, i) => i !== me && w.seat === s), far: (s) => Math.abs(ws[me].at - s) }
  const go = (w: Who, to: number, stage: Stage, seat = -1) => { w.left = Math.abs(w.at - to); w.at = to; w.stage = stage; w.seat = seat }
  const on = (w: Who, n: number, stage: Stage) => { if (n >= 0) go(w, n, stage, n); else go(w, w.home, 'home') }
  for (let t = 0; t < 600; t += 0.05) {
    ws.forEach((w, i) => {
      me = i
      if (t < w.from) return
      if (w.stage === 'idle') {
        const free = !ws.some((x, j) => j !== i && (x.stage === 'toPegs' || x.stage === 'take'))
        const what = prepStart(r, clothOf(cloths, i, 'table') >= 0, free, ws.some((x, j) => j !== i && (x.stage === 'wipeGo' || x.stage === 'wipe')))
        if (what === 'cloth') go(w, PEGS, 'toPegs')
        else if (what === 'wipe') on(w, wipeJob(r), 'wipeGo')
        else if (what === 'papers') on(w, layJob(r), 'layGo')
        return
      }
      w.left -= 0.05
      if (w.left > 1e-9) return
      if (w.stage === 'toPegs') { w.stage = 'take'; w.left = hookLen(false, true) }
      else if (w.stage === 'wipeGo') { w.stage = 'wipe'; w.left = 1.5 }
      else if (w.stage === 'layGo') { w.stage = 'lay'; w.left = 1.75 }
      else if (w.stage === 'home') w.stage = 'idle'
      else if (w.stage === 'take') {
        const n = clothPick(cloths, 'table', 0)
        cloths[n].by = i
        ev.push({ t, who: i, kind: 'take', n })
        on(w, wipeJob(r), 'wipeGo')
      } else if (w.stage === 'wipe') {
        wiped.add(w.seat)
        ev.push({ t, who: i, kind: 'wipe', n: w.seat })
        w.seat = -1
        on(w, wipeJob(r), 'wipeGo')
      } else {
        away.delete(w.seat)
        ev.push({ t, who: i, kind: 'lay', n: w.seat })
        w.seat = -1
        on(w, layJob(r), 'layGo')
      }
    })
    const at = ws.filter((w) => w.stage === 'toPegs' || w.stage === 'take').length
    if (at > 1) clash.push(`${t.toFixed(2)}: ${at} at the pegs`)
    const seat = ws.map((w) => w.seat).filter((s) => s >= 0)
    if (new Set(seat).size !== seat.length) clash.push(`${t.toFixed(2)}: ${seat.join(',')}`)
  }
  return { r, wiped, ev, clash, cloths }
}
const of = (ev: Event[], kind: Event['kind'], who?: number) => ev.filter((e) => e.kind === kind && (who === undefined || e.who === who))

/** an evening of two floor servers, a minute at a time: a place to clear every `every` minutes; clearing one takes 6, washing the cloth and changing it
 * at the pegs 16 (the first two cloths along theirs as it begins) */
function evening(o: { every: number; minutes: number }) {
  const list = newCloths(), free = [0, 0], from = 16 * 60
  const log = { cleared: 0, washed: [0, 0], took: [] as { n: number; wet: number }[], most: 0, wrong: [] as string[], kept: 0 }
  for (const who of [0, 1]) list[clothPick(list, 'table', from)].by = who
  let dirty = 0
  for (let now = from; now < from + o.minutes; now++) {
    if (now % o.every === 0) dirty++
    for (const who of [0, 1]) {
      if (now < free[who]) continue
      const mine = clothOf(list, who, 'table')
      const chore = nextChore({ duty: who ? 'dish' : 'floor', serve: false, dirty, dirtyAge: 99, sink: 0, rack: 30, dryer: { n: 0, left: null }, cloth: clothNeed(list, who) })
      if (chore === 'clear') { dirty--; log.cleared++; list[mine].used++; log.most = Math.max(log.most, list[mine].used); free[who] = now + 6 }
      if (chore === 'cloth') {
        clothWashed(list[mine], now)
        log.washed[who]++
        const dry = clothPick(list, 'table', now)
        if (dry >= 0) { log.took.push({ n: dry, wet: clothWet(list[dry], now) }); list[mine].by = -1; list[dry].by = who } else log.kept++
        free[who] = now + 16
      }
      if (count(list, who) !== 1) log.wrong.push(`${now}: ${who} has ${count(list, who)}`)
    }
  }
  return { list, log, end: from + o.minutes }
}

feature('抹布都掛在倉庫的掛勾上：要用從那裡拿、塞在腰上，髒了拿到流理台洗，洗好掛回去晾乾', () => {
  scenario('掛勾上有擦桌子的和擦地的，各掛各的', ({ given, when, then, and, but }) => {
    given('開店前，抹布都在掛勾上、都是乾的', (w) => { w.list = newCloths() })
    then('擦桌子的 4 條、擦地的 2 條', () => {
      expect(CLOTH_PEGS.filter((k) => k === 'table').length).toBe(4)
      expect(CLOTH_PEGS.filter((k) => k === 'floor').length).toBe(2)
    })
    when('兩位外場先後來拿擦桌子的', (w) => { for (const who of [0, 1]) w.list[clothPick(w.list, 'table', 0)].by = who })
    then('各有一條，不是同一條', (w) => {
      expect(clothOf(w.list, 0, 'table')).toBeGreaterThanOrEqual(0)
      expect(clothOf(w.list, 1, 'table')).toBeGreaterThanOrEqual(0)
      expect(clothOf(w.list, 0, 'table')).not.toBe(clothOf(w.list, 1, 'table'))
    })
    and('杯子打破時拿的是擦地的，腰上擦桌子的那條不會拿去擦地', (w) => {
      const n = clothPick(w.list, 'floor', 0)
      expect(CLOTH_PEGS[n]).toBe('floor')
      w.list[n].by = 0
      expect(CLOTH_PEGS[clothOf(w.list, 0, 'table')]).toBe('table')
      expect(clothOf(w.list, 0, 'floor')).toBe(n)
    })
    but('四條擦桌子的都拿走了，也不會拿擦地的去擦桌子', (w) => {
      for (const c of w.list as Cloth[]) if (c.kind === 'table') c.by = 9
      expect(clothPick(w.list, 'table', 0)).toBe(-1)
    })
  })

  scenario('開店前一位外場：去掛勾拿一條，一路擦完，抹布塞回腰上，不用再跑一趟掛回去，直接拿紙去鋪', ({ when, then, and }) => {
    when('只有一位外場準備 8 個位置', (w) => { w.p = prep(8, [{ home: -1 }]) })
    then('8 個位置都擦過、都鋪了新紙', (w) => { expect(w.p.wiped.size).toBe(8); expect(barReady(w.p.r)).toBe(true) })
    and('抹布只拿一次，在擦第一個位置以前', (w) => {
      expect(of(w.p.ev, 'take').length).toBe(1)
      expect(of(w.p.ev, 'take')[0].t).toBeLessThan(of(w.p.ev, 'wipe')[0].t)
    })
    and('準備好以後抹布還在他身上，開店後接著用', (w) => { expect(clothOf(w.p.cloths, 0, 'table')).toBe(of(w.p.ev, 'take')[0].n) })
  })

  scenario('兩位外場同時要開始：掛勾前一次一個人，先去的拿到了，另一位才去，各拿一條', ({ when, then, and }) => {
    when('兩位同一刻開始', (w) => { w.p = prep(8, [{ home: -1 }, { home: 8 }]) })
    then('沒有兩個人擠在掛勾前，也沒有兩個人在同一個位置', (w) => { expect(w.p.clash).toEqual([]) })
    and('兩人各拿一次，不是同一條', (w) => {
      const takes = of(w.p.ev, 'take')
      expect(takes.map((e: Event) => e.who).sort()).toEqual([0, 1])
      expect(takes[0].n).not.toBe(takes[1].n)
    })
    and('每個位置都先擦過才鋪紙', (w) => {
      expect(barReady(w.p.r)).toBe(true)
      for (const e of of(w.p.ev, 'lay')) expect(of(w.p.ev, 'wipe').find((x: Event) => x.n === e.n)!.t).toBeLessThan(e.t)
    })
  })

  scenario('晚到的那位：先到的快擦完了，就先鋪紙，不為了一兩個位置跑一趟掛勾', ({ given, then, and, but }) => {
    given('8 個位置擦好 6 個，另一位正在擦剩下的', (w) => {
      w.r = { seats: 8, away: new Set([0, 1, 2, 3, 4, 5, 6, 7]), wiped: new Set([0, 1, 2, 3, 4, 5]), claimed: (s: number) => s === 6, far: (s: number) => s } as BarRound
    })
    then('身上沒有抹布的：拿紙去鋪擦好的', (w) => { expect(prepStart(w.r, false, true, true)).toBe('papers') })
    and(`還有 ${CLOTH_WORTH} 個以上沒人擦：去拿抹布一起擦`, (w) => { expect(prepStart({ ...w.r, wiped: new Set([0, 1, 2, 3]) }, false, true, true)).toBe('cloth') })
    and('沒有人在擦：剩一個也要去拿', (w) => { expect(prepStart({ ...w.r, claimed: () => false, wiped: new Set([0, 1, 2, 3, 4, 5, 6]) }, false, true, false)).toBe('cloth') })
    and('身上有抹布的：接著去擦', (w) => { expect(prepStart(w.r, true, true, true)).toBe('wipe') })
    but('去掛勾的路上有別人：先鋪紙，沒有紙可鋪就等一下', (w) => {
      expect(prepStart({ ...w.r, wiped: new Set([0, 1, 2, 3]) }, false, false, true)).toBe('papers')
      expect(prepStart({ ...w.r, wiped: new Set<number>() }, false, false, true)).toBeNull()
    })
    and('都擦了、都鋪了，就沒事做', (w) => { expect(prepStart({ ...w.r, away: new Set<number>(), wiped: new Set([0, 1, 2, 3, 4, 5, 6, 7]) }, true, true, false)).toBeNull() })
  })

  scenario(`擦過 ${CLOTH_DUE} 個座位，有空就拿去洗；擦過 ${CLOTH_MUST} 個還沒空，也先洗再擦下一個`, ({ given, then, and }) => {
    given('一位外場腰上有一條', (w) => { w.list = newCloths(); w.list[0].by = 0 })
    then('剛拿的不用洗', (w) => { expect(clothNeed(w.list, 0)).toBeUndefined() })
    and(`擦過 ${CLOTH_DUE} 個：該洗了`, (w) => { w.list[0].used = CLOTH_DUE; expect(clothNeed(w.list, 0)).toBe('due') })
    and(`擦過 ${CLOTH_MUST} 個：先洗再說`, (w) => { w.list[0].used = CLOTH_MUST; expect(clothNeed(w.list, 0)).toBe('must') })
    and('身上沒有的（剛接班）：要先去拿', (w) => { expect(clothNeed(w.list, 1)).toBe('none') })
  })

  scenario('洗好的掛回自己的掛勾晾，換一條乾的；濕的不會被拿走', ({ given, when, then, and }) => {
    given('一位外場的抹布擦了 8 個座位，16:40 在流理台洗好擰乾', (w) => {
      w.list = newCloths(); w.now = 16 * 60 + 40
      w.list[0].by = 0; w.list[0].used = 8
      clothWashed(w.list[0], w.now)
    })
    when('掛回去，拿另一條', (w) => { w.list[0].by = -1; w.next = clothPick(w.list, 'table', w.now); w.list[w.next].by = 0 })
    then('拿的是乾的那條，不是剛掛上去的', (w) => { expect(w.next).not.toBe(0); expect(clothWet(w.list[w.next], w.now)).toBe(0) })
    and('剛洗好的是乾淨的、整條濕的，慢慢變乾', (w) => {
      expect(w.list[0].used).toBe(0)
      expect(clothWet(w.list[0], w.now)).toBe(1)
      expect(clothWet(w.list[0], w.now + DRY_MIN / 2)).toBeCloseTo(0.5, 9)
    })
    and('還沒乾以前，別人來也拿不到它', (w) => {
      const two = (w.list as Cloth[]).map((c, n) => (n ? { ...c, by: c.kind === 'table' ? 9 : -1 } : { ...c }))
      expect(clothPick(two, 'table', w.now + DRY_MIN - 1)).toBe(-1)
      expect(clothPick(two, 'table', w.now + DRY_MIN)).toBe(0)
    })
  })

  scenario('一個晚上：每個人身上一直有一條，拿的都是乾的，四條輪著用', ({ when, then, and }) => {
    when('兩位外場從 16:00 做到 04:00，每 8 分鐘有一個座位要收', (w) => { w.e = evening({ every: 8, minutes: 720 }) })
    then('座位都收得完', (w) => { expect(w.e.log.cleared).toBeGreaterThanOrEqual(88) })
    and('每一刻每個人都剛好一條', (w) => { expect(w.e.log.wrong).toEqual([]) })
    and('拿的都是乾的', (w) => { expect(w.e.log.took.length).toBeGreaterThan(0); for (const t of w.e.log.took) expect(t.wet).toBe(0) })
    and('一條最多擦到該洗的時候，不會一直用髒的', (w) => { expect(w.e.log.most).toBeLessThanOrEqual(CLOTH_DUE + 2) })
    and('四條都輪到用，不會有一條一直掛著', (w) => { expect(new Set([0, 1, ...w.e.log.took.map((t: { n: number }) => t.n)]).size).toBe(4) })
  })

  scenario(`忙到沒有空檔的晚上：擦到 ${CLOTH_MUST} 個座位就會去洗`, ({ when, then }) => {
    when('座位收不完，兩位外場一直有桌子要收', (w) => { w.e = evening({ every: 1, minutes: 360 }) })
    then('兩個人都洗過，沒有一條擦超過', (w) => {
      expect(Math.min(...w.e.log.washed)).toBeGreaterThan(0)
      expect(w.e.log.most).toBeLessThanOrEqual(CLOTH_MUST)
    })
  })

  scenario('掛勾上的都還濕著：洗好的那條自己留著用，不會空手', ({ given, when, then }) => {
    given('另外三條都剛洗好掛著', (w) => { w.list = newCloths(); w.now = 1000; w.list[0].by = 0; for (const n of [1, 2, 3]) clothWashed(w.list[n], w.now - 5) })
    when('他也洗好了', (w) => { clothWashed(w.list[0], w.now); w.next = clothPick(w.list, 'table', w.now) })
    then('沒有乾的可換，他那條還是他的，洗乾淨了接著用', (w) => {
      expect(w.next).toBe(-1)
      expect(clothOf(w.list, 0, 'table')).toBe(0)
      expect(clothNeed(w.list, 0)).toBeUndefined()
    })
  })

  scenario('接連打破杯子，兩條擦地的都還濕著：拿比較乾的那條，不會空手去擦', ({ given, then, and, but }) => {
    given('一條 40 分鐘前掛回來，一條剛掛回來', (w) => { w.list = newCloths(); w.now = 1000; clothWashed(w.list[4], w.now - 40); clothWashed(w.list[5], w.now) })
    then('拿比較乾的那條', (w) => { expect(clothPick(w.list, 'floor', w.now)).toBe(-1); expect(clothAny(w.list, 'floor', w.now)).toBe(4) })
    and('那條有人拿走了，就拿另一條', (w) => { w.list[4].by = 0; expect(clothAny(w.list, 'floor', w.now)).toBe(5) })
    and('有乾的就拿乾的', (w) => { w.list[4].by = -1; expect(clothWet(w.list[5], w.now + DRY_MIN + 1)).toBe(0); w.list[5].dryAt = w.now - 1; expect(clothAny(w.list, 'floor', w.now)).toBe(5) })
    but('擦桌子的再乾也不會拿去擦地', (w) => { w.list[4].by = 0; w.list[5].by = 1; expect(clothAny(w.list, 'floor', w.now)).toBe(-1) })
  })

  scenario('打烊：各自洗好掛回去，隔天開店前全部都乾了', ({ given, when, then, and }) => {
    given('營業一晚', (w) => { w.e = evening({ every: 8, minutes: 720 }) })
    when('05:00 兩位都洗好、掛回去', (w) => { for (const c of w.e.list as Cloth[]) if (c.by >= 0) { clothWashed(c, w.e.end + 60); c.by = -1 } })
    then('六條都在掛勾上，都是乾淨的', (w) => { for (const c of w.e.list as Cloth[]) { expect(c.by).toBe(-1); expect(c.used).toBe(0) } })
    and('隔天 15:50 全部都乾了', (w) => { const next = 1440 + 15 * 60 + 50; for (const c of w.e.list as Cloth[]) expect(clothWet(c, next)).toBe(0) })
  })

  scenario('重新開始（時間回到第一天）：濕的最多再等一次晾乾的時間，不會永遠晾不乾', ({ given, when, then }) => {
    given('第五天洗的', (w) => { w.list = newCloths(); clothWashed(w.list[0], 5 * 1440) })
    when('時間回到第一天 15:50', (w) => { w.now = 950; clothsHeld(w.list, w.now) })
    then(`${DRY_MIN} 分鐘後就乾了`, (w) => { expect(clothWet(w.list[0], w.now)).toBe(1); expect(clothWet(w.list[0], w.now + DRY_MIN)).toBe(0) })
  })

  scenario('在掛勾前：先把洗好的掛上去，同一隻手再過去拿乾的，收到腰上', ({ when, then, and }) => {
    when('掛一條、拿一條，每百分之一秒看一次', (w) => {
      w.len = hookLen(true, true)
      w.at = Array.from({ length: Math.ceil(w.len * 100) + 1 }, (_, i) => ({ t: i / 100, ...hookAt(i / 100, true, true, newHookAt()) }))
    })
    then('手先到自己的掛勾，再到乾的那條，最後收回來', (w) => {
      const way = (w.at as { from: number; to: number }[]).map((a) => `${a.from}${a.to}`).filter((x, i, l) => x !== l[i - 1])
      expect(way).toEqual(['01', '12', '23'])
    })
    and('放手那一刻洗好的才在掛勾上，抓住那一刻乾的才離開掛勾；中間不會一手拿兩條', (w) => {
      const hung = w.at.find((a: { hung: boolean }) => a.hung).t, took = w.at.find((a: { took: boolean }) => a.took).t
      expect(hung).toBeGreaterThan(HOOK_BEAT.reach)
      expect(hung).toBeLessThan(HOOK_BEAT.reach + HOOK_BEAT.hold)
      expect(took).toBeGreaterThan(hung + HOOK_BEAT.over)
    })
    and('手一路連著走，不會跳', (w) => {
      const pos = (a: { from: number; to: number; k: number }) => a.from + (a.to - a.from) * a.k
      for (let i = 1; i < w.at.length; i++) expect(Math.abs(pos(w.at[i]) - pos(w.at[i - 1]))).toBeLessThan(0.06)
      expect(pos(w.at[w.at.length - 1])).toBeCloseTo(3, 3)
    })
  })

  scenario('只拿一條（開店前）或只掛一條（打烊）：一次就好，比較快', ({ then, and }) => {
    then('拿：伸過去、抓住、收到腰上', () => {
      const a = newHookAt()
      expect(hookAt(0, false, true, a).took).toBe(false)
      expect(hookAt(HOOK_BEAT.reach, false, true, a).k).toBeCloseTo(1, 9)
      expect(a.took).toBe(false)
      expect(hookAt(HOOK_BEAT.reach + HOOK_BEAT.hold, false, true, a).took).toBe(true)
      expect(hookAt(hookLen(false, true), false, true, a)).toMatchObject({ from: 1, to: 3, hung: false, took: true })
      expect(a.k).toBeCloseTo(1, 9)
    })
    and('掛：伸過去、掛上、手收回來', () => {
      const a = newHookAt()
      expect(hookAt(HOOK_BEAT.reach, true, false, a).hung).toBe(false)
      expect(hookAt(HOOK_BEAT.reach + HOOK_BEAT.hold, true, false, a)).toMatchObject({ hung: true, took: false })
    })
    and('比又掛又拿快', () => { expect(hookLen(false, true)).toBeLessThan(hookLen(true, true)); expect(hookLen(true, false)).toBe(hookLen(false, true)) })
  })

  scenario('擦桌子時手伸到腰上才把抹布抽出來，擦完手回到腰上才塞回去', ({ given, when, then, and }) => {
    given('抹布塞在腰上', (w) => { w.rag = { out: false, t: WAIST_S } as Rag })
    when('要擦了，每百分之一秒看一次', (w) => {
      ragTurn(w.rag, true)
      w.at = Array.from({ length: Math.round(WAIST_S * 100) + 1 }, (_, i) => ({ t: i / 100, hand: waistReach(i / 100), cloth: waistMoved(i / 100) }))
    })
    then('手到腰上以前抹布沒有動，手在腰上那一刻才抽出來', (w) => {
      for (const a of w.at) if (a.cloth > 0 && a.cloth < 1) expect(a.hand).toBeGreaterThan(0.75)
      expect(waistMoved(WAIST_BEAT.to - WAIST_BEAT.grab / 2)).toBeCloseTo(0, 9)
      expect(waistMoved(WAIST_BEAT.to + WAIST_BEAT.grab / 2)).toBeCloseTo(1, 9)
    })
    and('抽出來以後手離開腰，抹布在手上', (w) => { expect(w.at[w.at.length - 1].hand).toBeCloseTo(0, 9); expect(w.at[w.at.length - 1].cloth).toBe(1) })
    and('跟收桌子的節奏對得上：收桌子時說抹布在手上，正是它在腰上換手的那一刻', () => {
      expect(CLEAR_BEAT.cloth).toBeCloseTo(WAIST_S, 9)
      for (const [step, out] of [['cloth', true], ['paper', false]] as const) {
        expect(clothInHand(clearStart(step) + WAIST_BEAT.to - 0.01)).toBe(!out)
        expect(clothInHand(clearStart(step) + WAIST_BEAT.to + 0.01)).toBe(out)
      }
    })
  })

  scenario('抽到一半又不擦了（或塞到一半又要擦）：手和抹布都不會跳，最後都在該在的地方', ({ then, and }) => {
    const hand = (r: Rag) => waistReach(r.t), cloth = (r: Rag) => (r.out ? waistMoved(r.t) : 1 - waistMoved(r.t))
    /** the most the hand and the cloth go in a hundredth of a second, changing their mind `at` into it (and back again `again` later) */
    const turn = (out: boolean, at: number, again?: number) => {
      const r: Rag = { out, t: WAIST_S }
      let most = 0, want = !out
      for (let i = 0; i < 200; i++) {
        const t = i / 100, h = hand(r), c = cloth(r)
        if (Math.abs(t - at) < 1e-9) want = !want
        if (again !== undefined && Math.abs(t - at - again) < 1e-9) want = !want
        ragTurn(r, want)
        // (turning about, neither's moved yet)
        expect(hand(r)).toBeCloseTo(h, 6)
        expect(cloth(r)).toBeCloseTo(c, 6)
        r.t += 0.01
        most = Math.max(most, Math.abs(hand(r) - h) * WAIST_BEAT.to, Math.abs(cloth(r) - c) * WAIST_BEAT.grab)
      }
      return { most, out: r.out, want, hand: hand(r), cloth: cloth(r) }
    }
    then('任何一刻改變主意都一樣', () => {
      for (const out of [false, true]) for (let i = 0; i <= 60; i++) {
        const e = turn(out, i / 100)
        expect(e.most).toBeLessThan(0.0101)
        expect(e).toMatchObject({ out: e.want, hand: 0, cloth: e.want ? 1 : 0 })
      }
    })
    and('又改回來也一樣', () => {
      for (const out of [false, true]) for (let i = 0; i <= 50; i += 3) for (let j = 1; j <= 40; j += 3) {
        const e = turn(out, i / 100, j / 100)
        expect(e.most).toBeLessThan(0.0101)
        expect(e).toMatchObject({ out: e.want, hand: 0, cloth: e.want ? 1 : 0 })
      }
    })
  })

  scenario('剛來的外場，掛勾上擦桌子的都還濕著：拿比較乾的那條，不會沒有抹布收桌子', ({ given, then }) => {
    given('四條都洗過，一條 60 分鐘前，其他剛洗好', (w) => { w.list = newCloths(); w.now = 1000; for (const n of [0, 1, 2, 3]) clothWashed(w.list[n], n === 2 ? w.now - 60 : w.now) })
    then('拿 60 分鐘前洗的那條', (w) => { expect(clothPick(w.list, 'table', w.now)).toBe(-1); expect(clothAny(w.list, 'table', w.now)).toBe(2) })
  })

  scenario('在流理台洗：先在水裡搓，最後擰成一條', ({ then, and }) => {
    then('搓的時候是攤開的', () => { expect(clothRoll(0)).toBe(0); expect(clothRoll(CLOTH_WASH.rub)).toBe(0) })
    and('最後擰成一條，擰緊了才離開', () => { expect(clothRoll(CLOTH_WASH.rub + CLOTH_WASH.wring * 0.5)).toBe(1); expect(clothRoll(CLOTH_WASH_S)).toBe(1) })
  })
})
