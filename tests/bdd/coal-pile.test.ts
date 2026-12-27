import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { afterCharcoal, canAddCharcoal } from '@/game/money/economy'
import { HEARTH_BOX, SALT } from '@/game/kitchen/hearthBox'
import { alongWay, bedStick, burntOn, CHUNK_R, COAL_MAX, COAL_PER_ADD, crateStick, crumble, FEET, gapBetween, gatherIn, glowingFor, heightOver, holdsOf, keepBurning, lastsFor, type Lay, MAX_LAYERS, NET_Y, OVER, pieceOf, placeStick, roomFor, settleBed, settlePieces, STICK_HALF, STICK_R, sunkOf, surfaceY, throwForce, topOf, trivetGap, wayOver } from '@/game/kitchen/coalPile'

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
  // (item 2025, the owner's 「整個照影片改」: the bed level from end to end, a little under its iron frame, no mound any more)
  scenario('鹽床壓得平平的，低爐框一點點，炭擺在哪裡都是同一個高度（第 2025 項）', ({ given, then, and }) => {
    given('從中間到爐邊的七個地方', (w) => { w.at = [[0, 0], [0.2, 0], [-0.4, 0.3], [0.6, -0.5], [0.9, 0.6], [-1.1, -1.9], [0, -1.2]] })
    then('每一處都是壓平的鹽面', (w) => { for (const [x, z] of w.at as [number, number][]) expect(surfaceY(x, z)).toBe(SALT.y) })
    and('比爐框的上緣低，不到三公分', () => { expect(HEARTH_BOX.top - SALT.y).toBeGreaterThan(0); expect(HEARTH_BOX.top - SALT.y).toBeLessThan(0.03) })
  })
})

// (item 1835, the owner's 「柴火堆，之前做的都方方正正的。請比照日式燒烤店真正的排法」: item 1544's cribs, sticks all of a size square to the
// frame. What still holds of them and of item 211's bed (every stick goes on, held, into nothing, under the net, clear of the trivet and
// the skewers' ring, the first ones in the middle, those over one burnt through coming down) is kept below)
feature('炭照日式燒烤店真正的排法：粗的墊底，其他的斜靠在一起堆成一座，中間高、四周低（第 1835 項）', () => {
  // (the hearth frame's way, as hearth's BED_TURN has it: its length along (0.81, -0.59))
  const TURN = Math.atan2(-0.59, 0.81), WAYS = 4
  const salt = (l: Lay) => surfaceY(l.x, l.z)
  const rOf = (l: Lay) => l.r ?? STICK_R, halfOf = (l: Lay) => l.half ?? STICK_HALF
  const tilt = (l: Lay) => (Math.abs(Math.atan(l.slope)) * 180) / Math.PI
  const volume = (l: Lay) => halfOf(l) * rOf(l) ** 2
  /** how high its underside is over the salt at its middle */
  const under = (l: Lay) => l.y - rOf(l) / Math.sqrt(1 + l.slope * l.slope) - salt(l)
  /** one stick laid on the bed as it lies (a new one out of the crate, its own size), the rest as they were */
  const addOne = (bed: Lay[], rnd: () => number): Lay[] | null => {
    const size = crateStick(rnd, bed.length)
    const s = bedStick(bed, rnd, 0, TURN, size)
    return s && [...bed, { x: s.x, z: s.z, yaw: s.yaw, y: s.rest.y, slope: s.rest.slope, half: size.half, r: size.r, slot: s.slot }]
  }
  const layBed = (n: number, seed: number) => {
    const rnd = seeded(seed)
    let bed: Lay[] = []
    for (let i = 0; i < n; i++) { const next = addOne(bed, rnd); if (!next) break; bed = next }
    return bed
  }
  const settled = (bed: Lay[]) => settleBed(bed, 0, TURN)
  /** which of the ways of laying it a bed's laid in, and which bed of all of them */
  const bedOf = (bed: Lay[]) => Math.floor(bed[0].slot! / 1e6), wayOf = (bed: Lay[]) => bedOf(bed) % WAYS
  /** two beds of each way, of `n` sticks */
  const everyWay = (n: number, from = 1) => {
    const out: Lay[][][] = Array.from({ length: WAYS }, () => [])
    for (let seed = from; out.some((b) => b.length < 2) && seed < from + 400; seed++) { const way = wayOf(layBed(1, seed)); if (out[way].length < 2) out[way].push(layBed(n, seed)) }
    return out.flat()
  }
  /** a bed's middle: where the most of its charcoal is */
  const middle = (bed: Lay[]) => {
    const all = bed.reduce((a, l) => a + volume(l), 0)
    return { x: bed.reduce((a, l) => a + l.x * volume(l), 0) / all, z: bed.reduce((a, l) => a + l.z * volume(l), 0) / all }
  }
  /** how high the charcoal stands over the salt at a place (0: none there) */
  const heightAt = (bed: Lay[], x: number, z: number) => {
    let top = 0
    for (const l of bed) for (let i = -20; i <= 20; i++) {
      const c = 1 / Math.sqrt(1 + l.slope * l.slope), t = ((halfOf(l) - rOf(l)) * i) / 20, d = Math.hypot(l.x + Math.cos(l.yaw) * c * t - x, l.z + Math.sin(l.yaw) * c * t - z)
      if (d < rOf(l)) top = Math.max(top, l.y + l.slope * c * t + Math.sqrt(rOf(l) ** 2 - d * d) - surfaceY(x, z))
    }
    return top
  }
  /** what's wrong with a bed as it lies: a stick not held (floating, or held on one side of its middle only: it'd tip; one across a single
   * stick right at its middle, the two crossed, is held, OVER), one through another, sunk into the salt past a third of its radius, up
   * against the net or its trivet, or out at the skewers */
  const faults = (bed: Lay[]) => {
    const out: string[] = [], c = Math.cos(TURN), s = Math.sin(TURN)
    bed.forEach((l, i) => {
      const holds = holdsOf(l, bed)
      const lo = Math.min(...holds), hi = Math.max(...holds)
      if (!holds.length || lo > OVER || hi < -OVER) out.push(`${i} 沒撐住 ${lo.toFixed(3)}..${hi.toFixed(3)}`)
      for (let j = i + 1; j < bed.length; j++) if (gapBetween(l, bed[j]) < -0.002) out.push(`${i} 穿過 ${j} ${gapBetween(l, bed[j]).toFixed(4)}`)
      if (sunkOf(l) > rOf(l) / 3) out.push(`${i} 陷進鹽裡 ${sunkOf(l).toFixed(4)}`)
      if (topOf(l) > NET_Y - 0.05) out.push(`${i} 太靠近網子 ${topOf(l).toFixed(3)}`)
      if (trivetGap(l) < 0.004) out.push(`${i} 碰到五德 ${trivetGap(l).toFixed(4)}`)
      for (const k of [-1, 1]) {
        const h = halfOf(l) / Math.sqrt(1 + l.slope * l.slope), x = l.x + k * Math.cos(l.yaw) * h, z = l.z + k * Math.sin(l.yaw) * h, u = c * x + s * z, v = -s * x + c * z
        if (((Math.abs(u) / 0.68) ** 4 + (Math.abs(v) / 0.59) ** 4) ** 0.25 > 0.97) out.push(`${i} 伸到插串那一圈`)
      }
    })
    return out
  }

  scenario('先放三根粗的平躺墊底，後面的斜靠上去', ({ given, when, then, and }) => {
    given('一個空的炭床（六種）', (w) => { w.seeds = [3, 5, 9, 14, 22, 40] })
    when('放上一把炭（七根）', (w) => { w.beds = (w.seeds as number[]).map((seed) => layBed(7, seed)) })
    then('前三根是粗的，至少兩根躺在鹽上', (w) => {
      for (const bed of w.beds as Lay[][]) {
        for (const l of bed.slice(0, 3)) expect(rOf(l)).toBeGreaterThan(0.034)
        expect(bed.slice(0, 3).filter((l) => under(l) < 0.01).length).toBeGreaterThanOrEqual(2)
      }
    })
    and('後面四根裡，每一堆都有斜靠著的（斜 8 度以上，一頭高、一頭低），合起來一半以上', (w) => {
      const leant = (w.beds as Lay[][]).map((bed) => bed.slice(3).filter((l) => tilt(l) > 8).length)
      expect(Math.min(...leant)).toBeGreaterThanOrEqual(1)
      expect(leant.reduce((x, y) => x + y, 0)).toBeGreaterThan((4 * leant.length) / 2)
    })
  })

  scenario('堆成一座：中間高、四周低，不是一層平的，也不是格子', ({ given, then, and }) => {
    given('四種擺法各兩堆，每堆 36 根（滿火的根數）', (w) => { w.beds = everyWay(36) })
    then('中間的炭比外圈高出一倍以上，最高的離網子還有五公分', (w) => {
      for (const bed of w.beds as Lay[][]) {
        const m = middle(bed), ring = (r0: number, r1: number) => {
          let sum = 0, n = 0
          for (let a = 0; a < 24; a++) for (let k = 0; k <= 3; k++) { const r = r0 + ((r1 - r0) * k) / 3, t = (a * Math.PI) / 12; sum += heightAt(bed, m.x + Math.cos(t) * r, m.z + Math.sin(t) * r); n++ }
          return sum / n
        }
        expect(ring(0, 0.15)).toBeGreaterThan(2 * ring(0.33, 0.45))
        expect(Math.max(...bed.map(topOf))).toBeLessThan(NET_Y - 0.05)
      }
    })
    and('一半以上的炭斜靠著（斜 8 度以上），沒有一根比 45 度還陡', (w) => {
      for (const bed of w.beds as Lay[][]) {
        expect(bed.filter((l) => tilt(l) > 8).length * 2).toBeGreaterThan(bed.length)
        for (const l of bed) expect(tilt(l)).toBeLessThan(45)
      }
    })
    and('方向不排成格子（井字是 1，完全沒有規律是 0：都在 0.35 以下）', (w) => {
      for (const bed of w.beds as Lay[][]) {
        const c = bed.reduce((a, l) => a + Math.cos(4 * l.yaw), 0), s = bed.reduce((a, l) => a + Math.sin(4 * l.yaw), 0)
        expect(Math.hypot(c, s) / bed.length).toBeLessThan(0.35)
      }
    })
    and('也不是亂丟：外圈的炭四根有三根以上頭朝著火', (w) => {
      for (const bed of w.beds as Lay[][]) {
        const m = middle(bed), outer = bed.filter((l) => Math.hypot(l.x - m.x, l.z - m.z) > 0.28)
        expect(outer.length).toBeGreaterThan(5)
        expect(outer.filter((l) => Math.abs(Math.cos(l.yaw - Math.atan2(l.z - m.z, l.x - m.x))) > 0.7).length).toBeGreaterThan(0.75 * outer.length)
      }
    })
  })

  scenario('炭長短粗細不一：短的斷炭、細長的、粗的、一般的都有', ({ given, then, and }) => {
    given('從炭箱拿出來的 200 根', (w) => { const rnd = seeded(8); w.sticks = Array.from({ length: 200 }, () => crateStick(rnd)) })
    then('最短的不到最長的一半，最細的不到最粗的七成', (w) => {
      const s = w.sticks as ReturnType<typeof crateStick>[], half = s.map((q) => q.half), r = s.map((q) => q.r)
      expect(Math.min(...half)).toBeLessThan(Math.max(...half) / 2)
      expect(Math.min(...r)).toBeLessThan(0.7 * Math.max(...r))
    })
    and('六種樣子（長的、粗的、斜斷的、劈半的、劈開的、斷頭的）都有，每一種至少十根', (w) => {
      const s = w.sticks as ReturnType<typeof crateStick>[]
      for (let k = 0; k < 6; k++) expect(s.filter((q) => q.shape === k).length, `第 ${k} 種`).toBeGreaterThanOrEqual(10)
    })
  })

  scenario('火有強有弱：一側的炭比另一側多；「片寄せ」的八成都在一邊', ({ given, then, and }) => {
    /** of a bed's charcoal, how much is on the side of the hearth it has the most on */
    const most = (bed: Lay[]) => {
      const all = bed.reduce((a, l) => a + volume(l), 0)
      return Math.max(...Array.from({ length: 24 }, (_, k) => bed.reduce((a, l) => a + (Math.cos((k * Math.PI) / 12) * l.x + Math.sin((k * Math.PI) / 12) * l.z > 0 ? volume(l) : 0), 0) / all))
    }
    given('四種擺法各兩堆，每堆 36 根', (w) => { w.beds = everyWay(36, 50) })
    then('每一堆較多的那一側都有 58% 以上的炭', (w) => { for (const bed of w.beds as Lay[][]) expect(most(bed)).toBeGreaterThan(0.58) })
    and('片寄せ的有 78% 以上', (w) => { for (const bed of (w.beds as Lay[][]).filter((b) => wayOf(b) === 1)) expect(most(bed)).toBeGreaterThan(0.78) })
  })

  scenario('每次開火的擺法不一樣', ({ given, then, and }) => {
    given('連續二十天開火', (w) => { w.beds = Array.from({ length: 20 }, (_, day) => layBed(3, 60 + day)) })
    then('四種擺法都出現過', (w) => { expect(new Set((w.beds as Lay[][]).map(wayOf)).size).toBe(WAYS) })
    and('連朝哪邊、轉多少一起算，至少有十種', (w) => { expect(new Set((w.beds as Lay[][]).map(bedOf)).size).toBeGreaterThanOrEqual(10) })
  })

  scenario(`一根、兩根……到最多 ${COAL_MAX} 根，每根都撐得住（兩邊撐著，或十字交叉壓在一根的正中間），不浮空、不陷進鹽、不互相穿過、不碰網子和五德、不伸到插串那一圈`, ({ given, then }) => {
    given('六堆，每根炭的長短粗細各不同', (w) => { w.seeds = [1, 2, 7, 16, 19, 31] })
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

  scenario('第一把炭聚在網子底下', ({ given, then }) => {
    given('五堆', (w) => { w.seeds = [2, 4, 8, 16, 32] })
    then(`第一把（${COAL_PER_ADD.max} 根）的中心都在離床中心 0.4 以內`, (w) => {
      for (const seed of w.seeds as number[]) for (const l of layBed(COAL_PER_ADD.max, seed)) expect(Math.hypot(l.x, l.z)).toBeLessThan(0.4)
    })
  })

  scenario('加炭只把新的靠上去，原來的一根都不動', ({ given, when, then }) => {
    given('一堆燒著的炭（24 根）', (w) => { w.rnd = seeded(17); w.bed = settled(layBed(24, 17)) })
    when('再加一把', (w) => { let bed = w.bed as Lay[]; for (let k = 0; k < COAL_PER_ADD.max; k++) bed = addOne(bed, w.rnd as () => number)!; w.after = settled(bed) })
    then('原來的 24 根都還在原來的地方、原來的斜度', (w) => {
      ;(w.bed as Lay[]).forEach((l, i) => { const q = (w.after as Lay[])[i]; expect(Math.hypot(q.x - l.x, q.y - l.y, q.z - l.z)).toBeLessThan(1e-9); expect(Math.abs(q.slope - l.slope)).toBeLessThan(1e-9) })
    })
  })

  scenario('燒掉底下的一根，靠在上面的跟著滑下來，其他的不動：堆的樣子慢慢變，不會跳成別的樣子', ({ given, when, then, and }) => {
    given('四種擺法各兩堆，每堆 30 根', (w) => { w.beds = everyWay(30, 90) })
    when('最先放的六根，一根一根燒掉', (w) => {
      w.steps = (w.beds as Lay[][]).flatMap((bed) => {
        const steps: { was: Lay[]; now: Lay[] }[] = []
        for (let k = 0, on = bed; k < 6; k++) { const was = on.slice(1); on = settled(was); steps.push({ was, now: on }) }
        return steps
      })
    })
    then('每一步都沒有浮空、互相穿過或碰到網子的', (w) => { for (const { now } of w.steps as { now: Lay[] }[]) expect(faults(now)).toEqual([]) })
    and('平均每燒掉一根，三根裡有兩根以上完全沒動', (w) => {
      const steps = w.steps as { was: Lay[]; now: Lay[] }[]
      const still = steps.map(({ was, now }) => now.filter((l, i) => Math.hypot(l.x - was[i].x, l.y - was[i].y, l.z - was[i].z) < 0.001).length / now.length)
      expect(still.reduce((a, b) => a + b, 0) / still.length).toBeGreaterThan(0.67)
    })
    and('動的那些，一百根裡有九十五根以上移動不到一根炭的長度', (w) => {
      const moved = (w.steps as { was: Lay[]; now: Lay[] }[]).flatMap(({ was, now }) => now.map((l, i) => Math.hypot(l.x - was[i].x, l.y - was[i].y, l.z - was[i].z))).filter((d) => d >= 0.001)
      expect(moved.length).toBeGreaterThan(20)
      expect(moved.filter((d) => d < 2 * STICK_HALF).length).toBeGreaterThan(0.95 * moved.length)
    })
  })

  /** how high the charcoal stands over the salt on average, between so far and so far out from a place */
  const standing = (bed: Lay[], m: { x: number; z: number }, r0: number, r1: number) => {
    let sum = 0, n = 0
    for (let i = -16; i <= 16; i++) for (let j = -16; j <= 16; j++) { const d = Math.hypot(i, j) * 0.02; if (d >= r0 && d < r1) { sum += heightAt(bed, m.x + i * 0.02, m.z + j * 0.02); n++ } }
    return sum / n
  }
  /** a bed an evening on: `n` sticks laid, the oldest out three at a time as they're raked over, the loose ones round it pushed in after them */
  const burnt = (bed: Lay[], gone: number) => {
    const steps: { was: Lay[]; slumped: Lay[]; now: Lay[] }[] = []
    let on = bed
    for (let left = gone; left > 0; left -= 3) { const was = on.slice(Math.min(3, left)), slumped = settled(was); on = gatherIn(slumped, 3, 0, TURN).bed; steps.push({ was, slumped, now: on }) }
    return steps
  }

  scenario('中間的炭最早放、最先燒掉：四周的跟著往中間塌，撥灰時外圈的撥到堆上，中間不會空成一圈', ({ given, when, then, and }) => {
    given('四種擺法各兩堆，每堆 34 根', (w) => { w.beds = everyWay(34, 200) })
    when('最先放的十二根燒掉，三根三根撥出來', (w) => { w.steps = (w.beds as Lay[][]).map((bed) => burnt(bed, 12)) })
    then('每一堆的中間還是比四周高，平均高出四成以上', (w) => {
      const beds = w.beds as Lay[][]
      const over = (w.steps as ReturnType<typeof burnt>[]).map((of, k) => { const m = middle(beds[k]), bed = of[of.length - 1].now; return standing(bed, m, 0, 0.12) / standing(bed, m, 0.2, 0.3) })
      expect(Math.min(...over)).toBeGreaterThan(1.05)
      expect(over.reduce((a, b) => a + b, 0) / over.length).toBeGreaterThan(1.4)
    })
    and('中間沒有空著的一大塊：離中心 12 公分以內，每一堆都有一半以上的地方有炭，平均三分之二以上', (w) => {
      const beds = w.beds as Lay[][]
      const full = (w.steps as ReturnType<typeof burnt>[]).map((of, k) => {
        const m = middle(beds[k]), bed = of[of.length - 1].now
        let on = 0, n = 0
        for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (Math.hypot(i, j) <= 6) { n++; if (heightAt(bed, m.x + i * 0.02, m.z + j * 0.02) > 0) on++ }
        return on / n
      })
      expect(Math.min(...full)).toBeGreaterThan(0.5)
      expect(full.reduce((a, b) => a + b, 0) / full.length).toBeGreaterThan(2 / 3)
    })
    and('每一步都沒有浮空、互相穿過或碰到網子的', (w) => { for (const { slumped, now } of (w.steps as ReturnType<typeof burnt>[]).flat()) { expect(faults(slumped)).toEqual([]); expect(faults(now)).toEqual([]) } })
    and('塌下來的往下，不會往上抬；一百根裡有九十五根以上移動不到 16 公分', (w) => {
      const moved = (w.steps as ReturnType<typeof burnt>[]).flat().flatMap(({ was, slumped }) => slumped.map((l, i) => ({ up: l.y - was[i].y, far: Math.hypot(l.x - was[i].x, l.y - was[i].y, l.z - was[i].z) }))).filter((q) => q.far >= 0.001)
      expect(moved.length).toBeGreaterThan(40)
      expect(moved.filter((q) => q.up < 0.01).length).toBeGreaterThan(0.95 * moved.length)
      expect(moved.filter((q) => q.far < 0.16).length).toBeGreaterThan(0.95 * moved.length)
    })
  })

  scenario('短的、外圈的先燒完，墊底的三根粗的撐到最後：堆從外面小下去，中間一直是最高的', ({ given, when, then, and }) => {
    given('四種擺法各兩堆，每堆 30 根', (w) => { w.beds = everyWay(30, 500) })
    when('一根一根燒完，剩下的跟著塌，燒到剩十根', (w) => {
      w.runs = (w.beds as Lay[][]).map((bed) => {
        const steps: { gone: Lay; now: Lay[] }[] = []
        let on = bed
        while (on.length > 10) {
          const lasts = on.map((l) => lastsFor(l, TURN)), next = lasts.indexOf(Math.min(...lasts)), gone = on[next]
          on = settled(on.filter((_, i) => i !== next))
          steps.push({ gone, now: on })
        }
        return steps
      })
    })
    then('燒掉的二十根裡沒有墊底的三根', (w) => {
      for (const steps of w.runs as { gone: Lay }[][]) expect(steps.filter(({ gone }) => gone.slot! % 1e6 < 3).length).toBe(0)
    })
    and('先燒完的十根比後燒完的十根短細，而且在外面', (w) => {
      const beds = w.beds as Lay[][], mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
      for (const [k, steps] of (w.runs as { gone: Lay }[][]).entries()) {
        const m = middle(beds[k]), out = (l: Lay) => Math.hypot(l.x - m.x, l.z - m.z), stay = beds[k].filter((l) => !steps.slice(0, 10).some(({ gone }) => gone.slot === l.slot))
        expect(mean(steps.slice(0, 10).map(({ gone }) => volume(gone)))).toBeLessThan(mean(stay.map(volume)))
        expect(mean(steps.slice(0, 10).map(({ gone }) => out(gone)))).toBeGreaterThan(mean(stay.map(out)))
      }
    })
    and('每一步的中間都比四周高；燒到剩十根，每一堆的中間都還有原來的一半以上，平均七成以上', (w) => {
      const beds = w.beds as Lay[][], left: number[] = []
      for (const [k, steps] of (w.runs as { now: Lay[] }[][]).entries()) {
        const m = middle(beds[k])
        for (const { now } of steps) expect(standing(now, m, 0, 0.1)).toBeGreaterThan(standing(now, m, 0.2, 0.3))
        left.push(standing(steps[steps.length - 1].now, m, 0, 0.1) / standing(beds[k], m, 0, 0.1))
      }
      expect(Math.min(...left)).toBeGreaterThan(0.5)
      expect(left.reduce((x, y) => x + y, 0) / left.length).toBeGreaterThan(0.7)
    })
    and('每一步都沒有浮空、互相穿過或碰到網子的', (w) => { for (const steps of w.runs as { now: Lay[] }[][]) for (const { now } of steps) expect(faults(now)).toEqual([]) })
  })

  scenario('撥攏：一次最多撥三根，都是外圈上面沒壓著東西的，往裡推一兩個手掌，疊到堆上；其他的一根都不動', ({ given, when, then, and }) => {
    given('燒掉九根的炭床（八堆）', (w) => { w.beds = everyWay(34, 300).map((bed) => settled(bed.slice(9))) })
    when('撥攏一次', (w) => { w.after = (w.beds as Lay[][]).map((bed) => gatherIn(bed, 3, 0, TURN)) })
    const pairs = (w: Record<string, unknown>) => (w.beds as Lay[][]).map((bed, k) => { const { bed: after, pushed } = (w.after as ReturnType<typeof gatherIn>[])[k]; return { bed, after, m: middle(bed), pushed: pushed.map((p) => p.i), ways: pushed.map((p) => p.way) } })
    then('每堆撥一到三根，都撥得更靠近中間，離原來的地方不到 40 公分', (w) => {
      for (const { bed, after, m, pushed } of pairs(w)) {
        expect(pushed.length).toBeGreaterThanOrEqual(1)
        expect(pushed.length).toBeLessThanOrEqual(3)
        for (const i of pushed) {
          expect(Math.hypot(after[i].x - m.x, after[i].z - m.z)).toBeLessThan(Math.hypot(bed[i].x - m.x, bed[i].z - m.z))
          expect(Math.hypot(after[i].x - bed[i].x, after[i].y - bed[i].y, after[i].z - bed[i].z)).toBeLessThan(0.4)
        }
      }
    })
    and('撥過去的壓在別的上面，沒撥的還在原來的地方', (w) => {
      for (const { bed, after, pushed } of pairs(w)) {
        const top = Math.max(...bed.map((l) => l.slot!))
        bed.forEach((l, i) => { if (pushed.includes(i)) expect(after[i].slot!).toBeGreaterThan(top); else expect(after[i]).toEqual(l) })
        expect(settled(after)).toEqual(after)
      }
    })
    and('沒有浮空、互相穿過或碰到網子的', (w) => { for (const { after } of pairs(w)) expect(faults(after)).toEqual([]) })
    and('推的路上從別的炭上面滑過去：擦進去不到 1 公分，不碰五德，也不碰網子', (w) => {
      for (const { bed, after, pushed, ways } of pairs(w)) pushed.forEach((i, n) => {
        const a = bed[i], b = after[i], way = ways[n].at
        // (the ones before it pushed in already, those after it still where they lay)
        const others = bed.map((l, j) => (pushed.indexOf(j) >= 0 && pushed.indexOf(j) < n ? after[j] : l)).filter((_, j) => j !== i)
        expect(way[0]).toEqual([0, a.y])
        expect(way[way.length - 1][0]).toBeCloseTo(1, 6)
        expect(way[way.length - 1][1]).toBeCloseTo(b.y, 6)
        for (const [f, y] of way) {
          const l = { ...b, x: a.x + (b.x - a.x) * f, y, z: a.z + (b.z - a.z) * f, yaw: a.yaw + (b.yaw - a.yaw) * f, slope: a.slope + (b.slope - a.slope) * f }
          expect(Math.min(...others.map((o) => gapBetween(l, o)))).toBeGreaterThan(-0.01)
          expect(trivetGap(l)).toBeGreaterThanOrEqual(0)
          expect(topOf(l)).toBeLessThan(NET_Y)
        }
      })
    })
  })

  scenario('加炭、燒掉、撥掉灰，一直反覆，炭堆照樣靠得好好的；沒滿之前總有地方放；擺法不會中途換掉', ({ given, when, then, and }) => {
    given('一個空的炭床', (w) => { w.rnd = seeded(77); w.bed = [] as Lay[]; w.bad = [] as string[]; w.kinds = new Set<number>() })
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
        // (the oldest burn through first; now and then the ash is knocked off a few, oldest first among them; never the last of it)
        const burn = 1 + Math.floor(rnd() * 4) + (rnd() < 0.3 ? Math.floor(rnd() * 5) : 0)
        bed = gatherIn(settled(bed.slice(Math.min(burn, bed.length - 1))), burn > 2 ? 3 : 0, 0, TURN).bed
        ;(w.kinds as Set<number>).add(bedOf(bed))
        for (const f of faults(bed)) (w.bad as string[]).push(`第 ${step} 回：${f}`)
      }
      w.bed = bed
    })
    then('沒有一回出毛病', (w) => { expect(w.bad).toEqual([]) })
    and('從頭到尾是同一種擺法', (w) => { expect((w.kinds as Set<number>).size).toBe(1) })
  })

  scenario('中間的燒掉以後再加炭，先補回中間', ({ given, when, then }) => {
    given('堆了二十四根的炭床（六堆）', (w) => { w.beds = [41, 42, 43, 44, 45, 46].map((seed) => layBed(24, seed)) })
    when('最先放的中間六根燒掉，再加四根', (w) => {
      w.added = (w.beds as Lay[][]).flatMap((was, i) => {
        const rnd = seeded(300 + i), m = middle(was)
        let bed = settled(was.slice(6))
        const before = bed.length
        for (let k = 0; k < 4; k++) bed = addOne(bed, rnd)!
        return bed.slice(before).map((l) => Math.hypot(l.x - m.x, l.z - m.z))
      })
    })
    then('新加的大多靠回堆的中間，不是散在外圈', (w) => { const d = w.added as number[]; expect(d.filter((v) => v < 0.28).length).toBeGreaterThan(0.7 * d.length) })
  })

  scenario('五德的三隻腳站的地方留空，炭不會壓在腳上（第 211 項起）', ({ given, then }) => {
    given(`四種擺法各兩堆，放滿 ${COAL_MAX} 根`, (w) => { w.beds = everyWay(COAL_MAX, 13) })
    then('每一根離五德的腳都有一隻腳的空間', (w) => {
      for (const bed of w.beds as Lay[][]) for (const l of bed) for (const [fx, fz] of FEET) {
        // (its ends worn round, as the heap has them: item 2025, the level bed lets one's end up to a foot's edge)
        const dx = Math.cos(l.yaw), dz = Math.sin(l.yaw), h = halfOf(l) - rOf(l)
        const u = Math.max(-h, Math.min(h, (fx - l.x) * dx + (fz - l.z) * dz))
        // (its round clear of the foot's, a disc 2 cm round)
        expect(Math.hypot(fx - (l.x + dx * u), fz - (l.z + dz * u))).toBeGreaterThan(rOf(l) + 0.02)
      }
    })
  })

  // (the whole heap breaking up in the half minute after the shop's shut: one that rolled 41 cm went right into the one there before it,
  // looked for only about where it had started)
  scenario('碎塊從堆頂一路滾到堆腳，也不會疊進先滾到那裡的另一塊', ({ given, when, then, and }) => {
    given('兩堆 30 根的炭', (w) => { w.beds = [158, 189].map((seed) => [seed, layBed(30, seed)]) })
    when('堆頂六十個地方各碎下一塊，滾完停住，同一個地方再碎下一塊', (w) => {
      w.pairs = (w.beds as [number, Lay[]][]).flatMap(([seed, bed]) => {
        const rnd = seeded(900 + seed)
        return Array.from({ length: 60 }, () => {
          const c = bed[Math.floor(rnd() * bed.length)], t = (rnd() * 2 - 1) * halfOf(c)
          const from = pieceOf(c.x + Math.cos(c.yaw) * t, c.z + Math.sin(c.yaw) * t, 0.4, rnd() * 3.14, 0.08)
          const [first, second] = settlePieces([from, from], bed, 0, TURN)
          return { from, first, second }
        })
      })
    })
    then('第二塊停在第一塊旁邊或上面，沒有陷進去', (w) => {
      for (const { first, second } of w.pairs as { first: Lay; second: Lay }[]) expect(gapBetween(first, second)).toBeGreaterThan(-0.003)
    })
    // (item 2025: forty down the old mound's side; on the level bed it stops sooner)
    and('最遠的滾了二十五公分以上', (w) => {
      expect(Math.max(...(w.pairs as { from: Lay; first: Lay }[]).map(({ from, first }) => Math.hypot(first.x - from.x, first.z - from.z)))).toBeGreaterThan(0.25)
    })
  })

  scenario('短的斷炭燒透只碎成兩三塊，都在它躺著的地方，不浮空', ({ given, when, then, and }) => {
    given('堆裡最短的一根', (w) => {
      const bed = layBed(30, 27)
      w.stick = bed.reduce((a, l) => (halfOf(l) < halfOf(a) ? l : a))
      w.below = bed.filter((l) => l !== w.stick && l.y < (w.stick as Lay).y)
    })
    when('它燒透碎掉（二十次）', (w) => { const rnd = seeded(5); w.falls = Array.from({ length: 20 }, () => crumble(w.stick, w.below, rnd)) })
    then('每次兩到三塊，加起來不比它長', (w) => {
      for (const chunks of w.falls as ReturnType<typeof crumble>[]) {
        expect(chunks.length).toBeGreaterThanOrEqual(2)
        expect(chunks.length).toBeLessThanOrEqual(3)
        expect(chunks.reduce((a, c) => a + c.len, 0)).toBeLessThanOrEqual(2 * halfOf(w.stick))
      }
    })
    and('都在它自己的長度之內，沒有一塊陷進鹽裡', (w) => {
      const l = w.stick as Lay
      for (const c of (w.falls as ReturnType<typeof crumble>[]).flat()) {
        expect(Math.hypot(c.x - l.x, c.z - l.z)).toBeLessThan(halfOf(l) + 0.03)
        expect(c.y).toBeGreaterThanOrEqual(surfaceY(c.x, c.z) + CHUNK_R - 1e-9)
      }
    })
  })

  scenario('碎塊落在炭堆的縫裡，或滾到堆的腳邊：不浮空、不陷進別的炭，堆塌下來也不會壓在裡面', ({ given, when, then, and }) => {
    given('三堆 36 根的炭', (w) => { w.beds = [71, 72, 73].map((seed) => layBed(36, seed)) })
    when('最先放的十二根一根接一根燒透碎掉，上面的塌下來，中間又添了六根', (w) => {
      w.ends = (w.beds as Lay[][]).map((was, i) => {
        const rnd = seeded(500 + i)
        let bed = was, bits: Lay[] = []
        for (let k = 0; k < 12; k++) {
          const c = bed[0], up = (x: number, z: number) => c.y + c.slope * ((x - c.x) * Math.cos(c.yaw) + (z - c.z) * Math.sin(c.yaw))
          bits.push(...crumble(c, [], rnd).map((q) => pieceOf(q.x, q.z, up(q.x, q.z), q.yaw, q.len)))
          bed = settled(bed.slice(1))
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
    and('沒有一塊陷進哪一根炭裡、碰到五德，或滾到插串那一圈', (w) => {
      const c = Math.cos(TURN), s = Math.sin(TURN)
      for (const { bed, bits } of w.ends as { bed: Lay[]; bits: Lay[] }[]) for (const p of bits) {
        for (const l of bed) expect(gapBetween(p, l)).toBeGreaterThan(-0.003)
        expect(trivetGap(p)).toBeGreaterThan(-0.001)
        expect(((Math.abs(c * p.x + s * p.z) / 0.68) ** 4 + (Math.abs(c * p.z - s * p.x) / 0.59) ** 4) ** 0.25).toBeLessThan(0.97)
      }
    })
    and('沒有一塊比堆頂還高：離網子還有五公分', (w) => {
      for (const { bits } of w.ends as { bed: Lay[]; bits: Lay[] }[]) for (const p of bits) expect(topOf(p)).toBeLessThan(NET_Y - 0.05)
    })
    // (the shop shut and the fire burning itself out: a piece lying on another was left in the air as that one faded away)
    and('先碎的幾塊燒完不見了，壓在上面的跟著落下，還是沒有一塊浮在空中', (w) => {
      let came = 0
      for (const { bed, bits } of w.ends as { bed: Lay[]; bits: Lay[] }[]) for (let left = bits; left.length > 4;) {
        const was = left.slice(4)
        left = settlePieces(was, bed, 0, TURN)
        came += left.filter((p, i) => Math.hypot(p.x - was[i].x, p.y - was[i].y, p.z - was[i].z) > 0.004).length
        for (const p of left) expect(Math.min(-sunkOf(p), ...[...bed, ...left].filter((o) => o !== p).map((o) => gapBetween(p, o)))).toBeLessThan(0.003)
      }
      expect(came).toBeGreaterThan(0)
    })
  })
})

// (item 1832's irons reach no further in than the near side of the heap: item 1835's is high in the middle)
feature('火鋏放開的炭，從炭堆上面過去（第 1832、1835 項）', () => {
  const TURN = Math.atan2(-0.59, 0.81)
  scenario('夾到一半放開的炭，翻過炭堆才躺到它的位置，不從別的炭裡面穿過去', ({ given, when, then, and }) => {
    given('五個放了十三根炭的炭床，再決定一根要躺哪裡', (w) => {
      w.beds = [3, 14, 25, 36, 47].map((seed) => {
        const rnd = seeded(seed), bed: Lay[] = []
        for (let i = 0; i < 14; i++) {
          const size = crateStick(rnd, bed.length), b = bedStick(bed, rnd, 0, TURN, size)!
          bed.push({ x: b.x, z: b.z, yaw: b.yaw, y: b.rest.y, slope: b.rest.slope, half: size.half, r: size.r, slot: b.slot })
        }
        return { to: bed[13], others: bed.slice(0, 13) }
      })
    })
    when('從五德外面四個方向放開它', (w) => {
      w.ways = (w.beds as { to: Lay; others: Lay[] }[]).flatMap(({ to, others }) => [0.6, 2.2, 3.7, 5.3].map((a) => {
        const from: Lay = { ...to, x: Math.cos(a) * 0.46, z: Math.sin(a) * 0.46, y: 0.3, slope: 0 }
        from.y = Math.max(from.y, heightOver(from, others) + 0.02)
        return { from, to, others, way: wayOver(from, to, others) }
      }))
    })
    // (between the heap and the trivet's ring there's no more room than a stick's thickness: it brushes by there)
    then('一路上最多擦到別的炭不到半根粗，也不碰到網子', (w) => {
      for (const { way, others } of w.ways as { way: Lay[]; others: Lay[] }[]) for (const l of way.slice(1)) {
        for (const o of others) expect(gapBetween(l, o)).toBeGreaterThan(-STICK_R)
        expect(topOf(l)).toBeLessThan(NET_Y)
      }
    })
    and('從放開的地方出發，停在它該躺的位置，中間不跳', (w) => {
      const at: Lay = { x: 0, z: 0, yaw: 0, y: 0, slope: 0 }
      for (const { from, to, way } of w.ways as { from: Lay; to: Lay; way: Lay[] }[]) {
        alongWay(way, 0, at); expect(Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z)).toBeLessThan(1e-9)
        // (by the time it takes: it slows as it goes)
        for (let k = 1, was = { ...at }; k <= 50; k++) {
          alongWay(way, (k / 50) * (2 - k / 50), at)
          expect(Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z)).toBeLessThan(0.05)
          was = { ...at }
        }
        expect(Math.hypot(at.x - to.x, at.y - to.y, at.z - to.z)).toBeLessThan(1e-9)
        expect(at.slope).toBeCloseTo(to.slope, 9)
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
  scenario('火小了，去成灰的根數跟量表差的一樣多：短的、外圈的先，已經開始的燒到完，不會換來換去', ({ given, when, then, and }) => {
    // (as the fire keeps them: burnt as far as they're held, or not there yet)
    const HELD = 180, held = (w: Record<string, unknown>) => (w.on as { held?: boolean }[]).map((c, i) => (c.held ? -1 : i)).filter((i) => i >= 0)
    given('床上十二根，十根燒到留火的程度，兩根剛放上去', (w) => { w.on = [5, 3, 8, 1, 9, 2, 7, 4, 6, 10, 0, 0.5].map((lasts, i) => ({ age: i < 10 ? HELD : 20, lasts })) })
    when('量表只留九根', (w) => { keepBurning(w.on as { age: number; lasts: number }[], 9, HELD) })
    then('去成灰的是撐得最短的三根，剛放的兩根不算', (w) => { expect(held(w)).toEqual([1, 3, 5]) })
    when('那三根燒了十秒，炭堆動過、別根變得更撐不久', (w) => {
      const on = w.on as { age: number; lasts: number; held?: boolean }[]
      for (const c of on) if (!c.held) c.age += 10
      on[0].lasts = -5
      keepBurning(on, 9, HELD)
    })
    then('還是原來那三根', (w) => { expect(held(w)).toEqual([1, 3, 5]) })
    and('火旺回來就都留著；火全熄了就一根都不留', (w) => {
      const on = w.on as { age: number; lasts: number }[]
      keepBurning(on, 12, HELD); expect(held(w)).toEqual([])
      keepBurning(on, 0, HELD); expect(held(w).length).toBe(12)
    })
  })
  scenario('加一把炭，燒紅的就多一把', ({ given, when, then }) => {
    given('火在一半', (w) => { w.f = 0.5 })
    when('加一把炭', (w) => { w.g = glowingFor(afterCharcoal(w.f)) - glowingFor(w.f) })
    then('多出約一把的根數（6～7 根）', (w) => { expect(w.g).toBeGreaterThanOrEqual(COAL_PER_ADD.min); expect(w.g).toBeLessThanOrEqual(COAL_PER_ADD.max) })
  })
})

// (item 1847: ash in half its time at x2, in a third at x3; how the fire hands out its frames' time: tests/architecture)
feature('快轉的時候，炭照遊戲的時間燒（第 1847 項）', () => {
  // (as the fire has them, seconds: a stick's life, and how far one the fire needs burns)
  const LAST = 300, HELD = 180
  /** a stick `age` old burning till it's `done`, 60 frames a second at `speed`: how old it is by then, and how much of the game's time that took */
  const burn = (speed: number, age: number, held: boolean, done: (age: number, game: number) => boolean) => {
    let game = 0
    while (!done(age, game)) { const delta = speed / 60; game += delta; age = burntOn(age, held, delta, HELD) }
    return { age, game }
  }
  const SPEEDS = [1, 2, 3]
  scenario('一根炭從放下到全灰，一倍、二倍、三倍速在遊戲裡一樣久', ({ given, when, then }) => {
    given('火已經夠旺，用不到這一根', (w) => { w.held = false })
    when('三種速度各放一根，燒到全灰', (w) => { w.took = SPEEDS.map((v) => burn(v, 0, w.held, (age) => age >= LAST).game) })
    then('都是遊戲裡的 300 秒', (w) => { for (const s of w.took) expect(Math.abs(s - LAST)).toBeLessThan(0.1) })
  })
  scenario('火還用得到的炭燒到一半就留著，幾倍速都一樣', ({ given, when, then, and }) => {
    given('火還用得到這一根', (w) => { w.held = true })
    when('三種速度各燒遊戲裡的 600 秒', (w) => { w.left = SPEEDS.map((v) => burn(v, 0, w.held, (_, game) => game >= 600).age) })
    then('都停在紅著的時候，沒有成灰', (w) => { expect(w.left).toEqual(SPEEDS.map(() => HELD)) })
    and('已經開始成灰的，火又旺起來時退回去，也一樣快', (w) => {
      for (const v of SPEEDS) expect(Math.abs(burn(v, HELD + 20, w.held, (age) => age <= HELD).game - 10)).toBeLessThan(0.1)
    })
  })
})
