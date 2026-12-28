// (item 1960, the owner's 「如果有一男一女在感情值到一定程度有可能會打情罵俏->曖昧->發展出戀情，如果是兩個女生跟老闆，就有可能會有三角關係…這跟EQ也有關係，EQ會影響關係線譜，如果帶有魅力的員工特別容易會跟其他異性(含老闆)發展出關係」)
// the road from working side by side to going out, a step at a time; three of them in it at once; and nobody under twenty ever on it.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dayPairs, pairKey } from '@/game/staff/affinity'
import { OWNER_SOUL } from '@/game/staff/charm'
import { ONE_SIDED, OWNER, STEP_AT, bowsOut, dayAlong, dayThree, mayCourt, mutual, threeOver, type Heart, type Three } from '@/game/staff/courtship'
import { didForHer, dayOfHearts, heartOf, ownerChooses, readyWith, type HeartMate, type HeartNews } from '@/game/staff/heartDay'
import { clearAt } from '@/game/staff/dormPlaces'
import { LOVE_SCENES, SCENE_ACTS, placesOf, sceneFor, threeScene, type SceneAct } from '@/game/staff/heartScenes'
import { enterHome, newDay, newHome, stepHome, type Home, type HomeCtx } from '@/game/staff/dormHome'
import type { HomeAct } from '@/game/staff/dormActs'
import { greetOf, roll, type Ties } from '@/game/staff/romance'
import { NATURE_IDS } from '@/data/natures'
import { keepOff, placeMarks } from '@/ui/panels/relStand'

const mate = (id: string, over: Partial<HeartMate> = {}): HeartMate => ({ id, female: false, years: 26, lives: true, companion: false, on: true, worn: false, nature: 'gentle', nerve: 74, charm: 74, bond: 40, ...over })
type Life = { crew: HeartMate[]; pairs?: Record<string, number>; ties?: Ties; three?: Three | null; did?: Record<string, number> }
/** so many days of it, one after the other */
function days(n: number, l: Life, each: (day: number, r: ReturnType<typeof dayOfHearts>) => void = () => {}) {
  let pairs = { ...(l.pairs ?? {}) }, ties: Ties = { ...(l.ties ?? {}) }, three = l.three ?? null
  const news: (HeartNews & { day: number })[] = []
  for (let day = 1; day <= n; day++) {
    pairs = dayPairs(pairs, l.crew.map((m) => ({ id: m.id, dorm: !!m.lives, worn: false, nature: m.nature, nerve: m.nerve })))
    const r = dayOfHearts({ day, crew: l.crew, pairs, ties, three, did: l.did })
    pairs = r.pairs; ties = r.ties; three = r.three
    news.push(...r.news.map((x) => ({ ...x, day })))
    each(day, r)
  }
  return { pairs, ties, three, news }
}
const LOVE: ReadonlySet<string> = new Set(['tease', 'spark', 'cooled', 'date', 'spat', 'makeup', 'break', 'jealous', 'vying', 'coldwar', 'showdown', 'chosen', 'neither', 'bowed'])
const AT_NOON: HomeCtx = { minute: 12 * 60, of: () => ({ nature: 'sunny', worn: false }), bond: () => 90, tvOff: false, table: true, asleep: false }
/** what's seen of those up there in so many seconds of it */
function seenIn(h: Home, ctx: HomeCtx, seconds: number): Set<HomeAct> {
  const seen = new Set<HomeAct>()
  for (let t = 0; t < seconds; t += 1 / 20) { ctx.minute = (ctx.minute + 1 / 20) % 1440; stepHome(h, 1 / 20, ctx); for (const p of h.who.values()) if (p.act) seen.add(p.act) }
  return seen
}

feature('感情線只有滿 20 歲的一男一女才有', () => {
  scenario('十九歲的員工不管多要好、住在一起多久，都只是同事', ({ given, when, then, and }) => {
    given('十九歲的女生跟二十四歲的男生、二十四歲的女生跟十九歲的男生，魅力都很高、感情都是滿的，天天一起玩', (w) => {
      w.rooms = [[mate('girl', { female: true, years: 19, charm: 97 }), mate('man', { years: 24, charm: 97 })], [mate('woman', { female: true, years: 24, charm: 97 }), mate('boy', { years: 19, charm: 97 })]]
    })
    when('過了半年', (w) => {
      w.r = w.rooms.map((crew: HeartMate[]) => {
        const k = pairKey(crew[0].id, crew[1].id), young = crew.find((m) => m.years < 20)!.id
        return { young, k, ...days(180, { crew, pairs: { [k]: 100 }, did: { [k]: 5, [pairKey(OWNER, young)]: 5 } }) }
      })
    })
    then('兩個人之間沒有打情罵俏、曖昧、交往，連一步都沒走', (w) => {
      for (const r of w.r) for (const [k, t] of Object.entries(r.ties as Ties)) if (k.split('|').includes(r.young)) { expect(t.r, k).toBeUndefined(); expect(t.h, k).toBeUndefined(); expect(t.s, k).toBeUndefined() }
    })
    and('日誌裡一句都沒有他的感情事，跟老闆也沒有', (w) => { for (const r of w.r) for (const n of r.news as HeartNews[]) if (LOVE.has(n.k)) expect(Object.values(n)).not.toContain(r.young) })
    and('老闆跟十九歲的不行，二十歲的才可以；同性的不走這條線', () => {
      expect(mayCourt(OWNER_SOUL, { female: true, years: 19 })).toBe(false); expect(mayCourt(OWNER_SOUL, { female: true, years: 20 })).toBe(true); expect(mayCourt({ female: true, years: 26 }, { female: true, years: 26 })).toBe(false)
    })
  })
  scenario('就算存檔裡寫了什麼，十九歲的在二樓也不會出現在任何一種親密的畫面裡', ({ given, when, then, and }) => {
    given('存檔裡寫著兩個人已經在交往，其中一個十九歲', (w) => {
      w.of = { a: { female: true, years: 19 }, b: { female: false, years: 25 }, c: { female: true, years: 25 } }
      const may = (a: string, b: string) => mayCourt(w.of[a], w.of[b])
      w.ctx = { ...AT_NOON, scene: (a: string, b: string) => sceneFor({ step: 3, going: true, spat: false, sore: 0, rowed: false, amended: false, may: may(a, b), rivals: false }, 0.5) }
    })
    when('看了二樓一個下午，一次只有他們兩個、一次有三個人', (w) => {
      w.two = new Set(); w.three = new Set()
      for (let seed = 1; seed <= 4; seed++) {
        const h = newHome(seed); newDay(h, 1, 720); enterHome(h, 'a', 0, null, w.ctx); enterHome(h, 'b', 1, null, w.ctx)
        for (const x of seenIn(h, { ...w.ctx }, 240)) w.two.add(x)
        const g = newHome(seed + 50); newDay(g, 1, 720); for (const [k, id] of ['a', 'b', 'c'].entries()) enterHome(g, id, k, null, w.ctx)
        const ctx = { ...w.ctx }
        for (let t = 0; t < 240; t += 1 / 20) { ctx.minute = 720 + t; stepHome(g, 1 / 20, ctx); for (const p of g.who.values()) if (p.pair && LOVE_SCENES.has(p.act as SceneAct)) for (const id of p.pair.ids) w.three.add(id) }
      }
    })
    then('他們只會聊天、看電視、打電動、吃東西', (w) => { for (const x of LOVE_SCENES) expect([...w.two]).not.toContain(x); expect(w.two.has('chat')).toBe(true) })
    and('三個人的時候，親密的只有那兩個滿 20 歲的', (w) => { expect([...w.three].sort()).toEqual(['b', 'c']) })
  }, 30000)
})

feature('熟悉、打情罵俏、曖昧、交往，一步一步來', () => {
  const pairOf = (n: number, over: Partial<HeartMate> = {}) => [mate(`f${n}`, { female: true, years: 25, ...over }), mate(`m${n}`, { years: 27, ...over })]
  /** the day each step's come to, over so many different pairs (null: not in a hundred days) */
  const when_ = (over: Partial<HeartMate>, kind: string, N = 60) => Array.from({ length: N }, (_, n) => days(100, { crew: pairOf(n, over), pairs: { [pairKey(`f${n}`, `m${n}`)]: 55 } }).news.find((x) => x.k === kind)?.day ?? null)
  const mean = (l: (number | null)[]) => { const s = l.map((x) => x ?? 100).sort((a, b) => a - b); return s[Math.floor(s.length / 2)] }
  scenario('兩個人住在一起、合得來，會依序打情罵俏、曖昧、交往，中間都隔了好幾天', ({ given, when, then, and }) => {
    given('一百二十對一男一女，個性、魅力、EQ 都不一樣', (w) => {
      const some = (n: number, k: number, from: number, to: number) => from + Math.floor(roll(`p${n}`, k) * (to - from))
      const one = (n: number, k: number, m: HeartMate): HeartMate => ({ ...m, nature: NATURE_IDS[some(n, k, 0, NATURE_IDS.length)], charm: some(n, k + 1, 15, 85), nerve: some(n, k + 2, 40, 90), years: some(n, k + 3, 20, 48) })
      w.l = Array.from({ length: 120 }, (_, n) => { const [f, m] = pairOf(n); return { crew: [one(n, 1, f), one(n, 11, m)] } })
    })
    when('各過了六十天', (w) => { w.r = w.l.map((l: Life) => days(60, l)) })
    then('走得到交往的，一定先有打情罵俏、再有曖昧，中間隔了幾天', (w) => {
      let n = 0
      for (const r of w.r) {
        const at = (k: string) => (r.news as { k: string; day: number }[]).find((x) => x.k === k)?.day ?? null, t = at('tease'), s = at('spark'), d = at('date')
        if (s !== null) { expect(t).not.toBe(null); expect(s - t!).toBeGreaterThanOrEqual(3) }
        if (d !== null) { expect(s).not.toBe(null); expect(d - s!).toBeGreaterThanOrEqual(2); n++ }
      }
      expect(n).toBeGreaterThan(5)
    })
    and('也有一直沒走到的，不是每一對都會在一起', (w) => { const n = w.r.filter((r: { news: { k: string }[] }) => r.news.some((x) => x.k === 'date')).length; expect(n / w.r.length, String(n)).toBeGreaterThan(0.2); expect(n / w.r.length, String(n)).toBeLessThan(0.65) })
    and('再怎麼合得來，也要認識四天以上才會打情罵俏、八天以上才會曖昧', (w) => { for (const r of w.r) for (const x of r.news) { if (x.k === 'tease') expect(x.day).toBeGreaterThan(4); if (x.k === 'spark') expect(x.day).toBeGreaterThan(8) } })
  }, 30000)
  scenario('魅力高的比較快；EQ 高的比較穩', ({ then, and }) => {
    then('魅力 95 的比魅力 30 的早好幾天走到曖昧', () => { expect(mean(when_({ charm: 95 }, 'spark'))).toBeLessThan(mean(when_({ charm: 30 }, 'spark')) - 3) })
    and('EQ 88 的比 EQ 42 的早走到曖昧', () => { expect(mean(when_({ nerve: 88 }, 'spark'))).toBeLessThan(mean(when_({ nerve: 42 }, 'spark'))) })
    and('不同住、只在店裡遇到的慢很多', () => { expect(mean(when_({}, 'tease'))).toBeLessThan(mean(when_({ lives: false }, 'tease'))) })
  }, 30000)
  scenario('只有一邊有意思，停在打情罵俏', ({ given, when, then }) => {
    given('他很喜歡她，她對他沒感覺', (w) => { w.a = { female: true, years: 25, charm: 95, eq: 75, nature: 'gentle', id: 'x1', lives: true, on: true } as Heart; w.b = { ...w.a, female: false, charm: 8, id: 'y1', nature: 'sharp', years: 44 } as Heart; expect(mutual(w.a, w.b, 70)).toBe(false) })
    when('過了兩百天', (w) => { w.t = { n: 30 }; for (let d = 1; d <= 200; d++) w.t = dayAlong(w.t, w.a, w.b, 70, d) })
    then('走不到曖昧', (w) => { expect(w.t.h).toBeLessThanOrEqual(ONE_SIDED); expect(w.t.r ?? 0).toBeLessThan(3) })
  })
  scenario('走到哪一步，樓上、樓下看得出來', ({ then, and }) => {
    const st = { spat: false, sore: 0, rowed: false, amended: false, may: true, rivals: false }
    then('打情罵俏、曖昧、交往在樓上各有各的畫面', () => {
      expect(sceneFor({ ...st, step: 1, going: false }, 0.5).act).toBe(null)
      expect(sceneFor({ ...st, step: 2, going: false }, 0.5).act).toBe('flirt'); expect(sceneFor({ ...st, step: 3, going: false }, 0.5).act).toBe('near'); expect(sceneFor({ ...st, step: 3, going: true }, 0.5).act).toBe('sweet')
    })
    and('在店裡擦身而過的反應也不一樣', () => { expect([greetOf({ n: 1, r: 2 }, 66), greetOf({ n: 1, r: 3 }, 74), greetOf({ n: 1, r: 3, s: 'dating' }, 80)]).toEqual(['tease', 'shy', 'sweet']) })
    and('吵架的時候不管走到哪一步，都別開臉', () => { expect(greetOf({ n: 1, r: 3, q: 1 }, 70)).toBe('snub'); expect(sceneFor({ ...st, step: 3, going: true, sore: 1.2 }, 0.5).apart).toBe(true) })
    and('每一種畫面都站在客廳中間的空地，兩個人不疊在一起', () => {
      for (const act of SCENE_ACTS) for (const way of act === 'sweet' ? (['hands', 'lean', 'feed', 'dryer', 'hug', 'brow'] as const) : [null]) {
        const p = placesOf(act, way)
        for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) expect(Math.hypot(p[i].x - p[j].x, p[i].z - p[j].z), `${act} ${way}`).toBeGreaterThan(0.42)
        for (const q of p) { expect(q.z).toBeGreaterThan(0); expect(q.z).toBeLessThan(1.2); expect(Math.abs(q.x)).toBeLessThan(0.72); expect(clearAt(q.x, q.z), `${act} ${way}`).toBeGreaterThan(0.19) }
      }
    })
  })
  scenario('關係走到哪一步，在二樓看一刻鐘就看得到，不必靠運氣', ({ given, when, then }) => {
    given('兩個人的關係各在一個階段，跟第三個人住在一起，下午兩點', (w) => { w.acts = ['flirt', 'near', 'sweet', 'row', 'huff', 'amends'] as SceneAct[] })
    when('每個階段各看四次，每次一刻鐘', (w) => {
      w.seen = w.acts.map((act: SceneAct) => [11, 88, 165, 242].filter((seed) => {
        const ctx: HomeCtx = { ...AT_NOON, minute: 14 * 60, bond: () => 72, scene: (x, y) => (x !== 'c' && y !== 'c' ? { act, apart: act === 'row' || act === 'huff' } : { act: null, apart: false }) }
        const h = newHome(seed); newDay(h, 3, 14 * 60); for (const [k, id] of ['a', 'b', 'c'].entries()) enterHome(h, id, k, null, ctx)
        return seenIn(h, ctx, 900).has(act)
      }).length)
    })
    then('打情罵俏、曖昧、恩愛、吵架、冷戰、和好，每一次都看到了', (w) => { expect(w.seen).toEqual(w.acts.map(() => 4)) })
  }, 60000)
  scenario('跟老闆也是同一條路，看老闆做了什麼', ({ given, when, then, and }) => {
    given('一位喜歡老闆的女員工住在二樓', (w) => { w.crew = (bond: number) => [mate('she', { female: true, years: 31, charm: 80, bond })] })
    when('一個月裡老闆天天關心她，另一個月什麼都沒做', (w) => { const k = pairKey(OWNER, 'she'); w.k = k; w.cared = days(30, { crew: w.crew(82), did: { [k]: 3 } }); w.not = days(30, { crew: w.crew(56) }) })
    then('關心她的那個月走到曖昧；什麼都沒做的，好感不夠，還在熟悉', (w) => { expect(w.cared.ties[w.k].r).toBe(3); expect(w.not.ties[w.k].r ?? 0).toBeLessThan(2) })
    and('走到最後才會是她開口說想留在老闆身邊', (w) => { expect(readyWith(w.cared.ties, 'she')).toBe(true); expect(readyWith(w.not.ties, 'she')).toBe(false); expect(readyWith({ [w.k]: { n: 9, h: STEP_AT[3].h, r: 3 } }, 'she')).toBe(false) })
    and('只算老闆為她做的事（送禮、道謝、泡茶），扣好感的不算', () => { expect(didForHer([{ d: 3, k: 'gift', v: 4 }, { d: 3, k: 'thanks', v: 2 }, { d: 3, k: 'gift', v: -1 }, { d: 2, k: 'gift', v: 4 }, { d: 3, k: 'shared', v: 2 }], 3)).toBe(2) })
  })
})

feature('關係圖上看得到每一對', () => {
  scenario('不管幾個員工圍成一圈，兩個人之間的記號都不會被頭像或好感的數字蓋住，也不會疊在一起', ({ then }) => {
    then('五到十三個人，每個位置的隔壁、隔一個、對面，記號離每張臉、每個數字、離彼此都夠遠', () => {
      const mid = { x: 150, y: 150 }, far = (m: { x: number; y: number }, x: number, y: number) => Math.hypot(m.x - x, m.y - y)
      for (let n = 5; n <= 13; n++) {
        const at = (k: number) => { const a = -Math.PI / 2 + (2 * Math.PI * k) / n; return { x: 150 + Math.cos(a) * 112, y: 150 + Math.sin(a) * 112 } }
        const faces = Array.from({ length: n }, (_, k) => at(k))
        for (let k = 0; k < n; k++) {
          const lines = [[k, k + 1], [k + n - 1, k + 1], [k, k + (n >> 1)]].map(([a, b]) => ({ a: at(a), b: at(b) }))
          for (const [i, m] of placeMarks(lines, keepOff(mid, 40, faces, faces), mid).entries()) {
            const said = `${n} 人，從第 ${k} 位起的第 ${i} 對`
            expect(far(m, 150, 150), said).toBeGreaterThan(28)
            for (const f of faces) { expect(far(m, f.x, f.y), said).toBeGreaterThan(28); expect(far(m, f.x, f.y + 21.6), said).toBeGreaterThan(18) }
            for (const o of placeMarks(lines, keepOff(mid, 40, faces, faces), mid).slice(i + 1)) expect(far(m, o.x, o.y), said).toBeGreaterThan(18)
          }
        }
      }
    })
  })
})

feature('三角關係：兩個人同時喜歡一個人', () => {
  const him = OWNER, crew = [mate('aya', { female: true, charm: 85, bond: 80, nerve: 60 }), mate('mio', { female: true, charm: 82, bond: 78, nerve: 58 })]
  const ties: Ties = { [pairKey(OWNER, 'aya')]: { n: 9, h: 60, r: 2 }, [pairKey(OWNER, 'mio')]: { n: 9, h: 55, r: 2 } }
  scenario('兩位女生都對老闆有好感：吃醋、搶著獻殷勤、冷戰、攤牌，一步一步，每一步都有一天以上', ({ given, when, then, and }) => {
    given('老闆跟兩位女生都到了打情罵俏', (w) => { const hearts = new Map([[OWNER, { ...OWNER_SOUL, id: OWNER, lives: true, on: true } as Heart], ...crew.map((m) => [m.id, heartOf(m)] as [string, Heart])]); w.o = threeOver(ties, hearts); expect(w.o).toEqual({ x: him, a: 'aya', b: 'mio' }) })
    when('一天一天過，老闆一直沒回答', (w) => {
      w.runs = Array.from({ length: 80 }, (_, i) => {
        let three: Three | null = { x: him, a: 'aya', b: 'mio', k: 0, day: 100 + i * 40 }
        const seen: { k: string; day: number }[] = [{ k: 'jealous', day: three.day }], hearts = new Map([[OWNER, { ...OWNER_SOUL, id: OWNER, lives: true, on: true } as Heart], ...crew.map((m) => [m.id, heartOf(m)] as [string, Heart])])
        for (let d = three.day + 1; three && d < three.day + 40; d++) { const r = dayThree(three, hearts, ties, d); for (const n of r.news) seen.push({ k: n.k, day: d }); three = r.three }
        return { seen, over: !three }
      })
    })
    then('都有結局，不會一直拖著', (w) => { for (const r of w.runs) { expect(r.over).toBe(true); expect(r.seen.at(-1)!.day - r.seen[0].day).toBeLessThanOrEqual(12) } })
    and('順序是吃醋、獻殷勤、冷戰、攤牌，中途退出的除外', (w) => { const order = ['jealous', 'vying', 'coldwar', 'showdown']; for (const r of w.runs) { const l = r.seen.slice(0, -1).map((x: { k: string }) => x.k); expect(l).toEqual(order.slice(0, l.length)) } })
    and('三種結局都有：選了一個、都不選、有人退出', (w) => { const ends = new Set(w.runs.map((r: { seen: { k: string }[] }) => r.seen.at(-1)!.k)); expect([...ends].sort()).toEqual(['bowed', 'chosen', 'neither']) })
    and('獻殷勤、攤牌在樓上看得到；吃醋、冷戰時兩個人不說話', () => { expect([0, 1, 2, 3].map(threeScene)).toEqual([null, 'vie', null, 'showdown']); expect(sceneFor({ step: 0, going: false, spat: false, sore: 0, rowed: false, amended: false, may: false, rivals: true }, 0.5).act).toBe('huff') })
  })
  scenario('EQ 高的比較會自己退出', ({ then }) => { then('EQ 85 的比 EQ 50 的容易退讓', () => { const h = (eq: number) => ({ ...heartOf(crew[0]), eq }); expect(bowsOut(h(85), true)).toBeGreaterThan(bowsOut(h(50), true) * 3); expect(bowsOut(h(85), true)).toBeGreaterThan(bowsOut(h(85), false)) }) })
  scenario('老闆自己選：選一個、都不選', ({ given, when, then, and }) => {
    given('兩位女生要老闆說清楚', (w) => { w.i = { day: 40, crew, pairs: {}, ties, three: { x: OWNER, a: 'aya', b: 'mio', k: 3, day: 39 } } })
    when('老闆選了彩', (w) => { w.one = ownerChooses(w.i, 'aya') })
    then('彩那條線走到底，美緒的退回去、好感掉一截，三個星期內不會再起', (w) => {
      const a = w.one.ties[pairKey(OWNER, 'aya')], m = w.one.ties[pairKey(OWNER, 'mio')]
      expect(a.h).toBe(100); expect(m.r).toBeUndefined(); expect(m.h).toBeLessThan(20); expect(w.one.bonds.mio).toBeLessThan(-5); expect(w.one.bonds.aya).toBeGreaterThan(0); expect(w.one.three).toBe(null)
      const again = dayAlong({ ...m, n: 60 }, { ...OWNER_SOUL, id: OWNER, lives: true, on: true }, heartOf(crew[1]), 80, 50, { did: 3 }); expect(again.r ?? 0).toBe(0)
    })
    and('都不選的話兩條都退回去', (w) => { const r = ownerChooses(w.i, 'none'); for (const id of ['aya', 'mio']) expect(r.ties[pairKey(OWNER, id)].h).toBeLessThan(20); expect(r.news[0].k).toBe('neither') })
  })
})
