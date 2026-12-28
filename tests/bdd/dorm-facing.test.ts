import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AT_A_WALL, ROOM, SPOTS, TABLE, TV_AT, WALL_NEAR, across, clearAt, facing, offWall, spotAt, wallAhead, type SpotId } from '@/game/staff/dormPlaces'
import { SCENE_ACTS, SWEETS, placesOf, type SceneAct } from '@/game/staff/heartScenes'
import { enterHome, newDay, newHome, setAct, stepHome, wakeHome, type Home, type HomeCtx, type HomePerson } from '@/game/staff/dormHome'
import { PAIR_ACTS, SOLO_ACTS, isScene, type HomeAct } from '@/game/staff/dormActs'

// (item 2014, the owner's 「這邊不曉得為何會面著牆壁」)
const DT = 1 / 20
const ALL = [...Object.keys(SPOTS), 'seat0', 'seat1', 'seat2', 'seat3'] as SpotId[]
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const ctxOf = (over: Partial<HomeCtx> = {}): HomeCtx => ({ minute: 13 * 60, of: () => ({ nature: 'gentle', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false, ...over })
const run = (h: Home, ctx: HomeCtx, s: number, each: () => void) => { for (let t = 0; t < s; t += DT) { ctx.minute = (ctx.minute + DT) % 1440; stepHome(h, DT, ctx); each() } }
/** come to rest at what they're at (sat or stood; lying's another matter: looking up, or down at what they read), and not at something that stands against a wall */
const still = (p: HomePerson) => !p.way && !p.moving && (p.stance === 'stand' || p.stance === 'sit') && p.t > 1.4 && !(p.goal && AT_A_WALL.has(p.goal))
/** everybody's way of standing watched: what was wrong, once each */
function watch(h: Home, bad: Set<string>, seen: Set<string>) {
  for (const p of h.who.values()) if (still(p)) {
    seen.add(`${p.act}`)
    if (wallAhead(p, p.yaw) < WALL_NEAR) bad.add(`${p.act ?? 'idle'}#${p.side} (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) ${((p.yaw * 180) / Math.PI).toFixed(0)}° ${wallAhead(p, p.yaw).toFixed(2)}`)
  }
}

feature('二樓的人不面著牆壁（第 2014 項）', () => {
  scenario('每一個待著的位置：眼前六十公分內沒有牆，除非是在牆邊的東西前面做事', ({ then, and }) => {
    then('坐墊、墊子上、樓梯口都看得到房間裡', () => {
      for (const s of ALL) if (!AT_A_WALL.has(s) && !/^lie/.test(s)) expect(wallAhead(spotAt(s), spotAt(s).yaw), s).toBeGreaterThan(WALL_NEAR)
    })
    // (item 2031: the kitchen along the left wall, each one's own shelf, the closet, the board, the calendar, the owner's radio, the washing machine and the plant by the window with them)
    and('在牆邊做事的只有這些：拿書、收吸塵器、摺衣服、晾毛巾、丟垃圾，廚房、自己的架子、壁櫥、值日表、月曆、收音機、洗衣機、澆花、取暖、擦窗前的榻榻米、浴室的面板', () => {
      expect([...AT_A_WALL].sort()).toEqual(['bin', 'calendar', 'closet', 'dock', 'duty', 'fold', 'fridge', 'kettle', 'mop', 'own0', 'own1', 'own2', 'plant', 'rack', 'radio', 'remote', 'shelf', 'shelfL', 'sink', 'warm', 'washer'])
    })
  })

  scenario('兩個人、三個人在一起的每一種畫面，每個人眼前都有七十公分以上，或看著對方', ({ then, and }) => {
    const all = SCENE_ACTS.flatMap((act) => (act === 'sweet' ? SWEETS : [null]).map((way) => ({ act, way, ps: placesOf(act, way) })))
    then('沒有人面著牆', () => { for (const { act, way, ps } of all) for (const p of ps) expect(wallAhead(p, p.yaw), `${act} ${way ?? ''} (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`).toBeGreaterThan(0.7) })
    and('站的地方不碰到家具，也不出房間', () => {
      for (const { act, way, ps } of all) for (const p of ps) {
        expect(clearAt(p.x, p.z), `${act} ${way ?? ''} (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`).toBeGreaterThan(0.19)
        expect(Math.max(ROOM.x0 - p.x, p.x - ROOM.x1, ROOM.z0 - p.z, p.z - ROOM.z1)).toBeLessThan(-0.2)
      }
    })
    and('並肩坐的兩個人還是並肩（五十六到六十公分、朝同一邊），面對面的還是面對面', () => {
      for (const [act, way] of [['near', null], ['sweet', 'hands'], ['sweet', 'lean']] as const) {
        const [a, b] = placesOf(act, way), d = Math.hypot(a.x - b.x, a.z - b.z)
        expect(d).toBeGreaterThan(0.55); expect(d).toBeLessThan(0.61); expect(Math.abs(wrap(a.yaw - b.yaw))).toBeLessThan(0.25)
        // (the line between them square to the way they look)
        expect(Math.abs(Math.cos(facing(a, b) - (a.base ?? 0)))).toBeLessThan(0.01)
      }
      for (const act of ['flirt', 'row', 'amends'] as const) { const [a, b] = placesOf(act); expect(Math.abs(wrap(facing(a, b) - a.yaw))).toBeLessThan(0.6); expect(Math.abs(wrap(facing(b, a) - b.yaw))).toBeLessThan(0.6) }
    })
  })

  scenario('每一種活動實際做一遍（一個人、兩個人、三個人，老闆也在）：停下來的時候都不面著牆', ({ given, when, then, and }) => {
    given('四個人在樓上（其中一個是老闆），各種活動各換三次位置', (w) => { w.bad = new Set<string>(); w.seen = new Set<string>() })
    when('每一種做十二秒', (w) => {
      for (const act of [...SOLO_ACTS, ...PAIR_ACTS, ...SCENE_ACTS] as HomeAct[]) for (const way of act === 'sweet' ? SWEETS : [null]) for (let seed = 1; seed <= 3; seed++) {
        const ctx = ctxOf(), h = newHome(seed * 7), who = ['a', 'b', 'c', 'owner']
        newDay(h, 3, ctx.minute)
        for (const [k, id] of who.entries()) enterHome(h, id, k, null, ctx)
        const first = who[seed % 3], more = who.filter((x) => x !== first)
        setAct(h, first, act, isScene(act) || (PAIR_ACTS as readonly string[]).includes(act) ? more.slice(0, act === 'vie' || act === 'showdown' || act === 'mediate' ? 2 : 1) : null, ctx, true, way)
        run(h, ctx, 12, () => watch(h, w.bad, w.seen))
      }
    })
    then('沒有一次面著牆', (w) => { expect([...w.bad]).toEqual([]) })
    and('真的每一種都看過了', (w) => { for (const act of [...PAIR_ACTS, ...SCENE_ACTS, 'tea', 'tv', 'stretch', 'diary'] as string[]) expect(w.seen.has(act), act).toBe(true) })
  }, 60000)

  scenario('過一個下午、剛起床伸懶腰、桌子收起來站著的時候也一樣', ({ given, when, then }) => {
    given('三間房間，各從中午開始', (w) => { w.bad = new Set<string>(); w.seen = new Set<string>() })
    when('各過六分鐘；另外讓一個人剛起床、桌子還沒擺', (w) => {
      for (let seed = 1; seed <= 3; seed++) {
        const ctx = ctxOf({ scene: () => ({ act: (['near', 'huff', 'sweet'] as SceneAct[])[seed - 1], apart: false }) }), h = newHome(seed)
        newDay(h, 2, ctx.minute)
        for (const [k, id] of ['a', 'b', 'c'].entries()) enterHome(h, id, k, null, ctx)
        run(h, ctx, 360, () => watch(h, w.bad, w.seen))
        for (const at of [{ x: -1.12, z: 0.69 }, { x: 0.02, z: 1.08 }, { x: 0.7, z: 0.8 }]) for (const yaw of [Math.PI, 0]) {
          const c2 = ctxOf({ table: false }), h2 = newHome(seed)
          newDay(h2, 2, 11 * 60); wakeHome(h2, 'a', 0, { ...at, yaw }, c2)
          run(h2, c2, 25, () => watch(h2, w.bad, w.seen))
        }
      }
    })
    then('沒有一次面著牆', (w) => { expect([...w.bad]).toEqual([]) })
  }, 60000)

  scenario('看電視的朝電視，喝茶的朝桌子，聊天的看著對方', ({ then }) => {
    then('停下來以後都轉到位', () => {
      const turnTo = (act: HomeAct, other: string | null) => {
        const ctx = ctxOf(), h = newHome(5); newDay(h, 3, ctx.minute)
        for (const [k, id] of ['a', 'b'].entries()) enterHome(h, id, k, null, ctx)
        setAct(h, 'a', act, other, ctx); run(h, ctx, 2, () => {})
        return h
      }
      const tv = turnTo('tv', null).who.get('a')!
      expect(Math.abs(wrap(facing(tv, TV_AT) - tv.yaw))).toBeLessThan(0.1)
      const tea = turnTo('tea', null).who.get('a')!
      expect(Math.abs(wrap(facing(tea, TABLE) - tea.yaw))).toBeLessThan(0.1)
      const h = turnTo('chat', 'b'), a = h.who.get('a')!, b = h.who.get('b')!
      expect(Math.abs(wrap(facing(a, b) - a.yaw))).toBeLessThan(0.1); expect(Math.abs(wrap(facing(b, a) - b.yaw))).toBeLessThan(0.1)
    })
  })

  scenario('真的站到牆前面了，就轉開，轉得越少越好', ({ then }) => {
    then('在牆前四十公分面著牆，轉到眼前有八十公分的方向；本來就沒面著牆的不動', () => {
      const p = { x: 0.2, z: ROOM.z1 - 0.4 }, yaw = offWall(p, 0)
      expect(wallAhead(p, yaw)).toBeGreaterThan(0.79); expect(Math.abs(yaw)).toBeLessThan(1.25)
      expect(offWall({ x: 0, z: 0 }, 0.3)).toBe(0.3)
      for (const x of [-1.2, 0, 0.8]) expect(wallAhead({ x, z: 1.1 }, across({ x, z: 1.1 }))).toBeGreaterThan(0.5)
    })
  })
})
