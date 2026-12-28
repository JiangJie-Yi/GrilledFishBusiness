import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { afterCharcoal, canAddCharcoal } from '@/game/money/economy'
import { HEARTH_BOX, SALT } from '@/game/kitchen/hearthBox'
import { burntOn, CHUNK_R, COAL_MAX, COAL_PER_ADD, crumble, glowingFor, keepBurning, type Lay, MAX_LAYERS, placeStick, roomFor, STICK_HALF, STICK_R, surfaceY, throwForce } from '@/game/kitchen/coalPile'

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

// (item 199: the gauge at 94% over a bed of grey ash)
feature('炭火量表多少，爐上就有幾根燒紅的炭（第 199 項）', () => {
  scenario('滿火時大約一整床在燒，火小了燒紅的跟著變少', ({ then, and }) => {
    then('滿火約 36 根，不超過炭床放得下的', () => { expect(glowingFor(1)).toBe(36); expect(glowingFor(1)).toBeLessThanOrEqual(COAL_MAX) })
    and('94% 時 34 根，一半時 18 根', () => { expect(glowingFor(0.94)).toBe(34); expect(glowingFor(0.5)).toBe(18) })
    and('熄了就一根都沒有，一點點火至少還有一根', () => { expect(glowingFor(0)).toBe(0); expect(glowingFor(0.02)).toBe(1) })
  })
  scenario('火小了，去成灰的根數跟量表差的一樣多：塔頂、外圈的先，不管是先放還是剛放的，不會換來換去', ({ given, when, then, and }) => {
    // (as the fire keeps them: burnt as far as they're held, or not there yet)
    const HELD = 180, held = (w: Record<string, unknown>) => (w.on as { held?: boolean }[]).map((c, i) => (c.held ? -1 : i)).filter((i) => i >= 0)
    // (item 2025: a tower, not a heap: one from under what had just been laid on it would bring that down)
    given('床上十二根，十根燒到留火的程度，兩根剛放到塔頂', (w) => { w.on = [5, 3, 8, 1, 9, 2, 7, 4, 6, 10, 0, 0.5].map((lasts, i) => ({ age: i < 10 ? HELD : 20, lasts })) })
    when('量表只留九根', (w) => { keepBurning(w.on as { age: number; lasts: number }[], 9) })
    then('去成灰的是撐得最短的三根：剛放到塔頂的兩根，和底下最外面的那根', (w) => { expect(held(w)).toEqual([3, 10, 11]) })
    when('那三根燒了十秒', (w) => {
      const on = w.on as { age: number; lasts: number; held?: boolean }[]
      for (const c of on) if (!c.held) c.age += 10
      keepBurning(on, 9)
    })
    then('還是原來那三根', (w) => { expect(held(w)).toEqual([3, 10, 11]) })
    and('火旺回來就都留著；火全熄了就一根都不留', (w) => {
      const on = w.on as { age: number; lasts: number }[]
      keepBurning(on, 12); expect(held(w)).toEqual([])
      keepBurning(on, 0); expect(held(w).length).toBe(12)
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
