// Item 1829: the third cook at the board before the fryer (game/staff/prepWork).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { prepSeconds } from '@/game/kitchen/station'
import { trackAt } from '@/game/staff/acting'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { HAND_JUMPS } from '@/game/staff/handWay'
import {
  BATTER, BLADE_YAW, BOARD_Y, BOWL, COATED, HEAP, LANDS, LOG, MOST, newPrep, PALM, partOf, planPrep, prepAt, prepCarried, prepTipped, PRAWN, PREP_OF, PRESSED, PREP_PIECES, ROW, SKIN,
  SLAB, SLICE, SLICES_EACH, TIPPED, type PrepKind, type PrepNow, type PrepPart,
} from '@/game/staff/prepWork'

type P = { x: number; y: number; z: number }
/** every dish he makes something for at the board, and as many of it at a go as there can be */
const JOBS = Object.entries(PREP_OF).flatMap(([dish, kind]) => Array.from({ length: MOST }, (_, i) => ({ dish, kind: kind as PrepKind, n: i + 1, of: prepSeconds(dish, i + 1) })))
const DT = 1 / 120
const apart = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const copy = (o: PrepNow): PrepNow => structuredClone(o)
const seen = (o: PrepNow, i: number) => o.piece[i].k > 0.01
const some = (o: PrepNow, from: number, to: number) => { let n = 0; for (let i = from; i < to; i++) if (seen(o, i)) n++; return n }
/** where the fryer's basket is before him, and where his left hand goes after (his own frame there) */
const INTO: P = { x: -0.05, y: 0.62, z: 0.5 }, REST: P = { x: 0.31, y: 0.26, z: 0.05 }

type Shot = { t: number; part: PrepPart | null; o: PrepNow }
/** the whole of a job, a shot every `dt` of his seconds */
function shots(kind: PrepKind, n: number, of: number, dt = DT): Shot[] {
  const plan = planPrep(kind, n, of), o = newPrep(), out: Shot[] = []
  for (let t = 0; t < of; t += dt) out.push({ t, part: plan[partOf(plan, t)], o: copy(prepAt(kind, n, plan, t, o)) })
  return out
}
const each = (look: (s: Shot[], job: (typeof JOBS)[number]) => void) => { for (const j of JOBS) look(shots(j.kind, j.n, j.of), j) }
const called = (j: (typeof JOBS)[number]) => `${j.dish} ×${j.n}`

feature('三廚在砧板前備炸物', () => {
  scenario('切多久由廚房決定，動作剛好做完', ({ given, then, and }) => {
    given('薯條、炸物拼盤各備一到三份', () => { expect(JOBS).toHaveLength(6) })
    then('一步接一步，最後一步正好在時間到的時候結束', () => {
      for (const j of JOBS) {
        const plan = planPrep(j.kind, j.n, j.of)
        expect(plan[0].from).toBe(0)
        for (let i = 1; i < plan.length; i++) expect(plan[i].from).toBeCloseTo(plan[i - 1].to, 9)
        expect(plan[plan.length - 1].to, called(j)).toBeCloseTo(j.of, 9)
      }
    })
    and('每一步都有時間做：一刀不短於 0.2 秒，也不拖過 0.7 秒', () => {
      for (const j of JOBS) for (const p of planPrep(j.kind, j.n, j.of)) {
        expect(p.to - p.from, `${called(j)} ${p.step}`).toBeGreaterThan(0.25)
        if (p.step === 'peel' || p.step === 'slab' || p.step === 'stick' || p.step === 'slice' || p.step === 'nick') {
          const s = (p.to - p.from) / p.strokes
          expect(s, `${called(j)} ${p.step}`).toBeGreaterThan(0.2)
          expect(s, `${called(j)} ${p.step}`).toBeLessThan(0.7)
        }
      }
    })
  })

  scenario('炸幾份就備幾份的料', ({ given, then, and }) => {
    given('一到三份', () => {})
    then('薯條一份切一顆馬鈴薯：削皮、切片、翻面、切條、撥到旁邊堆著', () => {
      for (const j of JOBS) if (j.kind === 'chips') {
        const steps = planPrep('chips', j.n, j.of).map((p) => p.step)
        for (const step of ['peel', 'slab', 'over', 'stick', 'heap'] as const) expect(steps.filter((s) => s === step), `${called(j)} ${step}`).toHaveLength(j.n)
      }
    })
    and('薯條堆一顆比一顆大', () => {
      each((all, j) => {
        if (j.kind !== 'chips') return
        const sizes = [...new Set(all.filter((s) => s.part!.step === 'peel').map((s) => s.o.piece[HEAP].k)), all[all.length - 1].o.piece[HEAP].k]
        expect(sizes).toHaveLength(j.n + 1)
        for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1])
      })
    })
    and('炸物拼盤一份兩片地瓜、一隻蝦', () => {
      each((all, j) => {
        if (j.kind !== 'tempura') return
        const last = all.filter((s) => s.part!.step === 'nick').pop()!.o
        expect(some(last, SLICE, PRAWN), called(j)).toBe(SLICES_EACH * j.n)
        expect(some(last, PRAWN, BOWL), called(j)).toBe(2 * j.n)
      })
    })
  })

  scenario('刀落到砧板上，料才分開', ({ given, when, then, and }) => {
    const w: { moved: { job: string; step: string; at: number }[] } = { moved: [] }
    given('削皮、切片、切條、切地瓜的每一刀', () => {})
    when('看料什麼時候開始離開原來的位置', () => {
      for (const j of JOBS) for (const p of planPrep(j.kind, j.n, j.of)) {
        const [from, to] = p.step === 'peel' ? [SKIN, SLAB] : p.step === 'slab' ? [SLAB, ROW] : p.step === 'stick' ? [ROW, HEAP] : p.step === 'slice' ? [SLICE, PRAWN] : [0, 0]
        if (from === to) continue
        const plan = planPrep(j.kind, j.n, j.of), s = (p.to - p.from) / p.strokes
        // (how far over a piece lies tells it's come away: they lean as they fall; the skin's turned with the potato between the strokes, so
        // it's its turn about the upright)
        const lean = (o: PrepNow) => { let sum = 0; for (let i = from; i < to; i++) sum += p.step === 'peel' ? Math.abs(o.piece[i].turn - BLADE_YAW) : Math.abs(o.piece[i].roll); return sum }
        let was = lean(prepAt(j.kind, j.n, plan, p.from + 1e-6, newPrep()))
        for (let t = p.from + DT; t < p.to; t += DT) {
          const now = lean(prepAt(j.kind, j.n, plan, t, newPrep()))
          if (Math.abs(now - was) > 1e-4) w.moved.push({ job: called(j), step: p.step, at: (t - p.from) / s })
          was = now
        }
      }
    })
    then('刀刃碰到砧板，就是動作表裡刀落到底的那一刻；壓蝦也是體重壓下去的那一刻', () => {
      const lift = CREW_MOTIONS.chop.tracks.ly!, down = CREW_MOTIONS.press.tracks.squash!
      expect(trackAt(lift, LANDS, true)).toBeCloseTo(0, 3)
      expect(trackAt(lift, LANDS - 0.12, true)).toBeGreaterThan(0.03)
      expect(trackAt(down, PRESSED, true)).toBeCloseTo(Math.max(...down.map((k) => k.v)), 3)
    })
    and('都在刀刃碰到砧板之後，沒有一刀還在半空就分開', () => {
      expect(w.moved.length).toBeGreaterThan(200)
      for (const m of w.moved) {
        // (strokes so far; a piece may still be falling as the next is begun)
        const since = m.at - LANDS - Math.floor(m.at - LANDS)
        expect(m.at, `${m.job} ${m.step}`).toBeGreaterThan(LANDS - 1e-6)
        expect(since, `${m.job} ${m.step} 第 ${m.at.toFixed(2)} 刀`).toBeLessThan(0.75)
      }
    })
  })

  scenario('扶著料的手離刀遠遠的', ({ given, then }) => {
    given('刀在砧板上切的時候', () => {})
    then('左手整隻都在刀的左邊，不會被刀碰到', () => {
      each((all, j) => {
        for (const { o, part } of all) {
          // (down at the board, square across the food; the handle's end is in his right hand)
          if (o.knife.k < 0.99 || Math.abs(o.knife.yaw - BLADE_YAW) > 1e-6 || o.right.y - BOARD_Y > 0.068) continue
          const across = Math.cos(BLADE_YAW) * (o.left.x - o.right.x) - Math.sin(BLADE_YAW) * (o.left.z - o.right.z)
          expect(across - PALM, `${called(j)} ${part!.step}`).toBeGreaterThan(0.003)
        }
      })
    })
  })

  scenario('手和料一路跟著，不瞬間跳走', ({ given, then, and }) => {
    given('從拿刀到端起來，一格一格看', () => {})
    then('兩隻手都不會快到被當成換了一件事', () => {
      each((all, j) => {
        for (let i = 1; i < all.length; i++) for (const hand of ['left', 'right'] as const) {
          expect(apart(all[i].o[hand], all[i - 1].o[hand]) / DT, `${called(j)} ${all[i].part!.step} ${hand}`).toBeLessThan(HAND_JUMPS)
        }
      })
    })
    and('看得到的料也一樣', () => {
      each((all, j) => {
        for (let i = 1; i < all.length; i++) for (let q = 0; q < PREP_PIECES; q++) if (seen(all[i].o, q) && seen(all[i - 1].o, q)) {
          expect(apart(all[i].o.piece[q], all[i - 1].o.piece[q]) / DT, `${called(j)} ${all[i].part!.step} #${q}`).toBeLessThan(HAND_JUMPS)
        }
      })
    })
    and('料只在桌面下拿出來、收進去，或正好換成切好的樣子，不在砧板上憑空冒出來、不見', () => {
      // (what turns into what, and at which step: the potato on its side is its rows of sticks from then on, as large; the rows are the heap as they're swept onto it; the
      // prawns and the slices are what's in the batter as they're let go into it)
      const run = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i)
      const TURNS: Partial<Record<PrepPart['step'], { into: readonly number[]; out: readonly number[] }>> = {
        over: { into: run(ROW, 5), out: run(SLAB, 5) }, heap: { into: [HEAP], out: run(ROW, 5) }, fill: { into: [COATED], out: run(SLICE, BOWL - SLICE) },
      }
      each((all, j) => {
        for (let i = 1; i < all.length; i++) for (let q = 0; q < PREP_PIECES; q++) {
          const was = all[i - 1].o, now = all[i].o, step = all[i].part!.step, came = seen(now, q) && !seen(was, q)
          if (seen(now, q) === seen(was, q) || TURNS[step]?.[came ? 'into' : 'out'].includes(q)) continue
          expect((came ? now : was).piece[q].y, `${called(j)} ${step} #${q} ${came ? '冒出來' : '不見'}`).toBeLessThan(BOARD_Y)
        }
      })
    })
  })

  scenario('刀只有一把', ({ given, then, and }) => {
    given('工作台上本來就擺著一把刀', () => {})
    then('他拿在手上的時候，台上那把就不在；放回去才又出現', () => {
      each((all, j) => { for (const { o, part } of all) expect(o.lies, `${called(j)} ${part!.step}`).toBe(o.knife.k === 0) })
    })
    and('開始和結束時刀都在台上', () => {
      each((all) => { expect(all[0].o.lies).toBe(true); expect(all[all.length - 1].o.lies).toBe(true) })
    })
  })

  scenario('備好的料端到炸鍋，倒進炸籃', ({ given, when, then, and }) => {
    const pieces = (o: PrepNow) => o.piece.map((_, i) => i).filter((i) => seen(o, i))
    given('切完的那一刻', () => {})
    then('砧板上只剩要端走的，生料和皮都收乾淨了', () => {
      each((all, j) => { expect(pieces(all[all.length - 1].o), called(j)).toEqual(j.kind === 'chips' ? [HEAP] : [BOWL, BATTER, COATED]) })
    })
    when('端著走過去', () => {})
    then('手上的就是剛才那一堆，手沒有離開過', () => {
      each((all, j) => {
        const last = all[all.length - 1].o, up = prepCarried(j.kind, j.n, newPrep())
        expect(pieces(up)).toEqual(pieces(last))
        for (const i of pieces(up)) { expect(apart(up.piece[i], last.piece[i])).toBeLessThan(0.02); expect(up.piece[i].k).toBeCloseTo(last.piece[i].k, 6) }
        expect(apart(up.left, last.left)).toBeLessThan(0.02)
        expect(apart(up.right, last.right)).toBeLessThan(0.02)
      })
    })
    and('倒進籃子裡，掉到籃底，之後手上和籃子裡都不再有生料（籃子已經下油鍋）', () => {
      for (const j of JOBS) {
        const o = newPrep(), food = j.kind === 'chips' ? HEAP : COATED, up = copy(prepCarried(j.kind, j.n, o))
        expect(apart(prepTipped(j.kind, j.n, 0, INTO, REST, o).left, up.left), called(j)).toBeLessThan(0.02)
        prepTipped(j.kind, j.n, TIPPED.in, INTO, REST, o)
        expect(Math.hypot(o.piece[food].x - INTO.x, o.piece[food].z - INTO.z)).toBeLessThan(1e-6)
        expect(o.piece[food].y - INTO.y).toBeLessThan(0.02)
        prepTipped(j.kind, j.n, TIPPED.rest, INTO, REST, o)
        expect(pieces(o)).toEqual([])
        expect(apart(o.left, REST)).toBeLessThan(1e-6)
      }
    })
  })

  scenario('地瓜切剩的收走，不留在砧板上', ({ given, then }) => {
    given('炸物拼盤切完地瓜', () => {})
    then('剩下的那截拿走，才換蝦上來', () => {
      each((all, j) => {
        if (j.kind !== 'tempura') return
        for (const { o } of all) if (some(o, PRAWN, BOWL)) expect(seen(o, LOG), called(j)).toBe(false)
      })
    })
  })
})
