import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  alongWay, burntOn, CHUNK_R, COAL_MAX, COAL_PER_ADD, crumble, FEET, gapBetween, glowingFor, heightOver, holdsOf, keepBurning, type Lay, NET_AT, NET_R, NET_Y, pieceOf, settlePieces, STICK_HALF,
  STICK_R, sunkOf, surfaceY, topOf, trivetGap, wayOver,
} from '@/game/kitchen/coalPile'
import { bears, bedStick, kindOf, lastsFor, nextPlace, settleBed } from '@/game/kitchen/coalTower'
import { PIPE } from '@/game/kitchen/hearthBox'
import { type Kin, touchesOf } from '@/game/kitchen/kindle'

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
// (the hearth frame's way, as hearth's BED_TURN has it: its length along (0.81, -0.59), the cook across it at +v)
const TURN = Math.atan2(-0.59, 0.81), C = Math.cos(TURN), S = Math.sin(TURN), deg = (a: number) => (a * 180) / Math.PI
const uv = (x: number, z: number) => [C * x + S * z, C * z - S * x] as const
const rOf = (l: Lay) => l.r ?? STICK_R, halfOf = (l: Lay) => l.half ?? STICK_HALF
const tilt = (l: Lay) => Math.abs(deg(Math.atan(l.slope)))
const of = (bed: Lay[], kind: string) => bed.filter((l) => kindOf(l.slot!) === kind)
const addOne = (bed: Lay[], rnd: () => number): Lay[] | null => { const s = bedStick(bed, rnd, 0, TURN); return s && [...bed, s.lay] }
const layBed = (n: number, seed: number) => {
  const rnd = seeded(seed)
  let bed: Lay[] = []
  for (let i = 0; i < n; i++) bed = addOne(bed, rnd)!
  return bed
}
const settled = (bed: Lay[]) => settleBed(bed, 0, TURN)
/** how far out a place is on the squared ring the skewers' feet stand on (1: on it), square to the frame (hearth's RING_FOOT) */
const outOf = (x: number, z: number) => { const [u, v] = uv(x, z); return ((Math.abs(u) / 0.82) ** 4 + (Math.abs(v) / 0.72) ** 4) ** 0.25 }
/** a leaning one's foot: its lower end's middle */
const footOf = (l: Lay) => { const h = halfOf(l) / Math.hypot(1, l.slope), k = l.slope > 0 ? -1 : 1; return { x: l.x + k * Math.cos(l.yaw) * h, z: l.z + k * Math.sin(l.yaw) * h } }
/** what's wrong with a fire as it stands: a stick not held (floating, or held on one side of its middle alone; one stood against the tower: its foot off the salt or its head on
 * nothing), one through another, pressed into the salt past a third of its radius, against the net's trivet, or out at the skewers */
const faults = (bed: Lay[]) => {
  const out: string[] = []
  bed.forEach((l, i) => {
    const kind = kindOf(l.slot!), name = `${kind} ${l.slot}`
    if (tilt(l) > 45) {
      // (they're drawn square, their ends flat: one leant on an edge touches it at its corners, further out than the round one it's measured as)
      const near = Math.min(...bed.filter((o) => o !== l).map((o) => gapBetween(l, o)))
      if (near > 0.06) out.push(`${name} 沒靠到東西 ${near.toFixed(3)}`)
      if (sunkOf(l) < -0.006) out.push(`${name} 腳離開鹽 ${sunkOf(l).toFixed(3)}`)
    } else {
      const holds = holdsOf(l, bed), lo = Math.min(...holds), hi = Math.max(...holds)
      if (!holds.length || lo > 0.03 || hi < -0.03) out.push(`${name} 沒撐住 ${lo.toFixed(3)}..${hi.toFixed(3)}`)
    }
    for (let j = i + 1; j < bed.length; j++) if (gapBetween(l, bed[j]) < -0.003) out.push(`${name} 穿過 ${kindOf(bed[j].slot!)} ${bed[j].slot} ${gapBetween(l, bed[j]).toFixed(4)}`)
    if (sunkOf(l) > rOf(l) / 3) out.push(`${name} 陷進鹽裡 ${sunkOf(l).toFixed(4)}`)
    if (trivetGap(l) < 0.004) out.push(`${name} 碰到烤網的腳架 ${trivetGap(l).toFixed(4)}`)
    // (those under the net have its corner to themselves: no skewer stands there)
    if (kind !== 'ember') for (const k of [-1, 1]) { const h = halfOf(l) / Math.hypot(1, l.slope); if (outOf(l.x + k * Math.cos(l.yaw) * h, l.z + k * Math.sin(l.yaw) * h) > 0.93) out.push(`${name} 伸到插串那一圈`) }
  })
  return out
}
const SEEDS = [1, 2, 7, 16, 19, 31]

// (item 2025, the owner's video of a robatayaki: 「整個照影片改」「照他的擺法調整」. Item 1835's heap, which he'd asked for in place of a frame-square crib, gave way to it: a crib again, but as
// theirs is, long sticks leant all round it. What held of the heap holds of this: every stick goes on, held, into nothing, clear of the net's trivet and the skewers)
feature('炭照影片的店疊：中間一座井桁，長炭斜靠一圈，烤網底下撥幾塊紅的（第 2025 項）', () => {
  scenario('井桁：一層兩根，上一層跟下一層十字交叉，方方正正、每層一樣高', ({ given, then, and }) => {
    given('六座塔，每座 36 根（滿火的根數）', (w) => { w.beds = SEEDS.map((s) => layBed(36, s)) })
    const layers = (bed: Lay[]) => { const l = of(bed, 'crib').sort((a, b) => a.slot! - b.slot!); return Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i], l[2 * i + 1]]) }
    then('九層，每層兩根平行', (w) => {
      for (const bed of w.beds as Lay[][]) {
        expect(layers(bed).length).toBe(9)
        for (const [a, b] of layers(bed)) expect(Math.abs(Math.sin(a.yaw - b.yaw))).toBeLessThan(Math.sin((4 * Math.PI) / 180))
      }
    })
    and('跟下面那一層成直角（差不到四度）', (w) => { for (const bed of w.beds as Lay[][]) layers(bed).forEach(([a], i, all) => { if (i) expect(Math.abs(Math.cos(a.yaw - all[i - 1][0].yaw))).toBeLessThan(Math.sin((4 * Math.PI) / 180)) }) })
    and('每一根都是平的，疊起來有鹽面上七十公分高', (w) => {
      for (const bed of w.beds as Lay[][]) {
        for (const l of of(bed, 'crib')) expect(tilt(l)).toBeLessThan(1)
        const high = Math.max(...of(bed, 'crib').map(topOf)) - surfaceY(0, 0)
        expect(high).toBeGreaterThan(0.68); expect(high).toBeLessThan(0.76)
      }
    })
    and('中間空著一個煙囪，底下的通風管不會被壓住', (w) => {
      for (const bed of w.beds as Lay[][]) for (const l of of(bed, 'crib')) expect(Math.abs(Math.cos(l.yaw) * l.z - Math.sin(l.yaw) * l.x) - rOf(l)).toBeGreaterThan(PIPE.r)
    })
  })

  scenario('長的站著斜靠一圈：腳在鹽上、頭靠在塔上，烤網那個角落留空', ({ given, then, and }) => {
    given('六座塔，每座 36 根', (w) => { w.beds = SEEDS.map((s) => layBed(36, s)) })
    then('十四根，站得很陡：六十到七十五度', (w) => {
      for (const bed of w.beds as Lay[][]) { expect(of(bed, 'lean').length).toBe(14); for (const l of of(bed, 'lean')) { expect(tilt(l)).toBeGreaterThan(60); expect(tilt(l)).toBeLessThan(75) } }
    })
    and('都是頭朝塔、腳朝外', (w) => { for (const bed of w.beds as Lay[][]) for (const l of of(bed, 'lean')) { const f = footOf(l); expect(Math.hypot(f.x, f.z)).toBeGreaterThan(Math.hypot(l.x, l.z) + 0.05) } })
    and('四面都有，只有朝烤網那一面（四十度以上）沒有', (w) => {
      const net = Math.atan2(NET_AT.z, NET_AT.x)
      for (const bed of w.beds as Lay[][]) {
        const at = of(bed, 'lean').map((l) => { const f = footOf(l); return Math.atan2(f.z, f.x) }), off = (a: number) => Math.abs(deg(Math.atan2(Math.sin(a - net), Math.cos(a - net))))
        expect(Math.min(...at.map(off))).toBeGreaterThan(12)
        const around = at.map((a) => (deg(a) + 720) % 360).sort((a, b) => a - b), gaps = around.map((a, i) => ((around[(i + 1) % around.length] - a) + 360) % 360).sort((a, b) => b - a)
        expect(gaps[0]).toBeGreaterThan(40); expect(gaps[1]).toBeLessThan(40)
      }
    })
  })

  scenario('從塔腳撥幾塊到烤網底下，一塊挨著一塊，火傳得過去', ({ given, then, and }) => {
    given('六座塔，每座 18 根（開店時的火）', (w) => { w.beds = SEEDS.map((s) => layBed(18, s)) })
    then('塔腳到最外面那塊，每一塊都碰得到前一塊', (w) => {
      for (const bed of w.beds as Lay[][]) {
        const chain = of(bed, 'ember').sort((a, b) => a.slot! - b.slot!), crib = of(bed, 'crib')
        expect(chain.length).toBe(4)
        const bed2 = [...crib, ...chain], kins = bed2.map((l): Kin => ({ along: [0, 0, 0], x: l.x, z: l.z, yaw: l.yaw, half: l.half })), touch = touchesOf(kins, bed2)
        chain.forEach((_, i) => { const me = kins[crib.length + i], by = i ? [kins[crib.length + i - 1]] : kins.slice(0, crib.length); expect(touch.some((t) => (t.a === me && by.includes(t.b)) || (t.b === me && by.includes(t.a))), `第 ${i} 塊`).toBe(true) })
      }
    })
    and('最外面三塊在烤網底下，離網子還有手掌高', (w) => {
      for (const bed of w.beds as Lay[][]) for (const l of of(bed, 'ember').slice(1)) { expect(Math.hypot(l.x - NET_AT.x, l.z - NET_AT.z)).toBeLessThan(NET_R - 0.05); expect(topOf(l)).toBeLessThan(NET_Y - 0.1) }
    })
  })

  scenario(`一根、兩根……到最多 ${COAL_MAX} 根，每根都撐得住，不浮空、不陷進鹽、不互相穿過、不碰烤網和串`, ({ given, then }) => {
    given('六座塔，每根炭的長短粗細各不同', (w) => { w.seeds = SEEDS })
    then('每一種根數都沒有毛病', (w) => {
      for (const seed of w.seeds as number[]) {
        const rnd = seeded(seed)
        let bed: Lay[] = []
        for (let n = 1; n <= COAL_MAX; n++) {
          bed = addOne(bed, rnd)!
          expect(bed, `第 ${n} 根放不上去`).toBeTruthy()
          expect(faults(bed), `${n} 根`).toEqual([])
        }
        expect(nextPlace(bed)).toBe(null)
      }
    })
  })

  scenario('加炭只把新的放上去，原來的一根都不動', ({ given, when, then }) => {
    given('一座燒著的塔（24 根）', (w) => { w.rnd = seeded(17); w.bed = layBed(24, 17) })
    when('再加一把', (w) => { let bed = w.bed as Lay[]; for (let k = 0; k < COAL_PER_ADD.max; k++) bed = addOne(bed, w.rnd as () => number)!; w.after = settled(bed) })
    then('原來的 24 根都還在原來的地方、原來的斜度', (w) => {
      ;(w.bed as Lay[]).forEach((l, i) => { const q = (w.after as Lay[])[i]; expect(Math.hypot(q.x - l.x, q.y - l.y, q.z - l.z)).toBeLessThan(1e-9); expect(Math.abs(q.slope - l.slope)).toBeLessThan(1e-9) })
    })
  })

  scenario('從塔頂、從外面先燒完，塔腳撐到最後', ({ given, when, then, and }) => {
    given('六座塔，每座 36 根', (w) => { w.beds = SEEDS.map((s) => layBed(36, s)) })
    when('一根一根燒完，燒到剩十根', (w) => {
      w.runs = (w.beds as Lay[][]).map((bed) => {
        const steps: { gone: Lay; was: Lay[]; now: Lay[] }[] = []
        for (let on = bed; on.length > 10;) {
          const lasts = on.map(lastsFor), gone = on[lasts.indexOf(Math.min(...lasts))], was = on.filter((l) => l !== gone)
          on = settled(was)
          steps.push({ gone, was, now: on })
        }
        return steps
      })
    })
    then('剩下的十根是塔最底下的三層和烤網底下的四塊', (w) => {
      for (const steps of w.runs as { now: Lay[] }[][]) { const left = steps[steps.length - 1].now; expect(of(left, 'ember').length).toBe(4); expect(of(left, 'crib').every((l) => l.y < surfaceY(0, 0) + 0.22)).toBe(true) }
    })
    and('塔一直是方正的：剩下的一根都不動', (w) => {
      for (const steps of w.runs as { was: Lay[]; now: Lay[] }[][]) for (const { was, now } of steps) now.forEach((l, i) => expect(Math.hypot(l.x - was[i].x, l.y - was[i].y, l.z - was[i].z)).toBeLessThan(1e-9))
    })
    and('每一步都沒有浮空、互相穿過或碰到烤網的', (w) => { for (const steps of w.runs as { now: Lay[] }[][]) for (const { now } of steps) expect(faults(now)).toEqual([]) })
  })

  // (as the game burns them: Roasting's frame, every five seconds. The oldest went to ash first: the tower's foot from under what had just been laid on it, and the rest a layer down on it)
  scenario('一整晚：火越燒越小、小了就加一把，塔從上面少、從上面補，塔腳一次都沒塌', ({ given, when, then, and }) => {
    given('四座塔，開店時 18 根，火在一半', (w) => { w.starts = [77, 78, 79, 80].map((s) => ({ rnd: seeded(s), bed: layBed(18, s).map((l) => ({ l, age: 0, held: true })) })) })
    when('燒四十分鐘，火低到六成二就加一把', (w) => {
      w.bad = [] as string[]; w.low = Infinity; w.moved = 0; w.gone = 0; w.most = 0
      type On = { l: Lay; age: number; lasts?: number; held?: boolean }
      for (const { rnd, bed: start } of w.starts as { rnd: () => number; bed: On[] }[]) {
        let bed = start, fire = 0.5
        for (let s = 0; s < 2400; s += 5) {
          let changed = false
          fire = Math.max(0.3, fire - 0.0025 * 5 * (0.6 + 0.8 * rnd()))
          if (fire < 0.62 && s % 30 === 0) {
            const n = Math.min(COAL_PER_ADD.min + Math.floor(rnd() * 2), COAL_MAX - bed.length)
            for (let k = 0; k < n; k++) {
              const got = bedStick(bed.map((b) => b.l), rnd, 0, TURN)
              if (!got) { (w.bad as string[]).push(`${s} 秒：${bed.length} 根就放不下了`); break }
              bed = [...bed, { l: got.lay, age: 0 }]; fire = Math.min(1, fire + 0.18 / 6.5); changed = true
            }
          }
          for (const b of bed) b.lasts = lastsFor(b.l)
          keepBurning(bed, glowingFor(fire))
          for (const b of bed) b.age = burntOn(b.age, !!b.held, 5, 180)
          const spent = bed.find((b) => b.age >= 285 && !bears(b.l, bed.map((q) => q.l)))
          if (spent) { bed = bed.filter((b) => b !== spent); (w.gone as number)++; changed = true }
          if (!changed) continue
          const lain = settled(bed.map((b) => b.l))
          bed.forEach((b, i) => { const q = lain[i]; if (Math.hypot(q.x - b.l.x, q.y - b.l.y, q.z - b.l.z) > 1e-6) (w.moved as number)++; b.l = q })
          w.low = Math.min(w.low as number, of(lain, 'crib').length); w.most = Math.max(w.most as number, bed.length)
          for (const f of faults(lain)) (w.bad as string[]).push(`${s} 秒：${f}`)
        }
      }
    })
    then('沒有一回出毛病', (w) => { expect(w.bad).toEqual([]) })
    and('燒掉了一兩百根，剩下的一次都沒有往下掉', (w) => { expect(w.gone as number).toBeGreaterThan(100); expect(w.moved).toBe(0) })
    and('中間的塔一直在，至少六層', (w) => { expect(w.low as number).toBeGreaterThanOrEqual(12) })
  })

  scenario('打烊了：塔從上面一根一根塌下來，腳下的最後', ({ given, when, then, and }) => {
    given('六座塔，每座 36 根，全部都燒透了', (w) => { w.beds = SEEDS.map((s) => layBed(36, s)) })
    when('一根一根塌：上面沒壓著東西的才塌', (w) => {
      w.runs = (w.beds as Lay[][]).map((bed) => {
        const order: Lay[] = [], moved: number[] = []
        for (let on = bed; on.length;) {
          const next = on.find((l) => !bears(l, on))!
          order.push(next)
          const was = on.filter((l) => l !== next), now = settled(was)
          moved.push(...now.map((l, i) => Math.hypot(l.x - was[i].x, l.y - was[i].y, l.z - was[i].z)))
          on = now
        }
        return { order, moved }
      })
    })
    then('井桁一層一層由上往下，沒有一根是從別的炭底下抽走的', (w) => {
      for (const { order } of w.runs as { order: Lay[] }[]) { const crib = order.filter((l) => kindOf(l.slot!) === 'crib').map((l) => Math.round((l.y - surfaceY(0, 0)) / 0.08)); expect(crib).toEqual([...crib].sort((a, b) => b - a)) }
    })
    and('還沒塌的都不動', (w) => { for (const { moved } of w.runs as { moved: number[] }[]) expect(Math.max(...moved)).toBeLessThan(1e-6) })
  })

  scenario('烤網的三隻腳站的地方留空，炭不會壓在腳上（第 211 項起）', ({ given, then }) => {
    given(`六座塔，放滿 ${COAL_MAX} 根`, (w) => { w.beds = SEEDS.map((s) => layBed(COAL_MAX, s)) })
    then('每一根離腳都有一隻腳的空間', (w) => {
      for (const bed of w.beds as Lay[][]) for (const l of bed) for (const [fx, fz] of FEET) {
        const dx = Math.cos(l.yaw), dz = Math.sin(l.yaw), h = halfOf(l) / Math.hypot(1, l.slope), u = Math.max(-h, Math.min(h, (fx - l.x) * dx + (fz - l.z) * dz))
        expect(Math.hypot(fx - (l.x + dx * u), fz - (l.z + dz * u))).toBeGreaterThan(rOf(l) + 0.02)
      }
    })
  })
})

feature('炭燒透了碎下來的小塊（第 211、1835、2025 項）', () => {
  // (the whole fire breaking up in the half minute after the shop's shut: one that rolled 41 cm went right into the one there before it, looked for only about where it had started)
  scenario('從塔上滾下來，也不會疊進先滾到那裡的另一塊', ({ given, when, then, and }) => {
    given('兩座 30 根的塔', (w) => { w.beds = [158, 189].map((seed) => [seed, layBed(30, seed)]) })
    when('塔頂上六十個地方各碎下一塊，滾完停住，同一個地方再碎下一塊', (w) => {
      w.pairs = (w.beds as [number, Lay[]][]).flatMap(([seed, bed]) => {
        const rnd = seeded(900 + seed)
        return Array.from({ length: 60 }, () => {
          const c = bed[Math.floor(rnd() * bed.length)], t = (rnd() * 2 - 1) * halfOf(c)
          const from = pieceOf(c.x + Math.cos(c.yaw) * t, c.z + Math.sin(c.yaw) * t, 1.1, rnd() * 3.14, 0.08)
          const [first, second] = settlePieces([from, from], bed, 0, TURN)
          return { from, first, second }
        })
      })
    })
    then('第二塊停在第一塊旁邊或上面，沒有陷進去', (w) => { for (const { first, second } of w.pairs as { first: Lay; second: Lay }[]) expect(gapBetween(first, second)).toBeGreaterThan(-0.003) })
    and('都落到塔腳邊，沒有一塊掛在塔的半空中', (w) => { for (const { second } of w.pairs as { second: Lay }[]) expect(topOf(second)).toBeLessThan(surfaceY(0, 0) + 0.3) })
  })

  scenario('短的斷炭燒透只碎成兩三塊，都在它躺著的地方，不浮空', ({ given, when, then, and }) => {
    given('烤網底下最短的一塊', (w) => { const bed = layBed(30, 27); w.stick = bed.reduce((a, l) => (halfOf(l) < halfOf(a) ? l : a)); w.below = bed.filter((l) => l !== w.stick && l.y < (w.stick as Lay).y) })
    when('它燒透碎掉（二十次）', (w) => { const rnd = seeded(5); w.falls = Array.from({ length: 20 }, () => crumble(w.stick, w.below, rnd)) })
    then('每次兩到四塊，加起來不比它長', (w) => {
      for (const chunks of w.falls as ReturnType<typeof crumble>[]) {
        expect(chunks.length).toBeGreaterThanOrEqual(2); expect(chunks.length).toBeLessThanOrEqual(4)
        expect(chunks.reduce((a, c) => a + c.len, 0)).toBeLessThanOrEqual(2 * halfOf(w.stick))
      }
    })
    and('都在它自己的長度之內，沒有一塊陷進鹽裡', (w) => {
      const l = w.stick as Lay
      for (const c of (w.falls as ReturnType<typeof crumble>[]).flat()) { expect(Math.hypot(c.x - l.x, c.z - l.z)).toBeLessThan(halfOf(l) + 0.03); expect(c.y).toBeGreaterThanOrEqual(surfaceY(c.x, c.z) + CHUNK_R - 1e-9) }
    })
  })

  scenario('十二根一根接一根碎掉：碎塊不浮空、不陷進別的炭，也不滾到插串那一圈', ({ given, when, then, and }) => {
    given('三座 36 根的塔', (w) => { w.beds = [71, 72, 73].map((seed) => layBed(36, seed)) })
    when('從塔頂往下，一根接一根燒透碎掉，中間又添了六根', (w) => {
      w.ends = (w.beds as Lay[][]).map((was, i) => {
        const rnd = seeded(500 + i)
        let bed = was, bits: Lay[] = []
        for (let k = 0; k < 12; k++) {
          const c = bed.reduce((a, l) => (lastsFor(l) < lastsFor(a) ? l : a)), up = (x: number, z: number) => c.y + c.slope * ((x - c.x) * Math.cos(c.yaw) + (z - c.z) * Math.sin(c.yaw))
          bits.push(...crumble(c, [], rnd).map((q) => pieceOf(q.x, q.z, up(q.x, q.z), q.yaw, q.len)))
          bed = settled(bed.filter((l) => l !== c))
          if (k === 6) for (let n = 0; n < 6; n++) bed = addOne(bed, rnd) ?? bed
          bits = settlePieces(bits, bed, 0, TURN)
        }
        return { bed, bits }
      })
    })
    then('每一塊都碰得到鹽、炭或別的碎塊', (w) => {
      for (const { bed, bits } of w.ends as { bed: Lay[]; bits: Lay[] }[]) {
        expect(bits.length).toBeGreaterThan(24)
        for (const p of bits) expect(Math.min(-sunkOf(p), ...[...bed, ...bits].filter((o) => o !== p).map((o) => gapBetween(p, o)))).toBeLessThan(0.003)
      }
    })
    and('沒有一塊陷進哪一根炭裡、碰到烤網的腳架，或滾到插串那一圈', (w) => {
      for (const { bed, bits } of w.ends as { bed: Lay[]; bits: Lay[] }[]) for (const p of bits) {
        for (const l of bed) expect(gapBetween(p, l)).toBeGreaterThan(-0.003)
        expect(trivetGap(p)).toBeGreaterThan(-0.001)
        expect(outOf(p.x, p.z)).toBeLessThan(0.9)
      }
    })
    // (the shop shut and the fire burning itself out: a piece lying on another was left in the air as that one faded away)
    and('先碎的幾塊燒完不見了，壓在上面的跟著落下，還是沒有一塊浮在空中', (w) => {
      for (const { bed, bits } of w.ends as { bed: Lay[]; bits: Lay[] }[]) for (let left = bits; left.length > 4;) {
        left = settlePieces(left.slice(4), bed, 0, TURN)
        for (const p of left) expect(Math.min(-sunkOf(p), ...[...bed, ...left].filter((o) => o !== p).map((o) => gapBetween(p, o)))).toBeLessThan(0.003)
      }
    })
  })
})

// (item 1832's irons reach no further in than the near side of the fire)
feature('火鋏放開的炭，繞過、翻過別的炭才到它的位置（第 1832、1835、2025 項）', () => {
  scenario('夾到一半放開的炭，不從別的炭裡面穿過去，也不穿過烤網', ({ given, when, then, and }) => {
    given('五座塔，各決定一根要放哪裡（塔的第七層、斜靠的、烤網底下的）', (w) => {
      w.beds = [[3, 13], [14, 17], [25, 21], [36, 24], [47, 30], [5, 9]].map(([seed, n]) => { const bed = layBed(n + 1, seed); return { to: bed[n], others: bed.slice(0, n) } })
    })
    // (as the irons do from the third cook's bay: coal-round.test.ts's whole rounds. Over the tower's near side for its own; low, in by the net's side, for the embers)
    when('在三廚搆得到的地方放開它：塔的上面、塔的旁邊；烤網底下的從網子旁邊低低地放開', (w) => {
      w.ways = (w.beds as { to: Lay; others: Lay[] }[]).flatMap(({ to, others }) => (kindOf(to.slot!) === 'ember' ? [[0.53, -0.09], [0.98, 0.39]] : [[0.12, 0], [0.26, -0.1], [0.23, 0.43]]).map(([u, v]) => {
        const c = Math.cos(TURN), s = Math.sin(TURN), from: Lay = { ...to, x: c * u - s * v, z: s * u + c * v, y: kindOf(to.slot!) === 'ember' ? 0.31 : 0.6, slope: 0.1 }
        from.y = Math.max(from.y, heightOver(from, others) + 0.02)
        return { from, to, others, way: wayOver(from, to, others) }
      }))
    })
    then('一路上最多擦到別的炭一公分', (w) => { for (const { way, others } of w.ways as { way: Lay[]; others: Lay[] }[]) for (const l of way.slice(1)) for (const o of others) expect(gapBetween(l, o)).toBeGreaterThan(-0.01) })
    and('從放開的地方出發，停在它該在的位置，中間不跳', (w) => {
      const at: Lay = { x: 0, z: 0, yaw: 0, y: 0, slope: 0 }
      for (const { from, to, way } of w.ways as { from: Lay; to: Lay; way: Lay[] }[]) {
        alongWay(way, 0, at); expect(Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z)).toBeLessThan(1e-9)
        // (by the time it takes: it slows as it goes)
        for (let k = 1, was = { ...at }; k <= 50; k++) {
          alongWay(way, (k / 50) * (2 - k / 50), at)
          expect(Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z)).toBeLessThan(0.12)
          was = { ...at }
        }
        expect(Math.hypot(at.x - to.x, at.y - to.y, at.z - to.z)).toBeLessThan(1e-9)
        expect(at.slope).toBeCloseTo(to.slope, 9)
      }
    })
  })
})
