import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { afterCharcoal, canAddCharcoal } from '@/game/money/economy'
import { bedStick, CHUNK_R, COAL_MAX, COAL_PER_ADD, crateStick, crumble, FEET, gapBetween, glowingFor, holdsOf, MAX_BED_LAYERS, MAX_LAYERS, NET_Y, OVER, placeStick, roomFor, settleBed, STICK_HALF, STICK_R, sunkOf, surfaceY, throwForce, topOf, trivetGap, type Lay } from '@/game/kitchen/coalPile'

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const lay = (s: NonNullable<ReturnType<typeof placeStick>>): Lay => ({ x: s.x, z: s.z, yaw: s.yaw, y: s.rest.y, slope: s.rest.slope })

feature('炭火床上的備長炭', () => {
  scenario('炭堆不會疊得超過物理上限', ({ given, when, then }) => {
    given('一個空的炭床', (w) => { w.pile = [] as Lay[]; w.rnd = seeded(5) })
    when('不停往上放炭，直到放不下為止', (w) => {
      for (let i = 0; i < 200; i++) {
        const s = placeStick(w.pile, w.rnd)
        if (!s) { w.refused = true; return }
        w.pile.push(lay(s))
      }
    })
    then('最後會被拒絕，不會無限堆高', (w) => { expect(w.refused).toBe(true) })
    then(`沒有任何一根的高度超過 ${MAX_LAYERS} 層`, (w) => {
      const limit = STICK_R + (MAX_LAYERS - 1) * 2 * STICK_R + 0.06
      for (const l of w.pile as Lay[]) expect(l.y - surfaceY(l.x, l.z)).toBeLessThanOrEqual(limit)
    })
  })

  scenario('炭不會浮在空中', ({ given, when, then }) => {
    given('一個已經放了幾根炭的炭床', (w) => {
      w.rnd = seeded(9)
      w.pile = [] as Lay[]
      for (let i = 0; i < 8; i++) w.pile.push(lay(placeStick(w.pile, w.rnd)!))
    })
    when('再放下一根炭', (w) => { w.stick = placeStick(w.pile, w.rnd)! })
    then('它至少有一處碰到下面的支撐', (w) => {
      const s = w.stick as NonNullable<ReturnType<typeof placeStick>>
      // (the bed itself is the lowest support it can have)
      expect(s.rest.y).toBeGreaterThanOrEqual(surfaceY(s.x, s.z) + STICK_R - 0.05)
    })
  })

  scenario('炭堆保持成一堆，不會散到床邊', ({ given, when, then }) => {
    given('一個空的炭床', (w) => { w.pile = [] as Lay[]; w.rnd = seeded(3) })
    when('放入 16 根炭', (w) => {
      for (let i = 0; i < 16; i++) { const s = placeStick(w.pile, w.rnd); if (s) w.pile.push(lay(s)) }
    })
    then('每一根都離床中心不遠', (w) => {
      for (const l of w.pile as Lay[]) expect(Math.hypot(l.x, l.z)).toBeLessThan(0.6)
    })
  })
})

feature('炭床滿了就不再加炭', () => {
  scenario('炭床滿了而且都還在燒，就不能再加', ({ given, when, then }) => {
    given('炭床放滿 16 根，都還在燒', (w) => { w.alive = 16; w.ashed = 0 })
    when('想再加炭', (w) => { w.ok = roomFor(w.alive, w.ashed, 16) })
    then('不能加', (w) => { expect(w.ok).toBe(false) })
  })

  scenario('底下有炭燒成灰時，可以清掉灰再加', ({ given, when, then }) => {
    given('炭床放滿 16 根，其中 3 根已燒成灰', (w) => { w.alive = 16; w.ashed = 3 })
    when('想再加炭', (w) => { w.ok = roomFor(w.alive, w.ashed, 16) })
    then('可以加', (w) => { expect(w.ok).toBe(true) })
  })

  scenario('還沒滿時可以直接加', ({ given, when, then }) => {
    given('炭床有 8 根在燒', (w) => { w.alive = 8; w.ashed = 0 })
    when('想再加炭', (w) => { w.ok = roomFor(w.alive, w.ashed, 16) })
    then('可以加', (w) => { expect(w.ok).toBe(true) })
  })
})

feature('加炭與火力', () => {
  scenario('把火加到 100% 之前，炭堆不會先滿', ({ given, when, then }) => {
    given('火力從 0 開始，每次加炭升 18%，每次放最多的根數', (w) => { w.level = 0; w.sticks = 0; w.adds = 0 })
    when('一直加到火力 100%', (w) => {
      while (canAddCharcoal(w.level)) { w.level = afterCharcoal(w.level); w.sticks += COAL_PER_ADD.max; w.adds++ }
    })
    then('炭堆還放得下這些炭', (w) => { expect(w.sticks).toBeLessThanOrEqual(COAL_MAX); expect(roomFor(w.sticks, 0, COAL_MAX) || w.sticks === COAL_MAX).toBe(true) })
    then('點了兩次的時候，炭堆離滿還很遠', (w) => { expect(2 * COAL_PER_ADD.max).toBeLessThan(COAL_MAX / 2) })
  })

  scenario('炭放得緊密，沒有一根離中心太遠', ({ given, when, then }) => {
    given('一個空的炭床', (w) => { w.pile = [] as Lay[]; w.rnd = seeded(13) })
    when('放入 20 根炭', (w) => { for (let i = 0; i < 20; i++) { const s = placeStick(w.pile, w.rnd); if (s) w.pile.push(lay(s)) } })
    then('都在離中心 0.45 以內', (w) => { for (const l of w.pile as Lay[]) expect(Math.hypot(l.x, l.z)).toBeLessThan(0.45) })
  })
})

feature('一次加炭要夠多、夠密，火才燒得起來', () => {
  scenario('第一次加炭就放上好幾根', ({ then }) => {
    then('一次至少放 6 根', () => { expect(COAL_PER_ADD.min).toBeGreaterThanOrEqual(6) })
  })
  scenario('第一次加的炭聚在一起，彼此靠著', ({ given, when, then }) => {
    given('一個空的炭床', (w) => { w.pile = [] as Lay[]; w.rnd = seeded(21) })
    when('放入一次的量', (w) => { for (let i = 0; i < COAL_PER_ADD.min; i++) { const s = placeStick(w.pile, w.rnd); if (s) w.pile.push(lay(s)) } })
    then('全都放上去了', (w) => { expect((w.pile as Lay[]).length).toBe(COAL_PER_ADD.min) })
    then('每一根的中心都在離床中心 0.3 以內', (w) => { for (const l of w.pile as Lay[]) expect(Math.hypot(l.x, l.z)).toBeLessThan(0.3) })
  })
})

feature('燒到最後的炭會垮掉碎裂', () => {
  scenario('燒透的炭斷成幾塊', ({ given, when, then }) => {
    given('一根橫跨在別根炭上的炭', (w) => {
      w.rnd = seeded(7)
      w.below = [] as Lay[]
      for (let i = 0; i < 6; i++) w.below.push(lay(placeStick(w.below, w.rnd)!))
      w.stick = lay(placeStick(w.below, w.rnd)!)
    })
    when('它燒透了', (w) => { w.chunks = crumble(w.stick, w.below, w.rnd) })
    then('斷成 3 到 5 塊', (w) => { expect(w.chunks.length).toBeGreaterThanOrEqual(3); expect(w.chunks.length).toBeLessThanOrEqual(5) })
    then('碎塊加起來不比原本那根長', (w) => { expect(w.chunks.reduce((a: number, c: { len: number }) => a + c.len, 0)).toBeLessThanOrEqual(2 * STICK_HALF) })
  })
  scenario('碎塊往下掉，落在下面的東西上', ({ given, when, then }) => {
    given('一根架在炭堆上的炭', (w) => {
      w.rnd = seeded(11)
      w.below = [] as Lay[]
      for (let i = 0; i < 8; i++) w.below.push(lay(placeStick(w.below, w.rnd)!))
      w.stick = lay(placeStick(w.below, w.rnd)!)
    })
    when('它燒透碎掉', (w) => { w.chunks = crumble(w.stick, w.below, w.rnd) })
    then('沒有一塊比斷掉前的位置高', (w) => {
      const l = w.stick as Lay
      for (const c of w.chunks) expect(c.y).toBeLessThanOrEqual(l.y + Math.abs(l.slope) * STICK_HALF + 1e-9)
    })
    then('沒有一塊浮在空中或陷進床裡', (w) => {
      for (const c of w.chunks) expect(c.y).toBeGreaterThanOrEqual(surfaceY(c.x, c.z) + CHUNK_R - 1e-9)
    })
    then('碎塊都在原本那根炭的附近', (w) => {
      const l = w.stick as Lay
      for (const c of w.chunks) expect(Math.hypot(c.x - l.x, c.z - l.z)).toBeLessThan(STICK_HALF + 0.03)
    })
  })
})

feature('丟炭的力道', () => {
  scenario('拖得越快，丟得越用力', ({ then, and, but }) => {
    then('慢慢放下是輕放', () => { expect(throwForce(0.3, 10)).toBeLessThan(0.15) })
    and('快速甩出是用力丟，而且不會超過上限', () => {
      expect(throwForce(2, 10)).toBeGreaterThan(throwForce(1, 10))
      expect(throwForce(20, 10)).toBe(1)
    })
    but('甩到一半停住再放手，就不算丟', () => { expect(throwForce(5, 300)).toBe(0) })
  })
})

feature('炭貼著鹽床，不會浮空', () => {
  scenario('鹽床的高度和模型量到的一致（中央沒有多出來的隆起）', ({ given, then }) => {
    // (the salt as the fire pit's mesh has it, measured in the scene: radius → height of its top)
    // (item 1090: the hearth six tenths as wide, measured again: tests/e2e/_salt1090)
    given('模型實測的鹽床高度', (w) => { w.measured = [[0, 0.224], [0.2, 0.215], [0.3, 0.205], [0.4, 0.19], [0.5, 0.171], [0.6, 0.146]] })
    then('每一處都在 1.5 公分以內', (w) => {
      for (const [r, y] of w.measured as [number, number][]) expect(Math.abs(surfaceY(r, 0) - y)).toBeLessThan(0.015)
    })
  })
})

// (item 1544, the owner's 「木炭一直是平放，很不合邏輯」: a bed of sticks lying flat side by side on the salt, no air under them.
// It replaces item 211's flat bed (the owner's 202 A): what still holds of it (every stick goes on, the first ones in the middle, none
// on the trivet's feet, two layers at most) is kept below)
feature('炭照真的炭火那樣架起來：底下墊兩根、上面橫跨成井字，留縫讓空氣進去（第 1544 項）', () => {
  // (the hearth frame's way, as hearth's BED_TURN has it: its length along (0.81, -0.59))
  const TURN = Math.atan2(-0.59, 0.81)
  const salt = (l: Lay) => surfaceY(l.x, l.z)
  const rOf = (l: Lay) => l.r ?? STICK_R
  /** how high its underside is over the salt at its middle */
  const under = (l: Lay) => l.y - rOf(l) / Math.sqrt(1 + l.slope * l.slope) - salt(l)
  /** one stick laid on the bed as it lies (a new one out of the crate, its own size), and the bed settled again */
  const addOne = (bed: Lay[], rnd: () => number) => {
    const size = crateStick(rnd)
    const s = bedStick(bed, rnd, 0, TURN, size)
    if (!s) return null
    return settleBed([...bed, { x: s.x, z: s.z, yaw: s.yaw, y: s.rest.y, slope: s.rest.slope, half: size.half, r: size.r, slot: s.slot }])
  }
  const layBed = (n: number, seed: number) => {
    const rnd = seeded(seed)
    let bed: Lay[] = []
    for (let i = 0; i < n; i++) { const next = addOne(bed, rnd); if (!next) break; bed = next }
    return bed
  }
  /** what's wrong with a bed as it lies: a stick not held (floating, or held on one side of its middle only: it'd tip; one across a single
   * stick right at its middle, the two crossed, is held, OVER), one through another, sunk into the salt past a third of its radius, up
   * against the net or its trivet, or more than two layers up */
  const faults = (bed: Lay[]) => {
    const out: string[] = []
    bed.forEach((l, i) => {
      const holds = holdsOf(l, bed)
      const lo = Math.min(...holds), hi = Math.max(...holds)
      if (!holds.length || lo > OVER || hi < -OVER) out.push(`${i} 沒撐住 ${lo.toFixed(3)}..${hi.toFixed(3)}`)
      for (let j = i + 1; j < bed.length; j++) if (gapBetween(l, bed[j]) < -0.002) out.push(`${i} 穿過 ${j} ${gapBetween(l, bed[j]).toFixed(4)}`)
      if (sunkOf(l) > rOf(l) / 3) out.push(`${i} 陷進鹽裡 ${sunkOf(l).toFixed(4)}`)
      if (topOf(l) > NET_Y - 0.05) out.push(`${i} 太靠近網子 ${topOf(l).toFixed(3)}`)
      if (trivetGap(l) < 0.004) out.push(`${i} 碰到五德 ${trivetGap(l).toFixed(4)}`)
      // (two layers: its underside no higher over the salt than a stick's thickness, and a little)
      if (under(l) > (MAX_BED_LAYERS - 1) * 2 * 0.034 + 0.01) out.push(`${i} 疊太高 ${under(l).toFixed(3)}`)
    })
    return out
  }

  scenario('開頭四根：底下兩根平行、中間隔開，上面兩根橫跨在兩根上（井字）', ({ given, when, then, and }) => {
    given('一個空的炭床', (w) => { w.seed = 3 })
    when('放上四根炭', (w) => { w.bed = layBed(4, w.seed) })
    then('有兩根躺在鹽上，互相平行，中間空得下一根炭還有餘', (w) => {
      const low = (w.bed as Lay[]).filter((l) => under(l) < 0.01)
      expect(low.length).toBe(2)
      expect(Math.abs(Math.sin(low[0].yaw - low[1].yaw))).toBeLessThan(0.2)
      expect(gapBetween(low[0], low[1])).toBeGreaterThan(2 * STICK_R)
    })
    and('另外兩根差不多直角地橫跨在那兩根上，底下離開鹽，有讓空氣進去的空間', (w) => {
      const bed = w.bed as Lay[]
      const low = bed.filter((l) => under(l) < 0.01), up = bed.filter((l) => under(l) >= 0.01)
      expect(up.length).toBe(2)
      for (const l of up) {
        expect(Math.abs(Math.cos(l.yaw - low[0].yaw))).toBeLessThan(0.3)
        expect(under(l)).toBeGreaterThan(STICK_R)
        for (const b of low) expect(Math.abs(gapBetween(l, b))).toBeLessThan(0.003)
      }
    })
    and('四根都在網子底下', (w) => { for (const l of w.bed as Lay[]) expect(Math.hypot(l.x, l.z) + (l.half ?? STICK_HALF)).toBeLessThan(0.34) })
  })

  scenario('炭底下留得出讓空氣進去的縫，不會全部平躺在鹽上', ({ given, then, and }) => {
    given(`一根一根加到 ${COAL_MAX} 根（三種擺法）`, (w) => {
      w.beds = [5, 11, 23].map((seed) => {
        const rnd = seeded(seed), beds: Lay[][] = []
        let bed: Lay[] = []
        for (let n = 1; n <= COAL_MAX; n++) { bed = addOne(bed, rnd)!; beds.push(bed) }
        return beds
      })
    })
    then('從第三根起，每一刻都至少有四分之一的炭架高、離開鹽床', (w) => {
      for (const beds of w.beds as Lay[][][]) for (let n = 3; n <= COAL_MAX; n++) {
        expect(beds[n - 1].filter((l) => under(l) > STICK_R).length * 4, `${n} 根`).toBeGreaterThanOrEqual(n)
      }
    })
    and('躺在鹽上的炭不會一根挨一根擠在一起：並排的兩根中間至少空出兩公分', (w) => {
      for (const beds of w.beds as Lay[][][]) {
        const low = beds[COAL_MAX - 1].filter((l) => under(l) < STICK_R)
        for (let i = 0; i < low.length; i++) for (let j = i + 1; j < low.length; j++) {
          const a = low[i], b = low[j]
          // (side by side: about the same way, and alongside each other rather than end to end)
          const along = Math.abs((b.x - a.x) * Math.cos(a.yaw) + (b.z - a.z) * Math.sin(a.yaw))
          if (Math.abs(Math.sin(a.yaw - b.yaw)) < 0.35 && along < (a.half ?? STICK_HALF)) expect(gapBetween(a, b)).toBeGreaterThan(0.02)
        }
      }
    })
  })

  scenario(`一根、兩根……到最多 ${COAL_MAX} 根，每根都撐得住（兩邊撐著，或十字交叉壓在一根的正中間），不浮空、不陷進鹽、不互相穿過、不碰網子和五德`, ({ given, then }) => {
    given('四種擺法，每根炭的長短粗細各不同', (w) => { w.seeds = [1, 7, 19, 31] })
    then('每一種根數都沒有毛病', (w) => {
      for (const seed of w.seeds as number[]) {
        const rnd = seeded(seed)
        let bed: Lay[] = []
        for (let n = 1; n <= COAL_MAX; n++) {
          bed = addOne(bed, rnd)!
          expect(bed, `第 ${n} 根放不上去`).toBeTruthy()
          expect(faults(bed), `${n} 根`).toEqual([])
        }
      }
    })
  })

  scenario('最多的炭都放得上去，都在插串那一圈的裡面；第一把炭聚在網子底下', ({ given, then, and }) => {
    given('五種擺法', (w) => { w.seeds = [2, 4, 8, 16, 32] })
    then(`${COAL_MAX} 根都放得上去`, (w) => { for (const seed of w.seeds as number[]) expect(layBed(COAL_MAX, seed).length).toBe(COAL_MAX) })
    and('每根炭的兩頭都在插串那一圈（hearth 的 RING_FOOT）裡面，不比原本平鋪的床更往外', (w) => {
      const c = Math.cos(TURN), s = Math.sin(TURN)
      for (const seed of w.seeds as number[]) for (const l of layBed(COAL_MAX, seed)) for (const k of [-1, 1]) {
        const h = (l.half ?? STICK_HALF) / Math.sqrt(1 + l.slope * l.slope)
        const x = l.x + k * Math.cos(l.yaw) * h, z = l.z + k * Math.sin(l.yaw) * h
        const u = c * x + s * z, v = -s * x + c * z
        expect(((Math.abs(u) / 0.68) ** 4 + (Math.abs(v) / 0.59) ** 4) ** 0.25).toBeLessThan(0.97)
      }
    })
    and(`第一把（${COAL_PER_ADD.max} 根）的中心都在離床中心 0.4 以內`, (w) => {
      for (const seed of w.seeds as number[]) for (const l of layBed(COAL_PER_ADD.max, seed)) expect(Math.hypot(l.x, l.z)).toBeLessThan(0.4)
    })
  })

  scenario('燒掉底下的一根，架在上面的跟著落下來，一頭靠著還在的那根、一頭落到鹽上，不懸空', ({ given, when, then, and }) => {
    given('架好的井字（四根）', (w) => { w.bed = layBed(4, 9) })
    when('底下的一根燒掉了', (w) => {
      const bed = w.bed as Lay[]
      const gone = bed.findIndex((l) => under(l) < 0.01)
      w.was = bed.filter((_, i) => i !== gone)
      w.after = settleBed(w.was as Lay[])
    })
    then('上面兩根都往下落了', (w) => {
      const was = w.was as Lay[], after = w.after as Lay[]
      after.forEach((l, i) => { if (under(was[i]) > 0.01) expect(l.y).toBeLessThan(was[i].y - 0.005) })
    })
    and('它們斜靠著（一頭還在那根上，一頭落到鹽上），還是兩邊撐著、沒有毛病', (w) => {
      const was = w.was as Lay[], after = w.after as Lay[]
      after.forEach((l, i) => { if (under(was[i]) > 0.01) expect(Math.abs(Math.atan(l.slope))).toBeGreaterThan((5 * Math.PI) / 180) })
      expect(faults(after)).toEqual([])
    })
  })

  scenario('加炭、燒掉、撥掉灰，一直反覆，炭堆照樣架得好好的；沒滿之前總有地方放', ({ given, when, then }) => {
    given('一個空的炭床', (w) => { w.rnd = seeded(77); w.bed = [] as Lay[]; w.bad = [] as string[] })
    when('反覆：加一把炭、燒掉最舊的幾根、偶爾撥掉幾根燒成灰的', (w) => {
      const rnd = w.rnd as () => number
      let bed = w.bed as Lay[]
      for (let step = 0; step < 50; step++) {
        const load = COAL_PER_ADD.min + Math.floor(rnd() * 2)
        for (let k = 0; k < load && bed.length < COAL_MAX; k++) {
          const next = addOne(bed, rnd)
          if (!next) { (w.bad as string[]).push(`第 ${step} 回：${bed.length} 根就放不下了`); break }
          bed = next
        }
        // (the oldest burn through first; now and then the ash is knocked off a few, oldest first among them)
        const burn = 1 + Math.floor(rnd() * 4) + (rnd() < 0.3 ? Math.floor(rnd() * 5) : 0)
        bed = settleBed(bed.slice(Math.min(burn, bed.length)))
        for (const f of faults(bed)) (w.bad as string[]).push(`第 ${step} 回：${f}`)
      }
      w.bed = bed
    })
    then('沒有一回出毛病', (w) => { expect(w.bad).toEqual([]) })
  })

  scenario('燒掉中間的井字以後再加炭，先補回中間', ({ given, when, then }) => {
    given('架了二十根的炭床', (w) => { w.rnd = seeded(41); w.bed = layBed(20, 41) })
    when('最先放的中間四根燒掉，再加四根', (w) => {
      const rnd = w.rnd as () => number
      let bed = settleBed((w.bed as Lay[]).slice(4))
      const before = bed.length
      for (let k = 0; k < 4; k++) bed = addOne(bed, rnd)!
      w.added = bed.slice(before)
    })
    then('新加的四根都回到網子正中間', (w) => { for (const l of w.added as Lay[]) expect(Math.hypot(l.x, l.z)).toBeLessThan(0.2) })
  })

  scenario('五德的三隻腳站的地方留空，炭不會壓在腳上（第 211 項起）', ({ given, then }) => {
    given(`放滿 ${COAL_MAX} 根`, (w) => { w.bed = layBed(COAL_MAX, 13) })
    then('每一根離五德的腳都有一隻腳的空間', (w) => {
      for (const l of w.bed as Lay[]) for (const [fx, fz] of FEET) {
        const dx = Math.cos(l.yaw), dz = Math.sin(l.yaw), h = l.half ?? STICK_HALF
        const u = Math.max(-h, Math.min(h, (fx - l.x) * dx + (fz - l.z) * dz))
        // (its round clear of the foot's, a disc 2 cm round)
        expect(Math.hypot(fx - (l.x + dx * u), fz - (l.z + dz * u))).toBeGreaterThan(rOf(l) + 0.02)
      }
    })
  })
})

// (item 199: the gauge at 94% over a bed of grey ash)
feature('炭火量表多少，爐上就有幾根燒紅的炭（第 199 項）', () => {
  scenario('滿火時大約一整床在燒，火小了燒紅的跟著變少', ({ then, and }) => {
    then('滿火約 36 根，不超過炭床放得下的', () => { expect(glowingFor(1)).toBe(36); expect(glowingFor(1)).toBeLessThanOrEqual(COAL_MAX) })
    and('94% 時 34 根，一半時 18 根', () => { expect(glowingFor(0.94)).toBe(34); expect(glowingFor(0.5)).toBe(18) })
    and('熄了就一根都沒有，一點點火至少還有一根', () => { expect(glowingFor(0)).toBe(0); expect(glowingFor(0.02)).toBe(1) })
  })
  scenario('加一把炭，燒紅的就多一把', ({ given, when, then }) => {
    given('火在一半', (w) => { w.f = 0.5 })
    when('加一把炭', (w) => { w.g = glowingFor(afterCharcoal(w.f)) - glowingFor(w.f) })
    then('多出約一把的根數（6～7 根）', (w) => { expect(w.g).toBeGreaterThanOrEqual(COAL_PER_ADD.min); expect(w.g).toBeLessThanOrEqual(COAL_PER_ADD.max) })
  })
})
