import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { DASH, DASH_DONE, DASH_S, dashBeat, dashOf, newBeat, type Dash } from '@/game/guests/condiments'
import { GUEST_EAT_SECONDS } from '@/shops/grill/roasting/tuning'
import { GRILL_COUNTERS, PLACE, seatAlong, sharedAlong } from '@/shops/grill/bar'
import { COND_AT, newHeld, place, shelfOf } from '@/shops/grill/guestbar/condiments'

// (item 1870, the owner's 「醬料感的吊架欠缺設計感，以及我沒甚麼看到有客人在使用。」)
const MEALS = [['Saury', 'Shishito'], ['Yakitori', 'PorkBelly'], ['Mackerel', 'Onigiri', 'MisoSoup'], ['Hiyayakko', 'Yakitori'], ['Eggplant', 'Potato'], ['Salmon']]
const night = () => Array.from({ length: 3000 }, (_, i) => ({ id: i + 1, orders: MEALS[i % MEALS.length], d: dashOf(i + 1, MEALS[i % MEALS.length]) }))

feature('客人會用吧台上共用的醬油與七味', () => {
  scenario<{ all: ReturnType<typeof night> }>('平常就看得到：每十位有三到五位用一次', ({ given, then, and }) => {
    given('一批來吃飯的客人', (w) => { w.all = night() })
    then('三到五成會用', (w) => { const n = w.all.filter((x) => x.d).length / w.all.length; expect(n).toBeGreaterThan(0.3); expect(n).toBeLessThanOrEqual(0.52) })
    and('醬油、七味都有人用', (w) => { for (const k of ['soy', 'spice']) expect(w.all.filter((x) => x.d?.kind === k).length).toBeGreaterThan(200) })
    and('同一位客人每次問都一樣，不會改變主意', (w) => { for (const x of w.all.slice(0, 100)) expect(dashOf(x.id, x.orders)).toEqual(x.d) })
  })

  scenario('照他點的菜用哪一瓶', ({ then, and, but }) => {
    const of = (orders: string[], kid = false) => Array.from({ length: 400 }, (_, i) => dashOf(i + 1, orders, kid)).filter((x): x is Dash => !!x)
    then('吃魚的倒醬油，倒在自己的醬油碟', () => { for (const d of of(['Saury'])) { expect(d.kind).toBe('soy'); expect(d.to).toBe('dish') } })
    and('吃雞肉串、五花的撒七味，撒在盤子上', () => { for (const d of of(['Yakitori', 'PorkBelly'])) { expect(d.kind).toBe('spice'); expect(d.to).toBe('plate') } })
    and('吃烤飯糰、馬鈴薯的淋一點醬油在上面', () => { for (const d of of(['Onigiri', 'Potato'])) { expect(d.kind).toBe('soy'); expect(d.to).toBe('plate') } })
    but('烤地瓜、烤麻糬、蛋包飯什麼都不加', () => { expect(of(['SweetPotato', 'NetMochi', 'Omurice'])).toHaveLength(0) })
    but('小學生不撒七味', () => { expect(of(['Yakitori'], true)).toHaveLength(0) })
  })

  scenario('拿起來、倒、放回去，一氣呵成', ({ given, then, and }) => {
    const b = newBeat(), all: ReturnType<typeof newBeat>[] = []
    given('從伸手到收手的每一格', () => { for (let k = 0; k <= 1; k += 0.005) all.push({ ...dashBeat(k, b) }) })
    then('手碰到瓶子以後瓶子才離開架子，放回洞裡手才離開', () => {
      for (const x of all) if (x.up > 0 || x.over > 0 || x.tip > 0) { expect(x.held).toBe(true); expect(x.hand).toBeGreaterThan(0.999) }
    })
    and('提出洞口才往旁邊走，走到了才傾倒', () => {
      for (const x of all) { if (x.over > 0.1) expect(x.up).toBeGreaterThan(0.5); if (x.tip > 0.2) expect(x.over).toBeGreaterThan(0.9) }
    })
    and('倒的時候是斜的', () => { for (const x of all) if (x.pour > 0.15 && x.pour < 0.85) expect(x.tip).toBeGreaterThan(0.95) })
    and('碟子裡有醬油，是倒到一半以後的事', () => { expect(DASH_DONE).toBeGreaterThan(DASH.tip); expect(DASH_DONE).toBeLessThan(DASH.pour) })
    and('整套不到四秒，吃一樣菜的一半時間以內', () => { expect(DASH_S).toBeLessThan(4); expect(DASH_S).toBeLessThan(GUEST_EAT_SECONDS / 2) })
  })

  // (its shelf's frame: +x the customer's left, -z toward them; a place's middle at x, its food 0.21 before the shelf, its soy dish 0.235 to their left)
  scenario('瓶子跟著手走，倒在該倒的地方，不碰到別的東西', ({ then, and }) => {
    const V = new THREE.Vector3()
    const runs = ([['soy', 'dish'], ['soy', 'plate'], ['spice', 'plate']] as const).flatMap(([kind, to]) => [-0.42, 0.42].map((x) => {
      const at = to === 'dish' ? new THREE.Vector3(x + 0.235, 0.012, -0.065) : new THREE.Vector3(x, 0.036, -0.212)
      return { kind, x, at, h: newHeld(1, 0, 0, { kind, to, at: 1 }, 0, at) }
    }))
    const mouth = (h: ReturnType<typeof newHeld>, kind: string) => V.set(0, kind === 'soy' ? 0.055 : 0.049, kind === 'soy' ? -0.037 : 0).applyMatrix4(h.m)
    then('手一直貼在瓶身旁，一格不會跳', () => {
      for (const { h } of runs) {
        let was: THREE.Vector3 | null = null
        for (let k = 0.16; k < 0.91; k += 0.002) {
          place(h, k)
          const mid = new THREE.Vector3(0, 0.03, 0).applyMatrix4(h.m).distanceTo(h.hand)
          expect(mid).toBeGreaterThan(0.045); expect(mid).toBeLessThan(0.085)
          if (was) expect(was.distanceTo(h.hand)).toBeLessThan(0.02)
          was = h.hand.clone()
        }
      }
    })
    and('倒的時候瓶口在正上方 5 到 13 公分，手在客人這一側', () => {
      for (const { h, kind, at } of runs) for (const k of [0.48, 0.55, 0.62]) {
        place(h, k)
        const m = mouth(h, kind)
        expect(Math.hypot(m.x - at.x, m.z - at.z)).toBeLessThan(0.005)
        expect(m.y - at.y).toBeGreaterThan(0.05); expect(m.y - at.y).toBeLessThan(0.13)
        expect(h.hand.z, `${kind} ${k}`).toBeLessThan(at.z - 0.02)
        expect(h.hand.y).toBeGreaterThan(0.12)
      }
    })
    and('左邊那位拿過來時，從自己的飲料瓶上面過去', () => {
      for (const { h, x } of runs) if (x > 0) for (let k = 0.2; k < 0.87; k += 0.002) {
        place(h, k)
        // (where a place's drink stands, 0.262 to their right: the tallest, the 2 l of tea, 0.31 with its cap 0.014 about; the rest 0.25 at the most, 0.037
        // about; the hand 0.055 about its middle)
        const off = Math.hypot(h.hand.x - (x - 0.262), h.hand.z - (0.07 - PLACE.rack)) - 0.055
        if (off < 0.015) expect(h.hand.y - 0.055, `${k}`).toBeGreaterThan(0.31)
        else if (off < 0.032) expect(h.hand.y - 0.055, `${k}`).toBeGreaterThan(0.25)
      }
    })
  })

  scenario('每兩位客人中間一座，都伸手拿得到', ({ then, and }) => {
    // (item 1965: one in every gap, five places to a counter)
    then('每個座位用自己左手邊那一座，最後一個座位跟旁邊那位共用', () => {
      let first = 0
      for (const c of GRILL_COUNTERS) { for (let n = 0; n < c.seats; n++) expect(shelfOf(first + n)).toBe(first + Math.min(n, c.seats - 2)); first += c.seats }
    })
    and('從座位中間到瓶子不超過 75 公分', () => {
      for (const c of GRILL_COUNTERS) sharedAlong(c).forEach((x, j) => {
        for (const n of [j, j + 1]) for (const at of Object.values(COND_AT)) {
          const d = new THREE.Vector2(x + at[0] - seatAlong(c, n), PLACE.rack + at[2] - PLACE.chop).length()
          expect(d, `${j} ${n}`).toBeLessThan(0.75)
        }
      })
    })
  })
})
