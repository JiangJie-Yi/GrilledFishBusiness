import { expect } from 'vitest'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { gripAt } from '@/game/world/doorHands'
import { feature, scenario } from './bdd'
import {
  BATH_GAP, BATH_MIN, OFF_BATH_AT, OWNER_BATH, afterBath, atBathDoor, bathBeat, bathDoor, bathOf, bathedTonight, behindDoor, bookBath, changePuff, inYukata,
  newBathQueue, offBath, rebookBath, soakLength, type BathNow, type BathPhase, type BathQueue, type BathSlot, type BathWay,
} from '@/game/staff/dormBath'

// (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」)
/** the phases one goes through in their turn, each once, in order (sampled finely) */
function phasesOf(len: number, way: BathWay) {
  const seen: BathPhase[] = []
  for (let t = 0; t <= len + 1; t += 0.02) {
    const b = bathBeat(t, len, way)
    if (seen[seen.length - 1] !== b.phase) seen.push(b.phase)
  }
  return seen
}
const SEAT: BathWay = { from: 'seat', walk: 3.2 }
const STAIR: BathWay = { from: 'stair', walk: 0.85, back: 0.85 }

feature('下班後輪流洗澡：一次一個人，等的人先做別的事', () => {
  scenario('兩個住宿的員工和老闆差不多同時準備好：輪流洗，前一個出來、隔一下下一個才去', ({ given, when, then, and }) => {
    given('今晚還沒有人洗過', (w) => { w.q = newBathQueue() })
    when('員工 A、員工 B、老闆依序準備好（幾乎同時）', (w) => {
      const q = w.q as BathQueue
      w.a = bookBath(q, 'a', 100)
      w.b = bookBath(q, 'b', 100.5)
      w.o = bookBath(q, 'owner', 101)
    })
    then('先準備好的先洗', (w) => {
      const [a, b, o] = [w.a, w.b, w.o] as BathSlot[]
      expect(a.from).toBe(100)
      expect(b.from).toBeGreaterThan(a.from)
      expect(o.from).toBeGreaterThan(b.from)
    })
    and('沒有兩個人同時在浴室，下一個在前一個出來之後隔一段時間才去', (w) => {
      const [a, b, o] = [w.a, w.b, w.o] as BathSlot[]
      expect(b.from).toBeGreaterThanOrEqual(a.to + BATH_GAP)
      expect(o.from).toBeGreaterThanOrEqual(b.to + BATH_GAP)
    })
    and('每個人洗一樣久', (w) => {
      for (const s of [w.a, w.b, w.o] as BathSlot[]) expect(s.to - s.from).toBe(BATH_MIN)
    })
  })

  scenario('浴室空著，準備好就馬上去洗', ({ given, when, then }) => {
    given('員工 A 已經洗完很久了', (w) => { w.q = newBathQueue(); bookBath(w.q as BathQueue, 'a', 100) })
    when('老闆兩個鐘頭後才準備好', (w) => { w.o = bookBath(w.q as BathQueue, 'owner', 220) })
    then('不用等', (w) => { expect((w.o as BathSlot).from).toBe(220) })
  })

  scenario('老闆在樓下忙到錯過自己的時段：重新排在別人後面，不擋到別人，也不用白等自己原本的時段', ({ given, when, then, and }) => {
    given('員工 A 排在前面，老闆排在 A 後面', (w) => {
      const q = newBathQueue()
      w.q = q
      w.a = bookBath(q, 'a', 100)
      w.o = bookBath(q, OWNER_BATH, 101)
    })
    when('老闆的時段過了一半才忙完', (w) => {
      const o = w.o as BathSlot
      w.again = rebookBath(w.q as BathQueue, OWNER_BATH, o.from + 13)
    })
    then('從他現在準備好的時候洗（浴室已經空了）', (w) => {
      const o = w.o as BathSlot
      expect((w.again as BathSlot).from).toBe(o.from + 13)
    })
    and('還是在 A 出來、隔一段時間之後', (w) => {
      expect((w.again as BathSlot).from).toBeGreaterThanOrEqual((w.a as BathSlot).to + BATH_GAP)
    })
    and('之後才排的人排在他新的時段後面', (w) => {
      const b = bookBath(w.q as BathQueue, 'b', 102, 102)
      expect(b.from).toBeGreaterThanOrEqual((w.again as BathSlot).to + BATH_GAP)
    })
  })

  scenario('一個人一晚只洗一次，隔天晚上再洗', ({ given, when, then, and }) => {
    given('員工 A 今晚排了', (w) => { w.q = newBathQueue(); w.first = bookBath(w.q as BathQueue, 'a', 300) })
    when('同一晚又問一次', (w) => { w.again = bookBath(w.q as BathQueue, 'a', 320, 320) })
    then('還是同一個時段', (w) => { expect(w.again).toEqual(w.first) })
    and('洗完以後算洗過了；還沒輪到、正在洗都不算', (w) => {
      const q = w.q as BathQueue, s = w.first as BathSlot
      expect(bathedTonight(q, 'a', s.from - 1)).toBe(false)
      expect(bathedTonight(q, 'a', s.from + 5)).toBe(false)
      expect(bathedTonight(q, 'a', s.to + 1)).toBe(true)
    })
    and('隔天晚上下班再排，是新的時段', (w) => {
      const q = w.q as BathQueue
      const next = bookBath(q, 'a', 300 + 1440, 300 + 1440)
      expect(next.from).toBe(300 + 1440)
      expect(bathOf(q, 'a', 300 + 1440)).toEqual(next)
    })
  })

  scenario('從坐墊起身去洗：起身、走到門口、拉開門、進去、關門、脫衣、泡澡、出浴換浴衣、開門、出來、關門', ({ then }) => {
    then('照這個順序，每一段都有', () => {
      expect(phasesOf(BATH_MIN, SEAT)).toEqual(['rise', 'walk', 'open', 'in', 'shut', 'strip', 'soak', 'dress', 'reopen', 'out', 'reshut', 'done'])
    })
  })

  scenario('老闆從店裡上樓來洗：先爬樓梯，洗完走回樓梯口下樓，時間到就回到店裡', ({ then, and }) => {
    then('先爬樓梯、最後下樓', () => {
      expect(phasesOf(BATH_MIN, STAIR)).toEqual(['climb', 'walk', 'open', 'in', 'shut', 'strip', 'soak', 'dress', 'reopen', 'out', 'reshut', 'back', 'down', 'done'])
    })
    and('時段一到就下完樓梯了', () => {
      expect(bathBeat(BATH_MIN, BATH_MIN, STAIR).phase).toBe('done')
      expect(bathBeat(BATH_MIN - 0.05, BATH_MIN, STAIR).phase).toBe('down')
    })
  })

  scenario('泡澡的時間夠長，看得到人泡在浴缸裡', ({ then }) => {
    then('從坐墊去、從樓下上來，都泡得到十分鐘以上（照遊戲的時鐘）', () => {
      expect(soakLength(BATH_MIN, SEAT)).toBeGreaterThanOrEqual(10)
      expect(soakLength(BATH_MIN, STAIR)).toBeGreaterThanOrEqual(10)
    })
  })

  scenario('門只在進出的時候開著；有人在裡面時是關著的', ({ then, and }) => {
    const all: BathNow[] = []
    for (let t = 0; t <= BATH_MIN; t += 0.05) all.push({ ...bathBeat(t, BATH_MIN, SEAT) })
    then('走過去的路上、泡澡的時候都是關的', () => {
      for (const b of all) if (b.phase === 'walk' || b.phase === 'rise' || behindDoor(b)) expect(bathDoor(b)).toBe(0)
    })
    and('拉開的時候從關到開，走進去、走出來時整個開著，關上時從開到關', () => {
      const open = all.filter((b) => b.phase === 'open').map((b) => bathDoor(b))
      expect(open[0]).toBeLessThan(0.1)
      expect(open[open.length - 1]).toBeGreaterThan(0.9)
      for (const b of all) if (b.phase === 'in' || b.phase === 'out') expect(bathDoor(b)).toBe(1)
      const shut = all.filter((b) => b.phase === 'reshut').map((b) => bathDoor(b))
      expect(shut[0]).toBeGreaterThan(0.9)
      expect(shut[shut.length - 1]).toBeLessThan(0.1)
    })
    and('手碰到門把以前門不動，門跟著手走；放手以後自己滑到底，沒有一格跳開（第 2026 項）', () => {
      const m = CREW_MOTIONS.slideOpen, h = { grip: 0, drawn: 0 }
      let was = 0
      for (let k = 0; k <= 1; k += 0.01) {
        const b: BathNow = { phase: 'open', k }, at = atBathDoor(b)!, leaf = bathDoor(b)
        if (gripAt(m, at.t, h).grip < 0.99 && at.t < 0.3) expect(leaf, `${k}`).toBe(0)
        if (h.grip >= 0.999) expect(leaf, `${k}`).toBeCloseTo(h.drawn, 6)
        expect(leaf - was, `${k}`).toBeLessThan(0.06); expect(leaf - was, `${k}`).toBeGreaterThan(-0.02)
        was = leaf
      }
    })
    and('人不在門邊的時候，沒有人在開關它', () => { for (const b of all) expect(atBathDoor(b) !== null).toBe(b.phase === 'open' || b.phase === 'shut' || b.phase === 'reopen' || b.phase === 'reshut') })
  })

  scenario('泡完澡出浴才穿浴衣，換的那一刻冒一團蒸氣', ({ then, and }) => {
    then('泡澡以前穿著工作服，出浴以後穿浴衣', () => {
      for (let t = 0; t <= BATH_MIN; t += 0.05) {
        const b = bathBeat(t, BATH_MIN, SEAT)
        const before = ['rise', 'walk', 'open', 'in', 'shut', 'strip', 'soak'].includes(b.phase)
        expect(inYukata(b)).toBe(!before)
      }
    })
    and('脫衣進浴缸、出浴換浴衣的時候蒸氣最濃，走路、泡澡的時候沒有', () => {
      let peakIn = 0, peakOut = 0
      for (let t = 0; t <= BATH_MIN; t += 0.02) {
        const b = bathBeat(t, BATH_MIN, SEAT), p = changePuff(b)
        if (b.phase === 'strip') peakIn = Math.max(peakIn, p)
        if (b.phase === 'dress') peakOut = Math.max(peakOut, p)
        if (b.phase === 'walk' || b.phase === 'soak' || b.phase === 'out') expect(p).toBe(0)
      }
      expect(peakIn).toBeGreaterThan(0.9)
      expect(peakOut).toBeGreaterThan(0.9)
    })
  })

  scenario('洗完走回去：走到自己的地方，再坐下或躺下', ({ then }) => {
    then('先走、再安頓、然後就在那裡了', () => {
      expect(afterBath(0.5, 3).phase).toBe('walk')
      expect(afterBath(3 / 0.8 + 0.2, 3).phase).toBe('settle')
      expect(afterBath(3 / 0.8 + 1, 3).phase).toBe('there')
    })
  })

  scenario('休假的人晚上九點自己先洗，浴室給他們用；半夜看到的是昨晚那一輪', ({ then, and }) => {
    then('晚上十點看：今天晚上九點那一輪', () => {
      expect(offBath(3, 22 * 60, 0)).toEqual({ from: 3 * 1440 + OFF_BATH_AT, to: 3 * 1440 + OFF_BATH_AT + BATH_MIN })
    })
    and('凌晨三點看：昨晚九點那一輪', () => {
      expect(offBath(3, 3 * 60, 0).from).toBe(2 * 1440 + OFF_BATH_AT)
    })
    and('兩個人都休假：第二個等第一個洗完再洗', () => {
      const a = offBath(3, 22 * 60, 0), b = offBath(3, 22 * 60, 1)
      expect(b.from).toBeGreaterThanOrEqual(a.to + BATH_GAP)
    })
  })
})
