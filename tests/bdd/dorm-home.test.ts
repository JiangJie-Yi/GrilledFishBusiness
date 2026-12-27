// (item 1960, the owner's 「員工在2樓，沒事的時候也會做做其它事，看看書、看看漫畫或電視、幫忙打掃，若有兩個人時會聊聊天…整體很生活化」) the life upstairs: who does what with their time
// there, where, how they get to it round the furniture and one another, two of them together, the housework done and things put back, and the light out for all at once.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { NatureId } from '@/data/natures'
import { CHORES, HANGS, beatsOf, needsOf, weightOf, type HomeAct, type HomeNow } from '@/game/staff/dormActs'
import { callAway, enterHome, leaveHome, newDay, newHome, setAct, stepHome, wakeHome, type Home, type HomeCtx } from '@/game/staff/dormHome'
import { BODY_R, SPOTS, STAIR_TOP, clearAt, lengthOfWay, spotAt, stepAlong, wayBetween, type SpotId } from '@/game/staff/dormPlaces'
import { LAST_LIGHT, SIT_UP, lightsOut } from '@/game/staff/dormLife'

const DT = 1 / 30
const WHO: Record<string, NatureId> = { a: 'bold', b: 'gentle', c: 'shy' }
type Over = Partial<Omit<HomeCtx, 'minute'>>
/** `n` of them up there from `start` (the clock's minute), as found by someone coming up to look */
function room(seed: number, n: number, start: number, over: Over = {}): { h: Home; ctx: HomeCtx } {
  const ctx: HomeCtx = { minute: start, of: (id) => ({ nature: WHO[id], worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false, ...over }
  const h = newHome(seed)
  newDay(h, 1, start)
  for (const [k, id] of ['a', 'b', 'c'].slice(0, n).entries()) enterHome(h, id, k, null, ctx)
  return { h, ctx }
}
function go(h: Home, ctx: HomeCtx, seconds: number, each: (h: Home) => void = () => {}) {
  for (let t = 0; t < seconds; t += DT) { ctx.minute = (ctx.minute + DT) % 1440; stepHome(h, DT, ctx); each(h) }
}
const now = (over: Partial<HomeNow> = {}): HomeNow => ({ minute: 14 * 60, watching: 0, chores: 0, tvOff: false, taken: new Set(), last: [], table: true, done: {}, asleep: false, ...over })
const spots = [...Object.keys(SPOTS), 'seat0', 'seat1', 'seat2', 'seat3'] as SpotId[]

feature('二樓的日常', () => {
  scenario('從房裡任何一處走到另一處，都繞過桌子、櫃子、電視與樓梯口的欄杆', ({ then }) => {
    then('路上離家具都還有身體的寬度（擦身過最多讓七公分）', () => {
      const at = { x: 0, z: 0, yaw: 0 }
      for (const a of spots) for (const b of spots) {
        if (a === b) continue
        const from = spotAt(a), to = spotAt(b), way = wayBetween(from, to), len = lengthOfWay(way)
        expect(Math.hypot(way.at(-1)!.x - to.x, way.at(-1)!.z - to.z), `${a} -> ${b}`).toBeLessThan(1e-6)
        for (let s = 0; s <= len; s += 0.03) {
          stepAlong(way, len, s, at)
          // (at its ends they're as near as the thing they've come to)
          if (Math.min(Math.hypot(at.x - from.x, at.z - from.z), Math.hypot(at.x - to.x, at.z - to.z)) < 0.3) continue
          expect(clearAt(at.x, at.z), `${a} -> ${b} at ${at.x.toFixed(2)}, ${at.z.toFixed(2)}`).toBeGreaterThan(BODY_R - 0.09)
        }
      }
    })
  })

  scenario('三個人在二樓過一個下午：各做各的，不疊在一起，也不瞬移', ({ given, when, then, and }) => {
    given('大膽的、溫和的、害羞的三個人住在一起，早上十一點', (w) => { w.rooms = [1, 2, 3, 4, 5, 6].map((seed) => room(seed, 3, 11 * 60)) })
    when('過了五個鐘頭', (w) => {
      w.did = []; w.near = 9; w.jump = 0; w.same = 0; w.places = 0
      for (const { h, ctx } of w.rooms) {
        const did = new Map<string, Set<HomeAct>>(), was = new Map<string, { x: number; z: number }>()
        let frames = 0, same = 0
        go(h, ctx, 300, () => {
          const l = [...h.who.values()]
          for (const p of l) {
            if (p.act) did.set(p.id, (did.get(p.id) ?? new Set()).add(p.act))
            const q = was.get(p.id)
            if (q) w.jump = Math.max(w.jump, Math.hypot(p.x - q.x, p.z - q.z))
            was.set(p.id, { x: p.x, z: p.z })
          }
          for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
            w.near = Math.min(w.near, Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z))
            const a = needsOf(l[i].act ?? 'tea'), b = needsOf(l[j].act ?? 'tea')
            // (the console's the two's at it together, from when they've sat down to it till they've got up)
            const at = (p: (typeof l)[number]) => !needsOf(p.act ?? 'tea').includes('console') || !!p.beats[p.n]?.main
            // (nor somebody practising with whoever's sitting down beside them for a game)
            const with_ = (p: (typeof l)[number]) => p.pair ?? p.next?.pair
            if (a.some((p) => b.includes(p)) && at(l[i]) && at(l[j]) && !(with_(l[i]) && with_(l[i]) === with_(l[j]))) w.places++
          }
          frames++
          if (new Set(l.map((p) => p.act)).size === 1 && l[0].act && !l[0].pair) same++
        })
        w.did.push(...[...did.values()].map((s) => s.size)); w.same = Math.max(w.same, same / frames)
      }
    })
    then('每個人至少做了四件不同的事', (w) => { expect(Math.min(...w.did)).toBeGreaterThanOrEqual(4) })
    and('很少三個人都在做同一件事', (w) => { expect(w.same).toBeLessThan(0.35) })
    and('兩個人的中心從不靠近到 30 公分以內，地墊、摺衣服的角落、遊戲主機一次只有一個人（或一起玩的兩個人）', (w) => { expect(w.near).toBeGreaterThan(0.3); expect(w.places).toBe(0) })
    and('一格之內沒有人移動超過五公分', (w) => { expect(w.jump).toBeLessThan(0.05) })
  }, 60000)

  scenario('兩個人一起做的事：等兩個人都到了才開始，也一起結束', ({ given, when, then, and }) => {
    given('兩個人各在喝茶', (w) => { w.r = room(3, 2, 20 * 60); setAct(w.r.h, 'a', 'tea', null, w.r.ctx); setAct(w.r.h, 'b', 'tea', null, w.r.ctx) })
    when('一個找另一個打電動', (w) => {
      setAct(w.r.h, 'a', 'game', 'b', w.r.ctx, false)
      const pair = w.r.h.who.get('a')!.pair
      w.early = false; w.begun = null; w.ends = {}
      let t = 0
      go(w.r.h, w.r.ctx, 150, (h) => {
        t += DT
        const [a, b] = ['a', 'b'].map((id) => h.who.get(id)!)
        const both = [a, b].every((p) => !p.way && p.low >= 1 && !!p.beats[p.n]?.gate)
        if (pair.on && w.begun === null) { w.begun = t; w.early = !both }
        for (const p of [a, b]) if (p.pair !== pair && w.ends[p.id] === undefined) w.ends[p.id] = t
      })
      w.pair = pair
    })
    then('兩個人都坐好、拿到手把以後才開始', (w) => { expect(w.begun).toBeGreaterThan(1); expect(w.early).toBe(false) })
    and('坐的是電視前的兩個位子，不是同一個', (w) => { expect([...w.pair.seats].sort()).toEqual([1, 2]) })
    and('打了四十秒以上，兩個人在一秒內一起停手', (w) => {
      expect(w.ends.a - w.begun).toBeGreaterThan(40)
      expect(Math.abs(w.ends.a - w.ends.b)).toBeLessThan(1)
    })
  })

  scenario('做什麼看個性，也看累不累、幾點鐘', ({ then, and }) => {
    const w = (act: HomeAct, nature: NatureId, over: Partial<HomeNow> = {}, worn = false) => weightOf(act, { nature, worn }, now(over))
    then('沉穩的比大膽的愛看書，大膽的愛伸展，溫和的愛摺衣服，害羞的愛看漫畫', () => {
      expect(w('book', 'cool')).toBeGreaterThan(3 * w('book', 'bold'))
      expect(w('stretch', 'bold')).toBeGreaterThan(w('stretch', 'cool'))
      expect(w('fold', 'gentle')).toBeGreaterThan(w('fold', 'bold'))
      expect(w('manga', 'shy')).toBeGreaterThan(w('manga', 'cool'))
    })
    and('累壞的人想躺著，不想打掃', () => {
      expect(w('nap', 'sunny', {}, true)).toBeGreaterThan(3 * w('nap', 'sunny'))
      expect(w('vacuum', 'sunny', {}, true)).toBeLessThan(0.2 * w('vacuum', 'sunny'))
    })
    and('晚上不吸地，早上先伸展，半夜才吃宵夜', () => {
      expect(w('vacuum', 'hasty', { minute: 23 * 60 })).toBe(0)
      expect(w('stretch', 'hasty', { minute: 11 * 60 })).toBeGreaterThan(2 * w('stretch', 'hasty'))
      expect(w('supper', 'sunny', { minute: 2 * 60 })).toBeGreaterThan(2 * w('supper', 'sunny'))
    })
    and('店主把電視關掉，就沒有人看電視；有人睡了，沒有人吸地', () => {
      expect(w('tv', 'sunny', { tvOff: true })).toBe(0)
      expect(w('vacuum', 'hasty', { asleep: true })).toBe(0)
    })
    and('剛做過的不會馬上再做一次', () => { expect(w('manga', 'shy', { last: ['manga'] })).toBe(0) })
  })

  scenario('家事一天做一次，做到哪裡看得到', ({ given, when, then, and }) => {
    given('洗衣籃是滿的：五件衣服、四條毛巾', (w) => { w.r = room(5, 1, 13 * 60); w.r.h.done = {}; w.r.h.wash = { clothes: 5, towels: 4, piled: 0, hung: 0, drum: 0 } })
    when('溫和的人把衣服摺了、毛巾晾了', (w) => {
      setAct(w.r.h, 'a', 'fold', null, w.r.ctx, false)
      w.steps = new Set<string>()
      go(w.r.h, w.r.ctx, 45, (h) => w.steps.add(`${h.wash.clothes}/${h.wash.piled}`))
      setAct(w.r.h, 'a', 'towels', null, w.r.ctx, false)
      go(w.r.h, w.r.ctx, 40)
    })
    then('衣服一件一件從籃子裡少掉、疊起來', (w) => { for (const s of ['5/0', '4/0', '4/1', '3/1', '0/5']) expect([...w.steps]).toContain(s) })
    and('四條毛巾都掛上了', (w) => { expect(w.r.h.wash).toEqual({ clothes: 0, towels: 0, piled: 5, hung: HANGS, drum: 0 }) })
    and('這一天不會有人再摺一次、再晾一次', (w) => { for (const a of ['fold', 'towels'] as const) expect(weightOf(a, { nature: 'gentle', worn: false }, now({ done: w.r.h.done }))).toBe(0) })
    // (item 2031: in the washing machine, taken out once it's done)
    and('隔天洗衣機裡又有新的一批', (w) => { newDay(w.r.h, 2, 11 * 60); expect(w.r.h.wash).toEqual({ clothes: 0, towels: 0, piled: 0, hung: 0, drum: 9 }); expect(w.r.h.done).toEqual({}) })
  })

  scenario('拿了的東西會放回去：開始下一件事時手上是空的', ({ given, then }) => {
    given('兩個人過一個晚上', (w) => { w.rooms = [11, 12, 13, 14].map((s) => room(s, 2, 21 * 60)) })
    then('每次換事情，手上都沒有上一件的東西', (w) => {
      for (const { h, ctx } of w.rooms) {
        const was = new Map<string, unknown>()
        go(h, ctx, 240, () => {
          for (const p of h.who.values()) {
            if (was.has(p.id) && was.get(p.id) !== p.beats && p.n === 0 && p.t === 0 && p.act && !p.beats[0].main) expect(p.hold, `${p.id} begins ${p.act}`).toBe(null)
            was.set(p.id, p.beats)
          }
        })
      }
    })
  }, 60000)

  scenario('該下樓上班、該洗澡了：先把手上的收好，不會抱著漫畫下樓', ({ given, when, then, and }) => {
    given('三個人在看漫畫、看書、摺衣服', (w) => {
      w.r = room(7, 3, 15 * 60)
      setAct(w.r.h, 'a', 'manga', null, w.r.ctx); setAct(w.r.h, 'b', 'book', null, w.r.ctx); setAct(w.r.h, 'c', 'fold', null, w.r.ctx)
      go(w.r.h, w.r.ctx, 3)
    })
    when('叫他們準備', (w) => { for (const id of ['a', 'b', 'c']) callAway(w.r.h, id); go(w.r.h, w.r.ctx, 24) })
    then('二十幾秒內都收好、手上空了，也沒有再開始別的', (w) => { for (const p of w.r.h.who.values()) { expect(p.act, p.id).toBe(null); expect(p.hold, p.id).toBe(null) } })
    and('下樓的走了，留下的不受影響', (w) => { leaveHome(w.r.h, 'a'); callAway(w.r.h, 'b', false); go(w.r.h, w.r.ctx, 30); expect(w.r.h.who.has('a')).toBe(false); expect(w.r.h.who.get('b')!.act).not.toBe(null) })
  })

  scenario('要一起做的人走了，另一個不會呆坐著等', ({ given, when, then }) => {
    given('兩個人在聊天', (w) => { w.r = room(9, 2, 1 * 60); setAct(w.r.h, 'a', 'chat', 'b', w.r.ctx); go(w.r.h, w.r.ctx, 2) })
    when('其中一個下樓去了', (w) => { leaveHome(w.r.h, 'a'); go(w.r.h, w.r.ctx, 12) })
    then('另一個找到別的事做', (w) => { const b = w.r.h.who.get('b')!; expect(b.pair).toBe(null); expect(b.act).not.toBe('chat') })
  })

  scenario('剛起床：站在自己的被窩前先伸個懶腰', ({ given, then }) => {
    given('早上起來', (w) => { w.r = room(4, 0, 11 * 60); wakeHome(w.r.h, 'a', 0, { x: -1.12, z: 0.69, yaw: Math.PI }, w.r.ctx) })
    then('就在那裡伸展，沒有先走去別的地方', (w) => { go(w.r.h, w.r.ctx, 5); const p = w.r.h.who.get('a')!; expect(p.act).toBe('stretch'); expect(Math.hypot(p.x + 1.12, p.z - 0.69)).toBeLessThan(0.02) })
  })

  scenario('電燈一起關：最後一個人上樓、洗好澡，再坐一會兒，大家才一起睡', ({ then, and }) => {
    const up = (here: boolean, bath: [number, number] | null = null) => ({ here, bath: bath ? { from: bath[0], to: bath[1] } : null })
    then('不到睡覺的時間（凌晨兩點前、上午十一點後）燈一直亮著', () => { expect(lightsOut(1 * 60, 0, [up(true)])).toBe(false); expect(lightsOut(12 * 60, 0, [up(true)])).toBe(false) })
    and('有人還沒上來、有人還要洗澡，燈就還亮著', () => {
      expect(lightsOut(3 * 60, 300, [up(true), up(false)])).toBe(false)
      expect(lightsOut(3 * 60, 300, [up(true), up(true, [310, 330])])).toBe(false)
    })
    and('最後一個洗好後再十分鐘就熄燈', () => {
      expect(lightsOut(3 * 60, 330 + SIT_UP - 1, [up(true), up(true, [310, 330])])).toBe(false)
      expect(lightsOut(3 * 60, 330 + SIT_UP + 1, [up(true), up(true, [310, 330])])).toBe(true)
    })
    and('再晚也不超過清晨四點半', () => { expect(lightsOut(LAST_LIGHT, 390, [up(true), up(false)])).toBe(true) })
  })

  scenario('四個人都在（連老闆）：各有各的坐墊，丟垃圾、拿東西要排隊，不擠到別人身上', ({ given, when, then, and }) => {
    given('三個人住在一起，老闆也上來，下午兩點', (w) => {
      w.ctx = { minute: 14 * 60, of: (id: string) => ({ nature: WHO[id] ?? 'sunny', worn: false }), bond: () => 72, tvOff: false, table: true, asleep: false } satisfies HomeCtx
      w.rooms = [5, 82, 159, 236, 313, 390, 467, 544].map((seed) => { const h = newHome(seed); newDay(h, 3, 14 * 60); for (const [k, id] of ['a', 'b', 'c', 'owner'].entries()) enterHome(h, id, k, null, w.ctx); return h })
    })
    when('每一間都看一刻鐘', (w) => {
      w.close = 0; w.all = 0; w.shared = 0
      for (const h of w.rooms as Home[]) for (let t = 0; t < 900; t += 0.1) {
        w.ctx.minute = (14 * 60 + t) % 1440; stepHome(h, 0.1, w.ctx); w.all++
        const l = [...h.who.values()]
        for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
          if (Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z) < 0.38) w.close++
          if (l[i].seat >= 0 && l[i].seat === l[j].seat && l[i].stance === 'sit' && l[j].stance === 'sit' && l[i].low >= 1 && l[j].low >= 1) w.shared++
        }
      }
    })
    then('從沒有兩個人坐在同一個坐墊上', (w) => { expect(w.shared).toBe(0) })
    and('兩個人的中心靠近到 38 公分以內的時刻不到千分之五（從坐著的人旁邊擠過去）', (w) => { expect(w.close / w.all).toBeLessThan(0.005) })
  }, 60000)

  scenario('滑手機：坐在桌邊，或墊子空著時躺下來；講電話的不會被叫走', ({ given, when, then, and }) => {
    given('沒有人在墊子上', () => {})
    when('一個人拿出手機', (w) => { w.free = Array.from({ length: 40 }, (_, i) => beatsOf('phone', i / 40)[0]); w.taken = Array.from({ length: 40 }, (_, i) => beatsOf('phone', i / 40, false)[0]) })
    then('有時坐著、有時躺著', (w) => { const l = w.free.filter((b: { at: string }) => b.at === 'lieBack').length; expect(l).toBeGreaterThan(8); expect(l).toBeLessThan(28) })
    and('墊子上有人時都坐著', (w) => { for (const b of w.taken) expect(b.stance).toBe('sit') })
    and('正在講電話的人，別人不會來找他打電動', () => {
      const { h, ctx } = room(4, 2, 14 * 60)
      setAct(h, 'b', 'phone', null, ctx, true); setAct(h, 'a', 'tea', null, ctx, true)
      const b = h.who.get('b')!
      b.beats = [{ at: 'seat', stance: 'sit', pose: 'phone', s: 200, main: true }]; b.call = true
      let asked = false
      go(h, ctx, 120, () => { if (b.next || b.pair) asked = true })
      expect(asked).toBe(false); expect(b.act).toBe('phone')
    })
  }, 60000)

  scenario('房裡的事不分是不是家事，都有自己的位子', ({ then }) => {
    then('從樓梯口走得到每一處', () => { for (const s of spots) expect(lengthOfWay(wayBetween(STAIR_TOP, spotAt(s)))).toBeLessThan(6) })
    then('家事就是吸地、擦桌、摺衣服、晾毛巾', () => { expect([...CHORES].sort()).toEqual(['fold', 'towels', 'vacuum', 'wipe']) })
  })
})
